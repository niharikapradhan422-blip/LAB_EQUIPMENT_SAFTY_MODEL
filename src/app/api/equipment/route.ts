import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { readEquipment, writeEquipment, isEquipmentInput, hasRequiredEquipmentFields } from "@/lib/equipment-store";
import type { EquipmentInfo } from "@/types/detection";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET() {
  try {
    const equipment = await readEquipment();
    return NextResponse.json(equipment, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load equipment library:", error);
    return errorResponse("Unable to load equipment data.", 500);
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Request body must be valid JSON.", 400);
  }

  if (!isEquipmentInput(body) || !hasRequiredEquipmentFields(body)) {
    return errorResponse("Equipment requires name, category, image, description, and commonUse.", 400);
  }

  try {
    const equipment = await readEquipment();
    const baseId =
      typeof body.id === "string" && body.id.trim()
        ? body.id.trim()
        : body.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const id = equipment.some((item) => item.id === baseId) ? `${baseId}-${randomUUID()}` : baseId;
    const item: EquipmentInfo = {
      id,
      name: body.name.trim(),
      category: body.category.trim(),
      image: body.image.trim(),
      description: body.description.trim(),
      commonUse: body.commonUse.trim(),
      aliases: Array.isArray(body.aliases)
        ? body.aliases.filter((alias): alias is string => typeof alias === "string")
        : [body.name.trim().toLowerCase()],
      color: typeof body.color === "string" ? body.color : "#20B8FF",
      handlingTip: typeof body.handlingTip === "string" ? body.handlingTip : "",
      purpose: typeof body.purpose === "string" ? body.purpose : body.commonUse.trim(),
      applications: typeof body.applications === "string" ? body.applications : "",
      safetyPrecautions:
        typeof body.safetyPrecautions === "string" ? body.safetyPrecautions : "",
    };
    equipment.push(item);
    await writeEquipment(equipment);
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error("Failed to add equipment:", error);
    return errorResponse("Unable to save equipment.", 500);
  }
}
