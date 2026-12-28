// Game "sort" (older): sort six words into five colour boxes (animal, person, thing, food, body). Tap a word, then tap a box.
// A word in the right box shows its picture. The categories come from the course file.
import { good, bad, finished } from "../feedback.js";
import { h } from "../util.js";
import { wordPic, afterAnswer, wobble, enLine } from "../ui.js";
import { tr, put } from "../strings.js";
import { sortRound } from "./older-logic.js";
import { shell, tally } from "./older-ui.js";

const ICONS = { animal: "🐾", person: "🧑", thing: "📦", food: "🍎", body: "🖐️" };

export async function run(ctx, item = {}) {
  const { course } = ctx;
  const words = item.board || sortRound(course);
  const ui = shell(ctx, "sort");
  put(ui.msg, "sort.prompt");
  const count = (n) => put(ui.count, "older.count", { n, m: words.length });
  count(0);
  const chips = h("div", { class: "og-chips" });
  const bins = h("div", { class: "og-bins" });
  ui.body.append(bins, chips); // boxes on top (they never move), word chips below them

  return new Promise((resolve) => {
    const lists = {};
    const binEls = {};
    const chipOf = new Map();
    const wrongFor = new Set();
    let sel = null;
    let placed = 0;
    let right = 0;

    const dropIn = (cat) => {
      if (!sel) { put(ui.msg, "sort.first"); return; }
      const w = sel;
      if (w.category !== cat) { wrongFor.add(w.id); wobble(binEls[cat]); bad(binEls[cat]); put(ui.msg, "sort.no"); return; }
      sel = null;
      chipOf.get(w.id).classList.add("done");
      lists[cat].append(h("span", { class: "og-in" }, wordPic(w), " ", w.text, enLine(w)));
      good(binEls[cat]);
      ctx.wordAnswer?.(w, !wrongFor.has(w.id));
      placed++;
      if (!wrongFor.has(w.id)) right++;
      count(placed);
      if (placed === words.length) {
        put(ui.msg, "sort.done");
        finished(ctx);
        afterAnswer(ui.slot, !wrongFor.size).then(() => resolve(tally(right, words.length)));
      } else put(ui.msg, "sort.prompt");
    };

    for (const cat of course.categories) {
      const list = h("span", { class: "og-bin-list" });
      lists[cat] = list;
      binEls[cat] = h("button", { class: "og-bin bin-" + cat, type: "button", onclick: () => dropIn(cat) }, h("span", { class: "og-bin-name" }, ICONS[cat] || "", " ", tr("cat." + cat)), list);
      bins.append(binEls[cat]);
    }
    // Give every box the same height, big enough for the fullest box, so placing a word never moves a box.
    // Measured, not guessed: put each category's real words in its box, read the tallest box, then empty them again.
    const fit = () => {
      const kept = {};
      for (const cat of course.categories) {
        binEls[cat].style.minHeight = "";
        kept[cat] = [...lists[cat].childNodes];
        lists[cat].replaceChildren();
      }
      const was = bins.style.alignItems;
      bins.style.alignItems = "start"; // each box at its own natural height while measuring
      let tallest = 0;
      for (const cat of course.categories) {
        const mine = words.filter((w) => w.category === cat);
        for (const w of mine) lists[cat].append(h("span", { class: "og-in" }, wordPic(w), " ", w.text, enLine(w)));
        tallest = Math.max(tallest, binEls[cat].getBoundingClientRect().height);
        lists[cat].replaceChildren();
      }
      bins.style.alignItems = was;
      for (const cat of course.categories) {
        binEls[cat].style.minHeight = Math.ceil(tallest) + "px";
        lists[cat].append(...kept[cat]);
      }
    };
    fit();
    for (const w of words) {
      const c = h("button", { class: "og-chip", type: "button", onclick: () => {
        if (sel) chipOf.get(sel.id).classList.remove("sel");
        sel = w;
        c.classList.add("sel");
        put(ui.msg, "sort.pick");
      } }, w.text);
      chipOf.set(w.id, c);
      chips.append(c);
    }
  });
}
