export function batchMarkup(lang, field, select, pricing, esc) {
 const L=(en,hu)=>lang==="hu"?hu:en;
 return '<section id="batch-export" class="batch-export" aria-labelledby="batch-title" hidden>'+
 '<h3 id="batch-title">'+L("Download the whole round as a ZIP","A teljes forduló letöltése ZIP-ben")+'</h3>'+
 '<p class="hint">'+L("Creates a separate file from the CSV data for each selected match, using the current studio style and automatically matching saved club kits. Manual edits to individual scores or match details are not included; update and reimport the CSV to change them.","A CSV-adatokból minden kijelölt mérkőzéshez külön fájl készül, a stúdió jelenlegi stílusával és az automatikusan felismert mentett klubcsomagokkal. Az eredmények és mérkőzésadatok kézi módosítása nem kerül bele; ezek megváltoztatásához írd át, majd importáld újra a CSV-t.")+'</p>'+
 '<fieldset id="batch-controls"><legend class="sr">'+L("Batch export settings","Kötegelt exportálás beállításai")+'</legend>'+
 '<div class="row wrap batch-selection"><span id="batch-count" class="hint" aria-live="polite"></span><button type="button" id="batch-all" class="btn small ghost">'+L("Select all","Mind kijelölése")+'</button><button type="button" id="batch-none" class="btn small ghost">'+L("Select none","Kijelölés törlése")+'</button></div>'+
 '<ul id="batch-list" class="batch-list"></ul>'+
 '<div class="grid2">'+
 select("batch-format",L("File format","Fájlformátum"),[["mp4","MP4"],["webm","WebM"],["png",L("PNG images","PNG-képek")],["svg",L("Animated SVG","Animált SVG")]])+
 select("batch-mode",L("Video type","Videótípus"),[["auto",L("Based on CSV","CSV alapján")],["fixture",L("All as match day","Mind mérkőzésnap")],["lineup",L("Starting lineups","Kezdőcsapatok")]])+
 '</div>'+
 '<label class="check"><input type="checkbox" id="batch-consistent" checked>'+L("Use the current aspect ratio and duration for every match","Minden mérkőzésnél a jelenlegi képarány és hossz használata")+'</label>'+
 '<label class="check"><input type="checkbox" id="batch-captions" checked>'+L("Include post captions as a text file","Posztszövegek hozzáadása szövegfájlként")+'</label>'+
 '<p class="hint">'+L("The resolution is the one selected under Download your video. Uncheck the current aspect ratio option to use saved club kits' formats. WebM is recorded in real time. Videos use the current studio music and sound settings.","A felbontás a „Videó letöltése” résznél kiválasztott érték. Ha kikapcsolod a jelenlegi képarány használatát, a mentett klubcsomagok formátumai érvényesek. A WebM valós időben készül. A videók a stúdió jelenlegi zenei és hangbeállításait használják.")+'</p>'+
 '<button type="button" id="batch-start" class="btn primary" disabled>'+L("Download ZIP","ZIP letöltése")+'</button>'+
 '</fieldset>'+
 '<div id="batch-active" hidden><progress id="batch-progress" max="1" value="0" aria-label="'+L("Batch export progress","Kötegelt exportálás állapota")+'"></progress><button type="button" id="batch-cancel" class="btn small">'+L("Cancel batch export","Kötegelt exportálás megszakítása")+'</button></div>'+
 '<p id="batch-status" class="hint" role="status" aria-live="polite"></p>'+
 '<p class="hint">'+L("Part of the planned MatchReel Club ($19/month), free to try during the preview.","A tervezett MatchReel Klub (19 $/hó) része, az előzetesben ingyenesen kipróbálható.")+' <a href="'+pricing(lang)+'#interest">'+L("See Pro and Club plans →","Pro és Klub csomagok →")+'</a></p></section>';
}
