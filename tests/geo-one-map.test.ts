import { describe, expect, it } from "vitest";
import { measureGuess } from "@/lib/server/geo";
import { frameBox, mapDistance, onMap, revealLine } from "@/lib/geo-one-map";
import { scorePin, type ScoreMap } from "@/lib/hunt/score";
import { onMapCentre, wrapMod } from "@/components/atlas/atlas-engine";
import { huntRegionAt } from "@/lib/server/hunt";
import { GEO_MAX_ROUND_SCORE } from "@/lib/geo-types";
import type { GeoSpec } from "@/lib/geo-types";
import geo from "@/data/geo.json";

type WorldLoc = { name: string; region?: string; parent?: string; pin?: [number, number]; mask?: [number, number][]; shots: { id: string }[] };
const WORLD = (geo as unknown as { world: { map: { width: number; height: number; squarePx: number }; locations: WorldLoc[] } }).world;
const { width: W, height: H, squarePx } = WORLD.map;
const placed = WORLD.locations.filter((l) => l.pin && l.mask && !l.parent);
const place = (region: string, name: string) => placed.find((l) => l.region === region && l.name === name)!;
const roundAt = (l: WorldLoc) => ({ location: l.name, region: l.region, shot: l.shots[0].id });
const world: Pick<GeoSpec, "region"> = { region: "world" };
const byX = [...placed].sort((a, b) => a.pin![0] - b.pin![0]);
/** The westernmost place on the world map (the far west of Unova) and the easternmost (Alola). */
const WEST = byX[0];
const EAST = byX[byX.length - 1];
/** Map pixels from a 0–1 point to a place's area or pin, whichever is nearer, measured straight (what the server reports as px). */
const straightPx = (l: WorldLoc, x: number, y: number) => Math.min(...[...l.mask!, l.pin!].map(([mx, my]) => Math.hypot((x - mx) * W, (y - my) * H)));

