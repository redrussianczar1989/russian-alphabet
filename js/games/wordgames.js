// Three small word games made of pictures the course already has.
//   picbuild: build a picture's word from its own letters or syllables. findword: tap the written word of a picture.
//   puzzle: a picture cut in four, not scored. The rounds come from level-batch.js as item.board (item.word for the puzzle).
import { h, shuffle } from "../util.js";
import { wordPic, wobble, enLine, afterAnswer, nextButton } from "../ui.js";
import { good, bad, finished, playChime } from "../feedback.js";
import { tr, trText, put } from "../strings.js";

const skipped = { skipped: true, right: 0, total: 0 };
const picButton = (ctx, word) => h("button", { class: "wg-pic", type: "button", "aria-label": trText("pic.hear"), onclick: () => ctx.audio.play(word.clip) }, wordPic(word, "puzzle-pic"));

// Shows one round after another. one(round, body, msg, last) resolves [right, total].
async function rounds(ctx, item, name, one) {
  const list = item.board || [];
  if (!list.length) return skipped;
  const msg = h("p", { class: "msg", role: "status" });
  const count = h("p", { class: "sub count" });
  const body = h("div", { class: "wg wg-" + name });
  const slot = h("div", { class: "next-slot" });
  ctx.stage.replaceChildren(msg, count, body, slot);
  let right = 0;
  let total = 0;
  for (const [i, round] of list.entries()) {
    put(msg, name + ".prompt");
    put(count, "older.count", { n: i + 1, m: list.length });
    const last = i === list.length - 1;
    const [r, t] = await one(round, body, msg, last);
    if (!body.isConnected) return skipped;
    right += r;
    total += t;
    await (last && name === "picbuild" ? nextButton(slot) : afterAnswer(slot, true));
    if (!body.isConnected) return skipped;
  }
  return { ok: right === total, right, total };
}

export const picbuild = { run: (ctx, item) => rounds(ctx, item, "picbuild", (round, body, msg, last) => new Promise((resolve) => {
  const { course, audio } = ctx;
  const word = course.wordById[round.word];
  const { parts } = round;
  const missed = new Set();
  let at = 1;
  const boxes = parts.map((p, i) => h("span", { class: "wg-slot" + (i ? "" : " done") }, i === 0 || round.model ? p : ""));
  const mark = () => boxes.forEach((b, i) => b.classList.toggle("now", i === at));
  const tiles = shuffle([...parts.slice(1), ...(round.decoy ? [round.decoy] : [])]).map((p) => {
    const b = h("button", { class: "wg-tile", type: "button", onclick: () => {
      if (at >= parts.length || b.disabled) return;
      if (p !== parts[at]) {
        if (!missed.has(at)) ctx.miss(word.id);
        missed.add(at);
        wobble(b);
        bad(b);
        put(msg, [...parts[at]].length > 1 ? "build.hintSyl" : "build.hint", { L: parts[at] });
        return;
      }
      b.disabled = true;
      boxes[at].textContent = p;
      boxes[at].classList.add("done");
      at++;
      mark();
      if (at < parts.length) {
        put(msg, "picbuild.prompt");
        playChime();
        const unit = p.length === 1 && Object.values(course.unitById).find((u) => u.lower === p);
        if (unit && unit.sound && !course.pending?.has(unit.sound)) audio.play(unit.sound);
        return;
      }
      msg.replaceChildren(h("span", { class: "wordline" }, word.text), enLine(word));
      audio.play(word.clip);
      good(boxes[at - 1]);
      ctx.wordAnswer(word, !missed.size);
      if (last) finished(ctx);
      resolve([parts.length - 1 - missed.size, parts.length - 1]);
    } }, p);
    return b;
  });
  body.replaceChildren(picButton(ctx, word), h("div", { class: "wg-row" }, boxes), h("div", { class: "wg-row" }, tiles));
  mark();
  audio.play(word.clip);
})) };

export const findword = { run: (ctx, item) => rounds(ctx, item, "findword", (round, body, msg, last) => new Promise((resolve) => {
  const { course, audio } = ctx;
  const word = course.wordById[round.word];
  let clean = true;
  let over = false;
  const cards = round.options.map((id) => {
    const w = course.wordById[id] || (course.all_words || []).find((x) => x.id === id);
    const b = h("button", { class: "og-opt", type: "button", onclick: () => {
      if (over) return;
      if (id !== word.id) {
        if (clean) ctx.miss(word.id);
        clean = false;
        b.disabled = true;
        b.classList.add("wrong");
        wobble(b);
        bad(b);
        put(msg, "build.hint", { L: word.text[0] });
        audio.play(word.clip);
        return;
      }
      over = true;
      b.classList.add("right");
      msg.replaceChildren(h("span", { class: "wordline" }, word.text), enLine(word));
      good(b);
      ctx.wordAnswer(word, clean);
      if (last) finished(ctx);
      resolve([Number(clean), 1]);
    } }, h("b", { class: "first" }, w.text[0]), w.text.slice(1));
    return b;
  });
  body.replaceChildren(picButton(ctx, word), h("div", { class: "og-opts" }, cards));
  audio.play(word.clip);
})) };

export const puzzle = { run(ctx, item) {
  const word = ctx.course.wordById[item.word];
  if (!word) return Promise.resolve(skipped);
  const msg = h("p", { class: "msg", role: "status" }, tr("puzzle.prompt"));
  const slot = h("div", { class: "next-slot" });
  let order = shuffle([0, 1, 2, 3]); // order[place] = the piece lying there
  while (order.filter((p, i) => p === i).length > 1) order = shuffle(order);
  return new Promise((resolve) => {
    let from = -1;
    let lastAt = -1;
    let lastTime = 0;
    let over = false;
    const places = order.map((_, i) => h("button", { class: "wg-piece", type: "button", "aria-label": trText("puzzle.piece", { n: i + 1 }), onclick: () => {
      if (over) return;
      // A small child often taps twice: the second tap on the same piece must not undo the first.
      if (i === lastAt && Date.now() - lastTime < 400) return;
      lastAt = i; lastTime = Date.now();
      if (from < 0) { from = i; places[i].classList.add("pick"); return; }
      places[from].classList.remove("pick");
      if (from !== i) { [order[from], order[i]] = [order[i], order[from]]; playChime(); draw(); }
      from = -1;
      if (!order.every((p, k) => p === k)) return;
      over = true;
      grid.classList.add("whole");
      msg.replaceChildren(h("span", { class: "wordline" }, word.text), enLine(word));
      ctx.audio.play(word.clip);
      good(grid);
      finished(ctx);
      nextButton(slot).then(() => resolve({ ok: true }));
    } }));
    const pieces = [0, 1, 2, 3].map((p) => h("span", { class: "wg-cut wg-cut" + p }, wordPic(word)));
    const draw = () => order.forEach((p, i) => places[i].replaceChildren(pieces[p]));
    const grid = h("div", { class: "wg-puzzle" }, places);
    draw();
    ctx.stage.replaceChildren(msg, h("div", { class: "wg" }, grid), slot);
  });
} };
