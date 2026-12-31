import { test } from "node:test";
import assert from "node:assert/strict";
import { sampleProject, validateProject, applyParsed, parseCSV } from "../src/engine.mjs";
import { CLUBS_KEY, CLUB_LIMIT, captureClub, readClubs, writeClubs, putClub, deleteClub, mergeClubs, applyClub, matchClubs, parseClubs, serializeClubs } from "../src/clubs.mjs";

const logo="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
const empty=()=>({auto:true,clubs:[]});
const branded=()=>({...sampleProject("hu","result","tennis"),homeColor:"#123456",homeLogo:logo,photo:logo,sponsor:"Pékség",handle:"@klub",theme:"neon",aspect:"9:16",duration:12,awayColor:"#abcdef",awayLogo:logo});
function memory(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v))};}

test("club kits capture home and away branding",()=>{
 const p=branded();
 const h=captureClub(p,"home"),a=captureClub(p,"away","Ellenfél");
 assert.equal(h.name,p.home);assert.equal(h.color,"#123456");assert.equal(h.logo,logo);
 assert.equal(h.sponsor,"Pékség");assert.deepEqual(h.players,p.players);
 assert.equal(a.name,"Ellenfél");assert.equal(a.team,p.away);assert.equal(a.color,"#abcdef");
 assert.deepEqual(a.players,[]);
 assert.throws(()=>captureClub({...p,home:"  "},"home"),/club_missing_team/);
});

test("club kits persist, update by name and delete independently",()=>{
 const s=memory();
 assert.deepEqual(readClubs(s),empty());
 let st=putClub(empty(),captureClub(branded(),"home","U15"));
 st=putClub(st,captureClub(sampleProject(),"home","Felnőtt"));
 st=putClub(st,captureClub({...branded(),sponsor:"Új támogató"},"home"," u15 "));
 writeClubs(s,st);
 assert.equal(readClubs(s).clubs.length,2);
 assert.equal(readClubs(s).clubs.find(c=>c.name==="u15").sponsor,"Új támogató");
 st=deleteClub(readClubs(s),"U15");writeClubs(s,st);
 assert.deepEqual(readClubs(s).clubs.map(c=>c.name),["Felnőtt"]);
});

test("applying a club kit preserves the current match and can target either side",()=>{
 const c=captureClub(branded(),"home");
 const p=sampleProject("en","result","football");
 const h=applyClub(p,c,"home"),a=applyClub(p,c,"away");
 for(const n of [h,a]){
  for(const k of ["homeScore","awayScore","date","venue","competition","mode","events","lang","watermark"])assert.deepEqual(n[k],p[k],k);
  assert.equal(n.sponsor,"Pékség");assert.equal(n.theme,"neon");assert.equal(n.aspect,"9:16");
  assert.equal(n.photo,logo);assert.equal(n.sport,"tennis");
  validateProject(n);
 }
 assert.equal(h.home,c.team);assert.equal(h.homeLogo,logo);assert.equal(h.away,p.away);
 assert.deepEqual(h.players,c.players);
 assert.equal(a.away,c.team);assert.equal(a.awayColor,"#123456");assert.equal(a.home,p.home);
 assert.deepEqual(a.players,p.players);
 const cleared=applyClub(h,captureClub(sampleProject(),"home"),"home");
 assert.equal(cleared.homeLogo,null);assert.equal(cleared.sponsor,"");
});

test("imported matches automatically match saved teams case-insensitively",()=>{
 let st=putClub(empty(),captureClub(branded(),"home"));
 const second={...sampleProject(),home:"Duna SC",homeColor:"#ff0000",homeLogo:logo,sponsor:"Másik"};
 st=putClub(st,captureClub(second,"home"));
 const row=parseCSV(["home,away,home_score,away_score,sport","DUNA SC,"+st.clubs[0].team.toUpperCase()+",4,2,football",""].join("\n"))[0];
 assert.equal(row.home,"DUNA SC");
 const parsed={home:row.home,away:"  "+row.away+" ",homeScore:4,awayScore:2,sport:row.sport};
 const next=applyParsed(sampleProject(),parsed);
 const m=matchClubs(next,st,parsed);
 assert.deepEqual(m.matched,[st.clubs[1].name,st.clubs[0].name]);
 assert.equal(m.project.homeColor,"#ff0000");assert.equal(m.project.awayColor,"#123456");
 assert.equal(m.project.sponsor,"Másik");assert.equal(m.project.sport,"football");
 assert.equal(m.project.homeScore,4);
 assert.equal(matchClubs(next,{...st,auto:false},parsed).project,next);
 const unknown=sampleProject("en","result","padel");
 assert.equal(matchClubs(unknown,st,{}).matched.length,0);
 assert.equal(matchClubs(next,st,{...parsed,sponsor:"Explicit"}).project.sponsor,"Explicit");
});

test("club kit backups round-trip and merge, rejecting unsafe data",()=>{
 const a=putClub(empty(),captureClub(branded(),"home","A"));
 const b=putClub(putClub(empty(),captureClub(sampleProject(),"home","A")),captureClub(sampleProject(),"away","B"));
 const decoded=parseClubs(serializeClubs(a));
 assert.deepEqual(decoded,a);
 assert.deepEqual(mergeClubs(a,b).clubs.map(c=>[c.name,c.team]),[["A",sampleProject().home],["B",sampleProject().away]]);
 assert.throws(()=>parseClubs("{"),/invalid_clubs/);
 assert.throws(()=>parseClubs(JSON.stringify(sampleProject())),/invalid_clubs/);
 const bad=JSON.parse(serializeClubs(a));bad.clubs[0].logo="data:image/svg+xml;base64,PHN2Zz4=";
 assert.throws(()=>parseClubs(JSON.stringify(bad)),/invalid_clubs/);
 bad.clubs[0].logo="https://example.com/logo.png";
 assert.throws(()=>parseClubs(JSON.stringify(bad)),/invalid_clubs/);
 const dup=JSON.parse(serializeClubs(a));dup.clubs.push(dup.clubs[0]);
 assert.throws(()=>parseClubs(JSON.stringify(dup)),/invalid_clubs/);
});

test("club kit limits and storage failures leave previous data intact",()=>{
 let st=empty();
 for(let i=0;i<CLUB_LIMIT;i++)st=putClub(st,captureClub(sampleProject(),"home","Kit "+i));
 assert.throws(()=>putClub(st,captureClub(sampleProject(),"home","Extra")),/club_limit/);
 assert.equal(putClub(st,captureClub(branded(),"home","kit 0")).clubs.length,CLUB_LIMIT);
 const s=memory();writeClubs(s,st);
 const before=s.getItem(CLUBS_KEY);
 const full={getItem:s.getItem,setItem(){throw new Error("QuotaExceededError");}};
 assert.throws(()=>writeClubs(full,empty()),/club_storage/);
 assert.equal(s.getItem(CLUBS_KEY),before);
});
