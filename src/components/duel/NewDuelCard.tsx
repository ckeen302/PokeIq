"use client";

import { cn } from "@/lib/utils";
import { useEffect, useId, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { Loader2, Swords, UserSearch, X } from "lucide-react";
import { saveSeat } from "@/lib/duel-seat";
import { setTrainerName, useProgress } from "@/lib/progress";
import { unlockAudio } from "@/lib/sound";
import { NAME_REJECTED, isCleanName } from "@/lib/name-filter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { clock } from "./clock";
import { useMatchmaking } from "./use-matchmaking";
import { HowItWorks } from "./HowItWorks";
import { useT } from "@/i18n/client";
import duel from "@/messages/duel";

/** Device time, ticking twice a second while `on`. */
function useTicker(on: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [on]);
  return now;
}

/**
 * "Duel a friend": opens a duel and goes to its lobby, where the share link
 * is. `body` is what the endpoint needs besides the trainer's name (the game,
 * a map, a quiz's mode and difficulty), and `children` the controls that pick
 * it. With `match` (the game and settings to search for), "Find an
 * opponent" pairs the trainer with someone searching for the same, no link
 * needed.
 */
export function NewDuelCard({
  flat,
  bare,
  onCreated,
  endpoint = "/api/duel",
  body,
  href,
  heading,
  blurb,
  match,
  info,
  children,
}: {
  endpoint?: string;
  body: Record<string, unknown>;
  /** The new duel's page. */
  href: (code: string) => string;
  heading: string;
  /** What the duel is: the first line behind "How it works" (the card itself shows only its heading, controls and button). */
  blurb: React.ReactNode;
  /** Matchmaking settings, e.g. { game: "geo", region }. */
  match?: Record<string, unknown>;
  children?: React.ReactNode;
  /** More of the explanation, behind the same "How it works" toggle. */
  info?: React.ReactNode;
  /** Inside a modal: no card of its own. */
  flat?: boolean;
  /** Inside a puzzle page's duel pop-up (DuelSheet): no card, padding or "Duel a friend" line of its own. */
  bare?: boolean;
  /** When given, a new room is handed here instead of opening its page (the modal shows its lobby). */
  onCreated?: (code: string) => void;
}) {
  const t = useT(duel);
  const Shell = bare ? "div" : Card;
  const router = useRouter();
  const progress = useProgress();
  const id = useId();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const finder = useMatchmaking(match);
  const now = useTicker(finder.searching);

  useEffect(() => {
    if (progress?.name && !name) setName(progress.name);
  }, [progress?.name, name]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!isCleanName(name)) return setError(NAME_REJECTED);
    unlockAudio();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, name }),
      });
      const data = (await res.json().catch(() => ({}))) as { code?: string; token?: string; error?: string };
      if (!res.ok || !data.code || !data.token) throw new Error(data.error ?? t("errors.request", { status: res.status }));
      saveSeat(data.code, data.token);
      if (!progress?.name) setTrainerName(name);
      if (onCreated) onCreated(data.code);
      else router.push(href(data.code));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("card.failed"));
      setBusy(false);
    }
  }

  return (
    // A puzzle page's duel pop-up (bare): no card of its own, nor its corner marks.
    <Shell className={bare ? undefined : flat ? "overflow-visible border-0 bg-transparent shadow-none" : "overflow-hidden border-primary/40"}>
      <form className="grid grid-cols-1 md:grid-cols-[1fr_auto]" onSubmit={create}>
        <CardContent className={bare ? "space-y-3 p-0 max-md:text-center md:space-y-2 md:pr-6" : "space-y-2 p-6 max-md:p-5"}>
          {/* In the pop-up, its title already says "Duel a friend". */}
          {!bare && (
            <p className="hud-label flex items-center gap-1.5 text-primary">
              <Swords className="h-3.5 w-3.5" aria-hidden /> {t("card.eyebrow")}
            </p>
          )}
          {/* In the pop-up on a phone, its title ("Duel a friend") is the only heading: the page already says which game. */}
          <p className={cn("font-display text-2xl font-bold uppercase max-md:text-xl max-md:leading-tight", bare && "max-md:hidden")}>{heading}</p>
          {children}
          <HowItWorks center={bare}>
            <p>{blurb}</p>
            {info}
            {match && <p>{t("card.match")}</p>}
          </HowItWorks>
          {(error ?? finder.error) && (
            <p role="alert" className="text-sm text-destructive">
              {error ?? finder.error}
            </p>
          )}
        </CardContent>
        <div className={cn("flex flex-col justify-center gap-2", bare ? "pt-5 md:w-64 md:pt-0" : "p-6 pt-0 max-md:px-5 max-md:pb-5 md:w-72 md:pt-6")}>
          <label htmlFor={id} className={cn("hud-label", bare && "max-md:text-center")}>
            {t("card.nameLabel")}
          </label>
          <input
            id={id}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            maxLength={24}
            required
            disabled={finder.searching}
            placeholder={t("card.namePlaceholder")}
            className="h-10 min-w-0 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {finder.searching ? (
            <div className="space-y-2 rounded-md border border-screen/40 bg-screen/[0.06] p-3 text-center" role="status">
              <p className="flex items-center justify-center gap-2 font-display text-sm font-semibold uppercase tracking-wider text-screen">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {t("card.searching")}
              </p>
              <p className="font-pixel text-xs tabular-nums text-muted-foreground">{clock(now - (finder.since ?? now))}</p>
              <Button type="button" size="sm" variant="ghost" onClick={finder.cancel}>
                <X className="h-3.5 w-3.5" aria-hidden /> {t("card.cancel")}
              </Button>
            </div>
          ) : (
            <>
              <Button type="submit" size="lg" disabled={busy || !name.trim()}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Swords className="h-4 w-4" aria-hidden />}
                {t("card.create")}
              </Button>
              {match && (
                <Button type="button" size="lg" variant="outline" disabled={busy || !name.trim()} onClick={() => (isCleanName(name) ? void finder.search(name.trim()) : setError(NAME_REJECTED))}>
                  <UserSearch className="h-4 w-4" aria-hidden /> {t("card.find")}
                </Button>
              )}
            </>
          )}
        </div>
      </form>
    </Shell>
  );
}
