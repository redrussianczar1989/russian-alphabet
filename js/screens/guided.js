// The letter levels, weekly activities and repeatable Practice share one play screen.
import { h, shuffle } from "../util.js";
import { wordPic, topbar, bigButton, starsRow, enLine } from "../ui.js";
import { unitState, addSeconds, difficulty } from "../store.js";
import { buildQueue, isDue } from "../schedule.js";
import { dayKey, starsFor } from "../score.js";
import { reviewItems, playItem, applyResult, youngerItem, youngerFor, olderItem, YOUNGER_IDS, OLDER_IDS, TRANSLATE_IDS } from "../engine.js";
import { translateWords, translateReady } from "../games/translate-logic.js";
import { showLesson } from "./lesson.js";
import { collectStar } from "../celebrate.js";
import { buildPath, nextNode, weekWordIds, weakOrder, clearMisses, pathState, completeNode, milestoneRank, lessonGames, levelsDone, levelOpen, levelPassed, nodeStates, minutesToday, GOAL_DEFAULT } from "../path-logic.js";
import { tr, trText } from "../strings.js";
import { useAudio, say, lessonEnd } from "../phrases.js";

import { openView } from "../course.js";
import { buildWords } from "../games/hearbuild.js";
const ACTIVITY_WEIGHT = { match: 5, mean: 8, startpic: 3, hidden: 5, sort: 5, missing: 5, blend: 2 };
const still = { onmousedown: (e) => e.preventDefault() };

// The week-review card: the words to practise, tricky ones first. One Next tap.
export function showWords(app, stage, wordIds, weak) {
  const { course, audio } = app;
  return new Promise((resolve) => {
    const words = wordIds.map((id) => course.wordById[id]).filter(Boolean);
    stage.replaceChildren(...[
      h("p", { class: "big-emoji" }, "📖"),
      h("h2", {}, tr("guided.weakTitle")),
      weak.length ? h("p", { class: "msg" }, tr("guided.weakSub")) : null,
      bigButton(tr("guided.go"), () => { audio.stop(); resolve(); }, "next"),
      h("div", { class: "words" }, words.map((w) => h("button", { class: "word" + (weak.includes(w.id) ? " weak" : ""), type: "button", ...still, onclick: () => audio.play(w.clip) },
        wordPic(w, "card-pic"), h("span", { class: "t" }, w.text), enLine(w)))),
    ].filter(Boolean));
    if (words[0]) setTimeout(() => stage.isConnected && audio.play(words[0].clip), 300);
  });
}

export function lessonStars(right, total) {
  const stars = starsFor(right, total);
  return right < total ? Math.min(stars, 2) : stars;
}

export function practiceQueue(items, cards, misses, randomItems, now, size = 12) {
  const due = buildQueue(items, cards, now, { max: items.length, newPerLetter: 0 });
  const seen = new Set(due.map(it => it.key));
  const weak = items.filter(it => it.wid && misses[it.wid] > 0 && !seen.has(it.key))
    .sort((a, b) => misses[b.wid] - misses[a.wid]);
  const dueWords = due.filter(it => it.wid || it.rid);
  const dueLetters = due.filter(it => !it.wid && !it.rid);
  const queue = [...dueWords, ...weak, ...dueLetters];
  while (queue.length < size && randomItems.length) queue.push(...shuffle(randomItems).slice(0, size - queue.length));
  return queue;
}

// The moderate book starts with three vowels before it introduces a fully decodable word.
function withStarterSyllables(course) {
  if (!course.starter_syllables) return course;
  const syllables = course.starter_syllables;
  return { ...course, syllables, sylById: Object.fromEntries(syllables.map(s => [s.id, s])) };
}

function readingCourse(course, units) {
  const alphabet = units.map(id => course.unitById[id]);
  const chars = new Set(alphabet.map(u => u.lower));
  const words = course.words.filter(w => [...w.text].every(ch => chars.has(ch)));
  return { ...course, units: alphabet, words, all_words: course.all_words || course.words,
    categories: course.categories?.filter(cat => words.some(w => w.category === cat)) };
}

