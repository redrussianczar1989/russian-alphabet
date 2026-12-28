// The reward games share this: worlds, the teacher, effects and the bar at the top. Our own shapes only, drawn on one canvas.
import { FONT_STACK } from "../util.js";

export const INK = "#1f2347", SKIN = "#ffd0a6", HAIR = "#8b4a2b", RED = "#ff6556", BLUE = "#4a63d6", GOLD = "#ffc93c", CREAM = "#fff3d2";
const PARTY = [GOLD, "#ff6b57", "#4a52d6", "#3cb878", "#ff8fd0"];
const TAU = Math.PI * 2;
const { sin, cos, abs, min, max, floor, PI } = Math;

const LOOKS = {
  train: { sky: ["#a9dcff", "#e9f7ff"], far: "#c3e3cd", mid: "#a5d3ae", turf: "#6fb886", turfTop: "#93d3a0", soil: "#c99b6b", soilDot: "#b18353" },
  river: { sky: ["#a6e2f2", "#eefaf6"], far: "#a9d3c6", mid: "#cbe5b9", turf: "#8cc665", turfTop: "#b4e089", soil: "#e8cb8e", soilDot: "#d2b06d" },
  space: { sky: ["#12163c", "#3a3f86"], far: "#2b3069", mid: "#3d4590", turf: "#8f86e8", turfTop: "#b3acf6", soil: "#5f58b4", soilDot: "#4d4799" },
};
export const lookOf = (world) => LOOKS[world] || LOOKS.train;

const cache = new Map();
const shape = (d) => { let p = cache.get(d); if (!p) cache.set(d, p = new Path2D(d)); return p; };
const chance = (i, k) => { const v = sin(i * 127.1 + k * 311.7) * 43758.5; return v - floor(v); }; // the same "random" for a place every time

export function pen(c) {
  const p = {
    fill(d, color, line = 3) {
      const s = typeof d === "string" ? shape(d) : d;
      c.fillStyle = color; c.fill(s);
      if (line) { c.strokeStyle = INK; c.lineWidth = line; c.stroke(s); }
    },
    line(d, w = 3, color = INK) { c.strokeStyle = color; c.lineWidth = w; c.stroke(typeof d === "string" ? shape(d) : d); },
    oval(x, y, rx, ry, color, line = 0) {
      c.beginPath(); c.ellipse(x, y, max(0.1, rx), max(0.1, ry), 0, 0, TAU);
      c.fillStyle = color; c.fill();
      if (line) { c.strokeStyle = INK; c.lineWidth = line; c.stroke(); }
    },
    box(x, y, w, h, r, color, line = 3) {
      c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = color; c.fill();
      if (line) { c.strokeStyle = INK; c.lineWidth = line; c.stroke(); }
    },
    limb(pts, w, color) { // outline first, then the colour on top
      const [a, b, d] = pts;
      for (const [lw, col] of [[w + 5, INK], [w, color]]) {
        c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(b[0], b[1], d[0], d[1]);
        c.strokeStyle = col; c.lineWidth = lw; c.stroke();
      }
    },
    star(x, y, r, color, line = 3, turn = 0) {
      c.beginPath();
      for (let i = 0; i < 10; i++) { const a = turn - PI / 2 + i * PI / 5, k = i % 2 ? r * 0.52 : r; c.lineTo(x + cos(a) * k, y + sin(a) * k); }
      c.closePath(); c.fillStyle = color; c.fill();
      if (line) { c.strokeStyle = INK; c.lineWidth = line; c.stroke(); }
    },
    at(x, y, s, body, turn = 0) { c.save(); c.translate(x, y); if (turn) c.rotate(turn); c.scale(s, s); body(); c.restore(); },
  };
  return p;
}

