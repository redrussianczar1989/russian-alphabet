// The pure parts of the four younger games (path, startpic, wheel, hidden): no page, no storage.
// Everything random takes a rand function, so tests/logic.test.mjs can run it with a fixed seed.
import { shuffle } from "../util.js";

// Capital letters that look alike, grouped. Path uses letters NOT in the same group as the target;
// Hidden uses the ones that ARE as decoys. Matched on the capital letter shown in the course file.
export const LOOKALIKE = ["АД", "ОСЭ", "ЕЁ", "НПИ", "МЛ", "ХЖК", "УЧ", "ТГ", "ВБ", "ЪЬЫ"];
// Plain shapes: used instead of letters when too few letters are learned.
export const SHAPES = ["●", "■", "▲", "★", "◆"];

export const isLookalike = (a, b) => a.id !== b.id && LOOKALIKE.some((g) => g.includes(a.upper) && g.includes(b.upper));

const pickOne = (list, rand) => list[Math.floor(rand() * list.length)];
const randInt = (lo, hi, rand) => lo + Math.floor(rand() * (hi - lo + 1));

// Letters the child may meet in a game for letter targetId: the letter itself, letters whose card was seen
// or that placement found known. Free play has no history, so it offers every unlocked letter.
export function learnedIds(unlocked, stateOf, targetId, free) {
  return unlocked.filter((id) => {
    if (id === targetId || free) return true;
    const us = stateOf(id);
    return !!(us.seen || us.known);
  });
}

// Learned letters that look clearly different from the target (for path circles).
export function differentLetters(course, ids, target) {
  return ids.filter((id) => id !== target.id && !isLookalike(course.unitById[id], target));
}

// Prefer learned letters, then fill the remaining choices from the course.
export function letterChoices(course, targetId, learned, count) {
  const targetSound = course.unitById[targetId].sound;
  const other = id => id !== targetId && (!targetSound || course.unitById[id].sound !== targetSound);
  const known = shuffle(learned.filter(other));
  const more = Object.keys(course.unitById).filter(id => other(id) && !learned.includes(id));
  const options = [...known, ...shuffle(more)].slice(0, Math.max(3, count) - 1);
  return shuffle([targetId, ...options]);
}

// ---------------------------------------------------------------- Y1 path
export const PATH_COLS = 5;
export const PATH_ROWS = 6;

export function neighbours(i, cols, rows) {
  const r = Math.floor(i / cols), c = i % cols, out = [];
  if (r > 0) out.push(i - cols);
  if (r < rows - 1) out.push(i + cols);
  if (c > 0) out.push(i - 1);
  if (c < cols - 1) out.push(i + 1);
  return out;
}

// True when every step is to a side neighbour, no cell repeats, and no two cells that are not
// consecutive touch (so the child never has a shortcut: exactly one cell is the right next tap).
export function isInducedPath(path, cols, rows) {
  const pos = new Map(path.map((c, i) => [c, i]));
  if (pos.size !== path.length) return false;
  for (let i = 1; i < path.length; i++) if (!neighbours(path[i - 1], cols, rows).includes(path[i])) return false;
  for (let i = 0; i < path.length; i++) {
    for (const n of neighbours(path[i], cols, rows)) {
      const j = pos.get(n);
      if (j !== undefined && Math.abs(i - j) !== 1) return false;
    }
  }
  return true;
}

