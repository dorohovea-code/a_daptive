import {
  gradeAnswer,
  parseAnswerSpec,
  toPublicPromptSpec,
} from "@/lib/answer";
import { getAlgorithm } from "@/lib/algorithms";
import { prisma } from "@/lib/db";

/** Network/clock slack when enforcing timers server-side (ms). */
const TIMER_GRACE_MS = 2500;

export async function getOrCreateAbility(studentId: string, domainId: string) {
  return prisma.studentAbility.upsert({
    where: { studentId_domainId: { studentId, domainId } },
    create: { studentId, domainId, theta: 0 },
    update: {},
  });
}

function attemptDeadlineAt(
  startedAt: Date,
  timeLimitSec: number | null | undefined,
): Date | null {
  if (timeLimitSec == null || timeLimitSec <= 0) return null;
  return new Date(startedAt.getTime() + timeLimitSec * 1000);
}

function itemDeadlineAt(
  startedAt: Date | null | undefined,
  timeLimitSec: number | null | undefined,
): Date | null {
  if (!startedAt || timeLimitSec == null || timeLimitSec <= 0) return null;
  return new Date(startedAt.getTime() + timeLimitSec * 1000);
}

function isPastDeadline(deadline: Date | null, now = Date.now()): boolean {
  if (!deadline) return false;
  return now > deadline.getTime() + TIMER_GRACE_MS;
}

async function completeAttempt(attemptId: string) {
  await prisma.attempt.update({
    where: { id: attemptId },
    data: {
      status: "COMPLETED",
      completedAt: new Date(),
      activeItemId: null,
      activeItemStartedAt: null,
    },
  });
}

export async function pickNextForAttempt(attemptId: string) {
  const attempt = await prisma.attempt.findUniqueOrThrow({
    where: { id: attemptId },
    include: {
      test: { include: { items: { include: { item: true } } } },
      responses: true,
    },
  });

  if (attempt.status !== "IN_PROGRESS") {
    return { done: true as const, reason: "not_in_progress" as const };
  }

  const testDeadline = attemptDeadlineAt(
    attempt.startedAt,
    attempt.test.timeLimitSec,
  );
  if (isPastDeadline(testDeadline)) {
    await completeAttempt(attemptId);
    return {
      done: true as const,
      reason: "time_limit" as const,
      attemptDeadlineAt: testDeadline?.toISOString() ?? null,
    };
  }

  const answered = new Set(attempt.responses.map((r) => r.itemId));
  if (answered.size >= attempt.test.maxItemsPerAttempt) {
    return {
      done: true as const,
      reason: "max_items" as const,
      attemptDeadlineAt: testDeadline?.toISOString() ?? null,
    };
  }

  const candidates = attempt.test.items
    .map((ti) => ti.item)
    .filter((it) => it.active && !answered.has(it.id));

  if (candidates.length === 0) {
    return {
      done: true as const,
      reason: "no_items" as const,
      attemptDeadlineAt: testDeadline?.toISOString() ?? null,
    };
  }

  const algo = getAlgorithm(attempt.test.algorithmId);
  let config: Record<string, unknown> = {};
  try {
    config = JSON.parse(attempt.test.algorithmConfig || "{}");
  } catch {
    config = {};
  }

  let theta = 0;
  if (attempt.studentId && !attempt.isDemo) {
    const domainIds = [...new Set(candidates.map((c) => c.domainId))];
    const abilities = await prisma.studentAbility.findMany({
      where: { studentId: attempt.studentId, domainId: { in: domainIds } },
    });
    if (abilities.length) {
      theta = abilities.reduce((s, a) => s + a.theta, 0) / abilities.length;
    }
  }

  // Keep the same active item on refresh so the item timer does not reset.
  let picked =
    attempt.activeItemId && !answered.has(attempt.activeItemId)
      ? candidates.find((c) => c.id === attempt.activeItemId)
      : undefined;

  if (!picked) {
    picked = algo.pickNext(theta, candidates) ?? undefined;
  }
  if (!picked) {
    return {
      done: true as const,
      reason: "no_items" as const,
      attemptDeadlineAt: testDeadline?.toISOString() ?? null,
    };
  }

  const startedAt =
    attempt.activeItemId === picked.id && attempt.activeItemStartedAt
      ? attempt.activeItemStartedAt
      : new Date();

  if (
    attempt.activeItemId !== picked.id ||
    !attempt.activeItemStartedAt
  ) {
    await prisma.attempt.update({
      where: { id: attemptId },
      data: {
        activeItemId: picked.id,
        activeItemStartedAt: startedAt,
      },
    });
  }

  let itemTheta = theta;
  if (attempt.studentId && !attempt.isDemo) {
    const ab = await getOrCreateAbility(attempt.studentId, picked.domainId);
    itemTheta = ab.theta;
  }

  const pCorrect = algo.predict({
    theta: itemTheta,
    difficulty: picked.difficulty,
    config,
  });

  const spec = parseAnswerSpec(picked.answerSpec);
  const metricsMode = attempt.test.showStudentMetrics;
  const exposeFull = attempt.isDemo || metricsMode === "FULL";
  const itemDeadline = itemDeadlineAt(startedAt, picked.timeLimitSec);

  return {
    done: false as const,
    item: {
      id: picked.id,
      title: picked.title,
      stem: picked.stem,
      ...(picked.timeLimitSec != null
        ? { timeLimitSec: picked.timeLimitSec }
        : {}),
      ...(exposeFull ? { difficulty: picked.difficulty } : {}),
    },
    promptSpec: toPublicPromptSpec(spec),
    ...(exposeFull ? { theta: itemTheta, pCorrect } : {}),
    answeredCount: answered.size,
    maxItems: attempt.test.maxItemsPerAttempt,
    itemDeadlineAt: itemDeadline?.toISOString() ?? null,
    attemptDeadlineAt: testDeadline?.toISOString() ?? null,
    serverNow: new Date().toISOString(),
  };
}

