/* ==========================================================================
   Bilingual English + Urdu Support Helpers
   Ensures switching "English + Urdu" updates UI labels, headings, buttons,
   and lesson structure labels across every page of the website.
   ========================================================================== */

window.IDC_I18N = (function () {
  function isUrdu() {
    return document.documentElement.getAttribute("data-lang") === "en-ur";
  }

  function bi(enText, urText) {
    if (!urText) return enText;
    return isUrdu()
      ? `${enText} <span class="urdu-inline" style="display:inline-block;">${urText}</span>`
      : enText;
  }

  function biBlock(urText) {
    if (!urText || !isUrdu()) return "";
    return `<div class="urdu-block" style="display:block;">${urText}</div>`;
  }

  const LABELS = {
    navHome: { en: "Home", ur: "ہوم" },
    navClasses: { en: "Classes 9–12", ur: "جماعت 9 تا 12" },
    navTeacher: { en: "Teacher & Interpreter Corner", ur: "استاد اور مترجم کارنر" },
    startLearning: { en: "Start Learning", ur: "سیکھنا شروع کریں" },
    selectClass: { en: "Select Your Class", ur: "اپنی جماعت منتخب کریں" },
    selectSubject: { en: "Select a Subject", ur: "مضمون منتخب کریں" },
    browseChapters: { en: "Browse Chapters", ur: "ابواب دیکھیں" },
    openLesson: { en: "Open Lesson", ur: "سبق کھولیں" },
    secA: { en: "Topic Introduction", ur: "سبق کا تعارف" },
    secB: { en: "Learning Objectives", ur: "تدریسی مقاصد" },
    secC: { en: "Simple Written Explanation", ur: "آسان تحریری وضاحت" },
    secD: { en: "Visual Explanations", ur: "بصری وضاحت اور خاکے" },
    secE: { en: "Video & PSL Explanation", ur: "ویڈیو اور اشاروں کی زبان (PSL)" },
    secF: { en: "Audio Explanation & Written Transcripts", ur: "آڈیو وضاحت اور تحریری متن" },
    secG: { en: "Worked Examples", ur: "حل شدہ مثالیں" },
    secH: { en: "Practice Activities", ur: "مشقی سرگرمیاں" },
    secI: { en: "Lesson Summary", ur: "سبق کا خلاصہ" },
    teacherTitle: { en: "Teacher & Interpreter Corner", ur: "استاد اور مترجم کارنر" },
    noSyllabus: { en: "No syllabus uploaded yet.", ur: "ابھی تک نصاب اپلوڈ نہیں کیا گیا۔" },
    noResources: { en: "No teaching or interpreter resources uploaded yet.", ur: "ابھی تک کوئی تدریسی مواد اپلوڈ نہیں کیا گیا۔" },
    understand: { en: "1. Understand", ur: "۱۔ سمجھیں" },
    explore: { en: "2. Explore", ur: "۲۔ دیکھیں" },
    practise: { en: "3. Practise", ur: "۳۔ مشق کریں" },
    revise: { en: "4. Revise", ur: "۴۔ دہرائیں" }
  };

  function t(key) {
    const entry = LABELS[key];
    if (!entry) return key;
    return bi(entry.en, entry.ur);
  }

  return {
    isUrdu,
    bi,
    biBlock,
    t
  };
})();
