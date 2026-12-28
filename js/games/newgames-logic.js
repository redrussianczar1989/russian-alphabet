import { shuffle } from "../util.js";
import { buildWords } from "./hearbuild.js";

// Copied from the moderate vocabulary where both the beginner id and spelling match.
export const SPLITS = {
  arbuz: ["ар", "буз"],
  avtobus: ["ав", "то", "бус"],
  ananas: ["а", "на", "нас"],
  angel: ["ан", "гел"],
  utka: ["ут", "ка"],
  ukho: ["у", "хо"],
  ulitka: ["у", "лит", "ка"],
  udochka: ["у", "доч", "ка"],
  oblako: ["об", "ла", "ко"],
  mukha: ["му", "ха"],
  mysh: ["мышь"],
  myach: ["мяч"],
  sosna: ["сос", "на"],
  khleb: ["хлеб"],
  khomyak: ["хо", "мяк"],
  roza: ["ро", "за"],
  rama: ["ра", "ма"],
  ryba: ["ры", "ба"],
  shar: ["шар"],
  shapka: ["шап", "ка"],
  syr: ["сыр"],
  mylo: ["мы", "ло"],
  dynya: ["ды", "ня"],
  luna: ["лу", "на"],
  lisa: ["ли", "са"],
  nos: ["нос"],
  noga: ["но", "га"],
  noty: ["но", "ты"],
  kot: ["кот"],
  kasha: ["ка", "ша"],
  kit: ["кит"],
  papa: ["па", "па"],
  zima: ["зи", "ма"],
  zont: ["зонт"],
  mayka: ["май", "ка"],
  grusha: ["гру", "ша"],
  voda: ["во", "да"],
  dom: ["дом"],
  banan: ["ба", "нан"],
  babushka: ["ба", "буш", "ка"],
  zhaba: ["жа", "ба"],
  kon: ["конь"],
  palto: ["паль", "то"],
  yabloko: ["я", "бло", "ко"],
  yubka: ["юб", "ка"],
  yozhik: ["ё", "жик"],
  chasy: ["ча", "сы"],
  etazh: ["э", "таж"],
  eskimo: ["эс", "ки", "мо"],
  tsvetok: ["цве", "ток"],
  tsyplyonok: ["цып", "лё", "нок"],
  futbol: ["фут", "бол"],
  fonar: ["фо", "нарь"],
  shchenok: ["ще", "нок"],
  shchyotka: ["щёт", "ка"],
  shchit: ["щит"],
  podezd: ["подъ", "езд"],
  obyavlenie: ["объ", "яв", "ле", "ни", "е"],
  obyatiya: ["объ", "я", "ти", "я"],
};

export function splitFor(course, word) {
  const parts = word?.syllables ?? word?.pieces ?? SPLITS[word?.id];
  return Array.isArray(parts) && parts.every(p => typeof p === "string" && p.length) &&
    parts.join("") === word.text ? parts : null;
}

const clipFor = unit => unit.sound || "snd_" + unit.id;
// Keep close consonants and corresponding vowel sounds off the same listening board.
const closeSounds = ["бп", "вф", "гкх", "дт", "жшщ", "зсц", "чщ", "ая", "оё", "ую", "еэ", "иый"];
export function distinctSounds(a, b) {
  return a.upper !== b.upper && clipFor(a) !== clipFor(b) && !(a.say && a.say === b.say) &&
    !closeSounds.some(group => group.includes(a.lower) && group.includes(b.lower));
}

// The answer and its wrong letters for a listening question: no two on the board sound alike. Letters already met come first.
export function soundChoices(course, targetId, learned, count) {
  const picked = [course.unitById[targetId]];
  const rest = Object.keys(course.unitById).filter(id => !learned.includes(id));
  for (const id of [...shuffle(learned), ...shuffle(rest)]) {
    if (picked.length >= Math.max(3, count)) break;
    const unit = course.unitById[id];
    if (picked.every(p => distinctSounds(unit, p))) picked.push(unit);
  }
  return shuffle(picked).map(u => u.id);
}

export function balloonRounds({ course, unlockedIds, uid, optionCount = 3, rand = Math.random }) {
  const units = Object.values(course.unitById).filter(Boolean);
  const focus = units.find(u => u.id === uid);
  if (!focus || course.pending?.has(clipFor(focus))) return [];
  const others = shuffle(units.filter(u => distinctSounds(u, focus)), rand);
  if (!others.length) return [];
  const audible = others.filter(u => !course.pending?.has(clipFor(u)));
  audible.sort((a, b) => unlockedIds.includes(b.id) - unlockedIds.includes(a.id)); // letters met so far first
  const targets = [focus, ...audible.slice(0, 3)];
  return [targets[0], ...shuffle(targets.slice(1), rand)].map(target => {
    const choices = [target];
    for (const u of shuffle(units, rand)) {
      if (choices.length >= 4) break;
      if (choices.every(v => distinctSounds(u, v))) choices.push(u);
    }
    return { targetId: target.id, clip: clipFor(target),
      options: shuffle(choices, rand).map(u => ({ id: u.id, text: u.upper })) };
  });
}

