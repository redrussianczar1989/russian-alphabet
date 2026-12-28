// Game b: hear the sound, then trace a solid or dotted guide, or write from memory.
// Writing uses signature_pad (vendor/signature_pad). Scoring: score.js scoreTrace on a 48 x 48 grid.
import { finished } from "../feedback.js";
import { say as sayPhrase } from "../phrases.js";
import { h, FONT_STACK } from "../util.js";
import { speaker, bigButton, nextButton } from "../ui.js";
import { scoreTrace, updateStage, ratingFromTries, isCloseTrace } from "../score.js";
import { tr, trText, put } from "../strings.js";

const GRID = 48;

// Font size that makes the letter fill about 62 percent of the box.
function fit(ctx2, ch, size) {
  ctx2.font = "700 100px " + FONT_STACK;
  const m = ctx2.measureText(ch);
  const hh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 100;
  const ww = m.width || 100;
  const px = Math.min(100 * (0.62 * size) / hh, 100 * (0.8 * size) / ww, size * 0.95);
  ctx2.font = "700 " + px + "px " + FONT_STACK;
  const m2 = ctx2.measureText(ch);
  ctx2.textAlign = "center";
  ctx2.textBaseline = "alphabetic";
  return { x: size / 2, y: size / 2 + (m2.actualBoundingBoxAscent - m2.actualBoundingBoxDescent) / 2 };
}

// Canvas pixels to a 0/1 grid by area average of the alpha channel.
function toGrid(canvas, threshold) {
  const w = canvas.width, hgt = canvas.height;
  const data = canvas.getContext("2d").getImageData(0, 0, w, hgt).data;
  const sums = new Float64Array(GRID * GRID);
  const cnt = new Float64Array(GRID * GRID);
  for (let y = 0; y < hgt; y++) {
    const gy = Math.min(GRID - 1, Math.floor((y * GRID) / hgt));
    for (let x = 0; x < w; x++) {
      const gx = Math.min(GRID - 1, Math.floor((x * GRID) / w));
      sums[gy * GRID + gx] += data[(y * w + x) * 4 + 3];
      cnt[gy * GRID + gx]++;
    }
  }
  return Array.from(sums, (s, i) => (s / cnt[i] / 255 >= threshold ? 1 : 0));
}

function modelGrid(ch) {
  const c = document.createElement("canvas");
  c.width = c.height = 240;
  const g = c.getContext("2d", { willReadFrequently: true });
  const p = fit(g, ch, 240);
  g.fillStyle = "#000";
  g.fillText(ch, p.x, p.y);
  return toGrid(c, 0.35);
}

function drawGuide(gctx, ch, size, stage, start) {
  gctx.clearRect(0, 0, size, size);
  const p = fit(gctx, ch, size);
  if (stage === 0) {
    gctx.fillStyle = "rgba(91, 99, 214, 0.22)";
    gctx.fillText(ch, p.x, p.y);
    gctx.lineWidth = 3;
    gctx.strokeStyle = "rgba(91, 99, 214, 0.75)";
    gctx.strokeText(ch, p.x, p.y);
  } else if (stage === 1) {
    gctx.lineWidth = 3;
    gctx.setLineDash([2, 9]);
    gctx.lineCap = "round";
    gctx.strokeStyle = "rgba(91, 99, 214, 0.9)";
    gctx.strokeText(ch, p.x, p.y);
    gctx.setLineDash([]);
  }
  gctx.fillStyle = "#c63d2a";
  gctx.beginPath();
  gctx.arc(start.x, start.y, Math.max(8, size * 0.03), 0, Math.PI * 2);
  gctx.fill();
}

export function traceMode(mode, activity, passedWrite) {
  const allowHardWrite = activity === 5 || activity === "practice" || activity === "challenge";
  return mode === "hard" && !(allowHardWrite && passedWrite) ? "normal" : mode;
}

