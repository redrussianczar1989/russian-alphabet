import { h } from "../util.js";
import { classPicker } from "../ui.js";
import { AVATARS, slotExists } from "../store.js";
import { tr, trText } from "../strings.js";

export function render(app) {
  const { root } = app;
  const row = h("div", { class: "avatars" },
    AVATARS.map((a, i) => h("button", { class: "avatar-card" + (slotExists(i) ? " used" : ""), type: "button", "aria-label": trText("avatar.friend", { n: i + 1 }), onclick: () => app.pickSlot(i) }, a))
  );
  root.replaceChildren(
    h("header", { class: "topbar" }, h("span", { class: "back-space" }), h("h1", {}, app.course.title.ru, h("small", {}, app.course.title.en)), h("span", { class: "back-space" })),
    h("main", { class: "screen" },
      h("p", { class: "msg big" }, tr("avatar.pick")),
      row,
      h("p", { class: "legend" }, tr("avatar.legend")),
      classPicker()
    ),
    h("footer", { class: "foot" },
      h("button", { class: "link", type: "button", onclick: () => app.go("gate", { to: "teacher" }) }, tr("ui.teacher")),
      h("button", { class: "link", type: "button", onclick: () => app.go("gate", { to: "parent" }) }, tr("ui.parents")),
      h("a", { class: "link", href: "privacy.html" }, tr("ui.privacy"))
    )
  );
}
