// Game "path" (younger): a grid of letter circles. Only the target letter makes the way from the start
// circle to the picture: tap the next circle to fill it. A wrong tap shakes and shows a red X.
// Guided lessons tally each path step for stars. Free play does not save a rating.
// Feedback: a right step shows a check mark and a chime, a wrong tap an X and a low tone; no voice after an answer.
// The opening prompt sound and the replay when a filled circle is tapped stay.
import { h, shuffle } from "../util.js";
import { wordPic, nextButton, wobble, enLine } from "../ui.js";
import { good, bad, finished } from "../feedback.js";
import { tr, trText, put } from "../strings.js";
import { learnedIds, differentLetters, makePathPuzzle } from "./younger-logic.js";

export function pathScore(total, wrongSteps) {
  const lost = new Set(wrongSteps).size;
  return { right: Math.max(0, total - lost), total };
}

export async function run(ctx, item) {
  const { course, audio, stage } = ctx;
  const target = course.unitById[item.uid];
  const learned = learnedIds(ctx.unlockedIds, ctx.unitState, target.id, ctx.free);
  const pz = item.board || makePathPuzzle({ course, targetId: target.id, distractorIds: differentLetters(course, learned, target) });
  // Some moderate letters have no word of their own: then any word with the letter in it, or any word at all.
  const own = target.words.map((id) => course.wordById[id]);
  const word = shuffle(own.length ? own : course.words.filter((w) => w.text.includes(target.lower)))[0] || shuffle(course.words)[0];
  const letter = (c) => (c.upper ? course.unitById[c.id].upper : course.unitById[c.id].lower);
  const pair = target.upper + " " + target.lower;

  let onTap = () => {};
  const msg = h("p", { class: "msg", role: "status" }, tr("path.prompt", { L: pair }));
  const grid = h("div", { class: "pgrid" });
  grid.style.setProperty("--cols", String(pz.cols));
  const slot = h("div", { class: "next-slot" });
  const els = pz.cells.map((c, i) => {
    let cls = "pcell", label = "", body = "";
    if (c.type === "goal") { cls += " goal"; label = trText("path.goal"); body = wordPic(word); }
    else if (c.type === "shape") { cls += " shape"; label = trText("path.shape"); body = c.shape; }
    else { label = letter(c); body = label; }
    if (i === pz.start) { cls += " on start"; label = trText("path.start") + " " + label; }
    return h("button", { class: cls, type: "button", "aria-label": label, onclick: () => onTap(i) }, body);
  });
  grid.append(...els);
  stage.replaceChildren(h("div", { class: "yg yg-path" }, msg, grid, slot));

  return new Promise((resolve) => {
    let at = 0; // index in the path of the last filled circle
    const wrongSteps = new Set();
    let over = false;
    const finish = async () => {
      over = true;
      put(msg, "path.done", { w: word.text });
        msg.append(enLine(word));
      finished(ctx);
      await nextButton(slot);
      resolve({ ok: true, ...pathScore(pz.path.length - 1, wrongSteps) });
    };
    onTap = (i) => {
      if (over) return;
      const c = pz.cells[i];
      const k = pz.path.indexOf(i);
      if (k >= 0 && k <= at) { audio.play(target.sound); return; } // already filled
      if (k === at + 1) {
        at = k;
        put(msg, "path.prompt", { L: pair }); // back to the normal prompt after a wrong tap
        els[i].classList.add("on");
        good(els[i]);
        if (c.type === "goal") return finish();
        return;
      }
      wobble(els[i]);
      wrongSteps.add(at + 1);
      put(msg, "path.no", { L: pair });
      bad(els[i]);
    };
    setTimeout(() => { if (!over && at === 0 && stage.isConnected) audio.play(target.sound); }, 250);
  });
}
