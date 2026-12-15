/*
 AHU Books backend (Google Apps Script).
 Paste into a NEW Apps Script project at script.google.com, fill in the three IDs below,
 put your secret code in Project Settings > Script properties as TOKEN, then
 Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
 Optional: Script property GEMINI_KEY (a free Google AI Studio key) turns on "Read with AI" for receipts.

 Safety rules this script keeps:
 - It only ADDS rows and files. It never edits or deletes an existing row, and never moves or deletes a Drive file.
 - Receipts in the inbox folder are COPIED into PT_Receipts/YYYY/MM. The original stays where it is
   and is remembered in the Inbox_Log tab so the app stops showing it.
 - Every request must carry the secret code.
*/
var SHEET_ID = '__SHEET_ID__';
var RECEIPTS_ID = '__PT_RECEIPTS_FOLDER_ID__';
var INBOX_ID = '__INBOX_FOLDER_ID__';
var BANK_QUERY = 'from:klikbcabisnis@klikbca.com newer_than:120d';
var TZ = 'Asia/Jakarta';
var VERSION = 1;
var TX_HEAD = ['ID','Date','Type','Category','Gross','Withholding','Net','Method','Desc','File_URL','Month','Year','Created_At'];
var TABS = {
  Inbox_Log: ['Logged_At','Source','Source_ID','Name','Action','Transaction_ID','Note'],
  Close_Log: ['Logged_At','Month','Item','Status','Note'],
  Fixed_Assets: ['ID','Name','Acquired','Cost','Group','Life_Years','Note','Created_At']
};
var TYPES = ['EXPENSE','INCOME','SALARY','SALARY_PAYMENT','LOAN_PAYMENT','DIRECTOR_WITHDRAWAL','DIRECTOR_REIMBURSE'];

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function tokenOk_(t) {
  var want = PropertiesService.getScriptProperties().getProperty('TOKEN');
  return !!want && String(t || '') === want;
}
function ss_() { return SpreadsheetApp.openById(SHEET_ID); }
function now_() { return Utilities.formatDate(new Date(), TZ, 'M/d/yyyy H:mm:ss'); }
function ymd_(d) { return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); }

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (!PropertiesService.getScriptProperties().getProperty('TOKEN')) return json_({ error: 'setup', message: 'TOKEN is not set in Script properties.' });
  if (!tokenOk_(p.token)) return json_({ error: 'token' });
  try {
    if (p.action === 'thumb') return json_(thumb_(p.id));
    if (p.action === 'ping') return json_({ ok: true, version: VERSION });
    return json_(load_());
  } catch (err) { return json_({ error: 'server', message: String(err && err.message || err) }); }
}

function doPost(e) {
  var b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return json_({ error: 'bad-request', message: 'Not JSON.' }); }
  if (!tokenOk_(b.token)) return json_({ error: 'token' });
  var lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (x) { return json_({ error: 'busy', message: 'Another save is running. Try again in a moment.' }); }
  try {
    switch (b.action) {
      case 'confirm': return json_(confirm_(b));
      case 'bank': return json_(bank_(b));
      case 'dismiss': return json_(dismiss_(b));
      case 'tx': return json_(addTx_(b));
      case 'close': return json_(closeMark_(b));
      case 'asset': return json_(addAsset_(b));
      case 'read': return json_(readAi_(b));
      case 'export': return json_(exportYear_(b));
      default: return json_({ error: 'bad-request', message: 'Unknown action ' + b.action });
    }
  } catch (err) {
    return json_({ error: 'server', message: String(err && err.message || err) });
  } finally { lock.releaseLock(); }
}

