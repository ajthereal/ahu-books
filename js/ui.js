/* screens and taps */
var TABS=[['inbox','Inbox'],['ledger','Ledger'],['owed','Owed to you'],['close','Monthly close'],['tax','Tax year']];
var S={tab:'inbox',ym:today().slice(0,7),filter:'exp',open:{},year:today().slice(0,4),closeOpen:null,loading:false,loaded:false,err:'',at:0};
var THUMBS={};
function route(){var h=(location.hash||'').replace('#','');if(h.indexOf('connect=')===0){takeConnect(h.slice(8));return}S.tab=TABS.some(function(t){return t[0]===h})?h:'inbox';render();window.scrollTo(0,0)}
window.addEventListener('hashchange',route);
function takeConnect(b64){try{var o=JSON.parse(atob(decodeURIComponent(b64)));if(o.url&&o.token){CFG={url:o.url,token:o.token};saveCfg();setDemo(false)}}catch(e){toast('That connect link is not complete.')}history.replaceState(null,'',location.pathname+'#inbox');S.tab='inbox';load()}
function badge(id){if(!S.loaded)return '';if(id==='inbox'){var n=DATA.inbox.length;return n?'<span class="badge">'+n+'</span>':''}if(id==='close'){var l=lateCount();return l?'<span class="badge late" aria-label="'+l+' overdue">'+l+'</span>':''}return ''}
function nav(){var I={inbox:'inbox',ledger:'ledger',owed:'owed',close:'close',tax:'tax'},short={owed:'Owed',close:'Close'};
 $('#side').innerHTML='<div class="brand">AHU Books</div>'+TABS.map(function(t){return '<a href="#'+t[0]+'"'+(S.tab===t[0]?' aria-current="page"':'')+'>'+icon(I[t[0]])+'<span>'+t[1]+'</span>'+badge(t[0])+'</a>'}).join('')+'<a href="#" data-act="settings">'+icon('gear')+'<span>Settings</span></a><div class="foot">'+syncText()+'</div>';
 $('#tabs').innerHTML=TABS.map(function(t){return '<a href="#'+t[0]+'"'+(S.tab===t[0]?' aria-current="page"':'')+'>'+icon(I[t[0]])+'<span>'+(short[t[0]]||t[1])+'</span>'+badge(t[0])+'</a>'}).join('')}
function syncText(){if(DEMO)return 'Sample data. Nothing is saved.';if(!CFG.url)return 'Not connected';if(S.loading)return 'Loading from your Sheet…';if(S.err)return 'Not updated: '+esc(S.err);if(S.at){var d=new Date(S.at);return 'Updated '+p2(d.getHours())+':'+p2(d.getMinutes())}return ''}
function syncLine(){var c=DEMO?'demo':S.loading?'idle':S.err?'err':'';return '<div class="syncline"><span class="dot '+c+'"></span><span>'+syncText()+'</span>'+(S.err&&!S.loading?' <button class="btn link" data-act="reload">Try again</button>':'')+'</div>'}
function pageTop(title,sub){return '<div class="top"><div><div class="eyebrow">'+(sub||'PT Alvacy Hana Utama')+'</div><h1>'+title+'</h1></div><button class="icon-btn noprint" data-act="settings" aria-label="Settings">'+icon('gear')+'</button></div>'+syncLine()+DATA.warnings.map(function(w){return '<div class="banner">'+esc(w)+'</div>'}).join('')}
function render(){nav();var m=$('#main');
 if(!CFG.url&&!DEMO){m.innerHTML=connectScreen();return}
 if(!S.loaded&&!S.err){m.innerHTML=pageTop(TABS.filter(function(t){return t[0]===S.tab})[0][1])+'<div class="card empty"><h3>Loading your books</h3><p class="meta">Reading the PT Sheet, the inbox folder and BCA emails.</p></div>';return}
 if(!S.loaded&&S.err){m.innerHTML=pageTop('AHU Books')+'<div class="card empty"><h3>Could not load your books</h3><p class="meta">'+esc(S.err)+'</p><div class="acts" style="justify-content:center"><button class="btn pri" data-act="reload">Try again</button><button class="btn" data-act="settings">Settings</button></div></div>';return}
 m.innerHTML=({inbox:vInbox,ledger:vLedger,owed:vOwed,close:vClose,tax:vTax})[S.tab]();
 if(S.tab==='inbox')loadThumbs()}
function connectScreen(){return '<div class="top"><div><div class="eyebrow">PT Alvacy Hana Utama</div><h1>AHU Books</h1></div></div>'+
 '<div class="card"><h3>Connect your PT Sheet</h3><p class="meta">Paste the Apps Script address and the secret code you made. Both are stored only on this device. Your books stay in your Google Sheet and Drive.</p>'+connectFields()+
 '<div class="acts"><button class="btn pri" data-act="connect">Connect</button><button class="btn" data-act="demo">Try with sample data</button></div></div>'}
