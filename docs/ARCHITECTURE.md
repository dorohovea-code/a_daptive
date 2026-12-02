# Architecture overview

a_daptive is a multi-role adaptive learning web app.

## Stack

- **Next.js** (App Router) — UI + API routes
- **PostgreSQL** via **Prisma**
- **JWT session** cookie (`a_daptive_session`)
- **Resend** — transactional email
- **i18n** — English / Russian dictionaries

## Roles

| Role | Home | Responsibility |
|------|------|----------------|
| `STUDENT` | `/dashboard` | Take assigned tests |
| `TEACHER` | `/teacher` | Groups, invites, assignments, sandbox |
| `METHODIST` | `/methodist` | Domains, items, tests, courses |
| `ADMIN` | `/admin` | Group hierarchy / system structure |

Users may hold multiple roles and switch `activeRole` in the header.

## Domain model (short)

```
Domain (tree) ── Item
Test ── TestItem ── Item
Course ── CourseTest ── Test
StudentGroup (tree) ── Student
Assignment → group + (test | course)
Attempt → AttemptResponse (θ / difficulty updates)
```

- Items attach only to **leaf** domains.
- Assignments inherit down the group tree.
- Adaptive selection uses a pluggable `algorithmId` (Ship 1: Elo–Rasch 1PL).

## UI shells

1. **App shell** — marketing, auth, dashboards, role cabinets  
2. **Player shell** — `/attempt`, `/demo` (compact chrome, focus on the item)  
3. **Role cabinets** — sidebar multipage areas for teacher / methodist / admin  

## Key directories

```
src/app/                 routes + API
src/components/          AppChrome, RoleCabinet, player pieces
src/lib/auth.ts          session JWT
src/lib/adaptive.ts      attempt / selection wiring
src/lib/algorithms.ts    algorithm registry
src/lib/email/           Resend connector + templates
src/lib/i18n/            locales
prisma/                  schema + migrations + seed
docs/                    operator & contributor docs
AGENTS.md                canonical context for coding agents
.cursor/rules/           Cursor-specific rule packs
```

## Request security highlights

- Middleware guards role-prefixed pages and APIs
- Invite token required for student registration
- Demo attempts do not persist student scoring side-effects the same way as live attempts (see attempt start logic)

For deploy steps, see [DEPLOYMENT.md](DEPLOYMENT.md).
