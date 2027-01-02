import { readZip } from "./helpers/zip.mjs";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startServer } from "../scripts/serve.mjs";

const chrome = [process.env.CHROME_PATH, "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find(p => p && existsSync(p));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let server, base, proc, ws, send, profile;
const errors = [];
const shots = process.env.SHOT_DIR;

before(async () => {
  assert.ok(chrome, "Chrome or Chromium is required for UI tests");
  if (process.env.TEST_BASE_URL) base = process.env.TEST_BASE_URL.replace(/\/$/, "");
  else {
    execFileSync("node", ["scripts/build.mjs"], { stdio: "pipe" });
    server = await startServer(0);
    base = "http://127.0.0.1:" + server.address().port;
  }
  profile = mkdtempSync(join(tmpdir(), "matchreel-ui-"));
  proc = spawn(chrome, ["--headless=new", "--no-sandbox", "--disable-gpu", "--autoplay-policy=no-user-gesture-required", "--remote-debugging-port=0", "--user-data-dir=" + profile, "--window-size=1440,1100", "about:blank"], { stdio: "ignore" });
  let port;
  for (let i = 0; i < 100 && !port; i++) {
    try { port = Number(readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n")[0]); } catch {}
    if (!port) await sleep(100);
  }
  assert.ok(port, "Chrome started");
  const target = (await (await fetch("http://127.0.0.1:" + port + "/json")).json()).find(x => x.type === "page");
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map();
  ws.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
    if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
  };
  send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send("Runtime.enable"); await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: 'window.__downloads=[]; const oc=HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click=function(){if(this.download){const d={name:this.download};window.__downloads.push(d);fetch(this.href).then(r=>r.blob()).then(async b=>{const u=new Uint8Array(await b.arrayBuffer());let s="";for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));d.type=b.type;d.size=b.size;d.base64=btoa(s);});return;}return oc.call(this);};' });
  await open("/");
});
after(async () => {
  try { ws?.close(); } catch {}
  if (proc) proc.kill();
  if (server) server.close();
  await sleep(200);
  if (profile) { try { rmSync(profile, { recursive: true, force: true }); } catch {} }
});

async function ev(expression) {
  const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error("evaluate failed: " + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
  return r.result?.result?.value;
}
async function open(path, staticPage = false) {
  await send("Page.navigate", { url: "about:blank" });
  await sleep(50);
  await send("Page.navigate", { url: base + path });
  for (let i = 0; i < 150; i++) {
    await sleep(100);
    if (await ev('document.readyState === "complete" && location.href === ' + JSON.stringify(new URL(base + path).href) + (staticPage || path.includes("pricing") ? "" : ' && !!window.matchreel?.ready'))) return;
  }
  throw new Error("Page did not load: " + path);
}
const get = () => ev("window.matchreel.getProject()");
const click = id => ev('document.getElementById(' + JSON.stringify(id) + ').click()');
const set = (id, value, event = "change") => ev('(()=>{const e=document.getElementById(' + JSON.stringify(id) + ');e.value=' + JSON.stringify(value) + ';e.dispatchEvent(new Event(' + JSON.stringify(event) + ',{bubbles:true}));})()');
const shot = async name => {
  if (!shots) return;
  mkdirSync(shots, { recursive: true });
  const r = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(shots, name + ".png"), Buffer.from(r.result.data, "base64"));
};
const canvasData = () => ev("document.getElementById('canvas').toDataURL('image/png')");
async function upload(id, name, content, type = "text/plain") {
  await ev('(()=>{const input=document.getElementById(' + JSON.stringify(id) + ');const dt=new DataTransfer();dt.items.add(new File([' + JSON.stringify(content) + '],' + JSON.stringify(name) + ',{type:' + JSON.stringify(type) + '}));input.files=dt.files;input.dispatchEvent(new Event("change",{bubbles:true}));})()');
  await sleep(150);
}
async function waitFor(expression, ms = 30000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (await ev(expression)) return; await sleep(100); }
  throw new Error("Timeout: " + expression + " | " + await ev("document.getElementById('status')?.textContent"));
}

const { sampleProject, timeline } = await import("../src/engine.mjs");

async function exported(id) {
  const n = await ev("window.__downloads.length");
  await click(id);
  await waitFor("window.__downloads.length > " + n + " && !!window.__downloads[" + n + "].base64", 90000);
  const d = await ev("window.__downloads[" + n + "]");
  await sleep(100);
  return { ...d, bytes: Buffer.from(d.base64, "base64") };
}
async function importBase64Json(content) {
  await upload("open-project", "project.json", content, "application/json");
  await sleep(250);
}
const reset = () => ev('(async()=>{const m=await import("/assets/engine.mjs");await matchreel.setProject(m.sampleProject());})()');

test("UI: studio loads and animates the sample", async () => {
  const p = await get();
  assert.equal(p.home, "Riverside FC");
  assert.equal(p.homeScore, 3);
  await shot("desktop");
  await ev("matchreel.seek(0.2)");
  const a = await canvasData();
  await ev("matchreel.seek(3)");
  assert.notEqual(a, await canvasData());
  const colors = await ev('(()=>{const c=document.getElementById("canvas"),d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;const s=new Set();for(let i=0;i<d.length;i+=400)s.add(d[i]+","+d[i+1]+","+d[i+2]);return s.size})()');
  assert.ok(colors > 20);
});

test("UI: editing, validation and swapping teams", async () => {
  await reset();
  await set("home", "Árvácska SC");
  await set("homeScore", "0");
  assert.equal((await get()).home, "Árvácska SC");
  assert.equal((await get()).homeScore, 0);
  await set("homeScore", "-1");
  assert.equal(await ev("document.getElementById('export-mp4').disabled"), true);
  assert.equal(await ev("document.getElementById('status').classList.contains('error')"), true);
  await set("homeScore", "2");
  assert.equal(await ev("document.getElementById('export-mp4').disabled"), false);
  await click("swap"); await sleep(200);
  const p = await get();
  assert.equal(p.away, "Árvácska SC");
  assert.equal(p.homeScore, 1);
  assert.equal(p.awayScore, 2);
});