describe("the whole world's map is one map (lib/geo-one-map)", () => {
  it("brings a point on a repeated copy back onto the map itself, and measures straight across it", () => {
    expect(onMap([1.02, 0.5])[0]).toBeCloseTo(0.02);
    expect(onMap([-0.03, 0.4])[0]).toBeCloseTo(0.97);
    expect(onMap([-0.03, 0.4])[1]).toBe(0.4);
    // The guess map's engine does the same for a tap on a repeat (world px, the map W wide): the pin lands on the map itself.
    expect(wrapMod(-30, W)).toBe(W - 30);
    expect(wrapMod(W + 30, W)).toBe(30);
    expect(wrapMod(120, W)).toBe(120);
    // The map's own edges stay where they are.
    expect(onMap([0, 0.5])).toEqual([0, 0.5]);
    expect(onMap([1, 0.5])).toEqual([1, 0.5]);
    // Two points by the two edges are the whole map apart, never 117 px across the join.
    expect(mapDistance(0.01, 0, 0.99, 0, W, H)).toBeCloseTo(0.98 * W);
    expect(mapDistance(0.1, 0.2, 0.4, 0.6, W, H)).toBeCloseTo(Math.hypot(0.3 * W, 0.4 * H));
  });

  it("draws a guess by the left edge and its answer by the right on one copy, the line straight across it", () => {
    const answer = EAST.pin!;
    const [g, a] = revealLine({ x: 0.02, y: 0.46 }, answer);
    expect(g).toEqual([0.02, 0.46]);
    expect(a).toEqual([answer[0], answer[1]]);
    // Both ends on the map itself, the line running the long way across it, not the short way over the join.
    for (const [x] of [g, a]) expect(x >= 0 && x <= 1).toBe(true);
    expect(Math.abs(a[0] - g[0])).toBeGreaterThan(0.9);
    // A pin dropped on the copy to the right (or the left) of the map is the same pin, drawn on the map itself.
    expect(revealLine({ x: 1.02, y: 0.46 }, answer)[0][0]).toBeCloseTo(0.02);
    expect(revealLine({ x: -0.98, y: 0.46 }, answer)[0][0]).toBeCloseTo(0.02);
    // The camera frames them on that copy: from the guess at the left edge to the answer at the right.
    const box = frameBox([g, a]);
    expect(box[0]).toBeCloseTo(0.02);
    expect(box[2]).toBeCloseTo(answer[0]);
    expect(box[1]).toBeCloseTo(Math.min(0.46, answer[1]));
    expect(box[3]).toBeCloseTo(Math.max(0.46, answer[1]));
  });

  it("keeps a reveal's camera on the one map, what it frames always in view", () => {
    // The middles (along one axis) that keep a box from a to b in a view v long, clear of `pad` at each end.
    const within = (a: number, b: number, v: number, pad = 0): [number, number] => [b - v / 2 + pad, a + v / 2 - pad];
    // A guess by the left edge (0.012) and its answer far to the right (0.784), the view one map wide: the view is moved onto
    // exactly the map, not a slice of the copy to its left.
    const [g, a] = [0.012 * W, 0.784 * W];
    expect(onMapCentre((g + a) / 2, W, W, ...within(g, a, W))).toBeCloseTo(W / 2);
    // A line near the map's bottom, the view taller than the map: all of the map in view, not the empty space below it.
    expect(onMapCentre(0.8 * H, 1.24 * H, H, ...within(0.8 * H - 130, 0.8 * H + 130, 1.24 * H))).toBeCloseTo(0.62 * H);
    // The view shorter than the map: kept inside it, as far as the box allows.
    expect(onMapCentre(2400, 2000, H, ...within(2250, 2550, 2000))).toBeCloseTo(H - 1000);
    expect(onMapCentre(100, 2000, H, ...within(-50, 250, 2000))).toBeCloseTo(950);
    // A line near the map's top with a tracker over the view's top 300 px: the view moves onto the map (it would go to 1,000)
    // only as far as keeps the line clear of the tracker, the line's top just under it.
    const c = onMapCentre(400, 2000, H, ...within(200, 300, 2000, 300));
    expect(c).toBeCloseTo(900);
    expect(c - 1000 + 300).toBeCloseTo(200);
    // No room around the box: it stays where it is.
    expect(onMapCentre(50, 1000, W, ...within(-450, 550, 1000))).toBe(50);
  });

  it("scores a guess by the left edge for an answer on the right side the long, straight way", () => {
    expect(WEST.pin![0]).toBeLessThan(0.05);
    expect(EAST.pin![0]).toBeGreaterThan(0.95);
    const [, y] = EAST.pin!;
    const m = measureGuess(world, roundAt(EAST), 0.01, y);
    // The straight distance across the one map (most of its width), not the few squares over the join.
    expect(m.px).toBeCloseTo(straightPx(EAST, 0.01, y), 0);
    expect(m.px).toBeGreaterThan(0.9 * W);
    expect(m.squares).toBeGreaterThan(180);
    expect(m.score).toBeLessThan(10);
    expect(m.hit).toBe(false);
    // And the other way round: a pin by the right edge for the far west of Unova.
    const [, wy] = WEST.pin!;
    const back = measureGuess(world, roundAt(WEST), 0.99, wy);
    expect(back.px).toBeCloseTo(straightPx(WEST, 0.99, wy), 0);
    expect(back.squares).toBeGreaterThan(180);
    expect(back.score).toBeLessThan(10);
    expect(back.hit).toBe(false);
  });

  it("scores the earlier phone test (a pin by Alola, the answer Humilau City) straight across the map", () => {
    const humilau = place("Unova", "Humilau City");
    const m = measureGuess(world, roundAt(humilau), 0.938, 0.525);
    // The long way, as it was before the map repeated: 165.2 squares and 4 points.
    expect(m.squares).toBeGreaterThan(150);
    expect(m.score).toBeLessThan(10);
  });

  it("still scores a close guess as close", () => {
    const [x, y] = WEST.pin!;
    const near = measureGuess(world, roundAt(WEST), x + 0.004, y);
    expect(near.squares).toBeLessThan(2);
    expect(near.score).toBeGreaterThan(3000);
    expect(near.hit).toBe(true);
  });

  it("leaves a region's own map as it was", () => {
    const pallet = place("Kanto", "Pallet Town");
    const kanto = measureGuess({ region: "kanto" }, roundAt(pallet), 0, 0);
    const far = measureGuess({ region: "kanto" }, roundAt(pallet), 1, 0);
    expect(kanto.score).toBeLessThan(GEO_MAX_ROUND_SCORE);
    expect(kanto.squares).not.toEqual(far.squares);
  });

  it("Hunt: scores and matches spots straight across the world map, never over the join", () => {
    const map: ScoreMap = { diagonal: () => 6000, perfectPx: 14, squarePx };
    const spots = [{ region: "unova" as const, area: [[50, 500]] as [number, number][] }, { region: "alola" as const, area: [[5000, 500]] as [number, number][] }];
    // 100 px from the right edge: Alola's spot (750 px away) is nearer than Unova's at the left edge (5,700 px straight across).
    const pin: [number, number] = [W - 100, 500];
    expect(scorePin(map, pin, spots)).toMatchObject({ spot: 1, region: "alola", distancePx: 750 });
    // A pin by the left edge scores against Unova's spot by it.
    expect(scorePin(map, [60, 500], spots)).toMatchObject({ spot: 0, region: "unova", distancePx: 10 });
    // The region a pin is in: the nearest place's, straight across the map. By the right edge, level with the far west
    // of Unova, that is never Unova.
    const anville = place("Unova", "Anville Town");
    expect(huntRegionAt([anville.pin![0] * W + 10, anville.pin![1] * H])).toBe("unova");
    expect(huntRegionAt([W - 5, anville.pin![1] * H])).not.toBe("unova");
  });
});
