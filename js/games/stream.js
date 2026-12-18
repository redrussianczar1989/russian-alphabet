// Game "stream" (older): a block of random letters with 2 or 3 words hidden in its lines. Tap the first and then the
// last letter of a hidden word; the word lights up and its picture lights up. Two boards make a round.
import { good, bad, finished } from "../feedback.js";
import { h } from "../util.js";
import { wordPic, wobble, enLine } from "../ui.js";
import { trText, put } from "../strings.js";
import { makeStreamBoard, streamHit } from "./older-logic.js";
import { playRounds } from "./older-ui.js";

export async function run(ctx) {
  const boards = [makeStreamBoard(ctx.course, { count: 2 }), makeStreamBoard(ctx.course, { count: 3 })];
  return playRounds(ctx, "stream", boards, (board, ui) => new Promise((resolve) => {
    put(ui.msg, "stream.prompt", { n: board.words.length });
    const showCount = () => put(ui.count, "stream.count", { n: found, m: board.words.length });
    const pics = h("div", { class: "og-pics" }, board.words.map((w) => h("span", { class: "og-pic-s", "data-w": w.id, role: "img", "aria-label": trText("older.picture") }, wordPic(w))));
    const grid = h("div", { class: "og-grid" });
    grid.style.setProperty("--cols", String(board.cols));
    const cells = board.cells.map((ch, i) => {
      const b = h("button", { class: "og-cell", type: "button", onclick: () => tap(i) }, ch);
      grid.append(b);
      return b;
    });
    ui.body.append(pics, grid);
    let first = -1;
    let found = 0;
    showCount();
    let wrongs = 0;
    const done = new Set();
    const tap = (i) => {
      if (found === board.words.length) return;
      if (first < 0) {
        first = i;
        cells[i].classList.add("pick");
        put(ui.msg, "stream.last");
        return;
      }
      if (first === i) { cells[i].classList.remove("pick"); first = -1; put(ui.msg, "stream.prompt", { n: board.words.length }); return; }
      const w = streamHit(board, first, i);
      cells[first].classList.remove("pick");
      first = -1;
      if (!w || done.has(w.id)) {
        wrongs++;
        wobble(cells[i]);
        bad(cells[i]);
        put(ui.msg, "stream.no");
        return;
      }
      done.add(w.id);
      found++;
      showCount();
      for (let c = w.start; c <= w.end; c++) cells[c].classList.add("found");
      const lit = ui.body.querySelector('[data-w="' + w.id + '"]');
      lit.classList.add("lit");
      lit.append(enLine(w));
      good(cells[i]);
      if (found === board.words.length) {
        put(ui.msg, "stream.done");
        if (board === boards[boards.length - 1]) finished(ctx);
        resolve(wrongs === 0);
      } else put(ui.msg, "stream.found", { w: w.text });
    };
  }));
}
