import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { EQUIPMENT_LIBRARY } from "@/lib/equipment-data";
import type { EquipmentInfo } from "@/types/detection";

const equipmentFile = path.join(process.cwd(), "data", "equipment.json");

function isMissingFileError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

export async function readEquipment(): Promise<EquipmentInfo[]> {
  try {
    const contents = await readFile(equipmentFile, "utf8");
    const parsed: unknown = JSON.parse(contents);
    if (!Array.isArray(parsed)) {
      throw new Error("Equipment data file must contain a JSON array.");
    }
    return parsed as EquipmentInfo[];
  } catch (error) {
    if (isMissingFileError(error)) return EQUIPMENT_LIBRARY;
    throw error;
  }
}

export async function writeEquipment(items: EquipmentInfo[]): Promise<void> {
  await mkdir(path.dirname(equipmentFile), { recursive: true });
  await writeFile(equipmentFile, `${JSON.stringify(items, null, 2)}\n`, "utf8");
}

export function isEquipmentInput(value: unknown): value is Partial<EquipmentInfo> & Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function hasRequiredEquipmentFields(
  value: Record<string, unknown>
): value is Record<string, unknown> & Pick<EquipmentInfo, "name" | "category" | "image" | "description" | "commonUse"> {
  return ["name", "category", "image", "description", "commonUse"].every(
    (field) => typeof value[field] === "string" && value[field].trim().length > 0
  );
}
