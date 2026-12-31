import { test } from "node:test";
import assert from "node:assert/strict";
import { SPORTS, MODES, ASPECTS, THEMES, sampleProject, validateProject, importProject, parseMatchText, applyParsed, parseEvents, eventsToText, timeline, sceneAt, caption, parseCSV, outputSize, initials } from "../src/engine.mjs";
import { buildScene, toAnimatedSVG, contrast } from "../src/renderer.mjs";

test("all sample sports and modes are valid",()=>{
 for(const s of SPORTS)for(const m of MODES)for(const l of ["en","hu"]){
 const p=validateProject(sampleProject(l,m,s));assert.equal(p.sport,s);assert.equal(p.mode,m);
 }
});
test("parse inline English and Hungarian results",()=>{
 assert.deepEqual(parseMatchText("Riverside FC 3–1 Northfield SC"),{home:"Riverside FC",away:"Northfield SC",homeScore:3,awayScore:1,mode:"result"});
 const p=parseMatchText("Városi FC vs Duna SC 0-0");
 assert.equal(p.home,"Városi FC");assert.equal(p.away,"Duna SC");assert.equal(p.awayScore,0);
 const f=parseMatchText("Hazai: Alfa\nVendég: Béta\nIdőpont: Szombat 15:00\nHelyszín: Csarnok");
 assert.equal(f.home,"Alfa");assert.equal(f.date,"Szombat 15:00");assert.equal(applyParsed(sampleProject(),f).mode,"fixture");
});
test("detect table tennis separately and parse lineups and events",()=>{
 const p=parseMatchText("Table tennis\nAlfa – Béta\nEvents:\n12' | H | First\n90+2' | A | Second\nLineup:\n1 One\n2 Two");
 assert.equal(p.sport,"tabletennis");
 assert.deepEqual(p.players,["1 One","2 Two"]);
 assert.equal(p.events.length,2);
});
test("empty or unrelated notes are rejected",()=>{
 assert.throws(()=>applyParsed(sampleProject(),parseMatchText("hello there")),/nothing_detected/);
});
test("score validation preserves zero and rejects invalid values",()=>{
 assert.equal(validateProject({...sampleProject(),homeScore:0}).homeScore,0);
 for(const v of ["",-1,1.5,1000,"abc",null])assert.throws(()=>validateProject({...sampleProject(),homeScore:v}),/invalid_score/);
 assert.throws(()=>validateProject({...sampleProject(),home:""}),/missing_team/);
 assert.throws(()=>validateProject({...sampleProject(),"mode":"lineup",players:[]}),/missing_players/);
});
test("events round trip and limit to eight",()=>{
 const e=parseEvents("12' | H | Goal\n34' | A | Equaliser\nFinal whistle");
 assert.deepEqual(e.map(x=>x.side),["home","away","neutral"]);
 assert.deepEqual(parseEvents(eventsToText(e)),e);
 assert.equal(parseEvents(Array(12).fill("Something").join("\n")).length,8);
});
test("project import rejects foreign files and unsafe images",()=>{
 const p=sampleProject();
 assert.deepEqual(importProject(JSON.stringify(p)),validateProject(p));
 assert.throws(()=>importProject('{"app":"other"}'),/invalid_project/);
 assert.throws(()=>importProject("bad"),/invalid_project/);
 assert.equal(validateProject({...p,homeLogo:"javascript:alert(1)",photo:"https://example.com/a.png"}).homeLogo,null);
 assert.equal(validateProject({...p,homeColor:"red;bad"}).homeColor,"#d7ff3f");
});
test("timelines are contiguous and respect scenes",()=>{
 for(const m of MODES){
 const p=sampleProject("en",m);
 const t=timeline(p);assert.equal(t[0].start,0);assert.equal(t.at(-1).end,p.duration);
 for(let i=1;i<t.length;i++)assert.ok(Math.abs(t[i].start-t[i-1].end)<1e-9);
 assert.equal(sceneAt(p,p.duration).id,"outro");
 }
 const p=sampleProject();p.events=Array.from({length:8},()=>p.events[0]);
 assert.equal(timeline(p).filter(s=>s.id==="events").length,2);
});
test("CSV supports quotes, semicolons, fixtures and limits",()=>{
 const r=parseCSV('home;away;home_score;away_score\n"Alpha; One";Beta;2;0\nGamma;Delta;;');
 assert.equal(r[0].home,"Alpha; One");assert.equal(r[0].mode,"result");assert.equal(r[1].mode,"fixture");
 assert.throws(()=>parseCSV("a,b\n1,2"),/invalid_csv/);
 assert.throws(()=>parseCSV("home,away,home_score,away_score\nA,B,2,"),/invalid_score/);
 assert.throws(()=>parseCSV("home,away\n"+Array(51).fill("A,B").join("\n")),/csv_limit/);
});
test("captions describe results, draws and fixtures in both languages",()=>{
 assert.match(caption(sampleProject()),/Riverside FC 3–1 Northfield SC/);
 const p={...sampleProject("hu"),awayScore:3};
 assert.match(caption(p),/VÉGEREDMÉNY/);
 assert.match(caption({...sampleProject(),mode:"fixture"}),/^MATCH DAY:/);
 assert.equal(initials("Városi FC"),"VF");
 assert.equal(contrast("#d7ff3f"),"#101410");
});
test("all rendering combinations produce finite scene geometry",()=>{
 for(const aspect of ASPECTS)for(const theme of THEMES)for(const mode of MODES){
 const p={...sampleProject("hu",mode),aspect,theme};
 for(let t=0;t<=p.duration;t+=.75){
 const s=buildScene(p,t);
 for(const it of s.items)for(const k of ["x","y","w","h","r","size","alpha"])if(k in it)assert.ok(Number.isFinite(it[k]),k+" at "+t);
 }
 }
 assert.deepEqual(outputSize("16:9",1080),{width:1920,height:1080});
});
test("animated SVG escapes user content",()=>{
 const p={...sampleProject(),home:'<script>alert("x")<\/script>'};
 const svg=toAnimatedSVG(p);
 assert.ok(!svg.includes("<script>"));assert.ok(svg.includes("&lt;script&gt;"));
 assert.match(svg,/repeatCount="indefinite"/);
 assert.deepEqual(buildScene(p,3),buildScene(p,3));
});
