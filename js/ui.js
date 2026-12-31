// Shared screen pieces.
import { h } from "./util.js";
import { makeGate } from "./score.js";
import { tr, trText, put, getLang, setLang, LANGS } from "./strings.js";
import { getClass, setClass, CLASSES, getEnglish, setEnglish } from "./store.js";
import { isSoundOn, setSoundOn, playChime } from "./feedback.js";

export function speaker(onTap, labelKey = "ui.listen") {
  return h("button", { class: "speaker", type: "button", "aria-label": trText(labelKey), onclick: onTap }, "🔊");
}

// content: a text, a node from tr(), or a list of them.
// A "next" button, and "Not yet" on a review card, open a new screen: they start the double tap guard.
export function bigButton(content, onTap, cls = "") {
  const press = (e) => {
    if (cls === "next" || content.textContent === tr("review.not").textContent) guardTaps();
    onTap(e);
  };
  return h("button", { class: "big " + cls, type: "button", onclick: press }, content);
}

export function letterCard(u, onTap, extra = "") {
  return h(
    "button",
    { class: "letter-card " + extra, type: "button", "data-unit": u.id, onclick: () => onTap(u) },
    h("span", { class: "up" }, u.upper),
    h("span", { class: "lo" }, u.lower)
  );
}

// A word's picture: our own drawing pics/<id>.svg. When the file is missing the word's emoji stands in, so a game never shows a broken image.
export function wordPic(word, cls = "") {
  const img = h("img", { class: "pic " + cls, src: "pics/" + word.id + ".svg", alt: word.text, draggable: "false" });
  img.addEventListener("error", () => img.replaceWith(h("span", { class: "pic " + cls, role: "img", "aria-label": word.text }, word.emoji)), { once: true });
  return img;
}

// The English meaning of a Russian word, small, to put under the word. An empty text when the Parents switch is off or the word has none.
export function enLine(word, cls = "") {
  if (!word || !word.en || !getEnglish()) return document.createTextNode("");
  return h("span", { class: "en " + cls }, word.en);
}

// The Parents switch "English words on/off". Saved on this device only.
export function englishPicker(rerender) {
  const now = getEnglish();
  return h("section", { class: "card noprint" },
    h("h3", {}, tr("english.title")),
    h("div", { class: "row" },
      [true, false].map((v) => h("button", { class: "free-btn" + (v === now ? " on" : ""), type: "button", "aria-pressed": v === now ? "true" : "false", onclick: () => { setEnglish(v); rerender(); } }, tr(v ? "english.on" : "english.off")))
    )
  );
}

export function textCard(text, onTap, extra = "", id = "") {
  return h("button", { class: "letter-card text " + extra, type: "button", "data-opt": id, onclick: onTap }, h("span", { class: "up" }, text));
}

// One ring segment per game, together a full circle. Drawn in the page, no external image.
export function ring(segments, inner) {
  const part = 100 / segments.length;
  const arcs = segments
    .map((on, i) => '<circle class="seg ' + (on ? "on" : "off") + '" cx="50" cy="50" r="42" pathLength="100" stroke-dasharray="' + (part - 4) + " " + (104 - part) + '" transform="rotate(' + (i * 360 / segments.length - 90 + 7) + ' 50 50)"/>')
    .join("");
  const box = h("span", { class: "ring" });
  box.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true">' + arcs + "</svg>";
  box.append(h("span", { class: "ring-in" }, inner));
  return box;
}

export function starsRow(n) {
  return h("div", { class: "stars", "aria-label": trText("ui.stars", { n }) }, [1, 2, 3].map((i) => h("span", { class: i <= n ? "star on" : "star" }, "★")));
}

// title: a text or a node from tr().
export function topbar(title, onBack, right) {
  return h(
    "header",
    { class: "topbar" },
    onBack ? h("button", { class: "back", type: "button", "aria-label": trText("ui.back"), onclick: onBack }, "←") : h("span", { class: "back-space" }),
    h("h1", {}, title),
    right || h("span", { class: "back-space" })
  );
}

// A short side to side shake that can be repeated on every wrong tap.
export function wobble(el) {
  el.classList.remove("shake");
  void el.getBoundingClientRect();
  el.classList.add("shake");
}

