// Game "board": a letter board game for one player. A winding path of 20 squares; roll the die, the token hops
// along, and the square it lands on asks one question. Right: stay (a star square jumps forward 3). Wrong: the right
// answer shows for a moment and the token goes back to where it was before this roll. Free play only; nothing is stored.
// Feedback: a right answer shows a check mark and a chime, a wrong one an X and a low tone; the finish gives the applause once.
import { collectStar } from "../celebrate.js";
import { h } from "../util.js";
import { speaker, wobble, wordPic } from "../ui.js";
import { good, bad, finished } from "../feedback.js";
import { tr, trText, put } from "../strings.js";
import { SIZE, COLS, ROWS, POINTS, cellPos, cellType, rollDie, landingFor, settle, needsTask, nextTask } from "./board-logic.js";

const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const reduced = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion)").matches);

const dieFace = (n) => Array.from({ length: 9 }, (_, i) => h("span", { class: "bd-pip" + (PIPS[n].includes(i) ? " on" : "") }));

// The winding line behind the squares, through every square centre.
function lineSvg() {
  const pts = Array.from({ length: SIZE }, (_, i) => { const p = cellPos(i); return (p.col + 0.5) + "," + (p.row + 0.5); }).join(" ");
  const svg = h("span", { class: "bd-line", "aria-hidden": "true" });
  svg.innerHTML = '<svg viewBox="0 0 ' + COLS + " " + ROWS + '"><polyline points="' + pts + '"/></svg>';
  return svg;
}

// The token: a simple drawn piece (round head on a cone), no face.
function tokenSvg() {
  const t = h("span", { class: "bd-token", role: "img" });
  t.innerHTML = '<svg viewBox="0 0 40 46" aria-hidden="true"><path class="tk-body" d="M20 14 C28 22 34 34 36 42 L4 42 C6 34 12 22 20 14 Z"/><circle class="tk-head" cx="20" cy="10" r="8"/></svg>';
  return t;
}

export async function run(ctx) {
  const { audio, stage } = ctx;
  const root = h("div", { class: "yg bd" });
  stage.replaceChildren(root);
  for (;;) {
    const again = await playOnce(ctx, root, audio);
    if (again === "again") continue;
    if (again === "home") ctx.app.go("home");
    return { ok: true };
  }
}

