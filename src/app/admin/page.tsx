import React from "react";
import { AdminClient } from "@/components/AdminClient";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { getPublicSiteData, getSessionUser, isDatabaseConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [data, user] = await Promise.all([getPublicSiteData(), getSessionUser()]);

  return (
    <AdminClient
      initialData={data}
      initialUser={user}
      databaseConfigured={isDatabaseConfigured()}
      cloudinaryConfigured={isCloudinaryConfigured()}
    />
  );
}
