const C='store-v1';
const SHELL=['./','index.html','admin.html','manifest.webmanifest','admin.webmanifest'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));
});

self.addEventListener('activate',e=>{
  e.waitUntil(
    caches.keys()
      .then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x))))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('.apk'))return;
  if(u.pathname.endsWith('apps.json')){
    e.respondWith(
      fetch(r).then(x=>{const cp=x.clone();caches.open(C).then(c=>c.put(r,cp));return x})
        .catch(()=>caches.match(r))
    );
    return;
  }
  e.respondWith(
    caches.match(r).then(m=>{
      const n=fetch(r).then(x=>{const cp=x.clone();caches.open(C).then(c=>c.put(r,cp));return x}).catch(()=>m);
      return m||n;
    })
  );
});
