import { updateEloRasch } from "../../src/lib/elo-rasch"; // run from the repo root: ./node_modules/.bin/tsx otree/tools/elo_crosscheck_ts.ts
// deterministic chain: theta and b carried over, outcomes fixed
let theta = 0, b = 0.3;
const outcomes = [1,0,1,1,0,0,1,0,1,1,1,0,0,1,0,1,1,0,1,1];
const bs = [0.3,-1.2,0.8,2.0,-0.4,1.5,0,-2.2,0.6,1.1,-0.9,2.4,0.2,-1.5,1.9,0.0,-0.3,1.3,0.9,-1.8];
for (let i = 0; i < outcomes.length; i++) {
  const u = updateEloRasch(outcomes[i] === 1, { theta, difficulty: bs[i] });
  console.log([u.pCorrect, u.thetaAfter, u.difficultyAfter].map(v => v.toPrecision(17)).join(","));
  theta = u.thetaAfter;
}
