// Parent view, behind the adult gate. Reads progress from this device only.
import { useAudio, say } from "../phrases.js";
import { h, installCardWanted, installEnv } from "../util.js";
import { topbar, bigButton, ring, langPicker, soundPicker, englishPicker } from "../ui.js";
import { unitState, exportAll, importAll, deleteSlot, AVATARS, storageBlocked, getStudentId, setStudentId } from "../store.js";
import { applyId } from "./id.js";
import { normalizeId, minutesToday } from "../path-logic.js";
import { isShaky } from "../schedule.js";
import { computeStreak, dayKey, ringSegments, weekKey, addDaysKey } from "../score.js";
import { unlockedIds } from "../engine.js";
import { parentTip } from "../coach-logic.js";
import { encode, format, weeklyStats } from "../progress-code.js";
import { tr, trText, trPrimary, put } from "../strings.js";

function shakyLetters(app) {
  const now = new Date();
  const out = new Set();
  for (const [key, card] of Object.entries(app.slot.cards)) {
    if (!isShaky(card, now)) continue;
    const [game, id] = key.split(":");
    if (game === "build" && app.course.readById[id]) app.course.readById[id].parts.forEach(p => out.add(p));
    else if ((game === "mean" || game === "build") && app.course.wordById[id]) out.add(app.course.wordById[id].first);
    else if (game === "syl" && id.startsWith("rw_")) ((app.course.readById || {})[id.slice(3)] || { parts: [] }).parts.forEach((p) => out.add(p));
    else if (game === "syl") (app.course.sylById[id] || { parts: [] }).parts.forEach((p) => out.add(p));
    else out.add(id);
  }
  return [...out].map((id) => app.course.unitById[id]).filter(Boolean).sort((a, b) => a.order - b.order);
}

// This week's code for the child on screen.
function codeCard(app, note) {
  const code = format(encode(weeklyStats(app.slot, app.course, new Date())));
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      put(note, "code.copied");
    } catch (e) {
      put(note, "code.copyFail");
    }
  };
  const share = () => {
    navigator.share({ text: trText("code.shareText", { code }) }).catch(() => { /* the person closed the sheet */ });
  };
  return h("section", { class: "card noprint code-card" },
    h("h3", {}, tr("code.title")),
    h("p", { class: "code week-code", "aria-label": trText("code.title") }, code),
    h("p", {}, tr("code.send")),
    h("div", { class: "row" },
      bigButton(tr("code.copy"), copy, "ghost"),
      typeof navigator.share === "function" ? bigButton(tr("code.share"), share, "ghost") : null
    ),
    getStudentId() ? h("p", { class: "legend student-id" }, tr("id.thisDevice", { id: getStudentId() })) : null,
    h("p", { class: "legend" }, tr("code.noName"))
  );
}

