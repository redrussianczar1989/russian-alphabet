// Find the letter drawn as part of the objects in a picture. Scenes: hidden-scenes.js.
import { finished } from "../feedback.js";
import { h } from "../util.js";
import { nextButton } from "../ui.js";
import { tr, trText, put } from "../strings.js";
import { HIDDEN_SCENES } from "./hidden-scenes.js";

const HINT_MS = 6000;
const STYLE = `<style>
.hs-scene .hid { cursor: pointer; outline: none; -webkit-tap-highlight-color: transparent; }
.hs-scene .hit { fill: transparent; stroke: none; pointer-events: all; }
.hs-scene .hid-ring { fill: none; stroke: #e0115f; stroke-width: 5; stroke-linecap: round; stroke-dasharray: 100; opacity: 0; pointer-events: none; }
.hs-scene .hid:focus-visible .hit { stroke: #1f2347; stroke-width: 3; stroke-dasharray: 5 4; }
.hs-scene .hid.found .hid-ring { opacity: 1; animation: hs-draw .5s ease-out; }
.hs-scene .hs-a { transform-box: fill-box; transform-origin: center; }
.hs-scene .alive.a-hop { animation: hs-hop .6s 2; }
.hs-scene .alive.a-pop { animation: hs-pop .6s 2; }
.hs-scene .alive.a-spin { animation: hs-spin 1s ease-in-out; }
.hs-scene .alive.a-sway { animation: hs-sway .6s 3; }
.hs-scene .alive.a-wave { animation: hs-wave .4s 4; }
.hs-scene .hs-a.no { animation: hs-no .5s; }
.hs-scene .hs-a.hint { animation: hs-sway 1s infinite; }
.hs-scene.party .hs-a { animation: hs-hop .7s 4; }
.hs-scene.party .a-spin { animation: hs-spin 1s 3; }
.hs-scene.party .a-sway, .hs-scene.party .a-wave { animation: hs-sway .7s 4; }
@keyframes hs-draw { from { stroke-dashoffset: 100; } to { stroke-dashoffset: 0; } }
@keyframes hs-hop { 40% { transform: translateY(-11px); } 70% { transform: translateY(2px); } }
@keyframes hs-pop { 50% { transform: scale(1.22); } }
@keyframes hs-spin { to { transform: rotate(360deg); } }
@keyframes hs-sway { 25% { transform: rotate(-9deg); } 75% { transform: rotate(9deg); } }
@keyframes hs-wave { 50% { transform: skewX(9deg) scale(1.07); } }
@keyframes hs-no { 25% { transform: translateX(-6px) rotate(-5deg); } 75% { transform: translateX(6px) rotate(5deg); } }
.hs-scene .hs-conf{opacity:0}
.hs-scene.party .hs-conf{opacity:1;animation:hs-fall 2.8s linear both}
.hs-scene.party .hs-c{animation:hs-hop .7s 4}
@keyframes hs-fall{from{transform:translateY(-470px)}to{transform:translateY(480px)}}
@media (prefers-reduced-motion: reduce) {
  .hs-scene * { animation: none !important; }
  .hs-scene .hid.hint .hid-ring { opacity: .8; stroke-dasharray: 4 6; }
}
</style>`;
// The app's security rule blocks style tags and style attributes in a picture, so the rules join the app's own stylesheet, once.
let styled = false;
function addStyle() {
  const sheet = [...document.styleSheets].find((s) => s.href && s.href.startsWith(location.origin));
  if (styled || !sheet) return;
  styled = true;
  const css = STYLE.replace(/<\/?style>/g, "");
  let depth = 0, from = 0;
  for (let i = 0; i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) {
      try { sheet.insertRule(css.slice(from, i + 1), sheet.cssRules.length); } catch { /* an older browser skips a rule it does not know */ }
      from = i + 1;
    }
  }
}

export async function run(ctx, item) {
  const { course, audio, stage, app } = ctx;
  const target = course.unitById[item.uid];
  const pair = target.upper + " " + target.lower;
  const sound = target.sound || "snd_" + target.id;
  const scene = HIDDEN_SCENES[target.upper];
  if (!scene) { // no picture for this letter yet: say nothing wrong, let the child move on
    const slot = h("div", { class: "next-slot" });
    stage.replaceChildren(h("div", { class: "yg yg-hidden" }, slot));
    await nextButton(slot);
    return { ok: true };
  }
  const N = scene.targets.length;
  const msg = h("p", { class: "msg", role: "status" }, tr("hidden.prompt", { L: pair, m: N }));
  const count = h("p", { class: "sub count" });
  const wrap = h("div", { class: "scene-wrap" });
  addStyle();
  wrap.innerHTML = scene.svg;
  wrap.querySelectorAll("[data-origin]").forEach((g) => { g.style.transformOrigin = g.dataset.origin; });
  wrap.querySelector("svg").setAttribute("aria-label", scene.title);
  wrap.querySelectorAll(".hid").forEach((g) => {
    g.setAttribute("tabindex", "0");
    g.setAttribute("role", "button");
    g.setAttribute("aria-label", trText("hidden.item"));
  });
  const slot = h("div", { class: "next-slot" });
  stage.replaceChildren(h("div", { class: "yg yg-hidden" }, msg, count, wrap, slot));

  return new Promise((resolve) => {
    let found = 0;
    let over = false;
    let hint = null;
    const gone = () => { over = true; if (hint) clearTimeout(hint); };
    app.onLeave(gone);
    const showCount = () => put(count, "hidden.count", { n: found, m: N });
    showCount();
    const svgEl = wrap.querySelector("svg");
    const artOf = (g) => svgEl.querySelector('[data-a="' + g.dataset.i + '"]');
    const restart = (el, name) => { el.classList.remove(name); void el.getBoundingClientRect(); el.classList.add(name); };
    const nudge = () => { // one unfound letter wiggles; nobody can get stuck
      if (over || wrap.querySelector(".hid.hint")) return;
      const left = wrap.querySelector(".hs-target:not(.found)");
      if (left) { left.classList.add("hint"); artOf(left).classList.add("hint"); }
    };
    const armHint = () => {
      if (hint) clearTimeout(hint);
      hint = setTimeout(nudge, HINT_MS);
    };
    let wrong = 0;
    const finish = async (clip) => {
      over = true;
      if (hint) clearTimeout(hint);
      put(msg, "hidden.done");
      await Promise.race([clip, new Promise((r) => setTimeout(r, 2500))]); // a missing sound never blocks
      if (!wrap.isConnected) return;
      svgEl.classList.add("party");
      finished(ctx);
      await nextButton(slot);
      resolve({ ok: true });
    };
    wrap.querySelectorAll(".hid").forEach((g) => {
      const tap = () => {
        if (over || g.classList.contains("found")) return;
        const art = artOf(g);
        if (g.classList.contains("hs-decoy")) { // only a friendly wobble
          restart(art, "no");
          if (++wrong >= 2) { wrong = 0; nudge(); }
          return;
        }
        g.classList.remove("hint");
        art.classList.remove("hint", "no");
        g.classList.add("found");
        art.classList.add("alive");
        g.setAttribute("aria-disabled", "true");
        found++;
        showCount();
        const clip = Promise.resolve(audio.play(sound)).catch(() => {});
        if (found === N) { finish(clip); return; }
        put(msg, "hidden.found", { L: pair });
        armHint();
      };
      g.addEventListener("click", tap);
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(); } });
    });
    armHint();
    setTimeout(() => { if (!over && found === 0) audio.play(sound); }, 250);
  });
}
