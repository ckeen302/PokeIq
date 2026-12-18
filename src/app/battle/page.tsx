import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "@/components/ui/Link";
import { Calculator, Castle, Crown, Eye, Factory, FlaskConical, Hammer, Trophy, type LucideIcon } from "lucide-react";
import { GameInfo } from "@/components/seo/GameInfo";
import { BattleHome } from "@/components/battle/BattleHome";
import { BattleLobby } from "@/components/battle/BattleLobby";
import { ClientMessages } from "@/i18n/ClientMessages";
import { serverT } from "@/i18n/server";
import pagesNs from "@/messages/battle-pages";
import homeNs from "@/messages/battle-home";
import formatsNs from "@/messages/battle-formats";
import teamPickNs from "@/messages/battle-team-pick";
import rulesNs from "@/messages/battle-rules";
import pickersNs from "@/messages/battle-pickers";
import battleGlicko from "@/messages/battle-glicko";
import battleTeams from "@/messages/battle-teams";
import battleTeamInsights from "@/messages/battle-team-insights";
import battleTerms from "@/messages/battle-terms";
import battleInputs from "@/messages/battle-inputs";
import roomsNs from "@/messages/rooms";
import roomChatNs from "@/messages/room-chat";

export function generateMetadata(): Metadata {
  const t = serverT(pagesNs);
  return pageMetadata({
    title: t("hub.meta.title"),
    description: t("hub.meta.description"),
    path: "/battle",
  });
}

/**
 * The tools beside the battle box: each its own colour, a name and one line saying what it is. `blurb`: where the line
 * comes from (the hub's older card text, or the tile's own).
 */
const TOOLS: { href: string; icon: LucideIcon; name: "teams" | "ladder" | "tournaments" | "watch" | "calc" | "lab"; color: string }[] = [
  { href: "/battle/teams", icon: Hammer, name: "teams", color: "#a78bfa" },
  { href: "/battle/ladder", icon: Trophy, name: "ladder", color: "#f59e0b" },
  { href: "/battle/tournaments", icon: Crown, name: "tournaments", color: "#fb7185" },
  { href: "/battle/watch", icon: Eye, name: "watch", color: "#10b981" },
  { href: "/battle/calc", icon: Calculator, name: "calc", color: "#60a5fa" },
  { href: "/battle/lab", icon: FlaskConical, name: "lab", color: "#f472b6" },
];

/** The Battle Frontier: runs against the computer. */
const FRONTIER: { href: string; icon: LucideIcon; key: "factory" | "tower" }[] = [
  { href: "/battle/factory", icon: Factory, key: "factory" },
  { href: "/battle/tower", icon: Castle, key: "tower" },
];

function Tile({ href, icon: Icon, title, blurb, color, testId }: { href: string; icon: LucideIcon; title: string; blurb: string; color: string; testId?: string }) {
  return (
    <Link
      href={href}
      className="group relative flex min-w-0 items-center gap-3 overflow-hidden rounded-xl border bg-card px-3.5 py-3 transition hover:-translate-y-0.5 hover:border-[color:var(--c)]"
      style={{ "--c": color } as React.CSSProperties}
      data-testid={testId}
    >
      <span className="pointer-events-none absolute inset-0 [background:radial-gradient(120%_140%_at_0%_0%,color-mix(in_srgb,var(--c)_14%,transparent),transparent_55%)]" aria-hidden />
      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] border [background:color-mix(in_srgb,var(--c)_16%,transparent)] [border-color:color-mix(in_srgb,var(--c)_38%,transparent)]">
        <Icon className="h-[19px] w-[19px] text-[color:var(--c)]" aria-hidden />
      </span>
      <span className="relative min-w-0">
        <span className="block font-display text-sm font-bold uppercase leading-tight tracking-wide">{title}</span>
        <span className="mt-0.5 block text-xs leading-snug text-muted-foreground max-sm:hidden">{blurb}</span>
      </span>
    </Link>
  );
}

function ColumnLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="hud-label flex items-center gap-3 after:h-px after:flex-1 after:bg-foreground/10">{children}</h2>
  );
}

export default function BattlePage() {
  const t = serverT(pagesNs);
  const h = serverT(homeNs);
  const toolText = {
    teams: [h("secondary.teams"), t("hub.live.teams.blurb"), "home-teambuilder"],
    ladder: [h("secondary.ladder"), t("hub.tile.ladder"), "home-ladder"],
    tournaments: [h("secondary.tournaments"), t("hub.tile.tournaments"), "home-tournaments"],
    watch: [h("secondary.watch"), t("hub.tile.watch"), "home-watch"],
    calc: [t("hub.live.calc.title"), t("hub.live.calc.blurb"), undefined],
    lab: [t("hub.live.lab.title"), t("hub.live.lab.blurb"), undefined],
  } as const;
  const tools = (
    <div className="flex h-full flex-col gap-3">
      <ColumnLabel>{t("hub.toolsTitle")}</ColumnLabel>
      <div className="grid flex-1 grid-cols-2 gap-2.5">
        {TOOLS.map(({ href, icon, name, color }) => (
          <Tile key={name} href={href} icon={icon} color={color} title={toolText[name][0]} blurb={toolText[name][1]} testId={toolText[name][2]} />
        ))}
      </div>
      <ColumnLabel>{t("hub.frontierTitle")}</ColumnLabel>
      <div className="grid grid-cols-2 gap-2.5" data-testid="battle-frontier">
        {FRONTIER.map(({ href, icon, key }) => (
          <Tile key={key} href={href} icon={icon} color="#8b5cf6" title={t(`hub.frontier.${key}.title`)} blurb={t(`hub.frontier.${key}.blurb`)} />
        ))}
      </div>
    </div>
  );
  return (
    <div className="mx-auto max-w-[84rem] space-y-12">
      {/* The team picker, custom rules and pickers load with a format that needs them: their words come along. */}
      <ClientMessages namespaces={[homeNs, formatsNs, teamPickNs, rulesNs, pickersNs, battleGlicko, battleTeams, battleTeamInsights, battleTerms, battleInputs, roomsNs, roomChatNs]}>
        <BattleHome tools={tools} chat={<BattleLobby />} />
      </ClientMessages>
      <GameInfo
        path="/battle"
        hidden
        name={t("hub.info.name")}
        description={t("hub.info.description")}
        intro={t("hub.info.intro")}
        steps={(["step1", "step2", "step3", "step4"] as const).map((k) => t(`hub.info.${k}`))}
        faqs={[{ q: t("hub.info.labQ"), a: t("hub.info.labA") }]}
      />
    </div>
  );
}
