import { NextResponse } from "next/server";
import {
  createTeamMember,
  deleteTeamMember,
  getSessionUser,
  isDatabaseConfigured,
  listTeamMembers,
  updateTeamMember,
} from "@/lib/db";
import type { AdminPermission } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ error: "DATABASE_URL is not configured." }, { status: 503 });
    }
    const user = await getSessionUser();
    if (!user || user.role !== "owner") {
      return NextResponse.json({ error: user ? "Forbidden" : "Unauthorized" }, { status: user ? 403 : 401 });
    }

    const members = await listTeamMembers();
    return NextResponse.json({ members });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load team access" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ error: "DATABASE_URL is not configured." }, { status: 503 });
    }
    const user = await getSessionUser();
    if (!user || user.role !== "owner") {
      return NextResponse.json({ error: user ? "Forbidden" : "Unauthorized" }, { status: user ? 403 : 401 });
    }

    const body = (await req.json()) as {
      name?: string;
      email?: string;
      password?: string;
      permissions?: AdminPermission[];
    };

    if (!body.name?.trim() || !body.email?.trim() || !body.password || body.password.length < 6) {
      return NextResponse.json(
        { error: "Name, email, and password (min 6 chars) are required." },
        { status: 400 }
      );
    }

    const member = await createTeamMember({
      name: body.name,
      email: body.email,
      password: body.password,
      permissions: Array.isArray(body.permissions) ? body.permissions : ["products"],
    });

    return NextResponse.json({ member }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create team member" },
      { status: 400 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ error: "DATABASE_URL is not configured." }, { status: 503 });
    }
    const user = await getSessionUser();
    if (!user || user.role !== "owner") {
      return NextResponse.json({ error: user ? "Forbidden" : "Unauthorized" }, { status: user ? 403 : 401 });
    }

    const body = (await req.json()) as {
      id?: string;
      active?: boolean;
      password?: string;
      permissions?: AdminPermission[];
    };

    if (!body.id) {
      return NextResponse.json({ error: "Member id is required." }, { status: 400 });
    }

    await updateTeamMember(body.id, {
      active: body.active,
      password: body.password,
      permissions: body.permissions,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update team member" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ error: "DATABASE_URL is not configured." }, { status: 503 });
    }
    const user = await getSessionUser();
    if (!user || user.role !== "owner") {
      return NextResponse.json({ error: user ? "Forbidden" : "Unauthorized" }, { status: user ? 403 : 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Member id is required." }, { status: 400 });
    }

    await deleteTeamMember(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to remove team member" },
      { status: 400 }
    );
  }
}
