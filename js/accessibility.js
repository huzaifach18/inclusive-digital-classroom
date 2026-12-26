/* ==========================================================================
   Global Accessibility Controller
   Persists text size, contrast, language (English / English + Urdu),
   and relaxed reading spacing across every page.
   ========================================================================== */

window.IDC_A11Y = (function () {
  const STORAGE_KEY = "idc_accessibility_prefs_v1";
  const DEFAULT_STATE = {
    scale: 1,
    contrast: "standard",
    lang: "en",
    reading: "standard"
  };

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_STATE };
      const parsed = JSON.parse(raw);
      return {
        scale: clampScale(Number(parsed.scale) || 1),
        contrast: parsed.contrast === "high" ? "high" : "standard",
        lang: parsed.lang === "en-ur" ? "en-ur" : "en",
        reading: parsed.reading === "relaxed" ? "relaxed" : "standard"
      };
    } catch (_) {
      return { ...DEFAULT_STATE };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage errors
    }
  }

  function clampScale(val) {
    return Math.min(1.32, Math.max(0.88, Math.round(val * 100) / 100));
  }

  function announce(message) {
    const el = document.getElementById("sr-announcer");
    if (!el) return;
    el.textContent = "";
    window.setTimeout(() => {
      el.textContent = message;
    }, 30);
  }

  function updateStaticChromeLanguage() {
    const isUr = state.lang === "en-ur";
    document.querySelectorAll("[data-i18n-en]").forEach((el) => {
      const en = el.getAttribute("data-i18n-en");
      const ur = el.getAttribute("data-i18n-ur");
      if (isUr && ur) {
        el.innerHTML = `${en} <span class="urdu-inline" style="display:inline-block;">${ur}</span>`;
      } else {
        el.textContent = en;
      }
    });
  }

  function applyState() {
    const html = document.documentElement;
    html.style.setProperty("--text-scale", String(state.scale));
    html.setAttribute("data-contrast", state.contrast);
    html.setAttribute("data-lang", state.lang);
    html.setAttribute("data-reading", state.reading);

    const scaleDisplay = document.getElementById("font-scale-display");
    if (scaleDisplay) {
      scaleDisplay.textContent = `${Math.round(state.scale * 100)}%`;
    }

    document.querySelectorAll("[data-contrast-choice]").forEach((btn) => {
      const active = btn.getAttribute("data-contrast-choice") === state.contrast;
      btn.setAttribute("aria-pressed", String(active));
    });

    document.querySelectorAll("[data-lang-choice]").forEach((btn) => {
      const active = btn.getAttribute("data-lang-choice") === state.lang;
      btn.setAttribute("aria-pressed", String(active));
    });

    document.querySelectorAll("[data-reading-choice]").forEach((btn) => {
      const active = btn.getAttribute("data-reading-choice") === state.reading;
      btn.setAttribute("aria-pressed", String(active));
    });

    updateStaticChromeLanguage();
  }

  function init() {
    applyState();

    const toggleBtn = document.getElementById("a11y-toggle-btn");
    const closeBtn = document.getElementById("a11y-close-btn");
    const panel = document.getElementById("a11y-panel");

    function setPanelOpen(isOpen) {
      if (!panel || !toggleBtn) return;
      panel.hidden = !isOpen;
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
      if (isOpen) {
        const firstFocus = document.getElementById("font-inc-btn");
        if (firstFocus) firstFocus.focus();
      }
    }

    if (toggleBtn && panel) {
      toggleBtn.addEventListener("click", () => {
        setPanelOpen(panel.hidden);
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        setPanelOpen(false);
        if (toggleBtn) toggleBtn.focus();
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && panel && !panel.hidden) {
        setPanelOpen(false);
        if (toggleBtn) toggleBtn.focus();
      }
    });

    const incBtn = document.getElementById("font-inc-btn");
    const decBtn = document.getElementById("font-dec-btn");
    const resetBtn = document.getElementById("font-reset-btn");

    if (incBtn) {
      incBtn.addEventListener("click", () => {
        state.scale = clampScale(state.scale + 0.08);
        saveState();
        applyState();
        announce(`Text size set to ${Math.round(state.scale * 100)} percent.`);
      });
    }

    if (decBtn) {
      decBtn.addEventListener("click", () => {
        state.scale = clampScale(state.scale - 0.08);
        saveState();
        applyState();
        announce(`Text size set to ${Math.round(state.scale * 100)} percent.`);
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        state.scale = 1;
        saveState();
        applyState();
        announce("Text size reset to 100 percent.");
      });
    }

    document.querySelectorAll("[data-contrast-choice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.contrast = btn.getAttribute("data-contrast-choice");
        saveState();
        applyState();
        announce(state.contrast === "high" ? "High contrast mode enabled." : "Standard warm paper theme enabled.");
      });
    });

    document.querySelectorAll("[data-lang-choice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.lang = btn.getAttribute("data-lang-choice");
        saveState();
        applyState();
        window.dispatchEvent(new CustomEvent("idc-lang-change", { detail: { lang: state.lang } }));
        announce(state.lang === "en-ur" ? "English with Urdu support enabled." : "English primary mode enabled.");
      });
    });

    document.querySelectorAll("[data-reading-choice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.reading = btn.getAttribute("data-reading-choice");
        saveState();
        applyState();
        announce(state.reading === "relaxed" ? "Extra reading spacing enabled." : "Standard reading spacing enabled.");
      });
    });
  }

  return {
    init,
    announce,
    getState: () => ({ ...state })
  };
})();
