// Jump, the reward after a finished lesson: the teacher runs to the flag, one tap hops. The shell is reward-kit.js.
import { mountReward } from "./reward-kit.js";
import { makeRun, step, press, nextObstacle } from "./reward-jump-logic.js";
import { drawFrame } from "./reward-jump-art.js";

const hop = { down: press };
const spec = {
  id: "jump", make: makeRun, step, draw: drawFrame,
  down: press, hop: press, keys: { Space: hop }, boardKeys: { Enter: hop, ArrowUp: hop },
  played: (run) => run.jumps > 0,
  party(run) { if (run.grounded && run.v < 22) { run.feet = 0; press(run); } }, // little hops, so the card never hides her
  react(e, { run, s, sounds, calm }) {
    const puff = (t) => { if (!calm) s.fx.push({ type: "dust", x: run.x, t }); };
    if (e.type === "jump") { sounds.jump(); s.squash = -0.8; puff(0.1); }
    if (e.type === "land") { s.squash = 1; puff(0); }
    if (e.type === "spring") { sounds.spring(); s.squash = -1; }
    if (e.type === "board") { sounds.board(); s.squash = -1; puff(0); }
    if (e.type === "bump") { sounds.bump(); s.dizzy = 0.9; s.shake = 1; s.bumped = true; }
    if (e.type === "clear") s.bumped = false;
  },
  each(dt, { run, s, hold, ready }) {
    s.legs += dt * (hold ? 9 : s.glad ? run.v * 0.07 : Math.max(3.5, run.v * 0.07));
    s.running = !s.glad || run.v > 22;
    // The finger shows before the start, at the first obstacle, and again after a bump.
    const o = nextObstacle(run), near = o && o.x - run.x < 190 && o.x - run.x > 40 && run.grounded;
    s.tapHint = ready < 0 || (!hold && !s.glad && near && (o.n === 0 || s.bumped));
  },
};
export const mountRewardJump = (container, options) => mountReward(container, options, spec);
