// Game "mean" (translation): see a Russian word and hear its clip, pick the English meaning from three (with pictures).
// Eight rounds. Words come from the open units only.
import { h } from "../util.js";
import { wobble, wordPic, speaker } from "../ui.js";
import { good, bad, finished } from "../feedback.js";
import { put } from "../strings.js";
import { playRounds, sayWord } from "./older-ui.js";
import { translateWords, meanRounds } from "./translate-logic.js";

export async function run(ctx, item = {}) {
  const words = translateWords(ctx.course, ctx.unlockedIds);
  const rounds = item.board || meanRounds(words, item.wid ? 1 : undefined, Math.random, item.wid ? [item.wid] : ctx.weak || [], ctx.optionCount);
  const last = rounds[rounds.length - 1];
  return playRounds(ctx, "mean", rounds, (rd, ui) => new Promise((resolve) => {
    let wrongs = 0;
    let over = false;
    put(ui.msg, "mean.prompt");
    const opts = h("div", { class: "og-opts" });
    const btns = rd.options.map((o) => {
      const b = h("button", { class: "og-opt mn-opt", type: "button", onclick: () => tap(o, b) }, ctx.difficulty === "hard" && ctx.course.track === "moderate" ? null : wordPic(o), h("span", {}, o.en));
      opts.append(b);
      return b;
    });
    const play = () => sayWord(ctx, rd.word);
    ui.body.append(h("p", { class: "mn-word" }, rd.word.text), speaker(play, "mean.hear"), opts);
    play();
    const tap = (o, b) => {
      if (over) return;
      if (o !== rd.word) { wrongs++; if (ctx.miss) ctx.miss(rd.word.id); b.classList.add("wrong"); b.disabled = true; wobble(b); bad(b); put(ui.msg, "mean.no"); return; }
      over = true;
      b.classList.add("right");
      for (const x of btns) x.disabled = true;
      put(ui.msg, "mean.yes", { r: rd.word.text, e: rd.word.en });
      good(b);
      if (rd === last) finished(ctx);
      resolve(wrongs === 0);
    };
  }));
}
