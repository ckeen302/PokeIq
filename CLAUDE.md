# PokéIQ: instructions for every session

## Vercel cost: read this before doing anything that ships

The site is on Vercel Pro ($20/month). The owner must never pay more than that. In Nov–Dec 2026 a bill hit
$128.65 because of how this repo was worked on: 187 builds in about two weeks, every build pre-rendering
6,773 pages (about 2 GB), and every deployment kept forever. Never let that happen again.

**Builds are locked.** `vercel.json`'s `ignoreCommand` skips every Vercel build unless the commit's message
contains `[deploy]`, and `git.deploymentEnabled` already skips every branch but `main`. Never write `[deploy]` in a
commit, PR title or merge message unless the owner has said, for that release, to go live. Never remove or weaken
that `ignoreCommand`.

**A `[deploy]` merge to `main` is a paid production build.** So:

- Never push or merge to `main`, and never open a PR, without the owner's explicit go-ahead.
- When the owner does want to go live: one merge with all the work batched into it, never a series of small PRs.
- Before any change, ask yourself what it costs on Vercel, and say so to the owner if the answer isn't "nothing".

**Things that cost money, and the rules for each:**

| Cost | Rule |
|---|---|
| Build minutes | Keep builds small and few. Don't add build-time work (pre-rendering, image generation, data crunching). |
| Deployment storage | Every deployment Vercel keeps is billed every month. Don't pre-render large page sets: use `generateStaticParams() { return []; }` with `dynamicParams = true` (pages build on first visit, then cache) and call `notFound()` for unknown params. Don't add big files to `public/`. |
| ISR writes/reads | No short `revalidate` times on pages with many paths. Prefer long revalidation or fully static. |
| Function invocations / CPU | No new crons, polling endpoints or server work per request without a reason the owner agreed to. |
| Image optimization | Use pre-sized images; don't route large image sets through `next/image` optimization. |
| Add-ons | Never suggest enabling a paid Vercel add-on or a bigger build machine. |

If a change could add any Vercel cost, stop and tell the owner first, with an estimate. "Not a dollar" is the standard.
