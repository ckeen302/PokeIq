"use client";

import Link from "@/components/ui/Link";
import { ArrowRight, Check, ChevronDown, ChevronRight, Fingerprint, ListChecks } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { QUIZ_PATH } from "@/lib/which-pokemon/path";
import { MODULE_INFO, PLAY_MODULES, moduleHref } from "@/lib/modes";
import { useT } from "@/i18n/client";
import { num } from "@/components/quiz/num";
import modesNs from "@/messages/quiz-modes";
import setupNs from "@/messages/quiz-setup";
import { useProgress } from "@/lib/progress";
import { ModeIcon } from "@/components/game/ModeIcon";

/** Each tile slides in a beat after the one before. In CSS, so the tiles paint with the page instead of waiting for the scripts. */
const ENTER = "animate-in fade-in-0 slide-in-from-left-3 fill-mode-both duration-300 ease-out";

interface Tile { key: string; href: string; title: string; description: string; icon: ReactNode; best?: number; testId?: string }

/** Quizzes outside the mode list, shown as the same tiles at its end (their words: the "quiz-setup" namespace's grid). */
const EXTRAS: Omit<Tile, "title" | "description">[] = [
  {
    key: "name-em-all",
    href: "/quiz/name-em-all",
    icon: <ListChecks className="relative z-[3] h-6 w-6" aria-hidden />,
    testId: "play-name-em-all",
  },
  {
    key: "which-pokemon",
    href: QUIZ_PATH,
    icon: <Fingerprint className="relative z-[3] h-6 w-6" aria-hidden />,
    testId: "play-which-pokemon-tile",
  },
];

/**
 * The order on the page: the quizzes most visitors are likely to pick first,
 * the more specialist ones last. A tile that isn't listed goes to the end.
 */
const ORDER = [
  "whos-that",
  "which-pokemon",
  "higher-lower",
  "name-em-all",
  "shiny",
  "zoom-reveal",
  "types",
  "cry",
  "mixed",
  "whose-team",
  "anime",
  "games",
  "dex",
  "competitive",
];
const rank = (key: string) => {
  const i = ORDER.indexOf(key);
  return i < 0 ? ORDER.length : i;
};

/**
 * One colour a row (the two tiles side by side), down the rainbow: seven rows, seven distinct hues. On a phone
 * (one column) that's two tiles of each colour in turn. Light mode darkens the icon's colour to read on white.
 */
const ROW_HUES = ["350 84% 60%", "24 95% 56%", "45 96% 52%", "145 63% 45%", "176 75% 42%", "212 90% 60%", "266 85% 68%"];
const rowHue = (i: number) => ROW_HUES[Math.floor(i / 2) % ROW_HUES.length];

/** Game-menu list of modes: ▶ cursor on hover, a colour stripe per row. */
export function ModeGrid() {
  const progress = useProgress();
  const t = useT(setupNs);
  const mt = useT(modesNs);
  const tiles = [
        ...PLAY_MODULES.map((id): Tile => {
          const info = MODULE_INFO[id];
          return {
            key: id,
            href: moduleHref(id),
            title: mt(`modules.${id}.title`),
            description: mt(`modules.${id}.description`),
            icon: <ModeIcon module={id} className="relative z-[3] h-6 w-6" />,
            best: progress?.best[`${id}:${info.defaultFormat}`],
          };
        }),
        ...EXTRAS.map((x): Tile => ({
          ...x,
          title: x.key === "name-em-all" ? t("grid.nameEmAll") : t("grid.whichPokemon"),
          description: x.key === "name-em-all" ? t("grid.nameEmAllLine") : t("grid.whichPokemonLine"),
        })),
      ]
        .sort((a, b) => rank(a.key) - rank(b.key));
  return (
    <>
    <QuizPicker tiles={tiles} />
    <div className="grid grid-cols-1 gap-3 max-md:hidden md:grid-cols-2">
      {tiles.map((tile, i) => (
        <div key={tile.key} className={ENTER} style={{ animationDelay: `${50 + i * 50}ms` }}>
          <Link
            href={tile.href}
            className="menu-item group flex h-full items-center gap-4 overflow-hidden rounded-lg border bg-card p-4 hover:border-screen/50 hover:bg-accent/40 max-md:gap-3"
            data-testid={tile.testId}
          >
            <span className="absolute inset-y-0 left-0 w-1" style={{ background: `hsl(${rowHue(i)})` }} aria-hidden />
            <span
              className="screen icon-well flex h-14 w-14 shrink-0 items-center justify-center rounded-md max-md:h-11 max-md:w-11 [color:hsl(var(--row))] [.light_&]:[color:color-mix(in_oklab,hsl(var(--row))_62%,black)]"
              style={{ "--row": rowHue(i) } as React.CSSProperties}
            >
              {tile.icon}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                {/* The link's name is its visible text: the title, then the description. */}
                <span className="hud-label max-md:hidden" aria-hidden>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="truncate font-display text-lg font-bold uppercase tracking-wide max-md:whitespace-normal max-md:text-base max-md:leading-tight">{tile.title}</span>
              </span>
              <span className="mt-0.5 block text-sm text-muted-foreground max-md:line-clamp-2">{tile.description}</span>
            </span>
            <span className="flex shrink-0 flex-col items-end gap-1">
              {tile.best ? <span className="hud-label text-screen">{t("grid.best", { score: num(tile.best, t.locale) })}</span> : null}
              <ChevronRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-foreground" />
            </span>
          </Link>
        </div>
      ))}
    </div>
    </>
  );
}

