/**
 * Elo rating applied to a unidimensional Rasch (1PL) model
 * (Brinkhuis, 2014), within a course subdomain.
 *
 * P(correct) = logistic(θ − b)
 * After each response, θ and b move in proportion to (outcome − prediction).
 */

export type EloRaschParams = {
  /** Student ability on the logit scale */
  theta: number;
  /** Item difficulty on the logit scale */
  difficulty: number;
  /** Step size for ability updates (Elo K for person) */
  kStudent?: number;
  /** Step size for difficulty updates (Elo K for item); often smaller */
  kItem?: number;
};

export type EloRaschUpdate = {
  pCorrect: number;
  thetaAfter: number;
  difficultyAfter: number;
  residual: number;
};

/** Logistic link: P(X=1 | θ, b) = 1 / (1 + exp(-(θ − b))) */
export function raschProbability(theta: number, difficulty: number): number {
  const z = theta - difficulty;
  // numerically stable logistic
  if (z >= 0) {
    const e = Math.exp(-z);
    return 1 / (1 + e);
  }
  const e = Math.exp(z);
  return e / (1 + e);
}

/**
 * Update θ and b after a binary outcome.
 * Δθ = K_s · (x − P),  Δb = K_i · (P − x)
 * so ability rises on unexpected success and difficulty rises on unexpected failure.
 */
export function updateEloRasch(
  outcome: boolean,
  {
    theta,
    difficulty,
    kStudent = 0.4,
    kItem = 0.1,
  }: EloRaschParams,
): EloRaschUpdate {
  const x = outcome ? 1 : 0;
  const pCorrect = raschProbability(theta, difficulty);
  const residual = x - pCorrect;

  return {
    pCorrect,
    residual,
    thetaAfter: theta + kStudent * residual,
    difficultyAfter: difficulty - kItem * residual,
  };
}

/**
 * Prefer items near the student's ability (target P ≈ 0.5 → b ≈ θ).
 * Score is lower when |difficulty − theta| is smaller; slight jitter optional.
 */
export function itemMatchScore(
  theta: number,
  difficulty: number,
): number {
  return Math.abs(difficulty - theta);
}

export function selectBestItem<T extends { difficulty: number; id: string }>(
  theta: number,
  candidates: T[],
): T | null {
  if (candidates.length === 0) return null;
  let best = candidates[0];
  let bestScore = itemMatchScore(theta, best.difficulty);
  for (let i = 1; i < candidates.length; i++) {
    const score = itemMatchScore(theta, candidates[i].difficulty);
    if (score < bestScore) {
      best = candidates[i];
      bestScore = score;
    }
  }
  return best;
}
