/* turns the Sheet's rows into what each screen shows. No judging of what is deductible: it only sorts and adds up. */
var DATA={tx:[],close:[],assets:[],inbox:[],dash:{},ai:false,warnings:[]};
var CAT={Meeting_Expense:'Food & meetings',Fuel_Expense:'Fuel',Toll_Parking_Expense:'Toll & parking',Vehicle_Maintenance_Expense:'Car maintenance',
 Logistics_Expense:'Logistics',Ticket_Expense:'Tickets',Travel_Expense:'Travel',Internet_Utilities_Expense:'Internet & phone',Office_Expense:'Office',
 Bank_Fee_Expense:'Bank fees',Other_Expense:'Other',Payroll_Expense:'Salaries',Commission_Revenue:'Commission income',Director_Payable:'Director account',Loan_Payable:'KUR loan'};
var PICK_CATS=['Meeting_Expense','Fuel_Expense','Toll_Parking_Expense','Vehicle_Maintenance_Expense','Logistics_Expense','Ticket_Expense','Travel_Expense','Internet_Utilities_Expense','Office_Expense','Bank_Fee_Expense','Other_Expense'];
var TYPE={INCOME:'Income',EXPENSE:'Expense',SALARY:'Salary booked',SALARY_PAYMENT:'Salary paid out',LOAN_PAYMENT:'KUR payment',DIRECTOR_WITHDRAWAL:'Director withdrawal',DIRECTOR_REIMBURSE:'Paid back to you'};
function catLabel(c){return CAT[c]||String(c||'No category').replace(/_Expense$|_Revenue$/,'').replace(/_/g,' ')}
function typeLabel(t){return TYPE[t]||String(t||'').toLowerCase().replace(/_/g,' ')}
function methodLabel(m){return m==='Personal_Card'?'Paid by you':m==='Bank_PT'?'PT bank':m||''}
function toTx(r){return {id:r[0],date:String(r[1]||'').slice(0,10),type:String(r[2]||''),cat:String(r[3]||''),gross:Number(r[4])||0,wh:Number(r[5])||0,net:Number(r[6])||0,method:String(r[7]||''),desc:String(r[8]||''),url:String(r[9]||'')}}
function setData(j){DATA={tx:(j.tx||[]).map(toTx).filter(function(t){return /^\d{4}-\d{2}-\d{2}$/.test(t.date)}),
 close:(j.close||[]).map(function(r){return {at:r[0],month:String(r[1]).replace(/^'/,''),item:r[2],status:r[3],note:r[4]}}),
 assets:(j.assets||[]).map(function(r){return {id:r[0],name:r[1],acquired:String(r[2]).slice(0,10),cost:Number(r[3])||0,group:r[4],life:Number(r[5])||0,note:r[6]}}),
 inbox:j.inbox||[],dash:j.dash||{},ai:!!j.ai,demo:!!j.demo,warnings:j.warnings||[]};
 DATA.inbox.forEach(prepItem)}
/* ---------- inbox ---------- */
var KEYW=[[/spbu|pertamina|shell|bp akr|vivo|bensin|pertalite|pertamax/i,'Fuel_Expense'],[/\btol\b|toll|e-?toll|flazz|parkir|parking|travoy/i,'Toll_Parking_Expense'],
 [/bengkel|service|servis|ban |oli|aki|car wash|cuci mobil|auto ?2000|shop ?drive/i,'Vehicle_Maintenance_Expense'],[/jne|j&t|jnt|sicepat|anteraja|gosend|grab ?express|lalamove|paxel|pos indonesia|kurir|cargo|ekspedisi/i,'Logistics_Expense'],
 [/tiket|ticket|kai|kereta|whoosh|garuda|citilink|lion|air ?asia|batik|pelni|bus/i,'Ticket_Expense'],[/hotel|airbnb|traveloka|tiket\.com|agoda|inn\b|resort|villa/i,'Travel_Expense'],
 [/telkomsel|indosat|xl|smartfren|indihome|biznet|esim|internet|pulsa|data/i,'Internet_Utilities_Expense'],[/atk|gramedia|office|kantor|print|fotocopy|kertas/i,'Office_Expense'],
 [/kopi|coffee|cafe|resto|restaurant|warung|bakso|mie|ramen|seafood|bubur|sate|rumah makan|food|kitchen|bakery|joglo|dimsum|pizza|sushi/i,'Meeting_Expense']];
function suggestCat(vendor){if(!vendor)return '';var v=vendor.toLowerCase(),w=v.split(/[^a-z0-9]+/).filter(function(x){return x.length>=4});
 for(var i=DATA.tx.length-1;i>=0;i--){var t=DATA.tx[i];if(t.type!=='EXPENSE')continue;var d=t.desc.toLowerCase();if(d.indexOf(v)>-1||w.length&&w.every(function(x){return d.indexOf(x)>-1}))return t.cat}
 for(var k=0;k<KEYW.length;k++)if(KEYW[k][0].test(vendor))return KEYW[k][1];return ''}
function descFor(cat,vendor){var base={Meeting_Expense:'Meeting expense',Fuel_Expense:'Fuel expense',Toll_Parking_Expense:'Toll & parking',Vehicle_Maintenance_Expense:'Car maintenance',Logistics_Expense:'Logistics',Ticket_Expense:'Ticket',Travel_Expense:'Travel',Internet_Utilities_Expense:'Internet & phone',Office_Expense:'Office supplies',Bank_Fee_Expense:'Bank fee',Other_Expense:'Expense'}[cat]||'Expense';
 return vendor?base+' – '+vendor:base}
function bankGuess(remark){var r=String(remark||'');
 if(/withdraw|tarik|prive|pribadi|personal/i.test(r))return 'DIRECTOR_WITHDRAWAL';if(/kur|angsuran|pinjaman|loan|cicilan/i.test(r))return 'LOAN_PAYMENT';
 if(/gaji|salary|payroll/i.test(r))return 'SALARY_PAYMENT';if(/reimb|ganti|bayar balik|payback/i.test(r))return 'DIRECTOR_REIMBURSE';return ''}
function catForType(t){var last=null;DATA.tx.forEach(function(x){if(x.type===t)last=x.cat});return last||{DIRECTOR_WITHDRAWAL:'Director_Payable',DIRECTOR_REIMBURSE:'Director_Payable',SALARY_PAYMENT:'Director_Payable',LOAN_PAYMENT:'Loan_Payable',INCOME:'Commission_Revenue'}[t]||''}
function prepItem(it){
 if(it._prep)return;it._prep=1;
 if(it.kind==='receipt'){it.cat=suggestCat(it.vendor);it.method='Personal_Card';it.desc=descFor(it.cat,it.vendor)}
 else{it.type=bankGuess(it.remark);it.cat=it.type?catForType(it.type):'';it.desc=it.remark||'BCA transfer'}
 it.match=it.date&&it.amount?DATA.tx.filter(function(t){return t.date===it.date&&Math.round(t.gross)===Math.round(it.amount)})[0]||null:null;
 var stem=String(it.name||'').replace(/\s*\(\d+\)(?=\.\w+$)/,'');
 it.dupOf=it.kind==='receipt'?(DATA.inbox.filter(function(o){return o!==it&&o.kind==='receipt'&&String(o.name).replace(/\s*\(\d+\)(?=\.\w+$)/,'')===stem&&(!it.size||o.size===it.size)&&DATA.inbox.indexOf(o)<DATA.inbox.indexOf(it)})[0]||null):null}
function inboxSorted(){var rank=function(i){return i.dupOf?3:i.match?2:(!i.amount||!i.date)?1:0};return DATA.inbox.slice().sort(function(a,b){return rank(a)-rank(b)||String(b.date||b.added).localeCompare(String(a.date||a.added))})}
/* ---------- ledger ---------- */
function months(){var s={};DATA.tx.forEach(function(t){s[t.date.slice(0,7)]=1});s[today().slice(0,7)]=1;return Object.keys(s).sort()}
function txIn(prefix,f){return DATA.tx.filter(function(t){return t.date.indexOf(prefix)===0&&(!f||f(t))})}
function byCat(list){var g={};list.forEach(function(t){(g[t.cat]=g[t.cat]||[]).push(t)});return Object.keys(g).map(function(k){return {cat:k,rows:g[k].sort(function(a,b){return a.date<b.date?-1:1}),total:sum(g[k],function(t){return t.gross})}}).sort(function(a,b){return b.total-a.total})}
/* ---------- monthly close ---------- */
var CLOSE_ITEMS=[
 {id:'salaries',label:'Salaries paid',due:function(ym){return lastDay(ym)},auto:function(ym){return txIn(ym,function(t){return t.type==='SALARY_PAYMENT'||t.type==='SALARY'}).length>0}},
 {id:'kur',label:'KUR installment paid',due:function(ym){return ym+'-16'},auto:function(ym){return txIn(ym,function(t){return t.type==='LOAN_PAYMENT'}).length>0}},
 {id:'toll',label:'Toll top-ups booked',due:function(ym){return ymAdd(ym,1)+'-05'},auto:function(ym){return txIn(ym,function(t){return t.cat==='Toll_Parking_Expense'}).length>0}},
 {id:'receipts',label:'Receipts complete',due:function(ym){return ymAdd(ym,1)+'-10'},auto:null},
 {id:'bank',label:'Bank statement matched',due:function(ym){return ymAdd(ym,1)+'-10'},auto:null},
 {id:'pph21dep',label:'PPh21 deposited',due:function(ym){return ymAdd(ym,1)+'-15'},auto:null},
 {id:'pph21rep',label:'PPh21 report filed',due:function(ym){return ymAdd(ym,1)+'-20'},auto:null}];
function closeMonths(){var t=today().slice(0,7),y=t.slice(0,4),ms=months().filter(function(m){return m<=t&&m>=y+'-01'});
 if(!ms.length||ms[0]>y+'-01')ms.unshift(y+'-01');var out=[],m=ms[0];while(m<=t){out.push(m);m=ymAdd(m,1)}return out.reverse()}
function closeState(ym){var td=today(),log={};
 DATA.close.forEach(function(c){if(c.month===ym)log[c.item]=c});
 var items=CLOSE_ITEMS.map(function(d){var l=log[d.id],due=d.due(ym),st,src='';
  if(l&&l.status!=='open'){st=l.status;src='you'}else if(!l&&d.auto&&d.auto(ym)){st='done';src='ledger'}else st='open';
  var extra='';if(d.id==='receipts'){var n=DATA.inbox.filter(function(i){return i.kind==='receipt'&&!i.dupOf&&!i.match&&String(i.date).slice(0,7)===ym}).length;if(n&&st==='open')extra=n+' from this month still in the inbox'}
  return {id:d.id,label:d.label,due:due,status:st,src:src,late:st==='open'&&td>due,note:l&&l.note||'',extra:extra}});
 return {ym:ym,items:items,late:items.filter(function(i){return i.late}).length,open:items.filter(function(i){return i.status==='open'}).length}}
function lateCount(){return sum(closeMonths().map(closeState),function(s){return s.late})}
/* ---------- tax year ---------- */
var GROUPS=[['Group 1',4],['Group 2',8],['Group 3',16],['Group 4',20],['Building (permanent)',20],['Building (non-permanent)',10]];
function depFor(a,y){/* straight line, by month from the month it was bought. Shown for information; you choose the group. */
 if(!a.cost||!a.life||!/^\d{4}-\d{2}/.test(a.acquired))return {year:0,acc:0,book:a.cost};
 var start=(+a.acquired.slice(0,4))*12+(+a.acquired.slice(5,7))-1,per=a.cost/(a.life*12),end=start+a.life*12;
 var yS=y*12,yE=y*12+12,inY=Math.max(0,Math.min(yE,end)-Math.max(yS,start)),upto=Math.max(0,Math.min(yE,end)-start);
 return {year:Math.round(per*inY),acc:Math.round(per*upto),book:Math.round(a.cost-per*upto)}}
function taxYear(y){var L=txIn(String(y)),inc=L.filter(function(t){return t.type==='INCOME'}),exp=L.filter(function(t){return t.type==='EXPENSE'}),sal=L.filter(function(t){return t.type==='SALARY'});
 var assets=DATA.assets.filter(function(a){return a.acquired.slice(0,4)<=String(y)}).map(function(a){return Object.assign({dep:depFor(a,y)},a)});
 var moves=['LOAN_PAYMENT','SALARY_PAYMENT','DIRECTOR_WITHDRAWAL','DIRECTOR_REIMBURSE'].map(function(t){var r=L.filter(function(x){return x.type===t});return {type:t,count:r.length,total:sum(r,function(x){return x.gross})}}).filter(function(m){return m.count});
 var other=L.filter(function(t){return !TYPE[t.type]});
 var r={year:y,income:{gross:sum(inc,function(t){return t.gross}),wh:sum(inc,function(t){return t.wh}),net:sum(inc,function(t){return t.net}),count:inc.length},
  exp:byCat(exp),expTotal:sum(exp,function(t){return t.gross}),payroll:{gross:sum(sal,function(t){return t.gross}),wh:sum(sal,function(t){return t.wh}),count:sal.length},
  assets:assets,dep:sum(assets,function(a){return a.dep.year}),moves:moves,other:other,months:{}};
 r.listed=r.expTotal+r.payroll.gross+r.dep;
 return r}
function years(){var s={};DATA.tx.forEach(function(t){s[t.date.slice(0,4)]=1});s[today().slice(0,4)]=1;return Object.keys(s).sort().reverse()}
function exportSheets(y){var t=taxYear(y),S=[['Line','Amount (Rp)','Note']];
 S.push(['Commission income (gross)',t.income.gross,t.income.count+' entries']);S.push(['PPh23 withheld by payers',t.income.wh,'']);S.push(['Income received (net)',t.income.net,'']);S.push(['','','']);
 t.exp.forEach(function(c){S.push([catLabel(c.cat),c.total,c.rows.length+' entries'])});S.push(['Expenses total',t.expTotal,'']);
 S.push(['Salaries booked (gross)',t.payroll.gross,'PPh21 withheld: '+t.payroll.wh]);S.push(['Depreciation (straight line, from the asset list)',t.dep,'Information only']);
 S.push(['Total of the cost lines above',t.listed,'You decide what is deductible']);S.push(['Income minus the cost lines above',t.income.gross-t.listed,'Before your own adjustments']);S.push(['','','']);
 t.moves.forEach(function(m){S.push([typeLabel(m.type)+' (balance move)',m.total,m.count+' entries'])});
 var T=[['ID','Date','Type','Category','Gross','Withholding','Net','Method','Desc','File_URL']];txIn(String(y)).forEach(function(x){T.push([x.id,x.date,x.type,x.cat,x.gross,x.wh,x.net,x.method,x.desc,x.url])});
 var A=[['Name','Acquired','Cost','Group','Life (years)','Depreciation '+y,'Accumulated end '+y,'Book value end '+y,'Note']];t.assets.forEach(function(a){A.push([a.name,a.acquired,a.cost,a.group,a.life,a.dep.year,a.dep.acc,a.dep.book,a.note||''])});
 return [{name:'Summary '+y,rows:S},{name:'Transactions '+y,rows:T},{name:'Fixed assets',rows:A}]}
