/* v4 — 2026-12-15: network-first for HTML, CSS and JS (never serve a stale mix); media stays cache-first */
importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js');

var VERSION = 'v4';
var CACHE = 'hazza-' + VERSION;

self.addEventListener('install', function (e) {
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    try {
      var keys = await caches.keys();
      await Promise.all(keys.map(function (k) {
        return (k !== CACHE && k.indexOf('hazza-') === 0) ? caches.delete(k) : Promise.resolve();
      }));
    } catch (err) {}
    try { await self.clients.claim(); } catch (err) {}
  })());
});

function netFirst(req) {
  return (async function () {
    try {
      var fresh = await fetch(req, { cache: 'no-store' });
      if (fresh && fresh.ok) {
        try { var c = await caches.open(CACHE); c.put(req, fresh.clone()); } catch (e) {}
      }
      return fresh;
    } catch (err) {
      var hit = await caches.match(req);
      if (hit) return hit;
      throw err;
    }
  })();
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  var isHTML = req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') >= 0;

  /* HTML, CSS and JS: always try the network first so a new deploy can never be
     mixed with an old stylesheet or script. */
  if (isHTML || /\.(css|js|mjs|json)$/i.test(url.pathname)) {
    event.respondWith(netFirst(req));
    return;
  }

  /* media and fonts: cache-first, they never change under the same URL */
  if (/\.(jpg|jpeg|png|svg|webp|gif|woff2?|ttf|mp3|mp4)$/i.test(url.pathname)) {
    event.respondWith((async function () {
      var hit = await caches.match(req);
      if (hit) return hit;
      var res = await fetch(req);
      if (res && res.ok) {
        try { var c = await caches.open(CACHE); c.put(req, res.clone()); } catch (e) {}
      }
      return res;
    })());
  }
});
