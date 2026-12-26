/* 1.31.0 — a commentator, from Iron Ledger v9.48 (his son's app): in a game against the computer the phone's own voice says what has just happened on the
   board. Me → A commentator: Off (as it comes) / Big moments / Every turn. It never helps: it tells only what anyone sees after a move, never what could
   come and never what a move is worth. Silent in a game against a person, while the clock runs on your own move, and with the sounds off. The words are a
   fixed book of short lines, without names or squares. */
import { settings } from "./store.js";
export const LINES = {
  start: ["And we are under way.", "Here we go."],
  mate: ["Checkmate! That is the game.", "And it is mate! What a finish."],
  promote: ["A new queen on the board!", "The pawn has gone all the way!"],
  under: ["And not a queen! You don't see that often."],
  q: ["The queen is gone!", "And that is the queen!"],
  queens: ["The queens are off. A different game now."],
  r: ["The rook falls!", "A whole rook comes off the board."],
  b: ["The bishop is taken.", "And the bishop comes off."],
  n: ["The knight is taken.", "And the knight comes off."],
  p: ["A pawn goes.", "There goes a pawn.", "One pawn fewer."],
  passing: ["In passing! That one is rare."],
  back: ["And straight back.", "Taken back at once."],
  takesCheck: ["It takes, and it comes with check!", "Takes, with check!"],
  check: ["Check.", "Check, and the king must answer.", "The king is in check."],
  castle: ["The king goes into the castle.", "Castled. The king is tucked away."],
  few: ["Not many pieces left. Every pawn counts now."],
  quiet: ["Quiet moves, for now.", "The calm goes on."],
  white: ["White wins."], black: ["Black wins."], draw: ["A draw. Nothing between them."],
};
export const RANK = { mate: 9, white: 8, black: 8, draw: 8, promote: 7, under: 7, q: 7, queens: 6, r: 6, takesCheck: 5, passing: 5, few: 4, b: 3, n: 3, back: 3, castle: 3, check: 3, start: 2, p: 1, quiet: 1 };   // a line with a higher number may cut a lower one short
export const CHOICES = [["off", "Off"], ["big", "Big moments"], ["lively", "Every turn"]];
const BIG = 6, SETTLE_MS = 420, QUIET_PLIES = 10, FEW = 13;   // "Big moments" says these and up; after the piece has landed; so many plies without a word; what a side's pieces are worth when the board is called empty
const OVER_MS = 9000;                                         // a line is over by then even if the phone never says so, or the next game would be silent
const VALUE = { q: 9, r: 5, b: 3, n: 3 }, ENGLISH = ["en-NZ", "en-AU", "en-GB", "en"];   // the voices asked for first
const count = (fen) => { const c = { w: 0, b: 0, q: 0 }; for (const x of (fen || "").split(" ")[0]) { const v = VALUE[x.toLowerCase()]; if (v) c[x === x.toUpperCase() ? "w" : "b"] += v; if (x === "q" || x === "Q") c.q++; } return c; };

/* What there is to say after a move, or "" (run by tools/arena_check.mjs). mv: chess.js's verbose move; prev: the move before it; since: plies since the last word; few: said already */
export function say(mv, { ply, prev = null, since = 0, few = false }) {
  if (/#$/.test(mv.san)) return "mate"; if (mv.promotion) return mv.promotion === "q" ? "promote" : "under"; const was = count(mv.before), now = count(mv.after), check = /\+$/.test(mv.san);
  if (mv.captured) {
    if (mv.captured === "q") return was.q === 1 ? "queens" : "q"; if (check) return "takesCheck"; if (prev && prev.captured && prev.to === mv.to) return "back"; if (/e/.test(mv.flags || "")) return "passing";
    return !few && now.w <= FEW && now.b <= FEW && (was.w > FEW || was.b > FEW) ? "few" : mv.captured;
  }
  if (check) return "check"; if (/[kq]/.test(mv.flags || "")) return "castle"; if (ply === 1) return "start"; return since >= QUIET_PLIES ? "quiet" : "";
}
const can = () => typeof speechSynthesis !== "undefined" && typeof SpeechSynthesisUtterance !== "undefined", on = () => can() && settings.sound && ["big", "lively"].includes(settings.commentator);
let last = {}, now = null, woken = false;                     // last: the variant said last, by its key; now: { rank } while a line is being said
export const heard = [];                                      // what was said, for the tests
const next = (key) => { const n = LINES[key].length; last[key] = ((last[key] ?? Math.floor(Math.random() * n) - 1) + 1) % n; return LINES[key][last[key]]; };
/* A New Zealander's voice where the phone has one, else an Australian's, else a British one (his son's v9.33): the Blindfold's reading takes it too */
export const voice = () => { const all = speechSynthesis.getVoices(); for (const want of ENGLISH) { const v = all.find((x) => x.lang.replace("_", "-").startsWith(want)); if (v) return v; } return null; };
function speak(key) {
  const rank = RANK[key]; if (now && now.rank >= rank && performance.now() - now.at < OVER_MS) return false; const u = new SpeechSynthesisUtterance(next(key)), mine = now = { rank, at: performance.now() }, v = voice(); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = ENGLISH[0];
  u.onend = u.onerror = () => { if (now === mine) now = null; }; speechSynthesis.cancel(); heard.push({ key, text: u.text }); speechSynthesis.speak(u); return true;
}
/* An iPhone lets a page speak only once a tap has made it speak: the first tap of a game says nothing, aloud */
export function wake() { if (woken || !on()) return; woken = true; const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); }
export function hush() { if (can()) speechSynthesis.cancel(); now = null; }
export function sample() { if (can()) { now = null; speak("mate"); } }
/* One for each game: called after every move and at the end (js/screens/gameview.js) */
export function commentator(m, alive) {
  let since = 0, few = false;
  return {
    moved() {
      if (!on()) return; const h = m.chess.history({ verbose: true }), mv = h[h.length - 1]; if (!mv) return; const key = say(mv, { ply: h.length, prev: h[h.length - 2], since, few }); if (key === "few") few = true;
      if (!key) { since++; return; } since = 0; if (RANK[key] < BIG && settings.commentator === "big" && key !== "few" && key !== "takesCheck") return;
      const n = m.moves.length; if (m.clock && m.chess.turn() === m.me && !m.result && RANK[key] < BIG) return;                       // his own clock runs: only the big moments
      setTimeout(() => { if (alive() && on() && (m.moves.length <= n + 1 || RANK[key] >= BIG)) speak(key); }, SETTLE_MS);
    },
    over() { if (on() && m.why !== "checkmate" && m.result) setTimeout(() => { if (alive()) speak({ "1-0": "white", "0-1": "black", "1/2-1/2": "draw" }[m.result]); }, SETTLE_MS); },
  };
}
