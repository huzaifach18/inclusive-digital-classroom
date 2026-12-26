/* Text helpers used on every page: safe HTML, fractions, simple formatting, numbers. */
window.IDC = window.IDC || {};

IDC.text = (function () {
  "use strict";

  const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

  function escape(value) {
    return String(value === null || value === undefined ? "" : value).replace(/[&<>"']/g, (char) => ENTITIES[char]);
  }

  /* --- Fractions and sums ------------------------------------------------ */

  // {1/8} in any lesson text becomes a stacked fraction that is read aloud as words.
  function fraction(top, bottom, lang) {
    const spoken = lang === "ur" ? `${top} بٹا ${bottom}` : `${top} over ${bottom}`;
    return `<span class="frac" role="img" aria-label="${spoken}"><span>${top}</span><span>${bottom}</span></span>`;
  }

  // Sums such as "2 : 1" and "12,00,000 − 1,50,000" keep their left-to-right order inside Urdu.
  const NUMBER = "(?:Rs\\.\\s?)?(?:\\{\\d+\\/\\d+\\}|\\d[\\d,]*(?:\\.\\d+)?)";
  const SUM = new RegExp(`${NUMBER}(?:\\s?[:×÷+−=]\\s?${NUMBER})+`, "g");

  function inline(value, lang) {
    let html = escape(value).replace(/Rs\.\s(?=\d)/g, "Rs.\u00a0");
    if (lang === "ur") {
      html = html.replace(SUM, (sum) => `<bdi dir="ltr">${sum}</bdi>`);
    }
    return html
      .replace(/\{(\d+)\/(\d+)\}/g, (whole, top, bottom) => fraction(top, bottom, lang))
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  }

  // The same text without any formatting, for labels, menus and speech.
  function plain(value) {
    return String(value === null || value === undefined ? "" : value)
      .replace(/\{(\d+)\/(\d+)\}/g, "$1/$2")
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
      .replace(/(\d)[,\s](?=\d)/g, "$1")
      .replace(/[{}۔.!؟?]+$/g, "")
      .replace(/[{}]/g, "")
      .replace(/\s*([/:])\s*/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
  }

  return { escape, inline, plain, blocks, normaliseAnswer };
})();