/* ---------- scenery ---------- */
const CLOUD = "M0 24 Q-2 10 14 12 Q18 -4 36 2 Q54 -4 56 14 Q74 12 70 26 Q68 32 58 32 H10 Q0 32 0 24Z";
function pine(p) { p.box(-3, -12, 6, 12, 1, "#8b5a36"); p.fill("M0 -52 L13 -32 H7 L17 -11 H-17 L-7 -32 H-13Z", "#3f8f6b"); }
function birch(p) {
  p.fill("M-5 0 L-3 -62 H3 L5 0Z", "#fff"); p.line("M-4 -36 h5 M0 -24 h4 M-4 -12 h5", 2.5);
  for (const [x, y, rx, ry, f] of [[0, -82, 15, 18, "#9fd27f"], [-13, -66, 12, 17, "#7fbf74"], [13, -64, 12, 18, "#7fbf74"], [0, -60, 10, 14, "#b7dd86"]]) p.oval(x, y, rx, ry, f, 2.5);
}
function house(p, wall, roof) {
  p.box(-20, -30, 40, 30, 2, wall); p.fill("M-27 -28 L0 -52 L27 -28Z", roof); p.box(-13, -22, 11, 10, 1, "#ffe9a0", 2.5); p.box(4, -17, 10, 17, 1, "#8b5a36", 2.5);
}
function train(p, t) {
  const wheel = (x) => { p.oval(x, 0, 7, 7, "#454b7a", 2.5); p.line(new Path2D(`M${x-4 * cos(t * 6)} ${-4 * sin(t * 6)} L${x + 4 * cos(t * 6)} ${4 * sin(t * 6)}`), 2, "#fff"); };
  [["#1b5a9e", 0], [GOLD, 44], ["#3f8f6b", 88]].forEach(([f, x]) => { p.box(x, -26, 38, 22, 4, f, 2.5); p.box(x + 6, -21, 9, 8, 1, "#e3f4ff", 2); p.box(x + 23, -21, 9, 8, 1, "#e3f4ff", 2); wheel(x + 9); wheel(x + 29); });
  p.box(146, -24, 26, 20, 5, "#c2362b", 2.5); p.box(132, -40, 20, 36, 4, "#c2362b", 2.5); p.box(136, -34, 11, 11, 1, "#e3f4ff", 2); p.box(160, -34, 8, 11, 1, INK, 0); wheel(141); wheel(163);
  for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; p.oval(163 - k * 46, -40 - k * 26, 4 + k * 8, 4 + k * 8, `rgba(255,255,255,${0.9-k * 0.9})`); }
}
const boat = (p) => { p.line("M0 -12 V-54", 3); p.fill("M4 -52 Q26 -38 22 -20 L4 -20Z", "#fff"); p.fill("M-4 -46 L-20 -20 H-4Z", "#ffd766"); p.fill("M-26 -14 H26 Q20 4 10 4 H-10 Q-20 3 -26 -14Z", "#c65a3a"); };
function planet(p, r, f, spot, ring) {
  p.oval(0, 0, r, r, f); p.oval(-r * 0.35, -r * 0.3, r * 0.2, r * 0.2, spot); p.oval(r * 0.35, r * 0.25, r * 0.28, r * 0.28, spot);
  if (ring) p.line(new Path2D(`M${-r * 1.55} ${r * 0.35} Q0 ${r * 0.95} ${r * 1.55} ${-r * 0.35}`), r * 0.17, ring);
}
const rocket = (p, t) => { p.fill("M-7 20 Q0 " + (38 + round2(sin(t * 20) * 5)) + " 7 20Z", GOLD, 0); p.fill("M-12 6 L-22 24 L-11 18Z", RED, 2.5); p.fill("M12 6 L22 24 L11 18Z", RED, 2.5); p.fill("M0 -24 Q16 -8 12 18 H-12 Q-16 -8 0 -24Z", "#fff", 2.5); p.oval(0, -3, 6, 6, "#8fd3ee", 2.5); };
const round2 = (v) => Math.round(v / 2) * 2;

// Repeats something along a layer that moves at its own share of the speed.
export function along(W, off, every, body) {
  for (let i = floor((off - 200) / every); i * every - off < W + 200; i++) body(i * every - off, i);
}
function hills(c, W, off, base, tall, wide, color) {
  c.beginPath(); c.moveTo(-5, base + 400);
  for (let x = -5; x <= W + 12; x += 12) { const u = (x + off) / wide; c.lineTo(x, base - tall * (0.5 + 0.32 * sin(u) + 0.18 * sin(u * 2.3 + 1))); }
  c.lineTo(W + 12, base + 400); c.closePath(); c.fillStyle = color; c.fill();
}
const hillTop = (x, off, base, tall, wide) => { const u = (x + off) / wide; return base - tall * (0.5 + 0.32 * sin(u) + 0.18 * sin(u * 2.3 + 1)); };

