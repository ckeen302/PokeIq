import type { NextConfig } from "next";
import path from "node:path";
import { LIVE_OTHER_LOCALES } from "./src/i18n/config";
import { ROOM_MOVED } from "./src/lib/rooms";
import { LAB_LIVE } from "./src/lib/lab";
import { ORDERS } from "./src/lib/sizes/order";
import { LEADERBOARD_BOARDS } from "./src/lib/leaderboard-boards";

/**
 * The image optimizer takes only the site's own pictures (see `images` below).
 * WebP only: AVIF saves a few KB but its cold encode (~1s) is felt mid-quiz.
 * Question media that must stay secret (silhouettes, cries) never uses this
 * pipeline — it's served by /api/media behind encrypted tokens.
 *
 * Security headers stay clear of a script Content-Security-Policy: Next's
 * inline bootstrap scripts and Vercel Analytics would need nonces. The CSP
 * says who may frame the site (nobody, as X-Frame-Options says), and shuts
 * the two doors that need no nonce: a planted <base> tag re-pointing every
 * relative URL, and plugin content (<object>/<embed>, which the site never uses).
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

/**
 * Files in /public keep their names across deploys, so they aren't immutable,
 * but they rarely change: a browser reuses them for a day instead of asking
 * the CDN again on every page.
 */
