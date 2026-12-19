import { NextResponse } from "next/server";
import { hasPermission } from "@/lib/auth";
import { getSessionUser, isDatabaseConfigured, replaceProducts } from "@/lib/db";
import type { Product } from "@/lib/types";

export async function PUT(req: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ error: "DATABASE_URL is not configured." }, { status: 503 });
    }

    const user = await getSessionUser();
    if (!hasPermission(user, "products")) {
      return NextResponse.json({ error: user ? "Forbidden" : "Unauthorized" }, { status: user ? 403 : 401 });
    }

    const body = (await req.json()) as { products?: Product[] };
    if (!Array.isArray(body.products)) {
      return NextResponse.json({ error: "Invalid products payload." }, { status: 400 });
    }

    await replaceProducts(body.products);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save products" },
      { status: 500 }
    );
  }
}
