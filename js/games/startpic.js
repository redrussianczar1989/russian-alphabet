// Game "startpic" (younger): 6 to 8 pictures; tap the ones whose word starts with the letter.
// Every tap says the word. A wrong picture shakes. Done when every right picture is found. Not scored.
// Wrong pictures never show their word in writing, so no letter the child has not met appears.
import { good, bad, finished } from "../feedback.js";
import { h } from "../util.js";
import { wordPic, nextButton, wobble, enLine } from "../ui.js";
import { tr, trText, put } from "../strings.js";
import { learnedIds, pickStartPics } from "./younger-logic.js";

export function startpicScore(total, wrongPictures) {
  const lost = new Set(wrongPictures).size;
  return { right: Math.max(0, total - lost), total };
}

export async function run(ctx, item) {
  const { course, audio, stage } = ctx;
  const target = course.unitById[item.uid];
  const learned = learnedIds(ctx.unlockedIds, ctx.unitState, target.id, ctx.free);
  const pick = item.board || pickStartPics({ course, targetId: target.id, learnedIds: learned, unlockedIds: ctx.unlockedIds });
  const pair = target.upper + " " + target.lower;

  const msg = h("p", { class: "msg", role: "status" }, tr("startpic.prompt", { L: pair }));
  const count = h("p", { class: "sub count" });
  const grid = h("div", { class: "picgrid" });
  const slot = h("div", { class: "next-slot" });
  stage.replaceChildren(h("div", { class: "yg yg-startpic" }, msg, count, grid, slot));

  return new Promise((resolve) => {
    let found = 0;
    const wrongPictures = new Set();
    let over = false;
    const showCount = () => put(count, "startpic.count", { n: found, m: pick.targets });
    showCount();
    const finish = async () => {
      over = true;
      put(msg, "startpic.done");
      finished(ctx);
      await nextButton(slot);
      resolve({ ok: true, ...startpicScore(pick.targets, wrongPictures) });
    };
    for (const it of pick.items) {
      const word = course.wordById[it.wordId];
      const label = h("span", { class: "pic-word" });
      const b = h("button", { class: "pic-btn", type: "button", "aria-label": trText("startpic.pic") }, wordPic(word, "card-pic"), label);
      b.addEventListener("click", () => {
        if (over) return;
        audio.play(word.clip);
        if (!it.isTarget) { wrongPictures.add(it.wordId); wobble(b); bad(b); put(msg, "startpic.no", { L: pair }); return; }
        if (b.classList.contains("found")) return;
        b.classList.add("found");
        good(b);
        label.replaceChildren(h("b", {}, word.text.charAt(0)), word.text.slice(1), enLine(word));
        found++;
        showCount();
        if (found === pick.targets) finish();
        else put(msg, "startpic.prompt", { L: pair });
      });
      grid.append(b);
    }
    setTimeout(() => { if (!over && found === 0 && stage.isConnected) audio.play(target.sound); }, 250);
  });
}
