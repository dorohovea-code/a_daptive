import { NextResponse } from "next/server";
import { getSession, requireRole } from "@/lib/auth";
import {
  importExchangeItems,
  parseExchangeFile,
} from "@/lib/items/exchange";

export async function POST(req: Request) {
  const session = await getSession();
  if (!requireRole(session, ["ADMIN", "METHODIST"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const payload =
    body &&
    typeof body === "object" &&
    "file" in body &&
    (body as { file: unknown }).file
      ? (body as {
          file: unknown;
          defaultDomainId?: string;
          upsertByKey?: boolean;
        })
      : {
          file: body,
          defaultDomainId: undefined as string | undefined,
          upsertByKey: true,
        };

  let file;
  try {
    file = parseExchangeFile(payload.file);
  } catch (err) {
    return NextResponse.json(
      {
        error: "Invalid item exchange file",
        details: err instanceof Error ? err.message : String(err),
      },
      { status: 400 },
    );
  }

  const result = await importExchangeItems({
    file,
    userId: session!.userId,
    defaultDomainId: payload.defaultDomainId ?? null,
    upsertByKey: payload.upsertByKey !== false,
  });

  return NextResponse.json(result, {
    status: result.errors.length && !result.created && !result.updated ? 400 : 200,
  });
}
