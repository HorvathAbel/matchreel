import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { startServer } from "../scripts/serve.mjs";

let server,base;
before(async()=>{
 if(process.env.TEST_BASE_URL)base=process.env.TEST_BASE_URL.replace(/\/$/,"");
 else{execFileSync("node",["scripts/build.mjs"],{stdio:"pipe"});server=await startServer(0);base="http://127.0.0.1:"+server.address().port;}
});
after(()=>server?.close());

const paths=["/","/hu/","/pricing/","/hu/pricing/","/football-match-result-video/","/tennis-padel-match-video/","/matchday-lineup-video/","/merkozesvideo-keszites/","/tenisz-padel-merkozesvideo/","/kezdocsapat-merkozesnap-video/"];
const {SPORT_PAGES}=await import("../scripts/sport-pages.mjs");
paths.push(...SPORT_PAGES.flatMap(p=>["/"+p.paths.en+"/","/"+p.paths.hu+"/"]));
for(const path of paths)test("HTTP: page "+path,async()=>{
 const r=await fetch(base+path);assert.equal(r.status,200);
 assert.match(r.headers.get("content-type")||"",/text\/html/);
 const html=await r.text();
 assert.match(html,/MatchReel/);
 assert.match(html,new RegExp('<html lang="'+(path.startsWith("/hu/")||path.includes("merkozes")||path.includes("kezdocsapat")?"hu":"en")+'"'));
 assert.match(html,/<link rel="canonical"/);
 if(existsSync("dist"+path+"index.html"))assert.equal(html,readFileSync("dist"+path+"index.html","utf8"));
});
test("HTTP: scripts, styles and favicon",async()=>{
 for(const f of ["app.js","batch.mjs","zip.mjs","engine.mjs","clubs.mjs","renderer.mjs","export.mjs","audio.mjs","mp4mux.mjs","pricing.js","styles.css","favicon.svg"]){
 const r=await fetch(base+"/assets/"+f);assert.equal(r.status,200,f);
 if(f.endsWith(".js")||f.endsWith(".mjs"))assert.match(r.headers.get("content-type"),/javascript/);
 assert.equal(await r.text(),readFileSync("dist/assets/"+f,"utf8"),f);
 }
});
test("HTTP: internal links resolve",async()=>{
 const seen=new Set();
 for(const p of paths){
 const html=await(await fetch(base+p)).text();
 for(const m of html.matchAll(/<a\s[^>]*href="([^"]+)"/g)){
 const u=new URL(m[1].replaceAll("&amp;","&"),base+p);
 if(u.origin!==new URL(base).origin)continue;
 u.hash="";seen.add(u.href);
 }
 }
 for(const u of seen)assert.equal((await fetch(u)).status,200,u);
});
test("HTTP: sitemap, robots and llms.txt",async()=>{
 const s=await fetch(base+"/sitemap.xml");assert.equal(s.status,200);
 assert.equal(((await s.text()).match(/<loc>/g)||[]).length,paths.length);
 for(const p of ["/robots.txt","/llms.txt"]){const r=await fetch(base+p);assert.equal(r.status,200);assert.match(await r.text(),p.includes("robots")?/Sitemap/:/MatchReel/);}
});
test("HTTP: pricing compares Free, Pro and Club plans",async()=>{
 for(const [p,caption] of [["/pricing/","Compare the plans"],["/hu/pricing/","Csomagok összehasonlítása"]]){
 const h=await(await fetch(base+p)).text();
 assert.match(h,/id="plan-compare"/);
 assert.ok(h.includes(caption),caption);
 assert.match(h,/\$6 \/ month \(planned\)|6 \$ \/ hó \(tervezett\)/);
 assert.match(h,/\$19 \/ month \(planned\)|19 \$ \/ hó \(tervezett\)/);
 }
});
test("HTTP: studio explains the optional watermark and links to planned plans",async()=>{
 for(const [p,href] of [["/","/pricing/#interest"],["/hu/","/hu/pricing/#interest"]]){
 const h=await(await fetch(base+p)).text();
 assert.match(h,/id="watermark-note"/);
 assert.match(h,/id="watermark-pitch" hidden/);
 assert.ok(h.includes('id="watermark-pitch-link" href="'+href+'"'),href);
 }
});
test("HTTP: missing page returns 404",async()=>{
 assert.equal((await fetch(base+"/this-page-does-not-exist")).status,404);
});
test("HTTP: pricing contains no checkout or payment fields",async()=>{
 for(const p of ["/pricing/","/hu/pricing/"]){
 const h=await(await fetch(base+p)).text();
 assert.match(h,/interest-form/);
 assert.doesNotMatch(h,/stripe\.com|lemonsqueezy\.com|type="email"|autocomplete="cc-/i);
 }
});
test("HTTP: club kits are available in English and Hungarian and linked from pricing",async()=>{
 for(const [p,label,price] of [["/","Saved club kits","/pricing/"],["/hu/","Mentett klubcsomagok","/hu/pricing/"]]){
 const h=await(await fetch(base+p)).text();
 assert.match(h,/id="club-kits"/);assert.ok(h.includes(label),label);
 const pr=await(await fetch(base+price)).text();
 assert.ok(pr.includes('href="'+p+'#club-kits"'),price);
 }
});

test("HTTP: batch export is available in English and Hungarian and linked from pricing",async()=>{
 for(const [p,label,price] of [["/","Download the whole round as a ZIP","/pricing/"],["/hu/","A teljes forduló letöltése ZIP-ben","/hu/pricing/"]]){
  const h=await(await fetch(base+p)).text();
  assert.match(h,/id="batch-export"/);assert.match(h,/id="batch-start"/);assert.ok(h.includes(label),label);
  const pr=await(await fetch(base+price)).text();
  assert.ok(pr.includes('href="'+p+'#batch-export"'),price);
 }
});

for(const lang of ["en","hu"])test("HTTP: audio controls and pricing links ("+lang+")",async()=>{
 const prefix=lang==="hu"?"/hu/":"/";
 const studio=await(await fetch(base+prefix)).text();
 const prices=await(await fetch(base+prefix+"pricing/")).text();
 assert.match(studio,/id="audio-settings"/);
 for(const mode of ["none","arena","anthem","calm","effects"])assert.ok(studio.includes('<option value="'+mode+'">'),mode);
 assert.match(studio,/id="audio-volume"/);
 assert.match(studio,/id="audio-effects"/);
 assert.match(studio,/id="audio-preview"/);
 assert.ok(studio.includes(lang==="hu"?"Zene és hanghatások":"Music and sound effects"));
 assert.ok(prices.includes('id="pricing-audio"><a href="'+prefix+'#audio-settings"'));
 const row=prices.match(/<tr><th scope="row">(?:Music and sound effects|Zene és hanghatások)<\/th>(.*?)<\/tr>/);
 assert.ok(row);
 assert.ok(row[1].includes(lang==="hu"?"Az előzetesben ingyenes":"Free in the preview"));
 assert.doesNotMatch(studio,/Exported videos are silent|Az exportált videók hang nélküliek/);
});
