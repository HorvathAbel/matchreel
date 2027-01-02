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

## 4. iteráció · 2027-01-01 (péntek) · Kétnyelvű sportági SEO landing oldalak

- Kiinduló állapot: az élő oldal HTTP 200-at adott; a helyi `npm run build && npm test` sikeres volt (67/67). A hat meglévő SEO landing oldal közül egyik sem foglalkozott önállóan a kosárlabdával, a röplabdával vagy a futsallal.
- Változás: hat új keresőoptimalizált oldal készült angolul és magyarul: `/basketball-match-video/`, `/kosarlabda-merkozesvideo/`, `/volleyball-match-video/`, `/roplabda-merkozesvideo/`, `/futsal-match-video/`, `/futsal-merkozesvideo/`. Minden oldal sportágspecifikus leírást, a stúdióban használt mintából generált SVG-előnézetet, útmutatót és a helyi importáló által felismert példát tartalmaz.
- Minden új oldalon öt kérdésből álló GYIK található, a látható szöveggel egyező FAQPage strukturált adatokkal, valamint BreadcrumbList adatokkal. Az oldalaknak egyedi címük, leírásuk, kanonikus URL-jük és kölcsönös angol–magyar hreflang hivatkozásuk van.
- A látogatók közvetlenül megnyithatják a megfelelő sportág eredmény-, mérkőzésnap- vagy kezdőcsapat-sablonját a stúdióban, illetve eljuthatnak az azonos nyelvű árazási oldalra és a kötegelt exporthoz. Az angol és magyar főoldal külön kártyákkal, minden oldal lábléce pedig hivatkozással vezeti a látogatókat az új oldalakra.
- A sitemap.xml és az llms.txt is bővült: az oldalak száma 10-ről 16-ra nőtt. Fizetés továbbra sincs bekötve.
- Tesztek: 6 új egységteszt, 14 új HTTP-teszt és 3 új headless Chrome UI-teszt. `npm run build && npm test` — **90/90 sikeres** (28 egységteszt + 33 build/HTTP + 29 headless Chrome UI). A mobil ellenőrzés 320 és 390 képpontos szélességen is lefutott; asztali és mobil képernyőkép ellenőrizve.
- Feltöltés és deploy: helyi commit `77f9258`, GitHub connectorral (user-github-xai) a `main` ágra feltöltve: `6afb2c7e5ab6fe8c7ac9e7647985dad9d75ad94a`. Vercel Hobby, automatikus production deployment `dpl_FXREJD1PqekTTYfuVbj23yH87dQi`, READY: https://matchreel-studio.vercel.app/ . Az élő build mind a 36 fájlja HTTP 200-at adott és bájtra egyezett a helyi builddel; élő tesztek: **90/90 sikeres**.
- Következő lépések: beépített zene és hanghatások; játékosfotós jelenetek; GYIK és strukturált adatok a korábbi hat SEO oldalra; valódi várólista csak Ábel jóváhagyásával.

## 5. iteráció · 2027-01-02 (szombat) · Beépített zene és jelenethez illő hanghatások