function fits(unit, word) {
  return unit.contains ? word.text.includes(unit.lower) : word.text.startsWith(unit.lower);
}

function memoryPairs({ course, unlockedIds, uid, difficulty, rand = Math.random }) {
  const moderate = course.track === "moderate";
  const limit = difficulty === "hard" ? 6 : difficulty === "easy" ? 3 : 4;
  const openWords = new Set(course.words.map(w => w.id));
  const groups = [];
  const ids = shuffle([...new Set(unlockedIds)], rand);
  if (ids.includes(uid)) ids.unshift(...ids.splice(ids.indexOf(uid), 1));
  for (const id of ids) {
    const unit = course.unitById[id];
    if (!unit) continue;
    const candidates = shuffle(unit.words.filter(wid => openWords.has(wid)), rand)
      .map(wid => ({ unit, word: course.wordById[wid] }))
      .filter(({ word }) => word?.emoji && (moderate || (word.clear_start !== false && fits(unit, word))));
    if (moderate) groups.push(...candidates.map(pair => [pair]));
    else if (candidates.length) groups.push(candidates);
  }
  function compatible(a, b) {
    if (a.word.emoji === b.word.emoji || a.word.text === b.word.text || (a.word.en && a.word.en === b.word.en)) return false;
    return moderate || (!fits(a.unit, b.word) && !fits(b.unit, a.word));
  }
  // Pick at most one candidate per group. Backtrack if an ambiguous picture blocks a full board.
  const picked = [];
  function select(start, remaining) {
    if (!remaining) return true;
    for (let i = start; i <= groups.length - remaining; i++) {
      for (const candidate of groups[i]) {
        if (!picked.every(p => compatible(p, candidate))) continue;
        picked.push(candidate);
        if (select(i + 1, remaining - 1)) return true;
        picked.pop();
      }
    }
    return false;
  }
  for (let n = Math.min(limit, groups.length); n >= 3; n--) {
    if (select(0, n)) return picked;
  }
  return [];
}

export function memoryCards(args) {
  const moderate = args.course.track === "moderate";
  const cards = memoryPairs(args).flatMap(({ unit, word }) => {
    const base = { pairId: word.id, wordId: word.id, uid: unit.id };
    return [
      { ...base, key: word.id + ":cue", kind: moderate ? "word" : "letter", text: moderate ? word.text : unit.upper },
      { ...base, key: word.id + ":pic", kind: "picture", text: word.text },
    ];
  });
  return shuffle(cards, args.rand);
}

function trainWords({ course, unlockedIds }) {
  const words = buildWords(course, unlockedIds).map(w => course.wordById[w.id] || course.readById?.[w.id]);
  return words.filter(w => {
    const parts = splitFor(course, w);
    return parts && parts.length >= 2 && parts.length <= 4 && new Set(parts).size > 1;
  });
}

export function trainRounds({ course, unlockedIds, uid, rand = Math.random }) {
  const pool = shuffle(trainWords({ course, unlockedIds }), rand);
  if (pool.length < 3) return [];
  const letter = course.unitById[uid]?.lower;
  // The shuffle breaks ties between equally useful words for this lesson.
  if (letter) pool.sort((a, b) => Number(b.text.includes(letter)) - Number(a.text.includes(letter)));
  const syllables = Array.isArray(course.syllables) ? course.syllables : [];
  const clips = new Map(syllables.filter(s => typeof s?.text === "string" && s.clip && !course.pending?.has(s.clip))
    .map(s => [s.text.toLowerCase(), s.clip]));
  return pool.slice(0, 4).map(w => {
    const parts = splitFor(course, w).map(text => ({ text, clip: clips.get(text) || null }));
    const wagons = shuffle(parts.map(({ text }, index) => ({ key: w.id + ":" + index, text, index })), rand);
    if (wagons.every((v, i) => v.text === parts[i].text)) {
      const j = wagons.findIndex(v => v.text !== wagons[0].text);
      [wagons[0], wagons[j]] = [wagons[j], wagons[0]];
    }
    return { wordId: w.id, parts, wagons };
  });
}

export function ready(game, args) {
  if (game === "train") return trainWords(args).length >= 3;
  if (game === "memory") return memoryPairs({ ...args, difficulty: "easy", rand: () => 0 }).length >= 3;
  return game === "balloons" && balloonRounds({ ...args, rand: () => 0 }).length > 0;
}

// A repeated mistake on the same scored round or pair costs just one point.
export function tally(total) {
  const missed = new Set();
  return {
    miss: key => missed.add(key),
    clean: key => !missed.has(key),
    result: () => ({ ok: true, right: total - missed.size, total }),
  };
}

export function memoryTurn(first, second, seen, score) {
  const match = first.pairId === second.pairId;
  for (const card of [first, second]) {
    if (!match && seen.has(card.key)) score.miss(card.pairId);
    seen.add(card.key);
  }
  return match;
}

export function wagonFits(part, wagon) {
  return part.text === wagon.text;
}
