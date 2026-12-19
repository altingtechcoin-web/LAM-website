import { NextResponse } from "next/server";
import { hasPermission } from "@/lib/auth";
import { getSessionUser, isDatabaseConfigured, replacePrintMethods } from "@/lib/db";
import type { PrintMethod } from "@/lib/types";

export async function PUT(req: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ error: "DATABASE_URL is not configured." }, { status: 503 });
    }

    const user = await getSessionUser();
    if (!hasPermission(user, "customise")) {
      return NextResponse.json({ error: user ? "Forbidden" : "Unauthorized" }, { status: user ? 403 : 401 });
    }

    const body = (await req.json()) as { printMethods?: PrintMethod[] };
    if (!Array.isArray(body.printMethods) || body.printMethods.length === 0) {
      return NextResponse.json({ error: "At least one print method is required." }, { status: 400 });
    }

    await replacePrintMethods(body.printMethods);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save print methods" },
      { status: 500 }
    );
  }
}
