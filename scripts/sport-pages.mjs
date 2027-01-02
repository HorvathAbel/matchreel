// Kétnyelvű sportági SEO landing oldalak.
import { WORDS, sampleProject, validateProject, timeline, esc } from "../src/engine.mjs";
import { toSVG } from "../src/renderer.mjs";

export const SPORT_PAGES = [
  {
    sport: "basketball",
    paths: { en: "basketball-match-video", hu: "kosarlabda-merkozesvideo" },
    en: {
      short: "Basketball videos",
      title: "Basketball Match Video Maker",
      description: "Create animated basketball videos for final scores, upcoming games and starting lineups. Add player points, club colours and sponsors, then download MP4, WebM or PNG.",
      intro: "A basketball social post needs more than the final score. Show how the game unfolded, recognise the players who made the difference and get fans ready for the next tip-off — all in your club colours.",
      result: "Final score and standout performances",
      resultText: "Enter both teams' points. Use the extra details field for the half-time score, and add up to eight highlights such as quarter scores, three-pointers, rebounds or assists.",
      fixture: "Announce the next tip-off",
      fixtureText: "Create a match day video with the competition, date, time and sports hall. Include the same club crest and sponsor so every post looks like part of one series.",
      lineup: "Introduce your starting five",
      lineupText: "List your starting five with shirt numbers and add bench players if you want. A lineup can contain up to twelve players.",
      faq: [
        ["Can I show quarter scores and individual player points?", "Yes. You enter these yourself: use the extra details field for totals such as the half-time score, and the highlights field for individual quarters or player performances. MatchReel does not import statistics automatically."],
        ["Can I show three-digit basketball scores?", "Yes. Each team can have a whole-number score from 0 to 999, including final scores after overtime."]
      ]
    },
    hu: {
      short: "Kosárlabdás videók",
      title: "Kosárlabdás mérkőzésvideó készítése",
      description: "Készíts animált kosárlabdás videót a végeredményről, a következő mérkőzésről vagy a kezdőcsapatról. Add meg a játékosok pontjait, a klubszíneket és a támogatót.",
      intro: "A kosárlabdamérkőzésről nemcsak a végeredményt érdemes megmutatni. Jelenítsd meg, hogyan alakult a találkozó, emeld ki a legjobban teljesítő játékosokat, és hirdesd meg a következő kezdődobást a klubod színeiben.",
      result: "Végeredmény és kiemelkedő teljesítmények",
      resultText: "Írd be mindkét csapat pontszámát. A további részleteknél feltüntetheted a félidei eredményt, a mérkőzés pillanatai közé pedig legfeljebb nyolc eseményt írhatsz: negyedeket, hárompontosokat, lepattanókat vagy gólpasszokat.",
      fixture: "A következő mérkőzés meghirdetése",
      fixtureText: "Készíts mérkőzésnapvideót a bajnoksággal, az időponttal és a sportcsarnok nevével. Ugyanazzal a klublogóval és támogatóval egységes sorozat lesz a posztjaidból.",
      lineup: "Mutasd be a kezdőötöst",
      lineupText: "Sorold fel a kezdőötöst mezszámokkal, és igény szerint add hozzá a cserejátékosokat. Egy összeállítás legfeljebb tizenkét játékost tartalmazhat.",
      faq: [
        ["Megjeleníthetem a negyederedményeket és a játékosok pontjait?", "Igen, ezeket te adod meg. A további részletekhez beírhatod például a félidei eredményt, a mérkőzés pillanatai közé pedig az egyes negyedeket vagy a játékosok teljesítményét. A MatchReel nem tölt be automatikusan statisztikákat."],
        ["Megjeleníthetők háromjegyű kosárlabda-eredmények?", "Igen. Mindkét csapat eredménye 0 és 999 közötti egész szám lehet, így a hosszabbítás utáni végeredmény is megadható."]
      ]
    }
  },
  {
    sport: "volleyball",
    paths: { en: "volleyball-match-video", hu: "roplabda-merkozesvideo" },
    en: {
      short: "Volleyball videos",
      title: "Volleyball Match Video Maker",
      description: "Create animated volleyball videos with sets won and individual set scores. Announce upcoming matches and starting lineups with your club's colours.",
      intro: "Volleyball fans want to know whether a match was won in three straight sets or went to a deciding fifth. Turn your score sheet into a short video that shows both the number of sets won and the score of each set.",
      result: "Sets won and every set score",
      resultText: "Use the main score fields for the number of sets won, for example 3–1. Enter the individual sets, such as 25–20 · 23–25 · 25–22 · 25–18, in the set scores field.",
      fixture: "Invite fans to the first serve",
      fixtureText: "Share the date, time and venue before the match. The same fixture template works for league games, school tournaments and recreational beach volleyball.",
      lineup: "Present your starting six",
      lineupText: "List the starting six, libero and substitutes, up to twelve players in total. Add an optional shirt number or role beside each name.",
      faq: [
        ["What should I enter as the main volleyball score?", "Enter the number of sets each team won, such as 3–2. Put the points from each individual set in the separate set scores field. You enter these values manually; MatchReel does not calculate the winner from the individual sets."],
        ["Can I use it for beach volleyball?", "Yes. Select the volleyball template and write your players' names in the team fields. Enter three-set match results such as 2–1, and list set scores such as 21–18 · 19–21 · 15–12. The design remains the volleyball template."]
      ]
    },
    hu: {
      short: "Röplabdás videók",
      title: "Röplabdás mérkőzésvideó készítése",
      description: "Készíts animált röplabdás videót a nyert szettekkel és az egyes szettek eredményével. Hirdesd meg a következő mérkőzést és a kezdőcsapatot a klubod színeiben.",
      intro: "A röplabdaszurkolókat az is érdekli, hogy a csapat simán, három szettben nyert, vagy csak az ötödik szett döntött. Készíts rövid videót, amely a nyert szetteket és az egyes szettek eredményét is megmutatja.",
      result: "Nyert szettek és részletes eredmények",
      resultText: "A fő eredménynél a megnyert szettek számát add meg, például 3–1. A szettek mezőbe írd be a részletes eredményt, például: 25–20 · 23–25 · 25–22 · 25–18.",
      fixture: "Hívd el a szurkolókat a kezdésre",
      fixtureText: "Még a mérkőzés előtt tedd közzé az időpontot és a helyszínt. Ugyanez a sablon használható bajnoki mérkőzéshez, iskolai tornához és amatőr strandröplabdához.",
      lineup: "Mutasd be a kezdőhatost",
      lineupText: "Sorold fel a kezdőhatost, a liberót és a cseréket, összesen legfeljebb tizenkét játékost. A nevek mellé mezszámot vagy posztot is írhatsz.",
      faq: [
        ["Mit írjak be röplabdánál fő eredményként?", "Add meg, hány szettet nyert az egyes csapat, például 3–2. Az egyes szettek pontszámait a külön szettmezőbe írd. Az értékeket kézzel kell megadnod: a MatchReel nem számolja ki a győztest az egyes szettekből."],
        ["Használható strandröplabdához is?", "Igen. Válaszd a röplabda sablont, és a csapatnevekhez írd be a játékosok nevét. A végeredmény lehet például 2–1, a szettek pedig 21–18 · 19–21 · 15–12. A videó megjelenése a röplabda sabloné marad."]
      ]
    }
  },
  {
    sport: "futsal",
    paths: { en: "futsal-match-video", hu: "futsal-merkozesvideo" },
    en: {
      short: "Futsal videos",
      title: "Futsal Match Video Maker",
      description: "Create animated futsal videos with goals, scorers, match times and starting lineups. Download indoor football clips for social feeds and stories.",
      intro: "From the local amateur league to the youth academy, every futsal team deserves a proper match report. Combine the final score, goal scorers and club identity in a short indoor football video.",
      result: "Goals and scorers in match order",
      resultText: "Enter the final score and up to eight highlights. Give each goal a minute, mark whether it belongs to the home or away team, and name the scorer. Include a penalty save or a key moment if you like.",
      fixture: "Invite your team and supporters",
      fixtureText: "Publish the kick-off time, sports hall and competition before the match. Copy the generated caption when you share the video with your team chat or followers.",
      lineup: "Show your goalkeeper and four outfield players",
      lineupText: "Start with five players and add substitutes for a total of up to twelve. Shirt numbers are optional, and your saved club kit can remember the lineup.",
      faq: [
        ["Does MatchReel edit recordings of my futsal match?", "No. MatchReel creates animated graphics from the match information you enter. It does not cut camera footage. You can add team logos and a background photo to personalise the graphic."],
        ["Can I show a draw or a penalty shoot-out?", "Yes. Enter the main score in the score fields; equal scores are shown as a draw. Penalty details can be added to the extra details or highlights field. Keep in mind that the main headline is based only on the two main scores."]
      ]
    },
    hu: {
      short: "Futsalvideók",
      title: "Futsalmérkőzés-videó készítése",
      description: "Készíts animált futsalvideót gólokkal, gólszerzőkkel, mérkőzésidővel és kezdőcsapattal. Töltsd le teremfoci-videódat a hírfolyamhoz vagy a történetekhez.",
      intro: "Az amatőr ligától az utánpótlásig minden futsalcsapat megérdemel egy igényes mérkőzés-összefoglalót. Foglald egy rövid videóba a végeredményt, a gólszerzőket és a klub arculatát.",
      result: "Gólok és gólszerzők időrendben",
      resultText: "Add meg a végeredményt és legfeljebb nyolc eseményt. Minden gólhoz írd be a percet, jelöld meg a hazai vagy a vendégcsapatot, és nevezd meg a gólszerzőt. Kivédett büntetőt vagy más fontos pillanatot is feltüntethetsz.",
      fixture: "Hívd össze a csapatot és a szurkolókat",
      fixtureText: "A mérkőzés előtt tedd közzé a kezdés időpontját, a sportcsarnokot és a bajnokságot. A megosztáshoz másold ki az elkészült posztszöveget a csapat chatjébe vagy a közösségi oldalra.",
      lineup: "A kapus és a négy mezőnyjátékos",
      lineupText: "Indulj az öt kezdő játékosból, és adj hozzá cseréket, összesen legfeljebb tizenkét játékost. A mezszám opcionális, a kezdőcsapatot pedig elmentheted a klubcsomagba.",
      faq: [
        ["Megvágja a MatchReel a futsalmérkőzésről készült felvételt?", "Nem. A MatchReel a megadott mérkőzésadatokból animált grafikát készít, kamerafelvételt nem vág. A grafikát csapatlogókkal és háttérfotóval teheted személyesebbé."],
        ["Megjeleníthető döntetlen vagy büntetőpárbaj?", "Igen. Az eredmény mezőkben a fő eredményt add meg; azonos pontszámnál döntetlen jelenik meg. A büntetők részleteit a további részletekhez vagy a mérkőzés pillanataihoz írhatod. A fő címsor kizárólag a két fő eredmény alapján készül."]
      ]
    }
  }
];

