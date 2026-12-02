import { NextResponse } from "next/server";
import { getSession, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  buildExchangeFile,
  domainPathMap,
  toExchangeItem,
} from "@/lib/items/exchange";
import { asTagList } from "@/lib/items/tags";

export async function GET(req: Request) {
  const session = await getSession();
  if (!requireRole(session, ["ADMIN", "METHODIST"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = new URL(req.url);
  const domainId = url.searchParams.get("domainId");
  const tag = url.searchParams.get("tag");
  const ids = url.searchParams.get("ids");
  const idList = ids
    ? ids.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  const domains = await prisma.domain.findMany({
    include: { _count: { select: { children: true } } },
  });
  const paths = domainPathMap(domains);

  const items = await prisma.item.findMany({
    where: {
      ...(domainId ? { domainId } : {}),
      ...(idList.length ? { id: { in: idList } } : {}),
    },
    orderBy: [{ domainId: "asc" }, { title: "asc" }],
  });

  const filtered = tag
    ? items.filter((it) => asTagList(it.tags).includes(tag))
    : items;

  const file = buildExchangeFile(
    filtered.map((it) => toExchangeItem(it, paths.get(it.domainId))),
  );

  const download = url.searchParams.get("download") === "1";
  if (download) {
    return new NextResponse(JSON.stringify(file, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="a_daptive-items.json"`,
      },
    });
  }

  return NextResponse.json(file);
}