test("UI: Hungarian notes import replaces previous match details", async () => {
  await reset();
  await set("notes", "Sportág: tenisz\nHazai: Alfa TK\nVendég: Béta TK\nEredmény: 2-0\nRészletek: 6-2, 6-4", "input");
  await click("parse"); await sleep(200);
  const p = await get();
  assert.equal(p.home, "Alfa TK");
  assert.equal(p.away, "Béta TK");
  assert.equal(p.sport, "tennis");
  assert.equal(p.homeScore, 2);
  assert.equal(p.events.length, 0);
  assert.equal(p.venue, "");
  await click("prompt");
  assert.match(await ev("document.getElementById('prompt-text').value"), /do not invent/i);
});

test("UI: fixture and lineup modes and all aspect ratios", async () => {
  await reset();
  for (const [aspect, w, h] of [["1:1",720,720],["9:16",720,1280],["16:9",1280,720],["4:5",720,900]]) {
    await set("aspect", aspect);
    assert.deepEqual(await ev("[document.getElementById('canvas').width,document.getElementById('canvas').height]"), [w,h]);
  }
  for (const mode of ["fixture","lineup","result"]) {
    await ev("document.querySelector('[data-mode=" + mode + "]').click()");
    assert.equal((await get()).mode, mode);
  }
  await set("sport","padel");
  await click("load-sample"); await sleep(200);
  assert.equal((await get()).sport, "padel");
});

test("UI: logo and background upload, rejection and removal", async () => {
  await reset();
  await ev('(async()=>{const c=document.createElement("canvas");c.width=200;c.height=100;const g=c.getContext("2d");g.fillStyle="#ff0000";g.fillRect(0,0,200,100);const b=await new Promise(r=>c.toBlob(r,"image/png"));for(const id of ["homeLogo","photo"]){const dt=new DataTransfer();dt.items.add(new File([b],"test.png",{type:"image/png"}));const e=document.getElementById(id);e.files=dt.files;e.dispatchEvent(new Event("change",{bubbles:true}));}})()');
  await waitFor("!!matchreel.getProject().homeLogo && !!matchreel.getProject().photo");
  await upload("awayLogo","bad.txt","bad","text/plain");
  assert.equal((await get()).awayLogo,null);
  const svg=await exported("export-svg");
  assert.equal((svg.bytes.toString().match(/<image /g)||[]).length,2);
  await ev("document.querySelector('[data-remove=photo]').click()");
  assert.equal((await get()).photo,null);
});

test("UI: project JSON save and restore", async () => {
  await reset();
  await set("home","Saved Club");
  const d=await exported("save-project");
  assert.equal(JSON.parse(d.bytes).home,"Saved Club");
  await reset();
  await importBase64Json(d.bytes.toString());
  assert.equal((await get()).home,"Saved Club");
  await importBase64Json("{invalid");
  assert.equal((await get()).home,"Saved Club");
  assert.equal(await ev("document.getElementById('status').classList.contains('error')"),true);
});

test("UI: CSV import and match selection", async () => {
  await reset();
  await upload("csv","matches.csv","home,away,home_score,away_score\nAlpha,Beta,2,0\nGamma,Delta,,\n","text/csv");
  await waitFor("matchreel.getProject().home==='Alpha'");
  await set("csv-select","1");await sleep(200);
  const p=await get();
  assert.equal(p.home,"Gamma");assert.equal(p.mode,"fixture");
  const d=await exported("csv-sample");
  assert.match(d.bytes.toString(),/^home,away/);
});

test("UI: PNG, animated SVG and caption exports", async () => {
  await reset();
  const png=await exported("export-png");
  assert.equal(png.bytes.subarray(1,4).toString(),"PNG");
  assert.equal(png.bytes.readUInt32BE(16),720);
  const svg=await exported("export-svg");
  assert.match(svg.bytes.toString(),/<animate /);
  assert.equal(await ev("!new DOMParser().parseFromString("+JSON.stringify(svg.bytes.toString())+",'image/svg+xml').querySelector('parsererror')"),true);
  await click("caption-toggle");
  assert.match(await ev("document.getElementById('caption').value"),/Riverside FC 3–1 Northfield SC/);
});

function probe(d,ext) {
  const dir=mkdtempSync(join(tmpdir(),"matchreel-media-"));
  try{
    const f=join(dir,"video."+ext);writeFileSync(f,d.bytes);
    return JSON.parse(execFileSync("ffprobe",["-v","error","-show_entries","stream=codec_name,width,height,nb_frames:format=duration,format_name","-of","json",f],{encoding:"utf8"}));
  }finally{rmSync(dir,{recursive:true,force:true});}
}

test("UI: MP4 export produces a valid H.264 video", async () => {
  await reset();
  await set("duration","6");
  const d=await exported("export-mp4");
  assert.match(d.name,/\.mp4$/);
  const info=probe(d,"mp4");
  assert.equal(info.streams[0].codec_name,"h264");
  assert.equal(info.streams[0].width,720);
  assert.equal(Number(info.streams[0].nb_frames),180);
  assert.ok(Math.abs(Number(info.format.duration)-6)<0.2);
  await waitFor("!document.getElementById('offer').hidden");
});

test("UI: vertical WebM export and dismissible Pro offer", async () => {
  await reset();
  await set("duration","6");
  await set("aspect","9:16");
  const d=await exported("export-webm");
  const info=probe(d,"webm");
  assert.match(info.format.format_name,/webm/);
  assert.equal(info.streams[0].width,720);
  assert.equal(info.streams[0].height,1280);
  await click("offer-close");
  assert.equal(await ev("document.getElementById('offer').hidden"),true);
});

