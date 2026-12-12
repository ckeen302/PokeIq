"use client";

import { useMemo } from "react";
import { DLE_DEFAULT_SETTINGS } from "@/lib/dle-format";
import { useT } from "@/i18n/client";
import board from "@/messages/pokedle-board";
import game from "@/messages/pokedle-game";
import { getDlePrefs, setDlePrefs, useDlePrefs } from "@/lib/dle-local";
import { DLE_DUEL_ROUNDS, DLE_DUEL_ROUND_MS, pvpHref } from "@/lib/pvp-types";
import { NewDuelCard } from "@/components/duel/NewDuelCard";
import { DuelOption, DuelSegmented } from "@/components/duel/DuelOptions";
import { DLE_ASSISTS } from "@/lib/dle-assist";
import { BookOpen } from "lucide-react";

/**
 * "Duel a friend" on /pokedle: opens a Pokédle duel and goes to its lobby.
 * The Pokédex level and the format and settings (the last ones picked, solo
 * or here) go with it: a friend's duel starts with them (the lobby can
 * change them), and "Find an opponent" only pairs trainers who picked the
 * same Pokédex level and format (Classic or Stats, each with its
 * standard rules: few queues, so they fill up).
 */
export function PokedleDuelCard({ bare }: { bare?: boolean } = {}) {
  const t = useT(game);
  const bt = useT(board);
  const prefs = useDlePrefs();
  const assist = prefs?.assist ?? "off";
  const settings = prefs?.settings ?? DLE_DEFAULT_SETTINGS;
  const format = settings.format === "squirdle" ? "squirdle" : "classic";
  const match = useMemo(() => ({ game: "pokedle", assist, format }), [assist, format]);
  const body = useMemo(() => ({ kind: "pokedle", assist, settings }), [assist, settings]);
  return (
    <NewDuelCard
      bare={bare}
      body={body}
      href={(code) => pvpHref("pokedle", code)}
      // Matchmaking plays every generation (one queue per level and format, so it fills up); pick generations and more in a duel with a friend.
      match={match}
      heading={t("duelCard.heading")}
      blurb={t("duelCard.blurb", { rounds: DLE_DUEL_ROUNDS, minutes: DLE_DUEL_ROUND_MS / 60_000 })}
      info={
        <>
          <p>{t("duelCard.info1")}</p>
          <p>{t("duelCard.info2")}</p>
        </>
      }
    >
      <div className="space-y-3 text-left">
        <DuelOption label={bt("settings.format")}>
          <DuelSegmented
            label={t("duelCard.format")}
            value={format}
            onChange={(f) => setDlePrefs({ settings: { ...getDlePrefs().settings, format: f } })}
            options={(["classic", "squirdle"] as const).map((f) => ({ value: f, label: bt(`format.${f}`) }))}
          />
        </DuelOption>
        <DuelOption label={bt("picker.pokedex")} icon={<BookOpen className="h-3.5 w-3.5" aria-hidden />}>
          <DuelSegmented label={t("duelCard.assist")} value={assist} onChange={(a) => setDlePrefs({ assist: a })} options={DLE_ASSISTS.map((a) => ({ value: a, label: bt(`assist.${a}.label`), title: bt(`assist.${a}.blurb`) }))} />
        </DuelOption>
      </div>
    </NewDuelCard>
  );
}
