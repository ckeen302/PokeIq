/**
 * PokéIQ mark: a Poké Ball whose upper shell is a brain (two hemispheres,
 * folded gyri), with a plain white button. One source of
 * truth for the header logo, favicons, PWA icons and Open Graph images.
 */
export const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1240 1240">
  <defs>
    <linearGradient id="pk-brain" x1=".35" y1="0" x2=".65" y2="1"><stop offset="0" stop-color="#ff86ab"/><stop offset=".55" stop-color="#fb5588"/><stop offset="1" stop-color="#ec3673"/></linearGradient>
    <linearGradient id="pk-shell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8f7ff"/><stop offset="1" stop-color="#d6d0f8"/></linearGradient>
    <linearGradient id="pk-core" x1=".3" y1=".1" x2=".7" y2=".95"><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#e6e2fa"/></linearGradient>
    <clipPath id="pk-dome"><path d="M96 620a524 524 0 0 1 1048 0z"/></clipPath>
  </defs>
  <circle cx="620" cy="620" r="594" fill="#120f24"/>
  <path d="M96 620a524 524 0 0 1 1048 0z" fill="url(#pk-brain)"/>
  <path d="M96 620a524 524 0 0 0 1048 0z" fill="url(#pk-shell)"/>
  <g clip-path="url(#pk-dome)" fill="none" stroke="#970f3c" stroke-width="35" stroke-linecap="round">
    <path d="M634 80C592 150 610 205 630 240S650 310 628 350 604 420 624 470"/>
    <path d="M236 411C262 341 322 314 387 302S512 256 526 178"/>
    <path d="M1004 411C978 341 918 314 853 302S728 256 714 178"/>
    <path d="M321 451C368 390 478 385 506 510"/>
    <path d="M919 451C872 390 762 385 734 510"/>
  </g>
  <path d="M266 279C328 212 400 166 489 147" fill="none" stroke="#fff" stroke-width="30" stroke-linecap="round" opacity=".45"/>
  <path d="M60 569h1120v102H60z" fill="#120f24"/>
  <circle cx="620" cy="620" r="181" fill="#120f24"/>
  <circle cx="620" cy="620" r="126" fill="#d9d4f6"/>
  <circle cx="617" cy="615" r="108" fill="url(#pk-core)"/>
</svg>`;
