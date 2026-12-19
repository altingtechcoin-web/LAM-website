import { NextResponse } from "next/server";
import { createInquiry } from "@/lib/db";
import type { InquiryRecord } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      type?: InquiryRecord["type"];
      customerName?: string;
      contact?: string;
      garment?: string;
      quantity?: number;
      method?: string;
      designOption?: string;
      details?: Record<string, unknown>;
      artworkUrl?: string;
    };

    const customerName = (body.customerName || "").trim();
    const contact = (body.contact || "").trim();
    const type = body.type || "quote";

    if (!customerName || !contact) {
      return NextResponse.json({ error: "Name and contact details are required." }, { status: 400 });
    }

    const record = await createInquiry({
      type,
      customerName,
      contact,
      garment: body.garment,
      quantity: body.quantity,
      method: body.method,
      designOption: body.designOption,
      details: body.details,
      artworkUrl: body.artworkUrl,
    });

    return NextResponse.json({ ok: true, inquiry: record });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save inquiry" },
      { status: 500 }
    );
  }
}
