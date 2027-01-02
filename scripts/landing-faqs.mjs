import { esc } from "../src/engine.mjs";

const specific = {
  football: {
    en: [
      ["How do I show goals and other football match events?", "Enter the final score, then add up to eight highlights, one per line, in the format time | H or A | description. H stands for the home team and A for the away team. Use the extra details field for information such as the half-time score."],
      ["Can I create videos for an entire football round?", "Yes. Import up to 50 matches from a CSV file and download the videos you select together as a ZIP. Batch rendering is part of the planned Club plan and is free during the preview. MatchReel does not fetch live scores; you provide the match details yourself."]
    ],
    hu: [
      ["Hogyan jeleníthetem meg a gólokat és a mérkőzés más eseményeit?", "Add meg a végeredményt, majd írj be legfeljebb nyolc eseményt. Soronként egy eseményt adj meg, ebben a formában: idő | H vagy A | leírás. A H a hazai, az A a vendégcsapatot jelöli. A további részleteknél feltüntetheted például a félidei eredményt."],
      ["Készíthetek videót egy teljes forduló mérkőzéseiről?", "Igen. CSV-fájlból legfeljebb 50 mérkőzést tölthetsz be, és a kiválasztott mérkőzések videóit egyetlen ZIP-fájlban letöltheted. A kötegelt renderelés a tervezett Klub csomag része, az előzetesben ingyenes. A MatchReel nem tölt be élő eredményeket: a mérkőzés adatait neked kell megadnod."]
    ]
  },
  tennis: {
    en: [
      ["How do I show tennis or padel set scores?", "Enter the number of sets each side won as the main score, and write the individual set scores, such as 6–4, 3–6, 6–3, in the set scores and extra details field. For doubles, write both partners' names in the team or player field."],
      ["Which racket sports can I use?", "The studio supports tennis, padel, table tennis and pickleball, each with its own court design. This page opens the tennis template; choose another sport in the studio to switch the court."]
    ],
    hu: [
      ["Hogyan jeleníthetem meg a tenisz- vagy padelmérkőzés szettjeit?", "Fő eredményként írd be, hogy az egyes felek hány szettet nyertek. Az egyes szettek eredményét, például 6–4, 3–6, 6–3, a szettek és további részletek mezőbe írhatod. Párosnál mindkét játékos nevét beírhatod a csapat vagy játékos mezőbe."],
      ["Milyen ütős sportokat használhatok?", "A stúdió a teniszt, a padelt, az asztaliteniszt és a pickleballt támogatja, mindegyiket saját pályarajzzal. Ez az oldal a teniszsablont nyitja meg; a pálya váltásához válassz másik sportágat a stúdióban."]
    ]
  },
  lineup: {
    en: [
      ["How many players can I add to a starting lineup?", "You can list up to twelve players from the home team, one per line. Start a line with a number to display a shirt number. Swap the home and away teams first if you want to show the other team's lineup."],
      ["Can I announce an upcoming match?", "Yes. Choose the match day video type in the studio and enter the competition, date, time and venue. You can also copy a ready-to-use caption for your social media post."]
    ],
    hu: [
      ["Hány játékost adhatok meg a kezdőcsapatban?", "A hazai csapatból legfeljebb tizenkét játékost sorolhatsz fel, soronként egyet. Ha mezszámot is szeretnél, kezdd a sort egy számmal. A másik csapat összeállításához előbb cseréld fel a hazai és a vendégcsapatot."],
      ["Meghirdethetem a következő mérkőzést?", "Igen. Válaszd a mérkőzésnap videótípust a stúdióban, és add meg a bajnokságot, az időpontot és a helyszínt. A közösségi posztodhoz kész szöveget is kimásolhatsz."]
    ]
  }
};

export function landingFaqs(page, lang) {
  const L = (en, hu) => lang === "hu" ? hu : en;
  const key = page.mode === "lineup" ? "lineup" : page.sport;
  const first = specific[key]?.[lang];
  if (!first) throw new Error("Missing landing FAQs: " + page.path);
  return [
    ...first,
    [
      L("Can I add my club's logo, colours and sponsor?", "Hozzáadhatom a klubom logóját, színeit és támogatóját?"),
      L("Yes. Upload a PNG, JPEG or WebP logo for either team, choose team colours and add a sponsor or background photo. Everything is processed in your browser; your images are not uploaded. You can save up to 20 club kits in this browser and reuse them for later matches.",
        "Igen. Mindkét csapathoz feltölthetsz PNG-, JPEG- vagy WebP-logót, kiválaszthatod a csapatszíneket, és hozzáadhatsz támogatót vagy háttérfotót. Minden a böngésződben készül, a képeid nem kerülnek feltöltésre. Ebben a böngészőben legfeljebb 20 klubcsomagot menthetsz el, és későbbi mérkőzésekhez újra felhasználhatod őket.")
    ],
    [
      L("Which formats can I download, and can I add music?", "Milyen formátumokban tölthetem le a videót, és adhatok hozzá zenét?"),
      L("Download MP4 or WebM video, a PNG image or an animated SVG. Choose 1:1, 9:16, 16:9 or 4:5 format and a video length of 6, 9, 12 or 15 seconds. Videos are silent by default; MP4 and WebM exports can include built-in music or sound effects.",
        "Letölthetsz MP4- vagy WebM-videót, PNG-képet vagy animált SVG-t. Választhatsz 1:1, 9:16, 16:9 vagy 4:5 formátumot, valamint 6, 9, 12 vagy 15 másodperces videóhosszt. A videók alapértelmezés szerint hang nélküliek; az MP4- és WebM-exporthoz beépített zenét vagy hanghatásokat adhatsz.")
    ],
    [
      L("Is it free, and do I need an account?", "Ingyenes, és szükség van regisztrációra?"),
      L("During the free preview, every current feature is available without registration, and the MatchReel watermark is optional. No payment is connected. Compare the planned Pro and Club subscriptions on the pricing page. Opening a template loads a sample, so save your current project first if you want to keep it.",
        "Az ingyenes előzetes verzióban minden meglévő funkció regisztráció nélkül használható, és a MatchReel vízjel kikapcsolható. Fizetés nincs bekötve. A tervezett Pro és Klub előfizetést az árazási oldalon hasonlíthatod össze. A sablon megnyitása egy mintát tölt be, ezért ha meg szeretnéd tartani az aktuális projektedet, előbb mentsd el.")
    ]
  ];
}

export function landingFaqContent(page, lang, site) {
  const hu = lang === "hu";
  const faqs = landingFaqs(page, lang);
  const url = site + "/" + page.path + "/";
  const home = site + (hu ? "/hu/" : "/");
  const html = '<section class="section" id="faq" aria-labelledby="faq-title"><h2 id="faq-title" class="section-title">' +
    (hu ? "Gyakori kérdések" : "Frequently asked questions") + '</h2><div class="faq">' +
    faqs.map(([q, a]) => '<details><summary>' + esc(q) + '</summary><p>' + esc(a) + '</p></details>').join("") +
    '</div><p style="margin-top:24px"><a href="' + (hu ? "/hu/pricing/" : "/pricing/") + '#plan-compare">' +
    (hu ? "Csomagok összehasonlítása" : "Compare the plans") + ' →</a></p></section>';
  const jsonld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "FAQPage", "@id": url + "#faq", url, inLanguage: lang, name: page.title,
        mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } }))
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "MatchReel", item: home },
          { "@type": "ListItem", position: 2, name: page.title, item: url }
        ]
      }
    ]
  };
  return { html, jsonld };
}
