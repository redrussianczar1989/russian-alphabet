// Plays clips by id from our own audio folder. A missing or blocked clip is skipped quietly,
// so every game still runs with silent placeholders.
// One shared audio element is used for every clip: iPhone and iPad unlock sound per element,
// so one tap that unlocks it lets later automatic plays work.

export function createAudio(base, ext, pending = new Set()) {
  const el = new Audio();
  el.preload = "auto";
  let finish = null; // resolves the clip that is playing now
  let seqId = 0;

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

  // One clip; ends any running sequence.
  function play(id) { seqId++; return playOne(id); }

  // Clips one after another; a new play, seq or stop cancels the rest.
  async function seq(ids) {
    const my = ++seqId;
    for (const id of ids) {
      if (my !== seqId) return;
      await playOne(id);
    }
  }

  function stop() { seqId++; silence(); }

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

  return { play, seq, stop, unlock };
}
