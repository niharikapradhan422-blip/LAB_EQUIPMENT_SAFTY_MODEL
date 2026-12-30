import { NextRequest, NextResponse } from "next/server";
import { readEquipment, writeEquipment, isEquipmentInput } from "@/lib/equipment-store";
import type { EquipmentInfo } from "@/types/detection";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: { id: string } };

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function isValidUpdate(value: Record<string, unknown>): boolean {
  const stringFields = [
    "name",
    "category",
    "image",
    "description",
    "commonUse",
    "handlingTip",
    "purpose",
    "applications",
    "safetyPrecautions",
    "color",
  ];
  return (
    stringFields.every((field) => value[field] === undefined || typeof value[field] === "string") &&
    (value.aliases === undefined ||
      (Array.isArray(value.aliases) && value.aliases.every((alias) => typeof alias === "string")))
  );
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const equipment = await readEquipment();
    const item = equipment.find((entry) => entry.id === params.id);
    return item ? NextResponse.json(item) : errorResponse("Equipment not found.", 404);
  } catch (error) {
    console.error("Failed to load equipment details:", error);
    return errorResponse("Unable to load equipment details.", 500);
  }
}

export async function PUT(request: NextRequest, { params }: RouteContext) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Request body must be valid JSON.", 400);
  }
  if (!isEquipmentInput(body) || !isValidUpdate(body)) {
    return errorResponse("Equipment updates must contain valid equipment fields.", 400);
  }

  try {
    const equipment = await readEquipment();
    const index = equipment.findIndex((entry) => entry.id === params.id);
    if (index < 0) return errorResponse("Equipment not found.", 404);

    const updated: EquipmentInfo = {
      ...equipment[index],
      ...(body as Partial<EquipmentInfo>),
      id: params.id,
    };
    if (
      !updated.name.trim() ||
      !updated.category.trim() ||
      !updated.image.trim() ||
      !updated.description.trim() ||
      !updated.commonUse.trim()
    ) {
      return errorResponse("Name, category, image, description, and commonUse cannot be empty.", 400);
    }
    equipment[index] = updated;
    await writeEquipment(equipment);
    return NextResponse.json(updated);
  } catch (error) {
    console.error("Failed to update equipment:", error);
    return errorResponse("Unable to update equipment.", 500);
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    const equipment = await readEquipment();
    const remaining = equipment.filter((entry) => entry.id !== params.id);
    if (remaining.length === equipment.length) return errorResponse("Equipment not found.", 404);
    await writeEquipment(remaining);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete equipment:", error);
    return errorResponse("Unable to delete equipment.", 500);
  }
}
