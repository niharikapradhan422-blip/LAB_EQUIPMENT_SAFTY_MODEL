import { NextRequest, NextResponse } from "next/server";
import { getRoboflowServerConfig, invokeRoboflowWorkflow } from "@/lib/roboflow";
import {
  parseRoboflowWorkflowResponse,
  sanitizeRawPayloadForClient,
  summarizePredictions,
} from "@/lib/detection-parser";
import type { DetectionErrorCode, DetectionResult } from "@/types/detection";

export const runtime = "nodejs";
export const maxDuration = 60;

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function errorResponse(
  error: string,
  errorCode: DetectionErrorCode,
  status: number,
  extra?: Record<string, unknown>
) {
  return NextResponse.json(
    {
      ok: false,
      error,
      errorCode,
      ...extra,
    },
    { status }
  );
}

function extractUpstreamErrorMessage(parsed: unknown, status: number): string {
  if (isRecord(parsed)) {
    const candidate =
      parsed.message ||
      parsed.error ||
      parsed.detail ||
      (isRecord(parsed.detail) ? parsed.detail.message : undefined);
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate.trim();
    }
    if (Array.isArray(parsed.detail) && parsed.detail.length > 0 && isRecord(parsed.detail[0])) {
      const msg = parsed.detail[0].msg || parsed.detail[0].message;
      if (typeof msg === "string" && msg.trim()) return msg.trim();
    }
  }
  if (typeof parsed === "string" && parsed.trim() && parsed.length < 300) {
    return parsed.trim();
  }
  return `Roboflow Workflow API returned HTTP ${status}.`;
}

export async function POST(req: NextRequest) {
  const config = getRoboflowServerConfig();

  if (!config.apiKey) {
    return errorResponse(
      "Roboflow API key is not configured. Set ROBOFLOW_API_KEY in your .env file or Vercel environment variables.",
      "MISSING_API_KEY",
      500
    );
  }

  if (!config.workspace || !config.workflow) {
    return errorResponse(
      "Roboflow workspace or workflow ID is missing. Set ROBOFLOW_WORKSPACE and ROBOFLOW_WORKFLOW.",
      "INVALID_CONFIG",
      500
    );
  }

  let base64Image = "";
  const contentType = req.headers.get("content-type") || "";

  if (contentType.includes("multipart/form-data")) {
    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return errorResponse(
        "Unable to parse uploaded FormData payload.",
        "INVALID_IMAGE",
        400
      );
    }

    const fileEntry = formData.get("image") ?? formData.get("file");
    if (!fileEntry || typeof fileEntry === "string") {
      return errorResponse(
        "No image file found in request. Send an image under the 'image' FormData field.",
        "INVALID_IMAGE",
        400
      );
    }

    const mime = (fileEntry.type || "").toLowerCase();
    if (mime && !ALLOWED_MIME_TYPES.has(mime)) {
      return errorResponse(
        `Unsupported image format (${mime}). Please upload a JPG, JPEG, PNG, or WEBP image.`,
        "UNSUPPORTED_FILE",
        415
      );
    }

    if (fileEntry.size === 0) {
      return errorResponse(
        "The uploaded image file is empty.",
        "INVALID_IMAGE",
        400
      );
    }

    if (fileEntry.size > MAX_IMAGE_BYTES) {
      return errorResponse(
        "Image is too large. Please upload an image smaller than 10 MB.",
        "IMAGE_TOO_LARGE",
        413
      );
    }

    const arrayBuffer = await fileEntry.arrayBuffer();
    base64Image = Buffer.from(arrayBuffer).toString("base64");
  } else {
    return errorResponse(
      "Invalid content type. Send image data using multipart/form-data.",
      "INVALID_IMAGE",
      400
    );
  }

  try {
    const upstream = await invokeRoboflowWorkflow({
      base64Image,
      config,
      useCache: true,
      timeoutMs: 45000,
    });

    if (!upstream.ok) {
      const message = extractUpstreamErrorMessage(upstream.data, upstream.status);
      let code: DetectionErrorCode = "UPSTREAM_ERROR";
      if (upstream.status === 401 || upstream.status === 403) code = "INVALID_API_KEY";
      else if (upstream.status === 429) code = "RATE_LIMITED";
      else if (upstream.status === 404) code = "INVALID_CONFIG";

      const friendlyMessage =
        code === "INVALID_API_KEY"
          ? `Roboflow authentication failed (${upstream.status}). Verify your ROBOFLOW_API_KEY. ${message}`
          : code === "INVALID_CONFIG"
            ? `Roboflow workflow "${config.workspace}/${config.workflow}" was not found. Verify ROBOFLOW_WORKSPACE and ROBOFLOW_WORKFLOW.`
            : code === "RATE_LIMITED"
              ? "Roboflow rate limit reached. Slow down the capture interval and try again."
              : message;

      return errorResponse(friendlyMessage, code, upstream.status, {
        raw: sanitizeRawPayloadForClient(upstream.data),
      });
    }

    const parsed = parseRoboflowWorkflowResponse(upstream.data);
    const summary = summarizePredictions(parsed.predictions);

    const result: DetectionResult = {
      ok: true,
      mode: "workflow",
      provider: "roboflow",
      workspace: config.workspace,
      workflow: config.workflow,
      target: `${config.workspace}/${config.workflow}`,
      hasEquipment: summary.totalObjects > 0,
      totalObjects: summary.totalObjects,
      uniqueClasses: summary.uniqueClasses,
      averageConfidence: summary.averageConfidence,
      classCounts: summary.classCounts,
      predictions: parsed.predictions,
      image: parsed.image,
      latencyMs: upstream.latencyMs,
      modelTimeMs: parsed.modelTimeMs,
      schemaInfo: parsed.schemaInfo,
      raw: sanitizeRawPayloadForClient(upstream.data),
    };

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return errorResponse(
        "The detection request timed out while waiting for Roboflow. Please try again.",
        "TIMEOUT",
        504
      );
    }

    return errorResponse(
      err instanceof Error
        ? `Network error contacting Roboflow: ${err.message}`
        : "Unable to reach the Roboflow Serverless Workflow endpoint.",
      "NETWORK_ERROR",
      502
    );
  }
}
