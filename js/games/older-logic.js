// The pure parts of the seven older games (spell, stream, swap, missing, sort, code, arrows): no page, no storage.
// Every word comes from the course's own word list (course.words). Everything random takes a rand function,
// so tests/older.test.mjs can run it with a fixed seed.
import { shuffle } from "../util.js";

export const ROUND = 5; // items in one round (stream plays 2 boards, sort sorts 6 words)

const pickOne = (list, rand) => list[Math.floor(rand() * list.length)];
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

// A short session for the moderate class: n of the older games, each once, in a mixed order.
export function olderQueue(ids, n = 4, rand = Math.random) {
  return shuffle(ids, rand).slice(0, n);
}

// Distinct words, in a mixed order. keep(word) narrows the choice; fewer than n come back only if the course has fewer.
export function pickWords(course, n, rand = Math.random, keep = () => true) {
  return shuffle(course.words.filter(keep), rand).slice(0, n);
}

// The lower case letters the course teaches, without the hard and soft signs (they are never a word's first letter and look odd as a choice).
export function letterPool(course) {
  return course.units.map((u) => u.lower).filter((ch) => ch !== "ъ" && ch !== "ь");
}

// ---------------------------------------------------------------- spell
// Pairs of letters that sound alike when a child spells: a common mistake that still looks like a word.
export const SOUND_ALIKE = {
  "о": ["а"], "а": ["о"], "и": ["ы", "е"], "ы": ["и"], "е": ["и", "э"], "э": ["е"], "д": ["т"], "т": ["д"],
  "б": ["п"], "п": ["б"], "з": ["с"], "с": ["з"], "ж": ["ш"], "ш": ["ж"], "г": ["к"], "к": ["г"],
  "в": ["ф"], "ф": ["в"], "ч": ["щ"], "щ": ["ч"], "я": ["а"], "ю": ["у"], "ё": ["о"],
};

// Wrong spellings of one word: two letters swapped, a letter that sounds alike, a letter left out, a letter doubled.
// Never a course word and never a word listed in course.not_words (real words the course file knows a mistake could turn into).
export function misspellings(course, text) {
  const real = new Set([...(course.all_words || course.words).map((w) => w.text), ...(course.not_words || [])]);
  const out = [];
  const add = (s, kind) => {
    if (!s || s === text || real.has(s) || /^[ьъы]/.test(s) || /(.)\1\1/.test(s) || out.some((o) => o.text === s)) return;
    out.push({ text: s, kind });
  };
  const chars = [...text];
  for (let i = 0; i < chars.length; i++) {
    if (i + 1 < chars.length && chars[i] !== chars[i + 1]) {
      const c = chars.slice(); [c[i], c[i + 1]] = [c[i + 1], c[i]];
      add(c.join(""), "swap");
    }
    for (const alt of SOUND_ALIKE[chars[i]] || []) {
      const c = chars.slice(); c[i] = alt;
      add(c.join(""), "alike");
    }
    if (chars.length >= 4 && i > 0) add(chars.slice(0, i).concat(chars.slice(i + 1)).join(""), "drop");
    if (i > 0 && chars[i] !== chars[i - 1]) add(chars.slice(0, i + 1).concat(chars.slice(i)).join(""), "double");
  }
  return out;
}

// One item: a picture and three spellings, one right.
export function spellPuzzle(course, word, rand = Math.random) {
  const cands = shuffle(misspellings(course, word.text), rand);
  const first = cands[0];
  const second = cands.find((c) => c.text !== first.text && c.kind !== first.kind) || cands.find((c) => c.text !== first.text);
  const options = shuffle([{ text: word.text, ok: true }, { text: first.text, ok: false }, { text: second.text, ok: false }], rand);
  return { word, options };
}

export function spellRound(course, n = ROUND, rand = Math.random) {
  return pickWords(course, n, rand).map((w) => spellPuzzle(course, w, rand));
}

// ---------------------------------------------------------------- stream
export const STREAM_COLS = 7;
export const STREAM_ROWS = 4;

