import Image from "next/image";
import Link from "@/components/ui/Link";
import { HudHeading } from "@/components/game/HudHeading";
import { liveLabExperiences, type LabExperience } from "@/lib/lab";
import { cn } from "@/lib/utils";
import { LAB_CSS } from "./lab-css";
import { serverT } from "@/i18n/server";
import lab from "@/messages/lab";

/** How wide an experience's screenshot is drawn on its card: a quarter of the page's width from lg, half below it (two to a row, phones included). */
const CARD_IMAGE_SIZES = "(min-width: 1344px) 322px, (min-width: 1024px) 25vw, 50vw";
/** Phones take a pre-sized copy of each screenshot (828 px wide, scripts/lab-phone-sizes.ts), so the server resizes nothing for them. */
const PHONE = "(max-width: 639px)";
const phoneImage = (src: string) => src.replace(/^\/lab\//, "/lab/phone/");

/**
 * /lab: a hero, then a row of equal cards, one per 3D experience, sized so a desktop shows the whole
 * page without scrolling (the hero takes the height the cards leave). The previews are screenshots of
 * the real scenes drifting slowly (or, without one, a CSS animation): /lab itself never boots WebGL.
 */

type Vars = React.CSSProperties & Record<`--${string}`, string>;

export function LabPage() {
  const t = serverT(lab);
  const experiences = liveLabExperiences();
  // Two to a row (below lg) with an odd number of cards, one sits alone, centred instead of beside a gap: the one just above
  // the two history films when they close the grid (so they share the last row), otherwise the last.
  const filmsLast = experiences.at(-1)?.id === "world-history" && experiences.at(-2)?.id === "pokemon-story";
  const lone = experiences.length % 2 === 1 ? experiences.length - (filmsLast ? 3 : 1) : -1;
  return (
    <div className="mx-auto max-w-[84rem] space-y-7 max-sm:space-y-5" data-testid="lab-page">
      <LabHero />
      <section id="experiences" className="scroll-mt-20" aria-labelledby="lab-experiences">
        <HudHeading index={1} id="lab-experiences" title={t("experiences")} className="sr-only" />
        {/* One grid of equal cards: the same width, the same picture and the same height in every row. */}
        <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-[1.1rem] lg:grid-cols-4" data-testid="lab-grid">
          {experiences.map((e, i) => (
            <LabCard key={e.id} experience={e} priority={i === 0} lone={i === lone} />
          ))}
        </div>
      </section>
      {/* Last, so the page's spacing doesn't push the hero down. */}
      <style>{LAB_CSS}</style>
    </div>
  );
}

/** The hero's picture: the lab's research team (Gengar taking notes, Alakazam, Porygon scanning) studying a sleeping Mewtwo, by night and by day. */
const HERO_ART = { dark: "/lab/hero-dark.webp", light: "/lab/hero-light.webp" } as const;

function LabHero() {
  const t = serverT(lab);
  return (
    <section
      className="lab-hero dark-scope relative -mx-4 -mt-8 overflow-hidden border-b border-screen/25 sm:mx-0 sm:mt-0 sm:rounded-2xl sm:border lg:h-[var(--lab-h)]"
      data-testid="lab-hero"
    >
      {/* The scene: on a phone or tablet its own picture above the title; from lg, the whole picture at the card's height on its right
          (never narrower than two thirds of the card: a short window trims its top and bottom a little), its left edge feathering into
          the card beside the title. Night or day, as the theme is. */}
      <div className="lab-hero-art relative w-full max-sm:aspect-video sm:max-lg:aspect-[2.2/1] lg:absolute lg:inset-y-0 lg:right-0 lg:w-[max(68%,calc(var(--lab-h)*2.2))]" aria-hidden>
        {(["dark", "light"] as const).map((m) => (
          <picture key={m} className={m === "dark" ? "contents [.light_&]:hidden" : "hidden [.light_&]:contents"}>
            <source media={PHONE} srcSet={phoneImage(HERO_ART[m])} />
            <Image src={HERO_ART[m]} alt="" fill priority={m === "dark"} loading="eager" sizes="(min-width: 1184px) 1152px, 100vw" className="object-cover object-center" />
          </picture>
        ))}
      </div>
      <div className="relative z-10 flex h-full items-center px-5 pb-10 pt-6 max-sm:px-4 max-sm:pb-5 max-sm:pt-4 sm:px-10 sm:pb-12 sm:pt-8 lg:py-0 lg:pl-14">
        <div className="space-y-4 max-sm:space-y-3">
          <p className="hud-label flex items-center gap-2 text-screen max-sm:hidden">
            <span className="led h-1.5 w-1.5 text-success" aria-hidden /> {t("kicker")}
            <span className="rounded border border-primary/60 bg-primary/15 px-2 py-1 font-pixel text-[11px] uppercase leading-none tracking-wider text-primary" data-testid="lab-beta" title={t("betaTitle")}>{t("beta")}</span>
          </p>
          {/* Phones have no kicker line: the beta tag sits above the title. */}
          <p className="sm:hidden">
            <span className="rounded border border-primary/60 bg-primary/15 px-1.5 py-0.5 font-pixel text-[10px] uppercase leading-none tracking-wider text-primary" title={t("betaTitle")}>{t("beta")}</span>
          </p>
          <h1 className="lab-title font-display text-[2.6rem] font-bold uppercase leading-[0.9] tracking-tight sm:text-8xl">
            {t.rich("title", { b: (c) => <b>{c}</b> })}
          </h1>
        </div>
      </div>
    </section>
  );
}

function LabCard({ experience: e, priority, lone }: { experience: LabExperience; priority: boolean; lone?: boolean }) {
  const t = serverT(lab);
  const title = t(`cards.${e.id}.title`);
  return (
    <article className={cn("lab-card group relative", lone && "max-lg:col-span-2 max-lg:mx-auto max-lg:w-[calc(50%-0.55rem)]")} style={{ "--lab-accent": "var(--screen)" } as Vars} data-testid={`lab-card-${e.id}`}>
      <div className="lab-glow flex h-full flex-col overflow-hidden rounded-lg border bg-card max-sm:overflow-visible max-sm:rounded-none max-sm:border-0 max-sm:bg-transparent max-sm:!shadow-none">
        {/* From sm the picture is the card's bottom two thirds (4:3, growing to fill the row; the 16:9 screenshots lose a little at each side), under its text. On a phone, a 3:2 picture above it. */}
        <Link
          href={e.href}
          tabIndex={-1}
          aria-hidden
          className="screen dark-scope relative block aspect-[3/2] shrink-0 overflow-hidden max-sm:rounded-xl sm:order-last sm:flex-auto sm:aspect-[4/3]"
          data-testid={`lab-art-${e.id}`}
        >
          {e.image ? (
            // Phones take the screenshot's phone-sized file (no resizing on the server); bigger screens a resized copy.
            <>
              <picture className={cn(e.imageLight && "contents [.light_&]:hidden")}>
                <source media={PHONE} srcSet={phoneImage(e.image)} />
                <Image
                  src={e.image}
                  alt=""
                  fill
                  sizes={CARD_IMAGE_SIZES}
                  loading={priority ? "eager" : undefined}
                  fetchPriority={priority ? "high" : undefined}
                  className={cn("lab-kb", e.whole ? "object-contain" : "object-cover")}
                  style={e.whole && { backgroundColor: e.whole.dark }}
                />
              </picture>
              {/* In light mode, an experience with a light look of its own shows that instead. */}
              {e.imageLight && (
                <picture className="hidden [.light_&]:contents">
                  <source media={PHONE} srcSet={phoneImage(e.imageLight)} />
                  <Image src={e.imageLight} alt="" fill sizes={CARD_IMAGE_SIZES} className={cn("lab-kb", e.whole ? "object-contain" : "object-cover")} style={e.whole && { backgroundColor: e.whole.light }} />
                </picture>
              )}
            </>
          ) : e.id === "race" ? (
            <RacePreview />
          ) : null}
        </Link>
        {/* Its small line, its name and one short sentence. The name's link covers the whole card. */}
        <div className="lab-card-text flex flex-none flex-col gap-1.5 px-[1.1rem] pb-[0.95rem] pt-[0.85rem] max-sm:flex-1 max-sm:gap-1 max-sm:px-1 max-sm:pb-0 max-sm:pt-2">
          <p className="hud-label lab-accent truncate text-[9px] tracking-[0.1em] max-sm:order-2 max-sm:font-sans max-sm:text-xs max-sm:normal-case max-sm:leading-snug max-sm:tracking-normal max-sm:!text-muted-foreground">{t(`cards.${e.id}.kicker`)}</p>
          <div className="flex flex-col gap-1 max-sm:order-1">
            <h2 className="lab-card-title font-display text-[1.15rem] font-bold uppercase tracking-tight max-sm:text-base">
              <Link href={e.href} className="group-hover:text-[color:hsl(var(--lab-accent))] after:absolute after:inset-0 after:z-[4]" data-testid={`lab-open-${e.id}`}>{title}</Link>
            </h2>
            <p className="lab-card-pitch min-h-10 text-[0.8125rem] leading-5 text-muted-foreground max-sm:hidden">{t(`cards.${e.id}.short`)}</p>
          </div>
        </div>
      </div>
    </article>
  );
}

/** Pokémon Race until it has a screenshot: runners streaking down a night track. */
function RacePreview() {
  return (
    <span className="lab-track absolute inset-0 block" data-testid="lab-race-preview">
      <span className="lab-lanes" />
      <span className="lab-finish" />
      {[
        ["calc(50% - 5px)", "2.6s", "0s"],
        ["calc(64% - 5px)", "3.1s", "-0.8s"],
        ["calc(78% - 5px)", "2.8s", "-1.6s"],
      ].map(([top, d, delay]) => (
        <span key={top} className="lab-runner" style={{ top, "--d": d, animationDelay: delay } as Vars} />
      ))}
    </span>
  );
}
