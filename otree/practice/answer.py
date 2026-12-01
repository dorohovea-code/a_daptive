"""
Answer checking. Port of a_daptive/src/lib/answer.ts.

answer_spec (JSON):
    {"type": "mcq", "options": [...], "answer": "..."}
    {"type": "numeric", "answer": 5, "tolerance": 0}
    {"type": "short", "answer": "3x^2", "ignoreCase": true}
"""
import json


def parse_answer_spec(raw: str) -> dict:
    spec = json.loads(raw)
    t = spec.get("type")
    if t == "mcq":
        assert isinstance(spec.get("options"), list) and len(spec["options"]) >= 2
        assert isinstance(spec.get("answer"), str)
    elif t == "numeric":
        assert isinstance(spec.get("answer"), (int, float))
        spec.setdefault("tolerance", 0)
    elif t == "short":
        assert isinstance(spec.get("answer"), str)
        spec.setdefault("ignoreCase", True)
    else:
        raise ValueError(f"Unknown answer type: {t}")
    return spec


def grade_answer(spec: dict, submission: str) -> bool:
    submission = "" if submission is None else str(submission)
    t = spec["type"]
    if t == "mcq":
        return submission.strip() == spec["answer"].strip()
    if t == "numeric":
        try:
            value = float(submission.replace(",", ".").strip())
        except ValueError:
            return False
        return abs(value - spec["answer"]) <= spec.get("tolerance", 0)
    if t == "short":
        a, b = spec["answer"].strip(), submission.strip()
        if spec.get("ignoreCase", True):
            a, b = a.lower(), b.lower()
        return a == b
    return False


def public_spec(spec: dict) -> dict:
    """What the browser may see: never the answer."""
    out = {"type": spec["type"]}
    if spec["type"] == "mcq":
        out["options"] = spec["options"]
    return out
