import { SPORTS, MODES, sampleProject, validateProject, importProject, parseMatchText, applyParsed, eventsToText, parseEvents, outputSize, timeline, caption, aiPrompt, parseCSV } from "./engine.mjs";
import { WORDS } from "./engine.mjs";
import { CLUBS_KEY, CLUB_BACKUP_LIMIT, clubKey, captureClub, readClubs, writeClubs, putClub, deleteClub, mergeClubs, applyClub, matchClubs, parseClubs, serializeClubs } from "./clubs.mjs";
import { renderFrame, toAnimatedSVG } from "./renderer.mjs";
import { prepareBatch, buildBatch, mainFrameTime } from "./batch.mjs";
import { renderVideo, compressImage, loadImage, canvasBlob, Cancelled } from "./export.mjs";
import { normalizeAudio, hasAudio, generateSoundtrack, toAudioBuffer } from "./audio.mjs";

const $=id=>document.getElementById(id);
const lang=document.body.dataset.lang==="hu"?"hu":"en";
const L=(en,hu)=>lang==="hu"?hu:en;
const STORE="matchreel.project.v1";
const canvas=$("canvas"), g=canvas.getContext("2d");
let project, images={}, time=3, playing=false, last=0, busy=false, signal=null, valid=true;
let csvRows=[], imageVersion=0;

const errors={
 invalid_score:L("Enter whole-number scores between 0 and 999.","Adj meg 0 és 999 közötti egész számú eredményt."),
 missing_team:L("Enter both team names.","Add meg mindkét csapat nevét."),
 missing_players:L("Add at least one player for the lineup.","A kezdőcsapathoz adj meg legalább egy játékost."),
 invalid_project:L("This is not a valid MatchReel project.","Ez nem érvényes MatchReel-projekt."),
 image_too_large:L("The image is too large. Use an image under 20 MB.","A kép túl nagy. 20 MB-nál kisebb képet használj."),
 image_type:L("Use JPG, PNG or WebP images.","JPG, PNG vagy WebP képet használj."),
 image_error:L("Could not read the image.","A képet nem sikerült beolvasni."),
 nothing_detected:L("No match details detected. Try “Team A 2–1 Team B”.","Nem sikerült mérkőzésadatot felismerni. Próbáld így: „A csapat 2–1 B csapat”."),
 invalid_csv:L("Invalid CSV. Include home and away columns and check the rows.","Érvénytelen CSV. Legyen home és away oszlop, és ellenőrizd a sorokat."),
 csv_limit:L("CSV can contain up to 50 matches.","A CSV legfeljebb 50 mérkőzést tartalmazhat."),
 unsupported_mp4:L("MP4 encoding is not supported here. Try WebM.","Itt nem támogatott az MP4-kódolás. Próbáld a WebM formátumot."),
 unsupported_webm:L("WebM recording is not supported here. Try MP4.","Itt nem támogatott a WebM-felvétel. Próbáld az MP4 formátumot."),
 unsupported_mp4_audio:L("This browser cannot add sound to MP4. Try WebM or choose No sound.","Ez a böngésző nem tud hangot adni az MP4-hez. Próbáld a WebM formátumot, vagy válaszd a Hang nélkül lehetőséget."),
 unsupported_webm_audio:L("Could not record sound in WebM. Try MP4 or choose No sound.","Nem sikerült hangot rögzíteni a WebM-fájlba. Próbáld az MP4 formátumot, vagy válaszd a Hang nélkül lehetőséget."),
 incomplete:L("The browser returned an incomplete video. Please try again.","A böngésző hiányos videót adott vissza. Próbáld újra.")
};
function status(text,error=false){$("status").textContent=text;$("status").classList.toggle("error",error);}
function fail(e){status(errors[e?.message]|| (L("Something went wrong: ","Hiba történt: ")+(e?.message||String(e))),true);}

const textFields=["home","away","competition","date","venue","detail","handle","sponsor"];
const otherFields=["sport","homeColor","awayColor","theme","aspect"];

function download(blob,name){
 const url=URL.createObjectURL(blob);
 const a=document.createElement("a");a.href=url;a.download=name;
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),10000);
}
function filename(ext){
 const slug=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,30);
 return ["matchreel",slug(project.home),slug(project.away),project.mode].filter(Boolean).join("-")+"."+ext;
}

