import { BackButton } from "@/components/ui/BackButton";
import { serverT } from "@/i18n/server";
import pagesNs from "@/messages/battle-room-pages";

/**
 * Title block for the Battle pages: Back, the "Battle" label, title, blurb (the label is the site's usual one above a title, not a breadcrumb: Back already goes up).
 * `compact` (the damage calculator): a smaller title and blurb, so the tool starts higher on the screen.
 */
export function BattleHeader({
  title,
  accent,
  back = "/battle",
  compact,
  children,
}: {
  back?: string;
  /** No longer shown (the "Battle" label replaced the crumb); kept so callers need not change. */
  crumb?: string;
  title: string;
  accent: string;
  compact?: boolean;
  children: React.ReactNode;
}) {
  const t = serverT(pagesNs);
  return (
    <div className={compact ? "space-y-1.5" : "space-y-2"}>
      <BackButton href={back} className="mb-1" />
      <p className="hud-label max-md:hidden text-screen">{t("header.battle")}</p>
      <h1 className={compact ? "font-display text-3xl font-bold uppercase tracking-tight sm:text-4xl" : "font-display text-4xl font-bold uppercase tracking-tight sm:text-5xl"}>
        {/* No space of our own: each language's title ends with one where its words part ("Battle " + "Lab"), and not
            where they join ("Kampf" + "labor", "バトル" + "ラボ"), like the Pokédex's ListHeader. */}
        {title}<span className="text-primary [text-shadow:0_0_30px_hsl(var(--primary)/0.45)]">{accent}</span>
      </h1>
      <p className={compact ? "max-w-2xl text-sm text-muted-foreground" : "max-w-2xl text-muted-foreground"}>{children}</p>
    </div>
  );
}
