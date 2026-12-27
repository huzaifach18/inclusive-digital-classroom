/* Visual notifications: a message at the top of the screen and one soft pulse of colour along its edges,
   so that no news depends on hearing a sound. The same words also stand on the page itself, next to the
   activity, and those are the ones a screen reader announces. */
window.IDC = window.IDC || {};

IDC.alerts = (function () {
  "use strict";

  const SYMBOLS = { right: "check", wrong: "cross", info: "info" };
  const SHOWN_FOR = 2600;
  let timer = 0;

  const clear = () => document.querySelectorAll(".alert").forEach((alert) => alert.remove());

  // kind: "right", "wrong" or "info". message: HTML from the word list.
  function show(kind, message) {
    if (!IDC.hearing.isOn("alerts")) return;
    window.clearTimeout(timer);
    clear();
    document.body.insertAdjacentHTML("beforeend", `
      <div class="alert is-${kind}" aria-hidden="true"><p>${IDC.icon(SYMBOLS[kind])} <span>${message}</span></p></div>`);
    timer = window.setTimeout(clear, SHOWN_FOR);
  }

  window.addEventListener("hashchange", clear);

  return { show };
})();
