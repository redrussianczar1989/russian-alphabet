// The shell every reward game runs in: screen, buttons, pause, countdown, win party, sounds and cleanup.
// A game brings its rules and drawing in `spec` (see reward-jump.js for the smallest one). Everyone wins.
// Everything that moves lives in one frame loop, so a pause, a hidden tab or cleanup stops all of it at once.
import { h } from "../util.js";
import { tr, trText } from "../strings.js";
import { getSound } from "../store.js";
import { playApplause } from "../feedback.js";
import { say } from "../phrases.js";
import { makeExit } from "./reward-kit-logic.js";

const HINT = 1.7;   // seconds: the tapping finger
const BEAT = 0.75;  // each of 3, 2, 1
const PARTY = 7;    // the win scene, then the next lesson starts by itself
const ICONS = {
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5v14M16 5v14"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="solid" d="M8 4.5 20 12 8 19.5z"/></svg>',
  skip: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 5l7 7-7 7M13 5l7 7-7 7"/></svg>',
};

// Small sounds made in the browser. They follow the app's sound switch.
function makeSounds(on) {
  const AC = window.AudioContext || window.webkitAudioContext;
  let ac = null;
  const note = (freq, to, dur, vol, type = "sine", wait = 0) => {
    if (!on || !AC || !getSound()) return;
    try {
      ac ||= new AC();
      if (ac.state === "suspended") ac.resume().catch(() => {});
      const at = ac.currentTime + 0.005 + wait, o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, at); o.frequency.exponentialRampToValueAtTime(to, at + dur);
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      o.connect(g); g.connect(ac.destination); o.start(at); o.stop(at + dur + 0.02);
    } catch (e) { /* silent is fine */ }
  };
  const scale = [784, 880, 988, 1175, 1319, 1568];
  let rung = 0, lastStar = 0;
  return {
    jump: () => note(300, 640, 0.17, 0.12, "triangle"),
    spring: () => { note(240, 820, 0.26, 0.14, "triangle"); },
    board: () => { note(220, 990, 0.42, 0.14, "triangle"); note(330, 1320, 0.42, 0.06, "sine", 0.05); },
    great: () => [1047, 1319, 1568].forEach((f, i) => note(f, f * 1.005, 0.2, 0.09, "triangle", i * 0.07)),
    bump: () => { note(300, 130, 0.2, 0.13, "triangle"); note(140, 360, 0.24, 0.1, "triangle", 0.18); },
    star: () => { const now = performance.now(); rung = now - lastStar < 900 ? min(rung + 1, 5) : 0; lastStar = now; note(scale[rung], scale[rung] * 1.01, 0.2, 0.09); },
    beat: (go) => note(go ? 880 : 523, go ? 890 : 528, go ? 0.34 : 0.16, 0.12),
    splash: () => { note(620, 170, 0.22, 0.12); note(900, 420, 0.12, 0.05, "sine", 0.1); },
    puff: () => note(190, 120, 0.22, 0.14, "triangle"),
    lift: () => note(260, 390, 0.16, 0.06, "triangle"),
    win: () => [523, 659, 784, 1047].forEach((f, i) => note(f, f * 1.005, 0.32, 0.12, "triangle", i * 0.12)),
    close: () => { on = false; try { ac?.close().catch(() => {}); } catch (e) { /* already closed */ } },
  };
}
const { min, max } = Math;

/* spec: id (its strings), make({ calm, seed }), step(run, dt, hold), draw(ctx, view, world, s),
   down(run, x, s) / move(run, x, s) / up(run): the finger, x in drawing units; keys: { code: { down, up } } work anywhere, boardKeys only on the picture,
   hop(run): a happy hop at the party; party(run, time): her own little hops; react(e, tools); each(dt, tools): poses, the hint, anything per frame;
   release(run): let go of everything held; played(run): did the child do anything; quietIdle: no cheering for a run without any play. */