function syncForm(){
 for(const k of [...textFields,...otherFields])$(k).value=project[k]??"";
 for(const k of ["homeScore","awayScore"])$(k).value=project[k]??"";
 $("duration").value=String(project.duration);
 $("video-lang").value=project.lang;
 $("events").value=eventsToText(project.events);
 $("players").value=(project.players||[]).join("\n");
 $("watermark").checked=project.watermark!==false;
 const audio=normalizeAudio(project.audio);
 $("audio-mode").value=audio.mode;
 $("audio-volume").value=String(audio.volume);
 $("audio-effects").checked=audio.mode==="effects"||audio.effects;
 updateVisibility();
}
function updateVisibility(){
 document.querySelectorAll("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===project.mode)));
 document.querySelectorAll("[data-show]").forEach(e=>e.hidden=e.dataset.show!==project.mode);
 document.querySelectorAll("[data-remove]").forEach(e=>e.hidden=!project[e.dataset.remove]);
 $("watermark-pitch").hidden=project.watermark!==false;
 const au=normalizeAudio(project.audio);
 $("audio-volume-value").textContent=au.volume+"%";
 $("audio-volume").disabled=au.mode==="none";
 $("audio-effects").disabled=au.mode==="none"||au.mode==="effects";
 $("audio-effects").checked=au.mode==="effects"||au.effects;
 $("audio-preview").disabled=au.mode==="none"||busy;
}
function persist(){
 try{localStorage.setItem(STORE,JSON.stringify(validateProject(project)));}catch{
 try{sessionStorage.setItem(STORE,JSON.stringify(validateProject(project)));}catch{}
 }
}
async function decodeImages(p){
 const out={};
 await Promise.all(["homeLogo","awayLogo","photo"].map(async k=>{if(p[k])out[k]=await loadImage(p[k]);}));
 return out;
}
async function setProject(p,opts={}){
 if(audioPreviewActive)setPlaying(false);
 // Importált, nem teljes adatok is előnézhetők; az export validál.
 project={...sampleProject(lang),...p};
 syncForm();
 const v=++imageVersion;
 try{
 const decoded=await decodeImages(project);
 if(v===imageVersion)images=decoded;
 }catch(e){images={};fail(e);}
 time=opts.time??mainTime();
 changed(false);
}
function mainTime(){const s=timeline(project).find(x=>x.id===(project.mode==="lineup"?"lineup":"main"));return s.start+Math.min(s.duration-.3,1.5);}

function readForm(){
 for(const k of [...textFields,...otherFields])project[k]=$(k).value;
 for(const k of ["homeScore","awayScore"])project[k]=$(k).value===""?null:Number($(k).value);
 project.duration=Number($("duration").value);
 project.lang=$("video-lang").value;
 project.events=parseEvents($("events").value);
 project.players=$("players").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).slice(0,12);
 project.watermark=$("watermark").checked;
 const audioForm=normalizeAudio({mode:$("audio-mode").value,volume:Number($("audio-volume").value),effects:$("audio-mode").value==="effects"?normalizeAudio(project.audio).effects:$("audio-effects").checked});
 if(project.audio||audioForm.mode!=="none")project.audio=audioForm;
}
function previewProject(){
 // Az érvénytelen pontszámokat az előnézetben nullával helyettesítjük, de exportálni nem engedjük.
 const p={...project};
 for(const k of ["homeScore","awayScore"])if(!Number.isInteger(p[k])||p[k]<0||p[k]>999)p[k]=null;
 return p;
}
function changed(notify=true){
 if(audioPreviewActive)setPlaying(false);
 let error=null;
 try{validateProject(project);valid=true;}catch(e){valid=false;error=e;}
 const size=outputSize(project.aspect,720);
 if(canvas.width!==size.width||canvas.height!==size.height){canvas.width=size.width;canvas.height=size.height;}
 canvas.style.aspectRatio=size.width+"/"+size.height;
 canvas.dataset.aspect=project.aspect;
 time=Math.min(time,project.duration);
 $("seek").max=String(project.duration);
 const names={intro:L("Intro","Nyitány"),main:L("Match","Mérkőzés"),events:L("Highlights","Pillanatok"),lineup:L("Lineup","Kezdőcsapat"),outro:L("End","Zárás")};
 $("scenes").replaceChildren(...timeline(project).map(s=>{
 const b=document.createElement("button");b.type="button";b.textContent=names[s.id];
 b.title=s.start.toFixed(1)+"–"+s.end.toFixed(1)+" s";
 b.addEventListener("click",()=>seek(s.start+Math.min(s.duration-.3,1.6)));
 return b;
 }));
 document.querySelectorAll("#editor button, #editor input, #editor select, #editor textarea").forEach(e=>{});
 for(const id of ["export-mp4","export-webm","export-png","export-svg","save-project"])$(id).disabled=!valid||busy;
 updateVisibility();
 if(!$("caption-box").hidden&&valid)$("caption").value=caption(validateProject(project));
 if(valid)persist();
 if(error)fail(error);
 else if(notify)status(L("Preview updated.","Előnézet frissítve."));
 draw();
}
function draw(){
 renderFrame(g,previewProject(),time,images);
 $("seek").value=String(time);
 $("time-label").textContent=time.toFixed(1)+" / "+project.duration.toFixed(1)+" s";
}
let previewCtx=null,previewSource=null,previewVersion=0,previewCache=null,audioPreviewActive=false;
let previewClock=null;
function audioStatus(text){$("audio-status").textContent=text;}
function updateAudioButton(){
 const on=audioPreviewActive;
 $("audio-preview").textContent=on?L("Stop listening","Meghallgatás leállítása"):L("Listen from the beginning","Meghallgatás az elejétől");
 $("audio-preview").setAttribute("aria-pressed",String(on));
}
function stopAudioPreview(){
 previewVersion++;
 audioPreviewActive=false;previewClock=null;
 if(previewSource){try{previewSource.stop();}catch{}try{previewSource.disconnect();}catch{}previewSource=null;}
 if(previewCtx){const c=previewCtx;previewCtx=null;c.close().catch(()=>{});}
 updateAudioButton();
 audioStatus("");
}
async function startAudioPreview(from){
 stopAudioPreview();
 if(busy||!hasAudio(project))return;
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!AC){setPlaying(false);audioStatus(L("This browser cannot play the sound preview.","Ez a böngésző nem tudja lejátszani a hangos előnézetet."));return;}
 const version=previewVersion;
 try{
  previewCtx=new AC({sampleRate:48000});
  const ctx=previewCtx;
  const resumed=ctx.resume();resumed.catch(()=>{});
  audioPreviewActive=true;updateAudioButton();
  audioStatus(L("Preparing sound…","Hang előkészítése…"));
  const p=previewProject();
  const key=JSON.stringify([p.audio,p.duration,p.mode,p.sport,p.events,p.players,p.homeScore,p.awayScore]);
  const pcm=previewCache?.key===key?previewCache.pcm:await generateSoundtrack(p);
  if(version!==previewVersion)return;
  previewCache={key,pcm};
  await resumed;
  if(version!==previewVersion)return;
  const source=ctx.createBufferSource();
  source.buffer=toAudioBuffer(ctx,pcm);
  source.connect(ctx.destination);
  previewSource=source;
  time=Math.max(0,Math.min(project.duration,from));
  source.start(0,Math.min(time,project.duration));
  previewClock={ctx,start:ctx.currentTime,from:time};
  last=performance.now();
  audioStatus(L("Playing with sound.","Lejátszás hanggal."));
 }catch(e){
  if(version!==previewVersion)return;
  setPlaying(false);
  audioStatus(L("Could not play the sound preview.","Nem sikerült lejátszani a hangos előnézetet."));
 }
}
$("audio-preview").addEventListener("click",()=>{
 if(busy)return;
 if(audioPreviewActive){setPlaying(false);return;}
 setPlaying(false);
 time=0;draw();
 setPlaying(true);
 startAudioPreview(0);
});
window.addEventListener("pagehide",()=>stopAudioPreview());