const staticAssetCache = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];
/** Pokémon artwork (public/art) never changes for a species: a month in the browser, and revalidated quietly after that. */
const artCache = [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=31536000" }];
/**
 * Share images rendered on request for one Pokémon, size page, timeline entry or quiz result: the same
 * bytes for everyone until the next deploy, so Vercel's CDN keeps them (Next's own header for these is
 * browser-only max-age). Vercel clears its CDN on every deploy.
 */
const ogCdnCache = [{ key: "CDN-Cache-Control", value: "max-age=86400, stale-while-revalidate=604800" }];

/** A path rule for every live language's copy of a page as well (/es/..., /ja/...): nothing while English is the only one. */
const withLocales = <T extends { source: string; destination?: string }>(rule: T): T[] => [
  rule,
  ...LIVE_OTHER_LOCALES.map((l) => ({
    ...rule,
    source: `/${l}${rule.source}`,
    ...(rule.destination !== undefined && { destination: rule.destination.startsWith("/") ? `/${l}${rule.destination}` : rule.destination }),
  })),
];

/** The modules an English-only build swaps for their `.english` twins (see `webpack` below). */
const ENGLISH_TWINS = /[\\/]src[\\/](?:components[\\/]layout[\\/]RootChrome|components[\\/]ui[\\/]Anchor|components[\\/]i18n[\\/]Lazy|i18n[\\/](?:navigation|paths|catalog|client))\.tsx?$/;

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Pages in other languages (src/app/[locale]/**/*.locale.tsx, src/app/sitemap-index.xml) exist only in a build with a
  // language besides English live: an English-only build is exactly the site without languages.
  pageExtensions: LIVE_OTHER_LOCALES.length ? ["locale.tsx", "locale.ts", "tsx", "ts", "jsx", "js"] : ["tsx", "ts", "jsx", "js"],
  // Translations (src/messages/**/*.json) are compiled from ICU text to compact arrays at build time (src/i18n/catalog.ts).
  webpack(config, { webpack }) {
    // English-only builds: each module with an `.english` twin (the language plumbing of the root layout, the links,
    // the navigation hooks, the language controls) is that twin, so the browser gets exactly the code it had before
    // languages existed. tests/i18n-foundation.test.ts keeps every twin's exports equal to its module's.
    if (!LIVE_OTHER_LOCALES.length) {
      config.plugins.push(
        // ui/PlainLink is next/link itself (the request is rewritten before Next resolves it, so its own aliases apply).
        new webpack.NormalModuleReplacementPlugin(/^@\/components\/ui\/PlainLink$/, "next/link"),
        new webpack.NormalModuleReplacementPlugin(ENGLISH_TWINS, (resource: { createData?: { resource?: string } }) => {
          const file = resource.createData?.resource;
          if (file && ENGLISH_TWINS.test(file)) resource.createData!.resource = file.replace(/\.(tsx?)$/, ".english.$1");
        })
      );
    }
    config.module.rules.push({ test: /[\\/]src[\\/]messages[\\/].+\.json$/, use: [path.resolve("scripts/i18n/icu-loader.cjs")] });
    // English messages become a JavaScript module of strings and small functions (no formatter needed in the browser).
    config.module.rules.push({ test: /[\\/]src[\\/]messages[\\/]en[\\/][^\\/]+\.json$/, type: "javascript/auto" });
    // The language modules and message namespaces have no side effects: whatever a page doesn't use is left out.
    config.module.rules.push({ test: /[\\/]src[\\/](?:i18n|messages)[\\/][^\\/]+\.tsx?$/, sideEffects: false });
    // Each t("key") carries the English it shows (scripts/i18n/inline-loader.cjs), so a page doesn't carry whole namespaces.
    config.module.rules.push({
      test: /[\\/]src[\\/](?!i18n[\\/]|messages[\\/]).+\.tsx?$/,
      enforce: "pre",
      use: [path.resolve("scripts/i18n/inline-loader.cjs")],
    });
    return config;
  },
  // The live languages (src/i18n/config.ts), inlined into server and browser code at build time.
  // I18N_PREVIEW=1 (local review only, never on Vercel's production) serves every page in every live language.
  env: {
    LIVE_LOCALES: LIVE_OTHER_LOCALES.join(","),
    I18N_PREVIEW: process.env.I18N_PREVIEW === "1" && process.env.VERCEL_ENV !== "production" ? "1" : "",
  },
  // Pages that render on request stream their <title>, description and
  // canonical tag after the first bytes, except to the crawlers named here,
  // which get them in <head>. Next's own list leaves Googlebot out (it runs
  // JavaScript); it is added so Google's raw HTML has them in <head> too.
  htmlLimitedBots:
    /Googlebot|[\w-]+-Google|Google-[\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight/i,
  // The battle simulator runs as plain Node modules: bundled and minified,
  // its state serializer (which records constructor names) breaks.
  // The cry decoder (Safari's WAV cries) carries a Web Worker shim that
  // requires by computed path: loaded from node_modules, not bundled.
  serverExternalPackages: ["pokemon-showdown", "@pkmn/sim", "@wasm-audio-decoders/ogg-vorbis"],
  // Showdown loads its data, formats and random-team generators with
  // computed require() paths, which file tracing can't follow.
  // Link-preview cards drawn on request (invites, Pokémon pages) read their
  // fonts from disk by a computed path.
  outputFileTracingIncludes: {
    ...Object.fromEntries(
      // Friends name battles (challenges, "now playing") and profiles read battle records: the same engine.
      ["/api/battle/**", "/battle/**", "/api/friends/**", "/api/presence", "/api/live", "/u/**", "/[locale]/battle/**", "/[locale]/u/**"].map((route) => [route, ["./node_modules/pokemon-showdown/dist/{config,data,lib,sim}/**/*.{js,json}"]])
    ),
    "/**/opengraph-image*": ["./src/assets/fonts/*.ttf"],
    // A size comparison's card is a route of its own (it reads ?vs=).
    "/pokedex/sizes/compare/og": ["./src/assets/fonts/*.ttf"],
    "/lab/mass-battle/og": ["./src/assets/fonts/*.ttf"],
    // A Shiny Pokémon Maker design's card recolours the sprite from its data file.
    "/tools/pokeball-maker/og": ["./src/assets/fonts/*.ttf"],
    "/tools/shiny-maker/og": ["./src/assets/fonts/*.ttf", "./public/shiny-maker/px/*.json", "./public/shiny-maker/hd/*.png", "./public/shiny-maker/art/*.png"],
    // The Tier List Maker's cards draw the template's or the shared result's Pokémon, from the roster (Showdown's data).
    "/tools/tier-list/[template]/og": ["./src/assets/fonts/*.ttf", "./public/sizes/art/256/*.webp", "./node_modules/pokemon-showdown/dist/{config,data,lib,sim}/**/*.{js,json}"],
    "/tools/tier-list/og": ["./src/assets/fonts/*.ttf", "./public/sizes/art/256/*.webp"],
    // The Favorite Pokémon Picker's shared links name their Pokémon (title) and draw them (card) from the roster.
    ...Object.fromEntries(
      ["/tools/favorite-pokemon-picker/og", "/tools/favorite-pokemon-picker/shared", "/[locale]/tools/favorite-pokemon-picker/shared"].map((route) => [
        route,
        ["./src/assets/fonts/*.ttf", "./public/sizes/art/256/*.webp", "./node_modules/pokemon-showdown/dist/{config,data,lib,sim}/**/*.{js,json}"],
      ])
    ),
    // The Catch Rate Calculator's card draws the Pokémon from the site's own pictures.
    "/tools/catch-rate-calculator/og": ["./src/assets/fonts/*.ttf", "./public/sizes/art/256/*.webp"],
    // A shared PokéGuessr result's card draws the map that was played, by a computed path.
    "/pokeguessr/r/**": ["./public/geo/maps/*.webp"],
    "/[locale]/pokeguessr/r/**": ["./public/geo/maps/*.webp"],
    // The learn card's facts come from the Pokédex's places, which read the encounter tables from disk.
    "/api/geo/learn": ["./src/data/encounters/*.json"],
  },
  // Pokémon Sizes in another order (?by=speed&dir=desc) renders at its own route, so each order is a cached page
  // while the address people share stays the query; without ?by= (or with an unknown one) it is Height.
  async rewrites() {
    const by = { type: "query" as const, key: "by", value: `(?<by>${ORDERS.map((o) => o.param).join("|")})` };
    const desc = { type: "query" as const, key: "dir", value: "desc" };
    const noBy = { type: "query" as const, key: "by" };
    const pages = [
      ["/pokedex/sizes", "/pokedex/sizes/by"],
      // A preset's or a Pokémon's page (a comparison reads the query itself).
      ["/pokedex/sizes/:slug((?!compare$|by$)[a-z0-9-]+)", "/pokedex/sizes/:slug/by"],
    ];
    // A bare leaderboard link is a cached page per board; with a date or a format it renders per request.
    const boardQuery = { type: "query" as const, key: "board", value: `(?<board>${LEADERBOARD_BOARDS.join("|")})` };
    const bare = [{ type: "query" as const, key: "date" }, { type: "query" as const, key: "format" }];
    return {
      beforeFiles: [
        ...pages.flatMap(([source, to]) => [
          { source, has: [by, desc], destination: `${to}/:by-desc` },
          { source, has: [by], destination: `${to}/:by` },
          { source, has: [desc], missing: [noBy], destination: `${to}/height-desc` },
        ]),
        { source: "/leaderboard", has: [boardQuery], missing: bare, destination: "/leaderboard/board/:board" },
        { source: "/leaderboard", missing: [{ type: "query" as const, key: "board" }, ...bare], destination: "/leaderboard/board/daily" },
        // A shared tier list (?s=…) renders per link (its result and preview card); the template's own page stays static.
        { source: "/tools/tier-list/:template([a-z0-9-]+)", has: [{ type: "query" as const, key: "s" }], destination: "/tools/tier-list/:template/shared" },
        // The same for a Shiny Pokémon Maker or Poké Ball Maker design (?d=…), and a Mass Battle link (?b=, ?ask=, ?v=).
        { source: "/tools/shiny-maker", has: [{ type: "query" as const, key: "d" }], destination: "/tools/shiny-maker/shared" },
        { source: "/tools/pokeball-maker", has: [{ type: "query" as const, key: "d" }], destination: "/tools/pokeball-maker/shared" },
        // A Favorite Pokémon Picker result (?d=…).
        { source: "/tools/favorite-pokemon-picker", has: [{ type: "query" as const, key: "d" }], destination: "/tools/favorite-pokemon-picker/shared" },
        // A Catch Rate Calculator encounter (?p=… and the rest of its inputs).
        { source: "/tools/catch-rate-calculator", has: [{ type: "query" as const, key: "p" }], destination: "/tools/catch-rate-calculator/shared" },
        ...["b", "ask", "v"].map((key) => ({ source: "/lab/mass-battle", has: [{ type: "query" as const, key }], destination: "/lab/mass-battle/shared" })),
      ].flatMap(withLocales),
      afterFiles: [],
      fallback: [],
    };
  },
  // Battle profiles became the trainer's profile; merged chat rooms point to their new room.
  async redirects() {
    return [
      // English has no prefix: /en and /en/... go to the page's one English address (308).
      { source: "/en", destination: "/", permanent: true },
      { source: "/en/:path*", destination: "/:path*", permanent: true },
      // Every rule below also applies inside each live language (/es/guessr → /es/pokeguessr).
      ...[
        { source: "/battle/player/:name", destination: "/u/:name", permanent: true },
        // The two games that were called by their plain names now live at their Pokémon-style addresses, like /pokedle and /pikadoku:
        // old links (shared duels and challenges, search results, bookmarks) keep working, with the rest of the path and the query.
        { source: "/play", destination: "/quiz", permanent: true },
        { source: "/guessr", destination: "/pokeguessr", permanent: true },
        { source: "/guessr/:path*", destination: "/pokeguessr/:path*", permanent: true },
        { source: "/connections", destination: "/pokeconnections", permanent: true },
        { source: "/connections/:path*", destination: "/pokeconnections/:path*", permanent: true },
        // The Pokédex rankings pages are gone (the Pokédex's own filters and sort do the same job): old links land on the Pokédex.
        { source: "/pokedex/rankings", destination: "/pokedex", permanent: true },
        { source: "/pokedex/rankings/:path*", destination: "/pokedex", permanent: true },
        // The Shiny Hunt Counter is gone: old links (shared hunts included) land on the Tools page.
        { source: "/tools/shiny-hunt-counter", destination: "/tools", permanent: true },
        { source: "/tools/shiny-hunt-counter/:path*", destination: "/tools", permanent: true },
        // The 3D Lab and Pokémon Sizes are off for now (LAB_LIVE in src/lib/lab.ts): their pages go to the Pokédex or the home page. Temporary, so
        // browsers and Google don't remember it. Paths with a dot are its pictures in public/lab, which other pages still show.
        ...(LAB_LIVE
          ? []
          : [
              { source: "/lab/pokedex", destination: "/pokedex", permanent: false },
              { source: "/pokedex/sizes", destination: "/pokedex", permanent: false },
              { source: "/pokedex/sizes/:path*", destination: "/pokedex", permanent: false },
              { source: "/lab", destination: "/", permanent: false },
              { source: "/lab/:path([^.]+)", destination: "/", permanent: false },
            ]),
      ].flatMap(withLocales),
      // The old address forwards to playpokeiq.com, path and query kept. /api stays put so
      // webhooks, crons and OAuth callbacks registered on the old host keep working.
      { source: "/:path((?!api/).*)", has: [{ type: "host", value: "pokeiq.vercel.app" }], destination: "https://playpokeiq.com/:path", permanent: true },
      ...Object.entries(ROOM_MOVED)
        .map(([from, to]) => ({ source: `/rooms/${from}`, destination: `/rooms/${to}`, permanent: true }))
        .flatMap(withLocales),
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      ...["/geo/maps/:path*", "/geo/howto-demo.webp", "/home/:path*", "/battle/fx/:path*", "/atlas/:path*", "/icon-192.png", "/icon-512.png", "/logo.svg"].map((source) => ({
        source,
        headers: staticAssetCache,
      })),
      // The same for the pictures, sprite data and music in these folders. Matched by file type, since /lab is also a page.
      { source: `/:dir(games|movies|lab|shiny-maker|pokeball-maker|audio|splash)/:file(.+\\.(?:webp|png|jpg|svg|json|ogg|mp3|m4a))`, headers: staticAssetCache },
      { source: "/art/:path*", headers: artCache },
      // The size comparison's and the race's figures, relief maps and far atlas never change for a Pokémon either (the atlas's names are hashed).
      ...["/race/art/:path*", "/race/depth/:path*", "/race/tex/:path*", "/sizes/art/:path*", "/sizes/depth/:path*", "/sizes/far/:path*", "/sizes/tex/:path*", "/sizes/env/:path*"].map((source) => ({ source, headers: artCache })),
      ...["/pokemon/:slug/opengraph-image", "/pokedex/sizes/:slug/opengraph-image", "/pokedex/timeline/:event/opengraph-image", "/quiz/which-pokemon/:slug/opengraph-image"]
        .map((source) => ({ source, headers: ogCdnCache }))
        .flatMap(withLocales),
      // A language's share images (drawn on request, at /<lang>/…/opengraph-image-<id>/<lang>) are cached like the English ones.
      ...(LIVE_OTHER_LOCALES.length ? [{ source: `/:locale(${LIVE_OTHER_LOCALES.join("|")})/:path*/opengraph-image-:id/:lang`, headers: ogCdnCache }] : []),
    ];
  },
  images: {
    formats: ["image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    // Vercel's free plan optimizes a few thousand new pictures a month, and any address the optimizer
    // accepts can be asked for at every width: it takes only the site's own pictures that use it (the
    // Lab's screenshots and images imported in code), at one quality, and no remote ones. Sprites and
    // artwork are drawn as they are (unoptimized, or a plain <img>).
    remotePatterns: [],
    localPatterns: [{ pathname: "/lab/**", search: "" }, { pathname: "/_next/static/media/**", search: "" }],
    qualities: [75],
  },
};

export default nextConfig;
