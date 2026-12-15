/* talks to your Apps Script. The address and secret code live only on this device (localStorage). */
var CFG={url:'',token:''};try{CFG=JSON.parse(localStorage.getItem('ahu-sync')||'null')||CFG}catch(e){}
var DEMO=false;try{DEMO=localStorage.getItem('ahu-demo')==='1'}catch(e){}
function saveCfg(){try{localStorage.setItem('ahu-sync',JSON.stringify(CFG))}catch(e){}}
function setDemo(on){DEMO=!!on;try{on?localStorage.setItem('ahu-demo','1'):localStorage.removeItem('ahu-demo')}catch(e){}}
/* plain words for every way a request can fail */
function why(j,what){what=what||'Nothing was saved.';
 if(!j)return 'No answer from your Apps Script. '+what;
 if(j.error==='offline')return 'You are offline. '+what;
 if(j.error==='network')return 'Could not reach your Apps Script. Check the address in Settings and your connection. '+what;
 if(j.error==='token')return 'The secret code does not match the one in Apps Script. '+what;
 if(j.error==='setup')return 'Apps Script has no secret code yet. Add TOKEN in Script properties. '+what;
 if(j.error==='not-json')return 'Apps Script sent a Google page instead of data. Usually the web app is not deployed for "Anyone", or Google asks you to allow access again. '+what;
 if(j.error==='busy')return 'Another save was running. Try again in a moment. '+what;
 if(j.error==='done')return 'This was already handled earlier, so nothing new was added.';
 if(j.error==='bad-request')return 'Apps Script is out of date. Paste the latest code, then Deploy, Manage deployments, Edit, New version. '+(j.message?'('+j.message+') ':'')+what;
 if(j.error==='no-ai'||j.error==='ai')return j.message||'AI reading is not available.';
 return 'Apps Script error'+(j.message?': '+String(j.message).slice(0,140):'')+'. '+what}
function call(method,params){
 if(DEMO)return Demo.handle(method,params);
 if(!CFG.url)return Promise.resolve({error:'network'});
 if(navigator.onLine===false)return Promise.resolve({error:'offline'});
 var req;
 if(method==='GET'){var q='?token='+encodeURIComponent(CFG.token);Object.keys(params||{}).forEach(function(k){q+='&'+k+'='+encodeURIComponent(params[k])});req=fetch(CFG.url+q)}
 else{var b=Object.assign({token:CFG.token},params);req=fetch(CFG.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(b)})}
 return req.then(function(r){return r.text()}).then(function(t){try{return JSON.parse(t)}catch(e){return {error:'not-json'}}},function(){return {error:'network'}})}
var api={
 load:function(){return call('GET',{action:'load'})},
 thumb:function(id){return call('GET',{action:'thumb',id:id})},
 post:function(action,o){return call('POST',Object.assign({action:action},o))}
};
