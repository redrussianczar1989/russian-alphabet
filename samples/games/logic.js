(function () {
  "use strict";

  const data = window.SampleGameData;

  function shuffle(items, rand) {
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1));
      const value = out[i];
      out[i] = out[j];
      out[j] = value;
    }
    return out;
  }

  function makeBalloonRound(klass, rand) {
    const source = klass === "older"
      ? data.balloonSyllables
      : data.balloonLetters.map(function (id) {
        const letter = data.letterById[id];
        return {
          id: letter.id,
          text: letter.upper,
          lower: letter.lower,
          clip: letter.clip
        };
      });
    const targets = shuffle(source, rand).slice(0, 5);
    return targets.map(function (target) {
      const wrong = shuffle(source.filter(function (item) {
        return item.text !== target.text;
      }), rand).slice(0, 4);
      const options = shuffle([target].concat(wrong), rand);
      const colors = shuffle([0, 1, 2, 3, 4], rand);
      return {
        target: target,
        options: options.map(function (item, index) {
          return {
            id: item.id || item.text,
            text: item.text,
            clip: item.clip,
            correct: item.text === target.text,
            color: colors[index]
          };
        })
      };
    });
  }

  function makeMemoryCards(klass, rand) {
    const cards = [];
    if (klass === "beginner") {
      data.memoryBeginner.forEach(function (pair) {
        const letter = data.letterById[pair.letter];
        const word = data.wordById[pair.word];
        cards.push({
          id: pair.word + "-letter",
          pairKey: pair.word,
          type: "letter",
          label: letter.upper,
          word: word,
          clip: word.clip
        });
        cards.push({
          id: pair.word + "-picture",
          pairKey: pair.word,
          type: "picture",
          label: "",
          pic: word.pic,
          word: word,
          clip: word.clip
        });
      });
    } else {
      data.memoryOlder.forEach(function (id) {
        const word = data.wordById[id];
        cards.push({
          id: id + "-russian",
          pairKey: id,
          type: "word",
          label: word.text,
          word: word,
          clip: word.clip
        });
        cards.push({
          id: id + "-english",
          pairKey: id,
          type: "meaning",
          label: word.en,
          word: word,
          clip: word.clip
        });
      });
    }
    return shuffle(cards, rand);
  }

  function makeTrainRound(klass, rand) {
    const source = klass === "older" ? data.trainOlder : data.trainBeginner;
    return shuffle(source, rand).map(function (entry) {
      const word = data.wordById[entry.word];
      let wagons = shuffle(entry.parts.map(function (text, index) {
        return { id: index, text: text };
      }), rand);
      if (wagons.every(function (wagon, index) {
        return wagon.id === index;
      })) {
        wagons = wagons.slice(1).concat(wagons[0]);
      }
      return {
        word: word,
        parts: entry.parts.slice(),
        wagons: wagons
      };
    });
  }

  window.SampleGameLogic = {
    shuffle: shuffle,
    makeBalloonRound: makeBalloonRound,
    makeMemoryCards: makeMemoryCards,
    makeTrainRound: makeTrainRound
  };
}());
