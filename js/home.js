/* ============================================================
   الصفحة الرئيسية: يعرض أول 3 تلاوات من مصفوفة RECITATIONS
   ============================================================ */
(function () {
  "use strict";
  var box = document.getElementById("latestList");
  if (!box || !window.RECITATIONS) return;

  function pad(n) { return n < 10 ? "0" + n : String(n); }
  function curLang() { return document.documentElement.getAttribute("lang") === "en" ? "en" : "ar"; }

  function render() {
    var lang = curLang();
    var items = window.RECITATIONS.slice(0, 3);
    box.innerHTML = "";
    items.forEach(function (item, i) {
      var info = item[lang] || item.ar;
      var ready = !!item.src;
      var a = document.createElement("a");
      a.className = "track";
      a.href = "recitations.html?track=" + encodeURIComponent(item.id);
      a.setAttribute("data-d", String(i + 1));
      a.innerHTML =
        '<span class="num">' + pad(i + 1) + "</span>" +
        '<span class="t-main"><span class="t-title"></span><span class="t-sub"></span></span>' +
        '<span class="t-tag' + (ready ? " ready" : "") + '">' +
        (ready ? (lang === "ar" ? "متاح" : "Ready") : lang === "ar" ? "قريباً" : "Soon") +
        "</span>" +
        '<span class="t-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M8 5.14v13.72c0 .8.87 1.3 1.56.9l11.2-6.86a1.05 1.05 0 0 0 0-1.8L9.56 4.24A1.05 1.05 0 0 0 8 5.14Z"/></svg></span>';
      a.querySelector(".t-title").textContent = info.title;
      a.querySelector(".t-sub").textContent = info.sub;
      a.setAttribute("aria-label", info.title);
      box.appendChild(a);
    });
  }

  render();
  document.addEventListener("langchange", render);
})();
