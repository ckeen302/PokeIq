"use client";

import Link from "@/components/ui/Link";
import { BarChart3, ChevronRight, History, Medal, Target, Trophy, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { GEO_MASTERY_SCORE, masteryPercent } from "@/lib/geo-achievements";
import { HubSection, HubTile } from "./HubParts";
import { PhoneGroup as MenuGroup } from "./HubTop";
import { AchievementGrid, GEO_ACHIEVEMENT_TOTAL, MasteryList, type MyGeoProgress } from "./GeoAchievements";
import { useT } from "@/i18n/client";
import { formatNumber } from "@/i18n/format";
import geoSolo from "@/messages/geo-solo";
import geoRecord from "@/messages/geo-record";
import { useGeoNames } from "@/lib/geo-i18n-client";

/**
 * The hub's You section: the player's record (their profile when signed in),
 * duel history, the leaderboards, their achievements and their mastery of
 * each region. Everything is read from the server (/api/geo/progress).
 */
export function GeoYou({ progress, className }: { progress: MyGeoProgress | null; className?: string }) {
  const t = useT(geoSolo);
  const r = useT(geoRecord);
  const names = useGeoNames();
  const fmt = (n: number) => formatNumber(n, t.locale);
  const earned = progress?.achievements.filter((a) => a.earned).length ?? 0;
  const mastered = progress?.mastery.reduce((s, r) => s + r.mastered, 0) ?? 0;
  const places = progress?.mastery.reduce((s, r) => s + r.places, 0) ?? 0;
  const top = progress ? [...progress.mastery].sort((a, b) => masteryPercent(b) - masteryPercent(a))[0] : undefined;
  return (
    <HubSection id="you" className={className} eyebrow={t("you.eyebrow")} title={t("you.title")}>
      <div className="grid gap-4 sm:grid-cols-3">
        <HubTile
          testId="geo-you-stats"
          tone="screen"
          icon={<BarChart3 className="h-5 w-5" />}
          label={progress?.signedIn && progress.username ? progress.username : t("you.device")}
          title={t("you.stats")}
          blurb={
            progress && progress.rounds > 0
              ? `${t("you.logged", { n: progress.rounds, rounds: fmt(progress.rounds), perfect: fmt(progress.perfectRounds) })} ${progress.signedIn ? t("you.onProfile") : t("you.signInToKeep")}`
              : progress?.signedIn
                ? t("you.firstSignedIn")
                : t("you.first")
          }
          action={
            progress?.signedIn && progress.username ? (
              <Link href={`/u/${encodeURIComponent(progress.username)}`} className={cn(buttonVariants({ variant: "outline" }), "w-full")} data-testid="geo-you-profile">
                {t("you.profile")}
              </Link>
            ) : (
              <Link href="/login" className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
                {t("you.signIn")}
              </Link>
            )
          }
        />
        <HubTile
          testId="geo-you-history"
          tone="primary"
          icon={<History className="h-5 w-5" />}
          label={t("hub.multi.duels")}
          title={t("you.history")}
          blurb={t("you.historyBlurb")}
          action={
            <Link href="/pokeguessr/history" className={cn(buttonVariants({ variant: "outline" }), "w-full")} data-testid="geo-history-link">
              {t("you.history")}
            </Link>
          }
        />
        <HubTile
          testId="geo-you-boards"
          tone="warning"
          icon={<Trophy className="h-5 w-5" />}
          label={t("you.boardsLabel")}
          title={t("you.boards")}
          blurb={t("you.boardsBlurb")}
          action={
            <Link href="/leaderboard?board=geo" className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
              {t("you.boards")}
            </Link>
          }
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" data-testid="geo-you-achievements">
          <CardContent className="space-y-4 p-5">
            <div className="flex items-baseline justify-between gap-3">
              <p className="hud-label flex items-center gap-1.5 text-warning">
                <Medal className="h-3.5 w-3.5" aria-hidden />{` ${r("achievements")}`}
              </p>
              <p className="font-pixel text-[10px] tabular-nums text-muted-foreground" data-testid="geo-achievement-count">
                {r("earnedOf", { n: earned, total: GEO_ACHIEVEMENT_TOTAL })}
              </p>
            </div>
            {progress ? (
              <AchievementGrid achievements={progress.achievements} limit={6} />
            ) : (
              <div className="grid gap-2 sm:grid-cols-2" aria-hidden>
                {Array.from({ length: 6 }, (_, i) => (
                  <div key={i} className="h-[4.5rem] animate-pulse rounded-md border bg-shade/20" />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <Card data-testid="geo-you-mastery">
          <CardContent className="space-y-4 p-5">
            <div className="space-y-1">
              <div className="flex items-baseline justify-between gap-3">
                <p className="hud-label text-success">{r("mastery.title")}</p>
                {places > 0 && (
                  <p className="font-pixel text-[10px] tabular-nums text-muted-foreground">
                    {r("mastery.places", { n: fmt(mastered), total: fmt(places) })}
                  </p>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {r("mastery.blurb", { score: fmt(GEO_MASTERY_SCORE) })}
                {top && masteryPercent(top) > 0 ? ` ${r("mastery.best", { region: names.region(top.name) })}` : ""}
              </p>
            </div>
            {progress ? (
              <MasteryList mastery={progress.mastery} />
            ) : (
              <div className="space-y-2" aria-hidden>
                {Array.from({ length: 9 }, (_, i) => (
                  <div key={i} className="h-4 animate-pulse rounded-sm bg-shade/20" />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </HubSection>
  );
}

/** One row of the phone menu: a coloured icon chip, its name, a count, a chevron. */
function MenuRow({ href, icon, tint, label, value, testId }: { href?: string; icon: ReactNode; tint: string; label: string; value?: string; testId?: string }) {
  const body = (
    <>
      <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-[0.6rem] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_2px_6px_rgb(0_0_0/0.25)] [&_svg]:h-[1.1rem] [&_svg]:w-[1.1rem]", tint)}>{icon}</span>
      <span className="flex h-full min-w-0 flex-1 items-center gap-3 border-t border-white/[.12] pr-3.5 [.light_&]:border-[#5a46d0]/[.14]">
        <span className="min-w-0 flex-1 truncate text-[0.95rem] font-semibold text-white [.light_&]:text-[#1d1552]">{label}</span>
        {value && <span className="font-display text-sm font-bold tabular-nums text-[#cfc7ff] [.light_&]:text-[#6b5fb5]">{value}</span>}
        <ChevronRight className="h-4 w-4 shrink-0 text-white/45 [.light_&]:text-[#8b7fd0]" aria-hidden />
      </span>
    </>
  );
  const cls = "tap flex h-[3.25rem] w-full items-center gap-3 pl-3.5 text-left first:[&>span:last-child]:border-t-0 active:bg-white/5";
  return href ? (
    <Link href={href} className={cls} data-testid={testId}>{body}</Link>
  ) : (
    <button type="button" className={cls} data-testid={testId}>{body}</button>
  );
}

/** Phone: Explore and You as two short grouped lists, in place of the big cards wider screens show. */
export function GeoPhoneMenu({ progress }: { progress: MyGeoProgress | null }) {
  const t = useT(geoSolo);
  const r = useT(geoRecord);
  const fmt = (n: number) => formatNumber(n, t.locale);
  const earned = progress?.achievements.filter((a) => a.earned).length ?? 0;
  const mastered = progress?.mastery.reduce((s, m) => s + m.mastered, 0) ?? 0;
  const places = progress?.mastery.reduce((s, m) => s + m.places, 0) ?? 0;
  const me = progress?.signedIn && progress.username ? progress.username : null;
  return (
    <>
      <MenuGroup tab={t("you.title")}>
        <MenuRow href={me ? `/u/${encodeURIComponent(me)}` : "/login"} icon={<UserRound />} tint="bg-gradient-to-b from-[#9d8cff] to-[#5b4bd6]" label={me ? t("you.profile") : t("you.signIn")} />
        <MenuRow icon={<Medal />} tint="bg-gradient-to-b from-[#ffa45c] to-[#ea580c]" label={r("achievements")} value={`${fmt(earned)}/${fmt(GEO_ACHIEVEMENT_TOTAL)}`} />
        <MenuRow icon={<Target />} tint="bg-gradient-to-b from-[#5ee38f] to-[#16a34a]" label={r("mastery.title")} value={places ? `${fmt(mastered)}/${fmt(places)}` : undefined} />
        <MenuRow href="/pokeguessr/history" icon={<History />} tint="bg-gradient-to-b from-[#6aa8ff] to-[#2563eb]" label={t("you.history")} />
        <MenuRow href="/leaderboard?board=geo" icon={<Trophy />} tint="bg-gradient-to-b from-[#ffd84a] to-[#d99a00]" label={t("you.boards")} />
      </MenuGroup>
    </>
  );
}
