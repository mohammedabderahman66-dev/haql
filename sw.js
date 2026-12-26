const C='haql-v4',F=['./','index.html','crypto.js','app.js','style.css','manifest.json','icon.svg','icon-192.png','icon-512.png','fonts/readex-pro-arabic-400-normal.woff2','fonts/readex-pro-arabic-600-normal.woff2','fonts/readex-pro-latin-400-normal.woff2','fonts/readex-pro-latin-600-normal.woff2'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const x=r.clone();caches.open(C).then(c=>c.put(e.request,x))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
