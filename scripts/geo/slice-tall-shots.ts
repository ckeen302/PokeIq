/**
 * Plans the slices of PokéGuessr's tall screenshots (taller than wide: 290 of them, whole-floor maps and the like).
 * A tall shot is shown whole over a blurred copy of itself, so it never fills a wide screen. This cuts each into 2 or 3
 * full-width 16:10 windows, spread evenly down the picture, so every piece fills the screen like any other shot.
 *
 *   npx tsx scripts/geo/slice-tall-shots.ts [--ids a,b,c] [--limit N] [--out DIR] [--exclude FILE] [--min-width PX]
 *
 * A piece that is nearly the same picture as another piece of the same shot (a repeating strip) is dropped. No number
 * tells a bland piece (open water, blank floor) from a plain-but-good one across the games' art styles (tried: grey-level
 * entropy, distinct 8x8 blocks), so those are culled by eye: `--exclude file.json` takes a list of "<id>_<n>" to leave out.
 *
 * For each shot it downloads the original from the media store, writes DIR/preview/<id>_<n>.webp for the pieces kept (DIR/dropped/ for the rest), and
 * writes DIR/report.json and DIR/plan.json in the format scripts/geo/upload-additions.ts takes (`path`, `game`, `crop`), plus the source id,
 * region and place so the pieces can be filed under the same place afterwards. It uploads nothing: that step needs the
 * Supabase service key, and the originals stay where they are (a re-cut shot's old id goes in
 * tests/fixtures/geo-shot-ids-replaced.json once its pieces are up).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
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
/** A piece cut from a picture narrower than this is left out: stretched over a widescreen it would be a blur. */
const MIN_WIDTH = Number(arg("--min-width") ?? 600);
const exclude = new Set<string>(arg("--exclude") ? JSON.parse(readFileSync(arg("--exclude")!, "utf8")) : []);
/** Each piece's shape: 16:10, the shape of a desktop game frame. */
const ASPECT = 1.6;

const root = path.resolve(import.meta.dirname, "../..");
const meta = JSON.parse(readFileSync(path.join(root, "src/data/geo-shot-meta.json"), "utf8")).shots as Record<string, number[]>;
const places = new Map<string, { name: string; region: string; game: string }>();
for (const l of JSON.parse(readFileSync(path.join(root, "src/data/geo.json"), "utf8")).world.locations)
  for (const s of l.shots) places.set(s.id, { name: l.name, region: l.region, game: s.game });

/** Below this, two pieces of one shot are the same picture (mean grey difference of 24x15 copies; distinct pieces are 15 and up). */
const SAME_PICTURE = 9;

/** A tiny grey copy of a piece, to compare it with the shot's other pieces. */
const signature = (file: string, crop: { left: number; top: number; width: number; height: number }) =>
  sharp(file).extract(crop).resize(24, 15, { fit: "fill" }).greyscale().raw().toBuffer();
const gap = (a: Buffer, b: Buffer) => a.reduce((d, v, i) => d + Math.abs(v - b[i]), 0) / a.length;

/** The windows for a picture of this size: full width, 2 or 3 of them, evenly spaced from the top to the bottom. */
export function windows(w: number, h: number) {
  const wh = Math.round(w / ASPECT);
  const n = Math.min(3, Math.max(2, Math.ceil(h / wh)));
  return Array.from({ length: n }, (_, k) => ({ left: 0, top: Math.round((k * (h - wh)) / (n - 1)), width: w, height: wh }));
}

async function main() {
  mkdirSync(path.join(OUT, "src"), { recursive: true });
  mkdirSync(path.join(OUT, "preview"), { recursive: true });
  mkdirSync(path.join(OUT, "dropped"), { recursive: true });
  const tall = Object.entries(meta).filter(([id, v]) => v[0] < v[1] && places.has(id) && (!ids || ids.includes(id))).slice(0, limit);
  const plan: object[] = [];
  const report: object[] = [];
  for (const [id, v] of tall) {
    const file = path.join(OUT, "src", `${id}.webp`);
    if (!existsSync(file)) {
      const res = await fetch(geoStorageUrl(id));
      if (!res.ok) throw new Error(`${id}: ${res.status}`);
      writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    }
    const p = places.get(id)!;
    const kept: { k: number; sig: Buffer }[] = [];
    for (const [k, crop] of windows(v[0], v[1]).entries()) {
      const sig = await signature(file, crop);
      const twin = kept.find((o) => gap(o.sig, sig) < SAME_PICTURE);
      const why = exclude.has(`${id}_${k}`) ? "excluded by eye" : crop.width < MIN_WIDTH ? `too small (${crop.width} px wide)` : twin ? `same picture as piece ${twin.k}` : undefined;
      if (!why) kept.push({ k, sig });
      report.push({ from: id, piece: k, kept: !why, ...(why ? { why } : {}) });
      await sharp(file).extract(crop).webp({ quality: 88 }).toFile(path.join(OUT, why ? "dropped" : "preview", `${id}_${k}.webp`));
      if (!why) plan.push({ path: file, game: p.game, crop, from: id, region: p.region, name: p.name });
    }
  }
  writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 1));
  writeFileSync(path.join(OUT, "plan.json"), JSON.stringify(plan, null, 1));
  console.log(`${tall.length} tall shots -> ${plan.length} pieces kept, ${report.length - plan.length} dropped; plan, report and previews in ${OUT}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename ?? "")) void main();
