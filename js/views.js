/* ==========================================================================
   Page Views (Pages 1 through 6)
   Visitor-facing educational platform. Zero predefined content.
   Only shows Owner edit shortcuts if the Owner session is currently unlocked.
   Full English + Urdu bilingual UI support via IDC_I18N.
   ========================================================================== */

window.IDC_VIEWS = (function () {
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function subjectIconSvg(kind) {
    const icons = {
      math: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="13" x2="10" y2="13"/><line x1="14" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="10" y2="17"/><line x1="14" y1="17" x2="16" y2="17"/></svg>`,
      english: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
      islamiyat: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`,
      social: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8"/><path d="M3.6 15h16.8"/><path d="M12 3a14 14 0 0 0 0 18"/><path d="M12 3a14 14 0 0 1 0 18"/></svg>`
    };
    return icons[kind] || icons.math;
  }

  /* ------------------------------------------------------------------------
     PAGE 1: HOMEPAGE
     ------------------------------------------------------------------------ */
  function renderHome(mainEl) {
    const store = window.IDC_STORE;
    const i18n = window.IDC_I18N;
    const totals = store.getCounts();

    mainEl.innerHTML = `
      <section class="hero" aria-labelledby="home-hero-title">
        <div class="container hero-grid">
          <div>
            <p class="hero-motto">One lesson, multiple ways to learn.</p>
            <h1 id="home-hero-title" class="hero-title">
              ${i18n.bi("Welcome to the Inclusive Digital Classroom", "انکلوسیو ڈیجیٹل کلاس روم میں خوش آمدید")}
            </h1>
            <p class="hero-desc">
              An accessible educational platform for <strong>Classes 9–12</strong> following the Lahore Board curriculum, designed to help students learn through clear explanations, visual diagrams, PSL videos with captions, audio with transcripts, worked examples, and interactive practice.
            </p>
            ${i18n.biBlock("لاہور بورڈ جماعت نہم تا بارہویں کے لیے آسان تحریر، بصری خاکوں، اشاروں کی زبان (PSL)، آڈیو اور مشقوں پر مشتمل ایک جامع تعلیمی پلیٹ فارم۔")}

            <div class="hero-cta-row" style="margin-top:22px;">
              <a href="#/classes" class="btn btn-primary btn-primary-lg">
                ${i18n.t("startLearning")}
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
              </a>
              <a href="#/teacher-corner" class="btn btn-secondary">
                ${i18n.t("navTeacher")}
              </a>
            </div>

            <div class="hero-meta-strip">
              <span class="hero-meta-item">${totals.chapters} ${i18n.bi("Chapters", "ابواب")}</span>
              <span class="hero-meta-item">${totals.topics} ${i18n.bi("Topics", "عنوانات")}</span>
              <span class="hero-meta-item">${totals.lessons} ${i18n.bi("Lessons", "اسباق")}</span>
              <span class="hero-meta-item">${totals.resources} ${i18n.bi("Teacher Resources", "تدریسی مواد")}</span>
            </div>
          </div>

          <div class="hero-visual-card">
            ${window.IDC_DIAGRAMS.renderHeroConceptDiagram()}
            <div class="hero-visual-caption">
              <span><strong>${i18n.bi("Learning Journey:", "تعلیمی سفر:")}</strong> Class → Subject → Chapter → Lesson</span>
              <a href="#/teacher-corner" style="font-weight:700; color:var(--brand-primary-ink); white-space:nowrap;">${i18n.bi("Teacher Corner →", "استاد کارنر →")}</a>
            </div>
          </div>
        </div>
      </section>

      <section class="page-section" aria-labelledby="home-classes-heading">
        <div class="container">
          <div class="section-header" style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px;">
            <div>
              <span class="eyebrow">${i18n.bi("Step 1 of Your Learning Journey", "پہلا مرحلہ")}</span>
              <h2 id="home-classes-heading" class="page-title" style="font-size:1.85rem; margin-bottom:4px;">${i18n.t("selectClass")}</h2>
              <p class="page-lead" style="font-size:1rem;">${i18n.bi("Choose a class to view available subjects and chapters.", "مضامین اور ابواب دیکھنے کے لیے اپنی جماعت منتخب کریں۔")}</p>
            </div>
            <a href="#/classes" class="btn btn-ghost">${i18n.bi("View All Classes →", "تمام جماعتیں →")}</a>
          </div>

          <div class="grid-4">
            ${store.STRUCTURAL_CLASSES.map((cls) => {
              const counts = store.getClassCounts(cls.id);
              return `
                <a href="#/subjects/${cls.id}" class="class-card">
                  <div>
                    <span class="class-number">${cls.id}</span>
                    <h3 class="class-card-title">${i18n.bi(cls.title, cls.urduTitle)}</h3>
                    <p style="margin:0 0 8px; font-size:0.84rem; font-weight:700; color:var(--brand-ochre-dark);">${cls.level}</p>
                    <p class="class-card-sub">
                      ${counts.chapters > 0
                        ? `${counts.chapters} chapters · ${counts.topics} topics`
                        : i18n.t("noSyllabus")}
                    </p>
                  </div>
                  <div class="class-card-footer">
                    <span>${counts.subjects} ${i18n.bi("Subjects", "مضامین")}</span>
                    <span>${i18n.bi("Open →", "کھولیں →")}</span>
                  </div>
                </a>
              `;
            }).join("")}
          </div>
        </div>
      </section>

      <section class="page-section" style="padding-top:8px;" aria-labelledby="home-pillars-heading">
        <div class="container">
          <div class="section-header">
            <span class="eyebrow">${i18n.bi("Accessible Lesson Architecture", "جامع سبق کا ڈھانچہ")}</span>
            <h2 id="home-pillars-heading" class="page-title" style="font-size:1.75rem;">${i18n.bi("Four Stages Inside Every Lesson", "ہر سبق کے چار مراحل")}</h2>
          </div>

          <div class="grid-4">
            <div class="pillar-card">
              <div class="pillar-icon" aria-hidden="true">1</div>
              <h3 class="pillar-title">${i18n.t("understand")}</h3>
              <p class="pillar-desc">${i18n.bi("Topic introduction, learning objectives, simple English explanation, Urdu support, and vocabulary.", "سبق کا تعارف، مقاصد، آسان وضاحت اور اہم الفاظ۔")}</p>
            </div>
            <div class="pillar-card">
              <div class="pillar-icon" aria-hidden="true">2</div>
              <h3 class="pillar-title">${i18n.t("explore")}</h3>
              <p class="pillar-desc">${i18n.bi("Visual diagrams, illustrations, captioned PSL interpreter videos, and audio with transcripts.", "بصری خاکے، اشاروں کی زبان (PSL) کی ویڈیو اور آڈیو متن۔")}</p>
            </div>
            <div class="pillar-card">
              <div class="pillar-icon" aria-hidden="true">3</div>
              <h3 class="pillar-title">${i18n.t("practise")}</h3>
              <p class="pillar-desc">${i18n.bi("Step-by-step worked examples alongside MCQs, blanks, step ordering, and matching.", "حل شدہ مثالیں اور interactive مشقی سوالات۔")}</p>
            </div>
            <div class="pillar-card">
              <div class="pillar-icon" aria-hidden="true">4</div>
              <h3 class="pillar-title">${i18n.t("revise")}</h3>
              <p class="pillar-desc">${i18n.bi("Lesson summary rules, key formulas, and exam revision points for students and parents.", "اہم نکات، فارمولے اور امتحان کی تیاری کا خلاصہ۔")}</p>
            </div>
          </div>
        </div>
      </section>

      <section class="page-section" style="padding-top:8px;">
        <div class="container">
          <div class="quick-banner">
            <div>
              <span class="badge badge-teal" style="margin-bottom:8px;">${i18n.bi("For Teachers, PSL Interpreters & Caregivers", "اساتذہ، PSL مترجمین اور والدین کے لیے")}</span>
              <h2 style="margin:0 0 6px; font-size:1.4rem;">${i18n.t("teacherTitle")}</h2>
              <p style="margin:0; color:var(--ink-secondary); max-width:60ch;">
                ${i18n.bi("Browse lesson plans, interpreter support notes, printable worksheets, and visual classroom materials organised by class and topic.", "جماعت اور موضوع کے مطابق سبق کے منصوبے، مترجم نوٹس اور ورک شیٹس حاصل کریں۔")}
              </p>
            </div>
            <a href="#/teacher-corner" class="btn btn-primary" style="flex-shrink:0;">${i18n.bi("Open Teacher Corner", "کارنر کھولیں")}</a>
          </div>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     PAGE 2: CLASS SELECTION
     ------------------------------------------------------------------------ */
  function renderClasses(mainEl) {
    const store = window.IDC_STORE;
    const i18n = window.IDC_I18N;

    mainEl.innerHTML = `
      <section class="page-section">
        <div class="container">
          <nav class="breadcrumb" aria-label="Breadcrumb">
            <a href="#/">${i18n.t("navHome")}</a> <span aria-hidden="true">›</span> <span>${i18n.t("selectClass")}</span>
          </nav>

          <div class="section-header">
            <span class="eyebrow">Lahore Board (SSC &amp; HSSC)</span>
            <h1 class="page-title">${i18n.t("selectClass")}</h1>
            <p class="page-lead">${i18n.bi("Choose your class to browse subjects, chapters, and lessons.", "اپنی جماعت منتخب کر کے مضامین اور اسباق دیکھیں۔")}</p>
          </div>

          <div class="grid-2">
            ${store.STRUCTURAL_CLASSES.map((cls) => {
              const counts = store.getClassCounts(cls.id);
              return `
                <a href="#/subjects/${cls.id}" class="class-card" style="padding:28px;">
                  <div>
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:14px;">
                      <span class="class-number" style="margin-bottom:0; width:56px; height:56px; font-size:1.5rem;">${cls.id}</span>
                      <span class="badge ${counts.chapters > 0 ? "badge-teal" : "badge-muted"}">
                        ${counts.chapters > 0 ? `${counts.chapters} Chapters · ${counts.topics} Topics` : i18n.bi("No Content Yet", "مواد موجود نہیں")}
                      </span>
                    </div>
                    <h2 class="class-card-title" style="font-size:1.55rem;">${i18n.bi(cls.title, cls.urduTitle)}</h2>
                    <p style="margin:0 0 8px; font-weight:700; color:var(--brand-ochre-dark);">${cls.level}</p>
                    <p class="class-card-sub" style="font-size:0.98rem;">
                      ${counts.chapters > 0
                        ? `Contains ${counts.subjects} subject(s) with chapters and topics.`
                        : i18n.t("noSyllabus")}
                    </p>
                  </div>
                  <div class="class-card-footer">
                    <span>Mathematics · English · Islamiyat · Social Studies</span>
                    <span>${i18n.bi("Open Subjects →", "مضامین کھولیں →")}</span>
                  </div>
                </a>
              `;
            }).join("")}
          </div>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     PAGE 3: SUBJECTS PAGE
     ------------------------------------------------------------------------ */
  function renderSubjects(mainEl, classId) {
    const store = window.IDC_STORE;
    const i18n = window.IDC_I18N;
    const data = store.loadData();
    const cls = store.STRUCTURAL_CLASSES.find((c) => c.id === classId) || store.STRUCTURAL_CLASSES[0];
    const classSyllabus = data.syllabus[cls.id] || {};

    mainEl.innerHTML = `
      <section class="page-section">
        <div class="container">
          <nav class="breadcrumb" aria-label="Breadcrumb">
            <a href="#/">${i18n.t("navHome")}</a> <span aria-hidden="true">›</span>
            <a href="#/classes">${i18n.t("navClasses")}</a> <span aria-hidden="true">›</span>
            <span>${i18n.bi(cls.title, cls.urduTitle)}</span>
          </nav>

          <div class="section-header">
            <span class="eyebrow">${cls.level}</span>
            <h1 class="page-title">${i18n.bi(cls.title, cls.urduTitle)} — ${i18n.t("selectSubject")}</h1>
            <p class="page-lead">${i18n.bi("Choose a subject to view its chapters and topics.", "ابواب اور عنوانات دیکھنے کے لیے مضمون منتخب کریں۔")}</p>
          </div>

          <div class="grid-2">
            ${store.STRUCTURAL_SUBJECTS.map((meta) => {
              const subData = classSyllabus[meta.id];
              const chapters = subData ? subData.chapters || [] : [];
              const topicCount = chapters.reduce((sum, ch) => sum + (ch.topics ? ch.topics.length : 0), 0);
              return `
                <a href="#/topics/${cls.id}/${meta.id}" class="subject-card">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px;">
                    <div class="subject-icon-box">${subjectIconSvg(meta.icon)}</div>
                    <span class="badge ${chapters.length > 0 ? "badge-teal" : "badge-muted"}">
                      ${chapters.length > 0 ? `${chapters.length} Chapters · ${topicCount} Topics` : i18n.bi("0 Chapters", "0 ابواب")}
                    </span>
                  </div>
                  <div>
                    <h2 style="margin:0 0 6px; font-size:1.35rem; font-weight:800;">
                      ${i18n.bi(meta.name, meta.urduName)}
                    </h2>
                    <p style="margin:0; color:var(--ink-secondary);">
                      ${subData && subData.trackNote ? escapeHtml(subData.trackNote) : i18n.bi("No syllabus chapters added for this subject yet.", "اس مضمون کے ابواب ابھی شامل نہیں کیے گئے۔")}
                    </p>
                  </div>
                  <div class="class-card-footer">
                    <span>${i18n.t("browseChapters")}</span>
                    <span>${i18n.bi("Select →", "منتخب کریں →")}</span>
                  </div>
                </a>
              `;
            }).join("")}
          </div>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     PAGE 4: SUBJECT TOPICS PAGE
     ------------------------------------------------------------------------ */
  function renderTopics(mainEl, classId, subjectId) {
    const store = window.IDC_STORE;
    const i18n = window.IDC_I18N;
    const isOwner = store.isOwnerUnlocked();
    const data = store.loadData();
    const cls = store.STRUCTURAL_CLASSES.find((c) => c.id === classId) || store.STRUCTURAL_CLASSES[0];
    const meta = store.STRUCTURAL_SUBJECTS.find((s) => s.id === subjectId) || store.STRUCTURAL_SUBJECTS[0];
    const subjectSyllabus = (data.syllabus[cls.id] && data.syllabus[cls.id][meta.id]) || {
      trackNote: "",
      chapters: []
    };

    mainEl.innerHTML = `
      <section class="page-section">
        <div class="container">
          <nav class="breadcrumb" aria-label="Breadcrumb">
            <a href="#/">${i18n.t("navHome")}</a> <span aria-hidden="true">›</span>
            <a href="#/classes">${i18n.t("navClasses")}</a> <span aria-hidden="true">›</span>
            <a href="#/subjects/${cls.id}">${i18n.bi(cls.title, cls.urduTitle)}</a> <span aria-hidden="true">›</span>
            <span>${i18n.bi(meta.name, meta.urduName)}</span>
          </nav>

          <div class="section-header" style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px;">
            <div>
              <span class="eyebrow">${escapeHtml(subjectSyllabus.trackNote || `${cls.title} · ${meta.name}`)}</span>
              <h1 class="page-title">${i18n.bi(cls.title, cls.urduTitle)} · ${i18n.bi(meta.name, meta.urduName)}</h1>
              <p class="page-lead">${i18n.bi("Open a chapter to view its topics, or search below.", "کسی باب کو کھولیں یا نیچے تلاش کریں۔")}</p>
            </div>
            ${isOwner ? `<a href="#/owner?tab=syllabus" class="btn btn-primary">Owner: Add Chapters / Topics</a>` : ""}
          </div>

          <div class="search-bar-wrap">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <label for="topic-search-input" class="sr-only">Search chapters or topics</label>
            <input id="topic-search-input" class="search-input" type="search" placeholder="Search chapters or topics...">
          </div>

          <div id="chapters-container" class="chapter-accordion"></div>
        </div>
      </section>
    `;

    const chaptersEl = mainEl.querySelector("#chapters-container");
    const searchInput = mainEl.querySelector("#topic-search-input");

    function renderChapterList(filterQuery) {
      const chapters = subjectSyllabus.chapters || [];
      if (chapters.length === 0) {
        chaptersEl.innerHTML = `
          <div class="empty-state-card">
            <h2 class="empty-state-title">${i18n.bi(`No Chapters Available for ${cls.title} ${meta.name} Yet`, "اس مضمون کے ابواب ابھی دستیاب نہیں ہیں")}</h2>
            <p class="empty-state-desc">
              ${i18n.bi("The syllabus content for this subject has not been published by the owner yet.", "اس مضمون کا نصاب ابھی شائع نہیں کیا گیا۔")}
            </p>
            <a href="#/subjects/${cls.id}" class="btn btn-secondary">${i18n.bi("Back to Subjects", "مضامین پر واپس جائیں")}</a>
          </div>
        `;
        return;
      }

      const q = (filterQuery || "").trim().toLowerCase();
      const filtered = chapters.map((ch) => {
        const chMatch = `${ch.number || ""} ${ch.title || ""}`.toLowerCase().includes(q);
        const matchingTopics = chMatch
          ? (ch.topics || [])
          : (ch.topics || []).filter((t) => (t.title || "").toLowerCase().includes(q));
        return { ...ch, topics: matchingTopics };
      }).filter((ch) => !q || `${ch.number || ""} ${ch.title || ""}`.toLowerCase().includes(q) || ch.topics.length > 0);

      if (filtered.length === 0) {
        chaptersEl.innerHTML = `<div class="card"><p style="margin:0; font-weight:700;">No chapters or topics matched "${escapeHtml(filterQuery)}".</p></div>`;
        return;
      }

      chaptersEl.innerHTML = filtered.map((ch, idx) => {
        const startOpen = q.length > 0 || idx === 0;
        return `
          <article class="chapter-item">
            <button type="button" class="chapter-trigger" aria-expanded="${startOpen}" data-ch-toggle="${ch.id}">
              <div>
                <span style="color:var(--brand-ochre-dark); font-size:0.86rem; display:block;">${escapeHtml(ch.number)}</span>
                <span>${escapeHtml(ch.title)}</span>
                ${ch.urduTitle ? `<span class="urdu-inline">${escapeHtml(ch.urduTitle)}</span>` : ""}
              </div>
              <div class="chapter-meta">
                <span class="badge badge-muted">${ch.topics.length} Topics</span>
                <svg class="chapter-chevron" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
              </div>
            </button>
            <div class="chapter-body" ${startOpen ? "" : "hidden"}>
              ${ch.topics.length === 0 ? `<p style="margin:0; font-size:0.9rem; color:var(--ink-muted);">No topics added to this chapter yet.</p>` : `
                <ul class="topic-list">
                  ${ch.topics.map((t) => {
                    const hasLesson = Boolean(data.lessons[t.id]);
                    return `
                      <li class="topic-row ${hasLesson ? "topic-row-ready" : ""}">
                        <div>
                          <strong>${escapeHtml(t.title)}</strong>
                          <span class="badge ${hasLesson ? "badge-teal" : "badge-muted"}" style="margin-left:8px;">
                            ${hasLesson ? i18n.bi("Lesson Ready", "سبق تیار ہے") : i18n.bi("Coming Soon", "جلد دستیاب")}
                          </span>
                          ${t.urduTitle ? `<div class="urdu-block" style="margin-top:6px;">${escapeHtml(t.urduTitle)}</div>` : ""}
                        </div>
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                          <a href="#/lesson/${encodeURIComponent(t.id)}" class="btn btn-sm btn-primary">${i18n.t("openLesson")} →</a>
                          ${isOwner ? `<a href="#/owner?tab=lesson&topic=${encodeURIComponent(t.id)}" class="btn btn-sm btn-secondary">Edit Lesson</a>` : ""}
                        </div>
                      </li>
                    `;
                  }).join("")}
                </ul>
              `}
            </div>
          </article>
        `;
      }).join("");

      chaptersEl.querySelectorAll("[data-ch-toggle]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const expanded = btn.getAttribute("aria-expanded") === "true";
          btn.setAttribute("aria-expanded", String(!expanded));
          const body = btn.nextElementSibling;
          if (body) body.hidden = expanded;
        });
      });
    }

    searchInput.addEventListener("input", () => renderChapterList(searchInput.value));
    renderChapterList("");
  }

  /* ------------------------------------------------------------------------
     PAGE 5: INDIVIDUAL LESSON PAGE
     ------------------------------------------------------------------------ */
  function renderLesson(mainEl, topicId) {
    const store = window.IDC_STORE;
    const i18n = window.IDC_I18N;
    const isOwner = store.isOwnerUnlocked();
    const data = store.loadData();
    const ctx = store.findTopicContext(topicId);
    const savedLesson = data.lessons[topicId];

    if (!ctx && !savedLesson) {
      mainEl.innerHTML = `
        <section class="page-section">
          <div class="container">
            <nav class="breadcrumb" aria-label="Breadcrumb">
              <a href="#/">${i18n.t("navHome")}</a> <span aria-hidden="true">›</span> <span>Lesson</span>
            </nav>
            <div class="empty-state-card">
              <h1 class="empty-state-title" style="font-size:1.5rem;">${i18n.bi("Lesson Not Available", "یہ سبق دستیاب نہیں ہے")}</h1>
              <p class="empty-state-desc">
                ${i18n.bi("This lesson has not been published yet.", "یہ سبق ابھی شائع نہیں کیا گیا۔")}
              </p>
              <a href="#/classes" class="btn btn-primary">${i18n.bi("Browse Classes", "جماعتیں دیکھیں")}</a>
            </div>
          </div>
        </section>
      `;
      return;
    }

    const classId = (savedLesson && savedLesson.classId) || (ctx && ctx.classId) || "9";
    const subjectId = (savedLesson && savedLesson.subjectId) || (ctx && ctx.subjectId) || "mathematics";
    const clsMeta = store.STRUCTURAL_CLASSES.find((c) => c.id === classId) || store.STRUCTURAL_CLASSES[0];
    const subMeta = store.STRUCTURAL_SUBJECTS.find((s) => s.id === subjectId) || store.STRUCTURAL_SUBJECTS[0];
    const chapterTitle = (savedLesson && savedLesson.chapterTitle) || (ctx ? `${ctx.chapter.number}: ${ctx.chapter.title}` : "Chapter");
    const topicTitle = (savedLesson && savedLesson.topicTitle) || (ctx ? ctx.topic.title : "Topic");
    const urduTitle = (savedLesson && savedLesson.urduTitle) || (ctx ? ctx.topic.urduTitle : "");

    const lesson = savedLesson || {
      id: topicId,
      intro: "",
      urduIntro: "",
      objectives: [],
      explanationSections: [],
      vocabulary: [],
      visuals: [],
      pslVideo: {},
      audio: {},
      workedExamples: [],
      activities: {},
      summary: { rules: [], examTips: [] }
    };

    mainEl.innerHTML = `
      <div class="lesson-hero">
        <div class="container">
          <nav class="breadcrumb" aria-label="Breadcrumb">
            <a href="#/">${i18n.t("navHome")}</a> <span aria-hidden="true">›</span>
            <a href="#/classes">${i18n.t("navClasses")}</a> <span aria-hidden="true">›</span>
            <a href="#/subjects/${classId}">${i18n.bi(clsMeta.title, clsMeta.urduTitle)}</a> <span aria-hidden="true">›</span>
            <a href="#/topics/${classId}/${subjectId}">${i18n.bi(subMeta.name, subMeta.urduName)}</a> <span aria-hidden="true">›</span>
            <span>${escapeHtml(topicTitle)}</span>
          </nav>

          <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center; margin-bottom:10px;">
            <span class="badge badge-teal">${i18n.bi(clsMeta.title, clsMeta.urduTitle)} · ${i18n.bi(subMeta.name, subMeta.urduName)}</span>
            <span class="badge badge-ochre">${escapeHtml(chapterTitle)}</span>
          </div>

          <h1 class="page-title">${escapeHtml(topicTitle)}</h1>
          ${urduTitle ? `<div class="urdu-block" style="margin-bottom:12px;">${escapeHtml(urduTitle)}</div>` : ""}
          ${lesson.intro ? `<p class="page-lead">${escapeHtml(lesson.intro)}</p>` : `<p class="page-lead" style="color:var(--ink-muted);">${i18n.bi("No introduction added yet.", "ابھی تعارف شامل نہیں کیا گیا۔")}</p>`}
          ${lesson.urduIntro ? `<div class="urdu-block">${escapeHtml(lesson.urduIntro)}</div>` : ""}

          <div class="lesson-journey-pills" aria-label="Lesson learning stages">
            <span class="journey-pill">${i18n.t("understand")}</span>
            <span class="journey-pill">${i18n.t("explore")}</span>
            <span class="journey-pill">${i18n.t("practise")}</span>
            <span class="journey-pill">${i18n.t("revise")}</span>
            ${isOwner ? `<a href="#/owner?tab=lesson&topic=${encodeURIComponent(topicId)}" class="btn btn-sm btn-secondary no-print" style="margin-left:auto;">Owner: Edit Lesson</a>` : ""}
          </div>
        </div>
      </div>

      <div class="container lesson-layout">
        <aside class="lesson-subnav no-print" aria-label="Lesson Sections">
          <h2 class="lesson-subnav-title">${i18n.bi("Inside This Lesson", "اس سبق کے حصے")}</h2>
          <ul class="lesson-subnav-list">
            <li><a class="lesson-subnav-link" href="#sec-A"><span class="lesson-letter">A</span> ${i18n.bi("Introduction", "تعارف")}</a></li>
            <li><a class="lesson-subnav-link" href="#sec-B"><span class="lesson-letter">B</span> ${i18n.bi("Objectives", "مقاصد")}</a></li>
            <li><a class="lesson-subnav-link" href="#sec-C"><span class="lesson-letter">C</span> ${i18n.bi("Explanation", "وضاحت")}</a></li>
            <li><a class="lesson-subnav-link" href="#sec-D"><span class="lesson-letter">D</span> ${i18n.bi("Visuals", "بصری خاکے")}</a></li>
            <li><a class="lesson-subnav-link" href="#sec-E"><span class="lesson-letter">E</span> ${i18n.bi("Video & PSL", "ویڈیو اور PSL")}</a></li>
            <li><a class="lesson-subnav-link" href="#sec-F"><span class="lesson-letter">F</span> ${i18n.bi("Audio", "آڈیو")}</a></li>
            <li><a class="lesson-subnav-link" href="#sec-G"><span class="lesson-letter">G</span> ${i18n.bi("Examples", "مثالیں")}</a></li>
            <li><a class="lesson-subnav-link" href="#sec-H"><span class="lesson-letter">H</span> ${i18n.bi("Practice", "مشق")}</a></li>
            <li><a class="lesson-subnav-link" href="#sec-I"><span class="lesson-letter">I</span> ${i18n.bi("Summary", "خلاصہ")}</a></li>
          </ul>
        </aside>

        <div class="lesson-sections">
          <!-- A -->
          <section id="sec-A" class="lesson-section-card">
            <div class="lesson-sec-header">
              <span class="sec-tag">A</span>
              <h2 class="sec-title">${i18n.t("secA")}</h2>
            </div>
            <p style="margin:0;">
              <strong>${escapeHtml(topicTitle)}</strong> · ${clsMeta.title} ${subMeta.name} (${escapeHtml(chapterTitle)}).
            </p>
            ${lesson.intro ? `<p style="margin:10px 0 0;">${escapeHtml(lesson.intro)}</p>` : ""}
            ${lesson.urduIntro ? `<div class="urdu-block">${escapeHtml(lesson.urduIntro)}</div>` : ""}
          </section>

          <!-- B -->
          <section id="sec-B" class="lesson-section-card">
            <div class="lesson-sec-header">
              <span class="sec-tag">B</span>
              <h2 class="sec-title">${i18n.t("secB")}</h2>
            </div>
            ${lesson.objectives && lesson.objectives.length ? `
              <ul class="objectives-list">
                ${lesson.objectives.map((o) => `<li>${escapeHtml(o)}</li>`).join("")}
              </ul>
            ` : `<p style="margin:0; color:var(--ink-muted);">${i18n.bi("No learning objectives added yet.", "تدریسی مقاصد ابھی شامل نہیں کیے گئے۔")}</p>`}
          </section>

          <!-- C -->
          <section id="sec-C" class="lesson-section-card">
            <div class="lesson-sec-header">
              <span class="sec-tag">C</span>
              <h2 class="sec-title">${i18n.t("secC")}</h2>
            </div>
            ${lesson.explanationSections && lesson.explanationSections.length ? lesson.explanationSections.map((sec) => `
              <div style="margin-bottom:18px;">
                ${sec.heading ? `<h3 style="margin:0 0 6px; font-size:1.08rem; color:var(--brand-primary-ink);">${escapeHtml(sec.heading)}</h3>` : ""}
                <p style="margin:0;">${escapeHtml(sec.text)}</p>
                ${sec.urduText ? `<div class="urdu-block">${escapeHtml(sec.urduText)}</div>` : ""}
              </div>
            `).join("") : `<p style="margin:0; color:var(--ink-muted);">${i18n.bi("No written explanation sections added yet.", "تحریری وضاحت ابھی شامل نہیں کی گئی۔")}</p>`}

            ${lesson.vocabulary && lesson.vocabulary.length ? `
              <h3 style="margin:22px 0 8px; font-size:1.05rem;">${i18n.bi("Key Vocabulary", "اہم الفاظ")}</h3>
              <div class="vocab-grid">
                ${lesson.vocabulary.map((v) => `
                  <div class="vocab-item">
                    <div class="vocab-term">${escapeHtml(v.term)} ${v.urdu ? `<span class="urdu-inline">${escapeHtml(v.urdu)}</span>` : ""}</div>
                    <div style="font-size:0.92rem; color:var(--ink-secondary);">${escapeHtml(v.definition)}</div>
                  </div>
                `).join("")}
              </div>
            ` : ""}
          </section>

          <!-- D -->
          <section id="sec-D" class="lesson-section-card">
            <div class="lesson-sec-header">
              <span class="sec-tag">D</span>
              <h2 class="sec-title">${i18n.t("secD")}</h2>
            </div>
            <div id="uploaded-visuals-slot"></div>
          </section>

          <!-- E -->
          <section id="sec-E" class="lesson-section-card">
            <div class="lesson-sec-header">
              <span class="sec-tag">E</span>
              <h2 class="sec-title">${i18n.t("secE")}</h2>
            </div>
            <div id="psl-player-slot"></div>
          </section>

          <!-- F -->
          <section id="sec-F" class="lesson-section-card">
            <div class="lesson-sec-header">
              <span class="sec-tag">F</span>
              <h2 class="sec-title">${i18n.t("secF")}</h2>
            </div>
            <div id="audio-player-slot"></div>
          </section>

          <!-- G -->
          <section id="sec-G" class="lesson-section-card">
            <div class="lesson-sec-header">
              <span class="sec-tag">G</span>
              <h2 class="sec-title">${i18n.t("secG")}</h2>
            </div>
            <div id="worked-examples-slot"></div>
          </section>

          <!-- H -->
          <section id="sec-H" class="lesson-section-card">
            <div class="lesson-sec-header">
              <span class="sec-tag">H</span>
              <h2 class="sec-title">${i18n.t("secH")}</h2>
            </div>
            <div id="practice-suite-slot"></div>
          </section>

          <!-- I -->
          <section id="sec-I" class="lesson-section-card">
            <div class="lesson-sec-header">
              <span class="sec-tag">I</span>
              <h2 class="sec-title">${i18n.t("secI")}</h2>
            </div>
            ${(lesson.summary && ((lesson.summary.rules && lesson.summary.rules.length) || (lesson.summary.examTips && lesson.summary.examTips.length))) ? `
              ${lesson.summary.rules && lesson.summary.rules.length ? `
                <table class="summary-table">
                  <thead>
                    <tr><th>${i18n.bi("Rule / Key Point", "اہم نکتہ")}</th><th>${i18n.bi("Detail / Formula", "تفصیل / فارمولا")}</th></tr>
                  </thead>
                  <tbody>
                    ${lesson.summary.rules.map((r) => `
                      <tr>
                        <td><strong>${escapeHtml(r.item)}</strong></td>
                        <td>${escapeHtml(r.detail)}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              ` : ""}
              ${lesson.summary.examTips && lesson.summary.examTips.length ? `
                <div style="margin-top:16px; background:var(--bg-surface-tinted); padding:14px; border-radius:8px; border-left:4px solid var(--brand-primary);">
                  <h3 style="margin:0 0 8px; font-size:1rem;">${i18n.bi("Key Revision Points", "دہرائی کے اہم نکات")}</h3>
                  <ul style="margin:0; padding-left:20px;">
                    ${lesson.summary.examTips.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}
                  </ul>
                </div>
              ` : ""}
              <div style="margin-top:16px;" class="no-print">
                <button type="button" class="btn btn-sm btn-secondary" id="print-summary-btn">${i18n.bi("Print Lesson Summary", "خلاصہ پرنٹ کریں")}</button>
              </div>
            ` : `<p style="margin:0; color:var(--ink-muted);">${i18n.bi("No lesson summary added yet.", "سبق کا خلاصہ ابھی شامل نہیں کیا گیا۔")}</p>`}
          </section>
        </div>
      </div>
    `;

    window.IDC_DIAGRAMS.renderUploadedVisuals(mainEl.querySelector("#uploaded-visuals-slot"), lesson.visuals || [], topicId);
    window.IDC_PLAYERS.renderUploadedPSLPlayer(mainEl.querySelector("#psl-player-slot"), lesson.pslVideo || {}, topicId);
    window.IDC_PLAYERS.renderUploadedAudioPlayer(mainEl.querySelector("#audio-player-slot"), lesson.audio || {}, topicId);
    window.IDC_ACTIVITIES.initWorkedExamples(mainEl.querySelector("#worked-examples-slot"), lesson.workedExamples || [], topicId);
    window.IDC_ACTIVITIES.initPracticeSuite(mainEl.querySelector("#practice-suite-slot"), lesson.activities || {}, topicId);

    const printBtn = mainEl.querySelector("#print-summary-btn");
    if (printBtn) printBtn.addEventListener("click", () => window.print());

    mainEl.querySelectorAll(".lesson-subnav-link").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const targetEl = document.getElementById(link.getAttribute("href").slice(1));
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: "smooth" });
          mainEl.querySelectorAll(".lesson-subnav-link").forEach((l) => l.classList.remove("is-active"));
          link.classList.add("is-active");
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     PAGE 6: TEACHER & INTERPRETER CORNER
     ------------------------------------------------------------------------ */
  function renderTeacherCorner(mainEl) {
    const store = window.IDC_STORE;
    const i18n = window.IDC_I18N;
    const isOwner = store.isOwnerUnlocked();
    const data = store.loadData();
    const resources = data.teacherResources || [];
    let filterClass = "all";
    let filterSubject = "all";
    let filterCategory = "all";

    async function downloadAttachedFile(res) {
      if (res.mediaId) {
        const rec = await store.getMediaRecord(res.mediaId);
        if (rec && rec.blob) {
          const url = URL.createObjectURL(rec.blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = rec.name || res.fileName || "resource";
          a.click();
          URL.revokeObjectURL(url);
          return;
        }
      }
      const text = `${res.title}\nClass ${res.classId} | ${res.subjectId}\n${res.chapter} > ${res.topic}\n\n${res.description || ""}`;
      const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${res.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    }

    function renderList() {
      const listEl = mainEl.querySelector("#teacher-resources-grid");
      if (resources.length === 0) {
        listEl.innerHTML = `
          <div class="empty-state-card" style="grid-column: 1 / -1;">
            <h2 class="empty-state-title">${i18n.t("noResources")}</h2>
            <p class="empty-state-desc">
              ${i18n.bi("Lesson plans, PSL interpreter notes, printable worksheets, and classroom visuals will appear here once published by the website owner.", "ویب سائٹ کے مالک کی جانب سے شائع کرنے کے بعد اسباق کے منصوبے، مترجم نوٹس اور ورک شیٹس یہاں نظر آئیں گی۔")}
            </p>
          </div>
        `;
        return;
      }

      const filtered = resources.filter((r) => {
        if (filterClass !== "all" && r.classId !== filterClass) return false;
        if (filterSubject !== "all" && r.subjectId !== filterSubject) return false;
        if (filterCategory !== "all" && r.category !== filterCategory) return false;
        return true;
      });

      if (!filtered.length) {
        listEl.innerHTML = `<div class="card" style="grid-column: 1 / -1;"><p style="margin:0;">No resources match these filters.</p></div>`;
        return;
      }

      listEl.innerHTML = filtered.map((res) => {
        const subMeta = store.STRUCTURAL_SUBJECTS.find((s) => s.id === res.subjectId);
        const subLabel = subMeta ? subMeta.name : res.subjectId;
        return `
          <article class="resource-card">
            <div>
              <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
                <span class="badge badge-teal">Class ${res.classId} · ${subLabel}</span>
                <span class="badge badge-ochre">${escapeHtml(res.category)}</span>
                <span class="badge badge-muted">${escapeHtml(res.audience)}</span>
              </div>
              <div style="font-size:0.84rem; color:var(--ink-muted); font-weight:700; margin-bottom:4px;">
                ${escapeHtml(res.chapter || "General")}${res.topic ? ` › ${escapeHtml(res.topic)}` : ""}
              </div>
              <h2 style="margin:0 0 8px; font-size:1.22rem;">${escapeHtml(res.title)}</h2>
              ${res.description ? `<p style="margin:0; color:var(--ink-secondary); white-space:pre-wrap;">${escapeHtml(res.description)}</p>` : ""}
              ${res.fileName ? `<p style="margin:10px 0 0; font-size:0.86rem; font-weight:700; color:var(--brand-primary-ink);">Attached file: ${escapeHtml(res.fileName)}</p>` : ""}
            </div>

            <div style="display:flex; flex-wrap:wrap; gap:10px; padding-top:12px; border-top:1px solid var(--border-subtle);" class="no-print">
              <button type="button" class="btn btn-sm btn-primary" data-dl-res="${res.id}">${res.mediaId ? "Download File" : "Download Notes (.txt)"}</button>
              <button type="button" class="btn btn-sm btn-secondary" data-print-res="1">Print</button>
            </div>
          </article>
        `;
      }).join("");

      listEl.querySelectorAll("[data-dl-res]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = resources.find((r) => r.id === btn.getAttribute("data-dl-res"));
          if (item) downloadAttachedFile(item);
        });
      });

      listEl.querySelectorAll("[data-print-res]").forEach((btn) => {
        btn.addEventListener("click", () => window.print());
      });
    }

    mainEl.innerHTML = `
      <section class="page-section">
        <div class="container">
          <nav class="breadcrumb" aria-label="Breadcrumb">
            <a href="#/">${i18n.t("navHome")}</a> <span aria-hidden="true">›</span> <span>${i18n.t("teacherTitle")}</span>
          </nav>

          <div class="section-header" style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px;">
            <div>
              <span class="eyebrow">${i18n.bi("Educator & PSL Interpreter Library", "اساتذہ اور PSL مترجمین کی لائبریری")}</span>
              <h1 class="page-title">${i18n.t("teacherTitle")}</h1>
              <p class="page-lead">
                ${i18n.bi("Lesson plans, interpreter support notes, printable worksheets, and visual materials organised by class, subject, chapter, and topic.", "جماعت، مضمون اور موضوع کے مطابق ترتیب شدہ سبق کے منصوبے، مترجم نوٹس اور ورک شیٹس۔")}
              </p>
            </div>
            ${isOwner ? `<a href="#/owner?tab=resources" class="btn btn-primary">Owner: Add Resource</a>` : ""}
          </div>

          <div class="filter-bar no-print" role="region" aria-label="Filter Teaching Resources">
            <div class="field-group">
              <label class="field-label" for="tc-class">${i18n.bi("Class", "جماعت")}</label>
              <select id="tc-class" class="field-select">
                <option value="all">All Classes (9–12)</option>
                <option value="9">Class 9</option>
                <option value="10">Class 10</option>
                <option value="11">Class 11</option>
                <option value="12">Class 12</option>
              </select>
            </div>
            <div class="field-group">
              <label class="field-label" for="tc-subject">${i18n.bi("Subject", "مضمون")}</label>
              <select id="tc-subject" class="field-select">
                <option value="all">All Subjects</option>
                <option value="mathematics">Mathematics</option>
                <option value="english">English</option>
                <option value="islamiyat">Islamiyat</option>
                <option value="social-studies">Social Studies / Pak Studies</option>
              </select>
            </div>
            <div class="field-group">
              <label class="field-label" for="tc-cat">${i18n.bi("Resource Type", "مواد کی قسم")}</label>
              <select id="tc-cat" class="field-select">
                <option value="all">All Materials</option>
                <option value="Lesson Plan">Lesson Plans</option>
                <option value="Interpreter Notes">PSL Interpreter Notes</option>
                <option value="Printable Worksheet">Printable Worksheets</option>
                <option value="Teaching Methods & Activities">Teaching Methods &amp; Activities</option>
                <option value="Visual Material">Visual Material / Diagram</option>
              </select>
            </div>
            <div class="field-group" style="justify-content:flex-end;">
              <button type="button" class="btn btn-secondary" id="tc-reset-btn" style="margin-top:auto;">${i18n.bi("Reset Filters", "فلٹر صاف کریں")}</button>
            </div>
          </div>

          <div id="teacher-resources-grid" class="grid-2"></div>
        </div>
      </section>
    `;

    mainEl.querySelector("#tc-class").addEventListener("change", (e) => { filterClass = e.target.value; renderList(); });
    mainEl.querySelector("#tc-subject").addEventListener("change", (e) => { filterSubject = e.target.value; renderList(); });
    mainEl.querySelector("#tc-cat").addEventListener("change", (e) => { filterCategory = e.target.value; renderList(); });
    mainEl.querySelector("#tc-reset-btn").addEventListener("click", () => {
      filterClass = "all"; filterSubject = "all"; filterCategory = "all";
      mainEl.querySelector("#tc-class").value = "all";
      mainEl.querySelector("#tc-subject").value = "all";
      mainEl.querySelector("#tc-cat").value = "all";
      renderList();
    });

    renderList();
  }

  return {
    renderHome,
    renderClasses,
    renderSubjects,
    renderTopics,
    renderLesson,
    renderTeacherCorner
  };
})();