function searchPath(cols, rows, start, goal, minLen, maxLen, rand, budget) {
  const path = [start];
  const used = new Set(path);
  const row = (i) => Math.floor(i / cols), col = (i) => i % cols;
  const dist = (a) => Math.abs(row(a) - row(goal)) + Math.abs(col(a) - col(goal));
  let calls = 0;
  const go = () => {
    if (++calls > budget) return false;
    const last = path[path.length - 1];
    const cand = neighbours(last, cols, rows)
      .filter((n) => !used.has(n))
      .filter((n) => neighbours(n, cols, rows).every((m) => m === last || !used.has(m)))
      .map((n) => ({ n, s: dist(n) + rand() * 3 }))
      .sort((a, b) => a.s - b.s)
      .map((x) => x.n);
    for (const n of cand) {
      if (n === goal) {
        if (path.length + 1 >= minLen) { path.push(n); return true; }
        continue;
      }
      if (path.length + 2 > maxLen) continue; // no room left to add the goal after n
      if (dist(n) > maxLen - path.length - 1) continue; // too far to get back in time
      path.push(n); used.add(n);
      if (go()) return true;
      path.pop(); used.delete(n);
    }
    return false;
  };
  return go() ? path : null;
}

// A path of 8 to 14 cells from the top row to the bottom row. Falls back to an L shape (10 cells).
export function makePath(cols = PATH_COLS, rows = PATH_ROWS, rand = Math.random, minLen = 8, maxLen = 14) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const start = randInt(0, cols - 1, rand);
    const goal = (rows - 1) * cols + randInt(0, cols - 1, rand);
    const p = searchPath(cols, rows, start, goal, minLen, maxLen, rand, 4000);
    if (p && isInducedPath(p, cols, rows)) return p;
  }
  const p = [];
  for (let c = 0; c < cols; c++) p.push(c);
  for (let r = 1; r < rows; r++) p.push(r * cols + cols - 1);
  return p;
}

// The grid for one round. distractorIds: learned letters that look different from the target.
// With fewer than 2 such letters, plain shapes mix in (or stand in) as distractors.
// cells[i]: {type:"target", id, upper} | {type:"goal"} | {type:"other", id, upper} | {type:"shape", shape}
export function makePathPuzzle({ cols = PATH_COLS, rows = PATH_ROWS, course, targetId, distractorIds = [], rand = Math.random }) {
  const path = makePath(cols, rows, rand);
  const on = new Map(path.map((c, i) => [c, i]));
  const kinds = distractorIds.map((id) => ({ type: "other", id })).slice(0, 4);
  if (kinds.length < 4) {
    const source = letterChoices(course, targetId, distractorIds, Object.keys(course.unitById).length);
    for (const id of source) {
      if (id === targetId || kinds.some(k => k.id === id) || isLookalike(course.unitById[id], course.unitById[targetId])) continue;
      kinds.push({ type: "other", id });
      if (kinds.length >= 4) break;
    }
  }
  let otherIndex = 0;
  const cells = [];
  for (let i = 0; i < cols * rows; i++) {
    if (on.has(i)) {
      const k = on.get(i);
      if (k === path.length - 1) cells.push({ type: "goal" });
      else cells.push({ type: "target", id: targetId, upper: k === 0 ? true : rand() < 0.5 });
    } else {
      const kind = otherIndex < 4 ? kinds[otherIndex++] : pickOne(kinds, rand);
      cells.push({ ...kind, upper: rand() < 0.5 });
    }
  }
  return { cols, rows, path, start: path[0], goal: path[path.length - 1], cells };
}

// ---------------------------------------------------------------- Y2 startpic
// 2 to 4 pictures whose word starts with the letter, plus other pictures up to 6 to 8 in all.
// The other pictures come from words of learned letters first. Only when those do not fill the board
// (the first letter has no learned letters yet) words of other unlocked letters fill the rest.
export function pickStartPics({ course, targetId, learnedIds: learned, unlockedIds: unlocked, wordIds = null, rand = Math.random }) {
  const target = course.unitById[targetId];
  const clear = (w) => w.clear_start !== false;
  const targetWords = (wordIds || target.words).map((id) => course.wordById[id]).filter(clear); // wordIds: a lesson's own choice, all of them asked
  const t = wordIds ? targetWords.length : Math.min(targetWords.length, randInt(2, 4, rand));
  const chosen = shuffle(targetWords, rand).slice(0, t);
  const emoji = new Set(chosen.map((w) => w.emoji));
  const wordsOf = (ids) => ids.filter((id) => id !== targetId)
    .flatMap((id) => course.unitById[id].words.map((x) => course.wordById[x]))
    .filter((w) => clear(w) && w.first !== targetId && !emoji.has(w.emoji));
  const tier1 = wordsOf(learned);
  const have = new Set(tier1.map((w) => w.id));
  const tier2 = wordsOf(unlocked).filter((w) => !have.has(w.id));
  const total = randInt(6, 8, rand);
  const others = [...shuffle(tier1, rand), ...shuffle(tier2, rand)].slice(0, Math.max(0, total - t));
  if (!others.length) {
    const fallback = (course.all_words || course.words).filter(w =>
      clear(w) && w.first !== targetId && !w.text.startsWith(target.lower) && !emoji.has(w.emoji));
    others.push(...shuffle(fallback, rand).slice(0, total - t));
  }
  const items = shuffle([...chosen.map((w) => ({ wordId: w.id, isTarget: true })), ...others.map((w) => ({ wordId: w.id, isTarget: false }))], rand);
  return { items, targets: t };
}

