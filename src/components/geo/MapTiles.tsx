"use client";

import { Check } from "lucide-react";
import type { GeoRegionInfo } from "@/lib/geo-types";
import { WORLD_REGION } from "@/lib/geo-types";

/** The World tile is the site's 3D globe: the night one in dark mode, the day one in light mode (scripts/build-map-tiles.sh). */
const WORLD_GLOBE_TILE = "/geo/classic-tiles/world.webp";
const WORLD_GLOBE_TILE_LIGHT = "/geo/classic-tiles/world-light.webp";
import { cn } from "@/lib/utils";
import { useGeoNames } from "@/lib/geo-i18n-client";
import { WORLD_MAP as WORLD_MAP_SRC, WORLD_THUMB } from "./GeoMap";

/** A map's picture on its tile: the world's thumbnail, else the region's preview (or its map). */
const tileImage = (src: string) => (src === WORLD_MAP_SRC ? WORLD_THUMB : src);

/**
 * A map picker as region picture tiles: the name on each, a check on the picked one. Classic's solo setup and
 * Pokémon Hunt's setup both use it. `isDisabled` greys out a tile that can't be picked right now.
 */
export function MapTiles({
  maps,
  value,
  onChange,
  label,
  tilePrefix,
  testId,
  isDisabled,
  pictures,
}: {
  maps: GeoRegionInfo[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  /** Each tile's test id is `${tilePrefix}-${map id}`. */
  tilePrefix: string;
  testId?: string;
  isDisabled?: (id: string) => boolean;
  /** Pictures a tile shows instead of its region's preview: each map id's picture file. */
  pictures?: Record<string, string>;
}) {
  const names = useGeoNames();
  return (
    <div role="radiogroup" aria-label={label} className="-mx-4 flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-px-4 px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:snap-none sm:grid-cols-4 sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden" data-testid={testId}>
      {maps.map((r) => {
        const on = r.id === value;
        return (
          <button
            key={r.id}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={isDisabled?.(r.id)}
            onClick={() => onChange(r.id)}
            data-testid={`${tilePrefix}-${r.id}`}
            data-map={r.id}
            className={cn(
              "group relative aspect-[16/10] w-[42%] shrink-0 snap-start overflow-hidden rounded-xl sm:w-auto bg-[#165c97] ring-2 transition-[box-shadow,transform,opacity] focus-visible:outline-none focus-visible:ring-[#c9c0ff] disabled:cursor-not-allowed disabled:opacity-40 [.light_&]:focus-visible:ring-[#4a3bb0]",
              on ? "ring-[#c9c0ff] shadow-[0_0_0_3px_rgb(201_192_255/0.25)] [.light_&]:ring-[#4a3bb0] [.light_&]:shadow-[0_0_0_3px_rgb(74_59_176/0.2)]" : "opacity-80 ring-white/10 hover:opacity-100 hover:ring-white/30 [.light_&]:ring-[#d4c9ff]",
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- a static picture of the tile */}
            <img src={pictures?.[r.id] ?? (r.id === WORLD_REGION ? tileImage(r.map.src) : (r.preview ?? tileImage(r.map.src)))} alt="" loading="lazy" decoding="async" className={cn("absolute inset-0 h-full w-full object-cover", pictures?.[r.id] === WORLD_GLOBE_TILE && "[.light_&]:hidden")} />
            {pictures?.[r.id] === WORLD_GLOBE_TILE && (
              // eslint-disable-next-line @next/next/no-img-element -- the globe by day, for light mode
              <img src={WORLD_GLOBE_TILE_LIGHT} alt="" loading="lazy" decoding="async" className="absolute inset-0 hidden h-full w-full object-cover [.light_&]:block" />
            )}
            <span className={cn("absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t to-transparent px-2.5 pb-2 text-left", r.id === WORLD_REGION ? "from-[#0b0a18]/55 pt-4" : "from-[#0b0a18]/90 via-[#0b0a18]/50 pt-6")}>
              <span className="min-w-0 truncate font-display text-sm font-bold uppercase text-white [text-shadow:0_1px_0_rgb(0_0_0/0.5)]">{names.map(r)}</span>
              {on && (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#c9c0ff] text-[#1d1552]">
                  <Check className="h-3.5 w-3.5" aria-hidden />
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
