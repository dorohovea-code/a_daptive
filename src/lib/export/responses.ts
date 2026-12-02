import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

export type ResponseLogFilters = {
  testId?: string;
  groupId?: string;
  domainId?: string;
  from?: Date;
  to?: Date;
  includeDemo?: boolean;
  /** When set, only attempts tied to these groups (teacher scope). */
  accessibleGroupIds?: string[];
  /** Soft cap to keep downloads bounded. */
  limit?: number;
};

export type ResponseLogRow = {
  responseId: string;
  createdAt: string;
  attemptId: string;
  attemptStatus: string;
  isDemo: boolean;
  attemptStartedAt: string;
  attemptCompletedAt: string | null;
  studentId: string | null;
  studentName: string | null;
  studentEmail: string | null;
  groupId: string | null;
  groupName: string | null;
  assignmentId: string | null;
  testId: string;
  testTitle: string;
  algorithmId: string;
  itemId: string;
  itemKey: string | null;
  itemTitle: string;
  domainId: string;
  domainTitle: string;
  correct: boolean;
  answer: string;
  thetaBefore: number;
  thetaAfter: number;
  difficultyBefore: number;
  difficultyAfter: number;
  pCorrect: number;
};

export const RESPONSE_LOG_COLUMNS: (keyof ResponseLogRow)[] = [
  "responseId",
  "createdAt",
  "attemptId",
  "attemptStatus",
  "isDemo",
  "attemptStartedAt",
  "attemptCompletedAt",
  "studentId",
  "studentName",
  "studentEmail",
  "groupId",
  "groupName",
  "assignmentId",
  "testId",
  "testTitle",
  "algorithmId",
  "itemId",
  "itemKey",
  "itemTitle",
  "domainId",
  "domainTitle",
  "correct",
  "answer",
  "thetaBefore",
  "thetaAfter",
  "difficultyBefore",
  "difficultyAfter",
  "pCorrect",
];

const DEFAULT_LIMIT = 50_000;

function attemptScopeWhere(
  filters: ResponseLogFilters,
): Prisma.AttemptWhereInput {
  const and: Prisma.AttemptWhereInput[] = [];

  if (!filters.includeDemo) {
    and.push({ isDemo: false });
  }
  if (filters.testId) {
    and.push({ testId: filters.testId });
  }

  const groupClause = (groupIds: string | string[]): Prisma.AttemptWhereInput => {
    const ids = Array.isArray(groupIds) ? groupIds : [groupIds];
    return {
      OR: [
        { student: { groupId: { in: ids } } },
        { assignment: { groupId: { in: ids } } },
      ],
    };
  };

  if (filters.accessibleGroupIds) {
    if (filters.accessibleGroupIds.length === 0) {
      and.push({ id: "__none__" });
    } else if (filters.groupId) {
      and.push(groupClause(filters.groupId));
    } else {
      and.push(groupClause(filters.accessibleGroupIds));
    }
  } else if (filters.groupId) {
    and.push(groupClause(filters.groupId));
  }

  return and.length ? { AND: and } : {};
}

export async function queryResponseLog(
  filters: ResponseLogFilters,
): Promise<{ rows: ResponseLogRow[]; truncated: boolean }> {
  const limit = filters.limit ?? DEFAULT_LIMIT;
  const createdAt: Prisma.DateTimeFilter = {};
  if (filters.from) createdAt.gte = filters.from;
  if (filters.to) createdAt.lte = filters.to;

  const responses = await prisma.attemptResponse.findMany({
    where: {
      ...(Object.keys(createdAt).length ? { createdAt } : {}),
      ...(filters.domainId ? { item: { domainId: filters.domainId } } : {}),
      attempt: attemptScopeWhere(filters),
    },
    orderBy: { createdAt: "asc" },
    take: limit + 1,
    include: {
      item: {
        select: {
          id: true,
          key: true,
          title: true,
          domainId: true,
          domain: { select: { title: true } },
        },
      },
      attempt: {
        select: {
          id: true,
          status: true,
          isDemo: true,
          startedAt: true,
          completedAt: true,
          assignmentId: true,
          testId: true,
          test: { select: { title: true, algorithmId: true } },
          student: {
            select: {
              id: true,
              name: true,
              email: true,
              groupId: true,
              group: { select: { name: true } },
            },
          },
          assignment: {
            select: {
              groupId: true,
              group: { select: { name: true } },
            },
          },
        },
      },
    },
  });

  const truncated = responses.length > limit;
  const slice = truncated ? responses.slice(0, limit) : responses;

  const rows: ResponseLogRow[] = slice.map((r) => {
    const student = r.attempt.student;
    const assignmentGroup = r.attempt.assignment?.group;
    const groupId = student?.groupId ?? r.attempt.assignment?.groupId ?? null;
    const groupName =
      student?.group.name ?? assignmentGroup?.name ?? null;

    return {
      responseId: r.id,
      createdAt: r.createdAt.toISOString(),
      attemptId: r.attempt.id,
      attemptStatus: r.attempt.status,
      isDemo: r.attempt.isDemo,
      attemptStartedAt: r.attempt.startedAt.toISOString(),
      attemptCompletedAt: r.attempt.completedAt?.toISOString() ?? null,
      studentId: student?.id ?? null,
      studentName: student?.name ?? null,
      studentEmail: student?.email ?? null,
      groupId,
      groupName,
      assignmentId: r.attempt.assignmentId,
      testId: r.attempt.testId,
      testTitle: r.attempt.test.title,
      algorithmId: r.attempt.test.algorithmId,
      itemId: r.item.id,
      itemKey: r.item.key,
      itemTitle: r.item.title,
      domainId: r.item.domainId,
      domainTitle: r.item.domain.title,
      correct: r.correct,
      answer: r.answer,
      thetaBefore: r.thetaBefore,
      thetaAfter: r.thetaAfter,
      difficultyBefore: r.difficultyBefore,
      difficultyAfter: r.difficultyAfter,
      pCorrect: r.pCorrect,
    };
  });

  return { rows, truncated };
}

function csvEscape(value: unknown): string {
  if (value === null || value === undefined) return "";
  const s =
    typeof value === "boolean"
      ? value
        ? "true"
        : "false"
      : typeof value === "number"
        ? String(value)
        : String(value);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function responseLogToCsv(rows: ResponseLogRow[]): string {
  const header = RESPONSE_LOG_COLUMNS.join(",");
  const lines = rows.map((row) =>
    RESPONSE_LOG_COLUMNS.map((col) => csvEscape(row[col])).join(","),
  );
  return [header, ...lines].join("\r\n") + "\r\n";
}

export function parseExportDate(
  value: string | null,
  endOfDay: boolean,
): Date | undefined {
  if (!value) return undefined;
  // Accept YYYY-MM-DD or full ISO
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const iso = endOfDay
      ? `${value}T23:59:59.999Z`
      : `${value}T00:00:00.000Z`;
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? undefined : d;
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
}
