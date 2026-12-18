"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "@/components/ui/Link";
import { useRouter } from "@/i18n/navigation";
import dynamic from "next/dynamic";
import { Bot, ChevronDown, Clapperboard, Link2, Loader2, Shuffle, Swords, X, type LucideIcon } from "lucide-react";
import { GUEST_TRAINER, PAST_GENS, PLAY_FORMAT_INFO, type PlayFormatId, type StandardFormatId } from "@/lib/battle/play";
import { BATTLE_FORMATS } from "@/lib/battle/formats";
import { saveBattleSeat } from "@/lib/battle/seat";
import { ensureBattleId } from "@/lib/battle/replay-client";
import { isLadderFormat } from "@/lib/battle/ladder";
import { useLadderStanding } from "@/lib/battle/ladder-client";
import { DEFAULT_CUSTOM_RULES, builderFormatFor, lastCustomRules, type CustomRules } from "@/lib/battle/custom-rules";
import { NAME_REJECTED, isCleanName } from "@/lib/name-filter";
import { useProgress } from "@/lib/progress";
import { useAccount } from "@/lib/account";
import { unlockAudio } from "@/lib/sound";
import type { LiveCounts } from "@/lib/community";
import { glickoBadge } from "./GlickoBadge";
import battleGlicko from "@/messages/battle-glicko";
import { Button } from "@/components/ui/button";
import { clock } from "@/components/duel/clock";
import { useMatchmaking } from "@/components/duel/use-matchmaking";
import { cn } from "@/lib/utils";
import { startBattle } from "./start-battle";
import type { TeamSource } from "./TeamPick";
import { RulesVerdictNote, useRulesCheck } from "./RulesCheck";
import { useT } from "@/i18n/client";
import { localUrl } from "@/i18n/paths";
import { formatNumber } from "@/i18n/format";
import type { Translator } from "@/i18n/catalog";
import home from "@/messages/battle-home";
import formats from "@/messages/battle-formats";
import { formatBlurb, formatName, formatShort, playFormatLabel, type FormatsT } from "@/lib/battle/format-labels";

type T = Translator<typeof home.en>;

// A random battle (the default) needs neither: the team picker (with its editor) and Showdown's format catalogue load when a format asks for them.
const TeamPick = dynamic(() => import("./TeamPick").then((m) => m.TeamPick), { loading: () => <div className="h-24" aria-hidden /> });
const CustomRulesEditor = dynamic(() => import("./CustomRulesEditor").then((m) => m.CustomRulesEditor), { loading: () => <div className="h-24" aria-hidden /> });

/**
 * The battle home, after Pokémon Showdown's: pick a format and a team, then
 * one big Battle! button finds an opponent (casual or ranked). Custom rules
 * go by invite, as on Showdown. Around it: the live counters and the other
 * ways in.
 */

type ItemKey = keyof typeof home.en.items;
type NoteKey = keyof typeof home.en.notes;
/** An item's label is items.<id> (and its note notes.<id>); a link's, items.<label>. */
type Pick = { id: PlayFormatId & ItemKey; note?: boolean } | { href: string; label: ItemKey & NoteKey; note: true };

/** Formats grouped as on Showdown's format menu. */
const GROUPS: { title: keyof typeof home.en.groups; items: Pick[] }[] = [
  {
    title: "random",
    items: [{ id: "gen9randombattle" }, { id: "gen9randomdoublesbattle" }, { id: "factory", note: true }],
  },
  {
    title: "singles",
    items: [{ id: "gen9ou" }, { id: "gen9uu" }, { id: "gen9ubers" }, { href: "/battle/tower", label: "tower", note: true }],
  },
  { title: "doubles", items: [{ id: "gen9doublesou" }] },
  {
    title: "group",
    items: [{ id: "gen9triples" }, { id: "gen9freeforallrandombattle", note: true }, { id: "gen9multirandombattle", note: true }],
  },
  { title: "custom", items: [{ id: "custom", note: true }] },
];

/**
 * How long a search runs before the box offers the other ways in (the
 * computer, a friend link). On a quiet day the queue is often empty, and a
 * search that only spins looks broken. The search keeps going meanwhile, so a
 * real opponent can still turn up.
 */
export const QUEUE_FALLBACK_MS = 20_000;

