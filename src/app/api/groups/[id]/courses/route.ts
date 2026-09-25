import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Params) {
  const { id } = await params;
  const body = await req.json();
  const courseIds: string[] = body.courseIds ?? [];

  await prisma.$transaction([
    prisma.groupCourse.deleteMany({ where: { groupId: id } }),
    prisma.groupCourse.createMany({
      data: courseIds.map((courseId) => ({ groupId: id, courseId })),
    }),
  ]);

  const group = await prisma.studentGroup.findUniqueOrThrow({
    where: { id },
    include: {
      courses: { include: { course: true } },
      students: true,
    },
  });
  return NextResponse.json(group);
}
