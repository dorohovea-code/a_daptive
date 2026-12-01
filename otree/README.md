# otree/: adaptive practice in oTree

This folder is a separate, self-contained oTree project inside the a_daptive repository. It does not use or change the Next.js app; it only reuses its algorithm (ported to Python) and its demo items. It is a port of a_daptive commit bbdff4b (September 2026); later changes to the main app (roles, domains, tests, assignments) are not in it. For Tilburg University's oTree hosting, the contents of this folder are what goes into the SVN repository.

oTree port of the a_daptive prototype (Elo on a Rasch 1PL model), built to test whether the system can run on Tilburg University's oTree hosting. Results: [CAPABILITIES.md](CAPABILITIES.md).

## Structure

```
settings.py              session configs (selection rule, target P, K values, open topics), room
_rooms/students.txt      pseudonymous student codes (demo: S001–S030)
practice/__init__.py     models, live practice loop, admin report, custom export
practice/elo_rasch.py    Elo/Rasch + item selection (port of a_daptive/src/lib/elo-rasch.ts)
practice/answer.py       answer checking (port of answer.ts)
practice/items.csv       the 26 a_daptive demo items
practice/*.html          pages: Consent, NoConsent, Intro, Practice, Questionnaire, End, admin_report
practice/tests.py        bot test: 30 simulated students
tools/                   item export, log check, Elo cross-check, browser test
docs/screenshots/        screenshots from the browser test
requirements_base.txt    name required by the TiU server
```

## Run locally

Python 3.12 and oTree are installed per user (open a new terminal so `otree` is on PATH).

```
cd otree
otree devserver
```

Open http://localhost:8000 → Rooms → "Statistics practice" → create a session (config `adaptive_practice`, 30 participants). Students open http://localhost:8000/room/stats_practice and enter a code such as `S001`.

## Tests

```
otree test adaptive_practice 30 --export __temp_bots_check
python tools/verify_log.py __temp_bots_check/practice_custom.csv
```

The browser test (`tools/e2e_browser_test.js`) expects a server on port 8123 and uses the Puppeteer copy that came with mermaid-cli.
