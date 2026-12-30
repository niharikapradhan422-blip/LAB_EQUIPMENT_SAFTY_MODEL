"use client";

import { useEffect, useImperativeHandle, useRef, forwardRef, useCallback } from "react";
import type { BoundingBoxSourceDimensions, Prediction } from "@/types/detection";
import { getClassColor } from "@/lib/equipment-data";

export interface DetectionCanvasHandle {
  exportAnnotatedPng: (fileName?: string) => void;
}

interface DetectionCanvasProps {
  /** Base dimensions of the coordinate system returned by Roboflow (or captured frame) */
  sourceDimensions?: BoundingBoxSourceDimensions | null;
  /** Optional static image src to render behind overlays (used for upload/capture mode) */
  imageSrc?: string | null;
  /** When overlaying a live <video>, pass the container width/height or let ResizeObserver track it */
  predictions: Prediction[];
  showBoxes: boolean;
  showLabels: boolean;
  showScores: boolean;
  showFill: boolean;
  hoveredIndex: number | null;
  /** Mirrors the rendered bounding box X positions to match a mirrored selfie preview without flipping label text */
  mirrored?: boolean;
  /** For static image mode, callback fired with natural dimensions once loaded */
  onImageLoad?: (dims: BoundingBoxSourceDimensions) => void;
  className?: string;
}

interface DrawRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Computes the rendered image rectangle inside a container using object-contain scaling.
 */
function computeContainRect(
  containerW: number,
  containerH: number,
  sourceW: number,
  sourceH: number
): DrawRect {
  if (!containerW || !containerH || !sourceW || !sourceH) {
    return { x: 0, y: 0, width: containerW, height: containerH };
  }
  const containerRatio = containerW / containerH;
  const sourceRatio = sourceW / sourceH;

  if (sourceRatio > containerRatio) {
    const width = containerW;
    const height = containerW / sourceRatio;
    return { x: 0, y: (containerH - height) / 2, width, height };
  }
  const height = containerH;
  const width = containerH * sourceRatio;
  return { x: (containerW - width) / 2, y: 0, width, height };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawCornerBrackets(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  len: number,
  lineWidth: number,
  color: string
) {
  const l = Math.min(len, w * 0.28, h * 0.28);
  if (l < 4) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";

  ctx.beginPath();
  // Top-left
  ctx.moveTo(x, y + l);
  ctx.lineTo(x, y);
  ctx.lineTo(x + l, y);
  // Top-right
  ctx.moveTo(x + w - l, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + l);
  // Bottom-right
  ctx.moveTo(x + w, y + h - l);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w - l, y + h);
  // Bottom-left
  ctx.moveTo(x + l, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + h - l);
  ctx.stroke();
  ctx.restore();
}

