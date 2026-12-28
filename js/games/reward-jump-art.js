// Jump: what only this game draws, on the shared worlds and teacher of reward-kit-art.js.
import { LENGTH } from "./reward-jump-logic.js";
import { INK, RED, GOLD, lookOf, pen, backdrop, ground, face, hero, flag, finger, starItem, dust, dizzyStars, bursts, confetti, hud } from "./reward-kit-art.js";

const TAU = Math.PI * 2;
const { sin, cos, abs, min, max, PI } = Math;

/* ---------- friendly obstacles, about 46 wide and 42 tall, standing on 0 0 ---------- */
const THINGS = {
  train: [
    (p) => { p.line("M-9 -38 V-46 H9 V-38", 4); p.box(-26, -38, 52, 38, 7, "#e08a4a"); p.box(-26, -38, 9, 38, 5, "#b9652f", 2.5); p.box(17, -38, 9, 38, 5, "#b9652f", 2.5); return -23; },
    (p) => { p.fill("M0 -36 Q-3 -46 6 -48", "rgba(0,0,0,0)", 5); p.oval(-13, -19, 15, 19, "#f28b30", 3); p.oval(13, -19, 15, 19, "#f28b30", 3); p.oval(0, -19, 15, 20, "#ffa548", 3); return -23; },
    (p) => { p.box(-26, -36, 52, 36, 9, "#ffd766"); p.line("M-26 -31 H26 M-26 -5 H26", 4, "#c98a00"); p.line("M-18 -36 l-4 -6 M0 -36 l2 -7 M14 -36 l5 -5", 3, "#c98a00"); return -22; },
  ],
  river: [
    (p) => { p.box(-28, -32, 56, 32, 15, "#a9764a"); p.oval(-19, -16, 9, 15, "#f0d2a2", 3); p.line("M-19 -20 a4 5 0 1 0 1 8", 2, "#a9764a"); p.fill("M12 -32 Q12 -46 26 -46 Q26 -34 12 -32Z", "#7fbf74", 2.5); return -20; },
    (p) => { p.oval(-11, -34, 8, 8, "#74c46a", 3); p.oval(11, -34, 8, 8, "#74c46a", 3); p.oval(0, -17, 26, 17, "#74c46a", 3); p.oval(0, -9, 14, 8, "#d3f0b8"); p.line("M-26 0 h12 M14 0 h12", 6, "#4d9a50"); return -24; },
    (p) => { for (const [x, y] of [[-11, -32], [11, -32], [0, -38]]) p.oval(x, y, 9, 9, "#ff6556", 2.5); p.fill("M-26 -30 H26 L20 0 H-20Z", "#dca65f"); p.line("M-24 -23 H24", 3, "#a9764a"); return -17; },
  ],
  space: [
    (p) => { p.fill("M-27 0 Q-31 -24 -14 -36 Q6 -46 21 -31 Q31 -18 26 0Z", "#c9cbe8"); p.oval(-15, -30, 4, 3, "#a3a6cf"); p.oval(17, -29, 5, 3.5, "#a3a6cf"); return -20; },
    (p) => { p.line("M-8 -36 Q-12 -48 -16 -48 M8 -36 Q12 -48 16 -48", 3); p.oval(-16, -49, 4, 4, GOLD, 2.5); p.oval(16, -49, 4, 4, GOLD, 2.5); p.fill("M-25 0 Q-27 -39 0 -39 Q27 -39 25 0 Q19 -6 12 0 Q6 -6 0 0 Q-6 -6 -12 0 Q-19 -6 -25 0Z", "#7fe0a8"); return -22; },
    (p) => { p.oval(0, -21, 21, 21, "#ff9a86", 3); p.oval(-10, -34, 4, 3, "#e86f5c"); p.oval(12, -9, 5, 4, "#e86f5c"); p.line("M-31 -12 Q0 4 31 -26", 6); p.line("M-31 -12 Q0 4 31 -26", 3, "#ffd766"); return -26; },
  ],
};
function obstacle(c, p, world, o, x, gy, t, calm) {
  let y = 0, sx = 1, sy = 1, turn = 0;
  if (o.state === "hop") { const k = min(1, o.t / 0.95); y = sin(k * PI) * 165; turn = calm ? 0 : k * TAU * -1; if (k >= 1) { const b = max(0, 1 - (o.t - 0.95) * 4); sy = 1 - b * 0.25; sx = 1 + b * 0.2; } }
  else if (o.state === "spring") { const b = max(0, 1 - o.t * 2.6); const w = calm ? 0 : cos(o.t * 26) * b * 0.45; sy = 1 - w; sx = 1 + w * 0.7; }
  else if (o.walks && !calm) { turn = sin(t * 8 + o.n) * 0.13; y = abs(sin(t * 8 + o.n)) * 7; }
  else if (!calm) sy = 1 + sin(t * 4 + o.n) * 0.025;
  p.oval(x, gy + 2, 28 - y * 0.08, 5, "rgba(31,35,71,.22)");
  c.save(); c.translate(x, gy - y - 21); c.rotate(turn); c.translate(0, 21); c.scale(sx, sy);
  const set = THINGS[world] || THINGS.train;
  const fy = set[o.k % set.length](p);
  face(p, fy, o.state !== "wait", (t + o.n) % 3.4 < 0.14);
  c.restore();
}

