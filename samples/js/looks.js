/* The three looks: background art, letter shapes, level pictures and the three phone screens. */
(function () {
  "use strict";
  var INK = "#1f2347";
  var S = 'stroke="' + INK + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function svg(box, body, cls) {
    return '<svg class="' + (cls || "") + '" viewBox="' + box + '" aria-hidden="true" focusable="false">' + body + "</svg>";
  }
  function path(d, fill, extra) { return '<path d="' + d + '" fill="' + fill + '" ' + (extra == null ? S : extra) + "/>"; }
  function dot(x, y, r, fill, extra) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '" ' + (extra || "") + "/>"; }
  function rect(x, y, w, h, r, fill, extra) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + fill + '" ' + (extra == null ? S : extra) + "/>";
  }

  /* ---------- level pictures ---------- */
  var LEVELS = [
    { ru: "Знакомство", en: "Meet", icon: path("M3 16 Q16 3 29 16 Q16 29 3 16Z", "#fff") + dot(16, 16, 6, INK) + dot(18, 14, 2, "#fff") },
    { ru: "Слова", en: "Words", icon: rect(4, 6, 24, 20, 4, "#fff") + dot(11, 13, 3, "#ffb82e") + path("M6 24 L14 17 L18 21 L22 15 L27 24Z", "#38a476", "") },
    { ru: "Читай", en: "Read", icon: path("M16 9 Q10 4 3 7 V25 Q10 22 16 27 Q22 22 29 25 V7 Q22 4 16 9Z", "#fff") + path("M16 9 V27 M7 12 l5 1 M7 17 l5 1 M20 13 l5 -1 M20 18 l5 -1", "none") },
    { ru: "Собери", en: "Build", icon: rect(3, 16, 12, 12, 2, "#fff") + rect(17, 16, 12, 12, 2, "#ffc93c") + rect(10, 3, 12, 12, 2, "#ff8a7a") },
    { ru: "Мастер", en: "Master", icon: path("M16 3 L20 12 L29 13 L22 19 L24 29 L16 24 L8 29 L10 19 L3 13 L12 12Z", "#fff") }
  ];
  function levelBadge(i, state) {
    return '<span class="badge l' + (i + 1) + " " + state + '">' + svg("0 0 32 32", LEVELS[i].icon) + "</span>";
  }

  /* ---------- backgrounds, in layers, on a 320 x 640 screen ---------- */
  function cloud(x, y, s) {
    return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')"><path d="M0 24 Q-2 10 14 12 Q18 -4 36 2 Q54 -4 56 14 Q74 12 70 26 Q68 32 58 32 H10 Q0 32 0 24Z" fill="#fff"/></g>';
  }
  function pine(x, y, s) {
    return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' + rect(-3, 14, 6, 12, 1, "#8b5a36") +
      path("M0 -24 L13 -4 H7 L17 16 H-17 L-7 -4 H-13Z", "#3f8f6b") + "</g>";
  }
  function birch(x, y, s) {
    var leaves = "";
    [[0, -56, 15, 20, "#9fd27f"], [-14, -38, 12, 19, "#7fbf74"], [14, -36, 12, 20, "#7fbf74"], [-6, -26, 9, 17, "#b7dd86"], [7, -48, 9, 15, "#b7dd86"]].forEach(function (l) {
      leaves += '<ellipse cx="' + l[0] + '" cy="' + l[1] + '" rx="' + l[2] + '" ry="' + l[3] + '" fill="' + l[4] + '" ' + S + "/>";
    });
    return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' + path("M-5 34 L-3 -40 H3 L5 34Z", "#fff") +
      path("M-4 -6 h5 M0 6 h4 M-4 17 h5 M0 26 h4", "none") + leaves + "</g>";
  }
  function house(x, y, s, wall, roof) {
    return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' + rect(-18, -12, 36, 26, 2, wall) +
      path("M-24 -10 L0 -30 L24 -10Z", roof) + rect(-11, -5, 10, 9, 1, "#bfe3ff") + rect(5, -1, 8, 15, 1, "#8b5a36") +
      path("M-6 -5 v9 M-11 -1 h10", "none") + "</g>";
  }
  function starPath(x, y, r, fill, extra) {
    var d = "", i, a, k;
    for (i = 0; i < 10; i++) {
      a = -Math.PI / 2 + i * Math.PI / 5;
      k = i % 2 ? r * 0.48 : r;
      d += (i ? "L" : "M") + (x + Math.cos(a) * k).toFixed(1) + " " + (y + Math.sin(a) * k).toFixed(1);
    }
    return '<path d="' + d + 'Z" fill="' + fill + '" ' + (extra || "") + "/>";
  }
  function planet(x, y, r, fill, spot, ring) {
    var turn = 'transform="rotate(-18 ' + x + " " + y + ')"';
    var back = ring ? '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r * 1.6 + '" ry="' + r * 0.42 + '" fill="none" stroke="' + ring + '" stroke-width="7" ' + turn + "/>" : "";
    var front = ring ? '<path d="M' + (x - r * 1.6) + " " + y + " A" + r * 1.6 + " " + r * 0.42 + " 0 0 0 " + (x + r * 1.6) + " " + y + '" fill="none" stroke="' + ring + '" stroke-width="7" stroke-linecap="round" ' + turn + "/>" : "";
    return back + dot(x, y, r, fill) + dot(x - r * 0.35, y - r * 0.3, r * 0.2, spot) + dot(x + r * 0.35, y + r * 0.25, r * 0.28, spot) + dot(x + r * 0.2, y - r * 0.5, r * 0.11, spot) + front;
  }

  var ART = {
    a: function () {
      return rect(0, 0, 320, 640, 0, "#dff1ff", "") + dot(292, 92, 26, "#ffd766") + cloud(18, 74, 0.9) + cloud(160, 176, 0.6) +
        path("M0 330 Q70 250 150 320 Q230 240 320 300 V640 H0Z", "#c3e3cd", "") +
        path("M0 420 Q90 360 180 420 Q250 380 320 405 V640 H0Z", "#a5d3b3", "") +
        path("M0 520 Q100 480 210 525 Q270 540 320 510 V640 H0Z", "#8cc39d", "") +
        pine(20, 312, 1) + pine(52, 328, 0.75) + pine(304, 430, 1) + pine(276, 444, 0.7) + pine(22, 456, 0.9) +
        house(292, 592, 1, "#fff3d2", "#ff6556") + pine(24, 598, 1.2) + pine(60, 612, 0.9);
    },
    b: function () {
      return rect(0, 0, 320, 640, 0, "#dcf2fa", "") + dot(146, 96, 22, "#ffd766") + cloud(196, 76, 0.8) + cloud(96, 164, 0.5) +
        path("M0 250 Q40 214 80 240 Q120 196 170 236 Q230 200 270 232 Q300 214 320 226 V640 H0Z", "#a9d3c6", "") +
        path("M0 300 Q90 270 170 310 Q250 280 320 296 V640 H0Z", "#cbe5b9", "") +
        path("M0 560 Q90 520 190 560 Q260 580 320 548 V640 H0Z", "#aed39d", "") +
        birch(22, 334, 0.9) + birch(46, 318, 0.65) + birch(302, 448, 0.85) + house(288, 576, 0.9, "#ffd9a8", "#3f74c9") +
        birch(20, 596, 1) + house(62, 610, 0.9, "#fff3d2", "#c65a3a") + birch(306, 612, 0.9);
    },
    c: function () {
      var s = rect(0, 0, 320, 640, 0, "#1b1f4a", "");
      for (var i = 0; i < 46; i++) s += dot((i * 137 + 23) % 320, (i * 89 + 41) % 640, i % 7 === 0 ? 2.2 : 1.2, "#e9ebff");
      s += path("M-10 210 Q80 150 190 190 T330 150 V250 Q230 290 130 250 T-10 290Z", "#242a5e", "");
      s += starPath(36, 90, 8, "#ffc93c") + starPath(298, 204, 6, "#ffc93c") + starPath(150, 92, 5, "#ffc93c");
      return s + planet(296, 598, 40, "#ff8f7a", "#e86f5c", "#ffd766") + planet(20, 616, 30, "#8f86e8", "#776ccc");
    }
  };

  /* ---------- the road between the letters ---------- */
  var SPOTS = [[58, 140], [160, 170], [250, 236], [178, 318], [72, 368], [176, 426]];
  var ROAD = "M-30 130 C10 134 28 140 58 140 S128 156 160 170 S254 196 250 236 S216 306 178 318 S68 322 72 368 S128 420 176 426 S280 440 352 420";
  function stroke(color, w, dash, extra) {
    return '<path d="' + ROAD + '" fill="none" stroke="' + color + '" stroke-width="' + w + '" stroke-linecap="' + (dash ? "butt" : "round") + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : "") + " " + (extra || "") + "/>";
  }
  var ROADS = {
    a: function () {
      return stroke("#f4e2bd", 40) + stroke("#8b5a36", 28, "6 10") + stroke(INK, 19) + stroke("#f4e2bd", 13) + stroke("#8b5a36", 13, "6 10");
    },
    b: function () {
      return stroke("#f0dca6", 68) + stroke("#4fb0d8", 56) + stroke("#8fd3ee", 3, "14 26", 'transform="translate(-6 -14)"') +
        stroke("#8fd3ee", 3, "10 30", 'transform="translate(6 15)"');
    },
    c: function () { return stroke("#4a5096", 22) + stroke("#ffc93c", 5, "3 12"); }
  };
  var SIGNS = {
    a: function (x, y) { return house(x, y, 1.05, "#fff3d2", "#c2362b"); },
    b: function (x, y) { return house(x - 14, y + 2, 0.8, "#ffd9a8", "#3f74c9") + house(x + 14, y, 1, "#fff3d2", "#c65a3a"); },
    c: function (x, y, n) { return n === 1 ? planet(x, y - 2, 24, "#ff8f7a", "#e86f5c", "#ffd766") : planet(x, y - 2, 23, "#8f86e8", "#776ccc", "#7fd8d0"); }
  };
  var RIDER = {
    a: '<g transform="translate(268 176)">' + rect(0, 8, 36, 20, 4, "#c2362b") + rect(20, -6, 18, 24, 3, "#c2362b") + rect(24, -1, 10, 9, 1, "#bfe3ff") +
      rect(5, -2, 9, 12, 1, INK, "") + dot(9, 30, 7, "#454b7a", S) + dot(29, 30, 7, "#454b7a", S) + dot(8, -10, 5, "#fff") + dot(2, -19, 7, "#fff") + "</g>",
    b: '<g class="bob"><g transform="translate(262 184)">' + path("M0 16 H48 Q43 33 32 33 H14 Q5 31 0 16Z", "#c65a3a") + path("M24 16 V-18", "none") +
      path("M27 -16 Q48 -4 44 12 L27 12Z", "#fff") + path("M21 -12 L6 10 H21Z", "#ffd766") + "</g></g>",
    c: '<g class="bob"><g transform="translate(288 190) rotate(30)">' + path("M0 -24 Q16 -8 12 18 H-12 Q-16 -8 0 -24Z", "#fff") + dot(0, -5, 6, "#8fd3ee", S) +
      path("M-12 6 L-22 24 L-11 18Z M12 6 L22 24 L11 18Z", "#ff6556") + path("M-7 20 Q0 40 7 20Z", "#ffc93c") + "</g></g>"
  };

  var SCENE = {
    a: { box: "258 150 60 72", art: RIDER.a },
    b: { box: "256 158 60 64", art: RIDER.b },
    c: { box: "262 160 52 60", art: RIDER.c }
  };

  /* ---------- letter shapes ---------- */
  var NODE = {
    a: '<rect class="shape" x="5" y="8" width="66" height="50" rx="12"/><path class="trim" d="M9 8 Q38 -3 67 8"/>' +
      '<circle class="wheel" cx="21" cy="59" r="9"/><circle class="wheel" cx="55" cy="59" r="9"/><circle cx="21" cy="59" r="3" fill="#fff"/><circle cx="55" cy="59" r="3" fill="#fff"/>',
    b: '<path class="shape" d="M38 4 C58 4 72 18 72 35 C72 54 57 66 38 66 C19 66 4 54 4 35 C4 20 14 8 29 5 L38 17Z"/>' +
      '<path class="vein" d="M38 62 v-8 M14 46 l7 -4 M62 46 l-7 -4"/>',
    c: '<circle class="shape" cx="38" cy="35" r="31"/><circle class="crater" cx="18" cy="28" r="5"/><circle class="crater" cx="57" cy="50" r="6"/><circle class="crater" cx="52" cy="14" r="3.5"/>'
  };
  function node(look, upper, state, big) {
    var y = look === "a" ? 45 : 47;
    var ring = look === "c" && state === "current" ? '<ellipse class="orbit" cx="38" cy="37" rx="42" ry="12" transform="rotate(-16 38 37)"/>' : "";
    var lock = state === "locked" ? '<g transform="translate(58 42)"><path d="M4 8 V5 a5 5 0 0 1 10 0 V8" fill="none" ' + S + "/>" + rect(1, 8, 16, 13, 3, "#ffc93c") + "</g>" : "";
    var tick = state === "done" ? '<g transform="translate(56 0)">' + dot(9, 9, 10, "#fff", S) + path("M4 9 l4 4 l7 -8", "none") + "</g>" : "";
    return svg("-6 -4 88 76", ring + NODE[look] + '<text class="ltr" x="38" y="' + y + '" text-anchor="middle">' + upper + "</text>" + lock + tick, "shape-svg" + (big ? " big" : ""));
  }

  /* ---------- screens ---------- */
  function phone(look, label, extra) {
    var wrap = el("figure", "phone-wrap");
    var p = el("div", "phone look-" + look, svg("0 0 320 640", ART[look]() + (extra || ""), "bg-art"));
    wrap.appendChild(p);
    wrap.appendChild(el("figcaption", "", label));
    return { wrap: wrap, p: p };
  }
  function place(parent, item, x, y, w) {
    item.style.left = x + "px";
    item.style.top = y + "px";
    if (w) item.style.width = w + "px";
    parent.appendChild(item);
    return item;
  }
  function ringSvg(done, goal) {
    var f = Math.round(done / goal * 100);
    return svg("0 0 48 48", '<circle cx="24" cy="24" r="19" class="ring-back"/><circle cx="24" cy="24" r="19" class="ring-fill" pathLength="100" stroke-dasharray="' + f + " " + (100 - f) + '" transform="rotate(-90 24 24)"/>') +
      "<b>" + done + "/" + goal + "</b>";
  }
  function starIcon() { return svg("0 0 24 24", starPath(12, 12.5, 11, "#ffb300", 'stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round"'), "staricon"); }

  function home(look, teacher, live) {
    var signs = SIGNS[look](262, 116, 1) + SIGNS[look](278, 350, 2);
    var s = phone(look, "1. Home path", ROADS[look]() + signs + RIDER[look]);
    var p = s.p;
    place(p, el("div", "chip week", '<span lang="ru">Неделя 1</span><small>Week 1</small>'), 12, 12);
    place(p, el("div", "chip stars", starIcon() + "<b>12</b>"), 164, 16);
    place(p, el("div", "goal", ringSvg(2, 3)), 250, 10).setAttribute("aria-label", "Daily goal: 2 of 3 lessons");
    place(p, el("div", "tag", '<span lang="ru">Неделя 1</span>'), 226, 134);
    place(p, el("div", "tag shut", '<span lang="ru">Неделя 2</span>'), 226, 370);
    var letters = [["А", "done", 5], ["У", "done", 4], ["О", "current", 2], ["М", "locked", 0], ["С", "locked", 0], ["Х", "locked", 0]];
    letters.forEach(function (l, i) {
      var b = el("button", "node " + l[1], node(look, l[0], l[1]));
      b.type = "button";
      b.setAttribute("aria-label", "Letter " + l[0] + ", " + l[1]);
      var pips = "";
      for (var j = 0; j < 5; j++) pips += '<i class="pip l' + (j + 1) + (j < l[2] ? " on" : "") + '"></i>';
      b.appendChild(el("span", "pips", pips));
      place(p, b, SPOTS[i][0] - 38, SPOTS[i][1] - 34);
    });
    var corner = place(p, el("div", "corner"), 14, 210);
    live.push(window.Teachers.mount(corner, teacher, { size: 76 }));
    var row = LEVELS.map(function (lv, i) {
      var st = i < 2 ? "done" : i === 2 ? "current" : "locked";
      return '<li class="' + st + '">' + levelBadge(i, st) + '<span lang="ru">' + lv.ru + "</span></li>";
    }).join("");
    place(p, el("div", "panel", '<h4 lang="ru">Буква О</h4><ul class="levels">' + row + "</ul>"), 8, 478);
    return s.wrap;
  }

  function play(src) { new Audio(src).play().catch(function () {}); }

  function game(look, teacher, live) {
    var s = phone(look, "2. Game: hear the sound, choose the letter");
    var p = s.p;
    place(p, el("div", "chip week", '<span lang="ru">Буква О</span><small>Hear and tap</small>'), 12, 12);
    place(p, el("div", "bar", '<i style="width:40%"></i>'), 146, 30);
    var speak = el("button", "speaker", svg("0 0 64 64", path("M8 24 H20 L36 10 V54 L20 40 H8Z", "#fff") + path("M43 22 Q52 32 43 42 M49 14 Q66 32 49 50", "none", 'stroke="#fff" stroke-width="5" stroke-linecap="round"')));
    speak.type = "button";
    speak.setAttribute("aria-label", "Play the sound");
    speak.onclick = function () { window.Teachers.stopAll(); play("../audio/snd_o.mp3"); };
    place(p, speak, 108, 92);
    var reveal = place(p, el("div", "reveal", '<img src="media/oblako.svg" alt="cloud"><span lang="ru"><b>О</b>блако</span>'), 90, 218);
    var t, note;
    place(p, el("div", "scene", svg(SCENE[look].box, SCENE[look].art)), 60, 214);
    var choices = ["А", "О", "У"].map(function (letter, i) {
      var b = el("button", "node choice", node(look, letter, "plain", true));
      b.type = "button";
      b.setAttribute("aria-label", "Letter " + letter);
      b.onclick = function () {
        var right = letter === "О";
        choices.forEach(function (c) { c.classList.remove("yes", "no"); });
        b.classList.add(right ? "yes" : "no");
        reveal.classList.toggle("on", right);
        note.innerHTML = right ? '<span lang="ru">Правильно!</span><small>Correct!</small>' : '<span lang="ru">Попробуй ещё раз</span><small>Try once more</small>';
        t.mood(right ? "cheer" : "try");
      };
      place(p, b, 10 + i * 102, 376);
      return b;
    });
    var corner = place(p, el("div", "corner"), 10, 508);
    t = window.Teachers.mount(corner, teacher, { size: 96 });
    live.push(t);
    note = place(p, el("div", "speech", '<span lang="ru">Послушай и нажми</span><small>Listen and tap</small>'), 120, 520);
    note.setAttribute("aria-live", "polite");
    return s.wrap;
  }

  function bigStar(x, y, r) { return starPath(x, y, r, "#ffc93c", 'stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"'); }

  function reward(look, teacher, live) {
    var s = phone(look, "3. Reward");
    var p = s.p;
    var burst = "";
    var colours = ["#ffc93c", "#ff6556", "#7987ff", "#3fb8a8", "#ff8fc0"];
    for (var i = 0; i < 34; i++) {
      var a = i * 2.399, r = 70 + (i * 37) % 80;
      burst += '<i style="--x:' + Math.round(Math.cos(a) * r) + "px;--y:" + Math.round(Math.sin(a) * r * 1.3) + "px;--r:" + (i * 71) % 360 +
        "deg;--d:" + (i % 5) * 40 + "ms;background:" + colours[i % 5] + '"></i>';
    }
    var stars = svg("0 0 240 90", "<g>" + bigStar(46, 54, 30) + '</g><g class="s2">' + bigStar(120, 46, 40) + '</g><g class="s3">' + bigStar(194, 54, 30) + "</g>");
    var confetti = place(p, el("div", "confetti", burst), 160, 250);
    confetti.setAttribute("aria-hidden", "true");
    place(p, el("div", "title", '<span lang="ru">Молодец!</span><small>Well done!</small>'), 16, 14);
    place(p, el("div", "bigstars", stars), 40, 100);
    var corner = place(p, el("div", "hero"), 50, 176);
    var t = window.Teachers.mount(corner, teacher, { size: 220, bubble: false });
    t.mood("cheer");
    live.push(t);
    var words = [["oblako", "облако"], ["ostrov", "остров"], ["osen", "осень"]].map(function (w) {
      return '<li><img src="media/' + w[0] + '.svg" alt=""><span lang="ru">' + w[1] + "</span></li>";
    }).join("");
    place(p, el("div", "panel prize", '<h4><span lang="ru">Буква О</span> ' + starIcon() + ' +3</h4><ul class="words">' + words + "</ul>"), 8, 390);
    var again = el("button", "cta", '<span lang="ru">Ещё раз</span> <small>Celebrate again</small>');
    again.type = "button";
    place(p, again, 40, 564, 240);
    again.onclick = function () {
      p.classList.remove("go");
      void p.offsetWidth;
      p.classList.add("go");
      t.mood("rest");
      setTimeout(function () { t.mood("cheer"); }, 90);
    };
    return s.wrap;
  }

  var INFO = {
    a: { name: "Look A: Train", note: "Letters are wagons. Each week is a station." },
    b: { name: "Look B: River trip", note: "A boat sails past birches. Each week is a village. Letters are water-lily leaves." },
    c: { name: "Look C: Space", note: "A rocket flies the route. Each week is a planet." }
  };

  /* Draws all three looks into root with the given teacher. Returns a cleanup function. */
  function render(root, teacher) {
    var live = [];
    root.innerHTML = "";
    ["a", "b", "c"].forEach(function (look) {
      var block = el("article", "look look-" + look);
      block.id = "look-" + look;
      block.appendChild(el("h3", "", INFO[look].name));
      block.appendChild(el("p", "", INFO[look].note));
      var row = el("div", "phones");
      row.appendChild(home(look, teacher, live));
      row.appendChild(game(look, teacher, live));
      row.appendChild(reward(look, teacher, live));
      block.appendChild(row);
      var key = LEVELS.map(function (lv, i) { return "<li>" + levelBadge(i, "done") + "<span>" + lv.en + "</span></li>"; }).join("");
      block.appendChild(el("ul", "levelkey", key));
      root.appendChild(block);
    });
    return function () { live.forEach(function (t) { t.destroy(); }); };
  }

  window.Looks = { render: render };
})();
