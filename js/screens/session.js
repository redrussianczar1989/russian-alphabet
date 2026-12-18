// A practice session: letter cards for new letters, then a queue of about 10 items, a short bonus, then a summary.
import { useAudio, say } from "../phrases.js";
import { collectStar } from "../celebrate.js";
import { h, shuffle } from "../util.js";
import { topbar, bigButton, starsRow } from "../ui.js";
import { unitState, addSeconds } from "../store.js";
import { buildQueue } from "../schedule.js";
import { dayKey, starsFor } from "../score.js";
import { buildItems, freeItems, playItem, applyResult, unlockedIds, youngerItem, youngerFor, olderSession, OLDER_IDS, TALLY_IDS, TRANSLATE_IDS } from "../engine.js";
import { showLesson } from "./lesson.js";
import { tr } from "../strings.js";

const SCORED = ["hear", "write", "pic", "syl"];

export async function render(app, params = {}) {
  const { root, course } = app;
  useAudio(app.audio);
  if (!params.free) say("s_start"); // lesson start
  const view = app.view;
  const alive = () => app.view === view;
  const stage = h("main", { class: "screen play" });
  const bar = h("div", { class: "bar" }, h("span", { class: "fill" }));
  const leave = () => { app.audio.stop(); app.go("home"); };
  // Practice time stays on this device. One item counts at most 2 minutes, so an idle screen adds little.
  const timed = async (fn) => {
    const t0 = Date.now();
    const out = await fn();
    addSeconds(app.slot, dayKey(new Date()), Math.min(120, (Date.now() - t0) / 1000));
    return out;
  };

  // A letter tile on the home page: show that letter's card only. Nothing is stored.
  if (params.lesson) {
    root.replaceChildren(topbar(tr("session.letter"), leave), stage);
    await showLesson(app, stage, course.unitById[params.lesson], "session.backLetters");
    if (alive()) await collectStar(app);
    if (alive()) leave();
    return;
  }
  root.replaceChildren(topbar(params.free ? tr("game." + params.game) : tr("session.title"), leave), bar, stage);

  // The moderate class has no letter cards: its session is a short mix of the older reading games.
  const moderate = course.track === "moderate";

  // 1. letter cards for letters not yet seen
  if (!params.free && !moderate) {
    for (const id of unlockedIds(app)) {
      const us = unitState(app.slot, id);
      if (us.seen || us.known) continue;
      await showLesson(app, stage, course.unitById[id]);
      if (!alive()) return;
      us.seen = true;
      app.saveSlot();
      // then this letter's four younger games, once each (path, startpic, wheel, hidden). Not scored, not stored.
      for (const g of youngerFor(course, id)) {
        await timed(() => playItem(app, stage, youngerItem(g, id), {}));
        if (!alive()) return;
      }
    }
  }

  // 2. the queue
  const now = new Date();
  let queue;
  if (params.free) {
    queue = shuffle(freeItems(app, params.game)).slice(0, SCORED.includes(params.game) ? 8 : 5);
  } else if (moderate) {
    queue = olderSession(4, Math.random, [...OLDER_IDS, ...(freeItems(app, "match").length ? TRANSLATE_IDS : [])]);
  } else {
    queue = buildQueue(buildItems(app), app.slot.cards, now);
  }
  if (!queue.length) {
    stage.replaceChildren(
      h("p", { class: "big-emoji" }, "🌤️"),
      h("p", { class: "msg" }, tr("session.none")),
      bigButton(tr("ui.home"), leave, "next")
    );
    return;
  }

  // 3. play
  let right = 0;
  let scored = 0;
  for (let i = 0; i < queue.length; i++) {
    bar.firstChild.style.width = Math.round((i / queue.length) * 100) + "%";
    const it = queue[i];
    const result = await timed(() => playItem(app, stage, it, { free: !!params.free }));
    if (!alive()) return;
    if (SCORED.includes(it.game)) { scored++; if (result.ok) right++; }
    else if (TALLY_IDS.includes(it.game)) { scored += result.total; right += result.right; }
    if (!params.free && !TALLY_IDS.includes(it.game)) applyResult(app, it, result, new Date());
    app.saveSlot();
  }

  // 3b. a short bonus that is not scored: run along the road, then say a sound
  if (!params.free && !moderate) {
    const extra = [];
    const roads = freeItems(app, "blend");
    if (roads.length) extra.push(shuffle(roads)[0]);
    const tgames = TRANSLATE_IDS.filter((g) => freeItems(app, g).length);
    if (tgames.length) extra.push(freeItems(app, shuffle(tgames)[0])[0]);
    const says = freeItems(app, "say");
    if (says.length) extra.push(shuffle(says)[0]);
    for (const it of extra) {
      await timed(() => playItem(app, stage, it, {}));
      if (!alive()) return;
      app.saveSlot();
    }
  }
  bar.firstChild.style.width = "100%";

  // 4. summary
  const stars = scored ? starsFor(right, scored) : 0;
  if (!params.free) {
    const k = dayKey(new Date());
    if (!app.slot.days.includes(k)) app.slot.days.push(k);
    app.slot.lastStars = stars;
    app.saveSlot();
  }
  app.audio.play(course.ui_clips.yes);
  say("e_done"); // lesson end
  stage.replaceChildren(
    ...[
      h("p", { class: "big-emoji" }, "🎉"),
      h("h2", {}, tr("session.done")),
      scored ? starsRow(stars) : null,
      h("p", { class: "msg" }, tr(scored ? "session.summary" : "session.unscored", { r: right, n: scored })),
      bigButton(tr("ui.home"), leave, "next"),
    ].filter(Boolean)
  );
  await collectStar(app);
}
