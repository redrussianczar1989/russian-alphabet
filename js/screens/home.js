import { h, installCardWanted, installEnv } from "../util.js";
import { ring, bigButton, starsRow } from "../ui.js";
import { unitState, AVATARS } from "../store.js";
import { freeItems, pendingPlacement, gamesFor } from "../engine.js";
import { tr, trText, trPrimary } from "../strings.js";
import { computeStreak, dayKey, ringSegments, weekKey, addDaysKey } from "../score.js";
import { buildPath, nodeStates, nextNode, pathStatus, pathState, levelsDone, minutesToday, goalFill, GOAL_DEFAULT } from "../path-logic.js";

export function render(app) {
  const { root, course, slot, device } = app;
  const today = dayKey(new Date());
  const locked = device.unlockedWeek < 1;
  const moderate = course.track === "moderate";
  const streak = computeStreak(slot.days, device.noClass, today);

  // top
  const top = h("header", { class: "topbar home-top" },
    h("button", { class: "avatar-btn", type: "button", "aria-label": trText("home.other"), onclick: () => app.go("avatar") }, AVATARS[slot.avatar]),
    h("h1", {}, course.title.ru, h("small", {}, course.title.en)),
    h("span", { class: "collection-count", "aria-label": trText("home.starCollection", { n: slot.starCount || 0 }) }, "★ " + (slot.starCount || 0))
  );

  // one-time card for iPhone and iPad Safari: add to the Home Screen so progress is kept
  let tip = null;
  if (installCardWanted(installEnv(device.tipSeen))) {
    tip = h("aside", { class: "tip install-card" },
      h("h3", {}, tr("install.title")),
      h("ol", {}, h("li", {}, tr("install.step1")), h("li", {}, tr("install.step2"))),
      h("button", { class: "link", type: "button", onclick: () => { device.tipSeen = true; app.saveDevice(); tip.remove(); } }, tr("ui.gotit"))
    );
  }

  // the path, the next node, and the daily goal
  const nodes = buildPath(course);
  const p = pathState(slot);
  const states = nodeStates(nodes, p.done, device.unlockedWeek);
  const next = nextNode(nodes, p.done, device.unlockedWeek);
  const status = pathStatus(nodes, p.done, device.unlockedWeek);
  const goal = GOAL_DEFAULT;
  const minutes = minutesToday(slot, today);
  const doneToday = Math.floor(minutes);
  const fill = Math.floor(goalFill(minutes, goal) * 100);
  const goalRing = h("div", { class: "goalring" + (fill >= 100 ? " full" : ""), role: "img", "aria-label": trText(fill >= 100 ? "home.goalDone" : "home.goal", { n: doneToday, m: goal }) });
  goalRing.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="gr-back" cx="50" cy="50" r="42"/><circle class="gr-fill" cx="50" cy="50" r="42" pathLength="100" stroke-dasharray="' + fill + " " + (100 - fill) + '" transform="rotate(-90 50 50)"/></svg>';
  goalRing.append(h("span", { class: "gr-in" }, fill >= 100 ? "✓" : doneToday + "/" + goal));

  // main button
  let main;
  if (locked) {
    main = h("div", { class: "lockbox" }, h("p", { class: "msg" }, tr("home.locked")));
  } else {
    const check = pendingPlacement(app);
    const subKey = next ? (next.type === "challenge" ? "levels.challenge" : next.type === "review" ? "home.nextReview" : "home.nextLetter") : status === "finished" ? "home.allDone" : "home.waitWeek";
    const L = next && next.type === "lesson" ? course.unitById[next.uid].upper : "";
    main = h("div", { class: "playbox" },
      h("div", { class: "goalrow" }, goalRing, h("p", { class: "legend" }, tr(fill >= 100 ? "home.goalDone" : "home.goal", { n: doneToday, m: goal }))),
      next ? bigButton([tr("home.play"), " ▶"], () => app.go("guided", { id: next.id }), "play-go") : null,
      h("p", { class: "sub" }, tr(subKey, { L, n: next ? next.week : 0 }),
        L ? [" · ", tr("level." + Math.min(5, levelsDone(next, p.done) + 1))] : null),
      nodes.some(n => n.type === "lesson" && p.done.includes(n.id)) ?
        bigButton(tr("levels.practice"), () => app.go("guided", { practice: true }), "ghost") : null,
      check ? bigButton(tr("home.check"), () => app.go("placement"), "ghost") : null,
    );
  }

  // the 12-week path: one row per week, a node per letter lesson and one for the week review
  const pathView = h("section", { class: "pathview" }, h("h2", {}, tr("path.title")),
    course.weeks.map((w, wi) => {
      const open = device.unlockedWeek >= wi + 1;
      const hint = open ? "home.afterLesson" : "home.afterWeek";
      return h("div", { class: "pweek" + (open ? "" : " shut") },
        h("h3", {}, tr("path.week", { n: wi + 1 }), !open ? [" 🔒 ", tr(hint, { n: wi + 1 })] : null),
        h("div", { class: "pnodes" }, nodes.map((n, i) => ({ n, i })).filter((x) => x.n.week === wi + 1).map(({ n, i }) => {
          const st = states[i];
          const letter = n.type === "lesson";
          const count = letter ? levelsDone(n, p.done) : 0;
          const label = letter ? course.unitById[n.uid].upper : n.type === "review" ? "★" : "◆";
          const name = letter ? trText("home.letter", { L: label }) :
            trText(n.type === "review" ? "path.review" : "levels.challenge");
          const progress = letter ? trText("levels.count", { n: count }) : trText("pstate." + st);
          const aria = [name, progress, st === "locked" ? trText(n.type === "challenge" && open ? "levels.unlock" : hint, { n: wi + 1 }) : ""].filter(Boolean).join(", ");
          const button = h("button", { type: "button", class: "pnode " + st + (letter ? " letter" : " review"),
            disabled: st === "locked", "aria-label": aria, title: aria,
            onclick: () => app.go("guided", { id: n.id }) }, h("span", { class: "pl" }, label));
          if (!letter) return h("div", { class: "node-group" }, button, h("small", {}, tr(n.type === "review" ? "path.review" : "levels.challenge")));
          const pips = Array.from({ length: 5 }, (_, j) => {
            const level = j + 1;
            const off = st === "locked" || level > count + 1;
            const text = name + ", " + trText("level." + level) + ", " + trText("pstate." + (off ? "locked" : level <= count ? "done" : "current"));
            return h("button", { type: "button", class: "level-pip", disabled: off,
              "aria-label": text, title: text, onclick: () => app.go("guided", { id: n.id, level }) }, level <= count ? "●" : "○");
          });
          return h("div", { class: "node-group" }, button, h("div", { class: "level-pips" }, pips));
        })));
    }));

  // week dots and streak
  const monday = weekKey(new Date());
  const names = [0, 1, 2, 3, 4, 5, 6].map((i) => trPrimary("dot." + i));
  const dots = h("div", { class: "weekdots", "aria-label": trText("home.daysAria") },
    names.map((n, i) => {
      const k = addDaysKey(monday, i);
      return h("span", { class: "dot" + (slot.days.includes(k) ? " on" : "") + (k === today ? " today" : "") }, n);
    })
  );
  const streakLine = h("p", { class: "streak" },
    "🌈 ",
    tr(streak.streak ? "home.run" : streak.broken ? "home.back" : "home.start", { n: streak.streak }),
    streak.best > streak.streak ? [" ", tr("home.best", { n: streak.best })] : null
  );
  const statBox = h("section", { class: "stats" }, dots, streakLine, slot.lastStars ? h("div", { class: "last" }, tr("home.last"), starsRow(slot.lastStars)) : null);

  // letter collection
  const open = new Set();
  for (let i = 0; i < Math.min(device.unlockedWeek, course.weeks.length); i++) course.weeks[i].units.forEach((id) => open.add(id));
  const byUpper = Object.fromEntries(course.units.map((u) => [u.upper, u]));
  const grid = h("div", { class: "collection" },
    course.collection.map((L) => {
      const u = byUpper[L];
      if (u && open.has(u.id)) {
        const cell = h("button", { class: "cell open", type: "button", "aria-label": trText("home.letter", { L }), onclick: () => app.go("session", { lesson: u.id }) },
          ring(ringSegments(unitState(slot, u.id).rings), h("span", {}, u.upper, h("small", {}, u.lower))));
        return cell;
      }
      const week = course.weeks.findIndex((w) => u && w.units.includes(u.id)) + 1;
      return h("span", { class: "cell locked" }, h("span", { class: "ghost" }, L),
        h("small", {}, "🔒 ", week ? tr("home.afterWeek", { n: week }) : tr("home.lockedLetter")));
    })
  );
  const coll = moderate ? null : h("section", { class: "coll" }, h("h2", {}, tr("home.myLetters")), grid,
    h("p", { class: "legend" }, tr("home.ringLegend")));

  // free play
  const free = h("section", { class: "free small" }, h("h2", {}, tr("home.free")),
    h("div", { class: "free-row" },
      gamesFor(course).map((g) => {
        const has = !locked && freeItems(app, g).length > 0;
        let reason = null;
        if (!has) {
          // Evaluate the same rules used to launch a game, without creating future unit states in this slot.
          const preview = { ...app, slot: { ...slot, units: { ...slot.units } }, device: { ...device } };
          const week = course.weeks.findIndex((w, i) => {
            preview.device.unlockedWeek = i + 1;
            return i + 1 > device.unlockedWeek && freeItems(preview, g).length;
          }) + 1;
          reason = h("small", {}, "🔒 ", week ? tr("home.afterWeek", { n: week }) : tr("home.practiceFirst"));
        }
        return h("button", { class: "free-btn", type: "button", disabled: !has, onclick: () => app.go("session", { free: true, game: g }) }, tr("game." + g), reason);
      })),
    h("p", { class: "legend" }, tr("home.freeLegend")));

  const foot = h("footer", { class: "foot" },
    h("button", { class: "link", type: "button", onclick: () => app.go("gate", { to: "teacher" }) }, tr("ui.teacher")),
    h("button", { class: "link", type: "button", onclick: () => app.go("gate", { to: "parent" }) }, tr("ui.parents")),
    h("a", { class: "link", href: "privacy.html" }, tr("ui.privacy"))
  );

  root.replaceChildren(top, h("main", { class: "screen home" }, tip, main, pathView, statBox, free, coll), foot);
}
