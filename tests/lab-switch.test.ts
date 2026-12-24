import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";
import { LAB_LIVE, isLabPath } from "@/lib/lab";

/** The 3D Lab and Pokémon Sizes come off (and back on) the site with one switch: LAB_LIVE in src/lib/lab.ts. */
describe("the 3D Lab switch", () => {
  const isLab = (path: string) => /^\/(lab|pokedex\/sizes)(\/|$)/.test(path);

  it("the sitemap lists their pages only while they're on", async () => {
    const { default: sitemap } = await import("@/app/sitemap");
    const urls = (await sitemap()).map((e) => new URL(e.url).pathname);
    expect(urls.some(isLab)).toBe(LAB_LIVE);
    expect(urls).toContain("/pokeguessr/globe");
  });

  it("their addresses forward only while they're off, and never permanently", async () => {
    const rules = (await nextConfig.redirects!()).filter((r) => isLab(r.source));
    expect(rules.length > 0).toBe(!LAB_LIVE);
    for (const r of rules) expect(r).toMatchObject({ permanent: false });
    expect(isLabPath("/pokeguessr/globe")).toBe(LAB_LIVE);
  });
});
