# MatchReel — iterációk

## MVP · 8. nap · 2026-12-31 (csütörtök)

- Böngészős mérkőzésvideó-készítő: végeredmény, mérkőzésnap és kezdőcsapat, nyolc sportághoz; MP4, WebM, PNG, animált SVG, posztszöveg és projekt JSON export.
- Angol és magyar főoldal, angol és magyar árazási oldal, valamint hat SEO landing oldal.
- Javítva a fejlesztés során: a többjegyű eredmények és a csapatcímerek átfedése, valamint a hosszú csapatnevek tördelése.
- Tesztek: `npm run build && npm test` — **45/45 sikeres** (12 egységteszt + 15 build/HTTP + 18 headless Chrome UI).
- Deploy: GitHub `HorvathAbel/matchreel` publikus repó, `main` (user-github-xai connector). Vercel Hobby, projekt `matchreel-studio`, production deployment `dpl_9UsrukXpxenZ5Yppq7Md1ydQJYos`: https://matchreel-studio.vercel.app/ . Az élő oldal HTTP 200-at adott; élesben **33/33 sikeres** teszt (15 HTTP + 18 headless Chrome UI).

## 1. iteráció · 2026-12-31 (csütörtök) · Monetizációs funnel: vízjel és csomag-összehasonlítás

- Kiinduló állapot: az MVP él, a build és a tesztek zöldek (45/45). A vízjel jelölőnégyzete szabadon kikapcsolható volt, de semmi nem magyarázta, mi ingyenes és mit adnak a tervezett csomagok; az export utáni Pro-ajánlat ráadásul a kötegelt renderelést a Pro csomaghoz sorolta, pedig az a Klub csomag tervezett funkciója.
- Változás a stúdióban: a vízjel-kapcsoló alatt rövid magyarázat jelent meg (az ingyenes előzetesben a vízjel opcionális; a tervezett Pro 6 $/hó mentett klubcsomagokat, zenét és minden formátum egyidejű exportját adja). Ha a felhasználó kikapcsolja a vízjelet, megjelenik egy ajánlódoboz a tervezett Pro (6 $/hó) és Klub (19 $/hó) csomagokkal, amely az árazási oldal érdeklődési űrlapjához vezet (`/pricing/#interest`, magyarul `/hu/pricing/#interest`). A vízjel továbbra is szabadon kikapcsolható, semmi nem lett zárolva.
- Változás az árazási oldalon (angol és magyar): új „Csomagok összehasonlítása” táblázat az Ingyenes, a Pro (6 $/hó, tervezett) és a Klub (19 $/hó, tervezett) csomagról, a vízjel sorával együtt. Az ingyenes csomag kártyája kimondja, hogy a vízjel opcionális. Fizetés továbbra sincs bekötve.
- Javítva az export utáni ajánlat szövege: a kötegelt renderelés a Klub csomaghoz került.
- Tesztek: 2 új HTTP-teszt és 2 új headless Chrome UI-teszt. `npm run build && npm test` — **49/49 sikeres**.
- Következő lépések: mentett klubcsomagok helyi tárolása (a Pro fő ígérete); a CSV-ből importált forduló kötegelt renderelése ZIP-be (Klub); további sportági SEO landing oldalak (kosárlabda, röplabda, futsal) GYIK-kal és strukturált adatokkal; valódi várólista csak Ábel jóváhagyásával.

## 2. iteráció · 2026-12-31 (csütörtök) · Mentett klubcsomagok

