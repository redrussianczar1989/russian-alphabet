// Game "missing" (older): a word with one letter gap and its picture. Pick the missing letter from three.
// The two wrong letters never make another course word.
import { good, bad, finished } from "../feedback.js";
import { h } from "../util.js";
import { wordPic, wobble, enLine } from "../ui.js";
import { put } from "../strings.js";
import { missingRound } from "./older-logic.js";
import { playRounds } from "./older-ui.js";

export async function run(ctx, item = {}) {
  const puzzles = item.board || missingRound(ctx.course, undefined, Math.random, ctx.optionCount);
  const last = puzzles[puzzles.length - 1];
  return playRounds(ctx, "missing", puzzles, (pz, ui) => new Promise((resolve) => {
    let wrongs = 0;
    let over = false;
    put(ui.msg, "missing.prompt");
    const chars = [...pz.word.text];
    const boxes = h("div", { class: "og-boxes" }, chars.map((ch, i) => h("span", { class: "og-box" + (i === pz.index ? " gap" : "") }, i === pz.index ? "?" : ch)));
    const opts = h("div", { class: "og-opts row" });
    const btns = pz.options.map((ch) => {
      const b = h("button", { class: "og-opt letter", type: "button", onclick: () => tap(ch, b) }, ch);
      opts.append(b);
      return b;
    });
    ui.body.append(...(ctx.difficulty === "hard" ? [] : [wordPic(pz.word, "puzzle-pic"), enLine(pz.word)]), boxes, opts);
    const tap = (ch, b) => {
      if (over) return;
      if (ch !== pz.answer) { wrongs++; b.classList.add("wrong"); b.disabled = true; wobble(b); bad(b); put(ui.msg, "older.no"); return; }
      over = true;
      b.classList.add("right");
      good(b);
      for (const x of btns) x.disabled = true;
      boxes.children[pz.index].textContent = ch;
      boxes.children[pz.index].classList.add("fill");
      put(ui.msg, "missing.yes", { w: pz.word.text });
      if (pz === last) finished(ctx);
      resolve(wrongs === 0);
    };
  }));
}
