/**
 * The puzzle games' header on a phone (Pokédle, PokéConnections, Pikadoku): one compact bar instead of a centred
 * stack, so the board starts on the first screen. The daily's number and the tools on one line, the title on its own
 * (PokéConnections fills it), the mode switch full width under it. Every class is max-md: from a tablet up the header
 * is unchanged.
 *
 *   DAILY #57              ?  ▥  ⚂  ⚔  ⚙
 *   POKÉCONNECTIONS
 *   [   DAILY   |  UNLIMITED  |  ARCHIVE  ]
 */
export const gameHeader = {
  /** The header's wrapper: a two-column grid on a phone. */
  root: "max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:items-center max-md:gap-x-2 max-md:gap-y-3 max-md:space-y-0 max-md:text-left",
  /** The daily's number and the title: none on a phone, so each takes its own place. */
  titles: "max-md:contents",
  /** The daily's number: top left. */
  kicker: "max-md:col-start-1 max-md:row-start-1 max-md:min-w-0 max-md:truncate",
  /** The title: its own line, the full width. */
  h1: "max-md:col-span-2 max-md:row-start-2 max-md:-mt-2 max-md:!text-[1.75rem] max-md:!leading-none",
  /** A wrapper that only groups the switch and the tools: none on a phone, so they take their own places. */
  group: "max-md:contents",
  /** The mode switch's row: under the title, full width. */
  modesRow: "max-md:col-span-2 max-md:row-start-3 max-md:w-full",
  /** The mode switch. */
  modes: "max-md:w-full",
  /** One mode: equal widths. */
  mode: "max-md:min-w-0 max-md:flex-1 max-md:py-2",
  /** The tools: top right, beside the daily's number. */
  tools: "max-md:col-start-2 max-md:row-start-1 max-md:-mr-1.5 max-md:gap-0",
} as const;