// A batch contains a mix of short individual answers and existing multi-question games.
export function levelBatch(course, units, uid, level, mode, challenge = false) {
  const moderate = course.track === "moderate";
  const focus = course.unitById[uid];
  const hear = youngerItem("hear", uid);
  const reading = readingCourse(course, units);
  const focusWords = reading.words.filter(w => w.text.includes(focus.lower));
  if (focusWords.length) reading.words = focusWords;
  let words = shuffle(buildWords(course, units));
  if (challenge) {
    words.sort((a, b) => b.text.length - a.text.length);
    words = shuffle(words.slice(0, Math.max(4, Math.ceil(words.length / 2))));
  } else {
    words.sort((a, b) => Number(b.text.includes(focus.lower)) - Number(a.text.includes(focus.lower)));
  }
  const builds = words.map(w => ({ key: "build:" + w.id, game: "hearbuild", wid: w.id, uid }));
  const translations = translateWords(course, units);
  const translate = translateReady(translations) ? [olderItem("match"), olderItem("mean")] : [];
  const read = [];
  if (moderate && reading.words.length) {
    read.push({ ...olderItem("missing"), reading: true }, { ...olderItem("sort"), reading: true });
  } else {
    const syllables = shuffle((course.starter_syllables || course.syllables).filter(s => s.parts.every(id => units.includes(id))));
    syllables.sort((a,b) => Number(b.parts.includes(uid)) - Number(a.parts.includes(uid)));
    for (const s of syllables.slice(0, 4)) {
      read.push({ key: "syl:" + s.id, game: "syl", sid: s.id });
      if (s.type === "cv" && level !== 5) read.push({ game: "blend", sid: s.id });
    }
  }
  if (!read.length) {
    read.push(hear);
    if (level !== 5) read.push(youngerItem(moderate ? "hidden" : "write", uid));
  }
  let items;
  if (challenge) {
    const alphabet = new Set(units.map(id => course.unitById[id].lower));
    const decodable = translations.filter(w => [...w.text].every(ch => alphabet.has(ch)));
    const long = shuffle(decodable.length >= 3 ? decodable : translations).sort((a,b) => b.text.length - a.text.length).slice(0, 8);
    const games = translate.map(it => ({ ...it, weak: shuffle(long).map(w => w.id) }));
    items = [...builds.slice(0, 2), ...games, ...builds.slice(2, 8)];
  } else if (level === 2) {
    const own = focus.words.map(id => course.wordById[id]);
    items = [];
    if (mode !== "hard") {
      if (!focus.contains && own.some(w => w.clear_start !== false)) items.push(youngerItem("startpic", uid));
      items.push(youngerItem("hidden", uid));
    }
    if (!moderate && !focus.contains && own.some(w => w.clear_start !== false)) items.push(youngerItem("pic", uid));
    items.push(...translate.map(it => ({ ...it, weak: focus.words })));
  } else if (level === 3) {
    items = read;
  } else if (level === 4) {
    items = builds.length ? builds.slice(0, 12) : read;
  } else {
    const reader = read.find(it => it.game === "missing" || it.game === "syl");
    items = shuffle([hear, youngerItem("write", uid), ...translate, ...(reader ? [reader] : []), ...builds.slice(0, 4)]);
  }
  return { items: items.length ? items : [hear], reading };
}