function connectFields(){return '<label class="field"><span>Apps Script address</span><input id="cu" type="url" inputmode="url" autocomplete="off" placeholder="https://script.google.com/macros/s/…/exec" value="'+esc(CFG.url)+'"></label><label class="field"><span>Secret code</span><input id="ct" type="password" autocomplete="off" value="'+esc(CFG.token)+'"></label>'}
/* ---------- inbox ---------- */
function vInbox(){var items=inboxSorted(),d=today().slice(0,7);
 var mSpent=sum(txIn(d,function(t){return t.type==='EXPENSE'}),function(t){return t.gross}),late=lateCount();
 var h=pageTop('Inbox')+'<div class="stats"><div class="stat"><span>Waiting</span><strong>'+items.length+'</strong></div><div class="stat"><span>Spent in '+MON[+d.slice(5)-1]+'</span><strong>'+rp(mSpent)+'</strong></div>'+
  '<div class="stat"><span>Director account</span><strong>'+(DATA.dash['Director Payable']?'Rp '+esc(DATA.dash['Director Payable']):'Not in sheet')+'</strong></div>'+
  '<a class="stat '+(late?'late':'ok')+'" href="#close" style="text-decoration:none"><span>Monthly close</span><strong>'+(late?late+' overdue':'Up to date')+'</strong></a></div>';
 if(!items.length)return h+'<div class="card empty" style="margin-top:16px"><h3>Nothing to file</h3><p class="meta">New receipts in PT_Receipts/_inbox and BCA transfer emails show up here.</p></div>';
 return h+'<h2>To confirm</h2><div class="stack">'+items.map(itemCard).join('')+'</div>'}
function itemCard(it){var bank=it.kind==='bank',id=esc(it.id);
 var head='<div class="irow"><b>'+(bank?'BCA transfer':esc(it.vendor||'Receipt, not read yet'))+'</b><span class="amt">'+(it.amount?rp(it.amount):'No amount')+'</span></div>'+
  '<div class="meta">'+(it.date?dLong(it.date):'No date')+' · '+(bank?esc(it.remark||it.what):methodLabel(it.method))+'</div>';
 var thumb=bank?'<div class="thumb bank" aria-hidden="true">BCA</div>':'<a class="thumb" data-thumb="'+id+'" href="'+esc(it.url||'#')+'" target="_blank" rel="noopener" aria-label="Open the receipt">'+(THUMBS[it.id]?'<img alt="" src="'+THUMBS[it.id]+'">':'Receipt')+'</a>';
 var body;
 if(it.dupOf)body='<div class="note warn">Same file as another receipt in the inbox.</div><div class="acts"><button class="btn pri" data-act="dismiss" data-why="duplicate" data-id="'+id+'">Skip this copy</button><button class="btn" data-act="edit" data-id="'+id+'">File it anyway</button></div>';
 else if(it.match)body='<div class="note">Already in the ledger: '+esc(it.match.desc||catLabel(it.match.cat))+' on '+dShort(it.match.date)+'.</div><div class="acts"><button class="btn pri" data-act="dismiss" data-why="already" data-id="'+id+'">Mark done</button><button class="btn" data-act="edit" data-id="'+id+'">It\'s a different one</button></div>';
 else if(bank)body='<div class="chips" role="group" aria-label="What was it">'+['DIRECTOR_WITHDRAWAL','LOAN_PAYMENT','SALARY_PAYMENT','DIRECTOR_REIMBURSE','EXPENSE'].map(function(t){return '<button class="chip" data-act="btype" data-id="'+id+'" data-v="'+t+'" aria-pressed="'+(it.type===t)+'">'+typeLabel(t)+'</button>'}).join('')+'</div>'+
  (it.type==='EXPENSE'?'<div class="chips">'+catChips(it)+'</div>':'')+
  '<div class="acts"><button class="btn pri" data-act="confirm" data-id="'+id+'"'+(it.type&&it.cat?'':' disabled')+'>'+(it.type?'Log as '+typeLabel(it.type).toLowerCase():'Pick what it was')+'</button><button class="btn" data-act="edit" data-id="'+id+'">Edit</button><button class="btn link" data-act="dismiss" data-why="already" data-id="'+id+'">Already logged</button></div>';
 else{var ready=it.date&&it.amount>0&&it.cat;
  body='<div class="chips" role="group" aria-label="Category">'+catChips(it)+'</div>'+
  (ready?'':'<div class="note">'+(!it.amount||!it.date?(DATA.ai?'Tap Read with AI, or Edit to type the date and amount.':'Tap Edit to type the date and amount.'):'Pick a category.')+'</div>')+
  '<div class="acts"><button class="btn pri" data-act="confirm" data-id="'+id+'"'+(ready?'':' disabled')+'>Confirm and file</button>'+(DATA.ai?'<button class="btn" data-act="ai" data-id="'+id+'">Read with AI</button>':'')+'<button class="btn" data-act="edit" data-id="'+id+'">Edit</button><button class="btn link" data-act="dismiss" data-why="skip" data-id="'+id+'">Skip</button></div>'}
 return '<article class="card item" id="it-'+id+'"><div class="ihead">'+thumb+'<div class="ibody">'+head+'</div></div>'+body+(it.err?'<div class="note err" role="alert">'+esc(it.err)+'</div>':'')+'</article>'}
function catChips(it){var top4=[it.cat].concat(['Meeting_Expense','Fuel_Expense','Toll_Parking_Expense','Vehicle_Maintenance_Expense']).filter(function(c,i,a){return c&&a.indexOf(c)===i}).slice(0,4);
 return top4.map(function(c){return '<button class="chip" data-act="cat" data-id="'+esc(it.id)+'" data-v="'+c+'" aria-pressed="'+(it.cat===c)+'">'+catLabel(c)+'</button>'}).join('')+'<button class="chip" data-act="edit" data-id="'+esc(it.id)+'">More</button>'}
