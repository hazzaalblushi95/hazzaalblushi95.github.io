/* عدادات الموقع — Firebase Realtime Database (قراءة واحدة مجمّعة، كتابة مفاتيح فريدة) */
(function () {
  var DB = 'https://hazza-site-default-rtdb.firebaseio.com/counters';
  var K = 'hazza-counters';
  var counts = { listen: {}, likes: {}, visits: 0 };

  function rnd() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }
  function sid() {
    var s = sessionStorage.getItem(K + '-sid');
    if (!s) { s = rnd(); sessionStorage.setItem(K + '-sid', s); }
    return s;
  }
  function did() {
    var d = localStorage.getItem(K + '-did');
    if (!d) { d = rnd() + rnd(); localStorage.setItem(K + '-did', d); }
    return d;
  }
  function fmt(n) {
    n = Number(n) || 0;
    if (n >= 1000000) { var m = (n / 1000000).toFixed(1); return m.replace('.0', '') + 'm'; }
    if (n >= 1000) { var v = (n / 1000).toFixed(1); return v.replace('.0', '') + 'k'; }
    return String(n);
  }
  function put(path, val) {
    try { return fetch(DB + path, { method: 'PUT', body: JSON.stringify(val === undefined ? true : val) }); }
    catch (e) { return null; }
  }
  function del(path) { try { return fetch(DB + path, { method: 'DELETE' }); } catch (e) { return null; } }

  function lab(kind) {
    var L = (document.documentElement.lang || 'ar').slice(0, 2);
    var d = { ar: { a: 'استماع', v: 'مشاهدة' }, en: { a: 'listens', v: 'views' }, fr: { a: 'écoutes', v: 'vues' } }[L] || { a: 'استماع', v: 'مشاهدة' };
    if (kind === 'audio') return d.a;
    if (kind === 'yt' || kind === 'video') return d.v;
    return '';
  }

  function paint() {
    var cards = document.querySelectorAll('.card[data-id], .kids-card[data-id]');
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i], id = card.getAttribute('data-id');
      var l = counts.listen[id] || 0, k = counts.likes[id] || 0;
      var el = card.querySelector('.m-stats');
      if (!el) { el = document.createElement('span'); el.className = 'm-stats'; card.appendChild(el); }
      var lb = lab(card.getAttribute('data-kind') || '');
      el.innerHTML = '<span class="st-l">▶ ' + fmt(l) + (lb ? ' ' + lb : '') + '</span>' +
                     '<span class="st-k">♥ ' + fmt(k) + '</span>';
    }
    var v = document.querySelector('[data-visits]');
    if (v) v.textContent = fmt(counts.visits);
    var tot = 0;
    for (var key in counts.listen) { if (counts.listen[key]) tot += counts.listen[key]; }
    var te = document.querySelector('[data-listens-total]');
    if (te) te.textContent = fmt(tot);
  }

  function load() {
    return fetch(DB + '.json').then(function (r) { return r.json(); }).then(function (j) {
      j = j || {};
      function map(node) {
        var o = j[node] || {}, out = {};
        for (var id in o) { if (o[id]) out[id] = Object.keys(o[id]).length; }
        return out;
      }
      counts.listen = map('listen');
      counts.likes = map('likes');
      counts.visits = j.visits ? Object.keys(j.visits).length : 0;
      paint();
    }).catch(function () {});
  }

  function countListen(id) {
    if (!id) return;
    if (sessionStorage.getItem(K + '-l-' + id)) return;
    sessionStorage.setItem(K + '-l-' + id, '1');
    put('/listen/' + encodeURIComponent(id) + '/' + sid() + '.json');
    counts.listen[id] = (counts.listen[id] || 0) + 1;
    paint();
  }

  function syncLike(id, on) {
    var path = '/likes/' + encodeURIComponent(id) + '/' + did() + '.json';
    if (on) {
      put(path);
      counts.likes[id] = (counts.likes[id] || 0) + 1;
    } else {
      del(path);
      counts.likes[id] = Math.max(0, (counts.likes[id] || 0) - 1);
    }
    paint();
  }

  document.addEventListener('click', function (e) {
    var card = e.target.closest ? e.target.closest('.card[data-id]') : null;
    if (!card) return;
    var id = card.getAttribute('data-id');
    var likeBtn = e.target.closest('.m-like');
    if (likeBtn) {
      setTimeout(function () {
        syncLike(id, likeBtn.getAttribute('aria-pressed') === 'true');
      }, 0);
      return;
    }
    var playBtn = e.target.closest('.m-play, .mp-bigplay, .mp-toggle, .mp-yt-big');
    if (playBtn) countListen(id);
  }, true);

  if (!sessionStorage.getItem(K + '-v')) {
    sessionStorage.setItem(K + '-v', '1');
    put('/visits/' + sid() + '.json');
    counts.visits += 1;
  }
  load();
  window.addEventListener('load', function () { setTimeout(load, 1200); });

  document.addEventListener('langchange', function () { try { paint(); } catch (e) {} });
})();
