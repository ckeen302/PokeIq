import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import themes from "@/data/geo-themes.json";
import { buildThemes } from "../scripts/geo/themes";
import { answerFor, geoRegions, gradeGeo, isGeoSpec, planRounds, readGeo, startGeo } from "@/lib/server/geo";
import { GEO_THEMES, GEO_THEME_IDS, isWorldwide, themeMapId, themeOf } from "@/lib/geo-themes";
import { GEO_KINDS, WORLD_REGION, geoBoardKey, geoMapRank, type GeoSpec } from "@/lib/geo-types";

const tags = themes as Record<string, { places?: string[]; buildings?: string[]; shots?: string[]; outdoors?: true; preview: string }>;
const key = (r: { region?: string; location: string }) => `${r.region}|${r.location}`;

describe("themed maps: the tags", () => {
  it("are what scripts/geo/themes.ts makes of the data (run it after changing either)", () => {
    const places = JSON.parse(readFileSync("scripts/geo/world-places.json", "utf8")).places;
    const located = JSON.parse(readFileSync("src/data/geo.json", "utf8")).world.locations;
    const lists = { interiors: JSON.parse(readFileSync("scripts/geo/interior-shots.json", "utf8")), caves: JSON.parse(readFileSync("scripts/geo/cave-shots.json", "utf8")) };
    expect(buildThemes(places, located, lists)).toEqual(themes);
  });

  it("cover every theme, each with enough places for a game", () => {
    expect(Object.keys(tags).sort()).toEqual([...GEO_THEME_IDS].sort());
    for (const id of GEO_THEME_IDS) expect((tags[id].places ?? tags[id].buildings ?? tags[id].shots ?? []).length).toBeGreaterThanOrEqual(10);
  });

  it("keep out what isn't that kind of place", () => {
    const towns = new Set(tags.towns.places);
    for (const k of ["Kanto|Indigo Plateau", "Hoenn|Battle Frontier", "Unova|Pokémon League", "Kalos|Pokémon Village"]) expect(towns.has(k)).toBe(false);
    for (const k of tags.routes.places!) expect(k).toMatch(/\|Route \d+$/);
    for (const k of tags.gyms.buildings!) expect(k).toMatch(/ (Gym|Stadium)$/);
    expect(tags.gyms.buildings).not.toContain("Alola|Kantonian Gym");
    const both = tags.towns.places!.filter((k) => tags.routes.places!.includes(k));
    expect(both).toEqual([]);
  });

  it("landmarks are the famous places only: no town, no numbered route, no patch of the Wild Area", () => {
    const landmarks = new Set(tags.landmarks.places);
    for (const k of ["Johto|Bell Tower", "Hoenn|Sky Pillar", "Sinnoh|Spear Pillar", "Kanto|Cerulean Cave", "Unova|Dragonspiral Tower", "Paldea|Great Crater of Paldea"]) expect(landmarks.has(k)).toBe(true);
    for (const k of ["Galar|Rolling Fields", "Galar|Dusty Bowl", "Isle of Armor|Workout Sea", "Kanto|Pallet Town", "Kanto|Route 1"]) expect(landmarks.has(k)).toBe(false);
    for (const k of landmarks) expect(k).not.toMatch(/\|Route \d+$/);
    expect(tags.landmarks.places!.filter((k) => tags.towns.places!.includes(k))).toEqual([]);
  });

  it("interiors and caves are screenshots, each one in the game's data and listed once, and none is both", () => {
    const located: { shots: { id: string }[] }[] = JSON.parse(readFileSync("src/data/geo.json", "utf8")).world.locations;
    const known = new Set(located.flatMap((l) => l.shots.map((s) => s.id)));
    for (const theme of [tags.interiors, tags.caves]) {
      const shots = theme.shots!;
      expect(new Set(shots).size).toBe(shots.length);
      for (const id of shots) expect(known.has(id)).toBe(true);
      expect(theme.places ?? theme.buildings).toBeUndefined();
    }
    expect(tags.caves.shots!.filter((id) => tags.interiors.shots!.includes(id))).toEqual([]);
  });

  it("legendary spots are where a legendary waits, and forests are woods and wilds, not towns", () => {
    const legendary = new Set([...tags.legendary.places!, ...tags.legendary.buildings!]);
    for (const k of ["Kanto|Cerulean Cave", "Johto|Whirl Islands", "Hoenn|Sky Pillar", "Sinnoh|Spear Pillar", "Unova|Giant Chasm", "Crown Tundra|Crown Shrine", "Hoenn|Cave of Origin"]) expect(legendary.has(k)).toBe(true);
    for (const k of ["Kanto|Mt. Moon", "Kanto|Pallet Town", "Johto|Sprout Tower", "Galar|Rolling Fields"]) expect(legendary.has(k)).toBe(false);
    const forests = new Set(tags.forests.places);
    for (const k of ["Kanto|Viridian Forest", "Johto|Ilex Forest", "Sinnoh|Eterna Forest", "Sinnoh|Great Marsh", "Galar|Glimwood Tangle"]) expect(forests.has(k)).toBe(true);
    for (const k of ["Kanto|Viridian City", "Kanto|Route 2", "Kanto|Mt. Moon", "Galar|Dusty Bowl"]) expect(forests.has(k)).toBe(false);
  });

  it("coasts are the sea routes, harbours, lakes and islands: no inland town", () => {
    const coasts = new Set(tags.coasts.places);
    for (const k of ["Kanto|Cinnabar Island", "Kanto|Route 20", "Hoenn|Pacifidlog Town", "Johto|Whirl Islands", "Sinnoh|Lake Verity", "Isle of Armor|Workout Sea"]) expect(coasts.has(k)).toBe(true);
    for (const k of ["Kanto|Saffron City", "Kanto|Route 1", "Hoenn|Lavaridge Town", "Sinnoh|Oreburgh City", "Johto|Bell Tower"]) expect(coasts.has(k)).toBe(false);
  });
});