function setPlaying(on){
 if(!on)stopAudioPreview();
 playing=on;
 $("play").textContent=on?"❚❚":"▶";
 $("play").setAttribute("aria-label",on?L("Pause","Szünet"):L("Play","Lejátszás"));
 last=performance.now();
}
function seek(t){setPlaying(false);time=Math.max(0,Math.min(project.duration,Number(t)||0));draw();}

function loop(now){
 if(playing){
 if(audioPreviewActive){
  if(previewClock)time=previewClock.from+Math.max(0,previewClock.ctx.currentTime-previewClock.start);
 }else time+=(now-last)/1000;
 if(time>=project.duration){time=project.duration;setPlaying(false);}
 draw();
 }
 last=now;
 requestAnimationFrame(loop);
}

$("editor").addEventListener("input",e=>{
 if(!e.target.closest("#editor")||e.target.closest("#club-kits"))return;
 if(["notes","prompt-text"].includes(e.target.id)||e.target.type==="file")return;
 readForm();changed(true);
});
$("editor").addEventListener("change",e=>{
 if(e.target.closest("#club-kits"))return;
 if(["notes","prompt-text"].includes(e.target.id)||e.target.type==="file")return;
 readForm();changed(true);
});
document.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>{
 if(busy)return;
 project.mode=b.dataset.mode;
 time=mainTime();changed(true);
}));
$("load-sample").addEventListener("click",async()=>{
 const style={theme:project.theme,aspect:project.aspect,duration:project.duration,...(project.audio?{audio:normalizeAudio(project.audio)}:{})};
 await setProject({...sampleProject(lang,project.mode,$("sport").value),...style});
 status(L("Sample match loaded.","Mintamérkőzés betöltve."));
});
$("parse").addEventListener("click",async()=>{
 try{
 const parsed=parseMatchText($("notes").value);
 let next=applyParsed(project,parsed);
 if(parsed.mode==="fixture"||(!parsed.mode&&(parsed.home||parsed.away)))next.mode=parsed.mode||"fixture";
 const auto=clubsForImport(next,parsed);next=auto.project;
 await setProject(next);
 if(valid)status(L("Match details imported. Check them before downloading.","Mérkőzésadatok importálva. Letöltés előtt ellenőrizd őket.")+(auto.matched.length?" "+L("Club kit: ","Klubcsomag: ")+auto.matched.join(", "):""));
 }catch(e){fail(e);}
});
$("prompt").addEventListener("click",()=>{
 $("prompt-box").hidden=!$("prompt-box").hidden;
 $("prompt-text").value=aiPrompt(lang,project.sport);
});
async function copy(id){
 const el=$(id);
 try{await navigator.clipboard.writeText(el.value);status(L("Copied to clipboard.","Vágólapra másolva."));}
 catch{el.focus();el.select();status(L("Text selected. Copy it with your keyboard.","A szöveg kijelölve. Másold ki a billentyűzettel."));}
}
$("copy-prompt").addEventListener("click",()=>copy("prompt-text"));
$("copy-caption").addEventListener("click",()=>copy("caption"));
$("caption-toggle").addEventListener("click",()=>{
 try{$("caption").value=caption(validateProject(project));$("caption-box").hidden=!$("caption-box").hidden;}catch(e){fail(e);}
});

