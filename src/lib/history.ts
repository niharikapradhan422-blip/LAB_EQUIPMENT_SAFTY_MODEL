import type { AppSettings, DetectionHistoryItem } from "@/types/detection";

const HISTORY_STORAGE_KEY = "smartlab_ai_history_v1";
const SETTINGS_STORAGE_KEY = "smartlab_ai_settings_v1";
const MAX_HISTORY_ITEMS = 40;

export const DEFAULT_SETTINGS: AppSettings = {
  captureIntervalMs: 1500,
  confidenceThreshold: 0.25,
  showBoxes: true,
  showLabels: true,
  showScores: true,
  showFill: true,
  mirrorCamera: false,
  autoSaveHistory: true,
  autoSaveCameraDetections: false,
};

export function loadDetectionHistory(): DetectionHistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function saveDetectionHistory(items: DetectionHistoryItem[]): void {
  if (typeof window === "undefined") return;
  const trimmed = items.slice(0, MAX_HISTORY_ITEMS);
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Quota fallback: keep most recent 15 entries and strip older thumbnails
    try {
      const compact = trimmed.slice(0, 15).map((item, idx) => ({
        ...item,
        thumbnail: idx < 5 ? item.thumbnail : "",
      }));
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // ignore if browser storage is unavailable
    }
  }
}

export function appendDetectionHistory(item: DetectionHistoryItem): DetectionHistoryItem[] {
  const next = [item, ...loadDetectionHistory()].slice(0, MAX_HISTORY_ITEMS);
  saveDetectionHistory(next);
  return next;
}

export function removeDetectionHistoryItem(id: string): DetectionHistoryItem[] {
  const next = loadDetectionHistory().filter((item) => item.id !== id);
  saveDetectionHistory(next);
  return next;
}

export function clearDetectionHistory(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(HISTORY_STORAGE_KEY);
}

export function loadSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return DEFAULT_SETTINGS;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

/**
 * Generates a compact JPEG thumbnail suitable for LocalStorage persistence.
 */
export async function createThumbnailFromSource(
  source: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement | string,
  maxWidth = 360
): Promise<string> {
  if (typeof document === "undefined") return "";

  const drawToThumb = (el: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement, srcW: number, srcH: number) => {
    if (!srcW || !srcH) return "";
    const scale = Math.min(1, maxWidth / srcW);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(srcW * scale));
    canvas.height = Math.max(1, Math.round(srcH * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";
    ctx.drawImage(el, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.7);
  };

  if (typeof source === "string") {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(drawToThumb(img, img.naturalWidth || img.width, img.naturalHeight || img.height));
      img.onerror = () => resolve("");
      img.src = source;
    });
  }

  if (source instanceof HTMLVideoElement) {
    return drawToThumb(source, source.videoWidth, source.videoHeight);
  }
  if (source instanceof HTMLCanvasElement) {
    return drawToThumb(source, source.width, source.height);
  }
  return drawToThumb(source, source.naturalWidth || source.width, source.naturalHeight || source.height);
}
