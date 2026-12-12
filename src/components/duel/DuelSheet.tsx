"use client";

import { useCallback, useEffect, useState } from "react";
import { useT } from "@/i18n/client";
import duel from "@/messages/duel";
import { Sheet } from "@/components/pokedle/sheet";

/**
 * A puzzle page's "Duel a friend" as a pop-up (Pokédle, PokéConnections, Pikadoku): the duel setup opens over the
 * board from the toolbar or the result, and closing it leaves the player where they were. Phones get it as a bottom
 * sheet (the games' Sheet does that).
 */
export function DuelSheet({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  const t = useT(duel);
  return (
    <Sheet title={t("card.eyebrow")} onClose={onClose} wide centerTitle>
      <div data-testid="duel-sheet">{children}</div>
    </Sheet>
  );
}

const DUEL_HASH = /^#duel$/;

/**
 * Whether the duel pop-up is open. A link to the page's duel (e.g. /pokedle#duel) opens it; closing it drops the
 * hash, so a refresh or the back button doesn't open it again.
 */
export function useDuelSheet(hash: RegExp = DUEL_HASH) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const check = () => {
      if (hash.test(window.location.hash)) setOpen(true);
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, [hash]);
  const close = useCallback(() => {
    setOpen(false);
    if (hash.test(window.location.hash)) history.replaceState(null, "", window.location.pathname + window.location.search);
  }, [hash]);
  return { open, show: useCallback(() => setOpen(true), []), close };
}
