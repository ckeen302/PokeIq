"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "@/components/ui/Link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Flame, Pencil, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAccount } from "@/lib/account";
import { useGeoNames } from "@/lib/geo-i18n-client";
import { Avatar3D, type TrainerPose } from "@/components/trainer3d/Avatar3D";
import { TRAINER_PRESETS, presetTrainer } from "@/lib/trainer/presets";
import { useT } from "@/i18n/client";
import { formatNumber } from "@/i18n/format";
import geoSolo from "@/messages/geo-solo";
import huntNs from "@/messages/hunt";
import avatarNs from "@/messages/avatar";
import creatorNs from "@/messages/trainer-creator";
import { HowToHelpButton } from "./GeoHowToButton";
import { SocialBubbles } from "@/components/home/SocialBubbles";
import { HubGlobe, HUB_GLOBE_FRAC } from "./hub-globe/HubGlobe";
// Every mode's emblem, one family: modelled and lit in three.js for PokéIQ, rendered to stills.
import dailyEmblem from "@/assets/guessr/emblems/daily.webp";
import streakEmblem from "@/assets/guessr/emblems/streak.webp";
import huntEmblem from "@/assets/guessr/emblems/hunt.webp";
import duelsEmblem from "@/assets/guessr/emblems/duels.webp";
import rankedEmblem from "@/assets/guessr/emblems/ranked.webp";
import partyEmblem from "@/assets/guessr/emblems/party.webp";
// A mode drawn as a whole card: its scene and its name in one picture, one for each theme.
import classicCardDark from "@/assets/guessr/cards/classic-dark.webp";
import classicCardLight from "@/assets/guessr/cards/classic-light.webp";
import duelsCardDark from "@/assets/guessr/cards/duels-dark.webp";
import duelsCardLight from "@/assets/guessr/cards/duels-light.webp";
import rankedCardDark from "@/assets/guessr/cards/ranked-dark.webp";
import rankedCardLight from "@/assets/guessr/cards/ranked-light.webp";
import explorerDark from "@/assets/guessr/cards/explorer-dark.webp";
import explorerLight from "@/assets/guessr/cards/explorer-light.webp";
import dailyCardDark from "@/assets/guessr/cards/daily-dark.webp";
import dailyCardLight from "@/assets/guessr/cards/daily-light.webp";
import huntCardDark from "@/assets/guessr/cards/hunt-dark.webp";
import huntCardLight from "@/assets/guessr/cards/hunt-light.webp";
import partyCardDark from "@/assets/guessr/cards/party-dark.webp";
import partyCardLight from "@/assets/guessr/cards/party-light.webp";
import { MODE_ART, type ModeArt } from "./mode-art";

const DAILY_PIC = { dark: dailyCardDark, light: dailyCardLight };

/** Who stands on the globe until a player makes their own 3D trainer (and for visitors): the creator's first look. */
const STAND_IN = presetTrainer(TRAINER_PRESETS[0]);

/**
 * The top of the PokéGuessr hub, after GeoGuessr's home screen: space, the Pokémon world rising from the bottom and
 * turning (the World globe's own, live; drag it to spin it), the player's trainer standing on it (their 3D
 * trainer, else their avatar's Pokémon; signed out, nothing), the Daily and the single-player modes down the left and
 * the multiplayer modes down the right. On a phone: the Daily at the top, every other mode in a row along the bottom.
 * One set of cards serves both layouts.
 */

type Warm = { onPointerEnter(): void; onFocus(): void };

export interface HubTopData {
  /** "#40", once the page knows today's date. */
  dailyNum: string | null;
  dailyMap: string | null;
  dailyPlayed: boolean;
  /** A game is open over the hub. */
  covered?: boolean;
  dailyScore?: number;
  dailyResume: boolean;
  onDaily(): void;
  /** The finished Daily's result, when it's saved here. */
  onDailyResult?: () => void;
  dailyWarm?: Warm;
  classicMap: string;
  classicBest?: number;
  soloOpen: boolean;
  onClassic(): void;
  /** Pokémon Hunt's setup is open on the page (its tile opens it in place, as Classic's does). */
  huntOpen: boolean;
  onHunt(): void;
  regionStreakBest: number;
  onDuels(): void;
  onRanked(): void;
  onParty(): void;
  loading: boolean;
  /** The Daily's streak today (0: none) and the last seven days, oldest first. */
  streak: number;
  /** This week, Monday to Sunday: the days PokéGuessr was played (any mode), today, and the days still to come. */
  days: { date: string; played: boolean; today: boolean; future: boolean }[];
}

/**
 * Every card's face, the Daily's and each mode's alike: a slab of purple lit along its top edge, a faint dot grain
 * over it.
 */
const FACE = cn(
  // By night: a deep violet face, a soft sheen across its top, a faint dot grain.
  "bg-[radial-gradient(120%_85%_at_50%_-25%,rgb(255_255_255/0.2),transparent_55%),radial-gradient(rgb(255_255_255/0.06)_1px,transparent_1.5px),linear-gradient(180deg,#5747d2_0%,#4233ab_55%,#31258a_100%)] [background-size:100%_100%,9px_9px,100%_100%]",
  "shadow-[inset_0_2px_0_rgb(255_255_255/0.24),0_10px_24px_rgb(0_0_0/0.5)] ring-1 ring-white/10",
  // By day: the same face in white and lavender, so it sits on the light page like it belongs.
  "[.light_&]:bg-[radial-gradient(120%_85%_at_50%_-25%,rgb(255_255_255/0.95),transparent_55%),radial-gradient(rgb(90_70_210/0.08)_1px,transparent_1.5px),linear-gradient(180deg,#ffffff_0%,#f3efff_55%,#e6dfff_100%)]",
  "[.light_&]:shadow-[inset_0_2px_0_rgb(255_255_255/1),0_10px_26px_rgb(70_50_170/0.2)] [.light_&]:ring-[#d4c9ff]",
);
export const CARD = cn("rounded-2xl", FACE);
/** A section's name as a tab on top of its first card. */
export const TAB =
  "inline-flex items-center rounded-t-xl bg-[#4a3bb0] px-3.5 pb-1 pt-1.5 font-display text-[11px] font-bold uppercase italic leading-none tracking-[0.08em] text-[#d9d2ff] shadow-[inset_0_2px_0_rgb(255_255_255/0.2)] ring-1 ring-white/10 md:text-xs [.light_&]:bg-white [.light_&]:text-[#4a3bb0] [.light_&]:ring-[#d4c9ff] [.light_&]:shadow-[0_-2px_10px_rgb(70_50_170/0.08)]";
const TITLE =
  "font-display font-bold uppercase italic leading-none tracking-wide text-white [text-shadow:0_2px_0_#120f24]";

/** What a hovered mode points at on the globe: one region (an atlas name), or the whole world. */
export type HubFocus = string | "world" | null;

