/**
 * PokéGuessr's themed maps: which places each theme plays, written to
 * src/data/geo-themes.json. Towns and routes come from the atlas's own kinds;
 * Gyms are the Gym buildings (and Galar's Gym stadiums); landmarks are a list
 * kept here by hand; interiors are the screenshots taken indoors, each looked
 * at and listed in scripts/geo/interior-shots.json.
 *
 *   npx tsx scripts/geo/themes.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const PLACES = path.join(ROOT, "scripts/geo/world-places.json");
const DATA = path.join(ROOT, "src/data/geo.json");
const INTERIORS = path.join(ROOT, "scripts/geo/interior-shots.json");
const OUT = path.join(ROOT, "src/data/geo-themes.json");

type Kind = "town" | "route" | "landmark";
interface Place {
  name: string;
  region: string;
  kind: Kind;
}
interface Located {
  name: string;
  region: string;
  parent?: string;
  shots: { id: string }[];
}

/** "Region|Name". */
type Key = string;

export interface ThemeTags {
  /** Towns, routes and landmarks played with their buildings. */
  places?: Key[];
  /** Buildings played on their own (Gyms), as "Region|Name". */
  buildings?: Key[];
  /** Screenshots played on their own (the interiors), by id, wherever they were taken. */
  shots?: string[];
  /** The place whose screenshot previews the map. */
  preview: Key;
}

/** Not towns, though the atlas files them with towns: Leagues, battle facilities, a school, a Pokémon-only village. */
const NOT_TOWNS = new Set([
  "Alola|Pokémon League",
  "Kalos|Pokémon League",
  "Sinnoh|Pokémon League",
  "Unova|Pokémon League",
  "Kanto|Indigo Plateau",
  "Hoenn|Battle Frontier",
  "Sinnoh|Resort Area",
  "Kalos|Pokémon Village",
  "Unova|Black City / White Forest",
  "Blueberry Academy|Blueberry Academy",
]);

/** Gyms that aren't "… Gym" buildings: Galar's Gym stadiums. Alola's Kantonian Gym has no Gym Leader, so it's left out. */
const GALAR_GYMS = ["Turffield", "Hulbury", "Motostoke", "Stow-on-Side", "Ballonlea", "Circhester", "Hammerlocke"].map((t) => `Galar|${t} Stadium`);
const NOT_GYMS = new Set(["Alola|Kantonian Gym"]);
/** The place whose indoor screenshot previews the interiors map. */
const INTERIORS_PREVIEW = "Kanto|Pewter Gym";

/**
 * Landmarks and legendary spots: the famous places that aren't a town or a numbered route. Towers, ruins, shrines, the
 * caves and forests every player remembers, the Leagues, and where the legendary Pokémon wait. Kept by hand: the atlas's
 * "landmark" kind also holds every patch of the Wild Area and every beach, which aren't landmarks.
 */
