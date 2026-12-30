"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpen, CheckCircle2, Info, LoaderCircle, Search, X } from "lucide-react";
import { matchEquipmentByLabel } from "@/lib/equipment-data";
import { useSmartLab } from "@/components/SmartLabProvider";
import type { EquipmentInfo } from "@/types/detection";
import { cn } from "@/lib/utils";

function EquipmentImage({ item, large = false }: { item: EquipmentInfo; large?: boolean }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={item.image}
        alt={item.name}
        className="h-full w-full object-cover"
        loading={large ? "eager" : "lazy"}
      />
    </>
  );
}

export function EquipmentLibrary() {
  const { stats } = useSmartLab();
  const [equipment, setEquipment] = useState<EquipmentInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedItem, setSelectedItem] = useState<EquipmentInfo | null>(null);

  const loadEquipment = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const response = await fetch("/api/equipment", { cache: "no-store", signal });
      if (!response.ok) throw new Error(`Equipment API returned HTTP ${response.status}.`);
      const data: unknown = await response.json();
      if (!Array.isArray(data)) throw new Error("Equipment API returned an invalid response.");
      setEquipment(data as EquipmentInfo[]);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setLoadError(error instanceof Error ? error.message : "Unable to load equipment.");
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadEquipment(controller.signal);
    return () => controller.abort();
  }, [loadEquipment]);

  const categories = useMemo(() => {
    const set = new Set(equipment.map((i) => i.category));
    return ["All", ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [equipment]);

  // Map actual detected classes from history onto library items
  const detectedCountsByItemId = useMemo(() => {
    const map: Record<string, number> = {};
    for (const [label, count] of Object.entries(stats.detectedClassCounts)) {
      const match = matchEquipmentByLabel(label);
      if (match) {
        map[match.id] = (map[match.id] || 0) + count;
      }
    }
    return map;
  }, [stats.detectedClassCounts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return equipment
      .filter((item) => {
        const catOk = selectedCategory === "All" || item.category === selectedCategory;
        if (!catOk) return false;
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.commonUse.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [equipment, search, selectedCategory]);

  const observedClasses = Object.entries(stats.detectedClassCounts).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#28D9E8]">
            <BookOpen className="h-3.5 w-3.5" />
            Educational Reference Guide
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#F5F8FC] sm:text-3xl">
            Equipment Library
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#8FA4B9]">
            Reference cards for common laboratory instruments. When your Roboflow model detects a
            matching class, SmartLab AI links its description directly inside the results panel.
          </p>
        </div>
      </div>

      {/* Important honesty disclaimer */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#20B8FF]/20 bg-[#20B8FF]/[0.06] px-4 py-3.5 text-xs text-[#F5F8FC]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#20B8FF]" />
        <p className="leading-relaxed text-[#8FA4B9]">
          <strong className="text-[#F5F8FC]">Model Class Notice:</strong> These entries provide
          educational descriptions for common laboratory glassware and instruments. The exact
          classes supported for detection are determined solely by your custom-trained Roboflow
          workflow (<span className="font-mono text-[#28D9E8]">laboratory-vgds4</span>).
        </p>
      </div>

      {/* Observed real classes from history (only if any exist) */}
      {observedClasses.length > 0 && (
        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#F5F8FC] mb-2.5 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#21D49A]" />
            Classes Observed From Your Live Detections
          </p>
          <div className="flex flex-wrap gap-2">
            {observedClasses.map(([label, count]) => (
              <span
                key={label}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#21D49A]/25 bg-[#21D49A]/10 px-3 py-1 text-xs font-medium text-[#21D49A]"
              >
                {label}
                <span className="font-mono text-[11px] opacity-80">×{count}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Search and Category Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8FA4B9]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search equipment name or use..."
            className="w-full rounded-xl border border-white/[0.1] bg-[#0B1726] py-2.5 pl-10 pr-4 text-sm text-[#F5F8FC] placeholder:text-[#8FA4B9]/60 focus:border-[#20B8FF]/50 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                selectedCategory === cat
                  ? "border-[#20B8FF]/35 bg-[#20B8FF]/15 text-[#F5F8FC]"
                  : "border-white/[0.08] bg-[#0B1726] text-[#8FA4B9] hover:text-[#F5F8FC]"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs text-[#8FA4B9]" aria-live="polite">
        Showing <span className="font-semibold text-[#F5F8FC]">{filtered.length}</span> of{" "}
        <span className="font-semibold text-[#F5F8FC]">{equipment.length}</span> equipment items
        <span className="text-[#20B8FF]"> · Sorted alphabetically</span>
      </p>

      {/* Equipment Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {!isLoading &&
          !loadError &&
          filtered.map((item) => {
            const observedCount = detectedCountsByItemId[item.id] || 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedItem(item)}
                className="group glass-card flex flex-col overflow-hidden rounded-2xl text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#20B8FF]/35 hover:shadow-glow"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0B1726]">
                  <div className="h-full w-full transition-transform duration-300 group-hover:scale-105">
                    <EquipmentImage item={item} />
                  </div>
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07111F]/80 via-transparent to-transparent" />
                  <span className="absolute left-3 top-3 rounded-full border border-white/[0.12] bg-[#07111F]/80 px-2.5 py-0.5 text-[10px] font-medium text-[#28D9E8] backdrop-blur-md">
                    {item.category}
                  </span>
                  {observedCount > 0 && (
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-[#21D49A]/35 bg-[#07111F]/85 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#21D49A] backdrop-blur-md">
                      <CheckCircle2 className="h-3 w-3" />
                      {observedCount}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-[#F5F8FC]">{item.name}</h3>
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#8FA4B9]">
                    {item.description}
                  </p>
                  <div className="mt-4 border-t border-white/[0.06] pt-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#20B8FF]">
                      Common Lab Use
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-[#F5F8FC]/85">
                      {item.commonUse}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
      </div>

      {isLoading && (
        <div className="glass-card flex items-center justify-center gap-2 rounded-2xl p-10 text-sm text-[#8FA4B9]">
          <LoaderCircle className="h-4 w-4 animate-spin text-[#28D9E8]" />
          Loading equipment library…
        </div>
      )}

      {loadError && (
        <div className="glass-card rounded-2xl p-8 text-center">
          <p className="text-sm font-medium text-[#F5F8FC]">Could not load equipment</p>
          <p className="mt-1 text-xs text-[#8FA4B9]">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadEquipment()}
            className="mt-4 rounded-lg border border-[#20B8FF]/35 bg-[#20B8FF]/10 px-3 py-2 text-xs font-medium text-[#28D9E8] hover:bg-[#20B8FF]/20"
          >
            Try again
          </button>
        </div>
      )}

      {!isLoading && !loadError && filtered.length === 0 && (
        <div className="glass-card rounded-2xl p-10 text-center">
          <p className="text-sm font-medium text-[#F5F8FC]">No matching equipment found</p>
          <p className="mt-1 text-xs text-[#8FA4B9]">
            Try clearing your search or selecting a different category.
          </p>
        </div>
      )}

      {/* Detail modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040A14]/80 p-4 backdrop-blur-sm"
          onClick={() => setSelectedItem(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="equipment-detail-title"
            className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/[0.12] bg-[#0B1726] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedItem(null)}
              className="absolute right-4 top-4 z-10 rounded-full border border-white/[0.12] bg-[#07111F]/80 p-2 text-[#8FA4B9] hover:text-[#F5F8FC]"
              aria-label="Close equipment detail"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative aspect-[16/10] w-full rounded-t-3xl bg-[#07111F]">
              <EquipmentImage item={selectedItem} large />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1726] via-transparent to-transparent" />
            </div>

            <div className="p-6 space-y-4">
              <div>
                <span className="inline-flex rounded-full border border-[#20B8FF]/25 bg-[#20B8FF]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#28D9E8]">
                  {selectedItem.category}
                </span>
                <h2 id="equipment-detail-title" className="mt-2 text-2xl font-bold text-[#F5F8FC]">
                  {selectedItem.name}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#8FA4B9]">
                  {selectedItem.description}
                </p>
              </div>

              <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#101E30]/75 p-4 text-xs">
                <div>
                  <p className="font-semibold uppercase tracking-wider text-[#20B8FF]">
                    Common Laboratory Use
                  </p>
                  <p className="mt-1 leading-relaxed text-[#F5F8FC]">
                    {selectedItem.commonUse}
                  </p>
                </div>
                <div className="border-t border-white/[0.06] pt-3">
                  <p className="font-semibold uppercase tracking-wider text-[#21D49A]">
                    Purpose
                  </p>
                  <p className="mt-1 leading-relaxed text-[#8FA4B9]">
                    {selectedItem.purpose || selectedItem.commonUse}
                  </p>
                </div>
                <div className="border-t border-white/[0.06] pt-3">
                  <p className="font-semibold uppercase tracking-wider text-[#20B8FF]">
                    Applications
                  </p>
                  <p className="mt-1 leading-relaxed text-[#8FA4B9]">
                    {selectedItem.applications || selectedItem.commonUse}
                  </p>
                </div>
                <div className="border-t border-white/[0.06] pt-3">
                  <p className="font-semibold uppercase tracking-wider text-[#21D49A]">
                    Safety Precautions
                  </p>
                  <p className="mt-1 leading-relaxed text-[#8FA4B9]">
                    {selectedItem.safetyPrecautions || selectedItem.handlingTip}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
