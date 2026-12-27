/* The owner studio: add chapters, lessons and teaching materials, then publish.
   Nothing on this page can be used without the owner's passcode. */
(function () {
  "use strict";

  const { escape } = IDC.text;
  const { CLASSES, SUBJECTS, RESOURCE_KINDS, hasContent, finished } = IDC.store;
  const icon = IDC.icon;
  const root = document.getElementById("studio");

  const TABS = [
    ["start", "Start here", "overview"], ["chapters", "Chapters and topics", "chapters"], ["lessons", "Lessons", "explain"],
    ["resources", "Teacher materials", "method"], ["publish", "Publish", "publish"], ["backup", "Backup", "backup"], ["passcode", "Passcode", "key"],
  ];
  const KIND_NAMES = Object.fromEntries(RESOURCE_KINDS.map((kind) => [kind, IDC.i18n.WORDS[`kind_${kind}`][0]]));

  let draft = null;
  let published = null;
  let view = { tab: "start", classId: "9", subjectId: "mathematics", bookId: "", topicId: "", resourceId: "" };
  let lists = new Map();
  const openParts = new Set();
  let saveTimer = 0;
  let notice = null;

  /* --- Small helpers -------------------------------------------------------- */

  const newId = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const pair = () => ({ en: "", ur: "" });
  const read = IDC.i18n.read;
  const name = (value) => read(value).en || read(value).ur;
  const plural = (count, one, many) => `${count} ${count === 1 ? one : many || `${one}s`}`;
  const slug = (path) => path.replace(/[^a-z0-9]+/gi, "-");

  function get(path) {
    return path.split(".").reduce((value, key) => (value === null || value === undefined ? undefined : value[key]), draft);
  }

  function put(path, value) {
    const keys = path.split(".");
    let place = draft;
    keys.slice(0, -1).forEach((key, index) => {
      const next = place[key];
      if (typeof next === "string") place[key] = { en: next, ur: "" };
      else if (next === null || next === undefined) place[key] = /^\d+$/.test(keys[index + 1]) ? [] : {};
      place = place[key];
    });
    place[keys[keys.length - 1]] = value;
  }

  const withoutStamp = (data) => JSON.stringify({ ...data, updated: "" });
  const hasChanges = () => withoutStamp(draft) !== withoutStamp(published);

  function changed() {
    window.clearTimeout(saveTimer);
    status("Saving…");
    saveTimer = window.setTimeout(saveNow, 350);
  }

  async function saveNow() {
    window.clearTimeout(saveTimer);
    saveTimer = 0;
    try {
      await IDC.draft.save(draft);
      status(savedMessage());
      refreshMarks();
    } catch (error) {
      status("Could not save in this browser. Make a backup now.", true);
    }
  }

  const needsPublishing = () => hasChanges() || !window.IDC_LOCK_PUBLISHED;
  const savedMessage = () => (needsPublishing() ? "Saved here. Not published yet." : "Everything is published.");

  function status(message, isProblem) {
    const line = document.getElementById("save-status");
    if (!line) return;
    line.textContent = message;
    line.classList.toggle("is-problem", Boolean(isProblem));
  }

  function tell(message, isProblem) {
    notice = message ? { message, isProblem } : null;
    const box = document.getElementById("notice");
    if (!box) return;
    box.hidden = !message;
    box.className = `studio-notice ${isProblem ? "is-problem" : "is-good"}`;
    box.textContent = message || "";
  }

  const className = (id) => name((CLASSES.find((item) => item.id === id) || {}).title);
  const subjectName = (id) => name((SUBJECTS.find((item) => item.id === id) || {}).title);

  /* --- Books, chapters and topics --------------------------------------------- */

  const booksFor = (classId, subjectId) => draft.books.filter((book) => book.classId === classId && book.subjectId === subjectId);
  const bookById = (id) => draft.books.find((book) => book.id === id);
  const bookName = (book) => name(book.title) || `Textbook ${booksFor(book.classId, book.subjectId).indexOf(book) + 1}`;
  const wordFor = (book) => (book && book.unitWord === "unit" ? "unit" : "chapter");

  function currentBook() {
    const books = booksFor(view.classId, view.subjectId);
    return books.find((book) => book.id === view.bookId) || books[0] || null;
  }

  // A subject gets its first textbook by itself when the first chapter is added.
  function addBook(title) {
    const book = { id: newId("book"), classId: view.classId, subjectId: view.subjectId, title: { en: title || "", ur: "" }, unitWord: "chapter", chapters: [] };
    draft.books.push(book);
    view.bookId = book.id;
    return book;
  }

  // After "7" comes "8", and after "2.3" comes "2.4".
  function nextNumber(rows, first) {
    if (!rows.length) return first;
    const [, before, last] = String(rows[rows.length - 1].number || "").match(/^(.*?)(\d+)$/) || [];
    return last ? `${before}${Number(last) + 1}` : "";
  }

  const newChapter = (rows, title) => ({ id: newId("chapter"), number: nextNumber(rows, "1"), title: title || pair(), topics: [] });
  const newTopic = (rows, title) => ({ id: newId("topic"), number: nextNumber(rows, ""), title: title || pair() });

  // One name on each line. "1.2 Name | نام" also gives the number and the Urdu name.
  function namesFrom(text) {
    return text.split(/\n+/).map((line) => {
      const [first, urdu = ""] = line.split("|").map((part) => part.trim());
      const [, number = "", title = ""] = first.match(/^(?:(?:chapter|unit|باب|یونٹ)\s*(?=\d))?(?:(\d+(?:\.\d+)*)[.):\-–]*\s+)?(.*)$/i) || [];
      const isUrdu = /[\u0600-\u06ff]/.test(title) && !urdu;
      return { number, title: isUrdu ? { en: "", ur: title } : { en: title, ur: urdu } };
    }).filter((item) => name(item.title));
  }

  function placeOf(topicId) {
    for (const book of draft.books) {
      for (const chapter of book.chapters) {
        const topic = chapter.topics.find((item) => item.id === topicId);
        if (topic) return { book, chapter, topic };
      }
    }
    return null;
  }

  const whereIs = ({ book, chapter }) => [className(book.classId), subjectName(book.subjectId), name(chapter.title)].filter(Boolean).join(", ");

  // What the owner should know about a lesson at a glance.
  function lessonState(topicId) {
    const lesson = draft.lessons[topicId];
    if (!hasContent(finished(lesson))) return ["is-empty", "Empty"];
    if (lesson.hidden) return ["is-hidden", "Hidden from students"];
    const before = published.lessons[topicId];
    if (!before) return ["is-new", "Not published yet"];
    return JSON.stringify(before) === JSON.stringify(lesson) ? ["is-done", "On the website"] : ["is-new", "Changes not published yet"];
  }

  const stateMark = ([kind, words]) => `<span class="state ${kind}">${words}</span>`;
  const doneMark = (isDone) => stateMark(isDone ? ["is-done", "Added"] : ["is-empty", "Empty"]);

  /* --- Form fields -----------------------------------------------------------
     Every input carries the address of its value in the draft (data-path). */

  function input(path, { label, lang, long, hint, type, placeholder } = {}) {
    const [, holder, ending] = path.match(/^(.*)\.(en|ur)$/) || [];
    const value = ending ? read(get(holder))[ending] : get(path) ?? "";
    const language = lang || ending || "";
    const id = `f-${slug(path)}`;
    const shared = `id="${id}" class="input" data-path="${path}" ${language ? `lang="${language}" dir="${language === "ur" ? "rtl" : "ltr"}"` : ""} ${placeholder ? `placeholder="${escape(placeholder)}"` : ""}`;
    return `
      <div class="field">
        <label for="${id}">${label}</label>
        ${long ? `<textarea ${shared} rows="${long}">${escape(value)}</textarea>` : `<input ${shared} type="${type || "text"}" value="${escape(value)}">`}
        ${hint ? `<span class="hint">${hint}</span>` : ""}
      </div>`;
  }

  const inBoth = (path, options = {}) => `
    <div class="two">
      ${input(`${path}.en`, { label: "English", ...options })}
      ${input(`${path}.ur`, { label: "Urdu", ...options, placeholder: "" })}
    </div>`;

  // The same text in English and Urdu, side by side, under one heading.
  function bilingual(path, label, options = {}) {
    return `
      <fieldset class="bilingual">
        <legend>${label}</legend>
        ${options.hint ? `<p class="hint">${options.hint}</p>` : ""}
        ${inBoth(path, { ...options, hint: "" })}
      </fieldset>`;
  }

  function choices(options, value) {
    return options.map(([key, text]) => `<option value="${escape(key)}" ${String(key) === String(value) ? "selected" : ""}>${escape(text)}</option>`).join("");
  }

  function select(path, label, options, attributes = "") {
    const id = `f-${slug(path)}`;
    return `
      <div class="field">
        <label for="${id}">${label}</label>
        <select class="input" id="${id}" data-path="${path}" ${attributes}>${choices(options, get(path) ?? "")}</select>
      </div>`;
  }

  function picker(key, label, options) {
    return `
      <div class="field">
        <label for="pick-${key}">${label}</label>
        <select class="input" id="pick-${key}" data-pick="${key}">${choices(options, view[key])}</select>
      </div>`;
  }

  function placePickers() {
    const books = booksFor(view.classId, view.subjectId);
    return `
      <div class="three">
        ${picker("classId", "Class", CLASSES.map((item) => [item.id, name(item.title)]))}
        ${picker("subjectId", "Subject", SUBJECTS.map((item) => [item.id, name(item.title)]))}
        ${books.length > 1 ? picker("bookId", "Textbook", books.map((item) => [item.id, bookName(item)])) : ""}
      </div>`;
  }

  const tickBox = (attributes, label, isTicked) => `<label class="check"><input type="checkbox" ${attributes} ${isTicked ? "checked" : ""}> <span>${label}</span></label>`;

  /* A list the owner can add to, remove from and reorder.
       title(index)       what a row is called
       blank(rows)        a new, empty item
       row(path, index)   the fields of one item
       isCompact          one line for each item
       fold(item, index)  a row that opens and closes: { id, title, note } */
  function list(path, settings) {
    lists.set(path, settings);
    const rows = get(path) || [];
    return `
      <div class="list" data-list="${path}">
        ${rows.map((item, index) => listRow(path, settings, item, index, rows.length)).join("")}
        <button type="button" class="button quiet small" data-act="add" data-path-list="${path}">${icon("add")} ${settings.addLabel}</button>
      </div>`;
  }

  function listRow(path, { title, row, isCompact, fold }, item, index, count) {
    const label = escape(title(index));
    const button = (act, symbol, words, isOff) => `
      <button type="button" class="round${act === "remove" ? " is-danger" : ""}" data-act="${act}" data-path-list="${path}" data-index="${index}" aria-label="${words}" title="${words}" ${isOff ? "disabled" : ""}>${icon(symbol)}</button>`;
    const buttons = `
      <span class="list-buttons">
        ${button("up", "up", `Move ${label} up`, index === 0)}
        ${button("down", "down_arrow", `Move ${label} down`, index === count - 1)}
        ${button("remove", "delete", `Remove ${label}`, false)}
      </span>`;
    const fields = row(`${path}.${index}`, index);

    if (fold) {
      const { id, title: heading, note } = fold(item, index);
      return `
        <div class="list-row is-folded">
          <details data-part-id="${id}" data-fold="${path}" data-index="${index}" ${openParts.has(id) ? "open" : ""}>
            <summary><span data-fold-title>${escape(heading)}</span> <small data-fold-note>${escape(note)}</small></summary>
            <div class="editor-body">${fields}</div>
          </details>
          ${buttons}
        </div>`;
    }
    if (isCompact) return `<div class="list-row is-compact">${fields}${buttons}</div>`;
    return `<div class="list-row"><div class="list-head"><strong>${label}</strong>${buttons}</div>${fields}</div>`;
  }

  // Keeps the name on a folded row the same as the name being typed inside it.
  function refreshFold(row) {
    const box = row.querySelector("[data-fold]");
    const index = Number(box.dataset.index);
    const { title, note } = lists.get(box.dataset.fold).fold(get(`${box.dataset.fold}.${index}`), index);
    box.querySelector("[data-fold-title]").textContent = title;
    box.querySelector("[data-fold-note]").textContent = note;
  }

  const FILE_KINDS = {
    image: { accept: "image/png,image/jpeg,image/webp,image/gif,image/svg+xml", label: "picture", note: "PNG, JPG, WebP, GIF or SVG" },
    video: { accept: "video/mp4,video/webm", label: "video", note: "MP4 or WebM, up to 95 MB. For longer videos use a YouTube link." },
    any: { accept: ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.txt,.zip", label: "file", note: "PDF is best for printing. Word, PowerPoint and pictures also work." },
  };

  function upload(path, kind, label) {
    const value = get(path);
    const reference = value && typeof value === "object" ? value.src : value;
    const about = FILE_KINDS[kind];
    const id = `u-${slug(path)}`;
    return `
      <div class="upload" data-upload-box="${path}" data-kind="${kind}">
        <span class="upload-label" id="${id}-label">${label}</span>
        ${reference ? `<div class="upload-now"><span data-file-name="${escape(reference)}">${escape(decodeURIComponent(reference.split("/").pop()))}</span><button type="button" class="button quiet small" data-act="clear-file" data-file-path="${path}">Remove</button></div><div class="upload-show" data-show="${escape(reference)}" data-show-kind="${kind}"></div>` : ""}
        <label class="button quiet small upload-button" for="${id}">${icon("upload")} ${reference ? `Replace the ${about.label}` : `Choose a ${about.label}`}</label>
        <input class="unseen" type="file" id="${id}" data-upload="${path}" data-kind="${kind}" accept="${about.accept}" aria-describedby="${id}-label">
        <span class="hint">${about.note}</span>
      </div>`;
  }

  function part(id, title, body, isDone) {
    return `
      <details class="editor-part" data-part-id="${id}" ${openParts.has(id) ? "open" : ""}>
        <summary>${isDone === undefined ? `<span>${title}</span>` : `<h2>${title}</h2>${doneMark(isDone)}`}</summary>
        <div class="editor-body">${body}</div>
      </details>`;
  }

  /* --- Start here --------------------------------------------------------------- */

  function startTab() {
    const chapters = draft.books.flatMap((book) => book.chapters);
    const topics = chapters.flatMap((chapter) => chapter.topics);
    const lessons = topics.filter((topic) => draft.lessons[topic.id]);
    const step = (title, words, state, action) => `
      <li>
        <div>
          <h2>${title}</h2>
          <p>${words}</p>
          ${state ? `<p class="step-state">${state}</p>` : ""}
        </div>
        ${action}
      </li>`;
    const open = (tab, words, isMain) => `<button type="button" class="button ${isMain ? "" : "quiet"}" data-tab="${tab}">${words}</button>`;

    return `
      <h1 tabindex="-1">Start here</h1>
      <p>What you add is saved in this browser by itself. Visitors see it only after you publish.</p>
      <ol class="guide">
        ${step(
          "Add chapters and topics",
          "Choose a class and subject, then type or paste the names from the textbook's contents page.",
          chapters.length ? `${plural(chapters.length, "chapter")}, ${plural(topics.length, "topic")}` : "Nothing added yet",
          open("chapters", chapters.length ? "Edit chapters" : "Add chapters", !chapters.length),
        )}
        ${step(
          "Write the lessons",
          "Choose a topic and fill in its lesson: explanation, pictures, sign language video, examples, practice and summary.",
          lessons.length ? plural(lessons.length, "lesson") : "No lessons yet",
          open("lessons", lessons.length ? "Edit lessons" : "Write a lesson", chapters.length && !lessons.length),
        )}
        ${step(
          "Add teacher materials",
          "Lesson plans, worksheets, interpreter notes and other files for the Teacher &amp; Interpreter Corner.",
          draft.resources.length ? plural(draft.resources.length, "item") : "Nothing added yet",
          open("resources", draft.resources.length ? "Edit materials" : "Add materials", false),
        )}
        ${step(
          "See it the way students will",
          "Opens the website with your changes. Only you can see this preview.",
          "",
          `<a class="button quiet" href="index.html?preview" target="_blank" data-preview>${icon("preview")} Preview</a>`,
        )}
        ${step(
          "Publish",
          "Puts your work on the website for everyone.",
          needsPublishing() ? "You have changes that visitors cannot see yet." : "Everything is published.",
          open("publish", "Publish", lessons.length && needsPublishing()),
        )}
      </ol>`;
  }

  /* --- Chapters and topics ------------------------------------------------------ */

  function pasteForm(into, chapterId, word) {
    const id = `paste-${chapterId || "chapters"}`;
    return `
      ${part(id, `Paste a list of ${word}s`, `
        <form data-form="paste" data-into="${into}" data-chapter="${chapterId || ""}" class="stack">
          <div class="field">
            <label for="${id}-text">One ${word} on each line</label>
            <textarea class="input" id="${id}-text" name="names" rows="6" dir="auto" required></textarea>
            <span class="hint">Numbers at the start are recognised. To add the Urdu name, write it after a | sign, for example: <span class="sum">1 Name | نام</span></span>
          </div>
          <div><button class="button small">${icon("list_add")} Add these ${word}s</button></div>
        </form>`)}`;
  }

  function topicFields(path) {
    const topic = get(path);
    return `
      <div class="entry">
        ${input(`${path}.number`, { label: "Number" })}
        ${input(`${path}.title.en`, { label: "Name in English" })}
        ${input(`${path}.title.ur`, { label: "Name in Urdu" })}
        <button type="button" class="button quiet small" ${draft.lessons[topic.id] ? `data-open-lesson="${topic.id}">${icon("edit")} Edit lesson` : `data-new-lesson="${topic.id}">${icon("add")} Write lesson`}</button>
      </div>`;
  }

  function chapterList(book) {
    const word = wordFor(book);
    const Word = word === "unit" ? "Unit" : "Chapter";
    const base = `books.${draft.books.indexOf(book)}.chapters`;
    return list(base, {
      title: (index) => `${Word} ${get(`${base}.${index}.number`) || index + 1}`,
      addLabel: `Add a ${word}`,
      blank: (rows) => newChapter(rows),
      fold: (chapter, index) => ({
        id: `chapter-${chapter.id}`,
        title: `${chapter.number || index + 1}. ${name(chapter.title) || `New ${word}`}`,
        note: plural(chapter.topics.length, "topic"),
      }),
      row: (path) => `
        <div class="entry">
          ${input(`${path}.number`, { label: "Number" })}
          ${input(`${path}.title.en`, { label: "Name in English" })}
          ${input(`${path}.title.ur`, { label: "Name in Urdu" })}
        </div>
        <h3>Topics</h3>
        ${list(`${path}.topics`, { title: (index) => `topic ${index + 1}`, addLabel: "Add a topic", blank: (rows) => newTopic(rows), isCompact: true, row: topicFields })}
        ${pasteForm("topics", get(path).id, "topic")}`,
    });
  }

  function chaptersTab() {
    const book = currentBook();
    if (book) view.bookId = book.id;
    const word = wordFor(book);
    const books = booksFor(view.classId, view.subjectId);
    const place = `${className(view.classId)} ${subjectName(view.subjectId)}`;
    const isShown = !(draft.hidden[view.classId] || []).includes(view.subjectId);
    const base = book ? `books.${draft.books.indexOf(book)}` : "";

    return `
      <h1 tabindex="-1">Chapters and topics</h1>
      <p>Choose a class and subject. Add its chapters, then the topics inside each chapter, with the names used in the Lahore Board textbook.</p>
      ${placePickers()}
      ${tickBox("data-subject-shown", `Students of ${escape(className(view.classId))} study ${escape(subjectName(view.subjectId))}`, isShown)}
      ${isShown ? "" : `<p class="hint">This subject is not shown in ${escape(className(view.classId))} on the website.</p>`}

      <h2>${escape(place)}${books.length > 1 ? `: ${escape(bookName(book))}` : ""}</h2>
      ${book && book.chapters.length ? chapterList(book) : `
        <p>No ${word}s have been added yet.</p>
        <p><button type="button" class="button" data-first-chapter>${icon("add")} Add the first ${word}</button></p>`}
      ${pasteForm("chapters", "", word)}

      ${part("textbook", "Textbook name, or a second textbook", `
        ${book ? `
          ${bilingual(`${base}.title`, books.length > 1 ? "Name of this textbook" : "Name of the textbook (optional)")}
          ${select(`${base}.unitWord`, "The book calls its parts", [["chapter", "Chapters"], ["unit", "Units"]], "data-redraw")}
          ${books.length > 1 ? `<p><button type="button" class="button danger small" data-delete-book="${book.id}">${icon("delete")} Delete this textbook and its ${word}s</button></p>` : ""}` : ""}
        <form class="row end" data-form="book">
          <div class="field grow"><label for="new-book">Add another textbook to ${escape(place)}</label><input class="input" id="new-book" name="title" required>
            <span class="hint">Only needed when a class has two books, such as Mathematics and General Mathematics.</span></div>
          <button class="button quiet">${icon("add")} Add textbook</button>
        </form>`)}`;
  }

  /* --- Lessons ---------------------------------------------------------------- */

  function lessonsTab() {
    const place = view.topicId ? placeOf(view.topicId) : null;
    if (place && draft.lessons[view.topicId]) return lessonEditor(place);
    view.topicId = "";

    const existing = Object.keys(draft.lessons).map(placeOf).filter(Boolean);
    const book = currentBook();
    const topicLine = (topic) => `
      <li>
        <span>${escape([topic.number, name(topic.title) || "Unnamed topic"].filter(Boolean).join(" "))}</span>
        <button type="button" class="button quiet small" ${draft.lessons[topic.id] ? `data-open-lesson="${topic.id}">${icon("edit")} Edit lesson` : `data-new-lesson="${topic.id}">${icon("add")} Write lesson`}</button>
      </li>`;

    return `
      <h1 tabindex="-1">Lessons</h1>
      ${existing.length ? `
        <ul class="rows">${existing.map((item) => `
          <li><button type="button" class="row-button" data-open-lesson="${item.topic.id}">
            <span><strong>${escape(name(item.topic.title)) || "Unnamed topic"}</strong><small>${escape(whereIs(item))}</small></span>
            ${stateMark(lessonState(item.topic.id))}
          </button></li>`).join("")}</ul>` : ""}

      <h2>Write a new lesson</h2>
      <p>Every lesson belongs to a topic. Choose the topic here.</p>
      ${placePickers()}
      ${book && book.chapters.length ? `<ul class="tree">${book.chapters.map((chapter, index) => `
        <li><strong>${escape(`${chapter.number || index + 1}. ${name(chapter.title) || "Unnamed"}`)}</strong>
          ${chapter.topics.length ? `<ul>${chapter.topics.map(topicLine).join("")}</ul>` : '<p class="hint">No topics yet. Add them in Chapters and topics.</p>'}
        </li>`).join("")}</ul>` : `
        <div class="message">
          <p>${escape(className(view.classId))} ${escape(subjectName(view.subjectId))} has no chapters yet. Add its chapters and topics first.</p>
          <p><button type="button" class="button small" data-to-chapters>${icon("chapters")} Add chapters and topics</button></p>
        </div>`}`;
  }

  function emptyLesson() {
    return {
      intro: pair(), type: pair(), pages: pair(), before: [], objectives: [], explanation: [], words: [], pictures: [], videos: [], signs: [], examples: [],
      practice: [],
      summary: { points: [], table: [], formulas: [], mistakes: [] },
    };
  }

  const FORMAT_HELP = `
    <details class="more"><summary>How to make headings, lists, tables and fractions</summary>
      <table class="format-help"><tbody>
        <tr><td>Leave a blank line</td><td>Starts a new paragraph</td></tr>
        <tr><td><code>- milk</code></td><td>A bullet point</td></tr>
        <tr><td><code>1. First step</code></td><td>A numbered step</td></tr>
        <tr><td><code>## Heading</code></td><td>A heading</td></tr>
        <tr><td><code>**word**</code></td><td>Bold</td></tr>
        <tr><td><code>{1/8}</code></td><td>A fraction</td></tr>
        <tr><td><code>√16</code></td><td>A root. Copy the sign √ from here.</td></tr>
        <tr><td><code>0.{6}</code></td><td>A line over the digits that repeat</td></tr>
        <tr><td><code>&#96;F = 2 × C&#96;</code></td><td>A formula with letters, kept in its order inside Urdu. The sign &#96; is on the key above Tab.</td></tr>
        <tr><td><code>| Name | Meaning |</code></td><td>A row of a table. The first row is its heading.</td></tr>
        <tr><td><code>&gt; Remember this</code></td><td>A note in a coloured box</td></tr>
        <tr><td><code>______</code></td><td>A line to write on, for worksheets</td></tr>
      </tbody></table>
    </details>`;

  const numbered = (word) => (index) => `${word} ${index + 1}`;

  // A list of short texts, such as goals or key points, each in English and Urdu.
  const shortList = (path, word, addLabel) => list(path, { title: numbered(word), addLabel, blank: pair, isCompact: true, row: (itemPath) => inBoth(itemPath, { long: 1 }) });

  function videoFields(path) {
    return `
      ${tickBox(`data-check="${path}.isPsl" id="c-${slug(path)}"`, "This is a Pakistan Sign Language video", get(`${path}.isPsl`))}
      ${bilingual(`${path}.title`, "Title")}
      ${input(`${path}.link`, { label: "YouTube link", type: "url", placeholder: "https://www.youtube.com/watch?v=...", hint: "Best for long videos. On YouTube, choose “Unlisted” if the video should not appear in searches." })}
      ${upload(`${path}.src`, "video", "Or upload the video")}
      ${bilingual(`${path}.captions`, "Captions", { long: 5, hint: "Every video needs captions. Paste subtitles with times (WebVTT or SRT). They appear with the video, and again as its transcript. Text without times is shown as a transcript only." })}
      ${get(`${path}.isPsl`) ? bilingual(`${path}.reviewer`, "Who checked the sign language?", { placeholder: "Name and role" }) : ""}`;
  }

  function choiceFields(path) {
    return `
      ${bilingual(`${path}.question`, "Question", { long: 1 })}
      <h4>Answers</h4>
      ${list(`${path}.options`, {
        title: numbered("answer"), addLabel: "Add an answer", blank: pair, isCompact: true,
        row: (optionPath, index) => `
          <label class="right-choice"><input type="radio" name="${path}.answer" value="${index}" data-answer="${path}.answer" ${get(`${path}.answer`) === index ? "checked" : ""}> Correct</label>
          ${inBoth(optionPath)}`,
      })}
      ${bilingual(`${path}.explanation`, "Why is it correct?", { long: 1 })}`;
  }

  /* The kinds of practice activity, and what one item of each is made of. */
  const ACTIVITIES = {
    choice: {
      label: "Multiple choice", item: "Question", fields: choiceFields,
      blank: () => ({ question: pair(), options: [pair(), pair(), pair(), pair()], answer: 0, explanation: pair() }),
    },
    blanks: { label: "Fill in the blanks", item: "Sentence", fields: blankFields, blank: () => ({ prompt: pair(), answers: [], hint: pair() }) },
    match: {
      label: "Match", item: "Pair", blank: () => ({ left: pair(), right: pair() }),
      fields: (path) => `${bilingual(`${path}.left`, "Left side")}${bilingual(`${path}.right`, "Matches with")}`,
    },
    order: {
      label: "Put in order", item: "Step", blank: pair, isCompact: true, fields: (path) => inBoth(path, { long: 1 }),
      hint: "Add the steps in the correct order. Students see them mixed.",
    },
    words: {
      label: "Vocabulary: write the meaning", item: "Word", blank: () => ({ word: pair(), meaning: pair() }), isCompact: true,
      fields: (path) => `<div class="two">${input(`${path}.word.en`, { label: "Word in English" })}${input(`${path}.meaning.ur`, { label: "Meaning in Urdu" })}</div>`,
      hint: "Put ، between two meanings that are both right.",
    },
    dictionary: {
      label: "Dictionary work", item: "Word", blank: pair, isCompact: true, fields: (path) => input(`${path}.en`, { label: "Word in English" }),
      hint: "For each word students write its spelling, meaning, pronunciation, part of speech and an example sentence.",
    },
    short: {
      label: "Short questions", item: "Question", blank: () => ({ question: pair(), answer: pair() }),
      fields: (path) => `${bilingual(`${path}.question`, "Question", { long: 1 })}${bilingual(`${path}.answer`, "Model answer", { long: 3 })}`,
    },
  };

  const activityLetter = (index) => String.fromCharCode(65 + index);

  function activityFields(path) {
    const { item, blank, fields, isCompact, hint } = ACTIVITIES[get(`${path}.kind`)];
    return `
      ${select(`${path}.kind`, "Kind of activity", Object.entries(ACTIVITIES).map(([kind, { label }]) => [kind, label]), "data-activity-kind")}
      ${bilingual(`${path}.title`, "Title (optional)")}
      ${hint ? `<p class="hint">${hint}</p>` : ""}
      ${list(`${path}.items`, { title: numbered(item), addLabel: `Add a ${item.toLowerCase()}`, blank, isCompact, row: fields })}`;
  }

  const activityList = (path, topicId) => list(path, {
    title: (index) => `activity ${activityLetter(index)}`,
    addLabel: "Add an activity",
    blank: () => ({ kind: "choice", title: pair(), items: [] }),
    fold: ({ kind, title, items }, index) => ({
      id: `activity-${topicId}-${index}`,
      title: `Activity ${activityLetter(index)}: ${name(title) || ACTIVITIES[kind].label}`,
      note: plural(items.length, ACTIVITIES[kind].item.toLowerCase()),
    }),
    row: activityFields,
  });

  function blankFields(path) {
    const id = `a-${slug(path)}`;
    return `
      ${bilingual(`${path}.prompt`, "Sentence, with ____ where the answer goes", { long: 1 })}
      <div class="field"><label for="${id}">Accepted answers, with | between them</label><input class="input" id="${id}" data-split="${path}.answers" value="${escape((get(`${path}.answers`) || []).join(" | "))}">
        <span class="hint">Commas, “Rs.” and capital letters are ignored, so 5,00,000 and 500000 count as the same. Write 0.{6} to accept 0.666, 0.6666... and so on.</span></div>
      ${bilingual(`${path}.hint`, "Hint (optional)", { long: 1 })}`;
  }

  // What has to be there for a part of the lesson to count as added.
  const PART_CONTENT = {
    intro: ({ intro, before }) => [intro, before],
    goals: ({ objectives }) => objectives,
    explain: ({ explanation, words }) => [explanation, words],
    pictures: ({ pictures }) => pictures,
    video: ({ videos, signs }) => [videos, signs],
    examples: ({ examples }) => examples,
    practice: ({ practice }) => practice,
    summary: ({ summary }) => summary,
  };

  // Keeps the "Added", "Empty" and "Not published yet" marks right while the owner types.
  function refreshMarks() {
    const material = view.tab === "resources" && draft.resources.find((item) => item.id === view.resourceId);
    if (material) root.querySelector("h1").textContent = name(material.title) || "New material";
    if (view.tab !== "lessons" || !draft.lessons[view.topicId]) return;
    const content = finished(draft.lessons[view.topicId]);
    Object.entries(PART_CONTENT).forEach(([id, choose]) => {
      const mark = root.querySelector(`[data-part-id="${id}"] > summary > .state`);
      if (mark) mark.outerHTML = doneMark(hasContent(choose(content)));
    });
    const mark = root.querySelector(".where .state");
    if (mark) mark.outerHTML = stateMark(lessonState(view.topicId));
  }

  function lessonEditor({ book, chapter, topic }) {
    const base = `lessons.${topic.id}`;
    const content = finished(draft.lessons[topic.id]);
    const isDone = (id) => hasContent(PART_CONTENT[id](content));

    return `
      <p><button type="button" class="link-button" data-close-lesson>${icon("back")} All lessons</button></p>
      <h1 tabindex="-1">${escape(name(topic.title)) || "Unnamed topic"}</h1>
      <p class="where">${escape(whereIs({ book, chapter }))} ${stateMark(lessonState(topic.id))}</p>
      <div class="row">
        <a class="button" href="index.html?preview#/lesson/${encodeURIComponent(topic.id)}" target="_blank" data-preview>${icon("preview")} Preview this lesson</a>
        <button type="button" class="button danger" data-delete-lesson="${topic.id}">${icon("delete")} Delete this lesson</button>
      </div>
      ${tickBox(`data-lesson-shown="${topic.id}"`, "Show this lesson to students when I publish", !draft.lessons[topic.id].hidden)}
      <p>Open a part to fill it in. Parts you leave empty do not appear in the lesson.</p>
      ${FORMAT_HELP}

      ${part("intro", "1. Introduction", `
        ${bilingual(`${base}.intro`, "What is this topic about?", { long: 4 })}
        ${bilingual(`${base}.type`, "Type of lesson (optional)", { placeholder: "Reading / Prose" })}
        ${bilingual(`${base}.pages`, "Textbook pages (optional)", { placeholder: "Pages 35 to 39" })}
        <h3>What students should already know</h3>
        ${shortList(`${base}.before`, "point", "Add a point")}`, isDone("intro"))}

      ${part("goals", "2. What students will learn", `
        <p class="hint">Each line finishes the sentence “After this lesson you will be able to…”</p>
        ${shortList(`${base}.objectives`, "goal", "Add a goal")}`, isDone("goals"))}

      ${part("explain", "3. Simple explanation and important words", `
        ${list(`${base}.explanation`, { title: numbered("Section"), addLabel: "Add a section", blank: () => ({ heading: pair(), text: pair(), note: pair() }), row: (path) => `
          ${bilingual(`${path}.heading`, "Heading")}
          ${bilingual(`${path}.text`, "Explanation", { long: 6 })}
          ${bilingual(`${path}.note`, "Note in a coloured box (optional)", { long: 1 })}` })}
        <h3>Important words</h3>
        ${list(`${base}.words`, { title: numbered("Word"), addLabel: "Add a word", blank: () => ({ word: pair(), meaning: pair(), sign: "" }), row: (path) => `
          ${bilingual(`${path}.word`, "Word")}
          ${bilingual(`${path}.meaning`, "Meaning", { long: 1 })}
          ${input(`${path}.sign`, { label: "Sign language link (optional)", type: "url", hint: 'Find the word in the <a href="https://psl.org.pk/dictionary" target="_blank" rel="noopener">PSL dictionary</a> and paste the address of its page.' })}` })}`, isDone("explain"))}

      ${part("pictures", "4. Pictures and diagrams", list(`${base}.pictures`, { title: numbered("Picture"), addLabel: "Add a picture", blank: () => ({ src: "", title: pair(), caption: pair() }), row: (path) => `
        ${upload(`${path}.src`, "image", "Picture")}
        ${bilingual(`${path}.title`, "Title")}
        ${bilingual(`${path}.caption`, "Caption under the picture (optional)", { long: 1 })}` }), isDone("pictures"))}

      ${part("video", "5. Video and sign language", `
        ${list(`${base}.videos`, { title: numbered("Video"), addLabel: "Add a video", blank: () => ({ isPsl: true, title: pair(), link: "", src: "", captions: pair(), reviewer: pair() }), row: videoFields })}
        <h3>Signs for this lesson</h3>
        <p class="hint">Find each word in the <a href="https://psl.org.pk/dictionary" target="_blank" rel="noopener">PSL dictionary</a> and paste the address of its page.</p>
        ${list(`${base}.signs`, { title: numbered("sign"), addLabel: "Add a sign", blank: () => ({ word: pair(), url: "" }), isCompact: true, row: (path) => `
          <div class="three">${input(`${path}.word.en`, { label: "Word in English" })}${input(`${path}.word.ur`, { label: "Word in Urdu" })}${input(`${path}.url`, { label: "Address of its page", type: "url" })}</div>` })}`, isDone("video"))}

      ${part("examples", "6. Worked examples", list(`${base}.examples`, { title: numbered("Example"), addLabel: "Add an example", blank: (rows) => ({ part: structuredClone((rows[rows.length - 1] || {}).part || pair()), question: pair(), steps: [], answer: pair() }), row: (path) => `
        ${bilingual(`${path}.part`, "Heading above it (optional)", { placeholder: "Part A: Identify the type of decimal", hint: "Examples with the same heading stand together under it." })}
        ${bilingual(`${path}.question`, "Question", { long: 2 })}
        <h4>Steps</h4>
        ${list(`${path}.steps`, { title: numbered("Step"), addLabel: "Add a step", blank: () => ({ text: pair(), math: "" }), row: (stepPath) => `
          ${bilingual(`${stepPath}.text`, "What to do", { long: 1 })}
          ${input(`${stepPath}.math`, { label: "Calculation (optional)", placeholder: "{1/4} × 200 = 50" })}` })}
        ${bilingual(`${path}.answer`, "Answer", { long: 1 })}` }), isDone("examples"))}

      ${part("practice", "7. Practice", `
        <p class="hint">Add as many activities as the lesson plan has, in the same order.</p>
        ${activityList(`${base}.practice`, topic.id)}`, isDone("practice"))}

      ${part("summary", "8. Summary", `
        <h3>Key points</h3>${shortList(`${base}.summary.points`, "point", "Add a point")}
        <h3>Table to remember</h3>
        ${list(`${base}.summary.table`, { title: numbered("Row"), addLabel: "Add a row", blank: () => ({ item: pair(), detail: pair() }), row: (path) => `${bilingual(`${path}.item`, "Left column")}${bilingual(`${path}.detail`, "Right column")}` })}
        <h3>Formulas</h3>${shortList(`${base}.summary.formulas`, "formula", "Add a formula")}
        <h3>Common mistakes</h3>${shortList(`${base}.summary.mistakes`, "mistake", "Add a mistake")}`, isDone("summary"))}`;
  }

  /* --- Teacher materials ---------------------------------------------------------- */

  function resourcesTab() {
    const index = draft.resources.findIndex((item) => item.id === view.resourceId);
    if (index >= 0) return resourceEditor(index);
    return `
      <h1 tabindex="-1">Teacher materials</h1>
      <p>Lesson plans, worksheets, interpreter notes and other materials for the Teacher &amp; Interpreter Corner.</p>
      <p><button type="button" class="button" data-new-resource>${icon("add")} Add a material</button></p>
      ${draft.resources.length ? `<ul class="rows">${draft.resources.map((resource) => {
        const place = placeOf(resource.topicId);
        return `<li><button type="button" class="row-button" data-open-resource="${resource.id}">
          <span><strong>${escape(name(resource.title)) || "Untitled"}</strong><small>${escape([KIND_NAMES[resource.kind], className(resource.classId), subjectName(resource.subjectId), place && name(place.topic.title)].filter(Boolean).join(", "))}</small></span>${icon("edit")}</button></li>`;
      }).join("")}</ul>` : ""}`;
  }

  function resourceEditor(index) {
    const base = `resources.${index}`;
    const resource = draft.resources[index];
    const books = booksFor(resource.classId, resource.subjectId);
    const chapters = books.flatMap((book) => book.chapters.map((chapter) => ({ book, chapter })));
    const chapter = chapters.find((item) => item.chapter.id === resource.chapterId);
    const chapterName = ({ book, chapter: item }) => `${[item.number, name(item.title)].filter(Boolean).join(". ")}${books.length > 1 ? ` (${bookName(book)})` : ""}`;
    return `
      <p><button type="button" class="link-button" data-close-resource>${icon("back")} All materials</button></p>
      <h1 tabindex="-1">${escape(name(resource.title)) || "New material"}</h1>
      <div class="row">
        <a class="button" href="index.html?preview#/teachers/${encodeURIComponent(resource.id)}" target="_blank" data-preview>${icon("preview")} Preview</a>
        <button type="button" class="button danger" data-delete-resource="${resource.id}">${icon("delete")} Delete</button>
      </div>
      <div class="three">
        ${select(`${base}.kind`, "Kind of material", Object.entries(KIND_NAMES))}
        ${select(`${base}.classId`, "Class", CLASSES.map((item) => [item.id, name(item.title)]), 'data-redraw data-reset-place="class"')}
        ${select(`${base}.subjectId`, "Subject", SUBJECTS.map((item) => [item.id, name(item.title)]), 'data-redraw data-reset-place="subject"')}
        ${select(`${base}.chapterId`, "Chapter", [["", chapters.length ? "Choose" : "No chapters yet"], ...chapters.map((item) => [item.chapter.id, chapterName(item)])], 'data-redraw data-reset-place="chapter"')}
        ${select(`${base}.topicId`, "Topic", [["", "Choose"], ...(chapter ? chapter.chapter.topics.map((item) => [item.id, name(item.title)]) : [])])}
      </div>
      ${bilingual(`${base}.title`, "Title")}
      ${bilingual(`${base}.summary`, "One sentence about it", { long: 1 })}
      ${upload(`${base}.file`, "any", "File to download")}
      ${bilingual(`${base}.body`, "Text on the page (optional)", { long: 12, hint: "Teachers can read this on the website and print it. Use it with or without a file." })}
      ${FORMAT_HELP}`;
  }

  /* --- Checking the content before publishing -------------------------------------- */

  // What can be missing in one item of an activity.
  const PROBLEMS = {
    choice: ({ question, options, answer }) => (name(question) && !name(options[answer]) ? "has no correct answer" : ""),
    blanks: ({ prompt, answers }) => {
      const sentences = Object.values(read(prompt)).filter(Boolean);
      if (!sentences.every((sentence) => /_{2,}/.test(sentence))) return "has no ____ to fill in";
      return sentences.length && !answers.length ? "has no accepted answer" : "";
    },
    match: ({ left, right }) => (Boolean(name(left)) !== Boolean(name(right)) ? "is not complete" : ""),
    words: ({ word, meaning }) => (name(word) && !name(meaning) ? "has no meaning" : ""),
    short: ({ question, answer }) => (name(question) && !name(answer) ? "has no model answer" : ""),
  };

  function findProblems() {
    const found = [];
    Object.entries(draft.lessons).forEach(([topicId, lesson]) => {
      const place = placeOf(topicId);
      if (!place || lesson.hidden) return;
      const add = (message) => found.push({ topicId, lesson: name(place.topic.title) || "Unnamed topic", message });
      if (!hasContent(finished(lesson))) {
        add("This lesson is empty, so students cannot open it yet.");
        return;
      }
      if (!(lesson.videos || []).some((video) => video.isPsl && (video.src || video.link))) add("This lesson has no sign language video.");
      (lesson.pictures || []).forEach((picture, index) => {
        if (!picture.src) add(`Picture ${index + 1} has no file.`);
      });
      (lesson.videos || []).forEach((video, index) => {
        if (!video.src && !video.link) add(`Video ${index + 1} has no file or link.`);
        else if (!name(video.captions)) add(`Video ${index + 1} has no captions.`);
        if ((video.src || video.link) && video.isPsl && !name(video.reviewer)) add(`Nobody is named as having checked the sign language in video ${index + 1}.`);
      });
      (lesson.practice || []).forEach((activity, activityIndex) => activity.items.forEach((item, index) => {
        const problem = PROBLEMS[activity.kind] && PROBLEMS[activity.kind](item);
        if (problem) add(`Activity ${activityLetter(activityIndex)}: ${ACTIVITIES[activity.kind].item.toLowerCase()} ${index + 1} ${problem}.`);
      }));
    });
    return found;
  }

  /* --- Publish -------------------------------------------------------------------- */

  function publishTab() {
    const problems = findProblems();
    return `
      <h1 tabindex="-1">Publish</h1>
      <p class="publish-state">${hasChanges()
        ? "You have changes that visitors cannot see yet."
        : needsPublishing()
          ? "Your passcode is not saved with the website yet. Publish once to save it."
          : "The website is up to date. There is nothing to publish."}</p>

      ${problems.length ? `
        <h2>To fix before you publish</h2>
        <p>You can still publish, but some students will miss something.</p>
        <ul class="problems">${problems.map((problem) => `<li><button type="button" class="link-button" data-open-lesson="${problem.topicId}">${escape(problem.lesson)}</button>: ${escape(problem.message)}</li>`).join("")}</ul>` : ""}

      <h2>Save into the website folder on this computer</h2>
      ${IDC.publish.canUseFolder() ? `
        <p>Choose the website folder, the one with index.html in it. Your content is written there, and index.html shows it straight away.</p>
        <p><button type="button" class="button" data-save-folder>${icon("folder")} Choose the website folder and save</button></p>` : "<p>This browser cannot write to a folder. Use Chrome or Edge, or download the files below.</p>"}
      <p>Or <button type="button" class="link-button" data-save-zip>download the new files as a .zip</button> and unpack it over the website folder.</p>

      <h2>Publish to the website on GitHub</h2>
      <p>Use this when your website is on GitHub Pages. GitHub checks your access key, so only you can publish. The website updates in about a minute.</p>
      <form data-form="github" class="stack">
        <div class="two">
          <div class="field"><label for="gh-owner">GitHub user name</label><input class="input" id="gh-owner" name="owner" autocomplete="off" required></div>
          <div class="field"><label for="gh-repository">Repository name</label><input class="input" id="gh-repository" name="repository" autocomplete="off" required></div>
        </div>
        <div class="field"><label for="gh-token">Access key</label><input class="input" id="gh-token" name="token" type="password" autocomplete="off" required>
          <span class="hint">Kept only in this browser, encrypted with your passcode.</span></div>
        <details class="more"><summary>How do I get an access key?</summary>
          <ol>
            <li>Sign in to GitHub with the account that owns the website.</li>
            <li>Open <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">New fine-grained personal access token</a>.</li>
            <li>Under “Repository access”, choose “Only select repositories” and pick the website's repository.</li>
            <li>Under “Permissions”, set “Contents” to “Read and write”.</li>
            <li>Generate the token, copy it and paste it above. Never share it with anyone.</li>
          </ol></details>
        <div class="row"><button class="button">${icon("publish")} Publish to GitHub</button><button type="button" class="button quiet" data-forget-github>Forget these details</button></div>
      </form>`;
  }

  /* --- Backup and passcode ---------------------------------------------------------- */

  function backupTab() {
    return `
      <h1 tabindex="-1">Backup</h1>
      <p>Your unpublished work is stored only in this browser. Make a backup before you clear the browser or change computer.</p>
      <p><button type="button" class="button" data-backup>${icon("download")} Download a backup</button></p>
      <h2>Bring back a backup</h2>
      <p>This replaces everything in the studio. The public website does not change until you publish.</p>
      <p><label class="button quiet upload-button" for="restore-file">${icon("upload")} Choose a backup file</label><input class="unseen" type="file" id="restore-file" accept=".json,application/json"></p>
      ${IDC.older.find() ? `
        <h2>Work from the first version of this website</h2>
        <p>This browser still holds chapters or lessons typed into the old upload page.</p>
        <p><button type="button" class="button quiet" data-older>Add that work to the studio</button></p>` : ""}
      <h2>Throw away unpublished changes</h2>
      <p>Go back to exactly what visitors see now.</p>
      <p><button type="button" class="button danger" data-discard ${hasChanges() ? "" : "disabled"}>${icon("undo")} Throw away my changes</button></p>`;
  }

  function passcodeTab() {
    return `
      <h1 tabindex="-1">Passcode</h1>
      <p>Choose a passcode only you know. A short sentence is easy to remember and hard to guess. After changing it, publish, so that the website uses the new one.</p>
      <form data-form="passcode" class="stack narrow">
        <div class="field"><label for="pass-now">Passcode you use now</label><input class="input" id="pass-now" name="now" type="password" autocomplete="current-password" required></div>
        <div class="field"><label for="pass-new">New passcode, at least 10 characters</label><input class="input" id="pass-new" name="next" type="password" autocomplete="new-password" required></div>
        <div class="field"><label for="pass-again">New passcode again</label><input class="input" id="pass-again" name="again" type="password" autocomplete="new-password" required></div>
        <div><button class="button">${icon("key")} Change passcode</button></div>
      </form>
      <h2>If you forget it</h2>
      <p>Delete the file <code>published/owner-lock.js</code> from the website folder on your computer. Then open <code>owner.html</code> from that folder. It will let you make a new passcode. This works only on your own computer, never on the public website.</p>`;
  }

  /* --- Drawing the page ---------------------------------------------------------------- */

  const VIEWS = { start: startTab, chapters: chaptersTab, lessons: lessonsTab, resources: resourcesTab, publish: publishTab, backup: backupTab, passcode: passcodeTab };

  function draw({ focus = true } = {}) {
    lists = new Map();
    root.innerHTML = `
      <header class="studio-bar">
        <div class="wrap">
          <span class="studio-name"><img src="assets/logo.svg" alt="" width="40" height="40"> Owner studio</span>
          <span id="save-status" role="status"></span>
          <span class="studio-tools">
            <a href="index.html" target="_blank">See the website</a>
            <button type="button" class="button small" data-lock>${icon("lock")} Lock</button>
          </span>
        </div>
      </header>
      <div class="wrap studio-grid">
        <nav class="studio-tabs" aria-label="Studio">
          <ul>${TABS.map(([id, label, symbol]) => `<li><button type="button" data-tab="${id}" ${view.tab === id ? 'aria-current="page"' : ""}>${icon(symbol)} ${label}</button></li>`).join("")}</ul>
        </nav>
        <main class="studio-main">
          <p id="notice" class="studio-notice" role="status" hidden></p>
          ${VIEWS[view.tab]()}
        </main>
      </div>`;
    if (notice) tell(notice.message, notice.isProblem);
    status(savedMessage());
    showFiles(root);
    if (view.tab === "publish") fillGitHub();
    if (focus) {
      window.scrollTo(0, 0);
      root.querySelector("h1").focus({ preventScroll: true });
    }
  }

  function go(change) {
    Object.assign(view, change);
    notice = null;
    draw();
  }

  // Draws the page again but stays at the same control.
  function drawAt(field) {
    const selector = field.id ? `#${field.id}` : `[${[...field.attributes].find((item) => item.name.startsWith("data-")).name}]`;
    draw({ focus: false });
    const again = root.querySelector(selector);
    if (again) again.focus({ preventScroll: true });
  }

  function redrawList(path) {
    const holder = root.querySelector(`[data-list="${CSS.escape(path)}"]`);
    if (!holder) return;
    holder.outerHTML = list(path, lists.get(path));
    showFiles(root.querySelector(`[data-list="${CSS.escape(path)}"]`));
  }

  // Shows small previews of uploaded files, with their original names.
  function showFiles(area) {
    area.querySelectorAll("[data-show]").forEach(async (box) => {
      const address = escape(await IDC.store.mediaUrl(box.dataset.show));
      if (box.dataset.showKind === "image") box.innerHTML = `<img src="${address}" alt="">`;
      if (box.dataset.showKind === "video") box.innerHTML = `<video controls preload="metadata" src="${address}"></video>`;
    });
    area.querySelectorAll('[data-file-name^="draft:"]').forEach(async (label) => {
      const record = await IDC.draft.file(label.dataset.fileName);
      if (record) label.textContent = record.name;
    });
  }

  async function fillGitHub() {
    const saved = await IDC.lock.readSecret();
    const form = root.querySelector('[data-form="github"]');
    if (!saved || !form) return;
    form.elements.owner.value = saved.owner || "";
    form.elements.repository.value = saved.repository || "";
    form.elements.token.value = saved.token || "";
  }

  /* --- What each control does ------------------------------------------------------------ */

  const focusFirstEmpty = (area) => {
    const fields = [...area.querySelectorAll('input:not([type="radio"]):not([type="checkbox"]):not([type="file"]), textarea')];
    const target = fields.find((field) => !field.value) || fields[0];
    if (target) target.focus();
  };

  function changeList(button) {
    const { act, pathList: path } = button.dataset;
    const index = Number(button.dataset.index);
    const settings = lists.get(path);
    if (act === "remove" && !confirmRemoval(path, index)) return;
    if (!get(path)) put(path, []);
    const rows = get(path);

    if (act === "add") {
      const item = settings.blank(rows);
      rows.push(item);
      if (settings.fold) openParts.add(settings.fold(item, rows.length - 1).id);
    }
    if (act === "remove") rows.splice(index, 1);
    if (act === "up" || act === "down") {
      const other = act === "up" ? index - 1 : index + 1;
      [rows[index], rows[other]] = [rows[other], rows[index]];
    }
    if (path.endsWith(".options")) keepAnswer(path.replace(/\.options$/, ".answer"), act, index, rows.length);

    changed();
    if (path.endsWith(".chapters") && !rows.length) {
      draw({ focus: false });
      return;
    }
    redrawList(path);
    refreshFoldsAround(path);
    const holder = root.querySelector(`[data-list="${CSS.escape(path)}"]`);
    const addButton = holder.querySelector(':scope > [data-act="add"]');
    if (act === "add") {
      focusFirstEmpty(holder.querySelectorAll(":scope > .list-row")[rows.length - 1]);
    } else if (act === "remove") {
      addButton.focus();
    } else {
      const moved = act === "up" ? index - 1 : index + 1;
      const again = [...holder.querySelectorAll(`[data-act="${act}"][data-index="${moved}"]`)].find((item) => item.dataset.pathList === path && !item.disabled);
      (again || addButton).focus();
    }
  }

  // The topic count on a folded chapter follows the topics inside it.
  function refreshFoldsAround(path) {
    const holder = root.querySelector(`[data-list="${CSS.escape(path)}"]`);
    const row = holder && holder.closest(".is-folded");
    if (row) refreshFold(row);
  }

  // When answers move, the mark for the correct one moves with them.
  function keepAnswer(path, act, index, count) {
    let answer = get(path) || 0;
    const other = act === "up" ? index - 1 : index + 1;
    if (act === "remove" && answer > index) answer -= 1;
    else if (act === "remove" && answer === index) answer = 0;
    else if ((act === "up" || act === "down") && answer === index) answer = other;
    else if ((act === "up" || act === "down") && answer === other) answer = index;
    put(path, Math.max(0, Math.min(answer, count - 1)));
  }

  function confirmRemoval(path, index) {
    const item = get(path)[index];
    const topics = item.topics || (path.endsWith(".topics") ? [item] : []);
    const lessons = topics.filter((topic) => draft.lessons[topic.id]);
    if (lessons.length) {
      if (!window.confirm(`This also deletes ${lessons.length === 1 ? "the lesson" : "the lessons"}: ${lessons.map((topic) => name(topic.title)).join(", ")}. Delete?`)) return false;
      lessons.forEach((topic) => delete draft.lessons[topic.id]);
      return true;
    }
    const { id, number, kind, ...content } = item;
    return !hasContent(content) || window.confirm(topics.length && item.topics ? `Delete “${name(item.title)}” and its ${plural(topics.length, "topic")}?` : "Delete this?");
  }

  async function takeFile(field) {
    const [file] = field.files;
    if (!file) return;
    const path = field.dataset.upload;
    if (file.size > IDC.publish.FILE_LIMIT) {
      tell(`“${file.name}” is ${Math.round(file.size / 1048576)} MB. The limit is 95 MB. For a long video, put it on YouTube and paste the link.`, true);
      return;
    }
    const wanted = { image: "image/", video: "video/" }[field.dataset.kind];
    if (wanted && !file.type.startsWith(wanted)) {
      tell(`“${file.name}” is not ${field.dataset.kind === "image" ? "a picture" : "a video"}. Choose another file.`, true);
      return;
    }
    try {
      const reference = await IDC.draft.addFile(file);
      put(path, path.endsWith(".file") ? { src: reference, name: file.name, size: file.size } : reference);
      if (field.dataset.kind === "image") await notePictureSize(path.replace(/\.src$/, ""), file);
      changed();
      tell(`“${file.name}” was added.`);
      redrawUpload(path, field.dataset.kind);
    } catch (error) {
      tell("The file could not be stored in this browser. There may not be enough space.", true);
    }
  }

  // The size lets the page keep a place for the picture while it loads.
  function notePictureSize(path, file) {
    return new Promise((resolve) => {
      const image = new Image();
      const finish = () => {
        put(`${path}.width`, image.naturalWidth);
        put(`${path}.height`, image.naturalHeight);
        URL.revokeObjectURL(image.src);
        resolve();
      };
      image.onload = finish;
      image.onerror = finish;
      image.src = URL.createObjectURL(file);
    });
  }

  function redrawUpload(path, kind) {
    const box = root.querySelector(`[data-upload-box="${CSS.escape(path)}"]`);
    if (!box) return;
    box.outerHTML = upload(path, kind, box.querySelector(".upload-label").textContent);
    const fresh = root.querySelector(`[data-upload-box="${CSS.escape(path)}"]`);
    showFiles(fresh.parentElement);
    fresh.querySelector("input").focus();
  }

  // destination: "name/repository" on GitHub, or nothing for a folder or .zip.
  async function publishWith(action, doneMessage, destination) {
    const buttons = [...root.querySelectorAll(".studio-main button")];
    buttons.forEach((button) => { button.disabled = true; });
    try {
      await saveNow();
      const { data, files, media } = await IDC.publish.buildFiles(draft, destination);
      await action(files, (message) => tell(message));
      if (destination) await IDC.draft.markSent(media, destination);
      draft = data;
      published = structuredClone(data);
      window.IDC_LOCK_PUBLISHED = true;
      await IDC.draft.save(draft);
      await IDC.draft.saveBase(data);
      await IDC.draft.removeUnusedFiles(draft);
      notice = { message: doneMessage, isProblem: false };
      draw();
    } catch (error) {
      buttons.forEach((button) => { button.disabled = false; });
      tell(error.name === "AbortError" ? "Nothing was saved, because no folder was chosen." : error.message, true);
    }
  }

  root.addEventListener("input", (event) => {
    const field = event.target;
    if (field.dataset.path && field.tagName !== "SELECT") {
      put(field.dataset.path, field.value);
      changed();
      const row = field.closest(".is-folded");
      if (row) refreshFold(row);
    } else if (field.dataset.split) {
      put(field.dataset.split, field.value.split("|").map((item) => item.trim()).filter(Boolean));
      changed();
    }
  });

  root.addEventListener("change", async (event) => {
    const field = event.target;
    const { dataset } = field;
    if (dataset.upload) {
      await takeFile(field);
    } else if (dataset.answer) {
      put(dataset.answer, Number(field.value));
      changed();
    } else if (dataset.check) {
      put(dataset.check, field.checked);
      changed();
      redrawList(field.closest("[data-list]").dataset.list);
      root.querySelector(`#${field.id}`).focus();
    } else if (dataset.lessonShown) {
      if (field.checked) delete draft.lessons[dataset.lessonShown].hidden;
      else draft.lessons[dataset.lessonShown].hidden = true;
      changed();
      drawAt(field);
    } else if ("subjectShown" in dataset) {
      const others = (draft.hidden[view.classId] || []).filter((id) => id !== view.subjectId);
      const hidden = field.checked ? others : [...others, view.subjectId];
      if (hidden.length) draft.hidden[view.classId] = hidden;
      else delete draft.hidden[view.classId];
      changed();
      drawAt(field);
    } else if (dataset.pick) {
      Object.assign(view, dataset.pick === "bookId" ? {} : { bookId: "" }, { [dataset.pick]: field.value });
      drawAt(field);
    } else if ("activityKind" in dataset) {
      const items = dataset.path.replace(/kind$/, "items");
      if (hasContent(get(items)) && !window.confirm("Another kind of activity has other questions. Delete the ones that are in it now?")) {
        field.value = get(dataset.path);
        return;
      }
      put(dataset.path, field.value);
      put(items, []);
      changed();
      drawAt(field);
    } else if (field.tagName === "SELECT" && dataset.path) {
      put(dataset.path, field.value);
      const base = dataset.path.replace(/\.[^.]+$/, "");
      if (dataset.resetPlace) put(`${base}.topicId`, "");
      if (dataset.resetPlace && dataset.resetPlace !== "chapter") put(`${base}.chapterId`, "");
      changed();
      if ("redraw" in dataset) drawAt(field);
    } else if (dataset.path && saveTimer) {
      saveNow();
    } else if (field.id === "restore-file" && field.files[0]) {
      if (!window.confirm("Replace everything in the studio with this backup?")) return;
      try {
        draft = IDC.store.tidy(await IDC.publish.restore(await field.files[0].text(), draft));
        await saveNow();
        notice = { message: "The backup is back in the studio. Publish when you are ready.", isProblem: false };
        draw();
      } catch (error) {
        tell(error.message, true);
      }
    }
  });

  root.addEventListener("toggle", (event) => {
    const id = event.target.dataset && event.target.dataset.partId;
    if (!id) return;
    if (event.target.open) openParts.add(id);
    else openParts.delete(id);
  }, true);

  root.addEventListener("click", async (event) => {
    const button = event.target.closest("button, a[data-preview]");
    if (!button || button.disabled) return;
    const { dataset } = button;

    if (dataset.act === "clear-file") {
      put(dataset.filePath, dataset.filePath.endsWith(".file") ? null : "");
      changed();
      redrawUpload(dataset.filePath, button.closest("[data-kind]").dataset.kind);
    } else if (dataset.act) {
      changeList(button);
    } else if (dataset.tab) {
      go({ tab: dataset.tab, topicId: "", resourceId: "" });
    } else if ("toChapters" in dataset) {
      go({ tab: "chapters" });
    } else if ("firstChapter" in dataset) {
      const book = currentBook() || addBook();
      const chapter = newChapter(book.chapters);
      book.chapters.push(chapter);
      openParts.add(`chapter-${chapter.id}`);
      changed();
      draw({ focus: false });
      focusFirstEmpty(root.querySelector(".is-folded"));
    } else if (dataset.openLesson) {
      go({ tab: "lessons", topicId: dataset.openLesson });
    } else if (dataset.newLesson) {
      draft.lessons[dataset.newLesson] = emptyLesson();
      openParts.add("intro");
      changed();
      go({ tab: "lessons", topicId: dataset.newLesson });
    } else if ("closeLesson" in dataset) {
      go({ topicId: "" });
    } else if (dataset.deleteLesson) {
      if (!window.confirm(`Delete the lesson “${name(placeOf(dataset.deleteLesson).topic.title)}”? The topic stays in the chapter list.`)) return;
      delete draft.lessons[dataset.deleteLesson];
      changed();
      go({ topicId: "" });
    } else if (dataset.deleteBook) {
      const book = bookById(dataset.deleteBook);
      const lessons = book.chapters.flatMap((chapter) => chapter.topics).filter((topic) => draft.lessons[topic.id]);
      if (!window.confirm(`Delete “${bookName(book)}” with all its chapters${lessons.length ? ` and ${plural(lessons.length, "lesson")}` : ""}?`)) return;
      lessons.forEach((topic) => delete draft.lessons[topic.id]);
      draft.books = draft.books.filter((item) => item !== book);
      changed();
      go({ bookId: "" });
    } else if ("newResource" in dataset) {
      const resource = { id: newId("material"), classId: view.classId, subjectId: view.subjectId, chapterId: "", topicId: "", kind: "plan", title: pair(), summary: pair(), body: pair(), file: null };
      draft.resources.push(resource);
      changed();
      go({ resourceId: resource.id });
    } else if (dataset.openResource) {
      go({ resourceId: dataset.openResource });
    } else if ("closeResource" in dataset) {
      go({ resourceId: "" });
    } else if (dataset.deleteResource) {
      if (!window.confirm("Delete this material?")) return;
      draft.resources = draft.resources.filter((item) => item.id !== dataset.deleteResource);
      changed();
      go({ resourceId: "" });
    } else if ("preview" in dataset) {
      await saveNow();
    } else if ("lock" in dataset) {
      await saveNow();
      IDC.lock.signOut();
      gate();
    } else if ("backup" in dataset) {
      IDC.publish.download(await IDC.publish.backup(draft), `classroom-backup-${new Date().toISOString().slice(0, 10)}.json`);
      tell("The backup was downloaded. Keep it somewhere safe.");
    } else if ("older" in dataset) {
      draft = IDC.store.tidy(await IDC.older.bringIn(IDC.older.find(), draft));
      await saveNow();
      notice = { message: "Your earlier work was added. Look for “Earlier chapters” in each class and subject.", isProblem: false };
      draw();
    } else if ("discard" in dataset) {
      if (!window.confirm("Throw away every change since the last time you published? This cannot be undone.")) return;
      draft = structuredClone(published);
      await saveNow();
      await IDC.draft.removeUnusedFiles(draft);
      notice = { message: "The studio now matches the published website.", isProblem: false };
      draw();
    } else if ("saveFolder" in dataset) {
      await publishWith((files, report) => IDC.publish.toFolder(files, report), "Saved into the website folder. Open index.html to see it. If the website is also online, upload the folder there.");
    } else if ("saveZip" in dataset) {
      await publishWith(async (files) => IDC.publish.download(await IDC.publish.toZip(files), "website-update.zip"), "The files were downloaded. Unpack website-update.zip over the website folder and replace the old files.");
    } else if ("forgetGithub" in dataset) {
      IDC.lock.forgetSecret();
      root.querySelector('[data-form="github"]').reset();
      tell("The GitHub details were removed from this browser.");
    }
  });

  function pasteNames(form, values) {
    const names = namesFrom(values.names);
    if (!names.length) {
      tell("Type at least one name.", true);
      return;
    }
    const isTopics = form.dataset.into === "topics";
    const book = currentBook() || addBook();
    const rows = isTopics ? book.chapters.find((chapter) => chapter.id === form.dataset.chapter).topics : book.chapters;
    names.forEach(({ number, title }) => {
      const item = isTopics ? newTopic(rows, title) : newChapter(rows, title);
      if (number) item.number = number;
      rows.push(item);
    });
    openParts.delete(`paste-${form.dataset.chapter || "chapters"}`);
    changed();
    draw({ focus: false });
    tell(`${plural(names.length, isTopics ? "topic" : wordFor(book))} added.`);
  }

  root.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.target;
    const values = Object.fromEntries(new FormData(form));

    if (form.dataset.form === "paste") pasteNames(form, values);

    if (form.dataset.form === "book") {
      if (!currentBook()) addBook();
      const isUnnamed = !name(currentBook().title);
      addBook(values.title.trim());
      changed();
      draw();
      tell(`“${values.title.trim()}” was added.${isUnnamed ? " Give the other textbook a name too, so that students can tell them apart." : ""}`);
    }

    if (form.dataset.form === "github") {
      const settings = { owner: values.owner.trim(), repository: values.repository.trim(), token: values.token.trim() };
      await publishWith(async (files, report) => {
        report("Checking your access key");
        settings.branch = await IDC.publish.checkGitHub(settings);
        await IDC.lock.saveSecret(settings);
        await IDC.publish.toGitHub(settings, files, report);
      }, "Published. Visitors will see the update in about a minute. If you also use GitHub Desktop, press Fetch origin and then Pull origin there before you commit anything.", `${settings.owner}/${settings.repository}`.toLowerCase());
    }

    if (form.dataset.form === "passcode") {
      const weak = IDC.lock.weakness(values.next);
      if (values.next !== values.again) tell("The two new passcodes are not the same.", true);
      else if (weak) tell(weak, true);
      else if (!(await IDC.lock.signIn(values.now))) tell("The passcode you use now is not correct.", true);
      else {
        await IDC.lock.create(values.next);
        window.IDC_LOCK_PUBLISHED = false;
        await rememberLock();
        go({ tab: "publish" });
        tell("Your new passcode is ready. Publish now, so that the website uses it.");
      }
    }
  });

  window.addEventListener("beforeunload", () => {
    if (draft && IDC.lock.isOpen()) IDC.draft.save(draft);
  });

  /* --- Signing in -------------------------------------------------------------------------- */

  // A new passcode works in this browser straight away, even before it is published.
  const rememberLock = async () => localStorage.setItem("idc-owner-lock", JSON.stringify({ lock: IDC.lock.settings(), replaces: window.IDC_LOCK_FROM_SITE || "" }));

  function chooseLock() {
    const fromSite = window.IDC_OWNER_LOCK || null;
    window.IDC_LOCK_FROM_SITE = fromSite ? fromSite.check : "";
    window.IDC_LOCK_PUBLISHED = Boolean(fromSite);
    const saved = JSON.parse(localStorage.getItem("idc-owner-lock") || "null");
    if (saved && saved.lock && saved.replaces === window.IDC_LOCK_FROM_SITE && saved.lock.check !== window.IDC_LOCK_FROM_SITE && (fromSite || IDC.lock.isOwnComputer())) {
      window.IDC_OWNER_LOCK = saved.lock;
      window.IDC_LOCK_PUBLISHED = false;
    } else {
      localStorage.removeItem("idc-owner-lock");
    }
  }

  function gate(message) {
    draft = null;
    const canSetUp = !IDC.lock.settings() && IDC.lock.isOwnComputer();
    const canSignIn = Boolean(IDC.lock.settings());
    const field = (id, label, mode) => `<div class="field"><label for="${id}">${label}</label><input class="input" id="${id}" name="${id}" type="password" autocomplete="${mode}" required></div>`;

    root.innerHTML = `
      <main class="gate">
        <img src="assets/logo.svg" alt="" width="72" height="72">
        <h1 tabindex="-1">Owner studio</h1>
        ${!IDC.lock.isAvailable() ? "<p>Open this page with https, or from your own computer, to sign in.</p>" : canSignIn ? `
          <p>Only the owner of this website can add or change its content.</p>
          <form data-gate="sign-in" class="stack">${field("passcode", "Passcode", "current-password")}<button class="button">${icon("unlock")} Sign in</button></form>` : canSetUp ? `
          <p>Create the passcode for this website. Only someone who knows it can add or change content.</p>
          <form data-gate="set-up" class="stack">${field("passcode", "New passcode, at least 10 characters", "new-password")}${field("again", "New passcode again", "new-password")}<button class="button">${icon("key")} Create passcode</button></form>` : `
          <p>Sign-in has not been set up for this website. The owner can set it up by opening owner.html from the website folder on their own computer.</p>`}
        <p class="studio-notice is-problem" role="alert" ${message ? "" : "hidden"} data-gate-message>${escape(message || "")}</p>
        <p><a href="index.html">Go to the website</a></p>
      </main>`;
    const first = root.querySelector("input");
    if (first) first.focus();
  }

  root.addEventListener("submit", async (event) => {
    const form = event.target.closest("[data-gate]");
    if (!form) return;
    event.preventDefault();
    const problem = root.querySelector("[data-gate-message]");
    const button = form.querySelector("button");
    const show = (message) => {
      problem.hidden = false;
      problem.textContent = message;
      button.disabled = false;
      form.elements.passcode.focus();
      form.elements.passcode.select();
    };
    button.disabled = true;

    if (form.dataset.gate === "sign-in") {
      const wait = IDC.lock.waitingTime();
      if (wait) {
        show(`Too many wrong passcodes. Try again in ${wait > 90 ? `${Math.ceil(wait / 60)} minutes` : `${wait} seconds`}.`);
        return;
      }
      if (!(await IDC.lock.signIn(form.elements.passcode.value))) {
        show("That passcode is not correct.");
        return;
      }
    } else {
      const weak = IDC.lock.weakness(form.elements.passcode.value);
      if (weak || form.elements.passcode.value !== form.elements.again.value) {
        show(weak || "The two passcodes are not the same.");
        return;
      }
      await IDC.lock.create(form.elements.passcode.value);
      window.IDC_LOCK_PUBLISHED = false;
      await rememberLock();
      notice = { message: "Your passcode is ready. It is saved with the website the first time you publish.", isProblem: false };
    }
    await enter();
  });

  // Brings in what the website has gained since "before", so that publishing the draft does not remove it.
  function addWhatIsNew(before) {
    ["books", "resources"].forEach((list) => {
      const known = new Set([...before[list], ...draft[list]].map((item) => item.id));
      draft[list].push(...published[list].filter((item) => !known.has(item.id)));
    });
    draft.lessons = { ...Object.fromEntries(Object.entries(published.lessons).filter(([topicId]) => !before.lessons[topicId])), ...draft.lessons };
  }

  async function enter() {
    published = IDC.store.tidy(window.IDC_PUBLISHED);
    const saved = await IDC.draft.load();
    const base = await IDC.draft.loadBase();
    draft = saved ? IDC.store.tidy(saved) : structuredClone(published);

    // After publishing to GitHub from a copy on this computer, that copy is older than the public website.
    if (base && base.stamp > (published.updated || "")) published = IDC.store.tidy(base.data);

    // The website may have been updated somewhere else since this draft was started.
    if (saved && base && (published.updated || "") > base.stamp) {
      const before = IDC.store.tidy(base.data);
      const keep = withoutStamp(draft) !== withoutStamp(before)
        && window.confirm("The website was updated since you last used this browser.\n\nOK: keep the unpublished changes in this browser, together with what is new on the website.\nCancel: start again from the published website.");
      if (keep) addWhatIsNew(before);
      else draft = structuredClone(published);
    }
    await IDC.draft.save(draft);
    await IDC.draft.saveBase(published);
    draw();
  }

  /* --- Start ------------------------------------------------------------------------------------ */

  const load = (address) => new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = `${address}?v=${Date.now()}`;
    script.onload = resolve;
    script.onerror = resolve;
    document.head.append(script);
  });

  (async () => {
    await load("published/owner-lock.js");
    await load("published/site-data.js");
    chooseLock();
    gate();
  })();
})();
