"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Crown, Home, RotateCcw, X } from "lucide-react";
import { GEO_MAX_ROUND_SCORE } from "@/lib/geo-types";
import { isWorldwide } from "@/lib/geo-themes";
import { placeLabel, squaresText } from "@/lib/geo-names";
import { BEST_COLOR, WORST_COLOR, bestAndWorst } from "@/lib/geo-results";
import { NextDailyCountdown } from "@/components/NextDailyCountdown";
import { cn } from "@/lib/utils";
import { GeoMap, mapAspect, type RevealedRound } from "./GeoMap";
import { usePhone } from "./GameShell";
import { EndTracker, RoundTag, type TrackerCell } from "./EndScreen";
import { GeoShareCard } from "./GeoSummary";
import type { Game, Played } from "./GeoGame";
import { useT } from "@/i18n/client";
import { formatNumber } from "@/i18n/format";
import geoNs from "@/messages/geo";
import { useGeoNames } from "@/lib/geo-i18n-client";

/** The picked round's pins on the map (as on the end screen's breakdown). */
const FOCUS_COLOR = "#ffd23c";

/** Text on the page's space: white by night, ink by day. */
const INK = "text-white [.light_&]:text-[#1d1552]";
const SOFT = "text-white/70 [.light_&]:text-[#1d1552]/70";
/** The score's gold, darkened by day so it reads on white. */
const GOLD = "text-[#ffd23c] [.light_&]:text-[#8a5a00]";
/** The page's panels: the in-game HUD's (the end screen's tracker), a deep violet glass by night, white by day. */
const PANEL =
  "rounded-2xl bg-[#1e1a3f]/90 shadow-[0_10px_30px_rgb(0_0_0/0.45)] ring-2 ring-[#5a4fb8]/60 backdrop-blur [.light_&]:bg-white/95 [.light_&]:shadow-[0_10px_30px_-12px_rgb(70_50_170/0.35)] [.light_&]:ring-[#d4c9ff]";
/** A label over a column or a panel. */
const LABEL = "font-display text-[11px] font-bold uppercase italic leading-none tracking-[0.12em] text-[#c8bfff] [.light_&]:text-[#5b47c7]";

/**
 * A finished game's results page, GeoGuessr's Daily Challenge page: NEXT on the end screen leads here. The title and
 * the map's mode, the share card, the whole map with every round's pin, line and numbered flag (the round tracker
 * over it picks a round and the map frames it), then the game round by round (points, the place, how far off, how
 * long it took) with the total, and the score. Back goes to the hub; free play can be played again at once; the Daily
 * says when the next one comes. Everything here is the game as played on this device: nothing is fetched.
 */
