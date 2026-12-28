// Ties the course, the games, the review schedule and the stored progress together.
import { collectStar } from "./celebrate.js";
import * as sch from "./schedule.js";
import { unitState, difficulty, recordAnswers } from "./store.js";
import { unlockedUnitIds, openView } from "./course.js";
import { addRingDay, dayKey, ringSegments } from "./score.js";
import { recordMiss } from "./path-logic.js";
import * as hearbuild from "./games/hearbuild.js";
import * as hear from "./games/hear.js";
import * as picture from "./games/picture.js";
import * as syllables from "./games/syllables.js";
import * as sayit from "./games/sayit.js";
import * as blend from "./games/blend.js";
import * as path from "./games/path.js";
import * as startpic from "./games/startpic.js";
import * as wheel from "./games/wheel.js";
import * as hidden from "./games/hidden.js";
import * as spell from "./games/spell.js";
import * as stream from "./games/stream.js";
import * as swap from "./games/swap.js";
import * as missing from "./games/missing.js";
import * as sort from "./games/sort.js";
import * as code from "./games/code.js";
import * as arrows from "./games/arrows.js";
import * as board from "./games/board.js";
import * as match from "./games/match.js";
import * as mean from "./games/mean.js";
import * as balloons from "./games/balloons.js";
import * as memory from "./games/memory.js";
import * as train from "./games/train.js";
import { picbuild, findword, puzzle } from "./games/wordgames.js";
import { HIDDEN_READY } from "./games/hidden-ready.js";
import { ready } from "./games/newgames-logic.js";
import { shuffle } from "./util.js";
import { translateWords, translateReady } from "./games/translate-logic.js";
import { boardReady } from "./games/board-logic.js";
import { olderQueue } from "./games/older-logic.js";
import { useAudio, instruct } from "./phrases.js";

export const GAME_MODS = { hearbuild, hear, pic: picture, syl: syllables, say: sayit, blend, path, startpic, wheel, hidden, spell, stream, swap, missing, sort, code, arrows, board, balloons, memory, train, picbuild, findword, puzzle, match, mean };
// The four younger games: played once after each new letter's card, and in free play. Never scored, no review card.
export const YOUNGER_IDS = ["path", "startpic", "wheel", "hidden"];
// The seven older games (reading games for the moderate class): text and emoji only, words from the moderate course.
export const OLDER_IDS = ["spell", "stream", "swap", "missing", "sort", "code", "arrows"];
// Game ids in free play order. Names come from strings.js as "game.<id>". say, blend and the younger games are not scored.
// "board": the letter board game, free play only (both classes). It is not scored and makes no review card.
// The two translation games (both classes): Russian word and English meaning. Words from the open weeks only.
export const TRANSLATE_IDS = ["match", "mean"];
// Balloons, pairs and the syllable train (both classes): made for one letter, played inside the levels and in free play.
export const NEW_IDS = ["balloons", "memory", "train"];
// Games that return {ok, right, total} instead of a rating: the seven older games and the two translation games.
export const TALLY_IDS = [...OLDER_IDS, ...TRANSLATE_IDS, ...NEW_IDS];
export const GAME_IDS = ["hear", "pic", "syl", "say", "blend", ...YOUNGER_IDS, ...NEW_IDS, ...OLDER_IDS, ...TRANSLATE_IDS, "board"];

// The games a course offers in free play. The moderate class has no recorded letters, so it gets the four younger games
// and the seven older ones (11); the beginner class keeps its ten and never shows the older games.
export const gamesFor = (course) => (course.track === "moderate" ? [...YOUNGER_IDS, ...NEW_IDS, ...OLDER_IDS, ...TRANSLATE_IDS, "board"] : GAME_IDS.filter((g) => !OLDER_IDS.includes(g)));

// One round of an older game, and the short mixed session of the moderate class (4 of the 7 games).
export const olderItem = (game) => ({ key: "older:" + game, game });
export const olderSession = (n = 4, rand = Math.random, pool = OLDER_IDS) => olderQueue(pool, n, rand).map(olderItem);

// One round of a younger game for letter uid.
export const youngerItem = (game, uid) => ({ key: game + ":" + uid, game, uid });

// The younger games a letter gets. A letter whose words only contain it (a unit with "contains": Ы Й Ь Ъ) skips "startpic" (which pictures START with it).
export const youngerFor = (course, uid) => YOUNGER_IDS.filter((g) => !(g === "startpic" && course.unitById[uid].contains));

// The course the games play with: the moderate class sees only the words of the weeks that are open.
export const playCourse = (app) => openView(app.course, app.device.unlockedWeek);