export function backdrop(c, p, v, world, look, cam, t) {
  const { W, H, gy, calm } = v;
  const off = calm ? 0 : cam, clock = calm ? 0 : t;
  const sky = c.createLinearGradient(0, 0, 0, gy);
  sky.addColorStop(0, look.sky[0]); sky.addColorStop(1, look.sky[1]);
  c.fillStyle = sky; c.fillRect(0, 0, W, H);
  const rows = max(1, floor((gy - 150) / 120)); // a tall phone screen gets more sky to look at
  if (world === "space") {
    for (let i = 0; i < 26 + rows * 14; i++) {
      const x = ((chance(i, 1) * (W + 40) - off * 0.015) % (W + 40) + W + 40) % (W + 40) - 20, r = 1 + chance(i, 2) * 1.8;
      c.globalAlpha = 0.55 + 0.45 * sin(clock * 2 + i); p.oval(x, chance(i, 3) * gy * 0.85, r, r, "#fff"); c.globalAlpha = 1;
    }
    along(W, off * 0.05, 330, (x, i) => {
      const k = ((i % 3) + 3) % 3, y = (gy > 340 ? 135 : 74) + chance(i, 4) * min(150, gy * 0.35);
      p.at(x + 120, y, 1, () => planet(p, [30, 38, 22][k], ["#ff8f7a", "#7fd8d0", "#ffb45e"][k], ["#e86f5c", "#5fbab2", "#ec9640"][k], k ? "" : "#ffd766"));
    });
    p.at((((clock * 34 - off * 0.05) % (W + 240)) + W + 240) % (W + 240) - 90, gy * 0.42 + sin(clock) * 8, 1, () => rocket(p, clock), PI / 2 - 0.15);
  } else {
    const sx = W * 0.74, sy = rows > 1 ? gy * 0.24 : 78;
    p.oval(sx, sy, 46, 46, "rgba(255,236,150,.45)"); p.oval(sx, sy, 32, 32, "#ffd766");
    for (let r = 0; r < rows; r++) along(W, off * (0.06 + r * 0.02) + clock * 5 + r * 130, 270, (x, i) => p.at(x, 50 + r * 105 + chance(i, 5 + r) * 44, 0.8 + chance(i, 6) * 0.6, () => p.fill(CLOUD, "rgba(255,255,255,.92)", 0)));
  }
  hills(c, W, off * 0.12, gy - 34, 92, 105, look.far);
  if (world === "train") {
    hills(c, W, off * 0.3, gy - 6, 66, 150, look.mid);
    along(W, off * 0.3, 118, (x, i) => { const y = hillTop(x, off * 0.3, gy - 6, 66, 150) + 5, k = chance(i, 7); if (k < 0.68) p.at(x, y, 0.7 + k * 0.5, () => pine(p)); else p.at(x, y, 0.85, () => house(p, k > 0.84 ? CREAM : "#ffd9a8", k > 0.84 ? "#c2362b" : "#3f74c9")); });
    c.fillStyle = "#8b5a36"; along(W, off * 0.5, 22, (x) => c.fillRect(x, gy - 13, 12, 6));
    c.fillStyle = INK; c.fillRect(0, gy - 16, W, 3);
    const span = W + 420; p.at(((clock * 46 + 260) % span) - 200, gy - 23, 1, () => train(p, clock));
  } else if (world === "river") {
    hills(c, W, off * 0.25, gy - 40, 44, 130, look.mid);
    along(W, off * 0.25, 126, (x, i) => { const y = hillTop(x, off * 0.25, gy - 40, 44, 130) + 6, k = chance(i, 7); if (k < 0.66) p.at(x, y, 0.62 + k * 0.4, () => birch(p)); else p.at(x, y, 0.85, () => house(p, k > 0.83 ? "#ffd9a8" : CREAM, k > 0.83 ? "#3f74c9" : "#c65a3a")); });
    c.fillStyle = "#58b9e0"; c.fillRect(0, gy - 46, W, 60);
    along(W, off * 0.4 - clock * 6, 92, (x, i) => { c.strokeStyle = "#a5e0f4"; c.lineWidth = 4; c.beginPath(); const y = gy - 36 + (abs(i) % 3) * 10; c.moveTo(x, y); c.lineTo(x + 34, y); c.stroke(); });
    along(W, off * 0.4 - clock * 12, 460, (x, i) => p.at(x + 90, gy - 22 + sin(clock * 2 + i) * 2, 0.95, () => boat(p), sin(clock * 1.6 + i) * 0.04));
  } else {
    hills(c, W, off * 0.3, gy - 4, 60, 140, look.mid);
    along(W, off * 0.3, 210, (x, i) => { const y = hillTop(x, off * 0.3, gy - 4, 60, 140) + 16; p.oval(x, y, 24, 7, "rgba(20,24,64,.35)"); if (chance(i, 9) > 0.5) p.at(x + 80, y - 6, 0.9, () => { p.box(-14, -16, 28, 16, 4, "#ff8f7a", 2.5); p.fill("M-20 -16 Q0 -46 20 -16Z", "#bfe9ff", 2.5); p.line("M-14 0 L-20 8 M14 0 L20 8", 2.5); }); });
  }
}

