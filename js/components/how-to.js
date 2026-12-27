/* Visual instructions: how to do an activity, as three small drawings with a few words beside each.
   They belong to the choice "Visual instructions" in the hearing accessibility panel. */
window.IDC = window.IDC || {};

IDC.howTo = (function () {
  "use strict";

  const { t, say } = IDC.i18n;

  // Hand and pencil: Material Symbols (Google, Apache License 2.0). Their tip is placed on x, y.
  const HAND = "M419-80q-28 0-52.5-12T325-126L107-403l19-20q20-21 48-25t52 11l74 45v-328q0-17 11.5-28.5T340-760q17 0 29 11.5t12 28.5v200h299q50 0 85 35t35 85v160q0 66-47 113T640-80H419ZM167-620q-13-22-20-47.5t-7-52.5q0-83 58.5-141.5T340-920q83 0 141.5 58.5T540-720q0 27-7 52.5T513-620l-69-40q8-14 12-28.5t4-31.5q0-50-35-85t-85-35q-50 0-85 35t-35 85q0 17 4 31.5t12 28.5l-69 40Z";
  const PENCIL = "M120-120v-170l528-527q12-11 26.5-17t30.5-6q16 0 31 6t26 18l55 56q12 11 17.5 26t5.5 30q0 16-5.5 30.5T817-647L290-120H120Zm584-528 56-56-56-56-56 56 56 56Z";
  const tool = (path, left, up) => (x, y) => `<path class="d-tool" transform="translate(${x - left * 0.045} ${y + up * 0.045}) scale(0.045)" d="${path}"/>`;
  const hand = tool(HAND, 340, 760);
  const pencil = tool(PENCIL, 120, 120);

  const sheet = '<rect class="d-sheet" x="16" y="10" width="100" height="64" rx="6"/>';
  const row = (y, className = "d-sheet") => `<rect class="${className}" x="16" y="${y}" width="86" height="20" rx="5"/>`;
  const words = (path) => `<path class="d-words" d="${path}"/>`;
  const letters = (x, y, size, value) => `<text class="d-letters" x="${x}" y="${y}" font-size="${size}">${value}</text>`;

  const DRAWINGS = {
    question: `${sheet}<circle class="d-accent" cx="37" cy="32" r="13"/>${letters(37, 39, 19, "?")}${words("M60 26h42M60 38h28M30 58h72")}`,
    choose: `
      ${row(7)}<circle class="d-ring" cx="29" cy="17" r="5"/>${words("M42 17h44")}
      ${row(32, "d-chosen")}<circle class="d-ring" cx="29" cy="42" r="5"/><circle class="d-main" cx="29" cy="42" r="2.7"/>${words("M42 42h32")}
      ${row(57)}<circle class="d-ring" cx="29" cy="67" r="5"/>${words("M42 67h44")}${hand(90, 44)}`,
    check: `<rect class="d-main" x="16" y="20" width="86" height="36" rx="7"/><path class="d-light" d="M31 38l8 8 14-16M66 38h22"/>${hand(88, 46)}`,
    blank: `${words("M12 42h24M100 42h20")}<rect class="d-chosen" x="44" y="26" width="48" height="32" rx="5"/><path class="d-ink" d="M52 46q3.500-10 7 0t7 0"/>${pencil(71, 48)}`,
    list: `
      ${row(5)}${words("M28 15h36")}<path class="d-ink" d="M83 12.500l5 5 5-5"/>
      <rect class="d-sheet" x="16" y="30" width="86" height="49" rx="5"/><rect class="d-wash" x="18" y="46" width="82" height="16"/>
      ${words("M28 39h44M28 54h30M28 70h48")}${hand(80, 56)}`,
    move: `
      ${row(7)}${words("M28 17h42")}${row(32, "d-chosen")}${words("M28 42h30")}${row(57)}${words("M28 67h42")}
      <circle class="d-accent" cx="86" cy="42" r="14"/><path class="d-ink" d="M86 50V34m-6 6l6-6 6 6"/>${hand(101, 48)}`,
    word: `<rect class="d-sheet" x="26" y="12" width="80" height="60" rx="6"/>${letters(66, 46, 30, "Aa")}${words("M46 60h40")}`,
    write: `${sheet}${words("M30 26h58M30 40h72")}<path class="d-ink" d="M30 58q4-10 8 0t8 0 8 0"/>${pencil(60, 59)}`,
    compare: `
      <rect class="d-sheet" x="8" y="14" width="48" height="56" rx="6"/>${words("M18 28h28M18 42h20M18 56h26")}
      <rect class="d-chosen" x="76" y="14" width="48" height="56" rx="6"/>${words("M86 28h28M86 42h20M86 56h26")}
      <circle class="d-accent" cx="66" cy="42" r="13"/><path class="d-ink" d="M60 38.500h12M60 45.500h12"/>`,
    dictionary: `
      <path class="d-sheet" d="M66 18Q52 9 16 11v54q36-2 50 8 14-10 50-8V11Q80 9 66 18z"/><path class="d-ink" d="M66 18v55"/>
      ${letters(33, 34, 19, "A")}${letters(98, 34, 19, "Z")}${words("M28 44h26M28 55h26M78 44h14")}
      <circle class="d-lens" cx="96" cy="54" r="12"/><path class="d-ink" d="M105 63l11 11"/>`,
    boxes: `
      ${words("M10 17h26M10 42h26M10 67h26")}<rect class="d-sheet" x="46" y="7" width="74" height="20" rx="4"/>
      <rect class="d-chosen" x="46" y="32" width="74" height="20" rx="4"/><rect class="d-sheet" x="46" y="57" width="74" height="20" rx="4"/>
      ${words("M56 17h40")}<path class="d-ink" d="M55 45q3-8 6 0t6 0"/>${pencil(72, 46)}`,
    teacher: `
      <rect class="d-sheet" x="8" y="10" width="72" height="50" rx="5"/>${words("M20 24h34M20 36h26")}<path class="d-tick" d="M50 44l7 7 14-17"/>
      <circle class="d-main" cx="104" cy="32" r="11"/><path class="d-main" d="M84 78q0-29 20-29t20 29z"/>`,
    paper: `${sheet}${letters(51, 37, 19, "1 ÷ 2")}<path class="d-ink" d="M29 59h40"/>${pencil(75, 60)}`,
    steps: `
      <path class="d-ink" d="M29 13v46"/><circle class="d-main" cx="29" cy="13" r="10"/><circle class="d-main" cx="29" cy="38" r="10"/><circle class="d-later" cx="29" cy="63" r="10"/>
      <text class="d-letters is-light" x="29" y="18" font-size="14">1</text><text class="d-letters is-light" x="29" y="43" font-size="14">2</text>${letters(29, 68, 14, "3")}
      ${words("M50 13h56M50 38h40M50 63h18")}${hand(76, 50)}`,
  };

  // What to do in each kind of activity: a drawing and its words.
  const STEPS = {
    choice: [["question", "doQuestion"], ["choose", "doChoose"], ["check", "doCheck"]],
    blanks: [["question", "doQuestion"], ["blank", "doBlank"], ["check", "doCheck"]],
    match: [["question", "doQuestion"], ["list", "doList"], ["check", "doCheckAll"]],
    order: [["steps", "doRead"], ["move", "doMove"], ["check", "doCheckAll"]],
    words: [["word", "doWord"], ["blank", "doMeaning"], ["compare", "doCompare"]],
    dictionary: [["dictionary", "doDictionary"], ["boxes", "doBoxes"], ["teacher", "doTeacher"]],
    short: [["question", "doQuestion"], ["write", "doAnswer"], ["compare", "doModel"]],
    examples: [["paper", "doPaper"], ["steps", "doSteps"], ["compare", "doYours"]],
  };

  return function howTo(kind) {
    return `
      <ol class="how-to no-print" data-when="instructions" aria-label="${say("howTo")}">
        ${STEPS[kind].map(([drawing, label], place) => `
          <li style="--place:${place}"><svg viewBox="0 0 132 84" aria-hidden="true" focusable="false">${DRAWINGS[drawing]}</svg><span>${t(label)}</span></li>`).join("")}
      </ol>`;
  };
})();
