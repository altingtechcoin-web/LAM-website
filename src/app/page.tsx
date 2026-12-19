import React from "react";
import { HomeClient } from "@/components/HomeClient";
import { getPublicSiteData } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getPublicSiteData();
  return <HomeClient initialData={data} />;
}
