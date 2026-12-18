// Teacher sheet: one row per child, initials (up to 4 characters) the teacher types plus the child's weekly code.
// Rows stay in this browser (localStorage rsa1.sheet). The teacher can save the list to a file and
// load it on another device. The code itself holds no name; the initials are what the teacher typed.
import { h } from "../util.js";
import { topbar, bigButton } from "../ui.js";
import { loadSheet, saveSheet } from "../store.js";
import { decode, clean, format, weekNumber, mondayOfWeek, keyFromDayNumber } from "../progress-code.js";
import { dayKey } from "../score.js";
import { tr, trText, put } from "../strings.js";

const MAX_LABEL = 4;
const WHY_KEY = { length: "sheet.badLength", chars: "sheet.badChars", check: "sheet.badCheck", version: "sheet.badVersion" };

// Add or replace a row (same label, any capitals, replaces). Returns { ok } or { ok: false, key }.
export function addRow(rows, label, codeText) {
  const name = String(label || "").trim().slice(0, MAX_LABEL);
  if (!name) return { ok: false, key: "sheet.needLabel" };
  const d = decode(codeText);
  if (!d.ok) return { ok: false, key: WHY_KEY[d.why] };
  const row = { label: name, code: clean(codeText) };
  const at = rows.findIndex((r) => r.label.toLowerCase() === name.toLowerCase());
  if (at >= 0) rows[at] = row; else rows.push(row);
  return { ok: true };
}

export function render(app) {
  const { root, course } = app;
  let rows = loadSheet();
  const note = h("p", { class: "msg", role: "status" });
  const tableBox = h("div", { class: "sheet-wrap" });
  const thisWeek = weekNumber(dayKey(new Date()));

  const draw = () => {
    const sorted = rows.slice().sort((a, b) => a.label.localeCompare(b.label));
    if (!sorted.length) { tableBox.replaceChildren(h("p", { class: "legend" }, tr("sheet.empty"))); return; }
    const head = ["label", "week", "letters", "minutes", "days", "last", "flag"].map((k) => h("th", {}, tr("sheet.col." + k)));
    const body = sorted.map((r) => {
      const d = decode(r.code);
      if (!d.ok) return h("tr", {}, h("td", {}, r.label), h("td", { colspan: "6" }, tr("sheet.badRow")), h("td", {}, del(r)));
      const s = d.stats;
      return h("tr", { class: s.week === thisWeek ? "" : "stale" },
        h("td", {}, r.label),
        h("td", {}, mondayOfWeek(s.week)),
        h("td", { class: "sheet-letters" }, s.letters.map((i) => course.collection[i]).join(" ")),
        h("td", {}, String(s.minutes)),
        h("td", {}, String(s.days)),
        h("td", {}, s.last === null ? tr("sheet.never") : keyFromDayNumber(s.last)),
        h("td", {}, s.week === thisWeek ? "" : h("strong", {}, tr("sheet.noCode"))),
        h("td", {}, del(r))
      );
    });
    tableBox.replaceChildren(h("table", { class: "sheet" }, h("thead", {}, h("tr", {}, head, h("th", {}))), h("tbody", {}, body)));
  };
  const del = (r) => h("button", { class: "link danger", type: "button", onclick: () => {
    rows = rows.filter((x) => x !== r);
    saveSheet(rows);
    put(note, "sheet.deleted");
    draw();
  } }, tr("sheet.delete"));

  const labelIn = h("input", { class: "gate-in wide", type: "text", maxlength: String(MAX_LABEL), autocomplete: "off", placeholder: trText("sheet.hint"), "aria-label": trText("sheet.labelAria") });
  const codeIn = h("input", { class: "gate-in wide", type: "text", autocomplete: "off", autocapitalize: "characters", placeholder: "XXXXX-XXXXX-XXXXX", "aria-label": trText("sheet.codeAria") });
  const add = () => {
    const r = addRow(rows, labelIn.value, codeIn.value);
    if (!r.ok) { put(note, r.key); return; }
    saveSheet(rows);
    labelIn.value = "";
    codeIn.value = "";
    put(note, "sheet.added");
    draw();
  };
  codeIn.addEventListener("keydown", (e) => { if (e.key === "Enter") add(); });

  const fileIn = h("input", { type: "file", accept: "application/json,.json", class: "hidden" });
  fileIn.addEventListener("change", () => {
    const f = fileIn.files && fileIn.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      let data;
      try { data = JSON.parse(String(rd.result)); } catch (e) { data = null; }
      if (!data || data.app !== "russian-school-sheet" || data.v !== 1 || !Array.isArray(data.rows)) { put(note, "sheet.badFile"); return; }
      let ok = 0, skipped = 0;
      for (const r of data.rows) {
        if (r && addRow(rows, r.label, r.code).ok) ok++; else skipped++;
      }
      saveSheet(rows);
      put(note, "sheet.imported", { n: ok, k: skipped });
      draw();
    };
    rd.readAsText(f);
    fileIn.value = "";
  });
  const exportFile = () => {
    const text = JSON.stringify({ app: "russian-school-sheet", v: 1, rows: rows.map((r) => ({ label: r.label, code: r.code })) }, null, 1);
    const a = h("a", { href: URL.createObjectURL(new Blob([text], { type: "application/json" })), download: "teacher-sheet.json" });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    put(note, "sheet.exported");
  };

  draw();
  root.replaceChildren(
    topbar(tr("sheet.title"), () => app.go("teacher")),
    h("main", { class: "screen sheet-screen" },
      h("section", { class: "card noprint" },
        h("h3", {}, tr("sheet.addTitle")),
        h("div", { class: "row" }, labelIn, codeIn, bigButton(tr("sheet.add"), add, "next")),
        note),
      tableBox,
      h("section", { class: "card noprint" },
        h("div", { class: "row" }, bigButton(tr("sheet.export"), exportFile, "ghost"), bigButton(tr("sheet.import"), () => fileIn.click(), "ghost")),
        h("p", { class: "legend" }, tr("sheet.exportWarn")), fileIn)
    )
  );
  void format;
}
