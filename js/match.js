/* One game in progress, whoever the opponent is. The opponent is a "side": the computer (engine.js) or a friend's phone
   (friend.js). Every move is checked by the rules (chess.js) before it is played, on both phones. */
import { Chess } from "../vendor/chess.js";
import * as engine from "./engine.js";
import { ALL_OPPONENTS } from "./config.js";
import * as greats from "./greats.js";
import { greatBy } from "./greats-who.js";
import * as maia from "./maia.js";
import * as maia3 from "./maia3.js";
import * as guard from "./guard.js";
import { addGame, setCurrent, beat } from "./store.js";
import { kindOf } from "./rating.js";
import { record } from "./log.js";
import { freshClock, clkComment } from "./gameclock.js";

export function newMatch({ mode, me, oppId = null, code = null, ladder = false, hc = null, moves = [], startedAt = Date.now(), result = null, oppName = "", takebacks = 0, tc = "", clock = null }) {
  const chess = new Chess();
  const ok = [];
  for (const u of moves) { try { chess.move(uciObj(u)); ok.push(u); if (clock?.log?.[ok.length - 1] != null) chess.setComment(clkComment(clock.log[ok.length - 1])); } catch { record("game", `a saved move didn't fit the rules: ${u}`); break; } }
  return { mode, me, oppId, code, ladder, hc, moves: ok, startedAt, result, oppName, takebacks, tc, clock: clock || freshClock(tc), chess, listeners: [] };   // 1.31.0: a clock against the computer (js/gameclock.js)
}
export function uciObj(u) { return { from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }; }
export function opponent(m) { return ALL_OPPONENTS.find((o) => o.id === m.oppId) || greatBy(m.oppId); }      // 1.33.0: or a great player
export function oppLabel(m) {
  if (m.mode === "friend") return m.oppName || "Your friend";
  const o = opponent(m); return o ? `${o.name}${o.great ? " (simulation)" : ""} · ${o.rating}` : "The computer";
}
export function lastMove(m) { const h = m.chess.history({ verbose: true }); return h.length ? h[h.length - 1] : null; }
export function myTurn(m) { return !m.result && m.chess.turn() === m.me; }

function snapshot(m) { const { chess, listeners, ...keep } = m; return keep; }
export function persist(m) { if (m.mode === "computer") setCurrent(m.result ? null : snapshot(m)); }

/* Plays a move from either side; returns the move or null when the rules refuse it. */
export function play(m, mv) {
  if (m.result) return null;
  let done; try { done = m.chess.move(mv); } catch { return null; }
  if (!done) return null;
  m.moves.push(done.from + done.to + (done.promotion || ""));
  if (m.clock) { m.clock[done.color] += m.clock.inc * 1000; m.clock.log[m.moves.length - 1] = Math.round(m.clock[done.color]); m.chess.setComment(clkComment(m.clock[done.color])); }   // 1.31.0: the increment, and this move's clock in the game's own text
  const r = outcome(m.chess); if (r) finish(m, r.result, r.why);
  persist(m); m.listeners.forEach((fn) => fn("move", done)); return done;
}
/* 1.30.0: his last move taken back, and the computer's answer with it. Only in Play the Computer, on his own turn; The Ladder and the Hardcore
   ladders have none. The game is kept as any other, but one with a take-back isn't counted in his rating or as an opponent beaten. */
export function canTakeBack(m) { return m.mode === "computer" && !m.ladder && !m.hc && myTurn(m) && m.moves.length >= 2; }
export function takeBack(m) {
  if (!canTakeBack(m)) return false;
  m.chess.undo(); m.chess.undo(); m.moves.splice(-2); m.takebacks = (m.takebacks || 0) + 1; if (m.clock) m.clock.log.length = m.moves.length;
  persist(m); m.listeners.forEach((fn) => fn("back")); return true;
}
export function outcome(c) {
  if (c.isCheckmate()) return { result: c.turn() === "w" ? "0-1" : "1-0", why: "checkmate" };
  if (c.isStalemate()) return { result: "1/2-1/2", why: "stalemate" };
  if (c.isInsufficientMaterial()) return { result: "1/2-1/2", why: "not enough pieces to mate" };
  if (c.isThreefoldRepetition()) return { result: "1/2-1/2", why: "the same position three times" };
  if (c.isDraw()) return { result: "1/2-1/2", why: "the fifty-move rule" };
  return null;
}
export function finish(m, result, why) {
  if (m.result) return;
  m.result = result; m.why = why;
  const mine = result === "1/2-1/2" ? "draw" : result === "*" ? "off" : (result === "1-0") === (m.me === "w") ? "win" : "loss";
  m.mine = mine;
  if (m.ladder && mine === "win") beat(m.oppId);
  const pgnHead = { White: m.me === "w" ? "You" : oppLabel(m), Black: m.me === "b" ? "You" : oppLabel(m), Result: result, Date: new Date(m.startedAt).toISOString().slice(0, 10).replace(/-/g, "."), ...(m.clock ? { TimeControl: m.tc } : {}) };
  for (const [k, v] of Object.entries(pgnHead)) m.chess.setHeader(k, v);
  const o = opponent(m);                                    // v1.4: the kind and rating kept for the Profile (friends: none)
  if (!m.booked) addGame({ at: Date.now(), mode: m.mode, opp: oppLabel(m), me: m.me, result, why, mine, moves: m.moves.length, pgn: m.chess.pgn(),
    ...(o ? { oppId: o.id, oppRating: o.rating, kind: kindOf(o) } : {}), ladder: !!m.ladder, ...(m.hc ? { hc: m.hc } : {}), ...(m.takebacks ? { takebacks: m.takebacks } : {}) });
  persist(m); m.listeners.forEach((fn) => fn("end", { result, why, mine }));
}

/* The computer's turn: asks the engine, then plays its answer. */
/* 1.13.0: the opponent's move (UCI) for a position — its own engine: a style, the guard, Maia-3, Maia or Stockfish. Shared with
   Blindfold, whose games aren't saved. */
export async function opponentMove(o, moves, fen) {
  if (o && o.great) return greats.move(o, moves, fen);
  return o && o.style ? (await engine.styledMove(fen, o.style, o.rating)).uci
    : o && o.guard ? (await guard.guardMove(moves, o.rating)).uci : o && o.m3 ? await maia3.move(moves, o.rating)
    : o && o.maia ? await maia.move(moves, o.rating) : await engine.move(fen, o);
}
export async function computerReply(m) {
  if (m.mode !== "computer" || m.result || m.chess.turn() === m.me) return null;
  const o = opponent(m), fen = m.chess.fen();
  try {
    const u = await opponentMove(o, m.moves, fen);
    if (m.hold) await m.hold(u);                                   // 1.31.0: against a clock the computer may take its time, as a person does (js/screens/game.js)
    if (m.chess.fen() !== fen || m.result) return null;            // he took back or resigned meanwhile
    return play(m, uciObj(u));
  } catch (e) { record("engine", e.message); m.listeners.forEach((fn) => fn("error", e)); return null; }
}
