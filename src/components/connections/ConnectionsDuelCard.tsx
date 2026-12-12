"use client";

import { useMemo, useState } from "react";
import { CONN_DUEL_PENALTY_MS, pvpHref } from "@/lib/pvp-types";
import { CONN_MAX_MISTAKES, CONN_SIZES, type ConnSize } from "@/lib/connections/types";
import { NewDuelCard } from "@/components/duel/NewDuelCard";
import { DuelOption, DuelSegmented } from "@/components/duel/DuelOptions";
import { useT } from "@/i18n/client";
import cards from "@/messages/connections-cards";

const MATCH = { game: "connections" };

/**
 * "Duel a friend" on /pokeconnections: opens a PokéConnections race and goes to
 * its lobby, or finds an opponent searching right now.
 */
export function ConnectionsDuelCard({ bare }: { bare?: boolean } = {}) {
  const t = useT(cards);
  const [size, setSize] = useState<ConnSize>(4);
  const body = useMemo(() => ({ kind: "connections", size }), [size]);
  return (
    <NewDuelCard
      bare={bare}
      body={body}
      href={(code) => pvpHref("connections", code)}
      // Matchmaking pairs 4×4 boards only.
      match={size === 4 ? MATCH : undefined}
      heading={t("duel.heading")}
      blurb={t(size === 5 ? "duel.blurb5" : "duel.blurb4")}
      info={
        <>
          <p>{t("duel.rules", { seconds: CONN_DUEL_PENALTY_MS / 1000, mistakes: size === 5 ? 5 : CONN_MAX_MISTAKES })}</p>
          <p>{t("duel.fresh")}</p>
        </>
      }
    >
      <DuelOption label={t("duel.board")}>
        <DuelSegmented
          label={t("duel.boardAria")}
          testId="conn-duel-size"
          value={size}
          onChange={setSize}
          options={CONN_SIZES.map((n) => ({ value: n, label: `${n}×${n}`, title: t(n === 4 ? "duel.size4" : "duel.size5"), testId: `conn-duel-size-${n}` }))}
        />
      </DuelOption>
    </NewDuelCard>
  );
}
