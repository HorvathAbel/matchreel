# MatchReel — iterációk

## MVP · 8. nap · 2026-12-31 (csütörtök)

- Böngészős mérkőzésvideó-készítő: végeredmény, mérkőzésnap és kezdőcsapat, nyolc sportághoz; MP4, WebM, PNG, animált SVG, posztszöveg és projekt JSON export.
- Angol és magyar főoldal, angol és magyar árazási oldal, valamint hat SEO landing oldal.
- Javítva a fejlesztés során: a többjegyű eredmények és a csapatcímerek átfedése, valamint a hosszú csapatnevek tördelése.
- Tesztek: `npm run build && npm test` — **45/45 sikeres** (12 egységteszt + 15 build/HTTP + 18 headless Chrome UI).
- Deploy: GitHub \`HorvathAbel/matchreel\` publikus repó, \`main\` (user-github-xai connector). Vercel Hobby, projekt \`matchreel-studio\`, production deployment \`dpl_9UsrukXpxenZ5Yppq7Md1ydQJYos\`: https://matchreel-studio.vercel.app/ . Az élő oldal HTTP 200-at adott; élesben **33/33 sikeres** teszt (15 HTTP + 18 headless Chrome UI).
