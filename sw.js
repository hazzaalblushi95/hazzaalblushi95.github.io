/* v2 — 2026-12-15: notification clicks always open the home page */
/* Service worker for Hazza Al Blushi — present so the site can receive web push.
   OneSignal hook point: once the OneSignal app is created, import their worker
   with importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js')
   at the top of this file, or serve their worker at this path instead. */
importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js');
self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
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
