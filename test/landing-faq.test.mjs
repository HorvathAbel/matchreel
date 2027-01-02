import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { startServer } from "../scripts/serve.mjs";
import { landingFaqs, landingFaqContent } from "../scripts/landing-faqs.mjs";

const SITE = "https://matchreel-studio.vercel.app";
const pages = [
  { path: "football-match-result-video", lang: "en", sport: "football", mode: "result", other: "merkozesvideo-keszites" },
  { path: "tennis-padel-match-video", lang: "en", sport: "tennis", mode: "result", other: "tenisz-padel-merkozesvideo" },
  { path: "matchday-lineup-video", lang: "en", sport: "football", mode: "lineup", other: "kezdocsapat-merkozesnap-video" },
  { path: "merkozesvideo-keszites", lang: "hu", sport: "football", mode: "result", other: "football-match-result-video" },
  { path: "tenisz-padel-merkozesvideo", lang: "hu", sport: "tennis", mode: "result", other: "tennis-padel-match-video" },
  { path: "kezdocsapat-merkozesnap-video", lang: "hu", sport: "futsal", mode: "lineup", other: "matchday-lineup-video" }
];
const decode = s => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, k) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[k]);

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

test("Landing FAQ: translations match and unsafe input is escaped", () => {
  for (const lang of ["en", "hu"]) {
    const chosen = pages.filter(p => p.lang === lang).map(p => landingFaqs(p, lang));
    assert.equal(new Set(chosen.map(f => f[0][0])).size, 3);
    for (const faqs of chosen) {
      assert.equal(faqs.length, 5);
      assert.equal(new Set(faqs.map(f => f[0])).size, 5);
    }
  }
  for (const p of pages) {
    const other = pages.find(x => x.path === p.other);
    assert.equal(landingFaqs(p, p.lang).length, landingFaqs(other, other.lang).length);
  }
  const hostile = landingFaqContent({ ...pages[0], title: '</script><script>alert(1)</script>' }, "en", SITE);
  const serialized = JSON.stringify(hostile.jsonld);
  assert.equal(JSON.parse(serialized)["@graph"][0].name, '</script><script>alert(1)</script>');
});

for (const p of pages) test("HTTP: landing FAQ and structured data /" + p.path + "/", async () => {
  const path = "/" + p.path + "/";
  const r = await fetch(base + path);
  assert.equal(r.status, 200);
  const h = await r.text();
  assert.equal(h, readFileSync("dist" + path + "index.html", "utf8"));
  assert.ok(h.includes('<html lang="' + p.lang + '">'));
  const scripts = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0]["@context"], "https://schema.org");
  const graph = scripts[0]["@graph"];
  const faq = graph.filter(d => d["@type"] === "FAQPage");
  assert.equal(faq.length, 1);
  assert.equal(faq[0].url, SITE + path);
  assert.equal(faq[0]["@id"], SITE + path + "#faq");
  assert.equal(faq[0].inLanguage, p.lang);
  const section = h.match(/<section class="section" id="faq"[\s\S]*?<\/section>/);
  assert.ok(section, "visible FAQ section");
  assert.ok(section[0].includes(p.lang === "hu" ? "Gyakori kérdések" : "Frequently asked questions"));
  const visible = [...section[0].matchAll(/<details><summary>(.*?)<\/summary><p>(.*?)<\/p><\/details>/g)].map(m => [decode(m[1]), decode(m[2])]);
  assert.equal(visible.length, 5);
  assert.deepEqual(visible, landingFaqs(p, p.lang));
  assert.deepEqual(faq[0].mainEntity.map(q => {
    assert.equal(q["@type"], "Question");
    assert.equal(q.acceptedAnswer["@type"], "Answer");
    return [q.name, q.acceptedAnswer.text];
  }), visible);

  const crumbs = graph.find(d => d["@type"] === "BreadcrumbList");
  assert.deepEqual(crumbs.itemListElement.map(c => [c.position, c.item]), [
    [1, SITE + (p.lang === "hu" ? "/hu/" : "/")],
    [2, SITE + path]
  ]);
  assert.ok(h.includes('id="template-cta" class="btn primary" href="' + (p.lang === "hu" ? "/hu/" : "/") + "?sport=" + p.sport + "&mode=" + p.mode + '#studio"'));
  assert.ok(h.includes(SITE + "/" + p.other + "/"));
  const pricing = p.lang === "hu" ? "/hu/pricing/" : "/pricing/";
  assert.ok(section[0].includes('href="' + pricing + '#plan-compare"'));
  const price = await fetch(base + pricing);
  assert.equal(price.status, 200);
  assert.ok((await price.text()).includes('id="plan-compare"'));
});
