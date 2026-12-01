"""
Check the integrity of the response log (custom export CSV):

1. For every student x topic, theta_before of each answer = theta_after of the previous one.
2. For every item, difficulty_before of each answer = difficulty_after of the previous one
   (shared item difficulty: no lost updates when students answer in between each other).
3. Re-computing every update with practice/elo_rasch.py gives the logged values.

Usage: python tools/verify_log.py path/to/practice_custom.csv
"""
import csv
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "practice"))
from elo_rasch import update_elo_rasch  # noqa: E402

TOL = 1e-12
rows = list(csv.DictReader(open(sys.argv[1], encoding="utf8")))
rows.sort(key=lambda r: int(r["response_id"]))

last_theta, last_b = {}, {}
chain_errors = recompute_errors = 0
for r in rows:
    tb, ta = float(r["theta_before"]), float(r["theta_after"])
    bb, ba = float(r["difficulty_before"]), float(r["difficulty_after"])
    key_s = (r["participant_code"], r["subdomain"])
    if key_s in last_theta and abs(last_theta[key_s] - tb) > TOL:
        chain_errors += 1
    if r["item_key"] in last_b and abs(last_b[r["item_key"]] - bb) > TOL:
        chain_errors += 1
    upd = update_elo_rasch(r["correct"] == "1", tb, bb)
    if (abs(upd["theta_after"] - ta) > TOL or abs(upd["difficulty_after"] - ba) > TOL
            or abs(upd["p_correct"] - float(r["p_correct"])) > TOL):
        recompute_errors += 1
    last_theta[key_s], last_b[r["item_key"]] = ta, ba

students = {r["participant_code"] for r in rows}
items = {r["item_key"] for r in rows}
pc = sum(r["correct"] == "1" for r in rows) / max(1, len(rows))
print(f"rows={len(rows)} students={len(students)} items={len(items)} share_correct={pc:.3f}")
print(f"chain breaks (theta or b)={chain_errors}  recompute mismatches={recompute_errors}")
sys.exit(1 if chain_errors or recompute_errors else 0)
