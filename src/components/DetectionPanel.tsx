"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  Box,
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
  Loader2,
  ScanSearch,
  Sparkles,
  CheckCircle2,
  Layers,
} from "lucide-react";
import type { AppConfig, DetectionErrorCode, DetectionResult, Prediction } from "@/types/detection";
import { getClassColor, matchEquipmentByLabel } from "@/lib/equipment-data";
import { cn, formatConfidence } from "@/lib/utils";

interface DetectionPanelProps {
  result: DetectionResult | null;
  filteredPredictions: Prediction[];
  confidenceThreshold: number;
  isProcessing: boolean;
  isCameraActive: boolean;
  error: string | null;
  errorCode: DetectionErrorCode | null;
  config: AppConfig | null;
  hoveredIndex: number | null;
  onHoverPrediction: (index: number | null) => void;
}

export function DetectionPanel({
  result,
  filteredPredictions,
  confidenceThreshold,
  isProcessing,
  isCameraActive,
  error,
  errorCode,
  config,
  hoveredIndex,
  onHoverPrediction,
}: DetectionPanelProps) {
  const [showRawJson, setShowRawJson] = useState(false);

  const uniqueClasses = Array.from(new Set(filteredPredictions.map((p) => p.class)));
  const totalDetected = filteredPredictions.length;

  const statusBadge = (() => {
    if (errorCode === "MISSING_API_KEY" || (config && !config.configured)) {
      return {
        label: "Config Required",
        cls: "border-amber-400/30 bg-amber-400/10 text-amber-300",
        dot: "bg-amber-400",
      };
    }
    if (error) {
      return {
        label: "Inference Error",
        cls: "border-rose-400/30 bg-rose-400/10 text-rose-300",
        dot: "bg-rose-400",
      };
    }
    if (isProcessing) {
      return {
        label: "Analyzing",
        cls: "border-[#20B8FF]/30 bg-[#20B8FF]/10 text-[#20B8FF]",
        dot: "bg-[#20B8FF] animate-pulse",
      };
    }
    if (totalDetected > 0) {
      return {
        label: "Equipment Detected",
        cls: "border-[#21D49A]/30 bg-[#21D49A]/10 text-[#21D49A]",
        dot: "bg-[#21D49A]",
      };
    }
    if (isCameraActive) {
      return {
        label: "Monitoring",
        cls: "border-[#28D9E8]/30 bg-[#28D9E8]/10 text-[#28D9E8]",
        dot: "bg-[#28D9E8] animate-pulse",
      };
    }
    return {
      label: "Standby",
      cls: "border-white/[0.1] bg-white/[0.04] text-[#8FA4B9]",
      dot: "bg-[#8FA4B9]",
    };
  })();

  const missingConfig = Boolean(config && !config.configured);

  return (
    <section className="glass-panel flex h-full flex-col rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#20B8FF]/12 text-[#20B8FF]">
            <ScanSearch className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#F5F8FC] truncate">
              Detection Results
            </h2>
            <p className="text-[11px] text-[#8FA4B9]">Live AI inference output</p>
          </div>
        </div>
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium",
            statusBadge.cls
          )}
        >
          <span className={cn("h-1.5 w-1.5 rounded-full", statusBadge.dot)} />
          {statusBadge.label}
        </span>
      </div>

      {/* KPI summary row */}
      <div className="grid grid-cols-3 gap-2 border-b border-white/[0.07] bg-[#0B1726]/60 px-4 py-3">
        <div className="rounded-xl border border-white/[0.06] bg-[#101E30]/80 px-3 py-2.5">
          <p className="text-[10px] font-medium uppercase tracking-wider text-[#8FA4B9]">
            Objects
          </p>
          <p className="mt-1 font-mono text-lg font-semibold leading-none text-[#F5F8FC]">
            {totalDetected}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.06] bg-[#101E30]/80 px-3 py-2.5">
          <p className="text-[10px] font-medium uppercase tracking-wider text-[#8FA4B9]">
            Classes
          </p>
          <p className="mt-1 font-mono text-lg font-semibold leading-none text-[#28D9E8]">
            {uniqueClasses.length}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.06] bg-[#101E30]/80 px-3 py-2.5">
          <p className="text-[10px] font-medium uppercase tracking-wider text-[#8FA4B9]">
            Latency
          </p>
          <p className="mt-1 font-mono text-sm font-semibold leading-none text-[#21D49A]">
            {result ? `${result.latencyMs}ms` : "—"}
          </p>
        </div>
      </div>

      {/* Main scrollable content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[280px] max-h-[540px]">
        {/* Configuration warning */}
        {missingConfig && (
          <div className="rounded-xl border border-amber-400/25 bg-amber-400/[0.07] p-3.5 text-xs text-amber-100">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <div className="space-y-1.5">
                <p className="font-semibold text-amber-200">Roboflow API Key Not Configured</p>
                <p className="leading-relaxed text-amber-100/80">
                  {config?.message ||
                    "Set ROBOFLOW_API_KEY in your environment variables to enable real equipment detection."}
                </p>
                <Link
                  href="/settings"
                  className="inline-flex items-center gap-1 font-medium text-[#20B8FF] hover:underline"
                >
                  Open setup guide →
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Runtime error alert */}
        {error && errorCode !== "MISSING_API_KEY" && (
          <div className="rounded-xl border border-rose-400/30 bg-rose-500/[0.08] p-3.5 text-xs text-rose-100">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <div className="space-y-1">
                <p className="font-semibold text-rose-200">Detection Request Failed</p>
                <p className="leading-relaxed text-rose-100/85">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Loading indicator */}
        {isProcessing && (
          <div className="flex items-center gap-3 rounded-xl border border-[#20B8FF]/25 bg-[#20B8FF]/[0.07] px-3.5 py-2.5 text-xs text-[#28D9E8]">
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#20B8FF]" />
            <span>Sending frame to Roboflow workflow...</span>
          </div>
        )}

        {/* Detected equipment list */}
        {totalDetected > 0 ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5 text-[11px] text-[#8FA4B9]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#21D49A]" />
                Detected Equipment List
              </span>
              <span>Min {Math.round(confidenceThreshold * 100)}% conf.</span>
            </div>

            {filteredPredictions.map((pred, idx) => {
              const color = getClassColor(pred.class);
              const meta = matchEquipmentByLabel(pred.class);
              const active = hoveredIndex === idx;
              const pct = Math.max(0, Math.min(100, Math.round(pred.confidence * 100)));

              return (
                <div
                  key={pred.detection_id || `${pred.class}-${idx}-${Math.round(pred.x)}-${Math.round(pred.y)}`}
                  onMouseEnter={() => onHoverPrediction(idx)}
                  onMouseLeave={() => onHoverPrediction(null)}
                  className={cn(
                    "group rounded-xl border p-3.5 transition-all duration-150 cursor-default",
                    active
                      ? "border-[#20B8FF]/50 bg-[#14263C] shadow-[0_0_20px_-8px_rgba(32,184,255,0.45)]"
                      : "border-white/[0.08] bg-[#101E30]/75 hover:border-white/[0.16] hover:bg-[#14263C]/80"
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-white/10"
                        style={{ backgroundColor: color }}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#F5F8FC]">
                          {pred.class}
                        </p>
                        {meta && (
                          <p className="text-[11px] text-[#8FA4B9]">{meta.category}</p>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono text-sm font-semibold text-[#21D49A]">
                        {formatConfidence(pred.confidence)}
                      </span>
                      <p className="text-[10px] text-[#8FA4B9]">Confidence</p>
                    </div>
                  </div>

                  {/* Confidence bar */}
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>

                  {/* Matched library description */}
                  {meta && (
                    <p className="mt-2.5 text-[11px] leading-relaxed text-[#8FA4B9]">
                      {meta.commonUse}
                    </p>
                  )}

                  {/* Bounding box geometry */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-[#8FA4B9]/80">
                    <span className="inline-flex items-center gap-1">
                      <Box className="h-3 w-3 text-[#20B8FF]/70" />
                      cx:{Math.round(pred.x)} cy:{Math.round(pred.y)}
                    </span>
                    <span>
                      {Math.round(pred.width)}×{Math.round(pred.height)}px
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          !isProcessing && (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.1] bg-[#0B1726]/50 px-5 py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.08] bg-[#101E30] text-[#8FA4B9]">
                <Layers className="h-5 w-5" />
              </div>
              <p className="mt-3.5 text-sm font-medium text-[#F5F8FC]">
                No laboratory equipment detected
              </p>
              <p className="mt-1.5 max-w-[240px] text-xs leading-relaxed text-[#8FA4B9]">
                No laboratory equipment detected. Place an object in front of the camera.
              </p>
              {result && result.totalObjects > 0 && filteredPredictions.length === 0 && (
                <p className="mt-3 rounded-lg border border-amber-400/20 bg-amber-400/[0.06] px-2.5 py-1.5 text-[11px] text-amber-200">
                  {result.totalObjects} raw object(s) hidden by the{" "}
                  {Math.round(confidenceThreshold * 100)}% confidence filter.
                </p>
              )}
            </div>
          )
        )}

        {/* Unique classes chip strip */}
        {uniqueClasses.length > 0 && (
          <div className="rounded-xl border border-white/[0.06] bg-[#0B1726]/70 p-3">
            <p className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#8FA4B9]">
              <Sparkles className="h-3 w-3 text-[#28D9E8]" />
              Unique Classes Found
            </p>
            <div className="flex flex-wrap gap-1.5">
              {uniqueClasses.map((label) => {
                const count = filteredPredictions.filter((p) => p.class === label).length;
                return (
                  <span
                    key={label}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.09] bg-[#101E30] px-2.5 py-1 text-[11px] font-medium text-[#F5F8FC]"
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: getClassColor(label) }}
                    />
                    {label}
                    <span className="font-mono text-[#8FA4B9]">×{count}</span>
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Footer: Raw Workflow Schema Inspector */}
      {result && (
        <div className="border-t border-white/[0.07] bg-[#0B1726]/80 px-4 py-2.5">
          <button
            type="button"
            onClick={() => setShowRawJson((v) => !v)}
            className="flex w-full items-center justify-between text-[11px] font-medium text-[#8FA4B9] hover:text-[#F5F8FC] transition-colors"
          >
            <span className="inline-flex items-center gap-1.5">
              <Code2 className="h-3.5 w-3.5 text-[#20B8FF]" />
              Inspect Raw Roboflow Response
              {result.schemaInfo?.predictionPaths?.length ? (
                <span className="rounded bg-[#20B8FF]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#28D9E8]">
                  {result.schemaInfo.predictionPaths.length} path
                  {result.schemaInfo.predictionPaths.length > 1 ? "s" : ""}
                </span>
              ) : null}
            </span>
            {showRawJson ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          {showRawJson && (
            <div className="mt-2.5 space-y-2 pb-1">
              {result.schemaInfo && (
                <div className="flex flex-wrap gap-2 text-[10px] font-mono text-[#8FA4B9]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3 text-[#21D49A]" />
                    API: {result.latencyMs}ms
                    {result.modelTimeMs ? ` · Model: ${result.modelTimeMs}ms` : ""}
                  </span>
                  {result.image && (
                    <span>
                      Frame: {result.image.width}×{result.image.height}
                    </span>
                  )}
                  {result.schemaInfo.predictionPaths.length > 0 && (
                    <span className="truncate text-[#28D9E8]">
                      Paths: {result.schemaInfo.predictionPaths.join(", ")}
                    </span>
                  )}
                </div>
              )}
              <pre className="max-h-48 overflow-auto rounded-lg border border-white/[0.08] bg-[#07111F] p-2.5 font-mono text-[10px] leading-relaxed text-[#8FA4B9]">
                {JSON.stringify(result.raw, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
