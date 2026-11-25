import { gradeAnswer, parseAnswerSpec } from "@/lib/answer";
import { getAlgorithm } from "@/lib/algorithms";
import { prisma } from "@/lib/db";

export async function getOrCreateAbility(studentId: string, domainId: string) {
  return prisma.studentAbility.upsert({
    where: { studentId_domainId: { studentId, domainId } },
    create: { studentId, domainId, theta: 0 },
    update: {},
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
    return { done: true as const, reason: "not_in_progress" };
  }

  const answered = new Set(attempt.responses.map((r) => r.itemId));
  if (answered.size >= attempt.test.maxItemsPerAttempt) {
    return { done: true as const, reason: "max_items" };
  }

  const candidates = attempt.test.items
    .map((ti) => ti.item)
    .filter((it) => it.active && !answered.has(it.id));

  if (candidates.length === 0) {
    return { done: true as const, reason: "no_items" };
  }

  // Ability: use first candidate's domain (tests may span domains — pick per item domain)
  // For selection we use mean theta across candidate domains for the student, or 0 for demo.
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
      theta =
        abilities.reduce((s, a) => s + a.theta, 0) / abilities.length;
    }
  }

  const picked = algo.pickNext(theta, candidates);
  if (!picked) return { done: true as const, reason: "no_items" };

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

  const { answerSpec: raw, ...safe } = picked;
  const spec = JSON.parse(raw) as { type: string; options?: string[] };
  const promptSpec =
    spec.type === "mcq"
      ? { type: "mcq" as const, options: spec.options ?? [] }
      : { type: spec.type as "numeric" | "short" };

  return {
    done: false as const,
    item: safe,
    promptSpec,
    theta: itemTheta,
    pCorrect,
    answeredCount: answered.size,
    maxItems: attempt.test.maxItemsPerAttempt,
  };
}

export async function submitAttemptAnswer(input: {
  attemptId: string;
  itemId: string;
  answer: string;
}) {
  const attempt = await prisma.attempt.findUniqueOrThrow({
    where: { id: input.attemptId },
    include: { test: true },
  });

  if (attempt.status !== "IN_PROGRESS") {
    throw new Error("Attempt is not in progress");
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
  const spec = parseAnswerSpec(item.answerSpec);
  const correct = gradeAnswer(spec, input.answer);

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

  const response = await prisma.$transaction(async (tx) => {
    const resp = await tx.attemptResponse.create({
      data: {
        attemptId: attempt.id,
        itemId: item.id,
        correct,
        answer: input.answer,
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
    if (count >= attempt.test.maxItemsPerAttempt) {
      await tx.attempt.update({
        where: { id: attempt.id },
        data: { status: "COMPLETED", completedAt: new Date() },
      });
    }

    return resp;
  });

  return {
    correct,
    pCorrect: update.pCorrect,
    thetaAfter: persistLive ? update.thetaAfter : theta,
    difficultyAfter: persistLive ? update.difficultyAfter : item.difficulty,
    metricsMode: attempt.test.showStudentMetrics,
    isDemo: attempt.isDemo,
  };
}
