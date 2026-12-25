/* 1.31.0 — the Vault, from Iron Ledger v9.24 (his son's app; vault.py): what is rare and really happened in his own finished games, and his sixteen pieces.
   Milestones: each found by playing the game through; the three about play (a clean win, a win from lost, a draw from lost) need the game's review and
   say so. Nothing is given for turning up or for playing often, and none is worth more than another: each says what it is, when it first happened, and in how
   many of his games. Pieces: followed from their starting squares through every game (a promoted pawn goes on as the pawn it was): what each has taken, how
   far it has gone, how often it was lost, the mates it gave. White's and Black's king's knight are one piece here.
   A game is read once and its row kept on the phone (KEY). Checked against vault.py's own answers: tools/vault_check.mjs. */
import { Chess } from "../vendor/chess.js";

export const VAULT = { cleanMoves: 20, cliffCp: 500, edgeCp: 1000, longMoves: 100, quickMoves: 10, queenPlies: 16 }, KEY = "ilc-vault", ROWS = 1;   // Iron Ledger's numbers (config.py VAULT_*); ROWS: a new count of the rows when their reading changes
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
/* id · its emblem · its name · what it is */
export const MILESTONES = [["smothered", "knight", "Smothered mate", "A knight mates a king shut in by its own pieces"], ["kingwalk", "king", "The king walks", "Mate, with your own king on the fifth rank or further"],
  ["queengiven", "queen", "The queen for mate", `Give up your queen, and mate within ${VAULT.queenPlies / 2} moves`], ["down", "scales", "A queen down, and won", "Win after being nine points of pieces behind"],
  ["doublemate", "swords", "Mate with a double check", "Two pieces give the last check at once"], ["pawnmate", "pawn", "Mate with a pawn", "A pawn gives the last check"], ["epmate", "wand", "Mate in passing", "The last move is a pawn taken in passing"],
  ["castlemate", "rook", "Mate by castling", "Castling gives the last check"], ["under", "mask", "Not a queen", "Promote to a knight, a bishop or a rook, and win"], ["queens", "crown", "Two queens", "Win with two queens on the board at once"],
  ["pawns", "shield", "All eight home", `Win in ${VAULT.cleanMoves} moves or more with all eight of your pawns still there`], ["quick", "zap", `Mate by move ${VAULT.quickMoves}`, `The game over in ${VAULT.quickMoves} moves`],
  ["long", "hourglass", `${VAULT.longMoves} moves`, `A game of ${VAULT.longMoves} moves or more, not lost`], ["clean", "laurel", "Nothing to mark", `Win in ${VAULT.cleanMoves} moves or more without an inaccuracy (from the review)`],
  ["cliff", "flame", "Back from the edge", `Win after Stockfish had you ${VAULT.cliffCp / 100} pawns behind (from the review)`], ["edge", "heart", "Not lost yet", `Draw after it had you ${VAULT.edgeCp / 100} pawns behind (from the review)`]];
export const ROLES = [["a", "rook", "Queen's rook"], ["b", "knight", "Queen's knight"], ["c", "bishop", "Queen's bishop"], ["d", "queen", "Queen"], ["e", "king", "King"], ["f", "bishop", "King's bishop"], ["g", "knight", "King's knight"], ["h", "rook", "King's rook"],
  ..."abcdefgh".split("").map((f) => [f + "p", "pawn", `${f}-pawn`])];

const file = (sq) => sq.charCodeAt(0) - 97, rank = (sq) => Number(sq[1]) - 1, name = (f, r) => String.fromCharCode(97 + f) + (r + 1), far = (a, b) => Math.max(Math.abs(file(a) - file(b)), Math.abs(rank(a) - rank(b)));
const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const around = (sq) => { const out = []; for (let f = -1; f < 2; f++) for (let r = -1; r < 2; r++) { const x = file(sq) + f, y = rank(sq) + r; if ((f || r) && x >= 0 && x < 8 && y >= 0 && y < 8) out.push(name(x, y)); } return out; };
const kingOf = (c, col) => { for (const row of c.board()) for (const p of row) if (p && p.type === "k" && p.color === col) return p.square; return null; };

