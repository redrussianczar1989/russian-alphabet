// Start-up and screen switching. Everything is loaded from this site's own files.
import { loadCourse } from "./course.js";
import { initScheduler } from "./schedule.js";
import { createAudio } from "./audio.js";
import { loadDevice, saveDevice, loadSlot, saveSlot, slotExists, getClass, setClass, setNamespace, idAsked, CLASSES } from "./store.js";
import { adultGate } from "./ui.js";
import { h } from "./util.js";
import * as avatar from "./screens/avatar.js";
import * as home from "./screens/home.js";
import * as session from "./screens/session.js";
import * as placement from "./screens/placement.js";
import * as teacher from "./screens/teacher.js";
import * as parent from "./screens/parent.js";
import * as review from "./screens/review.js";
import * as sheet from "./screens/teacher-sheet.js";
import * as guided from "./screens/guided.js";
import * as idscreen from "./screens/id.js";
import { tr } from "./strings.js";

// A new service worker takes over by itself. Reload once so the page runs on one version of the files, never a mix.
// It waits until the child is on Home, so a lesson is never cut off.
// Skipped on the very first install (no worker was in charge before) and guarded so it can never loop.
let screen = "";
let update = false;
if ("serviceWorker" in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || update) return;
    update = true;
    if (!screen || screen === "home") location.reload();
  });
}

const SCREENS = { avatar, home, session, placement, teacher, parent, review, sheet, guided, id: idscreen };
const COURSE_URLS = { beginner: "courses/russian-alphabet.json", moderate: "courses/russian-moderate.json" };

const app = {
  root: document.getElementById("app"),
  course: null,
  audio: null,
  device: null,
  slot: null,
  view: 0,
  leaving: [],
  // A game that holds the microphone or a recording registers its clean-up here; it runs when the screen changes.
  onLeave(fn) { app.leaving.push(fn); },
  go(name, params) {
    app.audio && app.audio.stop();
    const fns = app.leaving.splice(0);
    for (const fn of fns) { try { fn(); } catch (e) { /* keep going */ } }
    app.view++;
    screen = name;
    if (update && name === "home") return location.reload();
    if (name !== "session") delete document.documentElement.dataset.world; // home and lessons set their own world; free play keeps the chosen one
    window.scrollTo(0, 0);
    if (name === "gate") {
      const to = params.to;
      return adultGate(app.root, () => app.go(to), () => app.go(app.slot ? "home" : "avatar"));
    }
    return SCREENS[name].render(app, params || {});
  },
  pickSlot(i) {
    app.slot = loadSlot(i);
    app.device.lastSlot = i;
    app.saveDevice();
    app.go("home");
  },
  start() {
    if (app.device.lastSlot >= 0 && slotExists(app.device.lastSlot)) app.pickSlot(app.device.lastSlot);
    else app.go("avatar");
  },
  saveSlot() { saveSlot(app.slot); },
  saveDevice() { saveDevice(app.device); },
  reloadFromStorage() {
    app.device = loadDevice();
    app.slot = app.slot && slotExists(app.slot.avatar) ? loadSlot(app.slot.avatar) : null;
  },
};

async function boot() {
  // The class: "?class=moderate" in the link switches this device to it; the class picker does the same.
  const asked = new URLSearchParams(location.search).get("class");
  if (CLASSES.includes(asked)) setClass(asked);
  const cls = getClass();
  setNamespace(cls);
  try {
    app.course = await loadCourse(COURSE_URLS[cls]);
    await initScheduler();
  } catch (e) {
    app.root.replaceChildren(h("main", { class: "screen" }, h("p", { class: "msg" }, tr("boot.fail", { why: e.message }))));
    return;
  }
  app.device = loadDevice();
  if (app.course.open_first_week && app.device.unlockedWeek < 1) { app.device.unlockedWeek = 1; app.saveDevice(); }
  app.audio = createAudio(app.course.audio.base, app.course.audio.ext, app.course.pending);
  document.title = app.course.title.ru;
  document.addEventListener("pointerdown", () => app.audio.unlock(app.course.ui_clips.yes), { once: true });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => { /* offline copy is optional */ });
  if (!idAsked()) app.go("id");
  else app.start();
}

boot();
