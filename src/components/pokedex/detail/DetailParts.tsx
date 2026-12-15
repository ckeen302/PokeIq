/* eslint-disable @next/next/no-img-element -- thumbnails come pre-sized from /api/art */
import Link from "@/components/ui/Link";
import { BackButton } from "@/components/ui/BackButton";
import { artUrl } from "@/lib/pokemon/art";
import { typeColor } from "@/lib/pokemon/type-colors";
import { TypeBadge } from "../TypeBadge";
import { getLocale } from "@/i18n/server";
import { typeNames } from "@/lib/pokemon/dex-local";
import type { Pager, PagerLink } from "@/lib/dex/neighbours";
import { DexPager } from "./DexPager";
import { cn } from "@/lib/utils";
import { serverT } from "@/i18n/server";
import dexPager from "@/messages/dex-pager";

/**
 * Top of every Pokédex detail page: a back button to the list, then the
 * previous / next entry row (the same one the Pokémon pages use).
 */
export function DetailNav({
  tab,
  href = `/pokedex/${tab}`,
  label,
  pager,
  home,
}: {
  tab?: string;
  href?: string;
  label: string;
  pager?: Pager;
  home?: PagerLink;
}) {
  const t = serverT(dexPager);
  home ??= { href: "/pokedex", label: t("pokedex") };
  if (!pager?.prev && !pager?.next) {
    return (
      <nav className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <BackButton href={href} label={label} />
        <Link href={home.href} className="hover:text-foreground">
          {home.label}
        </Link>
      </nav>
    );
  }
  return (
    <div className="space-y-4">
      <BackButton href={href} label={label} />
      <DexPager prev={pager.prev} next={pager.next} center={home} words={{ nav: t("nav"), prev: t("prev"), next: t("next") }} />
    </div>
  );
}

/** Title card in the same HUD style as the Pokémon entry hero. */
export function DetailHero({
  kicker,
  title,
  children,
  media,
}: {
  kicker: string;
  title: string;
  children?: React.ReactNode;
  media?: React.ReactNode;
}) {
  return (
    <header className="hud flex flex-wrap items-center gap-5 rounded-lg border bg-card p-5 sm:p-6">
      {media}
      <div className="min-w-0 flex-1 space-y-3">
        <p className="hud-label text-screen">{kicker}</p>
        <h1 className={cn("break-words font-display text-[1.75rem] leading-9 font-bold uppercase tracking-tight sm:text-5xl", phoneTitleSize(title, !!media))}>{title}</h1>
        {children}
      </div>
    </header>
  );
}

/**
 * On a phone the title's longest word must fit the card: about 300px wide, or 200px beside an item's sprite
 * ("Kangaskhanite", "Electromorphosis"). A title whose word wouldn't fit at the usual size is a step or two smaller.
 */
function phoneTitleSize(title: string, media: boolean): string | false {
  const longest = Math.max(0, ...title.split(/\s+/).map((w) => w.length));
  const room = media ? 200 : 300;
  // The display font's capitals are about 0.6 of the font size wide.
  const fits = (px: number) => longest * 0.6 * px <= room;
  return fits(36) ? false : fits(30) ? "max-sm:text-3xl" : "max-sm:text-2xl";
}

export function StatBox({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-md border border-foreground/10 bg-shade/30 px-3 py-2">
      <div className="font-pixel text-[9px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="font-mono text-lg tabular-nums">{value}</div>
    </div>
  );
}

export interface SpeciesChip {
  id: number;
  slug: string;
  name: string;
  types: string[];
  note?: string;
}

/** Grid of Pokémon that link to their Pokédex entries. */
export function SpeciesGrid({ list }: { list: SpeciesChip[] }) {
  const locale = getLocale();
  const names = locale === "en" ? null : typeNames(locale);
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {list.map((p) => (
        <Link
          key={p.id}
          href={`/pokemon/${p.slug}`}
          className="group relative block overflow-hidden rounded-lg border bg-card transition-colors hover:border-screen/60"
        >
          <div className="flex h-[3px]" aria-hidden>
            <span className="flex-1" style={{ background: typeColor(p.types[0]) }} />
            <span className="flex-1" style={{ background: typeColor(p.types[1] ?? p.types[0]) }} />
          </div>
          <div className="flex items-center gap-2 p-2 max-md:gap-1.5">
            <img src={artUrl(p.id, 96)} alt="" loading="lazy" decoding="async" width={48} height={48} className="h-12 w-12 shrink-0 object-contain max-md:h-10 max-md:w-10" />
            <div className="min-w-0 space-y-1">
              <div className="truncate font-display text-sm font-bold uppercase tracking-wide group-hover:text-screen max-md:tracking-normal max-md:whitespace-normal max-md:leading-tight">{p.name}</div>
              <div className="flex flex-wrap gap-1">
                {p.types.map((t) => (
                  <TypeBadge key={t} type={t} size="sm" label={names?.[t]} />
                ))}
              </div>
              {p.note && <div className="truncate font-pixel text-[9px] uppercase tracking-wider text-muted-foreground">{p.note}</div>}
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}

/**
 * A list page's title block. The Pokédex sections (Moves, Types...) pass no `back`: they are siblings of the Pokédex page,
 * reached with its SECTION menu, so they get no Back button and their title sits exactly where the Pokédex page's does
 * (switching sections doesn't make the page jump). Pages under another page pass `back`.
 */
export function ListHeader({ kicker, title, accent, blurb, back }: { kicker: string; title: string; accent: string; blurb: string; back?: { href: string; label?: string } }) {
  return (
    <div className="space-y-2 text-center">
      {back && (
        <div className="text-left">
          <BackButton href={back.href} label={back.label} />
        </div>
      )}
      <p className="hud-label max-md:hidden text-screen">{kicker}</p>
      <h1 className="font-display text-[1.75rem] leading-9 font-bold uppercase tracking-tight sm:text-5xl">
        {title}
        <span>{accent}</span>
      </h1>
      <p className="mx-auto max-w-2xl text-muted-foreground">{blurb}</p>
    </div>
  );
}
