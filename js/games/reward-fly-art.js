// Fly: what only this game draws, on the shared worlds and teacher of reward-kit-art.js. Each world has its own craft and its own puffy friends.
import { LENGTH, middle, gapOf } from "./reward-fly-logic.js";
import { INK, RED, BLUE, GOLD, CREAM, lookOf, pen, backdrop, ground, face, hero, flag, finger, starItem, dust, bursts, confetti, hud } from "./reward-kit-art.js";

const TAU = Math.PI * 2, RAINBOW = ["#ff6556", "#ffc93c", "#3cb878", "#4a90e2", "#b07be8"];
const { sin, cos, abs, min, max, PI } = Math;

/* ---------- what she flies in: nose to the right, about 100 wide, her seat at 0 0. back is behind her, front hides her legs ---------- */
const CRAFTS = {
  train: { // a little red plane
    back(p) { p.fill("M-40 -2 L-58 -26 H-44 L-26 -4Z", BLUE); },
    front(p, { t, up }) {
      p.fill("M-52 -4 Q-30 -8 -16 -4 H22 Q46 -6 48 8 Q46 24 20 25 H-6 Q-34 22 -52 -4Z", RED);
      p.fill("M-36 9 Q0 15 47 12 Q45 17 40 20 Q0 24 -24 18Z", CREAM, 2);
      p.star(-12, 9, 7, GOLD, 2);
      p.line("M10 24 L6 34", 4); p.oval(6, 36, 7, 7, "#454b7a", 2.5); p.oval(6, 36, 2, 2, "#fff");
      p.fill("M-14 13 H22 Q28 18 22 23 H-14 Q-20 18 -14 13Z", GOLD, 2.5);
      const b = up ? 30 : 22, k = abs(cos(t * 24)) * b + 5;
      p.oval(52, 8, 5.5, k, "rgba(255,255,255,.7)", 2); p.oval(50, 8, 6, 6, BLUE, 2.5);
    },
  },
  river: { // a big kind white goose
    back(p, { flap }) { p.at(-6, 2, 1, () => p.fill("M-14 0 Q-32 -34 -22 -50 Q-4 -38 12 0Z", "#dfe6f2"), flap * 0.7 - 0.2); },
    front(p, { flap, t }) {
      p.fill("M-34 4 L-58 -8 L-52 4 L-60 12 L-36 16Z", "#eef2fa");
      p.fill("M-38 6 Q-30 -6 -8 -3 Q18 0 28 -6 Q36 -16 36 -32 Q36 -48 50 -48 Q64 -47 63 -34 Q61 -26 52 -26 Q51 -4 42 10 Q28 28 -4 26 Q-32 24 -38 6Z", "#fff");
      p.fill("M61 -41 Q78 -38 80 -32 Q72 -27 60 -30Z", "#ff9a3d", 2.5); p.line("M62 -34 H75", 2);
      if (t % 3.6 < 0.13) p.line("M49 -39 h7", 2.5); else { p.oval(53, -39, 3, 3.8, INK); p.oval(54, -40.4, 1.1, 1.1, "#fff"); }
      p.oval(50, -32, 3.6, 2.4, "rgba(255,110,110,.55)");
      p.line("M33 -14 Q42 -8 50 -14", 6); p.line("M33 -14 Q42 -8 50 -14", 3.5, RED); p.fill("M38 -10 l-9 12 l12 -2z", RED, 2);
      p.at(-2, 6, 1, () => { p.fill("M14 -6 Q16 8 -6 8 Q-44 8 -56 -12 Q-44 -8 -42 -13 Q-30 -8 -27 -14 Q-10 -14 14 -6Z", "#f4f7fd"); p.line("M-34 -3 Q-20 1 -8 0", 2, "#b9c4da"); }, flap);
    },
  },
  space: { // a round rocket
    back(p, { t, up, calm }) {
      const f = (up ? 30 : 15) + (calm ? 0 : sin(t * 34) * 4), a = -44 - f, tip = -46 - f, b = -42 - f * 0.6;
      p.fill(new Path2D(`M-42 0 Q${a} 4 ${tip} 9 Q${a} 14 -42 18Z`), "#ff9a3d", 2.5); p.fill(new Path2D(`M-42 4 Q${b} 7 ${b} 9 Q${b} 12 -42 14Z`), "#fff0a0", 0);
      p.fill("M-32 0 L-52 -22 Q-34 -24 -14 -4Z", RED);
    },
    front(p) {
      p.fill("M-42 -2 Q-20 -9 6 -6 Q40 -4 58 9 Q40 26 6 27 Q-22 27 -42 20 Q-46 9 -42 -2Z", "#fff");
      p.fill("M33 -1.5 Q50 3 58 9 Q48 18 33 22 Q38 10 33 -1.5Z", RED, 2.5);
      p.fill("M-26 17 L-48 34 Q-26 38 -6 26Z", RED);
      for (const x of [-20, 0, 20]) p.oval(x, 9, 6.5, 6.5, "#8fd3ee", 2.5);
    },
  },
};
function craft(c, p, world, o) { // o: rider pose or null
  const it = CRAFTS[world] || CRAFTS.train;
  it.back(p, o);
  if (o.rider) p.at(-2, 21, 0.62, () => hero(c, p, o.rider));
  it.front(p, o);
}

