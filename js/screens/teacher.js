// Class screen for one shared display. Behind the adult gate.
import { h, markedWord } from "../util.js";
import { wordPic, topbar, bigButton, langPicker, classPicker, soundPicker, enLine } from "../ui.js";
import { weekKey } from "../score.js";
import { AVATARS, slotExists, getStudentId } from "../store.js";
import { tr, trText } from "../strings.js";
import { unitClips } from "../course.js";

export function render(app, params = {}) {
  const { root, course, device } = app;
  const wi = Math.min(params.week || 0, course.weeks.length - 1);
  const week = course.weeks[wi];
  const li = params.letter || 0;
  const u = course.unitById[week.units[li]];
  const wk = weekKey(new Date());
  const noClass = device.noClass.includes(wk);

  const go = (patch) => app.go("teacher", Object.assign({ week: wi, letter: li }, patch));

  const weekRow = course.weeks.length > 1
    ? h("div", { class: "tabs" }, course.weeks.map((w, i) => h("button", { class: "tab" + (i === wi ? " on" : ""), type: "button", onclick: () => go({ week: i, letter: 0 }) }, tr("teacher.weekTab", { n: i + 1 }))))
    : null;
  const letterRow = h("div", { class: "tabs" },
    week.units.map((id, i) => h("button", { class: "tab" + (i === li ? " on" : ""), type: "button", onclick: () => go({ letter: i }) }, course.unitById[id].upper + course.unitById[id].lower))
  );
  // the moderate class: a word shows from the week it opens (its "week"); the beginner class has no such field
  const words = u.words.map((id) => course.wordById[id]).filter((w) => !w.week || w.week <= wi + 1);
  const board = h("section", { class: "class-board" },
    h("button", { class: "bigletter huge", type: "button", "aria-label": trText("teacher.playSound"), onclick: () => app.audio.seq(unitClips(u)) },
      h("span", { class: "up" }, u.upper), h("span", { class: "lo" }, u.lower)),
    h("div", { class: "row" },
      h("button", { class: "free-btn sound-btn", type: "button", onclick: () => app.audio.play(u.sound) }, tr("teacher.sound")),
      u.long ? h("button", { class: "free-btn sound-btn", type: "button", onclick: () => app.audio.play(u.long) }, tr("teacher.held")) : null),
    h("div", { class: "words wide" },
      words.map((w) => h("button", { class: "word", type: "button", onclick: () => app.audio.play(w.clip) },
        wordPic(w, "card-pic"), h("span", { class: "t" }, markedWord(w.text, u)), enLine(w))))
  );

  const unlocked = device.unlockedWeek >= wi + 1;
  const codeBox = h("div", { class: "codebox" },
    unlocked ? h("div", {}, h("p", { class: "msg" }, tr("teacher.homeCode", { n: wi + 1 })), h("p", { class: "code" }, week.unlock_code),
      h("p", { class: "legend" }, tr("teacher.codeLegend"))) : null,
    bigButton(tr(unlocked ? "teacher.isUnlocked" : "teacher.unlock", { n: wi + 1 }), () => {
      if (device.unlockedWeek < wi + 1) { device.unlockedWeek = wi + 1; app.saveDevice(); }
      go({});
    }, unlocked ? "ghost" : "next")
  );

  const miss = h("label", { class: "check" },
    h("input", { type: "checkbox", checked: noClass, onchange: (e) => {
      const set = new Set(device.noClass);
      if (e.target.checked) set.add(wk); else set.delete(wk);
      device.noClass = [...set].sort();
      app.saveDevice();
    } }),
    " ", tr("teacher.noClass")
  );

  // card review: on for every child on the moderate track, and switchable for any child
  const reviewFor = new Set(device.reviewFor || []);
  const reviewBox = h("section", { class: "card noprint" },
    h("h3", {}, tr("teacher.reviewTitle")),
    h("p", {}, tr(course.track === "moderate" ? "teacher.reviewAlways" : "teacher.reviewHelp")),
    course.track === "moderate" ? null : h("div", { class: "row" },
      AVATARS.map((a, i) => h("label", { class: "check" },
        h("input", { type: "checkbox", checked: reviewFor.has(i), disabled: !slotExists(i), "aria-label": trText("avatar.friend", { n: i + 1 }), onchange: (e) => {
          if (e.target.checked) reviewFor.add(i); else reviewFor.delete(i);
          device.reviewFor = [...reviewFor].sort();
          app.saveDevice();
        } }),
        " " + a)))
  );

  const tools = h("div", { class: "tools" },
    h("section", { class: "card noprint" },
      h("h3", {}, tr("sheet.title")),
      h("p", {}, tr("teacher.sheetHelp")),
      bigButton(tr("teacher.openSheet"), () => app.go("sheet"), "ghost")),
    course.track === "moderate" ? null : reviewBox, // the moderate class plays games only: no cards to review
    classPicker(),
    langPicker(() => go({})),
    soundPicker(() => go({}))
  );

  root.replaceChildren(
    topbar(tr("teacher.title", { n: wi + 1 }), () => { app.audio.stop(); app.go(app.slot ? "home" : "avatar"); }),
    h("main", { class: "screen teacher" }, h("div", { class: "tabs-wrap" }, weekRow, letterRow), board, codeBox, getStudentId() ? h("p", { class: "legend student-id" }, tr("id.thisDevice", { id: getStudentId() })) : null, miss, tools)
  );
}
