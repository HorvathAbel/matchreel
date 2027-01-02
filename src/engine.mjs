// MatchReel: helyi, szabályalapú mérkőzésadat-feldolgozás és idővonal.
export const SPORTS = ["football", "tennis", "padel", "futsal", "basketball", "volleyball", "tabletennis", "pickleball"];
export const MODES = ["result", "fixture", "lineup"];
export const THEMES = ["stadium", "paper", "neon", "broadcast"];
export const ASPECTS = ["1:1", "9:16", "16:9", "4:5"];
export const DURATIONS = [6, 9, 12, 15];
export const AUDIO_MODES = ["none", "arena", "anthem", "calm", "effects"];

export function normalizeAudio(input = {}) {
  const a = input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const v = a.volume === null || a.volume === undefined || a.volume === "" ? 70 : Number(a.volume);
  return {
    mode: AUDIO_MODES.includes(a.mode) ? a.mode : "none",
    volume: Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : 70,
    effects: a.effects !== false
  };
}
export const hasAudio = p => normalizeAudio(p?.audio).mode !== "none";

export function outputSize(aspect = "1:1", resolution = 720) {
  const r = Number(resolution) === 1080 ? 1080 : 720;
  const long = Math.round(r * 16 / 9 / 2) * 2;
  if (aspect === "16:9") return { width: long, height: r };
  if (aspect === "9:16") return { width: r, height: long };
  if (aspect === "4:5") return { width: r, height: Math.round(r * 5 / 4 / 2) * 2 };
  return { width: r, height: r };
}

export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const str = (v, max = 80) => String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const pick = (v, list, d) => list.includes(v) ? v : d;
const color = (v, d) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : d;

