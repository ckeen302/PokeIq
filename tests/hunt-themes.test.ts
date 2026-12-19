import { describe, expect, it } from "vitest";
import { dealHunt, eligible, themePool } from "@/lib/hunt/deal";
import { HUNT_FIXED_METHOD, HUNT_RARE_MAX_PLACES, HUNT_REGION_OF_GEO, HUNT_THEMES, HUNT_TYPES, isHuntTheme, type HuntTheme } from "@/lib/hunt/types";
import { gradeHunt, hintFor, huntEntries, huntLegendaryEntries, huntTableProblems, readHunt, startHunt } from "@/lib/server/hunt";
import { VERSION_BY_KEY } from "@/lib/pokemon/encounter-types";
import geo from "@/data/geo.json";
import pokedex from "@/data/pokedex.json";
import { LEGENDARY_PLACES } from "../scripts/hunt/build-legendary";

const PINNED = new Set((geo as unknown as { world: { locations: { name: string; region?: string; parent?: string; pin?: unknown; mask?: unknown }[] } }).world.locations.filter((l) => l.pin && l.mask && !l.parent).map((l) => `${l.region}|${l.name}`));
const DEX = new Map((pokedex as { id: number; name: string; types: string[]; legendary: boolean; mythical: boolean }[]).map((p) => [p.id, p]));

describe("Pokémon Hunt: the Legendaries table", () => {
  const table = huntLegendaryEntries();

  it("loads clean, and holds only legendary and mythical Pokémon the main table never has", () => {
    expect(huntTableProblems()).toEqual([]);
    expect(table.length).toBeGreaterThanOrEqual(50);
    const main = new Set(huntEntries().map((e) => e.dex));
    for (const e of table) {
      const mon = DEX.get(e.dex)!;
      expect(mon.legendary || mon.mythical, e.name).toBe(true);
      expect(main.has(e.dex), e.name).toBe(false);
      expect(e.name).toBe(mon.name);
      expect(e.types).toEqual(mon.types);
    }
  });

  it("puts each one only at a hand-checked, pinned place, as a fixed encounter in real games", () => {
    for (const e of table) {
      const allowed = LEGENDARY_PLACES[e.dex];
      expect(allowed, e.name).toBeTruthy();
      expect(e.places.length).toBeGreaterThan(0);
      for (const p of e.places) {
        const key = `${p.geoRegion}|${p.name}`;
        expect(allowed, `${e.name} at ${key}`).toContain(key);
        expect(PINNED.has(key), key).toBe(true);
        expect(HUNT_REGION_OF_GEO[p.geoRegion]).toBe(p.region);
        expect(p.methods).toHaveLength(1);
        expect(p.methods[0].method).toBe(HUNT_FIXED_METHOD);
        expect(p.methods[0].versions.length).toBeGreaterThan(0);
        for (const v of p.methods[0].versions) expect(VERSION_BY_KEY[v], v).toBeTruthy();
      }
    }
  });

  it("keeps the known traps out", () => {
    const at = (dex: number) => table.find((e) => e.dex === dex)?.places.map((p) => p.name) ?? [];
    // Azelf is at Lake Valor (Mesprit's lake is Verity); hubs and roamers aren't a "where".
    expect(at(482)).toContain("Lake Valor");
    expect(at(482)).not.toContain("Lake Verity");
    for (const e of table) for (const p of e.places) expect(["Ramanas Park", "Route 221", "Max Lair", "Lumiose City"]).not.toContain(p.name);
    // Roamers and event-only Pokémon have no entry.
    for (const dex of [151, 243, 244, 251, 385, 489, 490, 491, 492, 493, 494]) expect(at(dex)).toEqual([]);
  });
});

