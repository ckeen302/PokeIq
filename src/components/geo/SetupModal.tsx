"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Image, { type StaticImageData } from "next/image";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { CARD } from "./HubTop";

/**
 * A mode's setup, centred over the hub in the hub's own purple face. On a phone it rises as a bottom sheet: the
 * header and the footer stay put, and the body scrolls inside the sheet, so the Start button is never cut off.
 * One shell for Classic, Pokémon Hunt, Duels, Ranked, Party and a multiplayer room's lobby: each hands it a title,
 * a line of copy, the mode's emblem, its options as children and its action as the footer.
 *
 * Escape and the backdrop close it; focus goes to the close button on open and back to whatever opened it (the
 * mode's card) on close.
 */
export function SetupModal({
  open,
  onClose,
  title,
  blurb,
  emblem,
  icon,
  footer,
  children,
  testId,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  /** One line under the title. */
  blurb?: ReactNode;
  /** The mode's own art, shown in an icon well beside the title. */
  emblem?: StaticImageData;
  /** Used when there is no emblem. */
  icon?: ReactNode;
  /** The action bar: the single primary button (and anything that belongs beside it). Stays pinned at the bottom. */
  footer?: ReactNode;
  children: ReactNode;
  testId?: string;
  /** A wider sheet for a lobby or a dense setup (desktop only). */
  wide?: boolean;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<Element | null>(null);
  const labelId = useId();
  const blurbId = useId();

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
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" data-testid={testId}>
      <div className="absolute inset-0 bg-[#0b0a18]/70 backdrop-blur-sm [.light_&]:bg-[#2a2170]/35" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelId}
        aria-describedby={blurb ? blurbId : undefined}
        className={cn(
          CARD,
          "relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-b-none rounded-t-3xl pb-[env(safe-area-inset-bottom)] sm:max-h-[min(88vh,820px)] sm:rounded-2xl",
          wide ? "sm:max-w-3xl" : "sm:max-w-2xl",
        )}
      >
        {/* Header: the mode's art in an icon well, its name, one line of copy, the close button. */}
        <div className="flex shrink-0 items-start gap-4 px-5 pb-4 pt-5 sm:px-6 sm:pt-6">
          <span className="screen icon-well flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl text-[#c9c0ff] [.light_&]:text-[#4a3bb0]" aria-hidden>
            {emblem ? <Image src={emblem} alt="" className="h-full w-full object-contain p-1" sizes="64px" /> : icon}
          </span>
          <div className="min-w-0 flex-1 space-y-1.5">
            <h2 id={labelId} className="font-display text-2xl font-bold uppercase italic leading-[1.05] text-white [text-shadow:0_2px_0_rgb(18_10_60/0.6)] [.light_&]:text-[#1d1552] [.light_&]:[text-shadow:none] sm:text-3xl">
              {title}
            </h2>
            {blurb && (
              <p id={blurbId} className="text-sm leading-snug text-[#d9d2ff]/85 [.light_&]:text-[#5a4fa0]">
                {blurb}
              </p>
            )}
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-1 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9c0ff] [.light_&]:text-[#4a3bb0] [.light_&]:hover:bg-[#4a3bb0]/10 [.light_&]:focus-visible:ring-[#4a3bb0]"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        {/* The body scrolls inside the sheet; the header and the footer do not move. */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-white/10 px-5 py-5 sm:px-6 [.light_&]:border-[#d4c9ff]/70">{children}</div>

        {footer && <div className="shrink-0 border-t border-white/10 bg-[#1a1545]/40 px-5 py-4 sm:px-6 [.light_&]:border-[#d4c9ff]/70 [.light_&]:bg-[#f3efff]/70">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/** One group of options in a setup: a small label, then its controls. The label is 12px or larger. */
export function SetupSection({ label, hint, children, className }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("space-y-2.5", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#c9c0ff] [.light_&]:text-[#4a3bb0]">{label}</h3>
        {hint && <p className="text-xs text-[#d9d2ff]/70 [.light_&]:text-[#6b5fb5]">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

/**
 * A row of mutually exclusive choices (a segmented control). Each option is at least 44px tall, shows its state with
 * a fill and an outline (not colour alone), and wraps on a phone unless `scroll` asks for one sliding row.
 */
export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
  testId,
  columns,
  scroll,
}: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode; disabled?: boolean; testId?: string }[];
  onChange: (v: T) => void;
  testId?: string;
  /** Equal-width columns (for three or four short options); otherwise options size to their text. */
  columns?: 2 | 3 | 4;
  /** On a phone, one row that slides sideways (like the map tiles) instead of wrapping; wraps from sm up. */
  scroll?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        columns ? "grid gap-2" : scroll ? "-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden" : "flex flex-wrap gap-2",
        columns === 2 && "grid-cols-2",
        columns === 3 && "grid-cols-3",
        columns === 4 && "grid-cols-2 sm:grid-cols-4",
      )}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={o.disabled}
            onClick={() => onChange(o.value)}
            data-testid={o.testId ?? (testId ? `${testId}-${o.value}` : undefined)}
            className={cn(
              "flex min-h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-4 font-display text-sm font-bold uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9c0ff] disabled:cursor-not-allowed disabled:opacity-40 [.light_&]:focus-visible:ring-[#4a3bb0]",
              on
                ? "bg-[#c9c0ff] text-[#1d1552] shadow-[inset_0_-2px_0_rgb(40_30_120/0.25)] [.light_&]:bg-[#4a3bb0] [.light_&]:text-white [.light_&]:shadow-none"
                : "bg-white/[0.06] text-[#d9d2ff] ring-1 ring-inset ring-white/15 hover:bg-white/12 hover:text-white [.light_&]:bg-white [.light_&]:text-[#4a3bb0] [.light_&]:ring-[#d4c9ff] [.light_&]:hover:bg-[#f3efff]",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** The primary action in a setup's footer: full width, tall, and the one bright thing in the sheet. */
export function PrimaryAction({
  children,
  onClick,
  disabled,
  type = "button",
  testId,
  ...rest
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
  testId?: string;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "disabled" | "type">) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
      {...rest}
      className={cn(
        "flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#ff6fa8] to-[#e8457f] px-6 font-display text-lg font-bold uppercase italic tracking-wide text-white shadow-[inset_0_2px_0_rgb(255_255_255/0.35),0_6px_18px_rgb(232_69_127/0.35)] transition-[filter,transform] hover:brightness-110 active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:brightness-100 [.light_&]:shadow-[inset_0_2px_0_rgb(255_255_255/0.4),0_6px_16px_rgb(232_69_127/0.3)]",
        rest.className,
      )}
    >
      {children}
    </button>
  );
}
