# Deployment guide

This guide explains how to run **a_daptive** on a real server for your school,
lab, or organization. The app is a Next.js 16 service plus PostgreSQL, with
optional email via [Resend](https://resend.com).

## What you need

| Component | Notes |
|-----------|--------|
| Node.js **20+** | Runtime for `next start` |
| **PostgreSQL 14+** | Managed DB or self-hosted |
| HTTPS reverse proxy | Caddy, Nginx, Traefik, or platform TLS |
| Domain name | Recommended for cookies, email, and HSTS |
| Resend account | Optional but needed for invite/welcome emails |

Minimum server sizing for small pilots: 1–2 vCPU, 2 GB RAM, 20+ GB disk.

## 1. Get the code

```bash
git clone <your-fork-or-upstream-url> a_daptive
cd a_daptive
git checkout main
```

## 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:

```bash
# Strong secret — generate with:
#   openssl rand -base64 48
AUTH_SECRET="paste-generated-secret-here"

# Public URL users will open (no trailing slash)
APP_URL="https://learn.example.org"

# Postgres — use your host’s connection string
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/adaptive?schema=public&sslmode=require"

DEFAULT_LOCALE=en
NEXT_PUBLIC_DEFAULT_LOCALE=en

# Email (optional at first)
RESEND_API_KEY="re_xxxxxxxx"
EMAIL_FROM="a_daptive <noreply@example.org>"
```

### Variable reference

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | yes | PostgreSQL URL |
| `AUTH_SECRET` | yes in production | ≥32 random characters |
| `APP_URL` | yes in production | Canonical public origin |
| `DEFAULT_LOCALE` | no | Server default UI language (`en` \| `ru`) |
| `NEXT_PUBLIC_DEFAULT_LOCALE` | no | Same value for the client bundle |
| `RESEND_API_KEY` | for mail | Resend API key |
| `EMAIL_FROM` | for mail | Verified From address |

Never commit `.env`. Prefer platform secret stores (systemd `EnvironmentFile`,
Docker secrets, hosting dashboard).

## 3. Database

### Option A — Docker Compose Postgres (same machine)

**Tip for new contributors:** Docker Desktop must be running before `db:up`.
On Windows/macOS, launch Docker Desktop and wait until the engine is idle/ready.
Error `Can't reach database server at localhost:5432` almost always means the
daemon was down or the container was never started.

```bash
npm run db:up
npm run db:generate
npm run db:deploy
```

Default URL (also in `.env.example`):

`postgresql://adaptive:adaptive@localhost:5432/adaptive?schema=public`

Change the Compose password before any internet-facing deploy.

### Option B — Managed / local Postgres (no Docker)

Install PostgreSQL 14+, create a database/user, set `DATABASE_URL`, then:

```bash
npm run db:use-postgres   # or edit DATABASE_URL yourself
npm run db:generate
npm run db:deploy
```

### Option C — SQLite for local tryouts only

```bash
npm run db:use-sqlite     # DATABASE_URL=file:./prisma/dev.db
npm run db:generate
npm run db:push
npm run db:seed
```

SQLite uses `prisma/schema.sqlite.prisma` and `db push` (no migrate history).
**Do not use SQLite in production** — production must be PostgreSQL.

### Apply migrations (Postgres)

```bash
npm install
npm run db:deploy
```

### Seed data (local / staging only)

```bash
npm run db:seed
```

**Do not seed demo accounts on a public production database.** Create a real
admin user through a controlled seed or SQL after first deploy.

## 4. Build and run

```bash
npm install
npm run build
npm start
```

Default listen port: **3000**. Bind behind a reverse proxy.

Example systemd unit (`/etc/systemd/system/a_daptive.service`):

```ini
[Unit]
Description=a_daptive learning platform
After=network.target

[Service]
Type=simple
WorkingDirectory=/opt/a_daptive
EnvironmentFile=/opt/a_daptive/.env
ExecStart=/usr/bin/npm start
Restart=on-failure
User=www-data
Group=www-data

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now a_daptive
```

## 5. Reverse proxy (HTTPS)

### Caddy example

```caddy
learn.example.org {
  reverse_proxy 127.0.0.1:3000
}
```

### Nginx snippet

```nginx
server {
  listen 443 ssl http2;
  server_name learn.example.org;

  # ssl_certificate ...;
  # ssl_certificate_key ...;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

Set `APP_URL` to the same `https://…` origin.

## 6. Email (Resend)

1. Create an API key at [resend.com](https://resend.com).
2. Verify your sending domain; set `EMAIL_FROM` to that domain.
3. Set `RESEND_API_KEY` and restart the app.

System emails today:

- Welcome message after student registration
- Optional invite email when a teacher generates an invite with `emailTo`

Without a key, development mode logs messages to the console; production sends
fail closed for mail (registration still succeeds).

## 7. First-login checklist

1. Open `APP_URL` — landing loads over HTTPS.
2. Log in as your admin (or create groups via Admin cabinet).
3. Methodologist: domains → items → tests → courses.
4. Teacher: assign a test/course, create invite, register a student.
5. Student: start an attempt; confirm the item player works.

## 8. Updates

```bash
cd /opt/a_daptive
git pull
npm install
npm run db:deploy
npm run build
sudo systemctl restart a_daptive
```

Always run migrations **before** or immediately with a rebuild that expects the
new schema. Take a Postgres backup first on production.

## 9. Platform notes

| Platform | Hint |
|----------|------|
| **VPS** (Ubuntu, Debian) | Follow steps above + systemd + Caddy/Nginx |
| **Docker** | Build a Node image that runs `npm run db:deploy && npm start`; mount/pass env; external Postgres recommended |
| **Railway / Render / Fly** | Set env vars in dashboard; use managed Postgres addon; start command `npm run db:deploy && npm start` |
| **Vercel** | Possible for the Next app; use external Postgres; set all env vars; run migrations in CI/release |

## 10. Troubleshooting

| Symptom | Check |
|---------|--------|
| App refuses to start in production | `AUTH_SECRET` length / missing `APP_URL` / `DATABASE_URL` |
| Login cookie missing | HTTPS + `Secure` cookies; `APP_URL` host matches browser |
| Migrations fail | Postgres reachable; user can create tables; SSL mode |
| Emails not arriving | Resend domain DNS; `EMAIL_FROM`; API key; spam folder |
| 403 on role pages | Active role in header; middleware role gates |

## See also

- [Architecture](ARCHITECTURE.md)
- [Security policy](../SECURITY.md)
- [Contributing](../CONTRIBUTING.md)
