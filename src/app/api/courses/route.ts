import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const courses = await prisma.course.findMany({
    include: {
      subdomains: { include: { _count: { select: { items: true } } } },
      groups: { include: { group: true } },
    },
    orderBy: { title: "asc" },
  });
  return NextResponse.json(courses);
}

export async function POST(req: Request) {
  const body = await req.json();
  const course = await prisma.course.create({
    data: {
      slug: body.slug,
      title: body.title,
      description: body.description ?? "",
      subdomains: body.subdomains?.length
        ? {
            create: body.subdomains.map(
              (s: { slug: string; title: string }) => ({
                slug: s.slug,
                title: s.title,
              }),
            ),
          }
        : undefined,
    },
    include: { subdomains: true },
  });
  return NextResponse.json(course, { status: 201 });
}
