# Security Policy

## Supported versions

Security fixes are applied to the latest `main` branch. If you run a fork or an
older release, please rebase or cherry-pick the relevant patches.

## Reporting a vulnerability

Please **do not** open a public GitHub issue for security problems.

Instead:

1. Email the maintainers (or use GitHub’s private vulnerability advisory if
   enabled on the repository).
2. Include steps to reproduce, affected versions/commit, and impact.
3. Allow a reasonable time for a fix before any public disclosure.

We aim to acknowledge reports within a few business days.

## Hardening already in the app

- Session JWT in an httpOnly cookie (`Secure` in production)
- Passwords hashed with bcrypt
- Production requires a strong `AUTH_SECRET` and `APP_URL`
- Basic rate limits on login/register
- Security response headers (frame deny, nosniff, HSTS, etc.)
- Student self-registration only via group invite tokens
- Item player: correct answers stay server-side — `/next` returns only stem +
  public prompt (MCQ options shuffled); `/submit` grades and returns
  correct/incorrect (plus optional θ metrics), never the keyed answer

## Deployment reminders

- Never commit `.env` or real secrets
- Do not run `npm run db:seed` on a public production database
- Use HTTPS termination (reverse proxy or platform TLS)
- Keep PostgreSQL and Node.js updated
- Restrict database network access to the app only
