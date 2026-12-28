// The teacher: one drawn character (look T1, side braid) as inline SVG. She never plays sound.
// mountCoach(el, {size, bubble, label}) returns {mood, say, bubble, hush, stop, destroy}.
// No SVG ids are used, so any number of teachers can share a page. Styles: css/coach.css.
const INK = "#1f2347";
const SKIN = "#ffd0a6";
const HAIR = "#8b4a2b";
const CREASE = "#c9785a";
const RED = "#ff6556";
const BLUE = "#4a63d6";
const GOLD = "#ffc93c";
const CREAM = "#fff3d2";
const ST = `stroke="${INK}" stroke-width="5"`;
const THIN = `stroke="${INK}" stroke-width="3.5"`;

const F = (d, fill, extra = "") => `<path d="${d}" fill="${fill}" ${extra}/>`;
const P = (d, fill) => F(d, fill, ST);
const L = (d, w = 5, color = INK) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
const E = (cx, cy, rx, ry, fill, extra = "") => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;

function flower(x, y, petal, k = 1) {
  const r = 4 * k;
  return [[0, -6], [6, -1], [4, 6], [-4, 6], [-6, -1]].map(([a, b]) => E(x + a * k, y + b * k, r, r, petal)).join("") +
    E(x, y, r * 0.8, r * 0.8, GOLD);
}

function eye(x, mirror) {
  return `<g transform="translate(${x} 142)${mirror ? " scale(-1 1)" : ""}"><g class="coach-eye">` +
    F("M-15 3 C-13 -12 8 -17 16 -5 C12 11 -7 15 -15 3Z", "#fff", THIN) +
    `<g class="coach-iris">${E(0, -1, 9, 10.5, "#3f8a68")}${E(0, 0, 5, 6, INK)}${E(3.5, -5, 3.5, 3.5, "#fff")}${E(-3, 5, 1.6, 1.6, "#fff")}</g>` +
    L("M-16 3 C-13 -13 8 -19 17 -6 l6 -5") + "</g></g>";
}
const happyEye = (x) => L(`M${x-14} 147 Q${x} 130 ${x + 14} 147`, 5.5);

function mouths() {
  const dark = "#8f2f3d", tongue = "#ff8fa3", line = `stroke="${INK}" stroke-width="4.5"`;
  return '<g transform="translate(220 185) scale(.84) translate(-220 -196)">' +
    `<g class="coach-m coach-m0">${L("M202 189 Q220 206 238 189", 5.5)}</g>` +
    `<g class="coach-m coach-m1">${F("M207 190 Q220 186 233 190 Q232 205 220 205 Q208 205 207 190Z", dark, line)}${E(220, 200, 7, 3.5, tongue)}</g>` +
    `<g class="coach-m coach-m2">${F("M198 186 Q220 192 242 186 Q242 216 220 216 Q198 216 198 186Z", dark, line)}${E(220, 208, 12, 6, tongue)}</g>` +
    `<g class="coach-m coach-m3">${E(220, 197, 10, 12, dark, line)}${E(220, 203, 6, 3, tongue)}</g>` +
    `<g class="coach-m coach-m4">${F("M200 188 Q220 185 240 188 Q235 205 220 205 Q205 205 200 188Z", dark, line)}${F("M205 190 Q220 188 235 190 L233 194 Q220 197 207 194Z", "#fff")}</g>` +
    `<g class="coach-m coach-m5">${L("M208 195 Q220 200 232 191", 5.5)}</g></g>`;
}

