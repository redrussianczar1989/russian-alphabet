// Right and wrong feedback: a big check mark or X over the tapped item, a short chime or low tone,
// and applause at the end of a game. The chime and tone are made in the browser (Web Audio); the applause is one recorded clip.
// The sound switch (Sounds on / off) silences the chime, the tone and the applause. It does not
// touch recorded voice clips: those teach the letters, so they always play.
import { getSound, setSound } from "./store.js";
import { praise, tryAgain, dropPraise, say as sayPhrase } from "./phrases.js";

export const isSoundOn = () => getSound();
export const setSoundOn = (on) => setSound(!!on);

// ----- the audio context: made on a tap, as phones require -----
let actx = null;

function context() {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!actx) { try { actx = new AC(); } catch (e) { return null; } }
  if (actx.state === "suspended") { try { actx.resume(); } catch (e) { /* ignore */ } }
  return actx;
}

// The very first tap anywhere makes and wakes the context, and plays one silent sample so iPhones allow later sounds.
if (typeof document !== "undefined") {
  document.addEventListener("pointerdown", () => {
    const ac = context();
    if (!ac) return;
    try {
      const src = ac.createBufferSource();
      src.buffer = ac.createBuffer(1, 1, 22050);
      src.connect(ac.destination);
      src.start(0);
    } catch (e) { /* ignore */ }
    loadApplause(ac); // get the applause clip ready before the first game ends
  }, { once: true, capture: true });
}

// One soft note with a quick attack and a smooth fade.
function note(ac, at, freq, dur, vol, type = "sine", glideTo = 0) {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g);
  g.connect(ac.destination);
  o.start(at);
  o.stop(at + dur + 0.03);
}

// Two rising notes (about C6 then E6) with a faint overtone, like a small bell.
export function playChime() {
  if (!isSoundOn()) return;
  const ac = context();
  if (!ac) return;
  const t = ac.currentTime + 0.01;
  note(ac, t, 1046.5, 0.32, 0.16);
  note(ac, t, 2093, 0.2, 0.03);
  note(ac, t + 0.11, 1318.5, 0.42, 0.16);
  note(ac, t + 0.11, 2637, 0.25, 0.03);
}

// One short, soft, low tone that slides down a little.
export function playTone() {
  if (!isSoundOn()) return;
  const ac = context();
  if (!ac) return;
  note(ac, ac.currentTime + 0.01, 200, 0.3, 0.2, "triangle", 160);
}

// Applause: one short recorded clip (audio/applause.mp3), fetched and decoded once through the same
// audio context, then kept. If it cannot be loaded, nothing plays and nothing is thrown.
let applauseBuf = null;
let applauseLoad = null;

function loadApplause(ac) {
  if (applauseBuf) return Promise.resolve(applauseBuf);
  if (!applauseLoad) {
    applauseLoad = (async () => {
      try {
        const res = await fetch(new URL("../audio/applause.mp3", import.meta.url));
        if (!res.ok) throw new Error("applause " + res.status);
        const bytes = await res.arrayBuffer();
        applauseBuf = await new Promise((ok, no) => ac.decodeAudioData(bytes, ok, no));
      } catch (e) { applauseBuf = null; }
      applauseLoad = null;
      return applauseBuf;
    })();
  }
  return applauseLoad;
}

export function playApplause(delay = 0) {
  if (!isSoundOn()) return;
  const ac = context();
  if (!ac) return;
  const due = ac.currentTime + 0.02 + delay;
  loadApplause(ac).then((buf) => {
    if (!buf || !isSoundOn()) return;
    try {
      const s = ac.createBufferSource();
      s.buffer = buf;
      s.connect(ac.destination);
      s.start(Math.max(due, ac.currentTime + 0.01));
    } catch (e) { /* ignore */ }
  }).catch(() => {});
}

// ----- the big check mark and X -----
const CHECK = '<svg viewBox="0 0 96 96" width="96" height="96" aria-hidden="true" focusable="false"><circle cx="48" cy="48" r="44" fill="#2e9e4f"/><path d="M27 50 L42 65 L70 33" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CROSS = '<svg viewBox="0 0 96 96" width="96" height="96" aria-hidden="true" focusable="false"><circle cx="48" cy="48" r="44" fill="#d64545"/><path d="M33 33 L63 63 M63 33 L33 63" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/></svg>';

// Drawn on the page itself (fixed, never inside the item), so nothing shifts. Removed when it is done.
function mark(el, svg, cls) {
  if (typeof document === "undefined" || !el || !el.getBoundingClientRect) return;
  const r = el.getBoundingClientRect();
  const box = document.createElement("div");
  box.className = "fb-mark " + cls;
  box.setAttribute("aria-hidden", "true");
  // 96 px box centred on the item, kept inside the viewport with a 4 px margin
  const clamp = (v, size) => Math.round(Math.max(52, Math.min(v, Math.max(52, size - 52))));
  box.style.left = clamp(r.left + r.width / 2, window.innerWidth) + "px";
  box.style.top = clamp(r.top + r.height / 2, window.innerHeight) + "px";
  box.innerHTML = svg;
  document.body.append(box);
  setTimeout(() => box.remove(), 700);
}

export function good(el) {
  mark(el, CHECK, "fb-good");
  playChime();
  praise(); // one spoken praise clip, after any letter/word clip that is playing
}

export function bad(el) {
  mark(el, CROSS, "fb-bad");
  playTone();
  tryAgain(); // a spoken try-again clip
}

// End of a game: applause, then one spoken "You did it!" (p_poluch) after it. ctx is the game ctx ({ course, audio, stage }).
// The per-answer praise of the last answer is dropped so the two never run together. Sounds off: no applause and no phrase;
// the course's own praise clip (ui_yes) plays as before. The clip is dropped when the player has already left the game screen.
export function finished(ctx, applauseDelay = 0.45) {
  if (ctx && ctx.more) return; // more rounds of this activity follow: the applause waits for the last one
  const on = isSoundOn();
  if (on) { playApplause(applauseDelay); dropPraise(); }
  const clip = ctx && ctx.course && ctx.course.ui_clips && ctx.course.ui_clips.yes;
  if (!ctx || !ctx.audio) return;
  const root = ctx.stage && ctx.stage.firstElementChild;
  const say = () => { if (!root || root.isConnected) { if (on) sayPhrase("p_poluch"); else if (clip) ctx.audio.play(clip); } };
  if (on) setTimeout(say, (applauseDelay + 1.5) * 1000);
  else say();
}
