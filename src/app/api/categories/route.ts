import { NextResponse } from "next/server";
import { readEquipment } from "@/lib/equipment-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const equipment = await readEquipment();
    const categories = Array.from(new Set(equipment.map((item) => item.category))).sort((a, b) =>
      a.localeCompare(b)
    );
    return NextResponse.json(categories, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load equipment categories:", error);
    return NextResponse.json({ error: "Unable to load equipment categories." }, { status: 500 });
  }
}