/* ---------- reading ---------- */
function tab_(name) {
  var ss = ss_(), sh = ss.getSheetByName(name);
  if (!sh && TABS[name]) { sh = ss.insertSheet(name); sh.appendRow(TABS[name]); sh.setFrozenRows(1); }
  return sh;
}
function rows_(sh) {
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues().map(function (r) {
    return r.map(function (v) { return v instanceof Date ? ymd_(v) : v; });
  });
}
function load_() {
  var out = { ok: true, version: VERSION, ai: !!PropertiesService.getScriptProperties().getProperty('GEMINI_KEY'), warnings: [] };
  var tx = ss_().getSheetByName('Transactions');
  if (!tx) throw new Error('The Transactions tab is missing in the Sheet.');
  var raw = tx.getLastRow() > 1 ? tx.getRange(2, 1, tx.getLastRow() - 1, 13).getValues() : [];
  out.tx = raw.filter(function (r) { return r[0] !== '' || r[1] !== ''; }).map(function (r) {
    return r.map(function (v, i) { return v instanceof Date ? (i === 12 ? Utilities.formatDate(v, TZ, 'M/d/yyyy H:mm:ss') : ymd_(v)) : v; });
  });
  var logRows = rows_(tab_('Inbox_Log')), logged = {};
  logRows.forEach(function (r) { logged[String(r[2])] = r[4]; });
  out.close = rows_(tab_('Close_Log'));
  out.assets = rows_(tab_('Fixed_Assets'));
  try { out.dash = dash_(); } catch (x) { out.warnings.push('Could not read the DASHBOARD tab: ' + x.message); }
  out.inbox = [];
  try { out.inbox = out.inbox.concat(driveInbox_(logged)); } catch (x) { out.warnings.push('Could not read the inbox folder: ' + x.message); }
  try { out.inbox = out.inbox.concat(bankInbox_(logged)); } catch (x) { out.warnings.push('Could not read BCA emails: ' + x.message); }
  return out;
}
function dash_() {
  var sh = ss_().getSheetByName('DASHBOARD'), o = {};
  if (!sh) return o;
  sh.getRange(1, 1, Math.min(sh.getLastRow(), 60), 2).getDisplayValues().forEach(function (r) {
    if (r[0] && r[1] !== '') o[String(r[0]).trim()] = r[1];
  });
  return o;
}
function parseName_(name) {
  var m = /^(\d{4}-\d{2}-\d{2})\s+(.+?)\s+(\d[\d.,]*)(?:\s*\(\d+\))?\.[A-Za-z0-9]+$/.exec(name);
  if (!m) return {};
  return { date: m[1], vendor: m[2].trim(), amount: Number(m[3].replace(/[.,]\d{2}$/, '').replace(/\D/g, '')) || 0 };
}
function driveInbox_(logged) {
  var out = [], it = DriveApp.getFolderById(INBOX_ID).getFiles();
  while (it.hasNext()) {
    var f = it.next(), id = f.getId();
    if (logged[id]) continue;
    var mt = f.getMimeType();
    if (!/^image\/|application\/pdf/.test(mt)) continue;
    var p = parseName_(f.getName());
    out.push({ kind: 'receipt', id: id, name: f.getName(), mime: mt, size: f.getSize(),
      added: ymd_(f.getDateCreated()), date: p.date || '', vendor: p.vendor || '', amount: p.amount || 0,
      url: 'https://drive.google.com/file/d/' + id + '/view' });
  }
  return out;
}
function amount_(s) { return Number(String(s || '').replace(/[.,]\d{2}$/, '').replace(/\D/g, '')) || 0; }
function bankInbox_(logged) {
  var out = [], threads = GmailApp.search(BANK_QUERY, 0, 60);
  threads.forEach(function (t) {
    t.getMessages().forEach(function (m) {
      var id = m.getId();
      if (logged[id]) return;
      var body = m.getPlainBody() || '';
      var d = /Tanggal[^0-9]{0,30}(\d{2})\/(\d{2})\/(\d{4})/.exec(body);
      var n = /Nominal[^0-9]{0,40}?([\d][\d.,]*)/.exec(body);
      if (!d || !n) return;
      var st = /Status[\s|:]*([A-Za-z]+)/.exec(body);
      if (st && !/berhasil|success/i.test(st[1])) return;
      var jt = /Jenis Transaksi[\s|:]*([^\n|]+)/.exec(body);
      var kt = /Keterangan[\s|:]*([^\n|]*)/.exec(body);
      out.push({ kind: 'bank', id: id, date: d[3] + '-' + d[2] + '-' + d[1], amount: amount_(n[1]),
        what: jt ? jt[1].trim() : 'Transfer', remark: kt ? kt[1].trim().slice(0, 80) : '', added: ymd_(m.getDate()) });
    });
  });
  return out;
}
function thumb_(id) {
  var f = DriveApp.getFileById(id), ok = false, ps = f.getParents();
  while (ps.hasNext()) if (ps.next().getId() === INBOX_ID) ok = true;
  if (!ok) return { error: 'bad-request', message: 'That file is not in the inbox folder.' };
  var t = null;
  try { t = f.getThumbnail(); } catch (x) {}
  if (!t) return { ok: true, data: '' };
  return { ok: true, data: 'data:' + (t.getContentType() || 'image/png') + ';base64,' + Utilities.base64Encode(t.getBytes()) };
}

