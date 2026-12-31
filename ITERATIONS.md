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