function findItem(id){return DATA.inbox.filter(function(x){return x.id===id})[0]}
function loadThumbs(){DATA.inbox.forEach(function(it){if(it.kind!=='receipt'||THUMBS[it.id]!==undefined)return;THUMBS[it.id]='';
 api.thumb(it.id).then(function(j){if(j&&j.data){THUMBS[it.id]=j.data;var a=$('[data-thumb="'+CSS.escape(it.id)+'"]');if(a)a.innerHTML='<img alt="" src="'+j.data+'">'}})})}
function refreshItem(it){var el=$('#it-'+CSS.escape(it.id));if(el)el.outerHTML=itemCard(it)}
function removeItem(it,msg){DATA.inbox=DATA.inbox.filter(function(x){return x!==it});var el=$('#it-'+CSS.escape(it.id));if(el)el.remove();nav();if(!DATA.inbox.length)render();toast(msg)}
function doConfirm(it){if(it.busy)return;it.busy=1;it.err='';var el=$('#it-'+CSS.escape(it.id));if(el)el.classList.add('busy');
 var p=it.kind==='bank'?api.post('bank',{sourceId:it.id,name:'BCA '+it.date+' '+it.amount,date:it.date,amount:it.amount,type:it.type,category:it.cat,desc:it.desc}):
  api.post('confirm',{sourceId:it.id,date:it.date,vendor:it.vendor,amount:it.amount,category:it.cat,method:it.method,desc:it.desc});
 p.then(function(j){it.busy=0;
  if(j&&j.ok){if(j.row)DATA.tx.push(toTx(j.row));removeItem(it,it.kind==='bank'?'Logged in the ledger.':'Filed in '+ymLabel(it.date.slice(0,7))+' and added to the ledger.')}
  else if(j&&j.error==='done'){removeItem(it,why(j))}
  else{it.err=why(j,it.kind==='bank'?'It was not logged.':'The receipt was not filed.');refreshItem(it)}})}
function doDismiss(it,whyc){if(it.busy)return;it.busy=1;var el=$('#it-'+CSS.escape(it.id));if(el)el.classList.add('busy');
 api.post('dismiss',{sourceId:it.id,source:it.kind==='bank'?'bca':'drive',name:it.name||('BCA '+it.date),why:whyc}).then(function(j){it.busy=0;
  if(j&&j.ok)removeItem(it,whyc==='duplicate'?'Skipped. The file stays in the inbox folder.':whyc==='already'?'Marked done. Nothing new was added.':'Skipped. The file stays in the inbox folder.');
  else{it.err=why(j,'Nothing changed.');refreshItem(it)}})}
function doAi(it){it.err='';var el=$('#it-'+CSS.escape(it.id));if(el)el.classList.add('busy');
 api.post('read',{sourceId:it.id,categories:PICK_CATS}).then(function(j){if(j&&j.ok){if(j.date)it.date=j.date;if(j.vendor)it.vendor=j.vendor;if(j.amount)it.amount=j.amount;if(PICK_CATS.indexOf(j.category)>-1)it.cat=j.category;else it.cat=it.cat||suggestCat(it.vendor);it.desc=descFor(it.cat,it.vendor)+(j.items?' ('+j.items+')':'');it._prep=0;var c=it.cat;prepItem(it);it.cat=c;it.desc=descFor(it.cat,it.vendor)+(j.items?' ('+j.items+')':'');toast('Read. Check the numbers, then confirm.')}
  else it.err=why(j);refreshItem(it)})}
function editSheet(it){var bank=it.kind==='bank';
 sheet('<h3>'+(bank?'BCA transfer':'Receipt')+'</h3><p class="meta">Check the details. Nothing is saved until you confirm.</p>'+
 '<div class="grid2"><label class="field"><span>Date</span><input id="ed" type="date" value="'+esc(it.date)+'"></label><label class="field"><span>Amount (Rp)</span><input id="ea" inputmode="numeric" value="'+(it.amount||'')+'"></label></div>'+
 (bank?'<label class="field"><span>What was it</span><select id="et">'+['','DIRECTOR_WITHDRAWAL','LOAN_PAYMENT','SALARY_PAYMENT','DIRECTOR_REIMBURSE','EXPENSE'].map(function(t){return '<option value="'+t+'"'+(it.type===t?' selected':'')+'>'+(t?typeLabel(t):'Pick one')+'</option>'}).join('')+'</select></label>':'<label class="field"><span>Shop or vendor</span><input id="ev" value="'+esc(it.vendor)+'"></label>')+
 '<label class="field"><span>Category</span><select id="ec">'+catOptions(it.cat,bank&&it.type!=='EXPENSE')+'</select></label>'+
 (bank?'':'<label class="field"><span>Paid with</span><select id="em"><option value="Personal_Card"'+(it.method==='Personal_Card'?' selected':'')+'>Your own card or cash (PT owes you)</option><option value="Bank_PT"'+(it.method==='Bank_PT'?' selected':'')+'>PT bank account</option></select></label>')+
 '<label class="field"><span>Description in the ledger</span><input id="ex" value="'+esc(it.desc)+'"></label>'+
 '<div class="acts"><button class="btn pri" data-act="edsave" data-id="'+esc(it.id)+'">'+(bank?'Save and log':'Save and file')+'</button><button class="btn" data-act="edkeep" data-id="'+esc(it.id)+'">Save, don\'t file yet</button><button class="btn link" data-act="shut">Cancel</button></div><div id="eerr"></div>')}
