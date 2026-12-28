// Game "blend": the running boy. A road runs from a consonant to a vowel. The child drags the
// runner along it with a finger or the mouse (or the arrow keys); on arrival the syllable plays and
// shows big. Not scored: there is no wrong answer, so it makes no review card and no rating.
import { good, finished } from "../feedback.js";
import { h } from "../util.js";
import { speaker, nextButton } from "../ui.js";
import { tr, trText, put } from "../strings.js";

export async function run(ctx, item) {
  const { course, audio, stage } = ctx;
  const syl = course.sylById[item.sid];
  const from = course.unitById[syl.parts[0]];
  const to = course.unitById[syl.parts[1]];

  const msg = h("p", { class: "msg blend-msg", role: "status" }, tr("blend.prompt"));
  const runner = h("button", { class: "runner", type: "button", "aria-label": trText("blend.runner") }, "🏃");
  const trail = h("span", { class: "trail" });
  const road = h("div", { class: "road" }, trail, runner);
  const start = h("span", { class: "stop-sign" }, from.upper);
  const end = h("span", { class: "stop-sign" }, to.upper);
  const big = h("div", { class: "syl-big blend-out" });
  const slot = h("div", { class: "next-slot" });
  stage.replaceChildren(
    h("div", { class: "prompt" }, speaker(() => audio.seq([from.sound, to.sound]))),
    msg,
    h("div", { class: "road-row" }, start, road, end),
    big, slot
  );

  return new Promise((resolve) => {
    let pos = 0; // 0 at the consonant, 1 at the vowel
    let arrived = false;
    let heard = false;
    const draw = () => {
      runner.style.left = pos * 100 + "%";
      trail.style.width = pos * 100 + "%";
    };
    const arrive = () => {
      if (arrived) return;
      arrived = true;
      pos = 1;
      draw();
      big.textContent = syl.text;
      put(msg, "blend.arrived");
      good(runner);
      audio.seq([syl.clip]);
      finished(ctx);
      nextButton(slot).then(() => resolve({ ok: true }));
    };
    const moveTo = (clientX) => {
      const r = road.getBoundingClientRect();
      if (!r.width) return;
      pos = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
      draw();
      if (pos >= 0.97) arrive();
    };
    let dragging = false;
    runner.addEventListener("pointerdown", (e) => {
      if (arrived) return;
      dragging = true;
      try { runner.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
      if (!heard) { heard = true; audio.play(from.sound); }
      e.preventDefault();
    });
    runner.addEventListener("pointermove", (e) => { if (dragging && !arrived) moveTo(e.clientX); });
    const up = () => { dragging = false; };
    runner.addEventListener("pointerup", up);
    runner.addEventListener("pointercancel", up);
    runner.addEventListener("keydown", (e) => {
      if (arrived) return;
      if (e.key === "ArrowRight") { pos = Math.min(1, pos + 0.1); draw(); if (pos >= 0.97) arrive(); e.preventDefault(); }
      if (e.key === "ArrowLeft") { pos = Math.max(0, pos - 0.1); draw(); e.preventDefault(); }
    });
    draw();
    setTimeout(() => { if (!arrived && stage.isConnected) audio.seq([from.sound]); }, 250);
  });
}
