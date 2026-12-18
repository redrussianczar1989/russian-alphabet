// Game "arrows" (older): the letters of a word sit on a ring, the first one drawn bold. Arrows show the way.
// Tap the letters in order; each drops into its box. Then pick the picture of the word out of three.
import { good, bad, finished } from "../feedback.js";
import { h } from "../util.js";
import { wordPic, wobble, enLine } from "../ui.js";
import { trText, put } from "../strings.js";
import { arrowsRound } from "./older-logic.js";
import { playRounds } from "./older-ui.js";

const num = (v) => Math.round(v * 10) / 10;

export async function run(ctx) {
  const puzzles = arrowsRound(ctx.course);
  const last = puzzles[puzzles.length - 1];
  return playRounds(ctx, "arrows", puzzles, (pz, ui) => new Promise((resolve) => {
    const chars = pz.nodes.map((n) => n.ch);
    const used = new Set();
    let at = 0;
    let wrongs = 0;
    let over = false;
    put(ui.msg, "arrows.prompt");

    const S = pz.size;
    let svg = '<svg class="og-star" viewBox="0 0 ' + S + " " + S + '" role="group" aria-label="' + trText("arrows.board") + '">'
      + '<defs><marker id="og-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="og-head"/></marker></defs>';
    for (const a of pz.arrows) svg += '<line class="og-arrow" x1="' + a.x1 + '" y1="' + a.y1 + '" x2="' + a.x2 + '" y2="' + a.y2 + '" marker-end="url(#og-head)"/>';
    for (const n of pz.nodes) {
      svg += '<g class="og-node' + (n.k === 0 ? " start" : "") + '" data-k="' + n.k + '" tabindex="0" role="button" aria-label="' + trText(n.k === 0 ? "arrows.start" : "arrows.letter") + '" transform="translate(' + num(n.x) + " " + num(n.y) + ')">'
        + '<circle r="' + pz.node + '"/><text text-anchor="middle" dominant-baseline="central">' + n.ch + "</text></g>";
    }
    svg += "</svg>";
    const wrap = h("div", { class: "og-star-wrap" });
    wrap.innerHTML = svg;
    const boxes = h("div", { class: "og-boxes" }, chars.map(() => h("span", { class: "og-box" }, "")));
    const picks = h("div", { class: "og-opts row hidden" });
    ui.body.append(wrap, boxes, picks);

    const gOf = (k) => wrap.querySelector('[data-k="' + k + '"]');
    const tapNode = (k) => {
      if (over || used.has(k) || at >= chars.length) return;
      if (pz.nodes[k].ch !== chars[at]) { wrongs++; wobble(gOf(k).querySelector("circle")); bad(gOf(k)); put(ui.msg, "arrows.no"); return; }
      good(gOf(k));
      used.add(k);
      gOf(k).classList.add("used");
      boxes.children[at].textContent = chars[at];
      boxes.children[at].classList.add("fill");
      at++;
      if (at < chars.length) { put(ui.msg, "arrows.prompt"); return; }
      put(ui.msg, "arrows.pic");
      picks.classList.remove("hidden");
    };
    wrap.addEventListener("click", (e) => {
      const g = e.target.closest ? e.target.closest(".og-node") : null;
      if (g) tapNode(Number(g.getAttribute("data-k")));
    });
    wrap.addEventListener("keydown", (e) => {
      const g = e.target.closest ? e.target.closest(".og-node") : null;
      if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); tapNode(Number(g.getAttribute("data-k"))); }
    });
    const btns = pz.options.map((w) => {
      const b = h("button", { class: "og-opt pic", type: "button", "aria-label": trText("older.picture"), onclick: () => {
        if (over || at < chars.length) return;
        if (w.id !== pz.word.id) { wrongs++; b.classList.add("wrong"); b.disabled = true; wobble(b); bad(b); put(ui.msg, "older.no"); return; }
        over = true;
        b.classList.add("right");
        good(b);
        for (const x of btns) x.disabled = true;
        put(ui.msg, "older.yes", { w: pz.word.text });
        ui.msg.append(enLine(pz.word));
        if (pz === last) finished(ctx);
        resolve(wrongs === 0);
      } }, wordPic(w));
      picks.append(b);
      return b;
    });
  }));
}
