(function () {
  "use strict";

  const data = window.SampleGameData;
  const logic = window.SampleGameLogic;

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizeBase(base) {
    if (!base) return "";
    return base.endsWith("/") ? base : base + "/";
  }

  function mount(el, options) {
    if (!el || !el.ownerDocument) throw new TypeError("SampleGames.mount needs an element.");
    const opts = options || {};
    const game = opts.game;
    const klass = opts.klass;
    if (!["balloons", "memory", "train"].includes(game)) throw new TypeError("Unknown sample game.");
    if (!["beginner", "older"].includes(klass)) throw new TypeError("Unknown sample class.");

    const doc = el.ownerDocument;
    const win = doc.defaultView;
    const base = normalizeBase(opts.base || "");
    const audioBase = normalizeBase(opts.audioBase || "../audio/");
    const timers = new Set();
    let currentAudio = null;
    let destroyed = false;
    let mistakes = 0;
    let locked = false;
    let balloonRounds = [];
    let balloonIndex = 0;
    let cards = [];
    let selectedCards = [];
    let matchedPairs = new Set();
    let trainRound = [];
    let trainIndex = 0;
    let trainProgress = 0;
    let trainMoving = false;
    let finished = false;

    function later(callback, delay) {
      const id = win.setTimeout(function () {
        timers.delete(id);
        if (!destroyed) callback();
      }, delay);
      timers.add(id);
      return id;
    }

    function clearTimers() {
      timers.forEach(function (id) {
        win.clearTimeout(id);
      });
      timers.clear();
    }

    function stopAudio() {
      if (!currentAudio) return;
      currentAudio.pause();
      try {
        currentAudio.currentTime = 0;
      } catch (_error) {
        // A clip that has not loaded has no seekable position yet.
      }
      currentAudio = null;
    }

    function playClip(clip) {
      stopAudio();
      if (!clip || destroyed) return;
      const AudioCtor = win.Audio;
      if (!AudioCtor) return;
      const audio = new AudioCtor(audioBase + clip + ".mp3");
      currentAudio = audio;
      audio.play().catch(function () {
        // Chrome can block sound until the first user action; Replay sound stays available.
      });
    }

    function dispatchMood(mood, message) {
      if (destroyed) return;
      const event = new win.CustomEvent("teacher-mood", {
        bubbles: true,
        detail: { mood: mood, ru: message.ru, en: message.en }
      });
      el.dispatchEvent(event);
    }

    function praise() {
      const index = Math.floor(Math.random() * data.praise.length);
      dispatchMood("cheer", data.praise[index]);
    }

    function tryAgain() {
      const index = Math.floor(Math.random() * data.tryAgain.length);
      dispatchMood("try", data.tryAgain[index]);
    }

    function replayMarkup() {
      return [
        '<button class="sg-replay" type="button" data-action="replay">',
        '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">',
        '<path class="sg-speaker-body" d="M5 18h9l12-10v32L14 30H5z"></path>',
        '<path class="sg-speaker-wave" d="M32 17c4 4 4 10 0 14M37 11c8 7 8 19 0 26"></path>',
        "</svg>",
        '<span class="sg-replay-text">',
        '<span lang="ru">', escapeHtml(data.replay.ru), "</span>",
        '<small lang="en">', escapeHtml(data.replay.en), "</small>",
        "</span></button>"
      ].join("");
    }

    function header(progress, withReplay) {
      const instruction = data.instructions[game];
      return [
        '<header class="sg-header">',
        '<p class="sg-progress" aria-live="polite">', escapeHtml(progress), "</p>",
        '<p class="sg-instruction" lang="ru">', escapeHtml(instruction.ru), "</p>",
        '<p class="sg-translation" lang="en">', escapeHtml(instruction.en), "</p>",
        withReplay
          ? replayMarkup()
          : "",
        "</header>"
      ].join("");
    }

    function balloonSvg() {
      return [
        '<svg class="sg-balloon-svg" viewBox="0 0 100 140" aria-hidden="true" focusable="false">',
        '<path class="sg-balloon-string" d="M50 104c-9 8 8 12 0 20s6 9 1 15"></path>',
        '<path class="sg-balloon-shape" d="M50 6C76 6 92 26 92 49C92 74 68 94 50 97C32 94 8 74 8 49C8 26 24 6 50 6Z"></path>',
        '<path class="sg-balloon-knot" d="M50 96l-7 10h14z"></path>',
        '<path class="sg-balloon-shine" d="M21 40c2-11 9-19 19-23"></path>',
        "</svg>"
      ].join("");
    }

    function balloonMarkup(option) {
      return [
        '<button class="sg-balloon sg-balloon-color-', String(option.color), '" type="button"',
        ' data-action="balloon" data-option="', escapeHtml(option.text), '"',
        ' aria-label="Balloon with ', escapeHtml(option.text), '">',
        balloonSvg(),
        '<span class="sg-balloon-label" aria-hidden="true">', escapeHtml(option.text), "</span>",
        "</button>"
      ].join("");
    }

    function renderBalloons(focusFirst) {
      if (finished) return;
      const round = balloonRounds[balloonIndex];
      el.innerHTML = [
        '<section class="sg-game sg-balloon-game">',
        header("Round " + (balloonIndex + 1) + " of " + balloonRounds.length, true),
        '<div class="sg-balloon-field" aria-label="Choose a balloon">',
        round.options.map(balloonMarkup).join(""),
        "</div>",
        "</section>"
      ].join("");
      if (focusFirst) {
        const firstBalloon = el.querySelector(".sg-balloon");
        if (firstBalloon) firstBalloon.focus({ preventScroll: true });
      }
      if (round.target.clip) playClip(round.target.clip);
    }

    function cardLabel(card) {
      if (card.type === "letter") return "Letter " + card.label;
      if (card.type === "picture") return "Picture: " + card.word.en;
      if (card.type === "word") return "Russian word " + card.label;
      return "English meaning " + card.label;
    }

    function cardMarkup(card, index) {
      let front = "";
      if (card.type === "picture") {
        front = '<img class="sg-card-picture" src="' + escapeHtml(base + "media/" + card.pic) + '" alt="">';
      } else {
        front = '<span class="sg-card-face-label sg-type-' + card.type + '" lang="' +
          (card.type === "meaning" ? "en" : "ru") + '">' + escapeHtml(card.label) + "</span>";
      }
      return [
        '<button class="sg-memory-card" type="button"',
        ' data-action="memory-card" data-card="', escapeHtml(card.id), '"',
        ' aria-pressed="false" aria-label="Card ', String(index + 1), ', face down">',
        '<span class="sg-card-inner">',
        '<span class="sg-card-back" aria-hidden="true">?</span>',
        '<span class="sg-card-front" aria-hidden="true">', front, "</span>",
        "</span>",
        "</button>"
      ].join("");
    }

    // Changes the cards already on screen, so the flip animates.
    function updateMemory() {
      el.querySelector(".sg-progress").textContent = "Pairs found " + matchedPairs.size + " of 6";
      const buttons = el.querySelectorAll('[data-action="memory-card"]');
      cards.forEach(function (card, index) {
        const button = buttons[index];
        const matched = matchedPairs.has(card.pairKey);
        const open = matched || selectedCards.includes(card.id);
        button.classList.toggle("is-open", open);
        button.classList.toggle("is-matched", matched);
        button.setAttribute("aria-pressed", String(open));
        button.setAttribute("aria-label", open
          ? cardLabel(card) + ", revealed"
          : "Card " + (index + 1) + ", face down");
      });
    }

    function renderMemory() {
      if (finished) return;
      el.innerHTML = [
        '<section class="sg-game sg-memory-game">',
        header("Pairs found " + matchedPairs.size + " of 6", false),
        '<div class="sg-memory-grid" aria-label="Twelve memory cards">',
        cards.map(cardMarkup).join(""),
        "</div>",
        "</section>"
      ].join("");
    }

    function engineMarkup() {
      // Faces left: the engine leads and the syllables still read left to right.
      return [
        '<span class="sg-engine" role="img" aria-label="Train engine">',
        '<svg viewBox="0 0 110 96" aria-hidden="true" focusable="false">',
        '<g class="sg-smoke"><circle cx="30" cy="12" r="8"></circle><circle cx="46" cy="8" r="6"></circle>',
        '<circle cx="58" cy="12" r="4"></circle></g>',
        '<g class="sg-loco">',
        '<path class="sg-loco-chimney" d="M20 22h20l-4 10v14H24V32z"></path>',
        '<rect class="sg-loco-boiler" x="12" y="42" width="54" height="32" rx="12"></rect>',
        '<rect class="sg-loco-cab" x="60" y="26" width="44" height="48" rx="5"></rect>',
        '<rect class="sg-loco-roof" x="55" y="19" width="54" height="11" rx="5"></rect>',
        '<rect class="sg-loco-window" x="70" y="37" width="24" height="19" rx="4"></rect>',
        '<path class="sg-loco-guard" d="M14 64L2 80h20z"></path>',
        "</g>",
        '<g class="sg-loco-wheels"><circle cx="34" cy="80" r="12"></circle><circle cx="84" cy="80" r="14"></circle>',
        '<circle class="sg-hub" cx="34" cy="80" r="4"></circle><circle class="sg-hub" cx="84" cy="80" r="5"></circle></g>',
        "</svg></span>"
      ].join("");
    }

    function wagonMarkup(text, id, action) {
      const color = " sg-wagon-color-" + (id % 3);
      if (!action) {
        return '<span class="sg-wagon is-coupled' + color + '">' + escapeHtml(text) + "</span>";
      }
      return [
        '<button class="sg-wagon', color, '" type="button"',
        ' data-action="wagon" data-wagon="', String(id), '"',
        ' aria-label="Syllable ', escapeHtml(text), '"',
        ">", escapeHtml(text), "</button>"
      ].join("");
    }

    function focusWagon(id) {
      if (id == null) return;
      const button = el.querySelector('[data-action="wagon"][data-wagon="' + String(id) + '"]');
      if (button) button.focus({ preventScroll: true });
    }

    function renderTrain(focusId) {
      if (finished) return;
      const puzzle = trainRound[trainIndex];
      const coupled = puzzle.parts.slice(0, trainProgress).map(function (part, index) {
        return wagonMarkup(part, index, false);
      }).join("") + puzzle.parts.slice(trainProgress).map(function () {
        return '<span class="sg-slot" aria-hidden="true"></span>';
      }).join("");
      const choices = puzzle.wagons
        .filter(function (wagon) { return wagon.id >= trainProgress; })
        .map(function (wagon) {
          return wagonMarkup(wagon.text, wagon.id, true);
        }).join("");
      const reveal = trainMoving
        ? '<div class="sg-train-reveal"><img src="' + escapeHtml(base + "media/" + puzzle.word.pic) +
          '" alt="' + escapeHtml("Picture: " + puzzle.word.en) + '"><span lang="ru">' +
          escapeHtml(puzzle.word.text) + "</span></div>"
        : "";
      el.innerHTML = [
        '<section class="sg-game sg-train-game', trainMoving ? " is-moving" : "", '">',
        header("Word " + (trainIndex + 1) + " of " + trainRound.length, true),
        '<div class="sg-train-area"><div class="sg-train-track">',
        engineMarkup(), '<div class="sg-coupled-wagons" aria-label="Train so far">', coupled, "</div>",
        "</div>", reveal, "</div>",
        '<div class="sg-wagon-choices" aria-label="Wagons to couple">', choices, "</div>",
        "</section>"
      ].join("");
      focusWagon(focusId);
      if (trainProgress === 0 && !trainMoving) playClip(puzzle.word.clip);
    }

    function starCount() {
      if (mistakes === 0) return 3;
      if (mistakes <= 4) return 2;
      return 1;
    }

    function renderEnd() {
      const stars = starCount();
      el.innerHTML = [
        '<section class="sg-game sg-end-card" aria-live="polite">',
        '<p class="sg-stars" aria-label="', String(stars), ' stars">', "★".repeat(stars), "</p>",
        '<p class="sg-end-copy" lang="ru">', escapeHtml(data.praise[0].ru), "</p>",
        '<p class="sg-end-translation" lang="en">', escapeHtml(data.praise[0].en), "</p>",
        '<button class="sg-play-again" type="button" data-action="restart">Play again</button>',
        "</section>"
      ].join("");
      const playAgain = el.querySelector('[data-action="restart"]');
      if (playAgain) playAgain.focus({ preventScroll: true });
    }

    function finish() {
      if (finished) return;
      finished = true;
      locked = true;
      renderEnd();
    }

    function begin(restoreFocus) {
      stopAudio();
      clearTimers();
      mistakes = 0;
      locked = false;
      finished = false;
      balloonIndex = 0;
      selectedCards = [];
      matchedPairs = new Set();
      trainIndex = 0;
      trainProgress = 0;
      trainMoving = false;
      if (game === "balloons") {
        balloonRounds = logic.makeBalloonRound(klass, Math.random);
        renderBalloons();
      } else if (game === "memory") {
        cards = logic.makeMemoryCards(klass, Math.random);
        renderMemory();
      } else {
        trainRound = logic.makeTrainRound(klass, Math.random);
        renderTrain();
      }
      if (restoreFocus) {
        const target = game === "memory"
          ? el.querySelector('[data-action="memory-card"]')
          : el.querySelector('[data-action="replay"]');
        if (target) target.focus({ preventScroll: true });
      }
    }

    function chooseBalloon(button) {
      if (locked || finished) return;
      const round = balloonRounds[balloonIndex];
      const option = round.options.find(function (item) {
        return item.text === button.dataset.option;
      });
      if (!option) return;
      if (!option.correct) {
        mistakes += 1;
        tryAgain();
        button.classList.add("is-wrong");
        locked = true;
        later(function () {
          button.classList.remove("is-wrong");
          locked = false;
          playClip(round.target.clip);
        }, 360);
        return;
      }
      locked = true;
      praise();
      button.classList.add("is-popped");
      later(function () {
        balloonIndex += 1;
        if (balloonIndex >= balloonRounds.length) {
          finish();
        } else {
          locked = false;
          renderBalloons(true);
        }
      }, 390);
    }

    function chooseMemoryCard(button) {
      if (locked || finished) return;
      const card = cards.find(function (item) {
        return item.id === button.dataset.card;
      });
      if (!card || matchedPairs.has(card.pairKey) || selectedCards.includes(card.id)) return;
      if (selectedCards.length === 0) {
        selectedCards = [card.id];
        updateMemory();
        return;
      }
      const first = cards.find(function (item) {
        return item.id === selectedCards[0];
      });
      selectedCards = [first.id, card.id];
      if (first.pairKey === card.pairKey) {
        matchedPairs.add(card.pairKey);
        selectedCards = [];
        playClip(card.clip);
        praise();
        updateMemory();
        if (matchedPairs.size === 6) later(finish, 1800);
        return;
      }
      mistakes += 1;
      locked = true;
      tryAgain();
      updateMemory();
      later(function () {
        selectedCards = [];
        locked = false;
        updateMemory();
      }, 1500);
    }

    function chooseWagon(button) {
      if (locked || finished || trainMoving) return;
      const puzzle = trainRound[trainIndex];
      const wagonId = Number(button.dataset.wagon);
      const wagon = puzzle.wagons.find(function (item) {
        return item.id === wagonId;
      });
      if (!wagon) return;
      if (wagon.id !== trainProgress) {
        mistakes += 1;
        tryAgain();
        button.classList.add("is-wrong");
        locked = true;
        later(function () {
          button.classList.remove("is-wrong");
          locked = false;
          playClip(puzzle.word.clip);
        }, 360);
        return;
      }
      trainProgress += 1;
      praise();
      if (trainProgress < puzzle.parts.length) {
        renderTrain(trainProgress);
        return;
      }
      trainMoving = true;
      locked = true;
      renderTrain();
      playClip(puzzle.word.clip);
      later(function () {
        trainIndex += 1;
        if (trainIndex >= trainRound.length) {
          finish();
        } else {
          trainProgress = 0;
          trainMoving = false;
          locked = false;
          renderTrain(trainRound[trainIndex].wagons[0].id);
        }
      }, 2400);
    }

    function handleClick(event) {
      const button = event.target.closest("button[data-action]");
      if (!button || !el.contains(button)) return;
      if (button.dataset.action === "restart") {
        begin(true);
      } else if (button.dataset.action === "replay") {
        if (game === "balloons" && balloonRounds[balloonIndex]) {
          playClip(balloonRounds[balloonIndex].target.clip);
        }
        if (game === "train" && trainRound[trainIndex]) {
          playClip(trainRound[trainIndex].word.clip);
        }
      } else if (button.dataset.action === "balloon") {
        chooseBalloon(button);
      } else if (button.dataset.action === "memory-card") {
        chooseMemoryCard(button);
      } else if (button.dataset.action === "wagon") {
        chooseWagon(button);
      }
    }

    el.classList.add("sample-games");
    el.addEventListener("click", handleClick);
    begin();

    return {
      destroy: function () {
        if (destroyed) return;
        destroyed = true;
        clearTimers();
        stopAudio();
        el.removeEventListener("click", handleClick);
        el.innerHTML = "";
        el.classList.remove("sample-games");
      }
    };
  }

  window.SampleGames = { mount: mount };
}());