// ---------------------------------------------------------------- Y3 wheel
// Which slice the window shows next: one the child has not heard yet. -1 when all were heard.
export function pickUnheard(heard, n, rand = Math.random) {
  const left = [];
  for (let i = 0; i < n; i++) if (!heard.has(i)) left.push(i);
  return left.length ? pickOne(left, rand) : -1;
}

// New rotation (degrees, always forward) that brings slice `index` of n to the window at the top.
// Slice i is drawn centred at i * (360 / n) degrees clockwise from the top.
export function spinTo(rot, index, n, turns = 2) {
  const step = 360 / n;
  const delta = (((-index * step - rot) % 360) + 360) % 360;
  return rot + turns * 360 + delta;
}

// ---------------------------------------------------------------- Y4 hidden
export const SCENE_W = 400;
export const SCENE_H = 300;
export const HIT = 80; // a tap area of 80 scene units is at least 72 px once the scene is 360 px wide or more
const MARGIN = 38;

// Decoys: look-alike learned letters first, then other learned letters, cycled to n.
// With fewer than 3 kinds, plain symbols fill up. Item: {id} for a letter or {symbol}.
export function pickDecoys(course, learnedOther, target, n = 4, rand = Math.random) {
  const look = learnedOther.filter((id) => isLookalike(course.unitById[id], target));
  const rest = learnedOther.filter((id) => !look.includes(id));
  const kinds = [...shuffle(look, rand), ...shuffle(rest, rand)].map((id) => ({ id }));
  for (const s of shuffle(SHAPES, rand)) if (kinds.length < 3) kinds.push({ symbol: s });
  return Array.from({ length: n }, (_, i) => kinds[i % kinds.length]);
}

// Is the point inside the shape {kind, x, y, w, h} (x, y = centre)?
export function insideShape(px, py, s) {
  const dx = px - s.x, dy = py - s.y;
  if (s.kind === "circle") return (dx * dx) / ((s.w / 2) ** 2) + (dy * dy) / ((s.h / 2) ** 2) <= 1;
  if (s.kind === "rect") return Math.abs(dx) <= s.w / 2 && Math.abs(dy) <= s.h / 2;
  // triangle, apex at the top
  const t = (dy + s.h / 2) / s.h; // 0 at the apex, 1 at the base
  return t >= 0 && t <= 1 && Math.abs(dx) <= (t * s.w) / 2;
}

function pointInShape(s, rand) {
  if (s.kind === "circle") {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 0.35;
    return { x: s.x + Math.cos(a) * r * s.w, y: s.y + Math.sin(a) * r * s.h };
  }
  if (s.kind === "rect") return { x: s.x + (rand() - 0.5) * s.w * 0.65, y: s.y + (rand() - 0.5) * s.h * 0.65 };
  const t = 0.5 + rand() * 0.3;
  return { x: s.x + (rand() - 0.5) * t * s.w * 0.6, y: s.y - s.h / 2 + t * s.h };
}

