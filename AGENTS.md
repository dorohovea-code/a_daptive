# a_daptive — agent context

**Source of truth for all coding agents.** Prefer this file plus `docs/` over
inventing project conventions.

| Tool | What it loads automatically |
|------|-----------------------------|
| **Codex** | `AGENTS.md` (this file) |
| **Claude Code** | `CLAUDE.md` → imports this file; plus `.claude/rules/` |
| **Cursor** | `AGENTS.md` / `CLAUDE.md`, plus `.cursor/rules/*.mdc` |

`.cursor/rules/` is **Cursor-only** — Codex and Claude Code do not read those
`.mdc` files. The same guidance is duplicated for Claude under `.claude/rules/`
and summarized here for Codex.

## Product in one paragraph

Adaptive learning platform: **Methodologist** builds domains/items/tests/courses;
**Teacher** assigns to groups and invites students; **Student** takes adaptive
attempts; **Admin** owns group hierarchy. Algorithm registry starts with
Elo–Rasch 1PL. UI: Qualtrics-like app shell, compact item player, multipage role
cabinets. Stack: Next.js App Router, Prisma + PostgreSQL, JWT cookie session,
optional Resend email, en/ru i18n.

## Non-negotiables

1. **Read Next.js docs in this repo** before using Next APIs — see the block at
   the bottom of this file. Do not assume classic Next 13/14 behavior.
2. **Production database is PostgreSQL** (`prisma/schema.prisma`). Local SQLite
   is optional via `npm run db:use-sqlite` + `prisma/schema.sqlite.prisma` —
   keep both schemas in sync when changing models; never recommend SQLite for prod.
3. **Never commit secrets.** Use `.env.example`; keep `.env` local.
4. **Do not seed demo users on production guidance** without a clear warning.
5. **i18n:** user-facing strings go in both `en` and `ru` in
   `src/lib/i18n/dictionaries.ts`.
6. **Security-sensitive paths** (`src/lib/auth.ts`, auth/invite APIs, middleware,
   email): preserve httpOnly cookies, role checks, invite gates, rate limits.
7. Prefer small, focused diffs. Match existing patterns in cabinets / player /
   shell. No drive-by refactors or unsolicited markdown files.

## Where things live

| Area | Path |
|------|------|
| Pages + API | `src/app/` |
| Shell / cabinets / player chrome | `src/components/` |
| Auth, adaptive engine, email, i18n | `src/lib/` |
| Schema / migrations / seed | `prisma/` |
| Operator & architecture docs | `docs/` |
| Cursor rules | `.cursor/rules/` |

Role homes: `/dashboard` student · `/teacher/*` · `/methodist/*` · `/admin/*`  
Player (no main nav): `/attempt/[id]`, `/demo/[token]`

## Common tasks

| Task | Do this |
|------|---------|
| Local run | `cp .env.example .env` → `npm run db:up` → `db:deploy` → `db:seed` → `dev` |
| Schema change | Edit `prisma/schema.prisma` → `npx prisma migrate dev --name …` → commit SQL |
| New algorithm | Implement + register in `src/lib/algorithms.ts`; keep attempts API stable |
| New system email | Add template in `src/lib/email/`; send via `src/lib/email/index.ts` |
| Item import/export | Format `a_daptive.items` v1 — `src/lib/items/exchange.ts`, `docs/ITEM_EXCHANGE.md` |
| Deploy help | Point humans to `docs/DEPLOYMENT.md` |

## UI rules (short)

- Landing: brand + short subtitle + role feature picker (no Admin on landing).
- Cabinets: sidebar sections by function; use `RoleCabinet` / `app-*` classes.
- Player: compact header/menu; focus on stem + answer.
- In user/author docs and UI copy, call math **LaTeX-like syntax** (implementation uses KaTeX — keep that name in eng notes only).
- Avoid generic AI purple/cream brochure layouts; keep the teal Qualtrics-like system.

## Docs map

- Deploy: `docs/DEPLOYMENT.md`
- Architecture: `docs/ARCHITECTURE.md`
- Contributing: `CONTRIBUTING.md`
- Security reports: `SECURITY.md`

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
