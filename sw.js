// Works offline: use the newest version when there's signal, the saved one when there isn't.
const C='lhc-3',FILES=['./','index.html','drills.js','logic.js','app.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('lhc-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
 const saved=()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('index.html'):Response.error()));
 const own=new URL(e.request.url).origin===location.origin,net=(own?fetch(e.request.url,{cache:'no-cache'}):fetch(e.request)).then(r=>{if(r.ok||r.type==='opaque'){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r});
 e.respondWith(Promise.race([net,new Promise((_,no)=>setTimeout(no,4000))]).catch(saved))});
