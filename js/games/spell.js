// Game "spell" (older): a picture and three spellings, one right. Tap the right one.
// The two wrong spellings are made from the word (letters swapped, a sound-alike letter, a letter left out or doubled).
import { h } from "../util.js";
import { wobble } from "../ui.js";
import { good, bad, finished } from "../feedback.js";
import { trText, put } from "../strings.js";
import { spellRound } from "./older-logic.js";
import { playRounds } from "./older-ui.js";

export async function run(ctx) {
  const puzzles = spellRound(ctx.course);
  const last = puzzles[puzzles.length - 1];
  return playRounds(ctx, "spell", puzzles, (pz, ui) => new Promise((resolve) => {
    let wrongs = 0;
    let over = false;
    put(ui.msg, "spell.prompt");
    const opts = h("div", { class: "og-opts" });
    const btns = pz.options.map((o) => {
      const b = h("button", { class: "og-opt", type: "button", onclick: () => tap(o, b) }, o.text);
      opts.append(b);
      return b;
    });
    ui.body.append(h("div", { class: "og-pic", role: "img", "aria-label": trText("older.picture") }, pz.word.emoji), opts);
    const tap = (o, b) => {
      if (over) return;
      if (!o.ok) { wrongs++; b.classList.add("wrong"); b.disabled = true; wobble(b); bad(b); put(ui.msg, "older.no"); return; }
      over = true;
      b.classList.add("right");
      for (const x of btns) x.disabled = true;
      put(ui.msg, "older.yes", { w: pz.word.text });
      good(b);
      if (pz === last) finished(ctx); // the last round: applause, then the praise clip
      resolve(wrongs === 0);
    };
  }));
}
