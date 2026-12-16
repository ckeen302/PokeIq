"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Minus, Plus, RotateCcw, Share2 } from "lucide-react";
import { useT } from "@/i18n/client";
import msgs from "@/messages/catch-rate";
import { blockedIn, GAMES, lowLevelBonus, STATUSES, SWSH_CAP, type BallId, type GameId, type Status } from "@/lib/catch-rate/formula";
import { DEFAULT_INPUTS, encodeInputs, MAX_LEVEL, type Inputs } from "@/lib/catch-rate/link";
import { rank, type Ranking } from "@/lib/catch-rate/rank";
import { boardArtUrl } from "@/lib/pokemon/art";
import { typeColor } from "@/lib/pokemon/type-colors";
import { cn } from "@/lib/utils";
import { Bag, type Within } from "./Bag";
import { HpBar } from "./HpBar";
import { nameOf, PokemonPicker, rateBand, type Names } from "./PokemonPicker";
import { SituationButton, SituationSheet, type DarkKind } from "./Situation";
import { pct } from "./format";

type T = ReturnType<typeof useT<typeof msgs.en>>;
/** A translator for keys built at run time (status and game ids). */
const dyn = (t: T) => t as unknown as (key: string, values?: Record<string, string | number>) => string;

const STATUS_COLOUR: Record<Exclude<Status, "none">, string> = { sleep: "#a3a5b8", freeze: "#6fd3f0", paralysis: "#f2cf35", poison: "#bf6ad6", burn: "#f6824a" };

export interface CatchRateAppProps extends Names {
  initial: Inputs | null;
  ballNames: Record<BallId, string>;
}

