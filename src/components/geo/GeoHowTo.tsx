"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarDays, Swords, Target } from "lucide-react";
import { HowToActions, HowToDialog, HowToRules } from "@/components/howto/shared";
import { GuessrDemo } from "@/components/howto/GuessrDemo";
import { GEO_MAX_ROUND_SCORE, GEO_ROUNDS } from "@/lib/geo-types";
import { PREFS_KEY, seenDemo } from "./GeoHowToButton";
import { useT } from "@/i18n/client";
import { formatNumber } from "@/i18n/format";
import geoHowto from "@/messages/geo-howto";

export { HowToHelpButton } from "./GeoHowToButton";

/**
 * PokéGuessr's "How to play" pop-up: opens by itself once per visit until "Don't show again", and on the `pokeiq:howto` event.
 * Loaded on demand by GeoHowToLoader, which opens it at once (`defaultOpen`).
 */
export function GeoHowTo({ defaultOpen = false }: { defaultOpen?: boolean } = {}) {
  const t = useT(geoHowto);
  const fmt = (n: number) => formatNumber(n, t.locale);
  const [open, setOpen] = useState(defaultOpen);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener("pokeiq:howto", show);
    return () => window.removeEventListener("pokeiq:howto", show);
  }, []);
  const shown = useRef(false);
  useEffect(() => {
    if (shown.current) return;
    shown.current = true;
    if (!seenDemo()) setOpen(true);
  }, []);
  const close = useCallback(() => setOpen(false), []);
  const never = useCallback(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ seenHowToDemo: true }));
    } catch {
      // Private mode: it stays closed for this visit only.
    }
    setOpen(false);
  }, []);
  if (!open) return null;
  return (
    <HowToDialog onClose={close} testId="howto-sheet" footer={<HowToActions onClose={close} onNever={never} />}>
      <GuessrDemo />
      <HowToRules
        rules={[
          { icon: <Target />, title: t("rules.points.title", { max: fmt(GEO_MAX_ROUND_SCORE) }), body: t("rules.points.body") },
          { icon: <CalendarDays />, title: t("rules.modes.title"), body: t("rules.modes.body", { daily: GEO_ROUNDS }) },
          { icon: <Swords />, title: t("rules.duels.title"), body: t("rules.duels.body") },
        ]}
      />
    </HowToDialog>
  );
}