/** The landing's CSS: the trainer and world sizing (wider than a phone), then the motion, all of it off for reduced motion (the end states are the resting ones). */
const MOTION = `
/*
 * Wider than a phone, the trainer and the world are sized as one: the trainer is 0.44 of the planet's diameter and
 * stands on it (its feet 0.1 of its height into the planet's top), and the planet's glow reaches 0.125 of a diameter
 * past its edge (the globe's box is 1 / HUB_GLOBE_FRAC = 1.25 diameters). Trainer and planet
 * are 1.396 diameters tall, and the slim Explore button (--eh) sits --eg under them. Together they fill the band from
 * just under the title (--fit-top) to 2.4rem above the landing's foot (the landing is 100svh less 7rem, 4rem from lg),
 * centred in it when the width is what limits the planet.
 */
@media (min-width: 768px) {
  .gh-fit {
    --fit-top: calc(min(3vh, 2rem) + 6rem);
    --eh: 2.5rem;
    --eg: 1.25rem;
    --fit-band: calc(100svh - 7rem - var(--fit-top) - 2.4rem - var(--eh) - var(--eg));
    --gd: min(44vw, calc(100vw - 2 * (var(--side) + var(--cw) + 3rem)), calc(var(--fit-band) / 1.396));
    --ah: calc(var(--gd) * 0.44);
    --gt: calc(var(--fit-top) + (var(--fit-band) - var(--gd) * 1.396) / 2 + var(--ah) * 0.9);
  }
}
@media (min-width: 1024px) {
  .gh-fit { --fit-band: calc(100svh - 4rem - var(--fit-top) - 2.4rem - var(--eh) - var(--eg)); }
}
/* The Explore button: slim, no picture, in the cards' own colours by night and by day. */
.gh-go { display: inline-flex; align-items: center; gap: .5rem; height: var(--eh); padding: 0 1.1rem 3px 1.25rem; border-radius: 999px; white-space: nowrap; color: #fff; font-size: .9rem; font-weight: 700; font-style: italic; letter-spacing: .04em; text-transform: uppercase; text-shadow: 0 1px 0 rgb(16 9 58 / .6); background: linear-gradient(165deg, #7064d4 0%, #5446bd 40%, #3d2f9c 100%);
  box-shadow: inset 0 1.5px 0 rgb(255 255 255 / .3), inset 0 0 0 1px rgb(255 255 255 / .09), inset 0 -3px 0 #1a1250, 0 0 0 1px #130d3c, 0 8px 16px -8px rgb(0 0 0 / .75); transition: transform .2s ease-out, box-shadow .2s ease-out }
.light .gh-go { color: #1d1552; text-shadow: none; background: linear-gradient(165deg, #fff 0%, #f8f6fe 40%, #e9e2ff 100%); box-shadow: inset 0 1.5px 0 #fff, inset 0 0 0 1px rgb(124 104 230 / .16), inset 0 -3px 0 #c5b8fb, 0 0 0 1px #b9abf3, 0 8px 16px -8px rgb(70 50 170 / .4) }
.gh-go svg { width: 1rem; height: 1rem; transition: transform .2s ease-out }
.gh-go:hover { transform: translateY(-1px); filter: brightness(1.12) }
.light .gh-go:hover { filter: none; background: #fff }
.gh-go:hover svg { transform: translateX(3px) }
.gh-go:active { transform: translateY(1px) }
.gh-go:focus-visible { outline: 3px solid #ffd23c; outline-offset: 3px }
@keyframes gh-rise { from { transform: translateY(14%) scale(.94); opacity: 0 } to { transform: none; opacity: 1 } }
@keyframes gh-drop {
  0% { transform: translateY(-45vh); opacity: 0 }
  8% { opacity: 1 }
  55% { transform: translateY(0) scaleY(1) }
  62% { transform: translateY(0) scale(1.05, .9) }
  74% { transform: translateY(-7%) scale(.98, 1.03) }
  86% { transform: translateY(0) scale(1.02, .97) }
  93% { transform: translateY(-1.5%) }
  100% { transform: none }
}
@keyframes gh-shadow { 0%, 45% { transform: scale(.2); opacity: 0 } 62% { transform: scale(1.15); opacity: 1 } 100% { transform: none; opacity: 1 } }
@keyframes gh-in-l { from { transform: translateX(-2.5rem); opacity: 0 } to { transform: none; opacity: 1 } }
@keyframes gh-in-r { from { transform: translateX(2.5rem); opacity: 0 } to { transform: none; opacity: 1 } }
@keyframes gh-in-d { from { transform: translateY(-1rem); opacity: 0 } to { transform: none; opacity: 1 } }
@keyframes gh-in-u { from { transform: translateY(1.5rem); opacity: 0 } to { transform: none; opacity: 1 } }
@keyframes gh-fade { from { opacity: 0 } to { opacity: 1 } }
@keyframes gh-drift { to { transform: translate3d(var(--dx), 0, 0) } }
@keyframes gh-shine { 0%, 58% { background-position: 160% 0 } 82%, 100% { background-position: -60% 0 } }
@keyframes gh-glow { 0%, 62%, 100% { filter: drop-shadow(0 0 0 rgb(255 60 130 / 0)) } 76% { filter: drop-shadow(0 0 14px rgb(255 60 130 / .75)) } }
@keyframes gh-pulse { 0%, 100% { opacity: .38 } 50% { opacity: .85 } }
@keyframes gh-flicker { 0%, 100% { transform: rotate(8deg) scale(1) } 25% { transform: rotate(6deg) scale(1.03, 1.06) } 50% { transform: rotate(9deg) scale(.98, 1.02) } 75% { transform: rotate(7deg) scale(1.02, .99) } }
@keyframes gh-pop { 0% { transform: scale(0); opacity: 0 } 60% { transform: scale(1.35); opacity: 1 } 100% { transform: scale(1) } }
@keyframes gh-sheen { from { transform: translateX(-120%) skewX(-18deg) } to { transform: translateX(260%) skewX(-18deg) } }
.gh-rise { animation: gh-rise 1.4s cubic-bezier(.16,1,.3,1) both }
.gh-drop { animation: gh-drop 1.25s cubic-bezier(.3,0,.3,1) .55s both; transform-origin: 50% 90% }
.gh-shadow { animation: gh-shadow 1.25s ease-out .55s both }
.gh-in-s, .gh-in-e { animation: gh-in-u .7s cubic-bezier(.16,1,.3,1) both }
@media (min-width: 768px) { .gh-in-s { animation-name: gh-in-l } .gh-in-e { animation-name: gh-in-r } }
.gh-in-d { animation: gh-in-d .8s cubic-bezier(.16,1,.3,1) both }
.gh-fade { animation: gh-fade 1s ease-out both }
.gh-shine::before { content: attr(data-text); color: transparent; -webkit-text-fill-color: transparent; background: linear-gradient(105deg, transparent 38%, rgb(255 255 255 / .95) 48%, rgb(255 226 240 / .9) 52%, transparent 62%) 160% 0 / 280% 100% no-repeat; -webkit-background-clip: text; background-clip: text; animation: gh-shine 6s ease-in-out 1.6s infinite }
.gh-glow { animation: gh-glow 6s ease-in-out 1.6s infinite }
.gh-pulse { animation: gh-pulse 3.2s ease-in-out infinite }
.gh-flicker { animation: gh-flicker 2.4s ease-in-out infinite; transform-origin: 50% 90% }
.gh-pop { animation: gh-pop .6s cubic-bezier(.3,1.6,.5,1) both }
.gh-px-far, .gh-px-mid, .gh-px-near { transition: transform .6s cubic-bezier(.2,.8,.2,1) }
.gh-px-far { transform: translate3d(calc(var(--px, 0) * 6px), calc(var(--py, 0) * 4px), 0) }
.gh-px-mid { transform: translate3d(calc(var(--px, 0) * -10px), calc(var(--py, 0) * -6px), 0) }
.gh-px-near { transform: translate3d(calc(var(--px, 0) * 4px), calc(var(--py, 0) * 3px), 0) }
.gh-stars { animation: gh-drift 300s linear infinite; will-change: transform }
/* Stars are pin-sharp white points by night. By day they are soft white glints, gathered high where the sky is deepest
   (dark points on a pale sky read as dust, and sharp white ones vanish). */
.gh-far { background: url(/geo/hub-stars-far.svg) 0 0 / 720px 720px }
.gh-near { background: url(/geo/hub-stars-near.svg) center / cover no-repeat }
.light .gh-far { display: none }
.light .gh-near { background-image: url(/geo/hub-stars-day.svg) }
.gh-stars-near { animation: gh-sway 220s ease-in-out infinite alternate; will-change: transform }
@keyframes gh-sway { to { transform: translate3d(-2.6%, 1%, 0) } }
@keyframes gh-shimmer { 0%, 100% { opacity: var(--lo, .7) } 50% { opacity: 1 } }
/* The sky, by night: near-black overhead with a cold cast in the corners, warming to violet toward the planet. */
.gh-sky { background:
  radial-gradient(70% 52% at 2% 0%, rgb(16 56 84 / .5) 0%, transparent 62%),
  radial-gradient(64% 50% at 100% 2%, rgb(24 44 96 / .46) 0%, transparent 64%),
  linear-gradient(to bottom, #010109 0%, #04041a 26%, #090630 56%, #140a3e 86%, #1a0c46 100%) }
/* By day: gold and sky blue in the top corners, rose and aqua low, a violet lift under the planet. */
.light .gh-sky { background:
  radial-gradient(52% 44% at -2% -12%, rgb(255 226 150 / .98) 0%, rgb(255 214 186 / .46) 42%, transparent 72%),
  radial-gradient(50% 44% at 103% -2%, rgb(104 170 255 / .92) 0%, transparent 70%),
  radial-gradient(44% 40% at 6% 82%, rgb(255 164 214 / .6) 0%, transparent 72%),
  radial-gradient(40% 38% at 99% 76%, rgb(126 214 236 / .52) 0%, transparent 74%),
  radial-gradient(86% 66% at 50% 112%, rgb(198 150 255 / .92) 0%, transparent 64%),
  linear-gradient(to bottom, #ab98f1 0%, #c6b8f8 24%, #e2dafe 58%, #efe9ff 100%) }
.gh-vig { background: radial-gradient(118% 100% at 50% 52%, transparent 38%, rgb(0 0 4 / .78) 100%) }
.light .gh-vig { background: radial-gradient(116% 100% at 50% 50%, transparent 36%, rgb(76 50 164 / .38) 100%) }
/* A bright star: still a point, with a tight halo, shimmering slowly. Never big enough to read as a disc. */
.gh-hero { border-radius: 9999px; background: #fff; box-shadow: 0 0 calc(var(--s) * 1.2) rgb(255 255 255 / .85), 0 0 calc(var(--s) * 3.5) rgb(190 204 255 / .4); animation: gh-shimmer var(--p) ease-in-out var(--d) infinite both }
.light .gh-hero { box-shadow: 0 0 calc(var(--s) * 2) #fff, 0 0 calc(var(--s) * 6) rgb(255 255 255 / .85) }
/* The planet lights the sky: a bloom peaking on its limb, a thin hot rim, brightest on the lit upper left and
   falling into shadow on the lower right. Anchored to the planet's own --gd/--gt/--gx, so it follows it at any size. */
.gh-air { --R: calc(var(--gd) / 2); --CY: calc(var(--gt) + var(--R));
  --lit: conic-gradient(from 0deg at var(--gx) var(--CY), rgb(0 0 0 / .5) 0deg, rgb(0 0 0 / .12) 64deg, rgb(0 0 0 / .03) 116deg, rgb(0 0 0 / .1) 180deg, rgb(0 0 0 / .56) 250deg, #000 312deg, rgb(0 0 0 / .5) 360deg) }
.gh-air i { position: absolute; inset: 0 }
/* The planet's ring of light, kept slim and soft: whole up to the planet's edge (80% of its box), gone before it reaches
   the Explore button under it. */
.gh-world canvas { --ring: radial-gradient(closest-side, #000 80%, rgb(0 0 0 / .72) 82%, rgb(0 0 0 / .34) 85%, transparent 89%); -webkit-mask-image: var(--ring); mask-image: var(--ring) }
.gh-air .shade { background: radial-gradient(circle calc(var(--R) * 2) at calc(var(--gx) + var(--R) * .92) calc(var(--CY) + var(--R) * .66), rgb(0 0 6 / .72) 0%, rgb(0 0 6 / .34) 40%, transparent 72%) }
.gh-air .bloom { background: radial-gradient(circle calc(var(--R) * 2.7) at var(--gx) var(--CY), transparent 29%, rgb(160 112 255 / .5) 35.5%, rgb(132 90 246 / .3) 46%, rgb(98 66 210 / .13) 62%, transparent 88%); -webkit-mask-image: var(--lit); mask-image: var(--lit) }
.gh-air .rim { background: radial-gradient(circle calc(var(--R) * 1.46) at var(--gx) var(--CY), transparent 65%, rgb(236 220 255 / .3) 68.5%, rgb(188 140 255 / .2) 71.5%, rgb(140 92 240 / .07) 78%, transparent 88%); -webkit-mask-image: var(--lit); mask-image: var(--lit) }
.gh-air .warm { background: radial-gradient(circle calc(var(--R) * 1.05) at calc(var(--gx) - var(--R) * .7) calc(var(--CY) - var(--R) * .58), rgb(255 236 255 / .6) 0%, rgb(214 152 255 / .3) 32%, rgb(160 96 246 / .09) 56%, transparent 76%) }
.gh-air .cool { background: radial-gradient(circle calc(var(--R) * 1.5) at calc(var(--gx) + var(--R) * .74) calc(var(--CY) + var(--R) * .3), rgb(40 92 205 / .3) 0%, rgb(34 64 160 / .12) 44%, transparent 74%) }
.light .gh-air .shade { background: radial-gradient(circle calc(var(--R) * 2) at calc(var(--gx) + var(--R) * .92) calc(var(--CY) + var(--R) * .66), rgb(96 76 172 / .3) 0%, rgb(96 76 172 / .13) 40%, transparent 72%) }
.light .gh-air .bloom { background: radial-gradient(circle calc(var(--R) * 2.7) at var(--gx) var(--CY), transparent 30%, rgb(255 246 232 / .8) 35%, rgb(238 214 255 / .44) 44%, rgb(206 176 255 / .16) 58%, transparent 80%) }
.light .gh-air .rim { background: radial-gradient(circle calc(var(--R) * 1.46) at var(--gx) var(--CY), transparent 63%, rgb(255 252 242 / .88) 68.5%, rgb(248 226 255 / .46) 72%, rgb(214 186 255 / .15) 80%, transparent 92%) }
.light .gh-air .warm { background: radial-gradient(circle calc(var(--R) * 1.05) at calc(var(--gx) - var(--R) * .7) calc(var(--CY) - var(--R) * .58), rgb(255 250 228 / .92) 0%, rgb(255 232 220 / .42) 32%, rgb(246 214 255 / .13) 56%, transparent 76%) }
.light .gh-air .cool { background: radial-gradient(circle calc(var(--R) * 1.5) at calc(var(--gx) + var(--R) * .74) calc(var(--CY) + var(--R) * .3), rgb(118 166 238 / .38) 0%, rgb(140 180 238 / .15) 44%, transparent 74%) }
.gh-lift { transition: transform .25s cubic-bezier(.2,.8,.2,1), filter .2s }
.gh-lift:not(:disabled):hover { transform: translateY(-3px) }
.gh-lift::after { content: ""; position: absolute; inset: 0 auto 0 0; width: 40%; pointer-events: none; background: linear-gradient(90deg, transparent, rgb(255 255 255 / .16), transparent); transform: translateX(-120%) skewX(-18deg) }
.gh-lift:not(:disabled):hover::after { animation: gh-sheen .75s ease-out }
@media (prefers-reduced-motion: reduce) {
  [class*="gh-"], [class*="gh-"]::before, [class*="gh-"]::after { animation: none !important; transition: none !important }
  .gh-lift:hover { transform: none }
}
`;

