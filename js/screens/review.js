// Card review with two buttons: "I knew it" (Good) and "Not yet" (Again).
// Shows a due card (a letter, a syllable or a word). Tap the card to hear the model.
// Uses the same schedule as the games, so it moves the card's next due date.
import { useAudio, say } from "../phrases.js";
import { collectStar } from "../celebrate.js";
import { h } from "../util.js";
import { wordPic, topbar, bigButton, enLine } from "../ui.js";
import { addSeconds } from "../store.js";
import { buildQueue, review, newCard } from "../schedule.js";
import { reviewItems } from "../engine.js";
import { dayKey } from "../score.js";
import { tr } from "../strings.js";

// What to show for one scheduled item, and which clip is the model.
export function cardFace(course, item) {
  if (item.wid) {
    const w = course.wordById[item.wid] || course.readById[item.wid];
    return { node: h("div", {}, w.emoji ? wordPic(w, "card-pic") : null, h("p", { class: "wordline" }, w.text, enLine(w))), clip: w.clip };
  }
  if (item.rid) {
    const r = course.readById[item.rid];
    return { node: h("div", { class: "syl-big word-big" }, r.pieces.join("-")), clip: r.clip };
  }
  if (item.sid) {
    const s = course.sylById[item.sid];
    return { node: h("div", { class: "syl-big" }, s.text), clip: s.clip };
  }
  const u = course.unitById[item.uid];
  if (item.game === "pic") {
    const w = course.wordById[u.words.find((id) => course.wordById[id].clear_start !== false) || u.words[0]];
    return { node: h("div", {}, wordPic(w, "card-pic"), h("p", { class: "wordline" }, w.text, enLine(w))), clip: w.clip };
  }
  return { node: h("div", { class: "bigletter" }, h("span", { class: "up" }, u.upper), h("span", { class: "lo" }, u.lower)), clip: u.sound };
}

export async function render(app) {
  const { root, course, slot } = app;
  const view = app.view;
  const alive = () => app.view === view;
  const stage = h("main", { class: "screen play" });
  const leave = () => { app.audio.stop(); app.go("home"); };
  root.replaceChildren(topbar(tr("review.title"), leave), stage);
  useAudio(app.audio);
  say("m_review");

  const queue = buildQueue(reviewItems(app), slot.cards, new Date());
  if (!queue.length) {
    stage.replaceChildren(
      h("p", { class: "big-emoji" }, "🌤️"),
      h("p", { class: "msg" }, tr("review.none")),
      bigButton(tr("ui.home"), leave, "next")
    );
    return;
  }

  let knew = 0;
  for (const item of queue) {
    const t0 = Date.now();
    const face = cardFace(course, item);
    const rating = await new Promise((resolve) => {
      stage.replaceChildren(
        h("p", { class: "msg" }, tr("review.prompt")),
        h("button", { class: "review-card", type: "button", onclick: () => app.audio.play(face.clip) }, face.node, h("span", { class: "tap-hint" }, "🔊")),
        h("div", { class: "row" },
          bigButton(tr("review.not"), () => resolve("again"), "ghost"),
          bigButton(tr("review.knew"), () => resolve("good"), "next"))
      );
    });
    if (!alive()) return;
    app.audio.stop();
    const now = new Date();
    slot.cards[item.key] = review(slot.cards[item.key] || newCard(item.key, now), rating, now);
    if (rating === "good") knew++;
    addSeconds(slot, dayKey(now), Math.min(120, (Date.now() - t0) / 1000));
    app.saveSlot();
  }
  const k = dayKey(new Date());
  if (!slot.days.includes(k)) slot.days.push(k);
  app.saveSlot();
  stage.replaceChildren(
    h("p", { class: "big-emoji" }, "🎉"),
    h("h2", {}, tr("session.done")),
    h("p", { class: "msg" }, tr("review.summary", { k: knew, n: queue.length })),
    bigButton(tr("ui.home"), leave, "next")
  );
  await collectStar(app);
}
