/* Sample data for trying the app and for tests. Every name and number here is made up. Nothing is sent anywhere. */
var Demo=(function(){
 var seed=7;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
 function uid(){return 'demo-'+Math.floor(rnd()*1e9).toString(36)+Math.floor(rnd()*1e9).toString(36)}
 function rcptSvg(label,color){return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="160"><rect width="120" height="160" fill="#fbfaf6"/><rect x="14" y="16" width="70" height="9" rx="3" fill="'+color+'"/>'+[40,54,68,82,96].map(function(y){return '<rect x="14" y="'+y+'" width="'+(50+((y*7)%40))+'" height="5" rx="2" fill="#d8d4c8"/>'}).join('')+'<rect x="14" y="124" width="92" height="9" rx="3" fill="#57534a"/><text x="14" y="150" font-family="sans-serif" font-size="11" fill="#8a8578">'+label+'</text></svg>')}
 var spots=[['Warung Kopi Senja','Meeting_Expense',85000],['Rumah Makan Sederhana','Meeting_Expense',240000],['SPBU Jl. Merdeka','Fuel_Expense',300000],['Bengkel Maju Jaya','Vehicle_Maintenance_Expense',650000],['Parkir Mall Kota','Toll_Parking_Expense',15000],['Kurir Cepat','Logistics_Expense',42000],['Toko Alat Kantor','Office_Expense',128000],['Paket Data Seluler','Internet_Utilities_Expense',150000],['Kereta Antarkota','Ticket_Expense',350000]];
 var tx=[],close=[],assets=[],inbox=[],log={};
 function add(date,type,cat,gross,wh,method,desc,url){var d=date;tx.push([uid(),d,type,cat,gross,wh||0,gross-(wh||0),method,desc,url||'',+d.slice(5,7),+d.slice(0,4),'1/1/2026 9:00:00'])}
 for(var m=1;m<=12;m++){var ym='2026-'+p2(m);
  var inc=4000000+Math.round(rnd()*3000000);add(ym+'-05','INCOME','Commission_Revenue',inc,Math.round(inc*0.02),'Bank_PT','Commission from sample client');
  if(m<=11){add(ym+'-09','SALARY','Payroll_Expense',4700000,10000,'','Salary sample staff');add(ym+'-09','SALARY_PAYMENT','Director_Payable',4690000,0,'Bank_PT','Salary paid sample staff');add(ym+'-16','LOAN_PAYMENT','Loan_Payable',6200000,0,'Bank_PT','Loan installment '+m+' of 36')}
  if(m%2===0)add(ym+'-12','DIRECTOR_WITHDRAWAL','Director_Payable',3000000,0,'Bank_PT','Director withdrawal');
  add(ym+'-28','EXPENSE','Bank_Fee_Expense',23000,0,'Bank_PT','Monthly bank fee');
  if(m<=11)add(ym+'-01','EXPENSE','Toll_Parking_Expense',1200000+Math.round(rnd()*400)*1000,0,'Personal_Card','Toll top-ups for the month');
  var k=3+Math.floor(rnd()*5);for(var i=0;i<k;i++){var s=spots[Math.floor(rnd()*spots.length)],day=1+Math.floor(rnd()*(m===12?10:27));add(ym+'-'+p2(day),'EXPENSE',s[1],Math.round(s[2]*(0.7+rnd()*0.8)/500)*500,0,'Personal_Card',s[0],'https://drive.google.com/')}
 }
 add('2026-06-20','DIRECTOR_REIMBURSE','Director_Payable',5000000,0,'Bank_PT','Paid back to director');
 tx.sort(function(a,b){return a[1]<b[1]?-1:a[1]>b[1]?1:0});
 for(var c=1;c<=9;c++)['salaries','kur','toll','bank','receipts','pph21dep','pph21rep'].forEach(function(it){close.push(['1/1/2026 9:00:00','2026-'+p2(c),it,'done',''])});
 close.push(['1/1/2026 9:00:00','2026-10','bank','done','']);
 assets.push(['demo-a1','Sample laptop','2025-03-10',18000000,'Group 1',4,'Sample only','1/1/2026 9:00:00']);
 inbox=[
  {kind:'receipt',id:'demo-r1',name:'2026-12-11 Warung Kopi Senja 96500.jpg',date:'2026-12-11',vendor:'Warung Kopi Senja',amount:96500,added:'2026-12-11',thumb:rcptSvg('Kopi Senja','#c9a227')},
  {kind:'receipt',id:'demo-r2',name:'2026-12-10 SPBU Jl. Merdeka 300000.jpg',date:'2026-12-10',vendor:'SPBU Jl. Merdeka',amount:300000,added:'2026-12-10',thumb:rcptSvg('SPBU','#d2562a')},
  {kind:'receipt',id:'demo-r3',name:'IMG_4471.jpg',date:'',vendor:'',amount:0,added:'2026-12-13',thumb:rcptSvg('IMG_4471','#7b6bd6')},
  {kind:'bank',id:'demo-b1',date:'2026-12-12',amount:4000000,what:'TRANSFER DANA',remark:'Director withdrawal',added:'2026-12-12'},
  {kind:'receipt',id:'demo-r4',name:'2026-12-10 SPBU Jl. Merdeka 300000 (1).jpg',date:'2026-12-10',vendor:'SPBU Jl. Merdeka',amount:300000,added:'2026-12-10',thumb:rcptSvg('SPBU','#d2562a')}];
 var mt=tx.filter(function(r){return r[1]==='2026-12-28'&&r[2]==='EXPENSE'})[0];
 if(mt)inbox.push({kind:'receipt',id:'demo-r5',name:'2026-12-28 Monthly bank fee 23000.jpg',date:'2026-12-28',vendor:'Bank fee',amount:23000,added:'2026-12-28',thumb:rcptSvg('Bank fee','#2e7d5b')});
 function dash(){var b=0;tx.forEach(function(r){if(r[7]==='Bank_PT')b+=(r[2]==='INCOME'?r[6]:-r[6])});
  var dp=0;tx.forEach(function(r){if(r[7]==='Personal_Card')dp+=r[6];if(r[2]==='DIRECTOR_REIMBURSE')dp-=r[6]});
  return {'Bank PT':'58,400,000','Director Payable':rp(dp).replace('Rp ',''),'Loan Payable':'120,000,000','PPh21 Payable':'110,000'}}
 function ok(o){return new Promise(function(r){setTimeout(function(){r(o)},250)})}
 function row(o,method){var g=Number(o.gross||o.amount),w=Number(o.withholding||0),r=[uid(),o.date,o.type||'EXPENSE',o.category,g,w,g-w,method||o.method||'',o.desc||'',o.fileUrl||'',+o.date.slice(5,7),+o.date.slice(0,4),'now'];tx.push(r);return r}
 function handle(method,p){
  if(method==='GET'){
   if(p.action==='thumb'){var it=inbox.filter(function(x){return x.id===p.id})[0];return ok({ok:true,data:it?it.thumb:''})}
   return ok({ok:true,version:1,ai:true,demo:true,warnings:[],tx:tx.slice(),close:close.slice(),assets:assets.slice(),dash:dash(),
    inbox:inbox.filter(function(x){return !log[x.id]}).map(function(x){var y=Object.assign({},x);delete y.thumb;y.url='#';return y})})}
  var a=p.action;
  if(a==='confirm'){if(log[p.sourceId])return ok({error:'done'});if(!(p.amount>0))return ok({error:'server',message:'Amount must be more than 0.'});var r=row({date:p.date,type:'EXPENSE',category:p.category,gross:p.amount,desc:p.desc,fileUrl:'#'},p.method||'Personal_Card');log[p.sourceId]='filed';return ok({ok:true,row:r})}
  if(a==='bank'){if(log[p.sourceId])return ok({error:'done'});var r2=row({date:p.date,type:p.type,category:p.category,gross:p.amount,desc:p.desc},'Bank_PT');log[p.sourceId]='logged';return ok({ok:true,row:r2})}
  if(a==='dismiss'){log[p.sourceId]=p.why;return ok({ok:true})}
  if(a==='tx')return ok({ok:true,row:row(p)});
  if(a==='close'){var rows=[].concat(p.items||[p.item]).map(function(it){var x=['now',p.month,it,p.status,p.note||''];close.push(x);return x});return ok({ok:true,rows:rows})}
  if(a==='asset'){var ar=['demo-'+uid(),p.name,p.acquired,Number(p.cost),p.group,Number(p.life),p.note||'','now'];assets.push(ar);return ok({ok:true,row:ar})}
  if(a==='read'){var it2=inbox.filter(function(x){return x.id===p.sourceId})[0];return ok({ok:true,date:'2026-12-13',vendor:'Toko Alat Kantor',amount:128000,items:'Paper and pens',category:'Office_Expense'})}
  if(a==='export')return ok({ok:true,sheetUrl:'#',pdfUrl:'#',demo:true});
  return ok({error:'bad-request',message:'Unknown action'})}
 return {handle:handle}
})();
