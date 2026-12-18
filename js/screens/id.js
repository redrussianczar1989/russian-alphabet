// First open: ask for the student ID (B01-B20 or M01-M20). The letter picks the class. Skippable. Kept on this device only.
import { h } from "../util.js";
import { bigButton } from "../ui.js";
import { setStudentId, setIdAsked, getClass, setClass } from "../store.js";
import { isValidId, normalizeId, classForId } from "../path-logic.js";
import { tr, trText, put } from "../strings.js";

// Saves a valid ID. Returns "bad", "ok", or "switch" (the ID belongs to the other class: the class is switched and the page reloads).
export function applyId(raw) {
  if (!isValidId(raw)) return "bad";
  const id = normalizeId(raw);
  setStudentId(id);
  setIdAsked();
  if (classForId(id) !== getClass()) { setClass(classForId(id)); return "switch"; }
  return "ok";
}

export function render(app) {
  const note = h("p", { class: "msg", role: "status" });
  const input = h("input", { class: "gate-in sm id-in", type: "text", maxlength: "3", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", "aria-label": trText("id.aria") });
  const done = () => { setIdAsked(); app.start(); };
  const save = () => {
    const r = applyId(input.value);
    if (r === "bad") { put(note, "id.bad"); return; }
    if (r === "switch") { put(note, "id.switching", { id: normalizeId(input.value) }); location.reload(); return; }
    app.start();
  };
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") save(); });
  app.root.replaceChildren(h("main", { class: "screen idscreen" },
    h("p", { class: "big-emoji" }, "🪪"),
    h("h2", {}, tr("id.title")),
    h("p", { class: "msg" }, tr("id.help")),
    h("div", { class: "row" }, input, bigButton(tr("id.save"), save, "next")),
    note,
    h("button", { class: "link", type: "button", onclick: done }, tr("id.skip"))
  ));
  input.focus({ preventScroll: true });
}