export const unlockedIds = (app) => unlockedUnitIds(app.course, app.device.unlockedWeek);

export function unlockedSyls(app) {
  const open = new Set(unlockedIds(app));
  return app.course.syllables.filter((s) => s.parts.every((p) => open.has(p)));
}

// A letter counts as strong once 2 of its 4 ring segments are full, or placement found it known.
export function strong(app, id) {
  const us = unitState(app.slot, id);
  return us.known || ringSegments(us.rings).reduce((a, b) => a + b, 0) >= 2;
}

export function unlockedReading(app) {
  const open = new Set(unlockedIds(app));
  return (app.course.reading || []).filter((r) => r.parts.every((p) => open.has(p)));
}

// The scored items that the schedule knows about.
export function buildItems(app) {
  const c = app.course;
  const ids = unlockedIds(app);
  const items = [];
  for (const id of ids) {
    const u = c.unitById[id];
    items.push({ key: "hear:" + id, game: "hear", unit: u.order, uid: id });
    if (picture.eligibleWords(c, u, true).length) items.push({ key: "pic:" + id, game: "pic", unit: u.order, uid: id });
  }
  for (const s of unlockedSyls(app)) {
    const order = Math.max(...s.parts.map((p) => c.unitById[p].order));
    items.push({ key: "syl:" + s.id, game: "syl", unit: order, sid: s.id });
  }
  for (const r of unlockedReading(app)) {
    const order = Math.max(...r.parts.map((p) => c.unitById[p].order));
    items.push({ key: "syl:rw_" + r.id, game: "syl", unit: order, rid: r.id });
  }
  return items;
}

// Review cards use stable word ids on both tracks, alongside the original beginner cards.
function wordCards(course, units) {
  const words = translateWords(course, units);
  return words.length < 2 ? [] : words.map(w => ({
    key: "mean:" + w.id, game: "mean", wid: w.id, uid: w.first, unit: course.unitById[w.first].order,
  }));
}

export function reviewItems(app, course = playCourse(app), units = unlockedIds(app)) {
  const words = wordCards(course, units);
  const translated = new Set(words.map(item => item.wid));
  for (const w of hearbuild.buildWords(course, units)) {
    if (translated.has(w.id)) continue;
    const uid = w.first || w.parts[0];
    words.push({ key: "build:" + w.id, game: "hearbuild", wid: w.id, uid, unit: course.unitById[uid].order });
  }
  if (course.track === "moderate") return words;
  const original = buildItems(app).filter(item => {
    if (item.uid) return units.includes(item.uid);
    const entry = item.sid ? course.sylById[item.sid] : course.readById[item.rid];
    return entry.parts.every(uid => units.includes(uid));
  });
  return [...original, ...words];
}

// What free play can offer for a game. say, blend and the younger games have no schedule, so they get their own items.
export function freeItems(app, game) {
  if (game === "board") return boardReady({ course: playCourse(app), unlockedIds: unlockedIds(app), unlockedSyls: unlockedSyls(app), strong: (id) => strong(app, id) }) ? [{ key: "board", game }] : [];
  if (NEW_IDS.includes(game)) {
    const at = { course: playCourse(app), unlockedIds: unlockedIds(app) };
    const uid = shuffle(at.unlockedIds).find((id) => ready(game, { ...at, uid: id }));
    return uid ? [youngerItem(game, uid)] : [];
  }
  if (TRANSLATE_IDS.includes(game)) return translateReady(translateWords(playCourse(app), unlockedIds(app))) ? [olderItem(game)] : [];
  if (OLDER_IDS.includes(game)) return app.course.track === "moderate" ? [olderItem(game)] : [];
  if (YOUNGER_IDS.includes(game)) {
    let ids = unlockedIds(app).filter((id) => youngerFor(app.course, id).includes(game) && (game !== "hidden" || HIDDEN_READY.includes(app.course.unitById[id].upper)));
    // moderate course: some letters have no word (or one word), and these games need words for the letter
    if (app.course.track === "moderate") ids = ids.filter((id) => playCourse(app).unitById[id].words.length >= (game === "wheel" ? 2 : game === "hidden" ? 0 : 1));
    return ids.map((id) => youngerItem(game, id));
  }
  if (game === "say") {
    return [
      ...unlockedIds(app).map((id) => ({ key: "say:" + id, game, uid: id })),
      ...unlockedSyls(app).map((s) => ({ key: "say:s_" + s.id, game, sid: s.id })),
    ];
  }
  if (game === "blend") return unlockedSyls(app).filter((s) => s.type === "cv").map((s) => ({ key: "blend:" + s.id, game, sid: s.id }));
  return buildItems(app).filter((it) => it.game === game);
}

