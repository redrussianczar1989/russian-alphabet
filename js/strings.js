// Every word the children, parents and teachers read. One place, two languages.
// Setting (this device only): localStorage "rsa.lang" = "en+ru" (default), "ru+en", "en" or "ru".
// Spoken clips are not changed by the setting. Russian: ty for children, vy for parents and teachers.
import { h } from "./util.js";

export const LANG_KEY = "rsa.lang";
export const LANGS = ["en+ru", "ru+en", "en", "ru"];
let memLang = null;

export function getLang() {
  let v = null;
  try { v = localStorage.getItem(LANG_KEY); } catch (e) { v = memLang; }
  return LANGS.includes(v) ? v : "en+ru";
}

export function setLang(v) {
  if (!LANGS.includes(v)) return;
  memLang = v;
  try { localStorage.setItem(LANG_KEY, v); } catch (e) { /* kept in memory only */ }
}

// "Hello {name}" with { name: "x" }.
export function fmt(text, vars) {
  return String(text).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] != null ? String(vars[k]) : m));
}

function entry(key) {
  const e = STRINGS[key];
  if (!e) throw new Error("No text for key " + key);
  return e;
}

// The lines to show for a key, in the order the setting asks for.
export function lines(key, vars, lang = getLang()) {
  const e = entry(key);
  const en = fmt(e.en, vars), ru = fmt(e.ru, vars);
  return lang === "en" ? [en] : lang === "ru" ? [ru] : lang === "ru+en" ? [ru, en] : [en, ru];
}

// A node: first line normal, second line smaller below it.
export function tr(key, vars) {
  const ls = lines(key, vars);
  return h("span", { class: "tr" }, ls.map((t, i) => h("span", { class: i ? "l2" : "l1" }, t)));
}

// Plain text for labels and hints: lines joined with a slash.
export function trText(key, vars) { return lines(key, vars).join(" / "); }

// Only the first line, for small labels such as day names.
export function trPrimary(key, vars) { return lines(key, vars)[0]; }

// Replace what is inside an element with the text for a key.
export function put(el, key, vars) {
  el.replaceChildren(tr(key, vars));
  return el;
}

