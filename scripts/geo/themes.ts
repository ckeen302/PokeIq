/**
 * PokéGuessr's themed maps: which places each theme plays, written to
 * src/data/geo-themes.json. Towns and routes come from the atlas's own kinds;
 * Gyms are the Gym buildings (and Galar's Gym stadiums); landmarks are a list
 * coasts, legendary spots and forests are lists kept here by hand; interiors and caves are screenshots,
 * each looked at and listed in scripts/geo/interior-shots.json and
 * scripts/geo/cave-shots.json.
 *
 *   npx tsx scripts/geo/themes.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const PLACES = path.join(ROOT, "scripts/geo/world-places.json");
const DATA = path.join(ROOT, "src/data/geo.json");
const INTERIORS = path.join(ROOT, "scripts/geo/interior-shots.json");
const CAVES = path.join(ROOT, "scripts/geo/cave-shots.json");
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
  /** Screenshots played on their own (the interiors, the caves), by id, wherever they were taken. */
  shots?: string[];
  /** Its places are played without their indoor and cave screenshots (the coasts: a harbour town's museum isn't a coast). */
  outdoors?: true;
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
/** The place whose cave screenshot previews the caves map. */
const CAVES_PREVIEW = "Kanto|Mt. Moon";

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

/**
 * Coasts and islands: the sea routes, the beaches, the lakes, the harbour towns and the islands. Kept by hand: a route is
 * here when it is water or shore for most of its length, a town when it is a port or an island.
 */
const COASTS: Record<string, string[]> = {
  Kanto: ["Cinnabar Island", "Route 12", "Route 19", "Route 20", "Route 21", "Seafoam Islands", "Vermilion City"],
  "Sevii Islands": [
    "Birth Island", "Bond Bridge", "Cape Brink", "Five Island", "Four Island", "Green Path", "Kindle Road", "Memorial Pillar", "Navel Rock", "One Island", "Resort Gorgeous", "Seven Island",
    "Six Island", "Three Island", "Three Isle Port", "Treasure Beach", "Two Island", "Water Labyrinth", "Water Path",
  ],
  Johto: ["Cherrygrove City", "Cianwood City", "Lake of Rage", "Olivine City", "Olivine Lighthouse", "Route 40", "Route 41", "Route 47", "Whirl Islands"],
  Hoenn: [
    "Abandoned Ship", "Battle Frontier", "Dewford Town", "Ever Grande City", "Lilycove City", "Mirage Island", "Mossdeep City", "Pacifidlog Town", "Route 105", "Route 106", "Route 108", "Route 109",
    "Route 122", "Route 124", "Route 125", "Route 126", "Route 127", "Route 128", "Route 130", "Route 132", "Route 133", "Route 134", "Sea Mauville", "Secret Shore", "Slateport City",
    "Sootopolis City", "Southern Island",
  ],
  Sinnoh: [
    "Canalave City", "Fullmoon Island", "Hotel Grand Lake", "Iron Island", "Lake Acuity", "Lake Valor", "Lake Verity", "Newmoon Island", "Route 213", "Route 218", "Route 219", "Route 220",
    "Route 221", "Route 222", "Route 226", "Route 230", "Seabreak Path", "Sunyshore City",
  ],
  Unova: ["Castelia City", "Driftveil City", "Humilau City", "Liberty Garden", "Marine Tube", "Route 13", "Route 14", "Route 18", "Route 21", "Undella Bay", "Undella Town", "Virbank City"],
  Kalos: ["Ambrette Town", "Azure Bay", "Coumarine City", "Cyllage City", "Route 8", "Route 12", "Sea Spirit's Den", "Shalour City"],
  Alola: ["Hano Beach", "Hano Grand Resort", "Hau'oli City", "Heahea City", "Konikoni City", "Malie City", "Poké Pelago", "Poni Beach", "Route 7", "Route 14", "Route 15", "Seafolk Village"],
  Galar: ["Axew's Eye", "East Lake Axewell", "Hulbury", "Lake of Outrage", "North Lake Miloch", "Route 9", "South Lake Miloch", "West Lake Axewell"],
  "Isle of Armor": ["Challenge Beach", "Honeycalm Island", "Honeycalm Sea", "Insular Sea", "Loop Lagoon", "Stepping-Stone Sea", "Workout Sea"],
  "Crown Tundra": ["Ballimere Lake", "Frigid Sea"],
  Paldea: ["Cabo Poco", "Casseroya Lake", "East Paldean Sea", "Levincia", "Poco Path", "Porto Marinada"],
};

/**
 * Legendary spots: only where a legendary or mythical Pokémon is met in the games (the place it waits, not where its story
 * passes through). Kept by hand. LEGENDARY_BUILDINGS are the ones that are a building of a town or route, played on their own.
 */