export function ground(c, p, v, world, look, cam) {
  const { W, H, gy } = v;
  c.fillStyle = look.soil; c.fillRect(0, gy, W, H - gy);
  along(W, cam, 58, (x, i) => { for (let r = 0; gy + 46 + r * 44 < H + 10; r++) p.oval(x + chance(i, 11 + r) * 46, gy + 46 + r * 44 + chance(i, 21 + r) * 18, 7 + chance(i, 31 + r) * 8, 4 + chance(i, 41 + r) * 4, look.soilDot); });
  c.fillStyle = look.turf; c.beginPath(); c.moveTo(-5, gy);
  c.lineTo(W + 5, gy); c.lineTo(W + 5, gy + 20);
  const s0 = -((cam % 36) + 36) % 36;
  for (let x = s0 + 36 * floor((W + 80) / 36); x > -40; x -= 36) c.quadraticCurveTo(x + 18, gy + 38, x, gy + 20);
  c.lineTo(-5, gy); c.closePath(); c.fill();
  c.fillStyle = look.turfTop; c.fillRect(0, gy, W, 8);
  c.fillStyle = INK; c.fillRect(0, gy - 1.5, W, 3);
  along(W, cam, 74, (x, i) => {
    const k = chance(i, 51), y = gy + 14;
    if (world === "space") { if (k > 0.45) { p.oval(x, y + 3, 10, 4, "rgba(31,35,71,.25)"); } else p.star(x, y + 2, 5, "#ffe9a0", 0); }
    else if (k > 0.5) { p.oval(x - 4, y, 3.4, 3.4, k > 0.75 ? "#fff" : "#ff9fc6"); p.oval(x + 4, y, 3.4, 3.4, k > 0.75 ? "#fff" : "#ff9fc6"); p.oval(x, y - 4, 3.4, 3.4, k > 0.75 ? "#fff" : "#ff9fc6"); p.oval(x, y + 4, 3.4, 3.4, k > 0.75 ? "#fff" : "#ff9fc6"); p.oval(x, y, 2.8, 2.8, GOLD); }
  });
}

