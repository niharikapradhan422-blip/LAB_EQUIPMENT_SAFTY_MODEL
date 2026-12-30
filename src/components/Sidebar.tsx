"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BookOpen,
  Camera,
  Cpu,
  History,
  LayoutDashboard,
  Microscope,
  Settings,
  X,
} from "lucide-react";
import { useSmartLab } from "@/components/SmartLabProvider";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/live", label: "Live Detection", icon: Camera, highlight: true },
  { href: "/library", label: "Equipment Library", icon: BookOpen },
  { href: "/history", label: "Detection History", icon: History },
  { href: "/about", label: "About Model", icon: Cpu },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const { mobileSidebarOpen, setMobileSidebarOpen, config, stats } = useSmartLab();

  const renderNavContent = () => (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-white/[0.07] px-5">
        <Link
          href="/"
          onClick={() => setMobileSidebarOpen(false)}
          className="flex items-center gap-3 group"
        >
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#20B8FF]/25 to-[#28D9E8]/10 border border-[#20B8FF]/35 shadow-glow">
            <Microscope className="h-4.5 w-4.5 text-[#28D9E8]" strokeWidth={2.2} />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-[15px] font-semibold tracking-tight text-[#F5F8FC]">
              SmartLab <span className="text-[#20B8FF]">AI</span>
            </span>
            <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[#8FA4B9]">
              Lab Vision System
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-[#8FA4B9] hover:bg-white/5 hover:text-[#F5F8FC]"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Nav links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5" aria-label="Primary navigation">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8FA4B9]/70">
          Workspace
        </p>
        {NAV_ITEMS.map(({ href, label, icon: Icon, highlight }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileSidebarOpen(false)}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150",
                active
                  ? "bg-[#20B8FF]/[0.13] text-[#F5F8FC] border border-[#20B8FF]/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                  : "text-[#8FA4B9] border border-transparent hover:bg-white/[0.04] hover:text-[#F5F8FC]"
              )}
            >
              {active && (
                <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#20B8FF]" />
              )}
              <Icon
                className={cn(
                  "h-4.5 w-4.5 shrink-0 transition-colors",
                  active ? "text-[#20B8FF]" : "text-[#8FA4B9] group-hover:text-[#28D9E8]"
                )}
              />
              <span className="truncate">{label}</span>
              {highlight && !active && (
                <span className="ml-auto inline-flex h-2 w-2 rounded-full bg-[#21D49A]/80" />
              )}
              {href === "/history" && stats.totalScans > 0 && (
                <span className="ml-auto rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-[#8FA4B9]">
                  {stats.totalScans}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom workflow card */}
      <div className="border-t border-white/[0.07] p-3.5">
        <div className="rounded-xl border border-white/[0.08] bg-[#0B1726]/90 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-[#F5F8FC]">
              <Activity className="h-3.5 w-3.5 text-[#20B8FF]" />
              Roboflow Workflow
            </div>
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                config?.configured ? "bg-[#21D49A] shadow-[0_0_8px_#21D49A]" : "bg-amber-400"
              )}
            />
          </div>
          <p className="mt-2 truncate font-mono text-[11px] text-[#28D9E8]">
            {config?.workflow || "laboratory-vgds4"}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-[#8FA4B9]">
            {config?.workspace || "niharikas-workspace-9hhj2"}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col border-r border-white/[0.07] bg-[#081322]/95 backdrop-blur-xl">
        {renderNavContent()}
      </aside>

      {/* Mobile overlay */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-[#040A14]/75 backdrop-blur-sm"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative flex h-full w-72 max-w-[85vw] flex-col border-r border-white/[0.09] bg-[#081322] shadow-2xl">
            {renderNavContent()}
          </aside>
        </div>
      )}
    </>
  );
}
