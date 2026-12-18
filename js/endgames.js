/* 1.29.0 — Iron Ledger's classic ten (endtrain.py EXERCISES) and its judge (endtrain.judge), with no page in them: js/screens/endgames.js
   shows them, tools/endgames_check.mjs checks the judge. */
import { ENDGAMES } from "./config.js";

// id, title, FEN, your colour, goal, success, what it teaches (Iron Ledger endtrain.py, word for word)
export const EXERCISES = [
  ["kqk", "Queen mate", "8/8/8/4k3/8/8/8/3QK3 w - - 0 1", "white", "win", "mate", "Box the king with the queen a knight's move away, then bring your king."],
  ["krk", "Rook mate", "8/8/8/4k3/8/8/8/R3K3 w - - 0 1", "white", "win", "mate", "Cut the king off with the rook, use the opposition, shrink the box."],
  ["kbbk", "Two bishops mate", "8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1", "white", "win", "mate", "Bishops side by side make a wall; drive the king to a corner."],
  ["kbnk", "Bishop and knight mate", "8/8/8/4k3/8/8/8/1N2KB2 w - - 0 1", "white", "win", "mate", "Mate only in a corner of the bishop's colour (h1 or a8 here) — the W manoeuvre."],
  ["kpk-opp", "Take the opposition", "8/8/4k3/8/4K3/4P3/8/8 b - - 0 1", "white", "win", "promote", "Black moves first. Keep the opposition and walk the king in front of the pawn."],
  ["kpk-hold", "Hold king against pawn", "8/8/4k3/8/4K3/4P3/8/8 w - - 0 1", "black", "draw", "hold", "White moves first. Keep the opposition in front of the pawn."],
  ["lucena", "Lucena — build a bridge", "1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1", "white", "win", "promote", "Cut the king off, bring the rook to the 4th rank, then shield your king from checks."],
  ["philidor", "Philidor — third-rank defence", "4k3/8/1r6/4PK2/8/8/8/R7 b - - 0 1", "black", "draw", "hold", "Keep the rook on the 6th rank until the pawn advances, then check from behind."],
  ["kqkr", "Queen against rook", "8/8/2k5/8/8/3KQ3/8/5r2 w - - 0 1", "white", "win", "mate", "Force the Philidor position, then use zugzwang to separate king and rook."],
  ["wrongb", "Wrong bishop — hold the draw", "7k/8/6K1/7P/8/8/8/3B4 w - - 0 1", "black", "draw", "hold", "White moves first. The bishop can't cover h8: stay in the corner."],
].map(([id, title, fen, colour, goal, success, hint]) => ({ id, title, fen, colour, goal, success, hint }));
/** endtrain.judge: { done, solved, why, mine } for this exercise after these moves (chess.js game c) */
export function judge(e, c, startTurn) {
  const me = e.colour[0], plies = c.history().length, mine = Math.floor((plies + (startTurn === me ? 1 : 0)) / 2);
  if (c.isCheckmate()) return { done: true, solved: c.turn() !== me, why: "checkmate", mine };
  if (c.isDraw()) return { done: true, solved: e.goal === "draw", why: c.isStalemate() ? "stalemate" : c.isInsufficientMaterial() ? "insufficient material" : c.isThreefoldRepetition() ? "repetition" : "the 50-move rule", mine };
  const last = c.history({ verbose: true }).at(-1);
  if (e.success === "promote" && last && last.promotion && last.color === me) return { done: true, solved: true, why: "promoted", mine };
  if (e.success === "hold" && mine >= ENDGAMES.holdMoves) return { done: true, solved: true, why: `held for ${ENDGAMES.holdMoves} moves`, mine };
  if (e.goal === "win" && mine >= ENDGAMES.maxMoves) return { done: true, solved: false, why: `not won in ${ENDGAMES.maxMoves} moves`, mine };
  return { done: false, mine };
}