export async function run(ctx, item) {
  const { course, audio, stage: area } = ctx;
  const u = course.unitById[item.uid];
  const us = ctx.unitState(u.id);
  const upperTurn = ((ctx.card(item.key) || {}).reps || 0) % 2 === 0;
  const ch = upperTurn ? u.upper : u.lower;
  const level = ctx.difficulty === "hard" ? 3 : ctx.difficulty === "easy" ? 0 : Math.min(us.write.stage, 1);

  sayPhrase([ctx.lead, level >= 3 ? "i_memory" : "i_trace"].filter(Boolean)); // lead: her line would be cut off otherwise // Write it: trace, or from memory
  const msg = h("p", { class: "msg" }, tr(level >= 3 ? "trace.unaided" : "trace.finger"));
  const which = h("p", { class: "which" }, h("span", { class: upperTurn ? "pick" : "dim" }, u.upper), " ", h("span", { class: upperTurn ? "dim" : "pick" }, u.lower));
  const wrap = h("div", { class: "pad-wrap" });
  const guide = h("canvas", { class: "guide" });
  const inkc = h("canvas", { class: "ink" });
  wrap.append(guide, inkc);
  const result = h("div", { class: "result" });
  const buttons = h("div", { class: "row" });
  const slot = h("div", { class: "next-slot" });
  area.replaceChildren(h("div", { class: "trace-screen" }, h("div", { class: "prompt" }, speaker(() => audio.play(u.sound || "snd_" + u.id)), which), msg, wrap, buttons, result, slot));

  // The box is sized by CSS (min of width, 440 px and a share of the window height); read it back for the canvases.
  const size = Math.round(wrap.clientWidth) || 240;
  const dpr = window.devicePixelRatio || 1;
  for (const c of [guide, inkc]) {
    c.width = c.height = Math.round(size * dpr);
    c.style.width = c.style.height = size + "px";
    c.getContext("2d").scale(dpr, dpr);
  }
  const mg = modelGrid(ch);
  const first = mg.indexOf(1);
  const row = Math.floor(first / GRID);
  let last = first;
  while ((last + 1) < (row + 1) * GRID && mg[last + 1]) last++;
  const column = ((first % GRID) + (last % GRID)) / 2;
  const start = { x: (column + 0.5) * size / GRID, y: (row + 0.5) * size / GRID };
  if (ctx.difficulty !== "hard") drawGuide(guide.getContext("2d"), ch, size, level, start);
  const pad = new window.SignaturePad(inkc, { minWidth: 7, maxWidth: 13, penColor: "#1f2347", throttle: 8 });

  return new Promise((resolve) => {
    let attempts = 0;
    const clearBtn = bigButton(tr("trace.clear"), () => { pad.clear(); result.replaceChildren(); }, "ghost");
    const doneBtn = bigButton(tr("trace.done"), () => {
      if (pad.isEmpty()) { put(msg, "trace.first"); return; }
      attempts++;
      const sc = scoreTrace(mg, toGrid(inkc, 0.15), GRID, GRID, 1);
      const strokes = pad.toData();
      const firstPoint = strokes[0].points[0];
      const nearDot = Math.hypot(firstPoint.x - start.x, firstPoint.y - start.y) <= size * 0.085;
      let length = 0;
      for (const { points } of strokes) {
        for (let i = 1; i < points.length; i++) {
          length += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
        }
      }
      sc.good = sc.good && (ctx.difficulty === "hard" || nearDot) && sc.coverage >= 0.76 && sc.outside <= 0.22 && length <= size * 5;
      if (!ctx.free) us.write = updateStage(us.write, sc.good); // free play never changes the stored stage
      const snapshot = pad.toDataURL();
      const show = (ok) => {
        result.replaceChildren(
          h("div", { class: "pair" },
            h("figure", {}, h("img", { src: snapshot, alt: trText("trace.yourLetter") }), h("figcaption", {}, tr("trace.you"))),
            h("figure", {}, h("span", { class: "model" }, ch), h("figcaption", {}, tr("trace.model")))
          )
        );
        if (ok) result.prepend(h("strong", { class: "trace-check", "aria-hidden": "true" }, "✓"));
      };
      if (sc.good) {
        put(msg, "trace.nice", { L: ch });
        audio.play(u.sound || "snd_" + u.id);
        show(true);
        buttons.remove();
        finished(ctx);
        nextButton(slot).then(() => resolve({ rating: ratingFromTries(attempts), ok: attempts === 1, stats: sc }));
      } else if (attempts === 1) {
        put(msg, isCloseTrace(sc) ? "trace.close" : "trace.far");
        audio.play(course.ui_clips.again);
        show(false);
        pad.clear();
      } else {
        put(msg, "trace.later");
        audio.play(u.sound || "snd_" + u.id);
        show(false);
        buttons.remove();
        finished(ctx);
        nextButton(slot).then(() => resolve({ rating: "again", ok: false, stats: sc }));
      }
    }, "next");
    buttons.append(clearBtn, doneBtn);
    setTimeout(() => audio.play(u.sound || "snd_" + u.id), 250);
  });
}
