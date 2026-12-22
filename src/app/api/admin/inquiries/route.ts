import { NextResponse } from "next/server";
import { hasPermission } from "@/lib/auth";
import { deleteInquiry, getSessionUser, isDatabaseConfigured, listInquiries } from "@/lib/db";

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

export async function DELETE(req: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ error: "DATABASE_URL is not configured." }, { status: 503 });
    }

    const user = await getSessionUser();
    if (!hasPermission(user, "inquiries")) {
      return NextResponse.json({ error: user ? "Forbidden" : "Unauthorized" }, { status: user ? 403 : 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = (searchParams.get("id") || "").trim();
    if (!id) {
      return NextResponse.json({ error: "Inquiry id is required." }, { status: 400 });
    }

    await deleteInquiry(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete inquiry" },
      { status: 500 }
    );
  }
}
