// Game "say": say the letter or syllable, then hear yourself and the model side by side. Not scored.
// The recording lives in memory only: a Blob and a temporary address that is revoked when the
// screen is left. It is never written to storage and never sent anywhere. The microphone is
// released as soon as the recording stops.
import { finished } from "../feedback.js";
import { h, sleep } from "../util.js";
import { speaker, bigButton, nextButton } from "../ui.js";
import { tr, trText, put } from "../strings.js";

const MAX_MS = 4000;

export const canRecord = () =>
  !!(typeof navigator !== "undefined" && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== "undefined");

export async function run(ctx, item) {
  const { course, audio, stage, app } = ctx;
  const target = item.sid ? course.sylById[item.sid] : course.unitById[item.uid];
  const text = item.sid ? target.text : target.upper + " " + target.lower;
  const model = item.sid ? target.clip : target.sound;

  const skipQuietly = async () => {
    stage.replaceChildren(h("p", { class: "big-emoji" }, "👍"), h("p", { class: "msg", role: "status" }, tr("say.ok")));
    await sleep(1600);
    return { ok: true, skipped: true };
  };
  if (!canRecord()) return skipQuietly();

  let stream = null, rec = null, url = null, mine = null, timer = null, tick = null, gone = false;
  const release = () => {
    if (timer) { clearTimeout(timer); timer = null; }
    if (tick) { clearInterval(tick); tick = null; }
    if (rec && rec.state !== "inactive") { try { rec.stop(); } catch (e) { /* already stopped */ } }
    if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
  };
  const forget = () => {
    if (mine) { try { mine.pause(); } catch (e) { /* ignore */ } mine = null; }
    if (url) { URL.revokeObjectURL(url); url = null; }
  };
  const cleanup = () => { gone = true; release(); forget(); };
  app.onLeave(cleanup);

  const msg = h("p", { class: "msg", role: "status" }, tr("say.prompt"));
  const meter = h("div", { class: "bar say-meter" }, h("span", { class: "fill" }));
  const area = h("div", { class: "say-area" });
  const slot = h("div", { class: "next-slot" });
  stage.replaceChildren(
    h("div", { class: "syl-big" + (item.sid ? "" : " letter-big") }, text),
    h("div", { class: "prompt" }, speaker(() => audio.play(model))),
    msg, meter, area, slot
  );

  return new Promise((resolve) => {
    const finish = (result) => { cleanup(); resolve(result); };
    let completed = false;
    const showResult = () => {
      area.replaceChildren(
        h("div", { class: "say-pair" },
          h("figure", {}, h("button", { class: "speaker", type: "button", "aria-label": trText("say.you"), onclick: () => { audio.stop(); if (mine) { mine.currentTime = 0; mine.play().catch(() => {}); } } }, "🔊"), h("figcaption", {}, tr("say.you"))),
          h("figure", {}, h("button", { class: "speaker", type: "button", "aria-label": trText("say.model"), onclick: () => { if (mine) mine.pause(); audio.play(model); } }, "🔊"), h("figcaption", {}, tr("say.model")))
        ),
        bigButton(tr("say.again"), start, "ghost")
      );
      put(msg, "say.compare");
      meter.firstChild.style.width = "0";
      if (!completed) {
        completed = true;
        finished(ctx);
      }
      nextButton(slot).then(() => finish({ ok: true }));
    };

    async function start() {
      audio.stop();
      forget();
      slot.replaceChildren();
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (e) {
        if (gone) return;
        cleanup();
        skipQuietly().then(resolve);
        return;
      }
      if (gone) { release(); return; }
      const chunks = [];
      try { rec = new MediaRecorder(stream); } catch (e) { cleanup(); skipQuietly().then(resolve); return; }
      rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = () => {
        if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
        if (gone) return;
        if (tick) { clearInterval(tick); tick = null; }
        const blob = new Blob(chunks, { type: (rec && rec.mimeType) || "audio/webm" });
        url = URL.createObjectURL(blob);
        mine = new Audio(url);
        showResult();
      };
      rec.start();
      put(msg, "say.rec");
      const t0 = Date.now();
      tick = setInterval(() => { meter.firstChild.style.width = Math.min(100, ((Date.now() - t0) / MAX_MS) * 100) + "%"; }, 100);
      timer = setTimeout(() => { if (rec && rec.state === "recording") rec.stop(); }, MAX_MS);
      area.replaceChildren(bigButton(tr("say.stop"), () => { if (rec && rec.state === "recording") rec.stop(); }, "next"));
    }

    area.replaceChildren(
      bigButton(["🎤 ", tr("say.record")], start, "next record-btn"),
      h("button", { class: "link", type: "button", onclick: () => finish({ ok: true, skipped: true }) }, tr("say.skip"))
    );
    setTimeout(() => { if (!gone) audio.seq([course.ui_clips.say, model]); }, 250);
  });
}
