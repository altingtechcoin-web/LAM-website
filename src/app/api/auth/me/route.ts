import { NextResponse } from "next/server";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { getSessionUser, isDatabaseConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getSessionUser();
    return NextResponse.json({
      user,
      databaseConfigured: isDatabaseConfigured(),
      cloudinaryConfigured: isCloudinaryConfigured(),
    });
  } catch {
    return NextResponse.json({
      user: null,
      databaseConfigured: isDatabaseConfigured(),
      cloudinaryConfigured: isCloudinaryConfigured(),
    });
  }
}