/* ---------- a friendly face for anything ---------- */
export function face(p, y, glad, blink) {
  for (const x of [-8, 8]) if (glad || blink) p.line(new Path2D(`M${x-4} ${y + 1} Q${x} ${glad ? y-5 : y + 4} ${x + 4} ${y + 1}`), 2.5); else { p.oval(x, y, 3.4, 4, INK); p.oval(x + 1.2, y - 1.4, 1.2, 1.2, "#fff"); }
  p.oval(-15, y + 6, 3.6, 2.4, "rgba(255,110,110,.6)"); p.oval(15, y + 6, 3.6, 2.4, "rgba(255,110,110,.6)");
  if (glad) p.fill(new Path2D(`M-6 ${y + 5} H6 Q5 ${y + 13} 0 ${y + 13} Q-5 ${y + 13} -6 ${y + 5}Z`), "#8f2f3d", 2); else p.line(new Path2D(`M-5 ${y + 6} Q0 ${y + 11} 5 ${y + 6}`), 2.5);
}
/* ---------- the teacher as a little runner, feet on 0 0, about 96 tall ---------- */
export function hero(c, p, h) {
  const { run, legs, air, glad, dizzy, squash, world, t, calm, hold } = h; // hold: both hands up, carrying something
  const s = sin(legs), k = cos(legs), bob = air ? 0 : abs(s) * 3;
  c.save(); c.scale(1 + squash * 0.2, 1 - squash * 0.2);
  if (dizzy && !calm) c.rotate(sin(t * 22) * 0.09);
  else if (run && !air) c.rotate(0.05);
  c.translate(0, -bob);
  // braid, flying behind
  const lift = max(-16, min(20, (h.vy || 0) * 0.045)), wave = calm ? 0 : sin(legs * 1 + 1) * 4;
  const bx = run || air ? -46 : -25, by = (run || air ? -56 : -34) + lift + wave;
  p.limb([[-12, -72], [-28, -64 + wave], [bx, by]], 12, HAIR);
  for (const q of [0.35, 0.55, 0.75]) { const u = 1 - q, mx = u * u * -12 + 2 * u * q * -28 + q * q * bx, my = u * u * -72 + 2 * u * q * (-64 + wave) + q * q * by; p.oval(mx, my, 1.6, 4.5, "#6b3620"); }
  p.fill(new Path2D(`M${bx} ${by} l-12 -8 v15z M${bx} ${by} l3 -13 l9 8z`), BLUE, 2.5); p.oval(bx, by, 3.6, 3.6, BLUE, 2.5);
  // far arm and leg
  const leg = (a, b, far) => {
    const hip = [a * 5, -24], foot = air ? (far ? [-15, -5] : [15, -13]) : glad && !run ? [a * 8, -2] : [b * 17, -3 - max(0, far ? -k : k) * 13];
    const knee = air ? (far ? [-13, -20] : [15, -26]) : [(hip[0] + foot[0]) / 2 + 6, (hip[1] + foot[1]) / 2 - 1];
    p.limb([hip, knee, foot], 7, far ? "#efb98c" : SKIN);
    p.box(foot[0] - 6, foot[1] - 5, 17, 9, 4.5, far ? "#c93f33" : "#e0483b", 2.5);
  };
  const arm = (far) => {
    const from = [far ? 8 : -5, -50];
    let to, el;
    if (hold) { el = far ? [27, -62] : [-25, -62]; to = far ? [25, -100] : [-23, -100]; }
    else if (air || glad) { const w = calm ? 0 : sin(t * 11 + (far ? 1.5 : 0)) * 4; el = far ? [24, -52] : [-22, -52]; to = far ? [27, -76 + w] : [-25, -76 - w]; }
    else if (run) { const q = far ? s : -s; el = [from[0] - 9 + q * 5, -36]; to = [from[0] + 2 + q * 16, -36 - abs(q) * 5]; }
    else { el = [from[0] + (far ? 12 : -12), -40]; to = [from[0] + (far ? 11 : -11), -28]; }
    p.limb([from, el, to], 8, far ? "#e4544a" : RED); p.oval(to[0], to[1], 5.2, 5.2, SKIN, 2.5);
  };
  leg(1, -s, true); arm(true);
  // dress
  p.fill("M-9 -56 Q0 -60 9 -56 L20 -19 Q0 -12 -20 -19Z", RED);
  p.fill("M-3 -57 H5 L8 -16.5 Q1 -15 -5 -16.5Z", CREAM, 2);
  for (const y of [-47, -28]) { p.oval(1.5, y, 2.6, 2.6, BLUE); }
  p.box(-13.5, -40, 27, 6, 2.5, GOLD, 2.5);
  leg(-1, s, false);
  arm(false);
  // head
  p.oval(1, -76, 21.5, 21.5, HAIR, 3);
  p.oval(5, -73, 17, 17.5, SKIN, 0);
  p.fill("M-17 -84 Q-10 -101 6 -99 Q22 -96 23 -78 Q14 -80 9 -90 Q0 -78 -15 -76Z", HAIR, 0);
  p.line("M-18 -86 Q-4 -104 17 -92", 7); p.line("M-18 -86 Q-4 -104 17 -92", 3.6, BLUE);
  p.oval(-11, -71, 4, 5, SKIN, 2.5); p.oval(-11, -64.5, 2, 2, GOLD);
  if (dizzy) p.line("M-2 -77 L5 -73 L-2 -69 M20 -77 L13 -73 L20 -69", 2.8);
  else if (glad) p.line("M-2 -72 Q2 -79 6 -72 M12 -72 Q16 -79 20 -72", 3);
  else if (t % 3.1 < 0.12) p.line("M-1 -73 h7 M13 -73 h6", 3);
  else for (const x of [2.5, 16]) { p.oval(x, -73, 3.6, 5, INK); p.oval(x + 1.3, -75, 1.5, 1.7, "#fff"); }
  p.oval(-1, -65, 4, 2.6, "rgba(255,110,110,.6)"); p.oval(19, -65, 3, 2.6, "rgba(255,110,110,.6)");
  if (dizzy) p.oval(9, -62, 3, 3.6, "#8f2f3d", 2); else if (air || glad) p.fill("M3 -65 H15 Q14 -56 9 -56 Q4 -56 3 -65Z", "#8f2f3d", 2); else p.line("M4 -64 Q9 -59 14 -64", 2.6);
  if (world === "space") { c.globalAlpha = 0.14; p.oval(2, -76, 29, 29, "#bfe9ff"); c.globalAlpha = 1; c.beginPath(); c.arc(2, -76, 29, 0, TAU); c.strokeStyle = "#fff"; c.lineWidth = 3; c.stroke(); p.line("M-17 -90 Q-11 -99 -3 -101", 4, "#fff"); }
  c.restore();
}