/** The few bright stars (where, % across and down; core and cross arm, px; shimmer cycle and head start, s). */
const HEROES = [
  { l: 76.9, t: 21, s: 1.8, a: 18, p: 6.6, d: 3.8 },
  { l: 8.5, t: 27, s: 2.0, a: 18, p: 6.1, d: 7.7 },
  { l: 93.4, t: 38.8, s: 2.2, a: 18, p: 6.5, d: 3.7 },
  { l: 59, t: 9.5, s: 1.9, a: 17, p: 8.8, d: 1 },
  { l: 72.6, t: 47.7, s: 2.0, a: 13, p: 8.4, d: 5.9 },
  { l: 90.3, t: 8.5, s: 2.0, a: 11, p: 7.8, d: 7.9 },
  { l: 31.8, t: 10.9, s: 2.2, a: 18, p: 10.6, d: 6 },
];

function Space({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  // Mouse parallax: the sky, the world and the cards shift a few pixels with the pointer (--px, --py from -1 to 1),
  // so the scene has depth. A fine pointer only, and never under reduced motion.
  useEffect(() => {
    const el = ref.current;
    if (!el || still() || !matchMedia("(pointer: fine)").matches) return;
    let raf = 0;
    let x = 0;
    let y = 0;
    const move = (e: PointerEvent) => {
      x = (e.clientX / innerWidth) * 2 - 1;
      y = (e.clientY / innerHeight) * 2 - 1;
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          el.style.setProperty("--px", x.toFixed(3));
          el.style.setProperty("--py", y.toFixed(3));
        });
    };
    addEventListener("pointermove", move, { passive: true });
    return () => {
      removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <section
      ref={ref}
      className={cn(
        // Full width under the header (the page's own padding pulled back), down to the tab bar on a phone.
        "relative mx-[calc(50%-50vw)] -mt-8 overflow-hidden bg-[#09081a] text-white max-md:-mt-6 [.light_&]:bg-[#e3ddff]",
        // A phone's landing runs as long as it needs (nothing laid over the trainer); wider, it fills the screen.
        "md:h-[calc(100svh-7rem-env(safe-area-inset-bottom))] md:min-h-[36rem] lg:h-[calc(100svh-4rem)]",
      )}
      data-testid="geo-home"
    >
      <style>{MOTION + MODE_CARD_CSS}</style>
      <div
        className="gh-px-far pointer-events-none absolute -inset-4"
        aria-hidden
      >
        {/* The sky itself: a smooth field, no texture (by night and by day, in MOTION). */}
        <div className="gh-sky absolute inset-0" />
        {/* Few stars, each soft and glowing: a far tile that drifts, and a nearer field that sways more (the depth). */}
        <div className="gh-stars absolute inset-y-0 left-0 w-[calc(100%+720px)] gh-far [--dx:-720px]" />
        <div className="gh-stars-near absolute -inset-[5%] gh-near" />
        {HEROES.map((h, i) => (
          <span
            key={i}
            className="gh-hero absolute"
            style={
              {
                left: `${h.l}%`,
                top: `${h.t}%`,
                width: h.s,
                height: h.s,
                margin: -h.s / 2,
                "--s": `${h.s}px`,
                "--a": `${h.a}px`,
                "--p": `${h.p}s`,
                "--d": `${h.d}s`,
              } as React.CSSProperties
            }
          />
        ))}
        <div className="gh-vig absolute inset-0" />
      </div>
      {children}
      {/* The planet runs on under the fold: the page's own background takes over. */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-background"
        aria-hidden
      />
    </section>
  );
}

const still = () =>
  typeof matchMedia === "function" &&
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The trainer's reactions, from the poses it already has: a wave while you point at them, a cheer once today's Daily
 * is done (as the hub comes back into view, or as it opens), a hop as PLAY is pressed. None under reduced motion.
 */
function useTrainerMood({
  cheer,
  covered,
}: {
  cheer: boolean;
  covered?: boolean;
}) {
  const [painted, setPainted] = useState(false);
  const mounted = useRef(0);
  useEffect(() => void (mounted.current = performance.now()), []);
  const [hover, setHover] = useState(false);
  const [cheering, setCheering] = useState(false);
  const leave = useRef<ReturnType<typeof setTimeout>>(undefined);
  const cheered = useRef(false);
  useEffect(() => {
    if (!cheer || covered || !painted || cheered.current || still()) return;
    // Once the trainer is drawn and has landed (the drop ends 1.8s in); once (the timers below outlive a re-render).
    const t = setTimeout(
      () => {
        cheered.current = true;
        setCheering(true);
        setTimeout(() => setCheering(false), 3200);
      },
      Math.max(350, 2100 - (performance.now() - mounted.current)),
    );
    return () => clearTimeout(t);
  }, [cheer, covered, painted]);
  useEffect(() => {
    if (!cheer) cheered.current = false;
  }, [cheer]);
  useEffect(() => () => clearTimeout(leave.current), []);
  const pose: TrainerPose = cheering ? "victory" : hover ? "wave" : "idle";
  const events = {
    onPointerEnter: () => {
      clearTimeout(leave.current);
      if (!still()) setHover(true);
    },
    // A quick pass still gets a whole wave.
    onPointerLeave: () => {
      clearTimeout(leave.current);
      leave.current = setTimeout(() => setHover(false), 1100);
    },
  };
  return { pose, events, onPaint: () => setPainted(true) };
}

/** A little hop, squash and stretch, on the trainer's own box (the 3D scene keeps drawing inside it). */
export function hop(el: HTMLElement | null) {
  if (!el || still()) return;
  el.animate(
    [
      { transform: "none" },
      { transform: "translateY(0) scale(1.06, .9)", offset: 0.14 },
      { transform: "translateY(-14%) scale(.96, 1.05)", offset: 0.42 },
      { transform: "translateY(0) scale(1.05, .93)", offset: 0.72 },
      { transform: "none" },
    ],
    { duration: 560, easing: "cubic-bezier(.3,0,.3,1)" },
  );
}

/**
 * The world rising from the bottom, turning slowly under the trainer, who drops onto it. Placed by CSS variables on
 * an ancestor: --gd the planet's diameter, --gt where its top is, --gx its centre across, --ah the trainer's height.
 * The planet is the World globe's own (hub-globe/HubGlobe.tsx): it turns, a drag spins it, the region a hovered mode
 * is played in lights up, and (once today's Daily is played) pins show roughly where its places were.
 */
function WorldRise({
  className,
  focus,
  cheer,
  covered,
  hopRef,
}: {
  className?: string;
  focus: HubFocus;
  cheer: boolean;
  covered?: boolean;
  hopRef: React.Ref<HTMLDivElement>;
}) {
  const account = useAccount();
  const a = account.user?.avatar ?? null;
  const ta = useT(avatarNs);
  const tc = useT(creatorNs);
  const names = useGeoNames();
  const mood = useTrainerMood({ cheer, covered });
  return (
    <div
      className={cn(
        "gh-px-mid pointer-events-none absolute inset-0 [--gx:50%]",
        className,
      )}
    >
      {/* The planet's light on the sky around it (.gh-air in MOTION), behind the planet. */}
      <div className="gh-air gh-fade absolute inset-0 max-md:hidden" aria-hidden>
        <i className="shade" />
        <i className="bloom" />
        <i className="rim" />
        <i className="warm" />
        <i className="cool" />
      </div>
      <div
        className="gh-world absolute aspect-square -translate-x-1/2"
        style={{
          left: "var(--gx)",
          width: `calc(var(--gd) / ${HUB_GLOBE_FRAC})`,
          top: `calc(var(--gt) - var(--gd) * ${(1 / HUB_GLOBE_FRAC - 1) / 2})`,
        }}
        data-testid="geo-home-world"
      >
        <div className="gh-rise absolute inset-0">
          {/* The World globe's own world (hub-globe/), turning, to be spun by hand; its names, pins and lights move with it. */}
          <HubGlobe
            focus={focus}
            paused={covered}
            label={(n) => names.region(n)}
          />
        </div>
      </div>
      {/* Their own 3D trainer, else a stand-in, the creator's first look (until everyone can make one). */}
      <div
        className="pointer-events-auto absolute -translate-x-1/2"
        style={{
          left: "var(--gx)",
          top: "calc(var(--gt) - var(--ah) * 0.9)",
          width: "calc(var(--ah) * 0.8)",
          height: "var(--ah)",
        }}
        {...mood.events}
      >
        <span
          className="gh-shadow absolute inset-x-[18%] bottom-[7%] h-[6%] rounded-[50%] bg-[#05040f]/60 blur-[5px] [.light_&]:bg-[#2a1f6e]/20"
          aria-hidden
        />
        <div
          className="gh-drop absolute inset-0"
          data-testid="geo-home-trainer"
        >
          <div ref={hopRef} className="absolute inset-0 origin-bottom">
            <Avatar3D
              config={a?.trainer ?? STAND_IN}
              pose={mood.pose}
              onPaint={mood.onPaint}
              facing="front"
              // A game covers the hub: hold one frame instead of drawing behind it (the globe pauses the same way).
              still={covered}
              label={
                a?.trainer
                  ? tc("trainerOf", { name: account.user!.username })
                  : TRAINER_PRESETS[0].name
              }
            />
          </div>
        </div>
      </div>
      {a && (
        <Link
          href="/trainer/avatar"
          className="gh-fade pointer-events-auto absolute flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#120f24]/85 px-3.5 py-1.5 font-display text-[11px] font-bold uppercase italic tracking-[0.08em] text-white shadow-[0_4px_14px_rgb(0_0_0/0.45)] ring-1 ring-[#a99cff]/50 backdrop-blur transition-colors [animation-delay:2s] hover:bg-[#2d2766] md:text-xs"
          // Beside the trainer, at their knees: clear of the planet's labels.
          style={{
            left: "min(calc(var(--gx) + var(--ah) * 0.3), calc(100% - 11rem))",
            top: "calc(var(--gt) - var(--ah) * 0.3)",
          }}
          data-testid="geo-home-edit"
        >
          <Pencil className="h-3 w-3" aria-hidden />
          {a.trainer ? ta("editTrainer") : ta("makeTrainer")}
        </Link>
      )}
    </div>
  );
}

function Title() {
  return (
    <div className="gh-in-d text-center">
      <h1
        className={cn(
          TITLE,
          "text-[2rem] tracking-tight [text-shadow:0_3px_0_#120f24,0_6px_18px_rgb(0_0_0/0.6)] md:text-[clamp(1.9rem,5.6vh,3.25rem)] [.light_&]:text-[#1d1552] [.light_&]:[text-shadow:0_3px_0_rgb(255_255_255/0.85),0_8px_24px_rgb(120_100_255/0.35)]",
        )}
      >
        <span className="relative inline-block">
          Poké<span className="gh-glow text-primary">Guessr</span>
          {/* Every few seconds a light sweeps across the name (the same letters again, painted only by the moving light). */}
          <span
            className="gh-shine pointer-events-none absolute inset-0 select-none [text-shadow:none]"
            data-text="PokéGuessr"
            aria-hidden
          />
        </span>
      </h1>
    </div>
  );
}

/**
 * The streak, after GeoGuessr's: its length on a tab, this week Monday to Sunday (a flame on each day PokéGuessr was
 * played, in any mode; today ringed; the days to come faint), and the flame emblem over its corner.
 */
function StreakCard({
  streak,
  days,
}: {
  streak: number;
  days: HubTopData["days"];
}) {
  const t = useT(geoSolo);
  const fmt = new Intl.DateTimeFormat(t.locale, {
    weekday: "narrow",
    timeZone: "UTC",
  });
  return (
    <div className="relative pt-[1.4rem]" data-testid="geo-streak-card">
      <span
        className={cn(TAB, "absolute left-3 top-0")}
        data-testid="geo-streak-count"
      >
        {t("hub.daily.streak", { n: streak })}
      </span>
      <div className={cn(CARD, "relative px-3 pb-3 pt-2.5")}>
        <Backdrop />
        <Image
          src={streakEmblem}
          alt=""
          aria-hidden
          sizes="96px"
          className="gh-flicker pointer-events-none absolute -right-2 -top-12 z-[1] h-[4.25rem] w-auto rotate-[8deg] drop-shadow-[0_10px_10px_rgb(10_5_40/0.55)] [.light_&]:drop-shadow-[0_8px_10px_rgb(70_50_170/0.3)] md:-top-[clamp(2.5rem,3vw,3.25rem)] md:h-[clamp(3.25rem,3.8vw,4.75rem)]"
        />
        <ol
          className="relative grid grid-cols-7 gap-1 md:gap-[clamp(2px,0.3vw,5px)]"
          aria-label={t("hub.daily.streak", { n: streak })}
        >
          {days.map((d) => (
            <li key={d.date} className="flex flex-col items-center gap-1">
              <span
                className={cn(
                  "font-display text-[10px] font-bold uppercase leading-none",
                  d.today
                    ? "text-[#ffd23c] [.light_&]:text-[#c2410c]"
                    : "text-[#b9afff] [.light_&]:text-[#6b5fb5]",
                  d.future && "opacity-50",
                )}
              >
                {fmt.format(new Date(d.date + "T12:00:00Z"))}
              </span>
              <span
                className={cn(
                  "flex aspect-square w-full items-center justify-center rounded-md max-md:aspect-auto max-md:h-9 font-display text-[clamp(0.7rem,0.85vw,0.95rem)] font-bold leading-none",
                  d.played
                    ? "bg-gradient-to-b from-[#ffb23c] to-[#ff6a1f] text-white shadow-[inset_0_-2px_0_rgb(0_0_0/0.18)]"
                    : "bg-[#120f24]/55 text-white/80 [.light_&]:bg-[#e2dbff] [.light_&]:text-[#4b4280]",
                  d.today && "ring-2 ring-[#ffd23c] [.light_&]:ring-[#f59e0b]",
                  d.future && "opacity-40",
                )}
                title={d.played ? t("hub.played") : undefined}
              >
                {d.played ? (
                  <Flame
                    className={cn(
                      "h-[60%] w-[60%] fill-current",
                      d.today && "gh-pop",
                    )}
                    aria-hidden
                  />
                ) : (
                  Number(d.date.slice(8))
                )}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

const svgUrl = (svg: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
/** The streak card's faint backdrop: speed lines in white at a few percent. */
const STREAK_LINES = svgUrl(
  `<svg xmlns='http://www.w3.org/2000/svg' width='30' height='30'><path d='M-4 26L26 -4M11 41L41 11' fill='none' stroke='white' stroke-width='1.4'/></svg>`,
);

/** The streak card's backdrop: its flame's colour glowing behind the emblem, and speed lines fading in from the left. */
function Backdrop() {
  return (
    <span
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
      aria-hidden
    >
      <span
        className="absolute -right-[6%] -top-[30%] aspect-square h-[150%] rounded-full opacity-50 [.light_&]:opacity-35"
        style={{
          background: "radial-gradient(closest-side, #ff7a1f, transparent)",
        }}
      />
      <span
        className="absolute inset-0 bg-white/[0.16] [.light_&]:bg-[#5a46d0]/[0.2]"
        style={{
          maskImage: `${STREAK_LINES}, linear-gradient(90deg, rgb(0 0 0 / .5), black 55%)`,
          WebkitMaskImage: `${STREAK_LINES}, linear-gradient(90deg, rgb(0 0 0 / .5), black 55%)`,
          maskSize: "30px 30px, 100% 100%",
          WebkitMaskSize: "30px 30px, 100% 100%",
          maskPosition: "0 0, 0 0",
          WebkitMaskPosition: "0 0, 0 0",
          maskRepeat: "repeat, no-repeat",
          WebkitMaskRepeat: "repeat, no-repeat",
          maskComposite: "intersect",
          WebkitMaskComposite: "source-in",
        }}
      />
    </span>
  );
}

/**
 * The mode cards' CSS. A card is a slab (lit along its top, a darker lip along its bottom) with its mode's drawing on
 * its face (MODE_ART) and its emblem over it. The drawings are in the card's own 200 by 90 box, anchored to its right
 * edge, so they scale with it; by day the same drawings take the day's colours through these variables.
 */
const MODE_CARD_CSS = `
.gm {
  --a: #5142c8; --m: #3a2c9c; --b: #2a1f7a; --lip: #1a1250; --lipline: rgb(255 255 255 / .07);
  --sheen: rgb(255 255 255 / .16); --hi: rgb(255 255 255 / .3); --edge: rgb(255 255 255 / .09); --out: #130d3c;
  --ink: #fff; --soft: #c9c0ff; --ts: rgb(16 9 58 / .6); --halo: rgb(16 9 58 / .5); --drop: .75;
  --route: #fff; --pat: rgb(255 255 255 / .16); --map: rgb(255 255 255 / .19); --hot: #ff9fb0; --blend: screen;
  --spark: #ffe7a3; --ray: #ffd98a; --shade: rgb(10 5 45 / .5);
  --grain: .5; --go: .42; --dub: .7; --dur: .85; --duflash: .85;
  position: relative; display: flex; align-items: center; height: 100%; width: 100%; text-align: left;
  padding: 0 0 7px 7.5%; border-radius: 1rem; color: var(--ink); container-type: inline-size;
  background: radial-gradient(95% 130% at 0% 0%, var(--sheen), transparent 58%), linear-gradient(165deg, var(--a) 0%, var(--m) 46%, var(--b) 100%);
  box-shadow: inset 0 1.5px 0 var(--hi), inset 0 0 0 1px var(--edge), inset 0 -7px 0 var(--lip), inset 0 -8px 0 var(--lipline), 0 0 0 1px var(--out), 0 12px 18px -9px rgb(0 0 0 / var(--drop));
  transition: transform .2s ease-out, box-shadow .2s ease-out;
}
.light .gm {
  --a: #fff; --m: #f6f2ff; --b: #e9e2ff; --lip: #c5b8fb; --lipline: rgb(255 255 255 / .9);
  --sheen: rgb(255 255 255 / .9); --hi: #fff; --edge: rgb(124 104 230 / .16); --out: #b9abf3;
  --ink: #1d1552; --soft: #6557b8; --ts: rgb(255 255 255 / .95); --halo: rgb(255 255 255 / .8); --drop: .3;
  --route: #4a3bb0; --pat: rgb(90 70 210 / .16); --map: rgb(90 70 210 / .2); --hot: #e5345a; --blend: normal;
  --spark: #f2a51c; --shade: rgb(10 5 45 / .22);
  --grain: .35; --go: .2; --dub: .3; --dur: .34; --duflash: .6;
}
.gm[data-m="daily"] { --go: .46 } .light .gm[data-m="daily"] { --go: .22 }
.gm[data-m="hunt"] { --go: .4 } .light .gm[data-m="hunt"] { --go: .18 }
.gm[data-m="ranked"], .gm[data-m="party"] { --go: .44 } .light .gm[data-m="ranked"], .light .gm[data-m="party"] { --go: .16 }
.gm:hover:not(:disabled) { box-shadow: inset 0 1.5px 0 var(--hi), inset 0 0 0 1.5px color-mix(in srgb, var(--g) 80%, #fff), inset 0 -7px 0 var(--lip), inset 0 -8px 0 var(--lipline), 0 0 0 1px var(--out), 0 16px 22px -9px rgb(0 0 0 / var(--drop)) }
.gm:active:not(:disabled) { transform: translateY(4px); box-shadow: inset 0 1.5px 0 var(--hi), inset 0 0 0 1px var(--edge), inset 0 -3px 0 var(--lip), 0 0 0 1px var(--out), 0 5px 8px -6px rgb(0 0 0 / var(--drop)) }
.gm:disabled { cursor: default; opacity: .7 }
.gm-fx { position: absolute; inset: 0 0 7px 0; overflow: hidden; border-radius: 1rem 1rem .7rem .7rem; pointer-events: none }
.gm-fx::after { content: ""; position: absolute; inset: 0; opacity: var(--grain); mix-blend-mode: soft-light; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)'/%3E%3C/svg%3E") }
/* The face's drawing: the card's box less its lip (83 of its 90), drawn at the card's own scale. */
.gm-art { position: absolute; right: 0; top: 0; height: calc((100% + 7px) * 83 / 90); aspect-ratio: 200 / 83; overflow: visible }
.gm-top { position: absolute; right: 0; top: 0; height: 100%; aspect-ratio: 200 / 90; overflow: visible; pointer-events: none }
.gm-glow { mix-blend-mode: var(--blend) }
.gm[data-pulse] .gm-glow { animation: gh-pulse 3.2s ease-in-out infinite }
.gm-shade { fill: var(--shade) }
.gm-spark { fill: var(--spark) }
.gm-emb { transform-box: fill-box; transform-origin: center; filter: drop-shadow(0 8px 6px rgb(8 4 40 / .42)); transition: transform .45s cubic-bezier(.34, 1.56, .64, 1) }
.light .gm-emb { filter: drop-shadow(0 7px 7px rgb(70 50 170 / .28)) }
.gm:hover:not(:disabled) .gm-emb { transform: translateY(-7px) scale(1.06) }
.gm[data-m="ranked"]:hover:not(:disabled) .gm-emb { transform: translateY(-3px) scale(1.04) }
.gm-txt { position: relative; display: flex; min-width: 0; max-width: 50%; flex-direction: column; align-items: flex-start; gap: .3rem }
.gm-name { font-size: var(--name, 10cqw); line-height: 1.06; letter-spacing: -.012em; overflow-wrap: break-word; max-width: 100%; text-shadow: 0 2px 0 var(--ts), 0 0 14px var(--halo) }
.gm-sub { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; color: var(--soft); text-shadow: 0 1px 0 var(--ts) }
.gm-sub { font-size: clamp(10px, 5.6cqw, 13px) }
.gm[data-m="daily"] .rays { transform-origin: 150px 40px; transition: rotate 1.2s cubic-bezier(.16, 1, .3, 1) }
.gm[data-m="daily"]:hover:not(:disabled) .rays { rotate: 15deg }
.gm[data-m="daily"] .rays, .gm[data-m="daily"] .gm-art > circle:not(.gm-glow) { mix-blend-mode: var(--blend) }
.gm[data-m="daily"] { --dy-ray: var(--ray) }
.gm[data-m="classic"] .gm-art { -webkit-mask-image: linear-gradient(94deg, rgb(0 0 0 / .28) 0%, rgb(0 0 0 / .45) 34%, #000 60%); mask-image: linear-gradient(94deg, rgb(0 0 0 / .28) 0%, rgb(0 0 0 / .45) 34%, #000 60%) }
.gm[data-m="classic"] .map { color: var(--map) }
.gm[data-m="classic"] .r { stroke: var(--route); stroke-opacity: .85 }
.gm[data-m="classic"] .stop { fill: var(--route) }
.gm[data-m="classic"] .stop-o { stroke: var(--route); stroke-opacity: .45 }
.gm[data-m="hunt"] .gm-art { -webkit-mask-image: linear-gradient(94deg, transparent 0%, rgb(0 0 0 / .35) 40%, #000 66%); mask-image: linear-gradient(94deg, transparent 0%, rgb(0 0 0 / .35) 40%, #000 66%) }
.gm[data-m="hunt"] .dial { color: var(--route); opacity: .56 }
.gm[data-m="hunt"] .b1 { fill: var(--hot); filter: drop-shadow(0 0 3px var(--hot)) }
.gm[data-m="hunt"] .b2 { fill: none; stroke: var(--hot); stroke-width: 1.1; stroke-opacity: .6 }
.gm[data-m="duels"] { --du-b: var(--dub); --du-r: var(--dur) }
.gm[data-m="duels"] .lt { mix-blend-mode: var(--blend) }
.gm[data-m="duels"] .chev { color: var(--route) }
.gm[data-m="duels"] .seam { stroke-width: 1.6; fill: none }
.gm[data-m="duels"] .seam-glow { stroke: #fff; stroke-width: 7; fill: none; opacity: .45 }
.gm[data-m="duels"] .flash { fill: #fffdf0 }
.gm[data-m="duels"] .flash-glow { fill: #ffd76a; opacity: var(--duflash) }
.gm[data-m="ranked"] .rings { color: var(--route) }
.gm[data-m="party"] .p { color: var(--pat) }
/* A mode drawn as a whole card (its name in the picture): the picture fills the face, the theme picks which. */
.gm[data-pic] .gm-fx::after { display: none }
.gm-pic { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform .45s cubic-bezier(.34, 1.56, .64, 1) }
.gm-pic-l, .light .gm-pic-d { display: none }
.light .gm-pic-l { display: block }
.gm:hover:not(:disabled) .gm-pic { transform: scale(1.035) }
@media (prefers-reduced-motion: reduce) {
  .gm-pic { transition: none }
  .gm:hover:not(:disabled) .gm-pic { transform: none }
  .gm, .gm-emb, .gm[data-m="daily"] .rays { transition: none }
  .gm:hover:not(:disabled) .gm-emb { transform: none }
  .gm[data-m="daily"]:hover:not(:disabled) .rays { rotate: none }
  .gm[data-pulse] .gm-glow { animation: none }
}
`;

/** Each mode's own colour (its card's edge lights in it under the pointer) and where its emblem sits in the card's 200 by 90 box. */
const MODE_LOOK: Record<
  ModeArt,
  { glow: string; x: number; y: number; size: number; turn: number }
> = {
  daily: { glow: "#ffb92e", x: 117, y: -9.9, size: 90, turn: 5 },
  classic: { glow: "#3fd36b", x: 116, y: -12, size: 92, turn: -5 },
  hunt: { glow: "#ff5c6c", x: 116, y: -12, size: 92, turn: 6 },
  duels: { glow: "#6aa5ff", x: 114, y: -12.6, size: 96, turn: 0 },
  ranked: { glow: "#b07bff", x: 115, y: 7.8, size: 70, turn: -8 },
  party: { glow: "#ff6fb8", x: 116, y: -10.2, size: 92, turn: 4 },
};

/** One size for every card's name, set by the longest word among them, so no name is bigger than another in any language. */
function nameSize(titles: string[]): string {
  if (titles.some((t) => /[\u3040-\u30ff\u4e00-\u9fff]/.test(t))) return "8.4cqw";
  const n = Math.max(...titles.flatMap((t) => t.split(/[\s-]+/)).map((w) => w.length));
  return n <= 8 ? "10cqw" : n <= 11 ? "8.4cqw" : "7.2cqw";
}

/**
 * A mode as a card: its name on the left, its drawing across the face, its emblem big on the right, out over the card's
 * top edge. Or, given a picture, the mode drawn as a whole card: the picture is the face, name included, and the name in
 * text is kept for screen readers only.
 */
function ModeTile({
  emblem,
  picture,
  mode,
  pulse,
  title,
  sub,
  onClick,
  href,
  testId,
  disabled,
  button,
}: {
  emblem?: StaticImageData;
  /** The whole card as a picture, for dark and light. */
  picture?: { dark: StaticImageData; light: StaticImageData };
  mode: ModeArt;
  /** The mode's light breathes (the Daily, while today's is still to play). */
  pulse?: boolean;
  title: string;
  /** Where the player stands in it (played, a score), under the name. */
  sub?: string | null;
  onClick?: () => void;
  href?: string;
  testId?: string;
  disabled?: boolean;
  button?: React.ButtonHTMLAttributes<HTMLButtonElement>;
}) {
  const look = MODE_LOOK[mode];
  const art = MODE_ART[mode];
  const mid = `${look.x + look.size / 2} ${look.y + look.size / 2}`;
  const name = (
    <span className={cn("gm-txt", picture && "self-end")}>
      <span
        className={picture ? "sr-only" : "gm-name font-display font-bold italic [:lang(en)_&]:capitalize"}
      >
        {title}
      </span>
      {sub && <span className="gm-sub">{sub}</span>}
    </span>
  );
  const body = picture ? (
    <>
      <span className="gm-fx" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized stills, no optimizer */}
        <img className="gm-pic gm-pic-d" src={picture.dark.src} alt="" draggable={false} />
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized stills, no optimizer */}
        <img className="gm-pic gm-pic-l" src={picture.light.src} alt="" draggable={false} />
      </span>
      {name}
    </>
  ) : (
    <>
      <span className="gm-fx" aria-hidden>
        <svg
          className="gm-art"
          viewBox="0 2.5 200 83"
          dangerouslySetInnerHTML={{ __html: art.art }}
        />
      </span>
      <svg className="gm-top" viewBox="0 0 200 90" aria-hidden>
        <g transform={`rotate(${look.turn} ${mid})`}>
          <image
            className="gm-emb"
            href={emblem?.src}
            x={look.x}
            y={look.y}
            width={look.size}
            height={look.size}
          />
        </g>
        {/* Drawn for the mock's 200 by 88 box, centred on the card: the same sparkles, in the card's box. */}
        <g
          transform="translate(100 45) scale(1.0227) translate(-100 -44)"
          dangerouslySetInnerHTML={{ __html: art.over }}
        />
      </svg>
      {name}
    </>
  );
  const shared = {
    className: "gm",
    "data-m": mode,
    "data-pulse": pulse ? "" : undefined,
    "data-pic": picture ? "" : undefined,
    "data-testid": testId,
    style: { "--g": look.glow } as React.CSSProperties,
  };
  return href ? (
    <Link href={href} {...shared}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} disabled={disabled} {...shared} {...button}>
      {body}
    </button>
  );
}

/**
 * The wide layout's measures, shared by the world and the cards around it: --cw a card column's width (GeoGuessr's
 * share of the screen), --side the margin at each edge (from 1280px wide, room for a 160px-wide ad beside the cards).
 * The columns sit the same distance from both edges, and the world fits between them with the same gap each side.
 */
const LAYOUT =
  "[--cw:min(clamp(12.5rem,13.1vw,17rem),calc((100svh-25rem)/1.8))] [--side:clamp(1rem,calc((100vw-1100px)*0.9),11rem)]";

/** A mode's slot: a card of its column, GeoGuessr's shape (2.24 wide to 1 tall), on a phone as on a wide screen. */
const SLOT = "aspect-[2.24/1] w-full";

/** Phone: the surface for everything that isn't a game, quieter than a mode's card so the games stand out. */
export const QUIET =
  "rounded-2xl bg-[#17123a]/90 ring-1 ring-inset ring-white/[0.09] [.light_&]:bg-white/75 [.light_&]:ring-[#5a46d0]/[0.14]";

/** Phone: a section as one card under its tab, its rows split by hairlines. */
export function PhoneGroup({ tab, children }: { tab: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-2 pl-1 font-display text-xs font-bold uppercase italic tracking-[0.08em] text-[#b9afff] [.light_&]:text-[#5b4bb5]">{tab}</p>
      <div className={cn(QUIET, "overflow-hidden [&>:first-child>span:last-child]:!border-t-0")}>{children}</div>
    </div>
  );
}

/** The phone's lead card: one mode, bigger than the rest, at the top of its side. */
const PHONE_CSS = `
.gm.gp { display: block; padding: 0 }
.gp-go { margin-left: auto; display: inline-flex; flex: none; align-items: center; gap: .3rem; height: 2.3rem; padding: 0 .95rem 3px .75rem; border-radius: .75rem; color: #fff; font-weight: 700; font-style: italic; font-size: .95rem; text-transform: uppercase; letter-spacing: .03em; background: linear-gradient(180deg, #ff5a92, #e6175f); box-shadow: inset 0 1.5px 0 rgb(255 255 255 / .4), inset 0 -3px 0 #a90c46, 0 8px 18px -6px rgb(230 23 95 / .65) }
.gp-foot { position: absolute; inset: auto 0 7px 0; height: 3.15rem; display: flex; align-items: center; gap: .25rem; padding: 0 .7rem; border-radius: 0 0 .7rem .7rem; background: rgb(17 10 66 / .42); box-shadow: inset 0 1px 0 rgb(255 255 255 / .09) }
.light .gp-foot { background: rgb(108 86 220 / .1); box-shadow: inset 0 1px 0 rgb(108 86 220 / .14) }
`;

type PhoneMode = { mode: ModeArt; title: string; onClick?: () => void; disabled?: boolean; button?: React.ButtonHTMLAttributes<HTMLButtonElement> };

/** The mode that leads its side: today's Daily. */
function PhoneLead({ mode, title, picture, onClick, disabled, button, cta, sub, foot }: PhoneMode & { picture: { dark: StaticImageData; light: StaticImageData }; cta: string | null; sub?: string | null; foot: ReactNode }) {
  return (
    <button type="button" className="gm gp" data-m={mode} data-pic="" style={{ height: "calc((100vw - 2rem) / 2.24 + 3.35rem)", "--g": MODE_LOOK[mode].glow } as React.CSSProperties} onClick={onClick} disabled={disabled} {...button}>
      <span className="absolute inset-x-0 top-0 aspect-[1100/491] overflow-hidden rounded-t-[inherit]" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized stills, no optimizer */}
        <img className="gm-pic gm-pic-d" src={picture.dark.src} alt="" draggable={false} />
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized stills, no optimizer */}
        <img className="gm-pic gm-pic-l" src={picture.light.src} alt="" draggable={false} />
      </span>
      <span className="sr-only">{title}</span>
      <span className="gp-foot">
        {foot}
        {cta ? (
          <span className="gp-go font-display">
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden />
            {cta}
          </span>
        ) : (
          sub && <span className="ml-auto pl-2 font-display text-sm font-bold text-[color:var(--soft)]">{sub}</span>
        )}
      </span>
    </button>
  );
}

/** This week along the foot of the Daily: a flame on each day played, today ringed, and the streak's length once there is one. */
function PhoneWeek({ streak, days }: { streak: number; days: HubTopData["days"] }) {
  const t = useT(geoSolo);
  const day = new Intl.DateTimeFormat(t.locale, { weekday: "narrow", timeZone: "UTC" });
  return (
    <>
      <span className="sr-only">{t("hub.daily.streak", { n: streak })}</span>
      {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized stills, no optimizer */}
      <img src={streakEmblem.src} alt="" className={cn("mr-0.5 h-6 w-auto", !streak && "opacity-60 grayscale")} />
      <span className="font-display text-base font-bold italic tabular-nums" aria-hidden>{streak > 0 && streak}</span>
      {days.map((d) => (
        <span
          key={d.date}
          aria-hidden
          className={cn(
            "flex h-[1.6rem] w-[1.6rem] items-center justify-center rounded-full font-display text-[0.65rem] font-bold uppercase",
            d.played ? "bg-gradient-to-b from-[#ffb23c] to-[#ff6a1f] text-white" : "bg-white/10 text-white/75 [.light_&]:bg-[#5a46d0]/10 [.light_&]:text-[#4b4280]",
            d.today && "ring-2 ring-[#ffd23c] [.light_&]:ring-[#f59e0b]",
            d.future && "opacity-45",
          )}
        >
          {d.played ? <Flame className="h-4 w-4 fill-current" /> : day.format(new Date(d.date + "T12:00:00Z"))}
        </span>
      ))}
    </>
  );
}

/** Puts the "?" in the site's header on a phone, beside the avatar. */
function HeaderHelp() {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => setSlot(document.getElementById("nav-slot")), []);
  return slot && createPortal(<HowToHelpButton className="md:hidden" />, slot);
}

export function HubTop({ d, children }: { d: HubTopData; children?: ReactNode }) {
  const t = useT(geoSolo);
  const h = useT(huntNs);
  const delay = (i: number) => ({ animationDelay: `${0.15 + i * 0.08}s` });
  const [focus, setFocus] = useState<HubFocus>(null);
  /** Phone: which side the switch shows, single player or multiplayer. */
  const [side, setSide] = useState<"solo" | "multi">("solo");
  const trainer = useRef<HTMLDivElement>(null);
  /** Pointing at (or tabbing to) a mode lights where it's played on the globe. */
  const points = (at: HubFocus) => ({
    onPointerEnter: () => setFocus(at),
    onPointerLeave: () => setFocus(null),
    onFocus: () => setFocus(at),
    onBlur: () => setFocus(null),
  });
  // Classic, the Streak and Hunt are played on the whole world (and its regions).
  const tileFocus: HubFocus[] = ["world", "world", "world"];

  const fmt = (n: number) => formatNumber(n, t.locale);
  const dailyDone = d.dailyPlayed;
  const tiles = [
    // The Daily: today's game (or picking it up), and once it's played, its result.
    <div key="daily" data-testid="geo-daily-card" className="relative">
      <span
        className="pointer-events-none absolute -top-3 left-5 z-10 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-gradient-to-b from-[#ffc24a] to-[#ff7a1f] py-1 pl-1.5 pr-3 font-display text-[0.8rem] font-bold uppercase italic leading-none tracking-wide text-white shadow-[inset_0_1.5px_0_rgb(255_255_255/0.45),0_4px_12px_rgb(255_110_30/0.35)] ring-1 ring-white/25 [text-shadow:0_1px_0_rgb(150_50_0/0.5)] md:hidden"
        data-testid="geo-streak-ribbon"
      >
        <Image src={streakEmblem} alt="" aria-hidden sizes="40px" className="-my-1.5 h-5 w-auto" />
        {t("hub.daily.streak", { n: d.streak })}
      </span>
      <ModeTile
        emblem={dailyEmblem}
        picture={DAILY_PIC}
        mode="daily"
        pulse={!dailyDone && !!d.dailyNum}
        title={t("hub.daily.title")}
        sub={
          dailyDone
            ? d.dailyScore !== undefined
              ? `${t("hub.played")} · ${fmt(d.dailyScore)}`
              : t("hub.played")
            : d.dailyResume
              ? t("hub.daily.resume", { num: "" }).trim()
              : null
        }
        onClick={
          dailyDone
            ? d.onDailyResult
            : () => {
                hop(trainer.current);
                d.onDaily();
              }
        }
        disabled={dailyDone ? !d.onDailyResult : d.loading || !d.dailyNum}
        button={dailyDone ? undefined : d.dailyWarm}
        testId={
          dailyDone
            ? d.onDailyResult
              ? "geo-daily-result"
              : "geo-daily-played"
            : "geo-daily-play"
        }
      />
    </div>,
    <div key="classic" data-testid="geo-solo-card">
      <ModeTile
        picture={{ dark: classicCardDark, light: classicCardLight }}
        mode="classic"
        title={t("hub.solo.title")}
        onClick={d.onClassic}
        button={{ "aria-expanded": d.soloOpen, "aria-controls": "solo" }}
        testId="geo-solo-setup"
      />
    </div>,
    <div key="hunt">
      <ModeTile
        emblem={huntEmblem}
        picture={{ dark: huntCardDark, light: huntCardLight }}
        mode="hunt"
        title={h("tile.title")}
        onClick={d.onHunt}
        button={{ "aria-expanded": d.huntOpen, "aria-controls": "hunt" }}
        testId="hunt-hub-entry"
      />
    </div>,
  ];
  const versus = [
    {
      emblem: duelsEmblem,
      picture: { dark: duelsCardDark, light: duelsCardLight },
      mode: "duels" as const,
      title: t("hub.multi.duels"),
      onClick: d.onDuels,
      testId: "geo-home-duels",
    },
    {
      emblem: rankedEmblem,
      picture: { dark: rankedCardDark, light: rankedCardLight },
      mode: "ranked" as const,
      title: t("hub.multi.ranked"),
      onClick: d.onRanked,
      testId: "geo-home-ranked",
    },
    {
      emblem: partyEmblem,
      picture: { dark: partyCardDark, light: partyCardLight },
      mode: "party" as const,
      title: t("hub.multi.party"),
      onClick: d.onParty,
      testId: "geo-home-party",
    },
  ];

  const nameVar = { "--name": nameSize([t("hub.daily.title"), t("hub.solo.title"), h("tile.title"), ...versus.map((v) => v.title)]) } as React.CSSProperties;

  return (
    <Space>
      <WorldRise
        focus={focus}
        cheer={d.dailyPlayed}
        covered={d.covered}
        hopRef={trainer}
        className={`${LAYOUT} gh-fit max-md:hidden`}
      />
      <HowToHelpButton className="gh-fade absolute right-2 top-4 z-10 text-white max-md:hidden md:right-5 md:top-4 [.light_&]:text-[#2a1f6e]" />
      {/* Wider than a phone: PokéIQ's socials in the bottom-right corner, clear of the world and the cards. */}
      <HeaderHelp />
      <SocialBubbles className="gh-fade absolute bottom-7 right-7 z-10 max-md:hidden" />
      {/* Wider: the way into the world, a slim button centred under the planet, never over it. */}
      <div className={`${LAYOUT} gh-fit pointer-events-none absolute inset-0 z-[2] max-md:hidden`}>
        <div className="gh-in-u absolute inset-x-0 flex justify-center" style={{ top: "calc(var(--gt) + var(--gd) + var(--eg))" }}>
          <Link href="/atlas" className="gh-go pointer-events-auto font-display" data-testid="geo-explorer-wide" {...points("world")}>
            Explore the world
            <ArrowRight aria-hidden strokeWidth={3} />
          </Link>
        </div>
      </div>

      {/*
        Phone: a column (the title on the nav bar's own colour, the single player / multiplayer strip, then its cards, which
        are one to a row). Wider: the Daily and the single-player cards stacked down the left, the world in the middle, the
        multiplayer cards down the right; the column's wrapper steps aside (display: contents) so the same cards serve both.
      */}
      <div
        style={nameVar}
        className={cn(
          `gh-px-near pointer-events-none relative z-[1] flex h-full flex-col px-4 pt-5 [&_button]:pointer-events-auto [&_a]:pointer-events-auto ${LAYOUT} [--gap:clamp(0.45rem,0.6vw,0.85rem)]`,
          "md:grid md:grid-cols-[var(--cw)_1fr_var(--cw)] md:grid-rows-[minmax(0,0.55fr)_auto_auto_1fr] md:gap-x-6",
          "md:px-[var(--side)] md:pb-[clamp(1rem,4vh,2.5rem)] md:pt-[clamp(0.75rem,3vh,2rem)]",
        )}
      >
        <div className="max-md:sr-only md:absolute md:left-1/2 md:top-[clamp(1.5rem,5vh,3rem)] md:-translate-x-1/2">
          <Title />
        </div>
        <div
          className="gh-in-s pointer-events-auto mt-3 max-md:hidden md:col-start-1 md:row-start-2 md:mb-[calc(var(--gap)*1.6)] md:mt-0"
          style={delay(1)}
          {...points("world")}
        >
          <StreakCard streak={d.streak} days={d.days} />
        </div>
        {/* Phone: single player and multiplayer behind a switch, their cards one to a row. */}
        <div
          id="gh-hub"
          role="tablist"
          className="pointer-events-auto relative -mx-4 -mt-5 grid grid-cols-2 overflow-hidden border-b border-white/10 bg-[#130f2e] shadow-[0_16px_14px_-14px_rgb(0_0_0/0.5)] md:hidden [.light_&]:border-[#c3b5fb] [.light_&]:bg-[#d9d0ff] [.light_&]:shadow-[0_16px_14px_-14px_rgb(70_50_170/0.25)]"
        >
          {/* The chosen half: lit, with a pink line under it; it slides across. */}
          <span
            aria-hidden
            className={cn(
              "absolute inset-y-0 left-0 w-1/2 bg-[linear-gradient(180deg,#6f5ff0,#4a3bc4)] shadow-[inset_0_-3px_0_hsl(var(--primary))] transition-transform duration-300 ease-out motion-reduce:transition-none [.light_&]:bg-[linear-gradient(180deg,#ffffff,#f3efff)]",
              side === "multi" && "translate-x-full",
            )}
          />
          <span aria-hidden className="absolute inset-y-0 left-1/2 z-[1] w-px -translate-x-1/2 bg-white/25 [.light_&]:bg-[#b3a4f2]" />
          {(["solo", "multi"] as const).map((s) => (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={side === s}
              aria-controls={s === "solo" ? "hub-solo-modes" : "hub-multi-modes"}
              onClick={() => setSide(s)}
              className={cn(
                "relative z-[1] h-12 font-display text-[0.95rem] font-bold uppercase italic tracking-wide transition-colors",
                side === s
                  ? "text-white [text-shadow:0_2px_0_#1d1552] [.light_&]:text-[#2a1f7a] [.light_&]:[text-shadow:none]"
                  : "text-[#b9afff]/70 [.light_&]:text-[#6b5fb5]",
              )}
            >
              {s === "solo" ? t("hub.play.eyebrow") : t("hub.multi.title")}
            </button>
          ))}
        </div>
        <style>{PHONE_CSS}</style>
        <div className="pointer-events-auto mt-5 flex flex-col gap-3.5 md:hidden [&>div>div]:h-full">
          {side === "solo" ? (
            <>
              <PhoneLead
                mode="daily"
                title={t("hub.daily.title")}
                cta={dailyDone ? null : d.dailyResume ? t("hub.daily.resume", { num: "" }).trim() : t("hub.play.title")}
                sub={dailyDone ? (d.dailyScore !== undefined ? `${t("hub.played")} · ${fmt(d.dailyScore)}` : t("hub.played")) : null}
                onClick={dailyDone ? d.onDailyResult : d.onDaily}
                disabled={dailyDone ? !d.onDailyResult : d.loading || !d.dailyNum}
                button={dailyDone ? undefined : d.dailyWarm}
                foot={<PhoneWeek streak={d.streak} days={d.days} />}
              
                picture={DAILY_PIC}
              />
              <div className={SLOT}>{tiles[1]}</div>
              <div className={SLOT}>{tiles[2]}</div>
            </>
          ) : (
            <>
              {versus.map((v) => (
                <div key={v.testId} className={SLOT}>
                  <ModeTile emblem={v.emblem} picture={v.picture} mode={v.mode} title={v.title} onClick={v.onClick} testId={v.testId} />
                </div>
              ))}
            </>
          )}
        </div>
        <div className="mt-7 grid grid-cols-2 gap-x-3 max-md:hidden md:contents">
          <div
            id="hub-solo-modes"
            className={cn(side === "multi" && "max-md:hidden", "flex min-w-0 flex-col gap-2.5 max-md:gap-5 md:col-start-1 md:row-start-3 md:gap-[var(--gap)]")}
          >
            <span
              className={cn(
                TAB,
                "gh-in-s ml-3 -mb-2.5 self-start max-md:hidden md:-mb-[var(--gap)]",
              )}
              style={delay(2)}
            >
              {t("hub.play.eyebrow")}
            </span>
            {tiles.map((tile, i) => (
              <div
                key={i}
                className={cn(
                  "gh-in-s pointer-events-auto [&>div]:h-full",
                  SLOT,
                )}
                style={delay(3 + i)}
                {...points(tileFocus[i])}
              >
                {tile}
              </div>
            ))}
          </div>
          <div
            id="hub-multi-modes"
            className={cn(side === "solo" && "max-md:hidden", "flex min-w-0 flex-col gap-2.5 max-md:gap-5 md:col-start-3 md:row-start-3 md:gap-[var(--gap)]")}
          >
            <span
              className={cn(
                TAB,
                "gh-in-e ml-3 -mb-2.5 self-start max-md:hidden md:-mb-[var(--gap)]",
              )}
              style={delay(1)}
            >
              {t("hub.multi.title")}
            </span>
            {versus.map((v, i) => (
              <div
                key={v.testId}
                className={cn(
                  "gh-in-e [&>button]:h-full",
                  SLOT,
                )}
                style={delay(2 + i)}
              >
                <ModeTile
                  emblem={v.emblem} picture={v.picture}
                  mode={v.mode}
                  title={v.title}
                  onClick={v.onClick}
                  testId={v.testId}
                />
              </div>
            ))}
          </div>
        </div>
        {/* Phone: the world to explore, under the games on both sides: the same card as theirs. */}
        <div className="pointer-events-auto mt-3.5 md:hidden [&>*]:h-full"><div className="aspect-[2.24/1] w-full">
          <ModeTile picture={{ dark: explorerDark, light: explorerLight }} mode="classic" title="Explorer" href="/atlas" testId="geo-explorer" /></div>
        </div>
        {/* Phone: the socials in a row under the modes. */}
        <div className="pointer-events-auto mt-8 space-y-6 md:hidden">
          {children}
        </div>
        <SocialBubbles className="pointer-events-auto justify-center pb-2 pt-8 md:hidden" />
      </div>
    </Space>
  );
}