// A scene in a 400 x 300 box: soft shapes, small emoji, 5 copies of the target letter (tilted, mixed sizes,
// some inside the shapes) and 4 decoys. Taps need space, so no two letters sit closer than dmin (relaxed if
// the box is crowded; the value used is returned).
// item: {role:"target"|"decoy", id|symbol, upper, x, y, rot, size, color, inside}
export function makeHiddenScene(opts) {
  // A crowded draw is thrown away and drawn again, so a relaxed gap below 90 percent of dmin is rare.
  const want = (opts.dmin == null ? HIT - 2 : opts.dmin) * 0.9;
  let best = null;
  for (let i = 0; i < 8; i++) {
    const sc = buildScene(opts);
    if (!best || sc.dmin > best.dmin) best = sc;
    if (best.dmin >= want) break;
  }
  return best;
}

function buildScene({ targetId, decoys, emojis = [], rand = Math.random, nTargets = 5, dmin = HIT - 2 }) {
  const shapes = shuffle(["circle", "rect", "tri", "circle", "rect"], rand).slice(0, 4).map((kind, i) => {
    const w = 90 + rand() * 70, hgt = 70 + rand() * 60;
    return { kind, w, h: hgt, x: w / 2 + 10 + rand() * (SCENE_W - w - 20), y: hgt / 2 + 10 + rand() * (SCENE_H - hgt - 20), color: i % 6 };
  });
  const specs = [];
  const sizes = shuffle([34, 40, 46, 52, 58], rand);
  const rots = shuffle([-70, -40, -15, 20, 50], rand);
  for (let i = 0; i < nTargets; i++) {
    specs.push({ role: "target", id: targetId, size: sizes[i % sizes.length], rot: rots[i % rots.length] + (rand() * 20 - 10), wantInside: i < 2 });
  }
  decoys.forEach((d, i) => specs.push({ role: "decoy", ...d, size: 34 + Math.round(rand() * 22), rot: rand() * 120 - 60, wantInside: i === 0 }));

  const placed = [];
  let used = dmin;
  const free = () => ({ x: MARGIN + rand() * (SCENE_W - 2 * MARGIN), y: MARGIN + rand() * (SCENE_H - 2 * MARGIN) });
  const ok = (p, d) => p.x >= MARGIN && p.x <= SCENE_W - MARGIN && p.y >= MARGIN && p.y <= SCENE_H - MARGIN && placed.every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= d);
  const items = [];
  const order = [...specs.filter((s) => s.wantInside), ...specs.filter((s) => !s.wantInside)];
  for (const sp of order) {
    let spot = null, inside = -1, d = dmin;
    for (let level = 0; level < 9 && !spot; level++) {
      for (let tries = 0; tries < 400 && !spot; tries++) {
        let p, si = -1;
        if (sp.wantInside) { si = Math.floor(rand() * shapes.length); p = pointInShape(shapes[si], rand); } else p = free();
        if (ok(p, d)) { spot = p; inside = si; }
      }
      if (!spot) d = level >= 7 ? 0 : d * 0.9;
    }
    used = Math.min(used, d);
    placed.push(spot);
    items.push({ role: sp.role, id: sp.id, symbol: sp.symbol, upper: rand() < 0.5, x: spot.x, y: spot.y, rot: sp.rot, size: sp.size, color: Math.floor(rand() * 6), inside });
  }
  // tell the test which items sit inside a shape by checking the point, not by trusting the request
  for (const it of items) it.inside = shapes.findIndex((s) => insideShape(it.x, it.y, s));
  const scenery = [];
  const pool = emojis.length ? emojis : ["🌳"];
  for (let i = 0; i < 7; i++) scenery.push({ emoji: pool[i % pool.length], x: 20 + rand() * (SCENE_W - 40), y: 24 + rand() * (SCENE_H - 40), size: 26 + Math.round(rand() * 18) });
  return { w: SCENE_W, h: SCENE_H, shapes, items: shuffle(items, rand), scenery, dmin: used };
}
