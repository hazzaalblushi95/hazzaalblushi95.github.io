/* v3 — 2026-12-15: HTML network-first + cache fallback, assets cache-first, instant takeover */
importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js');

var VERSION = 'v3';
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

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  var isHTML = req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') >= 0;

  if (isHTML) {
    event.respondWith((async function () {
      try {
        var fresh = await fetch(req, { cache: 'no-store' });
        try { var c = await caches.open(CACHE); c.put(req, fresh.clone()); } catch (e) {}
        return fresh;
      } catch (err) {
        var hit = await caches.match(req);
        if (hit) return hit;
        var home = await caches.match('/');
        if (home) return home;
        throw err;
      }
    })());
    return;
  }

  if (/\.(css|js|mjs|jpg|jpeg|png|svg|webp|gif|woff2?|ttf|mp3|json)$/i.test(url.pathname)) {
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

self.addEventListener('push', function (event) {
  var data = {};
  try { data = event.data ? event.data.json() : {}; } catch (err) { data = { title: 'هزاع البلوشي', body: '' }; }
  event.waitUntil(self.registration.showNotification(data.title || 'هزاع البلوشي', {
    body: data.body || '', icon: 'assets/logo-square.png', badge: 'assets/favicon-64.png'
  }));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var target = '/';
  event.waitUntil((async function () {
    var all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (var i = 0; i < all.length; i++) {
      if (all[i].url.indexOf(self.location.origin) === 0 && 'focus' in all[i]) {
        try { await all[i].navigate(target); } catch (e) {}
        return all[i].focus();
      }
    }
    return self.clients.openWindow(target);
  })());
});
