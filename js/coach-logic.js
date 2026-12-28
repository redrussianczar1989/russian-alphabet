// Teacher's choices: which line to say, which missed letters to bring back, the parent tip. Pure: no DOM, no storage.

// Copied from samples/teacher-look-2026-12-24/WORDING.md section 4 (class-only greetings left out).
// c_back2, c_week2 and c_bye1 carry the newer wording from correction C13 of the package 3 brief.
export const LINES = {
  c_hello1: { ru: "Привет! Давай знакомиться!", en: "Hi! Let's get to know each other!" },
  c_back1: { ru: "Привет! Мы снова вместе!", en: "Hi! We're together again!" },
  c_back2: { ru: "Рада видеть тебя снова!", en: "Glad to see you again!" },
  c_back3: { ru: "Давай вспомним буквы!", en: "Let's remember the letters!" },
  c_new1: { ru: "Сегодня у нас новая буква!", en: "Today we have a new letter!" },
  c_new2: { ru: "Давай познакомимся с новой буквой!", en: "Let's meet a new letter!" },
  c_new3: { ru: "Смотри, какая буква!", en: "Look, what a letter!" },
  c_rep1: { ru: "Посмотри на букву.", en: "Look at the letter." },
  c_rep2: { ru: "Послушай, как она звучит.", en: "Hear how it sounds." },
  c_rep3: { ru: "А теперь повтори за мной!", en: "Now say it after me!" },
  c_ret1: { ru: "Эта буква снова здесь!", en: "This letter is here again!" },
  c_ret2: { ru: "Давай вспомним эту букву!", en: "Let's remember this letter!" },
  c_ret3: { ru: "Посмотрим на неё ещё раз.", en: "Let's look at it once more." },
  c_ret4: { ru: "Она вернулась! Узнаёшь?", en: "It's back! Do you know it?" },
  c_enc1: { ru: "Ничего, давай ещё раз!", en: "That's okay, once more!" },
  c_enc2: { ru: "Не спеши, подумай.", en: "Take your time, think." },
  c_enc3: { ru: "Послушай внимательно ещё раз.", en: "Listen carefully again." },
  c_enc4: { ru: "Давай попробуем вместе!", en: "Let's try together!" },
  c_hard1: { ru: "Ты очень стараешься!", en: "You are trying so hard!" },
  c_hard2: { ru: "Было трудно, а получилось!", en: "It was hard, and you did it!" },
  c_hard3: { ru: "Ты уже много знаешь!", en: "You already know a lot!" },
  c_hard4: { ru: "Вот это здорово!", en: "Now that's great!" },
  c_lvl_meet: { ru: "Вот мы и познакомились!", en: "Now we know each other!" },
  c_lvl_words: { ru: "Ты уже знаешь новые слова!", en: "You know new words now!" },
  c_lvl_read: { ru: "Ты читаешь! Как здорово!", en: "You're reading! How great!" },
  c_lvl_build: { ru: "Слова собраны! Молодец!", en: "Words built! Well done!" },
  c_lvl_master: { ru: "Ты отлично знаешь эту букву!", en: "You know this letter very well!" },
  c_week1: { ru: "Целая неделя! Ты молодец!", en: "A whole week! Well done!" },
  c_week2: { ru: "Мы хорошо позанимались!", en: "We worked well!" },
  c_bye1: { ru: "До скорой встречи!", en: "Until next time!" },
  c_bye2: { ru: "До новых встреч!", en: "See you again!" },
  c_game_balloons: { ru: "Послушай и лопни шарик!", en: "Listen and pop the balloon!" },
  c_game_memory: { ru: "Открывай и ищи пары!", en: "Flip and find the pairs!" },
  c_game_train: { ru: "Поставь вагончики по порядку!", en: "Put the wagons in order!" },
  // draft, for Mom to check
  c_world1: { ru: "Новый мир открыт!", en: "A new world is open!" },
};

const POOLS = {
  hello: ["c_hello1"],
  back: ["c_back1", "c_back2", "c_back3"],
  new: ["c_new1", "c_new2", "c_new3"],
  listen: ["c_rep1", "c_rep2"],
  repeat: ["c_rep3"],
  return: ["c_ret1", "c_ret2", "c_ret3", "c_ret4"],
  miss: ["c_enc1", "c_enc2", "c_enc3", "c_enc4"],
  hard: ["c_hard1", "c_hard2", "c_hard3", "c_hard4"],
  level1: ["c_lvl_meet"],
  level2: ["c_lvl_words"],
  level3: ["c_lvl_read"],
  level4: ["c_lvl_build"],
  level5: ["c_lvl_master"],
  week: ["c_week1", "c_week2"],
  bye: ["c_bye1", "c_bye2"],
  world: ["c_world1"],
};

// Returns a line id, or null for an unknown moment.
export function pickLine(moment, { last, rand = Math.random } = {}) {
  if (!Object.hasOwn(POOLS, moment)) return null;
  const pool = POOLS[moment];
  const choices = pool.length > 1 ? pool.filter((id) => id !== last) : pool;
  return choices[Math.min(choices.length - 1, Math.floor(rand() * choices.length))];
}

// Letters with 2 or more misses in their last 5 answers: most misses first, ties in the order of ids
// (unlockedIds is in course order). Only reads the slot.
function weakLetters(slot, ids) {
  return [...new Set(ids)]
    .map((id, order) => ({ id, order, misses: (slot?.units?.[id]?.answers || []).slice(-5).filter((ok) => !ok).length }))
    .filter((letter) => letter.misses >= 2)
    .sort((a, b) => b.misses - a.misses || a.order - b.order)
    .map((letter) => letter.id);
}

// Letters owed a return, longest-waiting first: the saved queue (slot.path.waiting), then newly weak letters.
function queue(slot, unlockedIds) {
  return [...new Set([...(slot?.path?.waiting || []), ...weakLetters(slot, unlockedIds)])];
}

// A queued letter still comes back if it has since improved. Letters not open now stay queued but are not returned.
export function returnLetters(slot, { unlockedIds = [], uid, max = 2 } = {}) {
  const open = new Set(unlockedIds);
  return queue(slot, unlockedIds).filter((id) => id !== uid && open.has(id)).slice(0, max);
}

// The new slot.path.waiting after a lesson that brought back the ids in `returned`. A returned letter that is
// still weak goes to the back of the line. Does not change the slot: the caller saves the result.
export function waitingAfter(slot, { unlockedIds = [], returned = [] } = {}) {
  const waiting = queue(slot, unlockedIds).filter((id) => !returned.includes(id));
  const again = weakLetters(slot, unlockedIds).filter((id) => returned.includes(id));
  return [...waiting, ...again];
}

// True when a right answer follows 2 or more misses in a row, anywhere in the list.
export function wasHard(answers = []) {
  let misses = 0;
  for (const ok of answers) {
    if (ok && misses >= 2) return true;
    misses = ok ? 0 : misses + 1;
  }
  return false;
}

export function parentTip(slot, course, { unlockedIds = [] } = {}) {
  const [uid] = weakLetters(slot, unlockedIds.filter((id) => course.unitById[id]));
  if (uid) return { kind: "practice", uid };
  const answered = Object.values(slot?.units || {}).some((state) => state?.answers?.length);
  return { kind: answered ? "praise" : "start" };
}
