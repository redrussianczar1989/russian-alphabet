// Jump: the pure rules. No DOM and no clock. The same seed gives the same run, so a test can replay any layout.
// The hero runs along a line measured in units. x is her place, y her height above the ground.
import { dice, steps, TICK, makeExit } from "./reward-kit-logic.js";
export { makeExit };

export const LENGTH = 8000;      // the flag
export const SPEED = 165;        // units a second at the start
export const FASTER = 35;        // gained little by little on the way to the flag
export const CALM_SPEED = 160;   // reduced motion: one even speed
export const EASY_SPEED = 148;   // after two bumps
export const JUMP_TIME = 0.9;
export const JUMP_TOP = 112;
export const BUFFER = 0.22;      // a tap this long before landing still counts
export const RUN_UP = 0.35;      // seconds on her feet before a jump is a big one; sooner is a little hop
export const FIRST = 900;        // the first obstacle, about five seconds in
export const HELP_WAIT = 2.5;    // the longest she waits at the first obstacle for a tap
const FINISH = LENGTH - 1180;    // two obstacles close together, then a springboard to the flag
const COUNT = 8;                 // gaps between the first obstacle and the finish
const V0 = (4 * JUMP_TOP) / JUMP_TIME;
const G = (8 * JUMP_TOP) / (JUMP_TIME * JUMP_TIME);
const LITTLE = 0.74;             // a little hop clears an obstacle but not the high stars
const BOARD = 1.2;               // a springboard throws her higher than any jump
const TOUCH = 44;                // she and an obstacle meet at this distance
const REACH = 50;                // stars this near are collected
const GREAT = 34;                // the top of the jump this near the middle of an obstacle
const VIEW = 940;                // further away than any screen shows

const star = (x, h, o = null) => ({ x, h, o, got: false });
function obstacleAt(plan, x, n, walks = false) {
  const o = { x, n, k: Math.floor(plan.roll() * 3), walks, state: "wait", t: 0 };
  if (n > 0 && o.k === plan.lastK) o.k = (o.k + 1) % 3;
  plan.lastK = o.k;
  plan.obstacles.push(o);
  plan.items.push(star(x - 48, 165, o), star(x, 185, o), star(x + 48, 165, o));
}
function boardAt(plan, x, many) { // stars along her flight
  const b = { x, t: -1 };
  plan.boards.push(b);
  for (let i = 0; i < many; i++) { const f = 0.14 + (0.72 * i) / (many - 1); plan.items.push(star(x + f * 190, 45 + 4 * JUMP_TOP * BOARD * BOARD * f * (1 - f), b)); }
}
// Obstacles after place x, up to the finish, in `count` gaps of changing width, with stars or a springboard between.
function layout(plan, x, n, count) {
  const { roll } = plan;
  const wide = Array.from({ length: count }, () => 0.94 + roll() * 0.12);
  const board = plan.boards.length ? -1 : Math.min(count - 1, count >= COUNT ? 3 + Math.floor(roll() * 2) : 0);
  if (board >= 0) wide[board] *= 1.3;
  const unit = (FINISH - x) / wide.reduce((a, b) => a + b, 0);
  const plain = Math.floor(roll() * 3); // which walker-place stays still
  for (let i = 0; i < count; i++) {
    const gap = wide[i] * unit, mid = x + gap * 0.5, place = n + i + 1;
    if (i === board) boardAt(plan, x + gap * 0.4, 5);
    else {
      const kind = place < 3 ? 0 : Math.floor(roll() * 3); // low, one high, or an arch that wants its own jump
      const heights = [[48, 48, 48], [48, 165, 48], [130, 165, 130]][kind];
      heights.forEach((h, j) => plan.items.push(star(mid + (j - 1) * 54, h)));
    }
    x += gap;
    const late = x > LENGTH * 0.5 && i < count - 1;
    obstacleAt(plan, x, place, late && place % 3 !== plain);
  }
  if (count > 0) obstacleAt(plan, FINISH + 480, n + count + 1);
  boardAt(plan, LENGTH - 330, 7);
}

export function makeRun({ calm = false, seed = 1 } = {}) {
  const plan = { roll: dice(seed), lastK: -1, obstacles: [], items: [420, 480, 540].map((x) => star(x, 48)), boards: [] }; // a free first taste, no jump needed
  obstacleAt(plan, FIRST, 0);
  layout(plan, FIRST, 0, COUNT);
  return { x: 0, y: 0, vy: 0, v: 0, buffer: 0, grounded: true, feet: 1, top: null, jumps: 0, bumps: 0, stars: 0, greats: 0, slow: 0, waited: 0,
    time: 0, rest: 0, won: false, easy: false, calm, events: [], roll: plan.roll, obstacles: plan.obstacles, items: plan.items, boards: plan.boards };
}

