"use client";

import { Zap } from "lucide-react";
import { useT } from "@/i18n/client";
import msgs from "@/messages/catch-rate";
import type { BallId } from "@/lib/catch-rate/formula";
import type { Inputs } from "@/lib/catch-rate/link";
import type { BallResult, Ranking } from "@/lib/catch-rate/rank";
import { cn } from "@/lib/utils";
import { BallArt } from "./BallArt";
import { pct, throws } from "./format";

type T = ReturnType<typeof useT<typeof msgs.en>>;
/** A translator for keys built at run time (ball ids). */
const dyn = (t: T) => t as unknown as (key: string, values?: Record<string, string | number>) => string;

export const WITHIN = [1, 3, 5, 10] as const;
export type Within = (typeof WITHIN)[number];

/** Why a ball is strong or weak here, in a few words. */
export function why(b: BallResult, r: Ranking, t: T, i: Pick<Inputs, "turn" | "yourLevel">): string {
  const fx = b.first.fx;
  const g = r.game.gen;
  const td = dyn(t);
  if (r.target.ultraBeast && g >= 7 && b.ball !== "beast" && b.ball !== "master") return t("why.ub");
  switch (b.ball) {
    case "poke":
      return "";
    case "great":
    case "ultra":
      return td(`why.${b.ball}`);
    case "timer":
      return fx.active ? t("why.timerOn", { n: i.turn }) : t("why.timerOff");
    case "nest":
      return fx.active ? t("why.nestOn", { n: r.target.level }) : t("why.nestOff");
    case "level":
      return fx.active ? t("why.levelOn", { you: i.yourLevel, wild: r.target.level }) : t("why.levelOff");
    case "fast":
      return fx.active ? t("why.fastOn", { n: r.target.baseSpeed }) : t("why.fastOff");
    case "heavy": {
      const kg = new Intl.NumberFormat(t.locale, { maximumFractionDigits: 1 }).format(r.target.weight / 10);
      return t("why.heavy", { kg, delta: fx.add > 0 ? `+${fx.add}` : fx.add < 0 ? `−${-fx.add}` : "±0" });
    }
    case "beast":
      return r.target.ultraBeast ? t("why.beastOn") : t("why.beastOff");
    case "lure":
      return g === 9 ? (fx.active ? t("why.lureOnSv") : t("why.lureOffSv")) : fx.active ? t("why.lureOn") : t("why.lureOff");
    default:
      return td(`why.${b.ball}${fx.active ? "On" : "Off"}`);
  }
}

/** The multiplier tag: ×3.5 in green when it helps, grey at ×1, red when it hurts; Heavy Ball shows its +/−. */
function MulTag({ b, locale }: { b: BallResult; locale: string }) {
  const fx = b.first.fx;
  if (fx.sure) return null;
  const f = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const text = fx.add ? (fx.add > 0 ? `+${fx.add}` : `−${-fx.add}`) : `×${f.format(fx.mul)}`;
  const good = fx.add > 0 || fx.mul > 1,
    bad = fx.add < 0 || fx.mul < 1;
  return (
    <span className={cn("shrink-0 rounded-md px-1.5 py-px text-[11.5px] font-bold tabular-nums", good ? "bg-[hsl(var(--success)/0.14)] text-[hsl(var(--success))]" : bad ? "bg-destructive/15 text-destructive" : "bg-foreground/[0.06] text-muted-foreground")}>
      {text}
    </span>
  );
}

/** A chance's colour: red for long odds, amber in the middle, green when it's likely. */
export const barColour = (p: number) => (p >= 0.6 ? "hsl(154 68% 46%)" : p >= 0.25 ? "hsl(42 98% 55%)" : "hsl(354 82% 60%)");

function Bar({ p, top }: { p: number; top: number }) {
  return (
    <span className="mt-1.5 block h-[5px] overflow-hidden rounded-full bg-foreground/[0.08]" aria-hidden>
      <span
        className="block h-full rounded-full transition-[width,background-color] duration-300 ease-out motion-reduce:transition-none"
        style={{ width: `${Math.max(p > 0 ? 2 : 0, (p / Math.max(top, 1e-9)) * 100 * Math.min(1, top))}%`, background: barColour(p) }}
      />
    </span>
  );
}

