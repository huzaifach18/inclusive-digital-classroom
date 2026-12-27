/* Worked examples and practice activities.
   Feedback is added next to the question that was checked. Nothing else on the page is redrawn,
   so keyboard and screen reader users never lose their place. */
window.IDC = window.IDC || {};

IDC.practice = (function () {
  "use strict";

  const { escape, inline, isAnswer, plain } = IDC.text;
  const { t, say, show, showBlocks, sayValue, read, mode } = IDC.i18n;
  const { hasContent } = IDC.store;
  const { howTo, icon } = IDC;

  /* Answers and opened steps are remembered while the page is open, so changing language keeps them. */
  const remembered = {};
  const openedSteps = {};

  // Tells screen reader users what changed, without moving their focus.
  function announce(message) {
    const region = document.getElementById("announcer");
    region.textContent = "";
    window.setTimeout(() => {
      region.textContent = message;
    }, 60);
  }

  // The written instruction, for students who have switched the drawings off.
  const help = (key) => `<p class="lead-line" data-unless="instructions">${t(key)}</p>`;

  /* --- Worked examples --------------------------------------------------- */

  function examples(root, list, topicId) {
    const hasParts = list.some((example) => hasContent(example.part));
    const isNewPart = (example, index) => hasContent(example.part) && (!index || sayValue(list[index - 1].part) !== sayValue(example.part));
    const heading = hasParts ? "h4" : "h3";

    root.innerHTML = `
      ${howTo("examples")}
      ${help("tryFirst")}
      ${list.map((example, index) => `
        ${isNewPart(example, index) ? `<h3 class="example-part">${show(example.part)}</h3>` : ""}
        <article class="example" data-example>
          <${heading} class="example-name">${t("example", { n: index + 1 })}</${heading}>
          <div class="example-question">${showBlocks(example.question)}</div>
          <ol class="steps" data-steps>
            ${example.steps.map((step) => `
              <li hidden tabindex="-1">
                <div class="step-words">${showBlocks(step.text)}</div>
                ${step.math ? `<div class="step-sum"><span class="sum">${inline(step.math, "en")}</span></div>` : ""}
              </li>`).join("")}
            ${hasContent(example.answer) ? `<li class="is-answer" hidden tabindex="-1">${icon("check")}<strong>${t("answer")}</strong> ${show(example.answer)}</li>` : ""}
          </ol>
          <div class="row no-print">
            <button type="button" class="button small" data-next></button>
            <button type="button" class="button quiet small" data-all>${t("showAllSteps")}</button>
            <button type="button" class="button quiet small" data-again data-when="replay" hidden>${icon("replay")} ${t("watchSteps")}</button>
            <button type="button" class="button quiet small" data-hide hidden>${t("hideSteps")}</button>
          </div>
        </article>`).join("")}`;

    const opened = openedSteps[topicId] || (openedSteps[topicId] = []);
    root.querySelectorAll("[data-example]").forEach((article, index) => startExample(article, index, opened));
  }

  function startExample(article, place, opened) {
    const steps = [...article.querySelectorAll("[data-steps] > li")];
    const [next, all, again, hide] = ["next", "all", "again", "hide"].map((name) => article.querySelector(`[data-${name}]`));
    const STEP_TIME = 2200;
    let shown = opened[place] || 0;
    let timer = 0;
    if (!steps.length) {
      next.parentElement.hidden = true;
      return;
    }

    // Steps that open together appear one after another.
    const update = (from = shown - 1) => {
      steps.forEach((step, index) => {
        step.hidden = index >= shown;
        step.style.setProperty("--place", String(Math.max(0, index - from)));
      });
      const done = shown === steps.length;
      next.innerHTML = t(steps[shown] && steps[shown].classList.contains("is-answer") ? "showAnswer" : "showNextStep");
      next.hidden = done;
      all.hidden = done;
      again.hidden = !done;
      hide.hidden = shown === 0;
    };
    const showTo = (count, from) => {
      window.clearTimeout(timer);
      shown = count;
      opened[place] = count;
      update(from);
    };
    // Shows the steps again at a calm pace, one at a time.
    const play = () => {
      if (!article.isConnected || shown === steps.length) return;
      showTo(shown + 1);
      timer = window.setTimeout(play, STEP_TIME);
    };

    next.addEventListener("click", () => {
      showTo(shown + 1);
      steps[shown - 1].focus({ preventScroll: true });
      if (shown === steps.length) announce(say("allStepsShown"));
    });
    all.addEventListener("click", () => {
      const first = shown;
      showTo(steps.length, first);
      steps[first].focus({ preventScroll: true });
    });
    again.addEventListener("click", () => {
      showTo(0);
      play();
      all.focus();
    });
    hide.addEventListener("click", () => {
      showTo(0);
      next.focus();
    });
    update();
  }

  /* --- Shared pieces ----------------------------------------------------- */

  function setFeedback(element, kind, html) {
    const symbol = { right: "check", wrong: "cross", notice: "info" }[kind];
    element.className = `feedback is-${kind}`;
    element.innerHTML = `${icon(symbol)} <span>${html}</span>`;
  }

  function clear(element) {
    element.className = "feedback";
    element.innerHTML = "";
  }

  const verdict = (isRight) => t(isRight ? "correct" : "notCorrect");
  const checkButton = (index) => `<button type="button" class="button small" data-check aria-label="${say("checkQuestion", { n: index + 1 })}">${t("check")}</button>`;
  const checkAllButton = () => `<button type="button" class="button small" data-check-all>${t("checkAll")}</button>`;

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

  /* --- The kinds of activity ------------------------------------------------
     view(items, id, saved)              the inside of the activity, as HTML
     begin(panel, items, saved, tools)   makes it work
     tools.result(isRight, right)        tells what an answer was, and how many are right now
     tools.lookAgain()                   links to the parts of the lesson that explain it */

  function choiceView(questions, id) {
    return questions.map((question, index) => `
      <fieldset class="question" data-question="${index}">
        <legend><span class="question-number">${t("question", { n: index + 1 })}</span> ${show(question.question)}</legend>
        <div class="options${question.options.length === 3 ? " is-three" : question.options.every((option) => sayValue(option).length < 16) ? " is-short" : ""}">
          ${question.options.map((option, optionIndex) => `
            <label class="option">
              <input type="radio" name="${id}-${index}" value="${optionIndex}">
              <span>${show(option)}</span>
            </label>`).join("")}
        </div>
        ${checkButton(index)}
        <p class="feedback" role="status" data-feedback></p>
      </fieldset>`).join("");
  }

  function choiceStart(panel, questions, saved, tools) {
    const isRight = (index) => Boolean(saved[index] && saved[index].checked && saved[index].value === questions[index].answer);
    const count = () => questions.filter((question, index) => isRight(index)).length;
    const update = () => tools.score(count(), questions.length);

    panel.querySelectorAll("[data-question]").forEach((box, index) => {
      const message = box.querySelector("[data-feedback]");
      const grade = () => {
        const right = isRight(index);
        setFeedback(message, right ? "right" : "wrong", `${verdict(right)} ${right ? show(questions[index].explanation) : tools.lookAgain()}`);
      };
      if (saved[index]) {
        box.querySelector(`[value="${saved[index].value}"]`).checked = true;
        if (saved[index].checked) grade();
      }
      box.addEventListener("change", (event) => {
        saved[index] = { value: Number(event.target.value), checked: false };
        clear(message);
        update();
      });
      box.querySelector("[data-check]").addEventListener("click", () => {
        if (!saved[index]) {
          setFeedback(message, "notice", t("chooseFirst"));
          return;
        }
        saved[index].checked = true;
        grade();
        update();
        tools.result(isRight(index), count() === questions.length);
      });
    });
    update();
  }

  function blankView(questions) {
    const withInput = (sentence, lang) => {
      const [before, after] = sentence.split(/_{2,}/);
      const field = `<input class="input blank" data-input dir="auto" autocomplete="off" aria-label="${say("yourAnswer")}">`;
      return `<p lang="${lang}" dir="${lang === "ur" ? "rtl" : "ltr"}">${inline(before, lang)}${field}${inline(after || "", lang)}</p>`;
    };
    return questions.map((question, index) => {
      const { en, ur } = read(question.prompt);
      const lang = (mode() === "ur" && ur) || !en ? "ur" : "en";
      const other = mode() === "both" && en && ur ? `<p lang="ur" dir="rtl" class="second-language">${inline(ur, "ur")}</p>` : "";
      return `
        <div class="question" data-question="${index}">
          <p class="question-number">${t("question", { n: index + 1 })}</p>
          ${withInput(lang === "ur" ? ur : en, lang)}
          ${other}
          ${checkButton(index)}
          <p class="feedback" role="status" data-feedback></p>
        </div>`;
    }).join("");
  }

  function blankStart(panel, questions, saved, tools) {
    const isRight = (index) => Boolean(saved[index] && saved[index].checked && questions[index].answers.some((answer) => isAnswer(saved[index].value, answer)));
    const count = () => questions.filter((question, index) => isRight(index)).length;
    const update = () => tools.score(count(), questions.length);

    panel.querySelectorAll("[data-question]").forEach((box, index) => {
      const input = box.querySelector("[data-input]");
      const message = box.querySelector("[data-feedback]");
      const grade = () => {
        const right = isRight(index);
        const hint = hasContent(questions[index].hint) ? t("hint", { s: sayValue(questions[index].hint) }) : "";
        setFeedback(message, right ? "right" : "wrong", `${verdict(right)} ${right ? "" : `${hint} ${tools.lookAgain()}`}`);
      };
      if (saved[index]) {
        input.value = saved[index].value;
        if (saved[index].checked) grade();
      }
      const check = () => {
        if (!input.value.trim()) {
          setFeedback(message, "notice", t("writeFirst"));
          return;
        }
        saved[index] = { value: input.value, checked: true };
        grade();
        update();
        tools.result(isRight(index), count() === questions.length);
      };
      input.addEventListener("input", () => {
        saved[index] = { value: input.value, checked: false };
        clear(message);
        update();
      });
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") check();
      });
      box.querySelector("[data-check]").addEventListener("click", check);
    });
    update();
  }

  function matchView(pairs, id) {
    const order = shuffled(pairs.length, pairs.map((pair) => plain(read(pair.right).en)).join("|"));
    return `
      ${help("matchHelp")}
      <ul class="match">
        ${pairs.map((pair, index) => `
          <li data-question="${index}">
            <label for="${id}-${index}">${show(pair.left)}</label>
            <select class="input" id="${id}-${index}">
              <option value="">${say("choose")}</option>
              ${order.map((option) => `<option value="${option}">${escape(sayValue(pairs[option].right))}</option>`).join("")}
            </select>
            <p class="feedback" data-feedback></p>
          </li>`).join("")}
      </ul>
      <div class="row">${checkAllButton()}</div>
      <p class="feedback" role="status" data-overall></p>`;
  }

  function matchStart(panel, pairs, saved, tools) {
    const overall = panel.querySelector("[data-overall]");
    const rows = [...panel.querySelectorAll("[data-question]")];

    const grade = () => {
      const right = rows.filter((row, index) => {
        const isRight = saved.values[index] === String(index);
        setFeedback(row.querySelector("[data-feedback]"), isRight ? "right" : "wrong", verdict(isRight));
        return isRight;
      }).length;
      const isDone = right === pairs.length;
      setFeedback(overall, isDone ? "right" : "notice", isDone ? t("allCorrect") : `${t("scoreOf", { n: right, t: pairs.length })} ${tools.lookAgain()}`);
      return isDone;
    };

    saved.values = saved.values || pairs.map(() => "");
    rows.forEach((row, index) => {
      const select = row.querySelector("select");
      select.value = saved.values[index];
      select.addEventListener("change", () => {
        saved.values[index] = select.value;
        saved.checked = false;
        clear(row.querySelector("[data-feedback]"));
        clear(overall);
      });
    });
    panel.querySelector("[data-check-all]").addEventListener("click", () => {
      saved.checked = true;
      const isDone = grade();
      tools.result(isDone, isDone);
    });
    if (saved.checked) grade();
  }

  function orderView(steps, id, saved) {
    if (!saved.order) saved.order = shuffled(steps.length, plain(read(steps[0]).en));
    return `
      <ol class="order-list" data-list>
        ${saved.order.map((stepIndex) => {
          const step = steps[stepIndex];
          return `
            <li data-step="${stepIndex}">
              <span class="order-text">${show(step)}</span>
              <span class="order-buttons">
                <button type="button" class="round" data-shift="-1" aria-label="${escape(say("moveUp", { s: sayValue(step) }))}">${icon("up")}</button>
                <button type="button" class="round" data-shift="1" aria-label="${escape(say("moveDown", { s: sayValue(step) }))}">${icon("down_arrow")}</button>
              </span>
            </li>`;
        }).join("")}
      </ol>
      <div class="row">${checkAllButton()}</div>
      <p class="feedback" role="status" data-overall></p>`;
  }

  function orderStart(panel, steps, saved, tools) {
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
      const right = [...list.children].filter((item, index) => {
        const isRight = Number(item.dataset.step) === index;
        item.classList.toggle("is-right", isRight);
        item.classList.toggle("is-wrong", !isRight);
        return isRight;
      }).length;
      const isDone = right === steps.length;
      setFeedback(overall, isDone ? "right" : "notice", isDone ? t("allCorrect") : `${t("scoreOf", { n: right, t: steps.length })} ${tools.lookAgain()}`);
      return isDone;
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
      [...list.children].forEach((other) => other.classList.remove("is-right", "is-wrong"));
      clear(overall);
      refresh();
      (button.disabled ? item.querySelector("[data-shift]:not(:disabled)") : button).focus();
      announce(say("movedTo", { n: [...list.children].indexOf(item) + 1 }));
    });
    panel.querySelector("[data-check-all]").addEventListener("click", () => {
      saved.checked = true;
      const isDone = grade();
      tools.result(isDone, isDone);
    });
    refresh();
    if (saved.checked) grade();
  }

  // Small differences in typing, such as "دل کشی" and "دلکشی", do not make a meaning wrong.
  const sameWord = (text) => text.normalize("NFKC").toLowerCase()
    .replace(/[\u064b-\u0652\u0670\u200c\s]/g, "").replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/ه/g, "ہ");
  const meaningsOf = ({ meaning }) => [read(meaning).ur, read(meaning).en].join("،").split(/[،,/|]/).map(sameWord).filter(Boolean);

  function wordsView(items, id) {
    return `
      ${help("wordsHelp")}
      <ul class="word-list">
        ${items.map((item, index) => `
          <li data-question="${index}">
            <label for="${id}-${index}">${show(item.word)}</label>
            <input class="input" id="${id}-${index}" dir="auto" autocomplete="off" spellcheck="false">
            <p class="feedback" data-feedback></p>
          </li>`).join("")}
      </ul>
      <div class="row">
        ${checkAllButton()}
        ${items.some((item) => hasContent(item.meaning)) ? `<button type="button" class="button quiet small" data-show-all>${t("showMeanings")}</button>` : ""}
      </div>
      <p class="feedback" role="status" data-overall></p>`;
  }

  // Another word can mean the same, so a meaning that is not in the list is compared, not marked wrong.
  function wordsStart(panel, items, saved, tools) {
    const overall = panel.querySelector("[data-overall]");
    const rows = [...panel.querySelectorAll("[data-question]")];
    saved.values = saved.values || items.map(() => "");

    const isRight = (index) => meaningsOf(items[index]).includes(sameWord(saved.values[index]));
    const grade = () => {
      rows.forEach((row, index) => {
        const message = row.querySelector("[data-feedback]");
        const isWritten = saved.values[index].trim();
        if (!hasContent(items[index].meaning) || (!isWritten && !saved.showAll)) clear(message);
        else if (isWritten && isRight(index)) setFeedback(message, "right", `${t("correct")} ${show(items[index].meaning)}`);
        else setFeedback(message, "notice", `${isWritten ? t("compareWith") : ""} ${show(items[index].meaning)}`);
      });
      const isDone = rows.every((row, index) => isRight(index));
      if (isDone) setFeedback(overall, "right", t("allCorrect"));
      else if (saved.showAll || saved.values.some((value) => value.trim())) setFeedback(overall, "notice", t("compareHelp"));
      else setFeedback(overall, "notice", t("writeFirst"));
      return isDone;
    };

    rows.forEach((row, index) => {
      const input = row.querySelector("input");
      input.value = saved.values[index];
      input.addEventListener("input", () => {
        saved.values[index] = input.value;
        saved.checked = false;
        clear(row.querySelector("[data-feedback]"));
        clear(overall);
      });
    });
    panel.querySelectorAll("[data-check-all], [data-show-all]").forEach((button) => {
      button.addEventListener("click", () => {
        saved.checked = true;
        saved.showAll = "showAll" in button.dataset;
        if (grade()) tools.result(true, true);
      });
    });
    if (saved.checked) grade();
  }

  const DICTIONARY_FIELDS = ["spelling", "meaning", "pronunciation", "partOfSpeech", "exampleSentence"];

  function dictionaryView(words, id) {
    return `
      ${help("dictionaryHelp")}
      ${words.map((word, index) => `
        <fieldset class="dictionary-word">
          <legend>${show(word)}</legend>
          ${DICTIONARY_FIELDS.map((field) => `
            <div class="field is-${field}">
              <label for="${id}-${index}-${field}">${t(field)}</label>
              <input class="input" id="${id}-${index}-${field}" data-box="${index}-${field}" dir="auto" autocomplete="off">
            </div>`).join("")}
        </fieldset>`).join("")}`;
  }

  function dictionaryStart(panel, words, saved) {
    panel.querySelectorAll("[data-box]").forEach((input) => {
      input.value = saved[input.dataset.box] || "";
      input.addEventListener("input", () => {
        saved[input.dataset.box] = input.value;
      });
    });
  }

  function shortView(questions, id) {
    return `
      ${help("shortHelp")}
      ${questions.map((question, index) => `
        <div class="question" data-question="${index}">
          <label class="short-question" for="${id}-${index}"><span class="question-number">${t("question", { n: index + 1 })}</span> ${show(question.question)}</label>
          <textarea class="input" id="${id}-${index}" rows="3" dir="auto"></textarea>
          ${hasContent(question.answer) ? `
            <details class="more">
              <summary>${t("showAnswer")}</summary>
              <div class="model-answer"><strong>${t("modelAnswer")}</strong>${showBlocks(question.answer)}</div>
            </details>` : ""}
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

  const KINDS = {
    choice: { label: "kindChoice", view: choiceView, begin: choiceStart, hasScore: true, canRestart: true },
    blanks: { label: "kindBlanks", view: blankView, begin: blankStart, hasScore: true, canRestart: true },
    match: { label: "kindMatch", view: matchView, begin: matchStart, canRestart: true },
    order: { label: "kindOrder", view: orderView, begin: orderStart, canRestart: true },
    words: { label: "kindWords", view: wordsView, begin: wordsStart, canRestart: true },
    dictionary: { label: "kindDictionary", view: dictionaryView, begin: dictionaryStart },
    short: { label: "kindShort", view: shortView, begin: shortStart },
  };

  /* --- Going back to an explanation and returning to the question ---------- */

  // place: the question that was answered, or the whole activity when all of it was checked at once.
  function offerReturn(place) {
    document.querySelectorAll("[data-return]").forEach((button) => button.remove());
    const words = place.dataset.question ? t("backToQuestion", { n: Number(place.dataset.question) + 1 }) : t("backToActivity");
    place.closest(".lesson").insertAdjacentHTML("beforeend", `<button type="button" class="button return-button no-print" data-return>${icon("undo")} ${words}</button>`);
    const button = document.querySelector("[data-return]");
    button.addEventListener("click", () => {
      place.scrollIntoView({ behavior: IDC.motion.isOn() ? "smooth" : "auto", block: place.dataset.question ? "center" : "start" });
      (place.querySelector("input:checked") || place.querySelector("input, select, button")).focus({ preventScroll: true });
    });

    // The button goes away when the student is back at the question.
    let hasLeft = false;
    const watcher = new IntersectionObserver(([entry]) => {
      hasLeft = hasLeft || !entry.isIntersecting;
      if (hasLeft && entry.isIntersecting) {
        watcher.disconnect();
        button.remove();
      }
    }, { rootMargin: "-25% 0px" });
    watcher.observe(place);
  }

  /* --- Putting the activities together --------------------------------------
     sections: the parts of this lesson that explain it, as [id, label, address]. */

  const LETTERS = { en: [..."ABCDEFGHIJ"], ur: ["الف", "ب", "ج", "د", "ہ", "و", "ز", "ح", "ط", "ی"] };

  function start(root, activities, topicId, sections) {
    const memory = remembered[topicId] || (remembered[topicId] = { open: 0, saved: [] });
    if (memory.open >= activities.length) memory.open = 0;
    const letter = (index) => LETTERS[IDC.i18n.main()][index] || String(index + 1);
    const isAlone = activities.length === 1;

    const lookAgain = () => (sections.length ? `
      <span class="look-again no-print" data-when="replay">${t("lookAgain")}
        ${sections.map(([id, label, address]) => `<a href="${address}" data-section-link="${id}" data-look-again>${t(label)}</a>`).join(" ")}</span>` : "");

    root.innerHTML = `
      ${isAlone ? "" : `
        <div class="tabs" role="tablist" aria-label="${say("activities")}">
          ${activities.map(({ kind }, index) => `<button type="button" role="tab" id="tab-${index}" aria-controls="panel-${index}"><span class="tab-letter">${letter(index)}</span> ${t(KINDS[kind].label)}</button>`).join("")}
        </div>`}
      ${activities.map((activity, index) => `<div class="tab-panel" id="panel-${index}" ${isAlone ? "" : `role="tabpanel" aria-labelledby="tab-${index}" tabindex="0"`}></div>`).join("")}`;

    const drawPanel = (index) => {
      const { kind: name, title, items } = activities[index];
      const kind = KINDS[name];
      const panel = root.querySelector(`#panel-${index}`);
      const saved = memory.saved[index] || (memory.saved[index] = {});
      const heading = hasContent(title) ? show(title) : t(kind.label);
      panel.innerHTML = `
        <h3 class="activity-name">${isAlone ? "" : `<span class="activity-letter">${t("activity", { n: letter(index) })}</span> `}<span>${heading}</span></h3>
        ${howTo(name)}
        ${kind.view(items, `activity-${index}`, saved)}
        ${kind.canRestart ? `
          <div class="score-row">
            ${kind.hasScore ? '<p class="score" data-score></p>' : ""}
            <button type="button" class="button quiet small" data-restart>${icon("replay")} ${t("tryAgain")}</button>
          </div>` : ""}`;
      kind.begin(panel, items, saved, {
        lookAgain,
        score: (right, total) => {
          panel.querySelector("[data-score]").innerHTML = t("scoreOf", { n: right, t: total });
        },
        result: (isRight, isAllRight) => IDC.alerts.show(isRight ? "right" : "wrong", isAllRight ? t("allCorrect") : verdict(isRight)),
      });
    };
    activities.forEach((activity, index) => drawPanel(index));

    const tabs = [...root.querySelectorAll("[role=tab]")];
    const open = (index, moveFocus) => {
      memory.open = index;
      tabs.forEach((tab, place) => {
        tab.setAttribute("aria-selected", String(place === index));
        tab.tabIndex = place === index ? 0 : -1;
      });
      activities.forEach((activity, place) => {
        root.querySelector(`#panel-${place}`).hidden = place !== index;
      });
      if (moveFocus) tabs[index].focus();
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => open(index));
      tab.addEventListener("keydown", (event) => {
        const forward = getComputedStyle(root).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
        const backward = forward === "ArrowRight" ? "ArrowLeft" : "ArrowRight";
        const target = { [forward]: index + 1, [backward]: index - 1, Home: 0, End: tabs.length - 1 }[event.key];
        if (target === undefined) return;
        event.preventDefault();
        open((target + tabs.length) % tabs.length, true);
      });
    });
    open(memory.open);

    root.addEventListener("click", (event) => {
      if (event.target.closest("[data-look-again]")) offerReturn(event.target.closest("[data-question]") || event.target.closest(".tab-panel"));
      if (!event.target.closest("[data-restart]")) return;
      const index = memory.open;
      memory.saved[index] = {};
      drawPanel(index);
      root.querySelector(`#panel-${index} .activity-name`).scrollIntoView({ block: "nearest" });
      (tabs[index] || root.querySelector("input, select, textarea, button")).focus({ preventScroll: true });
    });
  }

  return { examples, start };
})();
