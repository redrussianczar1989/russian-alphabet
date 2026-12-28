// Fly, a reward after a finished lesson: hold to rise, let go to sink, glide through wide gaps to the flag. The shell is reward-kit.js.
import { mountReward } from "./reward-kit.js";
import { HOVER, makeRun, step, press, release, hop } from "./reward-fly-logic.js";
import { drawFrame } from "./reward-fly-art.js";

const lift = { down: press, up: release };
const spec = {
  id: "fly", make: makeRun, step, draw: drawFrame, quietIdle: true,
  down: press, up: release, release, hop, party: hop,
  keys: { Space: lift, ArrowUp: lift },
  played: (run) => run.presses > 0,
  react(e, { s, sounds, calm }) {
    if (e.type === "lift") sounds.lift();
    if (e.type === "hop") sounds.jump();
    if (e.type === "land") { s.squash = 0.6; if (!calm) s.fx.push({ type: "dust", x: s.run.x, t: 0 }); }
    if (e.type === "clean") { sounds.great(); s.happy = 0.7; s.pulse = 1; s.fx.push({ type: "great", x: e.x, h: e.h, t: 0 }); }
    if (e.type === "ring") { sounds.board(); s.happy = 1.3; s.pulse = 1; }
    if (e.type === "bump") { sounds.puff(); s.squash = 1; if (!calm) s.fx.push({ type: "puff", x: e.x, h: e.h, t: 0, life: 0.6 }); }
  },
  each(dt, { run, s, hold, ready, party }) {
    // Before the start a finger presses and the craft rises, lets go and it sinks. Again if the child has not pressed yet.
    s.tapHint = ready < 0 || (!hold && !s.glad && !run.presses && run.time < 9);
    s.press = Math.sin(s.t * 3.7) > 0 ? 1 : 0;
    if (hold) run.y += ((ready < 0 ? HOVER + (s.press ? 26 : -14) : HOVER) - run.y) * Math.min(1, dt * 4);
    s.happy = Math.max(0, (s.happy || 0) - dt);
    s.out = s.glad ? Math.min(1, party / 0.7) : 0;
  },
};
export const mountRewardFly = (container, options) => mountReward(container, options, spec);
