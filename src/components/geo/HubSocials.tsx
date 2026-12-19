"use client";

import type { CSSProperties } from "react";
import { Coffee } from "lucide-react";
import { COFFEE_URL, SOCIALS } from "@/lib/support";
import { SOCIAL_PATHS } from "@/lib/social-icons";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";
import home from "@/messages/home";

type Id = (typeof SOCIALS)[number]["id"];

/** Each network's own bubble: its colours, a highlight along the top and a glow in its colour. */
const LOOK: Record<Id, CSSProperties> = {
  tiktok: {
    background: "linear-gradient(145deg,#2a2a2e,#050505)",
    boxShadow: "inset 0 2px 0 rgb(255 255 255/.32),inset 0 -3px 6px rgb(0 0 0/.25),0 0 0 1px rgb(37 244 238/.35),0 8px 20px rgb(254 44 85/.28)",
  },
  instagram: {
    background: "radial-gradient(circle at 30% 107%,#fdf497 0%,#fd5949 45%,#d6249f 62%,#285aeb 92%)",
    boxShadow: "inset 0 2px 0 rgb(255 255 255/.32),inset 0 -3px 6px rgb(0 0 0/.25),0 8px 22px rgb(214 36 159/.45)",
  },
  x: {
    background: "linear-gradient(145deg,#2a2a2e,#000)",
    boxShadow: "inset 0 2px 0 rgb(255 255 255/.32),inset 0 -3px 6px rgb(0 0 0/.25),0 0 0 1px rgb(255 255 255/.22),0 8px 20px rgb(0 0 0/.5)",
  },
  youtube: {
    background: "linear-gradient(145deg,#ff4d5e,#e0001b)",
    boxShadow: "inset 0 2px 0 rgb(255 255 255/.32),inset 0 -3px 6px rgb(0 0 0/.25),0 8px 22px rgb(255 0 51/.45)",
  },
  discord: {
    background: "linear-gradient(145deg,#7983f5,#4752e0)",
    boxShadow: "inset 0 2px 0 rgb(255 255 255/.32),inset 0 -3px 6px rgb(0 0 0/.25),0 8px 22px rgb(88 101 242/.5)",
  },
};

/** Buy Me a Coffee's own yellow, with the cup in near-black like its logo. */
const COFFEE_LOOK: CSSProperties = {
  background: "linear-gradient(145deg,#ffe94d,#ffcc00)",
  boxShadow: "inset 0 2px 0 rgb(255 255 255/.55),inset 0 -3px 6px rgb(0 0 0/.12),0 8px 22px rgb(255 204 0/.4)",
};

const BUBBLE =
  "flex h-12 w-12 max-[389px]:h-11 max-[389px]:w-11 items-center justify-center rounded-full transition-[transform,filter] duration-200 hover:-translate-y-1 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#09081a] motion-reduce:transition-none md:h-11 md:w-11";

/** PokéIQ's socials as a row of bubbles, one per network, then Buy Me a Coffee: the hub's bottom-right corner, or under the modes on a phone. */
export function HubSocials({ className }: { className?: string }) {
  const t = useT(home);
  return (
    <ul className={cn("flex items-center gap-3.5 max-[389px]:gap-2 md:gap-2.5", className)} aria-label={t("socials")} data-testid="geo-socials">
      {SOCIALS.map((s) => (
        <li key={s.id}>
          <a
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("socialOn", { name: s.name })}
            title={s.name}
            data-testid={`geo-social-${s.id}`}
            style={LOOK[s.id]}
            className={cn(BUBBLE, "text-white")}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
              <path d={SOCIAL_PATHS[s.id]} />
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
          data-testid="geo-social-coffee"
          style={COFFEE_LOOK}
          className={cn(BUBBLE, "text-[#0d0c22]")}
        >
          <Coffee className="h-5 w-5" strokeWidth={2.4} aria-hidden />
        </a>
      </li>
    </ul>
  );
}
