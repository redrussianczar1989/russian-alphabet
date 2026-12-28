// Catch: the pure rules. No DOM and no clock. The same seed gives the same sky, so a test can replay any layout.
// x is a place across the field, 0 in the middle. Every falling thing has the moment it reaches the basket (`at`).
import { dice, steps, TICK } from "./reward-kit-logic.js";

export const HALF = 150;        // the field goes from -HALF to HALF
export const SPEED = 330;       // how fast she runs to the finger
export const REACH = 42;        // a star this near the basket falls in
export const EASY_REACH = 62;   // after four missed stars in a row
export const FALL = 3.1;        // seconds from the top of the screen to the basket, at the start
export const FALL_FAST = 2.4;   // and at the end
export const SHOWER = 37.5;     // the star river starts
export const BIG = 47;          // the big star reaches her: the end
const SPLASH = 34;              // a water drop this near makes her wet
const FULL = 6;                 // this many stars in a row: two more
const G = 1500;

const { abs, min, max, sin, sign, PI } = Math;
export const fallTime = (at) => FALL + (FALL_FAST - FALL) * min(1, at / BIG);
const clampX = (x) => max(-HALF, min(HALF, x));

// Stars, singly or in slanting threes, always near enough to run to. Drops fall where she has just been or far from her way.
function layout(roll) {
  const items = [];
  const add = (type, at, x, more) => { const o = { type, at, x: clampX(x), state: "fall", t: 0, n: items.length, ...more }; items.push(o); return o; };
  let t = 2.4, x = (roll() < 0.5 ? -1 : 1) * 70, place = 0, gifts = 0, lastDrop = 0;
  add("star", t, x);
  const side = () => { // the next place: a real walk away, seldom the middle
    for (let i = 0; i < 30; i++) { const to = (roll() * 2 - 1) * 140; if (abs(to - x) > 75 && abs(to - x) < 230 && abs(to) > 48) return to; }
    return x > 0 ? -90 : 90;
  };
  while (true) {
    const k = t / BIG, gap = 1.75 - 0.55 * k;
    if (t + gap + 1.6 > SHOWER) break;
    place++;
    const from = x, left = t;
    if ((gifts === 0 && t > 19) || (gifts === 1 && t > 28)) { // a present on a parachute: slow, and worth a run
      gifts++; x = from > 0 ? -115 : 115; t += gap + 0.7;
      add("gift", t, x);
    } else if (place > 3 && place % 2 === 0) {
      x = side(); t += gap;
      const way = x > 0 ? -1 : 1, sway = t > 22 && roll() < 0.6 ? 34 : 0;
      for (let i = 0; i < 3; i++) { if (i) { t += 0.42; x += way * 44; } add("star", t, x, { sway }); }
    } else {
      x = side(); t += gap;
      add("star", t, x, { sway: t > 22 && roll() < 0.5 ? 38 : 0 });
    }
    if (left > 8 && left - lastDrop > 2.6) { // move on, or a drop lands on your nose
      const first = items.find((o) => o.at > left && o.type !== "drop"), to = first.x;
      if (abs(to - from) > 80) { add("drop", left + 0.95, from); lastDrop = left; }
    }
  }
  const turn = roll() < 0.5 ? 1 : -1; // the star river winds from side to side
  for (let i = 0; i < 20; i++) { const at = SHOWER + i * 0.38; add("star", at, turn * 112 * sin((i * 0.38 * 2 * PI) / 3.4 + 0.6), { river: true }); }
  add("big", BIG, 0);
  return items.sort((a, b) => a.at - b.at);
}

export function makeRun({ calm = false, seed = 1 } = {}) {
  const items = layout(dice(seed));
  if (calm) for (const o of items) o.sway = 0;
  return { x: 0, v: 0, goal: 0, keys: 0, y: 0, vy: 0, time: 0, rest: 0, slow: 0, moves: 0, stars: 0, caught: 0, missed: 0, bumps: 0, row: 0, dry: 0, easy: false, won: false, calm, items, events: [] };
}

