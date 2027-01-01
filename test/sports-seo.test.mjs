import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { startServer } from "../scripts/serve.mjs";
import { SPORT_PAGES, sportContent, sportPreview, previewPath, studioLink } from "../scripts/sport-pages.mjs";
import { parseMatchText, validateProject, applyParsed, esc, MODES } from "../src/engine.mjs";

const SITE = "https://matchreel-studio.vercel.app";
let server, base;
before(async () => {
  if (process.env.TEST_BASE_URL) base = process.env.TEST_BASE_URL.replace(/\/$/, "");
  else {
    execFileSync("node", ["scripts/build.mjs"], { stdio: "pipe" });
    server = await startServer(0);
    base = "http://127.0.0.1:" + server.address().port;
  }
});
after(() => server?.close());

const decode = s => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, k) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[k]);
const pathOf = (p, lang) => "/" + p.paths[lang] + "/";
const cache = new Map();
async function get(path) {
  if (!cache.has(path)) cache.set(path, (async () => {
    const r = await fetch(base + path);
    assert.equal(r.status, 200, path);
    return await r.text();
  })());
  return cache.get(path);
}
const hrefs = html => [...html.matchAll(/<a\s[^>]*href="([^"]+)"/g)].map(m => decode(m[1]));
const graph = html => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(m => {
  const d = JSON.parse(m[1]);
  assert.equal(d["@context"], "https://schema.org");
  return d["@graph"] || [d];
});

for (const p of SPORT_PAGES) for (const lang of ["en", "hu"]) {
  test("Sports SEO: example notes parse for " + p.sport + " (" + lang + ")", () => {
    const c = sportContent(p, lang);
    const parsed = parseMatchText(c.notes);
    assert.equal(parsed.sport, p.sport);
    for (const key of ["home", "away", "homeScore", "awayScore", "detail", "competition"]) assert.equal(parsed[key] ?? "", c.project[key], key);
    assert.deepEqual(parsed.events, c.project.events);
    const project = validateProject(applyParsed(c.project, parsed));
    assert.equal(project.mode, "result");
    assert.equal(project.sport, p.sport);
  });
}

for (const p of SPORT_PAGES) for (const lang of ["en", "hu"]) {
  test("Sports SEO: metadata and FAQs for " + p.sport + " (" + lang + ")", async () => {
    const path = pathOf(p, lang);
    const other = lang === "en" ? "hu" : "en";
    const h = await get(path);
    assert.equal(h, readFileSync("dist" + path + "index.html", "utf8"));
    assert.ok(h.includes('<html lang="' + lang + '">'));
    assert.ok(h.includes('<link rel="canonical" href="' + SITE + path + '">'));
    assert.ok(h.includes('<link rel="alternate" hreflang="en" href="' + SITE + pathOf(p, "en") + '">'));
    assert.ok(h.includes('<link rel="alternate" hreflang="hu" href="' + SITE + pathOf(p, "hu") + '">'));
    assert.ok(h.includes('<link rel="alternate" hreflang="x-default" href="' + SITE + pathOf(p, "en") + '">'));
    assert.equal((h.match(/<h1[ >]/g) || []).length, 1);
    assert.ok(h.includes("<h1>" + esc(p[lang].title) + "</h1>"));
    assert.ok(h.includes('<meta name="description" content="' + esc(p[lang].description) + '">'));
    const languageSwitch = h.match(/<a id="language-switch"[^>]*>/)[0];
    assert.ok(languageSwitch.includes('href="' + pathOf(p, other) + '"'));

    const data = graph(h);
    const faqs = data.filter(d => d["@type"] === "FAQPage");
    assert.equal(faqs.length, 1);
    assert.equal(faqs[0].inLanguage, lang);
    assert.equal(faqs[0].url, SITE + path);
    const visible = [...h.matchAll(/<details><summary>(.*?)<\/summary><p>(.*?)<\/p><\/details>/g)].map(m => [decode(m[1]), decode(m[2])]);
    assert.equal(visible.length, 5);
    assert.deepEqual(faqs[0].mainEntity.map(q => {
      assert.equal(q["@type"], "Question");
      assert.equal(q.acceptedAnswer["@type"], "Answer");
      return [q.name, q.acceptedAnswer.text];
    }), visible);
    assert.deepEqual(visible, sportContent(p, lang).faqs);
    const crumbs = data.find(d => d["@type"] === "BreadcrumbList");
    assert.equal(crumbs.itemListElement[1].item, SITE + path);

    const preview = await get("/" + previewPath(p, lang));
    assert.equal(preview, sportPreview(p, lang));
    assert.match(preview, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
    assert.doesNotMatch(preview, /<animate|NaN|undefined/);
    assert.ok(preview.includes(esc(String(sportContent(p, lang).project.home))));
  });
}

test("Sports SEO: unique metadata, sitemap and llms.txt entries", async () => {
  assert.deepEqual(SPORT_PAGES.map(p => p.sport), ["basketball", "volleyball", "futsal"]);
  const sitemap = await get("/sitemap.xml");
  const locs = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
  assert.equal(locs.length, 16);
  assert.equal(new Set(locs).size, locs.length);
  const llms = await get("/llms.txt");
  const titles = new Set(), descriptions = new Set();
  for (const p of SPORT_PAGES) for (const lang of ["en", "hu"]) {
    const url = SITE + pathOf(p, lang);
    assert.equal(locs.filter(l => l === url).length, 1, url);
    assert.ok(llms.split("\n").includes("- " + url), url);
    const h = await get(pathOf(p, lang));
    titles.add(h.match(/<title>(.*?)<\/title>/)[1]);
    descriptions.add(h.match(/<meta name="description" content="([^"]*)">/)[1]);
  }
  assert.equal(titles.size, 6);
  assert.equal(descriptions.size, 6);
});

test("Sports SEO: localized studio, pricing and discovery links resolve", async () => {
  for (const p of SPORT_PAGES) for (const lang of ["en", "hu"]) {
    const path = pathOf(p, lang);
    const h = await get(path);
    const main = h.match(/<main id="main">([\s\S]*?)<\/main>/)[1];
    const links = hrefs(main);
    const home = lang === "hu" ? "/hu/" : "/";
    const pricing = lang === "hu" ? "/hu/pricing/" : "/pricing/";
    for (const mode of MODES) assert.ok(links.includes(studioLink(p, lang, mode)), path + " " + mode);
    assert.ok(links.includes(pricing));
    assert.ok(links.includes(pricing + "#plan-compare"));
    assert.ok(links.includes(home + "#batch-export"));
    for (const q of SPORT_PAGES.filter(q => q !== p)) assert.ok(links.includes(pathOf(q, lang)));
    assert.doesNotMatch(h, /stripe\.com|lemonsqueezy\.com|type="email"|autocomplete="cc-/i);
    for (const link of hrefs(h)) {
      const u = new URL(link, base + path);
      if (u.origin !== new URL(base).origin) continue;
      const target = await get(u.pathname);
      if (u.hash) assert.ok(target.includes('id="' + u.hash.slice(1) + '"'), link);
    }
    assert.ok(hrefs((await get(home)).match(/<main id="main">([\s\S]*?)<\/main>/)[1]).includes(path), home + " -> " + path);
    assert.ok(hrefs((await get(pricing)).match(/<footer>([\s\S]*?)<\/footer>/)[1]).includes(path), pricing + " -> " + path);
  }
});
