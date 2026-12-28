// Letter card: shown once before a letter's first game.
// Order (Pavel 12-13): the letter, then its words, then the syllables made with it and letters already learned.
import { h, markedWord } from "../util.js";
import { wordPic, letterCard, speaker, bigButton, enLine } from "../ui.js";
import { tr, trText } from "../strings.js";
import { lessonSyllables, unitClips } from "../course.js";

// A tap on a lesson button must not move the page: a mouse-down focus can scroll a half-visible button into view,
// and the next tap then lands on the wrong spot. Keyboard focus still works.
const still = { onmousedown: (e) => e.preventDefault() };

// While fewer than three letters are open, the next ones are shown and heard here before a question may use them.
export function showFriends(app, stage, units) {
  const { audio } = app;
  const clip = (u) => u.sound || "snd_" + u.id;
  return new Promise((resolve) => {
    stage.replaceChildren(
      h("p", { class: "msg" }, tr("lesson.friends")),
      h("div", { class: "options" }, units.map((u) => letterCard(u, () => audio.play(clip(u))))),
      h("div", { class: "next-slot" }, bigButton(tr("lesson.ready"), () => { audio.stop(); resolve(); }, "next")));
    setTimeout(() => stage.isConnected && audio.seq(units.map(clip)), 300);
  });
}

export function showLesson(app, stage, unit, doneKey = "lesson.ready") {
  const { course, audio } = app;
  return new Promise((resolve) => {
    const words = unit.words.map((id) => course.wordById[id]);
    const syls = lessonSyllables(course, unit);
    stage.replaceChildren(...[
      h("p", { class: "msg" }, tr("lesson.new")),
      h("button", { class: "bigletter", type: "button", "aria-label": trText("lesson.hear"), ...still, onclick: () => audio.seq(unitClips(unit)) },
        h("span", { class: "up" }, unit.upper), h("span", { class: "lo" }, unit.lower)),
      h("div", { class: "prompt" }, speaker(() => audio.seq(unitClips(unit)))),
      h("div", { class: "words" },
        words.map((w) => h("button", { class: "word", type: "button", ...still, onclick: () => audio.play(w.clip) },
          wordPic(w, "card-pic"),
          h("span", { class: "t" }, markedWord(w.text, unit)),
          enLine(w)))),
      syls.length ? h("h3", { class: "syl-label" }, tr("lesson.syllables")) : null,
      syls.length ? h("div", { class: "words syls" },
        syls.map((s) => h("button", { class: "word syl", type: "button", "aria-label": s.say, ...still, onclick: () => audio.play(s.clip) },
          h("span", { class: "t" }, s.text)))) : null,
      h("div", { class: "next-slot" }, bigButton(tr(doneKey), () => { audio.stop(); resolve(); }, "next"))
    ].filter(Boolean));
    if (unit.sound) setTimeout(() => audio.seq([unit.sound]), 300);
  });
}