- Kiinduló állapot: az élő oldal HTTP 200-at adott; a helyi `npm run build && npm test` sikeres volt (90/90). A videók addig csak hang nélkül voltak exportálhatók.
- Változás: az angol és magyar stúdióban három, a böngészőben generált eredeti zene választható (Aréna ritmus, Stadioni himnusz, Nyugodt), vagy csak hanghatások. A hangerő állítható, a hanghatások kikapcsolhatók. A hang eleje felúszik, a vége elhalkul.
- A hanghatások a nyitányt, az eredmény felfedését, a mérkőzés pillanatait, a kezdőcsapat játékosait és a zárást követik. Labdarúgásnál és futsalnál a nyitányban sípszó hallható.
- A hangos előnézet szinkronban fut a videóval. A beállítások a projektben mentődnek; a régi projektek hang nélküliek maradnak, és az alapértelmezett export továbbra is hang nélküli.
- MP4-export AAC-hanggal, ennek hiányában Opus-hanggal; WebM-export Opus-hanggal. A kötegelt ZIP-export videói is átveszik a hangbeállításokat. Ha a böngésző nem tud hangot kódolni, a program hibaüzenetet ad, nem tölt le észrevétlenül néma videót.
- Az angol és magyar árazási oldal jelzi, hogy a tervezett Pro része az ingyenes előzetesben kipróbálható, és közvetlenül a stúdió hangbeállításaira hivatkozik. Fizetés továbbra sincs bekötve.
- Tesztek: 5 új egységteszt, 2 új HTTP-teszt és 5 új headless Chrome UI-teszt. `npm run build && npm test` — **102/102 sikeres** (33 egységteszt + 35 build/HTTP + 34 headless Chrome UI). A tesztek az exportált fájlok dekódolt hangját is ellenőrzik. Asztali és mobil képernyőkép, valamint a mobil elrendezés 320 és 390 képpontos szélességen ellenőrizve.
- Feltöltés és deploy: helyi commit `bab1bfd`, GitHub connectorral (user-github-xai) a `main` ágra feltöltve: `2f9f769f0c04436862fc02fdae26f3d9a5c62538`. Vercel Hobby, automatikus production deployment `dpl_FL8gs3voP39Ws9Wd6kaV1ZVmbHPS`, READY: https://matchreel-studio.vercel.app/ . Az élő build mind a 37 fájlja HTTP 200-at adott és bájtra egyezett a helyi builddel; élő tesztek: **102/102 sikeres**.
- Következő lépések: játékosfotós jelenetek és tornaszintű táblázatos zárójelenet; GYIK és strukturált adatok a korábbi hat SEO oldalra; export ellenőrzése Safariban és Firefoxban; valódi várólista csak Ábel jóváhagyásával.

## 6. iteráció · 2027-01-02 (szombat) · GYIK a korábbi hat SEO landing oldalon

- Kiinduló állapot: tiszta git munkakönyvtár, az élő oldal HTTP 200-at adott; a helyi `npm run build && npm test` sikeres volt (102/102). A hat eredeti angol és magyar SEO landing oldalon még nem volt GYIK.
- Változás: a `/football-match-result-video/`, `/tennis-padel-match-video/`, `/matchday-lineup-video/`, `/merkozesvideo-keszites/`, `/tenisz-padel-merkozesvideo/` és `/kezdocsapat-merkozesnap-video/` oldalak öt-öt kérdésből álló GYIK-ot kaptak, összesen 30 kérdést. A téma szerinti kérdéseken felül a klub arculatáról, az exportformátumokról, a zenéről és az ingyenes használatról adnak tájékoztatást.
- Minden oldalon megtalálható a látható szöveggel egyező FAQPage strukturált adat, a BreadcrumbList adat és az azonos nyelvű árazási oldalra vezető hivatkozás. Fizetés továbbra sincs bekötve.
- Javítva: a `/kezdocsapat-merkozesnap-video/` oldal hosszú főcíme 320 képpontos szélességen már korábban is 47 képpontnyi vízszintes túlcsordulást okozott. A SEO oldalak főcíme mostantól megtörik, és keskeny képernyőn kisebb betűméretet kap.
- Tesztek: 1 új egységteszt, 6 új HTTP-teszt és 2 új headless Chrome UI-teszt. `npm run build && npm test` — **111/111 sikeres** (34 egységteszt + 41 build/HTTP + 36 headless Chrome UI). A mobil ellenőrzés 320 és 390 képpontos szélességen is lefutott; asztali és mobil képernyőkép ellenőrizve.
- Feltöltés és deploy: helyi commit `72e6d84`, GitHub connectorral (user-github-xai) a `main` ágra feltöltve: `13c08bbfa6ea1c944c89985abc9a851c190c10ed`. Vercel Hobby, automatikus production deployment `dpl_8ooYVFKPuXCxHAv5zNnTPGdKcW1f`, READY: https://matchreel-studio.vercel.app/ . Az élő build mind a 37 fájlja HTTP 200-at adott és bájtra egyezett a helyi builddel; élő tesztek: **111/111 sikeres**.
- Következő lépések: játékosfotós jelenetek és tornaszintű táblázatos zárójelenet; saját hangfájl feltöltése és a hangbeállítások mentése a klubcsomagokba; export ellenőrzése Safariban és Firefoxban; valódi várólista csak Ábel jóváhagyásával.