test("UI: cancel export restores controls", async () => {
  await reset();
  const n=await ev("window.__downloads.length");
  await ev("document.getElementById('export-mp4').click();document.getElementById('cancel').click()");
  await waitFor("!document.getElementById('export-mp4').disabled");
  assert.equal(await ev("window.__downloads.length"),n);
  assert.equal(await ev("document.getElementById('editor').disabled"),false);
});

test("UI: language switch preserves current work", async () => {
  await reset();
  await set("home","Megőrzött Klub");
  await click("language-switch");
  await waitFor("location.pathname==='/hu/' && !!window.matchreel?.ready");
  assert.equal(await ev("document.documentElement.lang"),"hu");
  assert.equal((await get()).home,"Megőrzött Klub");
  assert.equal(await ev("document.getElementById('export-mp4').textContent"),"MP4 letöltése");
});

test("UI: Hungarian template link loads the requested sample", async () => {
  await open("/hu/?sport=tennis&mode=fixture#studio");
  const p=await get();
  assert.equal(p.sport,"tennis");assert.equal(p.mode,"fixture");assert.equal(p.lang,"hu");
});

test("UI: playback controls", async () => {
  await reset();
  await ev("matchreel.seek(0)");
  await click("play");await sleep(400);await click("play");
  assert.ok(await ev("matchreel.getTime()>0.1"));
});

test("UI: visual rendering across modes, themes and formats", async () => {
  const cases=[
    ["result","stadium","1:1","football"],
    ["result","paper","16:9","tennis"],
    ["fixture","neon","9:16","padel"],
    ["lineup","broadcast","4:5","football"],
    ["result","stadium","9:16","basketball"],
    ["lineup","paper","16:9","futsal"]
  ];
  for(const [i,[mode,theme,aspect,sport]] of cases.entries()){
    const p={...sampleProject(i%2?"hu":"en",mode,sport),theme,aspect};
    const r=await ev('(async()=>{const E=await import("/assets/engine.mjs"),R=await import("/assets/renderer.mjs");const p='+JSON.stringify(p)+';const c=document.createElement("canvas");const shots=[];for(const s of E.timeline(p)){Object.assign(c,E.outputSize(p.aspect));R.renderFrame(c.getContext("2d"),p,s.end-.5,{});shots.push(c.toDataURL("image/png").split(",")[1]);}return shots;})()');
    assert.ok(r.length>=3);
    if(shots){mkdirSync(shots,{recursive:true});r.forEach((s,j)=>writeFileSync(join(shots,"case-"+i+"-"+j+".png"),Buffer.from(s,"base64")));}
  }
});

test("UI: mobile layout has no horizontal overflow", async () => {
  await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await open("/hu/?sport=football&mode=result#studio");
  assert.equal(await ev("document.documentElement.scrollWidth<=window.innerWidth"),true);
  await ev("document.getElementById('studio').scrollIntoView({behavior:'instant'})");
  await shot("mobile");
  await send("Emulation.setDeviceMetricsOverride",{width:1440,height:1100,deviceScaleFactor:1,mobile:false});
});

test("UI: pricing interest is saved and cleared locally", async () => {
  await open("/hu/pricing/");
  const before=await ev("document.querySelectorAll('input[type=email],input[autocomplete*=cc]').length");
  assert.equal(before,0);
  await ev("document.querySelector('[data-plan=club]').click()");
  assert.equal(await ev("document.getElementById('interest-plan').value"),"club");
  await ev("document.getElementById('interest-form').requestSubmit()");
  assert.equal(await ev("JSON.parse(localStorage.getItem('matchreel.interest.v1')).plan"),"club");
  await click("interest-clear");
  assert.equal(await ev("localStorage.getItem('matchreel.interest.v1')"),null);
});

test("UI: turning off the watermark shows the planned Pro and Club pitch", async () => {
  await open("/");
  await reset();
  assert.equal(await ev("document.getElementById('watermark-pitch').hidden"), true);
  await ev("(()=>{const e=document.getElementById('watermark');e.checked=false;e.dispatchEvent(new Event('change',{bubbles:true}));})()");
  await sleep(100);
  assert.equal((await get()).watermark, false);
  assert.equal(await ev("document.getElementById('watermark-pitch').hidden"), false);
  assert.equal(await ev("document.getElementById('watermark-pitch-link').getAttribute('href')"), "/pricing/#interest");
  await ev("(()=>{const e=document.getElementById('watermark');e.checked=true;e.dispatchEvent(new Event('change',{bubbles:true}));})()");
  await sleep(100);
  assert.equal(await ev("document.getElementById('watermark-pitch').hidden"), true);
});

test("UI: pricing comparison table is visible", async () => {
  await open("/hu/pricing/");
  assert.equal(await ev("document.querySelectorAll('#plan-compare tbody tr').length"), 9);
  assert.match(await ev("document.getElementById('plan-compare').textContent"), /19 \$ \/ hó/);
  await open("/");
});

const clearClubs=async(path="/")=>{await open(path);await ev("localStorage.removeItem('matchreel.clubs.v1')");await open(path);await reset();};
const storedClubs=()=>ev("JSON.parse(localStorage.getItem('matchreel.clubs.v1')||'{\"clubs\":[]}').clubs");