// Double tap guard: for a short time after the question changes, finger and mouse taps are ignored, so the second tap of a double tap cannot answer the new question.
// Enter and Space give a click with detail 0 and still work. A press that starts inside the window is ignored even if the finger lifts after it.
const GUARD_MS = 400;
let guardTimer = null;
let eatClick = false;

function guard(e) {
  if (e.type === "click" && e.detail === 0) return;
  const block = guardTimer !== null || (e.type === "click" && eatClick);
  eatClick = block && e.type === "pointerdown";
  if (block) {
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  if (guardTimer === null && !eatClick) unguard();
}

function unguard() {
  for (const type of ["pointerdown", "click"]) document.removeEventListener(type, guard, true);
}

// Adding the same listener twice does nothing, so overlapping calls only restart the timer.
function guardTaps() {
  if (!globalThis.document?.addEventListener) return; // the Node tests may run with a bare document
  clearTimeout(guardTimer);
  for (const type of ["pointerdown", "click"]) document.addEventListener(type, guard, true);
  guardTimer = setTimeout(() => {
    guardTimer = null;
    if (!eatClick) unguard();
  }, GUARD_MS);
}

// Leave a correct answer on screen briefly. A missed answer waits for acknowledgement.
export function afterAnswer(slot, correct) {
  return correct ? new Promise((resolve) => setTimeout(() => { guardTaps(); resolve(); }, 1200)) : nextButton(slot);
}

// "Next" button: resolves when pressed.
export function nextButton(slot, labelKey = "ui.next") {
  return new Promise((resolve) => {
    const b = h("button", { class: "big next", type: "button", onclick: () => { b.remove(); guardTaps(); resolve(); } }, tr(labelKey), " →");
    slot.append(b);
    b.focus({ preventScroll: true });
  });
}

// The language setting: four buttons. Saved on this device. rerender() draws the screen again.
export function langPicker(rerender) {
  const now = getLang();
  return h("section", { class: "card noprint" },
    h("h3", {}, tr("lang.title")),
    h("div", { class: "row" },
      LANGS.map((v) => h("button", { class: "free-btn" + (v === now ? " on" : ""), type: "button", "aria-pressed": v === now ? "true" : "false", onclick: () => { setLang(v); rerender(); } }, tr("lang." + v)))
    )
  );
}

// The sound switch: Sounds on / off. Saved on this device. It silences the chime, the low tone and the applause.
export function soundPicker(rerender) {
  const now = isSoundOn();
  return h("section", { class: "card noprint" },
    h("h3", {}, tr("sound.title")),
    h("div", { class: "row" },
      [true, false].map((v) => h("button", { class: "free-btn" + (v === now ? " on" : ""), type: "button", "aria-pressed": v === now ? "true" : "false", onclick: () => { setSoundOn(v); if (v) playChime(); rerender(); } }, tr(v ? "sound.on" : "sound.off")))
    )
  );
}

// The class setting: beginner or moderate. Saved on this device; the page starts again on the other course.
export function classPicker() {
  const now = getClass();
  return h("section", { class: "card noprint" },
    h("h3", {}, tr("class.title")),
    h("div", { class: "row" },
      CLASSES.map((v) => h("button", { class: "free-btn" + (v === now ? " on" : ""), type: "button", "aria-pressed": v === now ? "true" : "false", onclick: () => { if (v === now) return; setClass(v); location.search = "?class=" + v; } }, tr("class." + v)))
    )
  );
}

// A small arithmetic question that a grown up can answer. A soft gate, not security.
export function adultGate(root, onPass, onCancel) {
  let gate = makeGate();
  const msg = h("p", { class: "msg" }, tr("gate.intro"));
  const q = h("p", { class: "gate-q" }, tr("gate.q", { a: gate.a, b: gate.b }));
  const input = h("input", { class: "gate-in", type: "text", inputmode: "numeric", autocomplete: "off", "aria-label": trText("gate.answer") });
  const check = () => {
    if (Number(input.value.trim()) === gate.answer) onPass();
    else {
      gate = makeGate();
      put(q, "gate.q", { a: gate.a, b: gate.b });
      input.value = "";
      put(msg, "gate.wrong");
    }
  };
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") check(); });
  root.replaceChildren(
    topbar(tr("gate.title"), onCancel),
    h("main", { class: "screen gate" }, msg, q, input, bigButton(tr("ui.continue"), check), h("button", { class: "link", type: "button", onclick: onCancel }, tr("ui.back")))
  );
  input.focus();
}
