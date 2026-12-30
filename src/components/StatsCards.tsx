"use client";

import { Activity, Clock, Layers, ScanLine } from "lucide-react";
import { useSmartLab } from "@/components/SmartLabProvider";
import { cn, formatRelativeTime } from "@/lib/utils";

export function StatsCards() {
  const { stats, config, configLoading, systemStatus } = useSmartLab();

  const lastLabel = stats.lastDetection
    ? Object.keys(stats.lastDetection.classCounts)[0] ||
      (stats.lastDetection.totalObjects === 0 ? "No objects found" : "Scan complete")
    : "No detections yet";

  const statusText = (() => {
    if (configLoading) return "Checking...";
    if (!config?.configured) return "Setup Required";
    if (systemStatus === "live") return "Live Scanning";
    if (systemStatus === "processing") return "Processing";
    if (systemStatus === "error") return "Error";
    return "Online";
  })();

  const statusSub = (() => {
    if (configLoading) return "Verifying Roboflow workflow";
    if (!config?.configured) return "Add ROBOFLOW_API_KEY";
    return config.workflow;
  })();

  const cards = [
    {
      label: "Total Detections",
      value: stats.totalDetections.toString(),
      sub:
        stats.totalScans > 0
          ? `Across ${stats.totalScans} saved scan${stats.totalScans === 1 ? "" : "s"}`
          : "Run live scan or upload image",
      icon: ScanLine,
      accent: "text-[#20B8FF]",
      iconBg: "bg-[#20B8FF]/12 border-[#20B8FF]/20",
    },
    {
      label: "Unique Equipment Identified",
      value: stats.uniqueEquipmentCount.toString(),
      sub:
        stats.uniqueEquipmentCount > 0
          ? Object.keys(stats.detectedClassCounts).slice(0, 2).join(", ") +
            (stats.uniqueEquipmentCount > 2 ? ` +${stats.uniqueEquipmentCount - 2}` : "")
          : "No classes detected yet",
      icon: Layers,
      accent: "text-[#28D9E8]",
      iconBg: "bg-[#28D9E8]/12 border-[#28D9E8]/20",
    },
    {
      label: "Last Detection",
      value: stats.lastDetection ? formatRelativeTime(stats.lastDetection.timestamp) : "—",
      sub: lastLabel,
      icon: Clock,
      accent: "text-[#F5F8FC]",
      iconBg: "bg-white/[0.06] border-white/[0.1]",
    },
    {
      label: "AI System Status",
      value: statusText,
      sub: statusSub,
      icon: Activity,
      accent: config?.configured ? "text-[#21D49A]" : "text-amber-300",
      iconBg: config?.configured
        ? "bg-[#21D49A]/12 border-[#21D49A]/25"
        : "bg-amber-400/12 border-amber-400/25",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="glass-card group rounded-2xl p-5 transition-all duration-200 hover:border-[#20B8FF]/25 hover:bg-[#14263C]/70"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#8FA4B9]">{card.label}</p>
                <p
                  className={cn(
                    "mt-2 font-mono text-2xl font-semibold tracking-tight",
                    card.accent
                  )}
                >
                  {card.value}
                </p>
              </div>
              <div
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
                  card.iconBg
                )}
              >
                <Icon className={cn("h-5 w-5", card.accent)} />
              </div>
            </div>
            <p className="mt-3 truncate text-xs text-[#8FA4B9]">{card.sub}</p>
          </div>
        );
      })}
    </div>
  );
}
