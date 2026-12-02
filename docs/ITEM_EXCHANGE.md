# Item import / export (`a_daptive.items`)

Portable JSON pack for the item bank. Designed so authors can edit packs in a
text editor, version them in git, and move content between installations.

## File shape

```json
{
  "format": "a_daptive.items",
  "version": 1,
  "exportedAt": "2026-03-26T12:00:00.000Z",
  "items": [ /* … */ ]
}
```

- In-app guide (examples + live previews): [`/authors/items`](../src/app/authors/items/page.tsx)
- Sample file: [`examples/items.sample.json`](../examples/items.sample.json)

## Item fields

| Field | Required | Description |
|-------|----------|-------------|
| `title` | yes | Short display title |
| `stem` | yes | Main prompt (Markdown + **LaTeX-like** math `$...$` / `$$...$$`, plus optional `:::graph` blocks) |
| `answer` | yes | Answer spec object (see below) |
| `key` | no | Stable unique key; enables upsert on re-import |
| `explanation` | no | Solution / notes (not the student stem) |
| `domainPath` | no* | Leaf domain by slug path, e.g. `algebra/linear` |
| `domainSlug` | no* | Leaf domain slug if unique among leaves |
| `difficulty` | no | Rasch difficulty (default `0`) |
| `timeLimitSec` | no | Per-item time limit in seconds (player enforces; overall attempt limits are set on the Test) |
| `tags` | no | String labels, e.g. `["warmup","exam"]` |
| `active` | no | Default `true` |

\* If neither domain field resolves, import uses the UI/API **default leaf domain**.

## Writing stems (authors)

Use everyday language for authors and guides: **LaTeX-like syntax** (not the
library name). Inline math: `$x^2$`. Display math: `$$\\int_0^1 x\\,dx$$`.
Optional graphs use fenced `:::graph` blocks. Rendering in the app is handled
automatically.

## Answer types

Same as in-app `answerSpec`:

```json
{ "type": "numeric", "answer": 2, "tolerance": 0 }
```

```json
{
  "type": "mcq",
  "options": ["1", "13", "25"],
  "answer": "1"
}
```

```json
{ "type": "short", "answer": "3x^2", "ignoreCase": true }
```

## API

| Method | Path | Role | Notes |
|--------|------|------|--------|
| `GET` | `/api/items/export` | Methodologist / Admin | Query: `domainId`, `tag`, `ids`, `download=1` |
| `POST` | `/api/items/import` | Methodologist / Admin | Body: `{ file, defaultDomainId?, upsertByKey? }` |

UI: **Content → Import / export** (`/methodist/items/exchange`).

## Upsert behaviour

- With `upsertByKey: true` (default) and a `key` that already exists → **update**
- Without `key`, or key unknown → **create**
- Per-item failures are collected; other items still import

## CLI-ish flow

```bash
# export (while logged in via browser cookie / session tooling)
curl -b cookies.txt "https://APP/api/items/export?download=1" -o bank.json

# import
curl -b cookies.txt -H "Content-Type: application/json" \
  -d @- https://APP/api/items/import <<'EOF'
{ "defaultDomainId": "…", "upsertByKey": true, "file": { …pack… } }
EOF
```

Or use the Methodist cabinet editor / file picker.
