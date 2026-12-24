// Everything the app remembers lives in this browser only (localStorage). Nothing is sent anywhere.
// Keys: rsa1.device and rsa1.slot.<n>, one slot per fixed avatar. No names, no ids.
// The teacher sheet (rsa1.sheet) holds the short labels a teacher types, on that teacher's device only.
import { addDaysKey } from "./score.js";

export const AVATARS = ["🦊", "🐻", "🐼", "🦁", "🐙", "🐧"];
// Each class keeps its own progress: the beginner class uses "rsa1", the moderate class "rsa1m".
const CLASS_KEY = "rsa.class";
export const CLASSES = ["beginner", "moderate"];
let NS = "rsa1";
const DEV = () => NS + ".device";
const SLOT = (i) => NS + ".slot." + i;
const SHEET = () => NS + ".sheet";
export function setNamespace(cls) { NS = cls === "moderate" ? "rsa1m" : "rsa1"; }

let mem = {}; // fallback when the browser blocks storage
let blocked = false;

function get(k) {
  try { const v = localStorage.getItem(k); return v == null ? null : v; } catch (e) { blocked = true; return mem[k] == null ? null : mem[k]; }
}
function set(k, v) {
  try { localStorage.setItem(k, v); } catch (e) { blocked = true; mem[k] = v; }
}
function del(k) {
  try { localStorage.removeItem(k); } catch (e) { blocked = true; delete mem[k]; }
}

// Which class this device is on (this device only, like the language setting).
export function getClass() {
  const v = get(CLASS_KEY);
  return CLASSES.includes(v) ? v : "beginner";
}
export function setClass(v) { if (CLASSES.includes(v)) set(CLASS_KEY, v); }

// The sound switch (chime, tone, applause): on unless turned off. This device only, like the language and class settings.
const SOUND_KEY = "rsa.sound";
export function getSound() { return get(SOUND_KEY) !== "off"; }
export function setSound(on) { set(SOUND_KEY, on ? "on" : "off"); }

// The English words switch: English meanings under Russian words, on unless turned off. This device only.
const ENGLISH_KEY = "rsa.english";
export function getEnglish() { return get(ENGLISH_KEY) !== "off"; }
export function setEnglish(on) { set(ENGLISH_KEY, on ? "on" : "off"); }

// The student ID (B01-B20 or M01-M20): typed by the family, this device only, never sent anywhere. Skippable: "" when none.
const ID_KEY = "rsa.studentId";
const ID_ASKED_KEY = "rsa.idAsked";
export function getStudentId() { return get(ID_KEY) || ""; }
export function setStudentId(v) { if (v) set(ID_KEY, v); else del(ID_KEY); }
export const idAsked = () => get(ID_ASKED_KEY) === "1";
export function setIdAsked() { set(ID_ASKED_KEY, "1"); }

export const storageBlocked = () => blocked;

export function defaultDevice() {
  return { v: 1, unlockedWeek: 0, noClass: [], tipSeen: false, lastSlot: -1, reviewFor: [] };
}

export function loadDevice() {
  try { return Object.assign(defaultDevice(), JSON.parse(get(DEV()) || "{}")); } catch (e) { return defaultDevice(); }
}
export function saveDevice(d) { set(DEV(), JSON.stringify(d)); }

export function newSlot(avatarIndex) {
  return { v: 1, avatar: avatarIndex, units: {}, cards: {}, days: [], secs: {}, placedWeek: 0, lastStars: 0, path: { done: [], misses: {}, lessons: {}, cel: [] } };
}

export function slotExists(i) { return get(SLOT(i)) != null; }

export function loadSlot(i) {
  try {
    const raw = get(SLOT(i));
    if (!raw) return newSlot(i);
    return Object.assign(newSlot(i), JSON.parse(raw));
  } catch (e) { return newSlot(i); }
}
export function saveSlot(s) { set(SLOT(s.avatar), JSON.stringify(s)); }
export function deleteSlot(i) { del(SLOT(i)); }

// Seconds practised per day, kept on this device (about 8 weeks). Feeds the weekly code.
export function addSeconds(slot, key, secs) {
  if (!slot.secs) slot.secs = {};
  slot.secs[key] = Math.round((slot.secs[key] || 0) + Math.max(0, Math.min(secs, 600)));
  const keys = Object.keys(slot.secs).sort();
  while (keys.length > 60) delete slot.secs[keys.shift()];
}

// Whole minutes practised in the week that starts on the given Monday key.
export function weekMinutes(slot, monday) {
  let total = 0;
  for (let i = 0; i < 7; i++) total += (slot.secs && slot.secs[addDaysKey(monday, i)]) || 0;
  return Math.round(total / 60);
}

export function unitState(slot, id) {
  if (!slot.units[id]) slot.units[id] = { seen: false, known: false, rings: {}, passedWrite: false, write: { stage: 0, goodRun: 0, missRun: 0 } };
  const state = slot.units[id];
  if (state.passedWrite == null) {
    state.passedWrite = !!(state.write?.goodRun || state.write?.stage || state.rings?.write?.length);
  }
  return state;
}

// Last ten first-try answers per letter. Old slots acquire the history on first use.
export function recordAnswers(slot, uid, answers) {
  if (!uid || !answers.length) return;
  const state = unitState(slot, uid);
  state.answers = [...(state.answers || []), ...answers].slice(-10);
}

export function difficulty(slot, uid) {
  const answers = slot.units[uid]?.answers || [];
  if (!answers.length) return "normal";
  const rate = answers.filter(Boolean).length / answers.length;
  if (rate < 0.6) return "easy";
  return answers.length === 10 && rate > 0.85 ? "hard" : "normal";
}

// ----- save to a file / load from a file (stays on the device) -----
export function exportAll() {
  const slots = {};
  AVATARS.forEach((_, i) => { if (slotExists(i)) slots[i] = loadSlot(i); });
  return JSON.stringify({ app: "russian-school", v: 1, device: loadDevice(), slots }, null, 1);
}

// Returns {ok, slots} or {ok:false, why} where why is a text key from strings.js. Replaces what is on this device.
export function importAll(text) {
  let data;
  try { data = JSON.parse(text); } catch (e) { return { ok: false, why: "parent.badFile" }; }
  if (!data || data.app !== "russian-school" || data.v !== 1 || typeof data.slots !== "object") {
    return { ok: false, why: "parent.badFileApp" };
  }
  AVATARS.forEach((_, i) => deleteSlot(i));
  let n = 0;
  for (const [k, s] of Object.entries(data.slots)) {
    const i = Number(k);
    if (Number.isInteger(i) && i >= 0 && i < AVATARS.length && s && typeof s === "object") {
      saveSlot(Object.assign(newSlot(i), s, { avatar: i }));
      n++;
    }
  }
  saveDevice(Object.assign(defaultDevice(), data.device || {}));
  return { ok: true, slots: n };
}

// ----- the teacher sheet: rows of {label, code}, this device only -----
export function loadSheet() {
  try {
    const rows = JSON.parse(get(SHEET()) || "[]");
    return Array.isArray(rows) ? rows.filter((r) => r && typeof r.label === "string" && typeof r.code === "string") : [];
  } catch (e) { return []; }
}
export function saveSheet(rows) { set(SHEET(), JSON.stringify(rows)); }