// A board of letters, one row per line, with 2 or 3 course words hidden in different rows. Cells are numbered
// row by row. words[i] = {id, text, emoji, row, start, end}. No other course word appears inside any row.
export function makeStreamBoard(course, { cols = STREAM_COLS, rows = STREAM_ROWS, count = 3, rand = Math.random } = {}) {
  const pool = letterPool(course);
  const fit = course.words.filter((w) => [...w.text].length >= 3 && [...w.text].length <= cols);
  for (let attempt = 0; attempt < 200; attempt++) {
    const chosen = [];
    for (const w of shuffle(fit, rand)) {
      if (chosen.length === count) break;
      if (!chosen.some((c) => c.emoji === w.emoji || c.id === w.id)) chosen.push(w);
    }
    const rowIds = shuffle([...Array(rows).keys()], rand).slice(0, chosen.length);
    const cells = Array.from({ length: cols * rows }, () => pickOne(pool, rand));
    const words = chosen.map((w, k) => {
      const len = [...w.text].length;
      const off = Math.floor(rand() * (cols - len + 1));
      const start = rowIds[k] * cols + off;
      [...w.text].forEach((ch, j) => { cells[start + j] = ch; });
      return { id: w.id, text: w.text, emoji: w.emoji, row: rowIds[k], start, end: start + len - 1 };
    });
    // no course word may show up anywhere else in a row (vertical or across lines is not a word)
    let clean = true;
    for (let r = 0; r < rows && clean; r++) {
      const line = cells.slice(r * cols, (r + 1) * cols).join("");
      for (const w of course.all_words || course.words) {
        let at = line.indexOf(w.text);
        while (at >= 0) {
          const pos = r * cols + at;
          if (!words.some((x) => x.id === w.id && x.start === pos)) { clean = false; break; }
          at = line.indexOf(w.text, at + 1);
        }
        if (!clean) break;
      }
      // a listed real word (not_words) may only appear inside a hidden word
      for (const x of course.not_words || []) {
        if (!clean) break;
        if ([...x].length < 3) continue;
        let at = line.indexOf(x);
        while (at >= 0) {
          const lo = r * cols + at, hi = lo + x.length - 1;
          if (!words.some((y) => y.start <= lo && y.end >= hi)) { clean = false; break; }
          at = line.indexOf(x, at + 1);
        }
      }
    }
    if (clean) return { cols, rows, cells, words };
  }
  throw new Error("stream-board-failed");
}

// The word a child marked from one cell to another (either order), or null.
export function streamHit(board, a, b) {
  const lo = Math.min(a, b), hi = Math.max(a, b);
  return board.words.find((w) => w.start === lo && w.end === hi) || null;
}

// ---------------------------------------------------------------- swap
// Words that can be built from 2 or 3 different syllables (a word with two equal syllables has nothing to swap).
export function swapWords(course) {
  return course.words.filter((w) => w.syllables.length >= 2 && w.syllables.length <= 3 && new Set(w.syllables).size === w.syllables.length && w.syllables.join("") === w.text);
}

export const isSolved = (order) => order.every((v, i) => v === i);

// The fewest swaps that put an order right (n minus the number of cycles).
export function minSwaps(order) {
  const seen = new Set();
  let cycles = 0;
  for (let i = 0; i < order.length; i++) {
    if (seen.has(i)) continue;
    cycles++;
    for (let j = i; !seen.has(j); j = order[j]) seen.add(j);
  }
  return order.length - cycles;
}

export function swapAt(order, a, b) {
  const o = order.slice();
  [o[a], o[b]] = [o[b], o[a]];
  return o;
}

// order[position] = index of the syllable shown there. Never already right.
export function swapPuzzle(word, rand = Math.random) {
  const n = word.syllables.length;
  let order;
  do order = shuffle([...Array(n).keys()], rand); while (isSolved(order));
  return { word, parts: word.syllables, order };
}

export function swapRound(course, n = ROUND, rand = Math.random) {
  const ok = new Set(swapWords(course).map((w) => w.id));
  return pickWords(course, n, rand, (w) => ok.has(w.id)).map((w) => swapPuzzle(w, rand));
}

// ---------------------------------------------------------------- missing
// A word with one letter left out. The two wrong letters never make a course word and never are the right letter.
export function missingPuzzle(course, word, rand = Math.random, choices = 3) {
  const chars = [...word.text];
  const index = Math.floor(rand() * chars.length);
  const answer = chars[index];
  const real = new Set([...(course.all_words || course.words).map((w) => w.text), ...(course.not_words || [])]);
  const fits = (ch) => {
    const c = chars.slice(); c[index] = ch;
    return !real.has(c.join("")) && !(index === 0 && /[ьъы]/.test(ch));
  };
  const wrong = shuffle(letterPool(course).filter((ch) => ch !== answer && fits(ch)), rand).slice(0, choices - 1);
  return { word, index, answer, options: shuffle([answer, ...wrong], rand) };
}

export function missingRound(course, n = ROUND, rand = Math.random, choices = 3) {
  return pickWords(course, n, rand).map((w) => missingPuzzle(course, w, rand, choices));
}

