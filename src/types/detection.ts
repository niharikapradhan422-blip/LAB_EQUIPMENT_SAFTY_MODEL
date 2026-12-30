export interface PolygonPoint {
  x: number;
  y: number;
}

export interface BoundingBoxSourceDimensions {
  width: number;
  height: number;
}

export type CoordinateFormat = "center" | "corner" | "normalized_center" | "normalized_corner";

export interface Prediction {
  /** Center X in source image pixel coordinates (or normalized 0-1 if source dims unknown) */
  x: number;
  /** Center Y in source image pixel coordinates (or normalized 0-1 if source dims unknown) */
  y: number;
  /** Box width in source image pixel coordinates */
  width: number;
  /** Box height in source image pixel coordinates */
  height: number;
  /** Normalized confidence score between 0 and 1 */
  confidence: number;
  /** Exact class label returned by the Roboflow model/workflow */
  class: string;
  class_id?: number;
  detection_id?: string;
  points?: PolygonPoint[];
  /** Indicates whether x/y/width/height were normalized to pixels using source dimensions */
  coordinateFormat?: CoordinateFormat;
  /** Source path inside the raw Roboflow workflow JSON where this prediction was found */
  sourcePath?: string;
}

export interface DetectionResult {
  ok: boolean;
  mode: "workflow" | "model";
  provider: "roboflow";
  workspace: string;
  workflow: string;
  target: string;
  hasEquipment: boolean;
  totalObjects: number;
  uniqueClasses: number;
  averageConfidence: number;
  classCounts: Record<string, number>;
  predictions: Prediction[];
  image?: BoundingBoxSourceDimensions;
  latencyMs: number;
  modelTimeMs?: number;
  /** Schema metadata extracted from the actual workflow JSON response */
  schemaInfo?: {
    topLevelKeys: string[];
    predictionPaths: string[];
    outputCount: number;
    hasVisualizationImage: boolean;
  };
  raw: unknown;
  error?: string;
  errorCode?: DetectionErrorCode;
}

export type DetectionErrorCode =
  | "MISSING_API_KEY"
  | "INVALID_API_KEY"
  | "INVALID_CONFIG"
  | "INVALID_IMAGE"
  | "UNSUPPORTED_FILE"
  | "IMAGE_TOO_LARGE"
  | "NETWORK_ERROR"
  | "UPSTREAM_ERROR"
  | "RATE_LIMITED"
  | "TIMEOUT"
  | "UNKNOWN";

export interface AppConfig {
  configured: boolean;
  hasApiKey: boolean;
  apiUrl: string;
  workspace: string;
  workflow: string;
  mode: "workflow" | "unconfigured";
  status: "ready" | "missing_key" | "missing_workflow";
  message: string;
}

export interface DetectionHistoryItem {
  id: string;
  timestamp: string;
  source: "camera" | "upload" | "capture";
  fileName: string;
  thumbnail: string;
  workspace: string;
  workflow: string;
  hasEquipment: boolean;
  totalObjects: number;
  uniqueClasses: number;
  averageConfidence: number;
  classCounts: Record<string, number>;
  predictions: Prediction[];
  image?: BoundingBoxSourceDimensions;
  latencyMs: number;
}

export interface AppSettings {
  captureIntervalMs: number;
  confidenceThreshold: number;
  showBoxes: boolean;
  showLabels: boolean;
  showScores: boolean;
  showFill: boolean;
  mirrorCamera: boolean;
  autoSaveHistory: boolean;
  autoSaveCameraDetections: boolean;
}

export interface EquipmentInfo {
  id: string;
  name: string;
  aliases: string[];
  category: string;
  color: string;
  image: string;
  description: string;
  commonUse: string;
  handlingTip: string;
  purpose?: string;
  applications?: string;
  safetyPrecautions?: string;
}
