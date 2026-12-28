// Reward games are added in later packages. Keep selection deterministic and round-robin.
export const REWARD_GAMES = [];

import { mountRewardJump } from "./reward-jump.js";
import { mountRewardCatch } from "./reward-catch.js";
import { mountRewardFly } from "./reward-fly.js";

REWARD_GAMES.push({ id: "jump", mount: mountRewardJump });
REWARD_GAMES.push({ id: "catch", mount: mountRewardCatch });
// Fly waits for two fixes (OPEN WORK 2026-12-28): REWARD_GAMES.push({ id: "fly", mount: mountRewardFly });

export function chooseRewardGame(turn = 0, games = REWARD_GAMES) {
  return games.length ? games[((turn % games.length) + games.length) % games.length] : null;
}