// ---------------------------------------------------------------- sort
// Words to sort into the course's categories: every category gets at least one word, then more words fill the round.
export function sortRound(course, n = 6, rand = Math.random) {
  const chosen = [];
  for (const cat of shuffle(course.categories, rand)) {
    const w = pickOne(course.words.filter((x) => x.category === cat), rand);
    if (w) chosen.push(w);
  }
  for (const w of shuffle(course.words, rand)) {
    if (chosen.length >= n) break;
    if (!chosen.includes(w) && !chosen.some((c) => c.emoji === w.emoji)) chosen.push(w);
  }
  return shuffle(chosen, rand);
}

// ---------------------------------------------------------------- code
// The key as a list: one entry per letter that has a colour and a shape.
export function codeKey(course) {
  return course.units.map((u) => ({ id: u.id, ch: u.lower, upper: u.upper, colour: course.colour_shape_key[u.id].colour, shape: course.colour_shape_key[u.id].shape }));
}

// A word as a row of key entries, letter by letter.
export function wordCode(course, word) {
  const byChar = new Map(codeKey(course).map((k) => [k.ch, k]));
  return [...word.text].map((ch) => byChar.get(ch));
}

export const sameCode = (a, b) => a.length === b.length && a.every((k, i) => k.colour === b[i].colour && k.shape === b[i].shape);

// Decode: a shape row and three words (the right one and two others, the same length when the course has them).
// Encode: a word and its empty row. Modes alternate, starting with decode.
export function codePuzzle(course, word, mode, rand = Math.random) {
  const code = wordCode(course, word);
  if (mode === "encode") return { mode, word, code };
  const len = [...word.text].length;
  const others = course.words.filter((w) => w.id !== word.id && w.emoji !== word.emoji);
  const near = shuffle(others.filter((w) => [...w.text].length === len), rand);
  const far = shuffle(others.filter((w) => [...w.text].length !== len), rand);
  const wrong = [...near, ...far].filter((w) => !sameCode(wordCode(course, w), code)).slice(0, 2);
  return { mode, word, code, options: shuffle([word, ...wrong], rand) };
}

export function codeRound(course, rand = Math.random) {
  const modes = ["decode", "encode", "decode", "encode", "decode"];
  const used = new Set();
  const out = [];
  for (const mode of modes) {
    const range = mode === "decode" ? [3, 6] : [3, 5];
    // with few open words (week 1) the range may run out: then take any unused word of 3 or more letters, then any unused word
    const free = shuffle(course.words, rand).filter((x) => !used.has(x.id));
    const w = free.find((x) => [...x.text].length >= range[0] && [...x.text].length <= range[1]) || free.find((x) => [...x.text].length >= 3) || free[0];
    used.add(w.id);
    out.push(codePuzzle(course, w, mode, rand));
  }
  return out;
}

// ---------------------------------------------------------------- arrows
export const ARROWS_SIZE = 300; // the picture is drawn in a 300 by 300 box
const RING = 105;
const NODE = 30;

// The word's letters sit on a ring, the first letter at the top; arrows lead from each letter to the next.
// nodes[k] = the k-th letter of the word: {k, ch, x, y}. arrows[k] = a line from node k to node k+1, trimmed to the circles.
export function arrowsPuzzle(course, word, rand = Math.random) {
  const chars = [...word.text];
  const n = chars.length;
  const slots = [0, ...shuffle([...Array(n - 1).keys()].map((i) => i + 1), rand)];
  const mid = ARROWS_SIZE / 2;
  const nodes = chars.map((ch, k) => {
    const a = (-90 + (slots[k] * 360) / n) * (Math.PI / 180);
    return { k, ch, x: Math.round((mid + RING * Math.cos(a)) * 10) / 10, y: Math.round((mid + RING * Math.sin(a)) * 10) / 10 };
  });
  const arrows = [];
  for (let k = 0; k + 1 < n; k++) {
    const a = nodes[k], b = nodes[k + 1];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    const ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
    arrows.push({ from: k, x1: Math.round((a.x + ux * (NODE + 2)) * 10) / 10, y1: Math.round((a.y + uy * (NODE + 2)) * 10) / 10, x2: Math.round((b.x - ux * (NODE + 6)) * 10) / 10, y2: Math.round((b.y - uy * (NODE + 6)) * 10) / 10 });
  }
  const others = shuffle(course.words.filter((w) => w.id !== word.id && w.emoji !== word.emoji), rand);
  const pics = [];
  for (const w of others) if (pics.length < 2 && !pics.some((p) => p.emoji === w.emoji)) pics.push(w);
  return { word, nodes, arrows, size: ARROWS_SIZE, node: NODE, options: shuffle([word, ...pics], rand) };
}

export function arrowsRound(course, n = ROUND, rand = Math.random) {
  return pickWords(course, n, rand, (w) => [...w.text].length >= 4 && [...w.text].length <= 7).map((w) => arrowsPuzzle(course, w, rand));
}

export { same };
