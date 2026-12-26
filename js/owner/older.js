/* Brings work from the first version of this website into the new format, so nothing typed there is lost. */
window.IDC = window.IDC || {};

IDC.older = (function () {
  "use strict";

  const OLD_KEY = "idc_user_content_v1";
  const OLD_DATABASE = "idc_uploaded_media_db";
  const KINDS = { "Lesson Plan": "plan", "Interpreter Notes": "interpreter", "Printable Worksheet": "worksheet", "Teaching Methods & Activities": "method", "Visual Material": "visual" };

  const pair = (en, ur) => ({ en: en || "", ur: ur || "" });
  const subjectOf = (id) => (id === "social-studies" ? "pakistan-studies" : id);

  function find() {
    try {
      const old = JSON.parse(localStorage.getItem(OLD_KEY));
      const hasChapters = old && Object.values(old.syllabus || {}).some((subjects) => Object.values(subjects).some((subject) => (subject.chapters || []).length));
      return hasChapters || (old && (old.teacherResources || []).length) ? old : null;
    } catch (error) {
      return null;
    }
  }

  function oldFile(id) {
    return new Promise((resolve) => {
      const request = indexedDB.open(OLD_DATABASE);
      request.onerror = () => resolve(null);
      request.onsuccess = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains("files")) {
          database.close();
          resolve(null);
          return;
        }
        const read = database.transaction("files").objectStore("files").get(id);
        read.onerror = () => resolve(null);
        read.onsuccess = () => {
          database.close();
          resolve(read.result || null);
        };
      };
    });
  }

  async function bringIn(old, current) {
    const next = structuredClone(current);
    const media = old.embeddedMedia || {};

    const moveFile = async (id, address) => {
      if (id && media[id] && media[id].dataUrl) {
        const [, type, data] = media[id].dataUrl.match(/^data:([^;,]*)[^,]*,(.*)$/) || [];
        if (data) return IDC.draft.addFile(new File([Uint8Array.from(atob(data), (char) => char.charCodeAt(0))], media[id].name || id, { type }));
      }
      const stored = id ? await oldFile(id) : null;
      if (stored && (stored.buffer || stored.blob)) return IDC.draft.addFile(new File([stored.buffer || stored.blob], stored.name, { type: stored.type }));
      return /^https:\/\//.test(address || "") ? address : "";
    };

    for (const [classId, subjects] of Object.entries(old.syllabus || {})) {
      for (const [oldSubject, subject] of Object.entries(subjects)) {
        if (!(subject.chapters || []).length) continue;
        const id = `earlier-${classId}-${subjectOf(oldSubject)}`;
        next.books = next.books.filter((book) => book.id !== id);
        next.books.push({
          id, classId, subjectId: subjectOf(oldSubject), title: pair("Earlier chapters", "پہلے کے ابواب"), unitWord: "chapter",
          chapters: subject.chapters.map((chapter, index) => ({
            id: chapter.id,
            number: (String(chapter.number || "").match(/\d+/) || [String(index + 1)])[0],
            title: pair(chapter.title, chapter.urduTitle),
            topics: (chapter.topics || []).map((topic) => ({ id: topic.id, title: pair(topic.title, topic.urduTitle) })),
          })),
        });
      }
    }

    for (const [topicId, lesson] of Object.entries(old.lessons || {})) {
      const activities = lesson.activities || {};
      const psl = lesson.pslVideo || {};
      const pictures = [];
      for (const visual of lesson.visuals || []) {
        pictures.push({ src: await moveFile(visual.mediaId, visual.mediaUrl), title: pair(visual.title), caption: pair(visual.caption) });
      }

      next.lessons[topicId] = {
        intro: pair(lesson.intro, lesson.urduIntro),
        objectives: (lesson.objectives || []).map((text) => pair(text)),
        explanation: (lesson.explanationSections || []).map((part) => ({ heading: pair(part.heading), text: pair(part.text, part.urduText) })),
        words: (lesson.vocabulary || []).map((word) => ({ word: pair(word.term, word.urdu), meaning: pair(word.definition) })),
        pictures,
        videos: psl.mediaId || psl.mediaUrl
          ? [{ title: pair(), isPsl: true, src: await moveFile(psl.mediaId, ""), link: /^https:\/\//.test(psl.mediaUrl || "") ? psl.mediaUrl : "", captions: pair(psl.captionsText), reviewer: pair(psl.interpreterNote) }]
          : [],
        signs: [],
        examples: (lesson.workedExamples || []).map((example) => ({ question: pair(example.question), steps: (example.steps || []).map((step) => ({ text: pair(step.explanation || step.label), math: step.math || "" })) })),
        practice: {
          choice: (activities.mcqs || []).map((question) => ({ question: pair(question.question), options: (question.options || []).map((option) => pair(option)), answer: question.correctIndex || 0, explanation: pair(question.explanation) })),
          blanks: (activities.fillBlanks || []).map((blank) => ({ prompt: pair(/_{2,}/.test(blank.prompt) ? blank.prompt : `${blank.prompt} ____`), answers: [blank.answer], hint: pair(blank.hint) })),
          match: (activities.matching || []).map((item) => ({ left: pair(item.left), right: pair(item.right) })),
          order: { instruction: pair((activities.orderSteps || {}).instruction), steps: ((activities.orderSteps || {}).correctOrder || []).map((step) => pair(step)) },
          short: [],
        },
        summary: { points: ((lesson.summary || {}).examTips || []).map((tip) => pair(tip)), table: ((lesson.summary || {}).rules || []).map((rule) => ({ item: pair(rule.item), detail: pair(rule.detail) })) },
      };
    }

    for (const resource of old.teacherResources || []) {
      const file = resource.mediaId ? await moveFile(resource.mediaId, "") : "";
      next.resources = next.resources.filter((item) => item.id !== resource.id);
      next.resources.push({
        id: resource.id, classId: resource.classId, subjectId: subjectOf(resource.subjectId), chapterId: "", topicId: "",
        kind: KINDS[resource.category] || "plan", title: pair(resource.title), summary: pair([resource.chapter, resource.topic].filter(Boolean).join(", ")), body: pair(resource.description),
        ...(file ? { file: { src: file, name: resource.fileName, size: 0 } } : {}),
      });
    }
    return next;
  }

  return { find, bringIn };
})();
