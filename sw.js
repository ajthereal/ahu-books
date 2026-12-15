// AHU Books offline shell. Only the app's own files are cached. Apps Script (your data) always goes to the network.
const V='ahu-v1';
const SHELL=['./','index.html','manifest.webmanifest','css/app.css','js/util.js','js/api.js','js/demo.js','js/model.js','js/ui.js','assets/fonts/gabarito-600.woff2','assets/fonts/gabarito-700.woff2','icons/icon-192.png','icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
// Network first for the app's own files (so a new version shows at once), cached copy when offline.
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==self.location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r})
  .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(m=>m||(e.request.mode==='navigate'?caches.match('./'):Response.error()))))});
