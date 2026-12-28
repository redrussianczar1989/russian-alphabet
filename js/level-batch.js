// Decides what one lesson contains. Every activity is made here with its questions, so a lesson can be counted before it is played:
//   scored: how many answers give points. taps: the fewest taps the activity needs. asks: what is asked, for the repeat rules.
// Exploring (path, wheel, hidden, puzzle, blend) has scored 0. In picbuild every letter or syllable placed is one answer;
// in hearbuild and train one finished word is one answer.
import { shuffle } from "./util.js";
import { buildWords } from "./games/hearbuild.js";
import { balloonRounds, memoryCards, trainRounds, splitFor, ready, soundChoices } from "./games/newgames-logic.js";
import { differentLetters, makePathPuzzle, pickStartPics } from "./games/younger-logic.js";
import { translateWords, translateReady, meanRounds, pairsRound } from "./games/translate-logic.js";
import { missingPuzzle, spellPuzzle } from "./games/older-logic.js";
import { HIDDEN_READY } from "./games/hidden-ready.js";

export const MAX_SCORED = 15;
export const WANT_SCORED = 10;
export const MAX_TAPS = 34;
export const MAX_ACTIVITIES = 4;
export const MAX_SAME = 3; // one letter is the right answer at most three times in a lesson
export const EXPLORE = ["path", "wheel", "hidden", "puzzle", "blend"];
const HIDDEN_TAPS = 11; // ten letters in the scene and Next; varied.test checks it against the scenes

export function readingCourse(course, units) {
  const alphabet = units.map((id) => course.unitById[id]);
  const chars = new Set(alphabet.map((u) => u.lower));
  const words = course.words.filter((w) => [...w.text].every((ch) => chars.has(ch)));
  return { ...course, units: alphabet, words, all_words: course.all_words || course.words,
    categories: course.categories?.filter((cat) => words.some((w) => w.category === cat)) };
}

const CLOSE = ["ая", "ао", "оё", "ую", "еэиы", "иый", "бп", "вф", "гкх", "дт", "жшщ", "зсц", "чщ", "ъь"];
const close = (a, b) => a === b || CLOSE.some((g) => g.includes(a) && g.includes(b));
// One extra tile for a word: met before, of the same kind, and unlike every piece, by sound too, so only one tile can ever be right.
export function pickDecoy(parts, met, texts = new Set()) {
  const single = parts.every((p) => [...p].length === 1);
  const fits = met.filter((d) => ([...d].length === 1) === single && !parts.includes(d) && parts.every((_, i) => !texts.has(parts.map((p, k) => (k === i ? d : p)).join(""))) &&
    (single ? parts.slice(1).every((p) => !close(p, d)) : parts.every((p) => p[0] !== d[0])));
  return shuffle(fits)[0] || null;
}

// The pieces a picture word is built from: letters when it is short, syllables when it is long. null: not a good word to build.
export function buildParts(course, word) {
  const letters = [...word.text];
  if (letters.length <= 5) return letters.length >= 3 ? letters : null;
  const split = splitFor(course, word);
  if (split && split.length >= 2 && split.length <= 5) return split;
  return letters.length === 6 ? letters : null;
}

// With fewer than three letters open every answer would be the same one, so the next letters are shown and heard first and then join in.
export function friendLetters(course, units) {
  return Object.values(course.unitById).filter((u) => !units.includes(u.id)).sort((a, b) => a.order - b.order).slice(0, Math.max(0, 3 - units.length));
}