$("swap").addEventListener("click",()=>{
 const p={...project};
 Object.assign(p,{home:project.away,away:project.home,homeScore:project.awayScore,awayScore:project.homeScore,
 homeColor:project.awayColor,awayColor:project.homeColor,homeLogo:project.awayLogo,awayLogo:project.homeLogo,
 events:project.events.map(e=>({...e,side:e.side==="home"?"away":e.side==="away"?"home":"neutral"}))});
 if(project.mode==="lineup")p.players=[];
 setProject(p,{time});
});
for(const k of ["homeLogo","awayLogo","photo"]){
 $(k).addEventListener("change",async e=>{
 const f=e.target.files?.[0];if(!f)return;
 try{
 const data=await compressImage(f,k!=="photo");
 const im=await loadImage(data);
 project[k]=data;images[k]=im;changed(true);
 }catch(err){fail(err);}
 e.target.value="";
 });
}
document.querySelectorAll("[data-remove]").forEach(b=>b.addEventListener("click",()=>{
 const k=b.dataset.remove;project[k]=null;delete images[k];changed(true);
}));
$("new").addEventListener("click",async()=>{
 await setProject({...project,home:L("Home team","Hazai csapat"),away:L("Away team","Vendégcsapat"),
 homeScore:project.mode==="result"?0:null,awayScore:project.mode==="result"?0:null,
 competition:"",date:"",venue:"",detail:"",events:[],players:project.mode==="lineup"?[L("Player 1","1. játékos")]:[],photo:null});
 $("notes").value="";
 status(L("New match started. Your home club branding was kept.","Új mérkőzés indult. A hazai klub arculata megmaradt."));
});
$("save-project").addEventListener("click",()=>{
 try{download(new Blob([JSON.stringify(validateProject(project),null,2)],{type:"application/json"}),filename("json"));status(L("Project saved.","Projekt elmentve."));}catch(e){fail(e);}
});
$("open-project").addEventListener("click",e=>{if(busy)e.preventDefault();});
$("open-project").addEventListener("change",async e=>{
 const f=e.target.files?.[0];if(!f)return;
 try{
 if(busy)throw new Error(L("Wait for the export to finish.","Várd meg az exportálás végét."));
 if(f.size>12000000)throw new Error("invalid_project");
 const p=importProject(await f.text());
 await decodeImages(p);
 await setProject(p);status(L("Project opened.","Projekt megnyitva."));
 }catch(err){fail(err);}
 e.target.value="";
});

$("csv-sample").addEventListener("click",()=>{
 const csv=lang==="hu"
 ?"home,away,home_score,away_score,date,venue,competition,sport,detail\nVárosi FC,Duna SC,2,1,2027-01-09,Városi sportpálya,Regionális bajnokság,football,\nVárosi TC,Duna TC,2,0,2027-01-10,Teniszpálya,Csapatbajnokság,tennis,6-3 6-4\n"
 :"home,away,home_score,away_score,date,venue,competition,sport,detail\nRiverside FC,Northfield SC,2,1,2027-01-09,Riverside Park,Regional League,football,\nRiverside TC,Northfield TC,2,0,2027-01-10,Tennis Centre,Team League,tennis,6-3 6-4\n";
 download(new Blob([csv],{type:"text/csv;charset=utf-8"}),"matchreel-matches.csv");
});
async function selectCSV(i){
 if(busy)return;
 const row=csvRows[i];if(!row)return;
 const auto=clubsForImport(applyParsed(project,row),row);
 await setProject(auto.project);
 if(valid)status(L("Imported match ","Betöltött mérkőzés: ")+(i+1)+" / "+csvRows.length+(auto.matched.length?" · "+L("Club kit: ","Klubcsomag: ")+auto.matched.join(", "):""));
}
$("csv").addEventListener("change",async e=>{
 const f=e.target.files?.[0];if(!f)return;
 let loading=false;
 try{
 if(busy||csvLoading)throw new Error(L("Wait for the export to finish.","Várd meg az exportálás végét."));
 csvLoading=true;loading=true;updateBatch();
 if(f.size>1000000)throw new Error("invalid_csv");
 const rows=parseCSV(await f.text());
 if(busy)throw new Error(L("Wait for the export to finish.","Várd meg az exportálás végét."));
 csvRows=rows;
 renderBatchList();
 $("csv-select").replaceChildren(...csvRows.map((r,i)=>new Option((i+1)+". "+r.home+" – "+r.away,String(i))));
 $("csv-picker").hidden=false;
 await selectCSV(0);
 }catch(err){fail(err);}
 finally{if(loading){csvLoading=false;updateBatch();}e.target.value="";}
});
$("csv-select").addEventListener("change",()=>selectCSV(Number($("csv-select").value)));

