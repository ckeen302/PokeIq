"use client";

import { useId, type CSSProperties } from "react";
import { Coffee } from "lucide-react";
import { COFFEE_URL, SOCIALS } from "@/lib/support";
import { SOCIAL_PATHS } from "@/lib/social-icons";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";
import home from "@/messages/home";

type Id = (typeof SOCIALS)[number]["id"] | "coffee";

/**
 * Each network's colours: its icon on a dark page (--dk), on a light one (--lt), and the brand fill the
 * bubble takes on hover with the icon colour over it (--fill, --on). Instagram's icon is its gradient.
 */
const LOOK: Record<Id, Record<string, string>> = {
  tiktok: { "--dk": "#ffffff", "--lt": "#111111", "--fill": "#111111", "--on": "#ffffff" },
  instagram: { "--dk": "#f0479a", "--lt": "#d6249f", "--fill": "radial-gradient(circle at 30% 107%,#fdf497 0%,#fd5949 45%,#d6249f 62%,#285aeb 92%)", "--on": "#ffffff" },
  x: { "--dk": "#ffffff", "--lt": "#111111", "--fill": "#111111", "--on": "#ffffff" },
  youtube: { "--dk": "#ff3b55", "--lt": "#e0001b", "--fill": "#ff0033", "--on": "#ffffff" },
  discord: { "--dk": "#8f99ff", "--lt": "#5865f2", "--fill": "#5865f2", "--on": "#ffffff" },
  coffee: { "--dk": "#ffdd00", "--lt": "#c79400", "--fill": "#ffdd00", "--on": "#0d0c22" },
};

/** TikTok's icon keeps its cyan and pink offset shadows. */
const TIKTOK_EDGE = "[filter:drop-shadow(-1px_-1px_0_#25f4ee)_drop-shadow(1px_1px_0_#fe2c55)]";

const BUBBLE = cn(
  "group relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-full",
  // Dark: glass. Light: white with a hairline and a soft shadow.
  "bg-white/[0.06] ring-1 ring-inset ring-white/[0.12] backdrop-blur-sm",
  "[.light_&]:bg-white [.light_&]:ring-black/[0.08] [.light_&]:shadow-[0_1px_2px_rgb(30_20_60/0.06),0_4px_12px_-4px_rgb(30_20_60/0.12)]",
  "text-[var(--dk)] [.light_&]:text-[var(--lt)] hover:text-[var(--on)] [.light_&]:hover:text-[var(--on)]",
  "transition-[transform,color,box-shadow] duration-200 hover:-translate-y-0.5 hover:ring-transparent",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transition-none",
);

/** The brand fill, faded in on hover under the icon. */
function Fill() {
  return <span className="absolute inset-0 rounded-full opacity-0 transition-opacity duration-200 [background:var(--fill)] group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden />;
}

/** PokéIQ's socials as a row of bubbles, one per network, then Buy Me a Coffee. On the home page under Today, and on the PokéGuessr hub. */
export function SocialBubbles({ className }: { className?: string }) {
  const t = useT(home);
  const ig = useId().replace(/:/g, "");
  return (
    <ul className={cn("flex items-center gap-2.5", className)} aria-label={t("socials")} data-testid="socials">
      {SOCIALS.map((s) => (
        <li key={s.id}>
          <a
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("socialOn", { name: s.name })}
            title={s.name}
            data-testid={`social-${s.id}`}
            style={LOOK[s.id] as CSSProperties}
            className={BUBBLE}
          >
            <Fill />
            <svg viewBox="0 0 24 24" className={cn("relative h-[18px] w-[18px]", s.id === "tiktok" && TIKTOK_EDGE)} aria-hidden>
              {s.id === "instagram" ? (
                <defs>
                  <radialGradient id={ig} cx="30%" cy="107%" r="150%">
                    <stop offset="0" stopColor="#fdb44b" />
                    <stop offset=".35" stopColor="#fd5949" />
                    <stop offset=".6" stopColor="#d6249f" />
                    <stop offset=".9" stopColor="#285aeb" />
                  </radialGradient>
                </defs>
              ) : null}
              <path
                d={SOCIAL_PATHS[s.id]}
                fill={s.id === "instagram" ? `url(#${ig})` : "currentColor"}
                className={s.id === "instagram" ? "group-hover:[fill:#fff] group-focus-visible:[fill:#fff]" : undefined}
              />
            </svg>
          </a>
        </li>
      ))}
      <li>
        <a
          href={COFFEE_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("coffee")}
          title={t("coffee")}
          data-testid="social-coffee"
          style={LOOK.coffee as CSSProperties}
          className={BUBBLE}
        >
          <Fill />
          <Coffee className="relative h-[18px] w-[18px]" strokeWidth={2.3} aria-hidden />
        </a>
      </li>
    </ul>
  );
}