export const aim = (run, x) => { run.moves++; run.keyed = false; run.nudge = 0; run.goal = clampX(x); };       // run to the finger
export const drag = (run, x) => { run.goal = clampX(x); };
export const keys = (run, way) => { if (way && way !== run.keys) { run.moves++; run.nudge = 0.13; run.way = way; } run.keys = way; };
export const hop = (run) => { if (run.y === 0) { run.vy = 390; run.y = 0.1; run.events.push({ type: "hop" }); } };
export const reach = (run) => (run.easy ? EASY_REACH : REACH);
// Where a falling thing is now: how much of its fall is left (1 top, 0 basket, below 0 past it), and its place across.
export const left = (o, run) => (o.at - run.time) / (o.type === "gift" ? 4.4 : fallTime(o.at));
export const across = (o, run) => (o.type === "big" ? run.x : o.x + (o.sway || 0) * sin(((o.at - run.time) * 2 * PI) / 1.7));
export const nextStar = (run) => run.items.find((o) => o.state === "fall" && o.type !== "drop" && o.at > run.time - 0.05);

function moving(run) {
  run.nudge = max(0, (run.nudge || 0) - TICK); // one short press of a key is a real step
  const way = run.keys || (run.nudge > 0 ? run.way : 0);
  if (way) { run.goal = clampX(run.x + way * 60); run.keyed = true; }
  else if (run.keyed) { run.goal = run.x; run.keyed = false; }
  const top = SPEED * (run.slow > 0 ? 0.45 : 1), d = run.goal - run.x;
  const want = sign(d) * min(top, abs(d) * 14);
  run.v += (want - run.v) * min(1, TICK * 22);
  run.x = clampX(run.x + run.v * TICK);
  if (run.y > 0) { run.y += run.vy * TICK; run.vy -= G * TICK; if (run.y <= 0) { run.y = 0; run.vy = 0; run.events.push({ type: "land" }); } }
}
function got(run, o, x, worth) {
  o.state = "got"; run.stars += worth; run.caught++; run.dry = 0; run.easy = false;
  run.events.push({ type: "star", kind: o.type, x, h: 0 });
  if (++run.row % FULL === 0) { run.stars += 2; run.events.push({ type: "great", x, h: 0 }); }
}
function tick(run) {
  moving(run);
  if (run.won) return;
  run.time += TICK;
  run.slow = max(0, run.slow - TICK);
  for (const o of run.items) {
    if (o.state !== "fall") { o.t += TICK; continue; }
    const wait = o.at - run.time;
    if (wait > 0.06) { if (wait > 5) break; continue; }
    const x = across(o, run), d = abs(x - run.x);
    if (o.type === "big") {
      if (wait > 0) continue;
      o.state = "got"; run.stars += 3; run.won = true;
      run.events.push({ type: "great", x, h: 0 }, { type: "win" });
      return;
    }
    if (o.type === "drop") {
      if (wait > -0.12 && d < SPLASH) { o.state = "splash"; o.sx = x; run.bumps++; run.slow = 0.7; run.events.push({ type: "bump", x }); }
      else if (wait < -0.4) { o.state = "ground"; o.sx = x; run.events.push({ type: "plip", x }); }
      continue;
    }
    if (d <= reach(run)) got(run, o, x, o.type === "gift" ? 3 : 1); // down to her knees still counts
    else if (wait < -0.3) {
      o.state = "ground"; o.sx = x; run.missed++; run.row = 0;
      if (++run.dry >= 4 && run.moves) run.easy = true;
      run.events.push({ type: "miss", x });
    }
  }
}
// hold: she can already run about during the 3 2 1, but nothing falls.
export const step = (run, dt, hold = false) => steps(run, dt, hold ? moving : tick);
