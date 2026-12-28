// Catch, a reward after a finished lesson: the teacher runs left and right and catches falling stars. The shell is reward-kit.js.
import { mountReward } from "./reward-kit.js";
import { makeRun, step, aim, drag, keys, hop } from "./reward-catch-logic.js";
import { drawFrame, toField } from "./reward-catch-art.js";

// Both arrows down: the newest one wins, and letting go of it brings the other back.
const down = [];
const arrow = (way) => ({
  down: (run) => { down.push(way); keys(run, way); },
  up: (run) => { for (let i = down.length - 1; i >= 0; i--) if (down[i] === way) down.splice(i, 1); keys(run, down[down.length - 1] || 0); },
});
const jump = { down: hop };
const spec = {
  id: "catch", make: makeRun, step, draw: drawFrame, quietIdle: true,
  down: (run, x, s, view) => aim(run, toField(x, view)),
  move: (run, x, s, view) => drag(run, toField(x, view)),
  keys: { ArrowLeft: arrow(-1), ArrowRight: arrow(1), Space: jump },
  hop,
  release(run) { down.length = 0; keys(run, 0); },
  played: (run) => run.moves > 0,
  party: hop,
  react(e, { run, s, sounds, calm }) {
    if (e.type === "hop") sounds.jump();
    if (e.type === "land") { s.squash = 0.6; if (!calm) s.fx.push({ type: "dust", x: run.x, t: 0 }); }
    if (e.type === "star" && e.kind === "gift") sounds.spring();
    if (e.type === "bump") { sounds.splash(); s.dizzy = 0.8; s.shake = 1; }
    if (e.type === "win" && !calm) s.fx.push({ type: "fountain", x: 0, h: 0, t: 0, life: 2.7 });
  },
  each(dt, { run, s, view, hold, ready }) {
    // Before the start the finger shows how: it slides, and she runs along. Again if the child has not moved yet.
    const idle = !hold && !s.glad && !run.moves && run.time < 9 && run.time > 1;
    s.tapHint = ready < 0 || idle;
    if (ready < 0 && !run.moves) s.hintX = run.goal = Math.sin(((ready + 1.7) / 1.7) * Math.PI * 2) * 85;
    else if (hold && !run.moves) run.goal = 0;
    else if (idle) s.hintX = Math.sin(run.time * 2.6) * 85;
    s.hintX ||= 0;
    if (s.glad && run.goal !== s.partyX) { // she takes her basket to the free side, away from the card
      s.partyX = Math.max(-150, Math.min(150, toField(view.W * (view.W > view.H * 1.1 ? 0.3 : 0.5), view)));
      run.goal = s.partyX;
    }
    const fast = Math.abs(run.v);
    if (fast > 25) s.way = run.v < 0 ? -1 : 1;
    s.way ||= 1;
    s.running = fast > 25;
    s.legs = s.running ? s.legs + dt * Math.max(8, fast * 0.06) : 0;
  },
};
export const mountRewardCatch = (container, options) => mountReward(container, options, spec);
