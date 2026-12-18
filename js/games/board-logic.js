// The pure parts of the letter board game: the 20 squares, the die, moving, and the tasks. No page, no storage.
// Tasks are drawn only from what the device has unlocked (ids passed in); everything random takes a rand function,
// so tests/logic.test.mjs can run it with a fixed seed.
import { shuffle } from "../util.js";
import { SOUND_ALIKE } from "./older-logic.js";

export const SIZE = 20; // squares 0 (start) to 19 (finish)
export const COLS = 5;
export const ROWS = 4;
export const BONUS = [6, 12]; // star squares
export const JUMP = 3; // a star jumps forward this many squares
export const POINTS = { right: 10, star: 5 }; // kept in this game only; nothing is stored on the device

const pickOne = (list, rand) => list[Math.floor(rand() * list.length)];

// ---------------------------------------------------------------- the board
// The path winds: row 0 runs left to right, row 1 right to left, and so on.
export function cellPos(i) {
  const row = Math.floor(i / COLS);
  const k = i % COLS;
  return { row, col: row % 2 === 0 ? k : COLS - 1 - k };
}

export function cellType(i) {
  if (i === 0) return "start";
  if (i === SIZE - 1) return "finish";
  return BONUS.includes(i) ? "bonus" : "plain";
}

export function rollDie(rand = Math.random) {
  return 1 + Math.floor(rand() * 6);
}

// Where the token lands: it never goes past the finish.
export const landingFor = (pos, roll) => Math.min(pos + roll, SIZE - 1);

// After the task on a landed square. Wrong: back to where this roll began. Right: stay, and a star jumps forward.
export function settle(from, landed, right) {
  if (!right) return { pos: from, back: true, bonus: false, finished: false };
  const bonus = cellType(landed) === "bonus";
  const pos = bonus ? Math.min(landed + JUMP, SIZE - 1) : landed;
  return { pos, back: false, bonus, finished: pos === SIZE - 1 };
}

// The finish square has no task: the child has arrived.
export const needsTask = (landed) => landed < SIZE - 1;

// ---------------------------------------------------------------- tasks
export const taskKinds = (track) => (track === "moderate" ? ["read", "spell"] : ["hear", "first"]);

// Same rule as the picture game: words whose first letter does not sound like the letter wait until the letter is strong;
// a unit that only "contains" its letter (Ы Й Ь Ъ) has no word that starts with it.
const startWords = (course, unit, strong) => (unit.contains ? [] : unit.words.map((id) => course.wordById[id]).filter((w) => w.clear_start !== false || strong));

const letterText = (u) => u.upper + " " + u.lower;

// Beginner, a: hear a letter sound or a syllable and pick it from three written options.
function hearTask(d, rand, last) {
  const { course } = d;
  const letters = d.unlockedIds.map((id) => course.unitById[id]).filter((u) => u.sound);
  const syls = d.unlockedSyls.filter((s) => s.clip);
  const pool = [
    ...letters.map((u) => ({ type: "letter", id: "l:" + u.id, text: letterText(u), clip: u.sound })),
    ...syls.map((s) => ({ type: "syl", id: "s:" + s.id, text: s.text, clip: s.clip })),
  ];
  const fresh = pool.filter((p) => p.id !== last.hear);
  const list = fresh.length ? fresh : pool;
  if (!list.length) return null;
  const ans = pickOne(list, rand);
  let others = pool.filter((p) => p.type === ans.type && p.id !== ans.id && p.text.toLowerCase() !== ans.text.toLowerCase());
  if (others.length < 2) others = pool.filter((p) => p.id !== ans.id && p.text.toLowerCase() !== ans.text.toLowerCase());
  const wrong = shuffle(others, rand).slice(0, 2);
  if (wrong.length < 2) return null;
  last.hear = ans.id;
  const options = shuffle([{ id: ans.id, text: ans.text, ok: true }, ...wrong.map((p) => ({ id: p.id, text: p.text, ok: false }))], rand);
  return { kind: "hear", clip: ans.clip, answer: ans.text, options };
}

