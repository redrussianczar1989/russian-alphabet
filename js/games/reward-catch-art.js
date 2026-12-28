// Catch: what only this game draws, on the shared worlds and teacher of reward-kit-art.js.
import { BIG, HALF, left, across } from "./reward-catch-logic.js";
import { INK, RED, BLUE, GOLD, CREAM, lookOf, pen, backdrop, ground, face, hero, finger, starItem, dust, dizzyStars, bursts, confetti, hud } from "./reward-kit-art.js";

const TAU = Math.PI * 2;
const { sin, cos, abs, min, max } = Math;
const RIM = 132; // the basket's rim above the ground

export const spread = (v) => min(1.5, (v.W / 2 - 36) / HALF);
export const toField = (x, v) => (x - v.W / 2) / spread(v);

function basketBack(p) { p.fill("M-37 -30 Q0 -42 37 -30 Q0 -18 -37 -30Z", "#8a5a30", 3); }
function basketFront(p, world) {
  const weave = world === "space" ? ["#b3acf6", "#7f76dd"] : ["#e2a85c", "#b9793a"];
  p.fill("M-37 -30 Q0 -18 37 -30 L28 0 Q0 9 -28 0Z", weave[0], 3);
  p.line("M-33 -17 Q0 -6 33 -17 M-30 -7 Q0 3 30 -7", 2.5, weave[1]);
  p.line("M-37 -30 Q0 -18 37 -30", 5); p.line("M-37 -30 Q0 -18 37 -30", 2, weave[1]);
  p.star(0, -9, 8, RED, 2);
}
// The heap grows star by star: a child sees what she caught.
function heap(p, n) {
  const many = min(15, Math.ceil(n * 0.4));
  for (let i = many - 1; i >= 0; i--) {
    const row = i < 6 ? 0 : i < 11 ? 1 : 2, j = i - [0, 6, 11][row], wide = [6, 5, 4][row];
    p.star((j - (wide - 1) / 2) * 11, -30 - row * 9 + abs(j - (wide - 1) / 2) * 1.5, 10, GOLD, 2, i * 0.7);
  }
}
function drop(p, x, y, t, n, r = 1) {
  p.at(x, y, r, () => {
    p.fill("M0 -32 Q21 -6 20 6 Q18 24 0 24 Q-18 24 -20 6 Q-21 -6 0 -32Z", "#7cc9f5", 3);
    p.line("M-11 4 Q-10 13 -4 16", 3.5, "#e4f6ff");
    p.at(0, 3, 0.72, () => face(p, -1, false, (t + n) % 3 < 0.15));
  });
}
function gift(p, x, y, t, calm) {
  p.at(x, y, 1, () => {
    p.line("M-32 -58 L-12 -14 M32 -58 L12 -14 M0 -62 V-14", 2.5);
    p.fill("M-38 -56 Q-34 -98 0 -98 Q34 -98 38 -56 Q28 -64 19 -56 Q10 -64 0 -56 Q-10 -64 -19 -56 Q-28 -64 -38 -56Z", "#ff8fd0", 3);
    p.fill("M-19 -56 Q-16 -92 0 -98 Q16 -92 19 -56 Q10 -64 0 -56 Q-10 -64 -19 -56Z", CREAM, 2.5);
    p.box(-19, -14, 38, 32, 5, BLUE); p.box(-4, -14, 8, 32, 1, GOLD, 2); p.box(-22, -18, 44, 11, 4, "#6f86ee");
    p.oval(-8, -23, 8, 5, GOLD, 2.5); p.oval(8, -23, 8, 5, GOLD, 2.5);
    p.star(0, 5, 8, "#fff", 2);
  }, calm ? 0 : sin(t * 2.2) * 0.1);
}

