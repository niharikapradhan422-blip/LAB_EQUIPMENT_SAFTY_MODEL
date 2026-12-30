"use client";

import { useRef, useState } from "react";
import { ArrowRight, Camera, ShieldCheck, Sparkles, Upload } from "lucide-react";
import { StatsCards } from "@/components/StatsCards";
import { LiveCamera } from "@/components/LiveCamera";
import { useSmartLab } from "@/components/SmartLabProvider";

export function Dashboard() {
  const { config } = useSmartLab();
  const studioRef = useRef<HTMLDivElement | null>(null);
  const [uploadTrigger, setUploadTrigger] = useState(0);

  const scrollToStudio = () => {
    studioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0B1726]/90 hero-ambient p-6 sm:p-9 lg:p-11">
        <div className="pointer-events-none absolute inset-0 lab-grid-bg opacity-60" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#20B8FF]/[0.09] blur-3xl" />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#20B8FF]/25 bg-[#20B8FF]/[0.08] px-3 py-1 text-xs font-medium text-[#28D9E8]">
              <Sparkles className="h-3.5 w-3.5" />
              Powered by Roboflow Computer Vision
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-[#F5F8FC] sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
              Make Your Laboratory Smarter with{" "}
              <span className="bg-gradient-to-r from-[#20B8FF] to-[#28D9E8] bg-clip-text text-transparent">
                AI
              </span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-[#8FA4B9] sm:text-base">
              Identify laboratory equipment instantly using intelligent computer vision.
              Stream your webcam or upload an image to run real-time detection with bounding
              boxes, labels, and confidence scores.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={scrollToStudio}
                className="inline-flex items-center gap-2 rounded-xl bg-[#20B8FF] px-5 py-3 text-sm font-semibold text-[#07111F] shadow-glow transition-all hover:bg-[#38C3FF]"
              >
                <Camera className="h-4 w-4" />
                Start Live Detection
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setUploadTrigger((n) => n + 1);
                  scrollToStudio();
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-[#101E30]/90 px-5 py-3 text-sm font-semibold text-[#F5F8FC] transition-colors hover:border-[#20B8FF]/40 hover:bg-[#14263C]"
              >
                <Upload className="h-4 w-4 text-[#28D9E8]" />
                Upload an Image
              </button>
            </div>
          </div>

          {/* Right: Compact Architecture Badge */}
          <div className="hidden lg:block w-80 shrink-0 rounded-2xl border border-white/[0.08] bg-[#07111F]/75 p-5 backdrop-blur-md space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8FA4B9]">
                Active Endpoint
              </span>
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                  config?.configured ? "text-[#21D49A]" : "text-amber-300"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    config?.configured ? "bg-[#21D49A]" : "bg-amber-400"
                  }`}
                />
                {config?.configured ? "Ready" : "Key Needed"}
              </span>
            </div>

            <div className="space-y-2 rounded-xl border border-white/[0.06] bg-[#0B1726]/80 p-3 font-mono text-[11px]">
              <div className="flex justify-between gap-2">
                <span className="text-[#8FA4B9]">Workspace</span>
                <span className="truncate text-[#F5F8FC]">
                  {config?.workspace || "niharikas-workspace-9hhj2"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#8FA4B9]">Workflow</span>
                <span className="truncate text-[#28D9E8]">
                  {config?.workflow || "laboratory-vgds4"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#8FA4B9]">Inference</span>
                <span className="text-[#21D49A]">Server-side /api/detect</span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[#8FA4B9]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#21D49A]" />
              <span>API key secured server-side via Bearer auth.</span>
            </div>
          </div>
        </div>
      </section>

      {/* Real Statistics Cards */}
      <section aria-label="Detection statistics">
        <StatsCards />
      </section>

      {/* Embedded Live Detection Workspace */}
      <section ref={studioRef} id="live-studio" className="scroll-mt-24">
        <LiveCamera compactHeader externalUploadTrigger={uploadTrigger} />
      </section>
    </div>
  );
}
