// Shared by the reward games: repeatable dice, fixed small steps, and the one door to the next lesson. No DOM, no clock.
export const TICK = 1 / 120;

// Small repeatable dice.
export function dice(seed) {
  let a = (Number(seed) || 0) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Fixed small steps inside, so 30, 60 and 120 frames a second play the same. A long frame is clamped.
export function steps(run, dt, tick) {
  run.rest += Math.min(0.1, Math.max(0, Number(dt) || 0));
  while (run.rest >= TICK - 1e-9) { run.rest -= TICK; tick(run); }
  return run;
}

// The one door to the next lesson: opens once, and never after cleanup.
export function makeExit(onWin = () => {}) {
  let open = true;
  return {
    go() { if (!open) return false; open = false; onWin(); return true; },
    close() { open = false; },
    get open() { return open; },
  };
}
