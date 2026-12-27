/* The pages: home, classes, subjects, chapters, lesson, and the Teacher & Interpreter Corner. */
window.IDC = window.IDC || {};

IDC.views = (function () {
  "use strict";

  const { escape, plain } = IDC.text;
  const { t, say, show, showBlocks, sayValue, one, read, mode, main, onlyEnglish } = IDC.i18n;
  const icon = IDC.icon;
  const store = IDC.store;

  const STAGES = [
    { label: "stageUnderstand", sections: [["intro", "secIntro"], ["goals", "secGoals"], ["explain", "secExplain"]] },
    { label: "stageExplore", sections: [["pictures", "secPictures"], ["video", "secVideo"]] },
    { label: "stagePractise", sections: [["examples", "secExamples"], ["practice", "secPractice"]] },
    { label: "stageRevise", sections: [["summary", "secSummary"]] },
  ];

  const KIND_ICONS = {
    plan: "plan", simple: "tip", words: "cards", interpreter: "sign",
    method: "method", worksheet: "worksheet", visual: "pictures", activity: "activity",
  };

  const has = (value) => Boolean(read(value).en || read(value).ur);
  const comma = () => (mode() === "ur" ? "، " : ", ");
  const lessonLink = (topicId, section) => `#/lesson/${encodeURIComponent(topicId)}${section ? `/${section}` : ""}`;
  const subjectLink = (classId, subjectId, bookId) => `#/class/${classId}/${subjectId}${bookId ? `/${encodeURIComponent(bookId)}` : ""}`;

  // "Chapter 3" or "Unit 3", in the word the textbook uses.
  function chapterLabel(book, chapter) {
    return chapter.number ? say(book.unitWord === "unit" ? "unit" : "chapter", { n: chapter.number }) : "";
  }

  // A label from the word list as { en, ur }, for places that show one language only.
  function wordPair(key) {
    const [en, ur] = IDC.i18n.WORDS[key];
    return { en, ur };
  }

  function crumbs(items) {
    return `
      <nav class="crumbs" aria-label="${say("youAreHere")}">
        <ol>${items.map(([label, address]) => `<li>${address ? `<a href="${address}">${label}</a>` : `<span aria-current="page">${label}</span>`}</li>`).join("")}</ol>
      </nav>`;
  }

  function emptyState(symbol, titleKey, textKey, extra) {
    return `
      <div class="empty">
        ${icon(symbol)}
        <div>
          <h2>${t(titleKey)}</h2>
          <p>${t(textKey)}</p>
          ${extra || ""}
        </div>
      </div>`;
  }

  /* --- Home --------------------------------------------------------------- */

  function classTiles(level) {
    return `
      <ul class="class-tiles">
        ${store.CLASSES.map((klass, index) => `
          <li style="--place:${index}">
            <a class="class-tile" href="#/class/${klass.id}">
              <div class="class-number" aria-hidden="true"><span>${klass.id}</span></div>
              <div class="class-words">
                <${level} class="class-title">${show(klass.title)}</${level}>
                <p class="class-stage">${show(klass.stage)}</p>
                <p class="class-subjects">${store.subjectsFor(klass.id).map((subject) => one(subject.short || subject.title)).join(comma())}</p>
              </div>
            </a>
          </li>`).join("")}
      </ul>`;
  }

  /* The picture beside the welcome text: one idea, three quarters, shown in each of the four ways. */
  const STAR = "50,2 64,16 84,16 84,36 98,50 84,64 84,84 64,84 50,98 36,84 16,84 16,64 2,50 16,36 16,16 36,16";

  const WAY_PICTURES = {
    topic: `
      <svg viewBox="0 0 100 100"><polygon class="p-main" points="${STAR}"/><polygon class="p-accent" points="${STAR}" transform="translate(9 9) scale(0.82)"/></svg>
      <span class="picture-fraction" lang="en"><span>3</span><span>4</span></span>`,
    sign: `
      <span class="picture-video">
        ${icon("sign")}
        <span class="picture-caption"><span lang="en">three quarters</span> <span lang="ur">تین چوتھائی</span></span>
      </span>`,
    see: `
      <svg viewBox="0 0 100 100"><path class="p-accent" d="M47 53V9a44 44 0 1 0 44 44z"/><path class="p-line" d="M55 45V6a39 39 0 0 1 39 39z"/></svg>`,
    read: `
      <span class="picture-words"><span lang="en">three quarters</span><span lang="ur">تین چوتھائی</span></span>`,
    practise: `
      <svg viewBox="0 0 100 100">${[[4, 4], [54, 4], [4, 54], [54, 54]].map(([x, y], index) => `
        <rect class="p-line" x="${x + 2}" y="${y + 2}" width="38" height="38" rx="5"/>
        ${index < 3 ? `<path class="p-tick" pathLength="1" style="--place:${index}" d="M${x + 11} ${y + 22}l8 9 14-18"/>` : ""}`).join("")}</svg>`,
  };

  function waysPanel() {
    const tile = (id, name, how) => `
      <li class="way-tile is-${id}">
        <div class="way-picture" aria-hidden="true">${WAY_PICTURES[id]}</div>
        <p><strong>${t(name)}</strong> <span class="way-how">${one(wordPair(how))}</span></p>
      </li>`;
    return `
      <ul class="way-tiles">
        ${tile("topic", "oneTopic", "fourWays")}
        ${tile("sign", "waySign", "howSign")}
        ${tile("see", "waySee", "howSee")}
        ${tile("read", "wayRead", "howRead")}
        ${tile("practise", "wayPractise", "howPractise")}
      </ul>`;
  }

  // The eight kinds of teaching material, each a shortcut to its list.
  function kindLinks() {
    return `
      <ul class="kind-links">
        ${store.RESOURCE_KINDS.map((kind) => `<li><a href="#/teachers?kind=${kind}">${icon(KIND_ICONS[kind])}<span>${t(`kind_${kind}`)}</span></a></li>`).join("")}
      </ul>`;
  }

  function home(root) {
    root.innerHTML = `
      <section class="hero">
        <div class="hero-text">
          <div class="hero-inner">
            <p class="hero-welcome">${t("welcome")}</p>
            <h1 tabindex="-1">${t("motto")}</h1>
            <p class="hero-intro">${t("homeIntro")}</p>
            <a class="button start" href="#/classes">${t("startLearning")} ${icon("arrow", "flip")}</a>
          </div>
        </div>
        <div class="hero-ways">${waysPanel()}</div>
      </section>
      <div class="tile-band" aria-hidden="true"></div>

      <section class="wrap block" aria-labelledby="choose-class">
        <h2 id="choose-class" class="section-title">${t("chooseClass")}</h2>
        ${classTiles("h3")}
      </section>

      <section class="teaser" aria-labelledby="teacher-teaser">
        <div class="wrap teaser-grid">
          <div>
            <h2 id="teacher-teaser" class="section-title">${t("teacherTeaserTitle")}</h2>
            <p class="teaser-text">${t("teacherTeaserText")}</p>
            <a class="button" href="#/teachers">${t("teacherTeaserLink")}</a>
          </div>
          ${kindLinks()}
        </div>
      </section>`;
    return say("siteName");
  }

  /* --- Classes and subjects ---------------------------------------------- */

  function classes(root) {
    root.innerHTML = `
      <div class="wrap page">
        ${crumbs([[one(wordPair("home")), "#/"], [one(wordPair("classes"))]])}
        <h1 tabindex="-1">${t("whichClass")}</h1>
        ${classTiles("h2")}
      </div>`;
    return say("whichClass");
  }

  // What is inside a subject: the lessons that are ready, or else how many chapters are listed.
  function subjectCount(classId, subjectId) {
    const ready = store.readyLessons({ classId, subjectId }).length;
    if (ready) return `<span class="ready-mark">${icon("check")} ${t(ready === 1 ? "lessonReadyOne" : "lessonReadyMany", { n: ready })}</span>`;
    const books = store.booksFor(classId, subjectId);
    const count = books.reduce((sum, book) => sum + book.chapters.length, 0);
    if (!count) return "";
    const word = books[0].unitWord === "unit" ? "unitCount" : "chapterCount";
    return `<span>${t(`${word}${count === 1 ? "One" : "Many"}`, { n: count })}</span>`;
  }

  function subjects(root, classId) {
    const klass = store.findClass(classId);
    if (!klass) return notFound(root);
    root.innerHTML = `
      <div class="wrap page">
        ${crumbs([[one(wordPair("home")), "#/"], [one(wordPair("classes")), "#/classes"], [one(klass.title)]])}
        <h1 tabindex="-1">${show(klass.title)}</h1>
        <p class="page-lead">${t("chooseSubject")}</p>
        <ul class="copies">
          ${store.subjectsFor(classId).map((subject, index) => `
            <li style="--place:${index}">
              <a class="copy" data-subject="${subject.id}" href="${subjectLink(classId, subject.id)}">
                <div class="copy-spine" aria-hidden="true"></div>
                <div class="copy-label">
                  ${icon(subject.id)}
                  <h2 class="copy-subject">${show(subject.title)}</h2>
                  <p class="copy-line">${show(klass.title)}</p>
                </div>
                <p class="copy-about">${show(subject.about)}</p>
                <div class="copy-foot">${subjectCount(classId, subject.id)}${icon("arrow", "flip")}</div>
              </a>
            </li>`).join("")}
        </ul>
      </div>`;
    return sayValue(klass.title);
  }

  /* --- Chapters and topics ------------------------------------------------ */

  function topics(root, classId, subjectId, bookId) {
    const klass = store.findClass(classId);
    const subject = klass && store.subjectsFor(classId).find((item) => item.id === subjectId);
    if (!subject) return notFound(root);
    const books = store.booksFor(classId, subjectId);
    const book = books.find((item) => item.id === bookId) || books[0];
    const ready = store.readyLessons({ classId, subjectId });
    const bookName = (item) => (has(item.title) ? show(item.title) : `${say("book")} ${books.indexOf(item) + 1}`);

    root.innerHTML = `
      <div data-subject="${subject.id}">
        <div class="subject-head">
          <div class="wrap">
            ${crumbs([[one(wordPair("home")), "#/"], [one(wordPair("classes")), "#/classes"], [one(klass.title), `#/class/${classId}`], [one(subject.title)]])}
            <h1 tabindex="-1">${show({ en: `${klass.title.en} ${subject.title.en}`, ur: `${subject.title.ur}، ${klass.title.ur}` })}</h1>
            ${books.length > 1 ? `
              <nav class="book-tabs" aria-label="${say("book")}">
                ${books.map((item) => `<a href="${subjectLink(classId, subjectId, item.id)}" ${item === book ? 'aria-current="true"' : ""}>${bookName(item)}</a>`).join("")}
              </nav>` : ""}
          </div>
        </div>
        <div class="wrap page">
          ${ready.length ? `
            <section class="ready-now" aria-labelledby="ready-now">
              <h2 id="ready-now">${t("readyNow")}</h2>
              <ul>${ready.map((place) => `
                <li><a class="ready-link" href="${lessonLink(place.topic.id)}">
                  <span class="ready-title">${show(place.topic.title)}</span>
                  <span class="ready-where">${[chapterLabel(place.book, place.chapter), one(place.chapter.title)].filter(Boolean).join(": ")}</span>
                  ${icon("arrow", "flip")}
                </a></li>`).join("")}</ul>
            </section>` : ""}
          ${book ? `
            <div class="contents-head">
              <h2>${t("chaptersAndTopics")}</h2>
              <div class="field search" role="search">
                <label for="topic-search">${t("findTopic")}</label>
                <span class="search-box">${icon("search")}<input class="input" id="topic-search" type="search" autocomplete="off" placeholder="${escape(say("findTopicExample"))}"></span>
              </div>
            </div>
            <p class="book-line">${has(book.title) ? `${show(book.title)}. ` : ""}${t(ready.length ? "readyLegend" : "noneReadyYet")}</p>
            <p class="found" role="status" data-found></p>
            <div data-contents></div>` : emptyState("chapters", "noChaptersTitle", "noChaptersText", otherSubjects(klass, subject))}
        </div>
      </div>`;

    if (book) startContents(root, books, book, bookName);
    return `${sayValue(klass.title)} ${sayValue(subject.title)}`;
  }

  function otherSubjects(klass, current) {
    const others = store.subjectsFor(klass.id).filter((item) => item !== current);
    if (!others.length) return "";
    return `
      <p>${t("otherSubjects", { s: sayValue(klass.title) })}
        ${others.map((item) => `<a href="${subjectLink(klass.id, item.id)}">${one(item.title)}</a>`).join(comma())}</p>`;
  }

  // The list of chapters, and the search box that filters it.
  function startContents(root, books, book, bookName) {
    const contents = root.querySelector("[data-contents]");
    const found = root.querySelector("[data-found]");
    const search = root.querySelector("#topic-search");

    const topicRow = (topic) => {
      const number = topic.number ? `<span class="topic-number">${escape(topic.number)}</span>` : "";
      const title = `<span class="topic-title">${show(topic.title)}</span>`;
      return store.isReady(topic.id)
        ? `<li class="topic is-ready">${number}${title}<a class="button small" href="${lessonLink(topic.id)}" aria-label="${escape(`${say("openLesson")}: ${sayValue(topic.title)}`)}">${t("openLesson")}</a></li>`
        : `<li class="topic">${number}${title}</li>`;
    };

    // In some books, such as English, each unit is a single lesson. Those are shown as a plain list.
    const isSingle = (chapter) => (chapter.topics || []).length === 1 && read(chapter.topics[0].title).en === read(chapter.title).en;

    const chapterBlock = (item, chapter, open, list = chapter.topics || []) => {
      const number = `<span class="chapter-number"><span class="unseen">${chapterLabel(item, chapter)}</span><span aria-hidden="true">${escape(chapter.number || item.chapters.indexOf(chapter) + 1)}</span></span>`;
      const title = `<span class="chapter-title">${show(chapter.title)}</span>`;
      if (isSingle(chapter)) {
        const [topic] = chapter.topics;
        return `<div class="chapter is-single">${number}${title}${store.isReady(topic.id) ? `<a class="button small" href="${lessonLink(topic.id)}">${t("openLesson")}</a>` : ""}</div>`;
      }
      return `
        <details class="chapter" ${open ? "open" : ""}>
          <summary>
            ${number}${title}
            <span class="chapter-count">${list.length ? t(list.length === 1 ? "topicCountOne" : "topicCountMany", { n: list.length }) : ""}</span>
            ${icon("down", "chevron")}
          </summary>
          ${list.length ? `<ul class="topics">${list.map(topicRow).join("")}</ul>` : `<p class="topics-coming">${t("topicsComing")}</p>`}
        </details>`;
    };

    function drawAll() {
      found.innerHTML = "";
      contents.innerHTML = book.chapters.map((chapter) => chapterBlock(book, chapter, (chapter.topics || []).some((topic) => store.isReady(topic.id)))).join("");
    }

    function drawSearch(words) {
      const matches = (item) => {
        const { en, ur } = read(item.title);
        return words.every((word) => `${item.number || ""} ${en} ${ur}`.toLowerCase().includes(word));
      };
      let count = 0;
      const html = books.map((item) => {
        const chapters = item.chapters.map((chapter) => {
          const chosen = (chapter.topics || []).filter(matches);
          if (!matches(chapter) && !chosen.length) return "";
          count += isSingle(chapter) ? 1 : chosen.length || 1;
          return chapterBlock(item, chapter, true, chosen.length ? chosen : undefined);
        }).join("");
        return chapters ? `${books.length > 1 ? `<h3 class="found-book">${bookName(item)}</h3>` : ""}${chapters}` : "";
      }).join("");
      contents.innerHTML = html;
      found.innerHTML = count ? t(count === 1 ? "foundOne" : "foundMany", { n: count }) : t("foundNone", { s: search.value.trim() });
    }

    search.addEventListener("input", () => {
      const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      if (words.length) drawSearch(words);
      else drawAll();
    });
    drawAll();
  }

  /* --- Lesson ------------------------------------------------------------- */

  const inEnglish = (text) => `<span lang="en" dir="ltr">${escape(text)}</span>`;
  const inUrdu = (text) => (text ? `<span lang="ur" dir="rtl">${escape(text)}</span>` : "");
  const listOf = (items, tag, className) => `<${tag}${className ? ` class="${className}"` : ""}>${items.map((item) => `<li>${show(item)}</li>`).join("")}</${tag}>`;

  function wordsTable(words) {
    if (!words.length) return "";
    const showUrdu = mode() !== "ur";
    const withSigns = words.some((item) => item.sign);
    return `
      <h3>${t("importantWords")}</h3>
      <div class="table-scroll">
        <table class="words">
          <thead><tr>
            <th scope="col">${t("word")}</th>
            <th scope="col">${showUrdu ? t("urduWord") : '<span lang="en">English</span>'}</th>
            <th scope="col">${t("meaning")}</th>
            ${withSigns ? `<th scope="col">${t("signColumn")}</th>` : ""}
          </tr></thead>
          <tbody>${words.map((item) => {
            const { en, ur } = read(item.word);
            return `
              <tr>
                <th scope="row">${showUrdu ? inEnglish(en) || inUrdu(ur) : inUrdu(ur) || inEnglish(en)}</th>
                <td>${showUrdu ? inUrdu(ur) : inEnglish(en)}</td>
                <td>${show(item.meaning)}</td>
                ${withSigns ? `<td>${item.sign
                  ? `<a class="sign-link" href="${escape(item.sign)}" target="_blank" rel="noopener" aria-label="${escape(say("seeSignFor", { s: sayValue(item.word) }))}">${icon("sign")} ${t("seeSign")}</a>`
                  : `<span class="hint">${t("noSign")}</span>`}</td>` : ""}
              </tr>`;
          }).join("")}</tbody>
        </table>
      </div>`;
  }

  function pictureBlock(picture, index) {
    const alt = sayValue(picture.title) || sayValue(picture.caption);
    return `
      <figure class="picture">
        ${has(picture.title) ? `<h3>${show(picture.title)}</h3>` : ""}
        <img data-picture="${index}" alt="${escape(alt)}" ${picture.width && picture.height ? `width="${Number(picture.width)}" height="${Number(picture.height)}"` : ""} loading="lazy">
        ${has(picture.caption) ? `<figcaption>${show(picture.caption)}</figcaption>` : ""}
      </figure>`;
  }

  function youTubeId(address) {
    const match = String(address || "").match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/|youtube-nocookie\.com\/embed\/)([\w-]{11})/);
    return match ? match[1] : "";
  }

  /* Captions in WebVTT or SRT, as lines with a start and an end in seconds. They appear on the video and
     again in the transcript below it. Text without times gives no lines, and is only shown as a transcript. */
  function captionLines(text) {
    const seconds = (stamp) => stamp.trim().split(/\s/)[0].split(":").reduce((sum, part) => sum * 60 + parseFloat(part.replace(",", ".")), 0);
    return String(text || "").replace(/\r/g, "").split(/\n{2,}/).map((block) => {
      const rows = block.split("\n");
      const at = rows.findIndex((row) => row.includes("-->"));
      const [start, end] = at < 0 ? [] : rows[at].split("-->").map(seconds);
      return { start, end, text: rows.slice(at + 1).join("\n").trim() };
    }).filter((line) => line.end > line.start && line.text);
  }

  /* The lines of a video in the chosen language. English and Urdu belong together when both have the same
     number of lines. "words" is the content of each line, ready for show(). */
  function linesOf(video) {
    const captions = read(video.captions);
    const all = { en: captionLines(captions.en), ur: captionLines(captions.ur) };
    if (all.en.length === all.ur.length) return all.en.map((line, index) => ({ ...line, words: { en: line.text, ur: all.ur[index].text } }));
    const lang = all[main()].length || !all.en.length ? main() : "en";
    return all[lang].map((line) => ({ ...line, words: { [lang]: line.text } }));
  }

  // Captions of YouTube videos are switched on by their address. Uploaded videos have their own under the picture.
  function setCaptions() {
    const wish = IDC.hearing.isOn("captions") ? `&cc_load_policy=1&cc_lang_pref=${main()}` : "";
    document.querySelectorAll("[data-youtube]").forEach((frame) => {
      const address = `https://www.youtube-nocookie.com/embed/${frame.dataset.youtube}?rel=0${wish}`;
      if (frame.getAttribute("src") !== address) frame.src = address;
    });
  }

  const videoName = (video) => (has(video.title) ? sayValue(video.title) : say(video.isPsl ? "pslVideo" : "video"));

  async function startVideo(slot, video) {
    const id = youTubeId(video.link);
    const name = escape(videoName(video));
    if (id) {
      slot.innerHTML = `
        <div class="video-frame"><iframe data-youtube="${id}" title="${name}" referrerpolicy="strict-origin-when-cross-origin" allow="fullscreen; encrypted-media; picture-in-picture" loading="lazy"></iframe></div>
        <p><a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">${t("videoOpen")}</a></p>`;
      setCaptions();
      return;
    }
    const address = await store.mediaUrl(video.src || video.link);
    if (!address) {
      slot.innerHTML = `<p class="message">${t("videoProblem")}</p>`;
      return;
    }
    // Captions stand under the picture, where they never cover a signing hand. All of them share one place,
    // so the page keeps still while they change.
    // Moving a hair into the video makes iPhones show its first picture instead of a black box.
    const lines = linesOf(video);
    slot.innerHTML = `
      <div class="player">
        <video controls playsinline preload="metadata" src="${escape(address)}${address.startsWith("blob:") ? "" : "#t=0.001"}" aria-label="${name}"></video>
        ${lines.length ? `
          <div class="captions" data-when="captions">
            <p aria-current="true">${icon("captions")} ${t("captionsHere")}</p>
            ${lines.map((line, index) => `<p data-line="${index}">${show(line.words)}</p>`).join("")}
          </div>` : ""}
      </div>
      <p class="message" data-video-problem hidden>${t("videoProblem")} <a href="${escape(address)}" target="_blank" rel="noopener">${t("videoOpen")}</a></p>
      <div class="row video-tools no-print" data-when="replay">
        <button type="button" class="button quiet small" data-watch-again>${icon("replay")} ${t("watchAgain")}</button>
        <button type="button" class="button quiet small" data-slower aria-pressed="false">${icon("slow")} ${t("slower")}</button>
      </div>`;
    startPlayer(slot.closest(".video-block"), slot.querySelector("video"), lines);
  }

  // Captions, the buttons under the video, and the transcript that follows along.
  function startPlayer(block, player, lines) {
    if (lines.length) startCaptions(block, player, lines);
    player.addEventListener("error", () => {
      block.querySelector("[data-video-problem]").hidden = false;
    });
    player.addEventListener("ended", () => IDC.alerts.show("info", t("videoEnded")));

    const playFrom = (seconds) => {
      player.currentTime = seconds;
      player.scrollIntoView({ behavior: IDC.motion.isOn() ? "smooth" : "auto", block: "nearest" });
      player.play().catch(() => {});
    };
    block.querySelector("[data-watch-again]").addEventListener("click", () => playFrom(0));
    block.querySelector("[data-slower]").addEventListener("click", ({ currentTarget: button }) => {
      const isSlow = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed", String(isSlow));
      player.playbackRate = isSlow ? 0.7 : 1;
    });

    block.querySelectorAll("[data-from]").forEach((line) => line.addEventListener("click", () => playFrom(Number(line.dataset.from))));
  }

  // The browser keeps the time. In full screen only the video itself is visible, so there it shows the captions too.
  function startCaptions(block, player, lines) {
    const tracks = [["en", "English"], ["ur", "اردو"]].filter(([lang]) => lines[0].words[lang]).map(([lang, label]) => {
      const track = player.addTextTrack("captions", label, lang);
      lines.forEach(({ start, end, words }, index) => {
        const cue = new VTTCue(start, end, plain(words[lang], lang).replace(/&/g, "&amp;").replace(/</g, "&lt;"));
        cue.id = String(index);
        track.addCue(cue);
      });
      track.mode = "hidden";
      return track;
    });

    tracks[0].addEventListener("cuechange", () => {
      const [cue] = tracks[0].activeCues || [];
      block.querySelectorAll(".captions [aria-current], .lines [aria-current]").forEach((line) => line.removeAttribute("aria-current"));
      if (cue) block.querySelectorAll(`[data-line="${cue.id}"]`).forEach((line) => line.setAttribute("aria-current", "true"));
    });

    const fillScreen = (isFull) => {
      const isWanted = (track) => tracks.length === 1 || mode() === "both" || track.language === main();
      tracks.forEach((track) => {
        track.mode = isFull && IDC.hearing.isOn("captions") && isWanted(track) ? "showing" : "hidden";
      });
    };
    player.addEventListener("fullscreenchange", () => fillScreen(document.fullscreenElement === player));
    player.addEventListener("webkitbeginfullscreen", () => fillScreen(true));
    player.addEventListener("webkitendfullscreen", () => fillScreen(false));
  }

  function transcript(video) {
    if (!has(video.captions)) return "";
    const lines = linesOf(video);
    const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
    const canJump = !youTubeId(video.link);
    const row = (line, index) => {
      const inside = `<span class="line-time">${clock(line.start)}</span> <span>${show(line.words)}</span>`;
      return `<li>${canJump ? `<button type="button" data-line="${index}" data-from="${line.start}">${inside}</button>` : inside}</li>`;
    };
    return `
      <details class="more transcript" data-when="transcripts" open>
        <summary>${t("transcript")}</summary>
        ${lines.length ? `
          ${canJump ? `<p class="hint no-print" data-when="replay">${t("transcriptHelp")}</p>` : ""}
          <ol class="lines">${lines.map(row).join("")}</ol>` : `<div class="plain-captions">${showBlocks(video.captions)}</div>`}
      </details>`;
  }

  function videoBlock(video, index) {
    return `
      <div class="video-block">
        <h3>${has(video.title) ? show(video.title) : t(video.isPsl ? "pslVideo" : "video")}</h3>
        <div class="video-place" data-video="${index}"></div>
        ${video.isPsl && has(video.reviewer) ? `<p class="hint">${t("pslReviewed", { s: sayValue(video.reviewer) })}</p>` : ""}
        ${transcript(video)}
      </div>`;
  }

  // Videos and signs. A lesson that has no sign language video yet says so, instead of leaving students to look for it.
  function videoSection({ videos, signs }) {
    if (!videos.length && !signs.length) return "";
    const isMissing = IDC.hearing.isOn("psl") && !videos.some((video) => video.isPsl);
    return [
      videos.map(videoBlock).join(""),
      isMissing ? `<p class="message no-print">${icon("sign")} <span>${t("pslPending")}</span></p>` : "",
      signs.length ? signLinks(signs) : "",
    ].join("");
  }

  function signLinks(signs) {
    return `
      <h3>${t("signsTitle")}</h3>
      <p class="lead-line">${t("signsText")}</p>
      <ul class="sign-links">
        ${signs.map((sign) => `
          <li><a href="${escape(sign.url)}" target="_blank" rel="noopener" aria-label="${escape(say("seeSignFor", { s: sayValue(sign.word) }))}">
            ${icon("sign")}<span>${show(sign.word)}</span>${icon("external", "faint")}
          </a></li>`).join("")}
      </ul>`;
  }

  function summarySection({ points, table, formulas, mistakes }) {
    const html = [
      points.length ? `<h3>${t("keyPoints")}</h3>${listOf(points, "ul", "points")}` : "",
      table.length ? `
        <h3>${t("tableTitle")}</h3>
        <div class="table-scroll"><table>
          <tbody>${table.map((row) => `<tr><th scope="row">${show(row.item)}</th><td>${show(row.detail)}</td></tr>`).join("")}</tbody>
        </table></div>` : "",
      formulas.length ? `<h3>${t("formulas")}</h3>${listOf(formulas, "ul", "formulas")}` : "",
      mistakes.length ? `<h3>${t("mistakes")}</h3>${listOf(mistakes, "ul", "mistakes")}` : "",
    ].join("");
    return html ? `${html}<p class="no-print"><button type="button" class="button quiet small" data-print-summary>${icon("print")} ${t("printSummary")}</button></p>` : "";
  }

  // The inside of every part of the lesson. A part with nothing in it is left out of the page.
  function lessonParts(content) {
    return {
      intro: `
        ${has(content.intro) ? `<div class="big-text">${showBlocks(content.intro)}</div>` : ""}
        ${content.before.length ? `<h3>${t("before")}</h3>${listOf(content.before, "ul")}` : ""}`,
      goals: content.objectives.length ? `<p class="lead-line">${t("goalsLead")}</p>${listOf(content.objectives, "ol", "goals")}` : "",
      explain: content.explanation.map((part) => `
        <div class="explain">
          ${has(part.heading) ? `<h3>${show(part.heading)}</h3>` : ""}
          ${showBlocks(part.text)}
          ${has(part.note) ? `<div class="note">${showBlocks(part.note)}</div>` : ""}
        </div>`).join("") + wordsTable(content.words),
      pictures: content.pictures.map(pictureBlock).join(""),
      video: videoSection(content),
      examples: content.examples.length ? "<div data-examples></div>" : "",
      practice: content.practice.length ? '<div class="practice" data-practice></div>' : "",
      summary: summarySection(content.summary),
    };
  }

  // Sign language comes first, or is left out when the student has switched it off.
  function forStudent(content) {
    const { videos, words } = content;
    if (IDC.hearing.isOn("psl")) return { ...content, videos: [...videos.filter((video) => video.isPsl), ...videos.filter((video) => !video.isPsl)] };
    return { ...content, videos: videos.filter((video) => !video.isPsl), signs: [], words: words.map((item) => ({ ...item, sign: "" })) };
  }

  // The four ways to learn, each pointing at the part of this lesson that offers it.
  function waysIn(content, parts) {
    const signed = content.signs.length || content.videos.some((video) => video.isPsl);
    const shown = content.videos.some((video) => !video.isPsl);
    return [
      { id: "sign", label: "waySign", section: signed ? "video" : "" },
      { id: "see", label: "waySee", section: parts.pictures.trim() || !shown ? "pictures" : "video" },
      { id: "read", label: "wayRead", section: parts.explain.trim() ? "explain" : "intro" },
      { id: "practise", label: "wayPractise", section: parts.practice ? "practice" : "examples" },
    ].filter((way) => (parts[way.section] || "").trim());
  }

  function lesson(root, topicId) {
    const place = store.place(topicId);
    if (!place) return notFound(root);
    const { topic, chapter, book, subject, klass } = place;
    onlyEnglish(subject.id === "english");
    const bookLink = subjectLink(klass.id, subject.id, book.id);
    const trail = crumbs([
      [one(wordPair("home")), "#/"],
      [one(klass.title), `#/class/${klass.id}`],
      [one(subject.title), bookLink],
      [one(topic.title)],
    ]);

    // The owner can look at a hidden lesson in the preview. Everyone else sees that it is not ready.
    if (!store.isReady(topicId) && !(store.isPreview() && store.lesson(topicId))) {
      root.innerHTML = `
        <div class="wrap page">
          ${trail}
          <h1 tabindex="-1">${show(topic.title)}</h1>
          <p class="page-lead"><strong>${t("lessonPendingTitle")}</strong></p>
          <p>${t("lessonPendingText")}</p>
          <p><a class="button" href="${bookLink}">${t("backToChapters")}</a></p>
        </div>`;
      return sayValue(topic.title);
    }

    const content = forStudent(store.lesson(topicId));
    const parts = lessonParts(content);
    const ways = waysIn(content, parts);
    const stages = STAGES
      .map((stage) => ({ ...stage, sections: stage.sections.filter(([id]) => parts[id].trim()) }))
      .filter((stage) => stage.sections.length);
    const where = [
      `${one(klass.title)}`,
      one(has(book.title) ? book.title : subject.title),
      chapterLabel(book, chapter),
      has(content.pages) ? one(content.pages) : "",
      has(content.type) ? one(content.type) : "",
    ].filter(Boolean).join(comma());

    let number = 0;
    root.innerHTML = `
      <article class="lesson" data-subject="${subject.id}">
        <header class="subject-head lesson-head">
          <div class="wrap">
            ${trail}
            <h1 tabindex="-1">${show(topic.title)}</h1>
            <p class="lesson-where">${where}</p>
            ${ways.length > 1 ? `
              <nav class="ways" aria-label="${say("waysTitle")}">
                <p class="ways-title">${t("waysTitle")}</p>
                <ul style="--ways:${ways.length}">${ways.map((way) => `<li><a href="${lessonLink(topicId, way.section)}" data-section-link="${way.section}">${icon(way.id)}<span>${t(way.label)}</span></a></li>`).join("")}</ul>
              </nav>` : ""}
          </div>
        </header>
        <div class="lesson-area"><div class="wrap lesson-grid">
          <nav class="lesson-nav" aria-label="${say("inThisLesson")}">
            <h2>${t("inThisLesson")}</h2>
            ${stages.map((stage) => `
              <p class="stage-name">${t(stage.label)}</p>
              <ol>${stage.sections.map(([id, label]) => `<li><a href="${lessonLink(topicId, id)}" data-section-link="${id}">${t(label)}</a></li>`).join("")}</ol>`).join("")}
          </nav>
          <div class="lesson-body">
            ${stages.map((stage) => stage.sections.map(([id, label], sectionIndex) => {
              number += 1;
              return `
                <section class="part" id="part-${id}" aria-labelledby="title-${id}">
                  ${sectionIndex === 0 ? `<p class="part-stage">${t(stage.label)}</p>` : ""}
                  <h2 id="title-${id}" tabindex="-1"><span class="part-number" aria-hidden="true">${number}</span> <span>${t(label)}</span></h2>
                  ${parts[id]}
                </section>`;
            }).join("")).join("")}
            ${store.resources().some((resource) => resource.topicId === topicId) ? `
              <p class="lesson-end no-print"><a href="#/teachers?topic=${encodeURIComponent(topicId)}">${icon("method")} ${t("toTeacherResources")}</a></p>` : ""}
          </div>
        </div></div>
      </article>`;

    const explained = [["explain", "secExplain"], ["video", "secVideo"], ["examples", "secExamples"]].filter(([id]) => parts[id].trim());
    startLesson(root, content, topicId, explained.map(([id, label]) => [id, label, lessonLink(topicId, id)]));
    return sayValue(topic.title);
  }

  // explained: the parts a student can look at again after a wrong answer.
  function startLesson(root, content, topicId, explained) {
    root.querySelectorAll("[data-picture]").forEach(async (image) => {
      image.src = await store.mediaUrl(content.pictures[Number(image.dataset.picture)].src);
    });
    root.querySelectorAll("[data-video]").forEach((slot) => startVideo(slot, content.videos[Number(slot.dataset.video)]));
    const start = (selector, action) => {
      const place = root.querySelector(selector);
      if (place) action(place);
    };
    start("[data-examples]", (place) => IDC.practice.examples(place, content.examples, topicId));
    start("[data-practice]", (place) => IDC.practice.start(place, content.practice, topicId, explained));
    start("[data-print-summary]", (button) => button.addEventListener("click", () => {
      document.body.classList.add("print-summary");
      window.print();
      document.body.classList.remove("print-summary");
    }));

    // Marks the part of the lesson being read in the side list.
    const links = [...root.querySelectorAll(".lesson-nav [data-section-link]")];
    const seen = new Set();
    const watcher = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) seen.add(entry.target.id);
        else seen.delete(entry.target.id);
      });
      const current = [...root.querySelectorAll(".part")].find((part) => seen.has(part.id));
      links.forEach((link) => {
        if (current && current.id === `part-${link.dataset.sectionLink}`) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
    }, { rootMargin: "-20% 0px -65% 0px" });
    root.querySelectorAll(".part").forEach((part) => watcher.observe(part));
  }

  // isOpening: the lesson page has only just been drawn and opens at this part.
  function goToSection(section, isOpening) {
    const part = document.getElementById(`part-${section}`);
    if (!part) return false;
    const still = isOpening || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    part.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
    part.querySelector("h2").focus({ preventScroll: true });
    if (isOpening) holdPlace(part);
    return true;
  }

  // Fonts and pictures above the part are still arriving. Keep the part in view until they have,
  // or until the reader starts to scroll or type.
  function holdPlace(part) {
    const signals = ["wheel", "touchstart", "pointerdown", "keydown"];
    const watcher = new ResizeObserver(() => part.scrollIntoView({ block: "start" }));
    const stop = () => {
      watcher.disconnect();
      signals.forEach((name) => window.removeEventListener(name, stop));
    };
    watcher.observe(part.parentElement);
    signals.forEach((name) => window.addEventListener(name, stop, { passive: true }));
    window.setTimeout(stop, 4000);
  }

  // Urdu needs more room than English. Call this before a change of language, and what it returns
  // afterwards: the part being read then stays where it was on the screen.
  function notePlace() {
    const part = [...document.querySelectorAll(".part")].find((item) => item.getBoundingClientRect().bottom > window.innerHeight / 4);
    const top = part ? part.getBoundingClientRect().top : 0;
    return () => {
      const again = part && document.getElementById(part.id);
      if (again) window.scrollBy({ top: again.getBoundingClientRect().top - top, behavior: "instant" });
    };
  }

  /* --- Teacher & Interpreter Corner --------------------------------------- */

  function resourceRows(resources) {
    return `
      <ul class="resource-rows">
        ${resources.map((resource) => `
          <li>
            <a class="resource-row" href="#/teachers/${encodeURIComponent(resource.id)}">
              <div class="resource-icon">${icon(KIND_ICONS[resource.kind] || "file")}</div>
              <div class="resource-words">
                <h3 class="resource-title">${show(resource.title)}</h3>
                <p class="resource-about">${has(resource.summary) ? show(resource.summary) : t(`kind_${resource.kind}`)}</p>
              </div>
              ${icon("arrow", "flip faint")}
            </a>
          </li>`).join("")}
      </ul>`;
  }

  const NO_FILTERS = { classId: "", subjectId: "", chapterId: "", topicId: "", kind: "" };
  const filters = { ...NO_FILTERS };

  function teachers(root, { topic, kind }) {
    if (topic && store.place(topic)) {
      const place = store.place(topic);
      Object.assign(filters, { classId: place.klass.id, subjectId: place.subject.id, chapterId: place.chapter.id, topicId: topic, kind: "" });
    } else if (store.RESOURCE_KINDS.includes(kind)) {
      Object.assign(filters, NO_FILTERS, { kind });
    }

    root.innerHTML = `
      <div class="wrap page">
        ${crumbs([[one(wordPair("home")), "#/"], [one(wordPair("teachers"))]])}
        <h1 tabindex="-1">${t("teachers")}</h1>
        <p class="page-lead">${t("teachersIntro")}</p>
        <section class="finder" aria-labelledby="finder-title">
          <h2 id="finder-title">${t("findMaterials")}</h2>
          <form class="filters" data-filters></form>
        </section>
        <p class="found" role="status" data-found></p>
        <div data-list></div>
      </div>`;

    const form = root.querySelector("[data-filters]");
    const list = root.querySelector("[data-list]");
    const found = root.querySelector("[data-found]");

    const chosenChapters = () => (filters.classId && filters.subjectId
      ? store.booksFor(filters.classId, filters.subjectId).flatMap((book) => book.chapters.map((chapter) => ({ book, chapter })))
      : []);

    function drawFilters() {
      const chapters = chosenChapters();
      const chapter = chapters.find((item) => item.chapter.id === filters.chapterId);
      const manyBooks = new Set(chapters.map((item) => item.book)).size > 1;
      const chapterName = ({ book, chapter: item }) => `${[chapterLabel(book, item), sayValue(item.title)].filter(Boolean).join(": ")}${manyBooks && has(book.title) ? ` (${sayValue(book.title)})` : ""}`;
      const select = (name, labelKey, options, isOff) => `
        <div class="field">
          <label for="filter-${name}">${t(labelKey)}</label>
          <select class="input" id="filter-${name}" data-filter="${name}" ${isOff ? "disabled" : ""}>
            <option value="">${escape(say("all"))}</option>
            ${options.map(([value, label]) => `<option value="${escape(value)}" ${filters[name] === value ? "selected" : ""}>${escape(label)}</option>`).join("")}
          </select>
        </div>`;
      form.innerHTML = [
        select("classId", "filterClass", store.CLASSES.map((item) => [item.id, sayValue(item.title)])),
        select("subjectId", "filterSubject", (filters.classId ? store.subjectsFor(filters.classId) : store.SUBJECTS).map((item) => [item.id, sayValue(item.title)])),
        select("chapterId", "filterChapter", chapters.map((item) => [item.chapter.id, chapterName(item)]), !chapters.length),
        select("topicId", "filterTopic", chapter ? (chapter.chapter.topics || []).map((item) => [item.id, sayValue(item.title)]) : [], !chapter),
        select("kind", "filterKind", store.RESOURCE_KINDS.map((item) => [item, say(`kind_${item}`)])),
        `<button type="button" class="button quiet" data-clear ${Object.values(filters).some(Boolean) ? "" : "disabled"}>${t("clearFilters")}</button>`,
      ].join("");
    }

    function drawList() {
      const all = store.resources();
      if (!all.length) {
        found.innerHTML = "";
        list.innerHTML = emptyState("method", "noResourcesTitle", "noResources");
        return;
      }
      const chosen = all.filter((resource) => Object.keys(NO_FILTERS).every((name) => !filters[name] || resource[name] === filters[name]));
      found.innerHTML = chosen.length ? t(chosen.length === 1 ? "foundOne" : "foundMany", { n: chosen.length }) : t("noResourcesMatch");

      const groups = new Map();
      chosen.forEach((resource) => {
        const key = [resource.classId, resource.subjectId, resource.chapterId, resource.topicId].join("/");
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(resource);
      });
      list.innerHTML = [...groups.values()].map(resourceGroup).join("");
    }

    form.addEventListener("submit", (event) => event.preventDefault());
    form.addEventListener("change", (event) => {
      const name = event.target.dataset.filter;
      if (!name) return;
      filters[name] = event.target.value;
      if (name === "classId") {
        const stillThere = !filters.classId || store.subjectsFor(filters.classId).some((item) => item.id === filters.subjectId);
        Object.assign(filters, { subjectId: stillThere ? filters.subjectId : "", chapterId: "", topicId: "" });
      }
      if (name === "subjectId") Object.assign(filters, { chapterId: "", topicId: "" });
      if (name === "chapterId") filters.topicId = "";
      drawFilters();
      drawList();
      form.querySelector(`[data-filter="${name}"]`).focus();
    });
    form.addEventListener("click", (event) => {
      if (!event.target.closest("[data-clear]")) return;
      Object.assign(filters, NO_FILTERS);
      drawFilters();
      drawList();
      form.querySelector("select").focus();
    });

    drawFilters();
    drawList();
    return say("teachers");
  }

  function resourceGroup(group) {
    const [first] = group;
    const place = store.place(first.topicId);
    const klass = store.findClass(first.classId);
    const subject = store.findSubject(first.subjectId);
    const chapter = place ? place.chapter : store.booksFor(first.classId, first.subjectId).flatMap((book) => book.chapters).find((item) => item.id === first.chapterId);
    const title = [place && place.topic.title, chapter && chapter.title, subject && subject.title].find(Boolean);
    const trail = [klass && one(klass.title), title !== (subject || {}).title && subject && one(subject.title), place && one(chapter.title)].filter(Boolean).join(comma());
    return `
      <section class="resource-group" ${subject ? `data-subject="${subject.id}"` : ""}>
        <header>
          <div><h2>${show(title)}</h2><p>${trail}</p></div>
          ${place && store.isReady(place.topic.id) ? `<a href="${lessonLink(place.topic.id)}">${t("openLessonPage")}</a>` : ""}
        </header>
        ${resourceRows(group)}
      </section>`;
  }

  function resourcePage(root, resourceId) {
    const resource = store.resource(resourceId);
    if (!resource) return notFound(root);
    const place = store.place(resource.topicId);
    const klass = store.findClass(resource.classId);
    const subject = store.findSubject(resource.subjectId);
    const trail = [klass && one(klass.title), subject && one(subject.title), place && one(place.topic.title)].filter(Boolean).join(comma());
    const hasFile = Boolean(resource.file && resource.file.src);

    root.innerHTML = `
      <article class="wrap page resource" ${subject ? `data-subject="${subject.id}"` : ""}>
        ${crumbs([[one(wordPair("home")), "#/"], [one(wordPair("teachers")), "#/teachers"], [one(resource.title)]])}
        <p class="print-brand">${say("siteName")}</p>
        <p class="resource-kind">${t(`kind_${resource.kind}`)}</p>
        <h1 tabindex="-1">${show(resource.title)}</h1>
        <p class="lesson-where">${trail}</p>
        ${has(resource.summary) ? `<p class="page-lead no-print">${show(resource.summary)}</p>` : ""}
        <div class="row no-print">
          ${hasFile ? `<a class="button" data-download href="#">${icon("download")} ${t("download")} <span class="file-note" dir="ltr">${escape(fileNote(resource.file))}</span></a>` : ""}
          ${has(resource.body) ? `<button type="button" class="button ${hasFile ? "quiet" : ""}" data-print>${icon("print")} ${t("print")}</button>` : ""}
          ${place && store.isReady(place.topic.id) ? `<a class="button quiet" href="${lessonLink(place.topic.id)}">${t("openLessonPage")}</a>` : ""}
        </div>
        ${has(resource.body) ? `<div class="resource-body">${showBlocks(resource.body, 2)}</div>` : ""}
        <p class="no-print resource-back"><a href="#/teachers">${t("allResources")}</a></p>
      </article>`;

    const print = root.querySelector("[data-print]");
    if (print) print.addEventListener("click", () => window.print());
    const download = root.querySelector("[data-download]");
    if (download) {
      store.mediaUrl(resource.file.src).then((address) => {
        download.href = address;
        download.setAttribute("download", resource.file.name || "");
      });
    }
    return sayValue(resource.title);
  }

  function fileNote(file) {
    const kind = (String(file.name || "").match(/\.([a-z0-9]+)$/i) || ["", ""])[1].toUpperCase();
    const size = file.size ? (file.size > 1048576 ? `${(file.size / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`) : "";
    return [kind, size].filter(Boolean).join(", ");
  }

  /* --- Not found ---------------------------------------------------------- */

  function notFound(root) {
    root.innerHTML = `
      <div class="wrap page">
        <h1 tabindex="-1">${t("notFoundTitle")}</h1>
        <p class="page-lead">${t("notFoundText")}</p>
        <p><a class="button" href="#/">${t("goHome")}</a></p>
      </div>`;
    return say("notFoundTitle");
  }

  return { home, classes, subjects, topics, lesson, goToSection, notePlace, setCaptions, teachers, resourcePage, notFound };
})();
