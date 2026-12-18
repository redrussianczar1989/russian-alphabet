// Quick check: 2 items per newly unlocked letter (hear and tap, picture to first letter).
import { useAudio, say } from "../phrases.js";
import { collectStar } from "../celebrate.js";
import { h } from "../util.js";
import { topbar, bigButton } from "../ui.js";
import { unitState } from "../store.js";
import * as sch from "../schedule.js";
import { playItem, unitsToPlace } from "../engine.js";
import { eligibleWords } from "../games/picture.js";
import { tr } from "../strings.js";

export async function render(app) {
  const { root, course } = app;
  const view = app.view;
  const alive = () => app.view === view;
  const stage = h("main", { class: "screen play" });
  const leave = () => { app.audio.stop(); app.go("home"); };
  root.replaceChildren(topbar(tr("place.title"), leave), stage);
  useAudio(app.audio);
  say("m_check");

  const ids = unitsToPlace(app);
  await new Promise((resolve) =>
    stage.replaceChildren(
      h("p", { class: "big-emoji" }, "🔎"),
      h("p", { class: "msg" }, tr("place.intro")),
      bigButton(tr("ui.start"), resolve, "next")
    )
  );
  if (!alive()) return;

  let misses = 0;
  let stopped = false;
  const now = new Date();
  for (const id of ids) {
    if (stopped) break;
    const u = course.unitById[id];
    const games = ["hear"];
    if (eligibleWords(course, u, false).length) games.push("pic");
    let allRight = true;
    for (const g of games) {
      const item = { key: g + ":" + id, game: g, unit: u.order, uid: id };
      const res = await playItem(app, stage, item, { single: true });
      if (!alive()) return;
      if (res.ok) misses = 0; else { misses++; allRight = false; }
      if (misses >= 3) { stopped = true; allRight = false; break; }
    }
    if (allRight) {
      const us = unitState(app.slot, id);
      us.known = true;
      us.seen = true;
      for (const g of games) app.slot.cards[g + ":" + id] = sch.review(sch.newCard(g + ":" + id, now), "easy", now);
    }
  }
  app.slot.placedWeek = app.device.unlockedWeek;
  app.saveSlot();
  stage.replaceChildren(
    h("p", { class: "big-emoji" }, stopped ? "🤝" : "👍"),
    h("p", { class: "msg" }, tr(stopped ? "place.together" : "place.thanks")),
    bigButton(tr("ui.home"), leave, "next")
  );
  await collectStar(app);
}