test("UI: save, persist, update and apply multiple club kits",async()=>{
 await clearClubs();
 await ev('(async()=>{const m=await import("/assets/engine.mjs");const c=document.createElement("canvas");c.width=40;c.height=40;c.getContext("2d").fillRect(0,0,40,40);await matchreel.setProject({...m.sampleProject("hu","result","tennis"),homeColor:"#123456",homeLogo:c.toDataURL("image/png"),sponsor:"Helyi pékség",handle:"@klub",theme:"neon",away:"<img src=x onerror=alert(1)>",awayColor:"#ff0000"});document.getElementById("club-kits").open=true;})()');
 const original=await get();
 await set("club-name","U15","input");
 assert.deepEqual(await get(),original);
 await click("club-save");
 await set("club-side","away");await click("club-save");
 assert.equal((await storedClubs()).length,2);
 assert.equal(await ev("document.querySelectorAll('#club-select img').length+document.querySelectorAll('#club-preview img[src=x]').length"),0);
 await open("/hu/");
 assert.equal(await ev("document.getElementById('club-count').textContent"),"(2)");
 await reset();
 const current=await get();
 await set("club-select","u15");
 await click("club-apply-home");
 await waitFor("document.getElementById('club-status').textContent.includes('Klubcsomag alkalmazva')");
 let p=await get();
 for(const k of ["home","homeColor","homeLogo","sponsor","handle","sport","theme","players"])assert.deepEqual(p[k],original[k],k);
 for(const k of ["homeScore","awayScore","date","away"])assert.deepEqual(p[k],current[k],k);
 assert.equal(await ev("document.getElementById('sponsor').value"),"Helyi pékség");
 if(shots){await ev("document.getElementById('club-kits').open=true;document.getElementById('club-kits').scrollIntoView({behavior:'instant',block:'start'})");await shot("club-kits-desktop");}
 await click("club-undo");await waitFor("matchreel.getProject().home==='Riverside FC'");
 await click("club-apply-away");await waitFor("!document.getElementById('club-undo').hidden");
 assert.equal((await get()).away,original.home);
 assert.equal((await get()).awayLogo,original.homeLogo);
 await click("club-apply-home");await sleep(200);
 await set("sponsor","Új támogató");await set("club-name","U15");
 await click("club-save");
 const kits=await storedClubs();
 assert.equal(kits.length,2);assert.equal(kits.find(k=>k.name==="U15").sponsor,"Új támogató");
});

test("UI: imported notes and CSV use saved club kits automatically",async()=>{
 await clearClubs();
 await ev('(async()=>{const m=await import("/assets/engine.mjs");await matchreel.setProject({...m.sampleProject(),home:"Alpha Club",homeColor:"#112233",sponsor:"Alpha Sponsor",theme:"paper"});document.getElementById("club-save").click();await matchreel.setProject({...m.sampleProject(),home:"Beta Club",homeColor:"#445566",sponsor:"Beta Sponsor"});document.getElementById("club-save").click();})()');
 await reset();
 await set("notes","Unknown FC 2–1 beta club","input");await click("parse");
 await waitFor("matchreel.getProject().away==='Beta Club'");
 let p=await get();assert.equal(p.awayColor,"#445566");assert.equal(p.sponsor,"Beta Sponsor");assert.equal(p.homeScore,2);
 await upload("csv","matches.csv",["home,away,home_score,away_score,sport","Alpha Club,Beta Club,3,0,futsal",""].join("\n"),"text/csv");
 await waitFor("matchreel.getProject().home==='Alpha Club'");
 p=await get();
 assert.equal(p.homeColor,"#112233");assert.equal(p.awayColor,"#445566");assert.equal(p.sponsor,"Alpha Sponsor");assert.equal(p.sport,"futsal");
 await ev("(()=>{const e=document.getElementById('club-auto');e.checked=false;e.dispatchEvent(new Event('change',{bubbles:true}));})()");
 await reset();
 await set("notes","Alpha Club 1–0 Other FC","input");await click("parse");
 await waitFor("matchreel.getProject().home==='Alpha Club'");
 assert.equal((await get()).sponsor,"");
 await open("/");
 assert.equal(await ev("document.getElementById('club-auto').checked"),false);
});

test("UI: club kit backup, deletion and storage errors",async()=>{
 await clearClubs();
 await set("club-name","First");await click("club-save");
 const backup=await exported("club-export");
 assert.equal(backup.name,"matchreel-club-kits.json");
 const content=backup.bytes.toString();
 assert.equal(JSON.parse(content).clubs.length,1);
 await click("club-delete");assert.equal((await storedClubs()).length,1);
 await click("club-delete-no");assert.equal((await storedClubs()).length,1);
 await click("club-delete");await click("club-delete-yes");
 assert.equal((await storedClubs()).length,0);
 assert.equal(await ev("document.getElementById('club-library').hidden"),true);
 await upload("club-import","clubs.json",content,"application/json");
 await waitFor("document.getElementById('club-count').textContent==='(1)'");
 await upload("club-import","bad.json",JSON.stringify({app:"matchreel-clubs",version:1,clubs:[{name:"Bad",team:"Bad",logo:"data:image/png;base64,AAAA"}]}),"application/json");
 await waitFor("document.getElementById('club-status').classList.contains('error')");
 assert.equal((await storedClubs()).length,1);
 await ev("(()=>{const orig=Storage.prototype.setItem;window.__restoreStorage=()=>{Storage.prototype.setItem=orig;};Storage.prototype.setItem=function(k,v){if(k==='matchreel.clubs.v1')throw new DOMException('Full','QuotaExceededError');return orig.call(this,k,v);};})()");
 await set("club-name","Second");await click("club-save");
 await ev("window.__restoreStorage()");
 assert.equal((await storedClubs()).length,1);
 assert.equal(await ev("document.getElementById('club-status').classList.contains('error')"),true);
 await ev("localStorage.setItem('matchreel.clubs.v1','broken')");
 await open("/hu/#club-kits");
 assert.equal(await ev("document.getElementById('club-kits').open"),true);
 assert.equal(await ev("document.getElementById('club-reset').hidden"),false);
 assert.equal(await ev("localStorage.getItem('matchreel.clubs.v1')"),"broken");
 await click("club-reset");
 assert.equal(await ev("localStorage.getItem('matchreel.clubs.v1')"),null);
 await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await open("/hu/#club-kits");
 await set("home","Nagyonhosszúcsapatnév".repeat(2));await click("club-save");
 assert.equal(await ev("document.documentElement.scrollWidth<=window.innerWidth"),true);
 await ev("document.getElementById('club-kits').scrollIntoView({behavior:'instant',block:'start'})");
 await shot("club-kits-mobile");
 await send("Emulation.setDeviceMetricsOverride",{width:1440,height:1100,deviceScaleFactor:1,mobile:false});
 await ev("localStorage.clear()");
 await open("/");
});