// Beginner, b: see a word picture and pick its first letter from three.
function firstTask(d, rand, last) {
  const { course } = d;
  const cands = [];
  for (const id of d.unlockedIds) {
    const u = course.unitById[id];
    for (const w of startWords(course, u, d.strong(id))) cands.push({ u, w });
  }
  const fresh = cands.filter((c) => c.w.id !== last.first);
  const list = fresh.length ? fresh : cands;
  if (!list.length) return null;
  const { u, w } = pickOne(list, rand);
  const others = d.unlockedIds.filter((id) => id !== u.id && course.unitById[id].lower !== u.lower);
  const plain = others.filter((id) => !course.unitById[id].contains);
  const wrong = shuffle(plain.length >= 2 ? plain : others, rand).slice(0, 2);
  if (wrong.length < 2) return null;
  last.first = w.id;
  const options = shuffle([{ id: u.id, text: letterText(u), ok: true }, ...wrong.map((id) => ({ id, text: letterText(course.unitById[id]), ok: false }))], rand);
  return { kind: "first", word: w, clip: w.clip, answer: letterText(u), options };
}

// Moderate, a: read a written word and pick its picture from three. The other two pictures differ in word and in drawing.
function readTask(d, rand, last) {
  const words = d.course.words.filter((w) => w.emoji && w.text);
  const fresh = words.filter((w) => w.id !== last.read);
  const list = fresh.length ? fresh : words;
  if (!list.length) return null;
  const w = pickOne(list, rand);
  const wrong = shuffle(words.filter((x) => x.id !== w.id && x.text !== w.text && x.emoji !== w.emoji), rand).slice(0, 2);
  if (wrong.length < 2) return null;
  last.read = w.id;
  const options = shuffle([{ id: w.id, text: w.text, word: w, ok: true }, ...wrong.map((x) => ({ id: x.id, text: x.text, word: x, ok: false }))], rand);
  return { kind: "read", word: w, answer: w.text, options };
}

// Letters a child may mix up, one for one (sounds alike or looks alike), added to the older games' table.
const EXTRA_ALIKE = { "н": ["п"], "п": ["н"], "щ": ["ш"], "ц": ["ч"], "ч": ["ц"], "л": ["м"], "м": ["л"], "у": ["ю"], "а": ["я"], "о": ["е"], "ш": ["щ"] };
const alikeFor = (ch) => [...new Set([...(SOUND_ALIKE[ch] || []), ...(EXTRA_ALIKE[ch] || [])])];

// Spellings that differ from the word in exactly one letter (same length), never a course word and never a word listed
// in course.not_words. Real Russian words outside both lists cannot be ruled out by the program.
export function oneLetterChanges(course, text) {
  const real = new Set([...(course.all_words || course.words).map((w) => w.text), ...(course.not_words || [])]);
  const chars = [...text];
  const out = [];
  chars.forEach((ch, i) => {
    for (const alt of alikeFor(ch)) {
      const c = chars.slice(); c[i] = alt;
      const s = c.join("");
      if (s === text || real.has(s) || /^[ьъы]/.test(s) || /(.)\1\1/.test(s) || out.some((o) => o.text === s)) continue;
      out.push({ text: s, at: i });
    }
  });
  return out;
}

// Moderate, b: hear the word and pick its spelling from three (one right, two with one letter changed).
// Only words that have a recorded clip are used. pending = the course's clips not recorded yet.
function spellTask(d, rand, last) {
  const pending = d.course.pending || new Set();
  const words = d.course.words.filter((w) => w.clip && !pending.has(w.clip));
  const fresh = words.filter((w) => w.id !== last.spell);
  for (const w of shuffle(fresh.length ? fresh : words, rand)) {
    const cands = shuffle(oneLetterChanges(d.course, w.text), rand);
    if (cands.length < 2) continue;
    const first = cands[0];
    const second = cands.find((c) => c.at !== first.at) || cands[1];
    last.spell = w.id;
    const options = shuffle([{ id: w.id, text: w.text, ok: true }, { id: "x:" + first.text, text: first.text, ok: false }, { id: "x:" + second.text, text: second.text, ok: false }], rand);
    return { kind: "spell", word: w, clip: w.clip, answer: w.text, options };
  }
  return null;
}

const MAKERS = { hear: hearTask, first: firstTask, read: readTask, spell: spellTask };

// d = { course, unlockedIds, unlockedSyls, strong }. last remembers the previous item of each kind (a different one is chosen next).
export function makeTask(kind, d, rand = Math.random, last = {}) {
  return MAKERS[kind](d, rand, last);
}

// Task number n (0, 1, 2 ...): the kinds take turns; when one has nothing to ask yet the other one is used.
export function nextTask(n, d, rand = Math.random, last = {}) {
  const kinds = taskKinds(d.course.track);
  for (let k = 0; k < kinds.length; k++) {
    const t = makeTask(kinds[(n + k) % kinds.length], d, rand, last);
    if (t) return t;
  }
  return null;
}

// Can this device play the board yet?
export function boardReady(d) {
  return taskKinds(d.course.track).some((k) => makeTask(k, d, Math.random, {}));
}
