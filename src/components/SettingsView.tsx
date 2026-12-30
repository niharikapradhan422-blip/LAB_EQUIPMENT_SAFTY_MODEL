"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  RefreshCw,
  RotateCcw,
  Settings as SettingsIcon,
  Shield,
  Sliders,
} from "lucide-react";
import { useSmartLab } from "@/components/SmartLabProvider";
import { cn } from "@/lib/utils";

const INTERVAL_OPTIONS = [
  { value: 1000, label: "1.0s (Faster)" },
  { value: 1500, label: "1.5s (Balanced)" },
  { value: 2000, label: "2.0s (Conservative)" },
  { value: 3000, label: "3.0s (Low Bandwidth)" },
];

export function SettingsView() {
  const { config, configLoading, refreshConfig, settings, updateSettings, resetSettings } =
    useSmartLab();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#28D9E8]">
            <SettingsIcon className="h-3.5 w-3.5" />
            Configuration &amp; Preferences
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#F5F8FC] sm:text-3xl">
            Settings
          </h1>
          <p className="mt-1 text-sm text-[#8FA4B9]">
            Inspect server-side Roboflow workflow connectivity and customize live detection
            behavior.
          </p>
        </div>

        <button
          type="button"
          onClick={resetSettings}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-white/[0.1] bg-[#0B1726] px-3.5 py-2 text-xs font-medium text-[#8FA4B9] hover:text-[#F5F8FC] sm:self-auto"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Preferences
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Roboflow Connection Diagnostics */}
        <section className="glass-panel rounded-2xl p-6 lg:col-span-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#F5F8FC] flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#20B8FF]" />
              Roboflow Workflow Connection
            </h2>
            <button
              type="button"
              onClick={() => void refreshConfig()}
              disabled={configLoading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#101E30] px-2.5 py-1.5 text-[11px] font-medium text-[#F5F8FC] hover:border-[#20B8FF]/35 disabled:opacity-50"
            >
              <RefreshCw className={cn("h-3 w-3", configLoading && "animate-spin")} />
              Re-check
            </button>
          </div>

          <div
            className={cn(
              "flex items-start gap-3 rounded-xl border p-4 text-xs",
              config?.configured
                ? "border-[#21D49A]/25 bg-[#21D49A]/[0.07] text-[#21D49A]"
                : "border-amber-400/25 bg-amber-400/[0.07] text-amber-200"
            )}
          >
            {config?.configured ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <div className="space-y-1">
              <p className="font-semibold">
                {configLoading
                  ? "Checking server environment..."
                  : config?.configured
                    ? "Environment Ready for Inference"
                    : "API Key Configuration Required"}
              </p>
              <p className="text-[11px] opacity-85">
                {config?.message ||
                  "Server configuration is verified through GET /api/config without exposing secrets."}
              </p>
            </div>
          </div>

          <dl className="divide-y divide-white/[0.06] text-xs">
            <div className="flex justify-between py-2.5">
              <dt className="text-[#8FA4B9]">API Base URL</dt>
              <dd className="font-mono text-[#F5F8FC]">
                {config?.apiUrl || "https://serverless.roboflow.com"}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[#8FA4B9]">ROBOFLOW_WORKSPACE</dt>
              <dd className="font-mono text-[#28D9E8]">
                {config?.workspace || "niharikas-workspace-9hhj2"}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[#8FA4B9]">ROBOFLOW_WORKFLOW</dt>
              <dd className="font-mono text-[#28D9E8]">
                {config?.workflow || "laboratory-vgds4"}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[#8FA4B9]">ROBOFLOW_API_KEY</dt>
              <dd className="font-mono text-[#F5F8FC]">
                {config?.hasApiKey ? "•••••••• (Configured)" : "Not Set"}
              </dd>
            </div>
          </dl>

          <div className="rounded-xl border border-white/[0.07] bg-[#07111F] p-4 text-[11px] space-y-2">
            <p className="font-semibold text-[#F5F8FC]">
              Environment Variables (Local &amp; Vercel)
            </p>
            <pre className="overflow-x-auto font-mono leading-relaxed text-[#28D9E8]">
{`ROBOFLOW_API_KEY=your_private_api_key
ROBOFLOW_WORKSPACE=niharikas-workspace-9hhj2
ROBOFLOW_WORKFLOW=laboratory-vgds4`}
            </pre>
            <p className="text-[#8FA4B9]">
              Never use <span className="font-mono text-[#F5F8FC]">NEXT_PUBLIC_</span> for your
              API key.
            </p>
          </div>
        </section>

        {/* Live Detection & Display Preferences */}
        <section className="glass-panel rounded-2xl p-6 lg:col-span-6 space-y-6">
          <div>
            <h2 className="text-base font-semibold text-[#F5F8FC] flex items-center gap-2">
              <Sliders className="h-4 w-4 text-[#28D9E8]" />
              Live Inference Controls
            </h2>

            <div className="mt-4 space-y-5">
              {/* Capture interval */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-[#F5F8FC]">
                  Auto-Detection Capture Interval
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {INTERVAL_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateSettings({ captureIntervalMs: opt.value })}
                      className={cn(
                        "rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors",
                        settings.captureIntervalMs === opt.value
                          ? "border-[#20B8FF]/40 bg-[#20B8FF]/15 text-[#F5F8FC]"
                          : "border-white/[0.08] bg-[#0B1726] text-[#8FA4B9] hover:text-[#F5F8FC]"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#8FA4B9]">
                  Overlapping requests are prevented automatically regardless of interval.
                </p>
              </div>

              {/* Confidence threshold */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#F5F8FC]">
                    Minimum Confidence Filter
                  </span>
                  <span className="font-mono text-[#21D49A]">
                    {Math.round(settings.confidenceThreshold * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={95}
                  step={5}
                  value={Math.round(settings.confidenceThreshold * 100)}
                  onChange={(e) =>
                    updateSettings({
                      confidenceThreshold: Number(e.target.value) / 100,
                    })
                  }
                  className="w-full accent-[#20B8FF]"
                />
                <p className="text-[11px] text-[#8FA4B9]">
                  Filters displayed bounding boxes and result cards client-side without hiding
                  the raw JSON response.
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-white/[0.07] pt-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#F5F8FC] flex items-center gap-2">
              <Eye className="h-4 w-4 text-[#20B8FF]" />
              Overlay &amp; Storage Preferences
            </h3>

            {(
              [
                ["showBoxes", "Show bounding boxes", "Render corner-bracket boxes around detected objects."],
                ["showLabels", "Show class labels", "Display equipment label pill above each box."],
                ["showScores", "Show confidence scores", "Include percentage confidence inside label badges."],
                ["showFill", "Subtle box fill tint", "Light translucent fill inside detected regions."],
                ["mirrorCamera", "Mirror front camera", "Flip selfie webcam preview horizontally."],
                ["autoSaveHistory", "Save uploaded & captured scans", "Record detection results locally in browser storage."],
                ["autoSaveCameraDetections", "Save live camera detections", "Persist live frames that detect at least one object."],
              ] as const
            ).map(([key, title, desc]) => {
              const checked = settings[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => updateSettings({ [key]: !checked })}
                  className="flex w-full items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-[#0B1726]/70 px-4 py-3 text-left transition-colors hover:border-white/[0.14]"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#F5F8FC]">{title}</p>
                    <p className="text-[11px] text-[#8FA4B9]">{desc}</p>
                  </div>
                  <span
                    className={cn(
                      "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
                      checked ? "bg-[#20B8FF]" : "bg-white/[0.14]"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform",
                        checked ? "translate-x-4.5" : "translate-x-1"
                      )}
                      style={{
                        transform: checked ? "translateX(18px)" : "translateX(3px)",
                      }}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
