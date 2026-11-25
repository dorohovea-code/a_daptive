# Backlog

> **Note:** List assembled by Claude on 2026-09-25. Diana's ideas are placed first, in her original order; code-review tasks follow and have not yet been validated by a human. Where a code-review task overlapped with one of Diana's ideas, it was merged into her item as a sub-point.

## Backlog

1. [3,3] main vision for v1 MVP
   1. [vision - domain structure][psychometrics] Stopping / mastery rule per subdomain (now practice runs until items run out) · `src/lib/adaptive.ts`, `src/app/practice/page.tsx` · *(code review)*
2. [3 - importance, 0 - urgency] [psychometrics] **Teacher chooses the paradigm**: IRT-style or BKT · **(Diana)**
3. [3,2] [psychometrics] **Teacher chooses the adaptive algorithm** (double Elo, dynamic Elo, Urnings, EKF, Glicko) and sets its parameters · `src/lib/elo-rasch.ts` · **(Diana)**
   - hyper-parameters setup on algorithm selection
   - note: today only Elo-Rasch with fixed K (K_s = 0.4, K_i = 0.1) exists
   - merged: uncertainty-aware step size — larger K for new students/items, shrinking as responses accumulate (dynamic Elo / Glicko would cover this) *(code review)*
4. [3,3] [product] **Item creation / loading** Teacher can create multiple-choice questions · `src/app/admin/page.tsx` · **(Diana)**
   - note: **already partly exists** — admin can create MCQ items, but only by typing `answerSpec` as raw JSON; needs a proper form
   - [3,3] csv / json loader for items bank
   - [product] Teacher can create tasks with formulas written in **LaTeX** that render correctly · `src/components/ItemContent.tsx` · **(Diana)**
     - note: **already exists** — KaTeX rendering (`$...$`, `$$...$$`) with a live preview in the admin panel; possible gap: usability for teachers not familiar with Markdown
   - main item characteristics on uploading, tags, time limit, skills, difficulty etc.
   - [psychometrics] Handling of new items: all start at b = 0 and move live with every answer — consider initial b from expert/LLM estimate, a warm-up phase, or a frozen b until n responses · `src/lib/adaptive.ts`, `prisma/schema.prisma` · *(code review)*
5. [1,0] [product] Teacher sees learning curves of individual students · **(Diana)**
   1. note: data is already logged (θ before/after in `Response`), no view yet

1. [3,3] data export for R / Python / stat // aka Export the `Response` log (θ/b before–after, P) as CSV for analysis in R · *(code review)*
2. [2,2] [product] Teacher sees dashboards on problematic items / item distributions · **(Diana)**
   - merged: admin view of item statistics — current b, number of responses, drift over time *(code review)*
3. [2,2] [product] Teacher sees the distribution of students relative to items (students and items on one scale) · **(Diana)**
4. [3,3] [product] Teacher chooses the item selection rule · `src/lib/elo-rasch.ts` (`selectBestItem`) · **(Diana)**
   - note: today only min |b − θ| (target P ≈ 0.5)
   - add rules here **Diana**
   - exposure control — selection is deterministic, so similar students get identical items; e.g. randomise among near-best items
     - [product] Remember seen items in the database, not only in browser memory (items repeat after page reload) · `src/app/practice/page.tsx`, `src/lib/adaptive.ts` · *(code review)*
   - [3,3] [product] Non-adaptive mode: no adaptive selection, the teacher just marks which items may be used - random / linear (pre-definite) **(Diana)**
5. **[3,3][security]** Stop sending correct answers to students: `GET /api/items` returns `answerSpec` to any logged-in user — make it admin-only or strip `answerSpec` · `src/app/api/items/route.ts`, `src/middleware.ts` · *(code review)*
6. **[3,3] [security]** Require `AUTH_SECRET` in `.env`; remove the hard-coded fallback · `src/lib/auth.ts` · *(code review)*
7. [2,2][quality] Make θ/b updates safe under simultaneous submissions (atomic increments instead of read-then-write) · `src/lib/adaptive.ts` (`submitResponse`) · *(code review)*
8. [1,1] [psychometrics] Periodic offline recalibration of item parameters from the response log · *(code review)*
9. *[1,0] items generation block*
10. GDPR and data collection, information consent for research goals 
11. sign up from teacher key-pass pair