describe("themed maps: playing them", () => {
  const maps = geoRegions();

  it("are maps of their own, after the regions, with a preview and their own boards", () => {
    const boards = new Set<string>();
    for (const t of GEO_THEMES) {
      const id = themeMapId(t.id);
      const info = maps.find((m) => m.id === id)!;
      expect(info.theme).toBe(true);
      expect(info.name).toBe(t.name);
      expect(info.preview).toMatch(/^\/api\/geo\/preview\//);
      expect(geoMapRank(id)).toBeGreaterThan(geoMapRank("paldea"));
      expect(themeOf(id)?.id).toBe(t.id);
      expect(isWorldwide(id)).toBe(true);
      for (const kind of GEO_KINDS) {
        expect(isGeoSpec({ region: id, kind })).toBe(true);
        boards.add(geoBoardKey({ region: id, kind }));
      }
    }
    expect(boards.size).toBe(GEO_THEMES.length * GEO_KINDS.length);
    expect([...boards]).not.toContain(WORLD_REGION);
    expect(themeOf("kanto")).toBeNull();
    expect(isWorldwide("kanto")).toBe(false);
  });

  it("deal only the theme's places (Gyms: only the Gym buildings; interiors: only the indoor screenshots)", () => {
    for (const t of GEO_THEMES) {
      const spec: GeoSpec = { region: themeMapId(t.id), kind: "game" };
      const allowed = new Set(tags[t.id].places ?? []);
      const gyms = new Set(tags[t.id].buildings ?? []);
      const shots = new Set(tags[t.id].shots ?? []);
      for (let i = 0; i < 25; i++) {
        for (const round of planRounds(spec, `theme-${t.id}-${i}`)) {
          const answer = answerFor(spec, round);
          // Outdoors only (the coasts): never a screenshot listed as an interior or a cave.
          if (tags[t.id].outdoors) expect([...tags.interiors.shots!, ...tags.caves.shots!]).not.toContain(round.shot);
          if (shots.size) expect(shots.has(round.shot)).toBe(true);
          // A place of the theme (with its buildings), or one of the theme's own buildings (the Gyms; a legendary's lair in a town).
          else expect(gyms.has(key(round)) || allowed.has(`${answer.region}|${answer.parent ?? answer.name}`)).toBe(true);
        }
      }
    }
  });

  it("score a streak by region, like the world map", () => {
    const spec: GeoSpec = { region: themeMapId("towns"), kind: "streak" };
    const [round] = planRounds(spec, "theme-streak");
    const answer = answerFor(spec, round);
    const start = startGeo(spec, { seed: "theme-streak" });
    const right = gradeGeo(readGeo(start.token)!, { x: answer.pin[0], y: answer.pin[1] });
    expect(right.ok && right.body.hit).toBe(true);
    // The far corner of the world map is nowhere near the place's region.
    const far = answer.pin[0] > 0.5 ? 0.02 : 0.98;
    const wrong = gradeGeo(readGeo(startGeo(spec, { seed: "theme-streak" }).token)!, { x: far, y: answer.pin[1] > 0.5 ? 0.02 : 0.98 });
    expect(wrong.ok && wrong.body.hit).toBe(false);
  });
});
