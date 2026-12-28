// Game "swap" (older): the syllables of a word are in the wrong order. Tap to swap them; when the order is right the
// round ends. Two syllables: one tap swaps them. Three: tap one, then tap the one to swap it with.
import { wordPic, enLine } from "../ui.js";
import { good, bad, finished } from "../feedback.js";
import { h } from "../util.js";
import { put } from "../strings.js";
import { swapRound, isSolved, minSwaps, swapAt } from "./older-logic.js";
import { playRounds } from "./older-ui.js";

export async function run(ctx) {
  const puzzles = swapRound(ctx.course);
  const last = puzzles[puzzles.length - 1];
  return playRounds(ctx, "swap", puzzles, (pz, ui) => new Promise((resolve) => {
    let order = pz.order;
    let sel = -1;
    let lastAt = -1;
    let lastTime = 0;
    let moves = 0;
    const best = minSwaps(order);
    const tiles = h("div", { class: "og-tiles" });
    ui.body.append(wordPic(pz.word, "puzzle-pic"), enLine(pz.word), tiles);
    put(ui.msg, "swap.prompt");
    const draw = () => {
      tiles.replaceChildren(...order.map((pi, pos) => h("button", { class: "og-tile" + (pos === sel ? " sel" : ""), type: "button", onclick: () => tap(pos) }, pz.parts[pi])));
    };
    const tap = (pos) => {
      // A small child often taps twice: the second tap on the same piece must not undo the first.
      if (pos === lastAt && Date.now() - lastTime < 400) return;
      lastAt = pos; lastTime = Date.now();
      const before = order;
      if (pz.parts.length === 2) order = swapAt(order, 0, 1);
      else if (sel < 0) { sel = pos; put(ui.msg, "swap.pick"); return draw(); }
      else if (sel === pos) { sel = -1; put(ui.msg, "swap.prompt"); return draw(); }
      else { order = swapAt(order, sel, pos); sel = -1; }
      moves++;
      if (minSwaps(order) < minSwaps(before)) good(tiles.children[pos]);
      else bad(tiles.children[pos]);
      if (!isSolved(order)) { put(ui.msg, "swap.prompt"); return draw(); }
      draw();
      for (const t of tiles.children) t.disabled = true;
      put(ui.msg, "swap.done", { w: pz.word.text });
      if (pz === last) finished(ctx);
      resolve(moves <= best);
    };
    draw();
  }));
}
