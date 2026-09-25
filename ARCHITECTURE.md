# a_daptive — how the service is built

*A guide for someone who has never built a web service. Describes the code as of 2026-09-25 (repo `dorohovea-code/a_daptive`, commit `3dfe18b`).*

---

## 1. The big picture in one paragraph

a_daptive is a **website where students practise math items, and the difficulty of the next item adapts to how well they are doing**. Under the hood it is one program (a "Next.js app") that does two jobs at once: it sends web pages to the browser, and it answers the browser's data requests (the "API"). All data — courses, items, students, every answer ever given — lives in one database file. The adaptive part is a small piece of math: Elo updates on a Rasch (1PL) model.

```
 ┌──────────────────────────┐
 │  Browser (Chrome etc.)   │   what the student / admin sees and clicks
 └────────────┬─────────────┘
              │  "give me the next item", "here is my answer"
              ▼
 ┌──────────────────────────┐
 │  middleware.ts           │   the doorman: are you logged in? are you admin?
 └────────────┬─────────────┘
              ▼
 ┌──────────────────────────┐
 │  API routes              │   the reception desk: reads the request,
 │  src/app/api/*           │   calls the right logic, sends back an answer
 └────────────┬─────────────┘
              ▼
 ┌──────────────────────────┐
 │  Domain logic src/lib/*  │   the actual brains: psychometrics, grading, login
 └────────────┬─────────────┘
              ▼
 ┌──────────────────────────┐
 │  Prisma  →  SQLite file  │   the filing cabinet: stores everything
 └──────────────────────────┘
```

> **Why layers?** Each layer has one job, so you can change one without breaking the others. For example, the Elo/Rasch math knows nothing about websites or databases — you could swap it for a 2PL model or BKT by editing one file.

---

## 2. Glossary — words you will meet

| Word | What it means here |
|---|---|
| **Server** | A program that waits for requests and answers them. Here it runs on your own laptop (`npm run dev`). |
| **localhost:3000** | "This computer, door number 3000". The address where your laptop's server listens. Nobody else on the internet can see it. |
| **Frontend / client** | Everything that runs in the browser: pages, buttons, forms. |
| **Backend** | Everything that runs on the server: the API, the logic, the database. In this app both live in the same project. |
| **API** | A set of URLs the browser calls to get or send **data** (not pages). E.g. `POST /api/practice/submit` = "here is my answer". Data travels as **JSON** — plain text like `{"correct": true, "thetaAfter": 0.2}`. |
| **GET / POST / PUT** | Types of request. GET = "give me something"; POST = "create / do something"; PUT = "replace something". |
| **Database** | Organised long-term storage made of tables (like data frames that persist). Here: **SQLite**, a single file `prisma/dev.db`. |
| **Prisma** | The translator between TypeScript code and the database. You describe tables once in `schema.prisma`; Prisma creates them and gives code a safe way to read/write. Roughly `dbplyr` + a schema file. |
| **Migration** | A recorded change to the database structure ("add table Users"). Stored in `prisma/migrations/` so any copy of the app can rebuild the same tables. |
| **Seed** | A script that fills an empty database with demo data (`prisma/seed.ts`: 3 subdomains, 26 items, 4 demo users). |
| **Next.js** | A popular framework for building websites in TypeScript/React. Gives the folder conventions: a folder in `src/app/` = a page; a `route.ts` in `src/app/api/` = an API endpoint. |
| **React** | The library used to build interactive pages out of reusable pieces ("components"). |
| **TypeScript** | JavaScript with types — the editor warns you if you mix up a number and a string. |
| **npm / node_modules** | npm is the package manager (like `install.packages()` in R). `node_modules/` is where downloaded packages go — huge, never edited by hand, never committed to git. |
| **.env** | A small private file with settings and secrets (e.g. database location). Not in git on purpose. |
| **Middleware** | Code that runs *before* every request reaches its destination — used here as a security check. |
| **Cookie / JWT** | After login the server gives the browser a signed "badge" (a JWT token) stored in a cookie. The browser shows it with every request, so the server knows who you are without asking for the password again. |
| **Hash (bcrypt)** | Passwords are never stored as text — only a one-way scrambled version. |