export function mountReward(container, options, spec) {
  const { world = "train", reducedMotion = false, onWin = () => {}, sound = true, seed = Math.floor(Math.random() * 1e9) } = options || {};
  const run = spec.make({ calm: reducedMotion, seed });
  const exit = makeExit(onWin);
  const sounds = makeSounds(sound);
  const s = { run, t: 0, heroX: 90, legs: 0, running: true, glad: false, dizzy: 0, squash: 0, shake: 0, flag: 0, pulse: 0, tapHint: true, count: "", countT: 0, calm: reducedMotion, fx: [], confetti: [] };
  const view = { W: 400, H: 400, gy: 300, scale: 1, dpr: 1, cssW: 400, cssH: 400, calm: reducedMotion };
  let live = true, paused = false, raf = 0, last = 0, ready = -HINT, party = 0, lastTap = -9, finger = null;
  const heldKeys = new Map();
  const tools = { run, s, view, sounds, calm: reducedMotion, hold: true, ready, party };

  const canvas = h("canvas", { class: "jump-canvas", "aria-hidden": "true" });
  const board = h("div", { class: "jump-board", tabindex: "0", role: "button", "aria-label": trText(spec.id + ".instruction") }, canvas);
  const status = h("p", { class: "jump-status", role: "status" });
  const icon = (cls, key, svg, act) => { const b = h("button", { type: "button", class: "jump-control " + cls, "aria-label": trText(key), title: trText(key), onclick: act }); b.innerHTML = svg; return b; };
  const pauseBtn = icon("jump-pause", "jump.pause", ICONS.pause, () => setPaused(!paused));
  const skipBtn = icon("jump-skip", "jump.skip", ICONS.skip, () => leave());
  const bigPlay = icon("jump-play", "jump.resume", ICONS.play, () => setPaused(false));
  bigPlay.hidden = true;
  const tally = h("p", { class: "jump-tally", "aria-hidden": "true" });
  const nextBtn = h("button", { type: "button", class: "jump-next", onclick: () => { if (!stillPlaying()) leave(); } }, tr("jump.skip"));
  const praise = h("p", { class: "jump-praise" });
  const card = h("div", { class: "jump-card", hidden: true }, tally, praise, nextBtn);
  const shell = h("section", { class: "jump-game", role: "group", "aria-label": trText(spec.id + ".name") }, board, pauseBtn, skipBtn, bigPlay, card, status);
  container.replaceChildren(shell);
  const ctx = canvas.getContext("2d");
  const tell = (key) => { status.textContent = key ? trText(key) : ""; };

  // The game fills the screen under the app's top bar; on a low screen (a phone on its side) it takes all of it.
  function size() {
    if (!live) return;
    const bar = document.querySelector(".topbar")?.getBoundingClientRect();
    const top = bar && bar.bottom > 0 && window.innerHeight - bar.bottom >= 420 ? bar.bottom : 0;
    shell.style.top = top + "px";
    const w = max(1, board.clientWidth), hh = max(1, board.clientHeight), dpr = min(2.5, window.devicePixelRatio || 1);
    const scale = min(w / 355, hh / 335);
    const pw = Math.round(w * dpr), ph = Math.round(hh * dpr);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    Object.assign(view, { cssW: w, cssH: hh, dpr, scale, W: w / scale, H: hh / scale });
    view.gy = view.H * (view.H > 480 ? 0.78 : 0.8);
    spec.draw(ctx, view, world, s);
  }

  function setPaused(on) {
    if (!live || s.glad || on === paused) return;
    paused = on; last = 0;
    pauseBtn.innerHTML = on ? ICONS.play : ICONS.pause;
    const label = trText(on ? "jump.resume" : "jump.pause");
    pauseBtn.setAttribute("aria-label", label); pauseBtn.title = label;
    bigPlay.hidden = !on;
    tell(on ? "jump.paused" : spec.id + ".ready");
    if (on) letGo();
    cancelAnimationFrame(raf);
    if (!on) { if (ready > 0) ready = min(ready, 2 * BEAT); raf = requestAnimationFrame(frame); board.focus({ preventScroll: true }); }
  }
  // After a break she waits for a short 1 before running on.
  const breath = () => { if (live && !s.glad && ready >= 3 * BEAT) ready = 2 * BEAT; last = 0; };

  // Every press of the child comes through here. While paused, any press goes on with the game.
  function act(move) {
    if (!live) return;
    if (paused) { setPaused(false); return; }
    lastTap = s.t;
    if (s.glad) spec.hop(run); else move?.();
  }
  function letGo() { finger = null; heldKeys.clear(); spec.release?.(run); }
  // A child still tapping when the flag comes keeps hopping; the first calm tap opens the next lesson.
  function stillPlaying() {
    if (!s.glad || (party > 1.2 && (party > 4 || s.t - lastTap > 0.8))) return false;
    act();
    return true;
  }
  function leave() { if (!live) return; stop(); exit.go(); }

  function win() {
    s.glad = true; party = 0; pauseBtn.hidden = skipBtn.hidden = true;
    letGo();
    const played = spec.played(run), words = spec.id + (played ? ".praise" : ".reached");
    sounds.win();
    if (played || !spec.quietIdle) { playApplause(0.5); say("p_poluch"); }
    tell(words); praise.replaceChildren(tr(words));
    tally.textContent = "★ " + run.stars;
    if (!reducedMotion) for (let i = 0; i < 90; i++) s.confetti.push({ x: Math.random() * view.W, y: -Math.random() * view.H * 0.9, vx: (Math.random() - 0.5) * 50, vy: 90 + Math.random() * 110, a: Math.random() * 6, spin: (Math.random() - 0.5) * 9, r: 4 + Math.random() * 5, star: Math.random() < 0.4, c: Math.floor(Math.random() * 5) });
  }

  function react(e) {
    if (e.type === "star") { sounds.star(); s.pulse = 1; s.fx.push({ type: "pop", x: e.x, h: e.h, t: 0 }); }
    if (e.type === "great") { sounds.great(); s.pulse = 1; s.fx.push({ type: "great", x: e.x, h: e.h, t: 0 }); }
    spec.react?.(e, tools);
    if (e.type === "win") win();
  }

  function advance(dt) {
    s.t += dt;
    const before = ready;
    if (ready < 3 * BEAT) {
      ready += dt;
      const n = (r) => (r < 0 ? 0 : 3 - Math.floor(r / BEAT));
      if (n(ready) !== n(before)) { sounds.beat(n(ready) === 0); if (n(ready) === 0) tell("jump.go"); }
      s.count = ready >= 0 && ready < 3 * BEAT ? String(n(ready)) : "";
      s.countT = ready < 0 ? 0 : ready % BEAT;
    }
    const hold = ready < 3 * BEAT;
    if (finger !== null || heldKeys.size) lastTap = s.t; // still holding is still playing
    spec.step(run, dt, hold);
    for (const e of run.events.splice(0)) react(e);
    const ease = (k, rate) => (Math.abs(s[k]) < 0.01 ? 0 : s[k] - s[k] * min(1, dt * rate));
    s.squash = reducedMotion ? 0 : ease("squash", 11); s.shake = ease("shake", 6); s.pulse = ease("pulse", 7);
    s.dizzy = max(0, s.dizzy - dt);
    for (const f of s.fx) f.t += dt;
    s.fx = s.fx.filter((f) => f.t < (f.life || (f.type === "great" ? 0.9 : 0.5)));
    Object.assign(tools, { hold, ready, party });
    spec.each(dt, tools);
    const place = s.glad ? min(view.W * 0.36, view.W - 190) : min(140, view.W * 0.21);
    s.heroX += (place - s.heroX) * min(1, dt * (s.glad ? 2 : 20));
    if (s.glad) {
      party += dt;
      s.flag = min(1, party / 0.9);
      if (party > 1.1 && !reducedMotion && party % 0.9 < 0.03) spec.party(run);
      for (const b of s.confetti) { b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.spin * dt; if (b.y > view.H + 20 && party < 3.5) b.y = -20; }
      if (party > 0.8 && card.hidden) { card.hidden = false; nextBtn.focus({ preventScroll: true }); }
      if (party > PARTY) leave();
    }
  }

  function frame(now) {
    if (!live || paused) return;
    const dt = last ? min(0.1, max(0, (now - last) / 1000)) : 0;
    last = now;
    advance(dt);
    if (!live) return;
    spec.draw(ctx, view, world, s);
    raf = requestAnimationFrame(frame);
  }

  const onKey = (e) => {
    const code = e.key === "Enter" ? "Enter" : e.code || (e.key === " " ? "Space" : e.key), space = code === "Space";
    if (s.glad && (space || e.key === "Enter") && !e.target.closest?.(".topbar")) {
      if (e.repeat || stillPlaying()) e.preventDefault();
      if (e.repeat || e.defaultPrevented || e.target === nextBtn) return;
    }
    const key = spec.keys[code] || (e.target === board && spec.boardKeys?.[code]);
    if (!key) return;
    if (space && e.target.closest?.("button")) return; // a focused button keeps its own Space
    e.preventDefault();
    if (e.repeat) return;
    const playing = !paused && !s.glad;
    act(() => key.down(run, s));
    if (playing && key.up) heldKeys.set(code, key);
  };
  const onKeyUp = (e) => {
    const code = e.code || (e.key === " " ? "Space" : e.key), key = heldKeys.get(code);
    if (!key) return;
    heldKeys.delete(code); key.up(run, s);
  };
  const place = (e) => (e.clientX - board.getBoundingClientRect().left) / view.scale;
  const onDown = (e) => {
    if (e.button) return;
    e.preventDefault(); board.focus({ preventScroll: true });
    const playing = !paused && !s.glad;
    act(() => spec.down(run, place(e), s, view));
    if (playing && (spec.move || spec.up)) { finger = e.pointerId; try { board.setPointerCapture(finger); } catch (err) { /* the window listener is enough */ } }
  };
  const onMove = (e) => { if (e.pointerId === finger && !paused && !s.glad) spec.move?.(run, place(e), s, view); };
  const onUp = (e) => { if (e.pointerId !== finger) return; finger = null; spec.up?.(run); };
  const onHide = () => { if (document.hidden) letGo(); else breath(); };
  let shape = "";
  const onSize = () => { const now = window.innerWidth > window.innerHeight ? "wide" : "tall"; if (shape && shape !== now) breath(); shape = now; size(); };
  const still = (e) => e.preventDefault();

  const moves = [["pointermove", onMove], ["pointerup", onUp], ["pointercancel", onUp], ["keyup", onKeyUp], ["blur", letGo]];
  board.addEventListener("pointerdown", onDown);
  for (const [type, fn] of moves) window.addEventListener(type, fn);
  board.addEventListener("contextmenu", still);
  shell.addEventListener("touchmove", still, { passive: false });
  window.addEventListener("keydown", onKey);
  document.addEventListener("visibilitychange", onHide);
  window.addEventListener("resize", onSize);
  const watch = typeof ResizeObserver === "function" ? new ResizeObserver(size) : null;
  watch?.observe(board);

  function stop() {
    if (!live) return;
    live = false;
    cancelAnimationFrame(raf);
    watch?.disconnect();
    board.removeEventListener("pointerdown", onDown);
    for (const [type, fn] of moves) window.removeEventListener(type, fn);
    board.removeEventListener("contextmenu", still);
    shell.removeEventListener("touchmove", still);
    window.removeEventListener("keydown", onKey);
    document.removeEventListener("visibilitychange", onHide);
    window.removeEventListener("resize", onSize);
    sounds.close();
  }

  onSize(); tell(spec.id + ".hint");
  board.focus({ preventScroll: true });
  raf = requestAnimationFrame(frame);
  return () => { stop(); exit.close(); shell.remove(); };
}
