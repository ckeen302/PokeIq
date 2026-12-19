/**
 * PokéGuessr's themed maps: the whole world, played on one kind of place
 * (Gyms, towns, routes, landmarks, coasts) or one kind of picture (interiors, caves). Each is a map of its own, with its own boards
 * (its id is the board key's map part). Which places each plays is in
 * src/data/geo-themes.json (scripts/geo/themes.ts writes it).
 */
import { WORLD_REGION } from "./geo-types";

export const GEO_THEME_IDS = ["gyms", "towns", "routes", "landmarks", "interiors", "caves", "coasts", "legendary", "forests"] as const;
export type GeoThemeId = (typeof GEO_THEME_IDS)[number];

export interface GeoTheme {
  id: GeoThemeId;
  name: string;
  /** One line for the map picker. */
  blurb: string;
}

export const GEO_THEMES: GeoTheme[] = [
  { id: "gyms", name: "Gyms", blurb: "Every Gym, from Pewter to Montenevera (Galar's Gym stadiums too)." },
  { id: "towns", name: "Towns and Cities", blurb: "Every town and city, from Pallet to Mesagoza." },
  { id: "routes", name: "Routes", blurb: "The numbered routes between them." },
  { id: "landmarks", name: "Landmarks", blurb: "Towers, ruins, caves and where the legendary Pokémon wait." },
  { id: "interiors", name: "Interiors", blurb: "Indoors only: houses, Gyms, labs, towers and hideouts." },
  { id: "caves", name: "Caves", blurb: "Inside the caves, tunnels and mines. The hardest map." },
  { id: "coasts", name: "Coasts and Islands", blurb: "Sea routes, beaches, lakes, harbours and islands." },
  { id: "legendary", name: "Legendary Spots", blurb: "Only the places where a legendary or mythical Pokémon is found." },
  { id: "forests", name: "Forests and Wilds", blurb: "Forests, meadows, marshes and Safari Zones." },
];

/** A theme's map id: "theme-towns". */
export const themeMapId = (id: GeoThemeId) => `theme-${id}`;

/** The theme a map id plays, or null for the world and the regions. */
export function themeOf(mapId: string): GeoTheme | null {
  return mapId.startsWith("theme-") ? (GEO_THEMES.find((t) => `theme-${t.id}` === mapId) ?? null) : null;
}

/** Maps on the whole world (the world itself and every theme): scored and dealt like the world map. */
export const isWorldwide = (mapId: string) => mapId === WORLD_REGION || themeOf(mapId) !== null;
