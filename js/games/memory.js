import { h, sleep } from "../util.js";
import { wordPic, nextButton } from "../ui.js";
import { good, bad, finished } from "../feedback.js";
import { tr, trText, put } from "../strings.js";
import { memoryCards, memoryTurn, tally } from "./newgames-logic.js";

export async function run(ctx, item) {
  const cards = item.board || memoryCards({ ...ctx, uid: item.uid });
  const skipped = { skipped: true, right: 0, total: 0 };
  if (!cards.length) return skipped;
  const total = cards.length / 2;
  const score = tally(total);
  const seen = new Set();
  const matched = new Set();
  const grid = h("div", { class: "ng-memory" });
  const status = h("p", { class: "ng-status", role: "status" }, "0 / " + total);
  const slot = h("div");
  const root = h("section", { class: "ng" }, h("h2", {}, tr("memory.prompt")), status, grid, slot);
  ctx.stage.replaceChildren(root);
  let first = null;
  let locked = false;
  const buttons = new Map();

  function show(card, open) {
    const button = buttons.get(card.key);
    button.classList.toggle("ng-open", open);
    button.setAttribute("aria-pressed", String(open));
    button.setAttribute("aria-label", open ? card.text : button.dataset.back);
  }

  return new Promise(resolve => {
    async function flip(card) {
      if (locked || !root.isConnected || matched.has(card.pairId) || first?.key === card.key) return;
      locked = true;
      const button = buttons.get(card.key);
      show(card, true);
      status.textContent = card.text + " · " + matched.size + " / " + total;
      await sleep(300);
      if (!root.isConnected) { resolve(skipped); return; }
      if (!first) {
        first = card;
        locked = false;
        return;
      }
      const partner = first;
      first = null;
      if (!memoryTurn(partner, card, seen, score)) {
        put(status, "match.no");
        bad(button);
        await sleep(850);
        if (!root.isConnected) { resolve(skipped); return; }
        show(partner, false);
        show(card, false);
        status.textContent = matched.size + " / " + total;
        await sleep(300);
      } else {
        matched.add(card.pairId);
        for (const found of [card, partner]) {
          const face = buttons.get(found.key);
          face.classList.add("ng-matched");
          face.disabled = true;
        }
        const word = ctx.course.wordById[card.wordId];
        ctx.wordAnswer(word, score.clean(card.pairId));
        if (word.clip) ctx.audio.play(word.clip);
        good(button);
        status.replaceChildren(tr("older.yes", { w: word.text }), " · " + matched.size + " / " + total);
        if (matched.size === total) {
          put(status, "match.done");
          finished(ctx);
          await nextButton(slot);
          resolve(score.result());
          return;
        }
        grid.querySelector("button:enabled").focus({ preventScroll: true });
      }
      if (!root.isConnected) { resolve(skipped); return; }
      locked = false;
    }

    cards.forEach((card, i) => {
      const label = trText("memory.card", { n: i + 1 });
      const front = card.kind === "picture" ? wordPic(ctx.course.wordById[card.wordId], "ng-picture") : card.text;
      const button = h("button", { type: "button", class: "ng-card", "data-back": label,
        "aria-label": label, "aria-pressed": "false", onclick: () => flip(card) },
        h("span", { class: "ng-flipper", "aria-hidden": "true" }, h("span", { class: "ng-back" }, "?"),
          h("span", { class: "ng-front ng-" + card.kind }, front)));
      buttons.set(card.key, button);
      grid.append(button);
    });
  });
}
