// Game a: hear a sound, tap the matching letter.
import { say } from "../phrases.js";
import { good, bad, finished } from "../feedback.js";
import { h } from "../util.js";
import { letterCard, speaker, afterAnswer } from "../ui.js";
import { soundChoices } from "./newgames-logic.js";
import { ratingFromTries } from "../score.js";
import { tr, put } from "../strings.js";

export async function run(ctx, item) {
  const { course, audio, stage } = ctx;
  const target = course.unitById[item.uid];
  const ids = item.ids || soundChoices(course, target.id, ctx.unlockedIds, ctx.optionCount);

  const msg = h("p", { class: "msg" }, tr("hear.prompt"));
  const row = h("div", { class: "options" });
  const slot = h("div", { class: "next-slot" });
  const play = () => audio.play(target.sound || "snd_" + target.id);
  stage.replaceChildren(h("div", { class: "prompt" }, speaker(() => { say("i_again"); play(); })), msg, row, slot);

  return new Promise((resolve) => {
    let tries = 0;
    let over = false;
    const cards = new Map();

    const end = async (rating, ok) => {
      over = true;
      for (const c of cards.values()) c.disabled = true;
      cards.get(target.id).classList.add("right");
      finished(ctx);
      await afterAnswer(slot, rating !== "again");
      resolve({ rating, ok });
    };

    const tap = async (u) => {
      if (over) return;
      const card = cards.get(u.id);
      if (u.id === target.id) {
        tries++;
        put(msg, "hear.yes", { L: target.upper + " " + target.lower });
        good(card);
        return end(ratingFromTries(tries), tries === 1);
      }
      tries++;
      bad(card);
      card.classList.add("wrong");
      card.disabled = true;
      if (ctx.single || ctx.difficulty === "hard" || tries >= 2) {
        put(msg, "hear.this", { L: target.upper + " " + target.lower });
        audio.seq([u.sound || "snd_" + u.id, target.sound || "snd_" + target.id]);
        return end("again", false);
      }
      put(msg, "hear.that", { L: u.upper });
      audio.seq([u.sound || "snd_" + u.id, target.sound || "snd_" + target.id]);
    };

    for (const id of ids) {
      const c = letterCard(course.unitById[id], tap);
      cards.set(id, c);
      row.append(c);
    }
    setTimeout(() => { if (!over && stage.isConnected) play(); }, 250);
  });
}
