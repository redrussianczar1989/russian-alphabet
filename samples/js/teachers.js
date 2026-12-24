/* Teacher characters, drawn as inline SVG. Each has an own build, face, hair and way of holding the arms.
   Teachers.mount(el, "T1"|"T2"|"T3", {size, bubble}) -> {mood, say, bubble, stop, destroy} */
(function () {
  "use strict";
  var INK = "#1f2347";
  var BASE = "../audio/";
  var speaking = null; // only one teacher talks at a time
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");

  function P(d, fill, extra) {
    return '<path d="' + d + '" fill="' + fill + '" stroke="' + INK + '" stroke-width="5" ' + (extra || "") + "/>";
  }
  function F(d, fill) { return '<path d="' + d + '" fill="' + fill + '"/>'; }
  function L(d, w, color) {
    return '<path d="' + d + '" fill="none" stroke="' + (color || INK) + '" stroke-width="' + (w || 5) + '"/>';
  }
  function O(cx, cy, rx, ry, fill, extra) {
    return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '" ' + (extra || "") + "/>";
  }
  var ST = 'stroke="' + INK + '" stroke-width="5"';
  var THIN = 'stroke="' + INK + '" stroke-width="3.5"';

  function flower(x, y, petal, core, k) {
    var s = "", r = 4 * (k || 1);
    [[0, -6], [6, -1], [4, 6], [-4, 6], [-6, -1]].forEach(function (p) {
      s += O(x + p[0] * (k || 1), y + p[1] * (k || 1), r, r, petal);
    });
    return s + O(x, y, r * 0.8, r * 0.8, core);
  }
  function at(x, y, body, mirror) {
    return '<g transform="translate(' + x + " " + y + ")" + (mirror ? " scale(-1 1)" : "") + '">' + body + "</g>";
  }
  function eyesGroup(open, x1, x2, y) {
    var happy = function (x) { return L("M" + (x - 14) + " " + (y + 5) + " Q" + x + " " + (y - 12) + " " + (x + 14) + " " + (y + 5), 5.5); };
    return '<g class="tc-eyes">' + open + '</g><g class="tc-happy">' + happy(x1) + happy(x2) + "</g>";
  }
  function mouths(transform) {
    var dark = "#8f2f3d";
    var tongue = "#ff8fa3";
    var line = 'stroke="' + INK + '" stroke-width="4.5"';
    return '<g transform="' + transform + '">' +
      '<g class="m m0">' + L("M202 189 Q220 206 238 189", 5.5) + "</g>" +
      '<g class="m m1"><path d="M207 190 Q220 186 233 190 Q232 205 220 205 Q208 205 207 190Z" fill="' + dark + '" ' + line + "/>" + O(220, 200, 7, 3.5, tongue) + "</g>" +
      '<g class="m m2"><path d="M198 186 Q220 192 242 186 Q242 216 220 216 Q198 216 198 186Z" fill="' + dark + '" ' + line + "/>" + O(220, 208, 12, 6, tongue) + "</g>" +
      '<g class="m m3">' + O(220, 197, 10, 12, dark, line) + O(220, 203, 6, 3, tongue) + "</g>" +
      '<g class="m m4"><path d="M200 188 Q220 185 240 188 Q235 205 220 205 Q205 205 200 188Z" fill="' + dark + '" ' + line + "/>" +
      F("M205 190 Q220 188 235 190 L233 194 Q220 197 207 194Z", "#fff") + "</g></g>";
  }

  /* ================= T1: young woman, slim, heart-shaped face, side braid ================= */
  var SKIN1 = "#ffd0a6";
  var HAIR1 = "#8b4a2b";
  function almondEye(x, mirror) {
    var y = 142;
    return at(x, y, '<g class="tc-eye">' +
      '<path d="M-15 3 C-13 -12 8 -17 16 -5 C12 11 -7 15 -15 3Z" fill="#fff" ' + THIN + "/>" +
      O(0, -1, 9, 10.5, "#3f8a68") + O(0, 0, 5, 6, INK) + O(3.5, -5, 3.5, 3.5, "#fff") + O(-3, 5, 1.6, 1.6, "#fff") +
      L("M-16 3 C-13 -13 8 -19 17 -6 l6 -5", 5) + "</g>", mirror);
  }
  var T1 = {
    sleeve: "#ff6556", cuff: "#fff3d2", skin: SKIN1, paw: false, armW: 30,
    shoulder: { l: [177, 272], r: [263, 272] },
    back: P("M158 132 C152 78 188 50 224 50 C268 50 296 86 288 144 C286 172 298 190 284 206 C270 218 254 206 258 186 L184 186 C180 200 164 204 158 192 C150 176 160 158 158 132Z", HAIR1),
    body: P("M190 374 L250 374 L276 474 L164 474Z", "#2f4a8c") + L("M204 392 L194 472 M236 392 L246 472 M220 392 L220 472", 3.5, "#1f3266") +
      P("M212 246 C192 250 170 258 167 280 C162 306 176 336 190 376 L250 376 C264 336 278 306 273 280 C270 258 248 250 228 246Z", "#ff6556") +
      F("M208 248 L232 248 L228 372 L212 372Z", "#fff3d2") + L("M208 250 L212 372 M232 250 L228 372", 4) +
      flower(220, 290, "#4a63d6", "#ffc93c", 0.8) + flower(220, 322, "#4a63d6", "#ffc93c", 0.8) + flower(220, 354, "#4a63d6", "#ffc93c", 0.8) +
      P("M188 368 L252 368 L251 384 L189 384Z", "#ffc93c") + O(220, 376, 8, 8, "#fff3d2", THIN),
    neck: P("M209 190 L209 250 Q220 264 231 250 L231 190Z", SKIN1) +
      P("M209 244 Q194 250 196 270 Q212 270 220 258Z", "#fff") + P("M231 244 Q246 250 244 270 Q228 270 220 258Z", "#fff"),
    head: O(166, 148, 10, 14, SKIN1, ST) + O(274, 148, 10, 14, SKIN1, ST) +
      O(165, 164, 4, 4, "#ffc93c", 'stroke="' + INK + '" stroke-width="2.5"') + O(275, 164, 4, 4, "#ffc93c", 'stroke="' + INK + '" stroke-width="2.5"') +
      P("M166 130 C166 90 190 72 220 72 C250 72 274 90 274 130 C274 162 262 186 243 203 Q232 213 220 214 Q208 213 197 203 C178 186 166 162 166 130Z", SKIN1) +
      O(184, 170, 11, 7, "#ff8f8f", 'opacity=".7"') + O(256, 170, 11, 7, "#ff8f8f", 'opacity=".7"') +
      L("M219 156 q1 9 -2 12 q4 4 9 0", 3.5, "#b8684a") +
      eyesGroup(almondEye(196, true) + almondEye(244, false), 196, 244, 142) +
      '<g class="tc-brows">' + L("M181 119 Q194 108 210 115", 4.5, "#6b3620") + L("M230 115 Q246 108 259 119", 4.5, "#6b3620") + "</g>" +
      mouths("translate(220 185) scale(.84) translate(-220 -196)") +
      P("M164 140 C156 86 186 58 224 58 C264 58 288 88 278 140 C262 128 254 112 250 94 C232 118 202 134 170 134 C168 137 166 139 164 140Z", HAIR1) +
      L("M184 92 Q206 72 236 74 M262 92 Q274 104 276 122", 3.5, "#b8714a") +
      L("M170 92 Q214 46 272 90", 14) + L("M170 92 Q214 46 272 90", 7, "#4a63d6") +
      flower(248, 68, "#fff", "#ffc93c", 1.1),
    over: P("M166 184 C186 186 198 204 187 220 C200 232 198 250 188 256 C201 268 199 286 190 292 C201 304 199 318 192 326 L178 328 C168 320 166 306 176 294 C164 286 162 270 174 258 C159 250 158 232 172 222 C159 210 156 194 166 184Z", HAIR1) +
      L("M172 222 Q180 238 187 220 M174 258 Q182 274 188 256 M176 294 Q184 310 190 292 M180 236 v8 M182 272 v8", 4) +
      P("M178 334 C170 352 176 366 188 369 C198 359 200 345 192 334Z", HAIR1) +
      P("M185 328 C164 314 160 348 182 340 L188 340 C210 348 208 314 185 328Z", "#4a63d6") + O(185, 332, 6, 7, "#4a63d6", THIN),
    poses: {
      rest:  { l: [146, 330, 158, 368, "soft", 98, 0],     r: [294, 330, 282, 368, "soft", 82, 1] },
      talk:  { l: [146, 330, 158, 368, "soft", 98, 0],     r: [316, 330, 334, 280, "open", -62, 0] },
      point: { l: [124, 326, 172, 364, "open", 30, 0],     r: [300, 322, 324, 268, "point", -35, 0] },
      cheer: { l: [132, 250, 112, 174, "open", -104, 1],   r: [308, 250, 328, 174, "open", -76, 0] },
      "try": { l: [146, 330, 158, 368, "soft", 98, 0],     r: [304, 346, 338, 320, "offer", -16, 0] },
      mini:  { l: [146, 352, 140, 450, "open", 96, 0],     r: [312, 318, 298, 264, "open", -74, 0] }
    },
    mini: "78 38 284 284"
  };

  /* ================= T2: babushka, round and soft, headscarf, round glasses ================= */
  var SKIN2 = "#f9c49a";
  var SCARF = "#c2362b";
  function softEye(x) {
    return at(x, 160, '<g class="tc-eye">' + O(0, 0, 10.5, 9.5, "#fff") + O(0, 1, 7, 7.5, "#4a6fb0") + O(0, 1.5, 3.8, 4.2, INK) +
      O(2.5, -2, 2.5, 2.5, "#fff") + L("M-12 -2 Q0 -16 12 -2", 5) + L("M-8 10 Q0 6 8 10", 2.5, "#c9785a") + "</g>");
  }
  function lens(cx) {
    return '<rect x="' + (cx - 23) + '" y="141" width="46" height="38" rx="18" fill="rgba(255,255,255,.12)" stroke="#8a5a14" stroke-width="4"/>' +
      L("M" + (cx + 9) + " 147 q7 3 8 10", 3, "#fff");
  }
  var BIG = '<g transform="translate(220 214) scale(1.08) translate(-220 -202)">';
  T1.back = BIG + T1.back + "</g>";
  T1.head = BIG + T1.head + "</g>";

  var T2 = {
    sleeve: "#7a4fb5", cuff: "#d9c6f5", skin: SKIN2, paw: false, armW: 44,
    shoulder: { l: [162, 298], r: [278, 298] },
    back: "",
    body: P("M106 474 C104 394 116 324 152 290 C170 270 192 258 220 258 C248 258 270 270 288 290 C324 324 336 394 334 474Z", "#7a4fb5") +
      P("M194 264 L246 264 L236 340 L242 474 L198 474 L204 340Z", "#3f5aa8") +
      flower(220, 312, "#fff3d2", "#ffc93c", 0.8) + flower(218, 356, "#fff3d2", "#ffc93c", 0.8) + flower(222, 420, "#fff3d2", "#ffc93c", 0.8) +
      L("M184 270 L194 340 L188 474 M256 270 L246 340 L252 474", 3.5, "#d9c6f5") +
      O(178, 366, 8, 8, "#ffc93c", THIN) + O(176, 402, 8, 8, "#ffc93c", THIN) +
      L("M128 418 q20 10 40 0 M272 418 q20 10 40 0", 4),
    neck: "",
    head: P("M148 156 C148 106 178 86 220 86 C262 86 292 106 292 156 C292 188 282 212 260 224 Q240 238 220 238 Q200 238 180 224 C158 212 148 188 148 156Z", SKIN2) +
      O(175, 193, 16, 11, "#ff8f86", 'opacity=".65"') + O(265, 193, 16, 11, "#ff8f86", 'opacity=".65"') +
      eyesGroup(softEye(195) + softEye(245), 195, 245, 160) +
      L("M167 155 l-10 -5 M167 166 l-10 2 M273 155 l10 -5 M273 166 l10 2", 2.8, "#c9785a") +
      '<g class="tc-brows">' + L("M180 135 Q194 128 209 134", 6, "#9a9db8") + L("M231 134 Q246 128 260 135", 6, "#9a9db8") + "</g>" +
      lens(195) + lens(245) + L("M218 154 Q220 150 222 154", 4, "#8a5a14") +
      L("M213 180 Q208 193 220 193 Q232 193 228 180", 3.8, "#b8684a") +
      L("M192 201 q-7 9 -2 18 M248 201 q7 9 2 18", 2.8, "#d98e6a") +
      mouths("translate(0 13)") +
      P("M153 160 C148 112 178 86 220 86 C262 86 292 112 287 160 C278 144 274 132 264 122 C246 122 230 114 221 100 C210 116 194 124 176 124 C167 134 160 146 153 160Z", "#dfe1ee") +
      L("M221 92 L221 100 M206 100 Q190 114 170 122 M236 100 Q252 114 272 122", 3, "#a9adc6") +
      '<path fill-rule="evenodd" fill="' + SCARF + '" ' + ST + ' d="M220 50 C158 50 122 108 130 180 C136 220 172 244 212 250 L228 250 C268 244 304 220 310 180 C318 108 282 50 220 50Z ' +
      'M220 90 C264 90 292 116 292 158 C292 196 266 234 220 238 C174 234 148 196 148 158 C148 116 176 90 220 90Z"/>' +
      L("M140 150 Q150 92 196 68", 3.5, "#e8675a") +
      flower(172, 82, "#fff3d2", "#ffc93c", 0.9) + flower(220, 68, "#fff3d2", "#ffc93c", 0.9) + flower(268, 82, "#fff3d2", "#ffc93c", 0.9) +
      flower(138, 134, "#fff3d2", "#ffc93c", 0.8) + flower(302, 134, "#fff3d2", "#ffc93c", 0.8) +
      P("M214 246 L186 250 L188 292 Q204 284 222 260Z", SCARF) + P("M226 246 L254 250 L252 292 Q236 284 218 260Z", SCARF) +
      O(220, 250, 15, 12, SCARF, ST) + flower(198, 270, "#fff3d2", "#ffc93c", 0.6) + flower(242, 270, "#fff3d2", "#ffc93c", 0.6),
    over: "",
    poses: {
      rest:  { l: [120, 370, 188, 386, "soft", 6, 0],      r: [320, 370, 248, 390, "soft", 174, 1] },
      talk:  { l: [120, 370, 188, 386, "soft", 6, 0],      r: [340, 366, 350, 312, "open", -60, 0] },
      point: { l: [120, 370, 188, 386, "soft", 6, 0],      r: [330, 344, 324, 272, "point", -35, 0] },
      cheer: { l: [100, 312, 108, 220, "open", -100, 1],   r: [340, 312, 332, 220, "open", -80, 0] },
      "try": { l: [120, 370, 188, 386, "soft", 6, 0],      r: [322, 376, 342, 334, "offer", -16, 0] },
      mini:  { l: [130, 380, 140, 470, "soft", 90, 0],     r: [330, 344, 310, 286, "open", -74, 0] }
    },
    mini: "76 50 290 290"
  };

  /* ================= T3: hedgehog ================= */
  function spikes(cx, cy, rOut, rIn, from, to, n, fill) {
    var d = "", i, a, r;
    for (i = 0; i <= n * 2; i++) {
      a = (from + (to - from) * i / (n * 2)) * Math.PI / 180;
      r = i % 2 ? rOut : rIn;
      d += (i ? " L" : "M") + Math.round(cx + Math.cos(a) * r) + " " + Math.round(cy + Math.sin(a) * r);
    }
    return P(d + "Z", fill);
  }
  function quills(cx, cy, r1, r2, from, to, n, color) {
    var d = "", i, a;
    for (i = 0; i < n; i++) {
      a = (from + (to - from) * i / (n - 1)) * Math.PI / 180;
      d += "M" + Math.round(cx + Math.cos(a) * r1) + " " + Math.round(cy + Math.sin(a) * r1) +
        " L" + Math.round(cx + Math.cos(a) * r2) + " " + Math.round(cy + Math.sin(a) * r2);
    }
    return L(d, 3.5, color);
  }
  function roundEye(x) {
    return at(x, 148, '<g class="tc-eye">' + O(0, 0, 15, 17, "#fff", THIN) + O(0, 2, 11, 12, "#6b3f26") + O(0, 3, 6, 7, INK) +
      O(4.5, -3, 4.2, 4.2, "#fff") + O(-4, 8, 2, 2, "#fff") + L("M-16 -7 Q0 -26 16 -7", 5.5) + "</g>");
  }
  var FUR = "#f8d9ad";
  var T3 = {
    sleeve: "#3f74c9", cuff: "#ffc93c", skin: FUR, paw: true, armW: 34,
    shoulder: { l: [166, 276], r: [274, 276] },
    back: spikes(220, 300, 120, 98, 110, 430, 22, "#7a4b31") + quills(220, 300, 84, 100, 140, 220, 7, "#a76d45") + quills(220, 300, 84, 100, 320, 400, 7, "#a76d45") +
      spikes(220, 144, 120, 96, 125, 415, 17, "#8f5a38") + quills(220, 144, 98, 110, 170, 370, 15, "#c98a5a") +
      spikes(220, 148, 98, 80, 140, 400, 13, "#a76d45") + quills(220, 148, 72, 86, 190, 350, 11, "#e0ab74"),
    body: P("M132 474 L142 314 C146 272 170 250 202 244 L238 244 C270 250 294 272 298 314 L308 474Z", "#3f74c9") +
      P("M144 340 L164 326 L184 340 L204 326 L224 340 L244 326 L264 340 L284 326 L297 336 L299 368 L284 358 L264 372 L244 358 L224 372 L204 358 L184 372 L164 358 L141 370Z", "#fff3d2") +
      L("M152 344 l12 -8 l20 14 l20 -14 l20 14 l20 -14 l20 14 l20 -14 l8 5", 3, "#d8432f") +
      O(184, 402, 6, 6, "#ffc93c") + O(220, 410, 6, 6, "#ffc93c") + O(256, 402, 6, 6, "#ffc93c") +
      L("M140 432 H300", 4) + L("M156 438 v30 M176 438 v30 M196 438 v30 M216 438 v30 M236 438 v30 M256 438 v30 M276 438 v30", 3, "#2b559c") +
      O(258, 298, 13, 13, "#e2483a", THIN) + L("M258 286 q1 -8 6 -10", 3.5) + P("M262 282 q10 -8 14 0 q-8 6 -14 0Z", "#38a476") + O(254, 293, 3.5, 3, "#fff"),
    neck: "",
    head: O(160, 96, 23, 23, "#c98a5a", ST) + O(280, 96, 23, 23, "#c98a5a", ST) + O(160, 98, 11, 11, "#ff9fae") + O(280, 98, 11, 11, "#ff9fae") +
      P("M152 148 C150 100 188 86 220 112 C252 86 290 100 288 148 C294 196 258 228 220 228 C182 228 146 196 152 148Z", FUR) +
      L("M213 108 q2 -10 7 -13 q5 3 7 13", 3, "#a76d45") +
      O(173, 178, 14, 9, "#ff9a8a", 'opacity=".75"') + O(267, 178, 14, 9, "#ff9a8a", 'opacity=".75"') +
      O(176, 190, 2, 2, "#a76d45") + O(186, 194, 2, 2, "#a76d45") + O(264, 190, 2, 2, "#a76d45") + O(254, 194, 2, 2, "#a76d45") +
      eyesGroup(roundEye(192) + roundEye(248), 192, 248, 148) +
      '<g class="tc-brows">' + L("M176 119 Q190 110 206 116", 6, "#7a4b31") + L("M234 116 Q250 110 264 119", 6, "#7a4b31") + "</g>" +
      O(220, 176, 15, 11, "#4a2a22", ST) + O(215, 172, 4.5, 3, "#fff") + L("M220 187 L220 193", 3.5) + mouths("translate(0 8)"),
    over: P("M178 230 Q220 254 262 230 Q276 246 262 258 Q220 282 178 258 Q164 246 178 230Z", "#d8432f") +
      P("M186 262 L212 268 L200 314 L176 306Z", "#d8432f") + L("M180 312 l-3 12 M189 315 l-3 12 M197 318 l-2 11", 4, "#d8432f") +
      L("M194 246 q4 12 0 22 M224 254 q3 10 0 20", 3, "#a82a1d"),
    poses: {
      rest:  { l: [126, 344, 180, 370, "soft", 20, 0],     r: [314, 344, 260, 370, "soft", 160, 1] },
      talk:  { l: [126, 344, 180, 370, "soft", 20, 0],     r: [324, 342, 346, 284, "open", -60, 0] },
      point: { l: [116, 336, 166, 372, "soft", 30, 0],     r: [314, 324, 324, 268, "point", -35, 0] },
      cheer: { l: [100, 266, 98, 178, "open", -100, 1],    r: [340, 266, 342, 178, "open", -80, 0] },
      "try": { l: [126, 344, 180, 370, "soft", 20, 0],     r: [316, 356, 340, 326, "offer", -16, 0] },
      mini:  { l: [140, 360, 150, 470, "soft", 90, 0],     r: [318, 326, 302, 268, "open", -74, 0] }
    },
    mini: "78 38 284 284"
  };

  var LOOKS = { T1: T1, T2: T2, T3: T3 };

  /* ---------- hands, drawn pointing right from the wrist ---------- */
  function hand(shape, skin, paw) {
    var f = 'fill="' + skin + '" stroke="' + INK + '" stroke-width="4.5"';
    var lines = paw ? "#a76d45" : "#c9785a";
    function finger(d, w) { return L(d, w + 8) + L(d, w, skin); }
    if (shape === "point") { // one long clear finger, the rest curled
      return finger("M16 -10 L46 -10", 11) +
        '<path d="M-3 -15 C10 -20 26 -17 29 -6 C38 -5 38 7 28 8 C35 11 31 19 22 17 C16 22 4 20 -3 15Z" ' + f + "/>" +
        L("M29 -4 L16 -3 M28 8 L17 8", 3, lines) + finger("M3 -6 Q12 4 22 1", 7);
    }
    if (shape === "offer") { // open hand held out, palm up
      return finger("M10 -5 Q18 -20 30 -20", 7) +
        '<path d="M-3 -10 C10 -12 18 -5 30 -6 C40 -8 52 -9 52 -2 C52 5 42 8 36 12 C26 19 10 19 -3 12Z" ' + f + "/>" +
        L("M50 -1 Q40 3 28 2 M42 8 Q34 9 26 8", 3, lines) + L("M8 3 Q18 9 26 8", 2.5, lines);
    }
    if (shape === "soft") { // resting, fingers together
      return '<path d="M-3 -13 C8 -18 24 -17 34 -9 C42 -2 38 12 24 14 C14 17 4 15 -3 13Z" ' + f + "/>" +
        L("M37 -2 L24 -2 M33 7 L22 6", 3, lines) + finger("M7 -9 Q18 -12 23 -6", 5);
    }
    return finger("M6 -8 L14 -28", 7) +
      '<path d="M-3 -13 C8 -18 22 -16 23 0 C22 15 8 18 -3 13Z" ' + f + "/>" +
      finger("M14 -10 L33 -18", 6) + finger("M17 -3 L40 -5", 6) + finger("M17 5 L39 9", 6) + finger("M13 11 L31 20", 6) +
      F("M0 -10 C10 -14 22 -11 22 0 C22 11 10 14 0 10Z", skin);
  }

  /* ---------- arms: elbow x y, wrist x y, hand shape, hand angle, mirrored ---------- */
  function armSvg(side, q, t) {
    var s = t.shoulder[side];
    var ex = q[0], ey = q[1], wx = q[2], wy = q[3];
    var cx = 2 * ex - (s[0] + wx) / 2, cy = 2 * ey - (s[1] + wy) / 2;
    var d = "M" + s[0] + " " + s[1] + " Q" + cx.toFixed(1) + " " + cy.toFixed(1) + " " + wx.toFixed(1) + " " + wy.toFixed(1);
    var vx = wx - cx, vy = wy - cy, len = Math.hypot(vx, vy) || 1;
    var cuff = "M" + (wx - vx / len * 15).toFixed(1) + " " + (wy - vy / len * 15).toFixed(1) + " L" + wx.toFixed(1) + " " + wy.toFixed(1);
    var k = q[4] === "point" ? 1.5 : q[4] === "soft" ? 1.35 : 1.2;
    var w = t.armW;
    var stroke = function (path, color, width, cap) {
      return '<path d="' + path + '" fill="none" stroke="' + color + '" stroke-width="' + width + '" stroke-linecap="' + cap + '"/>';
    };
    return stroke(d, INK, w + 10, "butt") + stroke(d, t.sleeve, w, "round") +
      stroke(cuff, INK, w + 11, "butt") + stroke(cuff, t.cuff, w + 1, "butt") +
      '<g transform="translate(' + (wx + vx / len * 5).toFixed(1) + " " + (wy + vy / len * 5).toFixed(1) + ") rotate(" + q[5].toFixed(1) +
      ") scale(" + k + " " + (q[6] ? -k : k) + ')">' + hand(q[4], t.skin, t.paw) + "</g>";
  }

  function card() {
    return '<g class="tc-card"><g transform="rotate(5 396 164)">' +
      '<rect x="350" y="98" width="92" height="132" rx="18" fill="#fffaf0" ' + ST + "/>" +
      '<text x="396" y="164" text-anchor="middle" font-size="56" font-weight="800" fill="#b93828">Аа</text>' +
      '<path d="M368 186 H424 A28 28 0 0 1 368 186Z" fill="#38a476" stroke="' + INK + '" stroke-width="4"/>' +
      F("M375 188 H417 A21 21 0 0 1 375 188Z", "#ff6556") +
      O(384, 194, 2, 3, INK) + O(396, 199, 2, 3, INK) + O(408, 194, 2, 3, INK) +
      "</g></g>";
  }

  var LABELS = { T1: "Young teacher", T2: "Grandmother teacher", T3: "Hedgehog teacher" };

  function mount(el, id, opts) {
    opts = opts || {};
    var t = LOOKS[id] || T1;
    var size = opts.size || 320;
    var small = size <= 100;
    var withBubble = !small && opts.bubble !== false;
    var root = document.createElement("div");
    root.className = "tc " + id.toLowerCase() + (small ? " tc-small" : "");
    root.style.width = size + "px";
    var bubbleEl = null;
    if (withBubble) {
      bubbleEl = document.createElement("div");
      bubbleEl.className = "tc-bubble";
      bubbleEl.setAttribute("aria-live", "polite");
      bubbleEl.innerHTML = '<span class="tc-ru" lang="ru"></span><span class="tc-en"></span>';
      root.appendChild(bubbleEl);
    }
    var holder = document.createElement("div");
    holder.innerHTML = '<svg viewBox="' + (small ? t.mini : "30 14 420 426") + '" role="img" aria-label="' + LABELS[id] + '" stroke-linecap="round" stroke-linejoin="round">' +
      (small ? "" : card()) +
      '<g class="tc-shift"><g class="tc-jump"><g class="tc-breath">' +
      '<g class="tc-headpose"><g class="tc-headmove">' + t.back + "</g></g>" +
      t.body + t.neck +
      '<g class="tc-headpose"><g class="tc-headmove">' + t.head + "</g></g>" +
      (id === "T3" ? t.over + '<g class="tc-arms"></g>' : '<g class="tc-arms"></g>' + t.over) +
      "</g></g></g></svg>";
    root.appendChild(holder.firstChild);
    el.appendChild(root);

    var arms = root.querySelector(".tc-arms");
    var current = null, raf = 0, talkTimer = 0, audio = null;

    function copy(p) { return { l: p.l.slice(), r: p.r.slice() }; }
    function draw(p) {
      current = p;
      arms.innerHTML = armSvg("l", p.l, t) + armSvg("r", p.r, t);
    }
    function pose(name) {
      var target = t.poses[small ? "mini" : name]; // the round corner picture keeps one small wave
      cancelAnimationFrame(raf);
      if (!current || still.matches || document.hidden) { draw(copy(target)); return; }
      var from = copy(current), start = performance.now();
      (function step(now) {
        var k = Math.min(1, Math.max(0, ((now || start) - start) / 320));
        var e = 1 - Math.pow(1 - k, 3);
        var mix = copy(target);
        ["l", "r"].forEach(function (s) {
          [0, 1, 2, 3].forEach(function (i) { mix[s][i] = from[s][i] + (target[s][i] - from[s][i]) * e; });
        });
        draw(mix);
        if (k < 1) raf = requestAnimationFrame(step);
      })(start);
    }
    function mouth(n) { root.setAttribute("data-mouth", n); }
    function restMouth() { mouth(root.getAttribute("data-mood") === "cheer" ? 2 : 0); }

    function mood(name) {
      var m = t.poses[name] && name !== "mini" ? name : "rest";
      root.setAttribute("data-mood", m);
      pose(m);
      if (!talkTimer) restMouth();
    }
    function bubble(ru, en) {
      if (!bubbleEl) return;
      bubbleEl.querySelector(".tc-ru").textContent = ru || "";
      bubbleEl.querySelector(".tc-en").textContent = en || "";
      bubbleEl.classList.toggle("on", !!ru);
    }
    function stop() {
      clearInterval(talkTimer);
      talkTimer = 0;
      if (audio) { audio.pause(); audio = null; }
      root.classList.remove("speaking");
      restMouth();
      if (speaking === api) speaking = null;
    }
    function say(clip, ru, en) {
      var again = speaking === api && api.clip === clip;
      if (speaking) speaking.stop();
      if (again) return false; // second click stops
      bubble(ru, en);
      api.clip = clip;
      speaking = api;
      audio = new Audio(BASE + clip + ".mp3");
      var mine = audio, last = 0;
      var done = function () { if (audio === mine) stop(); };
      audio.addEventListener("ended", done);
      audio.addEventListener("error", done);
      audio.addEventListener("play", function () {
        if (audio !== mine) return;
        root.classList.add("speaking");
        clearInterval(talkTimer);
        talkTimer = setInterval(function () {
          var next = Math.floor(Math.random() * 5);
          if (next === last) next = (next + 1) % 5;
          last = next;
          mouth(next);
        }, 125);
        mouth(1);
      });
      var started = audio.play();
      if (started && started.catch) started.catch(done);
      return true;
    }
    var api = {
      mood: mood,
      say: say,
      bubble: bubble,
      stop: stop,
      clip: null,
      destroy: function () {
        stop();
        cancelAnimationFrame(raf);
        root.remove();
      }
    };
    mood("rest");
    return api;
  }

  window.Teachers = { mount: mount, stopAll: function () { if (speaking) speaking.stop(); } };
})();