/**
 * The results: the best ball for this encounter with its chance per throw, the throws it takes on average and for a
 * 90% chance, then every other ball in the game, best first, each with its multiplier, why, and its chance per throw
 * and within the chosen number of throws.
 */
export function Bag({ r, inputs, ballNames, n, setN }: { r: Ranking; inputs: Inputs; ballNames: Record<BallId, string>; n: Within; setN(n: Within): void }) {
  const t = useT(msgs);
  const locale = t.locale;
  const top = Math.max(r.best.chance, 0.0001);
  const best = r.best;
  const ninety = best.throwsFor(0.9);
  const same = r.budget?.ball === best.ball;
  const bestWhy = why(best, r, t, inputs);
  const stat = "rounded-md bg-foreground/[0.05] px-3 py-2";
  return (
    <section className="rounded-lg border border-foreground/[0.08] bg-card" aria-labelledby="cr-best" data-testid="cr-bag">
      <div className="p-4 sm:p-5" data-testid="cr-hero">
        <p id="cr-best" className="text-[12px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
          {t("results.best")}
        </p>
        <div className="mt-3 flex items-center gap-4">
          <BallArt id={best.ball} size={56} className="shrink-0 max-sm:hidden" />
          <BallArt id={best.ball} size={44} className="shrink-0 sm:hidden" />
          <div className="min-w-0 flex-1">
            <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="min-w-0 font-display text-[22px] font-bold leading-tight tracking-tight max-sm:text-[19px]" data-testid="cr-best-name" data-ball={best.ball}>
                {ballNames[best.ball]}
              </span>
              <MulTag b={best} locale={locale} />
            </p>
            {bestWhy && <p className="mt-0.5 truncate text-[13px] text-muted-foreground">{bestWhy}</p>}
          </div>
          <p className="shrink-0 text-right">
            <span className="block font-display text-[38px] font-bold leading-none tracking-tight tabular-nums sm:text-[52px]" style={{ color: barColour(best.chance) }} data-testid="cr-best-chance" data-chance={best.chance}>
              {pct(best.chance, locale)}
            </span>
            <span className="mt-1 block text-[12.5px] text-muted-foreground">{t("results.perThrow")}</span>
          </p>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <p className={stat}>
            <span className="block text-[11px] leading-tight text-muted-foreground">{t("results.avg")}</span>
            <span className="mt-0.5 block font-display text-[17px] font-bold tabular-nums" data-testid="cr-best-avg">
              {best.chance >= 1 ? t("results.sure") : Number.isFinite(best.expected) ? t("results.avgValue", { n: throws(best.expected, locale) }) : t("results.never")}
            </span>
          </p>
          <p className={stat}>
            <span className="block text-[11px] leading-tight text-muted-foreground">{t("results.toNinety")}</span>
            <span className="mt-0.5 block font-display text-[17px] font-bold tabular-nums" data-testid="cr-best-90">
              {Number.isFinite(ninety) ? t("results.throwsN", { n: ninety }) : t("results.never")}
            </span>
          </p>
          <p className={stat}>
            <span className="block text-[11px] leading-tight text-muted-foreground">{t("results.withinCol", { n })}</span>
            <span className="mt-0.5 block font-display text-[17px] font-bold tabular-nums">{pct(best.within(n), locale)}</span>
          </p>
        </div>
        {best.first.crit > 0 && best.chance < 1 && (
          <p className="mt-3 flex items-center gap-2 text-[12.5px] text-muted-foreground" data-testid="cr-crit" data-crit={best.first.crit}>
            <Zap className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--warning))]" aria-hidden />
            {t("results.crit", { pct: pct(best.first.crit, locale) })}
          </p>
        )}
        {r.budget && !same && (
          <p className="mt-3 flex items-center gap-3 rounded-md bg-foreground/[0.05] px-3 py-2" data-testid="cr-budget" data-ball={r.budget.ball}>
            <BallArt id={r.budget.ball} size={26} />
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-[hsl(var(--success))]">{t("results.budget")}</span>
              <span className="block truncate text-[12.5px] text-muted-foreground">{t("results.budgetHint")}</span>
            </span>
            <span className="text-right">
              <span className="block text-[13px] font-semibold">{ballNames[r.budget.ball]}</span>
              <span className="block font-display text-[15px] font-bold tabular-nums">{pct(r.budget.chance, locale)}</span>
            </span>
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-foreground/[0.07] px-4 py-3 sm:px-5">
        <h2 id="cr-ranked" className="font-display text-[17px] font-bold uppercase tracking-tight">
          {t("results.title")}
        </h2>
        <div className="flex items-center gap-2">
          <span className="text-[12px] text-muted-foreground" id="cr-within-label">
            {t("results.within")}
          </span>
          <div role="radiogroup" aria-labelledby="cr-within-label" className="inline-flex rounded-md bg-foreground/[0.06] p-1">
            {WITHIN.map((w) => (
              <button
                key={w}
                type="button"
                role="radio"
                aria-checked={n === w}
                onClick={() => setN(w)}
                className={cn("h-8 min-w-[34px] rounded-md px-2 text-[13px] font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", n === w ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
                data-testid={`cr-within-${w}`}
              >
                {w}
              </button>
            ))}
          </div>
        </div>
      </div>
      <ol className="divide-y divide-foreground/[0.06] border-t border-foreground/[0.07]" data-testid="cr-list">
        {r.balls.map((b, i) => {
          // The best ball is the card above; the list carries on from second place.
          if (i === 0) return null;
          const within = b.within(n);
          const reason = why(b, r, t, inputs);
          return (
            <li key={b.ball} className="grid grid-cols-[18px_36px_minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-2.5 sm:px-5" data-testid="cr-row" data-ball={b.ball} data-chance={b.chance} aria-label={t("results.rowLabel", { ball: ballNames[b.ball], pct: pct(b.chance, locale), within: pct(within, locale), n })}>
              <span className="text-center text-[12.5px] font-semibold tabular-nums text-muted-foreground">{i + 1}</span>
              <BallArt id={b.ball} size={34} />
              <span className="min-w-0">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="truncate text-[14.5px] font-semibold">{ballNames[b.ball]}</span>
                  <MulTag b={b} locale={locale} />
                  {b.ball === r.budget?.ball && !same && <span className="shrink-0 rounded-md bg-[hsl(var(--success)/0.14)] px-1.5 py-px text-[11px] font-bold uppercase tracking-wide text-[hsl(var(--success))] max-[400px]:hidden">{t("results.budget")}</span>}
                </span>
                {reason && <span className="mt-0.5 block truncate text-[12.5px] text-muted-foreground">{reason}</span>}
                <Bar p={b.chance} top={top} />
              </span>
              <span className="text-right">
                <span className="block font-display text-[20px] font-bold leading-none tabular-nums">{pct(b.chance, locale)}</span>
                <span className="mt-1 block whitespace-nowrap text-[11px] leading-tight tabular-nums text-muted-foreground">
                  {t("results.withinCol", { n })} · {pct(within, locale)}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
      <div className="space-y-2 border-t border-foreground/[0.07] px-4 py-3.5 text-[13px] text-muted-foreground sm:px-5">
        {r.master && (
          <p className="flex items-center gap-3" data-testid="cr-master">
            <BallArt id="master" size={28} />
            <span className="min-w-0 flex-1 leading-snug">{t("results.master")}</span>
            <span className="font-display text-[16px] font-bold tabular-nums text-foreground">{pct(r.master.chance, locale)}</span>
          </p>
        )}
        <p className="flex items-center gap-3">
          <span className="flex shrink-0 -space-x-2" aria-hidden>
            {(["premier", "luxury", "heal"] as const).map((b) => (
              <BallArt key={b} id={b} size={22} />
            ))}
          </span>
          {t("results.plain")}
        </p>
      </div>
    </section>
  );
}
