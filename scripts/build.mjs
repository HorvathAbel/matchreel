import { mkdirSync, rmSync, writeFileSync, copyFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { SPORTS, WORDS, THEMES, ASPECTS, DURATIONS, esc } from "../src/engine.mjs";
import { clubsMarkup } from "./clubs-markup.mjs";
import { batchMarkup } from "./batch-markup.mjs";
import { audioMarkup } from "./audio-markup.mjs";
import { SPORT_PAGES, sportPage, previewPath, sportPreview } from "./sport-pages.mjs";
import { landingFaqContent } from "./landing-faqs.mjs";

const root=join(dirname(fileURLToPath(import.meta.url)),"..");
const dist=join(root,"dist");
export const SITE=process.env.SITE_URL||"https://matchreel-studio.vercel.app";
rmSync(dist,{recursive:true,force:true});
mkdirSync(join(dist,"assets"),{recursive:true});
for(const f of readdirSync(join(root,"src"))) {
  if(/\.(mjs|js|css|svg)$/.test(f))copyFileSync(join(root,"src",f),join(dist,"assets",f));
}
const pages=[];
function write(path,html){const d=join(dist,path);mkdirSync(d,{recursive:true});writeFileSync(join(d,"index.html"),html);pages.push(path);}
const home=lang=>lang==="hu"?"/hu/":"/";
const pricing=lang=>lang==="hu"?"/hu/pricing/":"/pricing/";

function layout({lang,path,title,description,body,studio=false,alternates=null,jsonld=null}){
  const L=(en,hu)=>lang==="hu"?hu:en;
  const alt=alternates?'<link rel="alternate" hreflang="en" href="'+SITE+"/"+alternates[0]+'"><link rel="alternate" hreflang="hu" href="'+SITE+"/"+alternates[1]+'"><link rel="alternate" hreflang="x-default" href="'+SITE+"/"+alternates[0]+'">':"";
  const other=alternates?"/"+alternates[lang==="hu"?0:1]:home(lang==="hu"?"en":"hu");
  const html='<!doctype html>\n<html lang="'+lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<title>'+esc(title)+'</title><meta name="description" content="'+esc(description)+'"><link rel="canonical" href="'+SITE+"/"+path+'">'+alt+
  '<meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(description)+'"><meta property="og:type" content="website"><meta property="og:url" content="'+SITE+"/"+path+'">'+
  '<meta name="theme-color" content="#0b1714"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/assets/styles.css">'+
  (jsonld?'<script type="application/ld+json">'+JSON.stringify(jsonld).replace(/</g,"\\u003c")+'<\/script>':"")+
  '</head><body data-lang="'+lang+'"><a class="skip" href="#main">'+L("Skip to content","Ugrás a tartalomra")+'</a><header class="site-header"><a class="brand" href="'+home(lang)+'"><span class="brand-mark" aria-hidden="true">▶</span>MatchReel</a><nav aria-label="'+L("Main navigation","Fő navigáció")+'"><a href="'+home(lang)+'#studio">'+L("Studio","Stúdió")+'</a><a href="'+pricing(lang)+'">'+L("Pricing","Árak")+'</a><a id="language-switch" class="lang" href="'+other+'" lang="'+L("hu","en")+'" hreflang="'+L("hu","en")+'">'+L("Magyar","English")+'</a></nav></header>'+
  '<main id="main">'+body+'</main><footer><div><a class="brand" href="'+home(lang)+'">MatchReel</a><p>'+L("Match videos for sports clubs. Everything is rendered in your browser.","Mérkőzésvideók sportegyesületeknek. Minden a böngésződben készül.")+'</p></div><nav aria-label="'+L("More templates","További sablonok")+'">'+
  (lang==="hu"?seoHu:seoEn).map(s=>'<a href="/'+s.path+'/">'+esc(s.short)+'</a>').join("")+
  SPORT_PAGES.map(s=>'<a href="/'+s.paths[lang]+'/">'+esc(s[lang].short)+'</a>').join("")+
  '<a href="'+pricing(lang)+'">'+L("Pricing","Árak")+'</a></nav><p class="fine">MatchReel · '+L("Free preview · No payment","Ingyenes előzetes verzió · Nincs fizetés")+' · <a href="https://github.com/HorvathAbel/matchreel">GitHub</a></p></footer>'+
  (studio?'<script type="module" src="/assets/app.js"><\/script>':"")+'</body></html>\n';
  write(path,html);
}

const seoEn=[
 {path:"football-match-result-video",sport:"football",mode:"result",short:"Football result videos",title:"Football Match Result Video Maker",description:"Turn your football score, scorers and club colours into an animated match result video. Download MP4 or WebM without uploading your photos.",
 points:["Enter the final score and up to eight match events with minutes.","Add your club crest, team colours and sponsor.","Switch to a starting lineup or announce the next fixture."]},
 {path:"tennis-padel-match-video",sport:"tennis",mode:"result",short:"Tennis & padel videos",title:"Tennis and Padel Match Video Maker",description:"Create animated tennis, padel, table tennis and pickleball result videos with set scores. Free, private and made in your browser.",
 points:["Show sets won and the individual set scores.","Use a separate court design for tennis, padel and other racket sports.","Turn your weekly fixtures into a short vertical video."]},
 {path:"matchday-lineup-video",sport:"football",mode:"lineup",short:"Matchday & lineup videos",title:"Matchday Announcement and Starting Lineup Video Maker",description:"Announce your next match or starting lineup with an animated video in your club colours. English and Hungarian, square, vertical and landscape formats.",
 points:["List up to twelve players with optional shirt numbers.","Include the date, time and venue of your next match.","Copy a ready-to-use caption for your social post."]}
];
const seoHu=[
 {path:"merkozesvideo-keszites",sport:"football",mode:"result",short:"Mérkőzésvideó készítése",title:"Mérkőzésvideó készítése eredményekből",description:"Készíts animált videót a mérkőzés eredményéből, a gólszerzőkből és a klub színeiből. MP4 és WebM letöltés, feltöltés és regisztráció nélkül.",
 points:["Add meg a végeredményt és legfeljebb nyolc mérkőzéseseményt.","Töltsd fel a klublogót, és add meg a csapatszíneket és a támogatót.","Készíts kezdőcsapatot vagy videót a következő mérkőzéshez is."]},
 {path:"tenisz-padel-merkozesvideo",sport:"tennis",mode:"result",short:"Tenisz- és padelvideók",title:"Tenisz- és padelmérkőzés-videó készítése",description:"Animált tenisz-, padel-, asztalitenisz- és pickleballvideók szetterdményekkel. Ingyenes, a böngészőben fut, és nem kéri a képeid feltöltését.",
 points:["Mutasd meg a nyert szetteket és a részletes eredményeket.","Minden ütős sporthoz külön pályarajz tartozik.","Készíts a következő találkozóról rövid, függőleges videót."]},
 {path:"kezdocsapat-merkozesnap-video",sport:"futsal",mode:"lineup",short:"Kezdőcsapat- és mérkőzésnapvideók",title:"Kezdőcsapat- és mérkőzésnapvideó készítése",description:"Hirdesd ki a következő mérkőzést vagy a kezdőcsapatot animált, klubszínű videóban. Négyzetes, függőleges és fekvő formátumok.",
 points:["Adj meg legfeljebb tizenkét játékost, igény szerint mezszámmal.","Jelenítsd meg a következő mérkőzés időpontját és helyszínét.","Másold ki a kész közösségi posztszöveget."]}
];
seoHu[1].description=seoHu[1].description.replace("szetterdményekkel","szetterdményekkel").replace("szetterdményekkel","a szettek eredményeivel");

const themeNames={en:["Stadium","Paper","Neon","Broadcast"],hu:["Stadion","Papír","Neon","Közvetítés"]};

function studio(lang){
 const L=(en,hu)=>lang==="hu"?hu:en;
 const w=WORDS[lang];
 const field=(id,label,extra="")=>'<label class="field"><span>'+label+'</span><input id="'+id+'" type="text" maxlength="100" '+extra+'></label>';
 const select=(id,label,opts)=>'<label class="field"><span>'+label+'</span><select id="'+id+'">'+opts.map(([v,t])=>'<option value="'+v+'">'+esc(t)+'</option>').join("")+'</select></label>';
 return '<section class="hero"><div><p class="eyebrow">'+L("FOR CLUBS, COACHES & SPORTS COMMUNITIES","KLUBOKNAK, EDZŐKNEK ÉS SPORTKÖZÖSSÉGEKNEK")+'</p><h1>'+L('Every match deserves<br><em>a winning video.</em>','Minden mérkőzés<br><em>megérdemli a videót.</em>')+'</h1><p class="lead">'+L("Turn your match results, fixtures and lineups into animated videos in your club colours. No editing timeline, no uploads, no account.","Készíts animált videót az eredményekből, a következő mérkőzésekből és a kezdőcsapatból, a klubod színeiben. Idővonalas vágás, feltöltés és regisztráció nélkül.")+'</p></div><div class="hero-side"><a class="btn primary" href="#studio">'+L("Create a match video","Mérkőzésvideó készítése")+' ↓</a><span>'+L("8 sports · 4 formats · EN / HU","8 sportág · 4 formátum · EN / HU")+'</span></div></section>'+
 '<section id="studio" class="studio" aria-label="'+L("Match video studio","Mérkőzésvideó-stúdió")+'"><div class="panel controls">'+
 '<div class="tabs" role="group" aria-label="'+L("Video type","Videótípus")+'">'+[["result",L("Result","Eredmény")],["fixture",L("Match day","Mérkőzésnap")],["lineup",L("Lineup","Kezdőcsapat")]].map(([v,t])=>'<button type="button" data-mode="'+v+'" aria-pressed="false">'+t+'</button>').join("")+'</div>'+
 '<fieldset id="editor"><legend class="sr">'+L("Edit match","Mérkőzés szerkesztése")+'</legend>'+
 '<details class="import" open><summary>'+L("Quick import from match notes","Gyors importálás a mérkőzés adataiból")+'</summary><label class="field"><span class="hint">'+L("Paste a result such as “Riverside FC 3–1 Northfield SC”. Local rules extract the details; nothing is sent to an AI service.","Illessz be egy eredményt, például: „Városi FC 3–1 Duna SC”. A helyi szabályok olvassák ki az adatokat; semmi nem kerül AI-szolgáltatáshoz.")+'</span><textarea id="notes" rows="3" placeholder="'+L("Riverside FC 3–1 Northfield SC\nCompetition: Regional League","Városi FC 3–1 Duna SC\nBajnokság: Regionális bajnokság")+'"></textarea></label><div class="row wrap"><button type="button" id="parse" class="btn small">'+L("Fill in from notes","Adatok felismerése")+'</button><button type="button" id="prompt" class="btn small ghost">'+L("Show AI prompt","AI-prompt megjelenítése")+'</button></div><div id="prompt-box" hidden><p class="hint">'+L("Optional: copy this prompt into your own AI assistant, then paste its answer above.","Opcionális: másold be ezt a promptot a saját AI-asszisztensedbe, majd illeszd vissza a válaszát felülre.")+'</p><textarea id="prompt-text" rows="6" readonly aria-label="AI prompt"></textarea><button type="button" id="copy-prompt" class="btn small">'+L("Copy prompt","Prompt másolása")+'</button></div></details>'+

 clubsMarkup(lang,field,select,pricing)+
 '<h2><span>01</span>'+L("The teams","A csapatok")+'</h2><div class="grid2">'+
 select("sport",L("Sport","Sportág"),SPORTS.map(s=>[s,w.sports[s]]))+
 '<div class="field"><span class="label">'+L("Samples","Minták")+'</span><button type="button" id="load-sample" class="btn">'+L("Load sport sample","Sportági minta betöltése")+'</button></div></div>'+
 '<div class="grid2 teams">'+["home","away"].map((side,i)=>'<div class="team"><label class="field"><span>'+(i?L("Away team / player","Vendég csapat / játékos"):L("Home team / player","Hazai csapat / játékos"))+'</span><input id="'+side+'" type="text" maxlength="48"></label>'+
 '<div class="team-row"><div data-show="result"><label class="field"><span>'+L("Score","Eredmény")+'</span><input id="'+side+'Score" class="score" type="number" min="0" max="999" step="1"></label></div><label class="field"><span>'+L("Colour","Szín")+'</span><input id="'+side+'Color" type="color"></label></div>'+
 '<label class="file"><span>'+L("Upload logo","Logó feltöltése")+'</span><input id="'+side+'Logo" type="file" accept="image/png,image/jpeg,image/webp" aria-label="'+(i?L("Away team logo","Vendégcsapat logója"):L("Home team logo","Hazai csapat logója"))+'"></label><button type="button" class="link remove" data-remove="'+side+'Logo" hidden>'+L("Remove logo","Logó eltávolítása")+'</button></div>').join("")+'</div>'+
 '<button type="button" id="swap" class="link">⇄ '+L("Swap home and away","Hazai és vendég felcserélése")+'</button>'+

 '<h2><span>02</span>'+L("Match details","Mérkőzésadatok")+'</h2>'+
 field("competition",L("Competition","Bajnokság / verseny"),'maxlength="70"')+
 '<div class="grid2">'+field("date",L("Date and time","Időpont"),'maxlength="60"')+field("venue",L("Venue","Helyszín"),'maxlength="70"')+'</div>'+
 '<div data-show="result">'+field("detail",L("Set scores / extra details (optional)","Szettek / további részletek (opcionális)"))+
 '<label class="field"><span>'+L("Match highlights (up to 8)","A mérkőzés pillanatai (legfeljebb 8)")+'</span><textarea id="events" rows="4"></textarea><small>'+L("One per line: time | H or A | description. H = home, A = away.","Soronként egy: idő | H vagy A | leírás. H = hazai, A = vendég.")+'</small></label></div>'+
 '<div data-show="lineup"><label class="field"><span>'+L("Home team players (up to 12)","A hazai csapat játékosai (legfeljebb 12)")+'</span><textarea id="players" rows="6"></textarea><small>'+L("One player per line. Start with a number to show a shirt number.","Soronként egy játékos. A kezdő számmal mezszámot adhatsz meg.")+'</small></label></div>'+

 '<h2><span>03</span>'+L("Look and branding","Megjelenés és márkázás")+'</h2><div class="grid2">'+
 select("theme",L("Style","Stílus"),THEMES.map((t,i)=>[t,themeNames[lang][i]]))+
 select("aspect",L("Format","Formátum"),ASPECTS.map(a=>[a,a]))+
 select("duration",L("Duration","Időtartam"),DURATIONS.map(d=>[String(d),d+" "+L("seconds","másodperc")]))+
 select("video-lang",L("Video language","Videó nyelve"),[["en","English"],["hu","Magyar"]])+
 '</div><div class="grid2">'+field("handle",L("Club handle","Klub közösségi neve"),'maxlength="60"')+field("sponsor",L("Sponsor (optional)","Támogató (opcionális)"),'maxlength="60"')+'</div>'+
 '<label class="file"><span>'+L("Background photo (optional)","Háttérfotó (opcionális)")+'</span><input id="photo" type="file" accept="image/png,image/jpeg,image/webp"></label><button type="button" class="link remove" data-remove="photo" hidden>'+L("Remove photo","Fotó eltávolítása")+'</button>'+
 audioMarkup(lang,field,select,home,pricing)+
  '<label class="check"><input id="watermark" type="checkbox" aria-describedby="watermark-note">'+L("Show MatchReel watermark","MatchReel vízjel megjelenítése")+'</label>'+
 '<p class="hint watermark-note" id="watermark-note">'+L("Free preview: the watermark is optional, and you can switch it off here. The planned MatchReel Pro ($6/month) is for clubs that want saved club kits, music and every format exported at once.","Ingyenes előzetes: a vízjel opcionális, itt kikapcsolhatod. A tervezett MatchReel Pro (6 $/hó) azoknak a kluboknak készül, amelyek mentett klubcsomagokat, zenét és minden formátum egyidejű exportját szeretnék.")+'</p>'+
 '<aside class="watermark-pitch" id="watermark-pitch" hidden><strong>'+L("Watermark off.","Vízjel kikapcsolva.")+'</strong> '+L("Want more for your club? Planned Pro ($6/month): saved club kits, music and sound effects, and all formats exported at once. Planned Club ($19/month): batch rendering for entire rounds.","Többet szeretnél a klubodnak? Tervezett Pro (6 $/hó): mentett klubcsomagok, zene és hanghatások, valamint minden formátum egyidejű exportja. Tervezett Klub (19 $/hó): teljes fordulók kötegelt renderelése.")+' <a id="watermark-pitch-link" href="'+pricing(lang)+'#interest">'+L("See Pro and Club plans →","Pro és Klub csomagok →")+'</a></aside>'+
 '</fieldset><div class="row wrap project-actions"><button type="button" id="new" class="btn small ghost">'+L("New match","Új mérkőzés")+'</button><button type="button" id="save-project" class="btn small ghost">'+L("Save project","Projekt mentése")+'</button><label class="btn small ghost file-button">'+L("Open project","Projekt megnyitása")+'<input id="open-project" type="file" accept=".json,application/json"></label></div>'+
 '<details class="csv"><summary>'+L("Import several matches from CSV","Több mérkőzés importálása CSV-ből")+'</summary><p class="hint">'+L("Load up to 50 matches and render them one by one or together in a ZIP. Columns: home, away, home_score, away_score, date, venue, competition, sport, detail.","Tölts be legfeljebb 50 mérkőzést, és készíts belőlük egyenként videót, vagy töltsd le őket együtt ZIP-ben. Oszlopok: home, away, home_score, away_score, date, venue, competition, sport, detail.")+'</p><div class="row wrap"><label class="btn small file-button">'+L("Choose CSV","CSV kiválasztása")+'<input id="csv" type="file" accept=".csv,text/csv,text/plain"></label><button type="button" id="csv-sample" class="btn small ghost">'+L("Download CSV template","CSV-minta letöltése")+'</button></div><label id="csv-picker" class="field" hidden><span>'+L("Imported matches","Importált mérkőzések")+'</span><select id="csv-select"></select></label></details>'+batchMarkup(lang,field,select,pricing,esc)+
 '</div><div class="preview-col"><div class="preview sticky"><div class="preview-head"><span><i></i> '+L("LIVE PREVIEW","ÉLŐ ELŐNÉZET")+'</span><span id="time-label">0.0 / 9.0 s</span></div>'+
 '<div class="canvas-wrap"><canvas id="canvas" width="720" height="720" aria-label="'+L("Match video preview","Mérkőzésvideó előnézete")+'"></canvas></div>'+
 '<div class="transport"><button type="button" id="play" class="btn small" aria-label="'+L("Play","Lejátszás")+'">▶</button><input id="seek" type="range" min="0" max="9" step="0.01" value="3" aria-label="'+L("Video timeline","Videó idővonala")+'"></div><div id="scenes" class="scenes"></div>'+
 '<div class="exports"><div class="row between"><strong>'+L("Download your video","Videó letöltése")+'</strong>'+select("resolution",'<span class="sr">'+L("Resolution","Felbontás")+'</span>',[["720","720p"],["1080","1080p"]])+'</div>'+
 '<div class="grid2 export-main"><button type="button" id="export-mp4" class="btn primary">'+L("Download MP4","MP4 letöltése")+'</button><button type="button" id="export-webm" class="btn">WebM</button></div>'+
 '<div class="grid3"><button type="button" id="export-png" class="btn small ghost">PNG</button><button type="button" id="export-svg" class="btn small ghost">'+L("Animated SVG","Animált SVG")+'</button><button type="button" id="caption-toggle" class="btn small ghost">'+L("Post caption","Posztszöveg")+'</button></div>'+
 '<progress id="progress" max="1" value="0" hidden></progress><button type="button" id="cancel" class="btn small ghost" hidden>'+L("Cancel export","Exportálás megszakítása")+'</button>'+
 '<p id="status" role="status" aria-live="polite">'+L("Ready. Your images stay on this device.","Készen áll. A képeid ezen az eszközön maradnak.")+'</p>'+
 '<div id="caption-box" hidden><textarea id="caption" rows="7" readonly aria-label="'+L("Post caption","Posztszöveg")+'"></textarea><button type="button" id="copy-caption" class="btn small">'+L("Copy caption","Posztszöveg másolása")+'</button></div>'+
 '</div><aside id="offer" class="offer" hidden><button type="button" id="offer-close" class="close" aria-label="'+L("Close offer","Ajánlat bezárása")+'">×</button><strong>'+L("Managing several teams?","Több csapatot kezelsz?")+'</strong><p>'+L("MatchReel Pro ($6/month) is planned with saved club kits, music and every format exported at once. Club ($19/month) adds batch rendering for entire rounds.","A tervezett MatchReel Pro (6 $/hó) mentett klubcsomagokat, zenét és minden formátum egyidejű exportját hozza. A Klub (19 $/hó) ehhez teljes fordulók kötegelt renderelését adja.")+'</p><a href="'+pricing(lang)+'">'+L("See Pro and Club plans →","Pro és Klub csomagok →")+'</a></aside>'+
 '</div></div></section>';
}

for(const lang of ["en","hu"]){
 const L=(en,hu)=>lang==="hu"?hu:en;
 const faqs=[
 [L("Are my photos and logos uploaded?","Feltöltésre kerülnek a fotóim és logóim?"),L("No. Videos and images are created locally in your browser. Your current work is saved only in this browser.","Nem. A videók és képek helyben, a böngésződben készülnek. Az aktuális munka csak ebben a böngészőben mentődik.")],
 [L("Does MatchReel use an AI model?","Használ a MatchReel AI-modellt?"),L("The built-in importer uses local text rules. You can optionally copy a prompt into your own AI assistant to structure longer match notes.","A beépített importáló helyi szövegfeldolgozó szabályokat használ. Hosszabb mérkőzésleíráshoz átmásolhatsz egy promptot a saját AI-asszisztensedbe.")],
 [L("Which sports are supported?","Milyen sportágakat támogat?"),L("Football, tennis, padel, futsal, basketball, volleyball, table tennis and pickleball.","Labdarúgás, tenisz, padel, futsal, kosárlabda, röplabda, asztalitenisz és pickleball.")],
 [L("Do I need to pay?","Kell fizetnem?"),L("No. Every current feature is free during the preview. Payments are not connected. Videos are silent by default; you can add built-in music and scene sound effects to MP4 and WebM exports.","Nem. Az előzetes verzióban minden meglévő funkció ingyenes. Fizetés nincs bekötve. A videók alapértelmezés szerint hang nélküliek; az MP4- és WebM-exporthoz beépített zenét és jelenethez illő hanghatásokat adhatsz.")]
 ];
 const landing=
 '<section class="section"><p class="eyebrow">'+L("FROM THE FINAL WHISTLE TO YOUR FEED","A ZÁRÓSÍPTÓL A KÖZÖSSÉGI OLDALIG")+'</p><h2 class="section-title">'+L("Three steps. Every match.","Három lépés. Minden mérkőzésen.")+'</h2><div class="cards">'+
 [[L("Add the match","Add meg a mérkőzést"),L("Paste your notes or fill in the teams, score and highlights. Import several matches from a CSV file.","Illeszd be a jegyzeteidet, vagy add meg a csapatokat, az eredményt és a fontos pillanatokat. CSV-ből több mérkőzést is betölthetsz.")],
 [L("Add your club identity","Add hozzá a klub arculatát"),L("Choose a sport-specific design, upload crests and colours, and credit your sponsor.","Válassz sportághoz illő megjelenést, töltsd fel a címereket, állítsd be a színeket, és tüntesd fel a támogatót.")],
 [L("Publish anywhere","Tedd közzé bárhol"),L("Download MP4, WebM, PNG or animated SVG for feeds, stories and websites.","Tölts le MP4-, WebM-, PNG- vagy animált SVG-fájlt hírfolyamhoz, történetekhez és weboldalakhoz.")]].map((c,i)=>'<article><span class="num">0'+(i+1)+'</span><h3>'+c[0]+'</h3><p>'+c[1]+'</p></article>').join("")+
 '</div></section>'+
 '<section class="section"><h2 class="section-title">'+L("Made for your whole sports calendar","A teljes sportnaptáradhoz")+'</h2><div class="cards three">'+
 (lang==="hu"?seoHu:seoEn).map(s=>'<a class="template-card" href="/'+s.path+'/"><span>'+esc(WORDS[lang].sports[s.sport])+'</span><h3>'+esc(s.short)+'</h3><p>'+esc(s.description)+'</p><b>'+L("Explore template →","Sablon megtekintése →")+'</b></a>').join("")+
 '</div></section>'+
 '<section class="section" id="indoor-sports"><h2 class="section-title">'+L("Basketball, volleyball and futsal videos","Kosárlabda-, röplabda- és futsalvideók")+'</h2><div class="cards three">'+
 SPORT_PAGES.map(s=>'<a class="template-card" href="/'+s.paths[lang]+'/"><span>'+esc(WORDS[lang].sports[s.sport])+'</span><h3>'+esc(s[lang].short)+'</h3><p>'+esc(s[lang].description)+'</p><b>'+L("Explore template →","Sablon megtekintése →")+'</b></a>').join("")+
 '</div></section>'+
 '<section class="section cta"><div><p class="eyebrow">MATCHREEL PRO · '+L("COMING SOON","HAMAROSAN")+'</p><h2 class="section-title">'+L("One club. Many teams.","Egy klub. Több csapat.")+'</h2><p>'+L("Planned club kits and batch rendering for leagues and multi-team clubs.","Tervezett klubcsomagok és kötegelt renderelés ligáknak és többcsapatos egyesületeknek.")+'</p></div><a class="btn primary" href="'+pricing(lang)+'">'+L("View pricing","Árak megtekintése")+'</a></section>'+
 '<section class="section"><h2 class="section-title">'+L("Frequently asked questions","Gyakori kérdések")+'</h2><div class="faq">'+faqs.map(([q,a])=>'<details><summary>'+q+'</summary><p>'+a+'</p></details>').join("")+'</div></section>';
 const path=lang==="hu"?"hu/":"";
 layout({lang,path,studio:true,alternates:["","hu/"],
 title:L("MatchReel — Match Result, Matchday & Lineup Video Maker","MatchReel — Mérkőzéderedmény-, mérkőzésnap- és kezdőcsapatvideók").replace("Mérkőzéderedmény","Mérkőzéseredmény"),
 description:L("Create animated sports match videos in your browser. Results, fixtures and lineups for 8 sports. Export MP4, WebM, PNG and animated SVG. No upload, no account.","Készíts animált sportvideót a böngésződben: eredmények, mérkőzésnapok és kezdőcsapatok 8 sportághoz. MP4, WebM, PNG és animált SVG export feltöltés és regisztráció nélkül."),
 body:studio(lang)+landing,
 jsonld:{"@context":"https://schema.org","@type":"WebApplication","name":"MatchReel","url":SITE+"/"+path,"applicationCategory":"MultimediaApplication","operatingSystem":"Any","inLanguage":lang,"offers":{"@type":"Offer","price":"0","priceCurrency":"USD"}}});

 const plans=[
 ["Free","0",L("Available now","Elérhető most"),[L("Results, fixtures and lineups","Eredmények, mérkőzésnapok és kezdőcsapatok"),L("MP4, WebM, PNG and animated SVG","MP4, WebM, PNG és animált SVG"),L("Optional MatchReel watermark, every current feature is free in the preview","Opcionális MatchReel vízjel, az előzetesben minden meglévő funkció ingyenes")],null],
 ["Pro","6",L("Coming soon","Hamarosan"),[L("Saved club kits and multiple teams — try them now in the free preview","Mentett klubcsomagok és több csapat — az ingyenes előzetesben már kipróbálható"),L("Music and sound effects — try them now in the free preview","Zene és hanghatások — az ingyenes előzetesben már kipróbálható"),L("Export all formats at once","Minden formátum egyidejű exportálása")],"pro"],
 [L("Club","Klub"),"19",L("Coming soon","Hamarosan"),[L("Batch rendering for entire rounds — try it now in the free preview","Egy teljes forduló kötegelt renderelése — az ingyenes előzetesben már kipróbálható"),L("Shared templates for several coaches","Közös sablonok több edzőnek"),L("League and tournament options","Liga- és tornalehetőségek")],"club"]
 ];
const compareRows=[
 [L("Price","Ár"),L("Free","Ingyenes"),L("$6 / month (planned)","6 $ / hó (tervezett)"),L("$19 / month (planned)","19 $ / hó (tervezett)")],
 [L("Results, match days and lineups","Eredmények, mérkőzésnapok és kezdőcsapatok"),"✓","✓","✓"],
 [L("MP4, WebM, PNG and animated SVG","MP4, WebM, PNG és animált SVG"),"✓","✓","✓"],
 [L("MatchReel watermark","MatchReel vízjel"),L("Optional in the free preview","Az ingyenes előzetesben opcionális"),L("Optional in the free preview","Az ingyenes előzetesben opcionális"),L("Optional in the free preview","Az ingyenes előzetesben opcionális")],
 [L("Saved club kits and multiple teams","Mentett klubcsomagok és több csapat"),L("Free in the preview","Az előzetesben ingyenes"),L("Planned; try now","Tervezett; már kipróbálható"),L("Planned; try now","Tervezett; már kipróbálható")],
 [L("Music and sound effects","Zene és hanghatások"),L("Free in the preview","Az előzetesben ingyenes"),L("Planned; try now","Tervezett; már kipróbálható"),L("Planned; try now","Tervezett; már kipróbálható")],
 [L("Export all formats at once","Minden formátum egyidejű exportálása"),"—",L("Planned","Tervezett"),L("Planned","Tervezett")],
 [L("Batch rendering for entire rounds","Teljes fordulók kötegelt renderelése"),"—","—",L("Planned; try now","Tervezett; már kipróbálható")],
 [L("Shared templates for several coaches","Közös sablonok több edzőnek"),"—","—",L("Planned","Tervezett")]
];
 const compare='<section class="section compare-section"><div class="compare-wrap"><table class="compare" id="plan-compare"><caption>'+L("Compare the plans","Csomagok összehasonlítása")+'</caption><thead><tr><th scope="col">'+L("Feature","Funkció")+'</th><th scope="col">'+L("Free","Ingyenes")+'</th><th scope="col">Pro</th><th scope="col">'+L("Club","Klub")+'</th></tr></thead><tbody>'+compareRows.map(r=>'<tr><th scope="row">'+esc(r[0])+'</th><td>'+esc(r[1])+'</td><td>'+esc(r[2])+'</td><td>'+esc(r[3])+'</td></tr>').join("")+'</tbody></table></div><p class="hint" id="pricing-clubs"><a href="'+home(lang)+'#club-kits">'+L("Try saving club kits in the studio","Próbáld ki a klubcsomagok mentését a stúdióban")+' →</a></p><p class="hint" id="pricing-batch"><a href="'+home(lang)+'#batch-export">'+L("Try batch rendering in the studio →","Próbáld ki a kötegelt renderelést a stúdióban →")+'</a></p><p class="hint" id="pricing-audio"><a href="'+home(lang)+'#audio-settings">'+L("Try music and sound effects in the studio →","Próbáld ki a zenét és a hanghatásokat a stúdióban →")+'</a></p><p class="hint">'+L("Planned features are not available yet. Nothing is locked in the free preview, and no payment is connected.","A tervezett funkciók még nem érhetők el. Az ingyenes előzetesben semmi nincs zárolva, és fizetés nincs bekötve.")+'</p></section>';
 const priceBody='<section class="page-head"><p class="eyebrow">'+L("PRICING","ÁRAK")+'</p><h1>'+L("Start with the next match.","Kezdd a következő mérkőzéssel.")+'</h1><p class="lead">'+L("The preview is completely free. Paid prices below are planned monthly prices in USD; Pro and Club are not yet available for purchase.","Az előzetes verzió teljesen ingyenes. Az alábbi fizetős árak tervezett havi árak USD-ban; a Pro és a Klub csomag még nem vásárolható meg.")+'</p></section>'+
 '<section class="cards plans">'+plans.map(([name,price,status,features,key])=>'<article class="'+(key==="pro"?"featured":"")+'"><p class="eyebrow">'+status+'</p><h2>'+name+'</h2><div class="price">$'+price+'<small> / '+L("month","hó")+'</small></div><ul>'+features.map(f=>'<li>'+f+'</li>').join("")+'</ul>'+(key?'<a class="btn '+(key==="pro"?"primary":"")+'" data-plan="'+key+'" href="#interest">'+L("I'm interested","Érdekel")+'</a>':'<a class="btn" href="'+home(lang)+'#studio">'+L("Open studio","Stúdió megnyitása")+'</a>')+'</article>').join("")+'</section>'+
 compare+
 '<section id="interest" class="section interest"><h2>'+L("Save your interest","Érdeklődés mentése")+'</h2><p>'+L("This form saves your choice only in this browser. It does not send anything to us or sign you up for emails. No payment or card details are requested.","Ez az űrlap csak ebben a böngészőben menti a választásodat. Semmit nem küld el nekünk, és nem irat fel e-mailekre. Nem kérünk fizetést vagy bankkártyaadatot.")+'</p><form id="interest-form"><label class="field"><span>'+L("Plan","Csomag")+'</span><select id="interest-plan"><option value="pro">Pro — $6</option><option value="club">'+L("Club","Klub")+' — $19</option></select></label><label class="field"><span>'+L("Which feature would you use most? (optional)","Melyik funkciót használnád a legtöbbet? (opcionális)")+'</span><select id="interest-feature"><option value="batch">'+L("Batch rendering","Kötegelt renderelés")+'</option><option value="brand">'+L("Club kits","Klubcsomagok")+'</option><option value="music">'+L("Music","Zene")+'</option></select></label><div class="row wrap"><button class="btn primary" type="submit">'+L("Save locally","Mentés helyben")+'</button><button class="btn ghost" type="button" id="interest-clear">'+L("Clear saved interest","Mentett érdeklődés törlése")+'</button></div><p id="interest-status" role="status" aria-live="polite"></p></form></section><script type="module" src="/assets/pricing.js"><\/script>';
 layout({lang,path:lang==="hu"?"hu/pricing/":"pricing/",alternates:["pricing/","hu/pricing/"],title:L("Pricing","Árak")+" — MatchReel",description:L("MatchReel free preview and planned Pro and Club subscriptions. No payments are connected.","A MatchReel ingyenes előzetese, valamint tervezett Pro és Klub előfizetése. Fizetés nincs bekötve."),body:priceBody});
}

for(const [lang,list,other] of [["en",seoEn,seoHu],["hu",seoHu,seoEn]]){
 list.forEach((s,i)=>{
 const L=(en,hu)=>lang==="hu"?hu:en;
 const href=home(lang)+"?sport="+s.sport+"&mode="+s.mode+"#studio";
 const pair=lang==="hu"?[other[i].path+"/",s.path+"/"]:[s.path+"/",other[i].path+"/"];
 const faq=landingFaqContent(s,lang,SITE);
 layout({lang,path:s.path+"/",alternates:pair,title:s.title+" — MatchReel",description:s.description,
 jsonld:faq.jsonld,
 body:'<section class="page-head seo"><p class="eyebrow">MATCHREEL · '+esc(WORDS[lang].sports[s.sport])+'</p><h1>'+esc(s.title)+'</h1><p class="lead">'+esc(s.description)+'</p><a id="template-cta" class="btn primary" href="'+href+'">'+L("Try this template","Sablon kipróbálása")+' →</a></section><section class="cards">'+s.points.map((p,j)=>'<article><span class="num">0'+(j+1)+'</span><p>'+esc(p)+'</p></article>').join("")+'</section>'+faq.html});
 });
}
for(const page of SPORT_PAGES)for(const lang of ["en","hu"]){
 writeFileSync(join(dist,previewPath(page,lang)),sportPreview(page,lang));
 layout(sportPage(page,lang,SITE));
}
writeFileSync(join(dist,"robots.txt"),"User-agent: *\nAllow: /\n\nSitemap: "+SITE+"/sitemap.xml\n");
writeFileSync(join(dist,"sitemap.xml"),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+pages.map(p=>"<url><loc>"+SITE+"/"+p+"</loc></url>").join("\n")+"\n</urlset>\n");
writeFileSync(join(dist,"llms.txt"),"# MatchReel\n\n> Browser-based sports club video maker for match results, fixtures and lineups. Renders MP4, WebM, PNG and animated SVG locally, with optional built-in music and sound effects.\n\n"+pages.map(p=>"- "+SITE+"/"+p).join("\n")+"\n");
console.log("MatchReel felépítve: dist/ ("+pages.length+" oldal)");
