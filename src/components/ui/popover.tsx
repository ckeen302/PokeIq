"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * A panel that drops down from a trigger. Put it next to its trigger inside
 * a `relative` wrapper: a click anywhere outside that wrapper, or Escape,
 * calls `onClose` (the trigger itself toggles it).
 */
export function Popover({
  open,
  onClose,
  label,
  align = "center",
  className,
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** The panel's accessible name. */
  label: string;
  align?: "start" | "center" | "end";
  className?: string;
  children: React.ReactNode;
}) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const wrapper = ref.current?.parentElement;
      if (wrapper && !wrapper.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      // Stopped so a dialog or modal the popover sits inside doesn't also close on the same Escape.
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener("pointerdown", onDown);
    // Capture phase, so this runs (and can stop the event) before a dialog or modal the popover sits inside
    // gets its own bubble-phase Escape listener on document, which would otherwise also close that.
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={label}
      className={cn(
        "absolute top-full z-40 mt-2 max-h-[75vh] overflow-y-auto rounded-lg border bg-card p-4 text-left text-card-foreground shadow-[0_16px_40px_-12px_hsl(var(--shade)/0.8)]",
        align === "start" && "left-0",
        align === "end" && "right-0",
        align === "center" && "left-1/2 -translate-x-1/2",
        className
      )}
    >
      {children}
    </div>
  );
}
