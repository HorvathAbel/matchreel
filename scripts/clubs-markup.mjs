export function clubsMarkup(lang, field, select, pricing) {
 const L=(en,hu)=>lang==="hu"?hu:en;
 return '<details id="club-kits" class="club-kits"><summary>'+L("Saved club kits","Mentett klubcsomagok")+' <span id="club-count" class="club-count"></span></summary>'+
 '<p class="hint">'+L("Save up to 20 teams with their colours, logos, sponsors, style and lineups. Free during the preview and stored only in this browser. Download a backup to use your kits on another device.","Ments el legfeljebb 20 csapatot a színeivel, logójával, támogatójával, stílusával és kezdőcsapatával. Az előzetesben ingyenes, és csak ebben a böngészőben tároljuk. Másik eszközön biztonsági mentéssel használhatod.")+'</p>'+
 '<div id="club-library" hidden>'+
 select("club-select",L("Saved kit","Mentett csomag"),[])+
 '<div id="club-preview" class="club-preview"></div>'+
 '<div class="row wrap"><button type="button" id="club-apply-home" class="btn small primary">'+L("Apply as home team","Alkalmazás hazai csapatként")+'</button><button type="button" id="club-apply-away" class="btn small">'+L("Apply as away team","Alkalmazás vendégcsapatként")+'</button><button type="button" id="club-delete" class="btn small ghost">'+L("Delete kit","Csomag törlése")+'</button></div>'+
 '<div id="club-confirm" class="club-confirm" hidden><p id="club-confirm-text" class="hint"></p><div class="row wrap"><button type="button" id="club-delete-yes" class="btn small">'+L("Yes, delete","Igen, törlés")+'</button><button type="button" id="club-delete-no" class="btn small ghost">'+L("Cancel","Mégse")+'</button></div></div>'+
 '<label class="check"><input id="club-auto" type="checkbox" checked>'+L("Automatically use saved kits when importing match notes or CSV","Mentett csomagok automatikus használata mérkőzésadatok és CSV importálásakor")+'</label>'+
 '</div>'+
 '<div class="row wrap"><button type="button" id="club-undo" class="btn small ghost" hidden>'+L("Undo applying club kit","Klubcsomag alkalmazásának visszavonása")+'</button></div>'+
 '<div class="club-save"><div class="grid2">'+
 select("club-side",L("Team to save","Mentendő csapat"),[["home",L("Home team","Hazai csapat")],["away",L("Away team","Vendégcsapat")]])+
 field("club-name",L("Kit name (optional)","Csomag neve (opcionális)"),'maxlength="60" placeholder="'+L("e.g. Under-15s","pl. U15")+'"')+
 '</div><button type="button" id="club-save" class="btn small">'+L("Save current club","Jelenlegi klub mentése")+'</button><p class="hint">'+L("Leave the name empty to use the team name. Saving under an existing name updates that kit. Scores and match dates are never overwritten when you apply a kit.","Ha üresen hagyod a nevet, a csapat nevét használjuk. Meglévő néven mentve frissül a csomag. Az alkalmazás nem írja felül az eredményt és a mérkőzés időpontját.")+'</p></div>'+
 '<div class="row wrap club-backup"><button type="button" id="club-export" class="btn small ghost">'+L("Download kits backup","Csomagok biztonsági mentése")+'</button><label class="btn small ghost file-button">'+L("Import kits backup","Csomagok mentésének importálása")+'<input id="club-import" type="file" accept=".json,application/json" aria-label="'+L("Import kits backup","Csomagok mentésének importálása")+'"></label><button type="button" id="club-reset" class="btn small ghost" hidden>'+L("Remove unreadable saved kits","Olvashatatlan mentett csomagok eltávolítása")+'</button></div>'+
 '<p id="club-status" class="hint club-status" role="status" aria-live="polite"></p>'+
 '<p class="hint">'+L("Part of the planned MatchReel Pro.","A tervezett MatchReel Pro része.")+' <a href="'+pricing(lang)+'#interest">'+L("See Pro and Club plans →","Pro és Klub csomagok →")+'</a></p></details>';
}
