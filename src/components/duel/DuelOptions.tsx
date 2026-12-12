"use client";

import { useId, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The duel cards' options, the same on every puzzle game (Pokédle, PokéConnections, Pikadoku): one row each,
 * the label on the left and a drop-down on the right, like a settings list.
 */
export function DuelOption({ label, icon, children }: { label: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <p className="hud-label flex items-center gap-1">
        {icon}
        {label}
      </p>
      {children}
    </div>
  );
}

/** Every drop-down the same width, so their right edges line up down the list. */
const field =
  "relative h-10 w-40 rounded-md border border-foreground/15 bg-background pl-3 pr-8 text-left text-sm font-semibold text-foreground transition-colors hover:border-foreground/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";
const chevron = "pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-transform";

/** One of a few: a native drop-down (the phone's own picker on a phone). */
export function DuelSelect<T extends string | number | boolean>({
  value,
  options,
  onChange,
  label,
  testId,
}: {
  value: T;
  options: { value: T; label: string; title?: string; testId?: string }[];
  onChange: (v: T) => void;
  label: string;
  testId?: string;
}) {
  const at = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  return (
    <div className="relative">
      <select aria-label={label} data-testid={testId} value={at} onChange={(e) => onChange(options[Number(e.target.value)].value)} className={cn(field, "appearance-none")}>
        {options.map((o, i) => (
          <option key={String(o.value)} value={i} title={o.title} data-testid={o.testId}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className={chevron} aria-hidden />
    </div>
  );
}

/** Any of several (at least one stays on): a drop-down that opens a checklist under its row. */
export function DuelMultiSelect<T extends string>({ values, options, onChange, label }: { values: T[]; options: { value: T; label: string }[]; onChange: (next: T[]) => void; label: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const summary = options
    .filter((o) => values.includes(o.value))
    .map((o) => o.label)
    .join(", ");
  return (
    <>
      <button type="button" aria-expanded={open} aria-controls={id} aria-label={label} onClick={() => setOpen((v) => !v)} className={field}>
        <span className="block truncate">{summary}</span>
        <ChevronDown className={cn(chevron, open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div id={id} role="group" aria-label={label} className="grid basis-full grid-cols-2 gap-1 rounded-md border border-foreground/15 bg-background p-1">
          {options.map((o) => {
            const on = values.includes(o.value);
            return (
              <button
                key={o.value}
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => {
                  const next = on ? values.filter((v) => v !== o.value) : [...values, o.value];
                  if (next.length) onChange(next);
                }}
                className={cn("flex h-10 items-center gap-2 rounded px-2.5 text-left text-sm font-semibold transition-colors", on ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                <span className={cn("flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border", on ? "border-primary bg-primary text-primary-foreground" : "border-foreground/30")}>{on && <Check className="h-3 w-3" strokeWidth={3} aria-hidden />}</span>
                {o.label}
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