// Saved club kits: stored only in this browser.
Object.assign(errors,{
 invalid_clubs:L("This is not a valid MatchReel club kits file.","Ez nem érvényes MatchReel klubcsomag-fájl."),
 club_missing_team:L("Enter the name of the team you want to save.","Add meg a menteni kívánt csapat nevét."),
 club_limit:L("You can save up to 20 club kits. Delete a kit or update an existing one.","Legfeljebb 20 klubcsomag menthető. Törölj egyet, vagy frissíts egy meglévőt."),
 club_storage:L("Could not save the club kits in this browser. Storage may be full or disabled; your previous kits are unchanged. Try removing a background photo or downloading a backup.","Nem sikerült menteni a klubcsomagokat ebben a böngészőben. Lehet, hogy megtelt vagy le van tiltva a tárhely; a korábbi csomagok nem változtak. Próbáld eltávolítani a háttérfotót, vagy tölts le biztonsági mentést.")
});
let clubState={auto:true,clubs:[]},clubUndo=null,clubApplying=false;
function clubStatus(text,error=false){$("club-status").textContent=text;$("club-status").classList.toggle("error",error);}
function clubFail(e){clubStatus(errors[e?.message]||(L("Something went wrong: ","Hiba történt: ")+(e?.message||String(e))),true);}
function selectedClub(){return clubState.clubs.find(c=>clubKey(c.name)===$("club-select").value)||null;}
function renderClubs(selected=$("club-select").value){
 const clubs=clubState.clubs;
 $("club-select").replaceChildren(...clubs.map(c=>new Option(c.name,clubKey(c.name))));
 if(clubs.some(c=>clubKey(c.name)===selected))$("club-select").value=selected;
 else if(clubs.length)$("club-select").value=clubKey(clubs[clubs.length-1].name);
 $("club-count").textContent=clubs.length?"("+clubs.length+")":"";
 $("club-library").hidden=!clubs.length;
 $("club-export").disabled=!clubs.length;
 $("club-auto").checked=clubState.auto!==false;
 $("club-confirm").hidden=true;
 const c=selectedClub(),box=$("club-preview");
 box.replaceChildren();
 if(c){
  const swatch=document.createElement("span");swatch.className="club-swatch";swatch.style.background=c.color;
  box.append(swatch);
  if(c.logo){const im=document.createElement("img");im.src=c.logo;im.alt="";box.append(im);}
  const text=document.createElement("span");
  text.textContent=[c.team,WORDS[lang].sports[c.sport],c.sponsor?L("Sponsor: ","Támogató: ")+c.sponsor:"",c.handle].filter(Boolean).join(" · ");
  box.append(text);
 }
}
function refreshClubs(selected=$("club-select").value){
 try{
  clubState=readClubs(localStorage);
  $("club-reset").hidden=true;
  renderClubs(selected);
  return true;
 }catch(e){
  clubState={auto:true,clubs:[]};renderClubs();
  if(["invalid_clubs","club_limit","club_missing_team","image_too_large"].includes(e.message)){
   $("club-reset").hidden=false;
   clubStatus(L("The saved club kits could not be read. Remove the unreadable data to start again.","A mentett klubcsomagokat nem sikerült beolvasni. Újrakezdéshez távolítsd el az olvashatatlan adatokat."),true);
  }else clubStatus(L("Browser storage is unavailable, so club kits cannot be saved here.","A böngésző tárhelye nem érhető el, ezért itt nem menthetők klubcsomagok."),true);
  return false;
 }
}
function storeClubs(next,selected=$("club-select").value){
 writeClubs(localStorage,next);
 clubState=next;renderClubs(selected);
}
function clubAction(fn){
 return async e=>{
  if(busy){clubStatus(L("Wait for the export to finish.","Várd meg az exportálás végét."),true);return;}
  try{await fn(e);}catch(err){clubFail(err);}
 };
}
$("club-save").addEventListener("click",clubAction(()=>{
 if(!refreshClubs())return;
 readForm();
 const c=captureClub(project,$("club-side").value,$("club-name").value);
 const exists=clubState.clubs.some(x=>clubKey(x.name)===clubKey(c.name));
 storeClubs(putClub(clubState,c),clubKey(c.name));
 $("club-name").value="";
 clubStatus(exists?L("Club kit updated: ","Klubcsomag frissítve: ")+c.name:L("Club kit saved: ","Klubcsomag mentve: ")+c.name);
}));
$("club-select").addEventListener("change",()=>renderClubs());
for(const side of ["home","away"]){
 $("club-apply-"+side).addEventListener("click",clubAction(async()=>{
  if(clubApplying)return;
  if(!refreshClubs())return;
  const c=selectedClub();if(!c)return;
  clubApplying=true;
  try{
   readForm();
   await decodeImages(applyClub(project,c,side));
   if(busy)return;
   readForm();
   const before=structuredClone(project);
   await setProject(applyClub(project,c,side),{time});
   clubUndo={before,after:JSON.stringify(project)};
   $("club-undo").hidden=false;
   const text=L("Club kit applied: ","Klubcsomag alkalmazva: ")+c.name;
   clubStatus(text);if(valid)status(text);
  }finally{clubApplying=false;}
 }));
}
$("club-undo").addEventListener("click",clubAction(async()=>{
 if(!clubUndo)return;
 const u=clubUndo;clubUndo=null;$("club-undo").hidden=true;
 if(JSON.stringify(project)!==u.after){
  clubStatus(L("The match has changed since the kit was applied, so it was not restored.","A csomag alkalmazása óta megváltozott a mérkőzés, ezért nem állítottuk vissza."),true);return;
 }
 await setProject(u.before,{time});
 clubStatus(L("Previous match restored.","Az előző mérkőzés visszaállítva."));
}));
$("club-delete").addEventListener("click",clubAction(()=>{
 const c=selectedClub();if(!c)return;
 $("club-confirm").dataset.name=c.name;
 $("club-confirm-text").textContent=L("Delete this club kit: ","Törlöd ezt a klubcsomagot: ")+c.name+"?";
 $("club-confirm").hidden=false;
}));
$("club-delete-no").addEventListener("click",()=>{$("club-confirm").hidden=true;});
$("club-delete-yes").addEventListener("click",clubAction(()=>{
 const name=$("club-confirm").dataset.name;
 if(!refreshClubs())return;
 storeClubs(deleteClub(clubState,name));
 clubStatus(L("Club kit deleted: ","Klubcsomag törölve: ")+name);
}));
$("club-auto").addEventListener("change",clubAction(()=>{
 const checked=$("club-auto").checked;
 if(!refreshClubs())return;
 try{storeClubs({...clubState,auto:checked});clubStatus(checked?L("Saved kits will be used automatically for imports.","Az importálás automatikusan használja a mentett csomagokat."):L("Automatic use of club kits is off.","A klubcsomagok automatikus használata kikapcsolva."));}
 catch(e){$("club-auto").checked=clubState.auto!==false;throw e;}
}));
$("club-export").addEventListener("click",clubAction(()=>{
 if(!refreshClubs()||!clubState.clubs.length)return;
 download(new Blob([serializeClubs(clubState)],{type:"application/json"}),"matchreel-club-kits.json");
 clubStatus(L("Club kits backup downloaded.","Klubcsomagok biztonsági mentése letöltve."));
}));
$("club-import").addEventListener("change",async e=>{
 const f=e.target.files?.[0];if(!f)return;
 try{
  if(busy)throw new Error(L("Wait for the export to finish.","Várd meg az exportálás végét."));
  if(f.size>CLUB_BACKUP_LIMIT)throw new Error("invalid_clubs");
  const incoming=parseClubs(await f.text());
  for(const c of incoming.clubs)await decodeImages({homeLogo:c.logo,photo:c.photo});
  if(busy)throw new Error(L("Wait for the export to finish.","Várd meg az exportálás végét."));
  if(!refreshClubs())return;
  storeClubs(mergeClubs(clubState,incoming),incoming.clubs.length?clubKey(incoming.clubs[incoming.clubs.length-1].name):undefined);
  clubStatus(L("Club kits imported: ","Importált klubcsomagok száma: ")+incoming.clubs.length);
 }catch(err){clubFail(err);}
 finally{e.target.value="";}
});
$("club-reset").addEventListener("click",clubAction(()=>{
 localStorage.removeItem(CLUBS_KEY);
 if(refreshClubs())clubStatus(L("Unreadable club kits removed.","Olvashatatlan klubcsomagok eltávolítva."));
}));
window.addEventListener("storage",e=>{if(e.key===CLUBS_KEY||e.key===null)refreshClubs();});
function clubsForImport(next,parsed){
 if(!refreshClubs())return {project:next,matched:[]};
 return matchClubs(next,clubState,parsed);
}
function openClubsFromHash(){
 if(location.hash==="#batch-export"){
  const d=document.querySelector("details.csv");d.open=true;
  d.scrollIntoView({behavior:"instant",block:"start"});
 }
 if(location.hash==="#club-kits"){
  $("club-kits").open=true;
  $("club-kits").scrollIntoView({behavior:"instant",block:"start"});
 }
 if(location.hash==="#audio-settings"){
  $("audio-settings").scrollIntoView({behavior:"instant",block:"start"});
 }
}
window.addEventListener("hashchange",openClubsFromHash);