const LEGENDARY: Record<string, string[]> = {
  Kanto: ["Cerulean Cave", "Power Plant", "Seafoam Islands", "Victory Road"],
  "Sevii Islands": ["Birth Island", "Mt. Ember", "Navel Rock"],
  Johto: ["Bell Tower", "Burned Tower", "Ilex Forest", "Mt. Silver", "Whirl Islands"],
  Hoenn: ["Ancient Tomb", "Desert Ruins", "Island Cave", "Scorched Slab", "Sea Mauville", "Seafloor Cavern", "Sky Pillar", "Southern Island"],
  Sinnoh: [
    "Distortion World", "Flower Paradise", "Fullmoon Island", "Lake Acuity", "Lake Valor", "Lake Verity", "Newmoon Island", "Snowpoint Temple", "Spear Pillar", "Stark Mountain", "Turnback Cave",
  ],
  Unova: ["Abundant Shrine", "Dragonspiral Tower", "Dreamyard", "Giant Chasm", "Liberty Garden", "Mistralton Cave", "N's Castle", "Pinwheel Forest", "Reversal Mountain", "Twist Mountain"],
  Kalos: ["Sea Spirit's Den", "Terminus Cave"],
  Alola: ["Altar of the Sunne / Moone", "Lake of the Sunne / Moone", "Mount Lanakila", "Resolution Cave", "Ruins of Conflict", "Ruins of Hope", "Ruins of Life", "Ten Carat Hill"],
  Galar: ["Slumbering Weald"],
  "Crown Tundra": ["Crown Shrine", "Dyna Tree Hill", "Iron Ruins", "Max Lair", "Split-Decision Ruins"],
  Paldea: ["Great Crater of Paldea"],
};
const LEGENDARY_BUILDINGS = ["Hoenn|Cave of Origin", "Johto|Embedded Tower", "Unova|Underground Ruins", "Galar|Energy Plant", "Galar|Tower summit", "Kitakami|Dreaded Den"];

/** Forests and wilds: the forests, woods, meadows, marshes, gardens and Safari Zones. Kept by hand. */
const FORESTS: Record<string, string[]> = {
  Kanto: ["Safari Zone / Pal Park", "Viridian Forest"],
  "Sevii Islands": ["Berry Forest", "Pattern Bush"],
  Johto: ["Ilex Forest", "National Park", "Safari Zone"],
  Hoenn: ["Petalburg Woods", "Safari Zone"],
  Sinnoh: ["Eterna Forest", "Floaroma Meadow", "Great Marsh"],
  Unova: ["Lostlorn Forest", "Moor of Icirrus", "Pinwheel Forest"],
  Kalos: ["Santalune Forest"],
  Alola: ["Lush Jungle", "Malie Garden", "Melemele Meadow", "Poni Meadow", "Ula'ula Meadow"],
  Galar: ["Dappled Grove", "Glimwood Tangle", "Slumbering Weald"],
  "Isle of Armor": ["Forest of Focus", "Soothing Wetlands"],
  Paldea: ["Tagtree Thicket"],
  Kitakami: ["Timeless Woods"],
};

/** The screenshot lists (each a file of ids, looked at one by one). */
export interface ShotLists {
  interiors: string[];
  caves: string[];
}

export function buildThemes(places: Place[], located: Located[], lists: ShotLists): Record<string, ThemeTags> {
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
  const coasts = check(
    Object.entries(COASTS).flatMap(([region, names]) => names.map((name) => `${region}|${name}`)),
    new Set(places.map(key)),
    "coasts"
  );
  const keysOf = (list: Record<string, string[]>) => Object.entries(list).flatMap(([region, names]) => names.map((name) => `${region}|${name}`));
  const legendary = check(keysOf(LEGENDARY), new Set(places.map(key)), "legendary");
  const noBuilding = LEGENDARY_BUILDINGS.filter((k) => !buildings.has(k));
  if (noBuilding.length) throw new Error(`legendary buildings: not in the data: ${noBuilding.join(", ")}`);
  const legendaryBuildings = LEGENDARY_BUILDINGS.filter((k) => located.some((l) => key(l) === k && l.shots.length)).sort();
  const forests = check(keysOf(FORESTS), new Set(places.map(key)), "forests");
  // Every listed screenshot is one the game has, listed once, and no screenshot is both indoors and in a cave.
  const known = new Set(located.flatMap((l) => l.shots.map((s) => s.id)));
  const shotList = (ids: string[], what: string) => {
    const gone = ids.filter((id) => !known.has(id));
    if (gone.length) throw new Error(`${what}: not in the data: ${gone.join(", ")}`);
    return [...new Set(ids)].sort();
  };
  const interiors = shotList(lists.interiors, "interiors");
  const caves = shotList(lists.caves, "caves");
  const both = caves.filter((id) => interiors.includes(id));
  if (both.length) throw new Error(`both an interior and a cave: ${both.join(", ")}`);
  return {
    gyms: { buildings: gyms.sort(), preview: "Kanto|Pewter Gym" },
    towns: { places: places.filter((p) => p.kind === "town" && !NOT_TOWNS.has(key(p)) && played.has(key(p))).map(key).sort(), preview: "Kanto|Celadon City" },
    routes: { places: places.filter((p) => p.kind === "route" && /^Route \d+$/.test(p.name) && played.has(key(p))).map(key).sort(), preview: "Kanto|Route 1" },
    landmarks: { places: landmarks, preview: "Johto|Bell Tower" },
    interiors: { shots: interiors, preview: INTERIORS_PREVIEW },
    caves: { shots: caves, preview: CAVES_PREVIEW },
    coasts: { places: coasts, outdoors: true, preview: "Hoenn|Slateport City" },
    legendary: { places: legendary, buildings: legendaryBuildings, preview: "Sinnoh|Spear Pillar" },
    forests: { places: forests, outdoors: true, preview: "Kanto|Viridian Forest" },
  };
}

function main() {
  const places = (JSON.parse(readFileSync(PLACES, "utf8")) as { places: Place[] }).places;
  const located = (JSON.parse(readFileSync(DATA, "utf8")) as { world: { locations: Located[] } }).world.locations;
  const lists: ShotLists = { interiors: JSON.parse(readFileSync(INTERIORS, "utf8")), caves: JSON.parse(readFileSync(CAVES, "utf8")) };
  const themes = buildThemes(places, located, lists);
  writeFileSync(OUT, JSON.stringify(themes, null, 1) + "\n");
  for (const [id, t] of Object.entries(themes)) console.log(`${id}: ${(t.places ?? t.buildings ?? t.shots ?? []).length}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename ?? "")) main();
