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
/** The in-game HUD's glass (the end screen's tracker): deep violet by night, white by day. */
const GLASS =
  "bg-[#1e1a3f]/90 ring-2 ring-[#5a4fb8]/60 backdrop-blur [.light_&]:bg-white/95 [.light_&]:ring-[#d4c9ff]";
const LIFT = "shadow-[0_14px_36px_-10px_rgb(0_0_0/0.6)] [.light_&]:shadow-[0_14px_36px_-16px_rgb(70_50_170/0.4)]";

/**
 * A finished game's results page, GeoGuessr's Daily Challenge page: NEXT on the end screen leads here.
 *  - The map, the page's hero: the whole of it with every round's pin, line and numbered flag, the game's name on it
 *    (top left) and the round tracker (top right), which picks a round for the map to frame.
 *  - The places themselves: a postcard a round with the screenshot that was played (already in the browser's cache),
 *    its points on it, and the place, its game, how far off and how long it took. Picking one frames it on the map.
 *  - The score's dock (the in-game result bar's echo): the score and its bar, sharing, Back and Play again.
 * Everything here is the game as played on this device: nothing is fetched.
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
  // Room for the name over the map's top (and on a wide screen the tracker beside it).
  const pad = phone ? { top: 64, bottom: 14 } : { top: 104, bottom: 28 };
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

  const pts = (n: number) => (
    <>
      {fmt(n)}
      <span className="ml-1 text-[0.55em] font-semibold not-italic opacity-80">{t("recap.ptsUnit")}</span>
    </>
  );
  const pick = (i: number) => setFocus((f) => (f === i ? null : i));

  return (
    <div data-testid="geo-recap">
      <section className={cn("relative mx-[calc(50%-50vw)] -mt-8 overflow-hidden bg-[#09081a] max-md:-mt-6 [.light_&]:bg-[#e3ddff]", INK)}>
        {/* The hub's sky, held still: stars by night, a pale lavender glow by day. */}
        <div className="pointer-events-none absolute inset-0 opacity-80 [background-image:url(/geo/hub-stars.svg)] [background-size:1200px_800px] [.light_&]:hidden" aria-hidden />
        <div
          className="pointer-events-none absolute inset-0 hidden bg-[radial-gradient(55%_45%_at_10%_0%,rgb(255_247_224/0.9)_0%,transparent_60%),radial-gradient(60%_50%_at_90%_100%,rgb(186_172_255/0.55)_0%,transparent_75%)] [.light_&]:block"
          aria-hidden
        />
        {/* A violet glow behind the map, as if it were lit from the screen. */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[38rem] bg-[radial-gradient(60%_55%_at_50%_35%,rgb(108_92_231/0.35),transparent_70%)] [.light_&]:bg-[radial-gradient(60%_55%_at_50%_35%,rgb(255_255_255/0.7),transparent_70%)]" aria-hidden />

        <div className="relative mx-auto flex max-w-6xl flex-col gap-4 px-4 pb-12 pt-5 md:gap-5 md:pt-8">
          {/* The map, the hero: the whole of it, the game's name on it, the tracker beside. */}
          <div className="[container-type:inline-size]">
            <div
              className={cn("relative overflow-hidden rounded-[1.75rem] bg-[#14326b] ring-2 ring-[#6c5ce7]/70 [.light_&]:ring-[#b9abff]", LIFT)}
              style={{ height: mapHeight }}
              role="region"
              aria-label={t("recap.mapLabel")}
              data-testid="geo-recap-map"
            >
              <GeoMap region={game.region} revealed={revealed} fill controls={false} fit={{ duration: 700, pad, whole: true }} focus={focus} />
              {/* A dusk along the top, so the name reads over the sea. */}
              <div className="pointer-events-none absolute inset-x-0 top-0 z-[5] h-32 bg-gradient-to-b from-[#0b0a22]/75 via-[#0b0a22]/30 to-transparent [.light_&]:from-[#e3ddff]/80 [.light_&]:via-[#e3ddff]/30" aria-hidden />
              <div className="pointer-events-none absolute left-4 top-3.5 z-10 md:left-6 md:top-5">
                <h1
                  className="font-display text-3xl font-bold uppercase italic leading-none tracking-tight [text-shadow:0_3px_0_rgb(18_15_36/0.85),0_8px_24px_rgb(0_0_0/0.5)] md:text-5xl [.light_&]:[text-shadow:0_2px_0_rgb(255_255_255/0.9)]"
                  data-testid="geo-recap-title"
                >
                  {title}
                </h1>
                {mode !== title && <p className="mt-1.5 text-xs font-semibold text-white/80 md:text-sm [.light_&]:text-[#1d1552]/75">{mode}</p>}
              </div>
              <div className="absolute right-3 top-3 z-10 max-md:hidden md:right-4 md:top-4">
                <EndTracker cells={cells} total={isStreak ? fmt(streak) : fmt(total)} focus={focus} onFocus={setFocus} perRow={isStreak ? 10 : 5} />
              </div>
            </div>
          </div>

          {/* The places, a postcard a round: the screenshot that was played, its points, and where it was. */}
          <section aria-labelledby="geo-recap-rounds" className="max-md:order-3">
            <h2 id="geo-recap-rounds" className="sr-only">
              {t("recap.yourGame")}
            </h2>
            <ol className="grid gap-2.5 md:grid-cols-5 md:gap-3">
              {played.map((p, i) => {
                const tone = toneOf(i);
                const on = focus === i;
                const theirs = rival?.rounds[i];
                const took = time(p.ms);
                return (
                  <li key={i} className="min-w-0">
                    <button
                      type="button"
                      onClick={() => pick(i)}
                      aria-pressed={on}
                      aria-label={`${t("recap.pick", { n: i + 1 })}: ${place(i)}`}
                      className={cn(
                        "group relative flex h-full w-full overflow-hidden rounded-2xl text-left transition-[box-shadow,transform] duration-200 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#ffd23c] md:flex-col md:hover:-translate-y-0.5 motion-reduce:transform-none",
                        GLASS,
                        on && "!ring-[3px] !ring-[#ffd23c] [.light_&]:!ring-[#c08a00]",
                        !on && tone === "best" && "!ring-[#4cbb17]/80",
                        !on && tone === "worst" && "!ring-[#ff5a5a]/60",
                      )}
                      data-testid={`geo-recap-round-${i + 1}`}
                    >
                      {/* The picture: a thumbnail on a phone's row, the card's top on a wide screen. */}
                      <span className="relative block aspect-video w-28 shrink-0 overflow-hidden bg-[#0f0d1f] sm:w-36 md:w-full">
                        {/* eslint-disable-next-line @next/next/no-img-element -- the round's own screenshot, already in the browser's cache */}
                        <img src={p.shot} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05] motion-reduce:transition-none" />
                        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" aria-hidden />
                        <span className="absolute left-2 top-2">
                          <RoundTag n={i + 1} tone={tone} />
                        </span>
                        {tone === "best" && (
                          <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#4cbb17] shadow-[0_2px_8px_rgb(0_0_0/0.4)]" title={t("results.bestRound")}>
                            <Crown className="h-3.5 w-3.5 text-white" aria-label={t("results.bestRound")} />
                          </span>
                        )}
                        {/* Its points, on the picture (a wide screen's card). */}
                        <span className="absolute bottom-1.5 left-2.5 font-display text-2xl font-bold italic leading-none text-white [text-shadow:0_2px_0_rgb(0_0_0/0.6)] max-md:hidden">
                          {isStreak ? (p.graded.hit ? t("results.correct") : t("results.missed")) : pts(p.graded.score)}
                        </span>
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-3 py-2.5 md:justify-start md:gap-1 md:px-3.5 md:pb-3.5 md:pt-3">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="min-w-0 text-sm font-semibold leading-tight max-md:truncate md:line-clamp-2">{place(i)}</span>
                          {/* A phone's row: its points at the right. */}
                          <span className={cn("shrink-0 font-display text-lg font-bold italic leading-none md:hidden", isStreak ? (p.graded.hit ? "text-[#4cbb17]" : "text-[#ff5a5a]") : GOLD)}>
                            {isStreak ? (p.graded.hit ? t("results.correct") : t("results.missed")) : pts(p.graded.score)}
                          </span>
                        </span>
                        <span className={cn("truncate text-xs leading-snug", SOFT)}>{names.game(p.graded.answer.game)}</span>
                        <span className={cn("text-xs leading-snug tabular-nums max-md:truncate", SOFT)}>
                          {away(i)}
                          {took && (
                            <>
                              <span aria-hidden className="opacity-60">
                                {"  ·  "}
                              </span>
                              {took}
                            </>
                          )}
                        </span>
                        {theirs !== undefined && (
                          <span className="text-xs tabular-nums text-[#a99cff] [.light_&]:text-[#5b47c7]">
                            {rival?.name}: {fmt(theirs)}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* The score's dock: the score and its bar, sharing, and where to go from here. */}
          <section className={cn("grid gap-4 rounded-[1.5rem] p-4 max-md:order-2 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_14rem] md:items-center md:gap-6 md:p-5", GLASS, LIFT)} aria-label={isStreak ? t("end.yourStreak") : t("end.yourScore")}>
            <div>
              <p className={cn("text-sm font-medium", SOFT)}>{isStreak ? t("end.yourStreak") : t("end.yourScore")}</p>
              <p className={cn("mt-1 font-display text-5xl font-bold italic leading-none tabular-nums md:text-6xl", GOLD)} data-testid="geo-recap-score">
                {isStreak ? fmt(streak) : fmt(total)}
              </p>
              <p className={cn("mt-1.5 text-sm", SOFT)}>
                {isStreak ? t("end.inARow") : t("end.ofPoints", { max: fmt(max) })}
                {totalMs !== undefined && (
                  <>
                    <span aria-hidden className="opacity-60">
                      {"  ·  "}
                    </span>
                    <span className="tabular-nums">{time(totalMs)}</span>
                  </>
                )}
              </p>
              {/* The score as a bar split into the rounds (the end screen's). */}
              {!isStreak && (
                <div className="mt-3 flex h-2.5 gap-1" aria-hidden>
                  {scores.map((sc, i) => (
                    <span key={i} className="h-full flex-1 overflow-hidden rounded-full bg-white/10 [.light_&]:bg-[#e6dfff]">
                      <span className="block h-full rounded-full bg-gradient-to-r from-[#ffb800] to-[#ffd23c]" style={{ width: `${(sc / GEO_MAX_ROUND_SCORE) * 100}%` }} />
                    </span>
                  ))}
                </div>
              )}
              {best && <p className="mt-3 text-sm font-semibold text-[#4cbb17]">{t("end.newBest")}</p>}
            </div>
            <div className="min-w-0 [&>div]:items-stretch [&>div>div]:w-full">
              <GeoShareCard game={game} played={played} challengeToken={challengeToken} testId="geo-recap-share" buttonTestId="geo-recap-share-button" />
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onBack}
                className="flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-b from-[#62d42a] to-[#3f9e12] px-4 font-display text-[15px] font-bold uppercase italic tracking-wide text-white shadow-[0_3px_10px_rgb(76_187_23/0.4),inset_0_-3px_0_rgb(0_0_0/0.2)] transition-[filter,transform] hover:brightness-110 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#ffd23c] active:scale-[0.98]"
                data-testid="geo-recap-back"
              >
                <Home className="h-4 w-4" aria-hidden />
                {t("recap.back")}
              </button>
              {onAgain && (
                <button
                  type="button"
                  onClick={onAgain}
                  className="flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-white/10 px-4 font-display text-[15px] font-bold uppercase italic tracking-wide ring-1 ring-white/20 transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#ffd23c] [.light_&]:bg-[#f3efff] [.light_&]:ring-[#d4c9ff] [.light_&]:hover:bg-[#e9e3ff]"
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
          </section>
        </div>
      </section>
    </div>
  );
}
