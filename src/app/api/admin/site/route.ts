import { NextResponse } from "next/server";
import { hasPermission } from "@/lib/auth";
import { getSessionUser, isDatabaseConfigured, updateSiteSettings } from "@/lib/db";
import type { SiteContent } from "@/lib/types";

export async function PUT(req: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ error: "DATABASE_URL is not configured." }, { status: 503 });
    }

    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const canEditAnySiteSection =
      hasPermission(user, "home") ||
      hasPermission(user, "site") ||
      hasPermission(user, "products") ||
      hasPermission(user, "customise");

    if (!canEditAnySiteSection) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = (await req.json()) as { currency?: string; site?: Partial<SiteContent> };
    await updateSiteSettings(body.currency || "\u20B9", body.site || {});
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save site settings" },
      { status: 500 }
    );
  }
}
