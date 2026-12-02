"use client";

import { useState } from "react";
import { Check, Copy, Crown, Loader2, LogIn } from "lucide-react";
import { useDuel } from "@/components/duel/use-duel";
import { NAME_REJECTED, isCleanName } from "@/lib/name-filter";
import { PARTY_MAX_PLAYERS, PARTY_TEAM_MAX, partyPath, type PartyView } from "@/lib/geo-party";
import type { GeoRegionInfo } from "@/lib/geo-types";
import { unlockAudio } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";
import partyNs from "@/messages/guessr-party";
import { mapName, type GuessrNames } from "./duel-names";
import { seatColor } from "./PartyParts";
import { PrimaryAction, SetupSection } from "./SetupModal";

/**
 * A party room's lobby, shown inside the setup's modal once a room is created or joined: the room code (with a copy
 * button), who is in it, and Start for the host once there are enough trainers. It reads the same room the party
 * page does, so a player who opens the link later lands in the same lobby.
 */
export function PartyRoomLobby({
  code,
  regions,
  names,
  onLeave,
}: {
  code: string;
  regions: GeoRegionInfo[];
  names?: GuessrNames;
  onLeave: () => void;
}) {
  const t = useT(partyNs);
  const { view, error, busy, act, join, gone } = useDuel<PartyView>(`/api/geo/party/${code}`, code);
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (gone) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {gone}
      </p>
    );
  }
  if (!view) {
    return (
      <div className="flex justify-center py-10" role="status" aria-label={t("lobby.waitHost")}>
        <Loader2 className="h-6 w-6 animate-spin text-[#c9c0ff] [.light_&]:text-[#4a3bb0]" aria-hidden />
      </div>
    );
  }

  const me = view.you;
  const host = me !== null && view.host === me;
  const seated = me !== null;
  const team = view.settings.mode === "team";
  const map = regions.find((r) => r.id === view.settings.region);
  const url = `${typeof window !== "undefined" ? window.location.origin : ""}${partyPath(view.code)}`;
  const blocked = team
    ? [0, 1].some((k) => !view.players.some((p) => p.team === k))
      ? t("lobby.needTeams")
      : [0, 1].some((k) => view.players.filter((p) => p.team === k).length > PARTY_TEAM_MAX)
        ? t("lobby.teamMax", { n: PARTY_TEAM_MAX })
        : null
    : view.players.length < 2
      ? t("lobby.needMore")
      : null;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function submitName(e: React.FormEvent) {
    e.preventDefault();
    if (!isCleanName(name)) return setNameError(t.locale === "en" ? NAME_REJECTED : t("lobby.nameRejected"));
    setNameError(null);
    await join(name.trim());
  }

  async function leave() {
    if (await act({ action: "leave" })) onLeave();
  }

  return (
    <div className="space-y-7" data-testid="party-room-lobby">
      {/* The room code, large, with the link to copy. */}
      <SetupSection label={t("lobby.room")}>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#1b1550]/55 p-4 ring-1 ring-inset ring-white/10 [.light_&]:bg-[#f3efff] [.light_&]:ring-[#d4c9ff]">
          <p className="font-mono text-3xl font-bold tracking-[0.3em] text-white tabular-nums [.light_&]:text-[#1d1552] sm:text-4xl" data-testid="party-room-code" aria-label={view.code.toUpperCase()}>
            {view.code.toUpperCase()}
          </p>
          <button
            type="button"
            onClick={() => void copyLink()}
            data-testid="party-room-copy"
            className="flex min-h-11 items-center gap-2 rounded-xl bg-white/[0.08] px-4 font-display text-sm font-bold uppercase tracking-wide text-white ring-1 ring-inset ring-white/15 transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9c0ff] [.light_&]:bg-white [.light_&]:text-[#4a3bb0] [.light_&]:ring-[#d4c9ff] [.light_&]:hover:bg-[#f3efff] [.light_&]:focus-visible:ring-[#4a3bb0]"
          >
            {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
            {copied ? t("lobby.copied") : t("lobby.copy")}
          </button>
        </div>
        <p className="text-sm text-[#d9d2ff]/85 [.light_&]:text-[#5a4fa0]">
          {map ? mapName(map, names) : view.settings.region} · {t(`modes.${view.settings.mode}`)}
        </p>
      </SetupSection>

      {/* Who is in: a row per trainer, the host crowned. */}
      <SetupSection label={t("lobby.trainers")} hint={<span className="font-semibold tabular-nums">{view.players.length}/{team ? PARTY_TEAM_MAX * 2 : PARTY_MAX_PLAYERS}</span>}>
        <ul className="space-y-2" data-testid="party-room-players">
          {view.players.map((p, seat) => (
            <li key={seat} className="flex min-h-11 items-center gap-3 rounded-xl bg-white/[0.06] px-3.5 py-2 ring-1 ring-inset ring-white/10 [.light_&]:bg-white [.light_&]:ring-[#d4c9ff]">
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: seatColor(view, seat) }} aria-hidden />
              <span className="min-w-0 flex-1 truncate font-semibold text-white [.light_&]:text-[#1d1552]">{p.name}</span>
              {seat === me && <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-[#d9d2ff] [.light_&]:bg-[#ece7ff] [.light_&]:text-[#4a3bb0]">{t("you")}</span>}
              {seat === view.host && (
                <span className="flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-[#ffd27a] [.light_&]:text-[#8a5a00]">
                  <Crown className="h-3.5 w-3.5" aria-hidden />
                  {t("lobby.host")}
                </span>
              )}
            </li>
          ))}
        </ul>
        {!seated && (
          <form className="flex flex-col gap-2 pt-3 sm:flex-row" onSubmit={submitName}>
            <label htmlFor={`party-room-name-${code}`} className="sr-only">
              {t("lobby.nameLabel")}
            </label>
            <input
              id={`party-room-name-${code}`}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setNameError(null);
              }}
              maxLength={24}
              required
              placeholder={t("lobby.namePlaceholder")}
              className="min-h-11 min-w-0 flex-1 rounded-xl bg-[#0b0a18]/60 px-4 text-base text-white ring-1 ring-inset ring-white/15 placeholder:text-white/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9c0ff] [.light_&]:bg-white [.light_&]:text-[#1d1552] [.light_&]:ring-[#d4c9ff] [.light_&]:placeholder:text-[#8a80c0]"
            />
            <button
              type="submit"
              disabled={busy || !name.trim()}
              className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#c9c0ff] px-5 font-display text-sm font-bold uppercase tracking-wide text-[#1d1552] transition-colors hover:bg-[#d9d2ff] disabled:opacity-50 [.light_&]:bg-[#4a3bb0] [.light_&]:text-white [.light_&]:hover:bg-[#3d2f9a]"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <LogIn className="h-4 w-4" aria-hidden />}
              {t("lobby.joinParty")}
            </button>
          </form>
        )}
        {nameError && (
          <p role="alert" className="pt-2 text-sm text-[#ffb3c7] [.light_&]:text-[#b0235a]">
            {nameError}
          </p>
        )}
      </SetupSection>

      {/* The action: Start for the host once the room is ready; everyone else waits for it. */}
      <div className="space-y-3">
        {(blocked || error) && (
          <p role="status" className={cn("text-sm", error ? "text-[#ffb3c7] [.light_&]:text-[#b0235a]" : "text-[#d9d2ff]/85 [.light_&]:text-[#5a4fa0]")}>
            {error ?? blocked}
          </p>
        )}
        {host ? (
          <PrimaryAction onClick={() => { unlockAudio(); void act({ action: "start" }); }} disabled={busy || !!blocked} testId="party-room-start">
            {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : null}
            {t("lobby.start")}
          </PrimaryAction>
        ) : seated ? (
          <p className="text-center text-sm text-[#d9d2ff]/85 [.light_&]:text-[#5a4fa0]">
            {t("lobby.waitHost")}
          </p>
        ) : null}
        {seated && (
          <button
            type="button"
            onClick={() => void leave()}
            disabled={busy}
            className="mx-auto flex min-h-11 items-center justify-center rounded-xl px-4 text-sm font-semibold text-[#d9d2ff] underline-offset-4 hover:text-white hover:underline disabled:opacity-50 [.light_&]:text-[#4a3bb0] [.light_&]:hover:text-[#1d1552]"
          >
            {t("lobby.leaveParty")}
          </button>
        )}
      </div>
    </div>
  );
}
