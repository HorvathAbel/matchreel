# MatchReel

Böngészőben futó mérkőzésvideó-készítő sportegyesületeknek, edzőknek és játékosoknak. Végeredményekből, mérkőzésnapokból és kezdőcsapatokból készít klubszínű animált videót. Nincs feltöltés, nincs regisztráció, nincs fizetős API.

Élő oldal: https://matchreel-studio.vercel.app/

## Funkciók

- Nyolc sportág külön pályarajzzal: labdarúgás, tenisz, padel, futsal, kosárlabda, röplabda, asztalitenisz és pickleball.
- Három videótípus: végeredmény legfeljebb nyolc eseménnyel, mérkőzésnap és kezdőcsapat.
- Magyar és angol mérkőzésleírás helyi, szabályalapú feldolgozása. Ez nem online AI-szolgáltatás; külső AI-asszisztenshez másolható prompt is van.
- Legfeljebb 50 mérkőzés betöltése CSV-ből és kiválasztása egyenkénti rendereléshez, vagy a kijelölt mérkőzések kötegelt renderelése egyetlen ZIP-fájlba (MP4, WebM, PNG vagy animált SVG, opcionális posztszövegekkel). Az előzetesben ingyenesen kipróbálható, a tervezett Klub csomag része.
- Klublogók, háttérfotó, csapatszínek, támogató, négy stílus és négy képarány.
- Legfeljebb 20 mentett klubcsomag a böngészőben: csapatnév, szín, logó, támogató, stílus és kezdőcsapat. Hazai vagy vendégcsapatként alkalmazható, importáláskor automatikusan felismerhető, és JSON-fájlba menthető.
- Angol és magyar kezelőfelület és videófeliratok.
- Export: MP4 (WebCodecs H.264), WebM, PNG, animált SVG, posztszöveg és projekt JSON.
- Választható beépített zene és jelenethez illő hanghatások MP4- és WebM-videókhoz, kötegelt exportban is. Három helyben generált zene, csak hanghatások mód, állítható hangerő és szinkronizált hangos előnézet. Alapértelmezés szerint a videók hang nélküliek. A tervezett Pro csomag része, az előzetesben ingyenes.
- Árazási oldal tervezett Pro és Klub csomagokkal. Fizetés nincs bekötve; az érdeklődés csak a böngészőben mentődik.
- A beépített minták kitalált adatok.

## Parancsok

- `npm run build` — statikus oldal építése a `dist/` mappába.
- `npm test` — egységtesztek, HTTP-tesztek és headless Chrome UI-tesztek (Google Chrome, ffprobe és ffmpeg szükséges).
- `npm run serve` — helyi kiszolgálás: http://127.0.0.1:4231.
- Élő oldal tesztje: `TEST_BASE_URL=https://matchreel-studio.vercel.app npm test`.

Az MP4-muxer a HomeReel projekt függőség nélküli muxerének másolata.
