import "server-only";
import { getT, serverT } from "@/i18n/server";
import tools from "@/messages/tools";
import tierList from "@/messages/tier-list";
import ballPage from "@/messages/pokeball-maker-page";
import catchRatePage from "@/messages/catch-rate-page";

/** The Tools hub's cards: each tool's name, its line (existing strings only) and its card art. The Favorite Pokémon Picker is a list in the Tier List Maker now, not a card of its own. */

export interface HubTool {
  href: string;
  title: string;
  subtitle: string;
  /** The tool's card art (public/tools/hub), by night; `<name>-light.webp` beside it is the same scene by day. */
  image: string;
  testId: string;
}
export interface HubData {
  title: string;
  tools: HubTool[];
}

export async function hubData(): Promise<HubData> {
  const t = await getT(tools);
  const tl = serverT(tierList);
  const pb = serverT(ballPage);
  const cr = serverT(catchRatePage);
  return {
    title: t("hub.title"),
    tools: [
      { href: "/tools/shiny-maker", title: t("maker.title"), subtitle: t("maker.subtitle"), image: "/tools/hub/shiny.webp", testId: "tool-card-shiny-maker" },
      { href: "/tools/catch-rate-calculator", title: cr("title"), subtitle: cr("cardSubtitle"), image: "/tools/hub/catch.webp", testId: "tool-card-catch-rate" },
      { href: "/tools/pokeball-maker", title: pb("cardTitle"), subtitle: pb("cardSubtitle"), image: "/tools/hub/ball.webp", testId: "tool-card-pokeball-maker" },
      { href: "/tools/tier-list", title: tl("card.title"), subtitle: tl("card.subtitle"), image: "/tools/hub/tier.webp", testId: "tool-card-tier-list" },
    ],
  };
}
