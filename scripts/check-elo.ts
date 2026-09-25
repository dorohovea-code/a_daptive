import { raschProbability, updateEloRasch } from "../src/lib/elo-rasch";

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg);
}

assert(Math.abs(raschProbability(0, 0) - 0.5) < 1e-9, "P(0,0)=0.5");
assert(raschProbability(2, 0) > 0.8, "high theta => high P");
assert(raschProbability(-2, 0) < 0.2, "low theta => low P");

const up = updateEloRasch(true, { theta: 0, difficulty: 0, kStudent: 0.4, kItem: 0.1 });
assert(up.thetaAfter > 0, "success raises theta");
assert(up.difficultyAfter < 0, "success lowers difficulty");
assert(Math.abs(up.pCorrect - 0.5) < 1e-9, "p at equality");

const down = updateEloRasch(false, { theta: 0, difficulty: 0 });
assert(down.thetaAfter < 0, "failure lowers theta");
assert(down.difficultyAfter > 0, "failure raises difficulty");

console.log("elo-rasch checks passed");
