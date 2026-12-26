/* The language switch: English, Urdu, or both.
   Loaded in <head> so the page appears in the reader's language straight away. */
window.IDC = window.IDC || {};

IDC.language = (function () {
  "use strict";

  const STORAGE_KEY = "idc-language";
  const LANGUAGES = ["en", "ur", "both"];

  let current = saved();
  apply();

  function saved() {
    try {
      const choice = localStorage.getItem(STORAGE_KEY);
      return LANGUAGES.includes(choice) ? choice : "en";
    } catch (error) {
      return "en";
    }
  }

  function apply() {
    const html = document.documentElement;
    html.dataset.lang = current;
    html.lang = current === "ur" ? "ur" : "en";
    html.dir = current === "ur" ? "rtl" : "ltr";
  }

  function markButtons() {
    document.querySelectorAll("[data-language]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.language === current));
    });
  }

  function choose(language) {
    if (language === current) return;
    current = language;
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch (error) {
      // Private browsing can block storage. The choice still works until the page closes.
    }
    IDC.motion.change("fade", () => {
      const returnToPlace = IDC.views.notePlace();
      apply();
      markButtons();
      window.dispatchEvent(new CustomEvent("idc:language"));
      returnToPlace();
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.addEventListener("click", (event) => {
      const button = event.target.closest("[data-language]");
      if (button) choose(button.dataset.language);
    });
    markButtons();
  });
})();
