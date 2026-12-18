"use client";

import Link from "@/components/ui/Link";
import { MessagesSquare, Search, Users } from "lucide-react";
import { openFriends } from "@/lib/friends-client";
import { RoomChat } from "@/components/rooms/RoomChat";
import { useT } from "@/i18n/client";
import home from "@/messages/battle-home";
import rooms from "@/messages/rooms";

/**
 * The Main Lobby beside the battle box, as on Pokémon Showdown's home: the room's chat, with friends, the trainer
 * search and the other rooms a press away in its header. It fills the height its parent gives it.
 */
export function BattleLobby() {
  const t = useT(home);
  const r = useT(rooms);
  const btn = "inline-flex h-8 w-8 items-center justify-center rounded-md border text-muted-foreground transition-colors hover:border-screen/60 hover:text-foreground";
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border bg-card" data-testid="battle-lobby">
      <div className="flex items-center gap-2 border-b px-4 py-2.5">
        <h2 className="font-display text-base font-bold uppercase tracking-wide">{r("names.lobby")}</h2>
        <div className="ml-auto flex gap-1.5">
          <button type="button" onClick={() => openFriends("friends")} className={btn} title={t("secondary.friends")} aria-label={t("secondary.friends")} data-testid="home-friends">
            <Users className="h-4 w-4" aria-hidden />
          </button>
          <Link href="/users" className={btn} title={t("secondary.users")} aria-label={t("secondary.users")} data-testid="home-find-user">
            <Search className="h-4 w-4" aria-hidden />
          </Link>
          <Link href="/rooms" className={btn} title={t("allRooms")} aria-label={t("allRooms")} data-testid="home-rooms">
            <MessagesSquare className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
      <div className="min-h-0 flex-1">
        <RoomChat room="lobby" compact />
      </div>
    </div>
  );
}