function FormatMenu({ value, rules, onChange, disabled, t, tf }: { value: PlayFormatId; rules: CustomRules; onChange: (f: PlayFormatId) => void; disabled?: boolean; t: T; tf: FormatsT }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const choose = (f: PlayFormatId) => {
    onChange(f);
    setOpen(false);
  };
  const item = (active: boolean) =>
    cn("flex w-full items-baseline justify-between gap-2 whitespace-nowrap rounded px-2 py-1.5 text-left text-sm hover:bg-accent", active && "bg-primary/15 font-semibold text-foreground");
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(!open)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex h-12 w-full items-center justify-between gap-3 rounded-md border-2 border-screen/40 bg-background px-4 text-left transition-colors hover:border-screen disabled:opacity-60"
        data-testid="format-picker"
      >
        <span className="truncate font-display text-lg font-bold">{playFormatLabel(tf, value, rules)}</span>
        <ChevronDown className={cn("h-5 w-5 shrink-0 text-screen transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div role="listbox" aria-label={t("menuLabel")} className="absolute left-0 top-[calc(100%+6px)] z-40 grid max-h-[70vh] w-[min(600px,calc(100vw-2rem))] grid-cols-[1fr_1.2fr] gap-x-4 overflow-y-auto rounded-lg border bg-card p-3 shadow-2xl" data-testid="format-menu">
          <div className="space-y-3">
            {GROUPS.map((g) => (
              <div key={g.title}>
                <p className="hud-label mb-1 text-screen">{t(`groups.${g.title}`)}</p>
                {g.items.map((it) =>
                  "href" in it ? (
                    <Link key={it.label} href={it.href} className={item(false)}>
                      {t(`items.${it.label}`)} <span className="text-[11px] text-muted-foreground">{t(`notes.${it.label}`)} ↗</span>
                    </Link>
                  ) : (
                    <button key={it.id} type="button" role="option" aria-selected={value === it.id} className={item(value === it.id)} onClick={() => choose(it.id)}>
                      {t(`items.${it.id}`)} {it.note && <span className="text-[11px] text-muted-foreground">{t(`notes.${it.id as NoteKey}`)}</span>}
                    </button>
                  )
                )}
              </div>
            ))}
          </div>
          <div>
            <p className="hud-label mb-1 text-screen">{t("pastGens")}</p>
            <div className="grid grid-cols-[auto_1fr_1fr_1fr] items-center gap-x-1 gap-y-0.5 text-sm">
              {PAST_GENS.map((g) => (
                <div key={g} className="contents">
                  <span className="pr-1 font-pixel text-[10px] text-muted-foreground">G{g}</span>
                  {(["randombattle", "ou", "uu"] as const).map((tier) => {
                    const id = `gen${g}${tier}` as StandardFormatId;
                    return (
                      <button key={id} type="button" role="option" aria-selected={value === id} aria-label={formatName(tf, id)} className={cn(item(value === id), "justify-center")} onClick={() => choose(id)}>
                        {tier === "randombattle" ? t("pastRandom") : tier.toUpperCase()}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Live counters (CDN-cached for 30 s: polling them costs the server next to nothing). */
function useLiveCounts(): LiveCounts | null {
  const [counts, setCounts] = useState<LiveCounts | null>(null);
  useEffect(() => {
    let gone = false;
    const load = () => {
      if (document.visibilityState !== "visible") return;
      fetch("/api/live")
        .then((r) => (r.ok ? r.json() : null))
        .then((c: LiveCounts | null) => !gone && c && setCounts(c))
        .catch(() => undefined);
    };
    load();
    const id = window.setInterval(load, 60_000);
    return () => {
      gone = true;
      window.clearInterval(id);
    };
  }, []);
  return counts;
}

/** Who the battle is against: said outright, so the button never has to be guessed at. */
type Opponent = "live" | "cpu" | "friend";
const OPPONENTS: { id: Opponent; icon: LucideIcon }[] = [
  { id: "live", icon: Swords },
  { id: "cpu", icon: Bot },
  { id: "friend", icon: Link2 },
];

/**
 * `tools`: the tools and Frontier column (the page's own, drawn on the server). `chat`: the lobby. On a wide screen the
 * three stand side by side at the battle box's height; narrower, they stack.
 */
export function BattleHome({ tools, chat }: { tools?: React.ReactNode; chat?: React.ReactNode }) {
  const t = useT(home);
  const tf = useT(formats);
  const tg = useT(battleGlicko);
  const router = useRouter();
  const progress = useProgress();
  const account = useAccount();
  const id = useId();
  const counts = useLiveCounts();
  const [format, setFormat] = useState<PlayFormatId>("gen9randombattle");
  const [rules, setRules] = useState<CustomRules>(DEFAULT_CUSTOM_RULES);
  const [team, setTeam] = useState("");
  const [name, setName] = useState("");
  const [editName, setEditName] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [ranked, setRanked] = useState(false);
  /** The opponent picked by hand; until then it follows the name (below). */
  const [picked, setPicked] = useState<Opponent | null>(null);
  const [busy, setBusy] = useState<"cpu" | "invite" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setRules(lastCustomRules()), []);
  // "/battle?format=gen9ou" (a chat room's Battle! link) opens on that format.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("format");
    if (wanted && wanted in PLAY_FORMAT_INFO && wanted !== "tower") setFormat(wanted as PlayFormatId);
  }, []);
  useEffect(() => {
    if (!name && (account.user?.username || progress?.name)) setName(account.user?.username ?? progress?.name ?? "");
  }, [account.user?.username, progress?.name, name]);

  const custom = format === "custom";
  const info = PLAY_FORMAT_INFO[format];
  // A random Showdown format (custom rules, "Showdown format") deals the teams itself.
  const needsTeam = !info.random && !(custom && rules.baseRandom);
  const ladderable = isLadderFormat(format);
  const ladder = useLadderStanding(ladderable ? (format as StandardFormatId) : null);
  /** Ranked needs an account, as on Showdown (a guest can still battle casually). */
  const needsAccount = account.status === "ready" && !account.user;
  const rankedOn = ranked && ladderable && ladder.status !== "off" && !needsAccount;
  const settings = useMemo(() => ({ format, ranked: rankedOn }), [format, rankedOn]);
  const finder = useMatchmaking(custom ? undefined : settings, { endpoint: "/api/battle/match", save: saveBattleSeat });
  const searching = finder.searching;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!searching) return;
    const t = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(t);
  }, [searching]);
  const verdict = useRulesCheck(custom ? rules : null, custom ? team : "");
  const rulesBroken = verdict?.state === "bad" && verdict.errors.length > 0;

  // Team formats outside the team builder's own (past generations) save no teams; quick teams still work.
  const teamSource = useMemo<TeamSource | undefined>(() => {
    if (custom) return { name: playFormatLabel(tf, "custom", rules), short: t("shortGen", { gen: rules.gen }), saved: builderFormatFor(rules.gen), quick: { rules }, quickNote: t("quickNoteCustom", { gen: rules.gen }) };
    if (needsTeam && !(format in BATTLE_FORMATS)) return { name: formatName(tf, format), short: formatShort(tf, format), saved: null, quick: { format }, quickNote: t("quickNoteFormat", { format: formatName(tf, format) }) };
    return undefined;
  }, [custom, rules, needsTeam, format, t, tf]);
  const onTeam = useCallback((t: string) => setTeam(t), []);

  const trainer = name.trim();
  const teamReady = (!needsTeam || !!team) && !rulesBroken;
  /**
   * No name is needed to battle: without one, a guest name is made up on the first battle (the same one for the
   * visit), so a live search is one press too. The name field is there for anyone who wants their own.
   */
  const guest = useRef("");
  const who = () => trainer || (guest.current ||= `${GUEST_TRAINER}${1000 + Math.floor(Math.random() * 9000)}`);
  const ready = teamReady;

  function check(who = trainer): boolean {
    setError(null);
    if (!isCleanName(who)) {
      setError(t.locale === "en" ? NAME_REJECTED : t("nameRejected"));
      setEditName(true);
      return false;
    }
    return true;
  }

  async function battle() {
    const as = who();
    if (!check(as)) return;
    const rankedId = (await ensureBattleId()) ?? undefined;
    void finder.search(as, { ...(needsTeam ? { team } : {}), rankedId, ...(hidden ? { hidden: true } : {}) });
  }

  /**
   * Starts a battle against the computer or by invite link, with the format
   * and team picked above. `copyLink`: the invite link goes to the clipboard
   * too (the lobby shows it as well, so a refused clipboard costs nothing).
   */
  async function open(mode: "cpu" | "pvp", { copyLink = false }: { copyLink?: boolean } = {}) {
    // A name is optional either way: the computer's guest is plain "Guest", a friend's link gets the visit's guest name.
    const as = mode === "cpu" ? trainer || GUEST_TRAINER : who();
    if (!check(as)) return;
    unlockAudio();
    setBusy(mode === "cpu" ? "cpu" : "invite");
    try {
      const href = await startBattle({
        mode,
        name: as,
        format,
        team: needsTeam ? team : custom ? "random" : undefined,
        rules: custom ? rules : undefined,
        ...(mode === "pvp" ? { hidden } : {}),
      });
      if (copyLink) await navigator.clipboard?.writeText(`${window.location.origin}${localUrl(href)}`).catch(() => undefined);
      router.push(href);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("startFailed"));
      setBusy(null);
    }
  }

  /** Nobody turned up: the search box offers the computer or a friend link (the search runs on until one is picked). */
  async function fallBack(mode: "cpu" | "pvp") {
    finder.cancel();
    await open(mode, { copyLink: mode === "pvp" });
  }

  // Until one is picked: a live opponent, as the page's title promises. Custom rules go by invite, so a live search
  // is not offered there.
  const auto: Opponent = custom ? "friend" : "live";
  const opp: Opponent = picked && !(custom && picked === "live") ? picked : auto;

  const problem = error ?? finder.error;
  const waited = searching ? now - (finder.since ?? now) : 0;
  const quiet = searching && waited >= QUEUE_FALLBACK_MS;

  const label = "hud-label";
  return (
    <section className="space-y-5" data-testid="battle-home">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="hud-label flex items-center gap-2 text-screen max-md:hidden">
            <span className="led h-1.5 w-1.5 animate-blink text-screen" /> {t("unit")}
          </p>
          <h1 className="font-display text-[1.75rem] leading-9 font-bold uppercase tracking-tight sm:text-5xl">
            {/* The title ends with its own space where the language wants one (BattleHeader). */}
            {t("title")}<span>{t("accent")}</span>
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(!!counts?.online || !!counts?.battles) && (
            <div className="flex gap-2" data-testid="live-counts">
              {!!counts?.online && <Counter value={counts.online} label={t("online")} tone="success" locale={t.locale} />}
              {!!counts?.battles && <Counter value={counts.battles} label={t("battles")} tone="primary" locale={t.locale} />}
            </div>
          )}
          <Link href="/battle/replays" className="flex items-center gap-2 rounded-full border bg-card px-3.5 py-2 text-xs text-muted-foreground hover:border-screen/60 hover:text-foreground">
            <Clapperboard className="h-3.5 w-3.5" aria-hidden /> {t("replays")}
          </Link>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[22rem_minmax(0,1fr)_23rem]">
        {/* The battle box: one column, top to bottom. Its height sets the row's. */}
        <div className="hud relative flex flex-col gap-4 rounded-xl border-2 border-primary/30 bg-card p-5 shadow-[0_24px_60px_-30px_hsl(var(--primary)/0.6)]">
          <div className="space-y-1.5">
            <p className={label}>{t("format")}</p>
            <FormatMenu value={format} rules={rules} onChange={(f) => (setFormat(f), setTeam(""))} disabled={searching} t={t} tf={tf} />
            {!custom && <p className="text-xs leading-snug text-muted-foreground" data-testid="format-blurb">{formatBlurb(tf, format)}</p>}
          </div>
          {custom && (
            <div className="space-y-3 rounded-lg border bg-background/60 p-3">
              <CustomRulesEditor rules={rules} onChange={setRules} live />
              <RulesVerdictNote verdict={verdict} />
            </div>
          )}
          <div className="space-y-1.5">
            <p className={label}>{t("team")}</p>
            {needsTeam ? (
              <fieldset disabled={searching} className={cn("rounded-lg border bg-background/60 p-3", searching && "opacity-60")}>
                <TeamPick
                  key={custom ? `custom:${rules.base ?? ""}:${rules.gen}:${rules.level}:${rules.levelMode}:${rules.teamSize}` : format}
                  format={format}
                  onChange={onTeam}
                  idPrefix={id}
                  source={teamSource}
                />
              </fieldset>
            ) : (
              <div className="flex items-center gap-3 rounded-lg border border-dashed bg-background/60 px-4 py-2.5 text-sm" data-testid="random-team">
                <Shuffle className="h-5 w-5 text-screen" aria-hidden />
                <b>{format === "factory" ? t("rentalTeam") : t("randomTeam")}</b>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <p className={label}>{t("trainer")}</p>
            {editName || !trainer ? (
              <input
                aria-label={t("nameLabel")}
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => trainer && setEditName(false)}
                maxLength={24}
                placeholder={t("namePlaceholder")}
                disabled={searching}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            ) : (
              <button type="button" onClick={() => setEditName(true)} disabled={searching} className="flex w-full items-center justify-between rounded-md border bg-background px-3 py-2 text-left hover:border-screen/60">
                <span className="truncate font-display font-bold">{trainer}</span>
                <span className="text-xs text-muted-foreground">{t("change")}</span>
              </button>
            )}
          </div>

          {/* Who the battle is against, said outright: a live trainer, the computer, or a friend by link. */}
          <div className="space-y-1.5">
            <p className={label} id={`${id}-opp`}>{t("opponent")}</p>
            <div role="radiogroup" aria-labelledby={`${id}-opp`} className="grid grid-cols-3 gap-1 rounded-lg border bg-background/60 p-1" data-testid="opponent-pick">
              {OPPONENTS.map(({ id: o, icon: Icon }) => {
                const off = searching || (custom && o === "live");
                return (
                  <button
                    key={o}
                    type="button"
                    role="radio"
                    aria-checked={opp === o}
                    disabled={off}
                    onClick={() => setPicked(o)}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-md px-1 py-2 text-[11px] font-semibold leading-tight transition-colors disabled:opacity-40 max-md:min-h-11",
                      opp === o ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-accent hover:text-foreground",
                    )}
                    data-testid={`opponent-${o}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden /> {t(`opp.${o}`)}
                  </button>
                );
              })}
            </div>
            <p className="text-xs leading-snug text-muted-foreground" data-testid="opponent-note">
              {custom && opp === "friend" ? t("oppNote.custom") : t(`oppNote.${opp}`)}
            </p>
          </div>

          {opp !== "cpu" && (
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} disabled={searching} data-testid="no-spectators" />
              {t("noSpectators")}
            </label>
          )}

          {opp === "live" && ladderable && (
            <label className={cn("flex cursor-pointer items-center gap-2 text-sm", (ladder.status === "off" || needsAccount) && "cursor-not-allowed opacity-50")}>
              <input type="checkbox" checked={rankedOn} onChange={(e) => setRanked(e.target.checked)} disabled={searching || ladder.status === "off" || needsAccount} data-testid="ranked-toggle" />
              {t("ranked")}
              {rankedOn && ladder.status === "ready" && (ladder.you && ladder.you.games > 0 ? glickoBadge({ rating: ladder.you.rating, rd: ladder.you.rd, gxe: ladder.you.gxe, elo: ladder.you.elo, size: "sm" }, tg) : <span className="text-xs text-muted-foreground">{t("startsAt")}</span>)}
            </label>
          )}
          {opp === "live" && ladderable && needsAccount && ladder.status !== "off" && (
            <p className="-mt-2 pl-6 text-xs text-muted-foreground" data-testid="ranked-sign-in">
              {t.rich("signIn", {
                link: (chunks) => (
                  <Link href="/login" className="font-semibold text-primary hover:underline">
                    {chunks}
                  </Link>
                ),
              })}
            </p>
          )}

          {problem && (
            <p role="alert" className="text-sm text-destructive">
              {problem}
            </p>
          )}

          <div className="mt-auto space-y-2">
            {searching ? (
              <div className="space-y-2 rounded-lg border border-screen/40 bg-screen/[0.06] p-3 text-center" role="status" data-testid="battle-searching">
                <p className="flex items-center justify-center gap-2 font-display text-sm font-semibold uppercase tracking-wider text-screen">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {rankedOn ? t("searchingRanked") : t("searching")}
                </p>
                <p className="font-pixel text-xs tabular-nums text-muted-foreground">{clock(waited)}</p>
                {quiet && (
                  <div className="space-y-2 border-t border-screen/30 pt-2" data-testid="queue-fallback">
                    <p className="text-sm font-semibold">{t("nobody", { format: playFormatLabel(tf, format, rules) })}</p>
                    {counts && counts.battles > 0 && (
                      <p className="text-xs text-muted-foreground" data-testid="queue-fallback-counts">
                        {t("inProgress", { n: counts.battles })}
                      </p>
                    )}
                    <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2 lg:grid-cols-1">
                      {format === "factory" ? (
                        <Link href="/battle/factory" onClick={finder.cancel} className="flex items-center justify-center gap-1.5 rounded-md bg-primary px-2 py-2 text-xs font-semibold text-primary-foreground hover:brightness-110" data-testid="queue-fallback-cpu">
                          <Bot className="h-3.5 w-3.5" aria-hidden /> {t("battleCpu")}
                        </Link>
                      ) : (
                        <Button type="button" size="sm" disabled={!!busy} onClick={() => void fallBack("cpu")} data-testid="queue-fallback-cpu">
                          {busy === "cpu" ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Bot className="h-3.5 w-3.5" aria-hidden />} {t("battleCpu")}
                        </Button>
                      )}
                      <Button type="button" size="sm" variant="outline" disabled={!!busy} onClick={() => void fallBack("pvp")} data-testid="queue-fallback-invite">
                        {busy === "invite" ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Link2 className="h-3.5 w-3.5" aria-hidden />} {t("copyLink")}
                      </Button>
                    </div>
                  </div>
                )}
                <Button type="button" size="sm" variant="ghost" onClick={finder.cancel}>
                  <X className="h-3.5 w-3.5" aria-hidden /> {t("cancel")}
                </Button>
              </div>
            ) : opp === "friend" ? (
              <Button size="lg" className="h-14 w-full text-lg" disabled={!ready || !!busy} onClick={() => void open("pvp")} data-testid="battle-invite">
                {busy === "invite" ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Link2 className="h-5 w-5" aria-hidden />} {t("invite")}
              </Button>
            ) : opp === "cpu" ? (
              format === "factory" ? (
                <Link href="/battle/factory" className="flex h-14 w-full items-center justify-center gap-2 rounded-md bg-primary font-display text-xl font-bold uppercase tracking-[0.12em] text-primary-foreground hover:brightness-110" data-testid="battle-button">
                  <Bot className="h-6 w-6" aria-hidden /> {t("vsCpu")}
                </Link>
              ) : (
                <Button size="lg" className="h-14 w-full text-xl tracking-[0.12em]" disabled={!teamReady || !!busy} onClick={() => void open("cpu")} data-testid="battle-button">
                  {busy === "cpu" ? <Loader2 className="h-6 w-6 animate-spin" aria-hidden /> : <Bot className="h-6 w-6" aria-hidden />} {t("vsCpu")}
                </Button>
              )
            ) : (
              <Button size="lg" className="h-14 w-full text-2xl tracking-[0.15em]" disabled={!ready || !!busy} onClick={() => void battle()} data-testid="battle-button">
                <Swords className="h-6 w-6" aria-hidden /> {t("battle")}
              </Button>
            )}
            {!searching && !teamReady && (
              <p className="text-center text-xs text-muted-foreground" data-testid="battle-why-disabled">
                {needsTeam && !team ? t("whyTeam") : t("whyRules")}
              </p>
            )}
            {!searching && custom && (
              <Link href="/battle/play" className="flex items-center justify-center gap-1.5 rounded-md border bg-background px-2 py-2 text-xs font-semibold hover:border-screen/60">
                <Swords className="h-3.5 w-3.5" aria-hidden /> {t("moreOptions")}
              </Link>
            )}
            {searching && <p className="text-center text-xs text-muted-foreground">{t("leaving")}</p>}
          </div>
        </div>

        {/* Wide: the tools and the lobby take the battle box's height (they fill the row it sets); narrower, they follow it. */}
        {tools && (
          <div className="relative min-w-0">
            <div className="lg:absolute lg:inset-0 lg:overflow-y-auto">{tools}</div>
          </div>
        )}
        {chat && (
          <div className="relative min-w-0 max-lg:h-[20rem]">
            <div className="h-full lg:absolute lg:inset-0">{chat}</div>
          </div>
        )}
      </div>
    </section>
  );
}

function Counter({ value, label, tone, locale }: { value: number | undefined; label: string; tone: "success" | "primary"; locale: T["locale"] }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2">
      <span className={cn("led h-2 w-2", tone === "success" ? "text-success" : "text-primary")} />
      <span className="font-display text-xl font-bold tabular-nums">{value === undefined ? "–" : formatNumber(value, locale)}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}
