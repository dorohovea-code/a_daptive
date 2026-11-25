# a_daptive

Adaptive learning platform: **tests** assigned to **groups**, with pluggable algorithms (Ship 1: Elo–Rasch 1PL). Roles: Admin, Methodologist, Teacher, Student (multi-role + header switcher).

## Roles

| Role | Focus |
|------|--------|
| Admin | Users/groups (any) |
| Methodologist | Domains, items, tests, algorithm settings, demo sandbox |
| Teacher | Own groups/subgroups, invites, assignments, results |
| Student | Personal dashboard of assigned tests → attempts |

## Core model

- **Domain** tree (items only on leaves); θ per leaf domain
- **Course** catalog wrapper; tests ↔ courses many-to-many
- **Test**: item bank links, instruction, attempts limits, `algorithmId`, metrics visibility, optional public demo token
- **Assignment**: test *or* course → group (course = dynamic access to all its tests); inherited down the group tree
- **Attempt** / **AttemptResponse**; no parallel attempts; abandon counts; demo writes nothing

## Setup

```bash
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

## Demo accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@example.com` | `admin123` |
| Methodologist | `methodist@example.com` | `method123` |
| Teacher (+ Methodologist) | `teacher@example.com` | `teach123` |
| Student | `anna@example.com` | `student123` |

Student invite token (10A): `invite-10a` → `/register?invite=invite-10a`

## Routes

- `/dashboard` — student tests
- `/teacher` — assignments, subgroups, invites, demo
- `/methodist` — content & tests
- `/admin` — groups
- `/attempt/[id]` — player (live or sandbox)
- `/demo/[token]` — public demo entry
- `/science` — measurement model notes