// One game from start to the summary. Returns "again", "home", or "gone" when the child left the screen.
async function playOnce(ctx, root, audio) {
  const gone = () => !root.isConnected;
  const quick = reduced();
  let pos = 0;
  let rolls = 0;
  let right = 0;
  let points = 0;
  let taskNo = 0;
  const last = {};

  const msg = h("p", { class: "msg bd-msg", role: "status" });
  const stat = h("p", { class: "sub bd-stat" });
  const board = h("div", { class: "bd-board" });
  const dock = h("div", { class: "bd-dock" });
  root.replaceChildren(msg, stat, board, dock);
  const showPoints = () => put(stat, "board.pts", { p: points });
  showPoints();

  const grid = h("div", { class: "bd-grid" });
  const cells = [];
  for (let i = 0; i < SIZE; i++) {
    const p = cellPos(i);
    const type = cellType(i);
    const label = type === "start" ? trText("board.cellStart") : type === "finish" ? trText("board.cellFinish") : type === "bonus" ? trText("board.cellStar", { n: i + 1 }) : trText("board.cell", { n: i + 1, m: SIZE });
    const mark = type === "start" ? "▶" : type === "finish" ? "⚑" : type === "bonus" ? "★" : "";
    const c = h("div", { class: "bd-cell bd-" + type + " bd-c" + p.col + " bd-r" + p.row, role: "img", "aria-label": label },
      h("span", { class: "bd-no", "aria-hidden": "true" }, i + 1), h("span", { class: "bd-mark", "aria-hidden": "true" }, mark));
    cells.push(c);
    grid.append(c);
  }
  const token = tokenSvg();
  board.append(lineSvg(), grid, token);

  const setToken = (i, hop) => {
    const p = cellPos(i);
    token.style.setProperty("--c", String(p.col));
    token.style.setProperty("--r", String(p.row));
    token.setAttribute("aria-label", trText("board.token", { n: i + 1 }));
    cells.forEach((c, k) => c.classList.toggle("here", k === i));
    token.classList.remove("hop");
    if (hop && !quick) { void token.getBoundingClientRect(); token.classList.add("hop"); }
  };
  setToken(0, false);

  const walk = async (from, to) => {
    for (let i = from + 1; i <= to; i++) {
      setToken(i, true);
      await wait(quick ? 60 : 230);
      if (gone()) return;
    }
  };

  // The die: one big button. Tap, it spins for about 0.6 s, then shows the number.
  const rollPhase = () => new Promise((resolve) => {
    const face = h("span", { class: "bd-face", "aria-hidden": "true" }, dieFace(rolls ? 6 : 5));
    const btn = h("button", { class: "bd-die", type: "button", "aria-label": trText("board.rollAria"),
      onclick: async () => {
        btn.disabled = true;
        const result = rollDie();
        if (!quick) {
          btn.classList.add("rolling");
          for (let t = 0; t < 6; t++) { face.replaceChildren(...dieFace(rollDie())); await wait(100); }
          btn.classList.remove("rolling");
        }
        face.replaceChildren(...dieFace(result));
        await wait(quick ? 100 : 350);
        resolve(result);
      } }, face, h("span", { class: "bd-roll" }, tr("board.roll")));
    put(msg, rolls ? "board.again" : "board.intro");
    dock.replaceChildren(btn);
    btn.focus({ preventScroll: true });
  });

  // One question. Resolves true (right) or false (wrong, after the right answer has shown for about 1.2 s).
  const ask = (task) => new Promise((resolve) => {
    const opts = h("div", { class: "bd-opts" + (task.kind === "spell" ? " col" : "") });
    const buttons = [];
    let over = false;
    const tap = async (o, b) => {
      if (over) return;
      over = true;
      for (const x of buttons) x.disabled = true;
      if (o.ok) {
        b.classList.add("right");
        put(msg, "board.yes");
        good(b);
        await wait(quick ? 300 : 800);
        return resolve(true);
      }
      b.classList.add("wrong");
      buttons[task.options.findIndex((x) => x.ok)].classList.add("right");
      wobble(b);
      bad(b);
      put(msg, "board.no", { a: task.answer });
      await wait(1300);
      resolve(false);
    };
    task.options.forEach((o, i) => {
      let b;
      if (task.kind === "read") {
        b = h("button", { class: "bd-opt pic", type: "button", "aria-label": trText("board.picture", { n: i + 1 }), onclick: () => tap(o, b) }, wordPic(o.word, "bd-pic"));
      } else {
        b = h("button", { class: "bd-opt", type: "button", onclick: () => tap(o, b) }, o.text);
      }
      buttons.push(b);
      opts.append(b);
    });
    let top;
    if (task.kind === "hear") {
      put(msg, "board.q.hear");
      top = speaker(() => audio.play(task.clip));
    } else if (task.kind === "spell") {
      put(msg, "board.q.spell");
      top = speaker(() => audio.play(task.clip));
    } else if (task.kind === "first") {
      put(msg, "pic.prompt");
      top = h("button", { class: "bd-picbtn", type: "button", "aria-label": trText("pic.hear"), onclick: () => audio.play(task.clip) }, wordPic(task.word, "bd-pic big"));
    } else {
      put(msg, "board.q.read");
      top = h("p", { class: "bd-word" }, task.word.text);
    }
    dock.replaceChildren(top, opts);
    if (task.clip) setTimeout(() => { if (!over && !gone()) audio.play(task.clip); }, 250);
    buttons[0].focus({ preventScroll: true });
  });

  while (pos < SIZE - 1) {
    const roll = await rollPhase();
    if (gone()) return "gone";
    rolls++;
    const from = pos;
    const landed = landingFor(from, roll);
    put(msg, "board.rolled", { n: roll });
    dock.replaceChildren();
    await walk(from, landed);
    if (gone()) return "gone";
    if (!needsTask(landed)) { pos = landed; break; }
    const task = nextTask(taskNo++, ctx, Math.random, last);
    if (!task) { pos = landed; continue; }
    const ok = await ask(task);
    if (gone()) return "gone";
    const res = settle(from, landed, ok);
    if (ok) {
      right++;
      points += POINTS.right;
      if (res.bonus) {
        points += POINTS.star;
        put(msg, "board.star");
        dock.replaceChildren();
        await wait(quick ? 200 : 600);
        await walk(landed, res.pos);
        if (gone()) return "gone";
      }
    } else {
      dock.replaceChildren();
      setToken(res.pos, false);
      await wait(quick ? 100 : 450);
    }
    showPoints();
    pos = res.pos;
  }

  // The finish: applause and the praise clip once, then the summary.
  finished(ctx);
  return new Promise((resolve) => {
    const again = h("button", { class: "big next", type: "button", onclick: () => resolve("again") }, tr("board.playAgain"));
    const home = h("button", { class: "big ghost", type: "button", onclick: () => resolve("home") }, tr("ui.home"));
    root.replaceChildren(
      h("p", { class: "big-emoji", "aria-hidden": "true" }, "🎉"),
      h("h2", {}, tr("board.done")),
      h("ul", { class: "bd-sum" },
        h("li", {}, tr("board.sumRolls", { n: rolls })),
        h("li", {}, tr("board.sumRight", { n: right })),
        h("li", {}, tr("board.sumPoints", { n: points }))),
      h("div", { class: "bd-end" }, again, home)
    );
    collectStar(ctx.app);
    again.focus({ preventScroll: true });
  });
}
