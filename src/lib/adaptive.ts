import {
  gradeAnswer,
  parseAnswerSpec,
  type AnswerSpec,
} from "@/lib/answer";
import { prisma } from "@/lib/db";
import {
  raschProbability,
  selectBestItem,
  updateEloRasch,
} from "@/lib/elo-rasch";

export async function getOrCreateAbility(
  studentId: string,
  subdomainId: string,
) {
  return prisma.studentAbility.upsert({
    where: {
      studentId_subdomainId: { studentId, subdomainId },
    },
    create: { studentId, subdomainId, theta: 0 },
    update: {},
  });
}

export async function pickNextItem(
  studentId: string,
  subdomainId: string,
  excludeItemIds: string[] = [],
) {
  const ability = await getOrCreateAbility(studentId, subdomainId);
  const items = await prisma.item.findMany({
    where: {
      subdomainId,
      active: true,
      id: excludeItemIds.length ? { notIn: excludeItemIds } : undefined,
    },
  });
  const picked = selectBestItem(ability.theta, items);
  if (!picked) return null;
  return {
    item: picked,
    theta: ability.theta,
    pCorrect: raschProbability(ability.theta, picked.difficulty),
  };
}

export async function submitResponse(input: {
  studentId: string;
  itemId: string;
  answer: string;
}) {
  const item = await prisma.item.findUniqueOrThrow({
    where: { id: input.itemId },
    include: { subdomain: true },
  });
  const ability = await getOrCreateAbility(
    input.studentId,
    item.subdomainId,
  );

  let spec: AnswerSpec;
  try {
    spec = parseAnswerSpec(item.answerSpec);
  } catch {
    throw new Error("Invalid answerSpec on item");
  }

  const correct = gradeAnswer(spec, input.answer);
  const update = updateEloRasch(correct, {
    theta: ability.theta,
    difficulty: item.difficulty,
  });

  const [response] = await prisma.$transaction([
    prisma.response.create({
      data: {
        studentId: input.studentId,
        itemId: item.id,
        correct,
        answer: input.answer,
        thetaBefore: ability.theta,
        thetaAfter: update.thetaAfter,
        difficultyBefore: item.difficulty,
        difficultyAfter: update.difficultyAfter,
        pCorrect: update.pCorrect,
      },
    }),
    prisma.studentAbility.update({
      where: { id: ability.id },
      data: { theta: update.thetaAfter },
    }),
    prisma.item.update({
      where: { id: item.id },
      data: { difficulty: update.difficultyAfter },
    }),
  ]);

  return {
    response,
    correct,
    thetaAfter: update.thetaAfter,
    difficultyAfter: update.difficultyAfter,
    pCorrect: update.pCorrect,
  };
}