export function parseEvents(text) {
  const lines = Array.isArray(text) ? text : String(text ?? "").split(/\r?\n/);
  const out = [];
  const decodeSide = v => {
    const k = String(v).trim().toLowerCase();
    if (["h", "home", "hazai", "1"].includes(k)) return "home";
    if (["a", "away", "vendég", "vendeg", "2"].includes(k)) return "away";
    return null;
  };
  for (const line of lines) {
    if (line && typeof line === "object") {
      const t = str(line.text, 100);
      if (t) out.push({ time: str(line.time, 12), side: pick(line.side, ["home", "away", "neutral"], "neutral"), text: t });
    } else {
      let s = str(line, 200);
      if (!s) continue;
      s = s.replace(/^[-*•]\s+/, "");
      let time = "", side = "neutral";
      if (s.includes("|")) {
        const parts = s.split("|").map(x => x.trim());
        if (parts.length >= 3) {
          time = str(parts[0], 12);
          side = decodeSide(parts[1]) || "neutral";
          s = parts.slice(2).join(" | ");
        } else if (parts.length === 2) {
          const d = decodeSide(parts[0]);
          if (d) side = d; else time = str(parts[0], 12);
          s = parts[1];
        }
      } else {
        const m = s.match(/^(\d{1,3}(?:\+\d{1,2})?\s*(?:['’′]|perc|min))\s*[-–:]?\s*(.*)$/iu);
        if (m) { time = str(m[1], 12); s = m[2]; }
      }
      if (str(s, 100)) out.push({ time, side, text: str(s, 100) });
    }
    if (out.length >= 8) break;
  }
  return out;
}

export function eventsToText(events) {
  return (events || []).map(e => [e.time || "", e.side === "home" ? "H" : e.side === "away" ? "A" : "-", e.text].join(" | ")).join("\n");
}

function imageData(v) {
  if (typeof v !== "string" || !v) return null;
  if (v.length > 4000000) throw new Error("image_too_large");
  return /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : null;
}

function score(v) {
  if (v === "" || v === null || v === undefined) return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0 || n > 999) throw new Error("invalid_score");
  return n;
}

export function sampleProject(lang = "en", mode = "result", sport = "football") {
  const hu = lang === "hu";
  const p = {
    app: "matchreel", version: 1, lang: hu ? "hu" : "en", mode, sport,
    home: hu ? "Városi FC" : "Riverside FC", away: hu ? "Duna SC" : "Northfield SC",
    homeScore: 3, awayScore: 1, homeColor: "#d7ff3f", awayColor: "#ff8a5b",
    competition: hu ? "Regionális bajnokság" : "Regional League",
    date: hu ? "Szombat · 15:00" : "Saturday · 15:00",
    venue: hu ? "Városi sportpálya" : "Riverside Park",
    detail: "", handle: "@matchreel", sponsor: "",
    events: [
      { time: "12'", side: "home", text: hu ? "Kovács Bence — gól" : "Alex Morgan — goal" },
      { time: "34'", side: "away", text: hu ? "Nagy Márk — gól" : "Sam Carter — goal" },
      { time: "61'", side: "home", text: hu ? "Tóth Ádám — gól" : "Jamie Lee — goal" },
      { time: "88'", side: "home", text: hu ? "Kovács Bence — gól" : "Alex Morgan — goal" }
    ],
    players: hu
      ? ["1 Szabó Péter", "3 Nagy Levente", "4 Kiss Dániel", "5 Horváth Máté", "6 Varga Tamás", "8 Farkas Áron", "10 Kovács Bence", "11 Tóth Ádám", "14 Molnár Gergő", "17 Balogh Dávid", "19 Németh Zsolt"]
      : ["1 Chris Evans", "3 Jordan Mills", "4 Taylor Brooks", "5 Robin Hale", "6 Casey Wood", "8 Drew Parker", "10 Alex Morgan", "11 Jamie Lee", "14 Elliot Shaw", "17 Morgan Reid", "19 Finley Grant"],
    theme: "stadium", aspect: "1:1", duration: 9,
    homeLogo: null, awayLogo: null, photo: null, watermark: true
  };
  if (["tennis", "padel", "tabletennis", "pickleball"].includes(sport)) {
    const names = {
      tennis: hu ? "Városi Tenisz Klub" : "Riverside TC",
      padel: hu ? "Városi Padel Klub" : "Riverside Padel",
      tabletennis: hu ? "Városi Asztalitenisz" : "Riverside Table Tennis",
      pickleball: hu ? "Városi Pickleball" : "Riverside Pickleball"
    };
    p.home = names[sport];
    p.homeScore = 2; p.awayScore = 1;
    p.detail = { tennis: "6–4 · 3–6 · 6–3", padel: "6–3 · 4–6 · 6–2", tabletennis: "11–8 · 9–11 · 11–7", pickleball: "11–7 · 8–11 · 11–9" }[sport];
    p.events = [
      { time: "1", side: "home", text: hu ? "Az első játszma megnyerve" : "First set won" },
      { time: "2", side: "away", text: hu ? "A vendégek egyenlítenek" : "Visitors level the match" },
      { time: "3", side: "home", text: hu ? "Döntő játszma a hazaiaknak" : "Deciding set goes to the home team" }
    ];
    p.players = hu ? ["Kovács Bence", "Tóth Ádám", "Nagy Márk", "Kiss Dániel"] : ["Alex Morgan", "Jamie Lee", "Sam Carter", "Robin Hale"];
  } else if (sport === "basketball" || sport === "volleyball") {
    p.homeScore = sport === "basketball" ? 78 : 3;
    p.awayScore = sport === "basketball" ? 72 : 1;
    p.detail = sport === "basketball" ? (hu ? "Félidő: 38–35" : "Half-time: 38–35") : "25–20 · 23–25 · 25–22 · 25–18";
    p.events = sport === "basketball"
      ? [{ time: "Q1", side: "home", text: hu ? "20–16 az első negyed után" : "20–16 after the first quarter" }, { time: "Q4", side: "home", text: hu ? "Kovács Bence — 24 pont" : "Alex Morgan — 24 points" }]
      : [{ time: "1", side: "home", text: "25–20" }, { time: "2", side: "away", text: "23–25" }, { time: "4", side: "home", text: "25–18" }];
  } else if (sport === "futsal") {
    p.players = p.players.slice(0, 5);
  }
  return p;
}

export function validateProject(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("invalid_project");
  const base = sampleProject();
  const p = {
    app: "matchreel", version: 1,
    lang: pick(input.lang, ["en", "hu"], "en"),
    mode: pick(input.mode, MODES, "result"),
    sport: pick(input.sport, SPORTS, "football"),
    home: str(input.home, 48), away: str(input.away, 48),
    homeScore: null, awayScore: null,
    homeColor: color(input.homeColor, base.homeColor), awayColor: color(input.awayColor, base.awayColor),
    competition: str(input.competition, 70), date: str(input.date, 60), venue: str(input.venue, 70),
    detail: str(input.detail, 100), handle: str(input.handle, 60), sponsor: str(input.sponsor, 60),
    events: parseEvents(input.events ?? ""),
    players: (Array.isArray(input.players) ? input.players : String(input.players ?? "").split(/\r?\n/)).map(x => str(x, 40)).filter(Boolean).slice(0, 12),
    theme: pick(input.theme, THEMES, "stadium"),
    aspect: pick(input.aspect, ASPECTS, "1:1"),
    duration: DURATIONS.includes(Number(input.duration)) ? Number(input.duration) : 9,
    homeLogo: imageData(input.homeLogo), awayLogo: imageData(input.awayLogo), photo: imageData(input.photo),
    watermark: input.watermark !== false
  };
  // Keep legacy silent projects unchanged unless audio settings were chosen.
  if (input.audio !== undefined && input.audio !== null) p.audio = normalizeAudio(input.audio);
  if (!p.home || !p.away) throw new Error("missing_team");
  if (p.mode === "result") {
    p.homeScore = score(input.homeScore); p.awayScore = score(input.awayScore);
    if (p.homeScore === null || p.awayScore === null) throw new Error("invalid_score");
  } else {
    try { p.homeScore = score(input.homeScore); } catch { p.homeScore = null; }
    try { p.awayScore = score(input.awayScore); } catch { p.awayScore = null; }
  }
  if (p.mode === "lineup" && p.players.length === 0) throw new Error("missing_players");
  return p;
}

export function importProject(text) {
  if (typeof text !== "string" || text.length > 12000000) throw new Error("invalid_project");
  let d;
  try { d = JSON.parse(text); } catch { throw new Error("invalid_project"); }
  if (!d || d.app !== "matchreel" || d.version !== 1) throw new Error("invalid_project");
  return validateProject(d);
}

const LABELS = {
  home: ["home", "home team", "hazai", "hazai csapat", "team 1", "1. csapat", "player 1", "1. játékos"],
  away: ["away", "away team", "opponent", "vendég", "vendégcsapat", "ellenfél", "team 2", "2. csapat", "player 2", "2. játékos"],
  score: ["score", "result", "final score", "eredmény", "végeredmény", "végső eredmény"],
  competition: ["competition", "league", "tournament", "bajnokság", "verseny", "liga", "torna"],
  date: ["date", "time", "when", "dátum", "időpont", "mikor"],
  venue: ["venue", "location", "place", "helyszín", "hely"],
  detail: ["sets", "details", "detail", "szettek", "játszmák", "részletek"],
  sport: ["sport", "sportág"],
  sponsor: ["sponsor", "támogató"],
  handle: ["club handle", "social", "közösségi oldal"]
};
const SPORT_WORDS = {
  football: ["football", "soccer", "labdarúgás", "foci", "futball"],
  tennis: ["tennis", "tenisz"],
  padel: ["padel", "pádel"],
  futsal: ["futsal"],
  basketball: ["basketball", "kosárlabda"],
  volleyball: ["volleyball", "röplabda"],
  tabletennis: ["table tennis", "tabletennis", "ping pong", "asztalitenisz"],
  pickleball: ["pickleball"]
};

export function detectSport(text) {
  const s = String(text ?? "").toLowerCase();
  const pairs = Object.entries(SPORT_WORDS).flatMap(([k, ws]) => ws.map(w => [w, k])).sort((a, b) => b[0].length - a[0].length);
  for (const [w, k] of pairs) {
    const re = new RegExp("(^|[^\\p{L}])" + w + "($|[^\\p{L}])", "u");
    if (re.test(s)) return k;
  }
  return null;
}

/** Beillesztett, magyar vagy angol mérkőzésleírás feldolgozása. Nem talál ki adatot. */
export function parseMatchText(text) {
  const out = {};
  const events = [], players = [];
  let section = "";
  const lines = String(text ?? "").slice(0, 20000).split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  for (const raw of lines) {
    const line = raw.replace(/^\*\*(.*?)\*\*$/, "$1").trim();
    const low = line.toLowerCase().replace(/:$/, "").trim();
    if (/^(events|highlights|scorers|gólszerzők|események|kiemelt pillanatok)$/u.test(low)) { section = "events"; continue; }
    if (/^(lineup|line-up|starting lineup|players|kezdőcsapat|kezdő|játékosok|összeállítás)$/u.test(low)) { section = "lineup"; continue; }
    const labeled = line.match(/^([^:：]{1,24})[:：]\s*(.*)$/u);
    let matched = false;
    if (labeled) {
      const key = labeled[1].trim().toLowerCase();
      const val = labeled[2].trim();
      for (const [field, names] of Object.entries(LABELS)) {
        if (!names.includes(key)) continue;
        matched = true; section = "";
        if (!val) break;
        if (field === "score") {
          const m = val.match(/^(\d{1,3})\s*[-–—:]\s*(\d{1,3})(?:\s|$)/u);
          if (m) { out.homeScore = Number(m[1]); out.awayScore = Number(m[2]); out.mode = "result"; }
        } else if (field === "sport") {
          const sp = detectSport(val); if (sp) out.sport = sp;
        } else out[field] = str(val, 100);
        break;
      }
      if (matched) continue;
      if (/^(events|highlights|scorers|gólszerzők|események)$/u.test(key)) {
        section = "events";
        if (val) events.push(...parseEvents([val]));
        continue;
      }
      if (/^(lineup|line-up|starting lineup|players|kezdőcsapat|játékosok|összeállítás)$/u.test(key)) {
        section = "lineup";
        if (val) players.push(...val.split(/[,;]/).map(x => str(x, 40)).filter(Boolean));
        continue;
      }
    }
    if (section === "events") { events.push(...parseEvents([line])); continue; }
    if (section === "lineup") { players.push(str(line.replace(/^[-*•]\s+/, ""), 40)); continue; }

    const clean = line.replace(/^(?:final(?: score| result)?|full[ -]?time|ft|végeredmény|vége|match\s*day|mérkőzésnap)\s*[:!–-]?\s+/iu, "");
    // "Riverside FC 3–1 Northfield SC"
    let m = clean.match(/^(.+?)\s+(\d{1,3})\s*[-–—:]\s*(\d{1,3})\s+(.+)$/u);
    if (m && !out.home && !out.away) {
      out.home = str(m[1], 48); out.away = str(m[4], 48);
      out.homeScore = Number(m[2]); out.awayScore = Number(m[3]); out.mode = "result";
      continue;
    }
    // "Riverside FC vs Northfield SC 3-1"
    m = clean.match(/^(.+?)\s+(?:vs\.?|v\.?|versus|–|—|-|ellen)\s+(.+?)(?:\s*[:(]?\s*(\d{1,3})\s*[-–]\s*(\d{1,3})\)?)?$/iu);
    if (m && !out.home && !out.away && !/^\d/.test(clean) && m[2]) {
      out.home = str(m[1], 48); out.away = str(m[2], 48);
      if (m[3] !== undefined) { out.homeScore = Number(m[3]); out.awayScore = Number(m[4]); out.mode = "result"; }
      continue;
    }
    if (/^\d{1,3}(?:\+\d{1,2})?\s*['’′]/.test(line)) { events.push(...parseEvents([line])); continue; }
    if (/^(match\s*day|upcoming|fixture|következő mérkőzés|mérkőzésnap)/iu.test(line) && !out.mode) out.mode = "fixture";
  }
  if (events.length) out.events = events.slice(0, 8);
  if (players.length) {
    out.players = players.slice(0, 12);
    if (!out.mode) out.mode = "lineup";
  }
  if (!out.sport) {
    const sp = detectSport(text); if (sp) out.sport = sp;
  }
  return out;
}

/** Új beillesztett leírás: a korábbi (minta) meccs adatait nem viszi tovább. */
export function applyParsed(current, parsed) {
  if (!parsed || Object.keys(parsed).length === 0) throw new Error("nothing_detected");
  const next = { ...current, events: [], players: [], competition: "", date: "", venue: "", detail: "", homeScore: null, awayScore: null };
  Object.assign(next, parsed);
  if (!parsed.mode) next.mode = parsed.homeScore !== undefined ? "result" : "fixture";
  if (parsed.home && parsed.home !== current.home) next.homeLogo = null;
  if (parsed.away && parsed.away !== current.away) next.awayLogo = null;
  return next;
}

export function initials(name) {
  const words = String(name ?? "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  if (words.length === 1) return Array.from(words[0]).slice(0, 2).join("").toUpperCase();
  return (Array.from(words[0])[0] + Array.from(words[1])[0]).toUpperCase();
}

export function outcome(p) {
  if (p.homeScore === null || p.homeScore === undefined || p.awayScore === null || p.awayScore === undefined) return null;
  return p.homeScore > p.awayScore ? "home" : p.homeScore < p.awayScore ? "away" : "draw";
}

export function timeline(p) {
  const scenes = [];
  scenes.push({ id: "intro", weight: 2 });
  scenes.push({ id: "main", weight: 3.2 });
  if (p.mode === "result" && p.events?.length) {
    for (let i = 0; i < p.events.length; i += 4) scenes.push({ id: "events", page: i / 4, weight: 2.6 });
  }
  if (p.mode === "lineup") scenes.push({ id: "lineup", weight: 5 });
  scenes.push({ id: "outro", weight: 2.2 });
  const total = scenes.reduce((a, s) => a + s.weight, 0);
  let t = 0;
  return scenes.map((s, i) => {
    const dur = s.weight / total * p.duration;
    const r = { ...s, index: i, start: t, end: i === scenes.length - 1 ? p.duration : t + dur, duration: dur };
    t += dur;
    return r;
  });
}

export function sceneAt(p, time) {
  const tl = timeline(p);
  const t = Math.max(0, Math.min(p.duration, Number(time) || 0));
  const s = tl.find(x => t < x.end) || tl[tl.length - 1];
  return { ...s, local: Math.max(0, t - s.start), progress: Math.max(0, Math.min(1, (t - s.start) / s.duration)) };
}

export const WORDS = {
  en: {
    result: "FULL TIME", fixture: "MATCH DAY", lineup: "STARTING LINEUP", events: "MATCH HIGHLIGHTS",
    vs: "VS", winner: "Winner", draw: "Draw",
    see: "SEE YOU THERE", support: "SPONSORED BY", home: "HOME", away: "AWAY",
    sports: { football: "Football", tennis: "Tennis", padel: "Padel", futsal: "Futsal", basketball: "Basketball", volleyball: "Volleyball", tabletennis: "Table tennis", pickleball: "Pickleball" }
  },
  hu: {
    result: "VÉGEREDMÉNY", fixture: "MÉRKŐZÉSNAP", lineup: "KEZDŐCSAPAT", events: "A MÉRKŐZÉS PILLANATAI",
    vs: "VS", winner: "Győztes", draw: "Döntetlen",
    see: "TALÁLKOZUNK OTT!", support: "TÁMOGATÓ", home: "HAZAI", away: "VENDÉG",
    sports: { football: "Labdarúgás", tennis: "Tenisz", padel: "Padel", futsal: "Futsal", basketball: "Kosárlabda", volleyball: "Röplabda", tabletennis: "Asztalitenisz", pickleball: "Pickleball" }
  }
};

export function resultHeadline(p) {
  const w = WORDS[p.lang] || WORDS.en;
  if (p.mode === "fixture") return w.fixture;
  if (p.mode === "lineup") return w.lineup;
  const o = outcome(p);
  if (o === "home") return w.winner + ": " + p.home;
  if (o === "away") return w.winner + ": " + p.away;
  if (o === "draw") return w.draw;
  return w.result;
}

export function caption(p) {
  const hu = p.lang === "hu";
  const w = WORDS[p.lang] || WORDS.en;
  const lines = [];
  if (p.mode === "result") lines.push(w.result + ": " + p.home + " " + p.homeScore + "–" + p.awayScore + " " + p.away);
  else if (p.mode === "lineup") lines.push(w.lineup + ": " + p.home + " — " + (hu ? "ellenfél" : "opponent") + ": " + p.away, ...p.players);
  else lines.push(w.fixture + ": " + p.home + " – " + p.away);
  if (p.mode === "result" && p.detail) lines.push(p.detail);
  if (p.competition) lines.push(p.competition);
  const meta = [p.date, p.venue].filter(Boolean).join(" · ");
  if (meta) lines.push(meta);
  if (p.mode === "result") for (const e of p.events) {
    const side = e.side === "home" ? " (" + p.home + ")" : e.side === "away" ? " (" + p.away + ")" : "";
    lines.push([e.time, e.text + side].filter(Boolean).join(" "));
  }
  if (p.sponsor) lines.push((hu ? "Támogató" : "Sponsored by") + ": " + p.sponsor);
  if (p.handle) lines.push(p.handle);
  const tag = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]/gu, "");
  lines.push([...new Set(["#" + tag(w.sports[p.sport]), "#" + tag(p.home), hu ? "#mérkőzésnap" : "#matchday"])].join(" "));
  return lines.join("\n");
}

export function aiPrompt(lang = "en", sport = "football") {
  const w = WORDS[lang] || WORDS.en;
  if (lang === "hu") return [
    "A következő mérkőzésleírást alakítsd át pontosan az alábbi mezőkké. Csak a megadott adatokat használd, ne találj ki eredményt vagy játékost. A hiányzó mezőket hagyd el. Ne használj Markdown-formázást.",
    "", "Sportág: " + w.sports[sport], "Hazai: ...", "Vendég: ...", "Eredmény: 0-0", "Bajnokság: ...", "Időpont: ...", "Helyszín: ...", "Részletek: ...",
    "Események:", "12' | H | játékos — gól (H = hazai, A = vendég)", "Kezdőcsapat:", "...játékosok, soronként egy", "", "Mérkőzésleírás:", ""
  ].join("\n");
  return [
    "Convert the following match notes into exactly these fields. Use only the supplied information; do not invent scores or players. Omit missing fields. Do not use Markdown.",
    "", "Sport: " + w.sports[sport], "Home: ...", "Away: ...", "Score: 0-0", "Competition: ...", "Date: ...", "Venue: ...", "Details: ...",
    "Events:", "12' | H | player — goal (H = home, A = away)", "Lineup:", "...players, one per line", "", "Match notes:", ""
  ].join("\n");
}

/** Egyszerű CSV: több mérkőzés betöltése egy fájlból. */
export function parseCSV(text) {
  const s = String(text ?? "").replace(/^\uFEFF/, "");
  const first = s.split(/\r?\n/, 1)[0] || "";
  const delim = first.split(";").length > first.split(",").length ? ";" : first.includes("\t") && !first.includes(",") ? "\t" : ",";
  const rows = []; let row = [], cell = "", quoted = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === delim) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some(x => x.trim())) rows.push(row);
      row = [];
    } else cell += c;
  }
  if (quoted) throw new Error("invalid_csv");
  row.push(cell); if (row.some(x => x.trim())) rows.push(row);
  if (rows.length < 2) throw new Error("invalid_csv");
  const alias = { home: "home", hazai: "home", away: "away", vendég: "away", home_score: "homeScore", hazai_pont: "homeScore", away_score: "awayScore", vendég_pont: "awayScore", date: "date", időpont: "date", venue: "venue", helyszín: "venue", competition: "competition", bajnokság: "competition", sport: "sport", detail: "detail", details: "detail", részletek: "detail" };
  const head = rows[0].map(h => { const k = h.trim().toLowerCase(); return Object.prototype.hasOwnProperty.call(alias, k) ? alias[k] : null; });
  if (!head.includes("home") || !head.includes("away")) throw new Error("invalid_csv");
  if (rows.length > 51) throw new Error("csv_limit");
  return rows.slice(1).map(r => {
    const o = {};
    head.forEach((h, i) => { if (h) o[h] = (r[i] ?? "").trim(); });
    if (!o.home || !o.away) throw new Error("invalid_csv");
    const hs = o.homeScore ?? "", as = o.awayScore ?? "";
    if ((hs === "") !== (as === "")) throw new Error("invalid_score");
    if (hs !== "") { o.homeScore = score(hs); o.awayScore = score(as); o.mode = "result"; }
    else { o.homeScore = null; o.awayScore = null; o.mode = "fixture"; }
    if (o.sport) {
      const sp = SPORTS.includes(o.sport.toLowerCase()) ? o.sport.toLowerCase() : detectSport(o.sport);
      if (sp) o.sport = sp; else delete o.sport;
    } else delete o.sport;
    return o;
  });
}
