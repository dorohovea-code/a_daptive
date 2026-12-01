# What oTree can and cannot do for the adaptive practice system

*Prototype built and tested on 30 Nov 2026 with oTree 6.0.24 (Python 3.12), locally. It ports the a_daptive prototype (Next.js, commit bbdff4b) to oTree to check whether the system could run on Tilburg University's official oTree hosting.*

*Note (1 Dec 2026): the main a_daptive app has changed since bbdff4b (commit 368b159: roles, domains, tests, assignments). Statements below about what a_daptive has refer to bbdff4b. The Elo code (`src/lib/elo-rasch.ts`) is unchanged.*

**Bottom line.** The student side works well in oTree: consent, pseudonymous entry, the adaptive practice loop, returning over weeks, formulas and graphs, the response log, the questionnaire and data export. The gaps are on the admin side: no separate accounts or roles, no item editing in the browser, few changes possible during a running pilot. The oTree version on the TiU server is unknown.

Legend: ✅ works (tested) · 🟡 works with a workaround or is untested · ❌ not available in oTree

## Student side

| a_daptive feature | In oTree | How / note |
|---|---|---|
| Login with e-mail + password, self-registration | ✅ / ❌ | Replaced by an oTree **room** with a list of pseudonymous codes: the student enters their code, no name, no password. Good for ethics. Self-registration ❌: codes must be listed in `_rooms/students.txt` in advance. Anyone who knows another student's code can enter as them → use random, non-guessable codes, or personal links (`use_secure_urls`). |
| Coming back over weeks | ✅ tested | Same code in a fresh browser → lands on the Practice page with progress kept. An open item survives a page reload (no skipping by reloading). |
| Choose a topic, get adaptive items | ✅ tested | One "live" page; items are exchanged without reloading the page. |
| Item types: multiple choice, numeric (tolerance), short text | ✅ tested | Ported from `answer.ts`. The answer is never sent to the browser. |
| Markdown + formulas (KaTeX) + graphs | ✅ tested | Same item format as a_daptive. Graphs re-implemented on a canvas. Libraries load from a public CDN → for production, copy them into `_static` so no third-party requests are made. |
| Progress per topic | ✅ tested | Bar = estimated chance to solve an item of average difficulty. |
| Feedback with the correct answer | ✅ tested | Can be switched off per session. |
| Phone | 🟡 untested | oTree pages use Bootstrap (responsive). |

## Psychometric engine

| Feature | In oTree | How / note |
|---|---|---|
| Elo on Rasch 1PL: θ per student × topic, one shared difficulty per item | ✅ tested | `practice/elo_rasch.py` is a line-by-line port of `elo-rasch.ts`. On a 20-step chain the results match the TypeScript to 1.1e-16 (`tools/elo_crosscheck_*`). |
| Item selection | ✅ tested | Two session configs: `closest` (a_daptive: min \|b − θ\|) and `target` (grant: random item with predicted P within .75 ± .10). |
| Changing parameters without code | ✅ / 🟡 | All parameters (target P, band, K values, starting θ, open topics, show answer) can be set in the admin form when a session is created. They cannot be changed during a running session. |
| Response log (θ and b before/after, P, timestamps) | ✅ tested | 30 simulated students × 20 answers = 600 rows: 0 breaks in the θ or b chains, every update recomputes exactly (`tools/verify_log.py`). |
| Simultaneous answers | 🟡 | oTree runs one process and handles live messages one at a time, so shared difficulties cannot lose updates. Tested with interleaved students, not load-tested with truly simultaneous browsers. |
| Other algorithms (Glicko, Urnings, BKT, …) | 🟡 | Possible in Python, not built. R code (adaptsys) cannot run inside oTree directly; it must be ported. |

## Lecturer / admin side

| Feature | In oTree | How / note |
|---|---|---|
| Admin login, roles | ❌ | One admin account. On the TiU server IT fixes the user name and sets a random password → lecturers would share the one admin login. No per-lecturer roles. |
| Lecturer overview | ✅ tested | "Reports" tab in the admin: per topic (students, mean ability, answers, % correct) and per item (difficulty at start and now, answers, % correct). |
| Item authoring in the browser | ❌ | Items live in `practice/items.csv` in the code. Changing them = a new commit (redeploy on the TiU server). Items are read when a session is created. |
| Opening topics per week | 🟡 | Only at session creation (`open_subdomains`). A date-based schedule could be added in code; not built. |
| Courses / groups | 🟡 | One room + session per course or group. No identity shared across courses. |
| Data export | ✅ | Admin → Data: custom export (response log) and the standard export (consent, questionnaire). |

## Ethics and research

| Feature | In oTree | How / note |
|---|---|---|
| Consent page with a refusal path | ✅ tested | Text is a placeholder for the approved information letter. |
| End questionnaire (grant success criterion 2) | ✅ / 🟡 | Works, but oTree pages run in one direction: after the questionnaire a student cannot go back to practice. Alternative: a separate short session at the end of the course. |
| Data on university infrastructure | ✅ | On the TiU hosting, the database is on their server (manual: "We (might) change the DATABASE entry to point to our own server"). |
| Linking practice to exam scores (criterion 3) | ✅ (process) | The room codes are pseudonyms; the key code ↔ student number stays with the lecturer. |

## TiU hosting constraints (from the TiU oTree manual)

- **oTree version on the server: unknown.** The manual mentions Redis, `model.py` and `runprodserver`, which suggests older oTree. This prototype uses the oTree 5/6 format. Must be confirmed with IT.
- Deploy via **Subversion**; `requirements_base.txt` is included.
- **`resetdb` wipes all data.** It is needed after any change to the data model (fields of Player or of the extra tables). → Freeze the model before the pilot. Changes to texts, templates, JavaScript or item texts do not need it.
- **TEST environment runs with DEBUG on:** students would see a "Debug info" panel and a "Restart as new participant" link (seen locally) → real students only on PRODUCTION. TEST is reachable on campus only.
- The room session must be created through the admin ("Rooms" → create session). Creating it from the command line did not attach it to the room in our test.

## Finding that is not about oTree: the item bank is too small

With 8–9 items per topic and no repeats, the .75 target held only for the first answers. Predicted / observed success by answer number (30 simulated students): 1–5: .78 / .69 · 6–10: .64 / .65 · 11–15: .43 / .40 · 16–20: .23 / .26. Easy items run out, so students get ever harder items. This needs more items per topic, or a rule for repeating items (the grant mentions "whether and after how long an item may be repeated"; not built yet).
