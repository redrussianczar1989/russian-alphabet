// Book-order lessons, weekly reviews and replayable challenges. The teacher code sets the last open week.
import { addDaysKey } from "./score.js";

export const GOAL_DEFAULT = 30; // minutes per day

// ----- student ID: B01-B20 (beginner class) or M01-M20 (moderate class). No name, kept on this device only -----
export const ID_RE = /^([BM])(0[1-9]|1[0-9]|20)$/;
export const normalizeId = (s) => String(s == null ? "" : s).replace(/\s+/g, "").toUpperCase();
export const isValidId = (s) => ID_RE.test(normalizeId(s));
export function classForId(s) {
  const m = ID_RE.exec(normalizeId(s));
  return m ? (m[1] === "B" ? "beginner" : "moderate") : null;
}

// ----- the path -----
export const lessonId = (uid) => "l:" + uid;
export const reviewId = (weekId) => "r:" + weekId;

// Every node, in book order. week is 1-based.
export function buildPath(course) {
  const nodes = [];
  course.weeks.forEach((w, i) => {
    for (const uid of w.units) nodes.push({ id: lessonId(uid), type: "lesson", week: i + 1, uid });
    nodes.push({ id: reviewId(w.id), type: "review", week: i + 1, weekId: w.id });
    nodes.push({ id: "c:" + w.id, type: "challenge", week: i + 1, weekId: w.id });
  });
  return nodes;
}

// The words a week teaches, in book order (the moderate course names them per week; the beginner course by letter).
export function weekWordIds(course, week) {
  const w = course.weeks[week - 1];
  if (!w) return [];
  if ((w.words || []).length) return [...w.words];
  const out = [];
  for (const uid of w.units) for (const id of course.unitById[uid].words) if (!out.includes(id)) out.push(id);
  return out;
}

// The saved path state of one child's slot, with every field present.
export function pathState(slot) {
  const p = slot.path && typeof slot.path === "object" ? slot.path : (slot.path = {});
  if (!Array.isArray(p.done)) p.done = [];
  if (!p.misses || typeof p.misses !== "object") p.misses = {};
  if (!p.lessons || typeof p.lessons !== "object") p.lessons = {};
  if (!Array.isArray(p.cel)) p.cel = [];
  return p;
}

// The original lesson id still represents Meet on every existing device.
export const levelId = (node, level) => level === 1 ? node.id : node.id + "/" + level;
export function levelsDone(node, done) {
  let count = 0;
  while (count < 5 && done.includes(levelId(node, count + 1))) count++;
  return count;
}

export function levelOpen(node, done, level) {
  return Number.isInteger(level) && level >= 1 && level <= Math.min(5, levelsDone(node, done) + 1);
}

export function nodeStates(nodes, done, unlockedWeek) {
  const next = nextNode(nodes, done, unlockedWeek);
  return nodes.map(node => {
    if (node.week > unlockedWeek) return "locked";
    if (done.includes(node.id)) return "done";
    return node === next ? "current" : "locked";
  });
}

export function nextNode(nodes, done, unlockedWeek) {
  for (const week of new Set(nodes.map(node => node.week))) {
    if (week > unlockedWeek) break;
    const group = nodes.filter(node => node.week === week);
    for (let level = 1; level <= 5; level++) {
      const lesson = group.find(node => node.type === "lesson" && !done.includes(levelId(node, level)));
      if (lesson) return lesson;
    }
    const activity = group.find(node => node.type !== "lesson" && !done.includes(node.id));
    if (activity) return activity;
  }
  return null;
}

// Reward wins continue only when the normal path points to another lesson; reviews and locked weeks return Home.
export function nextLessonAfterWin(nodes, done, unlockedWeek) {
  const next = nextNode(nodes, done, unlockedWeek);
  return next?.type === "lesson" ? next : null;
}

export function pathStatus(nodes, done, unlockedWeek) {
  if (nextNode(nodes, done, unlockedWeek)) return "go";
  return nodes.every(n => done.includes(n.id)) ? "finished" : "wait";
}