const headScale = (body) => `<g transform="translate(220 214) scale(1.08) translate(-220 -202)">${body}</g>`;
const BACK = headScale(P("M158 132 C152 78 188 50 224 50 C268 50 296 86 288 144 C286 172 298 190 284 206 C270 218 254 206 258 186 L184 186 C180 200 164 204 158 192 C150 176 160 158 158 132Z", HAIR));
const BODY = P("M190 374 L250 374 L276 474 L164 474Z", "#2f4a8c") + L("M204 392 L194 472 M236 392 L246 472 M220 392 L220 472", 3.5, "#1f3266") +
  P("M212 246 C192 250 170 258 167 280 C162 306 176 336 190 376 L250 376 C264 336 278 306 273 280 C270 258 248 250 228 246Z", RED) +
  F("M208 248 L232 248 L228 372 L212 372Z", CREAM) + L("M208 250 L212 372 M232 250 L228 372", 4) +
  flower(220, 290, BLUE, 0.8) + flower(220, 322, BLUE, 0.8) + flower(220, 354, BLUE, 0.8) +
  P("M188 368 L252 368 L251 384 L189 384Z", GOLD) + E(220, 376, 8, 8, CREAM, THIN);
const NECK = P("M209 190 L209 250 Q220 264 231 250 L231 190Z", SKIN) +
  P("M209 244 Q194 250 196 270 Q212 270 220 258Z", "#fff") + P("M231 244 Q246 250 244 270 Q228 270 220 258Z", "#fff");
const HEAD = headScale(E(166, 148, 10, 14, SKIN, ST) + E(274, 148, 10, 14, SKIN, ST) +
  E(165, 164, 4, 4, GOLD, `stroke="${INK}" stroke-width="2.5"`) + E(275, 164, 4, 4, GOLD, `stroke="${INK}" stroke-width="2.5"`) +
  P("M166 130 C166 90 190 72 220 72 C250 72 274 90 274 130 C274 162 262 186 243 203 Q232 213 220 214 Q208 213 197 203 C178 186 166 162 166 130Z", SKIN) +
  E(184, 170, 11, 7, "#ff8f8f", 'opacity=".7"') + E(256, 170, 11, 7, "#ff8f8f", 'opacity=".7"') +
  L("M219 156 q1 9 -2 12 q4 4 9 0", 3.5, "#b8684a") +
  `<g class="coach-eyes">${eye(196, true)}${eye(244, false)}</g><g class="coach-happy">${happyEye(196)}${happyEye(244)}</g>` +
  `<g class="coach-brows">${L("M181 119 Q194 108 210 115", 4.5, "#6b3620")}${L("M230 115 Q246 108 259 119", 4.5, "#6b3620")}</g>` +
  mouths() +
  P("M164 140 C156 86 186 58 224 58 C264 58 288 88 278 140 C262 128 254 112 250 94 C232 118 202 134 170 134 C168 137 166 139 164 140Z", HAIR) +
  L("M184 92 Q206 72 236 74 M262 92 Q274 104 276 122", 3.5, "#b8714a") +
  L("M170 92 Q214 46 272 90", 14) + L("M170 92 Q214 46 272 90", 7, BLUE) + flower(248, 68, "#fff", 1.1));
const BRAID = P("M166 184 C186 186 198 204 187 220 C200 232 198 250 188 256 C201 268 199 286 190 292 C201 304 199 318 192 326 L178 328 C168 320 166 306 176 294 C164 286 162 270 174 258 C159 250 158 232 172 222 C159 210 156 194 166 184Z", HAIR) +
  L("M172 222 Q180 238 187 220 M174 258 Q182 274 188 256 M176 294 Q184 310 190 292 M180 236 v8 M182 272 v8", 4) +
  P("M178 334 C170 352 176 366 188 369 C198 359 200 345 192 334Z", HAIR) +
  P("M185 328 C164 314 160 348 182 340 L188 340 C210 348 208 314 185 328Z", BLUE) + E(185, 332, 6, 7, BLUE, THIN);

