// Game "match" (translation): five Russian words in one column, their English meanings in the other. Tap one, then the other.
// A right pair locks (green check and chime); a Russian tap plays its clip. Words come from the open units only.
import { h } from "../util.js";
import { wobble, nextButton } from "../ui.js";
import { good, bad, finished } from "../feedback.js";
import { tr, put } from "../strings.js";
import { shell, sayWord, tally } from "./older-ui.js";
import { translateWords, pairsRound } from "./translate-logic.js";

export async function run(ctx, item = {}) {
  const words = translateWords(ctx.course, ctx.unlockedIds);
  const round = item.board || pairsRound(words, undefined, Math.random, ctx.weak || []);
  const ui = shell(ctx, "match");
  put(ui.msg, "match.prompt");
  return new Promise((resolve) => {
    const misses = new Set();
    const btns = new Map(); // "ru:id" or "en:id" -> button
    let sel = null; // { side, word }
    let locked = 0;
    const total = round.left.length;
    put(ui.count, "stream.count", { n: 0, m: total });

    const clear = () => { if (sel) btns.get(sel.side + ":" + sel.word.id).classList.remove("sel"); sel = null; };
    const tap = (side, word) => {
      const b = btns.get(side + ":" + word.id);
      if (b.disabled) return;
      if (side === "ru") sayWord(ctx, word);
      if (!sel || sel.side === side) {
        clear();
        sel = { side, word };
        b.classList.add("sel");
        put(ui.msg, side === "ru" ? "match.pick" : "match.prompt");
        return;
      }
      const other = btns.get(sel.side + ":" + sel.word.id);
      if (sel.word.id === word.id) {
        clear();
        for (const x of [b, other]) { x.classList.add("right"); x.disabled = true; }
        good(b);
        ctx.wordAnswer?.(word, !misses.has(word.id));
        locked++;
        put(ui.count, "stream.count", { n: locked, m: total });
        put(ui.msg, "match.pair", { r: word.text, e: word.en });
        if (locked === total) {
          put(ui.msg, "match.done");
          finished(ctx);
          nextButton(ui.slot).then(() => resolve(tally(total - misses.size, total)));
        }
      } else {
        if (ctx.miss) ctx.miss(sel.side === "ru" ? sel.word.id : word.id);
        misses.add(sel.side === "ru" ? sel.word.id : word.id);
        wobble(b);
        bad(b);
        clear();
        put(ui.msg, "match.no");
      }
    };
    const column = (side, list) => h("div", { class: "mt-col" },
      h("p", { class: "mt-head" }, tr("match." + side)),
      list.map((w) => {
        const b = h("button", { class: "og-opt mt-btn", type: "button", onclick: () => tap(side, w) }, side === "ru" ? w.text : w.en);
        btns.set(side + ":" + w.id, b);
        return b;
      }));
    ui.body.append(h("div", { class: "mt-cols" }, column("ru", round.left), column("en", round.right)));
  });
}
