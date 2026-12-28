import { h, shuffle } from "../util.js";
import { nextButton, speaker, wobble, wordPic } from "../ui.js";
import { good, bad, finished, playChime } from "../feedback.js";
import { tr, put } from "../strings.js";
import { ratingFromTries } from "../score.js";

export function buildWords(course, units) {
  const alphabet = new Set(units.map(id => course.unitById[id].lower));
  const reading = (course.reading || []).filter(w => w.en && !course.wordById[w.id]);
  return [...course.words, ...reading].filter(w => w.clip && !course.pending?.has(w.clip) &&
    [...w.text].every(ch => alphabet.has(ch)));
}

export function buildTiles(word, alphabet, rand = Math.random) {
  const other = shuffle(alphabet.filter(ch => !word.includes(ch)), rand);
  const pool = other.length ? other : alphabet;
  const extra = [pool[0], pool[1] || pool[0]];
  return shuffle([...word, ...extra], rand);
}

export function keyboardRows(alphabet) {
  const taught = new Set(alphabet);
  return ["ёйцукенгшщзхъ", "фывапролджэ", "ячсмитьбю"].map(row =>
    [...row].filter(ch => taught.has(ch))).filter(row => row.length);
}

export async function run(ctx, item) {
  const word = ctx.course.wordById[item.wid] || ctx.course.readById[item.wid];
  const alphabet = ctx.unlockedIds.map(id => ctx.course.unitById[id].lower);
  const keyboard = ctx.course.track === "moderate" || ctx.difficulty === "hard";
  const rows = keyboard ? keyboardRows(alphabet) : [buildTiles(word.text, alphabet)];
  const msg = h("p", { class: "msg", role: "status" }, tr("build.prompt"));
  const line = h("p", { class: "syl-big" });
  const keys = h("div", { class: keyboard ? "build-keyboard" : "build-tiles" });
  const slot = h("div", { class: "next-slot" });
  const play = () => ctx.audio.play(word.clip);
  const picture = h("div", { class: "wg-pic" });
  ctx.stage.replaceChildren(speaker(play), picture, msg, line, keys, slot);
  play();
  return new Promise(resolve => {
    let pos = 0;
    let mistakes = 0;
    function draw() {
      line.textContent = word.text.slice(0, pos) + "·".repeat(word.text.length - pos);
    }
    draw();
    function makeKey(ch) {
      const key = h("button", { class: "og-opt letter", type: "button", onclick: async () => {
        if (ch !== word.text[pos]) {
          mistakes++;
          ctx.miss(word.id);
          wobble(key);
          bad(key);
          put(msg, ctx.difficulty === "easy" ? "build.hint" : "older.no", { L: word.text[pos] });
          return;
        }
        if (!keyboard) key.disabled = true;
        pos++;
        draw();
        put(msg, "build.prompt");
        if (pos < word.text.length) return playChime();
        for (const btn of keys.querySelectorAll("button")) btn.disabled = true;
        msg.replaceChildren(h("span", {}, word.text), " · ", h("span", { lang: "en" }, word.en));
        if (word.emoji) picture.append(wordPic(word, "puzzle-pic"));
        play();
        good(line);
        finished(ctx);
        await nextButton(slot);
        resolve({ rating: ratingFromTries(1 + mistakes), ok: mistakes === 0 });
      } }, ch);
      return key;
    }
    for (const row of rows) keys.append(h("div", { class: "build-key-row" }, row.map(makeKey)));
  });
}
