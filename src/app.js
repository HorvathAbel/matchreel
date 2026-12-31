import { SPORTS, MODES, sampleProject, validateProject, importProject, parseMatchText, applyParsed, eventsToText, parseEvents, outputSize, timeline, caption, aiPrompt, parseCSV } from "./engine.mjs";
import { renderFrame, toAnimatedSVG } from "./renderer.mjs";
import { renderVideo, compressImage, loadImage, canvasBlob, Cancelled } from "./export.mjs";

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
 updateVisibility();
}
function updateVisibility(){
 document.querySelectorAll("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===project.mode)));
 document.querySelectorAll("[data-show]").forEach(e=>e.hidden=e.dataset.show!==project.mode);
 document.querySelectorAll("[data-remove]").forEach(e=>e.hidden=!project[e.dataset.remove]);
 $("watermark-pitch").hidden=project.watermark!==false;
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
}
function previewProject(){
 // Az érvénytelen pontszámokat az előnézetben nullával helyettesítjük, de exportálni nem engedjük.
 const p={...project};
 for(const k of ["homeScore","awayScore"])if(!Number.isInteger(p[k])||p[k]<0||p[k]>999)p[k]=null;
 return p;
}
function changed(notify=true){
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
function setPlaying(on){
 playing=on;
 $("play").textContent=on?"❚❚":"▶";
 $("play").setAttribute("aria-label",on?L("Pause","Szünet"):L("Play","Lejátszás"));
 last=performance.now();
}
function seek(t){setPlaying(false);time=Math.max(0,Math.min(project.duration,Number(t)||0));draw();}

function loop(now){
 if(playing){
 time+=(now-last)/1000;
 if(time>=project.duration){time=project.duration;setPlaying(false);}
 draw();
 }
 last=now;
 requestAnimationFrame(loop);
}

$("editor").addEventListener("input",e=>{
 if(!e.target.closest("#editor"))return;
 if(["notes","prompt-text"].includes(e.target.id)||e.target.type==="file")return;
 readForm();changed(true);
});
$("editor").addEventListener("change",e=>{
 if(["notes","prompt-text"].includes(e.target.id)||e.target.type==="file")return;
 readForm();changed(true);
});
document.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>{
 if(busy)return;
 project.mode=b.dataset.mode;
 time=mainTime();changed(true);
}));
$("load-sample").addEventListener("click",async()=>{
 const style={theme:project.theme,aspect:project.aspect,duration:project.duration};
 await setProject({...sampleProject(lang,project.mode,$("sport").value),...style});
 status(L("Sample match loaded.","Mintamérkőzés betöltve."));
});
$("parse").addEventListener("click",async()=>{
 try{
 const parsed=parseMatchText($("notes").value);
 const next=applyParsed(project,parsed);
 if(parsed.mode==="fixture"||(!parsed.mode&&(parsed.home||parsed.away)))next.mode=parsed.mode||"fixture";
 await setProject(next);
 if(valid)status(L("Match details imported. Check them before downloading.","Mérkőzésadatok importálva. Letöltés előtt ellenőrizd őket."));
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
 const next=applyParsed(project,row);
 await setProject(next);
 if(valid)status(L("Imported match ","Betöltött mérkőzés: ")+(i+1)+" / "+csvRows.length);
}
$("csv").addEventListener("change",async e=>{
 const f=e.target.files?.[0];if(!f)return;
 try{
 if(busy)throw new Error(L("Wait for the export to finish.","Várd meg az exportálás végét."));
 if(f.size>1000000)throw new Error("invalid_csv");
 csvRows=parseCSV(await f.text());
 $("csv-select").replaceChildren(...csvRows.map((r,i)=>new Option((i+1)+". "+r.home+" – "+r.away,String(i))));
 $("csv-picker").hidden=false;
 await selectCSV(0);
 }catch(err){fail(err);}
 e.target.value="";
});
$("csv-select").addEventListener("change",()=>selectCSV(Number($("csv-select").value)));

$("play").addEventListener("click",()=>{
 if(!playing&&time>=project.duration)time=0;
 setPlaying(!playing);
});
$("seek").addEventListener("input",()=>seek($("seek").value));

function lock(on){
 busy=on;$("editor").disabled=on;
 document.querySelectorAll("[data-mode],#new,#save-project,#open-project,#csv,#csv-select,.remove").forEach(e=>e.disabled=on);
 for(const id of ["export-mp4","export-webm","export-png","export-svg"])$(id).disabled=on||!valid;
 $("save-project").disabled=on||!valid;
 $("cancel").hidden=!on;$("progress").hidden=!on;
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