describe("Pokémon Hunt: themed dealing", () => {
  const main = huntEntries();

  it("knows its themes: Legendaries, Rare finds and the 18 types", () => {
    expect(HUNT_THEMES).toHaveLength(20);
    expect(isHuntTheme("type-fire")).toBe(true);
    expect(isHuntTheme("type-shadow")).toBe(false);
    expect(isHuntTheme("gyms")).toBe(false);
  });

  it("deals only that type, from the usual world pool, and every type fills a 10-round hunt", () => {
    const usual = new Set(eligible(main, "classic").map((e) => e.id));
    for (const type of HUNT_TYPES) {
      const theme: HuntTheme = `type-${type}`;
      const dealt = dealHunt(main, `t:${type}`, { mode: "classic", theme, rounds: 10 });
      expect(dealt, type).toHaveLength(10);
      expect(new Set(dealt.map((e) => e.dex)).size).toBe(10);
      for (const e of dealt) {
        expect(e.types, `${e.name} in ${type}`).toContain(type);
        expect(usual.has(e.id)).toBe(true);
      }
    }
  });

  it("deals only Pokémon that live in one or two places as rare finds", () => {
    const pool = themePool(main, "rare");
    expect(pool.length).toBeGreaterThan(100);
    for (let i = 0; i < 20; i++) {
      const dealt = dealHunt(main, `rare:${i}`, { mode: "classic", theme: "rare", rounds: 10 });
      expect(dealt).toHaveLength(10);
      for (const e of dealt) {
        expect(e.places.length, e.name).toBeLessThanOrEqual(HUNT_RARE_MAX_PLACES);
        expect(e.everywhere).toBeFalsy();
      }
    }
  });

  it("deals only legendaries from their own table", () => {
    const ids = new Set(huntLegendaryEntries().map((e) => e.id));
    const dealt = dealHunt(huntLegendaryEntries(), "l", { mode: "classic", theme: "legendary", rounds: 10 });
    expect(dealt).toHaveLength(10);
    for (const e of dealt) expect(ids.has(e.id)).toBe(true);
  });
});

describe("Pokémon Hunt: themed hunts on the server", () => {
  it("plays a Legendaries hunt to the end: the real spot scores 5,000, and there is no place hint", () => {
    const started = startHunt({ mode: "classic", theme: "legendary", rounds: 3 });
    if (!started.ok) throw new Error(started.error);
    expect(started.body.theme).toBe("legendary");
    expect(started.body.map).toBe("world");
    expect(started.body.round.hints).toEqual(["type", "games"]);
    const legends = new Map(huntLegendaryEntries().map((e) => [e.id, e]));
    let token = started.body.token;
    let round = started.body.round;
    for (let i = 0; i < 3; i++) {
      const entry = legends.get(round.id)!;
      expect(entry, round.name).toBeTruthy();
      const state = readHunt(token)!;
      expect(hintFor(state, "place").ok).toBe(false);
      const [x, y] = entry.places[0].pin;
      const graded = gradeHunt(state, { pins: [{ x, y }] });
      if (!graded.ok) throw new Error(graded.error);
      expect(graded.body.score).toBe(5000);
      expect(graded.body.reveal.spots.map((s) => s.name).sort()).toEqual(entry.places.map((p) => p.name).sort());
      for (const s of graded.body.reveal.spots) for (const m of s.methods) expect(m.method).toBe(HUNT_FIXED_METHOD);
      expect(graded.body.reveal.fact).toBe(entry.fact);
      token = graded.body.token;
      if (graded.body.next) round = graded.body.next;
      else expect(graded.body.done).toBe(true);
    }
  });

  it("plays a type hunt with no type hint, and a rare hunt with all three", () => {
    const fire = startHunt({ mode: "classic", theme: "type-fire" });
    if (!fire.ok) throw new Error(fire.error);
    expect(fire.body.round.hints).toEqual(["place", "games"]);
    expect(huntEntries().find((e) => e.id === fire.body.round.id)!.types).toContain("fire");
    const rare = startHunt({ mode: "classic", theme: "rare" });
    if (!rare.ok) throw new Error(rare.error);
    expect(rare.body.round.hints).toEqual(["type", "place", "games"]);
    expect(huntEntries().find((e) => e.id === rare.body.round.id)!.places.length).toBeLessThanOrEqual(HUNT_RARE_MAX_PLACES);
  });

  it("starts every theme at every length, and only on the world map", () => {
    for (const theme of HUNT_THEMES) for (const rounds of [3, 5, 10] as const) expect(startHunt({ mode: "classic", theme, rounds }).ok, `${theme} × ${rounds}`).toBe(true);
    expect(startHunt({ mode: "region", region: "kanto", theme: "rare" }).ok).toBe(false);
    expect(startHunt({ mode: "daily", theme: "rare" }).ok).toBe(false);
    expect(startHunt({ mode: "classic", theme: "type-shadow" as HuntTheme }).ok).toBe(false);
  });
});
