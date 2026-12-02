import { NextResponse } from "next/server";
import { getSession, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { nanoid } from "nanoid";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const test = await prisma.test.findUnique({
    where: { id },
    include: {
      items: { include: { item: { include: { domain: true } } } },
      courses: { include: { course: true } },
    },
  });
  if (!test) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(test);
}

export async function PATCH(req: Request, { params }: Params) {
  const session = await getSession();
  if (!requireRole(session, ["ADMIN", "METHODIST"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { id } = await params;
  const body = await req.json();
  const data: Record<string, unknown> = {};
  for (const key of [
    "title",
    "instruction",
    "algorithmId",
    "maxAttempts",
    "maxItemsPerAttempt",
    "showStudentMetrics",
    "demoEnabled",
  ]) {
    if (body[key] !== undefined) data[key] = body[key];
  }
  if (body.timeLimitSec !== undefined) {
    if (body.timeLimitSec === "" || body.timeLimitSec == null) {
      data.timeLimitSec = null;
    } else {
      const n = Number(body.timeLimitSec);
      data.timeLimitSec =
        Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
    }
  }
  if (body.algorithmConfig !== undefined) {
    data.algorithmConfig = JSON.stringify(body.algorithmConfig);
  }
  if (body.demoEnabled === true) {
    const cur = await prisma.test.findUnique({ where: { id } });
    if (!cur?.demoToken) data.demoToken = nanoid(12);
  }
  if (body.demoEnabled === false) {
    data.demoToken = null;
  }

  const test = await prisma.test.update({ where: { id }, data });
  return NextResponse.json(test);
}
