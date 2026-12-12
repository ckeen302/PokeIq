"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { MotionConfig } from "framer-motion";
import { Archive, BarChart3, ChevronDown, CircleHelp, Dices, Flag, Loader2, Settings, SlidersHorizontal, Swords } from "lucide-react";
import { getProgress, pdkBlock, recordPdkGame, savePdk, savePdkArchive, setTrainerName, useProgress, type BadgeDef } from "@/lib/progress";
import { useToday } from "@/lib/use-today";
import { dlePlayerId } from "@/lib/dle-player";
import { play } from "@/lib/sound";
import { pikadokuShareText, shareUrl, type PikadokuShareResult } from "@/lib/share";
import { archiveKey, loadPdkArchive, savePdkArchiveLocal } from "@/lib/pikadoku/archive";
import { weekNumber, weekStart } from "@/lib/pikadoku/weeks";
import { challengeLabel, decodeChallenge, encodeChallenge, judgeChallenge } from "@/lib/pikadoku/challenge";
import { composeShare } from "@/lib/share/text";
import { connNumber } from "@/lib/connections/types";
import { EMPTY_PDK_PLAY } from "@/lib/pikadoku/play";
import {
  DEFAULT_PDK_SETTINGS,
  PDK_BANDS,
  PDK_DIFFICULTIES,
  PDK_FAMILIES,
  PDK_PP,
  type PdkBoardResponse,
  type PdkDifficulty,
  type PdkGridView,
  type PdkPublicDays,
  type PdkGuess,
  type PdkLocal,
  type PdkResultResponse,
  type PdkSettings,
} from "@/lib/pikadoku/types";
import { localNoBoard } from "@/lib/pikadoku/no-board";
import { themeIdFor } from "@/lib/pikadoku/weeks";
import { useT } from "@/i18n/client";
import pikadokuNs from "@/messages/pikadoku";
import shareNs from "@/messages/share";
import { localeHref } from "@/i18n/href";
import boardNs from "@/messages/pikadoku-board";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ShareButton } from "@/components/share/ShareButton";
import { NewBadges, StreakFlame, useCelebration } from "@/components/connections/results";
import { PdkBoard, PdkLocalProvider, PdkPicker, iconButton, useCatLabel, useDex, usePdkLocal, type BoardCell, type DexName } from "./parts";
import { PdkHowToSheet } from "./howto-sheet";
import { DuelSheet, useDuelSheet } from "@/components/duel/DuelSheet";
import duelShared from "@/messages/duel";
import { howToShownEarly, releaseHowToFirst } from "@/lib/howto-first";
// The sheets (stats, the archive) load only when one opens. How to play comes with the board: a first visit's copy
// is in the page's HTML (lib/howto-first).
const loadSheets = () => import("./sheets");
const PdkArchiveSheet = dynamic(() => loadSheets().then((m) => m.PdkArchiveSheet), { ssr: false });
const PdkStatsSheet = dynamic(() => loadSheets().then((m) => m.PdkStatsSheet), { ssr: false });
// Unlimited's setup panel (with the category list) loads only on the Unlimited tab.
const UnlimitedSetup = dynamic(() => import("./UnlimitedSetup").then((m) => m.UnlimitedSetup), {
  ssr: false,
  loading: () => <SetupLoading />,
});
function SetupLoading() {
  const t = useT(pikadokuNs);
  return (
    <p className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {t("loading")}
    </p>
  );
}
import { GuessToast, NextPuzzleCountdown, PdkDailyStatsCard, PdkStatusBanners, PpPips, RarityPreview, RevealGrid, useOnline } from "./results";
import { RARITY_EMOJI, rarityGrid, rarityLetter } from "@/lib/pikadoku/share";
import { gameHeader } from "@/components/game/game-header";
import { cn } from "@/lib/utils";
import { DailyEmailNudge } from "@/components/email/DailyEmailNudge";

/** A link to Pikadoku's duel opens the pop-up. */
const DUEL_HASH = /^#(duel|pdk-duel|tic-tac-toe)$/;
const PikadokuDuelCard = dynamic(() => import("./PikadokuDuel").then((m) => m.PikadokuDuelCard), { ssr: false });

type Mode = "daily" | "weekly" | "practice" | "archive";
type Target = { date: string; difficulty: PdkDifficulty; archive?: true } | { week: string; difficulty: "normal" } | { practice: string; difficulty: "normal"; settings: PdkSettings };
const PREFS_KEY = "pokeiq:pikadoku:prefs";
interface Prefs {
  difficulty: PdkDifficulty;
  settings: PdkSettings;
  /** "Don't show again" on the how-to pop-up. */
  seenHowTo?: boolean;
}
function loadPrefs(): Prefs {
  const base: Prefs = { difficulty: "normal", settings: DEFAULT_PDK_SETTINGS };
  try {
    const raw = JSON.parse(window.localStorage.getItem(PREFS_KEY) ?? "null") as Partial<Prefs> | null;
    if (raw?.seenHowTo === true) base.seenHowTo = true;
    if (raw?.difficulty && PDK_DIFFICULTIES.includes(raw.difficulty)) base.difficulty = raw.difficulty;
    if (raw?.settings) {
      const { pick, band, ...rest } = raw.settings;
      base.settings = { ...DEFAULT_PDK_SETTINGS, ...rest, families: raw.settings.families?.filter((f) => PDK_FAMILIES.includes(f)) ?? PDK_FAMILIES };
      // The setup panel's ticked categories (the server checks the pack itself).
      if (typeof pick === "string" && /^[A-Za-z0-9_-]{8,200}$/.test(pick)) base.settings = { ...base.settings, pick, band: band && PDK_BANDS.includes(band) ? band : "normal" };
    }
  } catch {
    // Private mode or bad data: the defaults.
  }
  return base;
}
function savePrefs(p: Prefs) {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
    // Lasts this visit only.
  }
}

const newSeed = () => Math.random().toString(36).slice(2, 10).padEnd(8, "0");
const clockText = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

interface Locked {
  id: number;
  pct: number | null;
}

