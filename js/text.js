/* Text helpers used on every page: safe HTML, fractions and roots, simple formatting, numbers. */
window.IDC = window.IDC || {};

IDC.text = (function () {
  "use strict";

  const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

  function escape(value) {
    return String(value === null || value === undefined ? "" : value).replace(/[&<>"']/g, (char) => ENTITIES[char]);
  }

  /* --- Fractions, roots and sums ------------------------------------------- */

  const FRACTION = /\{([\w√π]+)\/([\w√π]+)\}/g;
  const ROOT = /√(\d+|π)/g;
  const REPEATING = /(\.\d*)\{(\d+)\}/g;
  const spokenRoot = (text, lang) => text.replace(ROOT, lang === "ur" ? "جذر $1" : "root $1");

  // {1/8} in any lesson text becomes a stacked fraction that is read aloud as words.
  function fraction(top, bottom, lang) {
    const spoken = spokenRoot(`${top} ${lang === "ur" ? "بٹا" : "over"} ${bottom}`, lang);
    return `<span class="frac" role="img" aria-label="${spoken}"><span>${top}</span><span>${bottom}</span></span>`;
  }

  // √16 is drawn with the line of the root sign over the number.
  const ROOT_SIGN = '<svg viewBox="0 0 11 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0 12.5l2.6-1.7 3 7.2L10.6 1"/></svg>';
  const root = (number, lang) => `<span class="root" role="img" aria-label="${lang === "ur" ? "جذر" : "root"} ${number}">${ROOT_SIGN}<span>${number}</span></span>`;

  // 0.{6} gets a line over the digits that repeat for ever.
  const repeating = (start, digits, lang) => `${start}<span class="repeating" role="img" aria-label="${digits} ${lang === "ur" ? "بار بار" : "repeating"}">${digits}</span>`;

  // Numbers and sums such as "−2", "0.333...", "√2 = 1.41421..." and "12,00,000 − 1,50,000" keep their
  // left-to-right order inside Urdu.
  const NUMBER = "(?:Rs\\.\\s?)?[−-]?(?:\\{[\\w√π]+\\/[\\w√π]+\\}|√?(?:π|\\d(?:[\\d,]*\\d)?(?:\\.(?:\\d*\\{\\d+\\}|\\d+))?)(?:\\.{3}|…)?)";
  const SUM = new RegExp(`${NUMBER}(?:\\s?[:×÷+−=]\\s?${NUMBER})*`, "g");

  // A plain whole number needs no help, and neither does the end of a range such as 9-12.
  const holdOrder = (words, hold) => words.replace(SUM, (sum, start) => (/^\d+$/.test(sum) || /\d$/.test(words.slice(0, start)) ? sum : hold(sum)));

  function inline(value, lang) {
    let html = escape(value).replace(/Rs\.\s(?=\d)/g, "Rs.\u00a0");
    if (lang === "ur") {
      // Every second piece is the address of a link, which has to stay as it is.
      html = html.split(/(\]\(https:[^\s)]*\))/).map((piece, index) => (index % 2 ? piece : holdOrder(piece, (sum) => `<bdi dir="ltr">${sum}</bdi>`))).join("");
    }
    return html
      .replace(FRACTION, (whole, top, bottom) => fraction(top, bottom, lang))
      .replace(ROOT, (whole, number) => root(number, lang))
      .replace(REPEATING, (whole, start, digits) => repeating(start, digits, lang))
      .replace(/`([^`]+)`/g, '<bdi class="formula" dir="ltr">$1</bdi>')
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  }

  // The same text without any formatting, for labels, menus and captions. Inside Urdu, two invisible
  // characters around a number or sum do what <bdi> does on the page.
  function plain(value, lang) {
    const words = String(value === null || value === undefined ? "" : value);
    return (lang === "ur" ? holdOrder(words, (sum) => `\u2066${sum}\u2069`) : words)
      .replace(FRACTION, "$1/$2")
      .replace(REPEATING, (whole, start, digits) => `${start}${digits.repeat(digits.length < 3 ? 3 : 2)}...`)
      .replace(/`([^`]+)`/g, lang === "ur" ? "\u2066$1\u2069" : "$1")
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, "$1");
  }

  /* --- Simple formatting for longer text ---------------------------------
     Blank line = new paragraph      ## Heading        ### Smaller heading
     - item = bullet list            1. item = numbered list
     | a | b | = table row (first row is the heading row)
     > text = note                   ______ = a line to write on
     ----------------------------------------------------------------------- */
  const BULLET = /^[-•]\s+/;
  const NUMBERED = /^[\d۰-۹]+[.۔]\s+/;

  function bullets(items, lang) {
    return items.length ? `<ul>${items.map((item) => `<li>${inline(item, lang)}</li>`).join("")}</ul>` : "";
  }

  // level: the size of "## Heading" on the page where the text appears (2 = h2, 3 = h3).
  function blocks(value, lang, level = 3) {
    const lines = String(value || "").replace(/\r\n?/g, "\n").split("\n");
    const html = [];
    let index = 0;

    const collect = (pattern) => {
      const items = [];
      while (index < lines.length && pattern.test(lines[index].trim())) {
        items.push(lines[index].trim().replace(pattern, ""));
        index += 1;
      }
      return items;
    };

    while (index < lines.length) {
      const line = lines[index].trim();
      if (!line) {
        index += 1;
      } else if (/^###\s+/.test(line)) {
        html.push(`<h${level + 1}>${inline(line.replace(/^###\s+/, ""), lang)}</h${level + 1}>`);
        index += 1;
      } else if (/^##\s+/.test(line)) {
        html.push(`<h${level}>${inline(line.replace(/^##\s+/, ""), lang)}</h${level}>`);
        index += 1;
      } else if (BULLET.test(line)) {
        html.push(bullets(collect(BULLET), lang));
      } else if (NUMBERED.test(line)) {
        const first = parseInt(westernDigits(line), 10);
        const entries = [];
        while (index < lines.length && NUMBERED.test(lines[index].trim())) {
          const entry = inline(lines[index].trim().replace(NUMBERED, ""), lang);
          index += 1;
          // Bullets straight after a numbered line belong to it.
          entries.push(`<li>${entry}${bullets(collect(BULLET), lang)}</li>`);
        }
        html.push(`<ol${first === 1 ? "" : ` start="${first}"`}>${entries.join("")}</ol>`);
      } else if (/^>\s?/.test(line)) {
        html.push(`<p class="note">${collect(/^>\s?/).map((item) => inline(item, lang)).join("<br>")}</p>`);
      } else if (/^\|/.test(line)) {
        html.push(table(collect(/^\|/), lang));
      } else if (/^_{6,}$/.test(line)) {
        // The question and its writing lines stay on the same printed page.
        const count = collect(/^_{6,}$/).length;
        html.push(`<div class="keep">${html.pop() || ""}${'<div class="write-line"></div>'.repeat(count)}</div>`);
      } else {
        const paragraph = [];
        while (index < lines.length && lines[index].trim() && !/^(#{2,3}\s|[-•]\s|[\d۰-۹]+[.۔]\s|>|\||_{6,}$)/.test(lines[index].trim())) {
          paragraph.push(inline(lines[index].trim(), lang));
          index += 1;
        }
        html.push(`<p>${paragraph.join("<br>")}</p>`);
      }
    }
    return html.join("");
  }

  function table(rows, lang) {
    const cells = rows
      .map((row) => row.replace(/\|\s*$/, "").split("|").map((cell) => cell.trim()))
      .filter((row) => !row.every((cell) => /^:?-+:?$/.test(cell)));
    if (!cells.length) return "";
    const [head, ...body] = cells;
    return `
      <div class="table-scroll">
        <table>
          <thead><tr>${head.map((cell) => `<th scope="col">${inline(cell, lang)}</th>`).join("")}</tr></thead>
          <tbody>${body.map((row) => `<tr>${row.map((cell) => `<td>${inline(cell, lang) || "&nbsp;"}</td>`).join("")}</tr>`).join("")}</tbody>
        </table>
      </div>`;
  }

  /* --- Numbers ----------------------------------------------------------- */

  // ۱۲ and ١٢ become 12.
  function westernDigits(value) {
    return String(value || "")
      .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
      .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
  }

  // Accepts 500000, 5,00,000, Rs. 5,00,000, ۵۰۰۰۰۰ and simple fractions as the same answer.
  function normaliseAnswer(value) {
    return westernDigits(value)
      .toLowerCase()
      .replace(/rs\.?|rupees?|روپے|pkr|\/-/g, "")
      .replace(/(\d)[٫۔](?=\d)/g, "$1.")
      .replace(/(\d)[,\s](?=\d)/g, "$1")
      .replace(/[{}۔.…!؟?]+$/g, "")
      .replace(/[{}]/g, "")
      .replace(/\s*([/:])\s*/g, "$1")
      .replace(/^\s*\./, "0.")
      .replace(/\s+/g, " ")
      .trim();
  }

  // An accepted answer such as 0.{6} stands for 0.666, 0.6666... and so on, however many digits are written.
  function isAnswer(typed, accepted) {
    const answer = normaliseAnswer(typed);
    const [, start, digits] = String(accepted).match(/^(\d*\.\d*)\{(\d+)\}$/) || [];
    if (!digits) return answer === normaliseAnswer(accepted);
    const written = answer.startsWith(start) ? answer.slice(start.length) : "";
    return written.length >= Math.max(3, digits.length * 2) && digits.repeat(written.length).startsWith(written);
  }

  return { escape, inline, plain, blocks, isAnswer };
})();