export function minutesToday(slot, today) {
  return (slot.secs?.[today] || 0) / 60;
}

// ----- weak words (week review) -----
// Words the child missed in the week, most missed first (a tie keeps book order), then the rest in book order.
export function weakOrder(wordIds, misses) {
  const m = misses || {};
  const idx = new Map(wordIds.map((id, i) => [id, i]));
  const weak = wordIds.filter((id) => (m[id] || 0) > 0).sort((a, b) => (m[b] - m[a]) || (idx.get(a) - idx.get(b)));
  return { weak, all: [...weak, ...wordIds.filter((id) => !(m[id] > 0))] };
}

export function recordMiss(slot, wordId) {
  const p = pathState(slot);
  p.misses[wordId] = (p.misses[wordId] || 0) + 1;
}
export function clearMisses(slot, wordIds) {
  const p = pathState(slot);
  for (const id of wordIds) delete p.misses[id];
}

// ----- daily goal ring -----
export function lessonsToday(slot, today) { return pathState(slot).lessons[today] || 0; }
export function goalFill(done, goal = GOAL_DEFAULT) { return goal > 0 ? Math.max(0, Math.min(1, done / goal)) : 0; }

// ----- streak in days, ending today (or yesterday: the day is not over yet) -----
export function dayStreak(days, today) {
  const have = new Set(days);
  let k = have.has(today) ? today : addDaysKey(today, -1);
  let n = 0;
  while (have.has(k)) { n++; k = addDaysKey(k, -1); }
  return n;
}

// ----- milestones: keys not celebrated yet. "week:N" when all of week N's nodes are done, "all" when every letter lesson
// is done, "streak3" / "streak7" at those many days in a row. -----
export function newMilestones(nodes, p, days, today) {
  const have = new Set(p.done);
  const out = [];
  const weeks = [...new Set(nodes.map((n) => n.week))];
  for (const w of weeks) if (nodes.filter((n) => n.week === w).every((n) => have.has(n.id))) out.push("week:" + w);
  if (nodes.filter((n) => n.type === "lesson").every((n) => have.has(n.id))) out.push("all");
  const s = dayStreak(days, today);
  if (s >= 3) out.push("streak3");
  if (s >= 7) out.push("streak7");
  return out.filter((k) => !p.cel.includes(k));
}

// The text key to show for the most important new milestone.
export function milestoneRank(keys) {
  if (keys.includes("all")) return "all";
  const w = keys.filter((k) => k.startsWith("week:"));
  if (w.length) return w[w.length - 1];
  if (keys.includes("streak7")) return "streak7";
  return keys.includes("streak3") ? "streak3" : null;
}

// Marks a node done and returns the milestone keys that are new (and remembers them as celebrated).
export const levelPassed = (level, stars) => level < 5 || stars >= 2;

export function completeNode(slot, nodes, node, today, level = 1, stars = 0) {
  const p = pathState(slot);
  if (node.type === "lesson" && (!levelOpen(node, p.done, level) || !levelPassed(level, stars))) return [];
  const id = levelId(node, level);
  if (!p.done.includes(id)) p.done.push(id);
  p.lessons[today] = (p.lessons[today] || 0) + 1;
  if (!slot.days.includes(today)) slot.days.push(today);
  const fresh = newMilestones(nodes, p, slot.days, today);
  p.cel.push(...fresh);
  return fresh;
}

// Which games a lesson plays, in a fixed order, by class. Younger games for the beginner class; for the moderate class
// three of the seven older games, rotating with the lesson number (always the same for the same lesson), then the two
// translation games for both. index is the node's place in the path (0-based).
export function lessonGames(track, youngerIds, olderIds, translateIds, index, reviewNode = false) {
  const first = track === "moderate"
    ? [0, 2, 4].slice(0, reviewNode ? 2 : 3).map((k) => olderIds[(index + k) % olderIds.length])
    : reviewNode ? [] : youngerIds;
  return [...first, ...translateIds];
}
