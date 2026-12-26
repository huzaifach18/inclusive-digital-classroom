/* ==========================================================================
   Generic Structural Concept Graphic & User-Uploaded Visual Renderer
   ========================================================================== */

window.IDC_DIAGRAMS = (function () {
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/'/g, "&#39;");
  }

  function renderHeroConceptDiagram() {
    return `
      <svg viewBox="0 0 460 300" width="100%" height="auto" role="img"
           aria-label="Diagram showing one curriculum topic branching into four accessible formats: Simple Reading, Visual Diagrams, PSL Video with Captions, and Worked Practice.">
        <rect x="4" y="4" width="452" height="292" rx="14" fill="#FFFFFF" stroke="#E3DDD1" stroke-width="1.5"/>
        <rect x="125" y="22" width="210" height="58" rx="10" fill="#0F6B5B"/>
        <text x="230" y="46" text-anchor="middle" fill="#FFFFFF" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="800">ONE LESSON TOPIC</text>
        <text x="230" y="65" text-anchor="middle" fill="#D5ECE6" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="600">Classes 9–12 · Lahore Board</text>

        <path d="M230 80 V106 M70 106 H390 M70 106 V128 M176 106 V128 M284 106 V128 M390 106 V128"
              stroke="#C86D2D" stroke-width="2" fill="none" stroke-linecap="round"/>

        <g>
          <rect x="22" y="128" width="96" height="142" rx="10" fill="#FAF8F4" stroke="#D7D0C3" stroke-width="1.5"/>
          <rect x="34" y="142" width="32" height="24" rx="5" fill="#E9F2EF"/>
          <path d="M40 150 H60 M40 156 H55" stroke="#0F6B5B" stroke-width="2" stroke-linecap="round"/>
          <text x="34" y="188" fill="#172334" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="800">Simple</text>
          <text x="34" y="203" fill="#172334" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="800">Reading</text>
          <text x="34" y="224" fill="#647387" font-family="Plus Jakarta Sans, sans-serif" font-size="9.5">Clear English</text>
          <text x="34" y="238" fill="#647387" font-family="Plus Jakarta Sans, sans-serif" font-size="9.5">+ Urdu support</text>
        </g>

        <g>
          <rect x="128" y="128" width="96" height="142" rx="10" fill="#FAF8F4" stroke="#D7D0C3" stroke-width="1.5"/>
          <rect x="140" y="142" width="32" height="24" rx="5" fill="#FDF4EA"/>
          <rect x="145" y="154" width="6" height="8" fill="#C86D2D"/>
          <rect x="153" y="149" width="6" height="13" fill="#0F6B5B"/>
          <rect x="161" y="146" width="6" height="16" fill="#2E4A7D"/>
          <text x="140" y="188" fill="#172334" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="800">Visual</text>
          <text x="140" y="203" fill="#172334" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="800">Diagrams</text>
          <text x="140" y="224" fill="#647387" font-family="Plus Jakarta Sans, sans-serif" font-size="9.5">Charts, maps</text>
          <text x="140" y="238" fill="#647387" font-family="Plus Jakarta Sans, sans-serif" font-size="9.5">&amp; illustrations</text>
        </g>

        <g>
          <rect x="234" y="128" width="96" height="142" rx="10" fill="#FAF8F4" stroke="#D7D0C3" stroke-width="1.5"/>
          <rect x="246" y="142" width="32" height="24" rx="5" fill="#EEF2F8"/>
          <polygon points="258,148 269,154 258,160" fill="#2E4A7D"/>
          <text x="246" y="188" fill="#172334" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="800">PSL Video</text>
          <text x="246" y="203" fill="#172334" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="800">&amp; Captions</text>
          <text x="246" y="224" fill="#647387" font-family="Plus Jakarta Sans, sans-serif" font-size="9.5">Sign interpreter</text>
          <text x="246" y="238" fill="#647387" font-family="Plus Jakarta Sans, sans-serif" font-size="9.5">+ transcripts</text>
        </g>

        <g>
          <rect x="340" y="128" width="96" height="142" rx="10" fill="#FAF8F4" stroke="#D7D0C3" stroke-width="1.5"/>
          <rect x="352" y="142" width="32" height="24" rx="5" fill="#E9F2EF"/>
          <path d="M359 154 L365 160 L376 148" stroke="#0F6B5B" stroke-width="2.2" fill="none" stroke-linecap="round"/>
          <text x="352" y="188" fill="#172334" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="800">Worked</text>
          <text x="352" y="203" fill="#172334" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="800">Practice</text>
          <text x="352" y="224" fill="#647387" font-family="Plus Jakarta Sans, sans-serif" font-size="9.5">Step-by-step</text>
          <text x="352" y="238" fill="#647387" font-family="Plus Jakarta Sans, sans-serif" font-size="9.5">activities</text>
        </g>
      </svg>
    `;
  }

  async function renderUploadedVisuals(container, visuals, topicId) {
    if (!container) return;
    const isOwner = window.IDC_STORE.isOwnerUnlocked();
    if (!visuals || visuals.length === 0) {
      container.innerHTML = `
        <div class="empty-state-card" style="padding:24px;">
          <p style="margin:0 0 6px; font-weight:700;">No visual diagrams or images added to this lesson yet.</p>
          ${window.IDC_I18N.biBlock("اس سبق کے لیے ابھی تک کوئی بصری خاکہ یا تصویر شامل نہیں کی گئی۔")}
          ${isOwner ? `<a href="#/owner?tab=lesson&topic=${encodeURIComponent(topicId)}" class="btn btn-sm btn-secondary no-print" style="margin-top:10px;">Upload Visuals</a>` : ""}
        </div>
      `;
      return;
    }

    container.innerHTML = `<p style="color:var(--ink-muted);">Loading visual resources...</p>`;
    const cards = await Promise.all(visuals.map(async (v, idx) => {
      let mediaHtml = "";
      if (v.mediaId) {
        try {
          const rec = await window.IDC_STORE.getMediaRecord(v.mediaId);
          if (rec && rec.blob) {
            const url = URL.createObjectURL(rec.blob);
            mediaHtml = `<img src="${url}" alt="${escapeAttr(v.altText || v.title || "Lesson diagram")}" style="max-width:100%; height:auto; border-radius:8px; display:block; margin:10px 0;">`;
          }
        } catch (_) {
          mediaHtml = `<p style="color:var(--status-error); font-size:0.88rem;">Image file could not be loaded from browser storage.</p>`;
        }
      } else if (v.mediaUrl) {
        mediaHtml = `<img src="${escapeAttr(v.mediaUrl)}" alt="${escapeAttr(v.altText || v.title || "Lesson diagram")}" style="max-width:100%; height:auto; border-radius:8px; display:block; margin:10px 0;">`;
      }
      return `
        <figure class="diagram-box" style="margin:0 0 14px;">
          <figcaption style="font-weight:800; font-size:1rem;">${escapeHtml(v.title || `Visual ${idx + 1}`)}</figcaption>
          ${mediaHtml || `<p style="font-size:0.9rem; color:var(--ink-muted); margin:8px 0;">No image file attached to this visual entry.</p>`}
          ${v.caption ? `<p class="diagram-caption">${escapeHtml(v.caption)}</p>` : ""}
          ${v.altText ? `<p style="margin:6px 0 0; font-size:0.82rem; color:var(--ink-muted);"><strong>Accessibility Description:</strong> ${escapeHtml(v.altText)}</p>` : ""}
        </figure>
      `;
    }));

    container.innerHTML = cards.join("");
  }

  return {
    renderHeroConceptDiagram,
    renderUploadedVisuals
  };
})();
