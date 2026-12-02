#!/usr/bin/env node
/**
 * Pick Prisma schema from DATABASE_URL:
 *   file:…  → prisma/schema.sqlite.prisma
 *   else    → prisma/schema.prisma (PostgreSQL)
 *
 * Usage:
 *   node scripts/db-provider.mjs print
 *   node scripts/db-provider.mjs generate
 *   node scripts/db-provider.mjs push
 *   node scripts/db-provider.mjs migrate
 *   node scripts/db-provider.mjs use-sqlite
 *   node scripts/db-provider.mjs use-postgres
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(root, ".env");

function readEnvFile() {
  if (!fs.existsSync(envPath)) return {};
  const out = {};
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    out[m[1]] = v;
  }
  return out;
}

function writeEnvKey(key, value) {
  const quoted = `"${value}"`;
  let text = fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf8") : "";
  const re = new RegExp(`^\\s*${key}\\s*=.*$`, "m");
  if (re.test(text)) {
    text = text.replace(re, `${key}=${quoted}`);
  } else {
    text = `${text.trimEnd()}\n\n${key}=${quoted}\n`;
  }
  fs.writeFileSync(envPath, text);
}

const fileEnv = readEnvFile();
const databaseUrl =
  process.env.DATABASE_URL?.trim() || fileEnv.DATABASE_URL || "";
const isSqlite =
  databaseUrl.startsWith("file:") ||
  databaseUrl.includes("mode=memory") ||
  process.env.A_DAPTIVE_DB === "sqlite";

const schema = isSqlite
  ? path.join(root, "prisma", "schema.sqlite.prisma")
  : path.join(root, "prisma", "schema.prisma");

const cmd = process.argv[2] || "print";

function runPrisma(args) {
  const result = spawnSync("npx", ["prisma", ...args, "--schema", schema], {
    cwd: root,
    stdio: "inherit",
    shell: true,
    env: { ...process.env, DATABASE_URL: databaseUrl || process.env.DATABASE_URL },
  });
  process.exit(result.status ?? 1);
}

if (cmd === "print") {
  console.log(
    JSON.stringify(
      {
        provider: isSqlite ? "sqlite" : "postgresql",
        schema: path.relative(root, schema),
        databaseUrl: databaseUrl
          ? databaseUrl.startsWith("file:")
            ? databaseUrl
            : "postgresql://…"
          : "(missing)",
      },
      null,
      2,
    ),
  );
  process.exit(0);
}

if (cmd === "use-sqlite") {
  writeEnvKey("DATABASE_URL", "file:./prisma/dev.db");
  console.log("Set DATABASE_URL=file:./prisma/dev.db");
  console.log("Next: npm run db:generate && npm run db:push && npm run db:seed");
  process.exit(0);
}

if (cmd === "use-postgres") {
  writeEnvKey(
    "DATABASE_URL",
    "postgresql://adaptive:adaptive@localhost:5432/adaptive?schema=public",
  );
  console.log("Set DATABASE_URL to local Docker Postgres default");
  console.log("Next: npm run db:up && npm run db:generate && npm run db:deploy && npm run db:seed");
  process.exit(0);
}

if (cmd === "generate") {
  runPrisma(["generate"]);
}

if (cmd === "push") {
  if (!isSqlite) {
    console.error("db:push is for SQLite local mode. For Postgres use npm run db:deploy");
    process.exit(1);
  }
  runPrisma(["db", "push"]);
}

if (cmd === "migrate") {
  if (isSqlite) {
    console.error("migrate deploy is for Postgres. For SQLite use npm run db:push");
    process.exit(1);
  }
  runPrisma(["migrate", "deploy"]);
}

console.error(`Unknown command: ${cmd}`);
process.exit(1);
