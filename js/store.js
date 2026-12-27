/* The website's content, read-only.
   Visitors always read the files in /published. Nothing on the public pages can change them.
   The owner can add ?preview to the address to see their own unpublished draft; the draft exists
   only inside the owner's browser, so for everyone else the address shows the published site.

   The site starts empty: classes and subjects are fixed below, and the owner adds everything else
   in the studio (owner.html).

   data = {
     hidden:    { "10": ["islamiyat"] }            subjects the owner has hidden, by class
     books:     [{ id, classId, subjectId, title, unitWord, chapters: [{ id, number, title, topics: [{ id, number, title }] }] }]
     lessons:   { topicId: { ... } }               one lesson for a topic. Its practice is a list of activities: [{ kind, title, items }]
     resources: [{ id, kind, classId, subjectId, chapterId, topicId, title, summary, body, file }]
   }
   Every piece of text is a pair: { en: "...", ur: "..." }.                                        */
window.IDC = window.IDC || {};

IDC.store = (function () {
  "use strict";

  const CLASSES = [
    { id: "9", title: { en: "Class 9", ur: "جماعت نہم" }, stage: { en: "Matric, Part 1", ur: "میٹرک، پارٹ 1" } },
    { id: "10", title: { en: "Class 10", ur: "جماعت دہم" }, stage: { en: "Matric, Part 2", ur: "میٹرک، پارٹ 2" } },
    { id: "11", title: { en: "Class 11", ur: "جماعت گیارہویں" }, stage: { en: "Intermediate, Part 1", ur: "انٹرمیڈیٹ، پارٹ 1" } },
    { id: "12", title: { en: "Class 12", ur: "جماعت بارہویں" }, stage: { en: "Intermediate, Part 2", ur: "انٹرمیڈیٹ، پارٹ 2" } },
  ];

  const SUBJECTS = [
    { id: "mathematics", title: { en: "Mathematics", ur: "ریاضی" }, about: { en: "Numbers, algebra, geometry and everyday sums.", ur: "اعداد، الجبرا، جیومیٹری اور روزمرہ کا حساب۔" } },
    { id: "english", title: { en: "English", ur: "انگریزی" }, about: { en: "Reading, writing, grammar and vocabulary.", ur: "پڑھنا، لکھنا، گرامر اور ذخیرۂ الفاظ۔" } },
    { id: "islamiyat", title: { en: "Islamiyat", ur: "اسلامیات" }, about: { en: "The Quran, Hadith, beliefs and good character.", ur: "قرآن، حدیث، عقائد اور اخلاق۔" } },
    { id: "pakistan-studies", title: { en: "Social Studies / Pakistan Studies", ur: "معاشرتی علوم / مطالعہ پاکستان" }, short: { en: "Social Studies", ur: "معاشرتی علوم" }, about: { en: "The history, geography and people of Pakistan.", ur: "پاکستان کی تاریخ، جغرافیہ اور لوگ۔" } },
  ];

  const RESOURCE_KINDS = ["plan", "simple", "words", "interpreter", "method", "worksheet", "visual", "activity"];

  const EMPTY = { version: 4, updated: "", hidden: {}, books: [], lessons: {}, resources: [] };
  const wantsPreview = new URLSearchParams(window.location.search).has("preview");

  let data = EMPTY;
  let previewing = false;

  const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);

  // Until version 3 a lesson kept each kind of practice in a list of its own.
  function activitiesOf({ choice, blanks, match, order, short }) {
    const { instruction, steps } = order || {};
    return Object.entries({ choice, blanks, match, order: steps, short })
      .filter(([, items]) => (items || []).length)
      .map(([kind, items]) => ({ kind, title: (kind === "order" && instruction) || { en: "", ur: "" }, items }));
  }

  function tidyLesson(lesson) {
    return { ...lesson, practice: Array.isArray(lesson.practice) ? lesson.practice : activitiesOf(lesson.practice || {}) };
  }

  function tidy(source) {
    const safe = isObject(source) ? source : EMPTY;
    return {
      version: EMPTY.version,
      updated: safe.updated || "",
      hidden: isObject(safe.hidden) ? safe.hidden : {},
      books: Array.isArray(safe.books) ? safe.books : [],
      lessons: isObject(safe.lessons) ? Object.fromEntries(Object.entries(safe.lessons).map(([topicId, lesson]) => [topicId, tidyLesson(lesson)])) : {},
      resources: Array.isArray(safe.resources) ? safe.resources : [],
    };
  }

  function loadScript(address) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = address;
      script.onload = resolve;
      script.onerror = () => reject(new Error(`Could not load ${address}`));
      document.head.append(script);
    });
  }

  async function ready() {
    // The minute in the address makes browsers fetch newly published content straight away.
    await loadScript(`published/site-data.js?v=${Math.floor(Date.now() / 60000)}`);
    if (!window.IDC_PUBLISHED && !wantsPreview) throw new Error("published/site-data.js cannot be read.");
    data = tidy(window.IDC_PUBLISHED);
    if (!wantsPreview) return;
    await loadScript("js/owner/draft.js");
    const draft = await IDC.draft.load();
    if (draft) {
      data = tidy(draft);
      previewing = true;
    }
  }

  /* --- Classes and subjects ----------------------------------------------- */

  const findClass = (id) => CLASSES.find((item) => item.id === id);
  const findSubject = (id) => SUBJECTS.find((item) => item.id === id);
  const subjectsFor = (classId) => SUBJECTS.filter((subject) => !(data.hidden[classId] || []).includes(subject.id));
  const booksFor = (classId, subjectId) => data.books.filter((book) => book.classId === classId && book.subjectId === subjectId && (book.chapters || []).length);

  /* --- Lessons ------------------------------------------------------------- */

  // Is there anything written, chosen or uploaded in this value? Yes/no settings and numbers do not count.
  function hasContent(value) {
    if (typeof value === "string") return value.trim() !== "";
    if (Array.isArray(value)) return value.some(hasContent);
    if (isObject(value)) return Object.values(value).some(hasContent);
    return false;
  }

  const keep = (list, test) => (Array.isArray(list) ? list : []).filter(test);

  // Leaves out blank answers and points at the right one again. Without a right answer there is no question.
  function finishedChoice(question) {
    const options = (question.options || []).map((option, index) => ({ option, index })).filter(({ option }) => hasContent(option));
    const answer = options.findIndex(({ index }) => index === question.answer);
    return { ...question, options: options.map(({ option }) => option), answer };
  }

  // What an activity needs before students can do it. Anything unfinished is left out.
  const FINISHED = {
    choice: (items) => keep(items, (question) => hasContent(question.question)).map(finishedChoice).filter((question) => question.answer >= 0 && question.options.length > 1),
    blanks: (items) => keep(items, ({ prompt = {}, answers }) => /_{2,}/.test(`${prompt.en || ""}${prompt.ur || ""}`) && hasContent(answers)),
    match: (items) => keep(items, (item) => hasContent(item.left) && hasContent(item.right)),
    order: (items) => (keep(items, hasContent).length > 1 ? keep(items, hasContent) : []),
    words: (items) => keep(items, (item) => hasContent(item.word)),
    dictionary: (items) => keep(items, hasContent),
    short: (items) => keep(items, (question) => hasContent(question.question)),
  };

  // The lesson without anything the owner has started but not finished, so students never meet an empty box.
  function finished(content) {
    const summary = content.summary || {};
    return {
      ...content,
      before: keep(content.before, hasContent),
      objectives: keep(content.objectives, hasContent),
      explanation: keep(content.explanation, hasContent),
      words: keep(content.words, (item) => hasContent(item.word)),
      pictures: keep(content.pictures, (picture) => hasContent(picture.src)),
      videos: keep(content.videos, (video) => hasContent(video.src) || hasContent(video.link)),
      signs: keep(content.signs, (sign) => hasContent(sign.word) && /^https:\/\//.test(sign.url || "")),
      examples: keep(content.examples, (example) => hasContent(example.question)).map((example) => ({ ...example, steps: keep(example.steps, hasContent) })),
      practice: keep(content.practice, (activity) => FINISHED[activity.kind])
        .map((activity) => ({ ...activity, items: FINISHED[activity.kind](activity.items) }))
        .filter((activity) => activity.items.length),
      summary: {
        points: keep(summary.points, hasContent),
        table: keep(summary.table, hasContent),
        formulas: keep(summary.formulas, hasContent),
        mistakes: keep(summary.mistakes, hasContent),
      },
    };
  }

  function lesson(topicId) {
    return Object.prototype.hasOwnProperty.call(data.lessons, topicId) ? finished(data.lessons[topicId]) : null;
  }

  // Students see a lesson when it has something in it and the owner has not hidden it.
  function isReady(topicId) {
    const content = lesson(topicId);
    return Boolean(content && !content.hidden && hasContent(content));
  }

  // Finds a topic together with its chapter, book, subject and class.
  function place(topicId) {
    for (const book of data.books) {
      for (const chapter of book.chapters || []) {
        const topic = (chapter.topics || []).find((item) => item.id === topicId);
        if (topic) {
          return { topic, chapter, book, subject: findSubject(book.subjectId), klass: findClass(book.classId) };
        }
      }
    }
    return null;
  }

  // Every topic that has a lesson students can open.
  function readyLessons({ classId, subjectId }) {
    return booksFor(classId, subjectId)
      .flatMap((book) => book.chapters.flatMap((chapter) => (chapter.topics || []).filter((topic) => isReady(topic.id))))
      .map((topic) => place(topic.id));
  }

  /* --- Files ---------------------------------------------------------------- */

  // Published files are ordinary addresses. Draft files live in the owner's browser until published.
  async function mediaUrl(reference) {
    if (!reference) return "";
    if (reference.startsWith("draft:")) {
      return IDC.draft ? IDC.draft.mediaUrl(reference) : "";
    }
    if (IDC.draft && reference.startsWith("published/media/uploads/")) {
      const local = await IDC.draft.mediaUrl(reference);
      if (local) return local;
    }
    return /^(https:\/\/|published\/|assets\/)/.test(reference) ? encodeURI(reference) : "";
  }

  return {
    CLASSES, SUBJECTS, RESOURCE_KINDS,
    ready, tidy, hasContent, finished, findClass, findSubject, booksFor, subjectsFor, lesson, isReady, place, readyLessons, mediaUrl,
    resources: () => data.resources,
    resource: (id) => data.resources.find((item) => item.id === id),
    isPreview: () => previewing,
  };
})();
