/* Wires the four sections of the sample page together. */
(function () {
  "use strict";
  function $(sel) { return document.querySelector(sel); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* 1 Teachers: each mood plays an existing clip; the bubble shows exactly what the clip says. */
  var MOODS = [
    { id: "talk", label: "Talk", clip: "phr_s_lets", ru: "Давай начнём!", en: "Let's start!" },
    { id: "point", label: "Point", clip: "phr_i_look", ru: "Посмотри", en: "Look" },
    { id: "cheer", label: "Cheer", clip: "phr_p_molodec", ru: "Молодец!", en: "Well done!" },
    { id: "try", label: "Try again", clip: "phr_t_again", ru: "Попробуй ещё раз", en: "Try once more" }
  ];
  var CAST = [
    { id: "T1", name: "T1: Young teacher", note: "Slim, a side braid with a blue ribbon, coral cardigan and blue skirt." },
    { id: "T2", name: "T2: Babushka", note: "A kind grandmother in a flowered headscarf, round glasses and a plum cardigan." },
    { id: "T3", name: "T3: Hedgehog", note: "A hedgehog in a knitted sweater, red scarf and apple pin. Ёжик is one of the course words." }
  ];
  var cast = $("#cast");
  CAST.forEach(function (c) {
    var card = el("article", "actor");
    card.id = "actor-" + c.id;
    card.appendChild(el("h3", "", c.name));
    card.appendChild(el("p", "", c.note));
    var stage = el("div", "stage");
    card.appendChild(stage);
    var buttons = el("div", "moods");
    card.appendChild(buttons);
    var line = el("div", "cornerline");
    var mini = el("div");
    line.appendChild(mini);
    line.appendChild(el("span", "", "Small corner size, 72 px"));
    card.appendChild(line);
    cast.appendChild(card);

    var t = window.Teachers.mount(stage, c.id, { size: 320 });
    window.Teachers.mount(mini, c.id, { size: 72 });
    t.bubble("Давай начнём!", "Let's start!");
    MOODS.forEach(function (m) {
      var b = el("button", "", m.label);
      b.type = "button";
      b.setAttribute("aria-pressed", "false");
      b.onclick = function () {
        buttons.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
        b.setAttribute("aria-pressed", "true");
        t.mood(m.id);
        t.say(m.clip, m.ru, m.en);
      };
      buttons.appendChild(b);
    });
  });

  /* a row of switch buttons */
  function switcher(host, label, options, value, onPick) {
    var row = el("div", "switch");
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", label);
    row.appendChild(el("span", "", label));
    options.forEach(function (o) {
      var b = el("button", "", o[1]);
      b.type = "button";
      b.setAttribute("aria-pressed", String(o[0] === value));
      b.onclick = function () {
        row.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
        b.setAttribute("aria-pressed", "true");
        onPick(o[0]);
      };
      row.appendChild(b);
    });
    host.appendChild(row);
  }
  var TEACHERS = [["T1", "T1 Young teacher"], ["T2", "T2 Babushka"], ["T3", "T3 Hedgehog"]];

  /* 2 Looks */
  var cleanup = null;
  function drawLooks(teacher) {
    if (cleanup) cleanup();
    cleanup = window.Looks.render($("#lookList"), teacher);
  }
  switcher($("#lookSwitch"), "Teacher in this look", TEACHERS, "T1", drawLooks);
  drawLooks("T1");

  /* 3 Games */
  var choice = { game: "balloons", klass: "beginner", look: "a", teacher: "T1" };
  var mounted = null, guide = null;
  var host = $("#gameHost"), side = $("#gameTeacher");
  // A teacher line from section 1 stops as soon as the games are used, so two voices never overlap.
  $("#games").addEventListener("click", function () { window.Teachers.stopAll(); }, true);
  function drawGame() {
    if (mounted && mounted.destroy) mounted.destroy();
    mounted = null;
    if (guide) guide.destroy();
    host.innerHTML = "";
    host.className = "look-" + choice.look;
    guide = window.Teachers.mount(side, choice.teacher, { size: 230 });
    var inner = el("div");
    host.appendChild(inner);
    if (!window.SampleGames) {
      inner.appendChild(el("p", "", "Games are being added."));
      return;
    }
    inner.addEventListener("teacher-mood", function (e) {
      var d = e.detail || {};
      guide.mood(d.mood);
      guide.bubble(d.ru, d.en);
    });
    mounted = window.SampleGames.mount(inner, { game: choice.game, klass: choice.klass, base: "games/" });
  }
  function pick(key) { return function (v) { choice[key] = v; drawGame(); }; }
  var controls = $("#gameSwitch");
  switcher(controls, "Game", [["balloons", "Balloons"], ["memory", "Memory"], ["train", "Syllable train"]], choice.game, pick("game"));
  switcher(controls, "Class", [["beginner", "Beginner"], ["older", "Older"]], choice.klass, pick("klass"));
  switcher(controls, "Look", [["a", "A Train"], ["b", "B River"], ["c", "C Space"]], choice.look, pick("look"));
  switcher(controls, "Teacher", TEACHERS, choice.teacher, pick("teacher"));
  drawGame();

  /* 4 Wording */
  var W = window.WORDING;
  function table(title, heads, rows) {
    var box = $("#wordingTables");
    box.appendChild(el("h3", "", title + " (" + rows.length + ")"));
    var t = el("table"), head = el("thead"), hr = el("tr"), body = el("tbody");
    heads.forEach(function (h) { hr.appendChild(el("th", "", h)); });
    head.appendChild(hr);
    rows.forEach(function (r) {
      var tr = el("tr");
      r.forEach(function (v, i) {
        var td = el("td", "", v);
        td.setAttribute("data-label", heads[i]);
        tr.appendChild(td);
      });
      body.appendChild(tr);
    });
    t.appendChild(head);
    t.appendChild(body);
    box.appendChild(t);
  }
  table("Changed lines", ["When it is said", "Old Russian", "New Russian", "English"], W.changed);
  table("New teacher lines", ["When it is said", "New Russian", "English"], W.added);
  var list = $("#checkList");
  W.check.forEach(function (c) { list.appendChild(el("li", "", c)); });
})();