// ---------- hands: drawn from the wrist (0 0) towards +x, thumb on the upper side ----------
// tubes = fingers and thumb [path, width]; palm = closed shape. All outlines go down first and all
// skin on top, so the parts join into one clean hand. front = parts drawn over the finished hand.
const HANDS = {
  open: {
    tubes: [["M8 -5 L21 -27", 12], ["M22 -10 L44 -20", 10.5], ["M24 -4 L51 -7", 10.5], ["M24 4 L50 7", 10.5], ["M20 10 L42 20", 10]],
    palm: "M-4 -12 C6 -17 24 -18 28 -6 C31 6 26 17 12 17 C4 16 0 14 -4 12Z",
  },
  soft: {
    tubes: [["M8 -6 Q18 -19 29 -19", 11]],
    palm: "M-4 -12 C10 -16 26 -14 36 -10 C47 -5 47 8 37 12 C26 16 8 16 -4 12Z",
    front: L("M41 -3 L29 -3 M40 5 L29 5", 3, CREASE),
  },
  cup: {
    tubes: [["M8 -5 L22 -22", 12]],
    palm: "M-4 -12 C8 -17 30 -18 46 -13 C56 -8 55 4 45 8 C30 14 10 17 -4 12Z",
    front: L("M50 -5 L34 -5 M49 2 L34 3", 3, CREASE),
  },
  point: {
    tubes: [["M14 -8 L52 -11", 12]],
    palm: "M-4 -12 C8 -17 24 -18 30 -9 C38 -6 38 2 34 4 C36 11 30 16 24 15 C16 19 4 16 -4 12Z",
    front: L("M35 -1 L25 -1 M33 7 L25 7", 3, CREASE) + L("M4 -3 Q12 7 22 1", 15) + L("M4 -3 Q12 7 22 1", 9, SKIN) + L("M0 -5 L6 -2", 9, SKIN),
  },
};
function hand(shape) {
  const { tubes, palm, front = "" } = HANDS[shape];
  return tubes.map(([d, w]) => L(d, w + 9)).join("") + F(palm, INK, `stroke="${INK}" stroke-width="9"`) +
    tubes.map(([d, w]) => L(d, w, SKIN)).join("") + F(palm, SKIN) + front;
}

// ---------- arms: [elbow x, elbow y, wrist x, wrist y, hand angle, hand, flipped] ----------
const SHOULDER = { l: [177, 272], r: [263, 272] };
const ARM = 30;
const REST_L = [140, 318, 142, 354, 86, "soft", false];
const REST_R = [300, 318, 298, 354, 94, "soft", true];
const POSES = {
  rest: { l: REST_L, r: REST_R },
  hello: { l: REST_L, r: [312, 322, 324, 258, -76, "open", false] },
  point: { l: REST_L, r: [310, 324, 326, 272, -48, "point", false] },
  listen: { l: REST_L, r: [332, 268, 324, 198, -106, "cup", false] },
  cheer: { l: [132, 250, 114, 176, -104, "open", true], r: [308, 250, 326, 176, -76, "open", false] },
  think: { l: REST_L, r: [320, 326, 287, 257, -112, "point", false] },
};
const REST_MOUTH = { cheer: 2, think: 5 };

