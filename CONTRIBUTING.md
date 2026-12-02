# Contributing to a_daptive

Thanks for helping improve an open adaptive-learning platform.

## Before you start

1. Read the [Code of Conduct](CODE_OF_CONDUCT.md).
2. Skim [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
3. If you use an AI coding agent, load [AGENTS.md](AGENTS.md) (and `.cursor/rules/` in Cursor).
4. Open an issue for larger changes so we can align on design first.

## Development setup

Requirements: Node.js 20+, npm. Database: Docker Postgres **or** local SQLite.

**Postgres (recommended)** — start Docker Desktop first, then:

```bash
git clone <repo-url>
cd a_daptive
cp .env.example .env
npm install
npm run db:up
npm run db:generate
npm run db:deploy
npm run db:seed
npm run dev
```

**SQLite (no Docker, local only):**

```bash
npm run db:use-sqlite
npm run db:generate
npm run db:push
npm run db:seed
npm run dev
```

`Can't reach database server at localhost:5432` → Docker isn’t running or
`npm run db:up` wasn’t used. See [README](README.md) and `.env.example`.

App: http://localhost:3000  
Demo logins are listed in the [README](README.md).

## Workflow

1. Create a branch from `main` (`feat/…`, `fix/…`, `docs/…`).
2. Keep changes focused — one concern per PR.
3. Match existing UI patterns (shell vs item player vs role cabinets).
4. Run checks before opening a PR:

```bash
npm run lint
npm run build
```

5. Describe **why** the change exists and how to test it.

## Project conventions

- **Next.js App Router** under `src/app`
- **Prisma** schema + migrations under `prisma/`
- **i18n**: add strings to both `en` and `ru` in `src/lib/i18n/dictionaries.ts`
- **Algorithms**: register new adaptive algorithms in `src/lib/algorithms.ts`
- Prefer small, readable components; avoid drive-by refactors

## Database changes

```bash
# after editing prisma/schema.prisma
npx prisma migrate dev --name short_description
```

Commit the generated migration SQL with your PR. For production hosts, operators
run `npm run db:deploy` (see deployment guide).

## Security-sensitive changes

Auth, sessions, invites, and email sending need extra care. Call out risk in the
PR and follow [SECURITY.md](SECURITY.md) for vulnerability reports.

## License

By contributing, you agree that your contributions are licensed under the MIT
License ([LICENSE](LICENSE)).
