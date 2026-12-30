"use client";

import {
  ArrowRight,
  Box,
  Camera,
  Cpu,
  Image as ImageIcon,
  Layers,
  MonitorCheck,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useSmartLab } from "@/components/SmartLabProvider";

const PIPELINE_STEPS = [
  {
    step: "01",
    title: "Camera",
    detail: "Live webcam feed via MediaDevices API or user-uploaded image (JPG, PNG, WEBP).",
    icon: Camera,
    color: "text-[#20B8FF]",
    bg: "bg-[#20B8FF]/12 border-[#20B8FF]/25",
  },
  {
    step: "02",
    title: "Image Processing",
    detail: "Canvas captures a frame, resizes cleanly, and posts FormData to /api/detect as Base64.",
    icon: ImageIcon,
    color: "text-[#28D9E8]",
    bg: "bg-[#28D9E8]/12 border-[#28D9E8]/25",
  },
  {
    step: "03",
    title: "Roboflow AI",
    detail: "Server route invokes serverless workflow with Authorization Bearer header and caching.",
    icon: Cpu,
    color: "text-[#20B8FF]",
    bg: "bg-[#20B8FF]/12 border-[#20B8FF]/25",
  },
  {
    step: "04",
    title: "Object Detection",
    detail: "Adaptive parser extracts classes, confidence scores, and coordinates from the real JSON.",
    icon: Box,
    color: "text-[#21D49A]",
    bg: "bg-[#21D49A]/12 border-[#21D49A]/25",
  },
  {
    step: "05",
    title: "Results Visualization",
    detail: "HTML5 Canvas overlays bounding boxes over video or image while results update live.",
    icon: MonitorCheck,
    color: "text-[#28D9E8]",
    bg: "bg-[#28D9E8]/12 border-[#28D9E8]/25",
  },
];

export function ModelInformation() {
  const { config, stats } = useSmartLab();
  const observedLabels = Object.keys(stats.detectedClassCounts);

  const specs = [
    { label: "Project", value: "Laboratory Equipment Detection" },
    { label: "Platform", value: "Roboflow" },
    { label: "Workspace", value: config?.workspace || "niharikas-workspace-9hhj2", mono: true },
    { label: "Workflow", value: config?.workflow || "laboratory-vgds4", mono: true },
    { label: "Model Type", value: "Object Detection" },
    { label: "Input", value: "Camera Image / Uploaded Image" },
    { label: "Output", value: "Equipment Class + Confidence + Bounding Box" },
    { label: "API Endpoint", value: "POST https://serverless.roboflow.com/{workspace}/workflows/{workflow}", mono: true },
  ];

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 text-xs font-medium text-[#28D9E8]">
          <Cpu className="h-3.5 w-3.5" />
          Computer Vision Architecture
        </div>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#F5F8FC] sm:text-3xl">
          About Model
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[#8FA4B9]">
          Technical specification and end-to-end inference pipeline powering SmartLab AI.
        </p>
      </div>

      {/* Visual Detection Pipeline */}
      <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#F5F8FC]">Detection Pipeline</h2>
            <p className="text-xs text-[#8FA4B9]">
              Camera → Image Processing → Roboflow AI → Object Detection → Results Visualization
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#21D49A]/25 bg-[#21D49A]/10 px-3 py-1 text-[11px] font-medium text-[#21D49A] self-start">
            <ShieldCheck className="h-3.5 w-3.5" />
            Serverless · Zero Python Backend
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-5 md:gap-2 items-stretch">
          {PIPELINE_STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="relative flex items-stretch gap-2">
                <div className="flex flex-1 flex-col rounded-2xl border border-white/[0.08] bg-[#0B1726]/90 p-4 transition-colors hover:border-[#20B8FF]/30">
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl border ${item.bg}`}
                    >
                      <Icon className={`h-4.5 w-4.5 ${item.color}`} />
                    </div>
                    <span className="font-mono text-[11px] text-[#8FA4B9]/60">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-3.5 text-sm font-semibold text-[#F5F8FC]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#8FA4B9]">
                    {item.detail}
                  </p>
                </div>

                {idx < PIPELINE_STEPS.length - 1 && (
                  <div className="hidden md:flex items-center justify-center text-[#20B8FF]/55 shrink-0">
                    <ArrowRight className="h-4 w-4" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Model Specifications + Security */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="glass-card rounded-2xl p-6 lg:col-span-8">
          <h2 className="text-base font-semibold text-[#F5F8FC] flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#20B8FF]" />
            Model Specifications
          </h2>
          <dl className="mt-4 divide-y divide-white/[0.06]">
            {specs.map((row) => (
              <div
                key={row.label}
                className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
              >
                <dt className="text-xs font-medium text-[#8FA4B9] shrink-0">{row.label}</dt>
                <dd
                  className={`text-xs sm:text-right text-[#F5F8FC] break-all ${
                    row.mono ? "font-mono text-[#28D9E8]" : "font-medium"
                  }`}
                >
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="glass-card rounded-2xl p-6 lg:col-span-4 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[#F5F8FC] flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#21D49A]" />
              Security Design
            </h2>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#8FA4B9]">
              <li>
                • <strong className="text-[#F5F8FC]">No client secrets:</strong> Roboflow API key is
                strictly server-side and never prefixed with{" "}
                <span className="font-mono text-[#28D9E8]">NEXT_PUBLIC_</span>.
              </li>
              <li>
                • <strong className="text-[#F5F8FC]">Bearer authentication:</strong> Requests proxy
                through <span className="font-mono text-[#28D9E8]">/api/detect</span> using{" "}
                <span className="font-mono text-[#28D9E8]">Authorization: Bearer</span>.
              </li>
              <li>
                • <strong className="text-[#F5F8FC]">Schema-adaptive parser:</strong> Reads exact
                output keys and bounding-box dimensions from the real Roboflow workflow response.
              </li>
            </ul>
          </div>

          <div className="border-t border-white/[0.07] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#28D9E8] flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              Observed Model Classes
            </h3>
            {observedLabels.length > 0 ? (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {observedLabels.map((label) => (
                  <span
                    key={label}
                    className="rounded-full border border-[#21D49A]/25 bg-[#21D49A]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#21D49A]"
                  >
                    {label}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-[#8FA4B9]">
                No detections recorded yet. Run an inference scan to see the exact class labels
                emitted by your trained workflow.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
