import { h, sleep } from "../util.js";
import { nextButton, wobble, wordPic } from "../ui.js";
import { good, bad, finished } from "../feedback.js";
import { tr, trText, put } from "../strings.js";
import { trainRounds, wagonFits, tally } from "./newgames-logic.js";

function engine() {
  const cab = h("span", { class: "ng-engine", role: "img", "aria-label": trText("train.engine") });
  cab.innerHTML = '<svg viewBox="0 0 110 96" aria-hidden="true" focusable="false">' +
    '<g class="ng-steam"><circle cx="30" cy="12" r="8"/><circle cx="46" cy="8" r="6"/><circle cx="58" cy="12" r="4"/></g>' +
    '<g stroke="currentColor" stroke-width="3" stroke-linejoin="round">' +
    '<path class="ng-brass" d="M20 22h20l-4 10v14H24V32z"/><rect class="ng-boiler" x="12" y="42" width="54" height="32" rx="12"/>' +
    '<rect class="ng-cab" x="60" y="26" width="44" height="48" rx="5"/><rect class="ng-brass" x="55" y="19" width="54" height="11" rx="5"/>' +
    '<rect class="ng-window" x="70" y="37" width="24" height="19" rx="4"/><path class="ng-boiler" d="M14 64L2 80h20z"/>' +
    '<circle cx="34" cy="80" r="12"/><circle cx="84" cy="80" r="14"/><g class="ng-brass"><circle cx="34" cy="80" r="4"/>' +
    '<circle cx="84" cy="80" r="5"/></g></g></svg>';
  return cab;
}

export async function run(ctx, item) {
  const rounds = item.board || trainRounds({ ...ctx, uid: item.uid });
  const skipped = { skipped: true, right: 0, total: 0 };
  if (!rounds.length) return skipped;
  const score = tally(rounds.length);
  const status = h("p", { class: "ng-status", role: "status" });
  const track = h("div", { class: "ng-track" });
  const reveal = h("div", { class: "ng-reveal" });
  const choices = h("div", { class: "ng-choices" });
  const slot = h("div");
  let word;
  let locked = false;
  const replay = h("button", { type: "button", class: "ng-replay", onclick: () => {
    if (!locked && root.isConnected) ctx.audio.play(word.clip);
  } }, tr("ng.replay"));
  const root = h("section", { class: "ng" }, h("h2", {}, tr("train.prompt")), status, replay,
    h("div", { class: "ng-scenery" }, reveal, track), choices, slot);
  ctx.stage.replaceChildren(root);

  for (const [i, round] of rounds.entries()) {
    word = ctx.course.wordById[round.wordId] || ctx.course.readById?.[round.wordId];
    const slots = round.parts.map(() => h("span", { class: "ng-slot" }));
    reveal.replaceChildren();
    track.classList.remove("ng-moving");
    track.replaceChildren(engine(), ...slots);
    status.textContent = (i + 1) + " / " + rounds.length;
    let position = 0;
    locked = false;
    await new Promise(resolve => {
      choices.replaceChildren(...round.wagons.map(wagon => {
        const button = h("button", { type: "button", class: "ng-wagon", onclick: async () => {
          if (locked || button.disabled || !button.isConnected) return;
          const part = round.parts[position];
          if (!wagonFits(part, wagon)) {
            locked = true;
            score.miss(round.wordId);
            wobble(button);
            bad(button);
            put(status, "older.no");
            await sleep(360);
            if (!root.isConnected) { resolve(); return; }
            ctx.audio.play(word.clip);
            locked = false;
            return;
          }
          button.disabled = true;
          slots[position].className = "ng-wagon";
          slots[position].textContent = wagon.text;
          position++;
          if (position < slots.length) {
            status.textContent = round.parts.slice(0, position).map(p => p.text).join(" · ");
            if (part.clip) ctx.audio.play(part.clip);
            choices.querySelector("button:enabled").focus({ preventScroll: true });
            return;
          }
          locked = true;
          ctx.wordAnswer(word, score.clean(round.wordId));
          put(status, "swap.done", { w: word.text });
          reveal.replaceChildren(...(word.emoji ? [wordPic(word, "ng-picture")] : []), word.text);
          track.classList.add("ng-moving");
          ctx.audio.play(word.clip);
          good(button);
          resolve();
        } }, wagon.text);
        return button;
      }));
      if (i) choices.firstElementChild.focus({ preventScroll: true });
      ctx.audio.play(word.clip);
    });
    await sleep(1500);
    if (!root.isConnected) return skipped;
  }
  replay.disabled = true;
  finished(ctx);
  await nextButton(slot);
  return score.result();
}
