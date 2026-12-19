/**
 * Build the Legendaries table for Pokémon Hunt's "Legendaries and mythicals" theme.
 *
 *   npx tsx scripts/hunt/build-legendary.ts
 *
 * The main table (answers.json) is normal wild encounters only, so legendary and mythical Pokémon
 * have a table of their own: src/data/hunt/legendary.json. A place goes in only when BOTH agree:
 * the hand-checked list below (where the games really put the one-off encounter) and the site's
 * encounter data (src/data/encounters). The games and versions come from the data. Anything the
 * list names that the data doesn't back is reported and left out, never guessed.
 *
 * Left out on purpose: hubs that hold many legendaries in one room (Ramanas Park, the Max Lair),
 * Scarlet / Violet's Indigo Disk snack spawns, roamers, event-only Pokémon, gifts, and places the
 * map doesn't pin.
 */
import fs from "node:fs";
import path from "node:path";
import { VERSION_BY_KEY, versionOrder } from "../../src/lib/pokemon/encounter-types";
import { HUNT_MAP_REGIONS, HUNT_REGIONS, HUNT_REGION_OF_GEO, huntScales, type HuntEntry, type HuntMapRegionId, type HuntMethod, type HuntPlace, type HuntRegionId } from "../../src/lib/hunt/types";
import { loadInputs } from "./build";
import { buildGrid, goodShare, round3, type MapGrid, type Pt } from "./difficulty";
import { buildPlaceIndex, matchPlace, placeKey } from "./match";

export const LEGENDARY_METHOD = "Fixed encounter";

/** Dex number → the pinned places ("Region|Name") its one-off encounter is at. */
export const LEGENDARY_PLACES: Record<number, string[]> = {
  144: ["Kanto|Seafoam Islands", "Kalos|Sea Spirit's Den"],
  145: ["Kanto|Power Plant", "Kanto|Route 10", "Kalos|Sea Spirit's Den"],
  146: ["Kanto|Victory Road", "Sevii Islands|Mt. Ember", "Johto|Mt. Silver", "Kalos|Sea Spirit's Den"],
  150: ["Kanto|Cerulean Cave", "Kalos|Pokémon Village"],
  245: ["Johto|Bell Tower", "Kanto|Route 25"],
  249: ["Johto|Whirl Islands", "Hoenn|Sea Mauville"],
  250: ["Johto|Bell Tower", "Hoenn|Sea Mauville"],
  377: ["Hoenn|Desert Ruins", "Unova|Clay Tunnel"],
  378: ["Hoenn|Island Cave", "Unova|Clay Tunnel"],
  379: ["Hoenn|Ancient Tomb", "Unova|Clay Tunnel", "Crown Tundra|Iron Ruins"],
  380: ["Hoenn|Southern Island", "Unova|Dreamyard"],
  381: ["Hoenn|Southern Island", "Unova|Dreamyard"],
  382: ["Hoenn|Sootopolis City", "Johto|Route 47"],
  383: ["Hoenn|Sootopolis City", "Johto|Route 47"],
  384: ["Hoenn|Sky Pillar", "Johto|Route 47"],
  386: ["Hoenn|Sky Pillar"],
  480: ["Sinnoh|Lake Acuity", "Unova|Nacrene City"],
  481: ["Unova|Celestial Tower"],
  482: ["Sinnoh|Lake Valor", "Unova|Route 23"],
  483: ["Sinnoh|Spear Pillar"],
  484: ["Sinnoh|Spear Pillar"],
  485: ["Sinnoh|Stark Mountain", "Hoenn|Scorched Slab", "Unova|Reversal Mountain"],
  486: ["Sinnoh|Snowpoint Temple", "Hoenn|Island Cave", "Unova|Twist Mountain", "Crown Tundra|Giant's Bed"],
  487: ["Sinnoh|Turnback Cave", "Sinnoh|Distortion World"],
  488: ["Unova|Marvelous Bridge"],
  638: ["Unova|Mistralton Cave", "Unova|Route 13", "Crown Tundra|Frigid Sea"],
  639: ["Unova|Route 22", "Crown Tundra|Lakeside Cave"],
  640: ["Unova|Pinwheel Forest", "Unova|Route 11", "Crown Tundra|Giant's Bed"],
  643: ["Unova|N's Castle", "Unova|Dragonspiral Tower"],
  644: ["Unova|N's Castle", "Unova|Dragonspiral Tower"],
  645: ["Unova|Abundant Shrine"],
  646: ["Unova|Giant Chasm"],
  647: ["Crown Tundra|Ballimere Lake"],
  648: ["Blueberry Academy|Coastal Biome"],
  718: ["Kalos|Terminus Cave", "Alola|Resolution Cave"],
  785: ["Alola|Ruins of Conflict"],
  786: ["Alola|Ruins of Life"],
  788: ["Alola|Ruins of Hope"],
  800: ["Alola|Ten Carat Hill", "Alola|Mount Lanakila"],
  888: ["Galar|Hammerlocke"],
  889: ["Galar|Hammerlocke"],
  890: ["Galar|Hammerlocke"],
  894: ["Crown Tundra|Split-Decision Ruins"],
  895: ["Crown Tundra|Split-Decision Ruins"],
  896: ["Crown Tundra|Crown Shrine"],
  897: ["Crown Tundra|Crown Shrine"],
  898: ["Crown Tundra|Crown Shrine"],
  1001: ["Paldea|South Province (Area One)"],
  1002: ["Paldea|West Province (Area One)"],
  1003: ["Paldea|Socarrat Trail"],
  1004: ["Paldea|North Province (Area Two)"],
  1007: ["Paldea|Great Crater of Paldea"],
  1008: ["Paldea|Great Crater of Paldea"],
  1014: ["Kitakami|Paradise Barrens"],
  1015: ["Kitakami|Wistful Fields"],
  1016: ["Kitakami|Oni Mountain"],
  1017: ["Kitakami|Oni Mountain"],
  1024: ["Paldea|Great Crater of Paldea"],
};