export const STRINGS = {
  // ----- shared -----
  "ui.listen": { en: "Listen", ru: "Послушай" },
  "ui.stars": { en: "{n} of 3 stars", ru: "Звёзд: {n} из 3" },
  "ui.back": { en: "Back", ru: "Назад" },
  "ui.next": { en: "Next", ru: "Дальше" },
  "ui.continue": { en: "Continue", ru: "Продолжить" },
  "ui.start": { en: "Start", ru: "Начать" },
  "ui.home": { en: "Home", ru: "Домой" },
  "ui.gotit": { en: "Got it", ru: "Понятно" },
  "ui.teacher": { en: "Teacher", ru: "Учителю" },
  "ui.parents": { en: "Parents", ru: "Родителям" },
  "ui.privacy": { en: "Privacy", ru: "Конфиденциальность" },
  "boot.fail": { en: "The app could not start. {why}", ru: "Приложение не запустилось. {why}" },
  "lang.title": { en: "Language", ru: "Язык" },
  "lang.en+ru": { en: "English, then Russian", ru: "Сначала английский, потом русский" },
  "lang.ru+en": { en: "Russian, then English", ru: "Сначала русский, потом английский" },
  "lang.en": { en: "English only", ru: "Только английский" },
  "lang.ru": { en: "Russian only", ru: "Только русский" },

  // ----- grown up gate -----
  "gate.title": { en: "Grown ups", ru: "Для взрослых" },
  "gate.intro": { en: "For grown ups. Please answer to continue.", ru: "Это для взрослых. Ответьте, пожалуйста, чтобы продолжить." },
  "gate.q": { en: "What is {a} plus {b}?", ru: "Сколько будет {a} плюс {b}?" },
  "gate.answer": { en: "Answer", ru: "Ответ" },
  "gate.wrong": { en: "Not quite. Try this one.", ru: "Не совсем. Попробуйте этот пример." },

  // ----- pick a friend -----
  "avatar.friend": { en: "Friend {n}", ru: "Друг {n}" },
  "avatar.pick": { en: "Pick your friend", ru: "Выбери своего друга" },
  "avatar.legend": { en: "Your progress is saved on this device only. No names are needed.", ru: "Твой прогресс хранится только на этом устройстве. Имя вводить не нужно." },

  // ----- home -----
  "home.other": { en: "Choose a different friend", ru: "Выбрать другого друга" },
  "install.title": { en: "Add to Home Screen so progress is kept", ru: "Добавьте приложение на экран «Домой», чтобы прогресс сохранялся" },
  "install.step1": { en: "Tap the Share button, the square with an arrow.", ru: "Нажмите кнопку «Поделиться», это квадрат со стрелкой." },
  "install.step2": { en: "Then tap “Add to Home Screen”.", ru: "Затем выберите пункт «На экран “Домой”»." },
  "install.note": { en: "On iPhone and iPad: tap Share, then Add to Home Screen. An installed app keeps its data.", ru: "На iPhone и iPad: нажмите «Поделиться», затем «На экран “Домой”». Установленное приложение сохраняет данные." },
  "home.locked": { en: "The first week is locked. A grown up can enter the home code in the Parents area.", ru: "Первая неделя закрыта. Взрослый может ввести домашний код в разделе для родителей." },
  "home.check": { en: "Quick check", ru: "Быстрая проверка" },
  "home.play": { en: "Play", ru: "Играть" },
  "home.checkSub": { en: "A short check to see what you know.", ru: "Короткая проверка: что ты уже знаешь." },
  "home.waiting": { en: "{n} to practise today", ru: "На сегодня заданий: {n}" },
  "home.nothing": { en: "Nothing waiting today. Free play is below.", ru: "Сегодня заданий нет. Свободная игра ниже." },
  "home.review": { en: "Review cards", ru: "Повторить карточки" },
  "home.daysAria": { en: "Days practised this week", ru: "Дни занятий на этой неделе" },
  "home.run": { en: "Weeks in a row: {n}", ru: "Недель подряд: {n}" },
  "home.back": { en: "Welcome back! Start a new run this week.", ru: "С возвращением! Начни новую серию на этой неделе." },
  "home.start": { en: "Practise 4 days this week to start a run.", ru: "Позанимайся 4 дня на этой неделе, чтобы начать серию." },
  "home.best": { en: "Best: {n}", ru: "Лучший результат: {n}" },
  "home.last": { en: "Last time", ru: "В прошлый раз" },
  "home.letter": { en: "Letter {L}", ru: "Буква {L}" },
  "home.lockedLetter": { en: "Locked letter", ru: "Закрытая буква" },
  "home.myLetters": { en: "My letters", ru: "Мои буквы" },
  "home.ringLegend": { en: "Each ring has 4 parts: hear, write, picture, syllables. A part fills when you get it right on 2 different days.", ru: "В каждом кольце 4 части: слушать, писать, картинка, слоги. Часть закрашивается, когда ты отвечаешь верно в 2 разных дня." },
  "home.free": { en: "Free play", ru: "Свободная игра" },
  "home.freeLegend": { en: "Free play never changes your schedule.", ru: "Свободная игра не меняет твоё расписание." },
  "dot.0": { en: "M", ru: "П" },
  "dot.1": { en: "T", ru: "В" },
  "dot.2": { en: "W", ru: "С" },
  "dot.3": { en: "T", ru: "Ч" },
  "dot.4": { en: "F", ru: "П" },
  "dot.5": { en: "S", ru: "С" },
  "dot.6": { en: "S", ru: "В" },
  "day.0": { en: "Mon", ru: "Пн" },
  "day.1": { en: "Tue", ru: "Вт" },
  "day.2": { en: "Wed", ru: "Ср" },
  "day.3": { en: "Thu", ru: "Чт" },
  "day.4": { en: "Fri", ru: "Пт" },
  "day.5": { en: "Sat", ru: "Сб" },
  "day.6": { en: "Sun", ru: "Вс" },
  "game.hear": { en: "Hear and tap", ru: "Послушай и нажми" },
  "game.write": { en: "Write it", ru: "Напиши" },
  "game.pic": { en: "Picture and letter", ru: "Картинка и буква" },
  "game.syl": { en: "Read syllables", ru: "Читай слоги" },
  "game.say": { en: "Say it", ru: "Скажи" },
  "game.blend": { en: "Running boy", ru: "Бегущий мальчик" },
  "game.path": { en: "Letter path", ru: "Тропинка из букв" },
  "game.startpic": { en: "Which start with it?", ru: "Что начинается с буквы?" },
  "game.wheel": { en: "Word wheel", ru: "Колесо слов" },
  "game.hidden": { en: "Hidden letters", ru: "Спрятанные буквы" },
  "game.spell": { en: "Right spelling", ru: "Как правильно?" },
  "game.stream": { en: "Word stream", ru: "Слова в потоке" },
  "game.swap": { en: "Swap the syllables", ru: "Поменяй слоги" },
  "game.missing": { en: "Missing letter", ru: "Потерянная буква" },
  "game.sort": { en: "Sort the words", ru: "Разложи слова" },
  "game.code": { en: "Secret code", ru: "Тайный код" },
  "game.arrows": { en: "Follow the arrows", ru: "Иди по стрелкам" },
  "game.board": { en: "Letter board", ru: "Буквенная дорожка" },
  "board.intro": { en: "Roll the die and walk along the path. Answer right to stay on the square!", ru: "Брось кубик и иди по дорожке. Ответь правильно, чтобы остаться на клетке!" },
  "board.again": { en: "Roll again!", ru: "Бросай ещё раз!" },
  "board.roll": { en: "Roll", ru: "Бросить" },
  "board.rollAria": { en: "Roll the die", ru: "Бросить кубик" },
  "board.rolled": { en: "You rolled {n}!", ru: "Выпало {n}!" },
  "board.pts": { en: "Points: {p}", ru: "Очки: {p}" },
  "board.token": { en: "Your piece, square {n}", ru: "Твоя фишка, клетка {n}" },
  "board.cell": { en: "Square {n} of {m}", ru: "Клетка {n} из {m}" },
  "board.cellStart": { en: "Start square", ru: "Клетка «Старт»" },
  "board.cellFinish": { en: "Finish square", ru: "Клетка «Финиш»" },
  "board.cellStar": { en: "Square {n}: star, jump forward 3", ru: "Клетка {n}: звезда, прыжок вперёд на 3" },
  "board.picture": { en: "Picture {n}", ru: "Картинка {n}" },
  "board.q.hear": { en: "Listen. Which one did you hear?", ru: "Послушай. Что прозвучало?" },
  "board.q.read": { en: "Read the word. Find its picture.", ru: "Прочитай слово. Найди картинку." },
  "board.q.spell": { en: "Listen. How is it written?", ru: "Послушай. Как это слово пишется?" },
  "board.yes": { en: "Yes! You stay on this square.", ru: "Да! Ты остаёшься на этой клетке." },
  "board.no": { en: "Not quite. The answer is {a}. Back you go.", ru: "Не совсем. Правильно: {a}. Возвращайся назад." },
  "board.star": { en: "A star! Jump forward 3 squares!", ru: "Звезда! Прыгай вперёд на 3 клетки!" },
  "board.done": { en: "Finish! Hooray!", ru: "Финиш! Ура!" },
  "board.sumRolls": { en: "Rolls: {n}", ru: "Бросков: {n}" },
  "board.sumRight": { en: "Right answers: {n}", ru: "Верных ответов: {n}" },
  "board.sumPoints": { en: "Points: {n}", ru: "Очков: {n}" },
  "board.playAgain": { en: "Play again", ru: "Играть ещё раз" },

  // ----- older games (moderate class): text and emoji only -----
  "older.count": { en: "{n} of {m}", ru: "{n} из {m}" },
  "older.picture": { en: "Picture", ru: "Картинка" },
  "older.yes": { en: "Yes! {w}", ru: "Да! {w}" },
  "older.no": { en: "Not that one. Try again.", ru: "Не это. Попробуй ещё." },
  "spell.prompt": { en: "Which spelling is right?", ru: "Как слово пишется правильно?" },
  "stream.prompt": { en: "Find {n} hidden words. Tap the first and then the last letter of a word.", ru: "Найди спрятанные слова: {n}. Нажми на первую букву слова, потом на последнюю." },
  "stream.count": { en: "found {n} of {m}", ru: "нашли {n} из {m}" },
  "stream.last": { en: "Now tap the last letter of the word.", ru: "Теперь нажми на последнюю букву слова." },
  "stream.found": { en: "You found {w}! Keep looking.", ru: "Ты нашёл(а) слово {w}! Ищи дальше." },
  "stream.no": { en: "That is not a hidden word. Try again.", ru: "Тут нет спрятанного слова. Попробуй ещё." },
  "stream.done": { en: "You found every word!", ru: "Ты нашёл(а) все слова!" },
  "swap.prompt": { en: "The syllables are mixed up. Tap to swap them.", ru: "Слоги перепутались. Нажми, чтобы поменять их местами." },
  "swap.pick": { en: "Now tap the syllable to swap with.", ru: "Теперь нажми на слог, с которым хочешь поменяться." },
  "swap.done": { en: "You made the word {w}!", ru: "Получилось слово {w}!" },
  "missing.prompt": { en: "Which letter is missing?", ru: "Какой буквы не хватает?" },
  "missing.yes": { en: "Yes! The word is {w}.", ru: "Да! Это слово {w}." },
  "sort.prompt": { en: "Tap a word, then tap its box.", ru: "Нажми на слово, потом на его коробку." },
  "sort.pick": { en: "Now tap the box for this word.", ru: "Теперь нажми на коробку для этого слова." },
  "sort.first": { en: "Tap a word first.", ru: "Сначала нажми на слово." },
  "sort.no": { en: "Not that box. Try another one.", ru: "Не в эту коробку. Попробуй другую." },
  "sort.done": { en: "Every word is in its box!", ru: "Все слова лежат в своих коробках!" },
  "cat.animal": { en: "Animals", ru: "Животные" },
  "cat.person": { en: "People", ru: "Люди" },
  "cat.thing": { en: "Things", ru: "Вещи" },
  "cat.food": { en: "Food", ru: "Еда" },
  "cat.body": { en: "Body", ru: "Тело" },
  "code.decode": { en: "Read the shapes with the key. Which word is it?", ru: "Прочитай фигурки по ключу. Какое это слово?" },
  "code.encode": { en: "Write this word in the code. Tap the shapes in order.", ru: "Напиши это слово кодом. Нажимай на фигурки по порядку." },
  "code.key": { en: "The key", ru: "Ключ" },
  "colour.red": { en: "red", ru: "красный" },
  "colour.blue": { en: "blue", ru: "синий" },
  "colour.green": { en: "green", ru: "зелёный" },
  "colour.yellow": { en: "yellow", ru: "жёлтый" },
  "colour.purple": { en: "purple", ru: "фиолетовый" },
  "colour.orange": { en: "orange", ru: "оранжевый" },
  "shape.circle": { en: "circle", ru: "круг" },
  "shape.square": { en: "square", ru: "квадрат" },
  "shape.triangle": { en: "triangle", ru: "треугольник" },
  "shape.oval": { en: "oval", ru: "овал" },
  "shape.diamond": { en: "diamond", ru: "ромб" },
  "shape.hexagon": { en: "hexagon", ru: "шестиугольник" },
  "arrows.prompt": { en: "Start at the bold letter. Follow the arrows.", ru: "Начни с жирной буквы. Иди по стрелкам." },
  "arrows.start": { en: "Start letter", ru: "Первая буква" },
  "arrows.letter": { en: "Letter", ru: "Буква" },
  "arrows.board": { en: "Letters with arrows", ru: "Буквы со стрелками" },
  "arrows.no": { en: "Not that one. Follow the arrow.", ru: "Не эта. Иди по стрелке." },
  "arrows.pic": { en: "Which picture is this word?", ru: "Какая картинка подходит к слову?" },

  // ----- sound switch -----
  "sound.title": { en: "Sounds", ru: "Звуки" },
  "sound.on": { en: "Sounds on", ru: "Звуки включены" },
  "sound.off": { en: "Sounds off", ru: "Звуки выключены" },

  // ----- class choice -----
  "class.title": { en: "Class", ru: "Класс" },
  "class.beginner": { en: "Beginner", ru: "Начинающие" },
  "class.moderate": { en: "Moderate", ru: "Средний класс" },
  "home.olderSub": { en: "Four reading games for today", ru: "Сегодня четыре игры для чтения" },

  // ----- lesson, session, quick check -----
  "lesson.ready": { en: "Ready →", ru: "Дальше →" },
  "lesson.new": { en: "A new letter. Tap to listen.", ru: "Новая буква. Нажми, чтобы послушать." },
  "lesson.hear": { en: "Hear the sound", ru: "Послушать звук" },
  "lesson.syllables": { en: "Syllables", ru: "Слоги" },
  "session.backLetters": { en: "Back to my letters", ru: "К моим буквам" },
  "session.letter": { en: "Letter", ru: "Буква" },
  "session.title": { en: "Practice", ru: "Занятие" },
  "session.none": { en: "Nothing is waiting today. Great job! You can play a game any time from the home page.", ru: "Сегодня заданий нет. Молодец! В игры можно играть в любое время на главной странице." },
  "session.done": { en: "All done!", ru: "Всё готово!" },
  "session.summary": { en: "{r} of {n} right on the first try. Stars show how accurate you were.", ru: "С первого раза верно: {r} из {n}. Звёзды показывают, как точно ты отвечал(а)." },
  "session.unscored": { en: "Great practice!", ru: "Отличная тренировка!" },
  "place.title": { en: "Quick check", ru: "Быстрая проверка" },
  "place.intro": { en: "Let us see what you already know. There is no wrong answer here, we will learn the rest together.", ru: "Давай посмотрим, что ты уже знаешь. Неправильных ответов здесь не бывает, остальное мы выучим вместе." },
  "place.together": { en: "Let us learn these together.", ru: "Давай выучим их вместе." },
  "place.thanks": { en: "Thank you! Now we know where to start.", ru: "Спасибо! Теперь мы знаем, с чего начать." },

  // ----- games -----
  "hear.prompt": { en: "Listen, then tap the letter you hear.", ru: "Послушай и нажми на букву, которую слышишь." },
  "hear.yes": { en: "Yes! This is {L}.", ru: "Да! Это {L}." },
  "hear.this": { en: "This one is {L}.", ru: "Это {L}." },
  "hear.that": { en: "That one says {L}. Listen again.", ru: "Здесь звук {L}. Послушай ещё раз." },
  "pic.prompt": { en: "What is the first letter of this word?", ru: "С какой буквы начинается это слово?" },
  "pic.hear": { en: "Hear the word", ru: "Послушать слово" },
  "pic.yes": { en: "Yes! {w} starts with {L}.", ru: "Да! Слово «{w}» начинается с буквы {L}." },
  "pic.starts": { en: "{w} starts with {L}.", ru: "Слово «{w}» начинается с буквы {L}." },
  "pic.no": { en: "Not that one. Listen to the word again.", ru: "Не эта. Послушай слово ещё раз." },
  "path.prompt": { en: "Follow the letter {L} to the picture.", ru: "Иди по букве {L} к картинке." },
  "path.start": { en: "Start", ru: "Старт" },
  "path.goal": { en: "The picture", ru: "Картинка" },
  "path.shape": { en: "A shape", ru: "Фигурка" },
  "path.no": { en: "Not that one. Look for {L}.", ru: "Не эта. Ищи букву {L}." },
  "path.done": { en: "You found the way! {w}!", ru: "Ты нашёл(а) дорогу! {w}!" },
  "startpic.prompt": { en: "Tap every picture whose word starts with {L}.", ru: "Нажми на все картинки, слово которых начинается с буквы {L}." },
  "startpic.pic": { en: "Picture", ru: "Картинка" },
  "startpic.count": { en: "{n} of {m} found", ru: "Найдено: {n} из {m}" },
  "startpic.no": { en: "That word does not start with {L}. Try another.", ru: "Это слово не начинается с буквы {L}. Попробуй другое." },
  "startpic.done": { en: "You found them all!", ru: "Ты нашёл(а) все!" },
  "wheel.prompt": { en: "Spin the wheel and listen to each word.", ru: "Крутани колесо и послушай каждое слово." },
  "wheel.spin": { en: "Spin", ru: "Крутить" },
  "wheel.window": { en: "Hear the word again", ru: "Послушать слово ещё раз" },
  "wheel.count": { en: "{n} of {m} words heard", ru: "Услышано слов: {n} из {m}" },
  "wheel.done": { en: "You heard every word that starts with {L}!", ru: "Ты послушал(а) все слова на букву {L}!" },
  "hidden.prompt": { en: "Find {m} hidden {L}. Tap each one.", ru: "Найди спрятанные буквы {L}: {m}. Нажми на каждую." },
  "hidden.item": { en: "Letter in the picture", ru: "Буква в картинке" },
  "hidden.count": { en: "{n} of {m}", ru: "{n} из {m}" },
  "hidden.found": { en: "Yes! That is {L}.", ru: "Да! Это {L}." },
  "hidden.no": { en: "That is another letter. Keep looking for {L}.", ru: "Это другая буква. Ищи {L}." },
  "hidden.done": { en: "You found all of them!", ru: "Ты нашёл(а) все!" },
  "trace.memory": { en: "Write the letter from memory.", ru: "Напиши букву по памяти." },
  "trace.dot": { en: "Start at the dot and write the letter.", ru: "Начни с точки и напиши букву." },
  "trace.finger": { en: "Trace the letter with your finger.", ru: "Обведи букву пальцем." },
  "trace.clear": { en: "Clear", ru: "Стереть" },
  "trace.done": { en: "Done", ru: "Готово" },
  "trace.first": { en: "Write the letter first.", ru: "Сначала напиши букву." },
  "trace.yourLetter": { en: "Your letter", ru: "Твоя буква" },
  "trace.you": { en: "You", ru: "Ты" },
  "trace.model": { en: "Model", ru: "Образец" },
  "trace.nice": { en: "Yes! Nice {L}.", ru: "Да! Красивая буква {L}." },
  "trace.close": { en: "Close. Look at the model and try once more.", ru: "Почти. Посмотри на образец и попробуй ещё раз." },
  "trace.far": { en: "Let's try again. Look at the model.", ru: "Давай попробуем ещё раз. Посмотри на образец." },
  "trace.later": { en: "Here is the model. We will try again another day.", ru: "Вот образец. Мы попробуем ещё раз в другой день." },
  "syl.read": { en: "Read this out loud. Then listen to check.", ru: "Прочитай вслух. Потом послушай и проверь." },
  "syl.model": { en: "Listen to the model", ru: "Послушать образец" },
  "syl.iread": { en: "I read it", ru: "Я прочитал(а)" },
  "syl.listen": { en: "Listen, then tap what you hear.", ru: "Послушай и нажми на то, что услышишь." },
  "syl.yes": { en: "Yes! This is {t}.", ru: "Да! Это {t}." },
  "syl.this": { en: "This one is {t}.", ru: "Это {t}." },
  "syl.that": { en: "That one says {t}. Listen again.", ru: "Здесь написано {t}. Послушай ещё раз." },
  "say.prompt": { en: "Tap Record and say it. You have 4 seconds.", ru: "Нажми «Записать» и скажи это вслух. У тебя 4 секунды." },
  "say.record": { en: "Record", ru: "Записать" },
  "say.stop": { en: "Stop", ru: "Стоп" },
  "say.rec": { en: "Recording. Say it now!", ru: "Идёт запись. Говори!" },
  "say.compare": { en: "Listen to yourself, then to the model.", ru: "Послушай себя, потом образец." },
  "say.you": { en: "You", ru: "Ты" },
  "say.model": { en: "Model", ru: "Образец" },
  "say.again": { en: "Record again", ru: "Записать ещё раз" },
  "say.skip": { en: "Skip", ru: "Пропустить" },
  "say.ok": { en: "That's OK, let's keep going.", ru: "Ничего страшного, идём дальше." },
  "blend.prompt": { en: "Drag the runner from one letter to the other.", ru: "Перетащи бегуна от одной буквы к другой." },
  "blend.arrived": { en: "You did it! Listen to the sound.", ru: "У тебя получилось! Послушай, что вышло." },
  "blend.runner": { en: "Runner. Drag to the right.", ru: "Бегун. Потяни его вправо." },

  // ----- card review -----
  "review.title": { en: "Review", ru: "Повторение" },
  "review.none": { en: "No cards are waiting. Great job!", ru: "Карточек для повторения нет. Молодец!" },
  "review.prompt": { en: "Tap the card to hear it. Do you remember it?", ru: "Нажми на карточку и послушай. Ты это помнишь?" },
  "review.knew": { en: "I knew it", ru: "Я это знаю" },
  "review.not": { en: "Not yet", ru: "Пока нет" },
  "review.summary": { en: "You knew {k} of {n} cards.", ru: "Ты знаешь карточек: {k} из {n}." },

  // ----- teacher screen -----
  "teacher.title": { en: "Teacher: week {n}", ru: "Учитель: неделя {n}" },
  "teacher.weekTab": { en: "Week {n}", ru: "Неделя {n}" },
  "teacher.playSound": { en: "Play the sound", ru: "Включить звук" },
  "teacher.sound": { en: "Sound", ru: "Звук" },
  "teacher.held": { en: "Held sound", ru: "Протяжный звук" },
  "teacher.homeCode": { en: "Home code for week {n}", ru: "Домашний код недели {n}" },
  "teacher.codeLegend": { en: "Families type this in the Parents area. Placeholder code until the course is released.", ru: "Семьи вводят его в разделе для родителей. Пока это временный код, до выпуска курса." },
  "teacher.isUnlocked": { en: "Week {n} is unlocked", ru: "Неделя {n} открыта" },
  "teacher.unlock": { en: "Unlock week {n}", ru: "Открыть неделю {n}" },
  "teacher.noClass": { en: "No class this week (the streak skips it)", ru: "На этой неделе занятий нет (серия её пропустит)" },
  "teacher.reviewTitle": { en: "Card review", ru: "Повторение карточек" },
  "teacher.reviewAlways": { en: "Card review is on for every child on this course.", ru: "Повторение карточек включено для всех детей на этом курсе." },
  "teacher.reviewHelp": { en: "Card review shows one card at a time with two buttons. Switch it on for a child here.", ru: "Повторение показывает по одной карточке с двумя кнопками. Здесь его можно включить для ребёнка." },
  "teacher.sheetHelp": { en: "Paste each child's weekly code to see the whole class on one page.", ru: "Вставьте недельный код каждого ребёнка, и вы увидите весь класс на одной странице." },
  "teacher.openSheet": { en: "Open the teacher sheet", ru: "Открыть таблицу учителя" },

  // ----- teacher sheet -----
  "sheet.title": { en: "Teacher sheet", ru: "Таблица учителя" },
  "sheet.addTitle": { en: "Add a code", ru: "Добавить код" },
  "sheet.hint": { en: "Initials", ru: "Инициалы" },
  "sheet.labelAria": { en: "Initials", ru: "Инициалы" },
  "sheet.codeAria": { en: "Weekly code", ru: "Недельный код" },
  "sheet.add": { en: "Add", ru: "Добавить" },
  "sheet.empty": { en: "No rows yet. Type initials, paste a code and tap Add.", ru: "Пока строк нет. Введите инициалы, вставьте код и нажмите «Добавить»." },
  "sheet.col.label": { en: "Initials", ru: "Инициалы" },
  "sheet.col.week": { en: "Week of", ru: "Неделя с" },
  "sheet.col.letters": { en: "Letters", ru: "Буквы" },
  "sheet.col.minutes": { en: "Minutes", ru: "Минуты" },
  "sheet.col.days": { en: "Days", ru: "Дни" },
  "sheet.col.last": { en: "Last practice", ru: "Последнее занятие" },
  "sheet.col.flag": { en: "Note", ru: "Заметка" },
  "sheet.never": { en: "none", ru: "нет" },
  "sheet.noCode": { en: "No code this week", ru: "На этой неделе кода нет" },
  "sheet.badRow": { en: "This code cannot be read.", ru: "Этот код не читается." },
  "sheet.delete": { en: "Delete", ru: "Удалить" },
  "sheet.deleted": { en: "Row deleted.", ru: "Строка удалена." },
  "sheet.added": { en: "Saved.", ru: "Сохранено." },
  "sheet.needLabel": { en: "Please type initials first.", ru: "Сначала введите инициалы." },
  "sheet.badLength": { en: "That code has the wrong length. It should have 15 letters and digits. Check that you copied all of it.", ru: "В коде должно быть 15 букв и цифр. Проверьте, что вы скопировали его целиком." },
  "sheet.badChars": { en: "That code has a character that is not allowed. Check each letter and digit.", ru: "В коде есть недопустимый символ. Проверьте каждую букву и цифру." },
  "sheet.badCheck": { en: "That code does not look right. One letter or digit may be wrong. Please copy it again.", ru: "Код не прошёл проверку: возможно, где-то ошибка. Скопируйте его ещё раз." },
  "sheet.badVersion": { en: "That code is from a different version of the app.", ru: "Этот код из другой версии приложения." },
  "sheet.badFile": { en: "That file is not a teacher sheet from this app.", ru: "Это не таблица учителя из этого приложения." },
  "sheet.imported": { en: "Loaded {n} rows. Skipped: {k}.", ru: "Загружено строк: {n}. Пропущено: {k}." },
  "sheet.export": { en: "Save list to a file", ru: "Сохранить список в файл" },
  "sheet.import": { en: "Load list from a file", ru: "Загрузить список из файла" },
  "sheet.exported": { en: "The file was saved to your Downloads.", ru: "Файл сохранён в папку «Загрузки»." },
  "sheet.exportWarn": { en: "The file holds only the initials you typed and the codes. No names.", ru: "В файле только инициалы, которые вы ввели, и коды. Без имён." },

  // ----- parent screen -----
  "parent.title": { en: "Parents", ru: "Родителям" },
  "parent.progress": { en: "Progress", ru: "Прогресс" },
  "parent.days": { en: "Days practised this week", ru: "Дни занятий на этой неделе" },
  "parent.streak": { en: "Weeks in a row: {n} (4 days a week counts). Best: {b}.", ru: "Недель подряд: {n} (засчитывается 4 дня в неделю). Лучший результат: {b}." },
  "parent.letters": { en: "Letters", ru: "Буквы" },
  "parent.parts": { en: "{L}: {n} of 4 parts steady", ru: "{L}: закреплено частей: {n} из 4" },
  "parent.partsKnown": { en: "{L}: {n} of 4 parts steady (knew it at the check)", ru: "{L}: закреплено частей: {n} из 4 (знал(а) на проверке)" },
  "parent.shaky": { en: "Shaky letters to show the teacher", ru: "Буквы, которые стоит показать учителю" },
  "parent.noShaky": { en: "None right now.", ru: "Сейчас таких нет." },
  "parent.printNote": { en: "Word of Life for All Nations, Russian school. This report was made on this device and was not sent anywhere.", ru: "Word of Life for All Nations, русская школа. Этот отчёт создан на этом устройстве и никуда не отправлялся." },
  "parent.print": { en: "Print this page", ru: "Распечатать страницу" },
  "parent.pickFriend": { en: "Pick a friend on the first page to see progress.", ru: "Выберите друга на первой странице, чтобы увидеть прогресс." },
  "parent.loaded": { en: "Progress loaded. Friends restored: {n}.", ru: "Прогресс загружен. Восстановлено друзей: {n}." },
  "parent.saved": { en: "The file was saved to your Downloads. It stays on your device.", ru: "Файл сохранён в папку «Загрузки». Он остаётся на вашем устройстве." },
  "parent.keepTitle": { en: "Keep progress safe", ru: "Сохраните прогресс" },
  "parent.keepHelp": { en: "Some browsers erase saved data after a week without a visit. Save a copy to a file, and load it back if progress ever disappears. Nothing is sent anywhere.", ru: "Некоторые браузеры стирают данные, если неделю не заходить на сайт. Сохраните копию в файл и загрузите её обратно, если прогресс пропадёт. Ничего никуда не отправляется." },
  "parent.saveFile": { en: "Save progress to a file", ru: "Сохранить прогресс в файл" },
  "parent.loadFile": { en: "Load progress from a file", ru: "Загрузить прогресс из файла" },
  "parent.blocked": { en: "This browser is blocking saved data, so progress will be lost when the page closes.", ru: "Этот браузер блокирует сохранение данных, поэтому прогресс пропадёт, когда страница закроется." },
  "parent.erase": { en: "Erase this friend's progress", ru: "Стереть прогресс этого друга" },
  "parent.eraseAgain": { en: "Tap again to erase this friend's progress", ru: "Нажмите ещё раз, чтобы стереть прогресс этого друга" },
  "parent.privacy": { en: "Privacy note", ru: "О конфиденциальности" },
  "parent.badFile": { en: "That file is not a progress file.", ru: "Это не файл прогресса." },
  "parent.badFileApp": { en: "That file is not a progress file from this app.", ru: "Это не файл прогресса из этого приложения." },
  "home.codeTitle": { en: "Home code", ru: "Домашний код" },
  "home.codeHelp": { en: "The teacher gives a new code each week.", ru: "Учитель даёт новый код каждую неделю." },
  "home.codeAria": { en: "Home code", ru: "Домашний код" },
  "home.unlock": { en: "Unlock", ru: "Открыть" },
  "home.unlockedTo": { en: "Unlocked up to week {n}.", ru: "Открыты недели до {n} включительно." },
  "home.unlockedNone": { en: "Nothing unlocked yet.", ru: "Пока ничего не открыто." },
  "home.codeDone": { en: "Done. Weeks up to {n} are open.", ru: "Готово. Открыты недели до {n} включительно." },
  "home.codeBad": { en: "That code does not match. Ask the teacher.", ru: "Код не подошёл. Спросите у учителя." },
  "code.title": { en: "This week's code", ru: "Код этой недели" },
  "code.send": { en: "Send this week's code to your teacher.", ru: "Отправьте код этой недели учителю." },
  "code.copy": { en: "Copy", ru: "Скопировать" },
  "code.share": { en: "Share", ru: "Поделиться" },
  "code.copied": { en: "Copied.", ru: "Скопировано." },
  "code.copyFail": { en: "Could not copy. Press and hold the code to copy it.", ru: "Не удалось скопировать. Нажмите на код и удерживайте, чтобы скопировать." },
  "code.shareText": { en: "Weekly code: {code}", ru: "Недельный код: {code}" },
  "code.noName": { en: "The code holds no name. It holds only letters learned, minutes and days.", ru: "В коде нет имени. В нём только выученные буквы, минуты и дни." },
};
