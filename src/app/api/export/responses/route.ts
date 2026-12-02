import { NextResponse } from "next/server";
import { getSession, requireRole } from "@/lib/auth";
import { teacherAccessibleGroupIds } from "@/lib/groups";
import {
  parseExportDate,
  queryResponseLog,
  responseLogToCsv,
  type ResponseLogFilters,
} from "@/lib/export/responses";

export async function GET(req: Request) {
  const session = await getSession();
  if (!requireRole(session, ["ADMIN", "METHODIST", "TEACHER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = new URL(req.url);
  const format = (url.searchParams.get("format") ?? "csv").toLowerCase();
  if (format !== "csv" && format !== "json") {
    return NextResponse.json(
      { error: "format must be csv or json" },
      { status: 400 },
    );
  }

  const testId = url.searchParams.get("testId") || undefined;
  const groupId = url.searchParams.get("groupId") || undefined;
  const domainId = url.searchParams.get("domainId") || undefined;
  const includeDemo = url.searchParams.get("includeDemo") === "1";
  const from = parseExportDate(url.searchParams.get("from"), false);
  const to = parseExportDate(url.searchParams.get("to"), true);

  if (url.searchParams.get("from") && !from) {
    return NextResponse.json({ error: "Invalid from date" }, { status: 400 });
  }
  if (url.searchParams.get("to") && !to) {
    return NextResponse.json({ error: "Invalid to date" }, { status: 400 });
  }

  const filters: ResponseLogFilters = {
    testId,
    groupId,
    domainId,
    from,
    to,
    includeDemo,
  };

  if (session!.activeRole === "TEACHER") {
    const accessible = await teacherAccessibleGroupIds(session!.userId);
    if (groupId && !accessible.includes(groupId)) {
      return NextResponse.json(
        { error: "Group not in your teaching scope" },
        { status: 403 },
      );
    }
    filters.accessibleGroupIds = accessible;
  }

  const { rows, truncated } = await queryResponseLog(filters);
  const stamp = new Date().toISOString().slice(0, 10);
  const download = url.searchParams.get("download") !== "0";

  if (format === "json") {
    const body = {
      format: "a_daptive.responses",
      version: 1,
      generatedAt: new Date().toISOString(),
      truncated,
      count: rows.length,
      filters: {
        testId: testId ?? null,
        groupId: groupId ?? null,
        domainId: domainId ?? null,
        from: from?.toISOString() ?? null,
        to: to?.toISOString() ?? null,
        includeDemo,
      },
      responses: rows,
    };
    if (!download) {
      return NextResponse.json(body);
    }
    return new NextResponse(JSON.stringify(body, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="a_daptive-responses-${stamp}.json"`,
        ...(truncated ? { "X-Truncated": "1" } : {}),
      },
    });
  }

  const csv = responseLogToCsv(rows);
  if (!download) {
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        ...(truncated ? { "X-Truncated": "1" } : {}),
      },
    });
  }

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="a_daptive-responses-${stamp}.csv"`,
      ...(truncated ? { "X-Truncated": "1" } : {}),
    },
  });
}
