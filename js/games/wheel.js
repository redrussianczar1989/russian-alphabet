// Game "wheel" (younger): a wheel with a picture on each slice, one slice per word of the letter.
// The Spin button turns it; the slice under the window at the top shows its picture and word and says
// it. Done when the child has heard every word once. Not scored.
import { finished } from "../feedback.js";
import { h, markedWord } from "../util.js";
import { wordPic, bigButton, nextButton, enLine } from "../ui.js";
import { tr, trText, put } from "../strings.js";
import { pickUnheard, spinTo } from "./younger-logic.js";

// Five slice colours, so the slices of a wheel of up to five words never share a colour with a neighbour.
const COLORS = ["#ffe08a", "#bfe3ff", "#ffc2b8", "#c9f0c4", "#e3d0ff"];
const SPIN_MS = 950;

const calm = () => !!(typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion:reduce)").matches);

export async function run(ctx, item) {
  const { course, audio, stage, app } = ctx;
  const target = course.unitById[item.uid];
  const words = target.words.map((id) => course.wordById[id]).slice(0, 5);
  const n = words.length;
  const step = 360 / n;
  const pair = target.upper + " " + target.lower;

  const msg = h("p", { class: "msg", role: "status" }, tr("wheel.prompt"));
  const stops = words.map((w, i) => COLORS[i % COLORS.length] + " " + i * step + "deg " + (i + 1) * step + "deg");
  const grad = "conic-gradient(" + ["from " + -step / 2 + "deg", ...stops].join(",") + ")";
  const disc = h("div", { class: "wheel" },
    words.map((w, i) => {
      const slice = h("span", { class: "slice" }, wordPic(w));
      slice.style.transform = "rotate(" + i * step + "deg)";
      return slice;
    }));
  disc.style.background = grad;
  const box = h("div", { class: "wheel-box" }, h("span", { class: "wheel-pointer", "aria-hidden": "true" }, "▼"), disc, h("span", { class: "wheel-window", "aria-hidden": "true" }));
  const showEmoji = h("span", { class: "emoji" }, "");
  const showWord = h("span", { class: "wordline" }, "");
  const info = h("button", { class: "wheel-info", type: "button", disabled: true, "aria-label": trText("wheel.window") }, showEmoji, showWord);
  const count = h("p", { class: "sub count" });
  const slot = h("div", { class: "next-slot" });
  let doSpin = () => {};
  const spinBtn = bigButton(tr("wheel.spin"), () => doSpin(), "next spin");
  stage.replaceChildren(h("div", { class: "yg yg-wheel" }, msg, h("div", { class: "wheel-row" }, box, h("div", { class: "wheel-side" }, info, spinBtn, count)), slot));

  return new Promise((resolve) => {
    const heard = new Set();
    let rot = 0;
    let at = -1;
    let busy = false;
    let gone = false;
    let timer = null;
    app.onLeave(() => { gone = true; if (timer) clearTimeout(timer); });
    const showCount = () => put(count, "wheel.count", { n: heard.size, m: n });
    showCount();
    info.addEventListener("click", () => { if (at >= 0) audio.play(words[at].clip); });

    const settle = async () => {
      if (gone) return;
      busy = false;
      const w = words[at];
      showEmoji.replaceChildren(wordPic(w));
      showWord.replaceChildren(...markedWord(w.text, target, "span", "first"), enLine(w));
      info.disabled = false;
      heard.add(at);
      showCount();
      if (heard.size >= n) {
        spinBtn.remove();
        put(msg, "wheel.done", { L: pair });
        audio.play(w.clip);
        finished(ctx);
        await nextButton(slot);
        resolve({ ok: true });
      } else {
        spinBtn.disabled = false;
        audio.play(w.clip);
      }
    };
    doSpin = () => {
      if (busy || gone) return;
      const i = pickUnheard(heard, n);
      if (i < 0) return;
      busy = true;
      spinBtn.disabled = true;
      at = i;
      rot = spinTo(rot, i, n, 2);
      const quick = calm();
      disc.style.transition = quick ? "none" : "transform " + SPIN_MS + "ms cubic-bezier(0.17, 0.67, 0.2, 1)";
      disc.style.transform = "rotate(" + rot + "deg)";
      timer = setTimeout(settle, quick ? 0 : SPIN_MS + 50);
    };
  });
}
