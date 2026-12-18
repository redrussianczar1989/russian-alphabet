// Small helpers. No network, no storage.

// h("div", {class: "x", onclick: fn}, child, "text", ...)
export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}

export function shuffle(list, rand = Math.random) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// A word with one letter marked: [before, marked letter, after] as nodes. Normally the first letter. A unit that
// "contains" its letter (Ы, Й, Ь and Ъ: no or hardly any Russian word starts with them) marks that letter inside each of
// its words instead. The flag lives on the unit in the course file, so a new such letter needs no code change.
export function markedWord(text, unit, tag = "b", cls = "") {
  const i = unit && unit.contains ? Math.max(0, text.indexOf(unit.lower)) : 0;
  return [text.slice(0, i), h(tag, cls ? { class: cls } : {}, text.charAt(i)), text.slice(i + 1)];
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function isAppleTouch() {
  const ua = navigator.userAgent || "";
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

export function isInstalled() {
  return !!(navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone)").matches));
}

export const FONT_STACK = 'system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

// iPhone and iPad Safari only (not Chrome, Firefox, Edge or an in-app browser on iOS).
export function isIosSafari(ua = "", maxTouchPoints = 0) {
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && maxTouchPoints > 1);
  return ios && /Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|FBAN|FBAV|Instagram/.test(ua);
}

// The one-time "Add to Home Screen" card. Pure, so a test can force every input.
// env: { ua, maxTouchPoints, standalone (navigator.standalone), displayStandalone, dismissed }
export function installCardWanted(env) {
  const e = env || {};
  if (!isIosSafari(e.ua || "", e.maxTouchPoints || 0)) return false;
  if (e.standalone === true || e.displayStandalone === true) return false;
  return !e.dismissed;
}

export function installEnv(dismissed) {
  return {
    ua: navigator.userAgent || "",
    maxTouchPoints: navigator.maxTouchPoints || 0,
    standalone: navigator.standalone,
    displayStandalone: !!(window.matchMedia && matchMedia("(display-mode: standalone)").matches),
    dismissed: !!dismissed,
  };
}