test("UI: batch exports selected CSV matches as real MP4 videos in one ZIP",async()=>{
 await clearClubs();await reset();
 await ev('(()=>{document.querySelector("details.csv").open=true;})()');
 assert.equal(await ev("document.getElementById('batch-export').hidden"),true);
 await ev('(async()=>{const m=await import("/assets/engine.mjs");await matchreel.setProject({...m.sampleProject(),home:"Alpha Club",homeColor:"#112233",sponsor:"Alpha Sponsor",aspect:"9:16",duration:6});document.getElementById("club-save").click();await matchreel.setProject({...m.sampleProject(),aspect:"9:16",duration:6});})()');
 await upload("csv","round.csv","home,away,home_score,away_score\nAlpha Club,Beta Club,3,0\nSkipped FC,Other FC,1,1\nGamma FC,Delta FC,,\n","text/csv");
 await waitFor("!document.getElementById('batch-export').hidden && !document.getElementById('batch-start').disabled");
 await set("duration","6");await set("aspect","9:16");await set("resolution","720");
 await click("batch-none");
 assert.equal(await ev("document.getElementById('batch-start').disabled"),true);
 await click("batch-all");
 await ev("document.querySelector('[data-batch=\"1\"]').click()");
 assert.equal(await ev("document.getElementById('batch-count').textContent"),"2 of 3 selected");
 await set("batch-format","mp4");
 const before=await get();
 const d=await exported("batch-start");
 assert.equal(d.name,"matchreel-round-mp4.zip");
 assert.equal(d.type,"application/zip");
 const files=readZip(d.bytes);
 const names=[...files.keys()];
 assert.equal(names.length,3);
 assert.match(names[0],/^01-matchreel-alpha-club-vs-beta-club-result\.mp4$/);
 assert.match(names[1],/^03-matchreel-gamma-fc-vs-delta-fc-fixture\.mp4$/);
 assert.match(files.get("post-captions.txt").toString("utf8"),/Alpha Sponsor/);
 const dir=mkdtempSync(join(tmpdir(),"matchreel-batch-"));
 try{
  for(const [i,name] of names.slice(0,2).entries()){
   const f=join(dir,i+".mp4");writeFileSync(f,files.get(name));
   const info=JSON.parse(execFileSync("ffprobe",["-v","error","-show_streams","-of","json",f],{encoding:"utf8"}));
   const v=info.streams.find(s=>s.codec_type==="video");
   assert.equal(v.codec_name,"h264");assert.equal(v.width,720);assert.equal(v.height,1280);
   assert.equal(Number(v.nb_frames),180);
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
 assert.deepEqual(await get(),before);
 assert.equal(await ev("document.getElementById('editor').disabled"),false);
 assert.equal(await ev("document.getElementById('batch-active').hidden"),true);
});

test("UI: batch cancellation, validation errors and retry",async()=>{
 await set("batch-format","webm");
 const n=await ev("window.__downloads.length");
 await click("batch-start");
 await waitFor("document.getElementById('editor').disabled && !document.getElementById('batch-active').hidden");
 assert.equal(await ev("document.getElementById('csv').disabled"),true);
 assert.equal(await ev("document.getElementById('batch-controls').disabled"),true);
 await sleep(400);
 await click("batch-cancel");
 await waitFor("!document.getElementById('editor').disabled");
 assert.equal(await ev("window.__downloads.length"),n);
 assert.match(await ev("document.getElementById('batch-status').textContent"),/cancelled/i);

 await set("batch-format","png");await set("batch-mode","lineup");
 await click("batch-start");
 await waitFor("document.getElementById('batch-status').classList.contains('error')");
 assert.match(await ev("document.getElementById('batch-status').textContent"),/Match \d/);
 assert.equal(await ev("window.__downloads.length"),n);
 await set("batch-mode","auto");
 await ev("document.getElementById('batch-captions').checked=false");
 const d=await exported("batch-start");
 const files=readZip(d.bytes);
 assert.equal(files.size,2);
 for(const [name,bytes] of files){
  assert.ok(name.endsWith(".png"));
  assert.equal(bytes.subarray(1,4).toString(),"PNG");
  assert.equal(bytes.readUInt32BE(16),720);assert.equal(bytes.readUInt32BE(20),1280);
 }
 await ev("document.getElementById('batch-captions').checked=true");
});

test("UI: Hungarian batch export works on mobile and is linked from pricing",async()=>{
 await clearClubs("/hu/#batch-export");
 await open("/hu/#batch-export");
 assert.equal(await ev("document.querySelector('details.csv').open"),true);
 const csv=["home,away,home_score,away_score"];
 for(let i=0;i<30;i++)csv.push("Nagyon hosszú csapatnév "+i+",<img src=x onerror=alert(1)> "+i+",2,1");
 await upload("csv","fordulo.csv",csv.slice(0,2).join("\n")+"\n", "text/csv");
 await waitFor("document.querySelectorAll('#batch-list li').length===1");
 await upload("csv","fordulo.csv",csv.join("\n")+"\n","text/csv");
 await waitFor("document.querySelectorAll('#batch-list li').length===30 && !document.getElementById('batch-start').disabled");
 assert.equal(await ev("document.querySelectorAll('#batch-list img').length"),0);
 await upload("csv","bad.csv","invalid","text/csv");
 assert.equal(await ev("document.querySelectorAll('#batch-list li').length"),30);
 await ev("document.querySelectorAll('#batch-list input').forEach((e,i)=>{if(i>1)e.click();})");
 await set("batch-format","svg");
 const d=await exported("batch-start");
 const files=readZip(d.bytes);
 assert.equal(files.size,3);
 assert.ok(files.has("posztszovegek.txt"));
 assert.match(files.get("posztszovegek.txt").toString("utf8"),/Nagyon hosszú csapatnév/);
 assert.match(await ev("document.getElementById('batch-status').textContent"),/ZIP letöltve/);
 await send("Emulation.setDeviceMetricsOverride",{width:320,height:800,deviceScaleFactor:1,mobile:true});
 try{
  await ev("document.getElementById('batch-export').scrollIntoView({block:'start'})");
  await sleep(150);
  assert.equal(await ev("document.documentElement.scrollWidth<=window.innerWidth"),true);
  if(shots){
   mkdirSync(shots,{recursive:true});
   const r=await send("Page.captureScreenshot",{format:"png"});
   writeFileSync(join(shots,"matchreel-batch-mobile-hu.png"),Buffer.from(r.result.data,"base64"));
  }
 }finally{
  await send("Emulation.setDeviceMetricsOverride",{width:1440,height:1100,deviceScaleFactor:1,mobile:false});
 }
 await ev("document.getElementById('batch-export').scrollIntoView({block:'center'})");
 await shot("matchreel-batch-desktop-hu");
 await open("/");
 await ev("localStorage.clear()");
});

test("UI: sports landing pages open the matching result sample", async () => {
  const { SPORT_PAGES, sportContent } = await import("../scripts/sport-pages.mjs");
  for (const p of SPORT_PAGES) for (const lang of ["en", "hu"]) {
    await open("/" + p.paths[lang] + "/", true);
    assert.equal(await ev("document.documentElement.lang"), lang);
    await waitFor("document.querySelector('.sport-preview img')?.complete && document.querySelector('.sport-preview img').naturalWidth > 0");
    await click("template-cta");
    await waitFor("!!window.matchreel?.ready && !!document.getElementById('studio')");
    const project = await get();
    assert.equal(project.sport, p.sport);
    assert.equal(project.mode, "result");
    assert.equal(project.lang, lang);
    assert.equal(project.homeScore, sportContent(p, lang).project.homeScore);
  }
});

test("UI: sports landing pages open fixture and lineup templates", async () => {
  const { SPORT_PAGES } = await import("../scripts/sport-pages.mjs");
  for (const p of SPORT_PAGES) for (const [langIndex, mode] of ["fixture", "lineup"].entries()) {
    const lang = langIndex === 0 ? "en" : "hu";
    await open("/" + p.paths[lang] + "/", true);
    await ev("document.querySelectorAll('.sport-mode-link')[" + (mode === "fixture" ? 1 : 2) + "].click()");
    await waitFor("!!window.matchreel?.ready && !!document.getElementById('studio')");
    const project = await get();
    assert.equal(project.sport, p.sport);
    assert.equal(project.mode, mode);
    assert.equal(project.lang, lang);
  }
});

test("UI: sports landing pages support mobile, FAQs, language switching and pricing", async () => {
  const { SPORT_PAGES } = await import("../scripts/sport-pages.mjs");
  try {
    for (const width of [320, 390]) {
      await send("Emulation.setDeviceMetricsOverride", { width, height: 844, deviceScaleFactor: 1, mobile: true });
      for (const p of SPORT_PAGES) for (const lang of ["en", "hu"]) {
        await open("/" + p.paths[lang] + "/", true);
        await waitFor("document.querySelector('.sport-preview img')?.complete");
        assert.equal(await ev("document.documentElement.scrollWidth <= window.innerWidth"), true, p.sport + " " + lang + " " + width);
        await ev("document.querySelector('#faq summary').click()");
        assert.equal(await ev("document.querySelector('#faq details').open"), true);
        assert.equal(await ev("document.documentElement.scrollWidth <= window.innerWidth"), true, "expanded FAQ");
      }
    }
    await open("/roplabda-merkozesvideo/", true);
    await waitFor("document.querySelector('.sport-preview img')?.complete");
    await sleep(100);
    await shot("matchreel-sport-mobile-hu");
  } finally {
    await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false });
  }
  await open("/roplabda-merkozesvideo/", true);
  await waitFor("document.querySelector('.sport-preview img')?.complete");
  await sleep(100);
  await shot("matchreel-sport-desktop-hu");
  await open("/roplabda-merkozesvideo/", true);
  await click("language-switch");
  await waitFor("location.pathname === '/volleyball-match-video/' && document.readyState === 'complete'");
  assert.equal(await ev("document.documentElement.lang"), "en");
  await click("sport-pricing");
  await waitFor("location.pathname === '/pricing/' && document.readyState === 'complete' && !!document.getElementById('plan-compare')");
  await open("/");
  await ev("localStorage.clear()");
});


