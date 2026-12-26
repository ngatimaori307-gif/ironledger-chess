/* 1.26.0 — from Iron Ledger v8.77 (his son's app): the opponents' portraits, his son's own pictures (img/portraits). An opponent with two shows
   the first until the endgame and the second in it; with three, one each for the opening, the middlegame and the endgame. A picture
   that can't be fetched is taken away and the name stands alone. */
import { esc } from "./screens/ui.js";
const PORTRAIT_VALUE = { q: 9, r: 5, b: 3, n: 3 };
const PORTRAIT_END = 26, PORTRAIT_MID = 54, PORTRAIT_MID_MOVE = 12;   // Iron Ledger's config: both sides' pieces added, and the move
const DIR = "img/portraits/", PICTURES = 2, OTHERS = {"furnace-count": 1, "the-forge-king": 1, "the-juggernaut": 1, "the-mirror-queen": 1, "the-stand-in": 1, "the-understudy": 3};   // how many pictures an opponent has
const slug = (name) => String(name).replace(/\s*\(.*$/, "").toLowerCase().normalize("NFD").replace(/[^a-z0-9 -]/g, "").trim().replace(/ +/g, "-");
const NAMES = new Set(["aldric-the-steward", "bent-nail", "brass-sentry", "bren-the-blacksmith", "bronze-guard", "chain-baron", "copper-page", "dull-blade", "elowen-the-merchant", "forge-marshal", "furnace-count", "garrick-the-sergeant", "hammer-duke", "iron-knight", "iron-squire", "isolde-the-scribe", "loose-rivet", "mara-the-weaver", "odo-the-miller", "pip-the-stable-boy", "rusty-hinge", "seraphine-the-court-champion", "steel-captain", "steel-warden", "tam-the-baker", "the-anvil", "the-changeling", "the-colossus", "the-copyist", "the-doppelganger", "the-double", "the-duellist", "the-echo", "the-engine", "the-forge-king", "the-grand-tactician", "the-impostor", "the-iron-prince", "the-juggernaut", "the-leviathan", "the-looking-glass", "the-mimic", "the-mirror-king", "the-mirror-knight", "the-mirror-queen", "the-parrot", "the-shadow-pupil", "the-stand-in", "the-steel-queen", "the-strategist", "the-understudy", "tin-soldier"]);
function portraitPhase(fen) {                                         // 0 opening · 1 middlegame · 2 endgame
  const parts = String(fen || "").split(" "), board = parts[0] || "", move = +parts[5] || 1;
  let material = 0; for (const c of board.toLowerCase()) material += PORTRAIT_VALUE[c] || 0;
  if (!board) return 0;
  if (material <= PORTRAIT_END) return 2;
  return material < PORTRAIT_MID || move >= PORTRAIT_MID_MOVE ? 1 : 0;
}
export function portraitPick(list, fen) {
  if (!list || !list.length) return "";
  const phase = portraitPhase(fen);
  return list.length === 2 ? list[phase === 2 ? 1 : 0] : list[Math.min(phase, list.length - 1)];
}
/** The opponent's picture as HTML ("" when he has none): size in px, fen for the part of the game. */
export function portrait(name, size, fen = "") {
  const k = slug(name); if (!NAMES.has(k)) return "";
  const n = OTHERS[k] || PICTURES, list = Array.from({ length: n }, (_, i) => `${DIR}${k}-${i + 1}.jpg`);
  return `<img class="portrait" src="${portraitPick(list, fen)}" width="${size}" height="${size}" alt="${esc(name)}" decoding="async">`;
}
/** 1.31.0: that picture's address ("" when he has none), and his outline cut from it (tools/portrait_cut.py of Iron Ledger), for js/arena.js. */
export function pictureOf(name, fen = "") {
  const k = slug(name); return NAMES.has(k) ? portraitPick(Array.from({ length: OTHERS[k] || PICTURES }, (_, i) => `${DIR}${k}-${i + 1}.jpg`), fen) : "";
}
export const cutOf = (pic) => pic.replace(DIR, `${DIR}cut/`).replace(/\.jpg$/, ".png");
/* every picture has its opponent and every opponent his picture (tools/portrait_check.mjs) */
export const hasPortrait = (name) => NAMES.has(slug(name)), portraitNames = NAMES;
if (typeof document !== "undefined") document.addEventListener("error", (e) => { const t = e.target; if (t && t.classList && t.classList.contains("portrait")) t.remove(); }, true);
