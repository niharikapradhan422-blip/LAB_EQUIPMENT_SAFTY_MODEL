import { NextResponse } from "next/server";
import { getPublicAppConfig } from "@/lib/roboflow";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const config = getPublicAppConfig();
  return NextResponse.json(config, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