export function levelBatch(course, units, uid, level, mode = "normal", challenge = false, back = []) {
  const friends = challenge ? [] : friendLetters(course, units);
  units = [...units, ...friends.map((u) => u.id)];
  const mostTaps = MAX_TAPS - Number(friends.length > 0); // their card has a Ready button
  const moderate = course.track === "moderate";
  const focus = course.unitById[uid];
  const options = mode === "easy" ? 2 : mode === "hard" ? 4 : 3;
  const reading = readingCourse(course, units);
  const withFocus = reading.words.filter((w) => w.text.includes(focus.lower));
  if (withFocus.length) reading.words = withFocus;
  const heard = (w) => w && w.clip && !course.pending?.has(w.clip);
  const wordsOf = (id) => course.unitById[id].words.map((wid) => course.wordById[wid]).filter(heard);
  const own = wordsOf(uid);
  const others = units.filter((id) => id !== uid).flatMap(wordsOf);
  const clear = (w) => w.clear_start !== false;
  const args = { course, unlockedIds: units, uid, optionCount: options };

  const allTexts = new Set((course.all_words || course.words).map((w) => w.text));
  const items = [];
  const used = new Map(); // "word:id" or "syl:id" -> how many activities of this lesson ask it
  const rights = new Map(); // letter -> how often it is the right answer
  const left = (id, more = []) => MAX_SAME - (rights.get(id) || 0) - more.filter((x) => x === id).length;
  const free = (key) => (used.get(key) || 0) < 2;
  const scored = () => items.reduce((n, it) => n + it.scored, 0);
  const taps = () => items.reduce((n, it) => n + it.taps, 0);
  const has = (game) => items.some((it) => it.game === game);
  const add = (it) => {
    if (!it || has(it.game) || items.length >= MAX_ACTIVITIES || scored() + it.scored > MAX_SCORED || taps() + it.taps > mostTaps) return false;
    items.push(it);
    for (const id of it.rights || []) rights.set(id, (rights.get(id) || 0) + 1);
    for (const key of new Set(it.asks)) used.set(key, (used.get(key) || 0) + 1);
    return true;
  };
  const missingAnswers = () => WANT_SCORED - scored();
  // n words, least used first, in the order of the pools; never one that two activities already ask.
  const take = (n, ...pools) => {
    const out = [];
    const all = pools.flatMap((p) => shuffle(p));
    for (const uses of [0, 1]) for (const w of all) {
      if (out.length < n && (used.get("word:" + w.id) || 0) === uses && !out.some((x) => x.id === w.id || x.text === w.text)) out.push(w);
    }
    return out;
  };
  const wordAsks = (list) => list.map((w) => "word:" + w.id);
  const item = (game, rest) => ({ key: game + ":" + uid, game, uid, asks: [], ...rest });
  // A question must differ from every earlier one: same letter, other choices.
  const boards = new Set();
  const choicesFor = (id) => {
    for (let i = 0; i < 40; i++) {
      const ids = soundChoices(course, id, i < 20 ? units : units.filter((u) => u === id || Math.random() < 0.5), options); // few letters open: a new letter on the board makes a new question
      const key = id + "|" + ids.slice().sort().join();
      if (!boards.has(key)) { boards.add(key); return ids; }
    }
    return null;
  };

  const make = {
    balloons() {
      // Only letters met so far are asked. While they are few, a letter comes again among other balloons.
      const board = [];
      const seen = new Set();
      for (let i = 0; board.length < 4 && i < 40; i++) for (const r of balloonRounds({ ...args, unlockedIds: units })) {
        const key = r.targetId + r.options.map((o) => o.id).sort();
        if (board.length >= 4 || seen.has(key) || !units.includes(r.targetId) || left(r.targetId, board.map((x) => x.targetId)) < 1) continue;
        seen.add(key);
        board.push(r);
      }
      return board.length >= 2 ? item("balloons", { board, rights: board.map((r) => r.targetId), scored: board.length, taps: board.length + 1 }) : null;
    },
    memory() {
      const board = memoryCards({ ...args, difficulty: mode === "easy" ? "easy" : "normal" });
      const ids = [...new Set(board.map((c) => c.wordId))];
      return ids.length ? item("memory", { board, scored: ids.length, taps: board.length + 1, asks: ids.map((id) => "word:" + id) }) : null;
    },
    train() {
      const board = ready("train", args) ? trainRounds(args).slice(0, 3) : [];
      return board.length ? item("train", { board, scored: board.length, taps: board.reduce((n, r) => n + r.parts.length, 1), asks: board.map((r) => "word:" + r.wordId) }) : null;
    },
    path() {
      const learned = differentLetters(course, units, focus);
      let board = null;
      for (let i = 0; i < 12; i++) {
        const pz = makePathPuzzle({ course, targetId: uid, distractorIds: learned });
        if (!board || pz.path.length < board.path.length) board = pz;
      }
      return item("path", { board, scored: 0, taps: board.path.length });
    },
    startpic() {
      const wordIds = focus.contains ? [] : take(4, own.filter(clear)).map((w) => w.id);
      if (wordIds.length < 1) return null;
      const board = pickStartPics({ course, targetId: uid, learnedIds: units, unlockedIds: units, wordIds });
      return item("startpic", { board, scored: board.targets, taps: board.targets + 1, asks: wordIds.map((id) => "word:" + id) });
    },
    wheel() {
      const n = Math.min(5, course.unitById[uid].words.length);
      return n >= 2 ? item("wheel", { scored: 0, taps: n + 1 }) : null;
    },
    hidden() { return HIDDEN_READY.includes(focus.upper) ? item("hidden", { scored: 0, taps: HIDDEN_TAPS }) : null; },
    blend() {
      const s = shuffle(sylls()).find((x) => x.type === "cv" && x.parts.includes(uid) && free("syl:" + x.id));
      return s ? item("blend", { key: undefined, sid: s.id, scored: 0, taps: 2, asks: ["syl:" + s.id] }) : null;
    },
    // Hear a sound, find its letter. This letter in turn with letters met before.
    hear(n) {
      const rest = [...back, ...shuffle(units.filter((id) => id !== uid && !back.includes(id) && !course.pending?.has(course.unitById[id].sound)))];
      const rounds = [];
      for (let i = 0; i < Math.min(n, 6); i++) {
        const at = ((i - 1) / 2) % Math.max(1, rest.length);
        const turnOf = i % 2 ? [...rest.slice(at), ...rest.slice(0, at), uid] : [uid, ...rest];
        const id = turnOf.find((x) => left(x, rounds.map((r) => r.uid)) > 0);
        const ids = id && choicesFor(id);
        if (ids) rounds.push({ uid: id, ids });
      }
      return rounds.length ? item("hear", { rounds, rights: rounds.map((r) => r.uid), scored: rounds.length, taps: rounds.length, asks: [] }) : null;
    },
    // See and hear a picture, tap its first letter.
    pic(n) {
      if (moderate) return null;
      const ok = (w) => clear(w) && !course.unitById[w.first].contains;
      const mine = focus.contains ? [] : take(Math.ceil(n / 2), own.filter(ok));
      const first = others.filter((w) => ok(w) && back.includes(w.first));
      const more = take(n, first, others.filter((w) => ok(w) && !first.includes(w))).filter((w) => !mine.includes(w));
      const words = [...mine, ...more.slice(0, n - mine.length)];
      if (words.length < n) words.push(...take(n, own.filter(ok)).filter((w) => !focus.contains && !words.includes(w)).slice(0, n - words.length));
      const kept = [];
      for (const w of [...words, ...take(n, others.filter(ok))]) if (kept.length < n && !kept.includes(w) && left(w.first, kept.map((x) => x.first)) > 0) kept.push(w);
      const rounds = shuffle(kept).map((w) => ({ uid: w.first, word: w.id, ids: choicesFor(w.first) })).filter((r) => r.ids);
      return rounds.length >= 2 ? item("pic", { rounds, rights: rounds.map((r) => r.uid), scored: rounds.length, taps: rounds.length, asks: rounds.map((r) => "word:" + r.word) }) : null;
    },
    // Hear a syllable, tap it in writing. From the first decodable words on, up to two of them come after the syllables.
    syl(n) {
      const all = shuffle(sylls()).sort((a, b) => Number(b.parts.includes(uid)) - Number(a.parts.includes(uid)));
      if (all.length < 2) return null;
      if (all.length <= 6) { // three vowels make six pairs: each letter of the week takes its own two, so no pair comes back
        const partner = units[(units.indexOf(uid) + 1) % units.length];
        const pair = all.filter((s) => s.parts.includes(uid) && s.parts.includes(partner) && free("syl:" + s.id)).slice(0, 2);
        return pair.length ? item("syl", { rounds: pair.map((s) => ({ sid: s.id })), scored: pair.length, taps: pair.length * (mode === "hard" ? 1 : 2), asks: pair.map((s) => "syl:" + s.id) }) : null;
      }
      const open = new Set(units);
      const read = moderate ? [] : (course.reading || []).filter((r) => heard(r) && r.parts.every((p) => open.has(p)));
      const words = read.length >= 3 ? take(2, read.filter((r) => r.text.includes(focus.lower)), read) : [];
      const picked = all.filter((s) => free("syl:" + s.id)).slice(0, n - words.length);
      const rounds = [...picked.map((s) => ({ sid: s.id })), ...words.map((r) => ({ rid: r.id }))];
      return item("syl", { rounds, scored: rounds.length, taps: rounds.length * (mode === "hard" ? 1 : 2), asks: [...picked.map((s) => "syl:" + s.id), ...wordAsks(words)] });
    },
    // See and hear a picture, tap its written word among three that start with different letters.
    findword(n) {
      const pool = [...own, ...others];
      const rounds = take(n, own, others).map((w) => {
        const opts = [w];
        for (const x of [...shuffle(pool), ...shuffle(course.words)]) {
          if (opts.length >= 3) break;
          if (opts.every((o) => o.text[0] !== x.text[0] && o.emoji !== x.emoji)) opts.push(x);
        }
        return { word: w.id, options: shuffle(opts.map((o) => o.id)) };
      });
      return rounds.length >= 2 ? item("findword", { board: rounds, scored: rounds.length, taps: rounds.length, asks: rounds.map((r) => "word:" + r.word) }) : null;
    },
    mean(n) { return translated("mean", n); },
    match(n) { return translated("match", n); },
    missing(n) {
      if (!moderate) return null;
      const words = take(n, reading.words);
      return words.length >= 3 ? item("missing", { reading: true, board: words.map((w) => missingPuzzle(reading, w, Math.random, 3)), scored: words.length, taps: words.length, asks: wordAsks(words) }) : null;
    },
    sort(n) {
      if (!moderate || (reading.categories || []).length < 2) return null;
      const words = take(n, reading.words.filter((w) => reading.categories.includes(w.category)));
      return words.length >= 3 && new Set(words.map((w) => w.category)).size >= 2
        ? item("sort", { reading: true, board: words, scored: words.length, taps: words.length * 2, asks: wordAsks(words) }) : null;
    },
    spell(n) {
      if (!moderate) return null;
      const words = take(n, reading.words.filter((w) => [...w.text].length >= 3));
      return words.length >= 3 ? item("spell", { reading: true, board: words.map((w) => spellPuzzle(reading, w)), scored: words.length, taps: words.length, asks: wordAsks(words) }) : null;
    },
    // Put a cut-up picture together.
    puzzle() {
      const w = take(1, own, others)[0];
      return w ? item("puzzle", { word: w.id, scored: 0, taps: 7 }) : null;
    },
    // Build a picture's word from its own letters or syllables; the first one is placed. The word shows faintly while it holds letters not met yet.
    picbuild(want) {
      const met = new Set(units.map((id) => course.unitById[id].lower));
      const rounds = [];
      let n = 0;
      for (const w of take(99, own, others)) {
        const parts = buildParts(course, w);
        if (!parts || n + parts.length - 1 > want + 1 || rounds.length >= 3) continue;
        rounds.push({ word: w.id, parts, decoy: mode === "easy" && !moderate ? null : pickDecoy(parts, [...met, ...sylls().map((x) => x.text.toLowerCase())], allTexts), model: ![...w.text].every((ch) => met.has(ch)) });
        n += parts.length - 1;
        if (n >= want - 1) break;
      }
      return n >= 2 ? item("picbuild", { board: rounds, scored: n, taps: n + 1, asks: rounds.map((r) => "word:" + r.word) }) : null;
    },
    // Hear a word whose letters are all known and build it.
    hearbuild(n, hardest = false) {
      const all = buildWords(course, units).filter((w) => [...w.text].length <= 7);
      const top = hardest ? shuffle(all).sort((a, b) => b.text.length - a.text.length).slice(0, Math.max(6, Math.ceil(all.length / 2))) : all;
      const words = take(n, top.filter((w) => w.text.includes(focus.lower)), top);
      return words.length ? item("hearbuild", { rounds: words.map((w) => ({ wid: w.id })), scored: words.length, taps: words.reduce((t, w) => t + [...w.text].length + 1, 0), asks: wordAsks(words) }) : null;
    },
  };
  function sylls() {
    return (course.starter_syllables || course.syllables).filter((s) => s.clip && !course.pending?.has(s.clip) && s.parts.every((id) => units.includes(id)));
  }
  function translated(game, n) {
    const all = translateWords(course, units).filter(heard);
    const words = translateReady(all) ? take(n, all.filter((w) => own.includes(w)), all) : [];
    if (words.length < 3) return null;
    const ids = words.map((w) => w.id);
    const board = game === "mean" ? meanRounds(all, ids.length, Math.random, ids, options) : pairsRound(all, ids.length, Math.random, ids);
    return item(game, { key: "older:" + game, board, scored: ids.length, taps: game === "mean" ? ids.length : ids.length * 2 + 1, asks: wordAsks(words) });
  }
  // Reach ten answers, then three activities. Each filler belongs to this level only, so no game fills up a whole letter.
  const fill = (...games) => {
    for (const [game, most] of games) {
      if (scored() >= WANT_SCORED && items.length >= 3) return;
      if (!has(game)) add(make[game](Math.min(most, Math.max(3, missingAnswers()))));
    }
  };

  const place = Math.max(0, units.indexOf(uid)); // units come in path order, so neighbours always get another turn
  const turn = place % 3;
  const odd = place % 2 === 1;
  const few = units.length <= 3; // the first week
  const pairOrBalloons = () => add(make.memory()) || add(make.balloons());
  if (challenge) {
    add(make.hearbuild(3, true)) || add(make.picbuild(6));
    add(make.mean(4));
    add(moderate ? make.match(4) : make.findword(4));
    fill(["hear", 4]);
  } else if (level === 1) { // Meet: hear it, find it, see it. Three sets in turn along the path; the letter card always comes first.
    if (turn === 0) { add(make.balloons()); add(make.path()); }
    else if (turn === 1) add(make.hidden()) || add(make.puzzle());
    else { if (few) add(make.memory()); add(make.path()); if (!has("memory")) add(make.wheel()) || add(make.puzzle()); }
    const pics = make.startpic();
    if (turn < 2 || has("memory") || pics?.scored >= 4) add(pics);
    else add(make.pic(4)) || add(make.balloons());
    add(make.hear(Math.max(2, Math.min(6, missingAnswers()))));
    fill(["balloons", 4]);
  } else if (level === 2) { // Words: pictures and what they are called. Three sets in turn here too.
    if (turn === 1) pairOrBalloons();
    else {
      if (turn === 0) add(make.balloons());
      add(make.hidden()) || (turn === 2 && make.wheel() && add(make.puzzle())); // no wheel: level 1 had the puzzle
    }
    if (moderate) add(make.match(4)); else add(make.pic(back.length ? 4 : 3));
    if (turn) add(make.findword(4));
    add(make.mean(Math.max(4, Math.min(6, missingAnswers()))));
    fill(["findword", 5], ["hear", 6]);
  } else if (level === 3) { // Read: syllables and written words. Three sets in turn.
    if (turn !== 1) add(make.blend()) || add(turn ? make.puzzle() : make.wheel());
    add(make.missing(4));
    if (turn === 2) add(make.syl(5)); else add(make.sort(4)) || add(make.syl(5));
    if (turn === 0) add(make.findword(Math.max(4, Math.min(5, missingAnswers()))));
    else if (turn === 1 || !has("missing")) add(make.match(4));
    fill(...(turn === 1 ? [["findword", 4], ["hear", 6]] : [["hear", 6], ["match", 4], ["pic", 4]]));
  } else if (level === 4) { // Build: words from letters and syllables. Three sets in turn.
    if (turn < 2) add(make.train()) || add(turn ? make.wheel() : make.puzzle());
    add(make.picbuild(has("train") || turn === 2 ? 6 : 8));
    if (turn === 1) add(make.spell(4)) || add(make.mean(4));
    else add(make.hearbuild(2));
    if (turn === 2) add(make.findword(4));
    fill(...(turn === 0 ? [["startpic", 4], ["spell", 4], ["mean", 4], ["match", 4]] : [["mean", 4], ["spell", 4], ["startpic", 4], ["puzzle", 1]]));
  } else { // Master: one of each kind, no help
    add(make.train()) && !odd ? 0 : (odd && add(make.memory())) || add(make.balloons());
    add(make.mean(4));
    if (back.length || !(add(make.missing(3)) || (!few && add(make.syl(3))))) add(make.hear(3));
    add(make.hearbuild(2)) || add(make.picbuild(Math.min(4, MAX_SCORED - scored() - 1)));
  }
  return { items, reading, mix: items.map((it) => it.game), scored: scored(), taps: taps() };
}
