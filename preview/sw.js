/* v5 — 2026-12-15: self-destruct. The old caching worker is retired for good. */
self.addEventListener('install', function(){ self.skipWaiting(); });
self.addEventListener('activate', function(e){
  e.waitUntil((async function(){
    try { await self.registration.unregister(); } catch(err) {}
    try { var ks = await caches.keys(); await Promise.all(ks.map(function(k){ return caches.delete(k); })); } catch(err) {}
    try { var cs = await self.clients.matchAll({type:'window'}); cs.forEach(function(c){ try{ c.navigate(c.url); }catch(e){} }); } catch(err) {}
  })());
});
