import Link from "@/components/ui/Link";
import { LAB_CSS } from "@/components/lab/lab-css";
import type { HubData, HubTool } from "./data";

type Vars = React.CSSProperties & Record<`--${string}`, string>;

/**
 * /tools: laid out like the 3D Lab (components/lab/LabPage.tsx), with its styles: a hero, then one row of equal cards (two to a row
 * below lg), sized so a desktop shows the whole page without scrolling. Every picture is pre-sized (plain <img>, no optimiser).
 */

/** The hero's picture: Tinkaton, Rotom and Klefki in the Tools workshop, by night and by day. Phones take a 16:9 copy (public/tools/phone). */
const HERO_ART = { dark: "/tools/hero-dark.webp", light: "/tools/hero-light.webp" } as const;
const PHONE = "(max-width: 639px)";

function ToolsHero({ title }: { title: string }) {
  return (
    <section
      className="lab-hero dark-scope relative -mx-4 -mt-8 overflow-hidden border-b border-screen/25 sm:mx-0 sm:mt-0 sm:rounded-2xl sm:border lg:h-[var(--lab-h)]"
      data-testid="tools-hero"
    >
      {/* As on the Lab: the picture above the title on a phone or tablet; from lg, on the hero's right, its left edge feathering into the title's side. */}
      <div className="lab-hero-art relative w-full max-sm:aspect-video sm:max-lg:aspect-[2.2/1] lg:absolute lg:inset-y-0 lg:right-0 lg:w-[max(68%,calc(var(--lab-h)*2.2))]" aria-hidden>
        {(["dark", "light"] as const).map((m) => (
          <picture key={m} className={m === "dark" ? "contents [.light_&]:hidden" : "hidden [.light_&]:contents"}>
            <source media={PHONE} srcSet={HERO_ART[m].replace("/tools/", "/tools/phone/")} />
            <img
              src={HERO_ART[m]}
              alt=""
              decoding="async"
              fetchPriority={m === "dark" ? "high" : undefined}
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          </picture>
        ))}
      </div>
      <div className="relative z-10 flex h-full items-center px-5 pb-10 pt-6 max-sm:px-4 max-sm:pb-5 max-sm:pt-4 sm:px-10 sm:pb-12 sm:pt-8 lg:py-0 lg:pl-14">
        <div className="space-y-4 max-sm:space-y-3">
          <p className="hud-label flex items-center gap-2 text-screen max-sm:hidden">
            <span className="led h-1.5 w-1.5 text-success" aria-hidden /> PokéIQ // {title}
          </p>
          <h1 className="lab-title font-display text-[2.6rem] font-bold uppercase leading-[0.9] tracking-tight sm:text-8xl">{title}</h1>
        </div>
      </div>
    </section>
  );
}

/** A tool's card, the Lab's card: its name and line on top, its picture (by night and by day) the bottom two thirds; on a phone, the picture above. The name's link covers the whole card. */
function ToolCard({ tool, priority }: { tool: HubTool; priority?: boolean }) {
  return (
    <article className="lab-card group relative" style={{ "--lab-accent": "var(--screen)" } as Vars} data-testid={tool.testId}>
      <div className="lab-glow flex h-full flex-col overflow-hidden rounded-lg border bg-card max-sm:overflow-visible max-sm:rounded-none max-sm:border-0 max-sm:bg-transparent max-sm:!shadow-none">
        <div className="screen dark-scope relative block aspect-[3/2] shrink-0 overflow-hidden max-sm:rounded-xl sm:order-last sm:flex-auto sm:aspect-[4/3]" aria-hidden>
          {(["", "-light"] as const).map((v) => {
            const src = tool.image.replace(".webp", `${v}.webp`);
            return (
              // eslint-disable-next-line @next/next/no-img-element -- pre-sized pictures, no optimiser needed
              <img
                key={v}
                src={src.replace(".webp", "-800.webp")}
                srcSet={`${src.replace(".webp", "-800.webp")} 800w, ${src} 1200w`}
                sizes="(min-width: 1344px) 322px, (min-width: 1024px) 25vw, 50vw"
                alt=""
                decoding="async"
                loading={priority && !v ? undefined : "lazy"}
                fetchPriority={priority && !v ? "high" : undefined}
                className={v ? "lab-kb absolute inset-0 hidden h-full w-full object-cover [.light_&]:block" : "lab-kb absolute inset-0 h-full w-full object-cover [.light_&]:hidden"}
              />
            );
          })}
        </div>
        <div className="lab-card-text flex flex-none flex-col gap-1 px-[1.1rem] pb-[0.95rem] pt-[0.85rem] max-sm:flex-1 max-sm:gap-1 max-sm:px-1 max-sm:pb-0 max-sm:pt-2">
          <h2 className="lab-card-title font-display text-[1.15rem] font-bold uppercase tracking-tight max-sm:text-base">
            <Link href={tool.href} className="group-hover:text-[color:hsl(var(--lab-accent))] after:absolute after:inset-0 after:z-[4]">{tool.title}</Link>
          </h2>
          <p className="lab-card-pitch text-[0.8125rem] leading-5 text-muted-foreground sm:min-h-10 max-sm:text-xs max-sm:leading-snug">{tool.subtitle}</p>
        </div>
      </div>
    </article>
  );
}

export function ToolsHub({ data }: { data: HubData }) {
  return (
    <div className="mx-auto max-w-[84rem] space-y-7 max-sm:space-y-5" data-testid="tools-page">
      <ToolsHero title={data.title} />
      <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-[1.1rem] lg:grid-cols-4" data-testid="tools-grid">
        {data.tools.map((tool, i) => (
          <ToolCard key={tool.href} tool={tool} priority={i < 2} />
        ))}
      </div>
      {/* Last, so the page's spacing doesn't push the hero down. */}
      <style>{LAB_CSS}</style>
    </div>
  );
}
