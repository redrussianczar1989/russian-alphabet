// Spoken classroom phrases (baya voice, audio/phr_<id>.mp3): game instructions, praise, try again, lesson start and end,
// path milestones. They go through the one shared audio player (audio.phrase), which waits for any letter, word or
// syllable clip that is playing and holds later clips until the phrase ends, so nothing overlaps.
// They obey the Sounds on / off switch. A missing clip is skipped quietly. No data is stored or sent.
import { getSound } from "./store.js";

// game id -> its instruction. "write" picks i_trace or i_memory inside the trace game.
export const INSTRUCTION = {
  hearbuild: "i_listen", code: "i_code", hear: ["i_listen", "i_hear"], pic: ["i_look", "i_pic"], syl: "i_syl", say: "i_say", blend: "i_blend", path: "i_path", startpic: "i_startpic",
  wheel: "i_wheel", hidden: "i_hidden", spell: "i_spell", stream: "i_stream", swap: "i_swap", missing: "i_missing",
  balloons: "c_game_balloons", memory: "c_game_memory", train: "c_game_train",
  sort: "i_sort", arrows: "i_arrows", board: "i_board", match: "i_match", mean: "i_mean",
  picbuild: "i_listen", findword: "i_listen", puzzle: "i_look",
};
// p_umnica is never used: the class is boys and girls. p_tak (streak) and p_poluch (game finished) have their own moments.
export const PRAISE = ["p_molodec", "p_pravilno", "p_otlichno", "p_verno", "p_zdorovo", "p_horosho", "p_bravo", "p_zamech"];
export const TRY = ["t_again", "t_lets"];
export const FAREWELL = ["e_bye", "e_poka", "e_bye2"];
export const MILESTONE = { all: "m_all", streak7: "m_7days", streak3: "m_3days" };

let aud = null;
let correct = 0; // all correct answers this game, including across misses
let right = 0; // correct answers in a row
let wrong = 0; // wrong answers in a row
const at = { p: -1, t: -1, e: -1 };

// A lesson with the teacher on screen sets this: coach(ok) may return her line for this answer, spoken instead of the usual clip.
let coach = null;
let kept = false; // her line is waiting: the end of the game must not drop it
export const setCoach = (fn) => { coach = fn; };

export const useAudio = (a) => { aud = a; correct = 0; right = 0; wrong = 0; kept = false; };

// Next clip of a pool, rotating from a random start so two in a row never match.
export function rotate(pool, key, rand = Math.random) {
  at[key] = at[key] < 0 ? Math.floor(rand() * pool.length) : (at[key] + 1) % pool.length;
  return pool[at[key]];
}

export function say(id) { // one id, or a list played in order
  if (!aud || !aud.phrase || !id || !getSound()) return;
  aud.phrase(id);
}

// lead: a line of the teacher's, spoken before the instruction as one list.
export const instruct = (game, lead) => say(lead ? [lead].concat(INSTRUCTION[game] || []) : INSTRUCTION[game]);

// After a correct answer: praise on the first and every third correct answer (on a fourth-answer streak: "Так держать!").
export function praise() {
  wrong = 0; right++; correct++;
  const line = coach?.(true);
  kept = !!line;
  if (line) return say(line);
  if (correct !== 1 && correct % 3 !== 0) return;
  say(right % 4 === 0 ? "p_tak" : rotate(PRAISE, "p"));
}

// After a wrong answer: "try again", and "think again" on the second miss in a row.
export function tryAgain() {
  right = 0; wrong++; kept = false;
  say(coach?.(false) || (wrong === 2 ? "t_think" : rotate(TRY, "t")));
}

// The game is over: drop the per-answer praise and speak "You did it!" after the applause.
export function dropPraise() { if (!wrong && !kept && aud && aud.cancelPhrase) aud.cancelPhrase(); }

// End of a path lesson: the milestone clip (or lesson / daily goal), then a goodbye.
// teacher: her own { level, week, bye } lines, each in place of the matching clip. Returns the ids it asked for.
export function lessonEnd(keys, goalReached, teacher = {}) {
  const key = keys.find((k) => k in MILESTONE);
  const week = keys.some((k) => k.startsWith("week:"));
  const ids = [keys.includes("all") ? "m_all" : week ? teacher.week || "m_week" : key ? MILESTONE[key] : goalReached ? "m_goal" : teacher.level || "m_lesson", teacher.bye || rotate(FAREWELL, "e")];
  say(ids);
  return ids;
}
