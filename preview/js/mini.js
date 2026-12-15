/* mini.js — persistent mini player: keeps the last audio item across page loads */
(function () {
  var KEY = 'hazza-mini';
  var bar, audio, toggle, titleEl, timeEl, range, closeBtn, curId = '';

  function read() {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  }
  function write(st) {
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
  }
  function fmt(s) {
    s = Math.max(0, Math.floor(s || 0));
    var m = Math.floor(s / 60), r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }

  function build() {
    if (bar) return;
    bar = document.createElement('div');
    bar.className = 'mini-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'mini player');
    bar.innerHTML =
      '<button class="mini-toggle" type="button" aria-label="play/pause">▶</button>' +
      '<div class="mini-meta"><b class="mini-title"></b><span class="mini-time num">0:00</span></div>' +
      '<input class="mini-range" type="range" min="0" max="1000" value="0" step="1" aria-label="seek">' +
      '<button class="mini-close" type="button" aria-label="close">✕</button>';
    document.body.appendChild(bar);

    /* use the site's single audio element when it exists, so the bar drives the real playback */
    audio = document.getElementById('audio');
    if (!audio) {
      audio = document.createElement('audio');
      audio.preload = 'metadata';
      document.body.appendChild(audio);
    }

    toggle = bar.querySelector('.mini-toggle');
    titleEl = bar.querySelector('.mini-title');
    timeEl = bar.querySelector('.mini-time');
    range = bar.querySelector('.mini-range');
    closeBtn = bar.querySelector('.mini-close');

    toggle.addEventListener('click', function () {
      if (!audio.src) return;
      if (audio.paused) { audio.play().catch(function () {}); } else { audio.pause(); }
    });
    closeBtn.addEventListener('click', function () {
      try { audio.pause(); } catch (e) {}
      try { localStorage.removeItem(KEY); } catch (e) {}
      bar.classList.remove('on');
      audio.removeAttribute('src');
      curId = '';
    });
    range.addEventListener('input', function () {
      if (!audio.duration) return;
      audio.currentTime = (range.value / 1000) * audio.duration;
      timeEl.textContent = fmt(audio.currentTime);
    });
    audio.addEventListener('timeupdate', function () {
      if (audio.duration) {
        range.value = Math.round((audio.currentTime / audio.duration) * 1000);
        timeEl.textContent = fmt(audio.currentTime);
      }
      save(audio.currentTime, !audio.paused);
    });
    audio.addEventListener('play', function () { bar.classList.add('playing'); toggle.textContent = '❚❚'; });
    audio.addEventListener('pause', function () { bar.classList.remove('playing'); toggle.textContent = '▶'; save(audio.currentTime, false); });
    audio.addEventListener('ended', function () { bar.classList.remove('playing'); toggle.textContent = '▶'; });
  }

  function save(t, playing) {
    var st = read();
    if (!st || !st.src) return;
    st.t = t || 0;
    st.playing = !!playing;
    st.ts = Date.now();
    write(st);
  }

  function remember(el) {
    if (!el || el.tagName !== 'AUDIO') return;
    var card = el.closest ? el.closest('.card[data-id],.kids-card[data-id]') : null;
    var src = el.currentSrc || el.src;
    if (!src) return;
    var t = card ? (card.querySelector('.m-title') || {}).textContent : '';
    curId = card ? card.getAttribute('data-id') : '';
    write({ id: curId, title: (t || '').trim(), src: src, t: el.currentTime || 0, playing: !el.paused, ts: Date.now() });
    show({ id: curId, title: (t || '').trim(), src: src, t: el.currentTime || 0 });
  }

  function show(st) {
    build();
    var _e = (window.I18N || {})['ui.recitation'];
    var _l = (document.documentElement.lang || 'ar').slice(0, 2);
    titleEl.textContent = st.title || (_e && (_e[_l] || _e.ar)) || 'تلاوة';
    bar.classList.add('on');
    if (audio.getAttribute('src') !== st.src) {
      audio.src = st.src;
      audio.addEventListener('loadedmetadata', function once() {
        audio.removeEventListener('loadedmetadata', once);
        try { audio.currentTime = st.t || 0; } catch (e) {}
        timeEl.textContent = fmt(st.t || 0);
      });
    }
  }

  document.addEventListener('play', function (e) { remember(e.target); }, true);

  window.addEventListener('load', function () {
    var st = read();
    if (!st || !st.src) return;
    if (Date.now() - (st.ts || 0) > 6 * 60 * 60 * 1000) return;
    show(st);
    /* restore position; only auto-resume if the browser allows it without a gesture */
    try { if (st.t) audio.currentTime = st.t; } catch (e) {}
    timeEl.textContent = fmt(st.t || 0);
    if (st.playing) {
      var pr = audio.play();
      if (pr && pr.catch) pr.catch(function () { bar.classList.add('paused'); toggle.textContent = '▶'; });
    }
  });

  document.addEventListener('langchange', function () {
    var st = null;
    try { st = JSON.parse(localStorage.getItem('hazza-mini') || 'null'); } catch (e) {}
    if (st && titleEl) {
      var _e = (window.I18N || {})['ui.recitation'];
      var _l = (document.documentElement.lang || 'ar').slice(0, 2);
      titleEl.textContent = st.title || (_e && (_e[_l] || _e.ar)) || 'تلاوة';
    }
  });
})();
