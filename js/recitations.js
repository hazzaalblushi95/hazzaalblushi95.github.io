/* ============================================================
   قائمة التلاوات — المصفوفة الوحيدة التي تُعدّلها
   ============================================================

   كيف تضيف تلاوة جديدة؟
   1) حطّ ملف الـ mp3 داخل مجلد  audio/  (مثال: audio/al-kahf.mp3)
   2) زوّد عنصر جديد في المصفوفة تحت، وخلي  src  هو مسار الملف.
      أي عنصر  src  بتاعه فاضي ("") هيظهر في القائمة بعلامة "قريباً"
      ومش هيتشغّل غير لما تحط الملف.

   ملاحظة: ترتيب العناصر هو ترتيب ظهورها في الصفحة، وأول 3 عناصر
   هي اللي بتظهر في الصفحة الرئيسية تحت عنوان "آخر التلاوات".
   ============================================================ */

window.RECITATIONS = [
  {
    id: "al-fatihah",
    ar: { title: "سورة الفاتحة", sub: "رواية حفص عن عاصم" },
    en: { title: "Al-Fatihah", sub: "Hafs 'an Asim" },
    src: ""
  },
  {
    id: "al-kahf",
    ar: { title: "سورة الكهف", sub: "رواية حفص عن عاصم" },
    en: { title: "Al-Kahf", sub: "Hafs 'an Asim" },
    src: ""
  },
  {
    id: "yasin",
    ar: { title: "سورة يس", sub: "رواية حفص عن عاصم" },
    en: { title: "Ya-Sin", sub: "Hafs 'an Asim" },
    src: ""
  },
  {
    id: "ar-rahman",
    ar: { title: "سورة الرحمن", sub: "رواية حفص عن عاصم" },
    en: { title: "Ar-Rahman", sub: "Hafs 'an Asim" },
    src: ""
  },
  {
    id: "al-mulk",
    ar: { title: "سورة الملك", sub: "رواية حفص عن عاصم" },
    en: { title: "Al-Mulk", sub: "Hafs 'an Asim" },
    src: ""
  },
  {
    id: "maryam",
    ar: { title: "سورة مريم", sub: "رواية حفص عن عاصم" },
    en: { title: "Maryam", sub: "Hafs 'an Asim" },
    src: ""
  },
  {
    id: "ta-ha",
    ar: { title: "سورة طه", sub: "رواية حفص عن عاصم" },
    en: { title: "Ta-Ha", sub: "Hafs 'an Asim" },
    src: ""
  },
  {
    id: "al-hijr",
    ar: { title: "سورة الحجر", sub: "رواية حفص عن عاصم" },
    en: { title: "Al-Hijr", sub: "Hafs 'an Asim" },
    src: ""
  },
  {
    id: "an-najm",
    ar: { title: "سورة النجم", sub: "رواية حفص عن عاصم" },
    en: { title: "An-Najm", sub: "Hafs 'an Asim" },
    src: ""
  },
  {
    id: "yusuf",
    ar: { title: "سورة يوسف", sub: "رواية حفص عن عاصم" },
    en: { title: "Yusuf", sub: "Hafs 'an Asim" },
    src: ""
  }

  /* ---------- مثال جاهز للتجربة ----------
     شيل علامة التعليق عن السطر اللي تحت عشان تسمع المشغّل
     بملف الصوت التجريبي الموجود في مجلد audio/  */
  // ,{ id: "demo", ar: { title: "ملف تجريبي", sub: "للتأكد إن المشغّل شغّال" }, en: { title: "Demo track", sub: "Player test" }, src: "audio/demo-tone.mp3" }
];
