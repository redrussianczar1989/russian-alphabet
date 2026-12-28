// Game c: see a picture, hear its word, tap the first letter.
import { good, bad, finished } from "../feedback.js";
import { h, shuffle } from "../util.js";
import { wordPic, letterCard, afterAnswer, enLine } from "../ui.js";
import { soundChoices } from "./newgames-logic.js";
import { ratingFromTries } from "../score.js";
import { tr, trText, put } from "../strings.js";

// Words whose first letter does not sound like the letter (clear_start false) wait until the letter is known.
// A unit that only contains its letter (Ы Й Ь Ъ: "contains") has no picture whose word starts with it: no words, so the game is skipped.
export function eligibleWords(course, unit, strong) {
  if (unit.contains) return [];
  return unit.words.map((id) => course.wordById[id]).filter((w) => w.clear_start !== false || strong);
}

export async function run(ctx, item) {
  const { course, audio, stage } = ctx;
  const target = course.unitById[item.uid];
  const us = ctx.unitState(target.id);
  const words = eligibleWords(course, target, ctx.strong(target.id));
  const fresh = words.filter((w) => w.id !== us.lastWord);
  const word = item.word ? course.wordById[item.word] : shuffle(fresh.length ? fresh : words)[0];
  us.lastWord = word.id;

  const ids = item.ids || soundChoices(course, target.id, ctx.unlockedIds, ctx.optionCount);

  const msg = h("p", { class: "msg" }, tr("pic.prompt"));
  const pic = h("button", { class: "emoji", type: "button", "aria-label": trText("pic.hear"), onclick: () => audio.play(word.clip) }, ctx.difficulty === "hard" ? "🔊" : wordPic(word));
  const wordLine = h("p", { class: "wordline" });
  const row = h("div", { class: "options" });
  const slot = h("div", { class: "next-slot" });
  stage.replaceChildren(pic, wordLine, msg, row, slot);

  return new Promise((resolve) => {
    let tries = 0;
    let over = false;
    const cards = new Map();

    const showWord = () => {
      wordLine.replaceChildren(h("span", { class: "first" }, word.text.charAt(0)), word.text.slice(1), enLine(word));
    };
    const end = async (rating, ok) => {
      over = true;
      for (const c of cards.values()) c.disabled = true;
      cards.get(target.id).classList.add("right");
      showWord();
      finished(ctx);
      await afterAnswer(slot, rating !== "again");
      resolve({ rating, ok, word: word.id });
    };
    const tap = async (u) => {
      if (over) return;
      tries++;
      if (u.id === target.id) {
        put(msg, "pic.yes", { w: word.text, L: target.upper });
        good(cards.get(u.id));
        return end(ratingFromTries(tries), tries === 1);
      }
      bad(cards.get(u.id));
      cards.get(u.id).classList.add("wrong");
      cards.get(u.id).disabled = true;
      if (ctx.single || ctx.difficulty === "hard" || tries >= 2) {
        put(msg, "pic.starts", { w: word.text, L: target.upper });
        audio.seq([word.clip, target.sound]);
        return end("again", false);
      }
      put(msg, "pic.no");
      audio.play(word.clip);
    };
    for (const id of ids) {
      const c = letterCard(course.unitById[id], tap);
      cards.set(id, c);
      row.append(c);
    }
    setTimeout(() => { if (!over && stage.isConnected) audio.play(word.clip); }, 250);
  });
}