function springboard(c, p, x, gy, b, calm) {
  const on = b.t >= 0 ? max(0, 1 - b.t * 1.6) : 0, top = gy - 17 - (calm ? 0 : on * sin(b.t * 24) * 9);
  p.oval(x, gy + 2, 40, 6, "rgba(31,35,71,.22)");
  for (const d of [-22, 0, 22]) p.line(new Path2D(`M${x + d-7} ${gy} L${x + d + 7} ${gy-5} L${x + d-7} ${gy-10} L${x + d + 7} ${top}`), 3.5);
  p.box(x - 38, top - 9, 76, 13, 6.5, RED); p.star(x, top - 3, 8, GOLD, 2);
  for (const d of [-26, 26]) p.oval(x + d, top - 2.5, 3, 3, "#fff");
}

/* ---------- one whole frame ---------- */
export function drawFrame(c, v, world, s) {
  const { run, t } = s, look = lookOf(world), p = pen(c), { W, H, gy, calm } = v;
  const cam = run.x - s.heroX;
  c.setTransform(v.scale * v.dpr, 0, 0, v.scale * v.dpr, 0, 0);
  c.lineJoin = c.lineCap = "round";
  c.save();
  if (s.shake > 0 && !calm) c.translate(0, sin(t * 60) * s.shake * 5);
  backdrop(c, p, v, world, look, cam, t);
  ground(c, p, v, world, look, cam);
  const X = (x) => x - cam, seen = (x, m = 120) => X(x) > -m && X(x) < W + m;
  if (seen(LENGTH + 74, 200)) flag(c, p, X(LENGTH + 74), gy, s.flag, t, calm);
  for (const b of run.boards) if (seen(b.x)) springboard(c, p, X(b.x), gy, b, calm);
  for (const o of run.obstacles) if (seen(o.x)) obstacle(c, p, world, o, X(o.x), gy, t, calm);
  for (const it of run.items) if (!it.got && seen(it.x)) {
    const y = gy - it.h - (calm ? 0 : sin(t * 3 + it.x) * 4);
    starItem(p, X(it.x), y, t, it.x, calm);
  }
  dust(c, p, s, X, gy);
  p.oval(s.heroX, gy + 2, max(9, 25 - run.y * 0.09), 5.5, "rgba(31,35,71,.25)");
  c.save(); c.translate(s.heroX, gy - run.y);
  hero(c, p, { run: s.running, legs: s.legs, air: !run.grounded, glad: s.glad, dizzy: s.dizzy > 0, squash: s.squash, vy: run.vy, world, t, calm });
  c.restore();
  dizzyStars(p, s, s.heroX + 4, gy - run.y - 106, calm);
  bursts(c, p, s, X, (h) => gy - h, calm);
  if (s.tapHint) finger(c, p, s.heroX + 62, gy - 90, calm ? 0 : max(0, sin(t * 7)));
  c.restore();
  confetti(c, p, s);
  hud(c, p, v, s, min(1, run.x / LENGTH));
}
