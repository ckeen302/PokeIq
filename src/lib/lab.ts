/**
 * The 3D Lab: the site's cinematic 3D experiences, gathered on /lab. The nav's
 * 3D Lab tab lights up on /lab and on each experience's own pages, which keep
 * their old URLs.
 */

export const LAB_PATH = "/lab";

/**
 * The whole 3D Lab and Pokémon Sizes, on or off. Off (for now): no 3D Lab tab or tile, no links from Pokémon pages, none
 * of their pages in the sitemap, and every /lab and /pokedex/sizes address goes to the home page or the Pokédex with a temporary redirect (next.config.ts).
 * All the code and pictures stay: set this to true to bring it all back exactly as it was. The other pages that live
 * outside /lab (the World Globe, the Timeline, the Race) work either way.
 */
export const LAB_LIVE: boolean = false;

/**
 * Pokémon Race (/pokedex/race): its card on /lab, its pages in the sitemap and in search, and the link from
 * Pokémon pages, only while this is true. Until then its pages work by URL.
 */
export const RACE_LIVE = false;

/**
 * Pokémon Mass Battle (/lab/mass-battle) shows on /lab, in the sitemap and
 * on Pokédex entries only once it's live; until then its pages work but
 * stay out of search. Flip to true when it ships.
 */
export const MASS_BATTLE_LIVE = true;

/**
 * The History of the Pokémon World (/lab/world-history) shows on /lab, in
 * the sitemap and from the Pokémon Timeline only once this is true. Until
 * then its pages work by URL but stay out of search.
 */
export const WORLD_HISTORY_LIVE = false;

/**
 * The Story of Pokémon (/lab/pokemon-story), the real history of the
 * franchise as a 3D film, takes the Pokémon Timeline's card on /lab and
 * goes in the sitemap only once this is true. Until then its pages work by
 * URL but stay out of search.
 */
export const POKEMON_STORY_LIVE = false;

/** The Pokémon Timeline's card on /lab while The Story of Pokémon is off (off too while the history films are hidden). */
export const TIMELINE_CARD_LIVE = false;

/**
 * The PokéIQ Games (/lab/games): its card on /lab, its pages in the sitemap
 * and in search, and the Games links from Pokédex entries and the Race,
 * only while this is true. Until then its pages work by URL.
 */
export const GAMES_LIVE = false;

/**
 * The Professor's Lab (/lab/pokedex), a 3D Pokédex: its card on /lab and its
 * page in the sitemap while this is true. Its page works by URL either way.
 */
export const LAB_DEX_LIVE = true;

export interface LabExperience {
  id: "pokedex" | "timeline" | "pokemon-story" | "sizes" | "globe" | "race" | "mass-battle" | "world-history" | "games";
  href: string;
  title: string;
  /** Small HUD label above the title. */
  kicker: string;
  /** The one-line pitch. */
  pitch: string;
  /** Short feature chips under the pitch. */
  tags: string[];
  /** Card art in /public, 16:9: a picture of the experience (the World Globe's is a screenshot). Without it the card draws an animated preview.
   *  The card's box is 3:2, so a picture loses a sliver at each side. */
  image?: string;
  /** The same picture in light mode (a day version of the card's art, or the World Globe's own light look). */
  imageLight?: string;
  /** For a screenshot whose text reaches its edges: drawn whole, on its own flat background colour (by night, by day), instead of cropped to the card. */
  whole?: { dark: string; light: string };
  /** Accent colour, as an HSL triplet ("258 94% 74%"). */
  accent: string;
  live: boolean;
}

/** The Pokémon Timeline's card, in the films' slot on /lab until The Story of Pokémon takes its place. */
const TIMELINE_CARD: LabExperience = {
  id: "timeline",
  href: "/pokedex/timeline",
  title: "Pokémon Timeline",
  kicker: "History in 3D",
  pitch: "Fly through Pokémon history in a time tunnel, from Red and Green in 1996 to today: the games, the anime, the films and the card game.",
  tags: ["Guided tour", "Era transitions", "Japanese and Western dates"],
  image: "/lab/timeline.webp",
  accent: "258 94% 74%",
  live: TIMELINE_CARD_LIVE,
};

/** The Story of Pokémon's card, in the Timeline's slot once it's live. */
const STORY_CARD: LabExperience = {
  id: "pokemon-story",
  href: "/lab/pokemon-story",
  title: "The Story of Pokémon",
  kicker: "The real history, in 3D",
  pitch: "A cinematic film of how Pokémon really began, from a boy collecting insects in Machida to thirty years of games, cards and shows. Scroll through it or press Play, with every line sourced.",
  tags: ["The real history", "Every line sourced", "Make a video"],
  image: "/lab/pokemon-story.webp",
  imageLight: "/lab/pokemon-story-light.webp",
  accent: "42 88% 64%",
  live: POKEMON_STORY_LIVE,
};

