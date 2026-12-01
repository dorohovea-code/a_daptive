"""
One-off: export the a_daptive demo items to practice/items.csv.

Reads the a_daptive SQLite database READ-ONLY and takes the starting
difficulties from prisma/seed.ts (the database copy has drifted after a few
test answers).

Usage (from the otree/ folder of the a_daptive repository):
    python tools/export_items_from_adaptive.py ..

Note: items.csv was exported from a_daptive commit bbdff4b; the seed has changed since.
"""
import csv
import re
import sqlite3
import sys
from pathlib import Path

adaptive = Path(sys.argv[1] if len(sys.argv) > 1 else "..")
out = Path(__file__).resolve().parent.parent / "practice" / "items.csv"

seed_text = (adaptive / "prisma" / "seed.ts").read_text(encoding="utf8")
seed_difficulty = {
    m.group(1): float(m.group(2))
    for m in re.finditer(r'title:\s*"(.*?)",\s*difficulty:\s*(-?[\d.]+)', seed_text)
}

con = sqlite3.connect(f"file:{adaptive / 'prisma' / 'dev.db'}?mode=ro", uri=True)
rows = con.execute(
    """
    select c.slug, c.title, s.slug, s.title, i.title, i.stem, i.answerSpec, i.difficulty, i.active
    from Item i
    join Subdomain s on s.id = i.subdomainId
    join Course c on c.id = s.courseId
    order by c.slug, s.slug, i.difficulty
    """
).fetchall()

counters = {}
with out.open("w", newline="", encoding="utf8") as f:
    w = csv.writer(f)
    w.writerow(["item_key", "course", "subdomain", "subdomain_title", "title",
                "stem", "answer_spec", "difficulty", "active"])
    for course_slug, course_title, sub_slug, sub_title, title, stem, spec, b_db, active in rows:
        counters[sub_slug] = counters.get(sub_slug, 0) + 1
        key = f"{sub_slug}_{counters[sub_slug]:02d}"
        b = seed_difficulty.get(title, b_db)
        w.writerow([key, course_title, sub_slug, sub_title, title, stem, spec, b, int(active)])

print(f"Wrote {sum(counters.values())} items to {out}")
