import { readFileSync } from "node:fs";

/** Whether the 3D Lab and Pokémon Sizes are on the site (LAB_LIVE in src/lib/lab.ts): the browser checks skip their pages while they're off. */
export const LAB_LIVE = /export const LAB_LIVE\b[^=]*=\s*true\b/.test(readFileSync(new URL("../src/lib/lab.ts", import.meta.url), "utf8"));
