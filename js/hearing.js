/* Hearing accessibility: the button on every page, and the panel with six choices it opens.
     captions      subtitles on every video
     psl           sign language videos and signs
     transcripts   the full text of every video
     alerts        messages that can be seen, never only heard
     instructions  how to do an activity, in words and drawings
     replay        watch videos again and go back to an explanation
   All six are on at first. Loaded in <head>, so a page appears with the student's choices straight away.
   Parts of a page that belong to a choice carry data-when="its name" and disappear when it is off.
   Parts with data-unless="its name" take their place. */
window.IDC = window.IDC || {};

IDC.hearing = (function () {
  "use strict";

  const STORAGE_KEY = "idc-hearing";
  const SYMBOLS = { captions: "captions", psl: "sign", transcripts: "transcript", alerts: "alerts", instructions: "instructions", replay: "replay" };
  const NAMES = Object.keys(SYMBOLS);
  const off = new Set(saved());
  apply();

  // Only the choices that were switched off are kept.
  function saved() {
    try {
      const list = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(list) ? list.filter((name) => NAMES.includes(name)) : [];
    } catch (error) {
      return [];
    }
  }

  function apply() {
    NAMES.forEach((name) => document.documentElement.toggleAttribute(`data-no-${name}`, off.has(name)));
  }

  const isOn = (name) => !off.has(name);

  function choose(name, wanted) {
    if (wanted) off.delete(name);
    else off.add(name);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...off]));
    } catch (error) {
      // Private browsing can block storage. The choice still works until the page closes.
    }
    apply();
    window.dispatchEvent(new CustomEvent("idc:hearing", { detail: name }));
  }

  // The words are filled in with the rest of the page.
  const row = (name) => `
    <label class="hearing-row">
      ${IDC.icon(SYMBOLS[name])}
      <span class="hearing-words">
        <strong id="hear-${name}" data-t="hear_${name}"></strong>
        <span id="hear-${name}-about" data-t="hear_${name}_about"></span>
      </span>
      <input type="checkbox" role="switch" data-hearing="${name}" aria-labelledby="hear-${name}" aria-describedby="hear-${name}-about" ${isOn(name) ? "checked" : ""}>
      <span class="hearing-state is-on" data-one="on" aria-hidden="true"></span>
      <span class="hearing-state is-off" data-one="off" aria-hidden="true"></span>
    </label>`;

  document.addEventListener("DOMContentLoaded", () => {
    const panel = document.getElementById("hearing-panel");
    panel.querySelector("[data-choices]").innerHTML = NAMES.map(row).join("");
    panel.addEventListener("change", (event) => choose(event.target.dataset.hearing, event.target.checked));
    panel.addEventListener("click", (event) => {
      // A click beside the panel lands on the dialog itself.
      if (event.target === panel || event.target.closest("[data-close]")) panel.close();
    });
    document.getElementById("hearing-button").addEventListener("click", () => panel.showModal());
  });

  return { isOn };
})();