export function flag(c, p, x, gy, up, t, calm) {
  p.oval(x, gy + 2, 26, 6, "rgba(31,35,71,.22)");
  p.box(-4 + x, gy - 168, 8, 168, 4, "#fff"); p.oval(x, gy - 170, 8, 8, GOLD, 3);
  p.fill(new Path2D(`M${x-20} ${gy} Q${x} ${gy-22} ${x + 20} ${gy}Z`), "#ffb45e");
  const y = gy - 62 - up * 98, w = (i) => (calm ? 0 : sin(t * 5 - i) * 4);
  const cloth = new Path2D(`M${x + 4} ${y} Q${x + 24} ${y-8 + w(0)} ${x + 42} ${y + w(1)} T${x + 80} ${y + w(2)} V${y + 46 + w(2)} Q${x + 60} ${y + 54 + w(1)} ${x + 42} ${y + 46 + w(1)} T${x + 4} ${y + 46}Z`);
  p.fill(cloth, RED); p.star(x + 41, y + 23 + w(1), 15, GOLD, 2.5);
}

export function finger(c, p, x, y, down) { // a hand that taps
  c.save(); c.translate(x, y + down * 9);
  if (down > 0.6) for (const a of [-2.5, -1.9, -1.25, -0.65]) p.line(new Path2D(`M${cos(a) * 17} ${-2 + sin(a) * 17} L${cos(a) * 28} ${-2 + sin(a) * 28}`), 5, GOLD);
  c.scale(1.05, 1.05);
  p.fill("M-7 4 Q-7 -5 0 -5 Q7 -5 7 4 V26 Q9 21 15 23 Q19 24 20 28 Q26 26 29 32 Q35 32 35 40 V54 Q34 68 18 68 H8 Q-1 68 -6 60 L-19 42 Q-20 35 -14 35 Q-10 35 -7 40Z", SKIN, 3.5);
  p.line("M7 26 V38 M20 29 V39", 3, "#c9785a"); p.line("M-3 2 Q0 -2 3 2", 2.5, "#c9785a");
  c.restore();
}

