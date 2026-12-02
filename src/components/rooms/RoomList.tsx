"use client";

import Link from "@/components/ui/Link";
import { MessagesSquare, Users } from "lucide-react";
import { useState } from "react";
import { useVisiblePoll } from "@/lib/use-visible-poll";
import { ROOMS } from "@/lib/rooms";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";
import roomsNs from "@/messages/rooms";

/** The official rooms, with how many trainers are in each. */
export function RoomList() {
  const t = useT(roomsNs);
  const [counts, setCounts] = useState<Record<string, number>>({});
  useVisiblePoll(async () => {
    try {
      const res = await fetch("/api/rooms");
      if (res.ok) setCounts(((await res.json()) as { counts: Record<string, number> }).counts);
    } catch {
      // next time
    }
  }, 60_000);
  return (
    <ul className="grid gap-3 sm:grid-cols-2" data-testid="room-list">
      {ROOMS.map((r, i) => {
        // The first room is the main one: a full-width, bigger card.
        const main = i === 0;
        return (
          <li key={r.id} className={cn(main && "sm:col-span-2")}>
            <Link
              href={`/rooms/${r.id}`}
              className={cn(
                "hud flex h-full items-start gap-4 rounded-lg border bg-card hover:border-primary/60",
                main ? "border-primary/40 p-5 sm:p-6" : "p-4",
              )}
            >
              <span className={cn("screen icon-well flex shrink-0 items-center justify-center rounded-md text-screen", main ? "h-14 w-14 sm:h-16 sm:w-16" : "h-11 w-11")}>
                <MessagesSquare className={cn(main ? "h-7 w-7 sm:h-8 sm:w-8" : "h-5 w-5")} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-start justify-between gap-3">
                  <span className={cn("font-display font-bold uppercase leading-tight", main ? "text-2xl sm:text-3xl" : "text-lg")}>{t(`names.${r.id}` as never)}</span>
                  <span className="flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-xs tabular-nums text-muted-foreground">
                    <Users className="h-3 w-3" aria-hidden /> {counts[r.id] ?? 0}
                  </span>
                </span>
                <span className={cn("mt-1 block text-muted-foreground", main ? "text-base" : "text-sm")}>{t(`descriptions.${r.id}` as never)}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
