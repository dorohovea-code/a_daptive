import { z } from "zod";
import { prisma } from "@/lib/db";
import { answerSpecSchema } from "@/lib/answer";
import { asTagList, tagsToJson } from "@/lib/items/tags";

export const ITEM_EXCHANGE_FORMAT = "a_daptive.items" as const;
export const ITEM_EXCHANGE_VERSION = 1 as const;

/** One portable item — texts + optional characteristics */
export const exchangeItemSchema = z.object({
  /** Stable id for re-import upserts */
  key: z.string().trim().min(1).max(120).optional(),
  title: z.string().trim().min(1).max(300),
  stem: z.string().min(1),
  answer: answerSpecSchema,
  explanation: z.string().optional().default(""),
  /** Leaf domain path by slugs, e.g. "algebra/linear" */
  domainPath: z.string().trim().min(1).optional(),
  /** Or resolve by Domain.slug when unique among leaves */
  domainSlug: z.string().trim().min(1).optional(),
  difficulty: z.number().optional(),
  timeLimitSec: z.number().int().positive().max(24 * 60 * 60).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(64)).max(40).optional().default([]),
  active: z.boolean().optional().default(true),
});

export const exchangeFileSchema = z.object({
  format: z.literal(ITEM_EXCHANGE_FORMAT),
  version: z.literal(ITEM_EXCHANGE_VERSION),
  exportedAt: z.string().datetime().optional(),
  items: z.array(exchangeItemSchema).min(1),
});

export type ExchangeItem = z.infer<typeof exchangeItemSchema>;
export type ExchangeFile = z.infer<typeof exchangeFileSchema>;

type DomainRow = {
  id: string;
  slug: string;
  parentId: string | null;
  _count: { children: number };
};

export function domainPathMap(domains: DomainRow[]): Map<string, string> {
  const byId = new Map(domains.map((d) => [d.id, d]));
  const paths = new Map<string, string>();
  for (const d of domains) {
    const parts: string[] = [];
    let cur: DomainRow | undefined = d;
    const guard = new Set<string>();
    while (cur) {
      if (guard.has(cur.id)) break;
      guard.add(cur.id);
      parts.unshift(cur.slug);
      cur = cur.parentId ? byId.get(cur.parentId) : undefined;
    }
    paths.set(d.id, parts.join("/"));
  }
  return paths;
}

export function resolveDomainId(
  domains: DomainRow[],
  item: ExchangeItem,
  fallbackDomainId?: string | null,
): string | null {
  const pathById = domainPathMap(domains);
  const leaves = domains.filter((d) => d._count.children === 0);

  if (item.domainPath) {
    const normalized = item.domainPath.replace(/^\/+|\/+$/g, "");
    for (const d of leaves) {
      if (pathById.get(d.id) === normalized) return d.id;
    }
  }

  if (item.domainSlug) {
    const matches = leaves.filter((d) => d.slug === item.domainSlug);
    if (matches.length === 1) return matches[0].id;
  }

  return fallbackDomainId ?? null;
}

type DbItem = {
  id: string;
  key: string | null;
  title: string;
  stem: string;
  answerSpec: string;
  explanation: string;
  difficulty: number;
  timeLimitSec: number | null;
  tags: unknown;
  active: boolean;
  domainId: string;
};

export function toExchangeItem(
  item: DbItem,
  domainPath?: string,
): ExchangeItem {
  return exchangeItemSchema.parse({
    key: item.key ?? undefined,
    title: item.title,
    stem: item.stem,
    answer: JSON.parse(item.answerSpec),
    explanation: item.explanation || "",
    domainPath: domainPath || undefined,
    difficulty: item.difficulty,
    timeLimitSec: item.timeLimitSec,
    tags: asTagList(item.tags),
    active: item.active,
  });
}

export function buildExchangeFile(items: ExchangeItem[]): ExchangeFile {
  return {
    format: ITEM_EXCHANGE_FORMAT,
    version: ITEM_EXCHANGE_VERSION,
    exportedAt: new Date().toISOString(),
    items,
  };
}

export function parseExchangeFile(raw: unknown): ExchangeFile {
  return exchangeFileSchema.parse(raw);
}

export type ImportResult = {
  created: number;
  updated: number;
  skipped: number;
  errors: { index: number; key?: string; title: string; error: string }[];
};

export async function importExchangeItems(input: {
  file: ExchangeFile;
  userId: string;
  defaultDomainId?: string | null;
  upsertByKey?: boolean;
}): Promise<ImportResult> {
  const domains = await prisma.domain.findMany({
    include: { _count: { select: { children: true } } },
  });
  const upsert = input.upsertByKey !== false;
  const result: ImportResult = {
    created: 0,
    updated: 0,
    skipped: 0,
    errors: [],
  };

  for (let index = 0; index < input.file.items.length; index++) {
    const row = input.file.items[index];
    try {
      const domainId = resolveDomainId(
        domains,
        row,
        input.defaultDomainId,
      );
      if (!domainId) {
        throw new Error(
          "Could not resolve leaf domain (set domainPath/domainSlug or defaultDomainId)",
        );
      }
      const leaf = domains.find((d) => d.id === domainId);
      if (!leaf || leaf._count.children > 0) {
        throw new Error("Target domain is not a leaf");
      }

      const data = {
        domainId,
        title: row.title,
        stem: row.stem,
        answerSpec: JSON.stringify(row.answer),
        explanation: row.explanation ?? "",
        difficulty: row.difficulty ?? 0,
        timeLimitSec: row.timeLimitSec ?? null,
        tags: tagsToJson(row.tags ?? []),
        active: row.active ?? true,
        key: row.key ?? null,
        createdById: input.userId,
      };

      if (upsert && row.key) {
        const existing = await prisma.item.findUnique({
          where: { key: row.key },
        });
        if (existing) {
          await prisma.item.update({
            where: { id: existing.id },
            data: {
              domainId: data.domainId,
              title: data.title,
              stem: data.stem,
              answerSpec: data.answerSpec,
              explanation: data.explanation,
              difficulty: data.difficulty,
              timeLimitSec: data.timeLimitSec,
              tags: data.tags,
              active: data.active,
            },
          });
          result.updated += 1;
          continue;
        }
      }

      await prisma.item.create({ data });
      result.created += 1;
    } catch (err) {
      result.errors.push({
        index,
        key: row.key,
        title: row.title,
        error: err instanceof Error ? err.message : "Import failed",
      });
      result.skipped += 1;
    }
  }

  return result;
}
