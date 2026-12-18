// Weekly progress code. 15 letters and digits, no name and no avatar inside.
// Layout (70 bits, then one check character of 5 bits):
//   version 2 | track 1 | week 10 | letters 33 | minutes 9 | days 3 | last practice 12
// week = weeks since Monday 2025-12-29 (the week that holds 2026-01-01).
// last practice = 0 for "never", else 1 + days since 2026-01-01.
// Check character: each step is  t = (t times x in GF(32)) xor digit.  The whole code must end at 0.
// This catches every single wrong character and every swap of two neighbours that differ.
import { parseDayKey, weekKey, dayKey, addDaysKey, ringSegments } from "./score.js";
import { weekMinutes } from "./store.js";

export const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford base32: no I, L, O, U
export const CODE_LEN = 15;
export const VERSION = 1;
const WEEK0 = Date.UTC(2025, 11, 29);
const EPOCH = Date.UTC(2026, 0, 1);
const DAY = 86400000;

const mulx = (t) => { t <<= 1; return t & 32 ? (t ^ 0b100101) & 31 : t; };
const step = (t, d) => mulx(t) ^ d;

const FIELDS = [["ver", 2], ["track", 1], ["week", 10], ["letters", 33], ["minutes", 9], ["days", 3], ["last", 12]];

export function dayNumber(key) {
  const [y, m, d] = key.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - EPOCH) / DAY);
}
export function keyFromDayNumber(n) {
  return dayKey(new Date(2026, 0, 1 + n, 12));
}
export function weekNumber(key) {
  const [y, m, d] = weekKey(parseDayKey(key)).split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - WEEK0) / (7 * DAY));
}
export function mondayOfWeek(n) {
  return dayKey(new Date(2025, 11, 29 + 7 * n, 12));
}

function check(inRange, what) {
  if (!inRange) throw new RangeError("progress code: " + what + " out of range");
}

// stats: { track: "beginner"|"moderate", week, letters: [index in the course collection], minutes, days, last (days since 2026-01-01 or null) }
export function encode(stats) {
  const s = stats;
  check(s.track === "beginner" || s.track === "moderate", "track");
  check(Number.isInteger(s.week) && s.week >= 0 && s.week < 1024, "week");
  check(Number.isInteger(s.minutes) && s.minutes >= 0 && s.minutes <= 511, "minutes");
  check(Number.isInteger(s.days) && s.days >= 0 && s.days <= 7, "days");
  check(s.last === null || (Number.isInteger(s.last) && s.last >= 0 && s.last <= 4094), "last practice");
  let mask = 0n;
  for (const i of s.letters) { check(Number.isInteger(i) && i >= 0 && i < 33, "letter"); mask |= 1n << BigInt(i); }
  const vals = { ver: VERSION, track: s.track === "moderate" ? 1 : 0, week: s.week, minutes: s.minutes, days: s.days, last: s.last === null ? 0 : s.last + 1 };
  let big = 0n;
  for (const [name, bits] of FIELDS) {
    const v = name === "letters" ? mask : BigInt(vals[name]);
    big = (big << BigInt(bits)) | v;
  }
  const digits = [];
  for (let i = 13; i >= 0; i--) digits.push(Number((big >> BigInt(5 * i)) & 31n));
  let t = 0;
  for (const d of digits) t = step(t, d);
  digits.push(mulx(t)); // step(t, mulx(t)) = 0
  return digits.map((d) => ALPHABET[d]).join("");
}

export function format(code) {
  return (code.match(/.{1,5}/g) || []).join("-");
}

export function clean(text) {
  return String(text || "").toUpperCase().replace(/[\s-]/g, "");
}

// Returns { ok: true, stats } or { ok: false, why: "length" | "chars" | "check" | "version" }.
export function decode(text) {
  const code = clean(text);
  if (code.length !== CODE_LEN) return { ok: false, why: "length" };
  const digits = [];
  for (const ch of code) {
    const d = ALPHABET.indexOf(ch);
    if (d < 0) return { ok: false, why: "chars" };
    digits.push(d);
  }
  let t = 0;
  for (const d of digits) t = step(t, d);
  if (t !== 0) return { ok: false, why: "check" };
  let big = 0n;
  for (let i = 0; i < 14; i++) big = (big << 5n) | BigInt(digits[i]);
  const out = {};
  for (let i = FIELDS.length - 1; i >= 0; i--) {
    const [name, bits] = FIELDS[i];
    out[name] = big & ((1n << BigInt(bits)) - 1n);
    big >>= BigInt(bits);
  }
  if (Number(out.ver) !== VERSION) return { ok: false, why: "version" };
  const letters = [];
  for (let i = 0; i < 33; i++) if ((out.letters >> BigInt(i)) & 1n) letters.push(i);
  const last = Number(out.last);
  return {
    ok: true,
    stats: {
      track: Number(out.track) ? "moderate" : "beginner",
      week: Number(out.week),
      letters,
      minutes: Number(out.minutes),
      days: Number(out.days),
      last: last === 0 ? null : last - 1,
    },
  };
}

// Letters this child has steady: known at the check, or 2 of 4 ring parts full.
export function masteredIndexes(slot, course) {
  const out = [];
  for (const u of course.units) {
    const us = slot.units && slot.units[u.id];
    if (!us) continue;
    if (us.known || ringSegments(us.rings).reduce((a, b) => a + b, 0) >= 2) {
      const i = course.collection.indexOf(u.upper);
      if (i >= 0) out.push(i);
    }
  }
  return out.sort((a, b) => a - b);
}

// This week's numbers for one child, from what is stored on this device.
export function weeklyStats(slot, course, now = new Date()) {
  const monday = weekKey(now);
  const days = (slot.days || []).filter((k) => k >= monday && k <= addDaysKey(monday, 6));
  const all = (slot.days || []).slice().sort();
  return {
    track: course.track === "moderate" ? "moderate" : "beginner",
    week: weekNumber(dayKey(now)),
    letters: masteredIndexes(slot, course),
    minutes: Math.min(511, weekMinutes(slot, monday)),
    days: new Set(days).size,
    last: all.length ? Math.max(0, Math.min(4094, dayNumber(all[all.length - 1]))) : null,
  };
}
