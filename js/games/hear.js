// Game a: hear a sound, tap the matching letter.
import { say } from "../phrases.js";
import { good, bad, finished } from "../feedback.js";
import { h, shuffle } from "../util.js";
import { letterCard, speaker, afterAnswer } from "../ui.js";
import { ratingFromTries } from "../score.js";
import { tr, put } from "../strings.js";

export async function run(ctx, item) {
  const { course, audio, stage } = ctx;
  const target = course.unitById[item.uid];
  const others = shuffle(ctx.unlockedIds.filter((id) => id !== target.id));
  const n = Math.min(ctx.optionCount, others.length + 1);
  const ids = shuffle([target.id, ...others.slice(0, n - 1)]);

  const msg = h("p", { class: "msg" }, tr("hear.prompt"));
  const row = h("div", { class: "options" });
  const slot = h("div", { class: "next-slot" });
  const play = () => audio.play(target.sound);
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
      if (ctx.single || tries >= 2) {
        put(msg, "hear.this", { L: target.upper + " " + target.lower });
        audio.seq([u.sound, target.sound]);
        return end("again", false);
      }
      put(msg, "hear.that", { L: u.upper });
      audio.seq([u.sound, target.sound]);
    };

    for (const id of ids) {
      const c = letterCard(course.unitById[id], tap);
      cards.set(id, c);
      row.append(c);
    }
    setTimeout(() => { if (!over) play(); }, 250);
  });
}
