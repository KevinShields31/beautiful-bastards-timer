// Network first, so updates show up right away; cached copy when offline.
const CACHE="bb-timer-v1";
const FILES=["./","index.html","parser.js","manifest.webmanifest","icon.svg","apple-touch-icon.png","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>{ self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))); });
self.addEventListener("activate",e=>e.waitUntil(
  caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("bb-timer-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())
));
self.addEventListener("fetch",e=>{
  const r=e.request;
  if(r.method!=="GET"||new URL(r.url).origin!==location.origin) return;
  // the screenshot reader is big and never changes: save it on first use
  if(r.url.includes("/ocr/")){
    e.respondWith(caches.match(r).then(c=>c||fetch(r).then(res=>{
      if(res.ok){ const copy=res.clone(); e.waitUntil(caches.open(CACHE).then(k=>k.put(r,copy))); }
      return res;
    })));
    return;
  }
  const fresh=fetch(r).then(res=>{
    if(res.ok){ const copy=res.clone(); e.waitUntil(caches.open(CACHE).then(c=>c.put(r,copy))); }
    return res;
  });
  const cached=()=>caches.match(r,{ignoreSearch:true});
  // weak gym signal: fall back to the saved copy after 2.5 s
  const slow=new Promise(ok=>setTimeout(ok,2500)).then(cached).then(c=>c||fresh);
  e.respondWith(Promise.race([fresh,slow]).catch(()=>cached().then(c=>c||Response.error())));
});
