import type {
  BoundingBoxSourceDimensions,
  CoordinateFormat,
  PolygonPoint,
  Prediction,
} from "@/types/detection";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asFiniteNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return undefined;
}

function asClassLabel(record: Record<string, unknown>): string | null {
  for (const key of ["class", "class_name", "label", "name", "category"]) {
    const val = record[key];
    if (typeof val === "string" && val.trim()) {
      return val.trim();
    }
  }
  return null;
}

function asConfidence(record: Record<string, unknown>): number | null {
  for (const key of ["confidence", "score", "probability", "prob"]) {
    const n = asFiniteNumber(record[key]);
    if (n !== undefined) {
      // Some models return 0..100 percentages
      if (n > 1 && n <= 100) return n / 100;
      if (n >= 0 && n <= 1) return n;
    }
  }
  return null;
}

function asPoints(value: unknown): PolygonPoint[] | undefined {
  if (!Array.isArray(value) || value.length < 3) return undefined;
  const pts: PolygonPoint[] = [];
  for (const item of value) {
    if (isRecord(item)) {
      const x = asFiniteNumber(item.x);
      const y = asFiniteNumber(item.y);
      if (x !== undefined && y !== undefined) pts.push({ x, y });
    } else if (Array.isArray(item) && item.length >= 2) {
      const x = asFiniteNumber(item[0]);
      const y = asFiniteNumber(item[1]);
      if (x !== undefined && y !== undefined) pts.push({ x, y });
    }
  }
  return pts.length >= 3 ? pts : undefined;
}

function extractImageDimensions(node: Record<string, unknown>): BoundingBoxSourceDimensions | undefined {
  // Common Roboflow shapes:
  // 1) { image: { width: 640, height: 480 } }
  // 2) { image_size: { width, height } } or { frame_dimensions: { width, height } }
  // 3) { width: 640, height: 480 } directly inside a predictions wrapper (when not a prediction item)
  for (const key of ["image", "image_size", "image_dims", "dimensions", "frame_dimensions", "resolution"]) {
    const candidate = node[key];
    if (isRecord(candidate)) {
      const width = asFiniteNumber(candidate.width ?? candidate.w);
      const height = asFiniteNumber(candidate.height ?? candidate.h);
      if (width && height && width > 0 && height > 0) {
        return { width, height };
      }
    }
  }

  // Fallback for wrappers that carry top-level width/height alongside predictions
  if (Array.isArray(node.predictions) || Array.isArray(node.detections)) {
    const width = asFiniteNumber(node.image_width ?? node.width);
    const height = asFiniteNumber(node.image_height ?? node.height);
    if (width && height && width > 0 && height > 0) {
      return { width, height };
    }
  }

  return undefined;
}

/**
 * Converts a single candidate object from any Roboflow Workflow schema
 * into our normalized center-based Prediction representation.
 */