function catOptions(sel,nonExp){var list=nonExp?['Director_Payable','Loan_Payable','Commission_Revenue']:PICK_CATS;var seen={};DATA.tx.forEach(function(t){if(t.type==='EXPENSE')seen[t.cat]=1});if(!nonExp)Object.keys(seen).forEach(function(c){if(list.indexOf(c)<0)list=list.concat([c])});
 if(sel&&list.indexOf(sel)<0)list=[sel].concat(list);return '<option value="">Pick one</option>'+list.map(function(c){return '<option value="'+c+'"'+(c===sel?' selected':'')+'>'+catLabel(c)+'</option>'}).join('')}
function readEdit(it){var a=Number(String($('#ea').value).replace(/[^\d]/g,'')),d=$('#ed').value,c=$('#ec').value;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return 'Add the date.';if(!(a>0))return 'Add the amount.';if(!c)return 'Pick a category.';
 it.date=d;it.amount=a;it.cat=c;it.desc=$('#ex').value.trim();
 if(it.kind==='bank'){it.type=$('#et').value;if(!it.type)return 'Pick what it was.'}else{it.vendor=$('#ev').value.trim();it.method=$('#em').value;if(!it.desc)it.desc=descFor(c,it.vendor)}
 it.match=null;it.dupOf=null;return ''}
/* ---------- ledger ---------- */
function vLedger(){var ms=months(),i=ms.indexOf(S.ym);if(i<0){S.ym=ms[ms.length-1];i=ms.length-1}
 var all=txIn(S.ym),exp=all.filter(function(t){return t.type==='EXPENSE'}),inc=all.filter(function(t){return t.type==='INCOME'}),oth=all.filter(function(t){return t.type!=='EXPENSE'&&t.type!=='INCOME'});
 var h=pageTop('Ledger')+'<div class="mnav"><button class="icon-btn" data-act="mprev" aria-label="Previous month"'+(i<=0?' disabled':'')+'>'+icon('left')+'</button><h3>'+ymLabel(S.ym)+'</h3><button class="icon-btn" data-act="mnext" aria-label="Next month"'+(i>=ms.length-1?' disabled':'')+'>'+icon('right')+'</button></div>'+
  '<div class="stats"><div class="stat"><span>Income</span><strong>'+rp(sum(inc,function(t){return t.gross}))+'</strong></div><div class="stat"><span>Expenses</span><strong>'+rp(sum(exp,function(t){return t.gross}))+'</strong></div>'+
  '<div class="stat"><span>Paid by you</span><strong>'+rp(sum(exp.filter(function(t){return t.method==='Personal_Card'}),function(t){return t.gross}))+'</strong></div><div class="stat"><span>Entries</span><strong>'+all.length+'</strong></div></div>'+
  '<div style="margin-top:14px" class="seg" role="group" aria-label="Show">'+[['exp','Expenses'],['inc','Income'],['oth','Salaries, KUR, director']].map(function(f){return '<button data-act="filter" data-v="'+f[0]+'" aria-pressed="'+(S.filter===f[0])+'">'+f[1]+'</button>'}).join('')+'</div>';
 var list=S.filter==='exp'?exp:S.filter==='inc'?inc:oth;
 if(!list.length)return h+'<div class="card empty" style="margin-top:12px"><h3>Nothing here for '+MONTH[+S.ym.slice(5)-1]+'</h3><p class="meta">'+(S.filter==='inc'?'No income is recorded for this month.':S.filter==='exp'?'No expenses are recorded for this month.':'No salaries, KUR payments or director entries this month.')+'</p></div>';
 if(S.filter!=='exp')return h+'<div class="card" style="margin-top:12px"><div class="rows" style="border:0;margin:0">'+list.map(txRow).join('')+'</div><div class="tot"><span>Total</span><span class="num">'+rp(sum(list,function(t){return t.gross}))+'</span></div></div>';
 var groups=byCat(exp),max=groups[0].total;
 return h+'<div class="stack" style="margin-top:12px">'+groups.map(function(g){var k=S.ym+g.cat,op=!!S.open[k];return '<div><button class="cat" data-act="cat-open" data-k="'+esc(k)+'" aria-expanded="'+op+'"><div class="irow"><b>'+catLabel(g.cat)+'</b><span class="amt">'+rp(g.total)+'</span></div><div class="small">'+g.rows.length+' '+(g.rows.length===1?'entry':'entries')+'</div><div class="bar"><i style="width:'+Math.max(3,Math.round(g.total/max*100))+'%"></i></div>'+(op?'</button><div class="card" style="margin-top:4px"><div class="rows" style="border:0;margin:0">'+g.rows.map(txRow).join('')+'</div></div>':'</button>')+'</div>'}).join('')+'</div>'}
