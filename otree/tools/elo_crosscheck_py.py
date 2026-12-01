import sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "practice"))
from elo_rasch import update_elo_rasch
theta = 0.0
outcomes = [1,0,1,1,0,0,1,0,1,1,1,0,0,1,0,1,1,0,1,1]
bs = [0.3,-1.2,0.8,2.0,-0.4,1.5,0,-2.2,0.6,1.1,-0.9,2.4,0.2,-1.5,1.9,0.0,-0.3,1.3,0.9,-1.8]
for o, b in zip(outcomes, bs):
    u = update_elo_rasch(o == 1, theta, b)
    print(",".join(f"{v:.17g}" for v in (u["p_correct"], u["theta_after"], u["difficulty_after"])))
    theta = u["theta_after"]
