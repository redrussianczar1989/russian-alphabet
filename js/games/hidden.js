// Find ten letters in an illustrated harbour. Placements follow the drawing's outlines.
import { finished } from "../feedback.js";
import { h } from "../util.js";
import { nextButton } from "../ui.js";
import { tr, trText, put } from "../strings.js";

// Lantern, roof, panes, tower, sail, hull and pier details (centre, angle, size).
const PLACES = [
  [84, 73, 0, 32], [131, 115, 24, 34], [64, 155, -8, 32], [95, 219, 4, 40],
  [46, 276, -12, 32], [290, 158, 12, 42], [249, 222, -18, 34],
  [318, 277, -4, 36], [177, 333, 14, 38], [246, 389, -12, 35],
];
const N = PLACES.length;
const HINT_MS = 15000;

const harbour = `<g stroke="#344764" stroke-width="3" stroke-linejoin="round">
  <rect width="380" height="428" fill="#e7f4ff" stroke="none"/>
  <circle cx="206" cy="71" r="28" fill="#ffdf8e"/>
  <path d="M0 262 Q84 235 166 258 T380 252 V428 H0Z" fill="#bcdde6"/>
  <path d="M0 296 Q62 241 152 281 L153 300 Q68 282 0 321Z" fill="#b9caa6"/>
  <path d="M36 277 L59 121 H109 L134 277Z" fill="#fff5df"/>
  <path d="M55 156 L115 144 L119 170 L51 183Z M46 219 L125 199 L129 224 L42 245Z" fill="#ebb39d"/>
  <path d="M42 120 L84 85 L141 120Z M62 85 V58 H106 V85Z M54 57 L84 31 L113 57Z" fill="#f4ca81"/>
  <path d="M52 89 H117 M60 97 H110 M74 86 V59 M97 86 V59 M75 277 V250 Q84 231 96 250 V277" fill="none"/>
  <path d="M279 98 V264 M276 115 L212 238 L276 225Z" fill="#fff4ce"/>
  <path d="M284 117 Q320 165 341 223 L285 237Z" fill="#f5bcaa"/>
  <path d="M205 260 Q278 274 354 247 L333 281 Q283 299 229 282Z" fill="#f1d4a0"/>
  <path d="M0 337 L270 311 L277 327 L0 355Z M53 349 L72 347 V407 H53Z M231 333 L252 330 V403 H231Z" fill="#d7ba9c"/>
  <path d="M0 314 Q40 301 76 313 M149 292 Q176 280 200 289 M280 315 Q311 304 352 309 M115 379 Q156 362 194 374 M285 395 Q325 380 367 388" fill="none"/>
</g>`;

export async function run(ctx, item) {
  const { course, audio, stage, app } = ctx;
  const target = course.unitById[item.uid];
  const pair = target.upper + " " + target.lower;
  const sound = target.sound || "snd_" + target.id;
  const svg = '<svg class="scene" viewBox="0 0 380 428" role="group">' + harbour
    + PLACES.map(([x, y, angle, size]) => `<g transform="translate(${x} ${y})">
      <g class="hid" data-role="target" tabindex="0" role="button" aria-label="${trText("hidden.item")}">
        <text transform="rotate(${angle})" text-anchor="middle" dominant-baseline="central"
          fill="#344764" font-size="${size}" font-weight="600">${target.upper}</text>
        <circle class="hid-ring" r="23"/><circle class="hit" r="25"/>
      </g></g>`).join("") + "</svg>";
  const msg = h("p", { class: "msg", role: "status" }, tr("hidden.prompt", { L: pair, m: N }));
  const count = h("p", { class: "sub count" });
  const wrap = h("div", { class: "scene-wrap" });
  wrap.innerHTML = svg;
  const slot = h("div", { class: "next-slot" });
  stage.replaceChildren(h("div", { class: "yg yg-hidden" }, msg, count, wrap, slot));

  return new Promise((resolve) => {
    let found = 0;
    let over = false;
    let hint = null;
    const gone = () => { over = true; if (hint) clearTimeout(hint); };
    app.onLeave(gone);
    const showCount = () => put(count, "hidden.count", { n: found, m: N });
    showCount();
    const armHint = () => {
      if (ctx.difficulty === "hard") return;
      if (hint) clearTimeout(hint);
      hint = setTimeout(() => {
        if (over) return;
        const left = wrap.querySelector('.hid[data-role="target"]:not(.found)');
        if (left) left.classList.add("hint");
      }, HINT_MS);
    };
    const finish = async (clip) => {
      over = true;
      if (hint) clearTimeout(hint);
      put(msg, "hidden.done");
      await clip;
      if (!wrap.isConnected) return;
      finished(ctx);
      await nextButton(slot);
      resolve({ ok: true });
    };
    wrap.querySelectorAll(".hid").forEach((g) => {
      const tap = () => {
        if (over || g.classList.contains("found")) return;
        g.classList.remove("hint");
        g.classList.add("found");
        g.setAttribute("aria-disabled", "true");
        found++;
        showCount();
        const clip = audio.play(sound);
        if (found === N) { finish(clip); return; }
        put(msg, "hidden.found", { L: pair });
        armHint();
      };
      g.addEventListener("click", tap);
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(); } });
    });
    armHint();
    setTimeout(() => { if (!over && found === 0) audio.play(sound); }, 250);
  });
}