export function drawFrame(c, v, world, s) {
  const { run, t } = s, look = lookOf(world), p = pen(c), { W, H, gy, calm } = v;
  const k = spread(v), X = (x) => W / 2 + x * k, line = gy - RIM;
  c.setTransform(v.scale * v.dpr, 0, 0, v.scale * v.dpr, 0, 0);
  c.lineJoin = c.lineCap = "round";
  c.save();
  if (s.shake > 0 && !calm) c.translate(0, sin(t * 60) * s.shake * 3);
  backdrop(c, p, v, world, look, 400, t);
  ground(c, p, v, world, look, 400);
  const Y = (f) => (f >= 0 ? line - f * (line + 40) : min(gy - 12, line - f * (line + 40)));
  for (const o of run.items) if (o.state === "ground" || o.state === "splash") { // where something landed
    const a = o.t / 0.8; if (a > 1) continue;
    const x = X(o.sx), y = o.state === "splash" ? line - 6 : gy - 4;
    c.globalAlpha = 1 - a;
    if (o.type === "drop") for (let i = -3; i <= 3; i++) p.oval(x + i * (7 + a * 14), y - (4 - abs(i)) * 14 * sin(min(1, a * 1.4) * Math.PI), 5 - a * 2, 6 - a * 2, "#7cc9f5", 2);
    else p.star(x, y - 8 - a * 6, 13 * (1 - a * 0.7), "#ffe9a0", 2, a * 2);
    c.globalAlpha = 1;
  }
  dust(c, p, s, X, gy);
  // the teacher and her basket
  const hx = X(run.x), up = run.y, way = s.way;
  p.oval(hx, gy + 2, max(12, 25 - up * 0.09), 5.5, "rgba(31,35,71,.25)");
  const lean = calm ? 0 : max(-0.12, min(0.12, run.v * 0.0004));
  c.save(); c.translate(hx, gy - up);
  p.at(0, -100, 1, () => basketBack(p), lean);
  c.save(); c.scale(way, 1);
  hero(c, p, { run: s.running, legs: s.legs, air: up > 2, glad: s.glad, hold: true, dizzy: s.dizzy > 0, squash: s.squash, vy: run.vy, world, t, calm });
  c.restore();
  p.at(0, -100, 1 + (calm ? 0 : s.pulse * 0.08), () => { basketBack(p); heap(p, run.caught); basketFront(p, world); }, lean);
  c.restore();
  if (s.dizzy > 0) { // wet, not hurt
    for (let i = 0; i < 4; i++) { const a = (s.t * 1.8 + i / 4) % 1; p.oval(hx + [-34, 34, -26, 28][i] * (0.8 + a * 0.4), gy - 88 + a * 60, 3.5, 5, "#7cc9f5", 2); }
  }
  for (const o of run.items) if (o.state === "fall") {
    const f = left(o, run); if (f > 1.05) { if (o.at - run.time > 5) break; continue; }
    const x = X(across(o, run)), y = Y(f);
    if (o.type === "drop") drop(p, x, y, t, o.n);
    else if (o.type === "gift") gift(p, x, y, t, calm);
    else if (o.type === "big") {
      const turn = calm ? 0 : sin(t * 2) * 0.12;
      p.oval(x, y - 26, 64, 64, "rgba(255,240,170,.4)"); p.star(x, y - 26, 48, GOLD, 4, turn); p.at(x, y - 24, 1.25, () => face(p, -2, true, false));
    } else {
      if (!calm && f > 0) { c.globalAlpha = 0.5; for (let i = 1; i < 4; i++) p.oval(X(across({ ...o, at: o.at + i * 0.09 }, run)), y - 12 - i * 11, 6 - i * 1.4, 6 - i * 1.4, world === "space" ? "#ffe9a0" : "#fff"); c.globalAlpha = 1; }
      starItem(p, x, y, t, o.n, calm, 17);
    }
  }
  bursts(c, p, s, X, () => line - up + 6, calm);
  for (const f of s.fx) if (f.type === "fountain") for (let i = 0; i < 16; i++) { // the basket throws its stars up for joy
    const a = f.t - i * 0.07; if (a < 0 || a > 1.5) continue;
    const out = (((i * 7) % 16) - 7.5) * 13;
    p.star(hx + out * a, line - 260 * a + 210 * a * a, 12, GOLD, 2.5, a * 4);
  }
  if (s.tapHint) {
    const fx = X(s.hintX), y = min(gy + 10, H - 62);
    for (const d of [-1, 1]) p.fill(new Path2D(`M${fx + d * 34} ${y + 14} l${d * 20} 14 l${-d * 20} 14Z`), GOLD, 3);
    finger(c, p, fx, y, 0.4);
  }
  c.restore();
  confetti(c, p, s);
  hud(c, p, v, s, min(1, run.time / BIG), "star");
}
