/* Languages: English, Urdu, or both side by side.
   Every label on the site is listed here once, as [English, Urdu].
   Lesson content uses the same idea: { en: "...", ur: "..." }. */
window.IDC = window.IDC || {};

IDC.i18n = (function () {
  "use strict";

  const { escape, inline, blocks, plain } = IDC.text;

  const WORDS = {
    // Names and navigation
    siteName: ["Inclusive Digital Classroom", "انکلوسیو ڈیجیٹل کلاس روم"],
    motto: ["One lesson, multiple ways to learn.", "ایک سبق، سیکھنے کے کئی طریقے۔"],
    skip: ["Skip to main content", "اصل مواد پر جائیں"],
    home: ["Home", "ہوم"],
    classes: ["Classes", "جماعتیں"],
    teachers: ["Teacher & Interpreter Corner", "اساتذہ اور ترجمان کارنر"],
    menu: ["Menu", "مینیو"],
    youAreHere: ["You are here", "آپ یہاں ہیں"],

    language: ["Language", "زبان"],
    bothLanguages: ["Both", "دونوں"],

    // Homepage
    welcome: ["Welcome to Inclusive Digital Classroom", "انکلوسیو ڈیجیٹل کلاس روم میں خوش آمدید"],
    homeIntro: [
      "Lahore Board lessons for deaf and hard-of-hearing students of Classes 9 to 12. The same topic is explained in Pakistan Sign Language, pictures, simple words and practice. Choose the way that works for you.",
      "جماعت نہم سے بارہویں تک سماعت سے محروم اور کم سننے والے طلبہ کے لیے لاہور بورڈ کے اسباق۔ ایک ہی عنوان پاکستانی اشاروں کی زبان، تصویروں، آسان الفاظ اور مشق کے ذریعے سمجھایا جاتا ہے۔ جو طریقہ آپ کے لیے آسان ہو، وہی چنیں۔",
    ],
    startLearning: ["Start learning", "سیکھنا شروع کریں"],
    oneTopic: ["One topic", "ایک عنوان"],
    fourWays: ["and four ways to learn it", "اور اسے سیکھنے کے چار طریقے"],
    howSign: ["in Pakistan Sign Language, with captions", "پاکستانی اشاروں کی زبان میں، کیپشن کے ساتھ"],
    howSee: ["in pictures and diagrams", "تصویروں اور خاکوں میں"],
    howRead: ["in simple words", "آسان الفاظ میں"],
    howPractise: ["with short questions", "مختصر سوالات کے ساتھ"],
    chooseClass: ["Choose your class", "اپنی جماعت چنیں"],
    teacherTeaserTitle: ["For teachers and sign language interpreters", "اساتذہ اور اشاروں کی زبان کے ترجمانوں کے لیے"],
    teacherTeaserText: [
      "Read the lesson before you explain it. Teaching materials are arranged by class, subject, chapter and topic.",
      "پڑھانے سے پہلے سبق خود دیکھیں۔ تدریسی مواد جماعت، مضمون، باب اور عنوان کے لحاظ سے رکھا جاتا ہے۔",
    ],
    teacherTeaserLink: ["Open the Teacher & Interpreter Corner", "اساتذہ اور ترجمان کارنر کھولیں"],

    // The four ways
    waySign: ["Sign", "اشارے"],
    waySee: ["See", "دیکھیں"],
    wayRead: ["Read", "پڑھیں"],
    wayPractise: ["Practise", "مشق کریں"],

    // Classes, subjects, chapters
    whichClass: ["Which class are you in?", "آپ کس جماعت میں ہیں؟"],
    chooseSubject: ["Choose a subject", "مضمون چنیں"],
    chapterCountOne: ["1 chapter", "1 باب"],
    chapterCountMany: ["%n chapters", "%n ابواب"],
    unitCountOne: ["1 unit", "1 یونٹ"],
    unitCountMany: ["%n units", "%n یونٹ"],
    lessonReadyOne: ["1 lesson ready", "1 سبق تیار"],
    lessonReadyMany: ["%n lessons ready", "%n اسباق تیار"],
    readyLegend: ["Topics with a button are ready to learn. We are still preparing the others.", "جن عنوانات کے ساتھ بٹن ہے وہ پڑھنے کے لیے تیار ہیں۔ باقی پر کام جاری ہے۔"],
    noneReadyYet: ["The lessons for these chapters are being prepared.", "ان ابواب کے اسباق تیار کیے جا رہے ہیں۔"],
    noChaptersTitle: ["The chapters are being prepared", "ابواب تیار کیے جا رہے ہیں"],
    noChaptersText: ["The chapters and topics of this subject will be listed here.", "اس مضمون کے ابواب اور عنوانات یہاں درج ہوں گے۔"],
    otherSubjects: ["Other subjects in %s:", "%s کے دوسرے مضامین:"],
    book: ["Textbook", "درسی کتاب"],
    findTopic: ["Find a chapter or topic", "باب یا عنوان تلاش کریں"],
    findTopicExample: ["Type part of its name", "نام کا کچھ حصہ لکھیں"],
    readyNow: ["Ready to learn now", "ابھی پڑھنے کے لیے تیار"],
    chaptersAndTopics: ["Chapters and topics", "ابواب اور عنوانات"],
    unit: ["Unit %n", "یونٹ %n"],
    chapter: ["Chapter %n", "باب %n"],
    openLesson: ["Open lesson", "سبق کھولیں"],
    topicsComing: ["The topics of this chapter will be listed here.", "اس باب کے عنوانات یہاں درج ہوں گے۔"],
    topicCountOne: ["1 topic", "1 عنوان"],
    topicCountMany: ["%n topics", "%n عنوانات"],
    foundOne: ["1 result", "1 نتیجہ"],
    foundMany: ["%n results", "%n نتائج"],
    foundNone: ["Nothing matches “%s”. Check the spelling or try a shorter word.", "«%s» نہیں ملا۔ ہجے دیکھیں یا چھوٹا لفظ لکھیں۔"],

    // Lesson page
    waysTitle: ["Choose how you want to learn", "چنیں کہ آپ کیسے سیکھنا چاہتے ہیں"],
    inThisLesson: ["In this lesson", "اس سبق میں"],
    stageUnderstand: ["Understand", "سمجھیں"],
    stageExplore: ["Explore", "دیکھیں"],
    stagePractise: ["Practise", "مشق کریں"],
    stageRevise: ["Revise", "دہرائیں"],
    secIntro: ["Introduction", "تعارف"],
    secGoals: ["What you will learn", "آپ کیا سیکھیں گے"],
    secExplain: ["Simple explanation", "آسان وضاحت"],
    secPictures: ["Pictures and diagrams", "تصویریں اور خاکے"],
    secVideo: ["Video and sign language", "ویڈیو اور اشاروں کی زبان"],
    secExamples: ["Worked examples", "حل شدہ مثالیں"],
    secPractice: ["Practice", "مشق"],
    secSummary: ["Summary", "خلاصہ"],
    before: ["You should already know", "آپ کو یہ پہلے سے آنا چاہیے"],
    goalsLead: ["After this lesson you will be able to:", "اس سبق کے بعد آپ:"],
    importantWords: ["Important words", "اہم الفاظ"],
    word: ["Word", "لفظ"],
    urduWord: ["Urdu", "اردو"],
    meaning: ["Meaning", "مطلب"],
    signColumn: ["Sign", "اشارہ"],
    seeSign: ["See the sign", "اشارہ دیکھیں"],
    seeSignFor: ["See the sign for “%s” in the PSL dictionary (opens in a new tab)", "«%s» کا اشارہ PSL لغت میں دیکھیں (نئی ٹیب میں کھلے گا)"],
    noSign: ["Ask your interpreter", "اپنے ترجمان سے پوچھیں"],
    toTeacherResources: ["Teaching resources for this lesson", "اس سبق کا تدریسی مواد"],
    lessonPendingTitle: ["This lesson is not ready yet", "یہ سبق ابھی تیار نہیں"],
    lessonPendingText: ["We are still preparing it. Go back to the chapter list to find a lesson that is ready.", "یہ سبق ابھی تیار کیا جا رہا ہے۔ تیار سبق دیکھنے کے لیے ابواب کی فہرست پر واپس جائیں۔"],
    backToChapters: ["Back to the chapters", "ابواب پر واپس جائیں"],

    // Video and signs
    video: ["Video", "ویڈیو"],
    pslVideo: ["Pakistan Sign Language video", "پاکستانی اشاروں کی زبان کی ویڈیو"],
    pslReviewed: ["Sign language checked by: %s", "اشاروں کی زبان کی جانچ: %s"],
    captionsText: ["Captions as text", "کیپشن تحریر میں"],
    signsTitle: ["Signs for this lesson", "اس سبق کے اشارے"],
    signsText: ["Each word opens its video in the Pakistan Sign Language dictionary by FESF, in a new tab.", "ہر لفظ FESF کی پاکستانی اشاروں کی زبان کی لغت میں اپنی ویڈیو نئی ٹیب میں کھولتا ہے۔"],
    videoProblem: ["This video could not be played here.", "یہ ویڈیو یہاں نہیں چل سکی۔"],
    videoOpen: ["Open the video in a new tab", "ویڈیو نئی ٹیب میں کھولیں"],

    // Worked examples
    example: ["Example %n", "مثال %n"],
    showNextStep: ["Show the next step", "اگلا مرحلہ دکھائیں"],
    showAllSteps: ["Show all steps", "تمام مراحل دکھائیں"],
    hideSteps: ["Hide the steps", "مراحل چھپائیں"],
    allStepsShown: ["All steps are shown.", "تمام مراحل دکھا دیے گئے ہیں۔"],
    tryFirst: ["Try it on paper first. Then open the steps one at a time.", "پہلے کاغذ پر خود حل کریں۔ پھر ایک ایک مرحلہ کھولیں۔"],

    // Practice
    practiceKinds: ["Kinds of practice", "مشق کی اقسام"],
    kindChoice: ["Multiple choice", "درست جواب چنیں"],
    kindBlanks: ["Fill in the blanks", "خالی جگہ پُر کریں"],
    kindMatch: ["Match", "ملائیں"],
    kindOrder: ["Put in order", "ترتیب دیں"],
    kindShort: ["Short questions", "مختصر سوالات"],
    question: ["Question %n", "سوال %n"],
    check: ["Check", "جانچیں"],
    checkQuestion: ["Check question %n", "سوال %n جانچیں"],
    checkAll: ["Check my answers", "میرے جوابات جانچیں"],
    correct: ["Correct.", "درست۔"],
    notCorrect: ["Not correct yet. Try again.", "ابھی درست نہیں۔ دوبارہ کوشش کریں۔"],
    chooseFirst: ["Choose an answer first.", "پہلے کوئی جواب چنیں۔"],
    writeFirst: ["Write an answer first.", "پہلے جواب لکھیں۔"],
    hint: ["Hint: %s", "اشارہ: %s"],
    yourAnswer: ["Your answer", "آپ کا جواب"],
    showAnswer: ["Show the answer", "جواب دکھائیں"],
    modelAnswer: ["Model answer", "نمونے کا جواب"],
    shortHelp: ["Write your own answer first. Then compare it with the model answer.", "پہلے اپنا جواب لکھیں۔ پھر اسے نمونے کے جواب سے ملائیں۔"],
    matchHelp: ["Choose the correct match for each line.", "ہر سطر کے لیے درست جوڑ چنیں۔"],
    choose: ["Choose", "چنیں"],
    moveUp: ["Move up: %s", "اوپر کریں: %s"],
    moveDown: ["Move down: %s", "نیچے کریں: %s"],
    movedTo: ["Now in place %n.", "اب نمبر %n پر ہے۔"],
    scoreOf: ["%n of %t correct", "%t میں سے %n درست"],
    allCorrect: ["All correct. Well done.", "سب درست ہیں۔ شاباش۔"],
    tryAgain: ["Start again", "دوبارہ شروع کریں"],

    // Summary
    keyPoints: ["Key points", "اہم نکات"],
    tableTitle: ["Remember this", "یہ یاد رکھیں"],
    formulas: ["Formulas", "فارمولے"],
    mistakes: ["Common mistakes", "عام غلطیاں"],
    printSummary: ["Print this summary", "یہ خلاصہ پرنٹ کریں"],

    // Teacher & Interpreter Corner
    teachersIntro: ["Prepare a lesson before you teach or interpret it.", "پڑھانے یا ترجمانی کرنے سے پہلے سبق کی تیاری کریں۔"],
    findMaterials: ["Find materials for a lesson", "سبق کا مواد تلاش کریں"],
    filterClass: ["Class", "جماعت"],
    filterSubject: ["Subject", "مضمون"],
    filterChapter: ["Chapter", "باب"],
    filterTopic: ["Topic", "عنوان"],
    filterKind: ["Kind of material", "مواد کی قسم"],
    all: ["All", "تمام"],
    clearFilters: ["Clear filters", "فلٹر ختم کریں"],
    noResourcesTitle: ["The materials are being prepared", "مواد تیار کیا جا رہا ہے"],
    noResources: ["Teaching materials will be listed here, arranged by class, subject, chapter and topic.", "تدریسی مواد یہاں جماعت، مضمون، باب اور عنوان کے لحاظ سے درج ہوگا۔"],
    noResourcesMatch: ["No materials match these filters.", "ان فلٹرز کے مطابق کوئی مواد نہیں ملا۔"],
    openLessonPage: ["Open the student lesson", "طلبہ کا سبق کھولیں"],
    download: ["Download", "ڈاؤن لوڈ کریں"],
    print: ["Print", "پرنٹ کریں"],
    allResources: ["All teaching materials", "تمام تدریسی مواد"],

    // Kinds of teaching material
    kind_plan: ["Lesson plans", "سبق کے منصوبے"],
    kind_simple: ["Difficult topics made simple", "مشکل عنوانات آسان الفاظ میں"],
    kind_words: ["Vocabulary and definitions", "الفاظ اور ان کے معنی"],
    kind_interpreter: ["Interpreter notes", "ترجمان کے نوٹس"],
    kind_method: ["Teaching methods", "تدریسی طریقے"],
    kind_worksheet: ["Worksheets to print", "پرنٹ کے لیے ورک شیٹس"],
    kind_visual: ["Diagrams and visual materials", "خاکے اور بصری مواد"],
    kind_activity: ["Classroom activities", "کلاس کی سرگرمیاں"],

    // Other
    notFoundTitle: ["This page does not exist", "یہ صفحہ موجود نہیں"],
    notFoundText: ["The link may be old or typed wrongly.", "ہو سکتا ہے لنک پرانا ہو یا غلط لکھا گیا ہو۔"],
    goHome: ["Go to the homepage", "ہوم پیج پر جائیں"],
    footerAbout: ["For deaf and hard-of-hearing students of Classes 9 to 12 (Lahore Board), their teachers, sign language interpreters and parents.", "لاہور بورڈ کی جماعت نہم سے بارہویں کے سماعت سے محروم اور کم سننے والے طلبہ، ان کے اساتذہ، اشاروں کی زبان کے ترجمانوں اور والدین کے لیے۔"],
    previewBar: ["Preview of your unpublished changes. Visitors cannot see this.", "یہ آپ کی غیر شائع شدہ تبدیلیوں کی جھلک ہے۔ دوسرے لوگ اسے نہیں دیکھ سکتے۔"],
    previewBack: ["Back to the studio", "سٹوڈیو پر واپس جائیں"],
  };

  // "en", "ur" or "both". Set by the language switch, stored with the other preferences.
  function mode() {
    return document.documentElement.dataset.lang || "en";
  }

  // The language used where only one can appear, such as labels read by a screen reader.
  function main() {
    return mode() === "ur" ? "ur" : "en";
  }

  function fill(sentence, values, format) {
    return sentence.replace(/%([a-z])/g, (whole, name) => (values && name in values ? format(values[name]) : whole));
  }

  // Shows a value in the chosen language. If the Urdu is missing, the English appears instead,
  // marked as English so that screen readers and fonts treat it correctly.
  function arrange(en, ur, format, tag, bothClass) {
    const current = mode();
    if (current === "both" && ur && en && ur !== en) {
      return `<${tag} class="${bothClass}"><${tag} lang="en">${format(en, "en")}</${tag}><${tag} lang="ur" dir="rtl">${format(ur, "ur")}</${tag}></${tag}>`;
    }
    if (current === "ur") {
      return ur ? format(ur, "ur") : `<${tag} lang="en" dir="ltr">${format(en, "en")}</${tag}>`;
    }
    if (en) return format(en, "en");
    return ur ? `<${tag} lang="ur" dir="rtl">${format(ur, "ur")}</${tag}>` : "";
  }

  function read(value) {
    if (!value) return { en: "", ur: "" };
    if (typeof value === "string") return { en: value, ur: "" };
    return { en: value.en || "", ur: value.ur || "" };
  }

  // A label from the list above, as HTML.
  function t(key, values) {
    const [en, ur] = WORDS[key] || [key, ""];
    return arrange(en, ur, (sentence) => fill(escape(sentence), values, escape), "span", "pair");
  }

  // The same label as plain text in the main language, for attributes and announcements.
  function say(key, values) {
    const [en, ur] = WORDS[key] || [key, ""];
    return fill(main() === "ur" ? ur || en : en, values, String);
  }

  // Lesson content on one line, as HTML.
  function show(value) {
    const { en, ur } = read(value);
    return arrange(en, ur, inline, "span", "pair");
  }

  // Lesson content as paragraphs and lists. In "Both" mode the languages sit side by side.
  function showBlocks(value, headingLevel) {
    const { en, ur } = read(value);
    return arrange(en, ur, (text, lang) => blocks(text, lang, headingLevel), "div", "pair-blocks");
  }

  function sayValue(value) {
    const { en, ur } = read(value);
    return plain(main() === "ur" ? ur || en : en || ur);
  }

  // Only the main language, even in "Both" mode. Used in tight places such as the breadcrumb.
  function one(value) {
    const { en, ur } = read(value);
    if (main() === "ur" && ur) return inline(ur, "ur");
    return main() === "ur" ? `<span lang="en" dir="ltr">${inline(en, "en")}</span>` : inline(en, "en");
  }

  // Fills labels in index.html: data-t (text), data-one (text, one language only),
  // data-t-label (accessible name).
  function fillPage(root) {
    root.querySelectorAll("[data-one]").forEach((element) => {
      element.textContent = say(element.dataset.one);
    });
    root.querySelectorAll("[data-t]").forEach((element) => {
      element.innerHTML = t(element.dataset.t);
    });
    root.querySelectorAll("[data-t-label]").forEach((element) => {
      element.setAttribute("aria-label", say(element.dataset.tLabel));
    });
  }

  return { WORDS, mode, main, t, say, show, showBlocks, sayValue, one, read, fillPage };
})();