function drawAnnotations(params: {
  ctx: CanvasRenderingContext2D;
  targetRect: DrawRect;
  sourceW: number;
  sourceH: number;
  predictions: Prediction[];
  showBoxes: boolean;
  showLabels: boolean;
  showScores: boolean;
  showFill: boolean;
  hoveredIndex: number | null;
  mirrored: boolean;
  canvasW: number;
  canvasH: number;
  scaleFactor: number;
}) {
  const {
    ctx,
    targetRect,
    sourceW,
    sourceH,
    predictions,
    showBoxes,
    showLabels,
    showScores,
    showFill,
    hoveredIndex,
    mirrored,
    canvasW,
    scaleFactor,
  } = params;

  if (!sourceW || !sourceH || predictions.length === 0) return;

  const scaleX = targetRect.width / sourceW;
  const scaleY = targetRect.height / sourceH;
  const fontSize = Math.max(11, Math.min(18, Math.round(12.5 * scaleFactor)));
  const strokeBase = Math.max(1.5, 2 * scaleFactor);

  ctx.font = `600 ${fontSize}px Inter, system-ui, -apple-system, sans-serif`;
  ctx.textBaseline = "top";

  predictions.forEach((pred, idx) => {
    const color = getClassColor(pred.class);
    const active = hoveredIndex === idx;
    const isNormalized =
      pred.coordinateFormat === "normalized_center" ||
      pred.coordinateFormat === "normalized_corner";

    // Convert center-based coords (x, y, width, height) to source pixel top-left coords
    const rawCx = isNormalized ? pred.x * sourceW : pred.x;
    const rawCy = isNormalized ? pred.y * sourceH : pred.y;
    const rawW = isNormalized ? pred.width * sourceW : pred.width;
    const rawH = isNormalized ? pred.height * sourceH : pred.height;

    const mappedW = rawW * scaleX;
    const mappedH = rawH * scaleY;
    let mappedX = targetRect.x + (rawCx - rawW / 2) * scaleX;
    const mappedY = targetRect.y + (rawCy - rawH / 2) * scaleY;

    if (mirrored) {
      mappedX = targetRect.x + targetRect.width - (mappedX - targetRect.x) - mappedW;
    }

    // Optional segmentation polygon
    if (Array.isArray(pred.points) && pred.points.length >= 3) {
      ctx.beginPath();
      pred.points.forEach((pt, pIdx) => {
        const pxRaw = isNormalized ? pt.x * sourceW : pt.x;
        const pyRaw = isNormalized ? pt.y * sourceH : pt.y;
        let px = targetRect.x + pxRaw * scaleX;
        const py = targetRect.y + pyRaw * scaleY;
        if (mirrored) {
          px = targetRect.x + targetRect.width - (px - targetRect.x);
        }
        if (pIdx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      if (showFill) {
        ctx.fillStyle = `${color}${active ? "48" : "24"}`;
        ctx.fill();
      }
      if (showBoxes) {
        ctx.strokeStyle = active ? "#F5F8FC" : color;
        ctx.lineWidth = active ? strokeBase * 1.6 : strokeBase;
        ctx.stroke();
      }
    }

    if (showFill && !pred.points?.length) {
      ctx.fillStyle = `${color}${active ? "36" : "18"}`;
      ctx.fillRect(mappedX, mappedY, mappedW, mappedH);
    }

    if (showBoxes) {
      ctx.strokeStyle = active ? "#F5F8FC" : `${color}CC`;
      ctx.lineWidth = active ? strokeBase * 1.45 : strokeBase;
      ctx.strokeRect(mappedX, mappedY, mappedW, mappedH);

      drawCornerBrackets(
        ctx,
        mappedX,
        mappedY,
        mappedW,
        mappedH,
        Math.max(10, 16 * scaleFactor),
        active ? strokeBase * 2.1 : strokeBase * 1.7,
        active ? "#F5F8FC" : color
      );
    }

    if (showLabels) {
      const pct = `${Math.round(Math.max(0, Math.min(1, pred.confidence)) * 100)}%`;
      const text = showScores ? `${pred.class}  ${pct}` : pred.class;
      const padX = Math.max(7, 8 * scaleFactor);
      const padY = Math.max(3, 4 * scaleFactor);
      const metrics = ctx.measureText(text);
      const pillW = metrics.width + padX * 2;
      const pillH = fontSize + padY * 2;

      const labelX = Math.max(4, Math.min(canvasW - pillW - 4, mappedX));
      const labelY = mappedY - pillH - 4 >= 2 ? mappedY - pillH - 4 : Math.max(4, mappedY + 4);

      // Subtle shadow for readability on bright lab glassware
      ctx.save();
      ctx.shadowColor = "rgba(7, 17, 31, 0.7)";
      ctx.shadowBlur = 8;
      ctx.fillStyle = active ? "#0B1726" : "rgba(7, 17, 31, 0.88)";
      drawRoundedRect(ctx, labelX, labelY, pillW, pillH, 6 * scaleFactor);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = active ? "#F5F8FC" : color;
      ctx.lineWidth = Math.max(1, 1.2 * scaleFactor);
      drawRoundedRect(ctx, labelX, labelY, pillW, pillH, 6 * scaleFactor);
      ctx.stroke();

      // Colored indicator dot inside badge
      ctx.fillStyle = "#F5F8FC";
      ctx.fillText(text, labelX + padX, labelY + padY);
    }
  });
}

export const DetectionCanvas = forwardRef<DetectionCanvasHandle, DetectionCanvasProps>(
  function DetectionCanvas(
    {
      sourceDimensions,
      imageSrc,
      predictions,
      showBoxes,
      showLabels,
      showScores,
      showFill,
      hoveredIndex,
      mirrored = false,
      onImageLoad,
      className,
    },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const imgRef = useRef<HTMLImageElement | null>(null);

    const renderStaticImage = useCallback(() => {
      const canvas = canvasRef.current;
      const img = imgRef.current;
      if (!canvas || !img) return;

      const naturalW = img.naturalWidth || img.width;
      const naturalH = img.naturalHeight || img.height;
      if (!naturalW || !naturalH) return;

      canvas.width = naturalW;
      canvas.height = naturalH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.clearRect(0, 0, naturalW, naturalH);
      ctx.drawImage(img, 0, 0, naturalW, naturalH);

      const coordW = sourceDimensions?.width || naturalW;
      const coordH = sourceDimensions?.height || naturalH;
      const scaleFactor = Math.max(1, Math.min(naturalW, naturalH) / 560);

      drawAnnotations({
        ctx,
        targetRect: { x: 0, y: 0, width: naturalW, height: naturalH },
        sourceW: coordW,
        sourceH: coordH,
        predictions,
        showBoxes,
        showLabels,
        showScores,
        showFill,
        hoveredIndex,
        mirrored: false,
        canvasW: naturalW,
        canvasH: naturalH,
        scaleFactor,
      });
    }, [predictions, showBoxes, showLabels, showScores, showFill, hoveredIndex, sourceDimensions]);

    const renderLiveOverlay = useCallback(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const cssW = Math.round(rect.width);
      const cssH = Math.round(rect.height);
      if (!cssW || !cssH) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);

      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      if (!sourceDimensions || !sourceDimensions.width || !sourceDimensions.height) return;

      const targetRect = computeContainRect(
        cssW,
        cssH,
        sourceDimensions.width,
        sourceDimensions.height
      );

      drawAnnotations({
        ctx,
        targetRect,
        sourceW: sourceDimensions.width,
        sourceH: sourceDimensions.height,
        predictions,
        showBoxes,
        showLabels,
        showScores,
        showFill,
        hoveredIndex,
        mirrored,
        canvasW: cssW,
        canvasH: cssH,
        scaleFactor: 1,
      });
    }, [
      sourceDimensions,
      predictions,
      showBoxes,
      showLabels,
      showScores,
      showFill,
      hoveredIndex,
      mirrored,
    ]);

    useImperativeHandle(ref, () => ({
      exportAnnotatedPng(fileName = "smartlab-detection.png") {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const link = document.createElement("a");
        link.download = fileName;
        link.href = canvas.toDataURL("image/png");
        link.click();
      },
    }));

    // Static image loading
    useEffect(() => {
      if (!imageSrc) {
        imgRef.current = null;
        return;
      }
      const img = new Image();
      img.onload = () => {
        imgRef.current = img;
        onImageLoad?.({
          width: img.naturalWidth || img.width,
          height: img.naturalHeight || img.height,
        });
        renderStaticImage();
      };
      img.src = imageSrc;
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [imageSrc]);

    // Redraw whenever predictions or overlay settings change
    useEffect(() => {
      if (imageSrc) {
        renderStaticImage();
      } else {
        renderLiveOverlay();
      }
    }, [imageSrc, renderStaticImage, renderLiveOverlay]);

    // Keep live overlay synced with container resize
    useEffect(() => {
      if (imageSrc) return;
      const canvas = canvasRef.current;
      if (!canvas || typeof ResizeObserver === "undefined") return;

      const observer = new ResizeObserver(() => {
        renderLiveOverlay();
      });
      observer.observe(canvas);
      return () => observer.disconnect();
    }, [imageSrc, renderLiveOverlay]);

    return (
      <canvas
        ref={canvasRef}
        className={
          className ||
          (imageSrc
            ? "block max-h-[560px] w-full object-contain rounded-xl"
            : "pointer-events-none absolute inset-0 h-full w-full")
        }
      />
    );
  }
);
