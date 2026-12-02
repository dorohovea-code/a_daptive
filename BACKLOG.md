# Backlog

Living product/engineering backlog for **a_daptive**.  
Refreshed **2026-03-26** against the current Ship‑1 codebase (roles, cabinets, item exchange, player security, Postgres).

Original ideas from Diana (Sep 2025) plus code-review notes; duplicates are merged under one parent. Paths are hints, not tickets.

---

## Legend

| Mark | Meaning |
|------|---------|
| **I** | Importance `0–3` (3 = core product / science value) |
| **U** | Urgency `0–3` (3 = do soon; 0 = can wait) |
| **Status** | `open` · `partial` · `done` |
| **Source** | Diana · code review · ops |

Score shorthand in headings: `[I,U]` e.g. `[3,2]`.

Priority hint: sort mentally by `I + U`, then by `U`.

---

## Completed (keep for history)

| [I,U] | Item | Notes |
|-------|------|--------|
| [3,3] | Roles / tests / groups / attempts MVP | Ship 1: Admin, Methodologist, Teacher, Student; domains, courses, assignments, adaptive attempts |
| [3,3] | Pluggable algorithm id on tests | Registry in `src/lib/algorithms.ts`; only Elo–Rasch 1PL shipped |
| [3,3] | Item bank import/export JSON | `a_daptive.items` v1 — `docs/ITEM_EXCHANGE.md`, `/authors/items`, `/methodist/items/exchange` |
| [3,3] | LaTeX-like formulas + graphs in stems | Author-facing name; KaTeX under the hood |
| [3,3] | Item tags, difficulty, per-item time limit | On model + exchange + player timers |
| [3,3] | Test attempt time limit + max items | Player countdowns; server deadlines |
| [3,3] | Do not send correct answers to player | `/api/attempts/.../next` public prompt only; grade on submit |
| [3,3] | Strong `AUTH_SECRET` in production | `src/lib/env.ts` / `src/lib/auth.ts` |
| [3,2] | Remember answered items in DB | `AttemptResponse`; no open `/practice` bank loop |
| [2,1] | Multi-role UI + i18n en/ru + cabinets | Qualtrics-like shell; author guide; deploy docs |
| [3,3] | Export response log for R / Python / stats | `GET /api/export/responses` CSV/JSON; `/teacher/export`, `/methodist/export` |

---

## Open backlog (by theme)

### 1. Psychometrics & algorithms

#### [3,2] Teacher/methodologist chooses adaptive algorithm + parameters · Diana
- **Status:** `partial` — registry exists; only `elo-rasch-1pl` with fixed defaults (`K_s`, `K_i`).
- **Includes (merged):**
  - Hyper-parameter UI when selecting an algorithm
  - Further algorithms: double Elo, dynamic Elo, Urnings, EKF, Glicko, …
  - Uncertainty-aware step size (larger K for new students/items) — covered by dynamic Elo / Glicko-class methods · *code review*
- **Touch:** `src/lib/algorithms.ts`, `src/lib/elo-rasch.ts`, methodist Tests UI

#### [3,0] Teacher chooses paradigm: IRT-style vs BKT · Diana
- **Status:** `open`
- Different measurement story and APIs; large design spike before coding

#### [3,3] Stopping / mastery rule per subdomain · *code review*
- **Status:** `open` — attempts stop on max items / time / empty bank, not mastery
- **Touch:** `src/lib/adaptive.ts`, test/assignment settings

#### [1,1] Periodic offline recalibration of item parameters · *code review*
- **Status:** `open` — live Elo updates only; batch re-estimation from response log later

#### [3,1] New-item difficulty handling · *code review*
- **Status:** `open` — items start at `b = 0` and move live
- Options: expert/LLM prior, warm-up, freeze `b` until *n* responses
- **Touch:** `src/lib/adaptive.ts`, item model / import

---

### 2. Item bank & authoring

#### [3,2] Friendly item editors (not raw JSON) · Diana + *code review*
- **Status:** `partial` — create UI + JSON exchange exist; MCQ/numeric/short still via `answerSpec` JSON
- **Includes (merged):**
  - Proper forms for MCQ / numeric / short
  - Author UX for people who do not know Markdown / LaTeX-like syntax
- **Touch:** `src/app/methodist/items/*`

#### [3,1] CSV loader for item bank · Diana
- **Status:** `open` — JSON pack exists; CSV still requested for spreadsheet workflows
- Map columns → `a_daptive.items` fields (tags, time limit, difficulty, domain path, …)

#### [1,0] Items generation block · Diana
- **Status:** `open` — LLM/assisted generation of stems + draft answer specs (research / later)

---

### 3. Teacher analytics & export

#### [1,0] Learning curves per student · Diana
- **Status:** `open` — θ history already in `AttemptResponse`; no chart UI yet

#### [2,2] Dashboards: problematic items / item distributions · Diana
- **Status:** `open`
- **Includes (merged):** item stats — current `b`, response count, drift over time · *code review*

#### [2,2] Students and items on one scale (Wright-style view) · Diana
- **Status:** `open` — needs stable θ/b snapshots and a teacher visualization

---

### 4. Selection rules & attempt modes

#### [3,3] Configurable item selection rule · Diana
- **Status:** `partial` — only min \|b − θ\| (target P ≈ 0.5)
- **Includes (merged):**
  - Additional rules (Diana to specify list)
  - Exposure control: randomise among near-best items (avoid identical paths) · *code review*
  - Non-adaptive mode: fixed pool, random or linear order · Diana `[3,3]`
- **Touch:** `src/lib/elo-rasch.ts` / algorithm `pickNext`, test settings

---

### 5. Security & platform quality

#### [3,2] Strip `answerSpec` from general `GET /api/items` · *code review*
- **Status:** `partial` — player path is safe; list/API for logged-in users may still return full specs for cabinets
- Lock down: methodist/admin only, or strip keys for other roles
- **Touch:** `src/app/api/items/route.ts`

#### [2,2] Atomic θ/b updates under concurrent submits · *code review*
- **Status:** `open` — reduce read-then-write races (DB atomic increment / conditional update)
- **Touch:** `src/lib/adaptive.ts`

#### [2,1] GDPR / research consent & data collection policy · Diana
- **Status:** `open` — consent copy, retention, export/delete paths for research deployments

---

### 6. Access & onboarding

#### [2,1] Sign-up via teacher key / pass pair · Diana
- **Status:** `open` — students use group invite tokens today; teacher/staff onboarding still seed/admin-driven

---

## Suggested near-term order

1. **[3,3]** Selection rules + non-adaptive mode + light exposure control  
2. **[3,2]** Friendly answer-spec forms + optional CSV import  
3. **[3,2]** Algorithm parameters UI (even for Elo–Rasch only)  
4. **[3,2]** Harden `GET /api/items` answerSpec visibility  
5. **[3,3]** Mastery / stopping rules  
6. Analytics dashboards & learning curves (export consumers already exist)  

---

## How to update this file

- New idea → pick a **theme**, set **I/U**, one parent bullet; nest duplicates under it.  
- When shipped → move a one-line summary into **Completed** (do not delete Diana’s intent).  
- Prefer linking PRs/issues in the Notes column when available.
