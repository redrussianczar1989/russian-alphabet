// Game "code" (older): every letter has a colour and a shape (the key is always on the screen).
// Decode: a row of shapes, pick the word it spells from three. Encode: a word, tap the shapes from the key in order.
import { h } from "../util.js";
import { wobble } from "../ui.js";
import { good, bad, finished } from "../feedback.js";
import { tr, trText, put } from "../strings.js";
import { codeRound, codeKey } from "./older-logic.js";
import { playRounds } from "./older-ui.js";

// One coloured shape. The colour is a CSS variable set from the course palette; the shape is a CSS class.
function shape(course, k, extra = "") {
  const el = h("span", { class: "shape shape-" + k.shape + extra, role: "img", "aria-label": trText("colour." + k.colour) + " " + trText("shape." + k.shape) });
  el.style.setProperty("--c", course.colour_palette[k.colour]);
  return el;
}

export async function run(ctx) {
  const { course } = ctx;
  const key = codeKey(course);
  const puzzles = codeRound(course);
  const last = puzzles[puzzles.length - 1];
  return playRounds(ctx, "code", puzzles, (pz, ui) => new Promise((resolve) => {
    let wrongs = 0;
    let over = false;
    const finish = (el) => {
      over = true;
      put(ui.msg, "older.yes", { w: pz.word.text });
      good(el);
      if (pz === last) finished(ctx); // the last round: applause, then the praise clip
      resolve(wrongs === 0);
    };
    // the key: letter on top of its shape, always shown; in encode mode its tiles are the buttons
    let press = () => {};
    const keyEl = h("div", { class: "og-key" });
    const row = h("div", { class: "og-shapes" });
    const tiles = key.map((k) => {
      const t = h("button", { class: "og-keytile", type: "button", "aria-label": k.upper + " " + trText("colour." + k.colour) + " " + trText("shape." + k.shape), onclick: () => pz.mode === "encode" && press(k) }, h("span", { class: "og-keych" }, k.ch), shape(course, k));
      keyEl.append(t);
      return t;
    });
    const keyBox = h("div", {}, h("h3", {}, tr("code.key")), keyEl);
    if (pz.mode === "decode") {
      put(ui.msg, "code.decode");
      for (const k of pz.code) row.append(shape(course, k, " shape-lg"));
      const opts = h("div", { class: "og-opts" });
      const btns = pz.options.map((w) => {
        const b = h("button", { class: "og-opt", type: "button", onclick: () => {
          if (over) return;
          if (w.id !== pz.word.id) { wrongs++; b.classList.add("wrong"); b.disabled = true; wobble(b); bad(b); put(ui.msg, "older.no"); return; }
          b.classList.add("right");
          for (const x of btns) x.disabled = true;
          finish(b);
        } }, w.text);
        opts.append(b);
        return b;
      });
      ui.body.append(row, opts, ui.slot, keyBox);
    } else {
      ui.body.after(ui.slot);
      put(ui.msg, "code.encode");
      let at = 0;
      const slots = pz.code.map(() => h("span", { class: "og-slot" }));
      row.append(...slots);
      ui.body.append(h("div", { class: "og-pic", role: "img", "aria-label": trText("older.picture") }, pz.word.emoji), h("p", { class: "wordline" }, pz.word.text), row, keyBox);
      press = (k) => {
        if (over) return;
        const want = pz.code[at];
        if (k.colour !== want.colour || k.shape !== want.shape) { wrongs++; wobble(tiles[key.indexOf(k)]); bad(tiles[key.indexOf(k)]); put(ui.msg, "older.no"); return; }
        slots[at].replaceChildren(shape(course, k, " shape-lg"));
        at++;
        if (at === pz.code.length) finish(tiles[key.indexOf(k)]);
        else {
          put(ui.msg, "code.encode");
          good(tiles[key.indexOf(k)]);
        }
      };
    }
  }));
}
