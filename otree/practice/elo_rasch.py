"""
Elo rating applied to a unidimensional Rasch (1PL) model, within a subdomain.

Line-by-line port of a_daptive/src/lib/elo-rasch.ts (commit bbdff4b):
    P(correct) = logistic(theta - b)
    theta_after = theta + K_s * (x - P)
    b_after     = b     - K_i * (x - P)

Item selection:
    'closest' = the a_daptive rule: minimise |b - theta| (target P = .5)
    'target'  = the grant rule: predicted P in a band around target_p (.75)
"""
import math
import random


def rasch_probability(theta: float, difficulty: float) -> float:
    """P(X = 1 | theta, b) = 1 / (1 + exp(-(theta - b))), numerically stable."""
    z = theta - difficulty
    if z >= 0:
        e = math.exp(-z)
        return 1 / (1 + e)
    e = math.exp(z)
    return e / (1 + e)


def update_elo_rasch(outcome: bool, theta: float, difficulty: float,
                     k_student: float = 0.4, k_item: float = 0.1) -> dict:
    x = 1 if outcome else 0
    p_correct = rasch_probability(theta, difficulty)
    residual = x - p_correct
    return dict(
        p_correct=p_correct,
        residual=residual,
        theta_after=theta + k_student * residual,
        difficulty_after=difficulty - k_item * residual,
    )


def select_closest(theta: float, candidates: list):
    """a_daptive rule: first candidate with the smallest |b - theta| (strict <, as in TS)."""
    if not candidates:
        return None
    best = candidates[0]
    best_score = abs(best.difficulty - theta)
    for c in candidates[1:]:
        score = abs(c.difficulty - theta)
        if score < best_score:
            best, best_score = c, score
    return best


def select_target(theta: float, candidates: list, target_p: float = 0.75,
                  band: float = 0.10, rng: random.Random = None):
    """Grant rule: random item among those with |P - target_p| <= band;
    if none is in the band, the item with P closest to target_p."""
    if not candidates:
        return None
    rng = rng or random
    scored = [(abs(rasch_probability(theta, c.difficulty) - target_p), c) for c in candidates]
    in_band = [c for d, c in scored if d <= band]
    if in_band:
        return rng.choice(in_band)
    return min(scored, key=lambda t: t[0])[1]