---

## 3. What is where (folder map)

```
a_daptive/
├── prisma/
│   ├── schema.prisma      ← THE data model: all tables and their fields
│   ├── migrations/        ← history of database structure changes
│   └── seed.ts            ← demo courses, items, users
├── src/
│   ├── app/               ← pages (one folder = one URL)
│   │   ├── page.tsx           /            home page
│   │   ├── science/           /science     model description
│   │   ├── login/, register/  /login, /register
│   │   ├── practice/          /practice    the student's adaptive practice
│   │   ├── admin/             /admin       manage courses, items, groups
│   │   └── api/           ← data endpoints (no pages, just JSON)
│   ├── components/        ← reusable UI pieces
│   │   ├── ItemContent.tsx    draws an item: text + formulas + graphs
│   │   └── SiteHeader.tsx     top navigation bar
│   ├── lib/               ← the brains
│   │   ├── elo-rasch.ts       ★ psychometric core (pure math)
│   │   ├── adaptive.ts        ★ "pick next item" and "process an answer"
│   │   ├── answer.ts          answer formats + grading
│   │   ├── auth.ts            login badges (JWT) and cookies
│   │   └── db.ts              connection to the database
│   └── middleware.ts      ← the doorman (access rules)
├── scripts/check-elo.ts   ← a tiny sanity test of the Elo math
├── package.json           ← list of packages + shortcut commands (npm run dev …)
└── .env                   ← local settings (you create it; not in git)
```

★ = the two files a psychometrician will care about most.

---

## 4. The data model (what is stored)

Think of each "model" as a table.

```
Course ──< Subdomain ──< Item
  │            │
  │            └──< StudentAbility >── Student ──< Response >── Item
  │                                      │
  └──< GroupCourse >── StudentGroup ──<──┘
                                         │
                                        User (login account)
```
(`──<` = "one-to-many": one course has many subdomains.)

| Table | Holds | Psychometric meaning |
|---|---|---|
| **Course** | e.g. "Algebra I" | — |
| **Subdomain** | e.g. "Linear functions" | one **unidimensional scale** |
| **Item** | text (`stem`), correct answer (`answerSpec`), `difficulty` | item with Rasch **b** on the logit scale |
| **StudentGroup** + **GroupCourse** | class "10A" and which courses it may study | access control, not measurement |
| **Student** | name, email, group | the person |
| **User** | login email, password hash, role (ADMIN / STUDENT) | the account; linked to a Student |
| **StudentAbility** | one row per (student, subdomain) | the student's **θ** on that scale |
| **Response** | every answer: correct?, raw answer, θ before/after, b before/after, predicted P | the full **response log** — everything needed for later analysis/recalibration |

> **Note for research use:** because every Response stores θ and b *before and after* plus the predicted probability, the database is already a clean long-format dataset you could export to R.

---

## 5. The journey of one answer (step by step)

What happens when Anna clicks "Next item" and then answers:

1. **Browser → server:** the practice page sends `POST /api/practice/next` with the subdomain id and the ids of items she has already seen.
2. **Doorman** (`middleware.ts`) checks her login cookie. No valid cookie → redirected to `/login`.
3. **API route** (`api/practice/next/route.ts`) checks that this course is assigned to her group.
4. **Logic** (`adaptive.ts → pickNextItem`):
   - loads her θ for this subdomain (creates it at θ = 0 if this is her first time);
   - loads all active, unseen items;
   - `elo-rasch.ts → selectBestItem` picks the item with the **smallest |b − θ|**, i.e. predicted success ≈ 50 %.