$("play").addEventListener("click",()=>{
 if(busy&&hasAudio(project))return;
 if(!playing&&time>=project.duration)time=0;
 setPlaying(!playing);
 if(playing&&hasAudio(project))startAudioPreview(time);
});
$("seek").addEventListener("input",()=>seek($("seek").value));

// Batch export of an imported CSV round.
Object.assign(errors,{
 batch_empty:L("Select at least one imported match.","Jelölj ki legalább egy importált mérkőzést."),
 batch_format:L("Choose an export format.","Válassz exportformátumot."),
 zip_too_large:L("The ZIP is too large. Select fewer matches or use 720p.","A ZIP-fájl túl nagy. Jelölj ki kevesebb mérkőzést, vagy használj 720p felbontást.")
});
let csvLoading=false;
function batchStatus(text,error=false){$("batch-status").textContent=text;$("batch-status").classList.toggle("error",error);}
function batchSelected(){return [...document.querySelectorAll("#batch-list input[data-batch]")].filter(e=>e.checked).map(e=>Number(e.dataset.batch));}
function updateBatch(){
 const n=batchSelected().length;
 $("batch-count").textContent=L(n+" of "+csvRows.length+" selected",n+" / "+csvRows.length+" kijelölve");
 $("batch-start").disabled=busy||csvLoading||n===0;
 $("batch-controls").disabled=busy||csvLoading;
}
function renderBatchList(){
 $("batch-list").replaceChildren(...csvRows.map((r,i)=>{
  const li=document.createElement("li"),label=document.createElement("label"),input=document.createElement("input"),text=document.createElement("span");
  input.type="checkbox";input.checked=true;input.dataset.batch=String(i);
  text.textContent=(i+1)+". "+r.home+(r.mode==="result"?" "+r.homeScore+"–"+r.awayScore+" ":" – ")+r.away;
  label.append(input,text);li.append(label);return li;
 }));
 $("batch-export").hidden=!csvRows.length;
 batchStatus("");
 updateBatch();
}
$("batch-list").addEventListener("change",updateBatch);
for(const [id,on] of [["batch-all",true],["batch-none",false]])$(id).addEventListener("click",()=>{
 if(busy)return;
 document.querySelectorAll("#batch-list input[data-batch]").forEach(e=>e.checked=on);updateBatch();
});
$("batch-cancel").addEventListener("click",()=>{if(signal)signal.cancelled=true;});
function batchMessage(e){
 if(e?.message==="batch_item"){
  const r=csvRows[e.index],cause=e.cause;
  const detail=errors[cause?.message]||cause?.message||String(cause);
  return L("Match ","Mérkőzés: ")+(e.index+1)+(r?" ("+r.home+" – "+r.away+")":"")+": "+detail;
 }
 return errors[e?.message]||(L("Something went wrong: ","Hiba történt: ")+(e?.message||String(e)));
}
$("batch-start").addEventListener("click",async()=>{
 if(busy||csvLoading)return;
 const format=$("batch-format").value,mode=$("batch-mode").value;
 let items;
 try{
  refreshClubs();
  items=prepareBatch(csvRows,batchSelected(),project,clubState,{format,mode,consistent:$("batch-consistent").checked});
 }catch(e){const m=batchMessage(e);batchStatus(m,true);status(m,true);return;}
 const captions=$("batch-captions").checked,resolution=Number($("resolution").value),ownSignal={cancelled:false};
 signal=ownSignal;setPlaying(false);lock(true);
 $("progress").value=0;$("batch-progress").value=0;$("batch-active").hidden=false;
 try{
  await document.fonts?.ready;
  const zip=await buildBatch(items,{
   captions,lang,signal:ownSignal,
   onProgress(v,i,total){
    $("progress").value=String(v);$("batch-progress").value=String(v);
    const m=i<total?L("Rendering match ","Mérkőzés készítése: ")+(i+1)+" / "+total+"…":L("ZIP ready.","A ZIP elkészült.");
    if($("batch-status").textContent!==m){batchStatus(m);status(m);}
   },
   async render(item,onProgress){
    const p=item.project,im=await decodeImages(p);
    if(ownSignal.cancelled)throw new Cancelled();
    if(format==="mp4"||format==="webm")return renderVideo(format,p,im,{resolution,signal:ownSignal,onProgress});
    if(format==="svg")return new Blob([toAnimatedSVG(p,im)],{type:"image/svg+xml"});
    const c=document.createElement("canvas");Object.assign(c,outputSize(p.aspect,resolution));
    renderFrame(c.getContext("2d"),p,mainFrameTime(p),im);
    return canvasBlob(c);
   }
  });
  if(ownSignal.cancelled)throw new Cancelled();
  download(zip,"matchreel-round-"+format+".zip");
  const m=L("ZIP downloaded with "+items.length+(items.length===1?" match.":" matches."),"ZIP letöltve, mérkőzések száma: "+items.length+".");
  batchStatus(m);status(m);
  try{if(localStorage.getItem("matchreel.offer.closed")!=="1")$("offer").hidden=false;}catch{$("offer").hidden=false;}
 }catch(e){
  const cancelled=e instanceof Cancelled||e?.cancelled;
  const m=cancelled?L("Batch export cancelled. No ZIP was downloaded.","Kötegelt exportálás megszakítva. Nem töltődött le ZIP-fájl."):batchMessage(e)+" "+L("No ZIP was downloaded.","Nem töltődött le ZIP-fájl.");
  batchStatus(m,!cancelled);status(m,!cancelled);
 }finally{
  $("batch-active").hidden=true;signal=null;lock(false);
 }
});

