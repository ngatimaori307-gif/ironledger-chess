/* 1.31.0 — clocks in a game against the computer, from Iron Ledger v9.21 (his son's app). The clocks start once each side has made a move, stop while
   the app isn't on the screen or the board has been left, and are kept with the game, so a closed app costs nothing. The computer answers at once, or
   takes its time as a person does (Me → Against a clock, the computer). A side out of time loses, unless the other has nothing left to mate with. Each
   move's clock goes into the game's own text ([%clk], TimeControl). Never in a game against a person: there both phones would have to agree on the time.
   The match (match.js) holds it: m.tc and m.clock = { w, b: ms left, base, inc: seconds, log: the mover's clock after each move }. */
import { CLOCK, CLOCKS } from "./config.js";

export const clockName = (tc) => (CLOCKS.find(([k]) => k === tc) || CLOCKS[0])[1];
/** The clock of a new game, or null for none: "300+3" = five minutes and three seconds a move. */
export function freshClock(tc) { const m = /^(\d+)\+(\d+)$/.exec(tc || ""); return m ? { base: +m[1], inc: +m[2], w: m[1] * 1000, b: m[1] * 1000, log: [] } : null; }
export const other = (s) => (s === "w" ? "b" : "w");
export const running = (m) => !!m.clock && !m.result && m.moves.length >= CLOCK.fromPly;
/** 312400 → "5:12"; under ten seconds the tenths too. */
export function clockText(ms) {
  if (ms < CLOCK.tenthsMs) return `0:0${(Math.floor(ms / 100) / 10).toFixed(1)}`;
  const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), mm = Math.floor(s / 60) % 60, ss = String(s % 60).padStart(2, "0"); return h ? `${h}:${String(mm).padStart(2, "0")}:${ss}` : `${mm}:${ss}`;
}
/** For the game's text, as every chess program writes it: 0:05:12 */
export const clkComment = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `[%clk ${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}]`; };

/** Could this side still give mate at all? The rules' own test: a pawn, rook or queen; or a knight or bishop with help. */
export function canMate(fen, side) {
  const own = (c) => (c === c.toUpperCase()) === (side === "w"), all = [...fen.split(" ")[0]].filter((c) => /[a-z]/i.test(c)), my = all.filter(own).map((c) => c.toLowerCase()), his = all.filter((c) => !own(c)).map((c) => c.toLowerCase());
  if (my.some((c) => "prq".includes(c))) return true; const knights = my.filter((c) => c === "n").length, bishops = my.filter((c) => c === "b").length;
  if (knights) return my.length > 2 || his.some((c) => "pnbr".includes(c));
  if (!bishops) return false;
  const shades = new Set(); fen.split(" ")[0].split("/").forEach((row, y) => { let x = 0; for (const c of row) { if (/\d/.test(c)) x += +c; else { if (/b/i.test(c)) shades.add((x + y) % 2); x++; } } });
  return shades.size > 1 || [...my, ...his].some((c) => c === "p" || c === "n");
}
/** The computer's thinking time as a person's: most moves half to twice the usual one for this clock, the opening and a taking back quicker, never near its flag. */
export function pace({ base, inc, left, ply, took, rnd = Math.random }) {
  const P = CLOCK.pace, usual = base * 1000 / P.moves + inc * 1000 * P.inc, k = ply < P.opening[0] ? P.opening[1] : took ? P.took : 1, spread = Math.exp((rnd() + rnd() + rnd() - 1.5) * P.spread);
  return Math.round(Math.max(Math.min(P.least, left / 4), Math.min(usual * k * spread, left * P.share + inc * 1000 * P.incCap, left - P.spare)));
}
/** Ticks the clock of the side to move while `here()` holds; paint() after every tick, flag(side) when one runs out, keep() now and then. Returns { stop }. */
export function tick(m, { here, paint, flag, keep }) {
  let last = performance.now(), kept = last;
  const step = () => {
    const now = performance.now(), took = now - last; last = now;
    if (m.result) { stop(); paint(); return; }
    if (!running(m) || document.hidden || took > CLOCK.gapMs) return;                  // the phone slept, or he was elsewhere: nobody's thinking
    if (!here()) { stop(); return; }
    const s = m.chess.turn(); m.clock[s] = Math.max(0, m.clock[s] - took); paint();
    if (now - kept > CLOCK.keepMs) { kept = now; keep(); }
    if (m.clock[s] <= 0) { stop(); flag(s); }
  };
  const timer = setInterval(step, CLOCK.tickMs), stop = () => clearInterval(timer);
  return { stop };
}
