/* eslint-disable @next/next/no-img-element -- item sprites are tiny remote PNGs */
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { SHARE_IMAGES, jsonLd, pageMetadata } from "@/lib/seo";
import { breadcrumbList } from "@/lib/structured-data";
import { ITEMS, getItem, moveFromApiSlug, speciesBySlug } from "@/lib/dex/data";
import { itemSpriteUrl } from "@/lib/dex/build";
import { dexLocal, itemCategory, type DexLocal } from "@/lib/dex/local";
import type { Translator } from "@/i18n/catalog";
import { Section } from "@/components/pokedex/entry/Reveal";
import { TypeBadge } from "@/components/pokedex/TypeBadge";
import { DetailHero, DetailNav } from "@/components/pokedex/detail/DetailParts";
import { pagerFor } from "@/lib/dex/neighbours";
import { getLocale, serverT } from "@/i18n/server";
import dexRef from "@/messages/dex-ref";

/**
 * Built the first time someone opens it, then cached: none of these pages are pre-built with each deployment
 * (thousands of them made every build about 2 GB, which Vercel bills to store, and most of each build's minutes).
 * An unknown address still 404s: the page itself calls notFound().
 */
export const dynamicParams = true;

export function generateStaticParams() {
  return [];
}

type T = Translator<typeof dexRef.en>;

/** What a variant's PokéAPI name points to ("card-key--letsgo", "leaf-letter--eevee"). */
const VARIANTS = ["letsgo", "galar", "pikachu", "eevee"] as const;
type Variant = (typeof VARIANTS)[number];

/**
 * An item's name for its tab title. A few names belong to two items (a
 * game's own version of a key item, two Heavy Balls): a twin's title adds
 * its category when that tells them apart, else what its name points to.
 */
function titleName(t: T, L: DexLocal, i: (typeof ITEMS)[number]): string {
  const name = L.item(i.name);
  const twins = ITEMS.filter((o) => o !== i && o.name === i.name);
  if (!twins.length) return name;
  if (twins.every((o) => o.category !== i.category)) return t("item.twin", { name, detail: itemCategory(t, i.category) });
  const variant = i.slug.split("--")[1] ?? "";
  return VARIANTS.includes(variant as Variant) ? t("item.twin", { name, detail: t(`item.variant.${variant as Variant}`) }) : name;
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const i = getItem((await params).slug);
  if (!i) return {};
  const t = serverT(dexRef);
  const L = await dexLocal(getLocale());
  const name = L.item(i.name);
  const effect = L.locale === "en" ? i.effect : (L.itemText(i.slug) ?? "");
  return pageMetadata({
    title: t("item.metaTitle", { name: titleName(t, L, i) }),
    description: t("item.metaDescription", { name, category: itemCategory(t, i.category), effect }),
    path: `/pokedex/items/${i.slug}`,
    image: SHARE_IMAGES.pokedex,
    socialTitle: t("social", { name }),
  });
}

export default async function ItemPage({ params }: PageProps) {
  const item = getItem((await params).slug);
  if (!item) notFound();
  const t = serverT(dexRef);
  const L = await dexLocal(getLocale());
  const name = L.item(item.name);
  const effect = L.locale === "en" ? item.effect : L.itemText(item.slug);
  const versions = (list: string[]) => list.map(L.version).join(L.locale === "ja" ? "、" : ", ");
  const held = item.held.flatMap(([slug, rarity]) => {
    const s = speciesBySlug(slug);
    return s ? [{ s, rarity }] : [];
  });
  const pager = pagerFor(ITEMS, (x) => x.slug === item.slug, (x) => ({ href: `/pokedex/items/${x.slug}`, label: L.item(x.name) }));
  const byGen = new Map<number, [string, string][]>();
  for (const [gen, vg, move] of item.machines) {
    const list = byGen.get(gen) ?? [];
    list.push([vg, move]);
    byGen.set(gen, list);
  }
  let idx = 0;

  return (
    <article className="mx-auto max-w-6xl space-y-10">
      <DetailNav tab="items" label={t("item.back")} pager={pager} />
      <DetailHero
        kicker={t("item.kicker", { category: itemCategory(t, item.category) })}
        title={name}
        media={
          <span className="screen art-well flex h-24 w-24 shrink-0 items-center justify-center rounded-md">
            <img src={itemSpriteUrl(item.slug)} alt={t("item.sprite", { name })} width={64} height={64} data-testid="item-sprite" className="relative z-[1] h-16 w-16 object-contain [image-rendering:pixelated]" />
          </span>
        }
      >
        <p className="max-w-2xl text-foreground/90">{effect || t("item.noEffect")}</p>
      </DetailHero>

      <Section id="games" index={++idx} title={t("item.games")} subtitle={t("item.gamesSub")}>
        <div className="flex flex-wrap gap-1.5">
          {item.gens.map((g) => (
            <span key={g} className="rounded-sm border border-primary bg-primary px-2.5 py-1.5 font-pixel text-[10px] uppercase tracking-wider text-primary-foreground">
              {t("item.gen", { g })}
            </span>
          ))}
        </div>
      </Section>

      {byGen.size > 0 && (
        <Section id="teaches" index={++idx} title={t("item.teaches")} subtitle={t("item.teachesSub")}>
          <div className="hud space-y-4 rounded-lg border bg-card p-4">
            {[...byGen.entries()].map(([gen, rows]) => (
              <div key={gen} className="space-y-2">
                <h3 className="font-pixel text-[10px] uppercase tracking-wider text-muted-foreground">{t("item.gen", { g: gen })}</h3>
                <ul className="divide-y divide-foreground/5 text-sm">
                  {rows.map(([vg, move]) => {
                    const m = moveFromApiSlug(move);
                    return (
                      <li key={vg} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
                        <span className="text-muted-foreground">{L.versionGroup(vg)}</span>
                        <span className="flex items-center gap-2 font-semibold">
                          {m ? (
                            <>
                              <TypeBadge type={m.type} size="sm" label={L.locale === "en" ? undefined : L.type(m.type)} />
                              <Link href={`/pokedex/moves/${m.slug}`} className="hover:text-screen">{L.move(m.name)}</Link>
                            </>
                          ) : (
                            move
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </Section>
      )}

      {held.length > 0 && (
        <Section id="held" index={++idx} title={t("item.held")}>
          <div className="hud overflow-x-auto rounded-lg border bg-card p-2" data-hscroll>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="p-2">{t("item.colPokemon")}</th>
                  <th className="p-2">{t("item.colChance")}</th>
                </tr>
              </thead>
              <tbody>
                {held.map(({ s, rarity }) => (
                  <tr key={s.id} className="border-b border-foreground/5 align-top" data-testid="item-holder">
                    <td className="p-2 font-semibold">
                      <Link href={`/pokemon/${s.slug}`} className="hover:text-screen">{L.species(s.id, s.name)}</Link>
                    </td>
                    <td className="space-y-0.5 p-2 text-xs text-muted-foreground">
                      {rarity.map(([pct, list]) => (
                        <div key={pct}>
                          <span className="font-mono text-foreground">{pct}%</span> · {versions(list)}
                        </div>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbList([{ name: t("crumb.pokedex"), path: "/pokedex" }, { name: t("crumb.items"), path: "/pokedex/items" }, { name, path: `/pokedex/items/${item.slug}` }])) }} />
    </article>
  );
}
