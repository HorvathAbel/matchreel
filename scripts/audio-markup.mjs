export function audioMarkup(lang, field, select, home, pricing) {
 const L=(en,hu)=>lang==="hu"?hu:en;
 return '<section id="audio-settings" class="audio-settings" aria-labelledby="audio-title"><h3 id="audio-title">'+L("Music and sound effects","Zene és hanghatások")+'</h3>'+
 '<div class="grid2">'+
 select("audio-mode",L("Soundtrack","Hangsáv"),[["none",L("No sound","Hang nélkül")],["arena",L("Arena beat","Aréna ritmus")],["anthem",L("Stadium anthem","Stadioni himnusz")],["calm",L("Calm","Nyugodt")],["effects",L("Sound effects only","Csak hanghatások")]])+
 '<label class="field"><span>'+L("Volume","Hangerő")+' <output id="audio-volume-value" for="audio-volume">70%</output></span><input id="audio-volume" type="range" min="0" max="100" step="1" value="70"></label></div>'+
 '<label class="check"><input id="audio-effects" type="checkbox" checked>'+L("Add sound effects for each scene","Hanghatások hozzáadása a jelenetekhez")+'</label>'+
 '<p class="hint" id="audio-note">'+L("Original music generated on your device. Sound effects follow the opening, score reveal, highlights, lineup and ending. Applies to MP4, WebM and video ZIP exports; PNG and SVG files have no sound.","Az eszközödön létrehozott saját zene. A hanghatások a nyitányt, az eredmény felfedését, a mérkőzés pillanatait, a kezdőcsapatot és a zárást követik. MP4-, WebM- és videós ZIP-exportra érvényes; a PNG- és SVG-fájlok hang nélküliek.")+'</p>'+
 '<button type="button" id="audio-preview" class="btn small" aria-pressed="false" disabled>'+L("Listen from the beginning","Meghallgatás az elejétől")+'</button><p id="audio-status" class="hint" role="status" aria-live="polite"></p>'+
 '<p class="hint">'+L("Part of the planned MatchReel Pro ($6/month), free to try during the preview.","A tervezett MatchReel Pro (6 $/hó) része, az előzetesben ingyenesen kipróbálható.")+' <a href="'+pricing(lang)+'#interest">'+L("See Pro and Club plans →","Pro és Klub csomagok →")+'</a></p></section>';
}
