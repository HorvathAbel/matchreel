import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCSV, sampleProject } from "../src/engine.mjs";
import { captureClub } from "../src/clubs.mjs";
import { prepareBatch, buildBatch } from "../src/batch.mjs";
import { createZip, crc32 } from "../src/zip.mjs";
import { readZip } from "./helpers/zip.mjs";

const csv="home,away,home_score,away_score,sport\nÁrvácska FC,Duna SC,2,1,football\nÁrvácska FC,Duna SC,0,0,\n../Beta,/Gamma,,,tennis\nNext FC,Last FC,,,\n";
const rows=()=>parseCSV(csv);

test("Batch: prepares mixed results and fixtures with unique safe filenames",()=>{
 const current={...sampleProject(),aspect:"9:16",duration:6},before=structuredClone(current);
 const items=prepareBatch(rows(),[3,0,1,2],current,{auto:true,clubs:[]});
 assert.deepEqual(items.map(x=>x.index),[0,1,2,3]);
 assert.deepEqual(items.map(x=>x.project.mode),["result","result","fixture","fixture"]);
 assert.equal(new Set(items.map(x=>x.name)).size,4);
 for(const x of items){assert.match(x.name,/^[a-z0-9-]+\.mp4$/);assert.equal(x.project.aspect,"9:16");assert.equal(x.project.duration,6);}
 assert.ok(items[0].name.includes("arvacska-fc"));
 assert.equal(items[1].project.homeScore,0);
 assert.deepEqual(current,before);
 assert.deepEqual(prepareBatch(rows(),[2],current,null,{format:"png"}).map(x=>x.name),[items[2].name.replace(".mp4",".png")]);
});

test("Batch: applies each saved club kit independently and supports mode changes",()=>{
 const current={...sampleProject(),aspect:"1:1",duration:6};
 const a=captureClub({...current,home:"Árvácska FC",homeColor:"#112233",sponsor:"A sponsor",aspect:"16:9",players:["Player A"]});
 const b=captureClub({...current,home:"Next FC",homeColor:"#445566",sponsor:"B sponsor",aspect:"4:5",players:["Player B"]});
 const clubs={auto:true,clubs:[a,b]};
 let items=prepareBatch(rows(),[0,3],current,clubs,{mode:"lineup"});
 assert.deepEqual(items.map(x=>x.project.sponsor),["A sponsor","B sponsor"]);
 assert.deepEqual(items.map(x=>x.project.players),[["Player A"],["Player B"]]);
 assert.deepEqual(items.map(x=>x.project.aspect),["1:1","1:1"]);
 items=prepareBatch(rows(),[0,3],current,clubs,{consistent:false});
 assert.deepEqual(items.map(x=>x.project.aspect),["16:9","4:5"]);
 items=prepareBatch(rows(),[0,2],current,{...clubs,auto:false},{mode:"fixture"});
 assert.deepEqual(items.map(x=>x.project.mode),["fixture","fixture"]);
 assert.equal(items[0].project.sponsor,"");
 assert.throws(()=>prepareBatch(rows(),[0,3],current,{auto:false,clubs:[]},{mode:"lineup"}),e=>e.message==="batch_item"&&e.index===0&&e.cause.message==="missing_players");
 assert.throws(()=>prepareBatch(rows(),[],current,clubs),/batch_empty/);
 assert.throws(()=>prepareBatch(rows(),[8],current,clubs),/batch_empty/);
});

test("Batch: ZIP is readable by unzip and contains binary files and captions",async()=>{
 assert.equal(crc32(new TextEncoder().encode("123456789")),0xcbf43926);
 const items=prepareBatch(rows(),[0,2],sampleProject(),null,{format:"png"});
 const progress=[];
 const data=new Uint8Array([0,1,2,3,255]);
 const zip=await buildBatch(items,{render:async(item,p)=>{p(1);return new Blob([data]);},onProgress:v=>progress.push(v),lang:"hu"});
 assert.equal(zip.type,"application/zip");
 const files=readZip(Buffer.from(await zip.arrayBuffer()));
 assert.equal(files.size,3);
 assert.deepEqual(new Uint8Array(files.get(items[0].name)),data);
 const text=[...files.entries()].find(([n])=>n.endsWith(".txt"))[1].toString("utf8");
 assert.match(text,/Árvácska FC 2–1 Duna SC/);
 assert.match(text,/Beta/);
 assert.equal(progress.at(-1),1);
 assert.deepEqual(progress,[...progress].sort((a,b)=>a-b));
});

test("Batch: cancellation, rendering errors and size limits stop the archive",async()=>{
 const items=prepareBatch(rows(),[0,1,2],sampleProject(),null);
 const signal={cancelled:false};let calls=0;
 await assert.rejects(buildBatch(items,{signal,render:async()=>{calls++;signal.cancelled=true;return "data";}}),e=>e.cancelled===true);
 assert.equal(calls,1);
 await assert.rejects(buildBatch(items,{render:async item=>{if(item.index===1)throw new Error("unsupported_mp4");return "x";}}),e=>e.message==="batch_item"&&e.index===1&&e.cause.message==="unsupported_mp4");
 await assert.rejects(buildBatch(items,{render:async()=>"123456",maxBytes:5}),/zip_too_large/);
 await assert.rejects(createZip([{name:"../bad",data:"x"}]),/Invalid file name/);
 await assert.rejects(createZip([{name:"a",data:"x"},{name:"A",data:"y"}]),/Duplicate/);
});
