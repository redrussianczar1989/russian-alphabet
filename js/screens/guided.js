// The letter levels, weekly activities and repeatable Practice share one play screen.
import { h, shuffle } from "../util.js";
import { wordPic, topbar, bigButton, starsRow, enLine } from "../ui.js";
import { unitState, addSeconds, difficulty, getSound } from "../store.js";
import { buildQueue, isDue } from "../schedule.js";
import { dayKey, starsFor, GAMES } from "../score.js";
import { reviewItems, playItem, applyResult, youngerItem, youngerFor, olderItem, YOUNGER_IDS, OLDER_IDS, TRANSLATE_IDS } from "../engine.js";
import { translateWords, translateReady } from "../games/translate-logic.js";
import { showLesson, showFriends } from "./lesson.js";
import { collectStar } from "../celebrate.js";
import { buildPath, nextNode, nextLessonAfterWin, weekWordIds, weakOrder, clearMisses, pathState, completeNode, milestoneRank, lessonGames, levelsDone, levelOpen, levelPassed, nodeStates, minutesToday, GOAL_DEFAULT } from "../path-logic.js";
import { tr, trText } from "../strings.js";
import { useAudio, say, lessonEnd, setCoach } from "../phrases.js";
import { mountCoach } from "../coach.js";
import { LINES, pickLine, returnLetters, waitingAfter, wasHard } from "../coach-logic.js";
import { worldOfWeek } from "../world-logic.js";
import { rewardScene } from "../world-art.js";

