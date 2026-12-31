import { SPORTS, THEMES, ASPECTS, DURATIONS } from "./engine.mjs";

export const CLUBS_KEY = "matchreel.clubs.v1";
export const CLUB_LIMIT = 20;
export const CLUB_BACKUP_LIMIT = 12000000;

const clean = (v, max = 80) => String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
export const clubKey = v => clean(v, 1000).normalize("NFC").toLowerCase();
const pick = (v, list, d) => list.includes(v) ? v : d;

function image(v) {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v !== "string") throw new Error("invalid_clubs");
  if (v.length > 4000000) throw new Error("image_too_large");
  if (!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v)) throw new Error("invalid_clubs");
  return v;
}

export function validateClub(c) {
  if (!c || typeof c !== "object" || Array.isArray(c)) throw new Error("invalid_clubs");
  const team = clean(c.team, 48);
  if (!team) throw new Error("club_missing_team");
  return {
    name: clean(c.name, 60) || team,
    team,
    color: typeof c.color === "string" && /^#[0-9a-f]{6}$/i.test(c.color) ? c.color.toLowerCase() : "#d7ff3f",
    logo: image(c.logo),
    photo: image(c.photo),
    sport: pick(c.sport, SPORTS, "football"),
    sponsor: clean(c.sponsor, 60),
    handle: clean(c.handle, 60),
    theme: pick(c.theme, THEMES, "stadium"),
    aspect: pick(c.aspect, ASPECTS, "1:1"),
    duration: DURATIONS.includes(Number(c.duration)) ? Number(c.duration) : 9,
    players: (Array.isArray(c.players) ? c.players : []).map(x => clean(x, 40)).filter(Boolean).slice(0, 12),
  };
}

export function captureClub(p, side = "home", name = "") {
  side = side === "away" ? "away" : "home";
  return validateClub({
    name: clean(name, 60) || p[side],
    team: p[side],
    color: p[side + "Color"],
    logo: p[side + "Logo"],
    photo: p.photo,
    sport: p.sport,
    sponsor: p.sponsor,
    handle: p.handle,
    theme: p.theme,
    aspect: p.aspect,
    duration: p.duration,
    players: side === "home" ? p.players : [],
  });
}

export function serializeClubs(state) {
  return JSON.stringify({ app: "matchreel-clubs", version: 1, auto: state.auto !== false, clubs: state.clubs.map(validateClub) });
}

export function parseClubs(text) {
  if (typeof text !== "string" || text.length > CLUB_BACKUP_LIMIT) throw new Error("invalid_clubs");
  let d;
  try { d = JSON.parse(text); } catch { throw new Error("invalid_clubs"); }
  if (!d || d.app !== "matchreel-clubs" || d.version !== 1 || !Array.isArray(d.clubs)) throw new Error("invalid_clubs");
  if (d.clubs.length > CLUB_LIMIT) throw new Error("club_limit");
  const clubs = d.clubs.map(validateClub);
  if (new Set(clubs.map(c => clubKey(c.name))).size !== clubs.length) throw new Error("invalid_clubs");
  return { auto: d.auto !== false, clubs };
}

export function readClubs(storage) {
  const raw = storage.getItem(CLUBS_KEY);
  if (raw === null || raw === undefined) return { auto: true, clubs: [] };
  return parseClubs(raw);
}

export function writeClubs(storage, state) {
  const text = serializeClubs(state);
  try { storage.setItem(CLUBS_KEY, text); } catch { throw new Error("club_storage"); }
}

export function putClub(state, input) {
  const club = validateClub(input);
  const clubs = state.clubs.slice();
  const i = clubs.findIndex(c => clubKey(c.name) === clubKey(club.name));
  if (i >= 0) {
    // The most recently saved kit wins when several kits share a team name.
    clubs.splice(i, 1);
  } else if (clubs.length >= CLUB_LIMIT) throw new Error("club_limit");
  clubs.push(club);
  return { ...state, auto: state.auto !== false, clubs };
}

export function deleteClub(state, name) {
  return { ...state, clubs: state.clubs.filter(c => clubKey(c.name) !== clubKey(name)) };
}

export function mergeClubs(state, incoming) {
  let next = { auto: state.auto !== false, clubs: state.clubs.slice() };
  for (const c of incoming.clubs) next = putClub(next, c);
  return next;
}

function teamFields(c, side) {
  return { [side]: c.team, [side + "Color"]: c.color, [side + "Logo"]: c.logo };
}
function brandFields(c) {
  return { sport: c.sport, sponsor: c.sponsor, handle: c.handle, theme: c.theme, aspect: c.aspect, duration: c.duration, photo: c.photo };
}

export function applyClub(p, input, side = "home") {
  const c = validateClub(input);
  side = side === "away" ? "away" : "home";
  const next = { ...p, ...brandFields(c), ...teamFields(c, side) };
  if (side === "home") {
    if (c.players.length) next.players = c.players.slice();
    else if (clubKey(p.home) !== clubKey(c.team) && p.mode !== "lineup") next.players = [];
  }
  return next;
}

export function findClub(clubs, team) {
  const key = clubKey(team);
  if (!key) return null;
  for (let i = clubs.length - 1; i >= 0; i--) if (clubKey(clubs[i].team) === key) return clubs[i];
  return null;
}

export function matchClubs(p, state, parsed = {}) {
  if (!state || state.auto === false || !state.clubs.length) return { project: p, matched: [] };
  const home = findClub(state.clubs, p.home);
  const away = findClub(state.clubs, p.away);
  const primary = home || away;
  if (!primary) return { project: p, matched: [] };
  const next = { ...p, ...brandFields(primary) };
  const matched = [];
  for (const [side, c] of [["home", home], ["away", away]]) {
    if (!c) continue;
    Object.assign(next, teamFields(c, side));
    matched.push(c.name);
  }
  if (home?.players.length && !(Array.isArray(parsed.players) && parsed.players.length)) next.players = home.players.slice();
  for (const k of ["sport", "sponsor", "handle"]) {
    if (parsed[k] !== undefined && parsed[k] !== "") next[k] = parsed[k];
  }
  return { project: next, matched };
}