/* ---------- a gate: two soft friends, one from below, one above, and a wide gap ---------- */
const PUFFS = { train: ["#fff", "#dcebf8"], river: ["#a8dc86", "#83c26c"], space: ["#c9b8f5", "#a592e0"] };
function pile(c, p, x, from, to, way, tone, t, n, hit, calm) { // from: the edge at the gap, to: the far end, way: 1 grows down
  const long = (to - from) * way; if (long < 14) return;
  const balls = [], sway = calm ? 0 : sin(t * 1.6 + n) * 2.5, jolt = hit >= 0 && !calm ? sin(min(1, hit / 0.6) * PI) * 10 : 0;
  const head = min(30, long * 0.6);
  balls.push([x + sway, from + way * (head + jolt), 32, head]);
  for (let y = head + 24, i = 0; y < long - 6; y += 27, i++) balls.push([x + sway * 0.5 - 13, from + way * y, 21, 21], [x + sway * 0.5 + 14, from + way * (y + 6), 22, 22]);
  for (const [bx, by, rx, ry] of balls) p.oval(bx, by, rx + 3, ry + 3, INK);
  for (const [bx, by, rx, ry] of balls) p.oval(bx, by, rx, ry, tone[1]);
  for (const [bx, by, rx, ry] of balls) p.oval(bx - 2, by - 3, rx - 4, ry - 4, tone[0]);
  if (head > 20) {
    const [hx, hy] = balls[0];
    if (hit >= 0 && hit < 1.4) { p.oval(hx - 8, hy - 3, 3.6, 4.4, INK); p.oval(hx + 8, hy - 3, 3.6, 4.4, INK); p.oval(hx, hy + 8, 4, 5, "#8f2f3d", 2); p.oval(hx - 17, hy + 4, 4, 2.6, "rgba(255,110,110,.6)"); p.oval(hx + 17, hy + 4, 4, 2.6, "rgba(255,110,110,.6)"); }
    else face(p, hy - 3, false, hit < 0 && n % 2 === 0); // some are asleep
  }
}