// Two bumps: slower, and everything not yet in sight moves further apart.
function makeEasy(run) {
  run.easy = true;
  const seen = run.x + VIEW;
  const kept = run.obstacles.filter((o) => o.x <= seen), last = kept[kept.length - 1];
  if (!last || last.x >= FINISH - 60) return;
  const boards = run.boards.filter((b) => b.x <= seen);
  const plan = { roll: run.roll, lastK: last.k, obstacles: [], items: [], boards: boards.slice() };
  layout(plan, last.x, last.n, Math.max(1, Math.floor((FINISH - last.x) / 880)));
  run.items = run.items.filter((s) => s.x <= seen && (!s.o || kept.includes(s.o) || boards.includes(s.o)))
    .concat(plan.items.filter((s) => s.o || s.x > seen));
  run.obstacles = kept.concat(plan.obstacles);
  run.boards = plan.boards;
}

export const press = (run) => { run.buffer = BUFFER; };
export const nextObstacle = (run) => run.obstacles.find((o) => o.state === "wait" && o.x > run.x - TOUCH);
export const cruise = (run) => (run.easy ? EASY_SPEED : run.calm ? CALM_SPEED : SPEED + FASTER * Math.min(1, run.x / LENGTH));

function vertical(run) {
  run.buffer = Math.max(0, run.buffer - TICK);
  if (run.grounded) run.feet += TICK;
  if (run.buffer > 0 && run.grounded) {
    const big = run.feet >= RUN_UP;
    run.buffer = 0; run.grounded = false; run.vy = big ? V0 : V0 * LITTLE; run.jumps++;
    run.top = big ? run.x + run.v * JUMP_TIME / 2 : null;
    run.events.push({ type: "jump", big });
  }
  if (run.grounded) return;
  run.y += run.vy * TICK - (G * TICK * TICK) / 2;
  run.vy -= G * TICK;
  if (run.y <= 0) { run.y = 0; run.vy = 0; run.grounded = true; run.feet = 0; run.top = null; run.events.push({ type: "land" }); }
}

function tick(run) {
  vertical(run);
  if (run.won) { // a few last steps, then she stands beside the flag
    run.v += (0 - run.v) * Math.min(1, TICK * 3.2);
    run.x += run.v * TICK;
    return;
  }
  run.time += TICK;
  run.slow = Math.max(0, run.slow - TICK);
  const next = nextObstacle(run);
  let goal = cruise(run) * (run.slow > 0 ? 0.6 : 1);
  if (next && next.n === 0 && run.grounded && next.x - run.x < 130 && run.waited < HELP_WAIT) {
    run.waited += TICK; goal = 5; // the first time she waits for the child to find the button
  }
  run.v += (goal - run.v) * Math.min(1, TICK * 8);
  run.x += run.v * TICK;
  for (const b of run.boards) {
    if (b.t >= 0) { b.t += TICK; continue; }
    if (Math.abs(b.x - run.x) > 34 || !(run.grounded || (run.vy < 0 && run.y < 40))) continue;
    b.t = 0; run.grounded = false; run.y = Math.max(run.y, 1); run.vy = V0 * BOARD; run.top = null;
    run.events.push({ type: "board", x: b.x });
  }
  for (const o of run.obstacles) {
    if (o.walks && o.state === "wait" && o.x - run.x < 420) { // it comes to meet her, and its stars come too
      o.x -= 36 * TICK;
      for (const s of run.items) if (s.o === o) s.x -= 36 * TICK;
    }
    if (o.state !== "wait") { o.t += TICK; continue; }
    const d = o.x - run.x;
    if (d < -TOUCH) { o.state = "clear"; run.events.push({ type: "clear", x: o.x }); continue; }
    if (d > TOUCH) break;
    if (run.top !== null && !o.great && Math.abs(run.top - o.x) <= GREAT && run.x >= o.x) { // well timed: two more stars
      o.great = true; run.greats++; run.stars += 2;
      run.events.push({ type: "great", x: o.x, h: 185 });
    }
    if (run.grounded) { // it hops over her head instead: funny, never a stop
      o.state = "hop"; o.t = 0; run.bumps++; run.slow = 0.7;
      run.events.push({ type: "bump", x: o.x });
      if (run.bumps === 2) { makeEasy(run); break; }
    } else if (run.vy < 0 && run.y < 34) { // coming down on top is a small springy hop
      o.state = "spring"; o.t = 0; run.vy = V0 * 0.5; run.top = null; run.y = Math.max(run.y, 20);
      run.events.push({ type: "spring", x: o.x });
    }
  }
  for (const s of run.items) {
    if (s.got || Math.abs(s.x - run.x) > REACH || Math.abs(s.h - run.y - 45) > REACH + 6) continue;
    s.got = true; run.stars++;
    run.events.push({ type: "star", x: s.x, h: s.h });
  }
  if (run.x >= LENGTH) { run.won = true; run.events.push({ type: "win" }); }
}

// hold: only the jump moves (she jogs on the spot during the 3 2 1).
export const step = (run, dt, hold = false) => steps(run, dt, hold ? vertical : tick);