export function GeoRecap({
  game,
  played,
  title,
  mode,
  pinImage,
  challengeToken,
  rival,
  best,
  onBack,
  onAgain,
}: {
  game: Pick<Game, "region" | "kind" | "rounds" | "daily" | "weekly" | "difficulty">;
  played: Played[];
  /** "Daily #57", "Weekly #12", or the map's name. */
  title: string;
  /** The map and the mode ("World · Daily #12"). */
  mode: string;
  pinImage?: string;
  challengeToken?: string;
  /** A challenge: the friend's score for each round, beside the player's. */
  rival?: { name: string; score: number; rounds: number[] };
  /** This game set a new personal best. */
  best?: boolean;
  onBack: () => void;
  /** Free play: the same kind of game again (the Daily, the Weekly and a challenge are played once). */
  onAgain?: () => void;
}) {
  const t = useT(geoNs);
  const names = useGeoNames();
  const fmt = (n: number) => formatNumber(n, t.locale);
  const isStreak = game.kind === "streak";
  const isWorld = isWorldwide(game.region.id);
  const scores = played.map((p) => p.graded.score);
  const total = scores.reduce((s, x) => s + x, 0);
  const streak = played.filter((p) => p.graded.hit).length;
  const max = game.rounds * GEO_MAX_ROUND_SCORE;
  const { best: bestRound, worst } = isStreak ? { best: null, worst: null } : bestAndWorst(scores);
  const [focus, setFocus] = useState<number | null>(null);
  // The map's panel is the map's own shape plus the room kept clear above and below it (the round tracker, on a wide
  // screen), so the whole map fills it edge to edge: no slice of a repeated copy, with its pins, at either side.
  const phone = usePhone();
  const pad = phone ? { top: 12, bottom: 12 } : { top: 96, bottom: 28 };
  const mapHeight = `min(calc(100cqw / ${mapAspect(game.region)} + ${pad.top + pad.bottom}px), 75vh)`;

  // The page opens at its top (the end screen was over the hub's scroll). A block body: scrollTo can return a Promise,
  // which React would take for the effect's cleanup.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  const toneOf = (i: number): "best" | "worst" | undefined => (i === bestRound ? "best" : i === worst || (isStreak && !played[i]?.graded.hit) ? "worst" : undefined);
  const place = (i: number) => (t.locale === "en" ? placeLabel(played[i].graded.answer, game.region) : names.placeLabel(played[i].graded.answer, game.region));
  const away = (i: number) => {
    const g = played[i].graded;
    if (g.timedOut) return t("results.timeUp");
    if (isStreak && isWorld) return g.hit ? t("results.rightRegion") : t("results.wrongRegion");
    const n = g.answer.squares;
    if (t.locale === "en") return squaresText(n);
    return n === 0 ? t("results.spotOn") : t("results.squares", { n, d: formatNumber(n, t.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) });
  };
  const time = (ms: number | undefined) => {
    if (ms === undefined) return null;
    const secs = Math.round(ms / 1000);
    return secs < 60 ? t("recap.sec", { n: secs }) : t("recap.minSec", { m: Math.floor(secs / 60), s: secs % 60 });
  };
  const times = played.map((p) => p.ms);
  const totalMs = times.every((ms) => ms !== undefined) ? times.reduce<number>((s, ms) => s + (ms ?? 0), 0) : undefined;

  const revealed = useMemo<RevealedRound[]>(
    () =>
      played.map((p, i) => ({
        guess: p.guess,
        answer: p.graded.answer,
        flag: String(i + 1),
        image: pinImage,
        color: focus === i ? FOCUS_COLOR : i === bestRound ? BEST_COLOR : i === worst ? WORST_COLOR : undefined,
      })),
    [played, pinImage, bestRound, worst, focus]
  );

  const cells: TrackerCell[] = played.map((p, i) => ({
    top: <RoundTag n={i + 1} tone={toneOf(i)} />,
    value: isStreak ? (p.graded.hit ? <Check className="h-4 w-4 text-[#9be15d]" aria-hidden /> : <X className="h-4 w-4 text-[#ff5a5a]" aria-hidden />) : fmt(p.graded.score),
    tone: isStreak ? undefined : toneOf(i),
    label: `${t("roundN", { n: i + 1 })}: ${place(i)}${isStreak ? "" : ` · ${fmt(p.graded.score)}`}`,
  }));

  return (
    <div data-testid="geo-recap">
      <section className={cn("relative mx-[calc(50%-50vw)] -mt-8 overflow-hidden bg-[#09081a] max-md:-mt-6 [.light_&]:bg-[#e3ddff]", INK)}>
        {/* The hub's sky, held still: stars by night, a pale lavender glow by day. */}
        <div className="pointer-events-none absolute inset-0 opacity-80 [background-image:url(/geo/hub-stars.svg)] [background-size:1200px_800px] [.light_&]:hidden" aria-hidden />
        <div
          className="pointer-events-none absolute inset-0 hidden bg-[radial-gradient(55%_45%_at_10%_0%,rgb(255_247_224/0.9)_0%,transparent_60%),radial-gradient(60%_50%_at_90%_100%,rgb(186_172_255/0.55)_0%,transparent_75%)] [.light_&]:block"
          aria-hidden
        />

        <div className="relative mx-auto max-w-6xl space-y-4 px-4 pb-10 pt-6 md:space-y-5 md:pt-9">
          {/* The game's name (and its mode, when that says more); the share card beside it. */}
          <header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <h1 className="font-display text-4xl font-bold uppercase italic leading-none tracking-tight [text-shadow:0_3px_0_rgb(18_15_36/0.9)] md:text-5xl [.light_&]:[text-shadow:0_3px_0_rgb(255_255_255/0.85)]" data-testid="geo-recap-title">
                {title}
              </h1>
              {mode !== title && <p className={cn("mt-2 text-sm font-medium", SOFT)}>{mode}</p>}
            </div>
            <div className="md:w-[24rem] md:shrink-0 [&>div]:items-stretch [&>div>div]:w-full">
              <GeoShareCard game={game} played={played} challengeToken={challengeToken} testId="geo-recap-share" buttonTestId="geo-recap-share-button" />
            </div>
          </header>

          {/* The map: the whole of it, with every round's pin, line and numbered flag. The tracker picks a round; the map frames it. */}
          <div className="[container-type:inline-size]">
            <div
              className="relative overflow-hidden rounded-2xl bg-[#14326b] shadow-[0_18px_44px_-12px_rgb(0_0_0/0.7)] ring-2 ring-[#5a4fb8]/70 [.light_&]:shadow-[0_18px_44px_-16px_rgb(70_50_170/0.45)] [.light_&]:ring-[#b9abff]"
              style={{ height: mapHeight }}
              role="region"
              aria-label={t("recap.mapLabel")}
              data-testid="geo-recap-map"
            >
              <GeoMap region={game.region} revealed={revealed} fill controls={false} fit={{ duration: 700, pad, whole: true }} focus={focus} />
              <div className="absolute right-3 top-3 z-10 max-md:hidden">
                <EndTracker cells={cells} total={isStreak ? fmt(streak) : fmt(total)} focus={focus} onFocus={setFocus} perRow={isStreak ? 10 : 5} />
              </div>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
            {/* The game, round by round: GeoGuessr's table. A column a round (a row on a phone), then the total. */}
            <section className={cn(PANEL, "overflow-hidden")} aria-labelledby="geo-recap-rounds">
              <h2 id="geo-recap-rounds" className={cn(LABEL, "border-b border-white/10 px-4 py-3 [.light_&]:border-[#e6dfff]")}>
                {t("recap.yourGame")}
              </h2>
              <ol className="divide-y divide-white/10 md:grid md:grid-cols-6 md:divide-x md:divide-y-0 [.light_&]:divide-[#e6dfff]">
                {played.map((p, i) => {
                  const tone = toneOf(i);
                  const on = focus === i;
                  const theirs = rival?.rounds[i];
                  const took = time(p.ms);
                  return (
                    <li key={i} className="min-w-0">
                      <button
                        type="button"
                        onClick={() => setFocus(on ? null : i)}
                        aria-pressed={on}
                        aria-label={`${t("recap.pick", { n: i + 1 })}: ${place(i)}`}
                        title={`${place(i)} · ${names.game(p.graded.answer.game)}`}
                        className={cn(
                          "grid h-full w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 px-4 py-3 text-left transition-colors hover:bg-white/[0.06] [.light_&]:hover:bg-[#f3efff]",
                          "md:flex md:flex-col md:items-start md:gap-1.5 md:px-3.5 md:py-4",
                          on && "bg-[#ffd23c]/10 shadow-[inset_0_-3px_0_#ffd23c] [.light_&]:bg-[#fff6d6] [.light_&]:shadow-[inset_0_-3px_0_#c08a00]",
                        )}
                        data-testid={`geo-recap-round-${i + 1}`}
                      >
                        <span className="row-span-2 flex items-center gap-1.5 md:row-span-1">
                          <RoundTag n={i + 1} tone={tone} />
                          <span className={cn(LABEL, "max-md:sr-only")}>{t("roundN", { n: i + 1 })}</span>
                          {tone === "best" && <Crown className="h-3.5 w-3.5 shrink-0 text-[#4cbb17]" aria-label={t("results.bestRound")} />}
                        </span>
                        {isStreak ? (
                          <span className={cn("col-start-3 row-start-1 font-display text-lg font-bold italic leading-none md:text-2xl", p.graded.hit ? "text-[#4cbb17]" : "text-[#ff5a5a]")}>
                            {p.graded.hit ? t("results.correct") : t("results.missed")}
                          </span>
                        ) : (
                          <span className={cn("col-start-3 row-start-1 whitespace-nowrap font-display text-lg font-bold italic leading-none tabular-nums md:text-2xl", GOLD)}>
                            {fmt(p.graded.score)}
                            <span className="ml-1 text-xs font-semibold not-italic opacity-80 md:text-sm">{t("recap.ptsUnit")}</span>
                          </span>
                        )}
                        {/* A phone's row: the place on one line, how far off and how long under it. A column: each on its own line, whole. */}
                        <span className="col-start-2 row-start-1 w-full text-sm font-semibold leading-tight max-md:truncate md:line-clamp-2">{place(i)}</span>
                        <span className={cn("col-start-2 row-start-2 w-full truncate text-xs leading-tight md:hidden", SOFT)}>
                          {away(i)}
                          {took && (
                            <>
                              <span aria-hidden> · </span>
                              {took}
                            </>
                          )}
                        </span>
                        <span className={cn("text-xs leading-snug max-md:hidden", SOFT)}>{away(i)}</span>
                        {took && <span className={cn("text-xs leading-snug tabular-nums max-md:hidden", SOFT)}>{took}</span>}
                        {theirs !== undefined && (
                          <span className="col-start-3 row-start-2 whitespace-nowrap text-right text-xs tabular-nums text-[#a99cff] md:text-left [.light_&]:text-[#5b47c7]">
                            {rival?.name}: {fmt(theirs)}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
                <li className="min-w-0">
                  <div
                    className="grid h-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 bg-[#ffd23c]/[0.07] px-4 py-3 md:flex md:flex-col md:items-start md:gap-1.5 md:px-3.5 md:py-4 [.light_&]:bg-[#fffaf0]"
                    data-testid="geo-recap-total"
                  >
                    <span className={LABEL}>{t("scoreTotal")}</span>
                    <span className={cn("whitespace-nowrap font-display text-lg font-bold italic leading-none tabular-nums md:text-2xl", GOLD)}>
                      {isStreak ? fmt(streak) : fmt(total)}
                      {!isStreak && <span className="ml-1 text-xs font-semibold not-italic opacity-80 md:text-sm">{t("recap.ptsUnit")}</span>}
                    </span>
                    {totalMs !== undefined && <span className={cn("col-span-2 text-xs md:col-span-1", SOFT)}>{time(totalMs)}</span>}
                  </div>
                </li>
              </ol>
            </section>

            {/* The score, and where to go from here. */}
            <aside className={cn(PANEL, "flex flex-col gap-4 p-5")}>
              <div>
                <p className={LABEL}>{isStreak ? t("end.yourStreak") : t("end.yourScore")}</p>
                <p className={cn("mt-2 font-display text-5xl font-bold italic leading-none tabular-nums", GOLD)} data-testid="geo-recap-score">
                  {isStreak ? fmt(streak) : fmt(total)}
                </p>
                <p className={cn("mt-1.5 text-sm", SOFT)}>{isStreak ? t("end.inARow") : t("end.ofPoints", { max: fmt(max) })}</p>
                {/* The score as a bar split into the rounds (the end screen's). */}
                {!isStreak && (
                  <div className="mt-3 flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden>
                    {scores.map((sc, i) => (
                      <span key={i} className="h-full flex-1 bg-white/10 [.light_&]:bg-[#e6dfff]">
                        <span className="block h-full bg-gradient-to-r from-[#ffb800] to-[#ffd23c]" style={{ width: `${(sc / GEO_MAX_ROUND_SCORE) * 100}%` }} />
                      </span>
                    ))}
                  </div>
                )}
                {best && <p className="mt-3 text-sm font-semibold text-[#4cbb17]">{t("end.newBest")}</p>}
              </div>
              <div className="mt-auto flex flex-col gap-2">
                <button
                  type="button"
                  onClick={onBack}
                  className="flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-b from-[#62d42a] to-[#3f9e12] px-4 font-display text-[15px] font-bold uppercase italic tracking-wide text-white shadow-[0_3px_10px_rgb(76_187_23/0.4),inset_0_-3px_0_rgb(0_0_0/0.2)] transition-[filter,transform] hover:brightness-110 active:scale-[0.98]"
                  data-testid="geo-recap-back"
                >
                  <Home className="h-4 w-4" aria-hidden />
                  {t("recap.back")}
                </button>
                {onAgain && (
                  <button
                    type="button"
                    onClick={onAgain}
                    className="flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-white/10 px-4 font-display text-[15px] font-bold uppercase italic tracking-wide ring-1 ring-white/20 transition-colors hover:bg-white/15 [.light_&]:bg-[#f3efff] [.light_&]:ring-[#d4c9ff] [.light_&]:hover:bg-[#e9e3ff]"
                    data-testid="geo-recap-again"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden />
                    {t("results.again")}
                  </button>
                )}
                {game.daily && (
                  <div className={cn("flex justify-center pt-1 text-sm", SOFT)}>
                    <NextDailyCountdown label={t("results.nextDaily")} />
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