function lock(on){
 busy=on;$("editor").disabled=on;
 document.querySelectorAll("[data-mode],#new,#save-project,#open-project,#csv,#csv-select,.remove").forEach(e=>e.disabled=on);
 for(const id of ["export-mp4","export-webm","export-png","export-svg"])$(id).disabled=on||!valid;
 $("save-project").disabled=on||!valid;
 $("cancel").hidden=!on;$("progress").hidden=!on;
 $("resolution").disabled=on;
 $("audio-preview").disabled=on||!project||!hasAudio(project);
 updateBatch();
}
async function exportVideo(type){
 if(busy)return;
 let p;
 try{p=validateProject(project);}catch(e){fail(e);return;}
 setPlaying(false);signal={cancelled:false};lock(true);$("progress").value=0;
 status(L("Rendering video…","Videó készítése…"));
 try{
 const im=await decodeImages(p);
 const blob=await renderVideo(type,p,im,{resolution:Number($("resolution").value),signal,onProgress:v=>$("progress").value=String(v)});
 download(blob,filename(type));
 status(L("Video downloaded.","Videó letöltve."));
 try{if(localStorage.getItem("matchreel.offer.closed")!=="1")$("offer").hidden=false;}catch{$("offer").hidden=false;}
 }catch(e){
 if(e instanceof Cancelled)status(L("Export cancelled.","Exportálás megszakítva."));else fail(e);
 }finally{lock(false);signal=null;}
}
$("export-mp4").addEventListener("click",()=>exportVideo("mp4"));
$("export-webm").addEventListener("click",()=>exportVideo("webm"));
$("cancel").addEventListener("click",()=>{if(signal)signal.cancelled=true;});
$("export-png").addEventListener("click",async()=>{
 try{
 const p=validateProject(project);
 const c=document.createElement("canvas");
 Object.assign(c,outputSize(p.aspect,Number($("resolution").value)));
 renderFrame(c.getContext("2d"),p,time,await decodeImages(p));
 download(await canvasBlob(c),filename("png"));
 status(L("PNG downloaded.","PNG letöltve."));
 }catch(e){fail(e);}
});
$("export-svg").addEventListener("click",()=>{
 try{
 const p=validateProject(project);
 download(new Blob([toAnimatedSVG(p,images)],{type:"image/svg+xml"}),filename("svg"));
 status(L("Animated SVG downloaded.","Animált SVG letöltve."));
 }catch(e){fail(e);}
});
$("offer-close").addEventListener("click",()=>{
 $("offer").hidden=true;
 try{localStorage.setItem("matchreel.offer.closed","1");}catch{}
});
$("language-switch").addEventListener("click",e=>{
 if(busy){e.preventDefault();status(L("Wait for the export to finish before switching language.","Nyelvváltás előtt várd meg az exportálás végét."),true);return;}
 try{sessionStorage.setItem("matchreel.transfer",JSON.stringify(project));}catch{}
 persist();
 const a=$("language-switch");
 a.href=a.getAttribute("href").split("?")[0]+"?resume=1#studio";
});

