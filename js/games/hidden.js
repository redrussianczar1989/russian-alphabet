// Game "hidden" (younger): a scene built in code (soft shapes, small emoji from the course words) with 5 copies
// of the letter hidden in it: tilted, mixed sizes, some inside the shapes. Look-alike letters the child has
// already met sit in it as decoys. Tap a hidden letter to circle it; the counter shows "3 of 5". Not scored.
// The picture is an SVG written as text and parsed by the page, so it needs no outside file and no inline style.
import { good, bad, finished } from "../feedback.js";
import { h } from "../util.js";
import { nextButton, wobble } from "../ui.js";
import { tr, trText, put } from "../strings.js";
import { learnedIds, pickDecoys, makeHiddenScene, SCENE_W, SCENE_H, HIT } from "./younger-logic.js";

const SHAPE_COLORS = ["#ffd6a5", "#cdb4db", "#bde0fe", "#caffbf", "#ffc8dd", "#fdffb6"];
const INK = ["#3a3f8f", "#7a2e4d", "#1f6f5c", "#8a4b0f", "#5a2d82", "#9b2c2c"];
const N = 5;
const HINT_MS = 15000;

const num = (v) => Math.round(v * 10) / 10;

function shapeMarkup(s) {
  const fill = SHAPE_COLORS[s.color % SHAPE_COLORS.length];
  if (s.kind === "circle") return '<ellipse cx="' + num(s.x) + '" cy="' + num(s.y) + '" rx="' + num(s.w / 2) + '" ry="' + num(s.h / 2) + '" fill="' + fill + '"/>';
  if (s.kind === "rect") return '<rect x="' + num(s.x - s.w / 2) + '" y="' + num(s.y - s.h / 2) + '" width="' + num(s.w) + '" height="' + num(s.h) + '" rx="14" fill="' + fill + '"/>';
  const pts = [[s.x, s.y - s.h / 2], [s.x - s.w / 2, s.y + s.h / 2], [s.x + s.w / 2, s.y + s.h / 2]].map((p) => num(p[0]) + "," + num(p[1])).join(" ");
  return '<polygon points="' + pts + '" fill="' + fill + '"/>';
}

export async function run(ctx, item) {
  const { course, audio, stage, app } = ctx;
  const target = course.unitById[item.uid];
  const learned = learnedIds(ctx.unlockedIds, ctx.unitState, target.id, ctx.free);
  const decoys = pickDecoys(course, learned.filter((id) => id !== target.id), target, 4);
  const emojis = ctx.unlockedIds.flatMap((id) => course.unitById[id].words.map((w) => course.wordById[w].emoji));
  const scene = makeHiddenScene({ targetId: target.id, decoys, emojis });
  const pair = target.upper + " " + target.lower;

  const glyph = (it) => {
    if (it.symbol) return it.symbol;
    const u = course.unitById[it.id];
    return it.upper ? u.upper : u.lower;
  };
  let svg = '<svg class="scene" viewBox="0 0 ' + SCENE_W + " " + SCENE_H + '" role="group" aria-label="' + trText("hidden.item") + '">';
  svg += '<rect width="' + SCENE_W + '" height="' + SCENE_H + '" fill="#e6f4ff"/><rect y="' + SCENE_H * 0.62 + '" width="' + SCENE_W + '" height="' + SCENE_H * 0.38 + '" fill="#e5f5d6"/>';
  for (const s of scene.shapes) svg += shapeMarkup(s);
  for (const e of scene.scenery) svg += '<text x="' + num(e.x) + '" y="' + num(e.y) + '" font-size="' + e.size + '" text-anchor="middle" class="deco" aria-hidden="true">' + e.emoji + "</text>";
  scene.items.forEach((it, i) => {
    svg += '<g transform="translate(' + num(it.x) + " " + num(it.y) + ')"><g class="hid" data-i="' + i + '" tabindex="0" role="button" aria-label="' + trText("hidden.item") + '">'
      + '<g class="wob"><g transform="rotate(' + num(it.rot) + ')"><text text-anchor="middle" dominant-baseline="central" font-weight="700" font-size="' + it.size + '" fill="' + INK[it.color % INK.length] + '">' + glyph(it) + "</text></g></g>"
      + '<circle class="hid-ring" r="' + num(it.size * 0.78) + '"/><circle class="hit" r="' + HIT / 2 + '"/></g></g>';
  });
  svg += "</svg>";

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
      if (hint) clearTimeout(hint);
      hint = setTimeout(() => {
        if (over) return;
        const left = wrap.querySelector('.hid[data-role="target"]:not(.found)');
        if (left) left.classList.add("hint");
      }, HINT_MS);
    };
    const finish = async () => {
      over = true;
      if (hint) clearTimeout(hint);
      put(msg, "hidden.done");
      finished(ctx);
      await nextButton(slot);
      resolve({ ok: true });
    };
    wrap.querySelectorAll(".hid").forEach((g) => {
      const it = scene.items[Number(g.getAttribute("data-i"))];
      g.setAttribute("data-role", it.role);
      const tap = () => {
        if (over || g.classList.contains("found")) return;
        if (it.role === "target") {
          g.classList.remove("hint");
          g.classList.add("found");
          good(g);
          found++;
          showCount();
          if (found >= N) return finish();
          put(msg, "hidden.found", { L: pair });
          audio.play(target.sound);
          armHint();
        } else {
          wobble(g);
          bad(g);
          put(msg, "hidden.no", { L: pair });
          if (it.id) audio.play(course.unitById[it.id].sound);
        }
      };
      g.addEventListener("click", tap);
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(); } });
    });
    armHint();
    setTimeout(() => { if (!over && found === 0) audio.play(target.sound); }, 250);
  });
}
