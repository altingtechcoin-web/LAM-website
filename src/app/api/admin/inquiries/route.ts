import { NextResponse } from "next/server";
import { hasPermission } from "@/lib/auth";
import { getSessionUser, isDatabaseConfigured, listInquiries } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ inquiries: [] });
    }

    const user = await getSessionUser();
    if (!hasPermission(user, "inquiries")) {
      return NextResponse.json({ error: user ? "Forbidden" : "Unauthorized" }, { status: user ? 403 : 401 });
    }

    const inquiries = await listInquiries();
    return NextResponse.json({ inquiries });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load inquiries" },
      { status: 500 }
    );
  }
}
