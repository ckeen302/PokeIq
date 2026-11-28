/**
 * Evolutions that depend on the game. "If a Pokémon without a regional form evolves into a Pokémon with a regional form,
 * it will evolve into the form native to the region it is currently in, regardless of its origin" (Bulbapedia,
 * https://bulbapedia.bulbagarden.net/wiki/Regional_form): Pikachu becomes Alolan Raichu in Alola and Raichu anywhere
 * else. Showdown lists both of its evolutions, so a game's evolve sheet keeps the one that happens there. A regional
 * form's own evolutions need nothing: Showdown lists only those (Galarian Meowth → Perrserker, Hisuian Qwilfish →
 * Overqwil, Paldean Wooper → Clodsire).
 */

const WIKI = "https://bulbapedia.bulbagarden.net/wiki/";

/**
 * Bulbapedia's "Pokémon with <region>-exclusive Evolutions": the Pokémon without a regional form that evolve into one,
 * in that region's games only (by Showdown's names), and the games set there.
 */
export const REGION_EVOLUTIONS = [
  { forme: "Alola", from: ["Pikachu", "Exeggcute", "Cubone"], games: ["sun-moon", "ultra-sun-ultra-moon"], source: `${WIKI}Category:Pokémon_with_Alola-exclusive_Evolutions` },
  { forme: "Galar", from: ["Koffing", "Mime Jr."], games: ["sword-shield"], source: `${WIKI}Category:Pokémon_with_Galar-exclusive_Evolutions` },
  {
    forme: "Hisui",
    from: ["Quilava", "Dewott", "Dartrix", "Petilil", "Rufflet", "Goomy", "Bergmite"],
    games: ["legends-arceus"],
    source: `${WIKI}Category:Pokémon_with_Hisui-exclusive_Evolutions`,
  },
] as const;

/**
 * Games where the original form happens too. Ultra Sun and Ultra Moon: evolved in Ultra Space, Pikachu, Exeggcute and
 * Cubone become Kantonian Raichu, Exeggutor and Marowak (each one's Game locations on Bulbapedia).
 */
export const BOTH_FORMS: Record<string, string> = {
  "ultra-sun-ultra-moon": `${WIKI}Raichu_(Pokémon)#Game_locations`,
};

/**
 * Of a Pokémon's evolutions (Showdown's, in its order), the ones that happen in this game: the region's own form where
 * the game is set in it (with the original too where BOTH_FORMS says so), the original anywhere else.
 */
export function gameEvolutions<T extends { name: string; forme: string; baseSpecies: string }>(game: string, from: { name: string }, evos: readonly T[]): T[] {
  const region = REGION_EVOLUTIONS.find((r) => (r.from as readonly string[]).includes(from.name));
  if (!region) return [...evos];
  const regional = (s: T) => s.forme === region.forme;
  if (!(region.games as readonly string[]).includes(game)) return evos.filter((s) => !regional(s));
  const own = evos.filter(regional);
  const rest = evos.filter((s) => !regional(s) && (BOTH_FORMS[game] !== undefined || !own.some((r) => r.baseSpecies === s.baseSpecies)));
  return [...own, ...rest];
}