function txRow(t){return '<div class="r"><span class="d">'+dShort(t.date)+'</span><span class="t">'+esc(t.desc||catLabel(t.cat))+'<small>'+(t.type!=='EXPENSE'?esc(typeLabel(t.type))+' · ':'')+methodLabel(t.method)+(t.wh?' · withheld '+rp(t.wh):'')+(t.url&&/^https:\/\//.test(t.url)?' · <a href="'+esc(t.url)+'" target="_blank" rel="noopener">Receipt</a>':'')+'</small></span><span class="a">'+rp(t.gross)+'</span></div>'}
/* ---------- owed to you ---------- */
function vOwed(){var y=S.year,L=txIn(y),paid=L.filter(function(t){return t.type==='EXPENSE'&&t.method==='Personal_Card'}),back=L.filter(function(t){return t.type==='DIRECTOR_REIMBURSE'}),wd=L.filter(function(t){return t.type==='DIRECTOR_WITHDRAWAL'});
 var h=pageTop('Owed to you')+yearSeg()+'<div class="stats" style="margin-top:12px"><div class="stat"><span>Director account in your sheet</span><strong>'+(DATA.dash['Director Payable']?'Rp '+esc(DATA.dash['Director Payable']):'Not found')+'</strong></div>'+
  '<div class="stat"><span>You paid for PT in '+y+'</span><strong>'+rp(sum(paid,function(t){return t.gross}))+'</strong></div><div class="stat"><span>Paid back to you</span><strong>'+rp(sum(back,function(t){return t.gross}))+'</strong></div><div class="stat"><span>Director withdrawals</span><strong>'+rp(sum(wd,function(t){return t.gross}))+'</strong></div></div>'+
  '<p class="small" style="margin:8px 2px 0">The first number is the Director Payable line from your sheet\'s DASHBOARD. The others are this year\'s ledger rows, listed as they are.</p>'+
  '<div class="acts noprint"><button class="btn pri" data-act="newtx" data-type="DIRECTOR_REIMBURSE">Record a payback</button><button class="btn" data-act="newtx" data-type="DIRECTOR_WITHDRAWAL">Record a withdrawal</button></div>';
 var by={};paid.concat(back,wd).forEach(function(t){var m=t.date.slice(0,7);(by[m]=by[m]||{paid:0,back:0,wd:0,n:0});by[m][t.type==='EXPENSE'?'paid':t.type==='DIRECTOR_REIMBURSE'?'back':'wd']+=t.gross;by[m].n++});
 var ms=Object.keys(by).sort().reverse();
 if(!ms.length)return h+'<div class="card empty" style="margin-top:12px"><h3>Nothing for '+y+'</h3></div>';
 return h+'<h2>By month</h2><div class="card scroll"><table class="tbl"><thead><tr><th>Month</th><th class="n">You paid</th><th class="n">Paid back</th><th class="n">Withdrawals</th></tr></thead><tbody>'+ms.map(function(m){var o=by[m];return '<tr><td>'+MON[+m.slice(5)-1]+'</td><td class="n">'+rp(o.paid)+'</td><td class="n">'+(o.back?rp(o.back):'–')+'</td><td class="n">'+(o.wd?rp(o.wd):'–')+'</td></tr>'}).join('')+'</tbody></table></div>'+
  (back.length||wd.length?'<h2>Paybacks and withdrawals</h2><div class="card"><div class="rows" style="border:0;margin:0">'+back.concat(wd).sort(function(a,b){return a.date<b.date?1:-1}).map(txRow).join('')+'</div></div>':'')}
function yearSeg(){var ys=years();return '<div class="seg" role="group" aria-label="Year">'+ys.map(function(y){return '<button data-act="year" data-v="'+y+'" aria-pressed="'+(S.year===y)+'">'+y+'</button>'}).join('')+'</div>'}
function newTxSheet(type){sheet('<h3>'+(type==='DIRECTOR_REIMBURSE'?'Record a payback':'Record a withdrawal')+'</h3><p class="meta">'+(type==='DIRECTOR_REIMBURSE'?'Money the PT bank paid back to you for costs you covered.':'Money you took from the PT bank account.')+' It is added as a new ledger row, paid from the PT bank.</p>'+
 '<div class="grid2"><label class="field"><span>Date</span><input id="nd" type="date" value="'+today()+'"></label><label class="field"><span>Amount (Rp)</span><input id="na" inputmode="numeric"></label></div><label class="field"><span>Note</span><input id="nn" value="'+(type==='DIRECTOR_REIMBURSE'?'Paid back to director':'Director withdrawal')+'"></label>'+
 '<div class="acts"><button class="btn pri" data-act="newtx-save" data-type="'+type+'">Add to ledger</button><button class="btn link" data-act="shut">Cancel</button></div><div id="eerr"></div>')}
/* ---------- monthly close ---------- */
function vClose(){var ms=closeMonths(),st=ms.map(closeState),late=sum(st,function(s){return s.late});
 if(S.closeOpen===null){var f=st.filter(function(s){return s.late})[0]||st[0];S.closeOpen=f?f.ym:''}
 return pageTop('Monthly close')+(late?'<div class="banner">'+late+' item'+(late>1?'s are':' is')+' overdue. Tap an item to mark it done or not needed.</div>':'<div class="hint">Nothing is overdue.</div>')+
  '<div class="stack">'+st.map(function(s){var op=S.closeOpen===s.ym;return '<section class="mcard"><button class="mhead" data-act="close-open" data-v="'+s.ym+'" aria-expanded="'+op+'"><h3>'+ymLabel(s.ym)+'</h3><span class="pill '+(s.late?'late':s.open?'':'ok')+'">'+(s.late?s.late+' overdue':s.open?s.open+' to do':'Closed')+'</span></button>'+
  (op?'<ul class="ck">'+s.items.map(function(i){return '<li class="'+i.status+(i.late?' late':'')+'"><button data-act="ck" data-m="'+s.ym+'" data-i="'+i.id+'"><i></i><span class="lbl"><span>'+i.label+'</span><small>'+ckSub(i)+'</small></span></button></li>'}).join('')+'</ul>'+
  (s.open?'<div class="acts" style="padding:0 16px 14px;margin:0"><button class="btn" data-act="ck-all" data-m="'+s.ym+'">Mark the rest done</button></div>':''):'')+'</section>'}).join('')+'</div>'}
function ckSub(i){if(i.status==='done')return i.src==='ledger'?'Found in the ledger':'Done'+(i.note?' · '+esc(i.note):'');if(i.status==='na')return 'Not needed this month';return (i.late?'Was due '+dLong(i.due):i.due===today()?'Due today':'Due '+dLong(i.due))+(i.extra?' · '+i.extra:'')}
function ckSheet(ym,id){var s=closeState(ym),i=s.items.filter(function(x){return x.id===id})[0];
 sheet('<h3>'+i.label+'</h3><p class="meta">'+ymLabel(ym)+' · '+ckSub(i)+'</p><label class="field"><span>Note (optional)</span><input id="cn" value="'+esc(i.note)+'"></label><div class="acts"><button class="btn pri" data-act="ck-set" data-m="'+ym+'" data-i="'+id+'" data-v="done">Mark done</button><button class="btn" data-act="ck-set" data-m="'+ym+'" data-i="'+id+'" data-v="na">Not needed this month</button>'+(i.status!=='open'?'<button class="btn" data-act="ck-set" data-m="'+ym+'" data-i="'+id+'" data-v="open">Open again</button>':'')+'<button class="btn link" data-act="shut">Cancel</button></div><div id="eerr"></div>')}
function setClose(ym,items,status,note,btn){if(btn)btn.disabled=true;
 return api.post('close',{month:ym,items:items,status:status,note:note||''}).then(function(j){if(btn)btn.disabled=false;
  if(j&&j.ok){(j.rows||[]).forEach(function(r){DATA.close.push({at:r[0],month:String(r[1]).replace(/^'/,''),item:r[2],status:r[3],note:r[4]})});shut();render();toast('Saved.');return true}
  showErr(why(j));return false})}
/* ---------- tax year ---------- */
function vTax(){var y=+S.year,t=taxYear(y);
 var h=pageTop('Tax year')+yearSeg()+'<p class="small" style="margin:10px 2px">Totals for the SPT Badan, straight from the ledger. You decide what is deductible; this page only sorts and adds up.</p>'+
 '<div class="two"><div><h2>Income</h2><div class="card"><table class="tbl"><tbody><tr><td>Commission income (gross)</td><td class="n">'+rp(t.income.gross)+'</td></tr><tr><td>PPh23 withheld by payers</td><td class="n">'+rp(t.income.wh)+'</td></tr><tr class="sum"><td>Received (net)</td><td class="n">'+rp(t.income.net)+'</td></tr></tbody></table></div>'+
 '<h2>Salaries</h2><div class="card"><table class="tbl"><tbody><tr><td>Salaries booked (gross)</td><td class="n">'+rp(t.payroll.gross)+'</td></tr><tr class="sum"><td>PPh21 withheld</td><td class="n">'+rp(t.payroll.wh)+'</td></tr></tbody></table></div>'+
 '<h2>Balance moves</h2><div class="card"><table class="tbl"><tbody>'+(t.moves.length?t.moves.map(function(m){return '<tr><td>'+typeLabel(m.type)+' <span class="small">('+m.count+')</span></td><td class="n">'+rp(m.total)+'</td></tr>'}).join(''):'<tr><td class="meta">None this year</td><td></td></tr>')+'</tbody></table><p class="small">Listed for reference. These are not income or cost lines in the ledger.</p></div></div>'+
 '<div><h2>Expenses by category</h2><div class="card"><table class="tbl"><tbody>'+(t.exp.length?t.exp.map(function(c){return '<tr><td>'+catLabel(c.cat)+' <span class="small">('+c.rows.length+')</span></td><td class="n">'+rp(c.total)+'</td></tr>'}).join(''):'<tr><td class="meta">No expenses</td><td></td></tr>')+'<tr class="sum"><td>Expenses total</td><td class="n">'+rp(t.expTotal)+'</td></tr></tbody></table></div>'+
 '<h2>Summary</h2><div class="card"><table class="tbl"><tbody><tr><td>Expenses</td><td class="n">'+rp(t.expTotal)+'</td></tr><tr><td>Salaries booked</td><td class="n">'+rp(t.payroll.gross)+'</td></tr><tr><td>Depreciation (asset list)</td><td class="n">'+rp(t.dep)+'</td></tr><tr class="sum"><td>Cost lines total</td><td class="n">'+rp(t.listed)+'</td></tr><tr class="sum"><td>Income minus cost lines</td><td class="n">'+rp(t.income.gross-t.listed)+'</td></tr></tbody></table><p class="small">Before your own adjustments.</p></div></div></div>'+
 (t.other.length?'<div class="banner" style="margin-top:12px">'+t.other.length+' ledger rows have a type this page does not know, so they are not in any total.</div>':'');
 h+='<h2>Fixed assets</h2><div class="card scroll">'+(t.assets.length?'<table class="tbl"><thead><tr><th>Asset</th><th>Bought</th><th>Group</th><th class="n">Cost</th><th class="n">'+y+'</th><th class="n">Book value</th></tr></thead><tbody>'+t.assets.map(function(a){return '<tr><td>'+esc(a.name)+'</td><td>'+dLong(a.acquired)+'</td><td>'+esc(a.group)+' · '+a.life+' yr</td><td class="n">'+rp(a.cost)+'</td><td class="n">'+rp(a.dep.year)+'</td><td class="n">'+rp(a.dep.book)+'</td></tr>'}).join('')+'</tbody></table>':'<p class="meta" style="margin:0">No assets in the list yet. Add one with its purchase date and cost; the yearly amount is straight line by month, for information.</p>')+
  '</div><div class="acts noprint" style="margin-top:10px"><button class="btn" data-act="asset">Add an asset</button></div>';
 h+='<h2 class="noprint">Export</h2><div class="card noprint"><p class="meta" style="margin-top:0">Save a snapshot for you or an accountant. It makes a new spreadsheet and a PDF in PT_Receipts/'+y+'. Nothing existing is changed.</p><div class="acts"><button class="btn pri" data-act="export">Save snapshot to Drive</button><button class="btn" data-act="print">Print or save as PDF</button></div><div id="xres"></div></div>';
 return h}
function assetSheet(){sheet('<h3>Add an asset</h3><p class="meta">The group sets the useful life. You choose it; the app only does the arithmetic.</p><label class="field"><span>Name</span><input id="an"></label><div class="grid2"><label class="field"><span>Bought on</span><input id="aa" type="date"></label><label class="field"><span>Cost (Rp)</span><input id="ac" inputmode="numeric"></label></div>'+
 '<label class="field"><span>Group</span><select id="ag">'+GROUPS.map(function(g){return '<option value="'+g[0]+'" data-life="'+g[1]+'">'+g[0]+' ('+g[1]+' years)</option>'}).join('')+'</select></label><label class="field"><span>Note (optional)</span><input id="ao"></label><div class="acts"><button class="btn pri" data-act="asset-save">Add asset</button><button class="btn link" data-act="shut">Cancel</button></div><div id="eerr"></div>')}
/* ---------- settings ---------- */
function settingsSheet(){sheet('<h3>Settings</h3><p class="meta">'+(DEMO?'You are looking at sample data. Nothing is saved anywhere.':CFG.url?'Connected to your Apps Script.':'Not connected.')+'</p>'+connectFields()+
 '<div class="acts"><button class="btn pri" data-act="connect">'+(CFG.url?'Save and reload':'Connect')+'</button>'+(DEMO?'<button class="btn" data-act="demo-off">Leave sample data</button>':'<button class="btn" data-act="demo">Show sample data</button>')+(CFG.url?'<button class="btn" data-act="disconnect">Disconnect this device</button>':'')+'</div>'+
 (CFG.url&&!DEMO?'<p class="small" style="margin-top:16px">To connect another device, open this link there: <a href="'+esc(location.origin+location.pathname+'#connect='+encodeURIComponent(btoa(JSON.stringify({url:CFG.url,token:CFG.token}))))+'">connect link</a>. Anyone with the link can read your books, so only open it on your own devices.</p>':'')+'<div id="eerr"></div>')}
/* ---------- sheet helpers ---------- */
function sheet(html){shut();var s=document.createElement('div');s.className='scrim';s.innerHTML='<div class="sheet" role="dialog" aria-modal="true">'+html+'</div>';s.addEventListener('click',function(e){if(e.target===s)shut()});document.body.appendChild(s);var f=s.querySelector('input,select,button');if(f&&f.tagName!=='BUTTON'&&window.matchMedia&&matchMedia('(pointer:fine)').matches)f.focus()}
function shut(){var s=$('.scrim');if(s)s.remove()}
function showErr(m){var e=$('#eerr');if(e)e.innerHTML='<div class="note err" role="alert">'+esc(m)+'</div>';else toast(m,5000)}
document.addEventListener('keydown',function(e){if(e.key==='Escape')shut()});
/* ---------- taps ---------- */
document.addEventListener('click',function(e){var b=e.target.closest('[data-act]');if(!b)return;var a=b.dataset.act,it=b.dataset.id?findItem(b.dataset.id):null;
 if(b.tagName==='A')e.preventDefault();
 switch(a){
 case 'settings':return settingsSheet();
 case 'shut':return shut();
 case 'reload':return load();
 case 'demo':setDemo(true);shut();return load();
 case 'demo-off':setDemo(false);shut();S.loaded=false;DATA.inbox=[];render();if(CFG.url)load();return;
 case 'disconnect':CFG={url:'',token:''};saveCfg();shut();S.loaded=false;render();return;
 case 'connect':var u=$('#cu').value.trim(),t=$('#ct').value.trim();
  if(!/^https:\/\/script\.google(usercontent)?\.com\//.test(u)){showErr('The address should start with https://script.google.com/');return}
  if(!t){showErr('Add the secret code.');return}
  CFG={url:u,token:t};saveCfg();setDemo(false);shut();S.loaded=false;return load();
 case 'cat':if(!it)return;it.cat=b.dataset.v;it.desc=it.kind==='bank'?it.desc:descFor(it.cat,it.vendor);return refreshItem(it);
 case 'btype':if(!it)return;it.type=b.dataset.v;it.cat=it.type==='EXPENSE'?(suggestCat(it.remark)||''):catForType(it.type);return refreshItem(it);
 case 'confirm':if(it)doConfirm(it);return;
 case 'dismiss':if(it)doDismiss(it,b.dataset.why);return;
 case 'ai':if(it)doAi(it);return;
 case 'edit':if(it)editSheet(it);return;
 case 'edsave':case 'edkeep':if(!it)return;var er=readEdit(it);if(er)return showErr(er);shut();refreshItem(it);if(a==='edsave')doConfirm(it);return;
 case 'mprev':case 'mnext':var ms=months(),i=ms.indexOf(S.ym)+(a==='mprev'?-1:1);if(ms[i])S.ym=ms[i];return render();
 case 'filter':S.filter=b.dataset.v;return render();
 case 'cat-open':S.open[b.dataset.k]=!S.open[b.dataset.k];return render();
 case 'year':S.year=b.dataset.v;return render();
 case 'newtx':return newTxSheet(b.dataset.type);
 case 'newtx-save':var ty=b.dataset.type,d=$('#nd').value,am=Number(String($('#na').value).replace(/[^\d]/g,''));
  if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return showErr('Add the date.');if(!(am>0))return showErr('Add the amount.');b.disabled=true;
  api.post('tx',{type:ty,category:catForType(ty)||'Director_Payable',date:d,gross:am,method:'Bank_PT',desc:$('#nn').value.trim()}).then(function(j){b.disabled=false;if(j&&j.ok){DATA.tx.push(toTx(j.row));shut();render();toast('Added to the ledger.')}else showErr(why(j))});return;
 case 'close-open':S.closeOpen=S.closeOpen===b.dataset.v?'':b.dataset.v;return render();
 case 'ck':return ckSheet(b.dataset.m,b.dataset.i);
 case 'ck-set':return setClose(b.dataset.m,[b.dataset.i],b.dataset.v,($('#cn')||{}).value,b);
 case 'ck-all':var open=closeState(b.dataset.m).items.filter(function(x){return x.status==='open'}).map(function(x){return x.id});if(open.length)setClose(b.dataset.m,open,'done','',b);return;
 case 'asset':return assetSheet();
 case 'asset-save':var nm=$('#an').value.trim(),ad=$('#aa').value,co=Number(String($('#ac').value).replace(/[^\d]/g,'')),g=$('#ag'),life=+g.selectedOptions[0].dataset.life;
  if(!nm)return showErr('Add a name.');if(!/^\d{4}-\d{2}-\d{2}$/.test(ad))return showErr('Add the date it was bought.');if(!(co>0))return showErr('Add the cost.');b.disabled=true;
  api.post('asset',{name:nm,acquired:ad,cost:co,group:g.value,life:life,note:$('#ao').value.trim()}).then(function(j){b.disabled=false;if(j&&j.ok){DATA.assets.push({id:j.row[0],name:j.row[1],acquired:String(j.row[2]).slice(0,10),cost:+j.row[3],group:j.row[4],life:+j.row[5],note:j.row[6]});shut();render();toast('Asset added.')}else showErr(why(j))});return;
 case 'export':b.disabled=true;b.textContent='Saving…';var x=$('#xres');
  api.post('export',{year:S.year,sheets:exportSheets(+S.year)}).then(function(j){b.disabled=false;b.textContent='Save snapshot to Drive';
   if(j&&j.ok)x.innerHTML=j.demo?'<div class="note">Sample data: in your real app this saves a spreadsheet and a PDF in Drive.</div>':'<div class="note">Saved. <a href="'+esc(j.sheetUrl)+'" target="_blank" rel="noopener">Open the spreadsheet</a> · <a href="'+esc(j.pdfUrl)+'" target="_blank" rel="noopener">Open the PDF</a></div>';
   else x.innerHTML='<div class="note err" role="alert">'+esc(why(j,'No snapshot was made.'))+'</div>'});return;
 case 'print':return window.print();
 }});
/* ---------- loading ---------- */
function load(){S.loading=true;S.err='';render();
 return api.load().then(function(j){S.loading=false;
  if(j&&j.ok){setData(j);S.loaded=true;S.at=Date.now();try{if(!DEMO)localStorage.setItem('ahu-cache',JSON.stringify({at:S.at,j:j}))}catch(e){}}
  else S.err=why(j,'Showing what was loaded before.').replace(/ Nothing was saved\./,'');
  render()})}
function boot(){if(!DEMO&&CFG.url){try{var c=JSON.parse(localStorage.getItem('ahu-cache')||'null');if(c&&c.j){setData(c.j);S.loaded=true;S.at=c.at}}catch(e){}}
 route();if(DEMO||CFG.url)load();
 if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(function(){})}