function parsePredictionCandidate(
  value: unknown,
  sourcePath: string,
  inheritedDims?: BoundingBoxSourceDimensions
): Prediction | null {
  if (!isRecord(value)) return null;

  const classLabel = asClassLabel(value);
  const confidence = asConfidence(value);
  if (!classLabel || confidence === null) return null;

  // Center-based box: { x, y, width, height } (standard Roboflow format)
  const cx = asFiniteNumber(value.x);
  const cy = asFiniteNumber(value.y);
  const w = asFiniteNumber(value.width ?? value.w);
  const h = asFiniteNumber(value.height ?? value.h);

  // Nested bbox object: { bbox: { x, y, width, height } | [x1, y1, x2, y2] }
  let x1 = asFiniteNumber(value.x1 ?? value.xmin ?? value.left);
  let y1 = asFiniteNumber(value.y1 ?? value.ymin ?? value.top);
  let x2 = asFiniteNumber(value.x2 ?? value.xmax ?? value.right);
  let y2 = asFiniteNumber(value.y2 ?? value.ymax ?? value.bottom);

  if (x1 === undefined && Array.isArray(value.xyxy) && value.xyxy.length === 4) {
    x1 = asFiniteNumber(value.xyxy[0]);
    y1 = asFiniteNumber(value.xyxy[1]);
    x2 = asFiniteNumber(value.xyxy[2]);
    y2 = asFiniteNumber(value.xyxy[3]);
  }

  if (cx === undefined && isRecord(value.bbox)) {
    const bx = asFiniteNumber(value.bbox.x);
    const by = asFiniteNumber(value.bbox.y);
    const bw = asFiniteNumber(value.bbox.width ?? value.bbox.w);
    const bh = asFiniteNumber(value.bbox.height ?? value.bbox.h);
    if (bx !== undefined && by !== undefined && bw !== undefined && bh !== undefined) {
      return {
        x: bx,
        y: by,
        width: bw,
        height: bh,
        confidence,
        class: classLabel,
        class_id: asFiniteNumber(value.class_id),
        detection_id: typeof value.detection_id === "string" ? value.detection_id : undefined,
        points: asPoints(value.points ?? value.polygon),
        coordinateFormat: "center",
        sourcePath,
      };
    }
  }

  let finalX: number;
  let finalY: number;
  let finalW: number;
  let finalH: number;
  let format: CoordinateFormat = "center";

  if (cx !== undefined && cy !== undefined && w !== undefined && h !== undefined && w >= 0 && h >= 0) {
    const looksNormalized =
      cx >= 0 && cx <= 1 && cy >= 0 && cy <= 1 && w > 0 && w <= 1 && h > 0 && h <= 1;
    if (looksNormalized && inheritedDims) {
      finalX = cx * inheritedDims.width;
      finalY = cy * inheritedDims.height;
      finalW = w * inheritedDims.width;
      finalH = h * inheritedDims.height;
      format = "center";
    } else {
      finalX = cx;
      finalY = cy;
      finalW = w;
      finalH = h;
      format = looksNormalized ? "normalized_center" : "center";
    }
  } else if (
    x1 !== undefined &&
    y1 !== undefined &&
    x2 !== undefined &&
    y2 !== undefined &&
    x2 >= x1 &&
    y2 >= y1
  ) {
    const looksNormalized =
      x1 >= 0 && x1 <= 1 && y1 >= 0 && y1 <= 1 && x2 > 0 && x2 <= 1 && y2 > 0 && y2 <= 1;
    const rw = x2 - x1;
    const rh = y2 - y1;
    const rcx = x1 + rw / 2;
    const rcy = y1 + rh / 2;
    if (looksNormalized && inheritedDims) {
      finalX = rcx * inheritedDims.width;
      finalY = rcy * inheritedDims.height;
      finalW = rw * inheritedDims.width;
      finalH = rh * inheritedDims.height;
      format = "corner";
    } else {
      finalX = rcx;
      finalY = rcy;
      finalW = rw;
      finalH = rh;
      format = looksNormalized ? "normalized_corner" : "corner";
    }
  } else {
    return null;
  }

  return {
    x: finalX,
    y: finalY,
    width: finalW,
    height: finalH,
    confidence,
    class: classLabel,
    class_id: asFiniteNumber(value.class_id ?? value.label_id),
    detection_id: typeof value.detection_id === "string" ? value.detection_id : undefined,
    points: asPoints(value.points ?? value.polygon),
    coordinateFormat: format,
    sourcePath,
  };
}

export interface ParsedWorkflowOutput {
  predictions: Prediction[];
  image?: BoundingBoxSourceDimensions;
  modelTimeMs?: number;
  schemaInfo: {
    topLevelKeys: string[];
    predictionPaths: string[];
    outputCount: number;
    hasVisualizationImage: boolean;
  };
}

/**
 * Schema-adaptive recursive parser for Roboflow Serverless Workflow responses.
 * Inspects actual response keys instead of hardcoding a single output node name.
 */
