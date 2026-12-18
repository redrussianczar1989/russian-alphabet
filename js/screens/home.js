import { h, installCardWanted, installEnv } from "../util.js";
import { ring, bigButton, starsRow } from "../ui.js";
import { unitState, AVATARS } from "../store.js";
import { buildQueue } from "../schedule.js";
import { buildItems, freeItems, pendingPlacement, gamesFor } from "../engine.js";
import { tr, trText, trPrimary } from "../strings.js";
import { computeStreak, dayKey, ringSegments, weekKey, addDaysKey } from "../score.js";

export function render(app) {
  const { root, course, slot, device } = app;
  const today = dayKey(new Date());
  const locked = device.unlockedWeek < 1;
  const items = buildItems(app);
  const moderate = course.track === "moderate";
  const waiting = locked ? 0 : buildQueue(items, slot.cards, new Date()).length;
  const streak = computeStreak(slot.days, device.noClass, today);

  // top
  const top = h("header", { class: "topbar home-top" },
    h("button", { class: "avatar-btn", type: "button", "aria-label": trText("home.other"), onclick: () => app.go("avatar") }, AVATARS[slot.avatar]),
    h("h1", {}, course.title.ru, h("small", {}, course.title.en)),
    h("span", { class: "back-space" })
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

  // main button
  let main;
  if (locked) {
    main = h("div", { class: "lockbox" }, h("p", { class: "msg" }, tr("home.locked")));
  } else {
    const check = pendingPlacement(app);
    const reviewOn = !moderate && (device.reviewFor || []).includes(slot.avatar);
    main = h("div", { class: "playbox" },
      bigButton([tr(check ? "home.check" : "home.play"), " ▶"], () => app.go(check ? "placement" : "session"), "play-go"),
      h("p", { class: "sub" }, tr(check ? "home.checkSub" : moderate ? "home.olderSub" : waiting ? "home.waiting" : "home.nothing", { n: waiting })),
      reviewOn && !check ? bigButton(tr("home.review"), () => app.go("review"), "ghost") : null
    );
  }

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
      return h("span", { class: "cell locked", "aria-label": trText("home.lockedLetter") }, h("span", { class: "ghost" }, L));
    })
  );
  const coll = moderate ? null : h("section", { class: "coll" }, h("h2", {}, tr("home.myLetters")), grid,
    h("p", { class: "legend" }, tr("home.ringLegend")));

  // free play
  const free = h("section", { class: "free" }, h("h2", {}, tr("home.free")),
    h("div", { class: "free-row" },
      gamesFor(course).map((g) => {
        const has = !locked && freeItems(app, g).length > 0;
        return h("button", { class: "free-btn", type: "button", disabled: !has, onclick: () => app.go("session", { free: true, game: g }) }, tr("game." + g));
      })),
    h("p", { class: "legend" }, tr("home.freeLegend")));

  const foot = h("footer", { class: "foot" },
    h("button", { class: "link", type: "button", onclick: () => app.go("gate", { to: "teacher" }) }, tr("ui.teacher")),
    h("button", { class: "link", type: "button", onclick: () => app.go("gate", { to: "parent" }) }, tr("ui.parents")),
    h("a", { class: "link", href: "privacy.html" }, tr("ui.privacy"))
  );

  root.replaceChildren(top, h("main", { class: "screen home" }, tip, main, statBox, free, coll), foot);
}
