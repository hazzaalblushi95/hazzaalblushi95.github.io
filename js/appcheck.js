/* appcheck.js — Firebase App Check (reCAPTCHA v3) for the RTDB counters.
   Disabled by default: set window.HAZZA_APPCHECK = {siteKey:'...', debugToken:false}
   before this file loads to turn it on. Nothing runs while it is unset. */
(function () {
  var cfg = window.HAZZA_APPCHECK;
  if (!cfg || !cfg.siteKey) return;

  function load(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.type = 'module'; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }

  (async function () {
    try {
      var appMod = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js');
      var acMod = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-check.js');
      var app = appMod.initializeApp({ projectId: 'hazza-site', databaseURL: 'https://hazza-site-default-rtdb.firebaseio.com' }, 'hazza');
      var ac = acMod.initializeAppCheck(app, {
        provider: new acMod.ReCaptchaV3Provider(cfg.siteKey),
        isTokenAutoRefreshEnabled: true
      });
      if (cfg.debugToken && /[?&]debug_appcheck=1/.test(location.search)) {
        self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
      }
      window.__hazzaAppCheck = ac;
    } catch (e) {}
  })();
})();
