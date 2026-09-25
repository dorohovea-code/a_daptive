# Backlog

One list, in priority order (top = first). Each task: `[tag]` · what · where in the code · source.
Tags: `security` · `product` · `psychometrics` · `quality` · `infra` · `docs`.
Source: **(Diana)** = Diana Kolesnikova's idea · **(code review)** = found by Claude (AI assistant) in a code review on 2026-09-25.

> **Note:** List assembled by Claude on 2026-09-25. Diana's ideas are placed first, in her original order; code-review tasks follow and have not yet been validated by a human. Where a code-review task overlapped with one of Diana's ideas, it was merged into her item as a sub-point.

## Backlog

1. [ ] [infra] Service runs in the browser (hosted) with realistic limits, e.g. max 50 students, 150 items per course, 2 courses · **(Diana)**
   - merged: move from SQLite to PostgreSQL before any real deployment · `prisma/schema.prisma`, `.env` *(code review)*
2. [ ] [infra] Service can also be deployed locally, so a teacher can download it and run it on their own servers (open question: are limits needed in that case?) · **(Diana)**
   - note: today it runs locally only with developer setup (`npm`, `.env`, migrations)
3. [ ] [psychometrics] Teacher chooses the paradigm: IRT-style or BKT · **(Diana)**
4. [ ] [psychometrics] Teacher chooses the adaptive algorithm (double Elo, dynamic Elo, Urnings, BKT, EKF, Glicko) and sets its parameters · `src/lib/elo-rasch.ts` · **(Diana)**
   - note: today only Elo-Rasch with fixed K (K_s = 0.4, K_i = 0.1) exists
   - merged: uncertainty-aware step size — larger K for new students/items, shrinking as responses accumulate (dynamic Elo / Glicko would cover this) *(code review)*
5. [ ] [product] Teacher can create multiple-choice questions · `src/app/admin/page.tsx` · **(Diana)**
   - note: **already partly exists** — admin can create MCQ items, but only by typing `answerSpec` as raw JSON; needs a proper form
6. [ ] [product] Teacher can create tasks with formulas written in LaTeX that render correctly · `src/components/ItemContent.tsx` · **(Diana)**
   - note: **already exists** — KaTeX rendering (`$...$`, `$$...$$`) with a live preview in the admin panel; possible gap: usability for teachers not familiar with Markdown
7. [ ] [product] Teacher sees learning curves of individual students · **(Diana)**
   - note: data is already logged (θ before/after in `Response`), no view yet
8. [ ] [product] Teacher sees dashboards on problematic items / item distributions · **(Diana)**
   - merged: admin view of item statistics — current b, number of responses, drift over time *(code review)*
9. [ ] [product] Teacher sees the distribution of students relative to items (students and items on one scale) · **(Diana)**
10. [ ] [product] Teacher chooses the item selection rule · `src/lib/elo-rasch.ts` (`selectBestItem`) · **(Diana)**
    - note: today only min |b − θ| (target P ≈ 0.5)
    - merged: exposure control — selection is deterministic, so similar students get identical items; e.g. randomise among near-best items *(code review)*
11. [ ] [product] Non-adaptive mode: no adaptive selection, the teacher just marks which items may be used · **(Diana)**
    - note: items already have an `active` flag in the database, but it isn't editable in the admin panel
12. [ ] [security] Stop sending correct answers to students: `GET /api/items` returns `answerSpec` to any logged-in user — make it admin-only or strip `answerSpec` · `src/app/api/items/route.ts`, `src/middleware.ts` · *(code review)*
13. [ ] [product] Remember seen items in the database, not only in browser memory (items repeat after page reload) · `src/app/practice/page.tsx`, `src/lib/adaptive.ts` · *(code review)*
14. [ ] [security] Require `AUTH_SECRET` in `.env`; remove the hard-coded fallback · `src/lib/auth.ts` · *(code review)*
15. [ ] [psychometrics] Handling of new items: all start at b = 0 and move live with every answer — consider initial b from expert/LLM estimate, a warm-up phase, or a frozen b until n responses · `src/lib/adaptive.ts`, `prisma/schema.prisma` · *(code review)*
16. [ ] [psychometrics] Stopping / mastery rule per subdomain (now practice runs until items run out) · `src/lib/adaptive.ts`, `src/app/practice/page.tsx` · *(code review)*
17. [ ] [quality] Make θ/b updates safe under simultaneous submissions (atomic increments instead of read-then-write) · `src/lib/adaptive.ts` (`submitResponse`) · *(code review)*
18. [ ] [quality] Extend Elo tests: exact values (e.g. θ = 0.2 after a correct answer at θ = b = 0), `selectBestItem`, and hook them into `npm test` · `scripts/check-elo.ts`, `package.json` · *(code review)*
19. [ ] [product] Export the `Response` log (θ/b before–after, P) as CSV for analysis in R · *(code review)*
20. [ ] [psychometrics] Periodic offline recalibration of item parameters from the response log · *(code review)*
21. [ ] [docs] Embed `architecture.png` in `ARCHITECTURE.md` · *(code review)*
22. [ ] [infra] Decide: commit the `allowScripts` block that `npm approve-scripts` added to `package.json`? (Makes `npm install` work out of the box for others.) · *(code review)*

## Done
- [x] [docs] Beginner-friendly architecture guide · `ARCHITECTURE.md` (2026-09-25)
- [x] [docs] Architecture diagram · `architecture.png` (2026-09-25)
- [x] [infra] Run locally: `.env`, migrate, seed, dev server verified (2026-09-25)
