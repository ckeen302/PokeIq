"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FormatInfo {
  id: string;
  name: string;
  /** "Singles" or "Doubles". */
  type: string;
  /** What the format's rules are. */
  blurb: string;
}

/**
 * The Battle page's formats: one centered dropdown, with the picked format's rules in a card under it. (A grid of
 * thirteen cards left an empty gray cell on its last row.) Escape or a click elsewhere closes it; the arrow keys
 * move through it.
 */
export function FormatsPicker({ formats, label }: { formats: FormatInfo[]; label: string }) {
  const [picked, setPicked] = useState(formats[0]?.id ?? "");
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const listId = useId();
  const current = formats.find((f) => f.id === picked) ?? formats[0];

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    list.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const move = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = [...(list.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
  };

  if (!current) return null;
  return (
    <div className="mx-auto w-full max-w-xl space-y-4" data-testid="formats-picker">
      <div ref={box} className="relative">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-label={label}
          className="flex h-12 w-full items-center justify-between gap-3 rounded-md border-2 border-screen/40 bg-background px-4 text-left transition-colors hover:border-screen focus-visible:border-screen focus-visible:outline-none"
          data-testid="formats-picker-button"
        >
          <span className="truncate font-display text-lg font-bold uppercase tracking-wide">{current.name}</span>
          <ChevronDown className={cn("h-5 w-5 shrink-0 text-screen transition-transform", open && "rotate-180")} aria-hidden />
        </button>
        {open && (
          <div
            ref={list}
            id={listId}
            role="listbox"
            aria-label={label}
            onKeyDown={move}
            className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 max-h-[60vh] space-y-0.5 overflow-y-auto rounded-lg border bg-card p-1.5 shadow-2xl"
          >
            {formats.map((f) => (
              <button
                key={f.id}
                type="button"
                role="option"
                aria-selected={f.id === picked}
                onClick={() => {
                  setPicked(f.id);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded px-3 py-2 text-left text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none",
                  f.id === picked && "bg-primary/15 font-semibold",
                )}
              >
                <span className="flex items-center gap-2 font-display uppercase tracking-wide">
                  {f.id === picked ? <Check className="h-4 w-4 text-screen" aria-hidden /> : <span className="w-4" aria-hidden />}
                  {f.name}
                </span>
                <span className="hud-label text-screen">{f.type}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="space-y-1.5 rounded-lg border bg-card p-5 text-center" aria-live="polite" data-testid="formats-picker-detail">
        <span className="hud-label text-screen">{current.type}</span>
        <p className="text-sm text-muted-foreground">{current.blurb}</p>
      </div>
    </div>
  );
}