const hueVars = (i: number) => ({ "--row": rowHue(i) }) as React.CSSProperties;
const HUE_TEXT = "[color:hsl(var(--row))] [.light_&]:[color:color-mix(in_oklab,hsl(var(--row))_62%,black)]";

/** Phone: one card. A dropdown picks the quiz, the card shows it, Play starts it. */
function QuizPicker({ tiles }: { tiles: Tile[] }) {
  const t = useT(setupNs);
  const [sel, setSel] = useState(0);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const tile = tiles[sel];
  return (
    <section className="relative rounded-lg border bg-card p-5 md:hidden" style={hueVars(sel)} aria-label={t("grid.more")}>
      <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]" aria-hidden>
        <span className="absolute inset-x-0 top-0 h-1 bg-[hsl(var(--row))] transition-colors" />
        <span className="absolute -right-8 -top-10 h-40 w-40 rounded-full bg-[hsl(var(--row)/0.14)] blur-2xl" />
      </span>
      <div className="flex items-baseline justify-between">
        <span className="hud-label">{t("grid.more")}</span>
        <span className="hud-label text-muted-foreground">{num(sel + 1, t.locale)} / {num(tiles.length, t.locale)}</span>
      </div>
      <div ref={box} className="relative mt-2.5">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-haspopup="listbox"
          aria-expanded={open}
          className="flex w-full items-center gap-3 rounded-lg border bg-background/60 p-2.5 pr-3 text-left transition-colors [border-color:hsl(var(--row)/0.55)]"
          data-testid="quiz-picker"
        >
          <span className={`screen icon-well flex h-11 w-11 shrink-0 items-center justify-center rounded-md ${HUE_TEXT}`}>{tile.icon}</span>
          <span className="min-w-0 flex-1 font-display text-lg font-bold uppercase leading-tight tracking-wide">{tile.title}</span>
          <ChevronDown className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
        </button>
        {open ? (
          <ul role="listbox" aria-label={t("grid.pick")} className="absolute inset-x-0 top-[calc(100%+6px)] z-30 max-h-[min(62vh,30rem)] overflow-y-auto rounded-lg border bg-card p-1.5 shadow-2xl shadow-black/40 [.light_&]:shadow-black/15">
            {tiles.map((x, i) => (
              <li key={x.key} role="option" aria-selected={i === sel}>
                <button
                  type="button"
                  onClick={() => { setSel(i); setOpen(false); }}
                  className={`flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left ${i === sel ? "bg-[hsl(var(--row)/0.14)]" : "active:bg-accent"}`}
                  style={hueVars(i)}
                >
                  <span className={`screen icon-well flex h-8 w-8 shrink-0 items-center justify-center rounded-md [&_svg]:h-4 [&_svg]:w-4 ${HUE_TEXT}`}>{x.icon}</span>
                  <span className="min-w-0 flex-1 truncate text-[0.95rem] font-semibold">{x.title}</span>
                  {i === sel ? <Check className={`h-4 w-4 ${HUE_TEXT}`} aria-hidden /> : null}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <p className="mt-3 min-h-[2.5rem] text-sm text-muted-foreground">{tile.description}</p>
      <div className="mt-4 flex items-center gap-3">
        <Link href={tile.href} className={buttonVariants({ variant: "default" })} data-testid="quiz-picker-play">
          {t("grid.play")} <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
        {tile.best ? <span className="hud-label text-screen">{t("grid.best", { score: num(tile.best, t.locale) })}</span> : null}
      </div>
    </section>
  );
}
