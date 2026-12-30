"use client";

import { useCallback, useRef, useState } from "react";
import { UploadCloud, FileImage, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const ACCEPTED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const ACCEPTED_EXT = ".jpg,.jpeg,.png,.webp";
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

interface ImageUploaderProps {
  onFileSelected: (file: File) => void;
  disabled?: boolean;
  compact?: boolean;
  externalInputRef?: React.RefObject<HTMLInputElement | null>;
}

export function ImageUploader({
  onFileSelected,
  disabled = false,
  compact = false,
  externalInputRef,
}: ImageUploaderProps) {
  const internalRef = useRef<HTMLInputElement | null>(null);
  const inputRef = externalInputRef ?? internalRef;
  const [dragging, setDragging] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const validateAndEmit = useCallback(
    (file: File | undefined | null) => {
      setValidationError(null);
      if (!file) return;

      const mime = (file.type || "").toLowerCase();
      const lowerName = file.name.toLowerCase();
      const hasValidExt =
        lowerName.endsWith(".jpg") ||
        lowerName.endsWith(".jpeg") ||
        lowerName.endsWith(".png") ||
        lowerName.endsWith(".webp");

      if ((!mime || !ACCEPTED_TYPES.includes(mime)) && !hasValidExt) {
        setValidationError(
          "Unsupported file type. Please upload a JPG, JPEG, PNG, or WEBP image."
        );
        return;
      }

      if (file.size === 0) {
        setValidationError("The selected image file is empty.");
        return;
      }

      if (file.size > MAX_BYTES) {
        setValidationError(
          `Image is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum allowed size is 10 MB.`
        );
        return;
      }

      onFileSelected(file);
    },
    [onFileSelected]
  );

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    if (disabled) return;
    validateAndEmit(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="w-full">
      <input
        ref={inputRef as React.RefObject<HTMLInputElement>}
        type="file"
        accept={ACCEPTED_EXT}
        className="hidden"
        onChange={(e) => {
          validateAndEmit(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <div
        role="button"
        tabIndex={0}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !disabled) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "group relative flex w-full cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed transition-all duration-200",
          compact ? "px-5 py-6" : "px-6 py-12 min-h-[280px]",
          dragging
            ? "border-[#20B8FF] bg-[#20B8FF]/10 shadow-glow"
            : "border-white/[0.14] bg-[#0B1726]/65 hover:border-[#20B8FF]/45 hover:bg-[#101E30]/75",
          disabled && "cursor-not-allowed opacity-60"
        )}
      >
        <div
          className={cn(
            "flex items-center justify-center rounded-2xl border border-[#20B8FF]/25 bg-[#20B8FF]/10 text-[#28D9E8] transition-transform duration-200 group-hover:scale-105",
            compact ? "h-10 w-10" : "h-14 w-14"
          )}
        >
          <UploadCloud className={compact ? "h-5 w-5" : "h-7 w-7"} />
        </div>

        <p className={cn("font-semibold text-[#F5F8FC]", compact ? "mt-3 text-sm" : "mt-4 text-base")}>
          Drop laboratory image here, or <span className="text-[#20B8FF]">browse files</span>
        </p>

        <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-xs text-[#8FA4B9]">
          <span className="inline-flex items-center gap-1 rounded-md border border-white/[0.07] bg-white/[0.03] px-2 py-0.5 font-mono text-[11px]">
            <FileImage className="h-3 w-3 text-[#28D9E8]" />
            JPG, JPEG, PNG, WEBP
          </span>
          <span>Max 10 MB</span>
        </div>
      </div>

      {validationError && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-400/25 bg-rose-500/[0.08] px-3.5 py-2.5 text-xs text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{validationError}</span>
        </div>
      )}
    </div>
  );
}
