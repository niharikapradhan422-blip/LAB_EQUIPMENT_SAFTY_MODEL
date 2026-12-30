"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  Download,
  Eye,
  FlipHorizontal2,
  Image as ImageIcon,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Scan,
  SlidersHorizontal,
  SwitchCamera,
  Trash2,
  Upload,
  AlertCircle,
} from "lucide-react";
import { useSmartLab } from "@/components/SmartLabProvider";
import { DetectionCanvas, type DetectionCanvasHandle } from "@/components/DetectionCanvas";
import { DetectionPanel } from "@/components/DetectionPanel";
import { ImageUploader } from "@/components/ImageUploader";
import { createThumbnailFromSource } from "@/lib/history";
import { cn } from "@/lib/utils";
import type {
  BoundingBoxSourceDimensions,
  DetectionErrorCode,
  DetectionHistoryItem,
  DetectionResult,
} from "@/types/detection";

type StudioMode = "camera" | "upload";

interface LiveCameraProps {
  initialMode?: StudioMode;
  compactHeader?: boolean;
  externalUploadTrigger?: number;
}

const MAX_CAPTURE_DIMENSION = 1280;

export function LiveCamera({
  initialMode = "camera",
  compactHeader = false,
  externalUploadTrigger = 0,
}: LiveCameraProps) {
  const {
    config,
    settings,
    updateSettings,
    addHistoryRecord,
    setSystemStatus,
  } = useSmartLab();

  const [mode, setMode] = useState<StudioMode>(initialMode);

  // Camera state
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isCameraStarting, setIsCameraStarting] = useState(false);
  const [autoDetectEnabled, setAutoDetectEnabled] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [videoDims, setVideoDims] = useState<BoundingBoxSourceDimensions | null>(null);

  // Static image (uploaded or captured frame)
  const [staticImageUrl, setStaticImageUrl] = useState<string | null>(null);
  const [staticFileName, setStaticFileName] = useState<string>("");
  const [staticImageDims, setStaticImageDims] = useState<BoundingBoxSourceDimensions | null>(null);

  // Detection state
  const [result, setResult] = useState<DetectionResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [apiErrorCode, setApiErrorCode] = useState<DetectionErrorCode | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [showOverlayMenu, setShowOverlayMenu] = useState(false);
  const [framesAnalyzed, setFramesAnalyzed] = useState(0);

  // Refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const inFlightRef = useRef(false);
  const mountedRef = useRef(true);
  const canvasHandleRef = useRef<DetectionCanvasHandle | null>(null);
  const quickUploadInputRef = useRef<HTMLInputElement | null>(null);
  const staticUrlRef = useRef<string | null>(null);

  // Track external upload button clicks (e.g., Dashboard Hero "Upload an Image")
  useEffect(() => {
    if (externalUploadTrigger > 0) {
      setMode("upload");
    }
  }, [externalUploadTrigger]);

  // Keep object URL ref in sync for cleanup
  useEffect(() => {
    staticUrlRef.current = staticImageUrl;
  }, [staticImageUrl]);

  // Cleanly stop all media tracks
  const stopCameraTracks = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (mountedRef.current) {
      setIsCameraActive(false);
      setIsCameraStarting(false);
      setVideoDims(null);
    }
  }, []);

  // Unmount & pagehide cleanup — guarantee camera light turns off when leaving
  useEffect(() => {
    mountedRef.current = true;
    const handlePageHide = () => {
      stopCameraTracks();
    };
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      mountedRef.current = false;
      window.removeEventListener("pagehide", handlePageHide);
      stopCameraTracks();
      if (staticUrlRef.current && staticUrlRef.current.startsWith("blob:")) {
        URL.revokeObjectURL(staticUrlRef.current);
      }
    };
  }, [stopCameraTracks]);

  // Sync top Navbar system status
  useEffect(() => {
    if (config && !config.configured) {
      setSystemStatus("unconfigured");
    } else if (isProcessing) {
      setSystemStatus("processing");
    } else if (apiError || cameraError) {
      setSystemStatus("error");
    } else if (isCameraActive) {
      setSystemStatus("live");
    } else {
      setSystemStatus("idle");
    }
  }, [config, isProcessing, apiError, cameraError, isCameraActive, setSystemStatus]);

  const refreshVideoDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cams = devices.filter((d) => d.kind === "videoinput");
      if (mountedRef.current) setVideoDevices(cams);
    } catch {
      // ignore
    }
  }, []);

  const startCamera = useCallback(
    async (opts?: { deviceId?: string; nextFacing?: "environment" | "user" }) => {
      setCameraError(null);
      setApiError(null);
      setApiErrorCode(null);

      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          "Your browser does not support webcam access (or this page is not served over HTTPS/localhost)."
        );
        return;
      }

      stopCameraTracks();
      setMode("camera");
      setIsCameraStarting(true);
      setResult(null);
      setFramesAnalyzed(0);

      // Clear any previous static preview
      if (staticUrlRef.current?.startsWith("blob:")) {
        URL.revokeObjectURL(staticUrlRef.current);
      }
      setStaticImageUrl(null);
      setStaticImageDims(null);

      const desiredFacing = opts?.nextFacing ?? facingMode;
      const constraints: MediaStreamConstraints = {
        audio: false,
        video: opts?.deviceId
          ? {
              deviceId: { exact: opts.deviceId },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            }
          : {
              facingMode: { ideal: desiredFacing },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
      };

      try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (!mountedRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;

        const videoTrack = stream.getVideoTracks()[0];
        const trackSettings = videoTrack?.getSettings();
        if (trackSettings?.deviceId) {
          setActiveDeviceId(trackSettings.deviceId);
        }

        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
          setVideoDims({
            width: video.videoWidth || 1280,
            height: video.videoHeight || 720,
          });
        }

        setIsCameraActive(true);
        setIsCameraStarting(false);
        void refreshVideoDevices();
      } catch (err) {
        stopCameraTracks();
        const domErr = err as DOMException | undefined;
        let msg = "Unable to access camera. Please check browser permissions and try again.";
        if (domErr?.name === "NotAllowedError" || domErr?.name === "PermissionDeniedError") {
          msg =
            "Camera permission denied. Allow camera access in your browser address bar settings and click Start Camera again.";
        } else if (domErr?.name === "NotFoundError" || domErr?.name === "DevicesNotFoundError") {
          msg = "No camera device found. Connect a webcam or switch to Upload Image mode.";
        } else if (domErr?.name === "NotReadableError" || domErr?.name === "TrackStartError") {
          msg =
            "Camera is already in use by another application or tab. Close other video apps and try again.";
        } else if (domErr?.name === "OverconstrainedError") {
          msg = "Selected camera resolution or device is unavailable. Try switching cameras.";
        } else if (err instanceof Error && err.message) {
          msg = err.message;
        }
        if (mountedRef.current) {
          setCameraError(msg);
        }
      }
    },
    [facingMode, refreshVideoDevices, stopCameraTracks]
  );

  const handleStopCamera = useCallback(() => {
    stopCameraTracks();
  }, [stopCameraTracks]);

  const handleSwitchCamera = useCallback(() => {
    if (videoDevices.length > 1) {
      const idx = videoDevices.findIndex((d) => d.deviceId === activeDeviceId);
      const next = videoDevices[(idx + 1) % videoDevices.length];
      void startCamera({ deviceId: next.deviceId });
      return;
    }
    const nextFacing = facingMode === "environment" ? "user" : "environment";
    setFacingMode(nextFacing);
    if (isCameraActive) {
      void startCamera({ nextFacing });
    }
  }, [videoDevices, activeDeviceId, facingMode, isCameraActive, startCamera]);

  /**
   * Sends a Blob (camera frame or uploaded image file) as FormData to /api/detect.
   * Uses a strict in-flight ref lock to guarantee requests never overlap.
   */
  const runInferenceBlob = useCallback(
    async (
      blob: Blob,
      options: {
        fileName: string;
        source: "camera" | "upload" | "capture";
        thumbnailSource?: HTMLVideoElement | HTMLCanvasElement | HTMLImageElement | string;
        saveToHistory?: boolean;
      }
    ) => {
      if (inFlightRef.current) return;

      if (config && !config.configured) {
        setApiError(config.message);
        setApiErrorCode("MISSING_API_KEY");
        return;
      }

      inFlightRef.current = true;
      setIsProcessing(true);
      setApiError(null);
      setApiErrorCode(null);

      try {
        const formData = new FormData();
        formData.append("image", blob, options.fileName);

        const response = await fetch("/api/detect", {
          method: "POST",
          body: formData,
        });

        let payload: DetectionResult | { ok: false; error?: string; errorCode?: DetectionErrorCode };
        try {
          payload = await response.json();
        } catch {
          throw new Error(`Unexpected response from server (HTTP ${response.status}).`);
        }

        if (!mountedRef.current) return;

        if (!response.ok || !payload.ok) {
          const errPayload = payload as { error?: string; errorCode?: DetectionErrorCode };
          setApiError(errPayload.error || `Detection failed with HTTP ${response.status}.`);
          setApiErrorCode(errPayload.errorCode || "UPSTREAM_ERROR");
          return;
        }

        const detResult = payload as DetectionResult;
        setResult(detResult);
        setFramesAnalyzed((c) => c + 1);

        const shouldSave =
          options.saveToHistory ??
          (options.source === "camera"
            ? settings.autoSaveHistory && settings.autoSaveCameraDetections && detResult.totalObjects > 0
            : settings.autoSaveHistory);

        if (shouldSave) {
          const thumb = options.thumbnailSource
            ? await createThumbnailFromSource(options.thumbnailSource)
            : "";
          const historyRecord: DetectionHistoryItem = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            timestamp: new Date().toISOString(),
            source: options.source,
            fileName: options.fileName,
            thumbnail: thumb,
            workspace: detResult.workspace,
            workflow: detResult.workflow,
            hasEquipment: detResult.hasEquipment,
            totalObjects: detResult.totalObjects,
            uniqueClasses: detResult.uniqueClasses,
            averageConfidence: detResult.averageConfidence,
            classCounts: detResult.classCounts,
            predictions: detResult.predictions,
            image: detResult.image,
            latencyMs: detResult.latencyMs,
          };
          addHistoryRecord(historyRecord);
        }
      } catch (err) {
        if (!mountedRef.current) return;
        setApiError(
          err instanceof Error
            ? `Network error: ${err.message}`
            : "Network error while contacting /api/detect."
        );
        setApiErrorCode("NETWORK_ERROR");
      } finally {
        inFlightRef.current = false;
        if (mountedRef.current) {
          setIsProcessing(false);
        }
      }
    },
    [addHistoryRecord, config, settings.autoSaveCameraDetections, settings.autoSaveHistory]
  );

  // Capture current video frame onto hidden canvas and return JPEG blob + data URL if requested
  const grabVideoFrame = useCallback(async (withDataUrl = false): Promise<{
    blob: Blob;
    width: number;
    height: number;
    dataUrl?: string;
  } | null> => {
    const video = videoRef.current;
    const canvas = captureCanvasRef.current;
    if (!video || !canvas || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      return null;
    }

    const scale = Math.min(1, MAX_CAPTURE_DIMENSION / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.max(1, Math.round(video.videoWidth * scale));
    const height = Math.max(1, Math.round(video.videoHeight * scale));

    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.drawImage(video, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", 0.85)
    );
    if (!blob) return null;

    return {
      blob,
      width,
      height,
      dataUrl: withDataUrl ? canvas.toDataURL("image/jpeg", 0.9) : undefined,
    };
  }, []);

  // Periodic auto-detection loop (1–3s interval, NEVER overlaps requests)
  useEffect(() => {
    if (mode !== "camera" || !isCameraActive || !autoDetectEnabled) return;
    if (config && !config.configured) return;

    const intervalMs = Math.max(1000, settings.captureIntervalMs || 1500);
    const id = window.setInterval(() => {
      if (inFlightRef.current) return;
      void (async () => {
        const frame = await grabVideoFrame(false);
        if (!frame) return;
        setVideoDims({ width: frame.width, height: frame.height });
        await runInferenceBlob(frame.blob, {
          fileName: `camera-frame-${Date.now()}.jpg`,
          source: "camera",
          thumbnailSource: captureCanvasRef.current ?? undefined,
        });
      })();
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [mode, isCameraActive, autoDetectEnabled, settings.captureIntervalMs, config, grabVideoFrame, runInferenceBlob]);

  // Manual "Capture Frame" action: freezes snapshot, analyzes, saves to history
  const handleCaptureFrame = useCallback(async () => {
    const frame = await grabVideoFrame(true);
    if (!frame || !frame.dataUrl) {
      setCameraError("Camera frame is not ready yet. Wait a moment and try again.");
      return;
    }

    const fileName = `capture-${new Date().toISOString().replace(/[:.]/g, "-")}.jpg`;
    stopCameraTracks();
    setMode("upload");
    if (staticUrlRef.current?.startsWith("blob:")) {
      URL.revokeObjectURL(staticUrlRef.current);
    }
    setStaticImageUrl(frame.dataUrl);
    setStaticFileName(fileName);
    setStaticImageDims({ width: frame.width, height: frame.height });

    await runInferenceBlob(frame.blob, {
      fileName,
      source: "capture",
      thumbnailSource: frame.dataUrl,
      saveToHistory: settings.autoSaveHistory,
    });
  }, [grabVideoFrame, runInferenceBlob, settings.autoSaveHistory, stopCameraTracks]);

  // Handle uploaded image file
  const handleFileSelected = useCallback(
    async (file: File) => {
      stopCameraTracks();
      setMode("upload");
      setCameraError(null);
      setApiError(null);
      setApiErrorCode(null);
      setResult(null);

      if (staticUrlRef.current?.startsWith("blob:")) {
        URL.revokeObjectURL(staticUrlRef.current);
      }

      const objectUrl = URL.createObjectURL(file);
      setStaticImageUrl(objectUrl);
      setStaticFileName(file.name);
      setStaticImageDims(null);

      await runInferenceBlob(file, {
        fileName: file.name,
        source: "upload",
        thumbnailSource: objectUrl,
        saveToHistory: settings.autoSaveHistory,
      });
    },
    [runInferenceBlob, settings.autoSaveHistory, stopCameraTracks]
  );

  const handleClearStatic = useCallback(() => {
    if (staticUrlRef.current?.startsWith("blob:")) {
      URL.revokeObjectURL(staticUrlRef.current);
    }
    setStaticImageUrl(null);
    setStaticFileName("");
    setStaticImageDims(null);
    setResult(null);
    setApiError(null);
    setApiErrorCode(null);
  }, []);

  const filteredPredictions = useMemo(() => {
    if (!result) return [];
    return result.predictions.filter((p) => p.confidence >= settings.confidenceThreshold);
  }, [result, settings.confidenceThreshold]);

  // Always prefer coordinate dimensions returned by Roboflow when present
  const effectiveLiveSourceDims = result?.image || videoDims;
  const effectiveStaticSourceDims = result?.image || staticImageDims;

  return (
    <div className="space-y-4">
      {/* Hidden capture canvas for camera frame extraction */}
      <canvas ref={captureCanvasRef} className="hidden" aria-hidden="true" />
      {/* Hidden quick upload input for header button */}
      <input
        ref={quickUploadInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFileSelected(file);
          e.target.value = "";
        }}
      />

      {/* Studio Header Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className={cn("font-semibold tracking-tight text-[#F5F8FC]", compactHeader ? "text-lg" : "text-xl")}>
              Live Detection Studio
            </h2>
            {isCameraActive && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#21D49A]/30 bg-[#21D49A]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#21D49A]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#21D49A] animate-pulse" />
                Live · {(settings.captureIntervalMs / 1000).toFixed(1)}s interval
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-[#8FA4B9]">
            Stream webcam frames or upload an image for real-time Roboflow equipment detection.
          </p>
        </div>

        {/* Mode switcher */}
        <div className="inline-flex rounded-xl border border-white/[0.08] bg-[#0B1726] p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMode("camera")}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all",
              mode === "camera"
                ? "bg-[#20B8FF]/15 text-[#F5F8FC] border border-[#20B8FF]/30 shadow-sm"
                : "text-[#8FA4B9] border border-transparent hover:text-[#F5F8FC]"
            )}
          >
            <Camera className="h-3.5 w-3.5" />
            Live Camera
          </button>
          <button
            type="button"
            onClick={() => {
              stopCameraTracks();
              setMode("upload");
            }}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all",
              mode === "upload"
                ? "bg-[#20B8FF]/15 text-[#F5F8FC] border border-[#20B8FF]/30 shadow-sm"
                : "text-[#8FA4B9] border border-transparent hover:text-[#F5F8FC]"
            )}
          >
            <Upload className="h-3.5 w-3.5" />
            Upload Image
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 items-start">
        {/* Left: Large Camera / Image Stage */}
        <div className="xl:col-span-8 space-y-3">
          <div className="glass-panel rounded-2xl overflow-hidden">
            {/* Stage viewport */}
            <div className="relative flex min-h-[360px] sm:min-h-[460px] w-full items-center justify-center bg-[#050C16] lab-grid-bg overflow-hidden">
              {/* CAMERA MODE */}
              {mode === "camera" && (
                <>
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    autoPlay
                    onLoadedMetadata={(e) => {
                      const v = e.currentTarget;
                      if (v.videoWidth && v.videoHeight) {
                        setVideoDims({ width: v.videoWidth, height: v.videoHeight });
                      }
                    }}
                    className={cn(
                      "h-full max-h-[560px] w-full object-contain transition-opacity duration-200",
                      isCameraActive ? "opacity-100" : "opacity-0 absolute inset-0",
                      settings.mirrorCamera && "-scale-x-100"
                    )}
                  />

                  {/* Canvas bounding box overlay layered cleanly over video */}
                  {isCameraActive && (
                    <DetectionCanvas
                      ref={canvasHandleRef}
                      sourceDimensions={effectiveLiveSourceDims}
                      predictions={filteredPredictions}
                      showBoxes={settings.showBoxes}
                      showLabels={settings.showLabels}
                      showScores={settings.showScores}
                      showFill={settings.showFill}
                      hoveredIndex={hoveredIndex}
                      mirrored={settings.mirrorCamera}
                    />
                  )}

                  {/* Subtle scan line while processing live frame */}
                  {isCameraActive && isProcessing && (
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] scan-line opacity-80" />
                  )}

                  {/* Empty / Camera Off placeholder */}
                  {!isCameraActive && !isCameraStarting && (
                    <div className="relative z-10 flex flex-col items-center px-6 py-14 text-center">
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#20B8FF]/25 bg-[#20B8FF]/10 text-[#28D9E8] shadow-glow">
                        <Camera className="h-7 w-7" />
                      </div>
                      <h3 className="mt-4 text-base font-semibold text-[#F5F8FC]">
                        Camera Preview Ready
                      </h3>
                      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#8FA4B9]">
                        Start your webcam to detect laboratory equipment in real time, or upload
                        a photograph for instant bounding-box analysis.
                      </p>
                      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => void startCamera()}
                          className="inline-flex items-center gap-2 rounded-xl bg-[#20B8FF] px-5 py-2.5 text-sm font-semibold text-[#07111F] shadow-glow transition-all hover:bg-[#38C3FF]"
                        >
                          <Camera className="h-4 w-4" />
                          Start Camera
                        </button>
                        <button
                          type="button"
                          onClick={() => quickUploadInputRef.current?.click()}
                          className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-[#101E30]/90 px-4 py-2.5 text-sm font-medium text-[#F5F8FC] transition-colors hover:border-[#20B8FF]/40 hover:bg-[#14263C]"
                        >
                          <ImageIcon className="h-4 w-4 text-[#28D9E8]" />
                          Upload Image
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Starting spinner */}
                  {isCameraStarting && (
                    <div className="relative z-10 flex flex-col items-center gap-3 py-14 text-center">
                      <Loader2 className="h-8 w-8 animate-spin text-[#20B8FF]" />
                      <p className="text-sm font-medium text-[#F5F8FC]">
                        Requesting camera access...
                      </p>
                    </div>
                  )}

                  {/* Corner HUD badges when live */}
                  {isCameraActive && (
                    <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#07111F]/80 px-2.5 py-1 text-[11px] font-medium text-[#F5F8FC] backdrop-blur-md">
                        <span
                          className={cn(
                            "h-2 w-2 rounded-full",
                            isProcessing
                              ? "bg-[#20B8FF] animate-pulse"
                              : "bg-[#21D49A]"
                          )}
                        />
                        {isProcessing ? "Inferring..." : autoDetectEnabled ? "Auto-Detect ON" : "Paused"}
                      </span>
                      {framesAnalyzed > 0 && (
                        <span className="rounded-lg border border-white/[0.1] bg-[#07111F]/75 px-2 py-1 font-mono text-[10px] text-[#8FA4B9] backdrop-blur-md">
                          {framesAnalyzed} frames
                        </span>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* UPLOAD / CAPTURED FRAME MODE */}
              {mode === "upload" && (
                <>
                  {staticImageUrl ? (
                    <div className="relative flex w-full items-center justify-center p-3">
                      <DetectionCanvas
                        ref={canvasHandleRef}
                        imageSrc={staticImageUrl}
                        sourceDimensions={effectiveStaticSourceDims}
                        predictions={filteredPredictions}
                        showBoxes={settings.showBoxes}
                        showLabels={settings.showLabels}
                        showScores={settings.showScores}
                        showFill={settings.showFill}
                        hoveredIndex={hoveredIndex}
                        onImageLoad={(dims) => setStaticImageDims(dims)}
                      />

                      {isProcessing && (
                        <div className="absolute inset-3 flex items-center justify-center rounded-xl bg-[#07111F]/55 backdrop-blur-[2px]">
                          <div className="flex items-center gap-3 rounded-xl border border-[#20B8FF]/35 bg-[#0B1726]/95 px-4 py-3 text-sm font-medium text-[#F5F8FC] shadow-glow">
                            <Loader2 className="h-4 w-4 animate-spin text-[#20B8FF]" />
                            Detecting laboratory equipment...
                          </div>
                        </div>
                      )}

                      {staticFileName && !isProcessing && (
                        <span className="pointer-events-none absolute bottom-5 left-5 max-w-[65%] truncate rounded-lg border border-white/[0.12] bg-[#07111F]/80 px-2.5 py-1 font-mono text-[11px] text-[#F5F8FC] backdrop-blur-md">
                          {staticFileName}
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="w-full p-5 sm:p-8">
                      <ImageUploader
                        onFileSelected={(file) => void handleFileSelected(file)}
                        disabled={isProcessing}
                      />
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Camera Error Banner inside Stage Footer */}
            {cameraError && (
              <div className="flex items-start gap-2.5 border-t border-rose-400/25 bg-rose-500/[0.08] px-4 py-3 text-xs text-rose-100">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <div className="flex-1">
                  <p className="font-semibold text-rose-200">Camera Error</p>
                  <p className="mt-0.5 text-rose-100/85">{cameraError}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setCameraError(null)}
                  className="text-rose-200/70 hover:text-rose-100"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Studio Control Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/[0.07] bg-[#0B1726]/90 px-4 py-3">
              {/* Primary action controls */}
              <div className="flex flex-wrap items-center gap-2">
                {mode === "camera" ? (
                  <>
                    {!isCameraActive ? (
                      <button
                        type="button"
                        onClick={() => void startCamera()}
                        disabled={isCameraStarting}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#20B8FF] px-3.5 py-2 text-xs font-semibold text-[#07111F] transition-colors hover:bg-[#3BC2FF] disabled:opacity-60"
                      >
                        <Camera className="h-3.5 w-3.5" />
                        Start Camera
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleStopCamera}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/35 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/25"
                      >
                        <CameraOff className="h-3.5 w-3.5" />
                        Stop Camera
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleSwitchCamera}
                      disabled={isCameraStarting}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#101E30] px-3 py-2 text-xs font-medium text-[#F5F8FC] transition-colors hover:border-[#20B8FF]/35 hover:bg-[#14263C] disabled:opacity-50"
                      title={
                        videoDevices.length > 1
                          ? `Switch camera (${videoDevices.length} detected)`
                          : "Toggle front/rear camera"
                      }
                    >
                      <SwitchCamera className="h-3.5 w-3.5 text-[#28D9E8]" />
                      <span className="hidden sm:inline">Switch Camera</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCaptureFrame()}
                      disabled={!isCameraActive || isProcessing}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#28D9E8]/30 bg-[#28D9E8]/10 px-3 py-2 text-xs font-medium text-[#28D9E8] transition-colors hover:bg-[#28D9E8]/20 disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      <Scan className="h-3.5 w-3.5" />
                      Capture Frame
                    </button>

                    {isCameraActive && (
                      <button
                        type="button"
                        onClick={() => setAutoDetectEnabled((v) => !v)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors",
                          autoDetectEnabled
                            ? "border-[#21D49A]/30 bg-[#21D49A]/10 text-[#21D49A] hover:bg-[#21D49A]/20"
                            : "border-white/[0.1] bg-[#101E30] text-[#8FA4B9] hover:text-[#F5F8FC]"
                        )}
                      >
                        {autoDetectEnabled ? (
                          <>
                            <Pause className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Pause Auto</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Resume Auto</span>
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => quickUploadInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#101E30] px-3 py-2 text-xs font-medium text-[#8FA4B9] transition-colors hover:text-[#F5F8FC]"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span className="hidden md:inline">Upload</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => quickUploadInputRef.current?.click()}
                      disabled={isProcessing}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#20B8FF] px-3.5 py-2 text-xs font-semibold text-[#07111F] transition-colors hover:bg-[#3BC2FF] disabled:opacity-60"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {staticImageUrl ? "Upload Another" : "Select Image"}
                    </button>

                    {staticImageUrl && (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!staticImageUrl || isProcessing) return;
                            const res = await fetch(staticImageUrl);
                            const blob = await res.blob();
                            await runInferenceBlob(blob, {
                              fileName: staticFileName || "re-analyze.jpg",
                              source: "upload",
                              thumbnailSource: staticImageUrl,
                              saveToHistory: false,
                            });
                          }}
                          disabled={isProcessing}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#101E30] px-3 py-2 text-xs font-medium text-[#F5F8FC] hover:border-[#20B8FF]/35 disabled:opacity-50"
                        >
                          <RefreshCw className={cn("h-3.5 w-3.5 text-[#28D9E8]", isProcessing && "animate-spin")} />
                          Re-run
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            canvasHandleRef.current?.exportAnnotatedPng(
                              `smartlab-${(staticFileName || "result").replace(/\.[^.]+$/, "")}.png`
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#101E30] px-3 py-2 text-xs font-medium text-[#F5F8FC] hover:border-[#21D49A]/40"
                        >
                          <Download className="h-3.5 w-3.5 text-[#21D49A]" />
                          <span className="hidden sm:inline">Export PNG</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleClearStatic}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-transparent px-2.5 py-2 text-xs font-medium text-[#8FA4B9] hover:text-rose-300"
                          title="Clear image"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </>
                )}
              </div>

              {/* Right: Overlay display controls popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowOverlayMenu((v) => !v)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors",
                    showOverlayMenu
                      ? "border-[#20B8FF]/40 bg-[#20B8FF]/12 text-[#28D9E8]"
                      : "border-white/[0.1] bg-[#101E30] text-[#8FA4B9] hover:text-[#F5F8FC]"
                  )}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Overlay</span>
                </button>

                {showOverlayMenu && (
                  <div className="absolute bottom-11 right-0 z-30 w-64 rounded-2xl border border-white/[0.12] bg-[#0B1726]/98 p-4 shadow-2xl backdrop-blur-xl space-y-3">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#F5F8FC]">
                      <span className="inline-flex items-center gap-1.5">
                        <Eye className="h-3.5 w-3.5 text-[#20B8FF]" />
                        Display Controls
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowOverlayMenu(false)}
                        className="text-[11px] font-normal text-[#8FA4B9] hover:text-[#F5F8FC]"
                      >
                        Done
                      </button>
                    </div>

                    {/* Confidence threshold slider */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#8FA4B9]">Min Confidence</span>
                        <span className="font-mono text-[#28D9E8]">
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
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px]">
                      {(
                        [
                          ["showBoxes", "Boxes"],
                          ["showLabels", "Labels"],
                          ["showScores", "Confidence"],
                          ["showFill", "Box Tint"],
                        ] as const
                      ).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => updateSettings({ [key]: !settings[key] })}
                          className={cn(
                            "rounded-lg border px-2.5 py-1.5 font-medium transition-colors",
                            settings[key]
                              ? "border-[#20B8FF]/35 bg-[#20B8FF]/12 text-[#F5F8FC]"
                              : "border-white/[0.08] bg-white/[0.03] text-[#8FA4B9]"
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => updateSettings({ mirrorCamera: !settings.mirrorCamera })}
                      className={cn(
                        "flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors",
                        settings.mirrorCamera
                          ? "border-[#28D9E8]/35 bg-[#28D9E8]/12 text-[#28D9E8]"
                          : "border-white/[0.08] bg-white/[0.03] text-[#8FA4B9]"
                      )}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <FlipHorizontal2 className="h-3.5 w-3.5" />
                        Mirror Camera
                      </span>
                      <span>{settings.mirrorCamera ? "ON" : "OFF"}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: AI Detection Results Panel */}
        <div className="xl:col-span-4">
          <DetectionPanel
            result={result}
            filteredPredictions={filteredPredictions}
            confidenceThreshold={settings.confidenceThreshold}
            isProcessing={isProcessing}
            isCameraActive={isCameraActive}
            error={apiError}
            errorCode={apiErrorCode}
            config={config}
            hoveredIndex={hoveredIndex}
            onHoverPrediction={setHoveredIndex}
          />
        </div>
      </div>
    </div>
  );
}
