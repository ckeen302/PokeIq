/* eslint-disable @next/next/no-img-element -- tiny static SVG */
import { cn } from "@/lib/utils";
import wordmarkDark from "@/assets/guessr/wordmark-straight-dark.svg";
import wordmarkLight from "@/assets/guessr/wordmark-straight-light.svg";

/** Brain + Poké Ball mark with the PokéIQ wordmark. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("group flex items-center gap-2.5", className)}>
      <img
        src="/logo.svg"
        alt=""
        width={32}
        height={32}
        className="h-8 w-8 drop-shadow-[0_0_10px_hsl(var(--primary)/0.45)] transition-transform duration-300 group-hover:rotate-[-12deg]"
      />
      <span className="font-display text-lg font-bold uppercase tracking-[0.08em] max-md:[body:has(#gh-hub)_&]:hidden">
        Poké<span className="text-primary">IQ</span>
      </span>
      {/* A phone on PokéGuessr's landing: the header carries the game's own name, so the page doesn't need a title row. */}
      <span aria-hidden className="hidden shrink-0 max-md:[body:has(#gh-hub)_&]:block">
        <img src={wordmarkDark.src} width={345} height={54} alt="" loading="lazy" className="h-auto w-[10.25rem] max-w-none [.light_&]:hidden" />
        <img src={wordmarkLight.src} width={345} height={54} alt="" loading="lazy" className="hidden h-auto w-[10.25rem] max-w-none [.light_&]:block" />
      </span>
    </span>
  );
}
