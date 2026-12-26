/* ==========================================================================
   Application Entrypoint & Hash Router
   Routes: #/, #/classes, #/subjects/:id, #/topics/:c/:s, #/lesson/:topicId,
           #/teacher-corner, #/owner
   ========================================================================== */

(function () {
  function initMobileMenu() {
    const btn = document.getElementById("mobile-menu-btn");
    const drawer = document.getElementById("mobile-nav-drawer");
    if (!btn || !drawer) return;

    btn.addEventListener("click", () => {
      const open = drawer.hidden;
      drawer.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
    });

    drawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        drawer.hidden = true;
        btn.setAttribute("aria-expanded", "false");
      });
    });
  }

  function updateActiveNav(routeKey) {
    document.querySelectorAll(".nav-link").forEach((link) => {
      const key = link.getAttribute("data-route");
      link.classList.toggle("is-active", key === routeKey);
    });
  }

  function renderRoute(preserveScroll) {
    const mainEl = document.getElementById("main-content");
    if (!mainEl) return;

    window.IDC_PLAYERS.cleanup();

    const rawHash = window.location.hash || "#/";
    const [rawPath, rawQuery] = rawHash.replace(/^#/, "").split("?");
    const cleanPath = rawPath || "/";
    const queryParams = new URLSearchParams(rawQuery || "");
    const parts = cleanPath.split("/").filter(Boolean);

    let routeKey = "home";

    if (parts.length === 0) {
      routeKey = "home";
      window.IDC_VIEWS.renderHome(mainEl);
      document.title = "Inclusive Digital Classroom — One lesson, multiple ways to learn.";
    } else if (parts[0] === "classes") {
      routeKey = "classes";
      window.IDC_VIEWS.renderClasses(mainEl);
      document.title = "Select Class (9–12) · Inclusive Digital Classroom";
    } else if (parts[0] === "subjects") {
      routeKey = "classes";
      const classId = parts[1] || "9";
      window.IDC_VIEWS.renderSubjects(mainEl, classId);
      document.title = `Class ${classId} Subjects · Inclusive Digital Classroom`;
    } else if (parts[0] === "topics") {
      routeKey = "classes";
      const classId = parts[1] || "9";
      const subjectId = parts[2] || "mathematics";
      window.IDC_VIEWS.renderTopics(mainEl, classId, subjectId);
      document.title = `Class ${classId} Topics · Inclusive Digital Classroom`;
    } else if (parts[0] === "lesson") {
      routeKey = "classes";
      const topicId = decodeURIComponent(parts[1] || "");
      window.IDC_VIEWS.renderLesson(mainEl, topicId);
      document.title = "Lesson · Inclusive Digital Classroom";
    } else if (parts[0] === "teacher-corner") {
      routeKey = "teacher";
      window.IDC_VIEWS.renderTeacherCorner(mainEl);
      document.title = "Teacher & Interpreter Corner · Inclusive Digital Classroom";
    } else if (parts[0] === "owner" || parts[0] === "manage") {
      routeKey = "owner";
      window.IDC_MANAGE.renderManage(mainEl, queryParams);
      document.title = "Owner Portal · Inclusive Digital Classroom";
    } else {
      routeKey = "home";
      window.IDC_VIEWS.renderHome(mainEl);
    }

    updateActiveNav(routeKey);

    if (!preserveScroll) {
      window.scrollTo({ top: 0, behavior: "auto" });
      const heading = mainEl.querySelector("h1");
      if (heading) {
        heading.setAttribute("tabindex", "-1");
        heading.focus({ preventScroll: true });
      }
    }
  }

  document.addEventListener("DOMContentLoaded", async () => {
    window.IDC_A11Y.init();
    initMobileMenu();
    await window.IDC_STORE.initPublishedData();
    window.addEventListener("hashchange", () => renderRoute(false));
    window.addEventListener("idc-lang-change", () => renderRoute(true));
    renderRoute(false);
  });
})();
