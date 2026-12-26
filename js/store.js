/* ==========================================================================
   Client-Side Data, Media & Owner Authentication Store (Empty by Default)
   Zero predefined syllabus, lesson, or teacher content.
   - Public visitors on GitHub Pages load read-only data from published/site-data.json
   - Owner edits save locally in localStorage + IndexedDB, then export to
     published/site-data.json for GitHub Pages deployment.
   ========================================================================== */

window.IDC_STORE = (function () {
  const DATA_KEY = "idc_user_content_v1";
  const OWNER_HASH_KEY = "idc_owner_passcode_hash_v1";
  const OWNER_SESSION_KEY = "idc_owner_unlocked_session_v1";
  const DB_NAME = "idc_uploaded_media_db";
  const DB_STORE = "files";

  let publishedBundle = {
    syllabus: {},
    lessons: {},
    teacherResources: [],
    embeddedMedia: {}
  };

  const STRUCTURAL_CLASSES = [
    { id: "9", title: "Class 9", urduTitle: "جماعت نہم", level: "SSC Part I · Matriculation" },
    { id: "10", title: "Class 10", urduTitle: "جماعت دہم", level: "SSC Part II · Matriculation" },
    { id: "11", title: "Class 11", urduTitle: "جماعت گیارہویں", level: "HSSC Part I · Intermediate" },
    { id: "12", title: "Class 12", urduTitle: "جماعت بارہویں", level: "HSSC Part II · Intermediate" }
  ];

  const STRUCTURAL_SUBJECTS = [
    { id: "mathematics", name: "Mathematics", urduName: "ریاضی", icon: "math" },
    { id: "english", name: "English", urduName: "انگریزی", icon: "english" },
    { id: "islamiyat", name: "Islamiyat", urduName: "اسلامیات", icon: "islamiyat" },
    { id: "social-studies", name: "Social Studies / Pakistan Studies", urduName: "معاشرتی علوم / مطالعہ پاکستان", icon: "social" }
  ];

  function createEmptyStore() {
    return {
      syllabus: {},
      lessons: {},
      teacherResources: []
    };
  }

  async function initPublishedData() {
    if (window.location.protocol === "file:") return;
    try {
      const resp = await fetch("published/site-data.json", { cache: "no-store" });
      if (!resp.ok) return;
      const json = await resp.json();
      if (json && typeof json === "object") {
        publishedBundle = {
          syllabus: json.syllabus && typeof json.syllabus === "object" ? json.syllabus : {},
          lessons: json.lessons && typeof json.lessons === "object" ? json.lessons : {},
          teacherResources: Array.isArray(json.teacherResources) ? json.teacherResources : [],
          embeddedMedia: json.embeddedMedia && typeof json.embeddedMedia === "object" ? json.embeddedMedia : {}
        };
      }
    } catch (_) {
      // Ignore fetch failure when running offline without server
    }
  }

  function hasLocalEdits() {
    return Boolean(localStorage.getItem(DATA_KEY));
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(DATA_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          syllabus: parsed.syllabus && typeof parsed.syllabus === "object" ? parsed.syllabus : {},
          lessons: parsed.lessons && typeof parsed.lessons === "object" ? parsed.lessons : {},
          teacherResources: Array.isArray(parsed.teacherResources) ? parsed.teacherResources : []
        };
      }
    } catch (_) {}

    return {
      syllabus: publishedBundle.syllabus || {},
      lessons: publishedBundle.lessons || {},
      teacherResources: publishedBundle.teacherResources || []
    };
  }

  function ensureLocalDraft() {
    if (!hasLocalEdits()) {
      const base = loadData();
      saveData(JSON.parse(JSON.stringify(base)));
    }
  }

  function saveData(data) {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
  }

  /* ------------------------------------------------------------------------
     Owner-Only Authentication Helpers
     ------------------------------------------------------------------------ */
  async function hashPasscode(pin) {
    const input = "idc_owner_salt_v1::" + String(pin || "");
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      const encoded = new TextEncoder().encode(input);
      const digest = await window.crypto.subtle.digest("SHA-256", encoded);
      return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    let h1 = 0x811c9dc5;
    for (let i = 0; i < input.length; i++) {
      h1 ^= input.charCodeAt(i);
      h1 = Math.imul(h1, 0x01000193);
    }
    return "fnv1a_" + (h1 >>> 0).toString(16);
  }

  function hasOwnerPasscode() {
    return Boolean(localStorage.getItem(OWNER_HASH_KEY));
  }

  function isOwnerUnlocked() {
    return hasOwnerPasscode() && sessionStorage.getItem(OWNER_SESSION_KEY) === "1";
  }

  async function setOwnerPasscode(pin) {
    const clean = String(pin || "").trim();
    if (clean.length < 4) {
      throw new Error("Passcode must be at least 4 characters.");
    }
    const hashed = await hashPasscode(clean);
    localStorage.setItem(OWNER_HASH_KEY, hashed);
    sessionStorage.setItem(OWNER_SESSION_KEY, "1");
  }

  async function verifyOwnerPasscode(pin) {
    const stored = localStorage.getItem(OWNER_HASH_KEY);
    if (!stored) return false;
    const hashed = await hashPasscode(String(pin || "").trim());
    if (hashed === stored) {
      sessionStorage.setItem(OWNER_SESSION_KEY, "1");
      return true;
    }
    return false;
  }

  async function changeOwnerPasscode(oldPin, newPin) {
    const ok = await verifyOwnerPasscode(oldPin);
    if (!ok) {
      throw new Error("Current passcode is incorrect.");
    }
    await setOwnerPasscode(newPin);
  }

  function lockOwner() {
    sessionStorage.removeItem(OWNER_SESSION_KEY);
  }

  /* ------------------------------------------------------------------------
     IndexedDB Media Storage + Published Embedded Media Fallback
     ------------------------------------------------------------------------ */
  function openMediaDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB is not supported in this browser."));
        return;
      }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(DB_STORE)) {
          db.createObjectStore(DB_STORE, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function readFileAsArrayBuffer(file) {
    return new Promise((resolve, reject) => {
      if (file.arrayBuffer) {
        file.arrayBuffer().then(resolve, reject);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(file);
    });
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }

  function dataUrlToBlob(dataUrl, fallbackType) {
    const parts = String(dataUrl).split(",");
    const header = parts[0] || "";
    const b64 = parts[1] || "";
    const mimeMatch = header.match(/data:([^;]+)/);
    const mime = (mimeMatch && mimeMatch[1]) || fallbackType || "application/octet-stream";
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      arr[i] = bin.charCodeAt(i);
    }
    return new Blob([arr], { type: mime });
  }

  async function saveMediaFile(file) {
    const buffer = await readFileAsArrayBuffer(file);
    const db = await openMediaDb();
    const id = "media_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
    const record = {
      id,
      name: file.name,
      type: file.type || "application/octet-stream",
      size: file.size,
      buffer
    };
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readwrite");
      tx.objectStore(DB_STORE).put(record);
      tx.oncomplete = () => resolve({ id, name: record.name, type: record.type, size: record.size });
      tx.onerror = () => reject(tx.error);
    });
  }

  async function getMediaRecord(id) {
    if (!id) return null;
    try {
      const db = await openMediaDb();
      const rec = await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, "readonly");
        const req = tx.objectStore(DB_STORE).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
      if (rec) {
        const blob = rec.buffer
          ? new Blob([rec.buffer], { type: rec.type || "application/octet-stream" })
          : rec.blob || null;
        return { id: rec.id, name: rec.name, type: rec.type, size: rec.size, blob };
      }
    } catch (_) {}

    // Fallback to published/site-data.json embeddedMedia for GitHub Pages visitors
    const embedded = publishedBundle.embeddedMedia && publishedBundle.embeddedMedia[id];
    if (embedded && embedded.dataUrl) {
      const blob = dataUrlToBlob(embedded.dataUrl, embedded.type);
      return { id, name: embedded.name || id, type: embedded.type || blob.type, size: blob.size, blob };
    }
    return null;
  }

  async function exportGitHubPackage() {
    const data = loadData();
    const mediaIds = new Set();
    Object.values(data.lessons || {}).forEach((lesson) => {
      (lesson.visuals || []).forEach((v) => { if (v.mediaId) mediaIds.add(v.mediaId); });
      if (lesson.pslVideo && lesson.pslVideo.mediaId) mediaIds.add(lesson.pslVideo.mediaId);
      if (lesson.audio) {
        if (lesson.audio.enMediaId) mediaIds.add(lesson.audio.enMediaId);
        if (lesson.audio.urMediaId) mediaIds.add(lesson.audio.urMediaId);
      }
    });
    (data.teacherResources || []).forEach((r) => {
      if (r.mediaId) mediaIds.add(r.mediaId);
    });

    const embeddedMedia = {};
    const skippedLargeFiles = [];
    for (const mId of mediaIds) {
      const rec = await getMediaRecord(mId);
      if (!rec || !rec.blob) continue;
      if (rec.blob.size > 20 * 1024 * 1024) {
        skippedLargeFiles.push(rec.name || mId);
        continue;
      }
      const dataUrl = await blobToDataUrl(rec.blob);
      embeddedMedia[mId] = {
        name: rec.name,
        type: rec.type,
        dataUrl
      };
    }

    return {
      bundle: {
        syllabus: data.syllabus,
        lessons: data.lessons,
        teacherResources: data.teacherResources,
        embeddedMedia
      },
      skippedLargeFiles
    };
  }

  async function clearAllMedia() {
    try {
      const db = await openMediaDb();
      return new Promise((resolve) => {
        const tx = db.transaction(DB_STORE, "readwrite");
        tx.objectStore(DB_STORE).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch (_) {
      return Promise.resolve();
    }
  }

  async function clearAll() {
    localStorage.removeItem(DATA_KEY);
    publishedBundle = { syllabus: {}, lessons: {}, teacherResources: [], embeddedMedia: {} };
    await clearAllMedia();
  }

  /* ------------------------------------------------------------------------
     Syllabus, Lesson & Teacher Resource CRUD
     ------------------------------------------------------------------------ */
  function addChapter(classId, subjectId, chapterNumber, chapterTitle, urduTitle, trackNote) {
    ensureLocalDraft();
    const data = loadData();
    if (!data.syllabus[classId]) data.syllabus[classId] = {};
    if (!data.syllabus[classId][subjectId]) {
      data.syllabus[classId][subjectId] = { trackNote: trackNote || "", chapters: [] };
    } else if (trackNote) {
      data.syllabus[classId][subjectId].trackNote = trackNote;
    }

    const chId = "ch_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
    data.syllabus[classId][subjectId].chapters.push({
      id: chId,
      number: chapterNumber.trim(),
      title: chapterTitle.trim(),
      urduTitle: (urduTitle || "").trim(),
      topics: []
    });
    saveData(data);
    return chId;
  }

  function addTopic(classId, subjectId, chapterId, topicTitle, urduTitle) {
    ensureLocalDraft();
    const data = loadData();
    const subjectObj = data.syllabus[classId] && data.syllabus[classId][subjectId];
    if (!subjectObj) return null;
    const ch = subjectObj.chapters.find((c) => c.id === chapterId);
    if (!ch) return null;

    const topicId = "topic_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
    ch.topics.push({
      id: topicId,
      title: topicTitle.trim(),
      urduTitle: (urduTitle || "").trim()
    });
    saveData(data);
    return topicId;
  }

  function deleteTopic(classId, subjectId, chapterId, topicId) {
    ensureLocalDraft();
    const data = loadData();
    const subjectObj = data.syllabus[classId] && data.syllabus[classId][subjectId];
    if (!subjectObj) return;
    const ch = subjectObj.chapters.find((c) => c.id === chapterId);
    if (!ch) return;
    ch.topics = ch.topics.filter((t) => t.id !== topicId);
    delete data.lessons[topicId];
    saveData(data);
  }

  function deleteChapter(classId, subjectId, chapterId) {
    ensureLocalDraft();
    const data = loadData();
    const subjectObj = data.syllabus[classId] && data.syllabus[classId][subjectId];
    if (!subjectObj) return;
    const ch = subjectObj.chapters.find((c) => c.id === chapterId);
    if (ch) {
      ch.topics.forEach((t) => delete data.lessons[t.id]);
    }
    subjectObj.chapters = subjectObj.chapters.filter((c) => c.id !== chapterId);
    saveData(data);
  }

  function saveLesson(lessonObj) {
    ensureLocalDraft();
    const data = loadData();
    data.lessons[lessonObj.id] = lessonObj;
    saveData(data);
  }

  function addTeacherResource(resourceObj) {
    ensureLocalDraft();
    const data = loadData();
    data.teacherResources.unshift(resourceObj);
    saveData(data);
  }

  function deleteTeacherResource(id) {
    ensureLocalDraft();
    const data = loadData();
    data.teacherResources = data.teacherResources.filter((r) => r.id !== id);
    saveData(data);
  }

  function getCounts() {
    const data = loadData();
    let totalChapters = 0;
    let totalTopics = 0;
    Object.values(data.syllabus).forEach((subjMap) => {
      Object.values(subjMap).forEach((sub) => {
        const chs = sub.chapters || [];
        totalChapters += chs.length;
        chs.forEach((c) => {
          totalTopics += (c.topics || []).length;
        });
      });
    });
    return {
      chapters: totalChapters,
      topics: totalTopics,
      lessons: Object.keys(data.lessons).length,
      resources: data.teacherResources.length
    };
  }

  function getClassCounts(classId) {
    const data = loadData();
    const classMap = data.syllabus[classId] || {};
    let subjects = 0;
    let chapters = 0;
    let topics = 0;
    Object.values(classMap).forEach((sub) => {
      const chs = sub.chapters || [];
      if (chs.length > 0) subjects++;
      chapters += chs.length;
      chs.forEach((c) => {
        topics += (c.topics || []).length;
      });
    });
    return { subjects, chapters, topics };
  }

  function findTopicContext(topicId) {
    const data = loadData();
    for (const [classId, subjMap] of Object.entries(data.syllabus)) {
      for (const [subjectId, subObj] of Object.entries(subjMap)) {
        for (const ch of subObj.chapters || []) {
          const found = (ch.topics || []).find((t) => t.id === topicId);
          if (found) {
            return { classId, subjectId, chapter: ch, topic: found };
          }
        }
      }
    }
    return null;
  }

  function getBlankSchemaTemplate() {
    return {
      syllabus: {
        "9": {
          mathematics: {
            trackNote: "",
            chapters: [
              {
                id: "ch_1",
                number: "",
                title: "",
                urduTitle: "",
                topics: [
                  { id: "topic_1", title: "", urduTitle: "" }
                ]
              }
            ]
          }
        }
      },
      lessons: {
        "topic_1": {
          id: "topic_1",
          classId: "9",
          subjectId: "mathematics",
          chapterTitle: "",
          topicTitle: "",
          urduTitle: "",
          intro: "",
          urduIntro: "",
          objectives: [],
          explanationSections: [
            { heading: "", text: "", urduText: "" }
          ],
          vocabulary: [
            { term: "", urdu: "", definition: "" }
          ],
          visuals: [
            { title: "", caption: "", altText: "", mediaId: "", mediaUrl: "" }
          ],
          pslVideo: {
            mediaId: "",
            mediaUrl: "",
            captionsText: "",
            interpreterNote: ""
          },
          audio: {
            enMediaId: "",
            enMediaUrl: "",
            urMediaId: "",
            urMediaUrl: "",
            transcriptEn: "",
            transcriptUr: ""
          },
          workedExamples: [
            {
              id: "ex_1",
              title: "",
              question: "",
              steps: [
                { label: "", explanation: "", math: "" }
              ]
            }
          ],
          activities: {
            mcqs: [
              { id: "q_1", question: "", options: ["", "", "", ""], correctIndex: 0, explanation: "" }
            ],
            fillBlanks: [
              { id: "fb_1", prompt: "", answer: "", hint: "" }
            ],
            orderSteps: {
              instruction: "",
              correctOrder: []
            },
            matching: [
              { id: "m_1", left: "", right: "" }
            ]
          },
          summary: {
            rules: [
              { item: "", detail: "" }
            ],
            examTips: []
          }
        }
      },
      teacherResources: [],
      embeddedMedia: {}
    };
  }

  function importJsonBundle(parsed) {
    if (!parsed || typeof parsed !== "object") {
      throw new Error("Invalid JSON structure.");
    }
    const current = loadData();
    const next = {
      syllabus: parsed.syllabus && typeof parsed.syllabus === "object" ? parsed.syllabus : current.syllabus,
      lessons: parsed.lessons && typeof parsed.lessons === "object" ? parsed.lessons : current.lessons,
      teacherResources: Array.isArray(parsed.teacherResources) ? parsed.teacherResources : current.teacherResources
    };
    if (parsed.embeddedMedia && typeof parsed.embeddedMedia === "object") {
      publishedBundle.embeddedMedia = {
        ...publishedBundle.embeddedMedia,
        ...parsed.embeddedMedia
      };
    }
    saveData(next);
    return next;
  }

  return {
    STRUCTURAL_CLASSES,
    STRUCTURAL_SUBJECTS,
    initPublishedData,
    loadData,
    saveData,
    hasOwnerPasscode,
    isOwnerUnlocked,
    setOwnerPasscode,
    verifyOwnerPasscode,
    changeOwnerPasscode,
    lockOwner,
    saveMediaFile,
    getMediaRecord,
    exportGitHubPackage,
    clearAll,
    addChapter,
    addTopic,
    deleteTopic,
    deleteChapter,
    saveLesson,
    addTeacherResource,
    deleteTeacherResource,
    getCounts,
    getClassCounts,
    findTopicContext,
    getBlankSchemaTemplate,
    importJsonBundle
  };
})();