function ringHalf(c, x, y, rx, ry, front) {
  c.lineCap = "butt";
  const a = front ? -PI / 2 : PI / 2, arc = (d, w, col) => { c.beginPath(); c.ellipse(x, y, max(1, rx - d * 0.45), max(1, ry - d), 0, a, a + PI); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  arc(8, 25, INK); RAINBOW.forEach((col, i) => arc(i * 4, 4.6, col));
  c.lineCap = "round";
}

export const kvOf = (v) => max(0.7, min(1.5, (v.gy - 106) / 200));
export function drawFrame(c, v, world, s) {
  const { run, t } = s, look = lookOf(world), p = pen(c), { W, H, gy, calm } = v;
  const cam = run.x - s.heroX, kv = kvOf(v), size = max(0.78, min(1.05, kv)), Y = (y) => gy - 38 * size - y * kv;
  c.setTransform(v.scale * v.dpr, 0, 0, v.scale * v.dpr, 0, 0);
  c.lineJoin = c.lineCap = "round";
  c.save();
  backdrop(c, p, v, world, look, cam, t);
  ground(c, p, v, world, look, cam);
  const X = (x) => x - cam, seen = (x, m = 120) => X(x) > -m && X(x) < W + m;
  if (seen(LENGTH + 100, 200)) flag(c, p, X(LENGTH + 100), gy, s.flag, t, calm);
  const tone = PUFFS[world] || PUFFS.train;
  for (const g of run.gates) if (seen(g.x)) {
    const m = middle(g, run), half = gapOf(g) / 2, x = X(g.x), hit = g.state === "hit" ? g.t : -1;
    // the face pokes out at the gap; the far friend hangs in the sky
    p.at(x, 0, 1, () => { pile(c, p, 0, Y(m - half), gy, 1, tone, t, g.n, g.side < 0 ? hit : -1, calm); pile(c, p, 0, Y(m + half), min(Y(m + half) - 62, Y(232)), -1, tone, t, g.n + 1, g.side > 0 ? hit : -1, calm); });
  }
  for (const r of run.rings) if (seen(r.x)) ringHalf(c, X(r.x), Y(r.y), 24 + (r.state === "in" ? r.t * 14 : 0), 66 * size + (r.state === "in" ? min(12, r.t * 40) : 0), false);
  for (const it of run.items) if (!it.got && seen(it.x)) starItem(p, X(it.x), Y(it.y) - (calm ? 0 : sin(t * 3 + it.x) * 3), t, it.x, calm);
  dust(c, p, s, X, gy);
  // the craft and its pilot
  const x = s.heroX, y = Y(run.y), up = run.held || run.lift > 0, tilt = s.glad ? 0 : max(-0.2, min(0.2, -run.vy * 0.0013)) * (calm ? 0.5 : 1);
  const flap = calm ? -0.1 : s.glad ? 0.05 : sin(t * (up ? 15 : 6)) * (up ? 0.55 : 0.25) - 0.1;
  p.oval(s.glad ? x - s.out * 92 : x, gy + 2, max(16, 40 - run.y * 0.1), 5.5, "rgba(31,35,71,.22)");
  if (run.boost > 0 && !calm) for (let i = 0; i < 5; i++) { c.globalAlpha = min(1, run.boost * 2) * 0.8; const from = x - 52, high = y + i * 6 - 2, long = -50 - i * 4; p.line(new Path2D(`M${from} ${high} q-30 ${sin(t * 12 + i) * 5} ${long} 0`), 5, RAINBOW[i]); } c.globalAlpha = 1;
  const pose = { run: true, legs: 0, air: false, glad: false, dizzy: false, squash: 0, vy: run.vy, world, t, calm };
  const out = s.out, cx = x - out * 92, bob = calm || s.glad ? 0 : sin(t * 3) * 1.5;
  c.save(); c.translate(cx, y + 6 * size + bob); c.rotate(tilt); c.scale(size * (1 + s.squash * 0.1), size * (1 - s.squash * 0.14));
  craft(c, p, world, { t: calm || s.glad ? 0.3 : t, up: up && !s.glad, calm, flap, rider: s.glad ? null : { ...pose, squash: s.squash * 0.5, glad: s.happy > 0 } });
  c.restore();
  if (s.glad) { // out she jumps, next to the flag
    const k = out, hop = sin(k * PI) * 42;
    p.oval(x, gy + 2, 22 * k, 5, "rgba(31,35,71,.22)");
    c.save(); c.translate(x - (1 - k) * 4, gy - (1 - k) * 18 * size - hop - run.hy); const z = 0.62 * size + (1 - 0.62 * size) * k; c.scale(z, z);
    hero(c, p, { ...pose, run: false, glad: true, air: run.hy > 0 || (k > 0 && k < 1), vy: run.hv }); c.restore();
  }
  for (const r of run.rings) if (seen(r.x)) ringHalf(c, X(r.x), Y(r.y), 24 + (r.state === "in" ? r.t * 14 : 0), 66 * size + (r.state === "in" ? min(12, r.t * 40) : 0), true);
  for (const f of s.fx) if (f.type === "puff") { // little bits of cloud
    const k = f.t / 0.6; c.globalAlpha = max(0, 1 - k);
    for (let i = 0; i < 7; i++) { const a = i * TAU / 7; p.oval(X(f.x) + cos(a) * (18 + k * 34), Y(f.h) + sin(a) * (18 + k * 34), 9 * (1 - k * 0.5), 8 * (1 - k * 0.5), tone[0], 2); }
    c.globalAlpha = 1;
  }
  bursts(c, p, s, X, Y, calm);
  if (s.tapHint) finger(c, p, min(W - 50, x + 78), min(H - 78, Y(0) - 26), s.press);
  c.restore();
  confetti(c, p, s);
  hud(c, p, v, s, min(1, run.x / LENGTH));
}