function decodeMedia(bytes,ext){
 const dir=mkdtempSync(join(tmpdir(),"matchreel-audio-"));
 try{
  const f=join(dir,"video."+ext);writeFileSync(f,bytes);
  const info=JSON.parse(execFileSync("ffprobe",["-v","error","-show_streams","-of","json",f],{encoding:"utf8"}));
  const audio=info.streams.find(s=>s.codec_type==="audio");
  let level=0;
  if(audio){
   const pcm=execFileSync("ffmpeg",["-v","error","-i",f,"-map","0:a:0","-ac","1","-ar","8000","-f","f32le","pipe:1"],{maxBuffer:20*1024*1024});
   let sum=0;
   const count=Math.floor(pcm.length/4);
   for(let i=0;i<count;i++){const x=pcm.readFloatLE(i*4);assert.ok(Number.isFinite(x));sum+=x*x;}
   level=Math.sqrt(sum/Math.max(1,count));
  }
  return {info,audio,video:info.streams.find(s=>s.codec_type==="video"),level};
 }finally{rmSync(dir,{recursive:true,force:true});}
}
const audioFresh=async(path="/")=>{await open(path);await ev("localStorage.clear();sessionStorage.clear()");await reset();await set("duration","6");await set("resolution","720");};
const checkbox=(id,value)=>ev("(()=>{const e=document.getElementById("+JSON.stringify(id)+");e.checked="+value+";e.dispatchEvent(new Event('change',{bubbles:true}));})()");

