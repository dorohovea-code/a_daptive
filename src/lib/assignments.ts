import { prisma } from "@/lib/db";
import { groupAncestorIds } from "@/lib/groups";

export type AccessibleTest = {
  testId: string;
  title: string;
  sources: string[];
  assignmentIds: string[];
  opensAt: Date | null;
  closesAt: Date | null;
  maxAttempts: number;
};

/** Union of tests available to a student via assignments on their group ancestors. */
export async function getAccessibleTestsForStudent(
  studentId: string,
): Promise<AccessibleTest[]> {
  const student = await prisma.student.findUniqueOrThrow({
    where: { id: studentId },
  });
  const groupIds = await groupAncestorIds(student.groupId);
  const now = new Date();

  const assignments = await prisma.assignment.findMany({
    where: { groupId: { in: groupIds } },
    include: {
      test: true,
      course: { include: { tests: { include: { test: true } } } },
    },
  });

  const map = new Map<string, AccessibleTest>();

  for (const a of assignments) {
    if (a.opensAt && a.opensAt > now) continue;
    if (a.closesAt && a.closesAt < now) continue;

    const push = (test: { id: string; title: string; maxAttempts: number }, source: string) => {
      const maxAttempts = a.maxAttemptsOverride ?? test.maxAttempts;
      const existing = map.get(test.id);
      if (existing) {
        if (!existing.sources.includes(source)) existing.sources.push(source);
        if (!existing.assignmentIds.includes(a.id)) {
          existing.assignmentIds.push(a.id);
        }
        existing.maxAttempts = Math.max(existing.maxAttempts, maxAttempts);
      } else {
        map.set(test.id, {
          testId: test.id,
          title: test.title,
          sources: [source],
          assignmentIds: [a.id],
          opensAt: a.opensAt,
          closesAt: a.closesAt,
          maxAttempts,
        });
      }
    };

    if (a.testId && a.test) {
      push(a.test, "direct");
    }
    if (a.courseId && a.course) {
      for (const ct of a.course.tests) {
        push(ct.test, `course:${a.course.title}`);
      }
    }
  }

  return [...map.values()].sort((x, y) => x.title.localeCompare(y.title));
}
