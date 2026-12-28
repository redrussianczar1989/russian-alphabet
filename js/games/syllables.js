// Game d: read syllables (and, once a week brings them, two syllable words).
// Part 1: read it aloud (nothing is recorded), hear the model. Part 2: hear one, pick it in writing.
import { good, bad, finished } from "../feedback.js";
import { h, shuffle } from "../util.js";
import { speaker, textCard, afterAnswer, bigButton } from "../ui.js";
import { ratingFromTries } from "../score.js";
import { tr, put } from "../strings.js";

export async function run(ctx, item) {
  const { course, audio, stage } = ctx;
  // A reading word looks like a syllable here: text, clip, and the pieces to show in part 1.
  const rw = item.rid ? course.readById[item.rid] : null;
  const syl = rw ? { id: rw.id, text: rw.text, clip: rw.clip } : course.sylById[item.sid];
  const shown = rw ? rw.pieces.join("-") : syl.text;
  const pool = (rw ? ctx.unlockedReading : ctx.unlockedSyls).filter((s) => s.id !== syl.id);

  // Part 1, not scored.
  if (ctx.difficulty !== "hard") await new Promise((resolve) => {
    stage.replaceChildren(
      h("p", { class: "msg" }, tr("syl.read")),
      h("div", { class: "syl-big" + (rw ? " word-big" : "") }, shown),
      h("div", { class: "prompt" }, speaker(() => audio.play(syl.clip), "syl.model")),
      bigButton(tr("syl.iread"), resolve, "next")
    );
  });

  // Part 2, scored.
  const n = Math.min(ctx.optionCount || 3, pool.length + 1);
  const opts = shuffle([syl, ...shuffle(pool).slice(0, n - 1)]);
  const msg = h("p", { class: "msg" }, tr("syl.listen"));
  const row = h("div", { class: "options" });
  const slot = h("div", { class: "next-slot" });
  stage.replaceChildren(h("div", { class: "prompt" }, speaker(() => audio.play(syl.clip))), msg, row, slot);

  return new Promise((resolve) => {
    let tries = 0;
    let over = false;
    const cards = new Map();
    const end = async (rating, ok) => {
      over = true;
      for (const c of cards.values()) c.disabled = true;
      cards.get(syl.id).classList.add("right");
      finished(ctx);
      await afterAnswer(slot, rating !== "again");
      resolve({ rating, ok });
    };
    const tap = (s) => {
      if (over) return;
      tries++;
      if (s.id === syl.id) {
        put(msg, "syl.yes", { t: syl.text });
        good(cards.get(s.id));
        return end(ratingFromTries(tries), tries === 1);
      }
      bad(cards.get(s.id));
      cards.get(s.id).classList.add("wrong");
      cards.get(s.id).disabled = true;
      if (ctx.single || ctx.difficulty === "hard" || tries >= 2) {
        put(msg, "syl.this", { t: syl.text });
        audio.seq([s.clip, syl.clip]);
        return end("again", false);
      }
      put(msg, "syl.that", { t: s.text });
      audio.seq([s.clip, syl.clip]);
    };
    for (const s of opts) {
      const c = textCard(s.text, () => tap(s), "", s.id);
      cards.set(s.id, c);
      row.append(c);
    }
    setTimeout(() => { if (!over && stage.isConnected) audio.play(syl.clip); }, 250);
  });
}