export async function render(app, params = {}) {
  const { root, course, device, slot } = app;
  const view = app.view;
  const alive = () => app.view === view;
  const nodes = buildPath(course);
  const p = pathState(slot);
  const states = nodeStates(nodes, p.done, device.unlockedWeek);
  const learned = nodes.filter((n, i) => n.type === "lesson" && states[i] === "done");
  const practice = !!params.practice;
  const node = practice ? learned.at(-1) : params.id ? nodes.find(n => n.id === params.id) : nextNode(nodes, p.done, device.unlockedWeek);
  if (!node || states[nodes.indexOf(node)] === "locked") return app.go("home");
  const review = !practice && node.type === "review";
  const challenge = !practice && node.type === "challenge";
  const level = node.type === "lesson" ? params.level ?? Math.min(5, levelsDone(node, p.done) + 1) : 1;
  if (!practice && node.type === "lesson" && !levelOpen(node, p.done, level)) return app.go("home");
  const meet = !practice && node.type === "lesson" && level === 1;
  const title = practice ? "levels.practice" : challenge ? "levels.challenge" : review ? "guided.review" : "level." + level;
  const stage = h("main", { class: "screen play" });
  const bar = h("div", { class: "bar" }, h("span", { class: "fill" }));
  const leave = () => app.go("home");
  root.replaceChildren(topbar(tr(title), leave), bar, stage);
  useAudio(app.audio);
  say(review || practice ? "m_review" : ["s_lets", "s_play"]);
  const today = () => dayKey(new Date());
  const before = minutesToday(slot, today());
  let elapsed = 0;
  const timed = async fn => {
    const start = Date.now();
    const result = await fn();
    if (alive()) {
      const seconds = Math.min(120, (Date.now() - start) / 1000);
      elapsed += seconds;
      addSeconds(slot, today(), seconds);
      app.saveSlot();
    }
    return result;
  };
  const lessons = (meet || review ? nodes.slice(0, nodes.indexOf(node) + 1) : learned).filter(n => n.type === "lesson");
  const units = lessons.map(n => n.uid);
  const viewCourse = openView(course, meet || review ? device.unlockedWeek : lessons.at(-1).week);
  const content = meet || review ? viewCourse : withStarterSyllables(viewCourse);
  let note;
  if (!practice && (level === 4 || challenge) && !buildWords(content, units).length) {
    note = h("p", { class: "sub guided-note" }, tr(challenge ? "levels.firstChallenge" : "levels.firstBuild"));
    stage.before(note);
  }
  const focus = node.uid || units.at(-1);
  const cards = reviewItems(app, content, units);
  const byWord = new Map(cards.filter(it => it.wid).map(it => [it.wid, it]));
  function reviewWord(wid, correct) {
    const item = byWord.get(wid);
    const now = new Date();
    if (item && (!slot.cards[item.key] || isDue(slot.cards[item.key], now))) {
      applyResult(app, item, { rating: correct ? "good" : "again" }, now);
    }
  }
  let right = 0;
  let total = 0;
  async function play(item, options = {}, scheduled = false) {
    const result = await timed(() => playItem(app, stage, item, { units, course: content, focus, writeActivity: practice ? "practice" : challenge ? "challenge" : level, reviewWord: scheduled && item.wid ? null : reviewWord, ...options }));
    if (!alive() || result.skipped) return;
    const firstTry = result.total == null ? result.ok : result.right === result.total;
    if (practice && firstTry && item.wid && p.misses[item.wid] > 0) p.misses[item.wid]--;
    if (result.total != null) { right += result.right; total += result.total; }
    else if (result.rating) { right += Number(result.ok); total++; }
    if (scheduled && (!slot.cards[item.key] || isDue(slot.cards[item.key], new Date()))) {
      const rating = result.rating || (firstTry ? "good" : "again");
      applyResult(app, item, { ...result, rating });
    }
    app.saveSlot();
  }
  if (meet || review) {
    let weak = [];
    if (review) {
      const order = weakOrder(weekWordIds(course, node.week), p.misses);
      weak = order.weak;
      await timed(() => showWords(app, stage, order.all, weak));
    } else {
      await timed(() => showLesson(app, stage, content.unitById[focus]));
      if (!alive()) return;
      unitState(slot, focus).seen = true;
      say("i_ready");
    }
    // Challenge nodes do not change the original rotation of the moderate games.
    const index = nodes.filter(n => n.type !== "challenge").indexOf(node);
    const games = lessonGames(course.track, YOUNGER_IDS, OLDER_IDS, TRANSLATE_IDS, index, review);
    for (const [i, game] of games.entries()) {
      if (!alive()) return;
      bar.firstChild.style.width = (80 * i / games.length) + "%";
      if (TRANSLATE_IDS.includes(game) && !translateReady(translateWords(content, units))) continue;
      if (YOUNGER_IDS.includes(game) && !youngerFor(content, focus).includes(game)) continue;
      await play(YOUNGER_IDS.includes(game) ? youngerItem(game, focus) : olderItem(game), { weak });
    }
    const pool = course.track === "moderate" ? cards : cards.filter(it => !it.wid);
    const queue = buildQueue(pool, slot.cards, new Date(), { max: review ? 8 : 6, newPerLetter: 2 });
    for (const item of queue) {
      if (!alive()) return;
      await play(item, {}, true);
    }
  } else if (practice) {
    const extras = units.flatMap(id => {
      const unit = content.unitById[id];
      const games = [youngerItem("hidden", id)];
      if (course.track === "moderate") games.push(youngerItem("hear", id));
      if (!unit.contains && unit.words.some(wid => content.wordById[wid].clear_start !== false)) {
        games.push(youngerItem("startpic", id));
      }
      return games;
    });
    const builds = buildWords(content, units).map(w => ({ game: "hearbuild", wid: w.id, uid: w.first || w.parts[0] }));
    const pool = [...cards, ...extras, ...builds];
    const queue = practiceQueue(cards, slot.cards, p.misses, pool, new Date());
    while (alive() && elapsed < 300) {
      if (!queue.length) queue.push(...shuffle(pool));
      const item = queue.shift();
      await play(item, {}, cards.includes(item));
      bar.firstChild.style.width = Math.min(100, elapsed / 3) + "%";
    }
  } else {
    // Finish after the current activity, so no puzzle gets cut off mid-answer.
    let work = 0;
    const target = 24;
    do {
      const mode = challenge || level === 5 ? "hard" : difficulty(slot, focus);
      const batch = levelBatch(content, units, focus, level, mode, challenge);
      for (const item of batch.items) {
        if (!alive()) return;
        await play(item, { mode, course: item.reading ? batch.reading : content, weak: item.weak || [] });
        work += ACTIVITY_WEIGHT[item.game] || 1;
        bar.firstChild.style.width = Math.min(100, Math.max(elapsed / 3.6, 100 * work / target)) + "%";
        if (level !== 5 && !challenge && (work >= target || elapsed >= 360)) break;
      }
    } while (alive() && work < target && elapsed < 360);
  }

  if (!alive()) return;
  note?.remove();
  bar.firstChild.style.width = "100%";
  const stars = practice || level === 5 ? starsFor(right, total) : lessonStars(right, total);
  const passed = practice || levelPassed(level, stars);
  if (review) clearMisses(slot, weekWordIds(course, node.week));
  let fresh = [];
  if (practice) {
    if (!slot.days.includes(today())) slot.days.push(today());
  } else if (passed) fresh = completeNode(slot, nodes, node, today(), level, stars);
  slot.lastStars = stars;
  app.saveSlot();
  if (passed) {
    app.audio.play(course.ui_clips.yes);
    lessonEnd(fresh, before < GOAL_DEFAULT && minutesToday(slot, today()) >= GOAL_DEFAULT);
  } else say("t_again");
  stage.replaceChildren(...[
    h("h2", {}, tr(!passed ? "levels.retry" : review ? "guided.rewardReview" : "session.done")),
    total ? starsRow(stars) : null,
    practice || !passed || challenge ? bigButton(tr(practice ? "levels.more" : "levels.again"), () => app.go("guided", { practice, id: node.id, level }), "next") : null,
    bigButton(tr("ui.home"), leave, "ghost"),
  ].filter(Boolean));
  const key = milestoneRank(fresh);
  const label = !key ? "" : key.startsWith("week:") ? trText("cel.week", { n: key.slice(5) }) : trText("cel." + key);
  if (passed) await collectStar(app, label);
}
