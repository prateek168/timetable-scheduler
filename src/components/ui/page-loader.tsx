"use client";

import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageLoader({
  label = "Loading…",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-[40vh] flex-col items-center justify-center gap-4 py-16 text-muted-foreground",
        className,
      )}
    >
      <Loader2 className="h-10 w-10 animate-spin text-foreground" aria-hidden />
      <p className="text-sm font-medium text-foreground">{label}</p>
      <ElectricBar className="w-48" />
    </div>
  );
}

/** Indeterminate progress strip (electric / charging style). */
export function ElectricBar({ className }: { className?: string }) {
  return (
    <div
      className={cn("h-1.5 overflow-hidden rounded-full bg-muted", className)}
      role="progressbar"
      aria-valuetext="Loading"
    >
      <div className="electric-bar-fill h-full rounded-full bg-primary" />
    </div>
  );
}

export function InlineGeneratingBar({ className }: { className?: string }) {
  return (
    <div className={cn("w-full max-w-md", className)}>
      <ElectricBar className="h-2 w-full" />
      <p className="mt-2 text-center text-xs text-muted-foreground">Optimizing schedule…</p>
    </div>
  );
}