/* ---------- writing (append only) ---------- */
function num_(v) { var n = Number(v); return isFinite(n) ? Math.round(n * 100) / 100 : NaN; }
function checkDate_(s) { if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) throw new Error('Date must look like 2026-12-31.'); return String(s); }
function txRow_(o) {
  var date = checkDate_(o.date), gross = num_(o.gross), wh = num_(o.withholding || 0);
  if (TYPES.indexOf(o.type) < 0) throw new Error('Unknown type ' + o.type);
  if (!(gross > 0)) throw new Error('Amount must be more than 0.');
  if (!o.category) throw new Error('Category is missing.');
  var id = Utilities.getUuid();
  return [id, date, o.type, String(o.category), gross, wh, num_(gross - wh), String(o.method || ''), String(o.desc || '').slice(0, 300),
    String(o.fileUrl || ''), Number(date.slice(5, 7)), Number(date.slice(0, 4)), now_()];
}
function appendTx_(row) {
  var sh = ss_().getSheetByName('Transactions');
  var last = sh.getLastRow();
  sh.getRange(last + 1, 1, 1, row.length).setValues([row]);
  if (last >= 2) sh.getRange(last, 1, 1, row.length).copyTo(sh.getRange(last + 1, 1, 1, row.length), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
  return row;
}
function logInbox_(source, id, name, action, txId, note) {
  tab_('Inbox_Log').appendRow([now_(), source, id, name || '', action, txId || '', String(note || '').slice(0, 200)]);
}
function isLogged_(id) {
  return rows_(tab_('Inbox_Log')).some(function (r) { return String(r[2]) === String(id); });
}
function monthFolder_(date) {
  var root = DriveApp.getFolderById(RECEIPTS_ID), y = date.slice(0, 4), m = date.slice(5, 7);
  var yi = root.getFoldersByName(y), yf = yi.hasNext() ? yi.next() : root.createFolder(y);
  var mi = yf.getFoldersByName(m);
  return mi.hasNext() ? mi.next() : yf.createFolder(m);
}
function slug_(s) { return String(s || 'receipt').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 50) || 'receipt'; }
function confirm_(b) {
  if (!b.sourceId) throw new Error('Which receipt? sourceId is missing.');
  if (isLogged_(b.sourceId)) return { error: 'done', message: 'This receipt was already handled.' };
  var f = DriveApp.getFileById(b.sourceId);
  var row = txRow_({ date: b.date, type: 'EXPENSE', category: b.category, gross: b.amount, method: b.method || 'Personal_Card', desc: b.desc });
  var ext = (/\.([A-Za-z0-9]+)$/.exec(f.getName()) || [, 'jpg'])[1].toLowerCase();
  var copy = f.makeCopy('EXP_' + row[0] + '_' + slug_(b.desc || b.vendor) + '.' + ext, monthFolder_(row[1]));
  row[9] = copy.getUrl();
  appendTx_(row);
  logInbox_('drive', b.sourceId, f.getName(), 'filed', row[0], '');
  return { ok: true, row: row };
}
function bank_(b) {
  if (!b.sourceId) throw new Error('Which email? sourceId is missing.');
  if (isLogged_(b.sourceId)) return { error: 'done', message: 'This bank notice was already handled.' };
  var row = txRow_({ date: b.date, type: b.type, category: b.category, gross: b.amount, method: 'Bank_PT', desc: b.desc });
  appendTx_(row);
  logInbox_('bca', b.sourceId, b.name || 'BCA notice', 'logged', row[0], '');
  return { ok: true, row: row };
}
function dismiss_(b) {
  if (!b.sourceId) throw new Error('Which item? sourceId is missing.');
  if (['already', 'duplicate', 'skip'].indexOf(b.why) < 0) throw new Error('Unknown reason.');
  if (isLogged_(b.sourceId)) return { ok: true };
  logInbox_(b.source === 'bca' ? 'bca' : 'drive', b.sourceId, b.name, b.why, '', b.note);
  return { ok: true };
}
function addTx_(b) {
  var row = appendTx_(txRow_(b));
  return { ok: true, row: row };
}
function closeMark_(b) {
  if (!/^\d{4}-\d{2}$/.test(String(b.month || ''))) throw new Error('Month must look like 2026-12.');
  if (['done', 'na', 'open'].indexOf(b.status) < 0) throw new Error('Unknown status.');
  var items = [].concat(b.items || [b.item]);
  var sh = tab_('Close_Log'), at = now_();
  var rows = items.map(function (it) { return [at, "'" + b.month, String(it), b.status, String(b.note || '').slice(0, 200)]; });
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, 5).setValues(rows);
  return { ok: true, rows: rows.map(function (r) { r[1] = b.month; return r; }) };
}
function addAsset_(b) {
  var cost = num_(b.cost), life = Number(b.life);
  if (!b.name) throw new Error('Name is missing.');
  checkDate_(b.acquired);
  if (!(cost > 0)) throw new Error('Cost must be more than 0.');
  if (!(life > 0)) throw new Error('Useful life is missing.');
  var row = [Utilities.getUuid(), String(b.name).slice(0, 120), b.acquired, cost, String(b.group || ''), life, String(b.note || '').slice(0, 200), now_()];
  tab_('Fixed_Assets').appendRow(row);
  return { ok: true, row: row };
}
function readAi_(b) {
  var key = PropertiesService.getScriptProperties().getProperty('GEMINI_KEY');
  if (!key) return { error: 'no-ai', message: 'AI reading is off. Add GEMINI_KEY in Script properties to turn it on.' };
  var f = DriveApp.getFileById(b.sourceId), blob = f.getBlob();
  if (blob.getBytes().length > 15000000) return { error: 'server', message: 'The file is too big to read (over 15 MB).' };
  var model = PropertiesService.getScriptProperties().getProperty('GEMINI_MODEL') || 'gemini-2.5-flash';
  var prompt = 'This is a receipt or invoice for a small Indonesian company. Return JSON only with keys: ' +
    'date (YYYY-MM-DD), vendor (shop or company name), amount (total paid, whole rupiah number, no separators), ' +
    'items (short summary under 8 words), category (one of: ' + (b.categories || []).join(', ') + '). Use empty string when unsure.';
  var res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(key), {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({ contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: blob.getContentType(), data: Utilities.base64Encode(blob.getBytes()) } }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0 } })
  });
  if (res.getResponseCode() !== 200) return { error: 'ai', message: 'The AI service answered ' + res.getResponseCode() + '. The receipt was not read.' };
  var j = JSON.parse(res.getContentText()), txt = '';
  try { txt = j.candidates[0].content.parts[0].text; } catch (x) { return { error: 'ai', message: 'The AI service gave no answer.' }; }
  var o = {}; try { o = JSON.parse(txt); } catch (x) { return { error: 'ai', message: 'The AI answer could not be read.' }; }
  return { ok: true, date: o.date || '', vendor: o.vendor || '', amount: amount_(o.amount), items: o.items || '', category: o.category || '' };
}
function exportYear_(b) {
  var y = String(b.year || '');
  if (!/^\d{4}$/.test(y)) throw new Error('Year is missing.');
  var stamp = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH.mm');
  var out = SpreadsheetApp.create('AHU Books tax year ' + y + ' (snapshot ' + stamp + ')');
  var sheets = b.sheets || [];
  sheets.forEach(function (s, i) {
    var sh = i === 0 ? out.getSheets()[0].setName(s.name) : out.insertSheet(s.name);
    var w = 0; s.rows.forEach(function (r) { w = Math.max(w, r.length); });
    var rows = s.rows.map(function (r) { var c = r.slice(); while (c.length < w) c.push(''); return c; });
    if (rows.length && w) sh.getRange(1, 1, rows.length, w).setValues(rows);
    sh.setFrozenRows(1); sh.getRange(1, 1, 1, w || 1).setFontWeight('bold');
    for (var c = 1; c <= w; c++) sh.autoResizeColumn(c);
  });
  SpreadsheetApp.flush();
  var file = DriveApp.getFileById(out.getId());
  var root = DriveApp.getFolderById(RECEIPTS_ID), yi = root.getFoldersByName(y), yf = yi.hasNext() ? yi.next() : root.createFolder(y);
  file.moveTo(yf); // the new snapshot file itself, made just now
  var pdf = yf.createFile(file.getAs('application/pdf').setName('AHU Books tax year ' + y + ' (snapshot ' + stamp + ').pdf'));
  return { ok: true, sheetUrl: out.getUrl(), pdfUrl: pdf.getUrl() };
}
