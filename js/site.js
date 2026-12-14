/* ============================================================
   هزاع البلوشي | Hazza Al Balushi
   سكربت مشترك: تبديل اللغة، القائمة، حركات الظهور
   ============================================================ */
(function () {
  "use strict";

  var STORE_KEY = "hazza-lang";
  var html = document.documentElement;

  /* ---------- اللغة ---------- */
  function applyLang(lang) {
    var isAr = lang !== "en";
    html.setAttribute("lang", isAr ? "ar" : "en");
    html.setAttribute("dir", isAr ? "rtl" : "ltr");

    document.querySelectorAll("[data-ar]").forEach(function (el) {
      var val = el.getAttribute(isAr ? "data-ar" : "data-en");
      if (val !== null) el.textContent = val;
    });
    document.querySelectorAll("[data-ar-label]").forEach(function (el) {
      var val = el.getAttribute(isAr ? "data-ar-label" : "data-en-label");
      if (val !== null) el.setAttribute("aria-label", val);
    });

    var titleEl = document.querySelector("title");
    if (titleEl) {
      var t = titleEl.getAttribute(isAr ? "data-ar" : "data-en");
      if (t) document.title = t;
    }

    var btn = document.getElementById("langBtn");
    if (btn) {
      btn.textContent = isAr ? "EN" : "ع";
      btn.setAttribute("aria-label", isAr ? "Switch to English" : "التبديل إلى العربية");
    }

    try { localStorage.setItem(STORE_KEY, isAr ? "ar" : "en"); } catch (e) {}
    document.dispatchEvent(new CustomEvent("langchange", { detail: { lang: isAr ? "ar" : "en" } }));
  }

  var saved = null;
  try { saved = localStorage.getItem(STORE_KEY); } catch (e) {}
  if (saved === "en") applyLang("en");

  var langBtn = document.getElementById("langBtn");
  if (langBtn) {
    langBtn.addEventListener("click", function () {
      applyLang(html.getAttribute("lang") === "ar" ? "en" : "ar");
    });
  }

  /* ---------- قائمة الموبايل ---------- */
  var burger = document.getElementById("burger");
  var nav = document.getElementById("nav");
  if (burger && nav) {
    burger.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        nav.classList.remove("open");
        burger.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- حركات الظهور ---------- */
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && items.length) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- السنة ---------- */
  var y = document.getElementById("year");
  if (y) y.textContent = String(new Date().getFullYear());

  window.HZ = window.HZ || {};
  window.HZ.applyLang = applyLang;
  window.HZ.lang = function () { return html.getAttribute("lang") === "en" ? "en" : "ar"; };
})();