export function render(app, params = {}) {
  const { root, course, device, slot } = app;
  const body = h("main", { class: "screen parent" });
  const left = h("div", { class: "pcol" }); // progress
  const right = h("div", { class: "pcol" }); // week code, home code, save and load
  const note = h("p", { class: "msg", role: "status" });
  useAudio(app.audio);
  say("i_code"); // weekly code screen
  if (params.noteKey) put(note, params.noteKey, params.noteVars);

  if (slot) {
    const today = dayKey(new Date());
    const monday = weekKey(new Date());
    const streak = computeStreak(slot.days, device.noClass, today);
    const days = h("div", { class: "weekdots wide" },
      [0, 1, 2, 3, 4, 5, 6].map((i) => h("span", { class: "dot" + (slot.days.includes(addDaysKey(monday, i)) ? " on" : "") }, trPrimary("day." + i))));
    const letters = h("div", { class: "plist" },
      unlockedIds(app).map((id) => {
        const u = course.unitById[id];
        const us = unitState(slot, id);
        const segs = ringSegments(us.rings);
        return h("div", { class: "prow" }, ring(segs, h("span", {}, u.upper)),
          h("span", {}, tr(us.known ? "parent.partsKnown" : "parent.parts", { L: u.upper + " " + u.lower, n: segs.reduce((a, b) => a + b, 0) })));
      })
    );
    const shaky = shakyLetters(app);
    const tip = parentTip(slot, course, { unlockedIds: unlockedIds(app) });
    left.append(
      h("div", { class: "print-area" },
        h("h2", {}, AVATARS[slot.avatar] + " ", tr("parent.progress")),
        h("h3", {}, tr("parent.days")), days,
        h("h3", {}, tr("levels.lastWeek")),
        h("ul", {}, Array.from({ length: 7 }, (_, i) => {
          const date = addDaysKey(today, i - 6);
          return h("li", {}, tr("levels.dayMinutes", { date, n: Math.floor(minutesToday(slot, date)) }));
        })),
        h("p", {}, tr("parent.streak", { n: streak.streak, b: streak.best })),
        h("h3", {}, tr("parent.letters")), letters,
        h("h3", {}, tr("parent.shaky")),
        shaky.length ? h("p", { class: "shaky" }, shaky.map((u) => u.upper + u.lower).join("   ")) : h("p", {}, tr("parent.noShaky")),
        h("p", { class: "msg" }, tr("parent.tip." + tip.kind, { L: tip.uid ? course.unitById[tip.uid].upper : "" })),
        h("p", { class: "legend print-only" }, tr("parent.printNote"))
      ),
      h("div", { class: "row noprint" }, bigButton(tr("parent.print"), () => window.print(), "ghost"))
    );
    right.append(codeCard(app, note));
  } else {
    left.append(h("p", { class: "msg" }, tr("parent.pickFriend")));
  }

  // home code
  const codeIn = h("input", { class: "gate-in sm", type: "text", inputmode: "numeric", maxlength: "4", autocomplete: "off", "aria-label": trText("home.codeAria") });
  const codeMsg = h("p", { class: "msg", role: "status" });
  const showUnlocked = () => put(codeMsg, device.unlockedWeek ? "home.unlockedTo" : "home.unlockedNone", { n: device.unlockedWeek });
  showUnlocked();
  const tryCode = () => {
    const v = codeIn.value.trim();
    let hit = 0;
    course.weeks.forEach((w, i) => { if (w.unlock_code === v) hit = i + 1; });
    if (hit) {
      device.unlockedWeek = Math.max(device.unlockedWeek, hit);
      app.saveDevice();
      put(codeMsg, "home.codeDone", { n: device.unlockedWeek });
      codeIn.value = "";
    } else put(codeMsg, "home.codeBad");
  };
  right.append(h("section", { class: "card noprint" }, h("h3", {}, tr("home.codeTitle")), h("p", {}, tr("home.codeHelp")), h("div", { class: "row" }, codeIn, bigButton(tr("home.unlock"), tryCode, "ghost")), codeMsg));

  // save and load a file
  const fileIn = h("input", { type: "file", accept: "application/json,.json", class: "hidden" });
  fileIn.addEventListener("change", () => {
    const f = fileIn.files && fileIn.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      const r = importAll(String(rd.result));
      if (!r.ok) { put(note, r.why); return; }
      app.reloadFromStorage();
      app.go("parent", { noteKey: "parent.loaded", noteVars: { n: r.slots } });
    };
    rd.readAsText(f);
  });
  const save = () => {
    const blob = new Blob([exportAll()], { type: "application/json" });
    const a = h("a", { href: URL.createObjectURL(blob), download: "russian-school-progress.json" });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    put(note, "parent.saved");
  };
  right.append(h("section", { class: "card noprint" },
    h("h3", {}, tr("parent.keepTitle")),
    h("p", {}, tr("parent.keepHelp")),
    h("div", { class: "row" }, bigButton(tr("parent.saveFile"), save, "ghost"), bigButton(tr("parent.loadFile"), () => fileIn.click(), "ghost")),
    fileIn, note,
    installCardWanted(installEnv(false)) ? h("p", { class: "legend" }, tr("install.note")) : null,
    storageBlocked() ? h("p", { class: "legend" }, tr("parent.blocked")) : null
  ));

  // student ID: typed by the family, this device only
  const idIn = h("input", { class: "gate-in sm id-in", type: "text", maxlength: "3", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", "aria-label": trText("id.aria") });
  idIn.value = getStudentId();
  const idMsg = h("p", { class: "msg", role: "status" });
  const idSave = () => {
    const r = applyId(idIn.value);
    if (r === "bad") { put(idMsg, "id.bad"); return; }
    if (r === "switch") { put(idMsg, "id.switching", { id: normalizeId(idIn.value) }); location.reload(); return; }
    app.go("parent", { noteKey: "id.saved" });
  };
  const idClear = () => { setStudentId(""); app.go("parent"); };
  right.append(h("section", { class: "card noprint" }, h("h3", {}, tr("id.parentTitle")), h("p", {}, tr("id.parentHelp")),
    h("div", { class: "row" }, idIn, bigButton(tr("id.save"), idSave, "ghost")),
    getStudentId() ? h("div", { class: "row" }, bigButton(tr("id.clear"), idClear, "ghost")) : null, idMsg));

  right.append(langPicker(() => app.go("parent")));
  right.append(soundPicker(() => app.go("parent")));
  right.append(englishPicker(() => app.go("parent")));

  // reset
  if (slot) {
    let armed = false;
    const reset = h("button", { class: "link danger", type: "button", onclick: () => {
      if (!armed) { armed = true; put(reset, "parent.eraseAgain"); return; }
      deleteSlot(slot.avatar);
      app.slot = null;
      app.go("avatar");
    } }, tr("parent.erase"));
    right.append(h("div", { class: "row noprint" }, reset));
  }
  right.append(h("div", { class: "row noprint" }, h("a", { class: "link", href: "privacy.html" }, tr("parent.privacy"))));
  body.append(left, right);

  root.replaceChildren(topbar(tr("parent.title"), () => app.go(slot ? "home" : "avatar")), body);
}
