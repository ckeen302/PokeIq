/**
 * Plans the slices of PokéGuessr's tall screenshots (taller than wide: 290 of them, whole-floor maps and the like).
 * A tall shot is shown whole over a blurred copy of itself, so it never fills a wide screen. This cuts each into 2 or 3
 * full-width 16:10 windows, spread evenly down the picture, so every piece fills the screen like any other shot.
 *
 *   npx tsx scripts/geo/slice-tall-shots.ts [--ids a,b,c] [--limit N] [--out DIR]
 *
 * For each shot it downloads the original from the media store, writes DIR/preview/<id>_<n>.webp (to look at), and
 * writes DIR/plan.json in the format scripts/geo/upload-additions.ts takes (`path`, `game`, `crop`), plus the source id,
 * region and place so the pieces can be filed under the same place afterwards. It uploads nothing: that step needs the
 * Supabase service key, and the originals stay where they are (a re-cut shot's old id goes in
 * tests/fixtures/geo-shot-ids-replaced.json once its pieces are up).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { geoStorageUrl } from "../../src/lib/geo-storage";

const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const OUT = path.resolve(arg("--out") ?? ".data/slice-tall-shots");
const ids = arg("--ids")?.split(",");
const limit = Number(arg("--limit") ?? Infinity);
/** Each piece's shape: 16:10, the shape of a desktop game frame. */
const ASPECT = 1.6;

const root = path.resolve(import.meta.dirname, "../..");
const meta = JSON.parse(readFileSync(path.join(root, "src/data/geo-shot-meta.json"), "utf8")).shots as Record<string, number[]>;
const places = new Map<string, { name: string; region: string; game: string }>();
for (const l of JSON.parse(readFileSync(path.join(root, "src/data/geo.json"), "utf8")).world.locations)
  for (const s of l.shots) places.set(s.id, { name: l.name, region: l.region, game: s.game });

/** The windows for a picture of this size: full width, 2 or 3 of them, evenly spaced from the top to the bottom. */
export function windows(w: number, h: number) {
  const wh = Math.round(w / ASPECT);
  const n = Math.min(3, Math.max(2, Math.ceil(h / wh)));
  return Array.from({ length: n }, (_, k) => ({ left: 0, top: Math.round((k * (h - wh)) / (n - 1)), width: w, height: wh }));
}

async function main() {
  mkdirSync(path.join(OUT, "src"), { recursive: true });
  mkdirSync(path.join(OUT, "preview"), { recursive: true });
  const tall = Object.entries(meta).filter(([id, v]) => v[0] < v[1] && places.has(id) && (!ids || ids.includes(id))).slice(0, limit);
  const plan: object[] = [];
  for (const [id, v] of tall) {
    const file = path.join(OUT, "src", `${id}.webp`);
    const res = await fetch(geoStorageUrl(id));
    if (!res.ok) throw new Error(`${id}: ${res.status}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    const p = places.get(id)!;
    for (const [k, crop] of windows(v[0], v[1]).entries()) {
      await sharp(file).extract(crop).webp({ quality: 88 }).toFile(path.join(OUT, "preview", `${id}_${k}.webp`));
      plan.push({ path: file, game: p.game, crop, from: id, region: p.region, name: p.name });
    }
  }
  writeFileSync(path.join(OUT, "plan.json"), JSON.stringify(plan, null, 1));
  console.log(`${tall.length} tall shots -> ${plan.length} pieces; plan and previews in ${OUT}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename ?? "")) void main();
