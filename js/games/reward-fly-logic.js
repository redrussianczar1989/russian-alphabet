// Fly: the rules without a screen. Hold to rise, let go to sink. Clouds are soft: a touch slows her for a moment, then she is through.
import { dice, steps } from "./reward-kit-logic.js";

export const LENGTH = 6700, TOP = 200, HOVER = 110, WIDE = 34; // WIDE: half the width of a gate
const UP = 165, DOWN = 105, TAP = 0.2, SPEED = 140, EASY = 125, SLOW = 0.7, BOOST = 1.3;
const FIRST = 760, GATES = 12, LAND = LENGTH - 260;
const MARGIN = 22; // she and her craft need this much on each side of the middle
const { sin, cos, abs, min, max, PI } = Math;

// A smooth road through all the gates. The stars lie along it.
export function road(run, x) {
  const g = run.gates;
  if (x <= g[0].x) { const k = max(0, min(1, (x - 300) / (g[0].x - 300))); return HOVER + (g[0].y - HOVER) * (0.5 - cos(k * PI) / 2); }
  for (let i = 1; i < g.length; i++) if (x <= g[i].x) { const k = (x - g[i - 1].x) / (g[i].x - g[i - 1].x); return g[i - 1].y + (g[i].y - g[i - 1].y) * (0.5 - cos(k * PI) / 2); }
  const last = g[g.length - 1], k = min(1, (x - last.x) / 250); // the big wave before the flag
  return last.y + (HOVER + 45 * sin((x - last.x) / 105) - last.y) * k;
}
export const middle = (g, run) => g.y + (g.bobs && !run.calm ? sin(run.time * 1.3 + g.n) * 8 : 0);
export const gapOf = (g) => g.gap * (g.easy ? 1.2 : 1);

export function makeRun({ calm = false, seed = 1 } = {}) {
  const roll = dice(seed), run = { x: 0, y: HOVER, vy: 0, time: 0, rest: 0, calm, held: false, lift: 0, presses: 0, slow: 0, boost: 0, easy: false, soft: 0, bumps: 0, clean: 0, stars: 0, missed: 0, landing: false, won: false, hy: 0, hv: 0, gates: [], items: [], rings: [], events: [] };
  let high = roll() < 0.5, x = FIRST;
  for (let n = 0; n < GATES; n++) {
    const k = n / (GATES - 1);
    run.gates.push({ n, x, y: n ? (high ? 146 + roll() * 16 : 62 + roll() * 16) : (high ? 130 : 88), gap: 140 - k * 16, bobs: n >= 6 && roll() < 0.6, state: "wait", t: 0, side: 0, easy: false });
    if (roll() < 0.82) high = !high;
    x += 420 + roll() * 45;
  }
  const g = run.gates, add = (sx, sy, kind = "star") => run.items.push({ x: sx, y: sy, kind, got: false, gone: false });
  for (const sx of [330, 400, 470, 540]) add(sx, road(run, sx));
  const ringAt = [4 + Math.floor(roll() * 2), 8 + Math.floor(roll() * 2)];
  for (let i = 0; i < g.length - 1; i++) {
    const a = g[i].x, w = g[i + 1].x - a, ring = ringAt.includes(i);
    if (ring) run.rings.push({ x: a + w * 0.3, y: road(run, a + w * 0.3), state: "wait", t: 0 });
    const many = ring ? 5 : 4, from = ring ? 0.44 : 0.29;
    for (let j = 0; j < many; j++) { const sx = a + w * (from + (0.76 - from) * j / (many - 1)); add(sx, road(run, sx)); }
  }
  const last = g[g.length - 1].x; run.last = last;
  for (let i = 0; i < 12; i++) { const sx = last + 130 + i * ((LAND - last - 170) / 11); add(sx, road(run, sx)); }
  for (let i = 0; i < 5; i++) add(LAND + 90 + i * 34, 60 - i * 13, "gift"); // on the way down to the flag, for everyone
  return run;
}

