/* ---------------------------------------------------------------------------
   player.js — the media component used by every recitation, in all three tabs.

   One card = title + row of actions (play / download / like / more) + a stage
   that opens in place with a custom player. Audio and video share the same
   shell; video adds a poster, auto-hiding controls, fullscreen and a quality
   picker driven by media/manifest.json (via window.MEDIA_MANIFEST).

   No libraries. Everything degrades to a plain <audio>/<video> if JS is off.
   --------------------------------------------------------------------------- */
(function () {
  'use strict';

  var I18N = window.I18N || {};
  var MANIFEST = window.MEDIA_MANIFEST || { video: {}, audio: {} };

  function lang() { return document.documentElement.getAttribute('lang') || 'ar'; }
  function t(key, fallback) {
    var e = I18N[key];
    if (e) { if (e[lang()]) return e[lang()]; if (e.ar) return e.ar; }
    return fallback || '';
  }
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  var ICON = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5Z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>',
    dl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v10"/><path d="M7.5 10.5 12 15l4.5-4.5"/><path d="M5 19h14"/></svg>',
    like: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.3-7-9.2A4.1 4.1 0 0 1 12 7.7a4.1 4.1 0 0 1 7 3.1C19 15.7 12 20 12 20Z"/></svg>',
    likeOn: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 20.4S4 15.7 4 10.6A4.9 4.9 0 0 1 12 7.1a4.9 4.9 0 0 1 8 3.5c0 5.1-8 9.8-8 9.8Z"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5.5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="18.5" r="1.8"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.4"/><path d="M15 5.5A2.5 2.5 0 0 0 12.5 3H6a2 2 0 0 0-2 2v6.5A2.5 2.5 0 0 0 6.5 14"/></svg>',
    vol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.2L12 5.5v13L7.2 14.5H4Z" fill="currentColor" stroke="none"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6"/><path d="M18 6.8a7.5 7.5 0 0 1 0 10.4"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.2L12 5.5v13L7.2 14.5H4Z" fill="currentColor" stroke="none"/><path d="m16 9.5 5 5M21 9.5l-5 5"/></svg>',
    fs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4H4v5M15 4h5v5M15 20h5v-5M9 20H4v-5"/></svg>',
    fsExit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h5V4M20 9h-5V4M20 15h-5v5M4 15h5v5"/></svg>',
    back10: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5.5A7 7 0 1 1 5.4 12"/><path d="M11 2.6 8.2 5.5 11 8.4"/></svg>',
    fwd10: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 5.5A7 7 0 1 0 18.6 12"/><path d="M13 2.6 15.8 5.5 13 8.4"/></svg>'
  };

  var SPEEDS = [0.75, 1, 1.25, 1.5, 2];
  var LIKES_KEY = 'hazza-likes';
  var VOL_KEY = 'hazza-volume';

  function likes() {
    try { return JSON.parse(read(LIKES_KEY) || '[]'); } catch (e) { return []; }
  }
  function setLiked(id, on) {
    var l = likes().filter(function (x) { return x !== id; });
    if (on) l.push(id);
    store(LIKES_KEY, JSON.stringify(l));
  }

  function fmt(s) {
    if (!isFinite(s) || s < 0) s = 0;
    s = Math.floor(s);
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    var mm = (h ? (m < 10 ? '0' : '') + m : m) + ':' + (sec < 10 ? '0' : '') + sec;
    return h ? h + ':' + mm : mm;
  }

  function toast(msg) {
    var el = document.querySelector('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('on'); }, 2200);
  }

  /* ---------------------------------------------------------------- cards */
  var open = null;   // the card whose stage is open

  function closeOpen(except) {
    if (!open || open === except) return;
    open.close();
    open = null;
  }

  function buildActions(card, data, onPlay) {
    var liked = likes().indexOf(data.id) >= 0;
    var row = document.createElement('div');
    row.className = 'm-acts acts';
    row.innerHTML =
      '<button class="m-act m-play" type="button"' + (data.kind === 'none' ? ' disabled' : '') + '>' + ICON.play + '<span></span></button>' +
      '<button class="m-act m-dl" type="button"' + (data.src ? '' : ' disabled') + '>' + ICON.dl + '<span></span></button>' +
      '<button class="m-act m-like" type="button" aria-pressed="' + liked + '">' + (liked ? ICON.likeOn : ICON.like) + '<span></span></button>' +
      '<div class="m-more-wrap">' +
        '<button class="m-act m-more" type="button" aria-haspopup="true" aria-expanded="false" aria-label="more">' + ICON.more + '</button>' +
        '<div class="m-menu" hidden><button class="m-copy" type="button">' + ICON.copy + '<span></span></button></div>' +
      '</div>';

    var playBtn = row.querySelector('.m-play');
    var dlBtn = row.querySelector('.m-dl');
    var likeBtn = row.querySelector('.m-like');
    var moreBtn = row.querySelector('.m-more');
    var menu = row.querySelector('.m-menu');
    var copyBtn = row.querySelector('.m-copy');

    playBtn.querySelector('span').textContent = t('ui.play', 'تشغيل');
    dlBtn.querySelector('span').textContent = t('ui.download', 'تحميل');
    likeBtn.querySelector('span').textContent = t('ui.like', 'لايك');
    copyBtn.querySelector('span').textContent = t('ui.copy_link', 'نسخ الرابط');

    if (data.kind !== 'yt') playBtn.addEventListener('click', function (e) { e.stopPropagation(); onPlay(); });
    dlBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!data.src) return;
      var a = document.createElement('a');
      a.href = data.src;
      a.download = data.id + (data.src.indexOf('.mp3') > -1 ? '.mp3' : '.mp4');
      document.body.appendChild(a); a.click(); a.remove();
    });
    likeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var on = likeBtn.getAttribute('aria-pressed') !== 'true';
      likeBtn.setAttribute('aria-pressed', String(on));
      likeBtn.innerHTML = (on ? ICON.likeOn : ICON.like) + '<span>' + t('ui.like', 'لايك') + '</span>';
      setLiked(data.id, on);
    });
    moreBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var on = menu.hidden;
      menu.hidden = !on;
      moreBtn.setAttribute('aria-expanded', String(on));
    });
    function copyLink() {
      var url = location.origin + location.pathname + '#' + data.id;
      menu.hidden = true;
      moreBtn.setAttribute('aria-expanded', 'false');
      var done = function () { toast(t('ui.copied', 'تم نسخ الرابط')); };
      toast(t('ui.copied', 'تم نسخ الرابط'));
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done, done);
      } else {
        var ta = document.createElement('textarea');
        ta.value = url; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch (err) {}
        ta.remove(); done();
      }
    }
    copyBtn.addEventListener('click', function (e) { e.stopPropagation(); menu.hidden = true; moreBtn.setAttribute('aria-expanded', 'false'); copyLink(); });
    document.addEventListener('click', function () {
      if (!menu.hidden) { menu.hidden = true; moreBtn.setAttribute('aria-expanded', 'false'); }
    });

    return { row: row, playBtn: playBtn };
  }

  /* ------------------------------------------------------------- the stage */
  function buildStage(card, data) {
    var stage = document.createElement('div');
    stage.className = 'm-stage';
    stage.hidden = true;

    if (data.kind === 'yt') {
      stage.innerHTML = '<div class="yt-frame" data-embed="' + (data.yt || '') + '"></div>';
      return stage;
    }

    var isVideo = data.kind === 'video';
    var sources = data.sources || [];
    var multi = sources.length > 1;

    var bar =
      '<div class="mp-bar" role="slider" tabindex="0" aria-label="seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">' +
        '<span class="mp-buf"></span><span class="mp-fill"><i class="mp-knob"></i></span>' +
      '</div>';

    var transport =
      '<div class="mp-transport">' +
        '<button class="mp-btn mp-b30" type="button" aria-label="-30">' + ICON.back10 + '<b>30</b></button>' +
        '<button class="mp-btn mp-b10" type="button" aria-label="-10">' + ICON.back10 + '<b>10</b></button>' +
        '<button class="mp-btn mp-toggle" type="button">' + ICON.play + '</button>' +
        '<button class="mp-btn mp-f10" type="button" aria-label="+10">' + ICON.fwd10 + '<b>10</b></button>' +
        '<button class="mp-btn mp-f30" type="button" aria-label="+30">' + ICON.fwd10 + '<b>30</b></button>' +
      '</div>';

    var extras =
      '<div class="mp-extras">' +
        '<button class="mp-chip mp-speed" type="button" aria-haspopup="true" aria-expanded="false">1×</button>' +
        '<div class="mp-pop mp-speed-pop" hidden>' +
          SPEEDS.map(function (s) {
            return '<button type="button" data-speed="' + s + '">' + String(s).replace('.', '.') + '×</button>';
          }).join('') +
        '</div>' +
        '<div class="mp-vol">' +
          '<button class="mp-btn mp-mute" type="button">' + ICON.vol + '</button>' +
          '<input class="mp-range" type="range" min="0" max="1" step="0.02" value="1" aria-label="volume">' +
        '</div>' +
        (multi ? '<button class="mp-chip mp-quality" type="button" aria-haspopup="true" aria-expanded="false">Auto</button>' +
          '<div class="mp-pop mp-quality-pop" hidden></div>' : '') +
        (isVideo ? '<button class="mp-btn mp-fs" type="button">' + ICON.fs + '</button>' : '') +
      '</div>';

    if (isVideo) {
      stage.innerHTML =
        '<div class="mp mp-video">' +
          '<div class="mp-screen">' +
            '<video playsinline preload="metadata" poster="' + (data.poster || '') + '"></video>' +
            '<button class="mp-bigplay" type="button" aria-label="play/pause">' + ICON.play + '</button>' +
            '<div class="mp-overlay">' + bar + '<div class="mp-line">' + transport + '<span class="mp-time">0:00 / 0:00</span>' + extras + '</div></div>' +
          '</div>' +
        '</div>';
    } else {
      stage.innerHTML =
        '<div class="mp mp-audio">' +
          '<div class="mp-head">' +
            '<span class="mp-eq"><i></i><i></i><i></i></span>' +
            '<span class="mp-time">0:00 / 0:00</span>' +
          '</div>' +
          bar +
          '<div class="mp-line">' + transport + extras + '</div>' +
        '</div>';
    }
    return stage;
  }

  /* --------------------------------------------------------------- wiring */
  function initCard(card) {
    var data = {
      id: card.dataset.id,
      kind: card.dataset.kind || 'audio',
      src: card.dataset.src || '',
      yt: card.dataset.yt || '',
      poster: card.dataset.poster || '',
      title: (card.querySelector('.m-title') || card.querySelector('.kids-name') || {}).textContent || '',
      sources: []
    };

    if (data.kind === 'video') {
      var entry = MANIFEST.video && MANIFEST.video[data.id];
      if (entry) {
        data.sources = entry.sources || [];
        data.poster = entry.poster || data.poster;
        data.src = data.sources.length ? data.sources[0].src : '';
      }
    } else {
      if (data.src) data.sources = [{ label: 'audio', src: data.src }];
    }

    var actions = buildActions(card, data, toggle);

    /* direct path: play through the global #audio element so playback survives navigation */
    var gAudio = document.getElementById('audio');
    if (gAudio && data.kind !== 'yt' && data.kind !== 'video') {
      actions.playBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopImmediatePropagation();
        var src = card.dataset.src || data.src;
        if (!src) { document.title = 'PLAYERR: no src'; return; }
        document.querySelectorAll('.m-stage video').forEach(function (v) { if (!v.paused) v.pause(); });
        document.querySelectorAll('.m-stage .yt-frame iframe').forEach(function (f) {
          f.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":""}', '*');
        });
        if (gAudio.getAttribute('src') !== src) gAudio.setAttribute('src', src);
        if (gAudio.paused) {
          var pr = gAudio.play();
          if (pr && pr.catch) pr.catch(function (err) { document.title = 'PLAYERR: ' + (err && err.message); });
        } else {
          gAudio.pause();
        }
      }, true);
      gAudio.addEventListener('play', function () { card.classList.add('is-playing'); }, false);
      gAudio.addEventListener('pause', function () { card.classList.remove('is-playing'); }, false);
      gAudio.addEventListener('error', function () { document.title = 'PLAYERR: ' + (gAudio.error && gAudio.error.code); }, false);
    }
    var head = card.querySelector('.m-head');
    if (head && head.parentNode) head.parentNode.insertBefore(actions.row, head.nextSibling);
    else card.appendChild(actions.row);

    var stage = buildStage(card, data);
    /* put the player in the cover slot itself (no second poster block below) */
    var poster = card.querySelector('.m-poster');
    var slot = null;
    if (poster && poster.parentNode) {
      slot = document.createElement('div');
      slot.className = 'm-slot';
      poster.parentNode.insertBefore(slot, poster);
      slot.appendChild(poster);
    } else if (card.querySelector('.kids-thumb')) {
      slot = card.querySelector('.kids-thumb');
      slot.classList.add('m-slot');
    } else if (data.kind === 'video' || data.kind === 'yt') {
      slot = document.createElement('div');
      slot.className = 'm-slot m-slot--bare';
      var hd = card.querySelector('.m-head');
      if (hd && hd.parentNode) hd.parentNode.insertBefore(slot, hd.nextSibling);
      else card.insertBefore(slot, card.firstChild);
    }
    (slot || card).appendChild(stage);

    if (data.kind === 'yt') {
      var frame = stage.querySelector('.yt-frame');
      var ytPlaying = false;
      function ytToggle() {
        if (!data.yt) { toast(t('ui.no_media', 'الفيديو مش متاح')); return; }
        if (frame.querySelector('iframe')) {
          frame.innerHTML = '';
          frame.appendChild(center);
          frame.appendChild(fsBtn);
          stage.hidden = true;
          card.classList.remove('is-fs');
          document.documentElement.classList.remove('fs-lock');
          card.classList.remove('is-open', 'is-playing');
          actions.playBtn.innerHTML = ICON.play + '<span>' + t('ui.play', 'تشغيل') + '</span>';
          return;
        }
        closeOpen({ close: function () { frame.innerHTML = ''; } });
        var gA = document.getElementById('audio');
        if (gA && !gA.paused) gA.pause();
        var ifr = document.createElement('iframe');
        var ytBase = data.yt + (data.yt.indexOf('?') > -1 ? '&' : '?') + 'autoplay=1&rel=0&enablejsapi=1&fs=0&origin=' + encodeURIComponent(location.origin);
        ifr.src = ytBase;
        ifr.title = data.title || '';
        ifr.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share';
        ifr.allowFullscreen = true;
        ifr.loading = 'lazy';
        frame.insertBefore(ifr, center);
        stage.hidden = false;
        actions.playBtn.innerHTML = ICON.pause + '<span>' + t('ui.pause', 'إيقاف') + '</span>';
        card.classList.add('is-open', 'is-playing');
        ytPlaying = true;
        paintYt();
      }

      function ytCommand(func) {
        var ifr = frame.querySelector('iframe');
        if (!ifr || !ifr.contentWindow) return;
        try {
          ifr.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: [] }), '*');
        } catch (err) {}
      }

      function paintYt() {
        if (!center) return;
        center.innerHTML = ytPlaying ? ICON.pause : ICON.play;
        center.classList.remove('off');
        clearTimeout(center._t);
        if (ytPlaying) center._t = setTimeout(function () { center.classList.add('off'); }, 2000);
      }

      var center = document.createElement('button');
      center.className = 'mp-bigplay mp-yt-big';
      center.type = 'button';
      center.setAttribute('aria-label', 'play/pause');
      center.innerHTML = ICON.pause;
      center.addEventListener('click', function (e) {
        e.stopPropagation();
        ytPlaying = !ytPlaying;
        ytCommand(ytPlaying ? 'playVideo' : 'pauseVideo');
        actions.playBtn.innerHTML = (ytPlaying ? ICON.pause + '<span>' + t('ui.pause', 'إيقاف') + '</span>' : ICON.play + '<span>' + t('ui.play', 'تشغيل') + '</span>');
        card.classList.toggle('is-playing', ytPlaying);
        paintYt();
      });
      var fsBtn = document.createElement('button');
      fsBtn.className = 'mp-yt-fs';
      fsBtn.type = 'button';
      fsBtn.setAttribute('aria-label', 'fullscreen');
      fsBtn.innerHTML = ICON.fs;
      fsBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var on = !card.classList.contains('is-fs');
        card.classList.toggle('is-fs', on);
        document.documentElement.classList.toggle('fs-lock', on);
        fsBtn.innerHTML = on ? ICON.fsExit : ICON.fs;
      });
      frame.appendChild(center);
      frame.appendChild(fsBtn);
      actions.playBtn.addEventListener('click', function (e) { e.stopPropagation(); ytToggle(); });
      card.querySelectorAll('.m-dl').forEach(function (b) { b.disabled = true; });
      return;
    }

    var media = stage.querySelector('video, audio');
    if (data.kind === 'video') {
      media = stage.querySelector('video');
    } else {
      media = document.createElement('audio');
      media.preload = 'metadata';
      stage.querySelector('.mp').appendChild(media);
    }

    var st = {
      data: data, card: card, stage: stage, media: media,
      bar: stage.querySelector('.mp-bar'),
      fill: stage.querySelector('.mp-fill'),
      buf: stage.querySelector('.mp-buf'),
      time: stage.querySelector('.mp-time'),
      toggle: stage.querySelector('.mp-toggle'),
      speedChip: stage.querySelector('.mp-speed'),
      speedPop: stage.querySelector('.mp-speed-pop'),
      qualChip: stage.querySelector('.mp-quality'),
      qualPop: stage.querySelector('.mp-quality-pop'),
      range: stage.querySelector('.mp-range'),
      mute: stage.querySelector('.mp-mute'),
      fs: stage.querySelector('.mp-fs'),
      overlay: stage.querySelector('.mp-overlay'),
      bigplay: stage.querySelector('.mp-bigplay'),
      playBtn: actions.playBtn,
      speed: 1,
      quality: 'auto',
      hideTimer: null
    };

    /* ---- quality ---- */
    function pickAuto() {
      var w = Math.min(window.innerWidth * (window.devicePixelRatio || 1), 1920);
      var best = null;
      data.sources.forEach(function (s) {
        if (!best || Math.abs(s.height - Math.min(w, 1080)) < Math.abs(best.height - Math.min(w, 1080))) best = s;
      });
      return best || data.sources[0];
    }
    function srcFor(q) {
      if (q === 'auto') return pickAuto();
      return data.sources.filter(function (s) { return s.label === q; })[0] || pickAuto();
    }
    if (st.qualChip) {
      st.qualChip.textContent = t('ui.auto', 'تلقائي');
      var opts = '<button type="button" data-q="auto">' + t('ui.auto', 'تلقائي') + '</button>';
      data.sources.slice().sort(function (a, b) { return b.height - a.height; }).forEach(function (s) {
        opts += '<button type="button" data-q="' + s.label + '">' + s.label + 'p</button>';
      });
      st.qualPop.innerHTML = opts;
      st.qualPop.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-q]');
        if (!b) return;
        var q = b.getAttribute('data-q');
        st.quality = q;
        st.qualChip.textContent = q === 'auto' ? t('ui.auto', 'تلقائي') : q + 'p';
        st.qualPop.hidden = true;
        st.qualChip.setAttribute('aria-expanded', 'false');
        var wasPlaying = !media.paused, at = media.currentTime;
        media.src = srcFor(q).src;
        media.load();
        media.currentTime = at;
        if (wasPlaying) media.play().catch(function () {});
      });
    }

    /* ---- play / pause ---- */
    function setIcon(playing) {
      st.toggle.innerHTML = playing ? ICON.pause : ICON.play;
      st.playBtn.innerHTML = (playing ? ICON.pause : ICON.play) + '<span>' + (playing ? t('ui.pause', 'إيقاف') : t('ui.play', 'تشغيل')) + '</span>';
      card.classList.toggle('is-playing', playing);
      if (st.bigplay) {
        st.bigplay.innerHTML = playing ? ICON.pause : ICON.play;
        st.bigplay.classList.remove('off');
        clearTimeout(st.bigTimer);
        if (playing) st.bigTimer = setTimeout(function () { st.bigplay.classList.add('off'); }, 2000);
      }
    }

    function openStage() {
      if (!stage.hidden) return;
      closeOpen(st);
      open = st;
      stage.hidden = false;
      card.classList.add('is-open');
      if (!media.src) {
        var first = srcFor(st.quality);
        if (first) media.src = first.src;
      }
    }

    function closeStage() {
      if (stage.hidden) return;
      media.pause();
      stage.hidden = true;
      card.classList.remove('is-open', 'is-playing');
      if (open === st) open = null;
    }
    st.close = closeStage;

    function toggle() {
      if (!data.src) { toast(t('ui.no_media', 'الملف لسه ما اترفعش')); return; }
      openStage();
      if (media.paused) {
        var gA = document.getElementById('audio');
        if (gA && !gA.paused) gA.pause();
        var pr = media.play();
        if (pr && pr.catch) pr.catch(function () {
          /* only a real media error means the file is missing; an autoplay/abort
             rejection while the stream loads is not. */
          if (media.error) toast(t('ui.no_media', 'الملف لسه ما اترفعش'));
        });
      } else media.pause();
    }

    st.toggle.addEventListener('click', toggle);
    if (st.bigplay) st.bigplay.addEventListener('click', function (e) { e.stopPropagation(); toggle(); });
    var screenEl = stage.querySelector('.mp-screen');
    if (screenEl) screenEl.addEventListener('click', function (e) {
      if (e.target.closest('.mp-overlay') && e.target.closest('button')) return;
      toggle();
    });
    if (data.kind === 'video' && screenEl) {
      media.addEventListener('loadedmetadata', function () {
        if (media.videoHeight > media.videoWidth) {
          screenEl.classList.add('is-portrait');
          card.classList.add('is-portrait-video');
        }
      });
    }
    media.addEventListener('play', function () { setIcon(true); autoHide(); });
    media.addEventListener('pause', function () { setIcon(false); if (st.overlay) st.overlay.classList.remove('hidden'); });
    media.addEventListener('ended', function () { setIcon(false); });

    /* ---- time / progress ---- */
    function paint() {
      var d = media.duration || 0, c = media.currentTime || 0;
      var p = d ? (c / d) * 100 : 0;
      st.fill.style.width = p + '%';
      st.time.textContent = fmt(c) + ' / ' + fmt(d);
      st.bar.setAttribute('aria-valuenow', String(Math.round(p)));
      if (media.buffered && media.buffered.length && d) {
        st.buf.style.width = ((media.buffered.end(media.buffered.length - 1) / d) * 100) + '%';
      }
    }
    media.addEventListener('timeupdate', paint);
    media.addEventListener('loadedmetadata', paint);
    media.addEventListener('progress', paint);

    function seekTo(ratio) {
      var d = media.duration || 0;
      if (!d) return;
      media.currentTime = Math.max(0, Math.min(d, ratio * d));
      paint();
    }
    var dragging = false;
    function ratioFromEvent(e) {
      var r = st.bar.getBoundingClientRect();
      var x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
      return Math.max(0, Math.min(1, x / r.width));
    }
    st.bar.addEventListener('pointerdown', function (e) {
      dragging = true; st.bar.setPointerCapture(e.pointerId); seekTo(ratioFromEvent(e));
    });
    st.bar.addEventListener('pointermove', function (e) { if (dragging) seekTo(ratioFromEvent(e)); });
    st.bar.addEventListener('pointerup', function (e) { dragging = false; });
    st.bar.addEventListener('keydown', function (e) {
      var d = media.duration || 0;
      if (e.key === 'ArrowRight') { media.currentTime = Math.min(d, media.currentTime + 5); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { media.currentTime = Math.max(0, media.currentTime - 5); e.preventDefault(); }
    });

    /* ---- skip ---- */
    function skip(sec) {
      var d = media.duration || 0;
      media.currentTime = Math.max(0, Math.min(d || 1e9, media.currentTime + sec));
      paint();
    }
    stage.querySelector('.mp-b10').addEventListener('click', function () { skip(-10); });
    stage.querySelector('.mp-b30').addEventListener('click', function () { skip(-30); });
    stage.querySelector('.mp-f10').addEventListener('click', function () { skip(10); });
    stage.querySelector('.mp-f30').addEventListener('click', function () { skip(30); });

    /* ---- speed ---- */
    st.speedChip.addEventListener('click', function (e) {
      e.stopPropagation();
      var on = st.speedPop.hidden;
      st.speedPop.hidden = !on;
      st.speedChip.setAttribute('aria-expanded', String(on));
    });
    st.speedPop.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-speed]');
      if (!b) return;
      st.speed = parseFloat(b.getAttribute('data-speed'));
      media.playbackRate = st.speed;
      st.speedChip.textContent = st.speed + '×';
      st.speedPop.hidden = true;
      st.speedChip.setAttribute('aria-expanded', 'false');
    });

    /* ---- volume ---- */
    var savedVol = parseFloat(read(VOL_KEY));
    if (isFinite(savedVol)) { media.volume = savedVol; st.range.value = String(savedVol); }
    st.range.addEventListener('input', function () {
      media.volume = parseFloat(st.range.value);
      media.muted = media.volume === 0;
      store(VOL_KEY, String(media.volume));
      st.mute.innerHTML = media.muted ? ICON.mute : ICON.vol;
    });
    st.mute.addEventListener('click', function () {
      media.muted = !media.muted;
      st.mute.innerHTML = media.muted ? ICON.mute : ICON.vol;
      st.range.value = media.muted ? '0' : String(media.volume);
    });

    /* ---- fullscreen + auto-hiding controls ---- */
    function autoHide() {
      if (!st.overlay) return;
      st.overlay.classList.remove('hidden');
      clearTimeout(st.hideTimer);
      st.hideTimer = setTimeout(function () {
        if (!media.paused) st.overlay.classList.add('hidden');
      }, 2600);
    }
    function setFs(on) {
      card.classList.toggle('is-fs', on);
      document.documentElement.classList.toggle('fs-lock', on);
      if (st.fs) st.fs.innerHTML = on ? ICON.fsExit : ICON.fs;
      if (on && st.bigplay) st.bigplay.classList.remove('off');
    }
    st.setFs = setFs;
    if (st.fs) {
      st.fs.addEventListener('click', function () {
        setFs(!card.classList.contains('is-fs'));
      });
    }
    if (st.overlay) {
      ['pointermove', 'touchstart', 'click'].forEach(function (ev) {
        stage.addEventListener(ev, autoHide, { passive: true });
      });
    }

    /* ---- keyboard ---- */
    document.addEventListener('keydown', function (e) {
      if (open !== st) return;
      var tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); toggle(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); skip(5); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); skip(-5); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); media.volume = Math.min(1, media.volume + 0.1); st.range.value = String(media.volume); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); media.volume = Math.max(0, media.volume - 0.1); st.range.value = String(media.volume); }
      else if (e.key === 'Escape' && card.classList.contains('is-fs')) { setFs(false); }
      else if (e.key === 'Escape') { closeStage(); }
    });

    /* ---- deep link #id ---- */
    if (location.hash === '#' + data.id && data.src) {
      setTimeout(function () { openStage(); }, 300);
    }
  }

  function boot() {
    document.querySelectorAll('.media, .kids-card').forEach(initCard);
    document.addEventListener('langchange', function () {
      document.querySelectorAll('.media, .kids-card').forEach(function (card) {
        var p = card.querySelector('.m-play span');
        if (p) p.textContent = t('ui.play', 'تشغيل');
        var d = card.querySelector('.m-dl span');
        if (d) d.textContent = t('ui.download', 'تحميل');
        var l = card.querySelector('.m-like span');
        if (l) l.textContent = t('ui.like', 'لايك');
        var c = card.querySelector('.m-copy span');
        if (c) c.textContent = t('ui.copy_link', 'نسخ الرابط');
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
