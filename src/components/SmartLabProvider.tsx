"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { AppConfig, AppSettings, DetectionHistoryItem } from "@/types/detection";
import {
  DEFAULT_SETTINGS,
  appendDetectionHistory,
  clearDetectionHistory,
  loadDetectionHistory,
  loadSettings,
  removeDetectionHistoryItem,
  saveSettings,
} from "@/lib/history";

export type LiveSystemStatus = "idle" | "live" | "processing" | "error" | "unconfigured";

interface SmartLabContextValue {
  config: AppConfig | null;
  configLoading: boolean;
  configError: string | null;
  refreshConfig: () => Promise<void>;

  history: DetectionHistoryItem[];
  historyLoaded: boolean;
  addHistoryRecord: (item: DetectionHistoryItem) => void;
  deleteHistoryRecord: (id: string) => void;
  clearAllHistory: () => void;

  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  resetSettings: () => void;

  systemStatus: LiveSystemStatus;
  setSystemStatus: (status: LiveSystemStatus) => void;

  mobileSidebarOpen: boolean;
  setMobileSidebarOpen: (open: boolean) => void;

  stats: {
    totalScans: number;
    totalDetections: number;
    uniqueEquipmentCount: number;
    detectedClassCounts: Record<string, number>;
    lastDetection: DetectionHistoryItem | null;
  };
}

const SmartLabContext = createContext<SmartLabContextValue | null>(null);

export function SmartLabProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [configLoading, setConfigLoading] = useState(true);
  const [configError, setConfigError] = useState<string | null>(null);

  const [history, setHistory] = useState<DetectionHistoryItem[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);

  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [systemStatus, setSystemStatus] = useState<LiveSystemStatus>("idle");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const refreshConfig = useCallback(async () => {
    setConfigLoading(true);
    setConfigError(null);
    try {
      const res = await fetch("/api/config", { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as AppConfig;
      setConfig(data);
      if (!data.configured) {
        setSystemStatus("unconfigured");
      } else {
        setSystemStatus((prev) => (prev === "unconfigured" ? "idle" : prev));
      }
    } catch (err) {
      setConfigError(err instanceof Error ? err.message : "Failed to verify server configuration.");
      setSystemStatus("error");
    } finally {
      setConfigLoading(false);
    }
  }, []);

  useEffect(() => {
    setHistory(loadDetectionHistory());
    setSettings(loadSettings());
    setHistoryLoaded(true);
    void refreshConfig();
  }, [refreshConfig]);

  const addHistoryRecord = useCallback((item: DetectionHistoryItem) => {
    setHistory(appendDetectionHistory(item));
  }, []);

  const deleteHistoryRecord = useCallback((id: string) => {
    setHistory(removeDetectionHistoryItem(id));
  }, []);

  const clearAllHistory = useCallback(() => {
    clearDetectionHistory();
    setHistory([]);
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const resetSettings = useCallback(() => {
    saveSettings(DEFAULT_SETTINGS);
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const stats = useMemo(() => {
    let totalDetections = 0;
    const detectedClassCounts: Record<string, number> = {};

    for (const item of history) {
      totalDetections += item.totalObjects;
      for (const [label, count] of Object.entries(item.classCounts || {})) {
        detectedClassCounts[label] = (detectedClassCounts[label] || 0) + count;
      }
    }

    return {
      totalScans: history.length,
      totalDetections,
      uniqueEquipmentCount: Object.keys(detectedClassCounts).length,
      detectedClassCounts,
      lastDetection: history.length > 0 ? history[0] : null,
    };
  }, [history]);

  const value = useMemo<SmartLabContextValue>(
    () => ({
      config,
      configLoading,
      configError,
      refreshConfig,
      history,
      historyLoaded,
      addHistoryRecord,
      deleteHistoryRecord,
      clearAllHistory,
      settings,
      updateSettings,
      resetSettings,
      systemStatus,
      setSystemStatus,
      mobileSidebarOpen,
      setMobileSidebarOpen,
      stats,
    }),
    [
      config,
      configLoading,
      configError,
      refreshConfig,
      history,
      historyLoaded,
      addHistoryRecord,
      deleteHistoryRecord,
      clearAllHistory,
      settings,
      updateSettings,
      resetSettings,
      systemStatus,
      mobileSidebarOpen,
      stats,
    ]
  );

  return <SmartLabContext.Provider value={value}>{children}</SmartLabContext.Provider>;
}

export function useSmartLab(): SmartLabContextValue {
  const ctx = useContext(SmartLabContext);
  if (!ctx) {
    throw new Error("useSmartLab must be used inside SmartLabProvider");
  }
  return ctx;
}
