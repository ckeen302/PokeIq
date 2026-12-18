"use client";

import { CalendarDays, Crosshair, Loader2, MapPin } from "lucide-react";
import { WORLD_REGION, type GeoRegionInfo } from "@/lib/geo-types";
import { cn } from "@/lib/utils";
import { CARD } from "@/components/geo/HubTop";
import { PrimaryAction, Segmented, SetupSection } from "@/components/geo/SetupModal";
import { MapTiles } from "@/components/geo/MapTiles";
import { RoundsPicker, TimerPicker } from "@/components/geo/GeoSettings";
import type { HuntRounds, HuntTimer } from "@/lib/hunt/types";
import { useT } from "@/i18n/client";
import { formatNumber } from "@/i18n/format";
import huntNs from "@/messages/hunt";
import { useGeoNames } from "@/lib/geo-i18n-client";
import { HuntBoardLine, type HuntBoardState } from "./HuntBoard";

/** What the setup's action starts: today's Daily, or a free hunt on the picked map. */
export type HuntPlay = "daily" | "free";

/**
 * Whether the setup offers today's Daily Hunt. It doesn't for now: the Daily has its own card on the hub (Classic's),
 * so the Hunt pop-up is the free hunt alone. Flip this to bring the Daily/Free choice and the Daily's card back.
 */
const HUNT_HAS_DAILY = false;

/**
 * The hunt's map tiles: wild grass in each region (public/geo/hunt-tiles). The world (with no picture of its own) shows
 * Classic's tile, the globe.
 */
const HUNT_TILES = new Set(["kanto", "johto", "hoenn", "sinnoh", "unova", "kalos", "alola", "galar", "paldea"]);
const HUNT_TILE_PICTURES: Record<string, string> = Object.fromEntries(
  ["world", "kanto", "johto", "hoenn", "sinnoh", "unova", "kalos", "alola", "galar", "paldea"].map((id) => [id, `/geo/${HUNT_TILES.has(id) ? "hunt" : "classic"}-tiles/${id}.webp`]),
);

/** The map a free hunt is played on: the picked one (the world if it's gone). */
export function huntPicked(maps: GeoRegionInfo[], map: string): GeoRegionInfo {
  return maps.find((m) => m.id === map) ?? maps[0];
}

/**
 * The setup's one action, a full-width button: in the modal it is the pinned footer (as Classic's Start is);
 * on the page it sits at the foot of the card.
 */
export function HuntPlayAction({
  mode,
  daily,
  picked,
  busy,
  onPlay,
}: {
  mode: HuntPlay;
  /** Today's Daily Hunt: its number, and the score once it's been played here. */
  daily: { n: number; score?: number } | null;
  picked: GeoRegionInfo;
  /** A hunt is starting: its button spins and the others wait. */
  busy?: HuntPlay | null;
  onPlay: (what: HuntPlay) => void;
}) {
  const t = useT(huntNs);
  const names = useGeoNames();
  if (mode === "daily") {
    const played = daily?.score !== undefined;
    return (
      <PrimaryAction onClick={() => onPlay("daily")} disabled={!daily || !!busy} testId="hunt-play-daily">
        {busy === "daily" ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <MapPin className="h-5 w-5" aria-hidden />}
        {played ? t("setup.daily.again") : t("setup.daily.play")}
      </PrimaryAction>
    );
  }
  return (
    <PrimaryAction onClick={() => onPlay("free")} disabled={!!busy} testId="hunt-play">
      {busy === "free" ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <MapPin className="h-5 w-5" aria-hidden />}
      {picked.id === WORLD_REGION ? t("setup.play") : t("setup.playOn", { map: names.map(picked) })}
    </PrimaryAction>
  );
}

/**
 * Pokémon Hunt's setup: a segmented choice between today's Daily Hunt and a free hunt. The Daily shows its card
 * with today's board in one line under it; a free hunt picks the map (the same tiles as Classic). There is one
 * difficulty: every hunt runs from a famous Pokémon to the hardest. The action is HuntPlayAction, in the modal's footer or, on the page
 * (`flat` off), at the foot of the card. Classic's palette, so it sits in the same purple face.
 */
