/* Smooth movement from page to page.
   The browser takes a picture of the old page and of the new one, and moves between the two
   (View Transitions). Browsers without this, and readers who ask their device for less motion,
   get the new page at once. How things look while they move is written in styles/motion.css. */
window.IDC = window.IDC || {};

IDC.motion = (function () {
  "use strict";

  const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
  const TITLES = ".class-title, .ready-title, .topic-title, .chapter-title, .resource-title";
  const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const isOn = () => !lessMotion.matches && document.visibilityState === "visible";

  let latest = 0;

  const forgetMorphs = () => document.querySelectorAll("[data-morph]").forEach((element) => element.removeAttribute("data-morph"));

  function clearMarks() {
    delete document.documentElement.dataset.move;
    forgetMorphs();
  }

  // way: "forward" to a deeper page, "back" to a higher one, "fade" for the same place.
  function change(way, update) {
    if (!document.startViewTransition || !isOn()) {
      update();
      clearMarks();
      return;
    }
    latest += 1;
    const mine = latest;
    document.documentElement.dataset.move = way;
    const transition = document.startViewTransition(update);
    transition.ready.catch(() => {});
    transition.finished.finally(() => {
      if (mine === latest) clearMarks();
    });
  }

  const isVisible = (element) => {
    const box = element.getBoundingClientRect();
    return box.bottom > 0 && box.top < window.innerHeight;
  };

  // Marks the card or row that leads to an address, so that it can turn into that page.
  function markLink(main, address, chosen) {
    const links = [...main.querySelectorAll("a[href]")].filter((link) => link.getAttribute("href") === address);
    const link = links.includes(chosen) ? chosen : links.find(isVisible);
    if (!link) return false;
    if (link.classList.contains("copy")) link.dataset.morph = "cover";
    const title = (link.closest("li, .chapter") || link).querySelector(TITLES);
    if (title) title.dataset.morph = "title";
    return Boolean(title);
  }

  function markHeading(main) {
    const heading = main.querySelector("h1");
    if (heading) heading.dataset.morph = "title";
  }

  /* The title you choose becomes the heading of the next page, and the cover of a subject opens
     into its page. Going back does the same the other way round. */
  function changePage({ way, main, from, to, chosen, update }) {
    forgetMorphs(); // Someone may click again before the last page has settled.
    const hasTitle = way === "forward" && markLink(main, to, chosen);
    if (way === "back") markHeading(main);
    change(way, () => {
      update();
      if (hasTitle) markHeading(main);
      if (way === "back") markLink(main, from);
    });
  }

  // Lets the items of a list glide to their new places after action() has put them in a new order.
  function reorder(list, action) {
    const tops = new Map([...list.children].map((item) => [item, item.getBoundingClientRect().top]));
    action();
    if (!isOn()) return;
    tops.forEach((top, item) => {
      const distance = top - item.getBoundingClientRect().top;
      if (distance) item.animate([{ translate: `0 ${distance}px` }, { translate: "0 0" }], { duration: 340, easing: EASE });
    });
  }

  return { isOn, change, changePage, reorder };
})();