export default function CatchRateApp({ initial, ballNames, names, alt }: CatchRateAppProps) {
  const t = useT(msgs);
  const locale = t.locale;
  const [inputs, setInputs] = useState<Inputs>(initial ?? DEFAULT_INPUTS);
  const [touched, setTouched] = useState(false);
  const [n, setN] = useState<Within>(5);
  const [kind, setKind] = useState<DarkKind>("night");
  const [sheet, setSheet] = useState(false);
  const [note, setNote] = useState("");
  const local = useMemo(() => ({ names, alt }), [names, alt]);
  const r = useMemo(() => rank(inputs), [inputs]);
  const sheetButton = useRef<HTMLDivElement>(null);

  const set = useCallback((patch: Partial<Inputs>) => {
    setInputs((i) => ({ ...i, ...patch }));
    setTouched(true);
  }, []);

  // The address keeps the inputs (once they're changed), so a reload or a copied link opens the same encounter.
  useEffect(() => {
    if (!touched) return;
    const h = setTimeout(() => window.history.replaceState(window.history.state, "", `${window.location.pathname}?${encodeInputs(inputs)}`), 250);
    return () => clearTimeout(h);
  }, [inputs, touched]);

  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}?${encodeInputs(inputs)}`;
    if (window.matchMedia("(pointer: coarse)").matches && navigator.share) {
      try {
        await navigator.share({ title: `${nameOf(r.species, local)}: ${pct(r.best.chance, locale)}`, url });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setNote(t("share.copied"));
    } catch {
      setNote(t("share.failed"));
    }
    setTimeout(() => setNote(""), 2400);
  };
  const reset = () => {
    setInputs(DEFAULT_INPUTS);
    setTouched(false);
    window.history.replaceState(window.history.state, "", window.location.pathname);
  };
  const closeSheet = useCallback(() => {
    setSheet(false);
    sheetButton.current?.querySelector<HTMLButtonElement>("[data-testid=cr-situation-open]")?.focus({ preventScroll: true });
  }, []);

  // The screen reader hears the best ball once the inputs settle, not on every step of a drag.
  const liveText = t("results.live", { ball: ballNames[r.best.ball], pct: pct(r.best.chance, locale) });
  const [live, setLive] = useState(liveText);
  useEffect(() => {
    const h = setTimeout(() => setLive(liveText), 700);
    return () => clearTimeout(h);
  }, [liveText]);

  const species = r.species;
  const newer = species.gen > r.game.gen ? species.gen : null;
  const blocked = blockedIn(r.game, r.target, inputs);
  const touchedAny = touched || !!initial;

  return (
    <div className="mt-6 max-sm:mt-5" data-testid="catch-rate-app">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] xl:gap-6">
        <section className="min-w-0 rounded-lg border border-foreground/[0.08] bg-card p-4 sm:p-5 lg:sticky lg:top-[72px]" aria-label={t("pokemon.label")} data-testid="cr-hud">
          <Fields r={r} inputs={inputs} set={set} names={local} newer={newer} t={t} />
          {blocked && (
            <p className="mt-3 rounded-md bg-destructive/10 px-3 py-2 text-[13px] font-medium text-destructive" role="status" data-testid="cr-blocked">
              {t("trainer.blocked", { badges: inputs.badges, max: SWSH_CAP[inputs.badges] })}
            </p>
          )}
          <div className="mt-4 flex gap-2 border-t border-foreground/[0.07] pt-4" ref={sheetButton}>
            <SituationButton r={r} inputs={inputs} set={set} kind={kind} setKind={setKind} open={sheet} onOpen={() => setSheet((o) => !o)} />
            <button
              type="button"
              onClick={share}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-foreground/[0.1] text-foreground/80 transition-colors hover:border-foreground/[0.22] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={note || t("share.button")}
              title={note || t("share.button")}
              data-testid="cr-share"
            >
              {note ? <Check className="h-[18px] w-[18px] text-[hsl(var(--success))]" aria-hidden /> : <Share2 className="h-[18px] w-[18px]" aria-hidden />}
            </button>
            {touchedAny && (
              <button
                type="button"
                onClick={reset}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-foreground/[0.1] text-muted-foreground transition-colors hover:border-foreground/[0.22] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={t("share.reset")}
                title={t("share.reset")}
                data-testid="cr-reset"
              >
                <RotateCcw className="h-[18px] w-[18px]" aria-hidden />
              </button>
            )}
          </div>
          <p className="sr-only" role="status">
            {note}
          </p>
        </section>
        <div className="min-w-0 scroll-mt-20" data-testid="cr-results">
          <Bag r={r} inputs={inputs} ballNames={ballNames} n={n} setN={setN} />
        </div>
      </div>
      <SituationSheet r={r} inputs={inputs} set={set} kind={kind} setKind={setKind} open={sheet} onClose={closeSheet} />
      <p className="sr-only" aria-live="polite" data-testid="cr-live">
        {live}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The inputs: the wild Pokémon, the game, its level, its HP and its status

const LABEL = "text-[12px] font-bold uppercase tracking-[0.12em] text-muted-foreground";

function Fields({ r, inputs, set, names, newer, t }: { r: Ranking; inputs: Inputs; set(p: Partial<Inputs>): void; names: Names; newer: number | null; t: T }) {
  const td = dyn(t);
  const low = lowLevelBonus(inputs.level, r.game.gen);
  const hpOf = (f: number) => Math.max(1, Math.round(f * r.target.maxHp));
  const toPermille = (hp: number) => Math.max(1, Math.min(1000, Math.round((hp / r.target.maxHp) * 1000)));
  const presets: [string, number, string][] = [
    [t("hp.full"), r.target.maxHp, "full"],
    [t("hp.half"), hpOf(0.5), "half"],
    [t("hp.red"), hpOf(0.15), "red"],
    [t("hp.one"), 1, "one"],
  ];
  const types = r.species.types;
  const band = rateBand(r.target.rate);
  const clampLv = (v: number) => Math.min(MAX_LEVEL, Math.max(1, v));
  const lvBtn = "flex h-10 w-10 items-center justify-center rounded-md bg-foreground/[0.07] transition-colors hover:bg-foreground/[0.13] active:scale-95 disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  const st = inputs.status;
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={boardArtUrl(r.species.id)} alt="" width={64} height={64} className="h-16 w-16 shrink-0 object-contain" />
        <div className="min-w-0 flex-1">
          <PokemonPicker species={r.species} names={names} onPick={(id) => set({ id })} />
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            {types.map((ty) => (
              <span key={ty} className="rounded-full px-2 py-[3px] text-[10px] font-bold uppercase leading-none tracking-wide text-white [text-shadow:0_1px_1px_rgb(0_0_0/0.35)]" style={{ background: typeColor(ty) }}>
                {t(`typeNames.${ty}` as "typeNames.normal")}
              </span>
            ))}
            <span className="text-[12px] text-muted-foreground">
              {t("pokemon.catchRate")}{" "}
              <b className="font-display text-[13px] tabular-nums text-foreground" data-testid="cr-species-rate">
                {r.target.rate}
              </b>
              <span className={cn("ml-1 font-semibold", band === "easy" ? "text-[hsl(var(--success))]" : band === "medium" ? "text-[hsl(var(--warning))]" : "text-destructive")}>· {t(`pokemon.${band}`)}</span>
            </span>
          </div>
        </div>
      </div>
      {newer && (
        <p className="rounded-md bg-[hsl(var(--warning)/0.12)] px-3 py-2 text-[12.5px] font-medium text-[hsl(var(--warning))]" data-testid="cr-newer">
          {t("pokemon.newer", { gen: newer })}
        </p>
      )}
      <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <label className="block min-w-0">
          <span className={LABEL} id="cr-game">
            {t("game.label")}
          </span>
          <span className="relative mt-1.5 block">
            <select
              value={inputs.game}
              onChange={(e) => set({ game: e.target.value as GameId })}
              className="h-10 w-full appearance-none truncate rounded-md border border-foreground/[0.12] bg-background pl-3 pr-9 text-[14px] font-semibold outline-none transition-colors hover:border-foreground/[0.25] focus-visible:ring-2 focus-visible:ring-ring"
              data-testid="cr-games"
            >
              {GAMES.map((x) => (
                <option key={x.id} value={x.id}>
                  {td(`game.full.${x.id}`)} · {t("game.gen", { n: x.gen })}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          </span>
        </label>
        <div role="group" aria-label={t("level.label")}>
          <span className={LABEL}>Lv</span>
          <div className="mt-1.5 flex items-center gap-1">
            <button type="button" className={lvBtn} onClick={() => set({ level: clampLv(inputs.level - 1) })} disabled={inputs.level <= 1} aria-label={t("level.down")} data-testid="cr-level-down">
              <Minus className="h-4 w-4" aria-hidden />
            </button>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_LEVEL}
              value={inputs.level}
              aria-label={t("level.label")}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v) && e.target.value !== "") set({ level: clampLv(Math.round(v)) });
              }}
              className="h-10 w-12 rounded-md bg-transparent text-center font-display text-[20px] font-bold tabular-nums outline-none [appearance:textfield] focus:bg-foreground/[0.07] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              data-testid="cr-level"
            />
            <button type="button" className={lvBtn} onClick={() => set({ level: clampLv(inputs.level + 1) })} disabled={inputs.level >= MAX_LEVEL} aria-label={t("level.up")} data-testid="cr-level-up">
              <Plus className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      </div>
      {low > 1 && <p className="!mt-2 text-[12px] font-semibold text-[hsl(var(--success))]">{t("level.lowBonus", { n: new Intl.NumberFormat(t.locale, { maximumFractionDigits: 1 }).format(low) })}</p>}
      <div>
        <div className="flex items-baseline justify-between">
          <span className={LABEL}>{t("hp.label")}</span>
          <span className="font-display text-[16px] font-bold tabular-nums" data-testid="cr-hp-value">
            {t("hp.value", { hp: r.target.hp, max: r.target.maxHp })}
          </span>
        </div>
        <div className="mt-2">
          <HpBar hp={r.target.hp} max={r.target.maxHp} onChange={(hp) => set({ hp: toPermille(hp) })} locale={t.locale} />
        </div>
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {presets.map(([label, hp, key]) => (
            <button
              key={key}
              type="button"
              aria-pressed={r.target.hp === hp}
              aria-label={key === "one" ? `${label}: ${t("hp.oneHint")}` : undefined}
              onClick={() => set({ hp: toPermille(hp) })}
              className={cn("h-9 rounded-md text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", r.target.hp === hp ? "bg-primary text-primary-foreground" : "bg-foreground/[0.06] text-foreground/75 hover:bg-foreground/[0.12]")}
              data-testid={`cr-hp-${key}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div role="group" aria-label={t("status.label")}>
        <span className={LABEL}>{t("status.label")}</span>
        <div className="mt-2 grid grid-cols-6 gap-1.5">
          {STATUSES.map((s) => {
            const on = st === s;
            return (
              <button
                key={s}
                type="button"
                aria-pressed={on}
                aria-label={td(`status.names.${s}`)}
                title={td(`status.names.${s}`)}
                onClick={() => set({ status: s })}
                className={cn(
                  "h-9 min-w-0 rounded-md text-[12.5px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  on ? (s === "none" ? "bg-primary text-primary-foreground" : "text-black/85") : "bg-foreground/[0.06] text-foreground/65 hover:bg-foreground/[0.12] hover:text-foreground"
                )}
                style={on && s !== "none" ? { background: STATUS_COLOUR[s] } : undefined}
                data-testid={`cr-status-${s}`}
              >
                {s === "none" ? td("status.names.none") : td(`status.abbr.${s}`)}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
