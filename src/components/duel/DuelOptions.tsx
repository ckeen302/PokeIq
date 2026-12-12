"use client";

import { cn } from "@/lib/utils";

/**
 * The duel cards' options, the same on every puzzle game (Pokédle, PokéConnections, Pikadoku): a label on its own
 * line, then the choice under it, so the rows line up; on a phone (the pop-up's bottom sheet) both are centred.
 */
export function DuelOption({ label, icon, children }: { label: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5 max-md:flex max-md:flex-col max-md:items-center">
      <p className="hud-label flex items-center gap-1">
        {icon}
        {label}
      </p>
      {children}
    </div>
  );
}

const item = "h-8 rounded px-3 text-xs font-semibold transition-colors";
const on = "bg-primary text-primary-foreground";
const off = "text-muted-foreground hover:text-foreground";

/** One of a few: the site's segmented control (Pokédle's Classic / Stats switch). */
export function DuelSegmented<T extends string | number | boolean>({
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
  return (
    <div className="inline-flex flex-wrap justify-center rounded-md border border-foreground/15 p-0.5" role="radiogroup" aria-label={label} data-testid={testId}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" role="radio" aria-checked={o.value === value} title={o.title} data-testid={o.testId} onClick={() => onChange(o.value)} className={cn(item, o.value === value ? on : off)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Any of several (at least one stays on): the same size and corners as the segmented control's buttons. */
export function DuelToggles<T extends string>({ values, options, onChange, label }: { values: T[]; options: { value: T; label: string }[]; onChange: (next: T[]) => void; label: string }) {
  return (
    <div className="flex flex-wrap gap-1.5 max-md:justify-center" role="group" aria-label={label}>
      {options.map((o) => {
        const pressed = values.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={pressed}
            onClick={() => {
              const next = pressed ? values.filter((v) => v !== o.value) : [...values, o.value];
              if (next.length) onChange(next);
            }}
            className={cn(item, "border", pressed ? "border-primary bg-primary/15 text-foreground" : "border-foreground/15 text-muted-foreground hover:text-foreground")}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
