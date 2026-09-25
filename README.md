# a_daptive

Adaptive learning system: items matched to student ability within course subdomains, using **Elo updates on a unidimensional Rasch (1PL) model** (Brinkhuis, 2014).

## Model

Within each subdomain:

\[
P(X=1 \mid \theta, b) = \frac{1}{1+e^{-(\theta-b)}}
\]

After a response \(x \in \{0,1\}\):

\[
\theta \leftarrow \theta + K_s(x - \hat p),\quad
b \leftarrow b - K_i(x - \hat p)
\]

Defaults: \(K_s = 0.4\), \(K_i = 0.1\). Next item is chosen to minimize \(|b - \theta|\) (near 50% success).

## Stack

| Area | Choice |
|------|--------|
| App | Next.js (App Router) + TypeScript |
| DB | SQLite via Prisma |
| Formulas | **KaTeX** + `remark-math` / `rehype-katex` (KaTeX fonts ≈ Computer Modern) |
| Graphs | Fenced `:::graph` blocks → SVG function plots |
| UI type | **Literata** (display) + **Source Sans 3** (body); math via KaTeX |

### Item stem format

Markdown with inline `$...$` / display `$$...$$`, plus optional graphs:

````markdown
Find the intercept of $y = -\frac12 x + 1$.

:::graph
{"fn":"-0.5*x+1","xMin":-4,"xMax":4,"yMin":-2,"yMax":4,"label":"y = −½x + 1"}
:::
````

`answerSpec` JSON: `{ "type": "mcq"|"numeric"|"short", ... }`.

## Setup

```bash
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000):

- `/` — home (platform benefits)
- `/science` — Elo/Rasch model description
- `/login` · `/register` — log in and sign up
- `/practice` — student lessons
- `/admin` — courses, items, groups (admin)

### Demo users

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@example.com` | `admin123` |
| Student (10A) | `anna@example.com` | `student123` |
| Student (10A) | `boris@example.com` | `student123` |
| Student (11B) | `kira@example.com` | `student123` |

## Domain

- **Course** → **Subdomains** (unidimensional θ per subdomain) → **Items** (difficulty \(b\))
- **StudentGroup** ↔ **Course** (many-to-many); students inherit assigned courses
- Each response stores θ/b before & after and \(\hat p\)