export function press(run) { if (run.won) { hop(run); return; } if (run.held) return; run.held = true; run.presses++; run.lift = TAP; run.events.push({ type: "lift" }); }
export function release(run) { run.held = false; }
export function hop(run) { if (run.won && run.hy <= 0) { run.hv = 330; run.hy = 0.01; run.events.push({ type: "hop" }); } }
export const speed = (run) => (run.easy ? EASY : SPEED) * (run.slow > 0 ? 0.35 : 1) * (run.boost > 0 ? 1.5 : 1) * (run.landing ? max(0.45, (LENGTH + 60 - run.x) / (LENGTH + 60 - LAND)) : 1);
// A steering hand for the tests: hold when the road ahead is higher than she is.
export function pilot(run, ahead = 34) {
  const g = run.gates.find((o) => o.x + 36 > run.x), near = g && g.x - run.x < 60;
  return run.y + run.vy * 0.16 < (near ? middle(g, run) : road(run, run.x + ahead));
}

function tick(run) {
  const dt = 1 / 120, say = (type, more) => run.events.push({ type, ...more });
  for (const g of run.gates) if (g.state !== "wait") g.t += dt;
  for (const r of run.rings) if (r.state !== "wait") r.t += dt;
  if (run.won) {
    if (run.hy > 0) { run.hy += run.hv * dt; run.hv -= 1150 * dt; if (run.hy <= 0) { run.hy = run.hv = 0; say("land"); } }
    return;
  }
  run.time += dt; run.slow = max(0, run.slow - dt); run.boost = max(0, run.boost - dt); run.lift = max(0, run.lift - dt);
  run.x += speed(run) * dt;
  if (!run.landing && run.x > LAND) { run.landing = true; run.held = false; say("landing"); }
  const up = run.held || run.lift > 0, wait = !run.presses && run.time < 3;
  if (run.landing) { const to = max(0, 60 - (run.x - LAND - 90) * 0.38); run.vy = (to - run.y) * 3; }
  else if (run.push && run.slow > 0) run.vy += (run.push * 120 - run.vy) * min(1, dt * 9); // the cloud pushes her softly into the gap
  else run.vy += ((wait ? 0 : up ? UP : -DOWN) - run.vy) * min(1, dt * 7);
  run.y += run.vy * dt;
  if (run.y < 0) { run.y = 0; run.vy = max(0, run.vy); }
  if (run.y > TOP) { run.y = TOP; run.vy = min(0, run.vy); }
  for (const g of run.gates) {
    if (g.state !== "wait") continue;
    if (run.easy && !g.easy && g.x - run.x > 560) g.easy = true; // wider, but never while she looks at it
    if (abs(g.x - run.x) < WIDE) {
      const off = run.y - middle(g, run), room = gapOf(g) / 2 - MARGIN;
      if (abs(off) > room) {
        g.state = "hit"; g.t = 0; g.side = off > 0 ? 1 : -1; run.push = -g.side; run.slow = SLOW; run.boost = 0; run.bumps++; run.clean = 0;
        if (++run.soft >= 2) run.easy = true;
        say("bump", { x: g.x, h: run.y, side: g.side });
      }
    } else if (run.x > g.x) { g.state = "clean"; g.t = 0; run.stars += 1; run.clean++; if (run.clean >= 3) { run.soft = 0; run.easy = false; } say("clean", { x: g.x, h: middle(g, run) }); }
  }
  for (const r of run.rings) if (r.state === "wait" && run.x >= r.x) {
    r.state = abs(run.y - r.y) < 48 ? "in" : "past"; r.t = 0;
    if (r.state === "in") { run.boost = BOOST; run.stars += 2; say("ring", { x: r.x, h: r.y }); }
  }
  for (const it of run.items) {
    if (it.got || it.gone) continue;
    const d = it.x - run.x; if (d > 60) continue;
    if (it.kind === "gift" ? d < 8 : abs(d) < (run.boost > 0 ? 40 : 26) && abs(it.y - run.y) < (run.boost > 0 ? 62 : run.easy ? 56 : 33)) { it.got = true; run.stars++; say("star", { x: it.x, h: it.y }); }
    else if (d < -45) { it.gone = true; run.missed++; }
  }
  if (run.x >= LENGTH) { run.x = LENGTH; run.y = 0; run.vy = 0; run.won = true; run.held = false; say("win"); }
}
export const step = (run, dt, hold = false) => (hold ? run : steps(run, dt, tick));
