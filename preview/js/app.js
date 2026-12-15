/* Hazza Al Blushi — site behaviour: i18n, tabs, player, reveal. */
(function () {
  'use strict';

  var I18N = window.I18N || {};
  var DATA = window.SITE_DATA || { audio: [], prayer: [], video: [], duas: [], munajat: [] };
  var LANGS = ['ar', 'en', 'fr'];
  var RTL = { ar: true, en: false, fr: false };


  /* the account count in the ticker is read from the page, never hard-coded */
  var NUM_WORDS = {
    ar: {1: 'حساب واحد', 2: 'حسابان', 3: 'ثلاثة', 4: 'أربعة', 5: 'خمسة', 6: 'ستة', 7: 'سبعة', 8: 'ثمانية', 9: 'تسعة', 10: 'عشرة'},
    en: {1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten'},
    fr: {1: 'un', 2: 'deux', 3: 'trois', 4: 'quatre', 5: 'cinq', 6: 'six', 7: 'sept', 8: 'huit', 9: 'neuf', 10: 'dix'}
  };
  function accountCount() {
    var n = document.querySelectorAll('a.ch').length;
    return n || document.querySelectorAll('.ch').length;
  }
  function paintTicker() {
    var el = document.querySelector('[data-i18n="ui.ticker"]');
    if (!el) return;
    var lang = document.documentElement.getAttribute('lang') || 'ar';
    var n = accountCount();
    var w = (NUM_WORDS[lang] || NUM_WORDS.ar)[n] || String(n);
    var base = (I18N['ui.ticker'] || {})[lang] || el.textContent;
    el.textContent = base.indexOf('%N%') > -1 ? base.replace('%N%', w) : el.textContent;
  }

  /* ---------------- language ---------------- */
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  function applyLang(lang) {
    if (LANGS.indexOf(lang) < 0) lang = 'ar';
    var html = document.documentElement;
    html.setAttribute('lang', lang);
    html.setAttribute('dir', RTL[lang] ? 'rtl' : 'ltr');

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      var entry = I18N[key];
      if (!entry || !entry[lang]) return;
      el.textContent = entry[lang];
    });

    document.querySelectorAll('[data-i18n-attr]').forEach(function (el) {
      var spec = el.getAttribute('data-i18n-attr').split(':');
      var entry = I18N[spec[1]];
      if (entry && entry[lang]) el.setAttribute(spec[0], entry[lang]);
    });

    document.querySelectorAll('[data-t-ar]').forEach(function (el) {
      var v = el.getAttribute('data-t-' + lang);
      if (v) el.textContent = v;
    });

    var titleKey = document.body.getAttribute('data-title');
    if (titleKey && I18N[titleKey]) {
      var name = (I18N['site.name'] || {})[lang] || '';
      document.title = I18N[titleKey][lang] + ' · ' + name;
    }

    document.querySelectorAll('.lang button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang));
    });
    store('hazza-lang', lang);
    paintTicker();
    document.dispatchEvent(new CustomEvent('langchange', { detail: lang }));
  }

  document.querySelectorAll('.lang button').forEach(function (b) {
    b.addEventListener('click', function () { applyLang(b.getAttribute('data-lang')); });
  });

  /* ---------------- tab strip arrows ---------------- */
  function initTabArrows() {
    document.querySelectorAll('[data-tabs]').forEach(function (wrap) {
      var strip = wrap.querySelector('.tabs');
      var prev = wrap.querySelector('.tabs-arrow--prev');
      var next = wrap.querySelector('.tabs-arrow--next');
      if (!strip || !prev || !next) return;

      function maxScroll() { return strip.scrollWidth - strip.clientWidth; }
      function pos() { return Math.abs(strip.scrollLeft); }

      function update() {
        var over = maxScroll() > 4;
        var p = pos();
        prev.hidden = !over || p <= 2;
        next.hidden = !over || p >= maxScroll() - 2;
      }
      function step(dir) {
        var delta = Math.max(80, Math.round(strip.clientWidth * 0.7));
        var rtl = getComputedStyle(strip).direction === 'rtl';
        strip.scrollBy({ left: (dir * delta) * (rtl ? -1 : 1), behavior: 'smooth' });
      }
      next.addEventListener('click', function (e) { e.stopPropagation(); step(1); });
      prev.addEventListener('click', function (e) {
        e.stopPropagation();
        if (pos() <= Math.max(120, strip.clientWidth * 0.6)) {
          var rtl = getComputedStyle(strip).direction === 'rtl';
          strip.scrollTo({ left: 0, behavior: 'smooth' });
        } else step(-1);
      });
      strip.addEventListener('scroll', update, { passive: true });
      window.addEventListener('resize', update);
      document.addEventListener('langchange', function () { setTimeout(update, 120); });
      update();
    });
  }

  /* ---------------- mobile sheet ---------------- */
  var burger = document.querySelector('.burger');
  var sheet = document.querySelector('.sheet');
  if (burger && sheet) {
    burger.addEventListener('click', function () {
      var open = sheet.classList.toggle('open');
      burger.setAttribute('aria-expanded', String(open));
    });
    sheet.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { sheet.classList.remove('open'); });
    });
  }

  /* ---------------- header shadow ---------------- */
  var header = document.querySelector('.header');
  if (header) {
    var onScroll = function () { header.classList.toggle('stuck', window.scrollY > 4); };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------------- deep links to a tab (#panel-*) ---------------- */
  function applyTabHash() {
    var id = (location.hash || '').replace(/^#/, '');
    if (!id) return;
    var tab = document.querySelector('[role="tab"][aria-controls="' + id + '"]');
    if (tab) tab.click();
  }
  addEventListener('hashchange', applyTabHash);
  applyTabHash();

  /* ---------------- reveal ---------------- */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0, rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('.rv').forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll('.rv').forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------------- toast ---------------- */
  var toastEl = document.querySelector('.toast');
  var toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 2600);
  }
  function t(key, fb) {
    var lang = document.documentElement.getAttribute('lang') || 'ar';
    var entry = I18N[key];
    return (entry && entry[lang]) || (entry && entry.ar) || fb || '';
  }

  /* ---------------- tabs ---------------- */
  document.querySelectorAll('[data-tabs]').forEach(function (group) {
    var buttons = group.querySelectorAll('[role="tab"]');
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        buttons.forEach(function (b) { b.setAttribute('aria-selected', String(b === btn)); });
        if (btn.scrollIntoView) btn.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
        var id = btn.getAttribute('aria-controls');
        group.querySelectorAll('.panel').forEach(function (p) {
          p.hidden = p.id !== id;
        });
      });
    });
    (function tabsHint() {
      var strip = group.querySelector('.tabs');
      var hint = group.querySelector('.tabs-hint');
      if (!strip || !hint) return;
      function upd() {
        var remain = strip.scrollWidth - strip.clientWidth - Math.abs(strip.scrollLeft);
        hint.hidden = remain <= 6;
      }
      strip.addEventListener('scroll', upd, { passive: true });
      window.addEventListener('resize', upd);
      setTimeout(upd, 400);
      upd();
    })();

    var hash = (location.hash || '').replace('#', '');
    if (hash) {
      var want = group.querySelector('.panel#' + hash) || group.querySelector('.panel#' + hash.replace('-', ''));
      var map = { video: 'panel-video', audio: 'panel-audio', prayer: 'panel-prayer', kids: 'panel-kids', 'panel-video': 'panel-video', 'panel-audio': 'panel-audio', 'panel-prayer': 'panel-prayer', 'panel-kids': 'panel-kids' };
      var target = group.querySelector('.panel#' + (map[hash] || ''));
      if (target) {
        buttons.forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('aria-controls') === target.id)); });
        group.querySelectorAll('.panel').forEach(function (p) { p.hidden = p.id !== target.id; });
      }
    }
  });

  /* ---------------- player ---------------- */
  var player = document.querySelector('.player');
  var audio = document.getElementById('audio');
  var titleEl = document.querySelector('.player-title');
  var subEl = document.querySelector('.player-sub');
  var barEl = document.querySelector('.player-bar i');
  var timeEl = document.querySelector('.player-time');
  var playBtn = document.querySelector('.player-btn');
  var closeBtn = document.querySelector('.player-close');
  var current = null;

  function fmt(s) {
    if (!isFinite(s) || s < 0) s = 0;
    var m = Math.floor(s / 60), sec = Math.floor(s % 60);
    return m + ':' + (sec < 10 ? '0' : '') + sec;
  }

  function setIcon(playing) {
    if (!playBtn) return;
    playBtn.innerHTML = playing
      ? '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5-11-6.5Z"/></svg>';
  }

  function openPlayer(item) {
    if (!player) return;
    current = item;
    titleEl.textContent = item.title;
    subEl.textContent = item.sub || '';
    player.classList.add('on');
    barEl.style.width = '0%';
    timeEl.textContent = '0:00 / 0:00';
    setIcon(false);
    document.querySelectorAll('.rec').forEach(function (r) {
      r.classList.toggle('is-playing', r.dataset.id === item.id);
    });
  }

  function playItem(item) {
    openPlayer(item);
    if (!item.src) { toast(t('ui.no_audio')); return; }
    audio.src = item.src;
    audio.play().catch(function () { toast(t('ui.no_audio')); });
  }

  function allItems() {
    return DATA.audio.concat(DATA.prayer);
  }

  function itemById(id) {
    return allItems().filter(function (i) { return i.id === id; })[0];
  }

  document.querySelectorAll('.rec').forEach(function (row) {
    row.addEventListener('click', function () {
      var item = itemById(row.dataset.id);
      if (!item) return;
      if (current && current.id === item.id && audio && !audio.paused) { audio.pause(); return; }
      if (current && current.id === item.id && audio && audio.src) { audio.play(); return; }
      playItem(item);
    });
  });

  if (playBtn && audio) {
    playBtn.addEventListener('click', function () {
      if (!current) return;
      if (!current.src) { toast(t('ui.no_audio')); return; }
      if (audio.paused) audio.play(); else audio.pause();
    });
    audio.addEventListener('play', function () { setIcon(true); });
    audio.addEventListener('pause', function () { setIcon(false); });
    audio.addEventListener('timeupdate', function () {
      var p = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
      barEl.style.width = p + '%';
      timeEl.textContent = fmt(audio.currentTime) + ' / ' + fmt(audio.duration);
    });
  }
  if (closeBtn) {
    closeBtn.addEventListener('click', function () {
      if (audio) audio.pause();
      player.classList.remove('on');
      document.querySelectorAll('.rec').forEach(function (r) { r.classList.remove('is-playing'); });
      current = null;
    });
  }

  /* ---------------- theme ---------------- */
  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }
  function applyTheme(t, save) {
    document.documentElement.setAttribute('data-theme', t);
    document.querySelectorAll('.theme-btn').forEach(function (b) {
      b.setAttribute('aria-pressed', String(t === 'dark'));
      var k = t === 'dark' ? 'ui.theme_light' : 'ui.theme_dark';
      var e = I18N[k];
      var lang = document.documentElement.getAttribute('lang') || 'ar';
      if (e) b.setAttribute('aria-label', e[lang] || e.ar);
    });
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#111110' : '#F6F4EE');
    if (save) store('hazza-theme', t);
  }
  document.querySelectorAll('.theme-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      applyTheme(currentTheme() === 'dark' ? 'light' : 'dark', true);
    });
  });
  document.addEventListener('langchange', function () { applyTheme(currentTheme(), false); });


  /* ---------------- sign in (front-end only) ---------------- */
  var AUTH_KEY = 'hazza-auth';
  var loginBtn = document.querySelector('[data-login-open]');
  var userChip = document.querySelector('.user-chip');
  var modal = document.getElementById('login-modal');

  function authGet() {
    try { return JSON.parse(localStorage.getItem(AUTH_KEY) || 'null'); } catch (e) { return null; }
  }
  function authSet(v) {
    try { if (v) localStorage.setItem(AUTH_KEY, JSON.stringify(v)); else localStorage.removeItem(AUTH_KEY); } catch (e) {}
  }
  function paintAuth() {
    var a = authGet();
    if (loginBtn) loginBtn.hidden = !!a;
    if (!userChip) return;
    userChip.hidden = !a;
    if (!a) return;
    var nameEl = userChip.querySelector('.user-name');
    var avEl = userChip.querySelector('.user-av');
    var label = a.kind === 'guest' ? t('ui.guest') : (a.name || t('ui.login'));
    if (nameEl) nameEl.textContent = label;
    if (avEl) {
      if (a.picture) { avEl.style.backgroundImage = 'url("' + a.picture + '")'; avEl.textContent = ''; }
      else { avEl.style.backgroundImage = ''; avEl.textContent = (label || '?').trim().charAt(0); }
    }
    var out = userChip.querySelector('[data-logout]');
    if (out) out.setAttribute('aria-label', t('ui.logout'));
  }
  function openModal() { if (modal) { modal.hidden = false; document.body.classList.add('modal-open'); } }
  function closeModal() { if (modal) { modal.hidden = true; document.body.classList.remove('modal-open'); } }

  if (loginBtn) loginBtn.addEventListener('click', openModal);
  document.querySelectorAll('[data-login-close]').forEach(function (b) { b.addEventListener('click', closeModal); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
  document.querySelectorAll('[data-login-google]').forEach(function (b) {
    b.addEventListener('click', function () {
      /* Google OAuth comes later: swap this for the real redirect when the client id exists */
      authSet({ kind: 'google', name: 'حساب جوجل', at: Date.now() });
      paintAuth(); closeModal();
    });
  });
  /* ---------------- Google Sign-In ---------------- */
  var GOOGLE_CLIENT_ID = '438467287872-5uvfhdm2300tl5jolkvnqqku7ohsc1vb.apps.googleusercontent.com';
  function decodeJwt(token) {
    try {
      var part = (token || '').split('.')[1] || '';
      var b64 = part.replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      var json = decodeURIComponent(escape(window.atob(b64)));
      return JSON.parse(json);
    } catch (e) { return null; }
  }
  window.__onGoogleCredential = function (resp) {
    var d = decodeJwt(resp && resp.credential);
    if (!d) return;
    authSet({ kind: 'google', name: d.name || d.email, email: d.email || '', picture: d.picture || '', at: Date.now() });
    paintAuth();
    closeModal();
  };
  (function loadGoogleSignIn() {
    var mount = document.querySelector('[data-google-btn]');
    if (!mount) return;
    var sc = document.createElement('script');
    sc.src = 'https://accounts.google.com/gsi/client';
    sc.async = true;
    sc.defer = true;
    sc.onload = function () {
      try {
        google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: window.__onGoogleCredential, auto_select: false });
        google.accounts.id.renderButton(mount, {
          type: 'standard', theme: 'outline', size: 'large', shape: 'pill',
          text: 'signin_with', logo_alignment: 'center', locale: 'ar', width: 300
        });
      } catch (e) {}
    };
    document.head.appendChild(sc);
  })();

  document.querySelectorAll('[data-login-guest]').forEach(function (b) {
    b.addEventListener('click', function () {
      authSet({ kind: 'guest', name: t('ui.guest'), at: Date.now() });
      paintAuth(); closeModal();
    });
  });
  document.querySelectorAll('[data-logout]').forEach(function (b) {
    b.addEventListener('click', function () { authSet(null); paintAuth(); });
  });

  document.querySelectorAll('[data-open-login]').forEach(function (b) {
    b.addEventListener('click', openModal);
  });

  /* ---------------- publish panel ---------------- */
  var gate = document.getElementById('admin-gate');
  var pubForm = document.getElementById('publish-form');
  if (gate || pubForm) {
    var paintGate = function () {
      /* the GitHub publish token is the only gate */
      var hasTok = !!(window.HazzaPublish && window.HazzaPublish.token());
      if (gate) gate.hidden = hasTok;
      if (pubForm) pubForm.hidden = !hasTok;
    };
    paintGate();
    var adminOut = document.getElementById('admin-logout');
    if (adminOut) {
      adminOut.addEventListener('click', function () {
        if (window.HazzaPublish) window.HazzaPublish.setToken('');
        authSet(null); paintAuth();
        var st = document.getElementById('admin-status');
        if (st) st.textContent = 'تم تسجيل الخروج.';
        paintGate();
      });
    }

    /* show file size + destination path before uploading */
    var mediaInput = document.getElementById('media-input');
    var mediaInfo = document.getElementById('media-info');
    if (mediaInput && mediaInfo) {
      mediaInput.addEventListener('change', function () {
        var f = mediaInput.files && mediaInput.files[0];
        if (!f) { mediaInfo.textContent = ''; return; }
        var mb = (f.size / 1048576).toFixed(1);
        var t = f.name + ' — ' + mb + ' MB';
        if (f.size > 95 * 1024 * 1024) {
          t += ' — أكبر من ١٠٠ ميجا: ارفعه على يوتيوب وحط اللينك فوق.';
        } else {
          t += ' — هيتحمّل على assets/uploads/';
        }
        mediaInfo.textContent = t;
      });
    }
    paintGate();
    document.addEventListener('click', function () { setTimeout(paintGate, 0); });
    var coverInput = document.getElementById('cover-input');
    var coverPreview = document.getElementById('cover-preview');
    var coverDrop = document.getElementById('cover-drop');
    if (coverInput && coverPreview) {
      coverInput.addEventListener('change', function () {
        var f = coverInput.files && coverInput.files[0];
        if (!f) return;
        var url = URL.createObjectURL(f);
        coverPreview.src = url;
        coverPreview.hidden = false;
        if (coverDrop) coverDrop.classList.add('has-img');
      });
    }
    if (pubForm) {
      var statusEl = document.getElementById('admin-status');
      var setStatus = function (msg, bad) {
        if (!statusEl) return;
        statusEl.textContent = msg;
        statusEl.classList.toggle('is-bad', !!bad);
      };
      pubForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!window.HazzaPublish) { setStatus('محرك النشر مش محمّل.', true); return; }
        var btn = pubForm.querySelector('[type=submit]');
        if (btn) btn.disabled = true;
        window.HazzaPublish.publish(pubForm, setStatus).catch(function () {}).then(function () {
          if (btn) btn.disabled = false;
        });
      });
      var tokenInput = document.getElementById('gh-token');
      var tokenState = document.getElementById('gh-token-state');
      var paintToken = function () {
        if (!tokenState) return;
        tokenState.textContent = window.HazzaPublish && window.HazzaPublish.token()
          ? t('ui.admin_token_set', 'التوكن محفوظ على المتصفح ده.')
          : t('ui.admin_token_unset', 'مفيش توكن محفوظ.');
      };
      paintToken();
      var saveBtn = document.getElementById('gh-save');
      if (saveBtn) saveBtn.addEventListener('click', function () {
        var v = (tokenInput && tokenInput.value || '').trim();
        if (!v) return;
        window.HazzaPublish.setToken(v);
        if (tokenInput) tokenInput.value = '';
        paintToken();
        setStatus('تم حفظ التوكن ✓');
      });
      var clearBtn = document.getElementById('gh-clear');
      if (clearBtn) clearBtn.addEventListener('click', function () {
        window.HazzaPublish.setToken('');
        paintToken();
        setStatus('اتمسح التوكن.');
      });
    }
  }

  /* ---------------- published items feed ---------------- */
  var feed = document.querySelector('[data-feed]');
  if (feed) {
    fetch('data/items.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : []; }).then(function (list) {
      if (!Array.isArray(list) || !list.length) return;
      var want = feed.getAttribute('data-feed');
      var rows = list.filter(function (it) { return !want || it.section === want; }).slice(-6).reverse();
      if (!rows.length) return;
      feed.innerHTML = rows.map(function (it) {
        var cover = it.cover_path ? '<img class="m-poster" src="' + it.cover_path + '" alt="" loading="lazy">' : '';
        var title = it.title_ar || it.title_en || '';
        var sub = it.desc || it.title_en || '';
        return '<a class="card media media--pub" href="' + (it.video_url || '#') + '" target="_blank" rel="noopener">' + cover +
          '<div class="m-head"><span class="m-meta"><span class="m-title">' + title + '</span><span class="m-sub">' + sub + '</span></span></div></a>';
      }).join('');
      feed.classList.add('in');
      var sec = feed.closest('section'); if (sec) sec.hidden = false;
    }).catch(function () {});
  }

  /* ---------------- video posters: keep 16:9, never crop portrait clips ---------------- */
  (function fixPosters() {
    var imgs = [].slice.call(document.querySelectorAll('.media--yt .m-poster, .media--kids .m-poster, .kids-thumb img'));
    imgs.forEach(function (img) {
      function mark() {
        if (!img.naturalWidth || !img.naturalHeight) return;
        if (img.naturalHeight > img.naturalWidth) {
          img.classList.add('is-portrait');
          var card = img.closest('.media--yt, .media--kids');
          if (card) card.classList.add('is-portrait');
        }
      }
      if (img.complete) mark(); else img.addEventListener('load', mark);
    });
  })();

  /* ---------------- year filter ---------------- */
  [].slice.call(document.querySelectorAll('[data-year-bar]')).forEach(function (bar) {
    var panel = document.getElementById(bar.getAttribute('data-year-bar'));
    if (!panel) return;
    bar.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-year-btn]');
      if (!btn) return;
      var y = btn.getAttribute('data-year-btn');
      [].slice.call(bar.querySelectorAll('[data-year-btn]')).forEach(function (x) {
        x.classList.toggle('is-on', x === btn);
      });
      [].slice.call(panel.querySelectorAll('.card.media--yt')).forEach(function (card) {
        var cy = card.getAttribute('data-year') || '';
        card.style.display = (y === 'all' || cy === y) ? '' : 'none';
      });
    });
  });

  /* ---------------- notifications ---------------- */
  var notifBtns = [].slice.call(document.querySelectorAll('[data-notif]'));
  var notifHelp = document.getElementById('notif-help');
  var sub = { ready: false, on: false, id: null, tries: 0 };
  function openNotifHelp() {
    if (!notifHelp) return;
    notifHelp.hidden = false;
    document.documentElement.classList.add('modal-open');
  }
  function closeNotifHelp() {
    if (!notifHelp) return;
    notifHelp.hidden = true;
    document.documentElement.classList.remove('modal-open');
  }
  if (notifHelp) {
    [].slice.call(notifHelp.querySelectorAll('[data-notif-help-close]')).forEach(function (el) {
      el.addEventListener('click', closeNotifHelp);
    });
    var reloadBtn = notifHelp.querySelector('[data-notif-reload]');
    if (reloadBtn) reloadBtn.addEventListener('click', function () { location.reload(); });
  }
  function osReady(timeoutMs) {
    if (!window.__osReady) return Promise.resolve(null);
    return Promise.race([
      window.__osReady,
      new Promise(function (res) { setTimeout(function () { res(null); }, timeoutMs || 8000); })
    ]);
  }
  var NOTIF_PAUSED = 'hazza-notif-paused';
  function isPaused() {
    try { return localStorage.getItem(NOTIF_PAUSED) === '1'; } catch (e) { return false; }
  }
  function setPaused(v) {
    try { if (v) localStorage.setItem(NOTIF_PAUSED, '1'); else localStorage.removeItem(NOTIF_PAUSED); } catch (e) {}
  }
  function readSub(OS) {
    try {
      sub.ready = true;
      sub.id = OS.User.PushSubscription.id || null;
      sub.on = !!OS.User.PushSubscription.optedIn;
    } catch (e) { sub.ready = true; sub.on = false; }
  }
  function unsubscribeNow() {
    osReady(9000).then(function (OS) {
      if (!OS) return null;
      var ps = OS.User && OS.User.PushSubscription;
      var p = (ps && typeof ps.optOut === 'function') ? Promise.resolve(ps.optOut()) : Promise.resolve();
      return p.then(function () {
        try { if (typeof OS.setSubscription === 'function') OS.setSubscription(false); } catch (e) {}
        setPaused(true);
        readSub(OS);
        sub.on = false;
      });
    }).then(function () { paintNotif(); }, function () { paintNotif(); });
  }
  function paintNotif() {
    if (!notifBtns.length) return;
    notifBtns.forEach(function (btn) { paintOne(btn); });
  }
  function paintOne(notifBtn) {
    var label = notifBtn.querySelector('[data-notif-label]');
    var state = 'off';
    if (!('Notification' in window) || !('serviceWorker' in navigator)) state = 'unsupported';
    else if (Notification.permission === 'denied') state = 'blocked';
    else if (Notification.permission === 'granted') state = (sub.ready && sub.on) ? 'on' : (isPaused() ? 'paused' : 'pending');
    var text = state === 'on' ? t('ui.notif_on', 'الإشعارات مفعّلة')
      : state === 'paused' ? t('ui.notif_paused', 'الإشعارات متوقفة')
      : state === 'pending' ? t('ui.notif_pending', 'جاري تفعيل الإشعارات…')
      : state === 'blocked' ? t('ui.notif_blocked', 'الإشعارات محجوبة من المتصفح')
      : state === 'unsupported' ? t('ui.notif_unsupported', 'المتصفح لا يدعم الإشعارات')
      : t('ui.notif_off', 'فعّل الإشعارات');
    if (label) label.textContent = text;
    notifBtn.setAttribute('data-state', state);
    notifBtn.setAttribute('aria-label', text);
    notifBtn.disabled = (state === 'unsupported');
  }
  function ensureSub() {
    return osReady(9000).then(function (OS) {
      if (!OS) return null;
      readSub(OS);
      if (sub.on) return null;
      return Promise.resolve(OS.User.PushSubscription.optIn()).then(function () {
        readSub(OS);
        if (!sub.on && sub.tries < 3) {
          sub.tries++;
          return new Promise(function (r) { setTimeout(r, 1400); }).then(ensureSub);
        }
        return null;
      });
    }).then(function () { paintNotif(); }, function () { paintNotif(); });
  }
  function subscribeNow() {
    osReady(10000).then(function (OS) {
      if (!OS) {
        if ('Notification' in window) return Notification.requestPermission();
        return null;
      }
      return Promise.resolve(OS.Notifications.requestPermission()).then(function (ok) {
        if (!ok) return null;
        return Promise.resolve(OS.User.PushSubscription.optIn()).then(function () { setPaused(false); readSub(OS); });
      });
    }).then(function () { paintNotif(); ensureSub(); }, function () { paintNotif(); });
  }
  if (notifBtns.length) {
    /* v4: network-first service worker; ask it to update on every load so a new
       deploy is picked up on the next reload */
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').then(function (reg) {
        if (reg && reg.update) reg.update();
      }).catch(function () {});
    }
    notifBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!('Notification' in window)) return;
        var perm = Notification.permission;
        if (perm === 'denied') { openNotifHelp(); return; }
        if (perm === 'granted') {
          if (sub.on) { unsubscribeNow(); return; }
          setPaused(false); ensureSub(); paintNotif(); return;
        }
        subscribeNow();
      });
    });
    osReady(9000).then(function (OS) {
      if (!OS) { paintNotif(); return; }
      readSub(OS);
      paintNotif();
      if (Notification.permission === 'granted' && !sub.on && !isPaused()) ensureSub();
    }, function () { paintNotif(); });
  }
  paintAuth();
  paintNotif();

  /* ---------------- boot ---------------- */
  initTabArrows();
  applyLang(read('hazza-lang') || 'ar');
  applyTheme(currentTheme(), false);
  paintAuth();
  paintNotif();
})();

