import {
  raschProbability,
  selectBestItem,
  updateEloRasch,
} from "@/lib/elo-rasch";

export type AlgorithmContext = {
  theta: number;
  difficulty: number;
  config?: Record<string, unknown>;
};

export type AlgorithmUpdate = {
  pCorrect: number;
  thetaAfter: number;
  difficultyAfter: number;
  residual: number;
};

export type AdaptiveAlgorithm = {
  id: string;
  label: string;
  predict(ctx: AlgorithmContext): number;
  update(outcome: boolean, ctx: AlgorithmContext): AlgorithmUpdate;
  pickNext<T extends { id: string; difficulty: number }>(
    theta: number,
    candidates: T[],
  ): T | null;
};

const eloRasch1pl: AdaptiveAlgorithm = {
  id: "elo-rasch-1pl",
  label: "Elo–Rasch 1PL",
  predict(ctx) {
    return raschProbability(ctx.theta, ctx.difficulty);
  },
  update(outcome, ctx) {
    const kStudent =
      typeof ctx.config?.kStudent === "number" ? ctx.config.kStudent : 0.4;
    const kItem =
      typeof ctx.config?.kItem === "number" ? ctx.config.kItem : 0.1;
    return updateEloRasch(outcome, {
      theta: ctx.theta,
      difficulty: ctx.difficulty,
      kStudent,
      kItem,
    });
  },
  pickNext(theta, candidates) {
    return selectBestItem(theta, candidates);
  },
};

const registry: Record<string, AdaptiveAlgorithm> = {
  [eloRasch1pl.id]: eloRasch1pl,
};

export function listAlgorithms(): { id: string; label: string }[] {
  return Object.values(registry).map((a) => ({ id: a.id, label: a.label }));
}

export function getAlgorithm(id: string): AdaptiveAlgorithm {
  return registry[id] ?? eloRasch1pl;
}