export function HuntSetup({
  id = "hunt",
  maps,
  map,
  onMap,
  mode,
  onMode,
  onPlay,
  busy,
  daily,
  best,
  board,
  error,
  flat,
  rounds,
  onRounds,
  timer,
  onTimer,
}: {
  id?: string;
  /** The world, then the regions a hunt can be played on. */
  maps: GeoRegionInfo[];
  /** The picked map's id ("world", "kanto"). */
  map: string;
  onMap: (id: string) => void;
  mode: HuntPlay;
  onMode: (m: HuntPlay) => void;
  onPlay: (what: HuntPlay) => void;
  busy?: HuntPlay | null;
  /** Today's Daily Hunt: its number, and the score once it's been played here. */
  daily: { n: number; score?: number } | null;
  /** The best total for the picked map. */
  best?: number;
  board: HuntBoardState;
  error?: string | null;
  /** Inside a modal: the modal's face is the card, and its footer holds the action (so neither is drawn here). */
  flat?: boolean;
  /** A free hunt's game length and round clock: Classic's own pickers. */
  rounds: HuntRounds;
  onRounds: (n: HuntRounds) => void;
  timer: HuntTimer;
  onTimer: (s: HuntTimer) => void;
}) {
  const t = useT(huntNs);
  const fmt = (n: number) => formatNumber(n, t.locale);
  const picked = huntPicked(maps, map);
  const played = daily?.score !== undefined;
  const shown: HuntPlay = HUNT_HAS_DAILY ? mode : "free";

  const body = (
    <div className="space-y-7">
      {error && (
        <p role="alert" className="text-sm text-[#ffb3c6] [.light_&]:text-[#b0235a]" data-testid="hunt-setup-error">
          {error}
        </p>
      )}

      {HUNT_HAS_DAILY && (
        <Segmented<HuntPlay>
          label={t("setup.heading")}
          value={mode}
          onChange={onMode}
          testId="hunt-mode"
          columns={2}
          options={[
            { value: "daily", label: <span className="flex items-center gap-1.5"><CalendarDays className="h-4 w-4" aria-hidden />{t("setup.daily.title")}</span> },
            { value: "free", label: <span className="flex items-center gap-1.5"><Crosshair className="h-4 w-4" aria-hidden />{t("setup.free")}</span> },
          ]}
        />
      )}

      {shown === "daily" ? (
        <section className="space-y-3" data-testid="hunt-daily">
          <div className="rounded-xl bg-white/[0.06] p-4 ring-1 ring-inset ring-white/15 [.light_&]:bg-white [.light_&]:ring-[#d4c9ff]" data-testid="hunt-daily-card">
            <p className="text-xs font-semibold text-[#ffd27a] [.light_&]:text-[#8a5a00]">{daily ? t("setup.daily.label", { n: daily.n }) : t("setup.daily.title")}</p>
            <p className="mt-1 text-base leading-snug text-white [.light_&]:text-[#1d1552]">{played ? t("setup.daily.scored", { score: fmt(daily!.score!) }) : t("setup.daily.blurb")}</p>
          </div>
          {board.status === "ready" && <HuntBoardLine rows={board.rows} />}
        </section>
      ) : (
        <div className="space-y-7" data-testid="hunt-free">
          <SetupSection label={t("setup.map")}>
            <MapTiles maps={maps} value={picked.id} onChange={onMap} label={t("setup.map")} tilePrefix="hunt-map" testId="hunt-map-picker" pictures={HUNT_TILE_PICTURES} />
            {best !== undefined && <p className="text-xs font-semibold text-[#ffd27a] [.light_&]:text-[#8a5a00]">{t("setup.best", { score: fmt(best) })}</p>}
          </SetupSection>
          {/* How long, how many: the same choices as Classic. */}
          <div className="grid gap-x-6 gap-y-7 sm:grid-cols-2">
            <RoundsPicker value={rounds} onChange={onRounds} testId="hunt-rounds" />
            <TimerPicker value={timer} onChange={onTimer} testId="hunt-timer" />
          </div>
        </div>
      )}

      <p className="text-sm leading-relaxed text-[#d9d2ff]/80 [.light_&]:text-[#5a4fa0]" data-testid="hunt-how">
        {t("setup.how")}
      </p>
    </div>
  );

  if (flat) {
    return (
      <div id={id} data-testid="hunt-setup">
        {body}
      </div>
    );
  }

  // On the page (/pokeguessr/hunt): the same setup in a card of Classic's face, the action at its foot.
  return (
    <section id={id} className={cn(CARD, "scroll-mt-24 p-5 sm:p-6")} data-testid="hunt-setup">
      {/* No heading here: the page's own title already names the game. */}
      <p className="mb-6 text-sm text-[#d9d2ff]/85 [.light_&]:text-[#5a4fa0]">{t("setup.tagline")}</p>
      {body}
      <div className="mt-7">
        <HuntPlayAction mode={shown} daily={daily} picked={picked} busy={busy} onPlay={onPlay} />
      </div>
    </section>
  );
}