function arm(side, [ex, ey, wx, wy, angle, shape, flip]) {
  const [sx, sy] = SHOULDER[side];
  const cx = 2 * ex - (sx + wx) / 2, cy = 2 * ey - (sy + wy) / 2;
  const n = (v) => v.toFixed(1);
  const path = `M${sx} ${sy} Q${n(cx)} ${n(cy)} ${n(wx)} ${n(wy)}`;
  const len = Math.hypot(wx - cx, wy - cy) || 1, ux = (wx - cx) / len, uy = (wy - cy) / len;
  const at = (k) => n(wx + ux * k) + " " + n(wy + uy * k); // a point k units past the wrist
  const cuff = `M${at(-13)} L${at(0)}`;
  const flat = (d, w, color) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="butt"/>`;
  const cuffEnd = `M${at(-17)} L${at(4)}`;
  return L(path, ARM + 10) + L(path, ARM, RED) + L(side === "l" ? "M190 275 L184 274" : "M250 275 L256 274", 28, RED) + // the last one opens the seam at the shoulder
    `<g transform="translate(${at(3)}) rotate(${n(angle)}) scale(1.12 ${flip ? "-1.12" : "1.12"})"><g class="coach-hand-${side}">${hand(shape)}</g></g>` +
    flat(cuffEnd, ARM + 11, INK) + flat(cuff, ARM + 1, CREAM);
}

const DRAWING = '<svg viewBox="58 28 324 388" focusable="false" stroke-linecap="round" stroke-linejoin="round">' +
  '<g class="coach-jump"><g class="coach-breath">' +
  `<g class="coach-tilt"><g class="coach-sway">${BACK}</g></g>${BODY}${NECK}` +
  `<g class="coach-tilt"><g class="coach-sway">${HEAD}</g></g><g class="coach-arms"></g>${BRAID}</g></g></svg>`;

export function mountCoach(el, { size = 140, bubble = true, label = "" } = {}) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.createElement("div");
  root.className = "coach";
  root.innerHTML = DRAWING;
  const svg = root.firstChild;
  svg.style.width = size + "px";
  if (label) { svg.setAttribute("role", "img"); svg.setAttribute("aria-label", label); }
  else svg.setAttribute("aria-hidden", "true");
  let box = null;
  if (bubble) {
    box = document.createElement("div");
    box.className = "coach-bubble";
    box.hidden = true;
    root.prepend(box);
  }
  el.append(root);

  const arms = svg.querySelector(".coach-arms");
  let now = null, raf = 0, flap = 0, end = 0, gone = false;
  const mouth = (n) => root.setAttribute("data-mouth", n);

  function draw(pose) {
    now = pose;
    arms.innerHTML = arm("l", pose.l) + arm("r", pose.r);
  }
  function mood(name) {
    if (gone) return;
    const m = Object.hasOwn(POSES, name) ? name : "rest";
    const goal = POSES[m], from = now;
    root.setAttribute("data-mood", m);
    if (!end) mouth(REST_MOUTH[m] || 0);
    cancelAnimationFrame(raf);
    if (!from || still.matches || document.hidden) { draw(goal); return; }
    const start = performance.now();
    const step = (t) => {
      const k = Math.min(1, Math.max(0, (t - start) / 320)), e = 1 - (1 - k) ** 3;
      const mix = (s) => goal[s].map((v, i) => (i < 5 ? from[s][i] + (v - from[s][i]) * e : v));
      draw(k < 1 ? { l: mix("l"), r: mix("r") } : goal);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  function stop() { // mouth at rest, the bubble stays
    clearInterval(flap);
    clearTimeout(end);
    flap = end = 0;
    root.classList.remove("coach-talking");
    mouth(REST_MOUTH[root.getAttribute("data-mood")] || 0);
  }
  function showBubble(content) { // text or a DOM node; nothing hides it
    if (gone || !box) return;
    box.replaceChildren(...(content ? [content] : []));
    box.hidden = !content;
  }
  function say(content, { ms } = {}) { // without ms the time is guessed from the length of the text
    if (gone) return;
    stop();
    showBubble(content);
    const text = typeof content === "string" ? content : content?.textContent || "";
    const time = ms ?? Math.max(900, text.length * 70);
    if (!(time > 0)) return;
    root.classList.add("coach-talking");
    let last = 1;
    mouth(1);
    if (!still.matches) {
      flap = setInterval(() => {
        last = (last + 1 + Math.floor(Math.random() * 4)) % 5; // 0 to 4, never the same twice
        mouth(last);
      }, 125);
    }
    end = setTimeout(stop, time);
  }
  function hush() { stop(); showBubble(null); }
  function destroy() {
    stop();
    cancelAnimationFrame(raf);
    gone = true;
    root.remove();
  }
  mood("rest");
  return { mood, say, bubble: showBubble, hush, stop, destroy };
}

// Markup use, for the picture check page: <span data-coach="hello" data-size="96" data-mouth="2" data-say="..." data-ms="...">
for (const el of globalThis.document?.querySelectorAll?.("[data-coach]") || []) {
  const { coach, size, mouth, say, ms } = el.dataset;
  const c = mountCoach(el, { size: Number(size) || 140 });
  c.mood(coach);
  if (say) c.say(say, { ms: Number(ms) || undefined });
  if (mouth) el.querySelector(".coach").setAttribute("data-mouth", mouth);
}