export function sportContent(page, lang) {
  const L = (en, hu) => lang === "hu" ? hu : en;
  const c = page[lang];
  const p = validateProject(sampleProject(lang, "result", page.sport));
  const lines = [
    p.home + " " + p.homeScore + "–" + p.awayScore + " " + p.away,
    L("Sport: ", "Sportág: ") + WORDS[lang].sports[page.sport],
    L("Competition: ", "Bajnokság: ") + p.competition
  ];
  if (p.detail) lines.push(L("Details: ", "Részletek: ") + p.detail);
  lines.push(L("Events:", "Események:"));
  for (const e of p.events) lines.push(e.time + " | " + (e.side === "home" ? "H" : "A") + " | " + e.text);
  const faqs = [
    ...c.faq,
    [L("Which formats can I download?", "Milyen formátumokban tölthetem le a videót?"),
     L("Download MP4, WebM, PNG or animated SVG. Choose square (1:1), vertical (9:16), landscape (16:9) or portrait (4:5). Videos are 6, 9, 12 or 15 seconds long. MP4 and WebM videos can include optional built-in music and scene sound effects.", "MP4-, WebM-, PNG- vagy animált SVG-fájlt tölthetsz le. Választhatsz négyzetes (1:1), függőleges (9:16), fekvő (16:9) vagy álló (4:5) képarányt. A videók 6, 9, 12 vagy 15 másodpercesek. Az MP4- és WebM-videókhoz választható beépített zene és jelenethez illő hanghatás.")],
    [L("Can I create videos for an entire round?", "Elkészíthetem egy teljes forduló videóit?"),
     L("Yes. Import up to 50 matches from a CSV file, select the ones you need and download them together in a ZIP file. Saved club kits can apply each team's branding automatically.", "Igen. CSV-fájlból legfeljebb 50 mérkőzést tölthetsz be, kijelölheted a szükségeseket, és egyetlen ZIP-fájlban letöltheted őket. A mentett klubcsomagok automatikusan alkalmazhatják az egyes csapatok arculatát.")],
    [L("Is it free, and are my images uploaded?", "Ingyenes, és feltöltésre kerülnek a képeim?"),
     L("Every current feature is free during the preview, and no account is needed. Payments are not connected. Videos and images are created in your browser; your images are not uploaded.", "Az előzetes verzióban minden meglévő funkció ingyenes, és nem kell fiókot létrehoznod. Fizetés nincs bekötve. A videók és képek a böngésződben készülnek; a képeid nem kerülnek feltöltésre.")]
  ];
  return { ...c, project: p, notes: lines.join("\n"), faqs };
}