/* One game: { won, found: { milestone: ply }, pieces: { role: [taken, their worth, squares gone, lost, mates] }, std, rep } or null.
   g: a game kept on the phone (pgn, me: "w" | "b", result); rep: its review ({ moves: [{ color, label, cpBefore, cpAfter }] }) or null */
export function row(g, rep = null) {
  const score = { "1-0": 1, "0-1": 0, "1/2-1/2": .5 }[g.result], side = g.me; if (score === undefined || !side) return null;
  const full = new Chess(); try { full.loadPgn(g.pgn || ""); } catch { return null; } const moves = full.history({ verbose: true }); if (!moves.length) return null;
  const mine = side === "w" ? score : 1 - score, won = mine === 1, std = moves[0].before === START, found = {}, stats = Object.fromEntries(ROLES.map(([r]) => [r, [0, 0, 0, 0, 0]])), who = {}, foe = side === "w" ? "b" : "w";
  if (std) ROLES.forEach(([r], i) => { who[name(i % 8, i < 8 ? (side === "w" ? 0 : 7) : side === "w" ? 1 : 6)] = r; });
  const take = (sq) => { const r = who[sq]; delete who[sq]; return r; };
  let behind = 0, gave = 0, under = 0, queens = 0, ply = 0;
  for (const mv of moves) {
    ply++; const his = mv.color === side, ep = mv.flags.includes("e"), castle = /[kq]/.test(mv.flags), took = castle ? null : mv.captured || null, at = ep ? name(file(mv.to), rank(mv.from)) : mv.to;
    if (his) {
      const r = take(mv.from); if (r) { who[mv.to] = r; stats[r][2] += far(mv.from, mv.to); if (took) { stats[r][0]++; stats[r][1] += VALUE[took]; } }
      if (castle && std) { const k = file(mv.to) > 4, rf = name(k ? 7 : 0, rank(mv.to)), rt = name(k ? 5 : 3, rank(mv.to)), x = take(rf); if (x) { who[rt] = x; stats[x][2] += far(rf, rt); } }
      if (mv.promotion && mv.promotion !== "q") under = under || ply;
    } else if (took) { const r = take(at); if (r) stats[r][3]++; if (took === "q") gave = ply; }
    if (his && took === "q" && gave && ply - gave <= 2) gave = 0;                          // queens traded, not given
    const n = { w: { q: 0, all: 0 }, b: { q: 0, all: 0 } }; for (const ch of mv.after.split(" ")[0]) { const t = ch.toLowerCase(), v = VALUE[t]; if (v === undefined) continue; const c = n[ch === t ? "b" : "w"]; c.all += v; if (t === "q") c.q++; }
    behind = n[foe].all - n[side].all >= 9 ? behind + 1 : 0; if (behind >= 4 && !found.down) found.down = ply; if (!queens && n[side].q >= 2) queens = ply;
  }
  const last = moves[moves.length - 1], b = new Chess(last.after), move = (ply + 1) >> 1;
  if (b.isCheckmate() && last.color === side) {
    const castle = /[kq]/.test(last.flags), giver = castle ? "k" : b.get(last.to).type, king = kingOf(b, foe), checks = b.attackers(king, side), r = who[last.to]; if (r) stats[r][4]++;
    if (giver === "n" && checks.length === 1 && around(king).every((s) => { const p = b.get(s); return p && p.color === foe; })) found.smothered = ply;
    if (checks.length >= 2) found.doublemate = ply; if (giver === "p") found[last.flags.includes("e") ? "epmate" : "pawnmate"] = ply; if (castle) found.castlemate = ply;
    const own = rank(kingOf(b, side)); if ((side === "w" ? own : 7 - own) >= 4) found.kingwalk = ply;
    if (std && move <= VAULT.quickMoves) found.quick = ply; if (gave && ply - gave <= VAULT.queenPlies) found.queengiven = gave;
  }
  if (won) {
    if (under) found.under = under; if (queens) found.queens = queens;
    if (std && move >= VAULT.cleanMoves && last.after.split(" ")[0].split(side === "w" ? "P" : "p").length === 9) found.pawns = ply;
  } else delete found.down;
  if (move >= VAULT.longMoves && mine > 0) found.long = ply;
  if (rep && rep.moves && rep.moves.length) {
    const col = side === "w" ? "white" : "black", ms = rep.moves.filter((m) => m.color === col), cps = [rep.moves[0].cpBefore, ...rep.moves.map((m) => m.cpAfter)].map((cp, i) => [Number.isFinite(cp) ? cp * (side === "w" ? 1 : -1) : 0, i]), worst = cps.reduce((a, x) => (x[0] < a[0] ? x : a));
    if (won && ms.length >= VAULT.cleanMoves && !ms.some((m) => ["inaccuracy", "mistake", "blunder"].includes(m.label))) found.clean = ply;
    if (won && worst[0] <= -VAULT.cliffCp) found.cliff = worst[1]; if (mine === .5 && worst[0] <= -VAULT.edgeCp) found.edge = worst[1];
  }
  return { won, found, pieces: std ? Object.fromEntries(Object.entries(stats).filter(([, v]) => v.some(Boolean))) : {}, std, rep: !!rep };
}