5. **Server → browser:** the item text and answer options are sent back — **without** the correct answer.
6. Anna answers → browser sends `POST /api/practice/submit`.
7. **Grading** (`answer.ts`) happens on the server: multiple choice, numeric (with tolerance), or short text.
8. **Elo/Rasch update** (`elo-rasch.ts → updateEloRasch`):
   - P = 1 / (1 + e^−(θ − b))
   - θ_new = θ + 0.4 · (x − P)
   - b_new = b − 0.1 · (x − P)
9. **Saving:** the Response row, the new θ, and the new b are written in **one transaction** (all three or none — the database never ends up half-updated).
10. Browser shows correct/incorrect and the new θ; loop back to step 1.

---

## 6. Security in plain words

- **Who can see what** is decided in `middleware.ts`: not logged in → only home, science, login, register. Students → practice. Admins → also `/admin` and may create/change courses, items, groups.
- **Passwords** are stored as bcrypt hashes, never as text.
- **Login** creates a signed badge (JWT) valid 7 days, kept in an `httpOnly` cookie (JavaScript in the page cannot read it — protects against some attacks).
- **Registration** creates a STUDENT account and puts them in the group called "Open registration" (if it exists).

---

## 7. How to run it on your laptop

In the VSCode terminal, inside `a_daptive/`:

```
echo DATABASE_URL="file:./dev.db" > .env   # 1. tell Prisma where the database file is
npm install                                 # 2. download packages (once)
npx prisma migrate dev                      # 3. create the database tables
npm run db:seed                             # 4. fill with demo data
npm run dev                                 # 5. start the server
```

Then open http://localhost:3000. Demo logins (from `README.md` / `seed.ts`): admin `admin@example.com` / `admin123`; students `anna@` / `boris@` / `kira@example.com` / `student123`.

- Stop the server: `Ctrl + C` in the terminal.
- Reset to fresh demo data: `npm run db:reset`.
- Note (2026-09-25): `npm install` blocked 5 packages' setup scripts; they had to be approved with `npm approve-scripts @prisma/client @prisma/engines esbuild prisma unrs-resolver` followed by `npm rebuild`.

---

## 8. Known gaps (current state, not a criticism — it is an early prototype)

**Product / security**
- ⚠️ **Answers are visible to students.** `GET /api/items` is open to any logged-in user and returns each item's correct answer. Should be admin-only.
- The "already seen" list lives only in the browser's memory — after a page reload, items repeat.
- Login secret has a hard-coded fallback value; fine locally, must be set in `.env` (`AUTH_SECRET`) before going online.
- SQLite = one file on one machine; fine for a prototype, a real deployment would use e.g. PostgreSQL (Prisma makes the switch small).
- No automated tests beyond `scripts/check-elo.ts`; no reporting/analytics screen.

**Psychometric**
- **Fixed step sizes** (K = 0.4 for students, 0.1 for items): no uncertainty tracking, no larger steps for new students/items and smaller ones for well-estimated ones.
- **New items start at b = 0** and are updated live by every student's answer, with no protection against early noise.
- **Deterministic item selection** (always the closest b): students with similar θ get the same items → uneven item exposure.
- **No stopping / mastery rule:** practice continues until the subdomain runs out of unseen items.
- Two answers submitted at the same moment to the same item can overwrite each other's difficulty update (rare at small scale).

---

## 9. If you want to change something — where to look

| I want to… | Edit |
|---|---|
| change the IRT model / K values / selection rule | `src/lib/elo-rasch.ts` |
| change what happens around an answer (logging, mastery rule) | `src/lib/adaptive.ts` |
| add a field to items or students | `prisma/schema.prisma`, then `npx prisma migrate dev` |
| add demo items | `prisma/seed.ts`, then `npm run db:seed` |
| change who may access what | `src/middleware.ts` |
| change how an item looks | `src/components/ItemContent.tsx` |
| change the practice screen | `src/app/practice/page.tsx` |