test("UI: audio controls, synchronized preview, persistence and project import",async()=>{
 await audioFresh();
 assert.equal((await get()).audio,undefined);
 assert.equal(await ev("document.getElementById('audio-preview').disabled"),true);
 await ev(`(()=>{window.__audioStarts=[];const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){const e={offset:args[1]||0,duration:this.buffer.duration,stopped:false};window.__audioStarts.push(e);const stop=this.stop;this.stop=function(...a){e.stopped=true;return stop.apply(this,a);};return start.apply(this,args);};window.__restoreAudio=()=>{AudioBufferSourceNode.prototype.start=start;};})()`);
 try{
  await set("audio-mode","arena");
  await set("audio-volume","55","input");
  await checkbox("audio-effects",false);
  assert.deepEqual((await get()).audio,{mode:"arena",volume:55,effects:false});
  assert.equal(await ev("document.getElementById('audio-volume-value').textContent"),"55%");
  await click("audio-preview");
  await waitFor("window.__audioStarts.length===1 && matchreel.getTime()>.2");
  assert.equal(await ev("window.__audioStarts[0].offset"),0);
  assert.equal(await ev("window.__audioStarts[0].duration"),6);
  assert.equal(await ev("document.getElementById('audio-preview').getAttribute('aria-pressed')"),"true");
  await click("audio-preview");
  assert.equal(await ev("window.__audioStarts[0].stopped"),true);
  await ev("matchreel.seek(2)");
  await click("play");
  await waitFor("window.__audioStarts.length===2");
  assert.equal(await ev("window.__audioStarts[1].offset"),2);
  await ev("document.getElementById('home').dispatchEvent(new Event('change',{bubbles:true}))");
  assert.equal(await ev("window.__audioStarts[1].stopped"),true);
  await ev("document.getElementById('audio-preview').click();document.getElementById('audio-preview').click()");
  await sleep(250);
  assert.equal(await ev("window.__audioStarts.length"),2);
  const saved=await exported("save-project");
  assert.deepEqual(JSON.parse(saved.bytes).audio,{mode:"arena",volume:55,effects:false});
  await open("/");
  assert.deepEqual((await get()).audio,{mode:"arena",volume:55,effects:false});
  await click("load-sample");
  await sleep(100);
  assert.deepEqual((await get()).audio,{mode:"arena",volume:55,effects:false});
  await open("/");
  await importBase64Json(JSON.stringify(sampleProject()));
  assert.equal(await ev("document.getElementById('audio-mode').value"),"none");
  await importBase64Json(saved.bytes.toString());
  assert.equal(await ev("document.getElementById('audio-mode').value"),"arena");
  await click("language-switch");
  await waitFor("location.pathname==='/hu/' && !!window.matchreel?.ready");
  assert.deepEqual((await get()).audio,{mode:"arena",volume:55,effects:false});
 }finally{await ev("window.__restoreAudio?.()");}
});

test("UI: MP4 export contains audible music and effects, and can return to silent",async()=>{
 await audioFresh();
 await set("audio-mode","anthem");
 const d=await exported("export-mp4");
 const m=decodeMedia(d.bytes,"mp4");
 assert.equal(m.video.codec_name,"h264");
 assert.equal(Number(m.video.nb_frames),180);
 assert.ok(m.audio,"MP4 has an audio stream");
 assert.ok(["aac","opus"].includes(m.audio.codec_name),m.audio.codec_name);
 assert.equal(m.audio.channels,2);
 assert.ok(Math.abs(Number(m.audio.duration)-6)<.25,"audio duration "+m.audio.duration);
 assert.ok(m.level>.02,"audible RMS "+m.level);
 await set("audio-mode","none");
 const silent=decodeMedia((await exported("export-mp4")).bytes,"mp4");
 assert.equal(silent.audio,undefined);
});

test("UI: Opus fallback and unsupported MP4 audio handling",async()=>{
 await audioFresh();
 await set("audio-mode","effects");
 await ev("(()=>{window.__originalAudioSupport=AudioEncoder.isConfigSupported;window.__allowAudioFallback=true;AudioEncoder.isConfigSupported=function(c){if(c.codec!=='opus'||!window.__allowAudioFallback)return Promise.resolve({supported:false,config:c});return window.__originalAudioSupport.call(AudioEncoder,c);};})()");
 try{
  const m=decodeMedia((await exported("export-mp4")).bytes,"mp4");
  assert.equal(m.audio?.codec_name,"opus");
  assert.ok(m.level>.003,"audible effects RMS "+m.level);
  await ev("window.__allowAudioFallback=false");
  const n=await ev("window.__downloads.length");
  await click("export-mp4");
  await waitFor("document.getElementById('status').classList.contains('error')");
  assert.match(await ev("document.getElementById('status').textContent"),/cannot add sound to MP4/);
  assert.equal(await ev("window.__downloads.length"),n);
  assert.equal(await ev("document.getElementById('editor').disabled"),false);
 }finally{await ev("AudioEncoder.isConfigSupported=window.__originalAudioSupport");}
});

