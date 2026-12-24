// The pure parts of the two translation games (match, mean): no page, no storage.
// Words come only from the units that are open, and only words that have an English meaning. Everything random takes a rand function.
import { shuffle } from "../util.js";

export const PAIRS = 5; // Match the pairs: five Russian words, five meanings
export const ROUNDS = 8; // What does it mean?: eight rounds
export const OPTIONS = 3; // three meanings to pick from
export const MIN_WORDS = 3; // fewer open words than this and the games stay closed

// The open words with an English meaning, one per word and one per meaning (so two words that mean the same thing never share a game).
export function translateWords(course, unlockedIds) {
  const ids = new Set();
  const meanings = new Set();
  const out = [];
  for (const uid of unlockedIds) {
    const u = course.unitById[uid];
    if (!u) continue;
    for (const wid of u.words) {
      const w = course.wordById[wid];
      if (!w || !w.en || ids.has(w.id) || meanings.has(w.en)) continue;
      ids.add(w.id);
      meanings.add(w.en);
      out.push(w);
    }
  }
  return out;
}

export const translateReady = (words) => words.length >= MIN_WORDS;

// Match the pairs: n words (fewer when the open words are fewer) and the right column in a different order from the left.
// weak: word ids to put in first (week review).
export function pairsRound(words, n = PAIRS, rand = Math.random, weak = []) {
  const first = weak.map((id) => words.find((w) => w.id === id)).filter(Boolean).slice(0, n);
  const left = shuffle([...first, ...shuffle(words.filter((w) => !first.includes(w)), rand).slice(0, n - first.length)], rand);
  let right = shuffle(left, rand);
  for (let tries = 0; left.length > 1 && tries < 20 && right.every((w, i) => w === left[i]); tries++) right = shuffle(left, rand);
  return { left, right };
}

// What does it mean?: n rounds. Each has the word and OPTIONS meanings (the right one among them, in a mixed place).
// A word comes round again only after the others (when there are fewer words than rounds), never twice in a row.
export function meanRounds(words, n = ROUNDS, rand = Math.random, weak = [], options = OPTIONS) {
  const out = [];
  // the weak words (given in order) are asked first, the rest follow in a mixed order
  const first = weak.map((id) => words.find((w) => w.id === id)).filter(Boolean);
  let bag = [...first, ...shuffle(words.filter((w) => !first.includes(w)), rand)];
  let last = null;
  while (out.length < n) {
    if (!bag.length) {
      bag = shuffle(words, rand);
      if (bag.length > 1 && bag[0] === last) bag.push(bag.shift());
    }
    const word = bag.shift();
    last = word;
    const others = shuffle(words.filter((w) => w !== word && w.en !== word.en), rand).slice(0, options - 1);
    out.push({ word, options: shuffle([word, ...others], rand) });
  }
  return out;
}
