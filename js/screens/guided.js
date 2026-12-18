// The guided lesson: Play runs the next node of the path with no game picking.
//  letter node:  letter card (sound, words with pictures and English) -> games in a fixed order -> review of due cards -> reward.
//  review node:  the week's words, tricky ones first -> translation games on those words -> review -> reward.
import { h, markedWord } from "../util.js";
import { wordPic, topbar, bigButton, starsRow, speaker, enLine } from "../ui.js";
import { unitState, addSeconds } from "../store.js";
import { buildQueue } from "../schedule.js";
import { dayKey, starsFor } from "../score.js";
import { buildItems, playItem, applyResult, youngerItem, youngerFor, olderItem, playCourse, unlockedIds, YOUNGER_IDS, OLDER_IDS, TRANSLATE_IDS } from "../engine.js";
import { translateWords, translateReady } from "../games/translate-logic.js";
import { showLesson } from "./lesson.js";
import { collectStar } from "../celebrate.js";
import { buildPath, nextNode, weekWordIds, weakOrder, clearMisses, pathState, completeNode, milestoneRank, lessonGames, lessonsToday, GOAL_DEFAULT } from "../path-logic.js";
import { tr, trText } from "../strings.js";
import { useAudio, say, lessonEnd } from "../phrases.js";

const SCORED = ["hear", "write", "pic", "syl"];
const still = { onmousedown: (e) => e.preventDefault() };

// The week-review card: the words to practise, tricky ones first. One Next tap.
function showWords(app, stage, wordIds, weak) {
  const { course, audio } = app;
  return new Promise((resolve) => {
    const words = wordIds.map((id) => course.wordById[id]).filter(Boolean);
    stage.replaceChildren(
      h("p", { class: "big-emoji" }, "📖"),
      h("h2", {}, tr("guided.weakTitle")),
      weak.length ? h("p", { class: "msg" }, tr("guided.weakSub")) : null,
      h("div", { class: "words" }, words.map((w) => h("button", { class: "word" + (weak.includes(w.id) ? " weak" : ""), type: "button", ...still, onclick: () => audio.play(w.clip) },
        wordPic(w, "card-pic"), h("span", { class: "t" }, w.text), enLine(w)))),
      bigButton(tr("guided.go"), () => { audio.stop(); resolve(); }, "next")
    );
    if (words[0]) setTimeout(() => audio.play(words[0].clip), 300);
  });
}

export async function render(app) {
  const { root, course, device } = app;
  const view = app.view;
  const alive = () => app.view === view;
  const nodes = buildPath(course);
  const p = pathState(app.slot);
  const node = nextNode(nodes, p.done, device.unlockedWeek);
  if (!node) return app.go("home");
  const index = nodes.indexOf(node);
  const moderate = course.track === "moderate";
  const isReview = node.type === "review";
  const stage = h("main", { class: "screen play" });
  const bar = h("div", { class: "bar" }, h("span", { class: "fill" }));
  const leave = () => { app.audio.stop(); app.go("home"); };
  root.replaceChildren(topbar(tr(isReview ? "guided.review" : "guided.title"), leave), bar, stage);
  useAudio(app.audio);
  say(isReview ? "m_review" : ["s_lets", "s_play"]); // lesson start; the letter clip waits behind it
  const timed = async (fn) => {
    const t0 = Date.now();
    const out = await fn();
    addSeconds(app.slot, dayKey(new Date()), Math.min(120, (Date.now() - t0) / 1000));
    return out;
  };

  // which letters' words the games may use: this lesson's letter and the ones before it (never a letter not taught yet)
  const open = unlockedIds(app);
  const week = course.weeks[node.week - 1];
  let units;
  let lastOrder;
  let weak = [];
  let wordIds = [];
  // letters taught so far, in book (week) order: everything up to and including this node's own week position
  const taught = nodes.slice(0, index + 1).filter((n) => n.type === "lesson").map((n) => n.uid);
  if (isReview) {
    units = taught;
    lastOrder = Math.max(...week.units.map((id) => course.unitById[id].order));
    wordIds = weekWordIds(course, node.week);
    const o = weakOrder(wordIds, p.misses);
    weak = o.weak;
    wordIds = o.all;
  } else {
    lastOrder = course.unitById[node.uid].order;
    units = taught.filter((id) => open.includes(id));
  }

  // the steps of this node
  const steps = [];
  if (isReview) {
    steps.push(() => showWords(app, stage, wordIds, weak));
  } else {
    steps.push(async () => {
      await showLesson(app, stage, playCourse(app).unitById[node.uid]);
      const us = unitState(app.slot, node.uid);
      us.seen = true;
      say("i_ready"); // before the games
    });
  }
  const games = lessonGames(course.track, YOUNGER_IDS, OLDER_IDS, TRANSLATE_IDS, index, isReview);
  for (const g of games) {
    steps.push(async () => {
      let item;
      if (YOUNGER_IDS.includes(g)) { if (!youngerFor(course, node.uid).includes(g)) return; item = youngerItem(g, node.uid); }
      else if (TRANSLATE_IDS.includes(g)) { if (!translateReady(translateWords(playCourse(app), units))) return; item = olderItem(g); }
      else item = olderItem(g);
      await timed(() => playItem(app, stage, item, { units, weak: TRANSLATE_IDS.includes(g) ? weak : [] }));
    });
  }
  let right = 0;
  let scored = 0;
  if (!moderate) {
    steps.push(async () => {
      const items = buildItems(app).filter((it) => it.unit <= lastOrder);
      const queue = buildQueue(items, app.slot.cards, new Date(), { max: isReview ? 8 : 6, newPerLetter: 2 });
      for (const it of queue) {
        const result = await timed(() => playItem(app, stage, it, {}));
        if (!alive()) return;
        if (SCORED.includes(it.game)) { scored++; if (result.ok) right++; }
        applyResult(app, it, result, new Date());
        app.saveSlot();
      }
    });
  }

  for (let i = 0; i < steps.length; i++) {
    bar.firstChild.style.width = Math.round((i / steps.length) * 100) + "%";
    await steps[i]();
    if (!alive()) return;
    app.saveSlot();
  }
  bar.firstChild.style.width = "100%";

  // reward: the node is done, the path moves on
  if (isReview) clearMisses(app.slot, weekWordIds(course, node.week));
  const stars = scored ? starsFor(right, scored) : 0;
  app.slot.lastStars = stars;
  const fresh = completeNode(app.slot, nodes, node, dayKey(new Date()));
  app.saveSlot();
  app.audio.play(course.ui_clips.yes);
  lessonEnd(fresh, lessonsToday(app.slot, dayKey(new Date())) === (device.goal || GOAL_DEFAULT)); // milestone clip, then a goodbye
  stage.replaceChildren(...[
    h("p", { class: "big-emoji" }, "🎉"),
    h("h2", {}, tr(isReview ? "guided.rewardReview" : "guided.reward")),
    scored ? starsRow(stars) : null,
    bigButton(tr("ui.home"), leave, "next"),
  ].filter(Boolean));
  const key = milestoneRank(fresh);
  const label = !key ? "" : key.startsWith("week:") ? trText("cel.week", { n: key.slice(5) }) : trText("cel." + key);
  await collectStar(app, label);
}
