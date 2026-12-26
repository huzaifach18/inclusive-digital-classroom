/* ==========================================================================
   Owner-Only Content Management Portal (#/owner)
   Protected by an Owner Passcode so visitors/students cannot upload or alter
   syllabus, lesson, or Teacher Corner data.
   ========================================================================== */

window.IDC_MANAGE = (function () {
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderManage(mainEl, queryParams) {
    const store = window.IDC_STORE;
    let activeTab = queryParams.get("tab") || "syllabus";
    let preselectTopicId = queryParams.get("topic") || "";
    let statusBanner = "";

    function showStatus(msg, isError) {
      statusBanner = `<div class="feedback-banner ${isError ? "feedback-error" : "feedback-success"}" role="status" style="margin-bottom:18px;">${escapeHtml(msg)}</div>`;
    }

    function renderAuthGate() {
      const hasPasscode = store.hasOwnerPasscode();
      mainEl.innerHTML = `
        <section class="page-section">
          <div class="container" style="max-width:600px;">
            <nav class="breadcrumb" aria-label="Breadcrumb">
              <a href="#/">Home</a> <span aria-hidden="true">›</span> <span>Owner Portal</span>
            </nav>

            <div class="card">
              <span class="badge badge-ochre" style="margin-bottom:10px;">Owner-Only Access</span>
              <h1 class="page-title" style="font-size:1.65rem;">
                ${hasPasscode ? "Owner Sign In" : "Set Up Your Owner Passcode"}
              </h1>
              <p style="color:var(--ink-secondary); margin-top:0;">
                ${hasPasscode
                  ? "Uploading, editing, and deleting syllabus, lessons, media, and Teacher Corner materials is restricted to the website owner."
                  : "Create an owner passcode to protect your upload studio so visitors and students cannot modify website content."}
              </p>

              ${statusBanner}

              ${!hasPasscode ? `
                <div class="field-group" style="margin-bottom:12px;">
                  <label class="field-label" for="owner-new-pin">Create Owner Passcode (at least 4 characters)</label>
                  <input id="owner-new-pin" class="field-input" type="password" autocomplete="new-password" placeholder="Enter passcode">
                </div>
                <div class="field-group" style="margin-bottom:16px;">
                  <label class="field-label" for="owner-confirm-pin">Confirm Passcode</label>
                  <input id="owner-confirm-pin" class="field-input" type="password" autocomplete="new-password" placeholder="Re-enter passcode">
                </div>
                <button type="button" class="btn btn-primary" id="owner-setup-btn">Create Passcode &amp; Unlock Portal</button>
              ` : `
                <div class="field-group" style="margin-bottom:16px;">
                  <label class="field-label" for="owner-login-pin">Owner Passcode</label>
                  <input id="owner-login-pin" class="field-input" type="password" autocomplete="current-password" placeholder="Enter owner passcode">
                </div>
                <div style="display:flex; gap:10px; flex-wrap:wrap;">
                  <button type="button" class="btn btn-primary" id="owner-login-btn">Unlock Owner Portal</button>
                  <a href="#/" class="btn btn-secondary">Back to Website</a>
                </div>
              `}

              <p style="margin:18px 0 0; font-size:0.84rem; color:var(--ink-muted); border-top:1px solid var(--border-subtle); padding-top:12px;">
                Note: This site runs locally in the browser without a remote server. Passcode lock protects access on this browser session; when hosting online for students, export your data package and deploy read-only files.
              </p>
            </div>
          </div>
        </section>
      `;

      const setupBtn = mainEl.querySelector("#owner-setup-btn");
      if (setupBtn) {
        setupBtn.addEventListener("click", async () => {
          const p1 = mainEl.querySelector("#owner-new-pin").value;
          const p2 = mainEl.querySelector("#owner-confirm-pin").value;
          if (p1.trim().length < 4) {
            showStatus("Passcode must be at least 4 characters.", true);
            renderAuthGate();
            return;
          }
          if (p1 !== p2) {
            showStatus("Passcodes do not match.", true);
            renderAuthGate();
            return;
          }
          await store.setOwnerPasscode(p1);
          statusBanner = "";
          render();
        });
      }

      const loginBtn = mainEl.querySelector("#owner-login-btn");
      const loginInput = mainEl.querySelector("#owner-login-pin");
      if (loginBtn && loginInput) {
        const tryLogin = async () => {
          const ok = await store.verifyOwnerPasscode(loginInput.value);
          if (!ok) {
            showStatus("Incorrect owner passcode. Access denied.", true);
            renderAuthGate();
            return;
          }
          statusBanner = "";
          render();
        };
        loginBtn.addEventListener("click", tryLogin);
        loginInput.addEventListener("keydown", (e) => {
          if (e.key === "Enter") tryLogin();
        });
      }
    }

    function render() {
      if (!store.isOwnerUnlocked()) {
        renderAuthGate();
        return;
      }

      const counts = store.getCounts();
      mainEl.innerHTML = `
        <section class="page-section">
          <div class="container">
            <nav class="breadcrumb" aria-label="Breadcrumb">
              <a href="#/">Home</a> <span aria-hidden="true">›</span> <span>Owner Portal</span>
            </nav>

            <div class="section-header" style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:14px;">
              <div>
                <span class="eyebrow">Owner-Only Content Management Studio</span>
                <h1 class="page-title">Upload Syllabus, Lessons &amp; Resources</h1>
                <p class="page-lead">
                  Add chapters, topics, multi-modal lessons (text, visuals, PSL videos, captions, audio, worked steps, activities), and Teacher Corner files.
                </p>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                <span class="badge badge-teal">${counts.chapters} Chapters</span>
                <span class="badge badge-ochre">${counts.topics} Topics</span>
                <span class="badge badge-indigo">${counts.lessons} Lessons</span>
                <span class="badge badge-muted">${counts.resources} Teacher Files</span>
                <button type="button" class="btn btn-sm btn-secondary" id="owner-lock-btn">Lock Owner Portal</button>
              </div>
            </div>

            ${statusBanner}

            <div class="activity-tabs" role="tablist" aria-label="Upload Sections">
              <button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "syllabus"}" data-mtab="syllabus">1. Syllabus (Chapters &amp; Topics)</button>
              <button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "lesson"}" data-mtab="lesson">2. Lesson Builder &amp; Media</button>
              <button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "resources"}" data-mtab="resources">3. Teacher &amp; Interpreter Files</button>
              <button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "import"}" data-mtab="import">4. JSON Package &amp; Security</button>
            </div>

            <div id="manage-tab-body"></div>
          </div>
        </section>
      `;

      mainEl.querySelector("#owner-lock-btn").addEventListener("click", () => {
        store.lockOwner();
        showStatus("Owner Portal locked.");
        render();
      });

      mainEl.querySelectorAll("[data-mtab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeTab = btn.getAttribute("data-mtab");
          statusBanner = "";
          render();
        });
      });

      const bodyEl = mainEl.querySelector("#manage-tab-body");
      if (activeTab === "syllabus") renderSyllabusTab(bodyEl);
      else if (activeTab === "lesson") renderLessonTab(bodyEl);
      else if (activeTab === "resources") renderResourcesTab(bodyEl);
      else renderImportTab(bodyEl);
    }

    function renderSyllabusTab(container) {
      const data = store.loadData();
      let selClass = "9";
      let selSubject = "mathematics";

      function draw() {
        const subObj = (data.syllabus[selClass] && data.syllabus[selClass][selSubject]) || { trackNote: "", chapters: [] };
        const chapters = subObj.chapters || [];

        container.innerHTML = `
          <div class="grid-2" style="align-items:start;">
            <div class="card">
              <h2 style="margin:0 0 14px; font-size:1.2rem;">Add Chapter to Syllabus</h2>
              <div class="form-grid-2">
                <div class="field-group">
                  <label class="field-label" for="sy-class">Class</label>
                  <select id="sy-class" class="field-select">
                    ${store.STRUCTURAL_CLASSES.map((c) => `<option value="${c.id}" ${selClass === c.id ? "selected" : ""}>${c.title}</option>`).join("")}
                  </select>
                </div>
                <div class="field-group">
                  <label class="field-label" for="sy-subject">Subject</label>
                  <select id="sy-subject" class="field-select">
                    ${store.STRUCTURAL_SUBJECTS.map((s) => `<option value="${s.id}" ${selSubject === s.id ? "selected" : ""}>${s.name}</option>`).join("")}
                  </select>
                </div>
              </div>

              <div class="field-group" style="margin-top:12px;">
                <label class="field-label" for="sy-track">Syllabus / Textbook Note (Optional)</label>
                <input id="sy-track" class="field-input" type="text" value="${escapeHtml(subObj.trackNote || "")}" placeholder="e.g., Lahore Board / PCTB Syllabus">
              </div>

              <div class="form-grid-2" style="margin-top:12px;">
                <div class="field-group">
                  <label class="field-label" for="sy-ch-num">Chapter Number / Label</label>
                  <input id="sy-ch-num" class="field-input" type="text" placeholder="e.g., Chapter 2">
                </div>
                <div class="field-group">
                  <label class="field-label" for="sy-ch-title">Chapter Title *</label>
                  <input id="sy-ch-title" class="field-input" type="text" placeholder="Enter chapter name">
                </div>
              </div>

              <div class="field-group" style="margin-top:12px;">
                <label class="field-label" for="sy-ch-urdu">Chapter Urdu Title (Optional)</label>
                <input id="sy-ch-urdu" class="field-input" type="text" dir="rtl" placeholder="اختیاری اردو عنوان">
              </div>

              <button type="button" class="btn btn-primary" id="sy-add-ch-btn" style="margin-top:16px;">Add Chapter</button>

              <hr style="border:none; border-top:1px solid var(--border-subtle); margin:22px 0;">

              <h3 style="margin:0 0 12px; font-size:1.1rem;">Add Topic Inside a Chapter</h3>
              ${chapters.length === 0 ? `<p style="color:var(--ink-muted); font-size:0.92rem;">Add a chapter above first before adding topics.</p>` : `
                <div class="field-group">
                  <label class="field-label" for="sy-target-ch">Select Chapter</label>
                  <select id="sy-target-ch" class="field-select">
                    ${chapters.map((c) => `<option value="${c.id}">${escapeHtml(c.number ? c.number + ": " : "")}${escapeHtml(c.title)}</option>`).join("")}
                  </select>
                </div>
                <div class="field-group" style="margin-top:10px;">
                  <label class="field-label" for="sy-topic-title">Topic Title *</label>
                  <input id="sy-topic-title" class="field-input" type="text" placeholder="e.g., 2.3 Inheritance">
                </div>
                <div class="field-group" style="margin-top:10px;">
                  <label class="field-label" for="sy-topic-urdu">Topic Urdu Title (Optional)</label>
                  <input id="sy-topic-urdu" class="field-input" type="text" dir="rtl" placeholder="اختیاری اردو عنوان">
                </div>
                <button type="button" class="btn btn-ochre" id="sy-add-topic-btn" style="margin-top:14px;">Add Topic</button>
              `}
            </div>

            <div class="card">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:14px;">
                <h2 style="margin:0; font-size:1.2rem;">Uploaded Syllabus: Class ${selClass} · ${store.STRUCTURAL_SUBJECTS.find((s) => s.id === selSubject).name}</h2>
                <a href="#/topics/${selClass}/${selSubject}" class="btn btn-sm btn-ghost">View Student Page →</a>
              </div>

              ${chapters.length === 0 ? `
                <div class="empty-state-card" style="padding:24px;">
                  <p style="margin:0; font-weight:700;">No chapters uploaded for this class and subject yet.</p>
                </div>
              ` : chapters.map((ch) => `
                <div class="chapter-item" style="margin-bottom:12px;">
                  <div style="padding:14px 16px; display:flex; justify-content:space-between; align-items:center; gap:10px; background:var(--bg-page); flex-wrap:wrap;">
                    <div>
                      <span style="font-size:0.8rem; font-weight:800; color:var(--brand-ochre-dark);">${escapeHtml(ch.number)}</span>
                      <div style="font-weight:800;">${escapeHtml(ch.title)}</div>
                    </div>
                    <button type="button" class="btn btn-sm btn-ghost" data-del-ch="${ch.id}" style="color:var(--status-error);">Delete Chapter</button>
                  </div>
                  <div style="padding:10px 16px 14px;">
                    ${(ch.topics || []).length === 0 ? `<p style="margin:0; font-size:0.88rem; color:var(--ink-muted);">No topics in this chapter yet.</p>` : `
                      <ul class="topic-list">
                        ${ch.topics.map((t) => {
                          const hasLesson = Boolean(data.lessons[t.id]);
                          return `
                            <li class="topic-row">
                              <div>
                                <strong>${escapeHtml(t.title)}</strong>
                                <span class="badge ${hasLesson ? "badge-teal" : "badge-muted"}" style="margin-left:8px;">
                                  ${hasLesson ? "Lesson Ready" : "No Lesson Yet"}
                                </span>
                              </div>
                              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                                <button type="button" class="btn btn-sm btn-secondary" data-edit-lesson="${t.id}">Edit Lesson</button>
                                <button type="button" class="btn btn-sm btn-ghost" data-del-topic="${ch.id}:${t.id}" style="color:var(--status-error);">Remove</button>
                              </div>
                            </li>
                          `;
                        }).join("")}
                      </ul>
                    `}
                  </div>
                </div>
              `).join("")}
            </div>
          </div>
        `;

        container.querySelector("#sy-class").addEventListener("change", (e) => { selClass = e.target.value; draw(); });
        container.querySelector("#sy-subject").addEventListener("change", (e) => { selSubject = e.target.value; draw(); });

        container.querySelector("#sy-add-ch-btn").addEventListener("click", () => {
          const num = container.querySelector("#sy-ch-num").value;
          const title = container.querySelector("#sy-ch-title").value;
          const urdu = container.querySelector("#sy-ch-urdu").value;
          const track = container.querySelector("#sy-track").value;
          if (!title.trim()) {
            showStatus("Please enter a chapter title before adding.", true);
            render();
            return;
          }
          store.addChapter(selClass, selSubject, num || "Chapter", title, urdu, track);
          showStatus(`Chapter "${title.trim()}" added to Class ${selClass}.`);
          render();
        });

        const addTopicBtn = container.querySelector("#sy-add-topic-btn");
        if (addTopicBtn) {
          addTopicBtn.addEventListener("click", () => {
            const chId = container.querySelector("#sy-target-ch").value;
            const title = container.querySelector("#sy-topic-title").value;
            const urdu = container.querySelector("#sy-topic-urdu").value;
            if (!title.trim()) {
              showStatus("Please enter a topic title.", true);
              render();
              return;
            }
            store.addTopic(selClass, selSubject, chId, title, urdu);
            showStatus(`Topic "${title.trim()}" added.`);
            render();
          });
        }

        container.querySelectorAll("[data-del-ch]").forEach((btn) => {
          btn.addEventListener("click", () => {
            store.deleteChapter(selClass, selSubject, btn.getAttribute("data-del-ch"));
            showStatus("Chapter removed.");
            render();
          });
        });

        container.querySelectorAll("[data-del-topic]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const [chId, tId] = btn.getAttribute("data-del-topic").split(":");
            store.deleteTopic(selClass, selSubject, chId, tId);
            showStatus("Topic removed.");
            render();
          });
        });

        container.querySelectorAll("[data-edit-lesson]").forEach((btn) => {
          btn.addEventListener("click", () => {
            preselectTopicId = btn.getAttribute("data-edit-lesson");
            activeTab = "lesson";
            statusBanner = "";
            render();
          });
        });
      }

      draw();
    }

    function renderLessonTab(container) {
      const data = store.loadData();
      const allTopics = [];
      Object.entries(data.syllabus).forEach(([cId, subjMap]) => {
        Object.entries(subjMap).forEach(([sId, subObj]) => {
          (subObj.chapters || []).forEach((ch) => {
            (ch.topics || []).forEach((t) => {
              allTopics.push({
                id: t.id,
                classId: cId,
                subjectId: sId,
                chapterTitle: `${ch.number ? ch.number + ": " : ""}${ch.title}`,
                topicTitle: t.title,
                urduTitle: t.urduTitle || ""
              });
            });
          });
        });
      });

      if (allTopics.length === 0) {
        container.innerHTML = `
          <div class="empty-state-card">
            <h2 class="empty-state-title">No Topics Available Yet</h2>
            <p class="empty-state-desc">Add at least one chapter and topic in <strong>1. Syllabus</strong> before uploading lesson content and media.</p>
            <button type="button" class="btn btn-primary" id="go-syllabus-btn">Go to Syllabus Builder</button>
          </div>
        `;
        container.querySelector("#go-syllabus-btn").addEventListener("click", () => {
          activeTab = "syllabus";
          render();
        });
        return;
      }

      let selectedTopicId = preselectTopicId && allTopics.some((t) => t.id === preselectTopicId)
        ? preselectTopicId
        : allTopics[0].id;

      function loadDraft(tId) {
        const meta = allTopics.find((t) => t.id === tId);
        const existing = data.lessons[tId];
        if (existing) {
          return JSON.parse(JSON.stringify(existing));
        }
        return {
          id: meta.id,
          classId: meta.classId,
          subjectId: meta.subjectId,
          chapterTitle: meta.chapterTitle,
          topicTitle: meta.topicTitle,
          urduTitle: meta.urduTitle,
          intro: "",
          urduIntro: "",
          objectives: [],
          explanationSections: [],
          vocabulary: [],
          visuals: [],
          pslVideo: { mediaId: "", captionsText: "", interpreterNote: "" },
          audio: { enMediaId: "", urMediaId: "", transcriptEn: "", transcriptUr: "" },
          workedExamples: [],
          activities: { mcqs: [], fillBlanks: [], orderSteps: { instruction: "", correctOrder: [] }, matching: [] },
          summary: { rules: [], examTips: [] }
        };
      }

      let draft = loadDraft(selectedTopicId);

      function drawEditor() {
        container.innerHTML = `
          <div class="card">
            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px; padding-bottom:16px; border-bottom:1px solid var(--border-subtle); margin-bottom:20px;">
              <div class="field-group" style="min-width:0; flex:1 1 260px;">
                <label class="field-label" for="lb-topic-select">Select Topic to Build or Upload Lesson</label>
                <select id="lb-topic-select" class="field-select">
                  ${allTopics.map((t) => `<option value="${t.id}" ${t.id === selectedTopicId ? "selected" : ""}>Class ${t.classId} · ${t.subjectId} · ${escapeHtml(t.topicTitle)}</option>`).join("")}
                </select>
              </div>
              <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
                <a href="#/lesson/${encodeURIComponent(selectedTopicId)}" class="btn btn-sm btn-secondary">Preview Student Lesson →</a>
                <button type="button" class="btn btn-primary" id="lb-save-top">Save Lesson</button>
              </div>
            </div>

            <!-- A & B -->
            <h3 style="margin:0 0 10px;">A &amp; B. Introduction &amp; Learning Objectives</h3>
            <div class="form-grid-2">
              <div class="field-group">
                <label class="field-label" for="lb-intro">Topic Introduction (English)</label>
                <textarea id="lb-intro" class="field-textarea" placeholder="Write a short introduction...">${escapeHtml(draft.intro)}</textarea>
              </div>
              <div class="field-group">
                <label class="field-label" for="lb-urdu-intro">Topic Introduction (Urdu - Optional)</label>
                <textarea id="lb-urdu-intro" class="field-textarea" dir="rtl" placeholder="اردو تعارف (اختیاری)">${escapeHtml(draft.urduIntro)}</textarea>
              </div>
            </div>
            <div class="field-group" style="margin-top:12px;">
              <label class="field-label" for="lb-objectives">Learning Objectives (one per line)</label>
              <textarea id="lb-objectives" class="field-textarea" placeholder="Enter each objective on a new line...">${escapeHtml((draft.objectives || []).join("\n"))}</textarea>
            </div>

            <hr style="border:none; border-top:1px solid var(--border-subtle); margin:24px 0;">

            <!-- C -->
            <h3 style="margin:0 0 10px;">C. Simple Written Explanation &amp; Key Vocabulary</h3>
            <div id="lb-expl-list">
              ${(draft.explanationSections || []).map((sec, idx) => `
                <div class="mcq-card">
                  <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
                    <strong>Paragraph Section ${idx + 1}</strong>
                    <button type="button" class="btn btn-sm btn-ghost" data-rm-expl="${idx}" style="color:var(--status-error);">Remove</button>
                  </div>
                  <input class="field-input" style="width:100%; margin-bottom:8px;" data-expl-h="${idx}" value="${escapeHtml(sec.heading)}" placeholder="Subheading">
                  <textarea class="field-textarea" data-expl-t="${idx}" placeholder="Simple English explanation...">${escapeHtml(sec.text)}</textarea>
                  <textarea class="field-textarea" style="margin-top:8px;" dir="rtl" data-expl-u="${idx}" placeholder="Urdu support (optional)...">${escapeHtml(sec.urduText || "")}</textarea>
                </div>
              `).join("")}
            </div>
            <button type="button" class="btn btn-sm btn-secondary" id="lb-add-expl">+ Add Explanation Section</button>

            <div class="field-group" style="margin-top:16px;">
              <label class="field-label" for="lb-vocab">Vocabulary (one per line as: Term | Urdu | Definition)</label>
              <textarea id="lb-vocab" class="field-textarea" placeholder="Term | اردو | Definition">${escapeHtml((draft.vocabulary || []).map((v) => `${v.term} | ${v.urdu || ""} | ${v.definition}`).join("\n"))}</textarea>
            </div>

            <hr style="border:none; border-top:1px solid var(--border-subtle); margin:24px 0;">

            <!-- D -->
            <h3 style="margin:0 0 10px;">D. Visual Explanations (Upload Diagrams, Maps, Charts)</h3>
            <div id="lb-visuals-list">
              ${(draft.visuals || []).map((v, idx) => `
                <div class="order-item">
                  <div>
                    <strong>${escapeHtml(v.title || `Diagram ${idx + 1}`)}</strong>
                    <div style="font-size:0.84rem; color:var(--ink-muted);">${v.mediaId ? "Image attached" : "No image"} · Alt: ${escapeHtml(v.altText || "None")}</div>
                  </div>
                  <button type="button" class="btn btn-sm btn-ghost" data-rm-vis="${idx}" style="color:var(--status-error);">Remove</button>
                </div>
              `).join("")}
            </div>
            <div class="media-preview-box">
              <div class="form-grid-2">
                <div class="field-group">
                  <label class="field-label" for="lb-vis-title">Visual Title</label>
                  <input id="lb-vis-title" class="field-input" type="text" placeholder="e.g., Diagram 1">
                </div>
                <div class="field-group">
                  <label class="field-label" for="lb-vis-alt">Accessibility Alt-Text (for Screen Readers)</label>
                  <input id="lb-vis-alt" class="field-input" type="text" placeholder="Describe what the diagram shows">
                </div>
              </div>
              <div class="form-grid-2" style="margin-top:10px;">
                <div class="field-group">
                  <label class="field-label" for="lb-vis-caption">Caption</label>
                  <input id="lb-vis-caption" class="field-input" type="text" placeholder="Short explanation under image">
                </div>
                <div class="field-group">
                  <label class="field-label" for="lb-vis-file">Upload Image File (.png, .jpg, .svg, .webp)</label>
                  <input id="lb-vis-file" class="field-input" type="file" accept="image/*">
                </div>
              </div>
              <div class="field-group" style="margin-top:10px;">
                <label class="field-label" for="lb-vis-url">Or Image Path / URL (Optional, e.g., published/media/diagram.png)</label>
                <input id="lb-vis-url" class="field-input" type="text" placeholder="https://... or published/media/...">
              </div>
              <button type="button" class="btn btn-sm btn-secondary" id="lb-add-vis-btn" style="margin-top:10px;">Attach Visual Diagram</button>
            </div>

            <hr style="border:none; border-top:1px solid var(--border-subtle); margin:24px 0;">

            <!-- E -->
            <h3 style="margin:0 0 10px;">E. Video &amp; PSL Interpreter Explanation</h3>
            <div class="form-grid-2">
              <div class="field-group">
                <label class="field-label" for="lb-psl-file">Upload PSL Video (.mp4, .webm)</label>
                <input id="lb-psl-file" class="field-input" type="file" accept="video/*">
                <span style="font-size:0.82rem; color:var(--ink-muted);">${draft.pslVideo && draft.pslVideo.mediaId ? "Video attached." : "No file uploaded."}</span>
              </div>
              <div class="field-group">
                <label class="field-label" for="lb-psl-url">Or YouTube / Video URL (Best for large PSL videos on GitHub Pages)</label>
                <input id="lb-psl-url" class="field-input" type="text" value="${escapeHtml((draft.pslVideo && draft.pslVideo.mediaUrl) || "")}" placeholder="https://www.youtube.com/watch?v=... or published/media/psl.mp4">
              </div>
            </div>
            <div class="field-group" style="margin-top:10px;">
              <label class="field-label" for="lb-psl-note">PSL Interpreter / Verification Note</label>
              <input id="lb-psl-note" class="field-input" type="text" value="${escapeHtml((draft.pslVideo && draft.pslVideo.interpreterNote) || "")}" placeholder="e.g., Reviewed by PSL interpreter">
            </div>
            <div class="field-group" style="margin-top:10px;">
              <label class="field-label" for="lb-psl-captions">Captions / Subtitles (Paste WebVTT or plain text script)</label>
              <textarea id="lb-psl-captions" class="field-textarea" placeholder="Paste WEBVTT subtitles or plain caption text...">${escapeHtml((draft.pslVideo && draft.pslVideo.captionsText) || "")}</textarea>
            </div>

            <hr style="border:none; border-top:1px solid var(--border-subtle); margin:24px 0;">

            <!-- F -->
            <h3 style="margin:0 0 10px;">F. Audio Explanations &amp; Written Transcripts</h3>
            <div class="form-grid-2">
              <div class="field-group">
                <label class="field-label" for="lb-aud-en">Upload English Audio (.mp3, .wav, .m4a, .ogg)</label>
                <input id="lb-aud-en" class="field-input" type="file" accept="audio/*">
                <span style="font-size:0.82rem; color:var(--ink-muted);">${draft.audio && draft.audio.enMediaId ? "English audio attached." : "No file uploaded."}</span>
              </div>
              <div class="field-group">
                <label class="field-label" for="lb-aud-ur">Upload Urdu Audio (.mp3, .wav, .m4a, .ogg)</label>
                <input id="lb-aud-ur" class="field-input" type="file" accept="audio/*">
                <span style="font-size:0.82rem; color:var(--ink-muted);">${draft.audio && draft.audio.urMediaId ? "Urdu audio attached." : "No file uploaded."}</span>
              </div>
            </div>
            <div class="form-grid-2" style="margin-top:10px;">
              <div class="field-group">
                <label class="field-label" for="lb-tr-en">English Written Transcript</label>
                <textarea id="lb-tr-en" class="field-textarea">${escapeHtml((draft.audio && draft.audio.transcriptEn) || "")}</textarea>
              </div>
              <div class="field-group">
                <label class="field-label" for="lb-tr-ur">Urdu Written Transcript</label>
                <textarea id="lb-tr-ur" class="field-textarea" dir="rtl">${escapeHtml((draft.audio && draft.audio.transcriptUr) || "")}</textarea>
              </div>
            </div>

            <hr style="border:none; border-top:1px solid var(--border-subtle); margin:24px 0;">

            <!-- G -->
            <h3 style="margin:0 0 10px;">G. Worked Examples (Step-by-Step)</h3>
            <div id="lb-ex-list">
              ${(draft.workedExamples || []).map((ex, idx) => `
                <div class="order-item">
                  <div>
                    <strong>${escapeHtml(ex.title || `Example ${idx + 1}`)}</strong>: ${escapeHtml(ex.question)}
                    <div style="font-size:0.82rem; color:var(--ink-muted);">${(ex.steps || []).length} steps</div>
                  </div>
                  <button type="button" class="btn btn-sm btn-ghost" data-rm-ex="${idx}" style="color:var(--status-error);">Remove</button>
                </div>
              `).join("")}
            </div>
            <div class="media-preview-box">
              <div class="form-grid-2">
                <div class="field-group">
                  <label class="field-label" for="lb-ex-title">Example Title</label>
                  <input id="lb-ex-title" class="field-input" type="text" placeholder="e.g., Worked Example 1">
                </div>
                <div class="field-group">
                  <label class="field-label" for="lb-ex-q">Question Statement</label>
                  <input id="lb-ex-q" class="field-input" type="text" placeholder="Write the problem statement">
                </div>
              </div>
              <div class="field-group" style="margin-top:10px;">
                <label class="field-label" for="lb-ex-steps">Steps (one per line as: Step Label | Explanation | Formula/Calculation)</label>
                <textarea id="lb-ex-steps" class="field-textarea" placeholder="Step 1 | Explanation | Calculation"></textarea>
              </div>
              <button type="button" class="btn btn-sm btn-secondary" id="lb-add-ex-btn" style="margin-top:10px;">Add Worked Example</button>
            </div>

            <hr style="border:none; border-top:1px solid var(--border-subtle); margin:24px 0;">

            <!-- H -->
            <h3 style="margin:0 0 10px;">H. Practice Activities</h3>
            ${(draft.activities.mcqs || []).map((q, idx) => `
              <div class="order-item">
                <div><strong>MCQ ${idx + 1}:</strong> ${escapeHtml(q.question)}</div>
                <button type="button" class="btn btn-sm btn-ghost" data-rm-mcq="${idx}" style="color:var(--status-error);">Remove</button>
              </div>
            `).join("")}
            ${(draft.activities.fillBlanks || []).map((fb, idx) => `
              <div class="order-item">
                <div><strong>Blank ${idx + 1}:</strong> ${escapeHtml(fb.prompt)} (${escapeHtml(fb.answer)})</div>
                <button type="button" class="btn btn-sm btn-ghost" data-rm-fb="${idx}" style="color:var(--status-error);">Remove</button>
              </div>
            `).join("")}

            <div class="grid-2" style="margin-top:12px;">
              <div class="media-preview-box" style="margin-top:0;">
                <strong style="display:block; margin-bottom:8px;">Add Multiple Choice Question</strong>
                <input id="lb-mcq-q" class="field-input" style="width:100%; margin-bottom:6px;" placeholder="Question text">
                <input id="lb-mcq-opts" class="field-input" style="width:100%; margin-bottom:6px;" placeholder="Options separated by | (e.g., A | B | C | D)">
                <div class="form-grid-2">
                  <input id="lb-mcq-ans" class="field-input" type="number" min="1" max="6" value="1" placeholder="Correct # (1-4)">
                  <input id="lb-mcq-exp" class="field-input" placeholder="Feedback explanation">
                </div>
                <button type="button" class="btn btn-sm btn-secondary" id="lb-add-mcq" style="margin-top:8px;">+ Add MCQ</button>
              </div>

              <div class="media-preview-box" style="margin-top:0;">
                <strong style="display:block; margin-bottom:8px;">Add Fill-in-the-Blank</strong>
                <input id="lb-fb-p" class="field-input" style="width:100%; margin-bottom:6px;" placeholder="Prompt (use ______ for blank)">
                <div class="form-grid-2">
                  <input id="lb-fb-a" class="field-input" placeholder="Exact answer">
                  <input id="lb-fb-h" class="field-input" placeholder="Hint (optional)">
                </div>
                <button type="button" class="btn btn-sm btn-secondary" id="lb-add-fb" style="margin-top:8px;">+ Add Blank</button>
              </div>

              <div class="media-preview-box" style="margin-top:0;">
                <strong style="display:block; margin-bottom:8px;">Order the Steps Activity</strong>
                <input id="lb-ord-inst" class="field-input" style="width:100%; margin-bottom:6px;" value="${escapeHtml(draft.activities.orderSteps.instruction || "")}" placeholder="Instruction">
                <textarea id="lb-ord-steps" class="field-textarea" placeholder="Correct steps in order (1 per line)">${escapeHtml((draft.activities.orderSteps.correctOrder || []).join("\n"))}</textarea>
              </div>

              <div class="media-preview-box" style="margin-top:0;">
                <strong style="display:block; margin-bottom:8px;">Matching Pairs (1 per line: Left | Right)</strong>
                <textarea id="lb-match-lines" class="field-textarea" placeholder="Term A | Meaning A">${escapeHtml((draft.activities.matching || []).map((m) => `${m.left} | ${m.right}`).join("\n"))}</textarea>
              </div>
            </div>

            <hr style="border:none; border-top:1px solid var(--border-subtle); margin:24px 0;">

            <!-- I -->
            <h3 style="margin:0 0 10px;">I. Lesson Summary &amp; Revision Notes</h3>
            <div class="form-grid-2">
              <div class="field-group">
                <label class="field-label" for="lb-sum-rules">Key Rules / Formulas (1 per line: Rule | Detail)</label>
                <textarea id="lb-sum-rules" class="field-textarea">${escapeHtml((draft.summary.rules || []).map((r) => `${r.item} | ${r.detail}`).join("\n"))}</textarea>
              </div>
              <div class="field-group">
                <label class="field-label" for="lb-sum-tips">Revision &amp; Exam Tips (1 per line)</label>
                <textarea id="lb-sum-tips" class="field-textarea">${escapeHtml((draft.summary.examTips || []).join("\n"))}</textarea>
              </div>
            </div>

            <div style="margin-top:22px; display:flex; gap:12px; flex-wrap:wrap;">
              <button type="button" class="btn btn-primary btn-primary-lg" id="lb-save-bottom">Save Lesson Content</button>
              <a href="#/lesson/${encodeURIComponent(selectedTopicId)}" class="btn btn-secondary">Open Lesson Page →</a>
            </div>
          </div>
        `;

        function syncDraftFieldsFromInputs() {
          draft.intro = container.querySelector("#lb-intro").value;
          draft.urduIntro = container.querySelector("#lb-urdu-intro").value;
          draft.objectives = container.querySelector("#lb-objectives").value.split("\n").map((s) => s.trim()).filter(Boolean);

          draft.explanationSections = (draft.explanationSections || []).map((sec, idx) => ({
            heading: container.querySelector(`[data-expl-h="${idx}"]`).value,
            text: container.querySelector(`[data-expl-t="${idx}"]`).value,
            urduText: container.querySelector(`[data-expl-u="${idx}"]`).value
          }));

          draft.vocabulary = container.querySelector("#lb-vocab").value.split("\n").map((line) => {
            const parts = line.split("|").map((p) => p.trim());
            if (!parts[0]) return null;
            return { term: parts[0], urdu: parts[1] || "", definition: parts[2] || "" };
          }).filter(Boolean);

          draft.pslVideo.mediaUrl = container.querySelector("#lb-psl-url").value.trim();
          draft.pslVideo.interpreterNote = container.querySelector("#lb-psl-note").value;
          draft.pslVideo.captionsText = container.querySelector("#lb-psl-captions").value;
          draft.audio.transcriptEn = container.querySelector("#lb-tr-en").value;
          draft.audio.transcriptUr = container.querySelector("#lb-tr-ur").value;

          draft.activities.orderSteps = {
            instruction: container.querySelector("#lb-ord-inst").value,
            correctOrder: container.querySelector("#lb-ord-steps").value.split("\n").map((s) => s.trim()).filter(Boolean)
          };

          draft.activities.matching = container.querySelector("#lb-match-lines").value.split("\n").map((line, i) => {
            const parts = line.split("|").map((p) => p.trim());
            if (!parts[0] || !parts[1]) return null;
            return { id: `m_${i}`, left: parts[0], right: parts[1] };
          }).filter(Boolean);

          draft.summary = {
            rules: container.querySelector("#lb-sum-rules").value.split("\n").map((line) => {
              const parts = line.split("|").map((p) => p.trim());
              if (!parts[0]) return null;
              return { item: parts[0], detail: parts[1] || "" };
            }).filter(Boolean),
            examTips: container.querySelector("#lb-sum-tips").value.split("\n").map((s) => s.trim()).filter(Boolean)
          };
        }

        container.querySelector("#lb-topic-select").addEventListener("change", (e) => {
          selectedTopicId = e.target.value;
          draft = loadDraft(selectedTopicId);
          drawEditor();
        });

        container.querySelector("#lb-add-expl").addEventListener("click", () => {
          syncDraftFieldsFromInputs();
          draft.explanationSections.push({ heading: "", text: "", urduText: "" });
          drawEditor();
        });

        container.querySelectorAll("[data-rm-expl]").forEach((btn) => {
          btn.addEventListener("click", () => {
            syncDraftFieldsFromInputs();
            draft.explanationSections.splice(Number(btn.getAttribute("data-rm-expl")), 1);
            drawEditor();
          });
        });

        container.querySelectorAll("[data-rm-vis]").forEach((btn) => {
          btn.addEventListener("click", () => {
            syncDraftFieldsFromInputs();
            draft.visuals.splice(Number(btn.getAttribute("data-rm-vis")), 1);
            drawEditor();
          });
        });

        container.querySelector("#lb-add-vis-btn").addEventListener("click", async () => {
          syncDraftFieldsFromInputs();
          const title = container.querySelector("#lb-vis-title").value.trim();
          const altText = container.querySelector("#lb-vis-alt").value.trim();
          const caption = container.querySelector("#lb-vis-caption").value.trim();
          const mediaUrl = container.querySelector("#lb-vis-url").value.trim();
          const fileInput = container.querySelector("#lb-vis-file");
          const file = fileInput.files && fileInput.files[0];
          if (!file && !title && !mediaUrl) {
            showStatus("Please select an image file, enter a URL, or enter a visual title.", true);
            render();
            return;
          }
          let mediaId = "";
          if (file) {
            const saved = await store.saveMediaFile(file);
            mediaId = saved.id;
          }
          draft.visuals.push({ title: title || (file ? file.name : "Visual"), altText, caption, mediaId, mediaUrl });
          store.saveLesson(draft);
          drawEditor();
        });

        container.querySelector("#lb-psl-file").addEventListener("change", async (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          syncDraftFieldsFromInputs();
          const saved = await store.saveMediaFile(file);
          draft.pslVideo.mediaId = saved.id;
          store.saveLesson(draft);
          drawEditor();
        });

        container.querySelector("#lb-aud-en").addEventListener("change", async (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          syncDraftFieldsFromInputs();
          const saved = await store.saveMediaFile(file);
          draft.audio.enMediaId = saved.id;
          store.saveLesson(draft);
          drawEditor();
        });

        container.querySelector("#lb-aud-ur").addEventListener("change", async (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          syncDraftFieldsFromInputs();
          const saved = await store.saveMediaFile(file);
          draft.audio.urMediaId = saved.id;
          store.saveLesson(draft);
          drawEditor();
        });

        container.querySelector("#lb-add-ex-btn").addEventListener("click", () => {
          syncDraftFieldsFromInputs();
          const title = container.querySelector("#lb-ex-title").value.trim();
          const question = container.querySelector("#lb-ex-q").value.trim();
          const stepLines = container.querySelector("#lb-ex-steps").value.split("\n").map((l) => l.trim()).filter(Boolean);
          if (!question) return;
          const steps = stepLines.map((line, i) => {
            const p = line.split("|").map((x) => x.trim());
            return { label: p[0] || `Step ${i + 1}`, explanation: p[1] || "", math: p[2] || "" };
          });
          draft.workedExamples.push({ id: "ex_" + Date.now(), title: title || "Worked Example", question, steps });
          drawEditor();
        });

        container.querySelectorAll("[data-rm-ex]").forEach((btn) => {
          btn.addEventListener("click", () => {
            syncDraftFieldsFromInputs();
            draft.workedExamples.splice(Number(btn.getAttribute("data-rm-ex")), 1);
            drawEditor();
          });
        });

        container.querySelectorAll("[data-rm-mcq]").forEach((btn) => {
          btn.addEventListener("click", () => {
            syncDraftFieldsFromInputs();
            draft.activities.mcqs.splice(Number(btn.getAttribute("data-rm-mcq")), 1);
            drawEditor();
          });
        });

        container.querySelectorAll("[data-rm-fb]").forEach((btn) => {
          btn.addEventListener("click", () => {
            syncDraftFieldsFromInputs();
            draft.activities.fillBlanks.splice(Number(btn.getAttribute("data-rm-fb")), 1);
            drawEditor();
          });
        });

        container.querySelector("#lb-add-mcq").addEventListener("click", () => {
          syncDraftFieldsFromInputs();
          const q = container.querySelector("#lb-mcq-q").value.trim();
          const opts = container.querySelector("#lb-mcq-opts").value.split("|").map((x) => x.trim()).filter(Boolean);
          const ansNum = parseInt(container.querySelector("#lb-mcq-ans").value, 10) || 1;
          const exp = container.querySelector("#lb-mcq-exp").value.trim();
          if (!q || opts.length < 2) return;
          draft.activities.mcqs.push({
            id: "q_" + Date.now(),
            question: q,
            options: opts,
            correctIndex: Math.max(0, Math.min(opts.length - 1, ansNum - 1)),
            explanation: exp
          });
          drawEditor();
        });

        container.querySelector("#lb-add-fb").addEventListener("click", () => {
          syncDraftFieldsFromInputs();
          const prompt = container.querySelector("#lb-fb-p").value.trim();
          const answer = container.querySelector("#lb-fb-a").value.trim();
          const hint = container.querySelector("#lb-fb-h").value.trim();
          if (!prompt || !answer) return;
          draft.activities.fillBlanks.push({ id: "fb_" + Date.now(), prompt, answer, hint });
          drawEditor();
        });

        function handleSave() {
          syncDraftFieldsFromInputs();
          store.saveLesson(draft);
          preselectTopicId = selectedTopicId;
          showStatus(`Lesson "${draft.topicTitle}" saved!`);
          render();
        }

        container.querySelector("#lb-save-top").addEventListener("click", handleSave);
        container.querySelector("#lb-save-bottom").addEventListener("click", handleSave);
      }

      drawEditor();
    }

    function renderResourcesTab(container) {
      const data = store.loadData();
      container.innerHTML = `
        <div class="grid-2" style="align-items:start;">
          <div class="card">
            <h2 style="margin:0 0 14px; font-size:1.2rem;">Upload Teaching / Interpreter Resource</h2>
            <div class="form-grid-2">
              <div class="field-group">
                <label class="field-label" for="tr-class">Class</label>
                <select id="tr-class" class="field-select">
                  ${store.STRUCTURAL_CLASSES.map((c) => `<option value="${c.id}">${c.title}</option>`).join("")}
                </select>
              </div>
              <div class="field-group">
                <label class="field-label" for="tr-subject">Subject</label>
                <select id="tr-subject" class="field-select">
                  ${store.STRUCTURAL_SUBJECTS.map((s) => `<option value="${s.id}">${s.name}</option>`).join("")}
                </select>
              </div>
            </div>

            <div class="form-grid-2" style="margin-top:10px;">
              <div class="field-group">
                <label class="field-label" for="tr-chapter">Chapter</label>
                <input id="tr-chapter" class="field-input" type="text" placeholder="e.g., Chapter 2">
              </div>
              <div class="field-group">
                <label class="field-label" for="tr-topic">Topic</label>
                <input id="tr-topic" class="field-input" type="text" placeholder="e.g., 2.3 Inheritance">
              </div>
            </div>

            <div class="form-grid-2" style="margin-top:10px;">
              <div class="field-group">
                <label class="field-label" for="tr-cat">Resource Type</label>
                <select id="tr-cat" class="field-select">
                  <option value="Lesson Plan">Lesson Plan</option>
                  <option value="Interpreter Notes">PSL Interpreter Notes</option>
                  <option value="Printable Worksheet">Printable Worksheet</option>
                  <option value="Teaching Methods & Activities">Teaching Methods &amp; Activities</option>
                  <option value="Visual Material">Visual Material / Diagram</option>
                </select>
              </div>
              <div class="field-group">
                <label class="field-label" for="tr-aud">Audience</label>
                <input id="tr-aud" class="field-input" type="text" placeholder="e.g., Teachers & PSL Interpreters">
              </div>
            </div>

            <div class="field-group" style="margin-top:10px;">
              <label class="field-label" for="tr-title">Resource Title *</label>
              <input id="tr-title" class="field-input" type="text" placeholder="Enter resource title">
            </div>

            <div class="field-group" style="margin-top:10px;">
              <label class="field-label" for="tr-desc">Description / Notes</label>
              <textarea id="tr-desc" class="field-textarea" placeholder="Summary, interpreter guidance, or classroom instructions..."></textarea>
            </div>

            <div class="field-group" style="margin-top:10px;">
              <label class="field-label" for="tr-file">Attach Downloadable File (PDF, DOCX, Image, TXT — Optional)</label>
              <input id="tr-file" class="field-input" type="file">
            </div>

            <button type="button" class="btn btn-primary" id="tr-upload-btn" style="margin-top:16px;">Upload Resource</button>
          </div>

          <div class="card">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
              <h2 style="margin:0; font-size:1.2rem;">Uploaded Resources (${data.teacherResources.length})</h2>
              <a href="#/teacher-corner" class="btn btn-sm btn-ghost">Open Teacher Corner →</a>
            </div>
            ${data.teacherResources.length === 0 ? `
              <div class="empty-state-card" style="padding:24px;">
                <p style="margin:0; font-weight:700;">No teacher or interpreter files uploaded yet.</p>
              </div>
            ` : data.teacherResources.map((r) => `
              <div class="order-item">
                <div>
                  <strong>${escapeHtml(r.title)}</strong>
                  <div style="font-size:0.84rem; color:var(--ink-muted);">Class ${r.classId} · ${r.category}${r.fileName ? ` · File: ${escapeHtml(r.fileName)}` : ""}</div>
                </div>
                <button type="button" class="btn btn-sm btn-ghost" data-rm-res="${r.id}" style="color:var(--status-error);">Delete</button>
              </div>
            `).join("")}
          </div>
        </div>
      `;

      container.querySelector("#tr-upload-btn").addEventListener("click", async () => {
        const title = container.querySelector("#tr-title").value.trim();
        if (!title) {
          showStatus("Please enter a resource title.", true);
          render();
          return;
        }
        const fileEl = container.querySelector("#tr-file");
        const file = fileEl.files && fileEl.files[0];
        let mediaId = "";
        let fileName = "";
        if (file) {
          const saved = await store.saveMediaFile(file);
          mediaId = saved.id;
          fileName = saved.name;
        }

        store.addTeacherResource({
          id: "res_" + Date.now(),
          classId: container.querySelector("#tr-class").value,
          subjectId: container.querySelector("#tr-subject").value,
          chapter: container.querySelector("#tr-chapter").value.trim(),
          topic: container.querySelector("#tr-topic").value.trim(),
          category: container.querySelector("#tr-cat").value,
          audience: container.querySelector("#tr-aud").value.trim() || "Teachers & Interpreters",
          title,
          description: container.querySelector("#tr-desc").value.trim(),
          mediaId,
          fileName
        });

        showStatus(`Resource "${title}" uploaded to Teacher & Interpreter Corner.`);
        render();
      });

      container.querySelectorAll("[data-rm-res]").forEach((btn) => {
        btn.addEventListener("click", () => {
          store.deleteTeacherResource(btn.getAttribute("data-rm-res"));
          showStatus("Resource deleted.");
          render();
        });
      });
    }

    function renderImportTab(container) {
      container.innerHTML = `
        <div class="grid-2">
          <div class="card">
            <h2 style="margin:0 0 10px; font-size:1.2rem;">Publish to GitHub Pages (Free Hosting)</h2>
            <p style="margin:0 0 12px; color:var(--ink-secondary);">
              Export everything you uploaded (syllabus, lessons, images, audio, and Teacher Corner files) into one <code>site-data.json</code> file, replace <code>published/site-data.json</code> in your repository, and push to GitHub.
            </p>
            <div style="display:flex; flex-wrap:wrap; gap:10px; margin-bottom:16px;">
              <button type="button" class="btn btn-primary" id="export-json-btn">Export site-data.json for GitHub Pages</button>
              <button type="button" class="btn btn-secondary" id="dl-template-btn">Download Blank Template</button>
            </div>
            <div id="export-status-note" style="font-size:0.88rem; color:var(--ink-secondary); margin-bottom:16px;"></div>

            <div class="upload-dropzone">
              <label for="json-upload-input" style="display:block; font-weight:700; margin-bottom:10px;">Import Existing site-data.json</label>
              <input id="json-upload-input" class="field-input" type="file" accept=".json,application/json">
            </div>
          </div>

          <div class="card">
            <h2 style="margin:0 0 10px; font-size:1.2rem;">Owner Security &amp; Reset</h2>
            <div class="field-group" style="margin-bottom:8px;">
              <label class="field-label" for="ch-old-pin">Current Owner Passcode</label>
              <input id="ch-old-pin" class="field-input" type="password" placeholder="Current passcode">
            </div>
            <div class="field-group" style="margin-bottom:12px;">
              <label class="field-label" for="ch-new-pin">New Owner Passcode</label>
              <input id="ch-new-pin" class="field-input" type="password" placeholder="New passcode (min 4 chars)">
            </div>
            <button type="button" class="btn btn-secondary" id="change-pin-btn">Update Owner Passcode</button>

            <hr style="border:none; border-top:1px solid var(--border-subtle); margin:20px 0;">

            <p style="margin:0 0 10px; font-size:0.9rem; color:var(--ink-secondary);">
              Clear all uploaded chapters, topics, lessons, media files, and teacher resources from this browser.
            </p>
            <button type="button" class="btn btn-secondary" id="clear-all-btn" style="border-color:var(--status-error); color:var(--status-error);">
              Clear All Uploaded Data
            </button>
          </div>
        </div>
      `;

      container.querySelector("#json-upload-input").addEventListener("change", (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result));
            store.importJsonBundle(parsed);
            showStatus(`Imported "${file.name}" successfully.`);
          } catch (err) {
            showStatus(`Could not import JSON: ${err.message}`, true);
          }
          render();
        };
        reader.readAsText(file);
      });

      container.querySelector("#dl-template-btn").addEventListener("click", () => {
        const tpl = JSON.stringify(store.getBlankSchemaTemplate(), null, 2);
        const blob = new Blob([tpl], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "site-data-blank-template.json";
        a.click();
        URL.revokeObjectURL(url);
      });

      container.querySelector("#export-json-btn").addEventListener("click", async () => {
        const noteEl = container.querySelector("#export-status-note");
        noteEl.textContent = "Preparing site-data.json package...";
        const { bundle, skippedLargeFiles } = await store.exportGitHubPackage();
        const json = JSON.stringify(bundle, null, 2);
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "site-data.json";
        a.click();
        URL.revokeObjectURL(url);
        noteEl.innerHTML = skippedLargeFiles.length
          ? `<span style="color:var(--status-warning);">Exported site-data.json. Large files (&gt;20 MB) skipped: ${escapeHtml(skippedLargeFiles.join(", "))} — link those via YouTube or <code>published/media/</code>.</span>`
          : `<span style="color:var(--status-success);">Exported <strong>site-data.json</strong>! Save it as <code>published/site-data.json</code> and push to GitHub.</span>`;
      });

      container.querySelector("#change-pin-btn").addEventListener("click", async () => {
        const oldPin = container.querySelector("#ch-old-pin").value;
        const newPin = container.querySelector("#ch-new-pin").value;
        try {
          await store.changeOwnerPasscode(oldPin, newPin);
          showStatus("Owner passcode updated.");
        } catch (err) {
          showStatus(err.message, true);
        }
        render();
      });

      container.querySelector("#clear-all-btn").addEventListener("click", async () => {
        await store.clearAll();
        showStatus("All uploaded data has been cleared.");
        render();
      });
    }

    render();
  }

  return { renderManage };
})();