async function init(){
 const q=new URLSearchParams(location.search);
 let initial=null;
 try{
 if(q.get("resume")==="1"){
 const t=sessionStorage.getItem("matchreel.transfer");
 if(t){initial=JSON.parse(t);sessionStorage.removeItem("matchreel.transfer");}
 }
 }catch{}
 if(!initial&&(q.has("sport")||q.has("mode"))){
 const sport=SPORTS.includes(q.get("sport"))?q.get("sport"):"football";
 const mode=MODES.includes(q.get("mode"))?q.get("mode"):"result";
 initial=sampleProject(lang,mode,sport);
 }
 if(!initial){
 try{
 const saved=localStorage.getItem(STORE)||sessionStorage.getItem(STORE);
 if(saved)initial=importProject(saved);
 }catch{}
 }
 await setProject(initial||sampleProject(lang));
 await document.fonts?.ready;
 draw();
 requestAnimationFrame(loop);
 refreshClubs();
 openClubsFromHash();
 window.matchreel.ready=true;
}
window.matchreel={
 ready:false,
 getProject:()=>structuredClone(project),
 setProject,
 seek,
 getTime:()=>time,
 async capture(){
 const c=document.createElement("canvas");c.width=canvas.width;c.height=canvas.height;
 renderFrame(c.getContext("2d"),previewProject(),time,images);return c.toDataURL("image/png");
 }
};
init().catch(fail);
