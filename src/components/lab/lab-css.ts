/**
 * The 3D Lab's motion: a neon floor running toward the viewer in the hero,
 * floating screenshots, a slow drift over each card's picture and a race
 * track for a card without one. All of it is CSS (no WebGL on /lab), and all
 * of it stops for prefers-reduced-motion.
 */
export const LAB_CSS = `
.lab-hero{background:#070a17}
/* From lg the page fits one screen: the hero takes the height the header and the row of cards leave it (never taller than its picture
   wants), its title grows with it (small enough to stay clear of the scene's Pokémon), and the full-width scene fades softly behind the title. */
@media (min-width:1024px){
  .lab-hero{--lab-h:clamp(190px,calc(100dvh - 465px),385px)}
  .lab-hero .lab-title{font-size:calc(var(--lab-h) * .2)}
  .lab-hero-art{-webkit-mask-image:linear-gradient(90deg,rgb(0 0 0/.18),rgb(0 0 0/.55) 22%,#000 46%);mask-image:linear-gradient(90deg,rgb(0 0 0/.18),rgb(0 0 0/.55) 22%,#000 46%)}
}
.lab-floor{position:absolute;left:-60%;right:-60%;bottom:-1px;height:34%;transform-origin:50% 100%;transform:perspective(420px) rotateX(64deg);
  background-image:linear-gradient(hsl(var(--screen) / .42) 1.5px,transparent 1.5px),linear-gradient(90deg,hsl(var(--screen) / .32) 1.5px,transparent 1.5px);
  background-size:64px 64px;animation:lab-floor 2.6s linear infinite;
  -webkit-mask-image:linear-gradient(to bottom,transparent 0%,#000 55%);mask-image:linear-gradient(to bottom,transparent 0%,#000 55%);}
@keyframes lab-floor{to{background-position:0 64px,0 0}}
@media (max-width:1023px){.lab-floor{height:30%}}
.lab-title{text-shadow:0 0 28px hsl(var(--screen) / .45)}
/* By day the hero is a bright lavender stage (the theme's own colours, not the device-dark ones), its floor and glows in violet and pink. */
:root.light .lab-hero{color-scheme:light;--background:250 40% 97%;--foreground:248 42% 11%;--card:0 0% 100%;--card-foreground:248 42% 11%;
  --primary:340 80% 48%;--primary-fill:340 80% 48%;--primary-foreground:0 0% 100%;--primary-shadow:338 70% 36%;--secondary:248 32% 91%;
  --secondary-foreground:248 42% 11%;--secondary-shadow:248 24% 76%;--muted:248 32% 93%;--muted-foreground:248 14% 36%;--accent:248 32% 91%;
  --accent-foreground:248 42% 11%;--success:154 70% 28%;--screen:262 72% 54%;--border:248 26% 86%;--input:248 26% 80%;--ring:262 72% 54%;
  --shade:248 32% 78%;--tint-ink:45%;color:hsl(var(--foreground));background:#ededfb;}
:root.light .lab-hero .lab-floor{background-image:linear-gradient(hsl(var(--screen) / .3) 1.5px,transparent 1.5px),linear-gradient(90deg,hsl(var(--screen) / .22) 1.5px,transparent 1.5px)}
:root.light .lab-title{text-shadow:0 2px 18px hsl(var(--screen) / .22)}
:root.light .lab-title b{text-shadow:0 2px 18px hsl(var(--primary) / .3)}
/* The cards' pictures are art, not device screens: no scanlines over them. */
.lab-card .screen::after{display:none}
:root.light .lab-panel{box-shadow:0 26px 50px rgb(70 50 170 / .22),0 0 28px hsl(var(--lab-accent, var(--screen)) / .2)}
.lab-title b{color:hsl(var(--primary));text-shadow:0 0 22px hsl(var(--primary) / .75),0 0 60px hsl(var(--primary) / .35)}
.lab-stack{perspective:1400px}
.lab-panel{position:absolute;overflow:hidden;border-radius:12px;border:1px solid hsl(var(--screen) / .45);
  box-shadow:0 30px 60px rgb(0 0 0 / .55),0 0 32px hsl(var(--lab-accent, var(--screen)) / .28);
  animation:lab-float 7s ease-in-out infinite alternate;}
.lab-panel::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 35%,rgb(255 255 255 / .16) 48%,transparent 60%);background-size:260% 100%;animation:lab-sheen 7s ease-in-out infinite}
@keyframes lab-float{from{translate:0 -7px}to{translate:0 9px}}
@keyframes lab-sheen{0%,55%{background-position:120% 0}100%{background-position:-40% 0}}
.lab-kb{animation:lab-kb 24s ease-in-out infinite alternate;transform-origin:var(--kb-o,50% 50%)}
@keyframes lab-kb{from{transform:scale(1)}to{transform:scale(1.07)}}
.lab-card:hover .lab-kb,.lab-card:focus-within .lab-kb{animation-duration:9s}
.lab-glow{box-shadow:0 0 0 1px hsl(var(--lab-accent) / .0),0 0 0 hsl(var(--lab-accent) / 0);transition:box-shadow .25s,border-color .25s}
.lab-card:hover .lab-glow{border-color:hsl(var(--lab-accent) / .6);box-shadow:0 0 0 1px hsl(var(--lab-accent) / .35),0 0 40px hsl(var(--lab-accent) / .18)}
.lab-accent{color:hsl(var(--lab-accent))}
.light .lab-accent{color:color-mix(in oklab,hsl(var(--lab-accent)) 55%,black)}
.lab-led{color:hsl(var(--lab-accent))}

/* A card's name is two lines at most and its sentence (from sm; phones show none) three; the grid's rows make every card as tall as the tallest. */
.lab-card-title{line-height:1.15;padding-top:.06em;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
/* From sm a card is outlined in the lab's violet, brighter along its top, so the row reads apart from the hero above it. */
@media (min-width:640px){
  .lab-card-pitch{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
  .lab-glow{border-color:hsl(var(--lab-accent) / .38);border-top:2px solid hsl(var(--lab-accent) / .85)}
}

/* A night race track: lanes running into the distance, runners streaking to the line. */
.lab-track{background:radial-gradient(60% 45% at 20% 0%,rgb(255 244 214 / .28),transparent 70%),radial-gradient(60% 45% at 80% 0%,rgb(255 244 214 / .22),transparent 70%),linear-gradient(180deg,#0a0820,#140c2a 45%,#0b0718)}
.lab-lanes{position:absolute;inset:44% 0 0 0;background:repeating-linear-gradient(180deg,rgb(255 255 255 / .5) 0 2px,transparent 2px 25%),linear-gradient(180deg,#8a2a3e,#5e1828);box-shadow:inset 0 18px 30px rgb(0 0 0 / .45)}
.lab-finish{position:absolute;top:44%;bottom:0;right:14%;width:22px;background:conic-gradient(#fff 25%,#111 0 50%,#fff 0 75%,#111 0) 0 0/11px 11px;opacity:.9}
.lab-runner{position:absolute;left:-12%;height:10px;width:16%;border-radius:999px;background:linear-gradient(90deg,transparent,hsl(var(--lab-accent)) 70%,#fff);box-shadow:0 0 18px hsl(var(--lab-accent));animation:lab-run var(--d,3s) cubic-bezier(.5,0,.3,1) infinite}
@keyframes lab-run{0%{transform:translateX(0)}80%,100%{transform:translateX(620%)}}

/* Phones: the pictures hold still (the drift costs main-thread time on a phone and is barely seen at this size). */
@media (max-width:639px){.lab-kb{animation:none}}

@media (prefers-reduced-motion: reduce){
  .lab-floor,.lab-panel,.lab-panel::after,.lab-kb,.lab-runner{animation:none!important}
}
`;
