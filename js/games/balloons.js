import { h, sleep } from "../util.js";
import { nextButton, wobble } from "../ui.js";
import { good, bad, finished } from "../feedback.js";
import { tr, put } from "../strings.js";
import { balloonRounds, tally } from "./newgames-logic.js";

const balloonArt = '<svg viewBox="0 0 100 140" aria-hidden="true" focusable="false">' +
  '<path class="ng-string" d="M50 103c-9 9 8 12 0 21s6 9 1 15"/>' +
  '<path class="ng-skin" d="M50 6C76 6 92 26 92 49S68 94 50 97C32 94 8 74 8 49S24 6 50 6ZM50 96l-7 10h14z"/>' +
  '<path class="ng-shine" d="M21 40c2-11 9-19 19-23"/></svg>';

export async function run(ctx, item) {
  const rounds = item.board || balloonRounds({ ...ctx, uid: item.uid });
  const skipped = { skipped: true, right: 0, total: 0 };
  if (!rounds.length) return skipped;
  const score = tally(rounds.length);
  const status = h("p", { class: "ng-status", role: "status" });
  const field = h("div", { class: "ng-balloons" });
  const slot = h("div");
  let index = 0;
  let locked = false;
  const play = () => ctx.audio.play(rounds[index].clip);
  const replay = h("button", { class: "ng-replay", type: "button", onclick: () => {
    if (!locked && root.isConnected) play();
  } }, tr("ng.replay"));
  const root = h("section", { class: "ng" }, h("h2", {}, tr("balloons.prompt")), status, replay, field, slot);
  ctx.stage.replaceChildren(root);
  for (const round of rounds) {
    status.textContent = (index + 1) + " / " + rounds.length;
    await new Promise(resolve => {
      field.replaceChildren(...round.options.map(option => {
        const art = h("span", { class: "ng-balloon-art" });
        art.innerHTML = balloonArt;
        const button = h("button", { class: "ng-balloon", type: "button", onclick: async () => {
          if (locked || !button.isConnected) return;
          locked = true;
          if (option.id !== round.targetId) {
            score.miss(index);
            wobble(button);
            bad(button);
            put(status, "hear.that", { L: option.text });
            await sleep(360);
            if (!root.isConnected) { resolve(); return; }
            play();
            locked = false;
            return;
          }
          ctx.answer(round.targetId, score.clean(index));
          button.classList.add("ng-popped");
          good(button);
          put(status, "hear.yes", { L: option.text });
          resolve();
        } }, art, h("span", { class: "ng-balloon-letter" }, option.text));
        return button;
      }));
      if (index) field.firstElementChild.focus({ preventScroll: true });
      play();
    });
    await sleep(400);
    if (!root.isConnected) return skipped;
    index++;
    if (index < rounds.length) locked = false;
  }
  replay.disabled = true;
  for (const button of field.children) button.disabled = true;
  put(status, "session.done");
  finished(ctx);
  await nextButton(slot);
  return score.result();
}
