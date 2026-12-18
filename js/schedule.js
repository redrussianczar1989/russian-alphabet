// Spaced review. Wraps ts-fsrs 6.0.1 (vendor/ts-fsrs/index.umd.js, global FSRS).
// Real names checked in that package: DefaultScheduler(config) (async), scheduler.newCard({now, cardId}),
// scheduler.review({card, grade, now}) -> { card, revlog }, Rating.{Again,Hard,Good,Easy},
// card fields dueAt, lastReviewAt, scheduledDays, state, stability, difficulty, reps, lapses,
// scheduler.model.forgettingCurve(card, elapsedDays), scheduler.chrono.difference(from, to).

let sched = null;
let F = null;

// Scored games first, in the order new items are introduced. say and blend are not scored:
// they have no cards, so the queue never holds them; the session plays them as a short bonus.
export const GAME_ORDER = ["hear", "write", "pic", "syl", "blend", "say"];

export async function initScheduler(fsrs = globalThis.FSRS) {
  F = fsrs;
  // FSRS-6 with no short steps: Again 1 day, Hard 2, Good 3, Easy 8 for a new card,
  // so the first review lands 1 to 3 days after class. Fuzz off so results repeat.
  sched = await F.DefaultScheduler({
    version: "FSRS-6",
    desiredRetention: 0.9,
    enableShortTerm: false,
    enableFuzz: false,
    maximumInterval: 180,
  });
  return sched;
}

const GRADE = () => ({ again: F.Rating.Again, hard: F.Rating.Hard, good: F.Rating.Good, easy: F.Rating.Easy });

function revive(c) {
  return Object.assign({}, c, {
    dueAt: new Date(c.dueAt),
    lastReviewAt: c.lastReviewAt ? new Date(c.lastReviewAt) : null,
  });
}

function plain(c) {
  return Object.assign({}, c, {
    dueAt: new Date(c.dueAt).toISOString(),
    lastReviewAt: c.lastReviewAt ? new Date(c.lastReviewAt).toISOString() : null,
  });
}

export function newCard(key, now = new Date()) {
  return plain(sched.newCard({ now, cardId: key }));
}

// rating: "again" | "hard" | "good" | "easy". Returns the new stored card (dates as text).
export function review(card, rating, now = new Date()) {
  const base = card || newCard("x", now);
  const out = sched.review({ card: revive(base), grade: GRADE()[rating], now });
  const next = plain(out.card);
  next.last = rating;
  return next;
}

export function isDue(card, now = new Date()) {
  return !!card && new Date(card.dueAt).getTime() <= now.getTime();
}

export function retrievability(card, now = new Date()) {
  if (!card || !card.lastReviewAt) return 1;
  const elapsed = sched.chrono.difference(new Date(card.lastReviewAt), now);
  return sched.model.forgettingCurve(revive(card), Math.max(0, elapsed));
}

// A card is "shaky" when it has lapsed and was not answered well last time,
// or when the chance of remembering it has dropped below 80 percent.
export function isShaky(card, now = new Date()) {
  if (!card || !card.reps) return false;
  if (card.last === "again") return true;
  if (card.lapses > 0 && card.last !== "good" && card.last !== "easy") return true;
  return retrievability(card, now) < 0.8;
}

// Which items does a session hold? Pure: no clock, no storage.
// items: [{key, game, unit (order number of the letter it belongs to)}] for everything unlocked.
// cards: { key: storedCard }. Due cards first (earliest due first), then new ones,
// at most `newPerLetter` new items per letter, all rounded out to `max` items.
export function buildQueue(items, cards, now, { max = 10, newPerLetter = 2 } = {}) {
  const due = items
    .filter((it) => cards[it.key] && isDue(cards[it.key], now))
    .sort((a, b) => new Date(cards[a.key].dueAt) - new Date(cards[b.key].dueAt));
  const queue = due.slice(0, max);
  if (queue.length >= max) return queue;
  const byLetter = new Map();
  for (const it of items) {
    if (cards[it.key]) continue;
    if (!byLetter.has(it.unit)) byLetter.set(it.unit, []);
    byLetter.get(it.unit).push(it);
  }
  const letters = [...byLetter.keys()].sort((a, b) => a - b);
  const picks = letters.map((l) =>
    byLetter.get(l)
      .sort((a, b) => GAME_ORDER.indexOf(a.game) - GAME_ORDER.indexOf(b.game))
      .slice(0, newPerLetter)
  );
  for (let round = 0; round < newPerLetter && queue.length < max; round++) {
    for (const p of picks) {
      if (p[round] && queue.length < max) queue.push(p[round]);
    }
  }
  return queue;
}
