// World rules: which of the three worlds a week belongs to and which are open. Pure: no DOM, no storage.

export const WORLDS = [
  { id: "train", n: 1, from: 1, to: 4 },
  { id: "river", n: 2, from: 5, to: 8 },
  { id: "space", n: 3, from: 9, to: 12 },
];

// A missing or out-of-range week is pulled into 1..12, so the first world is always open.
const clampWeek = (week) => Math.min(12, Math.max(1, Math.floor(Number(week)) || 1));

// Returns a world id.
export function worldOfWeek(week) {
  const w = clampWeek(week);
  return WORLDS.find((world) => w >= world.from && w <= world.to).id;
}

export function worldStates(unlockedWeek) {
  const w = clampWeek(unlockedWeek);
  return WORLDS.map((world) => ({ ...world, open: w >= world.from }));
}

// Returns the open world ids, first world first.
export function openWorlds(unlockedWeek) {
  return worldStates(unlockedWeek).filter((world) => world.open).map((world) => world.id);
}

export function newWorld(unlockedWeek, seen) {
  return openWorlds(unlockedWeek).filter((id) => id !== "train" && !seen?.includes(id)).pop() ?? null;
}

export function markSeen(seen, unlockedWeek) {
  return [...new Set([...(seen || []), ...openWorlds(unlockedWeek)])];
}
