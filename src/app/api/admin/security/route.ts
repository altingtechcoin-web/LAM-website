import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth";
import { getSessionUser, isDatabaseConfigured, updateOwnerCredentials } from "@/lib/db";

export async function PUT(req: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ error: "DATABASE_URL is not configured." }, { status: 503 });
    }

    const user = await getSessionUser();
    if (!user || user.role !== "owner") {
      return NextResponse.json({ error: user ? "Forbidden" : "Unauthorized" }, { status: user ? 403 : 401 });
    }

    const body = (await req.json()) as {
      currentPassword?: string;
      newEmail?: string;
      newPassword?: string;
    };

    if (!body.currentPassword || !body.newEmail?.trim()) {
      return NextResponse.json({ error: "Current password and new email are required." }, { status: 400 });
    }

    const updated = await updateOwnerCredentials({
      ownerId: user.id,
      currentPassword: body.currentPassword,
      newEmail: body.newEmail,
      newPassword: body.newPassword,
    });

    const token = signSessionToken({ id: updated.id, email: updated.email });
    const res = NextResponse.json({ ok: true, email: updated.email });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update credentials" },
      { status: 400 }
    );
  }
}