/**
 * The hub's order: the experiences that impress most, run best on phones and
 * are easiest to share lead (docs/lab-audit.md): Sizes, Mass Battle, the
 * World Globe. The two history films close it, side by side on the last row
 * (they must stay the last two); both are hidden for now (their flags above).
 */
export const LAB_EXPERIENCES: LabExperience[] = [
  {
    id: "sizes",
    href: "/pokedex/sizes",
    title: "Pokémon Sizes",
    kicker: "Every Pokémon to scale",
    pitch: "Glide past every Pokémon at its real size in a 3D Lumiose City, then hit Make a video for a size comparison ready for TikTok, Reels and Shorts.",
    tags: ["Make a video", "Compare any Pokémon", "Lumiose City"],
    image: "/lab/sizes.webp",
    imageLight: "/lab/sizes-light.webp",
    accent: "45 100% 64%",
    live: true,
  },
  {
    id: "mass-battle",
    href: "/lab/mass-battle",
    title: "Pokémon Mass Battle",
    kicker: "Real battle maths, at scale",
    pitch: "Thousands of Pokémon clash on a 3D battlefield with the real games' damage maths. How many Magikarp does it take to beat Arceus? Find out, then make a video of it.",
    tags: ["How many?", "Army vs army", "Make a video"],
    image: "/lab/mass-battle.webp",
    imageLight: "/lab/mass-battle-light.webp",
    accent: "28 100% 58%",
    live: MASS_BATTLE_LIVE,
  },
  {
    id: "globe",
    href: "/pokeguessr/globe",
    title: "World Globe",
    kicker: "The Pokémon world",
    pitch: "Spin a holographic globe of the whole Pokémon world and zoom from its regions down to every town, route and landmark.",
    tags: ["Generation by generation", "Real screenshots", "From PokéGuessr"],
    image: "/lab/globe.webp",
    imageLight: "/lab/globe-light.webp",
    whole: { dark: "#090713", light: "#f6f5fb" },
    accent: "195 92% 64%",
    live: true,
  },
  {
    id: "pokedex",
    href: "/lab/pokedex",
    title: "Professor's Lab",
    kicker: "A 3D Pokédex",
    pitch: "Spin a ring of lab capsules and bring any Pokémon onto the holo-table in 3D, with its base stats, battle roles, Pokédex entry, evolutions and type matchups.",
    tags: ["Every Pokémon in 3D", "Battle roles", "Filter and sort"],
    image: "/lab/pokedex.webp",
    imageLight: "/lab/pokedex-light.webp",
    accent: "190 95% 62%",
    live: LAB_DEX_LIVE,
  },
  {
    id: "race",
    href: "/pokedex/race",
    title: "Pokémon Race",
    kicker: "Who is fastest?",
    pitch: "Line Pokémon up in a 3D stadium at night and watch them sprint, with speeds from their base stats.",
    tags: ["Photo finish", "Pick your own race", "Make a video"],
    image: "/lab/race.webp",
    accent: "340 86% 60%",
    live: RACE_LIVE,
  },
  {
    id: "games",
    href: "/lab/games",
    title: "The PokéIQ Games",
    kicker: "Every Pokémon, real sport",
    pitch: "Track and field, weightlifting, swimming and wrestling for every Pokémon, scored from their real stats with real physics, then played out in 3D with replays, medals and a medal table.",
    tags: ["12 events", "Records for all 1,025", "Make a video"],
    image: "/lab/games.webp",
    accent: "48 100% 60%",
    live: GAMES_LIVE,
  },
  POKEMON_STORY_LIVE ? STORY_CARD : TIMELINE_CARD,
  {
    id: "world-history",
    href: "/lab/world-history",
    title: "The History of the Pokémon World",
    kicker: "The story, as the games tell it",
    pitch: "A cinematic museum of the Pokémon world's in-universe history, from Sinnoh's creation myth to the time machine in Area Zero. Scroll through it or press Play, with every line sourced to the games.",
    tags: ["Told by the games", "Every line sourced", "Make a video"],
    image: "/lab/world-history.webp",
    imageLight: "/lab/world-history-light.webp",
    accent: "42 92% 66%",
    live: WORLD_HISTORY_LIVE,
  },
];

/** The experiences that have a page to open. */
export const liveLabExperiences = () => LAB_EXPERIENCES.filter((e) => e.live);

/** /lab itself and every experience's pages (the nav's 3D Lab tab is active on all of them). None while the Lab is off: they belong to the Pokédex or PokéGuessr. */
export function isLabPath(pathname: string): boolean {
  if (!LAB_LIVE) return false;
  return [LAB_PATH, TIMELINE_CARD.href, ...LAB_EXPERIENCES.map((e) => e.href)].some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
