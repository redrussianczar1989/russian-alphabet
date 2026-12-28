/* Art for the three worlds: pure functions that return SVG strings. No DOM, no ids, no outside file.
   Scenery (banner, preview, week, reward) is for the map, the world opening and the reward only, never a game or lesson. */

const INK = "#1f2347";
const S = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;

export const LEVELS = [
  { ru: "Знакомство", en: "Meet" },
  { ru: "Слова", en: "Words" },
  { ru: "Читай", en: "Read" },
  { ru: "Собери", en: "Build" },
  { ru: "Мастер", en: "Master" }
];

const world = (id) => (id === "river" || id === "space" ? id : "train");

const svg = (box, body, cls, fit) =>
  `<svg class="${cls}" viewBox="${box}"${fit ? ` preserveAspectRatio="${fit}"` : ""} aria-hidden="true" focusable="false">${body}</svg>`;
const path = (d, fill, extra = S) => `<path d="${d}" fill="${fill}" ${extra}/>`;
const dot = (x, y, r, fill, extra = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const rect = (x, y, w, h, r, fill, extra = S) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const move = (x, y, s, body) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;

/* scenery, ported from the approved looks */
const cloud = (x, y, s) => move(x, y, s, path("M0 24 Q-2 10 14 12 Q18 -4 36 2 Q54 -4 56 14 Q74 12 70 26 Q68 32 58 32 H10 Q0 32 0 24Z", "#fff", ""));
const pine = (x, y, s) => move(x, y, s, rect(-3, 14, 6, 12, 1, "#8b5a36") + path("M0 -24 L13 -4 H7 L17 16 H-17 L-7 -4 H-13Z", "#3f8f6b"));

function birch(x, y, s) {
  const leaves = [[0, -56, 15, 20, "#9fd27f"], [-14, -38, 12, 19, "#7fbf74"], [14, -36, 12, 20, "#7fbf74"], [-6, -26, 9, 17, "#b7dd86"], [7, -48, 9, 15, "#b7dd86"]]
    .map(([cx, cy, rx, ry, fill]) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${S}/>`).join("");
  return move(x, y, s, path("M-5 34 L-3 -40 H3 L5 34Z", "#fff") + path("M-4 -6 h5 M0 6 h4 M-4 17 h5 M0 26 h4", "none") + leaves);
}

const house = (x, y, s, wall, roof) => move(x, y, s,
  rect(-18, -12, 36, 26, 2, wall) + path("M-24 -10 L0 -30 L24 -10Z", roof) + rect(-11, -5, 10, 9, 1, "#bfe3ff") +
  rect(5, -1, 8, 15, 1, "#8b5a36") + path("M-6 -5 v9 M-11 -1 h10", "none"));

function star(x, y, r, fill, extra = "") {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const k = i % 2 ? r * 0.48 : r;
    d += (i ? "L" : "M") + (x + Math.cos(a) * k).toFixed(1) + " " + (y + Math.sin(a) * k).toFixed(1);
  }
  return path(d + "Z", fill, extra);
}

function planet(x, y, r, fill, spot, ring) {
  const turn = `transform="rotate(-18 ${x} ${y})"`;
  const band = `stroke="${ring}" stroke-width="${(r * 0.18).toFixed(1)}" stroke-linecap="round" ${turn}`;
  const back = ring ? `<ellipse cx="${x}" cy="${y}" rx="${r * 1.6}" ry="${r * 0.42}" fill="none" ${band}/>` : "";
  const left = x - r * 1.6;
  const front = ring ? path(`M${left} ${y} a${r * 1.6} ${r * 0.42} 0 0 0 ${r * 3.2} 0`, "none", band) : "";
  return back + dot(x, y, r, fill) + dot(x - r * 0.35, y - r * 0.3, r * 0.2, spot) + dot(x + r * 0.35, y + r * 0.25, r * 0.28, spot) +
    dot(x + r * 0.2, y - r * 0.5, r * 0.11, spot) + front;
}

/* a small engine or wagon, origin at the left end of the rail */
function loco(x, y, s) {
  return move(x, y, s, rect(0, 8, 36, 20, 4, "#c2362b") + rect(20, -6, 18, 24, 3, "#c2362b") + rect(24, -1, 10, 9, 1, "#bfe3ff") +
    rect(5, -2, 9, 12, 1, INK) + dot(9, 30, 7, "#454b7a", S) + dot(29, 30, 7, "#454b7a", S) + dot(8, -10, 5, "#fff") + dot(2, -19, 7, "#fff"));
}
const car = (x, y, s, fill) => move(x, y, s, rect(0, 4, 36, 22, 4, fill) + rect(6, 9, 9, 8, 1, "#bfe3ff") + rect(21, 9, 9, 8, 1, "#bfe3ff") +
  dot(9, 30, 7, "#454b7a", S) + dot(27, 30, 7, "#454b7a", S));
const sailboat = (x, y, s) => move(x, y, s, path("M0 16 H48 Q43 33 32 33 H14 Q5 31 0 16Z", "#c65a3a") + path("M24 16 V-18", "none") +
  path("M27 -16 Q48 -4 44 12 L27 12Z", "#fff") + path("M21 -12 L6 10 H21Z", "#ffd766"));
const rocket = (x, y, s, turn) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">` +
  path("M0 -24 Q16 -8 12 18 H-12 Q-16 -8 0 -24Z", "#fff") + dot(0, -5, 6, "#8fd3ee", S) +
  path("M-12 6 L-22 24 L-11 18Z M12 6 L22 24 L11 18Z", "#ff6556") + path("M-7 20 Q0 40 7 20Z", "#ffc93c") + "</g>";

const sky = (w, h, fill) => rect(0, 0, w, h, 0, fill, "");
function stars(w, h, n) {
  let s = "";
  for (let i = 0; i < n; i++) s += dot((i * 137 + 23) % w, (i * 89 + 41) % h, i % 7 === 0 ? 2.4 : 1.3, "#e9ebff");
  return s;
}

/* ---------- wide scene, 800 x 220 ---------- */
const BANNER = {
  train: () => sky(800, 220, "#dff1ff") + dot(540, 46, 26, "#ffd766") + cloud(200, 26, 1) + cloud(430, 44, 0.7) +
    path("M0 130 Q120 60 260 120 Q390 50 520 115 Q660 65 800 110 V220 H0Z", "#c3e3cd", "") +
    path("M0 165 Q200 125 400 165 Q600 195 800 150 V220 H0Z", "#8cc39d", "") +
    pine(230, 140, 1.1) + pine(270, 152, 0.8) + pine(720, 132, 1) + pine(70, 146, 0.9) + house(570, 150, 1.2, "#fff3d2", "#c2362b") +
    path("M0 196 H800", "none", `stroke="#8b5a36" stroke-width="12" stroke-dasharray="6 10"`) + path("M0 192 H800 M0 201 H800", "none") +
    car(300, 159, 1, "#1b5a9e") + car(344, 159, 1, "#ffc93c") + car(388, 159, 1, "#3f8f6b") + loco(436, 159, 1),
  river: () => sky(800, 220, "#dcf2fa") + dot(260, 44, 22, "#ffd766") + cloud(500, 24, 0.9) + cloud(330, 40, 0.6) +
    path("M0 110 Q60 74 130 104 Q220 60 310 100 Q430 66 520 100 Q660 60 800 96 V220 H0Z", "#a9d3c6", "") +
    path("M0 130 Q200 100 400 134 Q600 110 800 128 V220 H0Z", "#cbe5b9", "") +
    path("M0 160 Q200 140 400 162 Q600 182 800 152 V220 H0Z", "#4fb0d8", "") +
    path("M80 184 h40 M220 200 h50 M500 190 h44 M690 200 h36", "none", `stroke="#8fd3ee" stroke-width="5" stroke-linecap="round"`) +
    birch(230, 124, 1) + birch(265, 132, 0.7) + birch(735, 120, 0.95) + house(520, 126, 1, "#ffd9a8", "#3f74c9") + house(570, 130, 0.85, "#fff3d2", "#c65a3a") +
    sailboat(370, 154, 1.3),
  space: () => sky(800, 220, "#1b1f4a") + stars(800, 220, 60) +
    path("M-10 170 Q180 80 390 140 T810 110 V150 Q600 210 390 180 T-10 215Z", "#2b3069", "") +
    star(330, 40, 9, "#ffc93c") + star(480, 180, 8, "#ffc93c") + star(720, 36, 6, "#ffc93c") +
    planet(250, 100, 36, "#ff8f7a", "#e86f5c", "#ffd766") + planet(560, 110, 42, "#8f86e8", "#776ccc", "#7fd8d0") +
    planet(130, 176, 20, "#7fd8d0", "#5fbab2") + rocket(400, 100, 1.5, 62)
};

export function worldBanner(id) {
  return svg("0 0 800 220", BANNER[world(id)](), "world-banner-art", "xMidYMid slice");
}

/* ---------- small scene, 240 x 120 (shaded behind a lock by CSS) ---------- */
const PREVIEW = {
  train: () => sky(240, 120, "#dff1ff") + dot(202, 26, 14, "#ffd766") + cloud(20, 14, 0.6) +
    path("M0 74 Q60 36 120 70 Q180 40 240 66 V120 H0Z", "#c3e3cd", "") + path("M0 92 Q120 72 240 90 V120 H0Z", "#8cc39d", "") +
    pine(30, 78, 0.8) + pine(212, 76, 0.7) + path("M0 108 H240", "none") + car(74, 75, 1, "#1b5a9e") + loco(120, 75, 1),
  river: () => sky(240, 120, "#dcf2fa") + dot(46, 26, 13, "#ffd766") + cloud(140, 12, 0.6) +
    path("M0 66 Q60 38 120 62 Q180 40 240 58 V120 H0Z", "#cbe5b9", "") + path("M0 84 Q120 70 240 86 V120 H0Z", "#4fb0d8", "") +
    birch(28, 66, 0.6) + house(196, 68, 0.8, "#fff3d2", "#c65a3a") + sailboat(92, 72, 1),
  space: () => sky(240, 120, "#1b1f4a") + stars(240, 120, 22) + planet(52, 62, 22, "#ff8f7a", "#e86f5c", "#ffd766") +
    planet(196, 40, 16, "#8f86e8", "#776ccc") + star(196, 96, 6, "#ffc93c") + rocket(128, 60, 1, 45)
};

export function worldPreview(id) {
  return svg("0 0 240 120", PREVIEW[world(id)](), "world-preview-art", "xMidYMid slice");
}

/* ---------- the shape behind a letter. The centre stays light; the app draws the letter as text. ---------- */
const TONE = {
  train: { done: "#3f8f6b", current: "#c2362b", open: "#1b5a9e", locked: "#c9cbdc" },
  river: { done: "#3f8f6b", current: "#c65a3a", open: "#0d6673", locked: "#c9cbdc" },
  space: { done: "#3f8f6b", current: "#ff8f7a", open: "#8f86e8", locked: "#c9cbdc" }
};
const LIGHT = { done: "#eafaf1", current: "#fff3d2", open: "#ffffff", locked: "#f3f3f8" };

export function nodeArt(id, state) {
  const w = world(id);
  const st = Object.hasOwn(LIGHT, state) ? state : "open";
  const tone = TONE[w][st];
  const light = LIGHT[st];
  const line = st === "locked" ? `stroke="#5b6091" stroke-width="2.5" stroke-dasharray="6 4" stroke-linejoin="round"` : S;
  let body;
  if (w === "train") {
    body = rect(2, 6, 72, 54, 13, tone, line) + rect(11, 13, 54, 42, 9, light, "") +
      dot(19, 62, 8, "#454b7a", S) + dot(57, 62, 8, "#454b7a", S) + dot(19, 62, 2.5, "#fff") + dot(57, 62, 2.5, "#fff");
  } else if (w === "river") {
    body = path("M38 -2 V8", "none") + path("M38 -2 L50 2 L38 6Z", "#ffd766", line) +
      rect(10, 7, 56, 49, 14, light, `stroke="${tone}" stroke-width="5"`) +
      path("M-2 52 H12 Q38 60 64 52 H78 Q72 70 56 70 H20 Q4 70 -2 52Z", tone, line);
  } else {
    body = (st === "current" ? `<ellipse cx="38" cy="36" rx="43" ry="13" fill="none" stroke="#c98a00" stroke-width="3" transform="rotate(-16 38 36)"/>` : "") +
      dot(38, 34, 33, tone, line) + dot(38, 34, 25, light) + dot(12, 20, 3.5, light) + dot(61, 57, 4, light);
  }
  let mark = "";
  if (st === "done") mark = dot(68, 8, 10, "#fff", S) + path("M63 8 l4 4 l7 -8", "none");
  if (st === "locked") mark = path("M64 10 V6 a5 5 0 0 1 10 0 V10", "none") + rect(61, 9, 16, 13, 3, "#ffc93c");
  if (st === "current") mark = star(68, 9, 11, "#ffc93c", `stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"`);
  return svg("-6 -4 88 76", body + mark, `node-art ${w} ${st}`);
}

/* ---------- a week marker, 96 x 72: station, village, planet ---------- */
const WEEK = {
  train: () => rect(4, 62, 88, 7, 2, "#c9a77a") + house(48, 46, 1.15, "#fff3d2", "#c2362b") + path("M48 12 V2", "none") + path("M48 2 L62 6 L48 10Z", "#1b5a9e"),
  river: () => path("M2 62 Q24 56 48 62 T94 62 V71 H2Z", "#4fb0d8", "") + house(28, 48, 0.9, "#ffd9a8", "#3f74c9") + house(66, 46, 1.05, "#fff3d2", "#c65a3a"),
  space: () => rect(2, 2, 92, 68, 16, "#1b1f4a", "") + stars(92, 68, 9) + planet(48, 36, 22, "#8f86e8", "#776ccc", "#7fd8d0")
};

export function weekArt(id) {
  return svg("0 0 96 72", WEEK[world(id)](), "week-art");
}

/* ---------- reward scene, 800 x 420. The middle (x 200 to 600, y 60 to 330) stays empty for the stars. ---------- */
const REWARD = {
  train: () => sky(800, 420, "#dff1ff") + cloud(40, 40, 1.4) + cloud(640, 70, 1.1) + dot(720, 46, 28, "#ffd766") +
    path("M0 300 Q120 220 230 330 Q400 390 570 330 Q680 220 800 290 V420 H0Z", "#c3e3cd", "") +
    path("M0 370 Q400 335 800 370 V420 H0Z", "#8cc39d", "") +
    pine(60, 290, 2) + pine(128, 322, 1.3) + pine(742, 286, 1.8) + house(660, 322, 1.7, "#fff3d2", "#c2362b") +
    path("M0 402 H800", "none") + car(254, 364, 1.1, "#1b5a9e") + car(304, 364, 1.1, "#ffc93c") + car(354, 364, 1.1, "#3f8f6b") + loco(412, 364, 1.1),
  river: () => sky(800, 420, "#dcf2fa") + cloud(60, 50, 1.3) + cloud(630, 40, 1.1) + dot(90, 130, 26, "#ffd766") +
    path("M0 260 Q100 200 200 300 Q400 380 600 300 Q700 200 800 250 V420 H0Z", "#cbe5b9", "") +
    path("M0 352 Q200 332 400 356 Q600 378 800 346 V420 H0Z", "#4fb0d8", "") +
    birch(62, 318, 1.6) + birch(130, 336, 1.1) + birch(752, 310, 1.5) + house(660, 320, 1.5, "#ffd9a8", "#3f74c9") + sailboat(368, 360, 1.4),
  space: () => sky(800, 420, "#1b1f4a") + stars(800, 70, 24) + planet(96, 110, 46, "#ff8f7a", "#e86f5c", "#ffd766") +
    planet(704, 290, 54, "#8f86e8", "#776ccc", "#7fd8d0") + planet(110, 340, 30, "#7fd8d0", "#5fbab2") +
    path("M0 390 Q400 340 800 390 V420 H0Z", "#2b3069", "") + rocket(696, 100, 2.2, 30) +
    star(180, 210, 10, "#ffc93c") + star(636, 180, 8, "#ffc93c") + star(400, 385, 9, "#ffc93c")
};

export function rewardScene(id) {
  return svg("0 0 800 420", REWARD[world(id)](), "reward-scene-art", "xMidYMid meet");
}

/* ---------- level pictures, 1 to 5, in the order of LEVELS ---------- */
const ICONS = [
  ["#8fc7ff", () => path("M3 16 Q16 3 29 16 Q16 29 3 16Z", "#fff") + dot(16, 16, 6, INK) + dot(18, 14, 2, "#fff")],
  ["#ffb27d", () => rect(4, 6, 24, 20, 4, "#fff") + dot(11, 13, 3, "#ffb82e") + path("M6 24 L14 17 L18 21 L22 15 L27 24Z", "#38a476", "")],
  ["#c5a8ff", () => path("M16 9 Q10 4 3 7 V25 Q10 22 16 27 Q22 22 29 25 V7 Q22 4 16 9Z", "#fff") + path("M16 9 V27 M7 12 l5 1 M7 17 l5 1 M20 13 l5 -1 M20 18 l5 -1", "none")],
  ["#7ed3c1", () => rect(3, 16, 12, 12, 2, "#fff") + rect(17, 16, 12, 12, 2, "#ffc93c") + rect(10, 3, 12, 12, 2, "#ff8a7a")],
  ["#ffc93c", () => path("M16 3 L20 12 L29 13 L22 19 L24 29 L16 24 L8 29 L10 19 L3 13 L12 12Z", "#fff")]
];

export function levelIcon(n) {
  const i = Math.min(ICONS.length, Math.max(1, Math.round(n) || 1)) - 1;
  const [back, draw] = ICONS[i];
  return svg("-6 -6 44 44", dot(16, 16, 21, back) + draw(), "level-icon l" + (i + 1));
}
