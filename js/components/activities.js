/* ==========================================================================
   Worked Examples & Interactive Practice Suite (User-Uploaded Content)
   ========================================================================== */

window.IDC_ACTIVITIES = (function () {
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function nonMatchingShuffle(arr) {
    if (!Array.isArray(arr) || arr.length < 2) return [...(arr || [])];
    const rotated = [...arr.slice(1), arr[0]];
    return rotated;
  }

  function initWorkedExamples(container, examples, topicId) {
    if (!container) return;
    const isOwner = window.IDC_STORE.isOwnerUnlocked();
    if (!examples || examples.length === 0) {
      container.innerHTML = `
        <div class="empty-state-card" style="padding:24px;">
          <p style="margin:0 0 6px; font-weight:700;">No worked examples added to this lesson yet.</p>
          ${window.IDC_I18N.biBlock("اس سبق کے لیے ابھی تک کوئی حل شدہ مثال شامل نہیں کی گئی۔")}
          ${isOwner ? `<a href="#/owner?tab=lesson&topic=${encodeURIComponent(topicId)}" class="btn btn-sm btn-secondary no-print" style="margin-top:10px;">Add Worked Examples</a>` : ""}
        </div>
      `;
      return;
    }

    container.innerHTML = examples.map((ex, exIdx) => {
      const steps = ex.steps || [];
      return `
        <article class="example-card" data-ex-idx="${exIdx}">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <h4 style="margin:0; font-size:1.05rem; color:var(--brand-primary-ink);">${escapeHtml(ex.title || `Worked Example ${exIdx + 1}`)}</h4>
            <span class="badge badge-indigo">${steps.length} Steps</span>
          </div>
          <p class="example-question">${escapeHtml(ex.question)}</p>

          <div class="step-list">
            ${steps.map((st, sIdx) => `
              <div class="step-box ${sIdx === 0 ? "" : "is-hidden"}" data-step-idx="${sIdx}">
                <div style="font-weight:800; font-size:0.92rem; color:var(--brand-indigo);">${escapeHtml(st.label || `Step ${sIdx + 1}`)}</div>
                ${st.explanation ? `<p style="margin:4px 0 0; font-size:0.94rem;">${escapeHtml(st.explanation)}</p>` : ""}
                ${st.math ? `<div class="math-line">${escapeHtml(st.math)}</div>` : ""}
              </div>
            `).join("")}
          </div>

          ${steps.length > 1 ? `
            <div style="display:flex; flex-wrap:wrap; gap:10px;" class="no-print">
              <button type="button" class="btn btn-sm btn-primary" data-action="next-step">Reveal Next Step</button>
              <button type="button" class="btn btn-sm btn-secondary" data-action="show-all">Show All Steps</button>
              <button type="button" class="btn btn-sm btn-ghost" data-action="reset-steps">Reset</button>
            </div>
          ` : ""}
        </article>
      `;
    }).join("");

    container.querySelectorAll(".example-card").forEach((card) => {
      const boxes = Array.from(card.querySelectorAll(".step-box"));
      const nextBtn = card.querySelector('[data-action="next-step"]');
      if (!nextBtn) return;
      let revealed = 1;

      function sync() {
        boxes.forEach((b, i) => b.classList.toggle("is-hidden", i >= revealed));
        nextBtn.disabled = revealed >= boxes.length;
        nextBtn.textContent = revealed >= boxes.length ? "All Steps Shown" : `Reveal Step ${revealed + 1} of ${boxes.length}`;
      }

      nextBtn.addEventListener("click", () => {
        if (revealed < boxes.length) revealed++;
        sync();
      });

      card.querySelector('[data-action="show-all"]').addEventListener("click", () => {
        revealed = boxes.length;
        sync();
      });

      card.querySelector('[data-action="reset-steps"]').addEventListener("click", () => {
        revealed = 1;
        sync();
      });

      sync();
    });
  }

  function initPracticeSuite(container, activities, topicId) {
    if (!container) return;
    const isOwner = window.IDC_STORE.isOwnerUnlocked();

    const mcqs = (activities && activities.mcqs) || [];
    const fillBlanks = (activities && activities.fillBlanks) || [];
    const orderSteps = (activities && activities.orderSteps && activities.orderSteps.correctOrder && activities.orderSteps.correctOrder.length)
      ? activities.orderSteps
      : null;
    const matching = (activities && activities.matching) || [];

    if (!mcqs.length && !fillBlanks.length && !orderSteps && !matching.length) {
      container.innerHTML = `
        <div class="empty-state-card" style="padding:24px;">
          <p style="margin:0 0 6px; font-weight:700;">No practice activities added to this lesson yet.</p>
          ${window.IDC_I18N.biBlock("اس سبق کے لیے ابھی تک کوئی مشقی سرگرمی شامل نہیں کی گئی۔")}
          ${isOwner ? `<a href="#/owner?tab=lesson&topic=${encodeURIComponent(topicId)}" class="btn btn-sm btn-secondary no-print" style="margin-top:10px;">Add Practice Activities</a>` : ""}
        </div>
      `;
      return;
    }

    let activeTab = mcqs.length ? "mcq" : fillBlanks.length ? "blanks" : orderSteps ? "order" : "match";
    const mcqAnswers = {};
    const blankAnswers = {};
    let currentOrder = orderSteps ? nonMatchingShuffle(orderSteps.correctOrder) : [];
    let orderChecked = false;
    const matchSelections = {};
    let matchChecked = false;
    const shuffledRights = matching.length ? nonMatchingShuffle(matching.map((m) => m.right)) : [];

    function render() {
      container.innerHTML = `
        <div class="activity-tabs" role="tablist" aria-label="Practice Activity Types">
          ${mcqs.length ? `<button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "mcq"}" data-tab="mcq">${window.IDC_I18N.bi(`Multiple Choice (${mcqs.length})`, "کثیر الانتخابی سوالات")}</button>` : ""}
          ${fillBlanks.length ? `<button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "blanks"}" data-tab="blanks">${window.IDC_I18N.bi(`Fill in the Blanks (${fillBlanks.length})`, "خالی جگہ پر کریں")}</button>` : ""}
          ${orderSteps ? `<button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "order"}" data-tab="order">${window.IDC_I18N.bi("Order the Steps", "مراحل کی ترتیب")}</button>` : ""}
          ${matching.length ? `<button type="button" class="tab-btn" role="tab" aria-selected="${activeTab === "match"}" data-tab="match">${window.IDC_I18N.bi(`Matching (${matching.length})`, "کالم ملائیں")}</button>` : ""}
        </div>

        <div id="practice-tabpanel" role="tabpanel">
          ${renderActiveTab()}
        </div>
      `;

      wireEvents();
    }

    function renderActiveTab() {
      if (activeTab === "mcq") {
        return mcqs.map((q, qIdx) => {
          const picked = mcqAnswers[q.id || qIdx];
          const answered = picked !== undefined;
          const isCorrect = picked === q.correctIndex;
          return `
            <div class="mcq-card" data-q-key="${q.id || qIdx}">
              <div style="font-weight:700; font-size:1rem;">${escapeHtml(q.question)}</div>
              <div class="mcq-options">
                ${(q.options || []).map((opt, idx) => {
                  let cls = "mcq-option";
                  if (answered) {
                    if (idx === q.correctIndex) cls += " is-correct";
                    else if (idx === picked) cls += " is-wrong";
                  }
                  return `<button type="button" class="${cls}" data-opt-idx="${idx}">${escapeHtml(opt)}</button>`;
                }).join("")}
              </div>
              ${answered ? `
                <div class="feedback-banner ${isCorrect ? "feedback-success" : "feedback-error"}" role="status">
                  ${isCorrect ? "Correct! " : "Not quite. "}${escapeHtml(q.explanation || "")}
                </div>
              ` : ""}
            </div>
          `;
        }).join("");
      }

      if (activeTab === "blanks") {
        return fillBlanks.map((fb, idx) => {
          const key = fb.id || `fb_${idx}`;
          const entry = blankAnswers[key] || { value: "", checked: false, ok: false };
          return `
            <div class="mcq-card">
              <label for="blank-${key}" style="display:block; font-weight:700; margin-bottom:10px;">
                ${idx + 1}. ${escapeHtml(fb.prompt)}
              </label>
              <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center;">
                <input id="blank-${key}" class="field-input" style="max-width:240px;" type="text" value="${escapeHtml(entry.value)}" placeholder="Type your answer" data-blank-input="${key}">
                <button type="button" class="btn btn-sm btn-primary" data-check-blank="${key}">Check Answer</button>
              </div>
              ${entry.checked ? `
                <div class="feedback-banner ${entry.ok ? "feedback-success" : "feedback-error"}" role="status">
                  ${entry.ok ? `Well done! ${escapeHtml(fb.answer)} is correct.` : `Check again.${fb.hint ? " Hint: " + escapeHtml(fb.hint) : ""}`}
                </div>
              ` : ""}
            </div>
          `;
        }).join("");
      }

      if (activeTab === "order" && orderSteps) {
        const allCorrect = currentOrder.every((txt, i) => txt === orderSteps.correctOrder[i]);
        return `
          <div class="mcq-card">
            <p style="margin:0 0 14px; font-weight:700;">${escapeHtml(orderSteps.instruction || "Arrange the steps in the correct order:")}</p>
            <div>
              ${currentOrder.map((stepText, idx) => {
                const isRowRight = orderChecked && stepText === orderSteps.correctOrder[idx];
                return `
                  <div class="order-item" style="${orderChecked ? (isRowRight ? "border-color:var(--status-success); background:var(--status-success-bg);" : "border-color:var(--status-error);") : ""}">
                    <div>
                      <span class="badge badge-muted" style="margin-right:8px;">Position ${idx + 1}</span>
                      <strong>${escapeHtml(stepText)}</strong>
                    </div>
                    <div class="order-controls">
                      <button type="button" class="btn btn-sm btn-secondary" data-move-up="${idx}" ${idx === 0 ? "disabled" : ""}>Move Up</button>
                      <button type="button" class="btn btn-sm btn-secondary" data-move-down="${idx}" ${idx === currentOrder.length - 1 ? "disabled" : ""}>Move Down</button>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
            <div style="display:flex; gap:10px; margin-top:14px;">
              <button type="button" class="btn btn-sm btn-primary" id="check-order-btn">Check Order</button>
              <button type="button" class="btn btn-sm btn-ghost" id="reset-order-btn">Reset</button>
            </div>
            ${orderChecked ? `
              <div class="feedback-banner ${allCorrect ? "feedback-success" : "feedback-error"}" role="status">
                ${allCorrect ? "All steps are in the correct order." : "Some steps are out of order. Try adjusting their positions."}
              </div>
            ` : ""}
          </div>
        `;
      }

      const matchCorrectCount = matching.filter((m, idx) => matchSelections[m.id || `m_${idx}`] === m.right).length;
      return `
        <div class="mcq-card">
          <p style="margin:0 0 14px; font-weight:700;">Match each item on the left with its correct partner on the right:</p>
          <div style="display:flex; flex-direction:column; gap:10px;">
            ${matching.map((m, idx) => {
              const key = m.id || `m_${idx}`;
              const selected = matchSelections[key] || "";
              const ok = matchChecked && selected === m.right;
              return `
                <div class="order-item" style="flex-wrap:wrap; ${matchChecked ? (ok ? "border-color:var(--status-success); background:var(--status-success-bg);" : "border-color:var(--status-error);") : ""}">
                  <label for="match-${key}" style="font-weight:700;">${escapeHtml(m.left)}</label>
                  <select id="match-${key}" class="field-select" style="width:100%; max-width:320px;" data-match-select="${key}">
                    <option value="">-- Choose match --</option>
                    ${shuffledRights.map((opt) => `<option value="${escapeHtml(opt)}" ${selected === opt ? "selected" : ""}>${escapeHtml(opt)}</option>`).join("")}
                  </select>
                </div>
              `;
            }).join("")}
          </div>
          <div style="display:flex; gap:10px; margin-top:14px;">
            <button type="button" class="btn btn-sm btn-primary" id="check-match-btn">Check Matches</button>
          </div>
          ${matchChecked ? `
            <div class="feedback-banner ${matchCorrectCount === matching.length ? "feedback-success" : "feedback-error"}" role="status">
              You matched ${matchCorrectCount} out of ${matching.length} correctly.
            </div>
          ` : ""}
        </div>
      `;
    }

    function wireEvents() {
      container.querySelectorAll("[data-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeTab = btn.getAttribute("data-tab");
          render();
        });
      });

      container.querySelectorAll(".mcq-card [data-opt-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const qKey = btn.closest(".mcq-card").getAttribute("data-q-key");
          mcqAnswers[qKey] = Number(btn.getAttribute("data-opt-idx"));
          render();
        });
      });

      container.querySelectorAll("[data-check-blank]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const key = btn.getAttribute("data-check-blank");
          const input = container.querySelector(`[data-blank-input="${key}"]`);
          const val = (input ? input.value : "").trim();
          const idx = fillBlanks.findIndex((x, i) => (x.id || `fb_${i}`) === key);
          const item = fillBlanks[idx];
          const ok = val.toLowerCase() === String(item.answer || "").trim().toLowerCase();
          blankAnswers[key] = { value: val, checked: true, ok };
          render();
        });
      });

      container.querySelectorAll("[data-move-up]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const i = Number(btn.getAttribute("data-move-up"));
          if (i > 0) {
            [currentOrder[i - 1], currentOrder[i]] = [currentOrder[i], currentOrder[i - 1]];
            orderChecked = false;
            render();
          }
        });
      });

      container.querySelectorAll("[data-move-down]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const i = Number(btn.getAttribute("data-move-down"));
          if (i < currentOrder.length - 1) {
            [currentOrder[i + 1], currentOrder[i]] = [currentOrder[i], currentOrder[i + 1]];
            orderChecked = false;
            render();
          }
        });
      });

      const checkOrderBtn = container.querySelector("#check-order-btn");
      if (checkOrderBtn) {
        checkOrderBtn.addEventListener("click", () => { orderChecked = true; render(); });
      }
      const resetOrderBtn = container.querySelector("#reset-order-btn");
      if (resetOrderBtn && orderSteps) {
        resetOrderBtn.addEventListener("click", () => {
          currentOrder = nonMatchingShuffle(orderSteps.correctOrder);
          orderChecked = false;
          render();
        });
      }

      container.querySelectorAll("[data-match-select]").forEach((sel) => {
        sel.addEventListener("change", () => {
          matchSelections[sel.getAttribute("data-match-select")] = sel.value;
          matchChecked = false;
        });
      });

      const checkMatchBtn = container.querySelector("#check-match-btn");
      if (checkMatchBtn) {
        checkMatchBtn.addEventListener("click", () => { matchChecked = true; render(); });
      }
    }

    render();
  }

  return {
    initWorkedExamples,
    initPracticeSuite
  };
})();
