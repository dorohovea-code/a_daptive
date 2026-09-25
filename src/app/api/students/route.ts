import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const students = await prisma.student.findMany({
    where:
      session.role === "STUDENT" && session.studentId
        ? { id: session.studentId }
        : undefined,
    include: {
      group: true,
      abilities: { include: { subdomain: { include: { course: true } } } },
    },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(students);
}