/* ---------- shared effects. X and Y turn a place in the game into a place on the canvas ---------- */
export function starItem(p, x, y, t, i, calm, r = 16) {
  p.oval(x, y, r * 1.31, r * 1.31, "rgba(255,240,170,.38)"); p.star(x, y, r, GOLD, 3, calm ? 0 : sin(t * 2 + i) * 0.18); p.oval(x - r / 4, y - r / 3.2, r / 6, r / 6, "#fff");
}
export function dust(c, p, s, X, gy) {
  for (const f of s.fx) if (f.type === "dust") {
    c.globalAlpha = max(0, 0.75 * (1 - f.t / 0.45));
    for (let i = -2; i <= 2; i++) if (i) p.oval(X(f.x) + i * (7 + f.t * 46), gy - 4 - f.t * 20 * (abs(i) === 1 ? 1.4 : 0.7), 4 + f.t * 11, 4 + f.t * 11, "#fff");
    c.globalAlpha = 1;
  }
}
export function dizzyStars(p, s, x, y, calm) {
  if (s.dizzy > 0) for (let i = 0; i < 3; i++) { const a = (calm ? 0 : s.t * 7) + i * TAU / 3; p.star(x + cos(a) * 27, y + sin(a) * 7, 7, GOLD, 2); }
}
export function bursts(c, p, s, X, Y, calm) {
  for (const f of s.fx) if (f.type === "pop") {
    const k = f.t / 0.5; c.globalAlpha = max(0, 1 - k);
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.4; p.star(X(f.x) + cos(a) * (12 + k * 36), Y(f.h) + sin(a) * (12 + k * 36), 6 * (1 - k * 0.5), "#fff", 2); }
    c.globalAlpha = 1;
  }
  for (const f of s.fx) if (f.type === "great") { // a well timed jump
    const k = f.t / 0.9, q = calm ? 0.6 : 1 - (1 - k) * (1 - k); c.globalAlpha = min(1, 2 * (1 - k));
    c.beginPath(); c.arc(X(f.x), Y(f.h), 20 + q * 46, 0, TAU); c.strokeStyle = GOLD; c.lineWidth = 7 * (1 - k); c.stroke();
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; p.star(X(f.x) + cos(a) * (18 + q * 52), Y(f.h) + sin(a) * (18 + q * 52), 9, GOLD, 2.5); }
    c.globalAlpha = 1;
  }
}
export function confetti(c, p, s) {
  for (const b of s.confetti) { c.save(); c.translate(b.x, b.y); c.rotate(b.a); if (b.star) p.star(0, 0, b.r * 1.5, PARTY[b.c], 0); else { c.fillStyle = PARTY[b.c]; c.fillRect(-b.r, -b.r * 0.5, b.r * 2, b.r); } c.restore(); }
}

// Drawn in screen pixels, between the two corner buttons.
// k: how far along, 0 to 1. goal: what waits at the end of the bar.
export function hud(c, p, v, s, k, goal = "flag") {
  const { run } = s;
  c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  const a = 82, b = v.cssW - 82, y = 32;
  p.box(a, y - 7, b - a, 14, 7, "#fff", 3);
  if (k > 0.01) { c.save(); c.beginPath(); c.roundRect(a + 2, y - 5, b - a - 4, 10, 5); c.clip(); c.fillStyle = "#3cb878"; c.fillRect(a, y - 7, (b - a) * k, 14); c.restore(); }
  if (goal === "star") p.star(b, y, 15, GOLD, 2.5);
  else { c.save(); c.translate(b, y + 8); p.line("M0 0 V-26", 4); p.fill("M0 -26 L17 -20 L0 -13Z", RED, 2.5); c.restore(); }
  const hx = a + (b - a) * k;
  p.oval(hx, y, 12, 12, HAIR, 3); p.oval(hx + 2, y + 1.5, 8, 8, SKIN); p.oval(hx, y, 1.5, 2, INK); p.oval(hx + 6, y, 1.5, 2, INK);
  const pulse = 1 + s.pulse * 0.35, cx = v.cssW / 2;
  c.font = "800 26px " + FONT_STACK; c.textAlign = "left"; c.textBaseline = "middle";
  const label = String(run.stars), w = c.measureText(label).width + 50;
  if (!s.glad) { // the win card shows the total
    p.box(cx - w / 2, 54, w, 38, 19, CREAM, 3);
    p.star(cx - w / 2 + 21, 73, 13 * pulse, GOLD, 2.5); c.fillStyle = INK; c.fillText(label, cx - w / 2 + 39, 74.5);
  }
  if (s.count) { // 3 2 1
    const z = s.calm ? 1 : 1.35 - 0.35 * min(1, s.countT * 5), size = min(170, v.cssH * 0.34) * z;
    c.font = "900 " + size + "px " + FONT_STACK; c.textAlign = "center"; c.lineJoin = "round";
    const yy = v.cssH * 0.36 + 20;
    c.lineWidth = size * 0.13; c.strokeStyle = INK; c.strokeText(s.count, cx, yy); c.fillStyle = GOLD; c.fillText(s.count, cx, yy);
  }
}