/** A daily's public grid baked into the page, when the page carries that date. */
function embeddedFor(initial: PdkPublicDays | undefined, t: Target | null) {
  return initial && t && "date" in t ? (initial.days[t.date]?.[t.difficulty] ?? null) : null;
}

/** The daily page's game, with its language's Pikadoku words (category labels, Pokémon names) when it isn't English. */
export function Pikadoku({ initial, local }: { initial?: PdkPublicDays; local?: PdkLocal }) {
  return (
    <PdkLocalProvider local={local}>
      <Game initial={initial} />
    </PdkLocalProvider>
  );
}

function Game({ initial }: { initial?: PdkPublicDays }) {
  const firstDay = initial ? initial.days[initial.serverDate]?.normal : undefined;
  const t = useT(pikadokuNs);
  const tb = useT(boardNs);
  const ts = useT(shareNs);
  const local = usePdkLocal();
  const labelOf = useCatLabel();
  const diffLabel = (d: PdkDifficulty) => t(`diff.${d}`);
  const today = useToday();
  const progress = useProgress();
  const dex = useDex();
  const names = useMemo(() => new Map(dex.map((p) => [p.id, p.name])), [dex]);
  const [mode, setMode] = useState<Mode>("daily");
  // Tic Tac Toe (a duel): a pop-up over the board (the toolbar's swords, the result, or a link to #duel, #tic-tac-toe or #pdk-duel).
  const duel = useDuelSheet(DUEL_HASH);
  const dt = useT(duelShared);
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [seed, setSeed] = useState<string | null>(null);
  /** The settings the Unlimited board in play was dealt with (a challenge link's, or this device's at Generate), and the result to beat. */
  const [dealt, setDealt] = useState<PdkSettings | null>(null);
  /** Unlimited's setup panel is showing (instead of the board), and why the last Generate couldn't deal one. */
  const [setup, setSetup] = useState(false);
  const [noBoard, setNoBoard] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<{ solved: number; guesses: number } | null>(null);
  // The page's own grid paints with the HTML; the request below only adds the start token and this device's game.
  const [grid, setGrid] = useState<PdkGridView | null>(firstDay?.grid ?? null);
  /** Replaying this device's saved guesses: the board waits so a cell already filled can't be picked twice. */
  const [restoring, setRestoring] = useState(false);
  /** The last grid request failed (offline, a server error): the board shows a retry card. */
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const [pp, setPp] = useState<number>(PDK_PP);
  const [start, setStart] = useState<string | undefined>();
  const [master, setMaster] = useState<string | null>(firstDay?.master ?? null);
  /** The live weekly grid's theme, from the server. */
  const [weeklyInfo, setWeeklyInfo] = useState<{ week: number; theme: string; blurb: string; monday: string; sunday: string } | null>(null);
  const [guesses, setGuesses] = useState<PdkGuess[]>([]);
  const [locked, setLocked] = useState<Record<number, Locked>>({});
  const [missCell, setMissCell] = useState<number | null>(null);
  const [picking, setPicking] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ text: string; kind: "hit" | "miss" | "info" } | null>(null);
  const [hitCell, setHitCell] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdkResultResponse | null>(null);
  const [badges, setBadges] = useState<BadgeDef[]>([]);
  const [sheet, setSheet] = useState<"howto" | "stats" | "archive" | null>(null);
  /**
   * The first-visit How to play that came in the page's HTML: rendered (hidden, unless the page's inline script
   * showed it) until the first-visit check below has run. It then stays as the open pop-up or goes; a copy the
   * script didn't show is mounted afresh (`howToMount`), so it opens as any later pop-up does.
   */
  const [howToPending, setHowToPending] = useState(true);
  const [howToMount, setHowToMount] = useState(0);
  /** The past daily being played from the archive. */
  const [archive, setArchive] = useState<{ date: string; difficulty: PdkDifficulty } | null>(null);
  const [showRank, setShowRank] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef<number>(0);
  const finishing = useRef(false);
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const p = loadPrefs();
    setPrefs(p);
    // How to play, on a first visit only: until the first game is played or "Don't show again" (a shared challenge link goes straight to its grid).
    const pr = getProgress();
    const played = (pr.pdkPlay?.games ?? 0) > 0 || Object.keys(pdkBlock(pr).results).length > 0;
    if (!p.seenHowTo && !played && !new URLSearchParams(window.location.search).get("c")) setSheet("howto");
    if (!howToShownEarly()) setHowToMount(1);
    setHowToPending(false);
  }, []);
  // Only once the pop-up is the game's own (or gone) does the page's early copy let go of it, so it never blinks.
  useEffect(() => {
    if (!howToPending) releaseHowToFirst();
  }, [howToPending]);
  useEffect(() => {
    const open = () => setSheet("howto");
    window.addEventListener("pokeiq:howto", open);
    return () => window.removeEventListener("pokeiq:howto", open);
  }, []);
  const closeSheet = () => {
    setSheet(null);
  };
  // A challenge link (/pikadoku?c=...) opens that exact Unlimited grid.
  useEffect(() => {
    const c = decodeChallenge(new URLSearchParams(window.location.search).get("c"));
    if (!c) return;
    setDealt(c.settings);
    setChallenge(c.result);
    setSeed(c.seed);
    setMode("practice");
    window.history.replaceState(null, "", window.location.pathname);
  }, []);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);
  const patchPrefs = (patch: Partial<Prefs>) => {
    setPrefs((p) => {
      const next = { ...(p ?? loadPrefs()), ...patch };
      savePrefs(next);
      return next;
    });
  };

  const difficulty = prefs?.difficulty ?? "normal";
  /** This device's Unlimited settings (what the setup panel edits). */
  const mySettings = prefs?.settings ?? DEFAULT_PDK_SETTINGS;
  /** The board in play's: changing the setup never changes a board already dealt. */
  const settings = dealt ?? mySettings;
  const week = today ? weekStart(today) : null;
  /** The daily being played: pinned when the page opens, so midnight never swaps the grid out from under a game. */
  const [dailyDate, setDailyDate] = useState<string | null>(null);
  const untouched = guesses.length === 0 && !result;
  useEffect(() => {
    // An untouched daily simply moves on to the new day; a game in progress gets the "new puzzle" banner.
    if (today && (!dailyDate || (today !== dailyDate && untouched))) setDailyDate(today);
  }, [today, dailyDate, untouched]);
  const newPuzzle = mode === "daily" && !!today && !!dailyDate && today > dailyDate;
  /** Archive and weekly games are kept on this device apart from the daily results (and never move the streak). */
  const storeKey = mode === "weekly" ? (week ? `weekly:${week}` : null) : mode === "archive" ? (archive ? archiveKey(archive.date, archive.difficulty) : null) : dailyDate ? (difficulty === "normal" ? dailyDate : `${dailyDate}:${difficulty}`) : null;

  /** The request fields that name this grid. */
  const target = useMemo<Target | null>(
    () => (mode === "weekly" ? (week ? { week, difficulty: "normal" } : null) : mode === "archive" ? (archive ? { date: archive.date, difficulty: archive.difficulty, archive: true } : null) : mode === "daily" ? (dailyDate ? { date: dailyDate, difficulty } : null) : seed ? { practice: seed, difficulty: "normal", settings } : null),
    [mode, dailyDate, difficulty, seed, settings, archive, week]
  );
  const targetKey = target ? JSON.stringify(target) : null;

  const showToast = useCallback((text: string, kind: "hit" | "miss" | "info" = "info") => {
    window.clearTimeout(toastTimer.current);
    setToast({ text, kind });
    toastTimer.current = window.setTimeout(() => setToast(null), kind === "hit" ? 1600 : 2600);
  }, []);

  const post = useCallback(
    async (path: string, body: Record<string, unknown>) => {
      const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...target, ...body }) });
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (!res.ok) throw new Error(typeof data.error === "string" ? data.error : t("error.generic"));
      return data;
    },
    [target, t]
  );

  const finish = useCallback(
    async (list: PdkGuess[], giveUp: boolean, name?: string) => {
      if (!target || finishing.current) return;
      finishing.current = true;
      try {
        const rankName = name || getProgress().name || undefined;
        const out = (await post("/api/pikadoku/result", { guesses: list, giveUp, player: dlePlayerId(), start, ...(rankName && { name: rankName }) })) as unknown as PdkResultResponse;
        setResult(out);
        // The result card takes over: a guess toast must never sit on top of its Share button.
        window.clearTimeout(toastTimer.current);
        setToast(null);
        setLocked(Object.fromEntries(Object.entries(out.locked).map(([c, id]) => [Number(c), { id, pct: out.pcts?.[Number(c)] ?? null }])));
        if (mode === "daily" && storeKey) {
          const fresh = savePdk(storeKey, { guesses: list, won: out.won, over: true, solved: out.solved, score: out.score, ms: Date.now() - startedAt.current });
          if (fresh.length) setBadges(fresh);
        } else if ((mode === "archive" || mode === "weekly") && storeKey) {
          // Archive and weekly games count toward the tallies, never the daily streak or results.
          const again = !!loadPdkArchive()[storeKey]?.over;
          const rec = { guesses: list, won: out.won, over: true, solved: out.solved, score: out.score };
          savePdkArchiveLocal(storeKey, rec);
          const fresh = again ? [] : savePdkArchive(rec);
          if (fresh.length) setBadges(fresh);
        } else {
          const fresh = recordPdkGame(out.won);
          if (fresh.length) setBadges(fresh);
        }
        play(out.won ? "fanfare" : "wrong");
      } catch (err) {
        setError((err as Error).message);
        finishing.current = false;
      }
    },
    [target, post, start, mode, storeKey]
  );

  // Load the grid (and, for a daily, where this device left off).
  useEffect(() => {
    if (!target || !targetKey) return;
    let live = true;
    const pre = embeddedFor(initial, target);
    setGrid(pre?.grid ?? null);
    if (pre) setMaster(pre.master ?? null);
    setLoadFailed(false);
    setRestoring(false);
    setResult(null);
    setLocked({});
    setGuesses([]);
    setBadges([]);
    setError(null);
    setShowRank(false);
    setElapsed(0);
    finishing.current = false;
    startedAt.current = Date.now();
    const saved = mode === "daily" && storeKey ? pdkBlock(getProgress()).results[storeKey] : (mode === "archive" || mode === "weekly") && storeKey ? loadPdkArchive()[storeKey] : undefined;
    (async () => {
      try {
        const qs = new URLSearchParams();
        if ("practice" in target) {
          const s = target.settings;
          qs.set("practice", target.practice);
          qs.set("pp", s.unlimitedPP ? "1" : "0");
          qs.set("guard", s.softLockGuard ? "1" : "0");
          qs.set("single", s.allowSingle ? "1" : "0");
          qs.set("fam", s.families.join(","));
          if (s.pick) {
            qs.set("pick", s.pick);
            qs.set("band", s.band ?? "normal");
          }
        } else if ("week" in target) {
          qs.set("week", target.week);
        } else {
          qs.set("date", target.date);
          qs.set("difficulty", target.difficulty);
        }
        // The grid request and this device's replay go out together; neither waits on the other.
        const replay = saved?.guesses.length
          ? (setGuesses(saved.guesses), setRestoring(true), fetch("/api/pikadoku", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...target, guesses: saved.guesses }) }).catch(() => null))
          : null;
        const res = await fetch(`/api/pikadoku?${qs}`, { cache: "no-store" });
        const data = (await res.json().catch(() => ({}))) as { grid?: PdkGridView; pp?: number; start?: string; error?: string; noBoard?: boolean; master?: { by: string }; weekly?: { week: number; theme: string; blurb: string; monday: string; sunday: string } };
        if (!live) return;
        if (data.noBoard && "practice" in target) {
          // Those categories can't make a board: back to the setup, which says what to widen.
          setNoBoard(localNoBoard(data.error ?? t("error.noBoard"), { allowSingle: target.settings.allowSingle, band: target.settings.band ?? "normal" }, t));
          setSeed(null);
          setSetup(true);
          return;
        }
        if (!res.ok || !data.grid) {
          // A 4xx is a real answer (that daily isn't available); anything else can be retried.
          if (res.status >= 500 || res.status === 429 || !res.status) setLoadFailed(true);
          setRestoring(false);
          return setError(data.error ?? t("error.grid"));
        }
        // Keep the page's own grid object when it matches, so nothing re-renders.
        setGrid((g) => (g && JSON.stringify(g) === JSON.stringify(data.grid) ? g : data.grid!));
        setPp(data.pp ?? 0);
        setStart(data.start);
        setMaster(data.master?.by ?? null);
        setWeeklyInfo(data.weekly ?? null);
        if (replay && saved) {
          const r = await replay;
          const rep = r ? ((await r.json().catch(() => ({}))) as { locked?: Record<number, number>; over?: boolean }) : {};
          if (!live) return;
          setRestoring(false);
          if (!r) {
            setLoadFailed(true);
            return setError(t("error.game"));
          }
          if (!r.ok || !rep.locked) return;
          setLocked(Object.fromEntries(Object.entries(rep.locked).map(([c, id]) => [Number(c), { id, pct: null }])));
          if (rep.over || saved.over) void finishRef.current(saved.guesses, false);
        }
      } catch {
        if (!live) return;
        setRestoring(false);
        setLoadFailed(true);
        setError(navigator.onLine === false ? t("error.offline") : t("error.gridConnection"));
      }
    })();
    return () => {
      live = false;
    };
    // The grid reloads when the target changes (or a retry), nothing else.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetKey, reloadTick]);
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  }, [finish]);

  // Unlimited's timer.
  useEffect(() => {
    if (mode !== "practice" || !settings.timer || result || !grid) return;
    const id = window.setInterval(() => setElapsed(Date.now() - startedAt.current), 500);
    return () => window.clearInterval(id);
  }, [mode, settings.timer, result, grid]);

  const used = useMemo(() => new Set(Object.values(locked).map((l) => l.id)), [locked]);
  const lockedCount = Object.keys(locked).length;
  const spent = guesses.length;
  const left = pp > 0 ? Math.max(0, pp - spent) : null;
  const over = !!result;
  /** PokeDoku's UNIQ: 100 per unfilled cell, a locked pick counts its rarity (lower is better). Without rarity data, the cell count. */
  const lockedList = Object.values(locked);
  const rarityKnown = lockedList.every((l) => l.pct !== null);
  const uniq = rarityKnown && lockedList.length ? lockedList.reduce((a, l) => a + (l.pct ?? 100), 0) + (9 - lockedList.length) * 100 : null;
  const tapRank = () => {
    if (result) setShowRank(true);
    document.getElementById("pdk-board")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  async function pick(p: DexName) {
    if (picking === null || busy || !target) return;
    const cell = picking;
    setBusy(true);
    setError(null);
    try {
      const out = (await post("/api/pikadoku", { guesses, next: { cell, id: p.id } })) as { valid: boolean; softlock?: boolean; pct: number | null };
      closePicker();
      if (out.softlock) {
        showToast(t("toast.softlock"), "info");
        return;
      }
      const list = [...guesses, { cell, id: p.id }];
      setGuesses(list);
      const nextLocked = out.valid ? { ...locked, [cell]: { id: p.id, pct: out.pct } } : locked;
      const done = Object.keys(nextLocked).length === 9 || (pp > 0 && list.length >= pp);
      const ppLeft = pp > 0 ? Math.max(0, pp - list.length) : null;
      // The last guess ends the game: the results say the rest.
      const ppNote = ppLeft === null || done ? "" : t("toast.ppLeft", { n: ppLeft });
      if (out.valid) {
        setLocked(nextLocked);
        setHitCell(cell);
        window.setTimeout(() => setHitCell(null), 900);
        // The last guess hands over to the result card instead of a toast.
        // The pick's rarity right away (from recorded answers; nothing when rarity is off).
        if (!done) showToast(`${t("toast.fits", { name: p.name })}${out.pct !== null ? t("toast.picked", { emoji: RARITY_EMOJI[rarityLetter(out.pct, true)], pct: out.pct }) : ""}${ppNote}`, "hit");
        play("correct");
      } else {
        setMissCell(cell);
        window.setTimeout(() => setMissCell(null), 900);
        if (!done) showToast(`${t("toast.miss", { name: p.name })}${ppNote}`, "miss");
        play("wrong");
      }
      if (mode === "daily" && storeKey) savePdk(storeKey, { guesses: list, won: false, over: false, solved: Object.keys(nextLocked).length, score: null });
      else if ((mode === "archive" || mode === "weekly") && storeKey) savePdkArchiveLocal(storeKey, { guesses: list, won: false, over: false, solved: Object.keys(nextLocked).length, score: null });
      if (done) await finish(list, false);
    } catch (err) {
      setError((err as Error).message);
      setPicking(null);
    } finally {
      setBusy(false);
    }
  }

  async function giveUp() {
    if (!window.confirm(t("giveUpConfirm"))) return;
    setBusy(true);
    await finish(guesses, true);
    setBusy(false);
  }

  /** A new Unlimited board with this device's settings (or the ones just generated from the setup). */
  function newPractice(s: PdkSettings = mySettings) {
    setDealt(s);
    setChallenge(null);
    setNoBoard(null);
    setSetup(false);
    setMode("practice");
    setSeed(newSeed());
  }
  /** Unlimited's setup panel, over the board (which stays in play behind it). */
  function openSetup() {
    setMode("practice");
    setSetup(true);
  }
  const showSetup = mode === "practice" && (setup || !seed);

  useCelebration(result ? (result.won ? "perfect" : null) : null);

  // The leaderboard (today's Normal grid), with a friends tab.
  const [boardScope, setBoardScope] = useState<"all" | "friends">("all");
  const [board, setBoard] = useState<PdkBoardResponse | null>(null);
  useEffect(() => {
    if (!today || (mode !== "daily" && mode !== "weekly") || (mode === "daily" && !dailyDate)) return;
    let live = true;
    const which = mode === "weekly" ? `week=${weekStart(today)}` : `date=${dailyDate ?? today}&difficulty=${difficulty}`;
    fetch(`/api/pikadoku/leaderboard?${which}${boardScope === "friends" ? "&scope=friends" : ""}`)
      .then((r) => (r.ok ? (r.json() as Promise<PdkBoardResponse>) : null))
      .then((b) => live && setBoard(b))
      .catch(() => live && setBoard(null));
    return () => {
      live = false;
    };
  }, [today, dailyDate, mode, difficulty, boardScope, result]);

  const online = useOnline();
  // Keyboard play: typing on a cell (or anywhere on the page) opens its search with what was typed; the cell gets focus back after.
  const [pickQuery, setPickQuery] = useState("");
  const lastCell = useRef<number | null>(null);
  const openCell = (cell: number, text = "") => {
    lastCell.current = cell;
    setPickQuery(text);
    setPicking(cell);
  };
  const typeToSearch = (cell: number, text: string) => openCell(cell, text);
  /** Whether the player is on the keyboard: only then does focus go back to the board (no stray focus ring after a tap). */
  const keyboarding = useRef(false);
  useEffect(() => {
    const key = (e: KeyboardEvent) => void (e.key !== "Shift" && (keyboarding.current = true));
    const point = () => void (keyboarding.current = false);
    window.addEventListener("keydown", key, true);
    window.addEventListener("pointerdown", point, true);
    return () => {
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("pointerdown", point, true);
    };
  }, []);
  const closePicker = () => {
    setPicking(null);
    if (!keyboarding.current) return;
    const c = lastCell.current;
    window.requestAnimationFrame(() => {
      const cells = [...document.querySelectorAll<HTMLButtonElement>(`[role="grid"][aria-label="${tb("board.grid")}"] [data-testid^="pdk-cell-"]`)];
      const el = (c !== null && !cells[c]?.disabled ? cells[c] : null) ?? cells.find((b) => !b.disabled);
      el?.focus({ preventScroll: true });
    });
  };
  const canType = !!grid && !over && !busy && !restoring && picking === null && sheet === null && !showSetup;
  useEffect(() => {
    if (!canType) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.key.length !== 1 || !/[\p{L}\p{N}]/u.test(e.key)) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.closest("input, textarea, select, [contenteditable=true], [role=dialog]") || t.closest('[role="grid"]'))) return;
      const first = Array.from({ length: 9 }, (_, i) => i).find((i) => !locked[i]);
      if (first === undefined) return;
      e.preventDefault();
      openCell(lastCell.current !== null && !locked[lastCell.current] ? lastCell.current : first, e.key);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canType, locked]);

  const [nameDraft, setNameDraft] = useState("");
  const cells: BoardCell[] = Array.from({ length: 9 }, (_, i) => ({ id: locked[i]?.id ?? null, pct: locked[i]?.pct ?? null, miss: missCell === i, hit: hitCell === i }));
  const block = pdkBlock(progress ?? getProgress());
  /** This difficulty's dailies (Normal's are keyed by the bare date, the others by "date:difficulty"). */
  const sameDifficulty = useMemo(
    () => Object.fromEntries(Object.entries(block.results).filter(([k]) => (difficulty === "normal" ? k.length === 10 : k.endsWith(`:${difficulty}`)))),
    [block.results, difficulty]
  );
  /** The rarity-coloured result: colours only, never a Pokémon. */
  const shareResult = (): PikadokuShareResult => ({
    game: "pikadoku",
    ...(mode === "weekly" && week ? { weekly: weekNumber(week) } : mode === "daily" && dailyDate ? { daily: connNumber(dailyDate) } : mode === "archive" && archive ? { daily: connNumber(archive.date), archive: true as const } : {}),
    difficulty: mode === "daily" ? difficulty : mode === "archive" && archive ? archive.difficulty : "normal",
    grid: rarityGrid((i) => !!locked[i], result?.pcts ?? Array.from({ length: 9 }, (_, i) => locked[i]?.pct ?? null)),
    ...(result?.score != null && { score: result.score }),
    ...(mode === "daily" && block.streak > 0 && { streak: block.streak }),
  });
  const shareText = () => {
    const r = shareResult();
    return pikadokuShareText(r, shareUrl(r, ts.locale), ts);
  };
  /** "Share this grid": a link that deals the same Unlimited grid, with this game's result to beat once it's over. */
  const challengeText = () => {
    if (!seed) return "";
    const mine = result ? { solved: result.solved, guesses: guesses.length } : null;
    // The link opens the page in this page's language.
    const url = `${window.location.origin}${localeHref("/pikadoku", t.locale).href}?c=${encodeChallenge({ seed, settings, result: mine })}`;
    return composeShare({ title: t("challenge.title"), score: mine ? challengeLabel(mine, t) : undefined, lines: [mine ? t("challenge.beatMe") : t("challenge.playMe")], url });
  };
  const verdict = result && challenge && mode === "practice" ? judgeChallenge({ solved: result.solved, guesses: guesses.length }, challenge) : null;

  const rankName = progress?.name ?? "";
  // The weekly theme as the page's language names it (the API sends English).
  const localTheme = weeklyInfo && local?.themes[themeIdFor(weeklyInfo.monday)];
  const weekly = weeklyInfo && localTheme ? { ...weeklyInfo, theme: localTheme.name, blurb: localTheme.blurb } : weeklyInfo;
  const heading =
    mode === "weekly" && week
      ? weekly
        ? t("heading.weeklyTheme", { n: weekNumber(week), theme: weekly.theme })
        : t("heading.weekly", { n: weekNumber(week) })
      : mode === "archive" && archive
        ? t("heading.archive", { n: connNumber(archive.date), diff: diffLabel(archive.difficulty) })
        : mode === "daily" && (dailyDate ?? initial?.serverDate)
          ? t("heading.daily", { n: connNumber((dailyDate ?? initial?.serverDate)!), diff: diffLabel(difficulty) })
          : t("heading.unlimited");
  const beatLabel = challenge ? challengeLabel(challenge, t) : "";

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className={cn("space-y-3 text-center sm:space-y-4", gameHeader.root)}>
          <div className={cn("space-y-1 sm:space-y-2", gameHeader.titles)}>
            <p className={cn("hud-label text-screen", gameHeader.kicker)} data-testid="pdk-title">
              {heading}
            </p>
            {/* A touch larger on phones (same line height): the title, painted with the HTML, outranks the nav logo as the page's largest paint. */}
            <h1 className={cn("font-display text-3xl font-bold uppercase tracking-tight min-[360px]:text-[2rem]/9 sm:text-5xl", gameHeader.h1)}>Pikadoku</h1>
            <p className="hidden text-sm text-muted-foreground sm:block">{t("subtitle")}</p>
          </div>
          <div className={cn("flex justify-center", gameHeader.modesRow)}>
            <div className={cn("flex justify-center rounded-md border border-foreground/15 bg-card p-0.5", gameHeader.modes)} role="radiogroup" aria-label={t("modes.label")}>
              {(
                [
                  { id: "daily", label: t("modes.daily"), title: t("modes.dailyTitle"), on: () => setMode("daily") },
                  { id: "practice", label: t("modes.unlimited"), title: t("modes.unlimitedTitle"), on: () => setMode("practice") },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={m.id === "daily" ? mode !== "practice" : mode === m.id}
                  title={m.title}
                  onClick={m.on}
                  data-testid={`pdk-mode-${m.id}`}
                  className={cn(
                    "rounded px-2.5 py-1.5 font-display text-xs sm:min-w-24 sm:px-4 sm:text-sm font-semibold uppercase tracking-wider transition-colors sm:min-w-24 sm:px-4",
                    gameHeader.mode,
                    (m.id === "daily" ? mode !== "practice" : mode === m.id) ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          {/* The tools under the modes, as in Pokédle and PokéConnections. */}
          <div className={cn("flex items-center justify-center gap-1", gameHeader.tools)} role="toolbar" aria-label={t("tools.label")}>
            <button type="button" className={iconButton} onClick={() => setSheet("howto")} aria-label={t("tools.howTo")} title={t("tools.howTo")}>
              <CircleHelp className="h-5 w-5" />
            </button>
            <button type="button" className={iconButton} onClick={() => setSheet("stats")} aria-label={t("tools.stats")} title={t("tools.stats")}>
              <BarChart3 className="h-5 w-5" />
            </button>
            <button type="button" className={cn(iconButton, mode === "practice" && !showSetup && "text-screen")} onClick={() => newPractice()} aria-label={t("tools.newGrid")} title={t("tools.newGrid")}>
              <Dices className="h-5 w-5" />
            </button>
            <button type="button" className={iconButton} onClick={duel.show} aria-haspopup="dialog" aria-label={dt("card.eyebrow")} title={dt("card.eyebrow")} data-testid="pdk-duel-open">
              <Swords className="h-5 w-5" />
            </button>
            <div className="relative flex items-center">
              <button type="button" className={cn(iconButton, showSetup && "bg-screen/10 text-foreground")} onClick={openSetup} aria-pressed={showSetup} aria-label={t("tools.settings")} title={t("tools.settings")} data-testid="pdk-settings">
                <Settings className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>

        {mode === "weekly" && weekly && (
          <p className="mx-auto max-w-md rounded-md border border-warning/50 bg-warning/10 px-3 py-2 text-center text-sm" data-testid="pdk-weekly">
            {t.rich("weeklyNote", { theme: weekly.theme, blurb: weekly.blurb, sunday: weekly.sunday, b: (c) => <b>{c}</b> })}
          </p>
        )}
        {mode === "archive" && archive && (
          <p className="mx-auto max-w-md rounded-md border border-screen/40 bg-screen/[0.06] px-3 py-2 text-center text-sm" data-testid="pdk-archive-note">
            {t("archiveNote", { n: connNumber(archive.date), date: archive.date, diff: diffLabel(archive.difficulty) })}
          </p>
        )}
        {showSetup && prefs && (
          <UnlimitedSetup settings={mySettings} onChange={(s) => patchPrefs({ settings: s })} onGenerate={(s) => (patchPrefs({ settings: s }), newPractice(s))} onBack={seed && grid ? () => setSetup(false) : undefined} problem={noBoard} />
        )}
        {!showSetup && (
          <>
        {mode === "practice" && challenge && (
          <p className="mx-auto max-w-md rounded-md border border-warning/50 bg-warning/10 px-3 py-2 text-center text-sm font-semibold" data-testid="pdk-challenge">
            {t("challenge.banner", { label: beatLabel })}
          </p>
        )}
        {mode === "practice" && (
          <p className="mx-auto max-w-md rounded-md border border-screen/40 bg-screen/[0.06] px-3 py-2 text-center text-sm" data-testid="pdk-unlimited">
            {t("unlimitedNote")}
            {settings.timer && (
              <b className="ml-2 inline-flex items-center rounded bg-foreground/10 px-1.5 font-display tabular-nums" data-testid="pdk-clock" aria-label={t("time")}>
                {clockText(elapsed)}
              </b>
            )}
          </p>
        )}

        {mode === "daily" && master && (
          <p className="mx-auto max-w-md rounded-md border border-warning/50 bg-warning/10 px-3 py-2 text-center text-sm font-semibold" data-testid="pdk-master">
            {t("master", { name: master })}
          </p>
        )}

        <div className="mx-auto grid max-w-xl grid-cols-4 items-center gap-2 rounded-md border border-foreground/15 bg-card px-2 py-2 text-center" aria-live="polite" data-testid="pdk-stats-bar">
          <button type="button" onClick={tapRank} disabled={mode !== "daily" && mode !== "weekly"} className="rounded px-1 hover:bg-primary/5 disabled:pointer-events-none" data-testid="pdk-uniq" aria-label={t("bar.rarityLabel")} title={t("bar.rarityTitle")}>
            <span className="hud-label block">{t("bar.rarity")}</span>
            <b className="block font-display text-xl tabular-nums leading-tight">{uniq ?? "–"}</b>
          </button>
          <span data-testid="pdk-filled">
            <span className="hud-label block">{t("bar.filled")}</span>
            <b className="block font-display text-xl tabular-nums leading-tight">
              {lockedCount}
              <span className="text-sm font-semibold text-muted-foreground">/9</span>
            </b>
          </span>
          <span data-testid="pdk-pp" aria-label={left === null ? t("bar.ppUnlimited") : t("bar.ppLeft", { left, pp })} title={t("bar.ppTitle")}>
            <span className="hud-label block">{t("bar.pp")}</span>
            <b className={cn("block font-display text-xl tabular-nums leading-tight", left !== null && left <= 2 && !over && "text-destructive")}>
              {left === null ? "∞" : left}
              {left !== null && <span className="text-sm font-semibold text-muted-foreground">/{pp}</span>}
            </b>
            {left !== null && pp <= 12 && <PpPips left={left} total={pp} />}
          </span>
          <Button type="button" variant="outline" size="sm" onClick={() => void giveUp()} disabled={busy || over || !grid} data-testid="pdk-giveup">
            <Flag className="h-4 w-4" aria-hidden /> {t("bar.giveUp")}
          </Button>
        </div>

        <PdkStatusBanners
          offline={!online}
          newPuzzle={newPuzzle}
          onNewPuzzle={() => today && setDailyDate(today)}
          failed={loadFailed ? (error ?? "Couldn't load the grid.") : null}
          onRetry={() => (setError(null), setReloadTick((n) => n + 1))}
        />
        {error && !grid && !loadFailed && (
          <p className="text-center text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        <PdkBoard grid={grid} cells={cells} names={names} onCell={openCell} onType={typeToSearch} disabled={over || busy || restoring || (loadFailed && guesses.length > 0)} />
        <GuessToast toast={toast} />
        {error && grid && !loadFailed && (
          <p className="text-center text-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        {!over && mode === "practice" && (
          <div className="flex flex-wrap justify-center gap-2" data-testid="pdk-unlimited-actions">
            {grid && <ShareButton getText={challengeText} kind="pikadoku-challenge" label={t("shareGrid")} variant="outline" size="sm" />}
            <Button type="button" variant="outline" size="sm" onClick={() => newPractice(settings)} data-testid="pdk-new-board">
              <Dices className="h-4 w-4" aria-hidden /> {t("newBoard")}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={openSetup} data-testid="pdk-change-settings">
              <SlidersHorizontal className="h-4 w-4" aria-hidden /> {t("changeSettings")}
            </Button>
          </div>
        )}
          </>
        )}

        <div className="space-y-2 text-center">
          <button type="button" onClick={() => setMoreOpen((o) => !o)} aria-expanded={moreOpen} data-testid="pdk-more" className="inline-flex items-center gap-1 rounded-md px-3 py-1 max-sm:min-h-10 max-sm:px-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground">
            {t("more")} <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", moreOpen && "rotate-180")} aria-hidden />
          </button>
          {moreOpen && (
            <div className="flex flex-wrap items-center justify-center gap-3" data-testid="pdk-more-panel">
              <div className="flex gap-1" role="radiogroup" aria-label={t("dailyDifficulty")}>
                {PDK_DIFFICULTIES.map((d) => (
                  <button
                    key={d}
                    type="button"
                    role="radio"
                    aria-checked={mode === "daily" && difficulty === d}
                    title={t(`diffHint.${d}`)}
                    data-testid={`pdk-diff-${d}`}
                    onClick={() => (patchPrefs({ difficulty: d }), setMode("daily"))}
                    className={cn("rounded border px-3 py-1 text-xs font-semibold uppercase tracking-wider", mode === "daily" && difficulty === d ? "border-primary bg-primary/15 text-foreground" : "border-foreground/15 text-muted-foreground hover:text-foreground")}
                  >
                    {diffLabel(d)}
                  </button>
                ))}
              </div>
              <button type="button" data-testid="pdk-mode-weekly" title={t("weeklyTitle")} onClick={() => setMode("weekly")} className={cn("rounded border px-3 py-1 max-sm:min-h-10 text-xs font-semibold uppercase tracking-wider", mode === "weekly" ? "border-primary bg-primary/15 text-foreground" : "border-foreground/15 text-muted-foreground hover:text-foreground")}>
                {t("weekly")}
              </button>
              <button type="button" onClick={() => setSheet("archive")} disabled={!today} data-testid="pdk-archive-btn" className={cn("inline-flex items-center gap-1 rounded border px-3 py-1 max-sm:min-h-10 text-xs font-semibold uppercase tracking-wider", mode === "archive" ? "border-primary bg-primary/15 text-foreground" : "border-foreground/15 text-muted-foreground hover:text-foreground disabled:opacity-40")}>
                <Archive className="h-3.5 w-3.5" aria-hidden /> {t("archive")}
              </button>
            </div>
          )}
        </div>

        {result && !showSetup && (
          <Card data-testid="pdk-result">
            <CardContent className="space-y-4 p-6 text-center">
              <p className="hud-label text-screen">{result.won ? t("result.complete") : t("result.cells", { n: result.solved })}</p>
              <p className="font-display text-3xl font-bold" data-testid="pdk-score">
                {result.score === null ? `${result.solved}/9` : t("result.score", { score: result.score })}
              </p>
              <p className="mx-auto max-w-sm text-xs text-muted-foreground">
                {result.score === null
                  ? t("result.off")
                  : t("result.explain")}
              </p>
              <RarityPreview grid={shareResult().grid} />
              {(mode === "daily" || mode === "weekly") && result.counted && (
                <div>
                  <Button type="button" variant="outline" size="sm" onClick={() => setShowRank((s) => !s)} data-testid="pdk-rank-btn">
                    {t("result.tapRank")}
                  </Button>
                  {showRank && (
                    <p className="mt-2 text-sm" data-testid="pdk-rank">
                      {result.rank ? (mode === "weekly" ? t("result.rankWeek", { position: result.rank.position, total: result.rank.total }) : t("result.rankToday", { position: result.rank.position, total: result.rank.total, diff: diffLabel(difficulty) })) : t("result.boardOff")}
                    </p>
                  )}
                </div>
              )}
              {mode === "daily" && block.streak > 0 && <StreakFlame streak={block.streak} best={block.best} />}
              <NewBadges badges={badges} />
              {(mode === "daily" || mode === "weekly") && result.counted && !rankName && (
                <form
                  className="mx-auto flex max-w-xs gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const n = nameDraft.trim();
                    if (!n) return;
                    setTrainerName(n);
                    finishing.current = false;
                    void finish(guesses, false, n);
                  }}
                >
                  <input value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} maxLength={24} placeholder={t("result.trainerName")} aria-label={t("result.trainerName")} className="min-w-0 flex-1 rounded-md border border-foreground/20 bg-card px-3 py-1.5 text-sm" />
                  <Button type="submit" size="sm">
                    {t("result.rankMe")}
                  </Button>
                </form>
              )}
              {verdict && challenge && (
                <p className="text-sm font-semibold" data-testid="pdk-challenge-result">
                  {verdict === "beat" ? t("challenge.beat", { label: beatLabel }) : verdict === "tied" ? t("challenge.tied", { label: beatLabel }) : t("challenge.lost", { label: beatLabel })}
                </p>
              )}
              <div className="flex flex-wrap justify-center gap-2">
                <ShareButton getText={shareText} kind="pikadoku" label={t("result.share")} size="lg" />
                <Button type="button" size="lg" variant="outline" onClick={duel.show} aria-haspopup="dialog" data-testid="pdk-result-duel">
                  <Swords className="h-4 w-4" aria-hidden /> {dt("card.eyebrow")}
                </Button>
                {mode === "practice" && <ShareButton getText={challengeText} kind="pikadoku-challenge" label={t("shareGrid")} variant="outline" data-testid="pdk-share-grid" />}
                {mode === "practice" && (
                  <Button type="button" onClick={() => newPractice(settings)} data-testid="pdk-new-board">
                    <Dices className="h-4 w-4" aria-hidden /> {t("newBoard")}
                  </Button>
                )}
                {mode === "practice" && (
                  <Button type="button" variant="ghost" onClick={openSetup} data-testid="pdk-change-settings">
                    <SlidersHorizontal className="h-4 w-4" aria-hidden /> {t("changeSettings")}
                  </Button>
                )}
              </div>
              {mode === "daily" && <NextPuzzleCountdown />}
              {mode === "daily" && <DailyEmailNudge />}
              {mode !== "practice" && (
                <Button type="button" variant="ghost" size="sm" onClick={() => newPractice()}>
                  <Dices className="h-4 w-4" aria-hidden /> {t("result.cantWait")}
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {/* Only once this device's progress is read (never in the HTML, so hydration matches). */}
        {mode === "daily" && progress && <PdkDailyStatsCard streak={block.streak} best={block.best} results={sameDifficulty} todayKey={storeKey} />}

        {result && !showSetup && <RevealGrid reveal={result.reveal} grid={grid} locked={locked} />}

        {(mode === "daily" || mode === "weekly") && (
          <section id="pdk-board" className="space-y-2" aria-label={t("leaderboard.label")} data-testid="pdk-board">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold uppercase sm:text-xl">{mode === "weekly" ? t("leaderboard.week", { theme: weekly?.theme ?? t("weekly") }) : t("leaderboard.today", { diff: diffLabel(difficulty) })}</h2>
              <div className="flex gap-1" role="tablist" aria-label={t("leaderboard.scope")}>
                {(["all", "friends"] as const).map((s) => (
                  <button key={s} type="button" role="tab" aria-selected={boardScope === s} onClick={() => setBoardScope(s)} className={cn("rounded border px-2.5 py-1 text-xs font-semibold uppercase", boardScope === s ? "border-primary bg-primary/15" : "border-foreground/15 text-muted-foreground")}>
                    {s === "all" ? t("leaderboard.all") : t("leaderboard.friends")}
                  </button>
                ))}
              </div>
            </div>
            {!board ? (
              <p className="flex items-center justify-center gap-2 py-3 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {t("loading")}
              </p>
            ) : board.signedIn === false ? (
              <p className="py-3 text-center text-sm text-muted-foreground">{t("leaderboard.signIn")}</p>
            ) : !board.rows ? (
              <p className="py-3 text-center text-sm text-muted-foreground">{t("leaderboard.off")}</p>
            ) : board.rows.length === 0 ? (
              <div className="py-3 text-center text-sm text-muted-foreground">
                {/* Two short lines rather than one paragraph: each is smaller than the title, so this late-arriving empty state never becomes the page's largest paint. */}
                <p>{t("leaderboard.empty")}</p>
                <p>{t("leaderboard.emptyHow")}</p>
              </div>
            ) : (
              <ol className="divide-y divide-foreground/10 rounded-md border border-foreground/10 text-sm">
                {board.rows.map((r, i) => (
                  <li key={i} className={cn("flex items-center gap-3 px-3 py-1.5", r.you && "bg-primary/10 font-semibold")}>
                    <span className="w-6 tabular-nums text-muted-foreground">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate">{r.name}</span>
                    <span className="tabular-nums">{r.solved}/9</span>
                    <span className="w-16 text-right tabular-nums">{r.score}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}
      </div>

      {picking !== null && grid && (
        <PdkPicker
          dex={dex}
          used={used}
          busy={busy}
          title={tb("board.cross", { row: labelOf(grid.rows[Math.floor(picking / 3)]), col: labelOf(grid.cols[picking % 3]) })}
          initialQuery={pickQuery}
          onPick={(p) => void pick(p)}
          onClose={closePicker}
        />
      )}
      {duel.open && (
        <DuelSheet onClose={duel.close}>
          <PikadokuDuelCard bare />
        </DuelSheet>
      )}
      {sheet === "archive" && today && (
        <PdkArchiveSheet
          today={today}
          archive={loadPdkArchive()}
          results={block.results}
          onPlay={(date, d) => {
            setSheet(null);
            setArchive({ date, difficulty: d });
            setMode("archive");
          }}
          onToday={(d) => {
            setSheet(null);
            patchPrefs({ difficulty: d });
            setMode("daily");
          }}
          onClose={() => setSheet(null)}
        />
      )}
      {(sheet === "howto" || howToPending) && (
        <div key={howToMount} className={sheet === "howto" ? "contents" : "howto-ssr"}>
          <PdkHowToSheet onClose={closeSheet} onNever={() => (patchPrefs({ seenHowTo: true }), closeSheet())} />
        </div>
      )}
      {sheet === "stats" && <PdkStatsSheet streak={block.streak} best={block.best} play={{ ...EMPTY_PDK_PLAY, ...progress?.pdkPlay }} results={block.results} onClose={() => setSheet(null)} />}
    </MotionConfig>
  );
}