const LANDMARKS: Record<string, string[]> = {
  Kanto: ["Cerulean Cave", "Diglett's Cave", "Indigo Plateau", "Mt. Moon", "Power Plant", "Rock Tunnel", "Safari Zone / Pal Park", "Seafoam Islands", "Victory Road", "Viridian Forest"],
  "Sevii Islands": ["Altering Cave", "Berry Forest", "Birth Island", "Dotted Hole", "Lost Cave", "Memorial Pillar", "Mt. Ember", "Navel Rock", "Pattern Bush", "Rocket Warehouse", "Ruin Valley", "Tanoby Key", "Tanoby Ruins", "Trainer Tower"],
  Johto: ["Bell Tower", "Burned Tower", "Dark Cave", "Dragon's Den", "Ice Path", "Ilex Forest", "Lake of Rage", "Mt. Mortar", "Mt. Silver", "National Park", "Olivine Lighthouse", "Ruins of Alph", "Slowpoke Well", "Sprout Tower", "Union Cave", "Whirl Islands"],
  Hoenn: [
    "Abandoned Ship", "Ancient Tomb", "Desert Ruins", "Fiery Path", "Granite Cave", "Island Cave", "Jagged Pass", "Meteor Falls", "Mirage Island", "Mirage Tower", "Mt. Chimney", "Mt. Pyre",
    "New Mauville", "Petalburg Woods", "Rusturf Tunnel", "Safari Zone", "Scorched Slab", "Sea Mauville", "Seafloor Cavern", "Sealed Chamber", "Shoal Cave", "Sky Pillar", "Southern Island",
    "Team Aqua Hideout", "Trick House", "Victory Road", "Weather Institute",
  ],
  Sinnoh: [
    "Distortion World", "Eterna Forest", "Floaroma Meadow", "Flower Paradise", "Fuego Ironworks", "Fullmoon Island", "Great Marsh", "Iron Island", "Lake Acuity", "Lake Valor", "Lake Verity",
    "Lost Tower", "Mt. Coronet", "Newmoon Island", "Old Chateau", "Oreburgh Mine", "Pokémon League", "Pokémon Mansion", "Sendoff Spring", "Snowpoint Temple", "Spear Pillar", "Stark Mountain",
    "Turnback Cave", "Valley Windworks", "Victory Road", "Wayward Cave",
  ],
  Unova: [
    "Abundant Shrine", "Abyssal Ruins", "Cave of Being", "Celestial Tower", "Chargestone Cave", "Desert Resort", "Dragonspiral Tower", "Dreamyard", "Driftveil Drawbridge", "Giant Chasm",
    "Liberty Garden", "Lostlorn Forest", "Marine Tube", "Marvelous Bridge", "Mistralton Cave", "Moor of Icirrus", "N's Castle", "Pinwheel Forest", "Plasma Frigate", "Pokémon League",
    "Pokémon World Tournament", "Relic Castle", "Reversal Mountain", "Skyarrow Bridge", "Strange House", "Tubeline Bridge", "Twist Mountain", "Unity Tower", "Victory Road (B2W2)", "Wellspring Cave",
  ],
  Kalos: ["Azure Bay", "Frost Cavern", "Glittering Cave", "Lost Hotel", "Parfum Palace", "Poké Ball Factory", "Pokémon League", "Power Plant", "Reflection Cave", "Santalune Forest", "Sea Spirit's Den", "Terminus Cave", "Victory Road"],
  Alola: [
    "Aether Paradise", "Altar of the Sunne / Moone", "Battle Royal Dome", "Battle Tree", "Haina Desert", "Hau'oli Cemetery", "Hokulani Observatory", "Lake of the Sunne / Moone", "Lush Jungle",
    "Mahalo Trail", "Malie Garden", "Melemele Meadow", "Memorial Hill", "Mount Hokulani", "Mount Lanakila", "Poké Pelago", "Pokémon League", "Poni Meadow", "Resolution Cave", "Ruins of Conflict",
    "Ruins of Hope", "Ruins of Life", "Shady House", "Ten Carat Hill", "Thrifty Megamart Abandoned Site", "Ula'ula Meadow", "Vast Poni Canyon", "Verdant Cavern", "Wela Volcano Park",
  ],
  Galar: ["Battle Tower", "Galar Mine", "Galar Mine No. 2", "Glimwood Tangle", "Lake of Outrage", "Slumbering Weald", "Watchtower Ruins"],
  "Isle of Armor": ["Challenge Road", "Forest of Focus", "Honeycalm Island"],
  "Crown Tundra": ["Ballimere Lake", "Crown Shrine", "Dyna Tree Hill", "Giant's Bed", "Iron Ruins", "Lakeside Cave", "Max Lair", "Old Cemetery", "Path to the Peak", "Roaring-Sea Caves", "Split-Decision Ruins", "Tunnel to the Top"],
  Paldea: [
    "Asado Desert", "Casseroya Lake", "Colonnade Hollow", "Dalizapa Passage", "Glaseado Mountain", "Great Crater of Paldea", "Inlet Grotto", "Naranja and Uva Academy", "Poco Path", "Pokémon League",
    "Socarrat Trail", "Tagtree Thicket",
  ],
  Kitakami: ["Crystal Pool", "Fellhorn Gorge", "Infernal Pass", "Oni Mountain", "Oni's Maw", "Timeless Woods"],
};

export function buildThemes(places: Place[], located: Located[], interiorShots: string[]): Record<string, ThemeTags> {
  const key = (p: { region: string; name: string }) => `${p.region}|${p.name}`;
  const played = new Set(located.filter((l) => l.shots.length).map((l) => (l.parent ? `${l.region}|${l.parent}` : key(l))));
  const buildings = new Set(located.filter((l) => l.parent).map(key));
  const check = (list: Key[], set: Set<Key>, what: string) => {
    const missing = list.filter((k) => !set.has(k));
    if (missing.length) throw new Error(`${what}: not in the data: ${missing.join(", ")}`);
    return [...new Set(list)].filter((k) => played.has(k)).sort();
  };
  const gyms = located
    .filter((l) => l.parent && l.shots.length)
    .map(key)
    .filter((k) => (/ Gym$/.test(k) && !NOT_GYMS.has(k)) || GALAR_GYMS.includes(k));
  check(GALAR_GYMS, buildings, "gyms");
  const landmarks = check(
    Object.entries(LANDMARKS).flatMap(([region, names]) => names.map((name) => `${region}|${name}`)),
    new Set(places.map(key)),
    "landmarks"
  );
  // Every interior is a screenshot the game has, listed once.
  const known = new Set(located.flatMap((l) => l.shots.map((s) => s.id)));
  const gone = interiorShots.filter((id) => !known.has(id));
  if (gone.length) throw new Error(`interiors: not in the data: ${gone.join(", ")}`);
  const interiors = [...new Set(interiorShots)].sort();
  return {
    gyms: { buildings: gyms.sort(), preview: "Kanto|Pewter Gym" },
    towns: { places: places.filter((p) => p.kind === "town" && !NOT_TOWNS.has(key(p)) && played.has(key(p))).map(key).sort(), preview: "Kanto|Celadon City" },
    routes: { places: places.filter((p) => p.kind === "route" && /^Route \d+$/.test(p.name) && played.has(key(p))).map(key).sort(), preview: "Kanto|Route 1" },
    landmarks: { places: landmarks, preview: "Johto|Bell Tower" },
    interiors: { shots: interiors, preview: INTERIORS_PREVIEW },
  };
}

function main() {
  const places = (JSON.parse(readFileSync(PLACES, "utf8")) as { places: Place[] }).places;
  const located = (JSON.parse(readFileSync(DATA, "utf8")) as { world: { locations: Located[] } }).world.locations;
  const interiorShots = JSON.parse(readFileSync(INTERIORS, "utf8")) as string[];
  const themes = buildThemes(places, located, interiorShots);
  writeFileSync(OUT, JSON.stringify(themes, null, 1) + "\n");
  for (const [id, t] of Object.entries(themes)) console.log(`${id}: ${(t.places ?? t.buildings ?? t.shots ?? []).length}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename ?? "")) main();