export function parseRoboflowWorkflowResponse(payload: unknown): ParsedWorkflowOutput {
  const collected: Array<{ prediction: Prediction; dims?: BoundingBoxSourceDimensions }> = [];
  const predictionPaths = new Set<string>();
  const visited = new Set<unknown>();
  let globalImage: BoundingBoxSourceDimensions | undefined;
  let modelTimeMs: number | undefined;
  let hasVisualizationImage = false;

  const topLevelKeys = isRecord(payload) ? Object.keys(payload) : [];
  const outputCount =
    isRecord(payload) && Array.isArray(payload.outputs) ? payload.outputs.length : isRecord(payload) ? 1 : 0;

  const isVisualizationBase64 = (key: string, val: unknown) => {
    if (!isRecord(val)) return false;
    return (
      (key.toLowerCase().includes("visual") || key.toLowerCase().includes("annotated")) &&
      val.type === "base64" &&
      typeof val.value === "string"
    );
  };

  const walk = (node: unknown, path: string, inheritedDims?: BoundingBoxSourceDimensions) => {
    if (!node || typeof node !== "object" || visited.has(node)) return;
    visited.add(node);

    if (Array.isArray(node)) {
      const parsedItems: Prediction[] = [];
      for (const item of node) {
        const pred = parsePredictionCandidate(item, path, inheritedDims);
        if (pred) parsedItems.push(pred);
      }
      if (parsedItems.length > 0) {
        predictionPaths.add(path || "root[]");
        for (const p of parsedItems) {
          collected.push({ prediction: p, dims: inheritedDims });
        }
        return;
      }
      for (let i = 0; i < node.length; i += 1) {
        walk(node[i], `${path}[${i}]`, inheritedDims);
      }
      return;
    }

    if (isRecord(node)) {
      const localDims = extractImageDimensions(node) ?? inheritedDims;
      if (!globalImage && localDims) {
        globalImage = localDims;
      }

      if (modelTimeMs === undefined) {
        const t = asFiniteNumber(node.time ?? node.inference_time ?? node.processing_time);
        if (t !== undefined && t > 0) {
          // Roboflow typically reports seconds (e.g. 0.042)
          modelTimeMs = t < 20 ? Math.round(t * 1000) : Math.round(t);
        }
      }

      // Skip walking large base64 visualization payloads
      for (const [key, value] of Object.entries(node)) {
        if (isVisualizationBase64(key, value)) {
          hasVisualizationImage = true;
          continue;
        }
        // Skip raw base64 strings so parsing remains instant
        if (typeof value === "string" && value.length > 2000) {
          continue;
        }
        const nextPath = path ? `${path}.${key}` : key;
        if (key === "predictions" && Array.isArray(value)) {
          const parsedList: Prediction[] = [];
          for (const item of value) {
            const pred = parsePredictionCandidate(item, nextPath, localDims);
            if (pred) parsedList.push(pred);
          }
          if (parsedList.length > 0) {
            predictionPaths.add(nextPath);
            for (const p of parsedList) {
              collected.push({ prediction: p, dims: localDims });
            }
            continue;
          }
          if (value.length === 0) {
            predictionPaths.add(nextPath);
            continue;
          }
        }
        walk(value, nextPath, localDims);
      }
    }
  };

  walk(payload, "");

  // Deduplicate predictions echoed across multiple workflow steps (e.g., model + visualizer)
  const seen = new Set<string>();
  const uniquePredictions: Prediction[] = [];

  for (const entry of collected) {
    const p = entry.prediction;
    const key =
      p.detection_id ||
      `${p.class.toLowerCase()}:${Math.round(p.x)}:${Math.round(p.y)}:${Math.round(p.width)}:${Math.round(p.height)}:${Math.round(p.confidence * 1000)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (!globalImage && entry.dims) {
      globalImage = entry.dims;
    }
    uniquePredictions.push(p);
  }

  // Sort highest confidence first
  uniquePredictions.sort((a, b) => b.confidence - a.confidence);

  return {
    predictions: uniquePredictions,
    image: globalImage,
    modelTimeMs,
    schemaInfo: {
      topLevelKeys,
      predictionPaths: Array.from(predictionPaths),
      outputCount,
      hasVisualizationImage,
    },
  };
}

/**
 * Strips huge base64 image strings from raw workflow JSON before sending it
 * to the browser for schema inspection (keeps payload fast and lightweight).
 */
export function sanitizeRawPayloadForClient(payload: unknown): unknown {
  if (typeof payload === "string") {
    if (payload.length > 300) {
      return `[string omitted, length=${payload.length}]`;
    }
    return payload;
  }
  if (Array.isArray(payload)) {
    return payload.slice(0, 50).map(sanitizeRawPayloadForClient);
  }
  if (isRecord(payload)) {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(payload)) {
      if (key === "value" && payload.type === "base64" && typeof value === "string") {
        out[key] = `[base64 image omitted, length=${value.length}]`;
      } else {
        out[key] = sanitizeRawPayloadForClient(value);
      }
    }
    return out;
  }
  return payload;
}

/**
 * Summarizes predictions into counts, average confidence, and unique class totals.
 */
export function summarizePredictions(predictions: Prediction[]): {
  totalObjects: number;
  uniqueClasses: number;
  averageConfidence: number;
  classCounts: Record<string, number>;
} {
  const classCounts: Record<string, number> = {};
  let sumConf = 0;

  for (const p of predictions) {
    const label = p.class || "Unknown";
    classCounts[label] = (classCounts[label] || 0) + 1;
    sumConf += p.confidence;
  }

  return {
    totalObjects: predictions.length,
    uniqueClasses: Object.keys(classCounts).length,
    averageConfidence: predictions.length > 0 ? sumConf / predictions.length : 0,
    classCounts,
  };
}