export async function submitAttemptAnswer(input: {
  attemptId: string;
  itemId: string;
  answer: string;
  timedOut?: boolean;
}) {
  const attempt = await prisma.attempt.findUniqueOrThrow({
    where: { id: input.attemptId },
    include: { test: true },
  });

  if (attempt.status !== "IN_PROGRESS") {
    throw new Error("Attempt is not in progress");
  }

  const testDeadline = attemptDeadlineAt(
    attempt.startedAt,
    attempt.test.timeLimitSec,
  );
  if (isPastDeadline(testDeadline)) {
    await completeAttempt(attempt.id);
    throw new Error("Attempt time limit reached");
  }

  const already = await prisma.attemptResponse.findFirst({
    where: { attemptId: attempt.id, itemId: input.itemId },
  });
  if (already) throw new Error("Item already answered in this attempt");

  const link = await prisma.testItem.findUnique({
    where: {
      testId_itemId: { testId: attempt.testId, itemId: input.itemId },
    },
    include: { item: true },
  });
  if (!link) throw new Error("Item not in this test");

  const item = link.item;
  const itemStart =
    attempt.activeItemId === item.id ? attempt.activeItemStartedAt : null;
  const itemDeadline = itemDeadlineAt(itemStart, item.timeLimitSec);
  const timedOut =
    Boolean(input.timedOut) || isPastDeadline(itemDeadline);

  const spec = parseAnswerSpec(item.answerSpec);
  // Timed-out answers never count as correct (even if filled in late).
  const correct = timedOut ? false : gradeAnswer(spec, input.answer);

  const algo = getAlgorithm(attempt.test.algorithmId);
  let config: Record<string, unknown> = {};
  try {
    config = JSON.parse(attempt.test.algorithmConfig || "{}");
  } catch {
    config = {};
  }

  let theta = 0;
  if (attempt.studentId && !attempt.isDemo) {
    const ab = await getOrCreateAbility(attempt.studentId, item.domainId);
    theta = ab.theta;
  }

  const update = algo.update(correct, {
    theta,
    difficulty: item.difficulty,
    config,
  });

  const persistLive = !attempt.isDemo && !!attempt.studentId;

  await prisma.$transaction(async (tx) => {
    await tx.attemptResponse.create({
      data: {
        attemptId: attempt.id,
        itemId: item.id,
        correct,
        answer: timedOut ? input.answer || "[timed out]" : input.answer,
        thetaBefore: theta,
        thetaAfter: persistLive ? update.thetaAfter : theta,
        difficultyBefore: item.difficulty,
        difficultyAfter: persistLive
          ? update.difficultyAfter
          : item.difficulty,
        pCorrect: update.pCorrect,
      },
    });

    if (persistLive && attempt.studentId) {
      await tx.studentAbility.upsert({
        where: {
          studentId_domainId: {
            studentId: attempt.studentId,
            domainId: item.domainId,
          },
        },
        create: {
          studentId: attempt.studentId,
          domainId: item.domainId,
          theta: update.thetaAfter,
        },
        update: { theta: update.thetaAfter },
      });
      await tx.item.update({
        where: { id: item.id },
        data: { difficulty: update.difficultyAfter },
      });
    }

    const count = await tx.attemptResponse.count({
      where: { attemptId: attempt.id },
    });
    const hitItemCap = count >= attempt.test.maxItemsPerAttempt;
    const hitTestTime = isPastDeadline(testDeadline);

    await tx.attempt.update({
      where: { id: attempt.id },
      data: {
        activeItemId: null,
        activeItemStartedAt: null,
        ...(hitItemCap || hitTestTime
          ? { status: "COMPLETED", completedAt: new Date() }
          : {}),
      },
    });
  });

  const metricsMode = attempt.test.showStudentMetrics;
  const exposeFull = attempt.isDemo || metricsMode === "FULL";
  const exposeBrief = exposeFull || metricsMode === "BRIEF";
  const thetaAfter = persistLive ? update.thetaAfter : theta;
  const difficultyAfter = persistLive
    ? update.difficultyAfter
    : item.difficulty;

  return {
    correct,
    timedOut,
    metricsMode,
    isDemo: attempt.isDemo,
    ...(exposeBrief ? { thetaAfter } : {}),
    ...(exposeFull
      ? { pCorrect: update.pCorrect, difficultyAfter }
      : {}),
  };
}
