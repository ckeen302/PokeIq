/**
 * A whole-world map (the world, a themed map) repeats sideways so it can be
 * dragged forever, but it is one map, and every pin stays on it. A tap on a
 * repeated copy lands on the map itself (its x back in 0–1); a round's answer
 * is drawn on the same copy as its guess; the line between them runs straight
 * across that copy, never over the join to the copy beside it; the camera
 * frames that copy; and the server scores that same straight distance. The
 * repeats beside the map show the very same picture, like its tiles.
 *
 * Everything that measures, draws or frames a guess against its answer (the
 * server's grading, Pokémon Hunt's spots, the map's lines and camera) goes
 * through these, so the map draws exactly what the server scores. All points
 * are a map's own 0–1 coordinates (or world pixels, for the distance).
 */

export type MapPoint = readonly [number, number];

/** A point on a repeated copy, brought back onto the map itself (x in 0–1; the map's own edges stay where they are). */
export function onMap([x, y]: MapPoint): [number, number] {
  return [x >= 0 && x <= 1 ? x : x - Math.floor(x), y];
}

/** The straight distance between two points on the one map, each axis scaled (a 0–1 map to its pixels): never across the join. */
export function mapDistance(ax: number, ay: number, bx: number, by: number, sx = 1, sy = 1): number {
  return Math.hypot((ax - bx) * sx, (ay - by) * sy);
}

/** A revealed round's line: from the guess to the answer, both on the map itself, however far apart. */
export function revealLine(guess: { x: number; y: number }, answer: MapPoint): [[number, number], [number, number]] {
  return [onMap([guess.x, guess.y]), onMap(answer)];
}

/** The box (left, top, right, bottom) around points on the one map: what a reveal's camera frames. */
export function frameBox(points: readonly MapPoint[]): [number, number, number, number] {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of points) {
    const [x, y] = onMap(p);
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  return [x0, y0, x1, y1];
}