- Kiinduló állapot: az élő oldal HTTP 200-at adott; a helyi build és a tesztek sikeresek (49/49). A böngésző csak az aktuális projektet őrizte meg, így több csapat arculata között nem lehetett gyorsan váltani.
- Változás: a Pro csomag fő ígéreteként elkészültek a mentett klubcsomagok az angol és magyar stúdióban. Legfeljebb 20 csapat menthető helyben a böngészőben: csapatnév, szín, logó, háttérfotó, támogató, közösségi név, sportág, stílus, formátum és a hazai csapat játékosai. A funkció az előzetesben ingyenes, nem küld adatot és nem igényel fizetést.
- A csomag hazai vagy vendégcsapatként is alkalmazható, miközben az aktuális mérkőzés eredménye és időpontja megmarad; az alkalmazás visszavonható. A csomagok frissíthetők, törölhetők, JSON-fájlba menthetők és visszatölthetők.
- Mérkőzésadatok és CSV importálásakor a program a csapatnév alapján automatikusan alkalmazza a mentett arculatot; ez kikapcsolható, és az importban kifejezetten megadott sportág megmarad. Tele tárhely, hibás fájl vagy sérült tárolt adat esetén hibaüzenet jelenik meg, és a meglévő adatok nem íródnak felül észrevétlenül.
- Az angol és magyar árazási oldal jelzi, hogy a klubcsomagok az ingyenes előzetesben már kipróbálhatók, és közvetlenül a stúdió megfelelő részére hivatkozik. Fizetés továbbra sincs bekötve.
- Tesztek: 6 új egységteszt, 1 új HTTP-teszt és 3 új headless Chrome UI-teszt. `npm run build && npm test` — **59/59 sikeres** (18 egységteszt + 18 build/HTTP + 23 headless Chrome UI). Asztali és mobil képernyőkép ellenőrizve.
- Következő lépések: a CSV-ből importált forduló kötegelt renderelése ZIP-be (Klub); további sportági SEO landing oldalak (kosárlabda, röplabda, futsal) GYIK-kal és strukturált adatokkal; beépített zene és hanghatások; valódi várólista csak Ábel jóváhagyásával.

## 3. iteráció · 2027-01-01 (péntek) · Teljes forduló kötegelt renderelése ZIP-be

- Kiinduló állapot: az élő oldal HTTP 200-at adott. A CSV-ből betöltött mérkőzéseket csak egyenként lehetett exportálni.
- Változás: a tervezett Klub csomag kötegelt renderelése elkészült az angol és magyar stúdióban. CSV importálása után legfeljebb 50 mérkőzésből kijelölhetők a kívántak, és egyetlen ZIP-fájlba tölthetők.
- Exportformátumok: MP4, WebM, PNG vagy animált SVG. Az eredményt tartalmazó sorokból eredményvideó, a többi sorból mérkőzésnap-videó készül; minden mérkőzés megadható mérkőzésnapként vagy kezdőcsapatként is. Az automatikusan felismert mentett klubcsomagok mérkőzésenként érvényesülnek. Választható közös képarány és hossz, illetve a klubcsomagok saját formátuma. A ZIP opcionálisan tartalmazza a posztszövegeket.
- Folyamatjelzés és megszakítás mindkét nézetben elérhető. Megszakításkor vagy hiba esetén nem töltődik le részleges ZIP; a hibaüzenet megnevezi az érintett mérkőzést. A ZIP mérete legfeljebb 250 MB. Minden feldolgozás a böngészőben történik.
- Az angol és magyar árazási oldal jelzi, hogy a funkció az ingyenes előzetesben kipróbálható, és a stúdióra hivatkozik. Fizetés továbbra sincs bekötve.
- Tesztek: 4 új egységteszt, 1 új HTTP-teszt és 3 új headless Chrome UI-teszt. `npm run build && npm test` — **67/67 sikeres** (22 egységteszt + 19 build/HTTP + 26 headless Chrome UI). Asztali és mobil képernyőkép ellenőrizve.
- Feltöltés és deploy: helyi commit `ad3ea0c`, GitHub connectorral (user-github-xai) a `main` ágra feltöltve: `36e09284506489a46ba5d7ddda9e8bd311afeee4`. Vercel Hobby, automatikus production deployment `dpl_NeccjhHnePsT87EdkJ1k9mAd3ELv`, READY: https://matchreel-studio.vercel.app/ . Az élő build mind a 24 fájlja HTTP 200-at adott és bájtra egyezett a helyi builddel; élő tesztek: **67/67 sikeres**.
- Következő lépések: további sportági SEO landing oldalak (kosárlabda, röplabda, futsal) GYIK-kal és strukturált adatokkal; beépített zene és hanghatások; játékosfotós jelenetek; valódi várólista csak Ábel jóváhagyásával.
