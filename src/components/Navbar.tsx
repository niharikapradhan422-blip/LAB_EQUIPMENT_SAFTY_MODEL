"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  CloudOff,
  Loader2,
  Menu,
  Microscope,
  Radio,
  RefreshCw,
  User,
  AlertTriangle,
} from "lucide-react";
import { useSmartLab } from "@/components/SmartLabProvider";
import { cn } from "@/lib/utils";

export function Navbar() {
  const {
    config,
    configLoading,
    refreshConfig,
    systemStatus,
    setMobileSidebarOpen,
    stats,
  } = useSmartLab();
  const [profileOpen, setProfileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const statusMeta = (() => {
    switch (systemStatus) {
      case "live":
        return {
          label: "Camera Live",
          dot: "bg-[#21D49A] animate-pulse",
          cls: "border-[#21D49A]/30 bg-[#21D49A]/10 text-[#21D49A]",
        };
      case "processing":
        return {
          label: "Analyzing Frame",
          dot: "bg-[#20B8FF] animate-pulse",
          cls: "border-[#20B8FF]/30 bg-[#20B8FF]/10 text-[#20B8FF]",
        };
      case "error":
        return {
          label: "Attention Needed",
          dot: "bg-rose-400",
          cls: "border-rose-400/30 bg-rose-400/10 text-rose-300",
        };
      case "unconfigured":
        return {
          label: "Setup Required",
          dot: "bg-amber-400",
          cls: "border-amber-400/30 bg-amber-400/10 text-amber-300",
        };
      default:
        return {
          label: "System Ready",
          dot: "bg-[#28D9E8]",
          cls: "border-white/[0.1] bg-white/[0.04] text-[#F5F8FC]",
        };
    }
  })();

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-white/[0.07] bg-[#07111F]/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      {/* Left: Mobile trigger + mobile brand */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(true)}
          className="lg:hidden rounded-lg border border-white/[0.08] bg-white/[0.03] p-2 text-[#8FA4B9] hover:text-[#F5F8FC] hover:bg-white/[0.06]"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <Link href="/" className="flex lg:hidden items-center gap-2">
          <Microscope className="h-5 w-5 text-[#28D9E8]" />
          <span className="text-sm font-semibold text-[#F5F8FC]">
            SmartLab <span className="text-[#20B8FF]">AI</span>
          </span>
        </Link>

        {/* System Status Pill */}
        <div
          className={cn(
            "hidden sm:inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
            statusMeta.cls
          )}
        >
          <span className={cn("h-2 w-2 rounded-full", statusMeta.dot)} />
          <span>{statusMeta.label}</span>
        </div>
      </div>

      {/* Right: Roboflow connection status + profile button */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <Link
          href="/settings"
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-all",
            configLoading
              ? "border-white/[0.1] bg-white/[0.04] text-[#8FA4B9]"
              : config?.configured
                ? "border-[#21D49A]/25 bg-[#21D49A]/[0.08] text-[#21D49A] hover:bg-[#21D49A]/[0.14]"
                : "border-amber-400/25 bg-amber-400/[0.08] text-amber-300 hover:bg-amber-400/[0.14]"
          )}
          title={config?.message || "Checking Roboflow configuration"}
        >
          {configLoading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span className="hidden md:inline">Checking Roboflow...</span>
            </>
          ) : config?.configured ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Roboflow Connected</span>
              <span className="sm:hidden">Connected</span>
            </>
          ) : config ? (
            <>
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">API Key Missing</span>
              <span className="sm:hidden">Key Missing</span>
            </>
          ) : (
            <>
              <CloudOff className="h-3.5 w-3.5 shrink-0" />
              <span>Offline</span>
            </>
          )}
        </Link>

        {/* User / Session popover */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.1] bg-[#101E30] text-[#8FA4B9] transition-colors hover:border-[#20B8FF]/40 hover:text-[#F5F8FC]"
            aria-label="Open workspace session menu"
          >
            <User className="h-4 w-4" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-white/[0.1] bg-[#0B1726]/98 p-4 shadow-2xl backdrop-blur-xl">
              <div className="flex items-center gap-3 pb-3 border-b border-white/[0.07]">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#20B8FF]/15 text-[#20B8FF]">
                  <Radio className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#F5F8FC]">Lab Operator</p>
                  <p className="truncate text-xs text-[#8FA4B9]">
                    SmartLab AI Browser Session
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 py-3 text-xs">
                <div className="rounded-lg border border-white/[0.06] bg-[#101E30]/70 p-2.5">
                  <p className="text-[#8FA4B9]">Total Scans</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-[#F5F8FC]">
                    {stats.totalScans}
                  </p>
                </div>
                <div className="rounded-lg border border-white/[0.06] bg-[#101E30]/70 p-2.5">
                  <p className="text-[#8FA4B9]">Objects Found</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-[#28D9E8]">
                    {stats.totalDetections}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    void refreshConfig();
                    setProfileOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#8FA4B9] hover:bg-white/[0.05] hover:text-[#F5F8FC]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh Roboflow Status
                </button>
                <Link
                  href="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#F5F8FC] bg-white/[0.04] hover:bg-white/[0.08]"
                >
                  Open Settings &amp; Diagnostics
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
