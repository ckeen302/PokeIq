/**
 * Animated PokéIQ mark for loading states: the brain-topped Poké Ball
 * wobbles like a catch in progress, its folds trace themselves in, and the
 * psychic core sends out ripples. Pure SVG + CSS, so it renders before any
 * JavaScript loads. `idPrefix` keeps gradient ids unique when two are on
 * the page at once.
 */
export function BootLoader({ idPrefix, label = "Loading" }: { idPrefix: string; label?: string }) {
  const id = (name: string) => `${idPrefix}-${name}`;
  return (
    <div className="flex flex-col items-center gap-5" role="status" aria-label={`${label}…`}>
      <div className="relative h-28 w-28">
        <span className="boot-ripple" aria-hidden />
        <span className="boot-ripple [animation-delay:0.9s]" aria-hidden />
        <span className="boot-beam" aria-hidden />
        <span className="boot-rays" aria-hidden>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <i key={a} style={{ transform: `rotate(${a}deg)` }} />
          ))}
        </span>
        <svg viewBox="0 0 100 100" className="boot-ball relative h-full w-full overflow-visible" aria-hidden>
          <defs>
            <linearGradient id={id("brain")} x1=".35" y1="0" x2=".65" y2="1">
              <stop offset="0" stopColor="#ff86ab" />
              <stop offset=".55" stopColor="#fb5588" />
              <stop offset="1" stopColor="#ec3673" />
            </linearGradient>
            <linearGradient id={id("shell")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f8f7ff" />
              <stop offset="1" stopColor="#d6d0f8" />
            </linearGradient>
            <linearGradient id={id("core")} x1=".3" y1=".1" x2=".7" y2=".95">
              <stop offset=".5" stopColor="#fff" />
              <stop offset="1" stopColor="#e6e2fa" />
            </linearGradient>
            <clipPath id={id("dome")}>
              <path d="M96 620a524 524 0 0 1 1048 0z" />
            </clipPath>
          </defs>
          <g className="boot-bottom">
            <path d="M5 50a45 45 0 0 0 90 0z" fill={`url(#${id("shell")})`} />
            <path d="M5 50a45 45 0 0 0 90 0" fill="none" stroke="#120f24" strokeWidth="6" />
          </g>
          {/* The inside of the ball, seen once the lid swings up and back on its rear hinge. */}
          <ellipse className="boot-mouth" cx="50" cy="50" rx="43" ry="13" fill="#fff4f8" stroke="#120f24" strokeWidth="3" />
          <g className="boot-top">
          <path d="M5 50a45 45 0 0 1 90 0z" fill={`url(#${id("brain")})`} />
          {/* Folds and shine are drawn in the logo file's own 1240-unit space. */}
          <g transform="scale(0.0806452)">
            <g clipPath={`url(#${id("dome")})`}>
              <g className="boot-gyri" fill="none" stroke="#970f3c" strokeWidth="35" strokeLinecap="round">
                {GYRI.map((d) => (
                  <path key={d} d={d} pathLength={1} />
                ))}
              </g>
            </g>
            <path d="M266 279C328 212 400 166 489 147" fill="none" stroke="#fff" strokeWidth="30" strokeLinecap="round" opacity=".45" />
          </g>
          <path d="M5 50a45 45 0 0 1 90 0" fill="none" stroke="#120f24" strokeWidth="6" />
          <rect x="5" y="45.5" width="90" height="4.5" fill="#120f24" />
          </g>
          <rect x="5" y="50" width="90" height="4.5" fill="#120f24" />
          <circle cx="50" cy="50" r="15" fill="#120f24" />
          <circle cx="50" cy="50" r="10.2" fill="#d9d4f6" />
          <circle className="boot-core" cx="50" cy="50" r="8.7" fill={`url(#${id("core")})`} />
        </svg>
      </div>
      <div className="text-center">
        <div className="font-display text-xl font-bold uppercase tracking-[0.2em]">
          Poké<span className="text-primary">IQ</span>
        </div>
        <div className="hud-label mt-2 text-screen">
          {label}
          <span className="boot-dots" aria-hidden />
        </div>
      </div>
    </div>
  );
}

const GYRI = [
  "M634 80C592 150 610 205 630 240S650 310 628 350 604 420 624 470",
  "M236 411C262 341 322 314 387 302S512 256 526 178",
  "M1004 411C978 341 918 314 853 302S728 256 714 178",
  "M321 451C368 390 478 385 506 510",
  "M919 451C872 390 762 385 734 510",
];
