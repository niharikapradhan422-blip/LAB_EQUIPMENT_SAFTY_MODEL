"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Camera,
  Clock,
  Filter,
  History as HistoryIcon,
  Image as ImageIcon,
  Scan,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useSmartLab } from "@/components/SmartLabProvider";
import { getClassColor } from "@/lib/equipment-data";
import { cn, formatConfidence, formatTimestamp } from "@/lib/utils";
import type { DetectionHistoryItem } from "@/types/detection";

export function DetectionHistory() {
  const { history, historyLoaded, deleteHistoryRecord, clearAllHistory } = useSmartLab();
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("ALL");
  const [confirmClear, setConfirmClear] = useState(false);
  const [selected, setSelected] = useState<DetectionHistoryItem | null>(null);

  const availableClasses = useMemo(() => {
    const set = new Set<string>();
    for (const item of history) {
      for (const label of Object.keys(item.classCounts || {})) {
        set.add(label);
      }
    }
    return Array.from(set).sort();
  }, [history]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    // Already stored latest-first, ensure sorted explicitly
    return [...history]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .filter((item) => {
        if (classFilter !== "ALL") {
          if (!item.classCounts || !(classFilter in item.classCounts)) return false;
        }
        if (!q) return true;
        const labels = Object.keys(item.classCounts || {}).join(" ").toLowerCase();
        return (
          labels.includes(q) ||
          item.fileName.toLowerCase().includes(q) ||
          item.source.toLowerCase().includes(q)
        );
      });
  }, [history, search, classFilter]);

  const sourceIcon = (source: DetectionHistoryItem["source"]) => {
    if (source === "camera") return <Camera className="h-3.5 w-3.5 text-[#28D9E8]" />;
    if (source === "capture") return <Scan className="h-3.5 w-3.5 text-[#21D49A]" />;
    return <ImageIcon className="h-3.5 w-3.5 text-[#20B8FF]" />;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#28D9E8]">
            <HistoryIcon className="h-3.5 w-3.5" />
            Local Browser Storage
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#F5F8FC] sm:text-3xl">
            Detection History
          </h1>
          <p className="mt-1 text-sm text-[#8FA4B9]">
            Review past laboratory equipment scans saved locally in your browser. No API keys or
            sensitive credentials are stored.
          </p>
        </div>

        {history.length > 0 && (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            {confirmClear ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    clearAllHistory();
                    setClassFilter("ALL");
                    setConfirmClear(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/20 px-3.5 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/30"
                >
                  Confirm Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-xl border border-white/[0.1] bg-[#0B1726] px-3 py-2 text-xs font-medium text-[#8FA4B9] hover:text-[#F5F8FC]"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#0B1726] px-3.5 py-2 text-xs font-medium text-[#8FA4B9] transition-colors hover:border-rose-400/35 hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear History
              </button>
            )}
          </div>
        )}
      </div>

      {/* Filters */}
      {history.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8FA4B9]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search equipment or filename..."
              className="w-full rounded-xl border border-white/[0.1] bg-[#0B1726] py-2.5 pl-10 pr-4 text-sm text-[#F5F8FC] placeholder:text-[#8FA4B9]/60 focus:border-[#20B8FF]/50 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-[#8FA4B9]" />
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="rounded-xl border border-white/[0.1] bg-[#0B1726] px-3 py-2 text-xs font-medium text-[#F5F8FC] focus:border-[#20B8FF]/50 focus:outline-none"
            >
              <option value="ALL">All Equipment Classes</option>
              {availableClasses.map((label) => (
                <option key={label} value={label}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* History List */}
      {!historyLoaded ? (
        <div className="glass-card rounded-2xl p-10 text-center text-sm text-[#8FA4B9]">
          Loading saved detection history...
        </div>
      ) : history.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center rounded-3xl border-dashed border-white/[0.12] px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#20B8FF]/20 bg-[#20B8FF]/10 text-[#28D9E8]">
            <HistoryIcon className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-[#F5F8FC]">
            No detection history yet
          </h2>
          <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#8FA4B9]">
            Capture a webcam frame or upload a laboratory image in Live Detection Studio to record
            real inference results here.
          </p>
          <Link
            href="/live"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#20B8FF] px-4 py-2.5 text-xs font-semibold text-[#07111F] hover:bg-[#38C3FF]"
          >
            <Camera className="h-4 w-4" />
            Open Live Detection Studio
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center">
          <p className="text-sm font-medium text-[#F5F8FC]">No records match your filters</p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setClassFilter("ALL");
            }}
            className="mt-3 text-xs font-medium text-[#20B8FF] hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const labels = Object.entries(item.classCounts || {});
            return (
              <div
                key={item.id}
                onClick={() => setSelected(item)}
                className="glass-card group flex cursor-pointer flex-col gap-4 rounded-2xl p-4 transition-all duration-150 hover:border-[#20B8FF]/30 hover:bg-[#14263C]/70 sm:flex-row sm:items-center"
              >
                {/* Thumbnail */}
                <div className="relative h-24 w-full shrink-0 overflow-hidden rounded-xl border border-white/[0.08] bg-[#07111F] sm:h-20 sm:w-28">
                  {item.thumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.thumbnail}
                      alt={item.fileName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[#8FA4B9]/50">
                      <ImageIcon className="h-6 w-6" />
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-[#0B1726] px-2 py-0.5 text-[11px] font-medium capitalize text-[#F5F8FC]">
                      {sourceIcon(item.source)}
                      {item.source}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-[#8FA4B9]">
                      <Clock className="h-3 w-3" />
                      {formatTimestamp(item.timestamp)}
                    </span>
                    <span className="truncate font-mono text-[11px] text-[#8FA4B9]/75">
                      {item.fileName}
                    </span>
                  </div>

                  {labels.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {labels.map(([label, count]) => (
                        <span
                          key={label}
                          className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#0B1726] px-2.5 py-0.5 text-[11px] font-medium text-[#F5F8FC]"
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: getClassColor(label) }}
                          />
                          {label}
                          <span className="font-mono text-[#8FA4B9]">×{count}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#8FA4B9]">No objects detected in this scan</p>
                  )}
                </div>

                {/* Metrics & delete */}
                <div className="flex items-center justify-between gap-4 sm:justify-end sm:shrink-0">
                  <div className="flex items-center gap-4 text-right font-mono">
                    <div>
                      <p className="text-[10px] uppercase text-[#8FA4B9]">Objects</p>
                      <p className="text-sm font-semibold text-[#F5F8FC]">{item.totalObjects}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-[#8FA4B9]">Avg Conf</p>
                      <p
                        className={cn(
                          "text-sm font-semibold",
                          item.totalObjects > 0 ? "text-[#21D49A]" : "text-[#8FA4B9]"
                        )}
                      >
                        {item.totalObjects > 0 ? formatConfidence(item.averageConfidence) : "—"}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteHistoryRecord(item.id);
                    }}
                    className="rounded-lg border border-transparent p-2 text-[#8FA4B9] hover:border-rose-400/25 hover:bg-rose-500/10 hover:text-rose-300"
                    aria-label="Delete history entry"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Record Inspection Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040A14]/80 p-4 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-white/[0.12] bg-[#0B1726] p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-[#F5F8FC]">Scan Record Details</h2>
                <p className="mt-0.5 text-xs text-[#8FA4B9]">
                  {formatTimestamp(selected.timestamp)} · {selected.fileName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-[#8FA4B9] hover:bg-white/5 hover:text-[#F5F8FC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selected.thumbnail && (
              <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#07111F]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selected.thumbnail}
                  alt={selected.fileName}
                  className="max-h-64 w-full object-contain"
                />
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5 text-center font-mono text-xs">
              <div className="rounded-xl border border-white/[0.07] bg-[#101E30] p-3">
                <p className="text-[10px] text-[#8FA4B9]">Objects</p>
                <p className="mt-1 text-base font-semibold text-[#F5F8FC]">
                  {selected.totalObjects}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-[#101E30] p-3">
                <p className="text-[10px] text-[#8FA4B9]">Avg Confidence</p>
                <p className="mt-1 text-base font-semibold text-[#21D49A]">
                  {selected.totalObjects > 0 ? formatConfidence(selected.averageConfidence) : "—"}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-[#101E30] p-3">
                <p className="text-[10px] text-[#8FA4B9]">Latency</p>
                <p className="mt-1 text-base font-semibold text-[#28D9E8]">
                  {selected.latencyMs}ms
                </p>
              </div>
            </div>

            {selected.predictions.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#8FA4B9]">
                  Detected Objects
                </p>
                {selected.predictions.map((p, idx) => (
                  <div
                    key={p.detection_id || `${p.class}-${idx}`}
                    className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#101E30]/75 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: getClassColor(p.class) }}
                      />
                      <span className="font-semibold text-[#F5F8FC]">{p.class}</span>
                    </div>
                    <span className="font-mono text-[#21D49A]">
                      {formatConfidence(p.confidence)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
