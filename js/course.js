// Loads a course file and checks it, so a bad file fails loudly and early.
export async function loadCourse(url) {
  const res = await fetch(url, { cache: "no-cache" });
  if (!res.ok) throw new Error("Course file not found: " + url);
  return prepare(await res.json());
}

export function prepare(c) {
  const problems = validate(c);
  if (problems.length) throw new Error("Course file problem: " + problems.join("; "));
  c.unitById = Object.fromEntries(c.units.map((u) => [u.id, u]));
  c.wordById = Object.fromEntries(c.words.map((w) => [w.id, w]));
  c.sylById = Object.fromEntries(c.syllables.map((s) => [s.id, s]));
  c.reading = c.reading || [];
  c.readById = Object.fromEntries(c.reading.map((r) => [r.id, r]));
  c.pending = new Set(c.audio_pending || []); // clips not recorded yet: the app skips them quietly
  c.units.sort((a, b) => a.order - b.order);
  c.collection = c.collection || c.units.map((u) => u.upper); // the moderate course has no letter row of its own
  return c;
}

export function validate(c) {
  const bad = [];
  if (!c || c.schema !== 1) bad.push("schema must be 1");
  for (const k of ["course_id", "audio", "ui_clips", "weeks", "units", "words", "syllables"]) if (!c || c[k] == null) bad.push("missing " + k);
  if (bad.length) return bad;
  const unitIds = new Set(c.units.map((u) => u.id));
  for (const w of c.weeks) for (const id of w.units) if (!unitIds.has(id)) bad.push("week " + w.id + " names unknown unit " + id);
  const wordIds = new Set(c.words.map((w) => w.id));
  for (const u of c.units) for (const id of u.words) if (!wordIds.has(id)) bad.push("unit " + u.id + " names unknown word " + id);
  for (const w of c.words) if (!unitIds.has(w.first)) bad.push("word " + w.id + " has unknown first letter " + w.first);
  for (const w of c.weeks) for (const id of w.words || []) if (!wordIds.has(id)) bad.push("week " + w.id + " names unknown word " + id);
  for (const s of c.syllables) for (const id of s.parts) if (!unitIds.has(id)) bad.push("syllable " + s.id + " has unknown part " + id);
  for (const r of c.reading || []) for (const id of r.parts) if (!unitIds.has(id)) bad.push("reading word " + r.id + " has unknown part " + id);
  return bad;
}

// Every clip id the course uses. A word with no recording has no clip id and is left out.
export function clipIds(c) {
  const ids = new Set(Object.values(c.ui_clips));
  for (const u of c.units) for (const id of unitClips(u)) ids.add(id);
  for (const w of c.words) ids.add(w.clip);
  for (const s of c.syllables) ids.add(s.clip);
  for (const r of c.reading || []) ids.add(r.clip);
  return [...ids].filter(Boolean);
}

// The moderate class plays the reading games (text and emoji only, no recorded voice).
export const isModerate = (c) => !!c && c.track === "moderate";

// The moderate class opens a weekly word set (weeks[i].words in the course file). openWordIds gives the ids open once
// week n is unlocked (weeks 1..n, cumulative).
export function openWordIds(c, week) {
  const ids = [];
  for (let i = 0; i < Math.min(week, c.weeks.length); i++) ids.push(...(c.weeks[i].words || []));
  return ids;
}

// A copy of a moderate course holding only the open words, for the games to play with: the words, each letter's own
// word list and the categories that still have a word. all_words keeps the whole list, so a wrong spelling is never
// any course word. A course whose weeks name no words (the beginner class) comes back as it is.
export function openView(c, week) {
  if (!c.weeks.some((w) => (w.words || []).length)) return c;
  const open = new Set(openWordIds(c, week));
  const words = c.words.filter((w) => open.has(w.id));
  const units = c.units.map((u) => Object.assign({}, u, { words: u.words.filter((id) => open.has(id)) }));
  return Object.assign({}, c, {
    words,
    all_words: c.all_words || c.words,
    units,
    unitById: Object.fromEntries(units.map((u) => [u.id, u])),
    categories: c.categories.filter((k) => words.some((w) => w.category === k)),
  });
}

// Units open for a given unlocked week (weeks 1..n).
export function unlockedUnitIds(c, week) {
  const ids = [];
  for (let i = 0; i < Math.min(week, c.weeks.length); i++) ids.push(...c.weeks[i].units);
  return ids;
}

// A letter's own clips, in play order: the short sound, then the held sound. The soft and hard signs have only a
// spoken name (no held sound), so a missing clip is left out and nothing is requested for it.
export const unitClips = (unit) => [unit.sound, unit.long].filter(Boolean);

// The syllables shown on a letter's lesson card: they contain this letter and every other part is a letter
// with a lower order (already learned). Letter A has none yet. Order follows the course file.
export function lessonSyllables(c, unit) {
  return c.syllables.filter((s) => s.parts.includes(unit.id) && s.parts.every((p) => p === unit.id || c.unitById[p].order < unit.order));
}
