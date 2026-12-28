// Plays clips by id from our own audio folder. A missing or blocked clip is skipped quietly,
// so every game still runs with silent placeholders.
// One shared audio element is used for every clip: iPhone and iPad unlock sound per element,
// so one tap that unlocks it lets later automatic plays work.

export function createAudio(base, ext, pending = new Set()) {
  const el = new Audio();
  el.preload = "auto";
  let finish = null; // resolves the clip that is playing now
  let seqId = 0;
  let seqRunning = false; // a seq is between clips: a phrase must not slip into the gap
  let gate = null;        // a spoken phrase is waiting or playing: item clips queue behind it
  let gateTok = 0;

  function silence() {
    try { el.pause(); } catch (e) { /* ignore */ }
    if (finish) { const f = finish; finish = null; f(); }
  }

  let unlockSeq = 0; // a real clip cancels any silent unlock still waiting

  function playOne(id) {
    return new Promise((resolve) => {
      unlockSeq++; el.muted = false; // a real play unlocks the element itself
      silence();
      if (!id || pending.has(id)) return resolve(); // not recorded yet: skip, no request, no error
      let done = false;
      const fin = () => { if (done) return; done = true; if (finish === fin) finish = null; resolve(); };
      finish = fin;
      el.onended = fin;
      el.onerror = () => setTimeout(fin, 350);
      el.src = base + id + "." + ext;
      const p = el.play();
      if (p && p.catch) p.catch(() => setTimeout(fin, 350));
    });
  }

  // One clip; ends any running sequence. While a phrase is waiting or playing, it plays right after the phrase.
  function play(id) {
    const my = ++seqId;
    seqRunning = false; // the older sequence is over: a waiting phrase must not wait for it
    if (gate) return gate.then(() => (my === seqId ? playOne(id) : undefined));
    return playOne(id);
  }

  // Clips one after another; a new play, seq or stop cancels the rest.
  async function seq(ids) {
    const my = ++seqId;
    seqRunning = false; // the older sequence is over: a waiting phrase must not wait for it
    if (gate) { await gate; if (my !== seqId) return; }
    seqRunning = true;
    for (const id of ids) {
      if (my !== seqId) return;
      await playOne(id);
    }
    if (my === seqId) seqRunning = false;
  }

  function stop() { seqId++; gateTok++; gate = null; seqRunning = false; silence(); }

  // A spoken phrase (instruction, praise, try again). Waits until the clip or sequence that is playing has ended,
  // so it never cuts a letter, word or syllable; clips asked for meanwhile play after it. A newer phrase replaces
  // one that is still waiting. After a 0 ms pause, so cancelPhrase() in the same tap can still drop it.
  function phrase(id) {
    const list = (Array.isArray(id) ? id : [id]).filter((x) => x && !pending.has(x));
    if (!list.length) return Promise.resolve();
    const tok = ++gateTok;
    const run = (async () => {
      await new Promise((r) => setTimeout(r, 0));
      for (let i = 0; i < 200 && tok === gateTok && (finish || seqRunning); i++) await new Promise((r) => setTimeout(r, 50));
      for (const one of list) {
        if (tok !== gateTok) break;
        el.muted = false; finish = null;
        await new Promise((ok) => playRaw("phr_" + one, ok));
      }
      if (gate === run) gate = null;
    })();
    gate = run;
    return run;
  }

  function cancelPhrase() { gateTok++; gate = null; }

  // Plays one clip without touching the sequence counter (used by phrase only).
  function playRaw(id, done) {
    let d = false;
    const fin = () => { if (d) return; d = true; if (finish === fin) finish = null; done(); };
    finish = fin;
    el.onended = fin;
    el.onerror = () => setTimeout(fin, 350);
    el.src = base + id + "." + ext;
    const p = el.play();
    if (p && p.catch) p.catch(() => setTimeout(fin, 350));
  }

  // Call once from a tap. Plays the first clip silently so later plays are allowed.
  function unlock(id) {
    if (!id || pending.has(id) || finish) return; // a real clip is already playing: it unlocks the element
    const my = ++unlockSeq;
    el.muted = true;
    el.src = base + id + "." + ext;
    const p = el.play();
    const back = () => { if (my !== unlockSeq) return; try { el.pause(); } catch (e) { /* ignore */ } el.muted = false; };
    if (p && p.then) p.then(back, back); else back();
  }

  return { play, seq, stop, unlock, phrase, cancelPhrase };
}
