"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { CARD } from "./HubTop";

/**
 * A mode's setup, centred over the hub in the hub's own purple face, instead of a plain form the page scrolled
 * down to. One shell for Classic, Pokémon Hunt, Duels, Ranked and Party: each hands it a title, an icon and its
 * own options as children. Escape and the backdrop close it; focus goes to the close button on open and back to
 * whatever opened it (the mode's card) on close, so a keyboard or screen-reader user lands where they started.
 */
export function SetupModal({
  open,
  onClose,
  title,
  icon,
  children,
  testId,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  icon?: ReactNode;
  children: ReactNode;
  testId?: string;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<Element | null>(null);
  const labelId = useId();

  useEffect(() => {
    if (!open) return;
    openerRef.current = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = prevOverflow;
      if (openerRef.current instanceof HTMLElement) openerRef.current.focus();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onClose is stable enough for this; re-running on every change would re-grab focus
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" data-testid={testId}>
      <div className="absolute inset-0 bg-[#0b0a18]/70 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelId}
        className={cn(CARD, "relative flex max-h-[88vh] w-full flex-col overflow-hidden rounded-b-none sm:max-w-2xl sm:rounded-2xl")}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4 [.light_&]:border-[#d4c9ff]/70">
          {icon && <span className="flex h-8 w-8 shrink-0 items-center justify-center text-[#c9c0ff] [.light_&]:text-[#4a3bb0]">{icon}</span>}
          <h2 id={labelId} className="min-w-0 flex-1 truncate font-display text-xl font-bold uppercase italic leading-none text-white [text-shadow:0_2px_0_rgb(18_10_60/0.6)] [.light_&]:text-[#1d1552] [.light_&]:[text-shadow:none]">
            {title}
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white [.light_&]:text-[#4a3bb0] [.light_&]:hover:bg-[#4a3bb0]/10"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain p-5 sm:p-6">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
