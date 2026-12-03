"use client";

import { useEffect, useState } from "react";
import type { GeoAnswer } from "@/lib/geo-types";
import type { GeoLearn } from "@/lib/geo-learn-types";
import { placeLabel } from "@/lib/geo-names";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";
import geoNs from "@/messages/geo";
import geoNamesNs from "@/messages/geo-names";
import { useGeoNames } from "@/lib/geo-i18n-client";

const cache = new Map<string, Promise<GeoLearn | null>>();
/** The fact about a place, asked once per place (after the guess: the card never exists before it). */
function learnOf(answer: Pick<GeoAnswer, "name" | "region" | "parent">): Promise<GeoLearn | null> {
  const region = answer.region ?? "Kanto";
  const key = `${region}|${answer.parent ?? ""}|${answer.name}`;
  let p = cache.get(key);
  if (!p) {
    const q = new URLSearchParams({ name: answer.name, region, ...(answer.parent ? { parent: answer.parent } : {}) });
    p = fetch(`/api/geo/learn?${q}`)
      .then((r) => (r.ok ? (r.json() as Promise<GeoLearn>) : null))
      .catch(() => null);
    cache.set(key, p);
  }
  return p;
}

/**
 * The learn card under a round's result: the place (name, region and the
 * game the screenshot is from, with the screenshot as its artwork). No links
 * out (the Atlas, the Pokédex) and no fact: mid-game they only send players
 * off the game. Rendered only once the round is graded, so nothing here can
 * leak an answer.
 */
export function LearnCard({ answer, shot, map, className, learn: given }: { answer: GeoAnswer; shot?: string; map?: { name: string }; className?: string; /** The fact, when it came with the guess's answer (no request then). */ learn?: GeoLearn | null }) {
  const t = useT(geoNs);
  const names = useGeoNames();
  const gn = useT(geoNamesNs);
  const en = t.locale === "en";
  const [asked, setLearn] = useState<GeoLearn | null>(null);
  const learn = given !== undefined ? given : asked;
  useEffect(() => {
    if (given !== undefined) return;
    let off = false;
    setLearn(null);
    void learnOf(answer).then((l) => !off && setLearn(l));
    return () => {
      off = true;
    };
  }, [answer, given]);
  const place = en ? placeLabel(answer, map) : names.placeLabel(answer, map);
  const game = en ? `Pokémon ${answer.game}` : gn("game", { game: names.game(answer.game) });
  // One line each, in every language: a long name or game tag truncates (its whole text in the tooltip).
  return (
    <div className={cn("flex min-w-0 max-w-full items-start gap-3", className)} data-testid="geo-learn-card">
      {shot && (
        // eslint-disable-next-line @next/next/no-img-element -- the same cached screenshot, as a thumbnail
        <img src={shot} alt="" className="mt-0.5 h-12 w-16 shrink-0 rounded border border-white/20 object-cover" />
      )}
      <div className="min-w-0">
        <p className="truncate font-display text-base font-bold uppercase leading-tight max-md:text-sm" data-testid="geo-answer-place" title={place}>
          {place}
        </p>
        <p className="flex min-w-0 items-center gap-x-2 gap-y-0.5 whitespace-nowrap text-xs text-white/70 max-md:flex-wrap">
          {answer.region && <span className="shrink-0">{names.region(answer.region)}</span>}
          {learn?.type && learn.type !== "Other" && learn.type !== "Building" && (
            <span className="shrink-0 text-white/50">· {t.locale === "en" ? learn.type : gn.has(`types.${learn.type}`) ? gn(`types.${learn.type}` as "types.City") : learn.type}</span>
          )}
          <span className="min-w-0 max-w-full truncate rounded-sm border border-white/30 px-1.5 py-0.5 text-[11px] text-white" data-testid="geo-answer-game" title={game}>
            {game}
          </span>
        </p>
      </div>
    </div>
  );
}
