import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { landingMeta } from "@/components/site/Landing";
import { readKeys } from "@/lib/cloudflare/paste";
import { at, seo, url } from "@/lib/site";
import { allStills } from "@/lib/stills";
import { TEMPLATES } from "@/lib/templates";
import { THEMES } from "@/lib/themes/registry";

describe("the public pages", () => {
  it("say how many templates and themes there really are", () => {
    // These numbers are written out on the landing page, in the page titles and in the film.
    expect(TEMPLATES).toHaveLength(42);
    expect(THEMES).toHaveLength(54);
  });
  it("have a ready-made picture for every preview, and none too many", () => {
    // If this fails, a theme, a template or a poster was added or removed: npm run stills
    const want = [...allStills("en"), ...allStills("bn")].map((s) => `${s.key}.webp`).sort();
    expect(readdirSync("public/stills").sort()).toEqual(want);
  });
  it("fit in a search result", () => {
    for (const m of Object.values(landingMeta)) {
      expect([...m.title].length).toBeLessThanOrEqual(65);
      expect([...m.description].length).toBeLessThanOrEqual(175);
    }
  });
  it("point at each other in both languages", () => {
    const en = seo({ lang: "en", path: "/guide", title: "a", description: "b" });
    const bn = seo({ lang: "bn", path: "/guide", title: "a", description: "b" });
    expect(en.alternates?.languages).toEqual(bn.alternates?.languages);
    expect(en.alternates?.canonical).not.toEqual(bn.alternates?.canonical);
    expect(at("bn", "/")).toBe("/bn");
    expect(at("bn", "/guide")).toBe("/bn/guide");
  });
  it("are all in the sitemap, and the personal ones are not", () => {
    const list = sitemap().map((e) => e.url);
    expect(new Set(list).size).toBe(list.length);
    for (const p of ["/", "/bn", "/guide", "/bn/guide", "/guide/cloudflare-key", "/bn/guide/cloudflare-key", "/templates", "/themes"]) expect(list).toContain(url(p));
    for (const p of ["/app", "/studio", "/settings", "/videos", "/captions"]) expect(list).not.toContain(url(p));
  });
  it("may be read by search engines, the API may not", () => {
    expect(robots()).toMatchObject({ rules: { allow: "/", disallow: ["/api/"] }, sitemap: url("/sitemap.xml") });
  });
  it("have a matching IndexNow key", () => {
    const keys = readdirSync("public").filter((f) => /^[a-f0-9]{32}\.txt$/.test(f));
    expect(keys).toHaveLength(1);
    expect(readFileSync(`public/${keys[0]}`, "utf8")).toBe(keys[0].slice(0, 32));
  });
});

describe("pasting the Cloudflare key", () => {
  // Made up for this test.
  const id = "0123456789abcdef0123456789abcdef";
  const token = "abcDEF123_-abcDEF123_-abcDEF123_-abcDEF1";
  it("finds the token and the account ID however they were copied", () => {
    expect(readKeys(`CLOUDFLARE_API_TOKEN=${token}\nCLOUDFLARE_ACCOUNT_ID=${id}`)).toEqual({ token, accountId: id });
    expect(readKeys(`curl https://api.cloudflare.com/client/v4/accounts/${id}/ai/run/x -H "Authorization: Bearer ${token}"`)).toEqual({ token, accountId: id });
    expect(readKeys(`https://dash.cloudflare.com/${id}/ai/workers-ai`)).toEqual({ accountId: id });
  });
  it("takes a token that is named as one, whatever its length", () => {
    expect(readKeys(`CLOUDFLARE_API_TOKEN="${token}xyz"\nCLOUDFLARE_ACCOUNT_ID=${id}`)).toEqual({ token: `${token}xyz`, accountId: id });
    expect(readKeys(`cfut_${token}`)).toEqual({ token: `cfut_${token}` });
  });
  it("leaves ordinary text alone", () => {
    expect(readKeys("Tea first. Then the world.")).toEqual({});
  });
});
