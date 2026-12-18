// Pure helpers: no DOM, no storage. Tested by tests/check.py through node.
import { STRINGS, fmt } from "./strings.js";

// ---------- dates (local calendar days) ----------
const pad2 = (n) => String(n).padStart(2, "0");

export function dayKey(d) {
  return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
}

export function parseDayKey(k) {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

// Monday of the week that holds date d, as a day key.
export function weekKey(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0);
  const back = (x.getDay() + 6) % 7; // Monday = 0
  x.setDate(x.getDate() - back);
  return dayKey(x);
}

export function addDaysKey(k, n) {
  const d = parseDayKey(k);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}

// ---------- trace scoring ----------
// Grids are flat arrays of 0/1, length gw*gh, row by row.
export const TRACE_MIN_COVERAGE = 0.6; // design guess, tune with real children
export const TRACE_MAX_OUTSIDE = 0.5; // design guess, tune with real children

export function dilate(grid, gw, gh, r) {
  if (!r) return grid.slice();
  const out = new Array(grid.length).fill(0);
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      if (!grid[y * gw + x]) continue;
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < gw && ny < gh) out[ny * gw + nx] = 1;
        }
      }
    }
  }
  return out;
}

const count = (g) => g.reduce((a, b) => a + (b ? 1 : 0), 0);

// coverage: share of the model letter that the child's ink reaches (ink is widened by `reach` cells).
// outside: share of the child's ink that lies away from the model letter (model widened by `reach` cells).
export function scoreTrace(model, ink, gw, gh, reach = 1) {
  const nModel = count(model);
  const nInk = count(ink);
  if (nModel === 0 || nInk === 0) {
    return { coverage: 0, outside: nInk === 0 ? 0 : 1, good: false, empty: nInk === 0 };
  }
  const inkWide = dilate(ink, gw, gh, reach);
  const modelWide = dilate(model, gw, gh, reach);
  let hit = 0;
  for (let i = 0; i < model.length; i++) if (model[i] && inkWide[i]) hit++;
  let away = 0;
  for (let i = 0; i < ink.length; i++) if (ink[i] && !modelWide[i]) away++;
  const coverage = hit / nModel;
  const outside = away / nInk;
  return {
    coverage,
    outside,
    good: coverage >= TRACE_MIN_COVERAGE && outside <= TRACE_MAX_OUTSIDE,
    empty: false,
  };
}

// Score out of 100 where 100 means the try passes (both limits met). Used only to word the feedback.
export function traceScore(sc) {
  if (!sc || sc.empty) return 0;
  const a = sc.coverage / TRACE_MIN_COVERAGE;
  const b = (1 - sc.outside) / (1 - TRACE_MAX_OUTSIDE);
  return Math.round(100 * Math.max(0, Math.min(1, a, b)));
}
export const TRACE_CLOSE_POINTS = 15;
// "Close" only when the try is within 15 points of passing.
export function isCloseTrace(sc) {
  return !sc.good && traceScore(sc) >= 100 - TRACE_CLOSE_POINTS;
}

// Guide stages: 0 solid outline, 1 dotted outline, 2 start dot only, 3 nothing.
// Two good results in a row move up one stage; two misses in a row move down one.
export function updateStage(state, good) {
  let { stage = 0, goodRun = 0, missRun = 0 } = state || {};
  if (good) {
    goodRun++; missRun = 0;
    if (goodRun >= 2) { stage = Math.min(3, stage + 1); goodRun = 0; }
  } else {
    missRun++; goodRun = 0;
    if (missRun >= 2) { stage = Math.max(0, stage - 1); missRun = 0; }
  }
  return { stage, goodRun, missRun };
}

// ---------- ratings, stars, rings ----------
// Right on the first try = good, right on the second = hard, answer had to be shown = again.
export function ratingFromTries(correctOnTry) {
  if (correctOnTry === 1) return "good";
  if (correctOnTry === 2) return "hard";
  return "again";
}

export function starsFor(firstTryRight, total) {
  if (!total) return 0;
  const a = firstTryRight / total;
  if (a >= 0.9) return 3;
  if (a >= 0.6) return 2;
  return 1;
}

export const GAMES = ["hear", "write", "pic", "syl"];

// A ring segment fills when that game was answered right on 2 different days. Segments never empty.
export function addRingDay(days, key) {
  const list = Array.isArray(days) ? days : [];
  return list.includes(key) ? list : list.concat(key).slice(-30);
}

export function ringSegments(rings) {
  const r = rings || {};
  return GAMES.map((g) => (r[g] && r[g].length >= 2 ? 1 : 0));
}

// ---------- streak ----------
// Weeks in a row with at least 4 practice days. One free miss is held automatically and
// comes back after 4 good weeks. A week marked "no class" is skipped, never a miss.
// days: array of day keys with a finished session. noClass: array of week keys (Mondays).
export function computeStreak(days, noClass, todayKey, minDays = 4) {
  const perWeek = {};
  for (const k of new Set(days || [])) {
    const w = weekKey(parseDayKey(k));
    perWeek[w] = (perWeek[w] || 0) + 1;
  }
  const weeks = Object.keys(perWeek).sort();
  const thisWeek = weekKey(parseDayKey(todayKey));
  const skip = new Set(noClass || []);
  let streak = 0, best = 0, shield = 1, goodSince = 0, broken = false;
  if (weeks.length) {
    let w = weeks[0];
    while (w < thisWeek) {
      const n = perWeek[w] || 0;
      if (n >= minDays) {
        streak++; broken = false;
        if (!shield) { goodSince++; if (goodSince >= 4) { shield = 1; goodSince = 0; } }
      } else if (!skip.has(w)) {
        if (shield) { shield = 0; goodSince = 0; }
        else { streak = 0; broken = true; }
      }
      best = Math.max(best, streak);
      w = addDaysKey(w, 7);
    }
  }
  const nowDays = perWeek[thisWeek] || 0;
  const current = streak + (nowDays >= minDays ? 1 : 0);
  best = Math.max(best, current);
  return { streak: current, best, shield: shield === 1, daysThisWeek: nowDays, broken: broken && nowDays < minDays };
}

// ---------- adult gate ----------
export function makeGate(rand = Math.random) {
  const a = 12 + Math.floor(rand() * 8); // 12..19
  const b = 6 + Math.floor(rand() * 4); // 6..9
  return { a, b, text: fmt(STRINGS["gate.q"].en, { a, b }), answer: a + b };
}