/* ---------- soft navigation: keeps the audio player alive across pages ---------- */
(function () {
  if (!window.fetch || !window.DOMParser || !history.pushState) return;
  function isInternal(a) {
    if (!a || a.target || a.hasAttribute('download')) return false;
    if (a.origin !== location.origin) return false;
    var p = a.pathname;
    if (!/\.html?$/.test(p) && p !== '/') return false;
    if (/admin\.html$/.test(p)) return false;
    return true;
  }
  function swap(html, url, push) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var nm = doc.querySelector('main'), om = document.querySelector('main');
    if (!nm || !om) { location.href = url; return; }
    om.querySelectorAll('video, audio').forEach(function (el) { try { el.pause(); } catch (e) {} });
    om.replaceWith(document.adoptNode(nm));
    if (doc.title) document.title = doc.title;
    document.body.setAttribute('data-title', doc.body.getAttribute('data-title') || '');
    var path = url.split('#')[0].replace(location.origin, '');
    document.querySelectorAll('a[href$=".html"]').forEach(function (l) {
      var h = l.getAttribute('href') || '';
      if (h.indexOf('http') === 0) return;
      var on = h.replace(/^\.\//, '') === path.replace(/^\//, '');
      l.classList.toggle('is-active', on);
      if (on) l.setAttribute('aria-current', 'page'); else l.removeAttribute('aria-current');
    });
    document.querySelectorAll('.rv').forEach(function (e) { e.classList.add('in'); });
    if (push) history.pushState({ soft: 1 }, '', url);
    window.scrollTo(0, 0);
  }
  function go(url, push) {
    document.documentElement.classList.add('is-loading');
    fetch(url, { cache: 'no-store', credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (t) { swap(t, url, push); })
      .catch(function () { location.href = url; })
      .then(function () { document.documentElement.classList.remove('is-loading'); });
  }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!isInternal(a)) return;
    e.preventDefault();
    go(a.href, true);
  });
  window.addEventListener('popstate', function () { go(location.href, false); });
})();