// units: play with only these letters' words (the guided path); weak: word ids to ask about first (week review).
export function makeCtx(app, stage, { single = false, free = false, units = null, weak = [], course = playCourse(app), mode, focus, reviewWord } = {}) {
  useAudio(app.audio); // the spoken phrases use the same shared player
  return {
    app,
    course,
    difficulty: mode,
    answer: (uid, ok) => { if (!free) recordAnswers(app.slot, uid || focus, [ok]); },
    wordAnswer(word, ok) {
      if (!free) recordAnswers(app.slot, word.first || focus, [ok]);
      if (reviewWord) reviewWord(word.id, ok);
    },
    audio: app.audio,
    stage,
    single,
    free,
    unlockedIds: units || unlockedIds(app),
    weak,
    miss: (wordId) => recordMiss(app.slot, wordId),
    unlockedSyls: units ? course.syllables.filter(s => s.parts.every(id => units.includes(id))) : unlockedSyls(app),
    unlockedReading: unlockedReading(app).filter(r => !units || r.parts.every(id => units.includes(id))),
    optionCount: mode === "easy" ? 2 : mode === "hard" ? 4 : mode === "normal" ? 3 : app.device.unlockedWeek <= 1 ? 2 : 3,
    unitState: (id) => unitState(app.slot, id),
    strong: (id) => strong(app, id),
    card: (key) => app.slot.cards[key],
  };
}

// Plays one item and returns the game's result: {rating, ok, ...}
export async function playItem(app, stage, item, opts) {
  const focus = item.uid || opts?.focus;
  const mode = opts?.mode || (focus && difficulty(app.slot, focus));
  const ctx = makeCtx(app, stage, { ...opts, focus, mode });
  ctx.lead = opts?.lead;
  instruct(item.game, opts?.lead); // the game's spoken instruction, once; the game's own clips wait behind it
  // A lesson's item may hold several rounds of a one-question game: they are played as one activity.
  const rounds = item.rounds || [item];
  let result;
  let right = 0;
  for (const [i, round] of rounds.entries()) {
    const now = item.rounds ? { game: item.game, ...round } : item;
    ctx.more = i < rounds.length - 1;
    result = await GAME_MODS[item.game].run(ctx, now);
    if (!stage.isConnected) return { skipped: true };
    right += Number(!!result.ok);
    if (!opts?.free && result.rating && !now.wid) {
      const owners = now.sid ? ctx.course.sylById[now.sid].parts :
        now.rid ? app.course.readById[now.rid].parts : [now.uid || focus];
      for (const uid of new Set(owners)) ctx.answer(uid, result.ok);
    }
    if (item.game === "hearbuild") {
      const word = ctx.course.wordById[now.wid] || ctx.course.readById[now.wid];
      ctx.wordAnswer(word, result.ok);
      if (word.first && focus !== word.first) ctx.answer(focus, result.ok);
    }
    opts?.onRound?.((i + 1) / rounds.length, now, result);
  }
  if (item.rounds) result = { ok: right === rounds.length, right, total: rounds.length };
  if (stage.isConnected && !opts?.free && !opts?.single && !result.skipped &&
      (item.rounds || !["hear", "pic", "syl", "board"].includes(item.game))) await collectStar(app);
  return result;
}

// Stores the review and fills ring days. Free play never calls this.
export function applyResult(app, item, result, now = new Date()) {
  const slot = app.slot;
  const key = item.key;
  slot.cards[key] = sch.review(slot.cards[key] || sch.newCard(key, now), result.rating, now);
  if (!item.wid && (result.rating === "good" || result.rating === "hard")) {
    const day = dayKey(now);
    const owners = item.rid ? app.course.readById[item.rid].parts : item.game === "syl" ? app.course.sylById[item.sid].parts : [item.uid];
    for (const id of owners) {
      const us = unitState(slot, id);
      us.rings[item.game] = addRingDay(us.rings[item.game], day);
    }
  }
}

export function pendingPlacement(app) {
  if (app.course.track === "moderate") return false; // no recorded letters to place
  return app.device.unlockedWeek > app.slot.placedWeek;
}

export function unitsToPlace(app) {
  const ids = [];
  for (let i = app.slot.placedWeek; i < Math.min(app.device.unlockedWeek, app.course.weeks.length); i++) ids.push(...app.course.weeks[i].units);
  return ids;
}
