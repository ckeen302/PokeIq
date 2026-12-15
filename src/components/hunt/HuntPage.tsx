"use client";

import { BackButtonClient } from "@/components/ui/BackButtonClient";
import type { GeoRegionInfo } from "@/lib/geo-types";
import { useT } from "@/i18n/client";
import huntNs from "@/messages/hunt";
import { HuntGame } from "./HuntGame";

/** /pokeguessr/hunt: a link back to PokéGuessr, the hunt's title, and its setup. */
export function HuntPage({ maps }: { maps: GeoRegionInfo[] }) {
  const t = useT(huntNs);
  return (
    <div className="mx-auto max-w-6xl space-y-6" data-testid="hunt-page">
      <div className="space-y-2">
        <BackButtonClient href="/pokeguessr#hunt" label={t("setup.back")} className="mb-1" />
        <h1 className="font-display text-[1.75rem] leading-9 font-bold uppercase tracking-tight sm:text-5xl">{t("name")}</h1>
      </div>
      <HuntGame maps={maps} />
    </div>
  );
}