const load = () => { try { const k = JSON.parse(localStorage.getItem(KEY)); return k && k.v === ROWS ? k.rows : {}; } catch { return {}; } };
const save = (rows) => { try { localStorage.setItem(KEY, JSON.stringify({ v: ROWS, rows })); } catch { /* full: read again next time */ } };
/* The whole Vault from the games kept on the phone. report(at) → the game's review or null; step(done, of) between slices, so a page with 500 games never stands still */
export async function build(games, report, step = () => {}) {
  const kept = load(), rows = {}, todo = []; for (const g of games) { const rep = !!report(g.at), k = kept[g.at]; if (k && k.rep === rep) rows[g.at] = k; else todo.push(g); }
  let t = performance.now(), n = 0;
  for (const g of todo) { const r = row(g, report(g.at)); if (r) rows[g.at] = r; n++; if (performance.now() - t > 40) { step(n, todo.length); await new Promise((ok) => setTimeout(ok)); t = performance.now(); } }
  if (todo.length || Object.keys(kept).length !== Object.keys(rows).length) save(rows);
  const order = games.filter((g) => rows[g.at]).sort((a, b) => a.at - b.at), mark = (g, id) => ({ at: g.at, ply: rows[g.at].found[id], opp: String(g.opp).split(" · ")[0], mode: g.mode });
  const milestones = MILESTONES.map(([id, emblem, title, what]) => { const has = order.filter((g) => id in rows[g.at].found); return { id, emblem, name: title, what, times: has.length, first: has.length ? mark(has[0], id) : null, last: has.length > 1 ? mark(has[has.length - 1], id) : null }; });
  const std = order.filter((g) => rows[g.at].std), pieces = ROLES.map(([r, emblem, title]) => {
    const got = std.map((g) => [g, rows[g.at].pieces[r] || [0, 0, 0, 0, 0]]), sum = (i) => got.reduce((a, [, v]) => a + v[i], 0), best = got.reduce((a, x) => (!a || x[1][0] > a[1][0] || (x[1][0] === a[1][0] && x[1][1] > a[1][1]) ? x : a), null);
    return { id: r, emblem, name: title, took: sum(0), worth: sum(1), gone: sum(2), lost: sum(3), mates: sum(4), best: best && best[1][0] ? { at: best[0].at, took: best[1][0], opp: String(best[0].opp).split(" · ")[0] } : null };
  });
  return { games: order.length, played: std.length, reviewed: order.filter((g) => rows[g.at].rep).length, milestones, pieces };
}
