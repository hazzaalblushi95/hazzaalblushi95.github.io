/* ============================================================
   المشغّل — يقرأ window.RECITATIONS ويبني القائمة والمشغّل
   ============================================================ */
(function () {
  "use strict";

  var list = document.getElementById("playlist");
  if (!list || !window.RECITATIONS) return;

  var data = window.RECITATIONS;
  var player = document.getElementById("player");
  var audio = new Audio();
  audio.preload = "metadata";

  var els = {
    title: document.getElementById("pTitle"),
    sub: document.getElementById("pSub"),
    play: document.getElementById("playToggle"),
    prev: document.getElementById("prevBtn"),
    next: document.getElementById("nextBtn"),
    seek: document.getElementById("seek"),
    cur: document.getElementById("curTime"),
    dur: document.getElementById("durTime"),
    vol: document.getElementById("volBtn"),
    volRange: document.getElementById("volRange"),
    cover: document.getElementById("pCover")
  };

  var T = {
    ar: { soon: "قريباً", ready: "متاح", play: "تشغيل", pause: "إيقاف مؤقت", playA: "تشغيل", pauseA: "إيقاف مؤقت", mute: "كتم الصوت", unmute: "تشغيل الصوت", noTrack: "اختر تلاوة من القائمة" },
    en: { soon: "Soon", ready: "Ready", play: "Play", pause: "Pause", playA: "Play", pauseA: "Pause", mute: "Mute", unmute: "Unmute", noTrack: "Pick a recitation from the list" }
  };
  function curLang() { return document.documentElement.getAttribute("lang") === "en" ? "en" : "ar"; }
  function t(key) { return T[curLang()][key]; }

  var current = -1;
  var order = data.map(function (_, i) { return i; }).filter(function (i) { return !!data[i].src; });

  var ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.14v13.72c0 .8.87 1.3 1.56.9l11.2-6.86a1.05 1.05 0 0 0 0-1.8L9.56 4.24A1.05 1.05 0 0 0 8 5.14Z"/></svg>';
  var ICON_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5h3.2c.44 0 .8.36.8.8v13.4c0 .44-.36.8-.8.8H7a.8.8 0 0 1-.8-.8V5.3c0-.44.36-.8.8-.8Zm6.8 0H17c.44 0 .8.36.8.8v13.4c0 .44-.36.8-.8.8h-3.2a.8.8 0 0 1-.8-.8V5.3c0-.44.36-.8.8-.8Z"/></svg>';
  var ICON_LOAD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9h-2.2A6.8 6.8 0 1 1 12 5.2Z"><animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="1s" repeatCount="indefinite"/></path></svg>';

  function pad(n) { return n < 10 ? "0" + n : String(n); }
  function fmt(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ":" + pad(s);
  }

  /* ---------- بناء القائمة ---------- */
  function buildList() {
    var frag = document.createDocumentFragment();
    data.forEach(function (item, i) {
      var row = document.createElement("div");
      row.className = "track reveal";
      row.setAttribute("role", "listitem");
      row.dataset.id = item.id;

      var lang = curLang();
      var info = item[lang] || item.ar;
      var ready = !!item.src;

      row.innerHTML =
        '<span class="num">' + pad(i + 1) + "</span>" +
        '<span class="t-main"><span class="t-title"></span><span class="t-sub"></span></span>' +
        '<span class="t-tag' + (ready ? " ready" : "") + '"></span>' +
        '<button class="t-play" type="button">' + ICON_PLAY + "</button>";

      row.querySelector(".t-title").textContent = info.title;
      row.querySelector(".t-sub").textContent = info.sub;
      row.querySelector(".t-tag").textContent = ready ? t("ready") : t("soon");

      var btn = row.querySelector(".t-play");
      if (!ready) {
        btn.disabled = true;
        btn.setAttribute("aria-label", info.title + " — " + t("soon"));
      } else {
        btn.setAttribute("aria-label", t("play") + " — " + info.title);
        btn.addEventListener("click", function () {
          if (current === i && !audio.paused) audio.pause();
          else playAt(i);
        });
      }
      frag.appendChild(row);
    });
    list.innerHTML = "";
    list.appendChild(frag);
    list.setAttribute("role", "list");
    observeReveal();
    markCurrent();
  }

  function observeReveal() {
    var rows = list.querySelectorAll(".reveal:not(.in)");
    if (!("IntersectionObserver" in window)) {
      rows.forEach(function (r) { r.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.05 });
    rows.forEach(function (r) { io.observe(r); });
  }

  function markCurrent() {
    list.querySelectorAll(".track").forEach(function (row, i) {
      var on = i === current;
      row.classList.toggle("is-playing", on && !audio.paused);
      var b = row.querySelector(".t-play");
      if (!b.disabled) {
        b.innerHTML = on && !audio.paused ? ICON_PAUSE : ICON_PLAY;
        var lang = curLang();
        var info = data[i][lang] || data[i].ar;
        b.setAttribute("aria-label", (on && !audio.paused ? t("pause") : t("play")) + " — " + info.title);
      }
    });
  }

  /* ---------- التشغيل ---------- */
  function playAt(i) {
    if (!data[i] || !data[i].src) return;
    if (current === i) {
      if (audio.paused) audio.play(); else audio.pause();
      return;
    }
    current = i;
    audio.src = data[i].src;
    audio.play().catch(function () {});
    var lang = curLang();
    var info = data[i][lang] || data[i].ar;
    els.title.textContent = info.title;
    els.sub.textContent = info.sub;
    player.classList.add("on");
    if ("mediaSession" in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: info.title,
          artist: "هزاع البلوشي",
          album: "تلاوات"
        });
      } catch (e) {}
    }
    markCurrent();
  }

  function step(dir) {
    if (!order.length) return;
    var pos = order.indexOf(current);
    var nextPos = pos === -1 ? (dir > 0 ? 0 : order.length - 1) : (pos + dir + order.length) % order.length;
    playAt(order[nextPos]);
  }

  /* ---------- الأحداث ---------- */
  audio.addEventListener("play", function () {
    els.play.innerHTML = ICON_PAUSE;
    els.play.setAttribute("aria-label", t("pauseA"));
    markCurrent();
  });
  audio.addEventListener("pause", function () {
    els.play.innerHTML = ICON_PLAY;
    els.play.setAttribute("aria-label", t("playA"));
    markCurrent();
  });
  audio.addEventListener("loadedmetadata", function () {
    els.dur.textContent = fmt(audio.duration);
    els.seek.max = audio.duration || 0;
  });
  audio.addEventListener("timeupdate", function () {
    els.cur.textContent = fmt(audio.currentTime);
    if (audio.duration) {
      els.seek.value = audio.currentTime;
      els.seek.style.setProperty("--p", (audio.currentTime / audio.duration) * 100 + "%");
    }
  });
  audio.addEventListener("ended", function () { step(1); });
  audio.addEventListener("error", function () {
    els.sub.textContent = "تعذّر تحميل الملف";
  });

  els.play.addEventListener("click", function () {
    if (current === -1) { if (order.length) playAt(order[0]); return; }
    if (audio.paused) audio.play(); else audio.pause();
  });
  els.next.addEventListener("click", function () { step(1); });
  els.prev.addEventListener("click", function () { step(-1); });

  els.seek.addEventListener("input", function () {
    if (!audio.duration) return;
    audio.currentTime = Number(els.seek.value);
    els.seek.style.setProperty("--p", (audio.currentTime / audio.duration) * 100 + "%");
  });

  els.vol.addEventListener("click", function () {
    audio.muted = !audio.muted;
    els.vol.setAttribute("aria-label", audio.muted ? t("unmute") : t("mute"));
    els.vol.innerHTML = audio.muted
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3Zm13.5 3 2.6-2.6-1.4-1.4-2.6 2.6-2.6-2.6-1.4 1.4L14.7 12l-2.6 2.6 1.4 1.4 2.6-2.6 2.6 2.6 1.4-1.4L15.5 12Z"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3Zm12.5-1.2a5.5 5.5 0 0 1 0 8.4v-2.3a3.2 3.2 0 0 0 0-3.8V7.8Z"/></svg>';
  });
  if (els.volRange) {
    els.volRange.addEventListener("input", function () {
      audio.volume = Number(els.volRange.value);
      audio.muted = audio.volume === 0;
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.code !== "Space" || current === -1) return;
    var tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "button") return;
    e.preventDefault();
    if (audio.paused) audio.play(); else audio.pause();
  });

  /* ---------- تبديل اللغة يعيد الرسم ---------- */
  document.addEventListener("langchange", function () {
    buildList();
    if (current > -1) {
      var lang = curLang();
      var info = data[current][lang] || data[current].ar;
      els.title.textContent = info.title;
      els.sub.textContent = info.sub;
    } else {
      els.title.textContent = "—";
      els.sub.textContent = t("noTrack");
    }
  });

  /* ---------- رابط مباشر ?track=id ---------- */
  buildList();
  els.title.textContent = "—";
  els.sub.textContent = t("noTrack");
  els.play.innerHTML = ICON_PLAY;
  els.play.setAttribute("aria-label", t("playA"));
  els.vol.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3Zm12.5-1.2a5.5 5.5 0 0 1 0 8.4v-2.3a3.2 3.2 0 0 0 0-3.8V7.8Z"/></svg>';
  els.vol.setAttribute("aria-label", t("mute"));

  var want = new URLSearchParams(location.search).get("track");
  if (want) {
    var idx = data.findIndex(function (x) { return x.id === want; });
    if (idx > -1) {
      var row = list.querySelectorAll(".track")[idx];
      if (row) {
        row.classList.add("in");
        row.scrollIntoView({ block: "center" });
        row.style.borderColor = "rgba(201,162,39,.55)";
        setTimeout(function () { row.style.borderColor = ""; }, 2200);
        if (data[idx].src) playAt(idx);
      }
    }
  }
})();
