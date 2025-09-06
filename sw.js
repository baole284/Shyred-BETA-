self.addEventListener('install', (e)=>{
  e.waitUntil((async()=>{
    const cache = await caches.open('app-shell-v1');
    await cache.addAll(['/','/index.html','/Music_Hub.html','/global-player.js','/ux-assist.js','/styles.css'].filter(Boolean));
    self.skipWaiting();
  })());
});
self.addEventListener('activate', (e)=>{ e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', (e)=>{
  const url = new URL(e.request.url);
  if (e.request.method!=='GET') return;
  if (url.origin===location.origin){
    e.respondWith((async()=>{
      const cache = await caches.open('app-shell-v1');
      const cached = await cache.match(e.request);
      const fetchAndCache = fetch(e.request).then(res=>{ if(res.ok) cache.put(e.request, res.clone()); return res; }).catch(()=> cached);
      return cached || fetchAndCache;
    })());
    return;
  }
  // For audio from other origins: try cache-then-network
  if (/\.mp3$|\.flac$|audio\//.test(url.href)){
    e.respondWith((async()=>{
      const cache = await caches.open('gp-audio-v1');
      const cached = await cache.match(e.request);
      try{
        const res = await fetch(e.request, {mode:'cors'});
        if (res && res.ok) cache.put(e.request, res.clone());
        return res;
      }catch{
        return cached || Response.error();
      }
    })());
  }
});
