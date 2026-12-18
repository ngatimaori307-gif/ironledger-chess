/* 1.29.0 — his own repertoire, from Iron Ledger's repertoire trainer (trainer.py, Train → Repertoire: "Not in your tree. You play … here.").
   Iron Ledger trains its owner on the repertoire books he built from his games; here the book is written from the games his dad played on
   this phone, nothing else: for each colour, every position in the first REPERTOIRE.plies plies where it was his move, and the move he
   played there most often (ties: the one that scored best, then the latest). A position needs REPERTOIRE.minTimes games to count as his.
   Each one is a card, drilled like My mistakes (FSRS-4.5, js/fsrs.js): the moves that led there are shown, he plays his move. */
import { Chess } from "../vendor/chess.js";
import { REPERTOIRE } from "./config.js";

const SCORE = { win: 1, draw: 0.5, loss: 0 };
export const posKey = (fen) => fen.split(" ").slice(0, 4).join(" ");   // pieces, side, castling, en passant: the same position by any order

/** games (store.games()) → [{ id, me, fen, san, uci, times, score, line: [san…], seen }] — his move in each position he has reached
 *  REPERTOIRE.minTimes times or more with that colour, the earliest positions first. */
export function repertoire(all) {
  const at = new Map();                                                // key → { me, fen, line, moves: Map(san → {n, pts, last, uci}) }
  for (const g of all) {
    if (g.me !== "w" && g.me !== "b") continue;
    let sans; try { const c = new Chess(); c.loadPgn(g.pgn || ""); sans = c.history(); } catch { continue; }
    const c = new Chess();
    for (let i = 0; i < Math.min(sans.length, REPERTOIRE.plies); i++) {
      const fen = c.fen(), mine = (c.turn() === "w") === (g.me === "w");
      let m; try { m = c.move(sans[i]); } catch { break; }
      if (!mine) continue;
      const key = g.me + "|" + posKey(fen);
      if (!at.has(key)) at.set(key, { me: g.me, fen, line: sans.slice(0, i), moves: new Map(), seen: 0 });
      const e = at.get(key); e.seen++;
      const s = e.moves.get(m.san) || { n: 0, pts: 0, last: 0, uci: m.from + m.to + (m.promotion || "") };
      s.n++; s.pts += SCORE[g.mine] ?? 0.5; s.last = Math.max(s.last, g.at || 0); e.moves.set(m.san, s);
    }
  }
  const out = [];
  for (const [key, e] of at) {
    if (e.seen < REPERTOIRE.minTimes) continue;
    const [san, s] = [...e.moves.entries()].sort((a, b) => b[1].n - a[1].n || b[1].pts / b[1].n - a[1].pts / a[1].n || b[1].last - a[1].last)[0];
    out.push({ id: key, me: e.me, fen: e.fen, san, uci: s.uci, times: s.n, seen: e.seen, score: s.pts / s.n, line: e.line,
      others: [...e.moves.keys()].filter((x) => x !== san) });
  }
  return out.sort((a, b) => a.line.length - b.line.length || (a.me < b.me ? -1 : 1));
}
/** the moves that led here, as 1. e4 e5 2. Nf3 … */
export function lineText(line) {
  return line.map((s, i) => (i % 2 ? s : `${i / 2 + 1}.${s}`)).join(" ") || "the starting position";
}