export function studioLink(page, lang, mode = "result") {
  return (lang === "hu" ? "/hu/" : "/") + "?sport=" + page.sport + "&mode=" + mode + "#studio";
}

export function previewPath(page, lang) {
  return "assets/preview-" + page.sport + "-" + lang + ".svg";
}

export function sportPreview(page, lang) {
  const p = validateProject(sampleProject(lang, "result", page.sport));
  const main = timeline(p).find(s => s.id === "main");
  return toSVG(p, main.start + main.duration * 0.7);
}

export function sportPage(page, lang, site) {
  const L = (en, hu) => lang === "hu" ? hu : en;
  const e = s => esc(s);
  const c = sportContent(page, lang);
  const home = lang === "hu" ? "/hu/" : "/";
  const pricing = lang === "hu" ? "/hu/pricing/" : "/pricing/";
  const path = page.paths[lang] + "/";
  const sport = WORDS[lang].sports[page.sport];
  const link = mode => e(studioLink(page, lang, mode));
  const modes = [
    ["result", c.result, c.resultText, L("Create a result video", "Eredményvideó készítése")],
    ["fixture", c.fixture, c.fixtureText, L("Create a match day video", "Mérkőzésnapvideó készítése")],
    ["lineup", c.lineup, c.lineupText, L("Create a lineup video", "Kezdőcsapat-videó készítése")]
  ];
  const others = SPORT_PAGES.filter(p => p.sport !== page.sport);
  const body =
    '<section class="page-head seo sport-hero"><div><nav class="breadcrumbs" aria-label="' + L("Breadcrumb", "Morzsamenü") + '"><a href="' + home + '">MatchReel</a><span aria-hidden="true"> / </span><span aria-current="page">' + e(sport) + '</span></nav>' +
    '<p class="eyebrow">MATCHREEL · ' + e(sport.toLocaleUpperCase(lang)) + '</p><h1>' + e(c.title) + '</h1><p class="lead">' + e(c.description) + '</p>' +
    '<div class="sport-actions"><a id="template-cta" class="btn primary" href="' + link("result") + '">' + L("Try this template", "Sablon kipróbálása") + ' →</a><a id="sport-pricing" class="btn" href="' + pricing + '">' + L("View pricing", "Árak megtekintése") + '</a></div>' +
    '<p class="sport-note">' + L("Free preview · No account · Rendered in your browser", "Ingyenes előzetes · Fiók nélkül · A böngésződben készül") + '</p></div>' +
    '<figure class="sport-preview"><img src="/' + previewPath(page, lang) + '" width="720" height="720" alt="' + e(L(sport + " result video sample: ", sport + " eredményvideó minta: ") + c.project.home + " " + c.project.homeScore + "–" + c.project.awayScore + " " + c.project.away) + '"><figcaption>' + L("Sample created with MatchReel · Fictional match", "A MatchReellel készült minta · Kitalált mérkőzés") + '</figcaption></figure></section>' +
    '<section class="section sport-section" aria-labelledby="sport-videos"><h2 id="sport-videos" class="section-title">' + L("Videos for every stage of the match", "A mérkőzés előtt és után") + '</h2><p class="sport-copy">' + e(c.intro) + '</p><div class="cards">' +
    modes.map(([mode, title, text, cta], i) => '<article class="sport-mode"><span class="num">0' + (i + 1) + '</span><h3>' + e(title) + '</h3><p>' + e(text) + '</p><a class="sport-mode-link" href="' + link(mode) + '">' + cta + ' →</a></article>').join("") +
    '</div><p class="sport-note">' + L("Template links open a sample and replace your current project. Use “Save project” in the studio first if you want to keep it.", "A sablonhivatkozások mintát nyitnak meg, és lecserélik az aktuális projektet. Ha meg szeretnéd tartani, előbb nyomd meg a stúdióban a „Projekt mentése” gombot.") + '</p></section>' +
    '<section class="section sport-guide" aria-labelledby="sport-guide"><div><h2 id="sport-guide" class="section-title">' + L("From match notes to a video", "A mérkőzés adataitól a videóig") + '</h2><ol><li>' + L("Open the " + sport.toLowerCase() + " template in the studio.", sport + " sablon: nyisd meg a stúdióban a fenti gombok egyikével.") + '</li><li>' + L("Paste your match notes into the quick import box and choose “Fill in from notes”, or fill in the fields yourself.", "Illeszd be a mérkőzés adatait a gyors importálás mezőbe, és nyomd meg az „Adatok felismerése” gombot, vagy töltsd ki kézzel a mezőket.") + '</li><li>' + L("Add your crest, colours and sponsor, then download the video and copy the post caption.", "Add hozzá a logót, a csapatszíneket és a támogatót, majd töltsd le a videót, és másold ki a posztszöveget.") + '</li></ol><a href="' + home + '#batch-export">' + L("Render a whole round from CSV", "Teljes forduló renderelése CSV-ből") + ' →</a></div>' +
    '<div><h3>' + L("Example match notes", "Példa a mérkőzés adataira") + '</h3><pre id="sport-example"><code>' + e(c.notes) + '</code></pre><p class="sport-note">' + L("Highlights: time | H or A | description. H = home team, A = away team.", "A mérkőzés pillanatai: idő | H vagy A | leírás. H = hazai csapat, A = vendégcsapat.") + '</p></div></section>' +
    '<section class="section cta"><div><p class="eyebrow">' + L("PLANS FOR CLUBS", "CSOMAGOK KLUBOKNAK") + '</p><h2 class="section-title">' + L("One club. Many teams.", "Egy klub. Több csapat.") + '</h2><p>' + L("Save your club's branding and reuse it for every match. Compare the free preview with the planned Pro ($6/month) and Club ($19/month) plans. No payment is connected.", "Mentsd el a klubod arculatát, és használd újra minden mérkőzésnél. Hasonlítsd össze az ingyenes előzetest a tervezett Pro (6 $/hó) és Klub (19 $/hó) csomaggal. Fizetés nincs bekötve.") + '</p></div><div class="sport-actions"><a class="btn primary" href="' + pricing + '#plan-compare">' + L("Compare the plans", "Csomagok összehasonlítása") + '</a></div></section>' +
    '<section class="section" id="faq" aria-labelledby="faq-title"><h2 id="faq-title" class="section-title">' + L("Frequently asked questions", "Gyakori kérdések") + '</h2><div class="faq">' +
    c.faqs.map(([q, a]) => '<details><summary>' + e(q) + '</summary><p>' + e(a) + '</p></details>').join("") + '</div></section>' +
    '<section class="section sport-related" aria-labelledby="related-title"><h2 id="related-title" class="section-title">' + L("More indoor team sports", "További csarnoki csapatsportok") + '</h2><div class="cards">' +
    others.map(p => '<a class="template-card" href="/' + p.paths[lang] + '/"><span>' + e(WORDS[lang].sports[p.sport]) + '</span><h3>' + e(p[lang].short) + '</h3><p>' + e(p[lang].description) + '</p><b>' + L("Explore template →", "Sablon megtekintése →") + '</b></a>').join("") +
    '<a class="template-card" href="/' + page.paths[lang === "hu" ? "en" : "hu"] + '/" hreflang="' + L("hu", "en") + '" lang="' + L("hu", "en") + '"><span>' + L("MAGYAR", "ENGLISH") + '</span><h3>' + e(page[lang === "hu" ? "en" : "hu"].short) + '</h3><p>' + e(page[lang === "hu" ? "en" : "hu"].description) + '</p><b>' + L("Magyar változat →", "English version →") + '</b></a></div></section>';
  const url = site + "/" + path;
  const jsonld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "FAQPage", "@id": url + "#faq", url, inLanguage: lang, name: c.title,
        mainEntity: c.faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } }))
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "MatchReel", item: site + home },
          { "@type": "ListItem", position: 2, name: c.title, item: url }
        ]
      }
    ]
  };
  return { lang, path, alternates: [page.paths.en + "/", page.paths.hu + "/"], title: c.title + " — MatchReel", description: c.description, body, jsonld };
}
