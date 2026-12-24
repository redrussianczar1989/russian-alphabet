// Shared screen pieces for the seven older games: the layout, the round loop and the result.
// Text and emoji only. A word's recorded clip is played when it has one (the moderate course has none, so it stays silent).
import { h } from "../util.js";
import { afterAnswer } from "../ui.js";
import { tr, put } from "../strings.js";

// What a game returns to the session: ok when at least 60 percent went right on the first try.
export const tally = (right, total) => ({ ok: total > 0 && right >= Math.ceil(total * 0.6), right, total });

// The empty layout: a message, a counter, the play area and a slot for the Next button.
export function shell(ctx, game) {
  const msg = h("p", { class: "msg", role: "status" });
  const count = h("p", { class: "sub count" });
  const body = h("div", { class: "og-body" });
  const slot = h("div", { class: "next-slot" });
  ctx.stage.replaceChildren(h("div", { class: "yg og og-" + game }, msg, count, body, slot));
  return { msg, count, body, slot, audio: ctx.audio, course: ctx.course };
}

// Plays the puzzles one after another. playOne(puzzle, ui) resolves true when the child got it on the first try.
export async function playRounds(ctx, game, puzzles, playOne) {
  const ui = shell(ctx, game);
  let right = 0;
  for (let i = 0; i < puzzles.length; i++) {
    put(ui.count, "older.count", { n: i + 1, m: puzzles.length });
    ui.body.replaceChildren();
    ui.slot.replaceChildren();
    const correct = await playOne(puzzles[i], ui);
    if (puzzles[i].word) ctx.wordAnswer?.(puzzles[i].word, correct);
    if (correct) right++;
    await afterAnswer(ui.slot, correct);
    if (!ctx.stage.isConnected) break;
  }
  return tally(right, puzzles.length);
}

// A row of letter boxes for a word. fill: how many boxes already show their letter (all by default).
export function letterBoxes(text, cls = "og-box") {
  return [...text].map((ch) => h("span", { class: cls }, ch));
}

export const sayWord = (ctx, word) => { if (word && word.clip) ctx.audio.play(word.clip); };
