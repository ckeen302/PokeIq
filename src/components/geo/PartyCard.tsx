"use client";

import { useEffect, useId, useState } from "react";
import { Crown, Heart, Loader2, LogIn, Users } from "lucide-react";
import { saveSeat } from "@/lib/duel-seat";
import { setTrainerName, useProgress } from "@/lib/progress";
import { unlockAudio } from "@/lib/sound";
import { NAME_REJECTED, isCleanName } from "@/lib/name-filter";
import { PARTY_CODE_RE, PARTY_DEFAULT_LIVES, PARTY_MAX_PLAYERS, PARTY_TEAM_HP, type PartyMode } from "@/lib/geo-party";
import type { GeoRegionInfo } from "@/lib/geo-types";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";
import { formatNumber } from "@/i18n/format";
import cards from "@/messages/guessr-cards";
import { PrimaryAction, Segmented, SetupSection } from "./SetupModal";

/**
 * Party's setup, as the body of the Party modal: open a private room (the host picks the game in its lobby) or join
 * one with its six-letter code. Once a room is created or joined it hands the code to the modal, which shows the lobby.
 */
export function PartyCard({ region, onRoom }: { region: GeoRegionInfo; onRoom: (code: string) => void }) {
  const t = useT(cards);
  const progress = useProgress();
  const nameId = useId();
  const codeId = useId();
  const [name, setName] = useState("");
  const [mode, setMode] = useState<PartyMode>("royale");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (progress?.name && !name) setName(progress.name);
  }, [progress?.name, name]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!isCleanName(name)) return setError(t.locale === "en" ? NAME_REJECTED : t("party.nameRejected"));
    unlockAudio();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/geo/party", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, region: region.id, mode }) });
      const data = (await res.json().catch(() => ({}))) as { code?: string; token?: string; error?: string };
      if (!res.ok || !data.code || !data.token) throw new Error(data.error ?? t("party.requestFailed", { status: res.status }));
      saveSeat(data.code, data.token);
      if (!progress?.name) setTrainerName(name);
      setBusy(false);
      onRoom(data.code);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("party.failed"));
      setBusy(false);
    }
  }

  function join(e: React.FormEvent) {
    e.preventDefault();
    const c = code.trim().toLowerCase();
    if (!PARTY_CODE_RE.test(c)) return setError(t("party.badCode"));
    setError(null);
    onRoom(c);
  }

  return (
    <div className="space-y-7">
      <form className="space-y-7" onSubmit={create} data-testid="geo-party-new">
        <SetupSection label={t("party.gameLabel")}>
          <Segmented<PartyMode>
            label={t("party.gameLabel")}
            value={mode}
            onChange={setMode}
            testId="geo-party-mode"
            columns={2}
            options={(["royale", "team"] as const).map((m) => ({
              value: m,
              label: (
                <span className="flex items-center gap-1.5">
                  {m === "royale" ? <Heart className="h-4 w-4" aria-hidden /> : <Users className="h-4 w-4" aria-hidden />}
                  {t(`party.modes.${m}`)}
                </span>
              ),
            }))}
          />
          <p className="text-sm leading-relaxed text-[#d9d2ff]/85 [.light_&]:text-[#5a4fa0]">
            {mode === "royale" ? t("party.royaleBlurb", { max: PARTY_MAX_PLAYERS, lives: PARTY_DEFAULT_LIVES }) : t("party.teamBlurb", { hp: formatNumber(PARTY_TEAM_HP, t.locale) })}
          </p>
          <p className="text-xs text-[#d9d2ff]/70 [.light_&]:text-[#6b5fb5]">{t("party.host")}</p>
        </SetupSection>

        <SetupSection label={t("party.nameLabel")}>
          <input
            id={nameId}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            maxLength={24}
            required
            placeholder={t("party.namePlaceholder")}
            data-testid="geo-party-name"
            className="min-h-12 w-full min-w-0 rounded-xl bg-[#0b0a18]/60 px-4 text-base text-white ring-1 ring-inset ring-white/15 placeholder:text-white/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9c0ff] [.light_&]:bg-white [.light_&]:text-[#1d1552] [.light_&]:ring-[#d4c9ff] [.light_&]:placeholder:text-[#8a80c0] [.light_&]:focus-visible:ring-[#4a3bb0]"
          />
        </SetupSection>

        {error && (
          <p role="alert" className="text-sm text-[#ffb3c7] [.light_&]:text-[#b0235a]">
            {error}
          </p>
        )}

        <PrimaryAction type="submit" disabled={busy || !name.trim()} testId="geo-party-create">
          {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Crown className="h-5 w-5" aria-hidden />}
          {t("party.create")}
        </PrimaryAction>
      </form>

      {/* Or join a room that a friend opened: its six-letter code. */}
      <form className="space-y-2.5 border-t border-white/10 pt-6 [.light_&]:border-[#d4c9ff]/70" onSubmit={join}>
        <label htmlFor={codeId} className="block font-display text-xs font-bold uppercase tracking-[0.12em] text-[#c9c0ff] [.light_&]:text-[#4a3bb0]">
          {t("party.code")}
        </label>
        <div className="flex gap-2">
          <input
            id={codeId}
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/[^a-z0-9]/gi, "").slice(0, 6));
              setError(null);
            }}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            placeholder="ABC123"
            data-testid="geo-party-code"
            className="min-h-12 min-w-0 flex-1 rounded-xl bg-[#0b0a18]/60 px-4 font-mono text-base uppercase tracking-[0.25em] text-white ring-1 ring-inset ring-white/15 placeholder:text-white/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9c0ff] [.light_&]:bg-white [.light_&]:text-[#1d1552] [.light_&]:ring-[#d4c9ff] [.light_&]:placeholder:text-[#8a80c0] [.light_&]:focus-visible:ring-[#4a3bb0]"
          />
          <button
            type="submit"
            disabled={code.length !== 6}
            className={cn(
              "flex min-h-12 shrink-0 items-center gap-2 rounded-xl px-5 font-display text-sm font-bold uppercase tracking-wide ring-1 ring-inset transition-colors disabled:opacity-40",
              "bg-white/[0.06] text-[#e6e0ff] ring-white/20 hover:bg-white/12 [.light_&]:bg-white [.light_&]:text-[#4a3bb0] [.light_&]:ring-[#4a3bb0]/40 [.light_&]:hover:bg-[#f3efff]",
            )}
          >
            <LogIn className="h-4 w-4" aria-hidden />
            {t("party.join")}
          </button>
        </div>
      </form>
    </div>
  );
}
