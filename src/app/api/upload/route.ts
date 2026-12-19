import { NextResponse } from "next/server";
import { hasPermission } from "@/lib/auth";
import { isCloudinaryConfigured, uploadImageToCloudinary } from "@/lib/cloudinary";
import { getSessionUser } from "@/lib/db";

const MAX_BYTES = 5 * 1024 * 1024; // 5MB

export async function POST(req: Request) {
  try {
    if (!isCloudinaryConfigured()) {
      return NextResponse.json(
        {
          error:
            "Cloudinary is not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.",
        },
        { status: 503 }
      );
    }

    const formData = await req.formData();
    const scope = String(formData.get("scope") || "artwork");
    const file = formData.get("file");

    if (scope === "product") {
      const user = await getSessionUser();
      if (!hasPermission(user, "products")) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "Only image files are supported." }, { status: 400 });
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "Image must be 5MB or smaller." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const folder = scope === "product" ? "lam-apparel/products" : "lam-apparel/customer-artwork";
    const result = await uploadImageToCloudinary(buffer, folder);

    return NextResponse.json({ url: result.url, publicId: result.publicId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}
