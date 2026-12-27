/* Starts the website and shows the right page for each address.
     #/                              home
     #/classes                       choose a class
     #/class/9                       subjects of a class
     #/class/9/mathematics           chapters and topics (add /book-id for a second book)
     #/lesson/topic-id               a lesson (add /practice, /video ... for one part of it)
     #/teachers                      Teacher & Interpreter Corner
     #/teachers/resource-id          one teaching resource                                      */
(function () {
  "use strict";

  const { say, fillPage, onlyEnglish } = IDC.i18n;
  const main = document.getElementById("main");
  const positions = {};
  let shown = { address: null, lesson: null };
  let followedLink = null;
  let arrivalTimer = 0;

  function parse() {
    const [path, query] = window.location.hash.replace(/^#\/?/, "").split("?");
    return { parts: path.split("/").filter(Boolean).map(decode), query: new URLSearchParams(query || "") };
  }

  function decode(text) {
    try {
      return decodeURIComponent(text);
    } catch (error) {
      return text;
    }
  }

  function draw({ parts, query }) {
    const [page, first, second, third] = parts;
    const { views } = IDC;
    onlyEnglish(false); // The lesson itself says when it is an English lesson.
    if (!page) return views.home(main);
    if (page === "classes") return views.classes(main);
    if (page === "class" && second) return views.topics(main, first, second, third);
    if (page === "class") return views.subjects(main, first);
    if (page === "lesson") return views.lesson(main, first);
    if (page === "teachers" && first) return views.resourcePage(main, first);
    if (page === "teachers") return views.teachers(main, { topic: query.get("topic"), kind: query.get("kind") });
    return views.notFound(main);
  }

  function markMenu(page) {
    const active = { classes: "classes", class: "classes", lesson: "classes", teachers: "teachers" }[page] || (page ? "" : "home");
    document.querySelectorAll("[data-menu]").forEach((link) => {
      if (link.dataset.menu === active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  // How deep a page lies: opening a class, a subject and a lesson goes forward, leaving them goes back.
  function depth([page, second, third]) {
    if (page === "lesson") return 4;
    if (page === "class") return third ? 3 : 2;
    if (page === "teachers") return second ? 2 : 1;
    return page === "classes" ? 1 : 0;
  }

  // Tells the styles how the page was reached, just long enough for its opening movement.
  function noteArrival(way) {
    window.clearTimeout(arrivalTimer);
    main.dataset.arrival = way;
    arrivalTimer = window.setTimeout(() => main.removeAttribute("data-arrival"), 2600);
  }

  function changePage() {
    const { parts } = parse();
    if (parts[0] === "lesson" && parts[1] === shown.lesson) {
      show({ keepPlace: false });
      followedLink = null;
      return;
    }
    const level = depth(parts);
    const way = level > shown.depth ? "forward" : level < shown.depth ? "back" : "fade";
    IDC.motion.changePage({
      way,
      main,
      from: (shown.address || "").replace(/^(#\/lesson\/[^/]+)\/.*$/, "$1"),
      to: window.location.hash,
      chosen: followedLink,
      update: () => {
        noteArrival(way);
        show({ keepPlace: false });
      },
    });
  }

  function show({ keepPlace }) {
    const route = parse();
    const [page, first, section] = route.parts;
    const address = window.location.hash;

    // Moving inside the lesson that is already open: scroll, do not rebuild the page.
    if (!keepPlace && page === "lesson" && shown.lesson === first) {
      shown.address = address;
      if (section) IDC.views.goToSection(section);
      else window.scrollTo({ top: 0 });
      return;
    }

    // On the very first page the keyboard starts at the top, so the skip link and the menu come first.
    const isFirst = shown.address === null;
    const title = draw(route);
    main.lang = IDC.i18n.main();
    main.dir = main.lang === "ur" ? "rtl" : "ltr";
    document.title = page ? `${title} | ${say("siteName")}` : `${say("siteName")}: ${say("motto")}`;
    markMenu(page);
    shown = { address, lesson: page === "lesson" ? first : null, depth: depth(route.parts) };
    if (keepPlace) return;

    if (page === "lesson" && section && IDC.views.goToSection(section, true)) return;
    window.scrollTo({ top: followedLink ? 0 : positions[address] || 0 });
    const heading = main.querySelector("h1");
    if (heading && !isFirst) heading.focus({ preventScroll: true });
    followedLink = null;
  }

  function setUpMenu() {
    const button = document.getElementById("menu-button");
    const menu = document.getElementById("main-menu");
    const open = (isOpen) => {
      menu.classList.toggle("is-open", isOpen);
      button.setAttribute("aria-expanded", String(isOpen));
    };
    button.addEventListener("click", () => open(!menu.classList.contains("is-open")));
    menu.addEventListener("click", (event) => {
      if (event.target.closest("a")) open(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menu.classList.contains("is-open")) {
        open(false);
        button.focus();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    fillPage(document);
    setUpMenu();

    document.querySelector(".skip").addEventListener("click", (event) => {
      event.preventDefault();
      main.focus();
      main.scrollIntoView();
    });
    document.addEventListener("click", (event) => {
      const link = event.target.closest('a[href^="#/"]');
      if (link && link.getAttribute("href") !== window.location.hash) followedLink = link;
    });
    // Choosing the link of the part already in the address does not change the address, so scroll here.
    document.addEventListener("click", (event) => {
      const link = event.target.closest("[data-section-link]");
      if (link && link.getAttribute("href") === window.location.hash) {
        event.preventDefault();
        IDC.views.goToSection(link.dataset.sectionLink);
      }
    });

    try {
      await IDC.store.ready();
    } catch (error) {
      main.innerHTML = '<div class="wrap page"><h1>The lessons could not be loaded</h1><p class="page-lead">Check your internet connection, then open this page again. If you see this again, please tell the owner of the website.</p></div>';
      return;
    }

    if (IDC.store.isPreview()) {
      document.querySelector(".site-header").insertAdjacentHTML("beforebegin", `
        <div class="preview-bar"><div class="wrap"><span data-t="previewBar">${IDC.i18n.t("previewBar")}</span> <a href="owner.html" data-t="previewBack">${IDC.i18n.t("previewBack")}</a></div></div>`);
    }

    let scrollTimer = 0;
    window.addEventListener("scroll", () => {
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        if (shown.address === window.location.hash) positions[window.location.hash] = window.scrollY;
      }, 120);
    }, { passive: true });
    window.addEventListener("hashchange", changePage);
    window.addEventListener("idc:language", () => {
      main.removeAttribute("data-arrival");
      fillPage(document);
      show({ keepPlace: true });
    });
    // Most choices only show or hide things. Sign language changes which parts a lesson has.
    window.addEventListener("idc:hearing", ({ detail: name }) => {
      if (name === "captions") IDC.views.setCaptions();
      if (name === "psl" && shown.lesson) {
        const returnToPlace = IDC.views.notePlace();
        main.removeAttribute("data-arrival");
        show({ keepPlace: true });
        returnToPlace();
      }
    });
    noteArrival("first");
    show({ keepPlace: false });
  });
})();
