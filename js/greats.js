/* 1.33.0 — the great players as opponents, from Iron Ledger v9.58 (his son's app). Everything here is measured on a player's own recorded games: the
   openings he played, and which of Stockfish's best moves he chose. In a game he plays his own opening while Stockfish finds nothing against it, then
   chooses among Stockfish's best moves by his own weights, never one further below the best than he allowed himself. A likeness: the engine sees the
   tactics, the choices are his. js/greats-data.js holds what the hall shows; vendor/greats/<id>.json is fetched when he is first played, and kept. */
import { attackers, attacks, features, noiseCp, pieces, sqi, strengthNodes } from "./personality.js";
import { Chess } from "../vendor/chess.js";
import { PERSONALITY } from "./config.js";
import { GREATS } from "./greats-data.js";
import * as engine from "./engine.js";
const TEMPER = 0.35;                                         // his measured unevenness, turned down by this in play (config.GREAT_TEMPER)
const MEN = { knight: "n", bishop: "b", rook: "r", queen: "q", king: "k" }, PRICE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const MOST_PAWNS = 5, AHEAD_CP = 100;                        // no more than this many pawns' worth given up or won along the line; from here on he is winning (greats.MOST_PAWNS, AHEAD_CP)
const profiles = new Map();
async function profile(gid) {
  if (!profiles.has(gid)) {
    const r = await fetch(`vendor/greats/${gid}.json`); if (!r.ok) throw new Error(`${GREATS[gid].name}'s games couldn't be fetched (${r.status})`);
    const p = await r.json(); p.book = new Map(p.book.split(";").map((x) => { const i = x.indexOf(":"); return [x.slice(0, i), x.slice(i + 1)]; })); profiles.clear(); profiles.set(gid, p);
  }
  return profiles.get(gid);
}
/* a position's key in the book: its pieces, whose move it is and the castling left */
export function key(fen) {
  const s = fen.split(" ").slice(0, 3).join(" "); let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
export const bookAt = (p, fen) => (p.book.get(key(fen)) || "").split(" ").filter(Boolean).map((x) => { const m = /^([a-h][1-8][a-h][1-8])(?:([qrbn]),)?(\d+)$/.exec(x); return [m[1] + (m[2] || ""), Number(m[3])]; });
export function bookMove(p, fen, lines, rng = Math.random) {
  const seen = new Map(lines.map((l) => [l.uci, l.cp])), floor = lines[0].cp - p.slack, worst = lines[lines.length - 1].cp, ok = bookAt(p, fen).filter(([u]) => (seen.has(u) ? seen.get(u) : worst) >= floor);
  let at = rng() * ok.reduce((n, [, k]) => n + k, 0); for (const [u, n] of ok) { at -= n; if (at < 0) return u; } return ok.length ? ok[ok.length - 1][0] : null;
}
/* What a move does: the counts of personality.features, and greats.features' own beside them (the same names, the same sums). line: Stockfish's line, this move
   first; best: how good the position is for him, in centipawns; kept: this position's own, so what stood before the move is counted once for all its moves. */
const other = (c) => (c === "w" ? "b" : "w");
const worthOf = (m, me) => [...m.values()].reduce((n, p) => n + (p.color === me ? 1 : -1) * PRICE[p.type], 0);
function held(m, side) { const hit = new Set(); for (const [s, p] of m) if (p.color === side) for (const x of attacks(m, s)) hit.add(x); let n = 0; for (const [s, p] of m) if (p.color !== side && p.type !== "k" && hit.has(s)) n++; return n; }
export function doing(fen, uci, last = "", line = [uci], best = 0, kept = {}) {
  const f = features(fen, uci), c = new Chess(fen), me = c.turn(), b = kept.men || (kept.men = pieces(c)), from = sqi(uci), to = sqi(uci.slice(2, 4)), man = b.get(from).type, took = b.has(to) ? b.get(to).type : "";
  if (kept.pressing === undefined) Object.assign(kept, { pressing: held(b, me), pressed: held(b, other(me)), worth: worthOf(b, me) });
  const up = (s) => (me === "w" ? s >> 3 : 7 - (s >> 3)), file = to & 7, pawn = man === "p", big = "nbr".includes(man), mv = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }), a = pieces(c), n = (x) => (x ? 1 : 0);
  for (const [k, t] of Object.entries(MEN)) f[k] = n(man === t);
  const trade = big && took && PRICE[took] === PRICE[man], offer = !took && (big || man === "q") && attackers(a, other(me), to).some((s) => PRICE[a.get(s).type] === PRICE[man]) && attackers(a, me, to).length > 0;
  Object.assign(f, { recapture: n(last && f.capture && last.slice(2, 4) === uci.slice(2, 4)), retreat: n(!pawn && up(to) < up(from)), trade: n(trade), offer: n(offer), ahead_trade: n(best >= AHEAD_CP && (trade || offer || f.queen_trade)),
    space: n(pawn && up(to) >= 4), flank: n(pawn && [0, 1, 6, 7].includes(file)), heart: n(pawn && (file === 3 || file === 4)), bishop_knight: n(man === "b" && took === "n"), knight_bishop: n(man === "n" && took === "b"),
    pressing: held(a, me) - kept.pressing, pressed: held(a, other(me)) - kept.pressed, king_late: n(man === "k" && ![...b.values()].some((p) => p.type === "q")), castle_long: n(mv.flags.includes("q")),
    outpost: n(man === "n" && up(to) >= 4 && attackers(a, me, to).some((s) => a.get(s).type === "p")), open_file: n(man === "r" && ![...b].some(([s, p]) => p.color === me && p.type === "p" && (s & 7) === file)) });
  for (const u of line.slice(1)) { try { c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { break; } }
  const change = worthOf(pieces(c), me) - kept.worth; f.invest = Math.min(MOST_PAWNS, Math.max(0, -change)); f.gain = Math.min(MOST_PAWNS, Math.max(0, change)); return f;
}
export const lean = (p, f) => Object.entries(f).reduce((n, [k, v]) => n + (p.weights[k] || 0) * v, 0);
export const worth = (p, loss) => -(Math.sqrt(Math.max(0, loss)) + p.line * loss);
export function choose(fen, lines, p, elo, last = "", rng = Math.random) {
  const spread = noiseCp(elo), gauss = () => { let u = 0; while (!u) u = rng(); return spread * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng()); }, rows = lines.filter((l) => l.cp >= lines[0].cp - p.slack - spread);
  const seen = rows.map((l) => l.cp + (spread ? gauss() : 0)), top = Math.max(...seen), heat = TEMPER * p.heat, luck = () => -Math.log(-Math.log(Math.min(1 - 1e-12, Math.max(1e-12, rng()))));
  const kept = {}, value = rows.map((l, i) => worth(p, top - seen[i]) + lean(p, doing(fen, l.uci, last, l.line, lines[0].cp, kept)) + heat * luck()); return rows[value.indexOf(Math.max(...value))].uci;
}
/* his move (UCI) here */
export async function move(o, moves, fen) {
  const elo = Math.max(PERSONALITY.eloMin, Math.min(PERSONALITY.eloMax, o.rating)), [p, lines] = await Promise.all([profile(o.great), engine.lines(fen, { multipv: PERSONALITY.lines, nodes: strengthNodes(elo) })]);
  if (!lines.length) throw new Error("the engine found no move"); return bookMove(p, fen, lines) || choose(fen, lines, p, elo, moves[moves.length - 1] || "");
}