test("UI: WebM exports and cancels audio recording",async()=>{
 await audioFresh();
 await set("audio-mode","calm");
 await set("aspect","9:16");
 const m=decodeMedia((await exported("export-webm")).bytes,"webm");
 assert.equal(m.video.width,720);assert.equal(m.video.height,1280);
 assert.equal(m.audio?.codec_name,"opus");
 assert.ok(m.level>.02,"audible WebM RMS "+m.level);
 const n=await ev("window.__downloads.length");
 await click("export-webm");
 await waitFor("Number(document.getElementById('progress').value)>.05");
 await click("cancel");
 await waitFor("!document.getElementById('export-webm').disabled");
 await sleep(150);
 assert.equal(await ev("window.__downloads.length"),n);
 assert.equal(await ev("document.getElementById('audio-preview').disabled"),false);
});


test("UI: Hungarian mobile audio controls and batch ZIP with sound",async()=>{
 try{
  await audioFresh("/hu/");
  await open("/hu/pricing/","static");
  await ev("document.querySelector('#pricing-audio a').click()");
  await waitFor("location.pathname==='/hu/' && location.hash==='#audio-settings' && !!window.matchreel?.ready");
  await reset();
  await set("duration","6");
  await set("audio-mode","arena");
  assert.match(await ev("document.getElementById('audio-title').textContent"),/Zene és hanghatások/);
  assert.equal(await ev("document.getElementById('audio-preview').textContent"),"Meghallgatás az elejétől");
  await click("audio-preview");
  await waitFor("document.getElementById('audio-status').textContent==='Lejátszás hanggal.'");
  await click("audio-preview");
  await ev("document.getElementById('audio-settings').scrollIntoView({block:'center'})");
  await shot("audio-desktop-hu");
  for(const width of [320,390]){
   await send("Emulation.setDeviceMetricsOverride",{width,height:844,deviceScaleFactor:1,mobile:true});
   await ev("document.getElementById('audio-settings').scrollIntoView({block:'start'})");
   await sleep(100);
   assert.equal(await ev("document.documentElement.scrollWidth<=window.innerWidth"),true,"width "+width);
   assert.equal(await ev("(()=>{const r=document.getElementById('audio-settings').getBoundingClientRect();return [...document.querySelectorAll('#audio-settings input,#audio-settings select,#audio-settings button')].every(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.left>=r.left&&b.right<=r.right;});})()"),true);
  }
  await shot("audio-mobile-hu");
  await send("Emulation.setDeviceMetricsOverride",{width:1440,height:1100,deviceScaleFactor:1,mobile:false});
  await open("/");
  await reset();
  await upload("csv","audio-round.csv",["home,away,home_score,away_score","Audio Alpha,Audio Beta,3,0","Audio Gamma,Audio Delta,,"].join(String.fromCharCode(10)),"text/csv");
  await waitFor("!document.getElementById('batch-export').hidden && !document.getElementById('batch-start').disabled");
  await set("duration","6");
  await set("audio-mode","anthem");
  await set("batch-format","mp4");
  await click("batch-all");
  const files=readZip((await exported("batch-start")).bytes);
  const videos=[...files].filter(([name])=>name.endsWith(".mp4"));
  assert.equal(videos.length,2);
  for(const [,bytes] of videos){
   const m=decodeMedia(bytes,"mp4");
   assert.ok(m.audio,"batch video has audio");
   assert.ok(m.level>.02,"batch audio RMS "+m.level);
  }
 }finally{
  await send("Emulation.setDeviceMetricsOverride",{width:1440,height:1100,deviceScaleFactor:1,mobile:false});
  await open("/");
  await ev("localStorage.clear();sessionStorage.clear()");
  await reset();
 }
});

for (const lang of ["en", "hu"]) test("UI: original landing FAQs open on desktop and mobile (" + lang + ")", async () => {
  const paths = lang === "en"
    ? ["/football-match-result-video/", "/tennis-padel-match-video/", "/matchday-lineup-video/"]
    : ["/merkozesvideo-keszites/", "/tenisz-padel-merkozesvideo/", "/kezdocsapat-merkozesnap-video/"];
  try {
    for (const width of [1440, 390, 320]) {
      await send("Emulation.setDeviceMetricsOverride", { width, height: width === 1440 ? 1100 : 844, deviceScaleFactor: 1, mobile: width !== 1440 });
      for (const path of paths) {
        await open(path, true);
        const result = await ev(`(() => {
          const faq=document.getElementById("faq");
          const items=[...faq.querySelectorAll("details")];
          const initial=items.every(d=>!d.open);
          items[0].querySelector("summary").click();
          items.slice(1).forEach(d=>d.open=true);
          faq.scrollIntoView();
          const ld=JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)["@graph"].find(x=>x["@type"]==="FAQPage");
          return {
            lang:document.documentElement.lang,
            initial,
            count:items.length,
            opened:items.every(d=>d.open&&d.querySelector("p").getBoundingClientRect().height>0),
            matches:items.every((d,i)=>d.querySelector("summary").textContent===ld.mainEntity[i].name&&d.querySelector("p").textContent===ld.mainEntity[i].acceptedAnswer.text),
            overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth
          };
        })()`);
        assert.equal(result.lang, lang, path);
        assert.equal(result.initial, true, path);
        assert.equal(result.count, 5, path);
        assert.equal(result.opened, true, path);
        assert.equal(result.matches, true, path);
        assert.ok(result.overflow <= 1, path + " overflow at " + width + ": " + result.overflow);
        if (path === paths[0] && width !== 320) await shot("iteration6-faq-" + lang + "-" + width);
      }
    }
  } finally {
    await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false });
  }
});

test("UI: no uncaught browser errors",()=>assert.deepEqual(errors,[]));
