/* Worked examples and practice activities.
   Feedback is added next to the question that was checked. Nothing else on the page is redrawn,
   so keyboard and screen reader users never lose their place. */
window.IDC = window.IDC || {};

IDC.practice = (function () {
  "use strict";

  const { escape, inline, normaliseAnswer, plain } = IDC.text;
  const { t, say, show, showBlocks, sayValue, read, main, mode } = IDC.i18n;

  /* Answers are remembered while the page is open, so changing language keeps them. */
  const remembered = {};

  // Tells screen reader users what changed, without moving their focus.
  function announce(message) {
    const region = document.getElementById("announcer");
    region.textContent = "";
    window.setTimeout(() => {
      region.textContent = message;
    }, 60);
  }

  /* --- Worked examples --------------------------------------------------- */

  function examples(root, list) {
    root.innerHTML = `
      <p class="lead-line">${t("tryFirst")}</p>
      ${list.map((example, index) => `
        <article class="example" data-example>
          <h3>${t("example", { n: index + 1 })}</h3>
          <div class="example-question">${showBlocks(example.question)}</div>
          <ol class="steps" data-steps>
            ${example.steps.map((step) => `
              <li hidden tabindex="-1">
                <div class="step-words">${showBlocks(step.text)}</div>
                ${step.math ? `<div class="step-sum"><span class="sum">${inline(step.math, "en")}</span></div>` : ""}
              </li>`).join("")}
          </ol>
          <div class="row no-print">
            <button type="button" class="button small" data-next>${t("showNextStep")}</button>
            <button type="button" class="button quiet small" data-all>${t("showAllSteps")}</button>
            <button type="button" class="button quiet small" data-hide hidden>${t("hideSteps")}</button>
          </div>
        </article>`).join("")}`;

    root.querySelectorAll("[data-example]").forEach((article) => {
      const steps = [...article.querySelectorAll("[data-steps] > li")];
      const next = article.querySelector("[data-next]");
      const all = article.querySelector("[data-all]");
      const hide = article.querySelector("[data-hide]");
      let shown = 0;

      // Steps that open together appear one after another.
      const update = (from = shown - 1) => {
        steps.forEach((step, index) => {
          step.hidden = index >= shown;
          step.style.setProperty("--place", String(Math.max(0, index - from)));
        });
        const done = shown === steps.length;
        next.hidden = done;
        all.hidden = done;
        hide.hidden = shown === 0;
      };
      next.addEventListener("click", () => {
        shown += 1;
        update();
        steps[shown - 1].focus({ preventScroll: true });
        if (shown === steps.length) announce(say("allStepsShown"));
      });
      all.addEventListener("click", () => {
        const first = shown;
        shown = steps.length;
        update(first);
        steps[first].focus({ preventScroll: true });
      });
      hide.addEventListener("click", () => {
        shown = 0;
        update();
        next.focus();
      });
      update();
    });
  }

  /* --- Shared pieces ----------------------------------------------------- */

  function feedback(element, isRight, extra) {
    element.className = `feedback ${isRight ? "is-right" : "is-wrong"}`;
    element.innerHTML = `${IDC.icon(isRight ? "check" : "cross")} <span>${t(isRight ? "correct" : "notCorrect")}${extra ? ` ${extra}` : ""}</span>`;
  }

  function clear(element) {
    element.className = "feedback";
    element.innerHTML = "";
  }

  function notice(element, key) {
    element.className = "feedback is-notice";
    element.innerHTML = `${IDC.icon("info")} <span>${t(key)}</span>`;
  }

  // Mixes a list the same way every time, and never leaves it in the original order.
  function shuffled(count, seedText) {
    let seed = 7;
    for (const char of seedText) seed = (seed * 31 + char.charCodeAt(0)) % 2147483647;
    const order = Array.from({ length: count }, (unused, index) => index);
    for (let index = count - 1; index > 0; index -= 1) {
      seed = (seed * 48271) % 2147483647;
      const other = seed % (index + 1);
      [order[index], order[other]] = [order[other], order[index]];
    }
    if (count > 1 && order.every((value, index) => value === index)) order.push(order.shift());
    return order;
  }

  /* --- The five kinds of activity ---------------------------------------- */

  function choiceView(questions) {
    return questions.map((question, index) => `
      <fieldset class="question" data-question="${index}">
        <legend><span class="question-number">${t("question", { n: index + 1 })}</span> ${show(question.question)}</legend>
        <div class="options${question.options.every((option) => sayValue(option).length < 16) ? " is-short" : ""}">
          ${question.options.map((option, optionIndex) => `
            <label class="option">
              <input type="radio" name="choice-${index}" value="${optionIndex}">
              <span>${show(option)}</span>
            </label>`).join("")}
        </div>
        <button type="button" class="button small" data-check aria-label="${say("checkQuestion", { n: index + 1 })}">${t("check")}</button>
        <p class="feedback" role="status" data-feedback></p>
      </fieldset>`).join("");
  }

  function choiceStart(panel, questions, saved, score) {
    panel.querySelectorAll("[data-question]").forEach((box) => {
      const index = Number(box.dataset.question);
      const message = box.querySelector("[data-feedback]");
      if (saved[index] !== undefined) box.querySelector(`[value="${saved[index].value}"]`).checked = true;

      const grade = () => {
        const isRight = saved[index].value === questions[index].answer;
        feedback(message, isRight, isRight ? show(questions[index].explanation) : "");
      };
      if (saved[index] && saved[index].checked) grade();

      box.addEventListener("change", (event) => {
        saved[index] = { value: Number(event.target.value), checked: false };
        clear(message);
        score();
      });
      box.querySelector("[data-check]").addEventListener("click", () => {
        if (!saved[index]) {
          notice(message, "chooseFirst");
          return;
        }
        saved[index].checked = true;
        grade();
        score();
      });
    });
  }

  function blankView(questions) {
    const withInput = (sentence, lang, index) => {
      const [before, after] = sentence.split(/_{2,}/);
      const field = `<input class="input blank" data-input autocomplete="off" aria-label="${say("yourAnswer")}">`;
      return `<p lang="${lang}" dir="${lang === "ur" ? "rtl" : "ltr"}">${inline(before, lang)}${field}${inline(after || "", lang)}</p>`;
    };
    return questions.map((question, index) => {
      const { en, ur } = read(question.prompt);
      const useUrdu = mode() === "ur" && ur;
      const other = mode() === "both" && ur ? `<p lang="ur" dir="rtl" class="second-language">${inline(ur, "ur")}</p>` : "";
      return `
        <div class="question" data-question="${index}">
          <p class="question-number">${t("question", { n: index + 1 })}</p>
          ${withInput(useUrdu ? ur : en, useUrdu ? "ur" : "en", index)}
          ${other}
          <button type="button" class="button small" data-check aria-label="${say("checkQuestion", { n: index + 1 })}">${t("check")}</button>
          <p class="feedback" role="status" data-feedback></p>
        </div>`;
    }).join("");
  }

  function blankStart(panel, questions, saved, score) {
    panel.querySelectorAll("[data-question]").forEach((box) => {
      const index = Number(box.dataset.question);
      const input = box.querySelector("[data-input]");
      const message = box.querySelector("[data-feedback]");
      const accepted = (questions[index].answers || []).map(normaliseAnswer);

      const grade = () => {
        const isRight = accepted.includes(normaliseAnswer(saved[index].value));
        const hint = questions[index].hint && sayValue(questions[index].hint);
        feedback(message, isRight, !isRight && hint ? t("hint", { s: hint }) : "");
      };
      if (saved[index]) {
        input.value = saved[index].value;
        if (saved[index].checked) grade();
      }
      const check = () => {
        if (!input.value.trim()) {
          notice(message, "writeFirst");
          return;
        }
        saved[index] = { value: input.value, checked: true, right: accepted.includes(normaliseAnswer(input.value)) };
        grade();
        score();
      };
      input.addEventListener("input", () => {
        saved[index] = { value: input.value, checked: false };
        clear(message);
        score();
      });
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") check();
      });
      box.querySelector("[data-check]").addEventListener("click", check);
    });
  }

  function matchView(pairs) {
    const order = shuffled(pairs.length, pairs.map((pair) => plain(read(pair.right).en)).join("|"));
    return `
      <p class="lead-line">${t("matchHelp")}</p>
      <ul class="match">
        ${pairs.map((pair, index) => `
          <li data-question="${index}">
            <label for="match-${index}">${show(pair.left)}</label>
            <select class="input" id="match-${index}">
              <option value="">${say("choose")}</option>
              ${order.map((option) => `<option value="${option}">${escape(sayValue(pairs[option].right))}</option>`).join("")}
            </select>
            <p class="feedback" data-feedback></p>
          </li>`).join("")}
      </ul>
      <div class="row">
        <button type="button" class="button small" data-check-all>${t("checkAll")}</button>
      </div>
      <p class="feedback" role="status" data-overall></p>`;
  }

  function matchStart(panel, pairs, saved, score) {
    const overall = panel.querySelector("[data-overall]");
    const rows = [...panel.querySelectorAll("[data-question]")];
    rows.forEach((row, index) => {
      const select = row.querySelector("select");
      if (saved[index]) select.value = saved[index].value;
      select.addEventListener("change", () => {
        saved[index] = { value: select.value, checked: false };
        clear(row.querySelector("[data-feedback]"));
        clear(overall);
        score();
      });
    });
    const grade = () => {
      let right = 0;
      rows.forEach((row, index) => {
        const isRight = saved[index] && saved[index].value === String(index);
        if (isRight) right += 1;
        feedback(row.querySelector("[data-feedback]"), isRight);
      });
      const done = right === pairs.length;
      overall.className = `feedback ${done ? "is-right" : "is-notice"}`;
      overall.innerHTML = `${IDC.icon(done ? "check" : "info")} <span>${done ? t("allCorrect") : t("scoreOf", { n: right, t: pairs.length })}</span>`;
    };
    if (rows.length && rows.every((row, index) => saved[index] && saved[index].checked)) grade();
    panel.querySelector("[data-check-all]").addEventListener("click", () => {
      rows.forEach((row, index) => {
        saved[index] = { value: row.querySelector("select").value, checked: true, right: row.querySelector("select").value === String(index) };
      });
      grade();
      score();
    });
  }

  function orderView(activity, saved) {
    if (!saved.order) saved.order = shuffled(activity.steps.length, plain(read(activity.steps[0]).en));
    return `
      <p class="lead-line">${show(activity.instruction)}</p>
      <ol class="order-list" data-list>
        ${saved.order.map((stepIndex) => {
          const step = activity.steps[stepIndex];
          return `
            <li data-step="${stepIndex}">
              <span class="order-text">${show(step)}</span>
              <span class="order-buttons">
                <button type="button" class="round" data-shift="-1" aria-label="${escape(say("moveUp", { s: sayValue(step) }))}">${IDC.icon("up")}</button>
                <button type="button" class="round" data-shift="1" aria-label="${escape(say("moveDown", { s: sayValue(step) }))}">${IDC.icon("down_arrow")}</button>
              </span>
            </li>`;
        }).join("")}
      </ol>
      <div class="row">
        <button type="button" class="button small" data-check-all>${t("checkAll")}</button>
      </div>
      <p class="feedback" role="status" data-overall></p>`;
  }

  function orderStart(panel, activity, saved, score) {
    const list = panel.querySelector("[data-list]");
    const overall = panel.querySelector("[data-overall]");

    const refresh = () => {
      const items = [...list.children];
      saved.order = items.map((item) => Number(item.dataset.step));
      items.forEach((item, index) => {
        item.querySelector('[data-shift="-1"]').disabled = index === 0;
        item.querySelector('[data-shift="1"]').disabled = index === items.length - 1;
      });
    };
    const grade = () => {
      const items = [...list.children];
      const right = items.filter((item, index) => {
        const isRight = Number(item.dataset.step) === index;
        item.classList.toggle("is-right", isRight);
        item.classList.toggle("is-wrong", !isRight);
        return isRight;
      }).length;
      const done = right === items.length;
      overall.className = `feedback ${done ? "is-right" : "is-notice"}`;
      overall.innerHTML = `${IDC.icon(done ? "check" : "info")} <span>${done ? t("allCorrect") : t("scoreOf", { n: right, t: items.length })}</span>`;
      saved.right = done;
    };

    list.addEventListener("click", (event) => {
      const button = event.target.closest("[data-shift]");
      if (!button) return;
      const item = button.closest("li");
      IDC.motion.reorder(list, () => {
        if (button.dataset.shift === "-1") list.insertBefore(item, item.previousElementSibling);
        else list.insertBefore(item.nextElementSibling, item);
      });
      saved.checked = false;
      saved.right = false;
      [...list.children].forEach((other) => other.classList.remove("is-right", "is-wrong"));
      clear(overall);
      refresh();
      score();
      (button.disabled ? item.querySelector("[data-shift]:not(:disabled)") : button).focus();
      announce(say("movedTo", { n: [...list.children].indexOf(item) + 1 }));
    });
    panel.querySelector("[data-check-all]").addEventListener("click", () => {
      saved.checked = true;
      grade();
      score();
    });
    refresh();
    if (saved.checked) grade();
  }

  function shortView(questions) {
    return `
      <p class="lead-line">${t("shortHelp")}</p>
      ${questions.map((question, index) => `
        <div class="question" data-question="${index}">
          <label class="short-question" for="short-${index}"><span class="question-number">${t("question", { n: index + 1 })}</span> ${show(question.question)}</label>
          <textarea class="input" id="short-${index}" rows="3"></textarea>
          <details class="more">
            <summary>${t("showAnswer")}</summary>
            <div class="model-answer"><strong>${t("modelAnswer")}</strong>${showBlocks(question.answer)}</div>
          </details>
        </div>`).join("")}`;
  }

  function shortStart(panel, questions, saved) {
    panel.querySelectorAll("textarea").forEach((area, index) => {
      area.value = saved[index] || "";
      area.addEventListener("input", () => {
        saved[index] = area.value;
      });
    });
  }

  /* --- Putting the activities together ------------------------------------ */

  function start(root, practice, topicId) {
    const kinds = [
      { id: "choice", label: "kindChoice", items: practice.choice, view: choiceView, begin: choiceStart },
      { id: "blanks", label: "kindBlanks", items: practice.blanks, view: blankView, begin: blankStart },
      { id: "match", label: "kindMatch", items: practice.match, view: matchView, begin: matchStart },
      { id: "order", label: "kindOrder", items: practice.order, view: orderView, begin: orderStart },
      { id: "short", label: "kindShort", items: practice.short, view: shortView, begin: shortStart },
    ].filter((kind) => kind.items && (kind.id === "order" || kind.items.length));

    if (!remembered[topicId]) remembered[topicId] = { open: kinds[0].id };
    const memory = remembered[topicId];
    if (!kinds.some((kind) => kind.id === memory.open)) memory.open = kinds[0].id;

    const totals = {
      choice: () => practice.choice.filter((question, index) => memory.choice && memory.choice[index] && memory.choice[index].checked && memory.choice[index].value === question.answer).length,
      blanks: () => practice.blanks.filter((question, index) => memory.blanks && memory.blanks[index] && memory.blanks[index].checked && memory.blanks[index].right).length,
    };

    root.innerHTML = `
      <div class="tabs" role="tablist" aria-label="${say("practiceKinds")}">
        ${kinds.map((kind) => `<button type="button" role="tab" id="tab-${kind.id}" aria-controls="panel-${kind.id}">${t(kind.label)}</button>`).join("")}
      </div>
      ${kinds.map((kind) => {
        if (!memory[kind.id]) memory[kind.id] = {};
        return `
          <div class="tab-panel" role="tabpanel" id="panel-${kind.id}" aria-labelledby="tab-${kind.id}" tabindex="0">
            ${kind.view(kind.items, memory[kind.id])}
            ${kind.id === "short" ? "" : `
              <div class="score-row">
                ${totals[kind.id] ? `<p class="score" data-score="${kind.id}"></p>` : ""}
                <button type="button" class="button quiet small" data-restart="${kind.id}">${IDC.icon("replay")} ${t("tryAgain")}</button>
              </div>`}
          </div>`;
      }).join("")}`;

    const tabs = [...root.querySelectorAll("[role=tab]")];
    const open = (id, moveFocus) => {
      memory.open = id;
      tabs.forEach((tab) => {
        const isOpen = tab.id === `tab-${id}`;
        tab.setAttribute("aria-selected", String(isOpen));
        tab.tabIndex = isOpen ? 0 : -1;
        if (isOpen && moveFocus) tab.focus();
      });
      kinds.forEach((kind) => {
        root.querySelector(`#panel-${kind.id}`).hidden = kind.id !== id;
      });
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => open(tab.id.slice(4)));
      tab.addEventListener("keydown", (event) => {
        const forward = document.documentElement.dir === "rtl" ? "ArrowLeft" : "ArrowRight";
        const backward = forward === "ArrowRight" ? "ArrowLeft" : "ArrowRight";
        const target = { [forward]: index + 1, [backward]: index - 1, Home: 0, End: tabs.length - 1 }[event.key];
        if (target === undefined) return;
        event.preventDefault();
        open(tabs[(target + tabs.length) % tabs.length].id.slice(4), true);
      });
    });

    kinds.forEach((kind) => {
      const panel = root.querySelector(`#panel-${kind.id}`);
      const score = () => {
        const line = panel.querySelector("[data-score]");
        if (line) line.innerHTML = t("scoreOf", { n: totals[kind.id](), t: kind.items.length });
      };
      kind.begin(panel, kind.items, memory[kind.id], score);
      score();
      const restart = panel.querySelector("[data-restart]");
      if (restart) {
        restart.addEventListener("click", () => {
          memory[kind.id] = {};
          start(root, practice, topicId);
          root.querySelector(`#tab-${kind.id}`).focus();
        });
      }
    });
    open(memory.open);
  }

  return { examples, start };
})();