import { openView } from "../course.js";
import { buildWords } from "../games/hearbuild.js";
import { levelBatch, friendLetters, EXPLORE, MAX_SCORED } from "../level-batch.js";
import { HIDDEN_READY } from "../games/hidden-ready.js";
import { chooseRewardGame } from "../games/reward.js";
export { levelBatch };
const lastLine = {};
// The teacher's next line for a moment, never the same one twice in a row.
export const teacherLine = (moment) => (lastLine[moment] = pickLine(moment, { last: lastLine[moment] }));
// Her words in the bubble, in Russian with the English below when English words are on. The mouth moves only when the sound is on.
export function teacherSays(coach, id) {
  if (!LINES[id]) return coach.hush();
  coach.say(h("span", {}, h("span", { lang: "ru" }, LINES[id].ru), enLine(LINES[id], "coach-en")), getSound() ? {} : { ms: 0 });
}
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
  const world = document.documentElement.dataset.world = worldOfWeek(node.week);
  app.world = null; // home opens on the world of the next lesson again
  const row = h("div", { class: "coach-row" });
  const coach = mountCoach(row, { size: 96 });
  root.replaceChildren(topbar(tr(title), leave), bar, row, stage);
  useAudio(app.audio);
  // The teacher answers a miss once per activity, and a right answer only after a hard one.
  let answers = [];
  let missSaid = false;
  setCoach((ok) => {
    answers.push(ok);
    coach.mood(ok ? "cheer" : "think");
    if (ok && !wasHard(answers)) { coach.hush(); return null; }
    if (!ok && missSaid) return null;
    if (ok) answers = []; else missSaid = true;
    const line = teacherLine(ok ? "hard" : "miss");
    teacherSays(coach, line);
    return line;
  });
  app.onLeave(() => { setCoach(null); coach.destroy(); });
  // Her one line at the start of practice, week review and levels 2 to 5, in place of the narrator's. A challenge has none.
  let opening = practice || review ? "c_back3" : node.type === "lesson" && level > 1 ? "c_ret2" : null;
  const hello = meet ? teacherLine("new") : opening;
  coach.mood(meet ? "point" : "hello");
  teacherSays(coach, hello);
  // Practice and levels 2 to 5 speak it in one list with the first game's instruction (play below), or that would cut it off.
  if (meet || review || !opening) say(hello || ["s_lets", "s_play"]);
  if (review) opening = null;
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
  if (challenge && !buildWords(content, units).length) {
    note = h("p", { class: "sub guided-note" }, tr("levels.firstChallenge"));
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
  // Listening, picture and syllable answers of a lesson fill the rings and the review cards: the first answer for a card counts, once a lesson.
  const byKey = new Map(cards.map(it => [it.key, it]));
  const counted = new Set();
  function countRound(round, result) {
    if (!GAMES.includes(round.game) || !result.rating) return;
    const key = round.game + ":" + (round.sid || (round.rid ? "rw_" + round.rid : round.uid));
    if (!byKey.has(key) || counted.has(key)) return;
    counted.add(key);
    const now = new Date();
    if (!slot.cards[key] || isDue(slot.cards[key], now)) applyResult(app, byKey.get(key), result, now);
  }
  const friends = node.type === "lesson" && !practice ? friendLetters(course, units) : [];
  const asked = [...units, ...friends.map(u => u.id)];
  let right = 0;
  let total = 0;
  const returned = [];
  async function play(item, options = {}, scheduled = false) {
    answers = [];
    missSaid = false;
    const lead = item.back?.length ? teacherLine("return") : opening || undefined;
    opening = null;
    coach.mood(item.back?.length ? "point" : "listen");
    teacherSays(coach, lead || "c_game_" + item.game);
    const result = await timed(() => playItem(app, stage, item, { lead, units: asked, course: content, focus, reviewWord: scheduled && item.wid ? null : reviewWord, ...options }));
    if (!alive() || result.skipped) return;
    if (item.back) returned.push(...item.back);
    const firstTry = result.total == null ? result.ok : result.right === result.total;
    if (practice && firstTry && item.wid && p.misses[item.wid] > 0) p.misses[item.wid]--;
    if (EXPLORE.includes(item.game)) { app.saveSlot(); return; } // exploring gives no points
    if (result.total != null) { right += result.right; total += result.total; }
    else if (result.rating) { right += Number(result.ok); total++; }
    if (scheduled && (!slot.cards[item.key] || isDue(slot.cards[item.key], new Date()))) {
      const rating = result.rating || (firstTry ? "good" : "again");
      applyResult(app, item, { ...result, rating });
    }
    app.saveSlot();
  }
  if (review) {
    const order = weakOrder(weekWordIds(course, node.week), p.misses);
    const weak = order.weak;
    await timed(() => showWords(app, stage, order.all, weak));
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
    const queue = buildQueue(pool, slot.cards, new Date(), { max: 8, newPerLetter: 2 });
    for (const item of queue) {
      if (!alive()) return;
      await play(item, {}, true);
    }
  } else if (practice) {
    const extras = units.flatMap(id => {
      const unit = content.unitById[id];
      const games = HIDDEN_READY.includes(unit.upper) ? [youngerItem("hidden", id)] : [];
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
    if (meet) {
      await timed(() => showLesson(app, stage, content.unitById[focus]));
      if (!alive()) return;
      unitState(slot, focus).seen = true;
    }
    if (friends.length) {
      await timed(() => showFriends(app, stage, friends));
      if (!alive()) return;
    }
    if (meet) say("i_ready");
    const mode = challenge || level === 5 ? "hard" : difficulty(slot, focus);
    // Letters missed before come back early in Words and Master, at most two, inside the lesson's own listening or picture activity.
    const back = !challenge && (level === 2 || level === 5) ? returnLetters(slot, { unlockedIds: units, uid: focus }) : [];
    const batch = levelBatch(content, units, focus, level, mode, challenge, back);
    const all = Math.min(MAX_SCORED, batch.scored) + batch.items.length;
    let done = 0;
    for (const item of batch.items) {
      if (!alive()) return;
      const inItem = new Set((item.rounds || []).map((r) => r.uid));
      item.back = back.filter((id) => inItem.has(id));
      const fill = (part, round, result) => {
        if (round) countRound(round, result);
        bar.firstChild.style.width = 100 * (done + part * (item.scored + 1)) / all + "%";
      };
      await play(item, { mode, course: item.reading ? batch.reading : content, onRound: fill });
      done += item.scored + 1;
      if (alive()) fill(0);
    }
  }

  if (!alive()) return;
  note?.remove();
  bar.firstChild.style.width = "100%";
  const stars = practice || level === 5 ? starsFor(right, total) : lessonStars(right, total);
  const passed = practice || levelPassed(level, stars);
  if (review) clearMisses(slot, weekWordIds(course, node.week));
  if (returned.length) p.waiting = waitingAfter(slot, { unlockedIds: units, returned });
  let fresh = [];
  if (practice) {
    if (!slot.days.includes(today())) slot.days.push(today());
  } else if (passed) fresh = completeNode(slot, nodes, node, today(), level, stars);
  slot.lastStars = stars;
  app.saveSlot();
  setCoach(null);
  coach.mood(passed ? "cheer" : "hello");
  if (passed) {
    app.audio.play(course.ui_clips.yes);
    const said = lessonEnd(fresh, before < GOAL_DEFAULT && minutesToday(slot, today()) >= GOAL_DEFAULT,
      { level: !practice && node.type === "lesson" ? teacherLine("level" + level) : null, week: teacherLine("week"), bye: teacherLine("bye") });
    teacherSays(coach, said.find(id => LINES[id]));
  } else {
    const line = teacherLine("miss");
    teacherSays(coach, line);
    say(line);
  }
  const scene = h("div", { class: "world-reward" });
  scene.innerHTML = rewardScene(world);
  if (total) scene.append(starsRow(stars));
  // What comes next: the reward game, then the next lesson. The child starts it, so the stars and her goodbye are never cut off.
  const next = passed && !practice && node.type === "lesson" ? nextLessonAfterWin(nodes, p.done, device.unlockedWeek) : null;
  const nextLevel = next && next.type === "lesson" ? Math.min(5, levelsDone(next, p.done) + 1) : undefined;
  const openNext = () => app.go("guided", { id: next.id, level: nextLevel });
  const goOn = () => {
    if (!alive()) return;
    app.audio.stop();
    coach.hush();
    const onward = next ? openNext : leave; // after the last open lesson the game still comes, then Home
    const reward = chooseRewardGame(Math.max(0, (p.lessons[today()] || 0) - 1));
    if (!reward) return onward();
    row.remove(); // the game needs the room
    window.scrollTo(0, 0);
    app.onLeave(reward.mount(stage, { world, reducedMotion: matchMedia("(prefers-reduced-motion:reduce)").matches, audio: app.audio, sound: getSound(), clips: course.ui_clips,
      onWin: () => { if (alive()) onward(); } }));
  };
  stage.replaceChildren(...[
    h("h2", {}, tr(!passed ? "levels.retry" : review ? "guided.rewardReview" : "session.done")),
    passed ? scene : total ? starsRow(stars) : null,
    next ? h("p", { class: "msg next-up" }, tr("levels.nextUp", { L: course.unitById[next.uid].upper, t: trText("level." + nextLevel) })) : null,
    next || (passed && !practice && node.type === "lesson") ? bigButton([tr("ui.next"), " →"], goOn, "next") : null,
    practice || !passed || challenge ? bigButton(tr(practice ? "levels.more" : "levels.again"), () => app.go("guided", { practice, id: node.id, level }), "next") : null,
    bigButton(tr("ui.home"), leave, "ghost"),
  ].filter(Boolean));
  const key = milestoneRank(fresh);
  const label = !key ? "" : key.startsWith("week:") ? trText("cel.week", { n: key.slice(5) }) : trText("cel." + key);
  if (passed) await collectStar(app, label);
}
