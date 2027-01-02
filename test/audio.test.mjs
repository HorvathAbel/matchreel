import { test } from "node:test";
import assert from "node:assert/strict";
import { sampleProject, validateProject, importProject, timeline, parseCSV, normalizeAudio, hasAudio } from "../src/engine.mjs";
import { generateSoundtrack, soundCues, pickAudioConfig, opusPacketSamples, AUDIO_RATE } from "../src/audio.mjs";
import { prepareBatch } from "../src/batch.mjs";

const rms = a => Math.sqrt(a.reduce((s,x)=>s+x*x,0)/Math.max(1,a.length));
const project = (audio, mode="result", sport="football") => validateProject({...sampleProject("en",mode,sport),duration:6,audio});

test("Audio: legacy projects stay silent and settings are validated and saved",()=>{
 const old=validateProject(sampleProject());
 assert.equal(hasAudio(old),false);
 assert.equal("audio" in old,false);
 const p=project({mode:"arena",volume:45,effects:false});
 assert.deepEqual(importProject(JSON.stringify(p)).audio,{mode:"arena",volume:45,effects:false});
 assert.deepEqual(normalizeAudio({mode:"unknown",volume:500}),{mode:"none",volume:100,effects:true});
 assert.equal(normalizeAudio({mode:"calm",volume:-5}).volume,0);
 assert.equal(normalizeAudio({mode:"calm",volume:0}).volume,0);
 assert.equal(normalizeAudio({volume:"bad"}).volume,70);
 assert.deepEqual(normalizeAudio([]),{mode:"none",volume:70,effects:true});
});

test("Audio: effects follow each video type, sport and scene",()=>{
 const r=project({mode:"effects"});
 const cues=soundCues(r);
 assert.equal(cues[0].type,"whistle");
 const main=timeline(r).find(s=>s.id==="main");
 assert.equal(cues.find(c=>c.type==="reveal").time,main.start+.2);
 const events=timeline(r).find(s=>s.id==="events");
 assert.deepEqual(cues.filter(c=>c.type==="tick").map(c=>[c.time,c.pan]),r.events.map((e,i)=>[events.start+.12+i*.18,e.side==="home"?-.5:.5]));
 assert.equal(cues.at(-1).type,"celebrate");
 assert.equal(soundCues(project({mode:"effects"},"fixture","tennis"))[0].type,"chime");
 assert.equal(soundCues(project({mode:"effects"},"fixture","tennis")).at(-1).type,"finish");
 assert.equal(soundCues({...r,homeScore:1,awayScore:1}).at(-1).type,"finish");
 const lineup=project({mode:"effects"},"lineup");
 const ls=timeline(lineup).find(s=>s.id==="lineup");
 assert.deepEqual(soundCues(lineup).filter(c=>c.type==="tick").map(c=>c.time),lineup.players.map((_,i)=>ls.start+.1+i*.07));
 for(const p of [r,lineup])for(const c of soundCues(p))assert.ok(c.time>=0&&c.time<p.duration);
});

test("Audio: synthesizes distinct, deterministic stereo music with fades and no clipping",async()=>{
 assert.equal(await generateSoundtrack(sampleProject()),null);
 const signatures=new Set();
 let first;
 for(const mode of ["arena","anthem","calm","effects"]){
  const pcm=await generateSoundtrack(project({mode,volume:100,effects:true}));
  assert.equal(pcm.sampleRate,AUDIO_RATE);
  assert.equal(pcm.channels.length,2);
  let peak=0,finite=true,stereo=false;
  for(let i=0;i<pcm.channels[0].length;i++){
   for(const c of pcm.channels){if(!Number.isFinite(c[i]))finite=false;peak=Math.max(peak,Math.abs(c[i]));}
   if(Math.abs(pcm.channels[0][i]-pcm.channels[1][i])>.001)stereo=true;
  }
  for(const c of pcm.channels){
   assert.equal(c.length,6*AUDIO_RATE);
   assert.equal(c[0],0);assert.equal(c[c.length-1],0);
   assert.ok(rms(c.subarray(c.length-480))<rms(c)/2);
  }
  assert.ok(finite);assert.ok(stereo);
  assert.ok(peak>.8&&peak<=.89,mode+" peak "+peak);
  signatures.add(Array.from(pcm.channels[0].subarray(48000,48000+200)).join(","));
  if(!first)first=pcm;
 }
 assert.equal(signatures.size,4);
 const again=await generateSoundtrack(project({mode:"arena",volume:100,effects:true}));
 assert.deepEqual(again.channels[0],first.channels[0]);
});

test("Audio: volume, music-only and effects-only modes change the output",async()=>{
 const full=await generateSoundtrack(project({mode:"calm",volume:100,effects:false}));
 const half=await generateSoundtrack(project({mode:"calm",volume:50,effects:false}));
 const mixed=await generateSoundtrack(project({mode:"calm",volume:100,effects:true}));
 const mute=await generateSoundtrack(project({mode:"calm",volume:0,effects:true}));
 assert.ok(Math.abs(rms(half.channels[0])/rms(full.channels[0])-.5)<.001);
 assert.equal(rms(mute.channels[0]),0);
 assert.notEqual(rms(mixed.channels[0]),rms(full.channels[0]));
 const only=await generateSoundtrack(project({mode:"effects",volume:100,effects:false}));
 assert.ok(rms(only.channels[0])>0);
 // Between the opening whistle and the next transition, effects-only audio is silent.
 assert.equal(rms(only.channels[0].subarray(Math.round(.8*AUDIO_RATE),Math.round(.9*AUDIO_RATE))),0);
});

test("Audio: cancellation, codec preferences and batch settings",async()=>{
 await assert.rejects(generateSoundtrack(project({mode:"arena"}),()=>{throw new Error("cancelled");}),/cancelled/);
 assert.equal(await pickAudioConfig(null),null);
 assert.equal((await pickAudioConfig({isConfigSupported:async()=>({supported:true})})).codec,"mp4a.40.2");
 assert.equal((await pickAudioConfig({isConfigSupported:async c=>({supported:c.codec==="opus"})})).codec,"opus");
 assert.equal(await pickAudioConfig({isConfigSupported:async()=>({supported:false})}),null);
 assert.equal(opusPacketSamples(new Uint8Array([0xf8])),960);
 const audio={mode:"anthem",volume:60,effects:true};
 const rows=parseCSV(["home,away,home_score,away_score","Alpha,Beta,2,0","Gamma,Delta,,"].join(String.fromCharCode(10)));
 const items=prepareBatch(rows,[0,1],project(audio),{auto:true,clubs:[]},{format:"mp4"});
 for(const item of items)assert.deepEqual(item.project.audio,audio);
 assert.equal(soundCues(items[0].project).at(-1).type,"celebrate");
 assert.equal(soundCues(items[1].project).at(-1).type,"finish");
});