/**
 * Games the data lists at a place that aren't the fixed encounter: left out.
 * Zapdos on Route 10 in Let's Go is a rare bird in the sky, not the Power Plant's one.
 * Southern Island in Ruby / Sapphire / Emerald needed the event-only Eon Ticket.
 */
export const LEGENDARY_SKIP: Record<number, Record<string, string[]>> = {
  145: { "Kanto|Route 10": ["lets-go-pikachu", "lets-go-eevee"] },
  380: { "Hoenn|Southern Island": ["ruby", "sapphire", "emerald"] },
  381: { "Hoenn|Southern Island": ["ruby", "sapphire", "emerald"] },
};

const HOME_BY_GEN: Record<number, HuntRegionId> = { 1: "kanto", 2: "johto", 3: "hoenn", 4: "sinnoh", 5: "unova", 6: "kalos", 7: "alola", 8: "galar", 9: "paldea" };

export function buildLegendary() {
  const inp = loadInputs();
  const idx = buildPlaceIndex(inp.geo.world.locations);
  const dexBy = new Map(inp.pokedex.map((p) => [p.id, p]));
  const { width: W, height: H, squarePx } = inp.geo.world.map;
  const world = (p: Pt): Pt => [p[0] * W, p[1] * H];
  const pinned = [...idx.pinned.values()];
  const worldGrid = buildGrid([0, 0, W, H], squarePx, pinned.map((p) => p.mask.map(world)));
  const scales = huntScales(inp.geo.world.crops);
  const regionGrids = new Map<HuntMapRegionId, { grid: MapGrid; regions: string[] }>();
  for (const id of HUNT_MAP_REGIONS) {
    const crop = inp.geo.world.crops[id];
    if (crop) regionGrids.set(id, { grid: buildGrid(crop.box, squarePx, pinned.filter((p) => crop.regions.includes(p.region)).map((p) => p.mask.map(world))), regions: crop.regions });
  }

  const entries: HuntEntry[] = [];
  const problems: string[] = [];
  for (const [dexKey, keys] of Object.entries(LEGENDARY_PLACES)) {
    const dex = Number(dexKey);
    const mon = dexBy.get(dex);
    if (!mon || !(mon.legendary || mon.mythical)) {
      problems.push(`#${dex}: not a legendary or mythical Pokémon in the Pokédex`);
      continue;
    }
    // The versions the data puts it at each listed place.
    const found = new Map<string, Set<string>>();
    for (const g of inp.encounters.get(dex) ?? [])
      for (const r of g.rows) {
        if (!r.loc) continue;
        for (const v of r.v) {
          const m = matchPlace(idx, r.loc, v);
          if (m.kind === "place" && keys.includes(m.key) && v !== "legends-za" && !LEGENDARY_SKIP[dex]?.[m.key]?.includes(v)) (found.get(m.key) ?? found.set(m.key, new Set()).get(m.key)!).add(v);
        }
      }
    const places: HuntPlace[] = [];
    for (const key of keys) {
      const p = idx.pinned.get(key);
      const vs = found.get(key);
      if (!p) {
        problems.push(`#${dex} ${mon.name}: ${key} is not a pinned place on the map (left out)`);
        continue;
      }
      if (!vs?.size) {
        problems.push(`#${dex} ${mon.name}: the encounter data doesn't put it at ${key} (left out)`);
        continue;
      }
      const versions = [...vs].sort((a, b) => versionOrder(a) - versionOrder(b));
      const methods: HuntMethod[] = [{ versions, games: versions.map((v) => VERSION_BY_KEY[v].name).join(" / "), method: LEGENDARY_METHOD }];
      places.push({ region: HUNT_REGION_OF_GEO[p.region], geoRegion: p.region, name: p.name, pin: p.pin, methods });
    }
    if (!places.length) continue;
    places.sort((x, y) => HUNT_REGIONS.indexOf(x.region) - HUNT_REGIONS.indexOf(y.region) || x.geoRegion.localeCompare(y.geoRegion) || x.name.localeCompare(y.name));
    const regions = HUNT_REGIONS.filter((r) => places.some((p) => p.region === r));
    const spotsOf = (filter: (geoRegion: string) => boolean) => places.filter((p) => filter(p.geoRegion)).map((p) => idx.pinned.get(placeKey(p.geoRegion, p.name))!.mask.map(world));
    const difficulty = round3(1 - goodShare(worldGrid, spotsOf(() => true), (i) => scales[places[i].region]));
    const regionDifficulty: Partial<Record<HuntMapRegionId, number>> = {};
    for (const [rid, { grid, regions: geoRegions }] of regionGrids) {
      const spots = spotsOf((r) => geoRegions.includes(r));
      if (spots.length) regionDifficulty[rid] = round3(1 - goodShare(grid, spots));
    }
    const homeOf = HOME_BY_GEN[mon.gen ?? 0];
    const fact =
      places.length === 1
        ? `${mon.name} waits in one place: ${places[0].name}.`
        : `${mon.name} is a one-time encounter at ${places.length} places across the games.`;
    entries.push({
      id: String(dex),
      dex,
      form: null,
      name: mon.name,
      art: dex,
      slug: mon.slug,
      types: mon.types ?? [],
      ...(homeOf && regions.includes(homeOf) ? { home: homeOf } : {}),
      regions,
      places,
      difficulty,
      regionDifficulty,
      fact,
    });
  }
  entries.sort((a, b) => a.dex - b.dex);
  return { entries, problems };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  const out = buildLegendary();
  const date = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(path.join(process.cwd(), "src/data/hunt/legendary.json"), `{"version":1,"generatedAt":"${date}",\n"entries":[\n${out.entries.map((x) => JSON.stringify(x)).join(",\n")}\n]}\n`);
  for (const e of out.entries) console.log(`#${e.dex} ${e.name}: ${e.places.map((p) => `${p.name} [${p.methods[0].games}]`).join("; ")}`);
  console.log(`\n${out.entries.length} Pokémon, ${out.entries.reduce((s, e) => s + e.places.length, 0)} places`);
  if (out.problems.length) console.log(`\nLeft out:\n${out.problems.join("\n")}`);
}
