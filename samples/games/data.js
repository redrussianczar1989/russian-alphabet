(function () {
  "use strict";

  const words = [
    { id: "arbuz", text: "арбуз", en: "watermelon", clip: "w_arbuz", pic: "arbuz.svg" },
    { id: "utka", text: "утка", en: "duck", clip: "w_utka", pic: "utka.svg" },
    { id: "mukha", text: "муха", en: "fly", clip: "w_mukha", pic: "mukha.svg" },
    { id: "roza", text: "роза", en: "rose", clip: "w_roza", pic: "roza.svg" },
    { id: "banan", text: "банан", en: "banana", clip: "w_banan", pic: "banan.svg" },
    { id: "dom", text: "дом", en: "house", clip: "w_dom", pic: "dom.svg" },
    { id: "avtobus", text: "автобус", en: "bus", clip: "w_avtobus", pic: "avtobus.svg" },
    { id: "ananas", text: "ананас", en: "pineapple", clip: "w_ananas", pic: "ananas.svg" },
    { id: "oblako", text: "облако", en: "cloud", clip: "w_oblako", pic: "oblako.svg" },
    { id: "ogurets", text: "огурец", en: "cucumber", clip: "w_ogurets", pic: "ogurets.svg" },
    { id: "kasha", text: "каша", en: "porridge", clip: "w_kasha" },
    { id: "khomyak", text: "хомяк", en: "hamster", clip: "w_khomyak" }
  ];

  const letters = [
    { id: "a", upper: "А", lower: "а", clip: "long_a" },
    { id: "b", upper: "Б", lower: "б", clip: "long_b" },
    { id: "u", upper: "У", lower: "у", clip: "long_u" },
    { id: "m", upper: "М", lower: "м", clip: "long_m" },
    { id: "r", upper: "Р", lower: "р", clip: "long_r" },
    { id: "d", upper: "Д", lower: "д", clip: "long_d" }
  ];

  const wordById = Object.fromEntries(words.map(function (word) {
    return [word.id, word];
  }));
  const letterById = Object.fromEntries(letters.map(function (letter) {
    return [letter.id, letter];
  }));

  window.SampleGameData = {
    words: words,
    wordById: wordById,
    letters: letters,
    letterById: letterById,
    instructions: {
      balloons: {
        ru: "Послушай и лопни шарик!",
        en: "Listen and pop the balloon!"
      },
      memory: {
        ru: "Открывай и ищи пары!",
        en: "Flip and find the pairs!"
      },
      train: {
        ru: "Поставь вагончики по порядку!",
        en: "Put the wagons in order!"
      }
    },
    replay: { ru: "Послушать ещё раз", en: "Listen again" },
    praise: [
      { ru: "Молодец!", en: "Great job!" },
      { ru: "Здорово!", en: "Wonderful!" },
      { ru: "Верно!", en: "That's right!" }
    ],
    tryAgain: [
      { ru: "Не спеши, подумай.", en: "Take your time and think." },
      { ru: "Давай попробуем вместе!", en: "Let's try it together!" }
    ],
    balloonLetters: ["a", "b", "u", "m", "r", "d"],
    balloonSyllables: [
      { text: "ар", clip: "syl_ar", sourceWord: "arbuz" },
      { text: "ут", clip: "syl_ut", sourceWord: "utka" },
      { text: "ба", clip: "syl_ba", sourceWord: "banan" },
      { text: "об", clip: "syl_ob", sourceWord: "oblako" },
      { text: "ко", clip: "syl_ko", sourceWord: "oblako" }
    ],
    memoryBeginner: [
      { letter: "a", word: "arbuz" },
      { letter: "b", word: "banan" },
      { letter: "u", word: "utka" },
      { letter: "m", word: "mukha" },
      { letter: "r", word: "roza" },
      { letter: "d", word: "dom" }
    ],
    memoryOlder: ["arbuz", "utka", "mukha", "roza", "kasha", "khomyak"],
    trainBeginner: [
      { word: "arbuz", parts: ["ар", "буз"] },
      { word: "utka", parts: ["ут", "ка"] },
      { word: "mukha", parts: ["му", "ха"] },
      { word: "roza", parts: ["ро", "за"] }
    ],
    trainOlder: [
      { word: "avtobus", parts: ["ав", "то", "бус"] },
      { word: "ananas", parts: ["а", "на", "нас"] },
      { word: "oblako", parts: ["об", "ла", "ко"] },
      { word: "ogurets", parts: ["о", "гу", "рец"] }
    ]
  };
}());
