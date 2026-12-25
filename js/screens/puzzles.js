/* 1.29.0 — Train → Puzzles, from Iron Ledger's puzzles (Train → Puzzles, a puzzle rating that moves with each one). Iron Ledger's own sets come
   from books on his son's phone; this site is public, so its puzzles are Lichess's — the Lichess puzzle database is in the public domain —
   fetched one at a time while the phone is online (lichess.org/api/puzzle/next; the daily puzzle if that can't be had).
   Lichess gives the game up to the puzzle and the solution in moves: his moves are checked, the other side's are played for him. A
   different move that mates at once counts, as on Lichess. His puzzle rating here is an Elo kept on this phone (PUZZLES.k), not Lichess's. */
import { Chess } from "../../vendor/chess.js";
import { createBoard } from "../board.js";
import { PUZZLES } from "../config.js";
import { sound } from "../sound.js";
import { esc } from "./ui.js";
import { toolsHtml, wireTools } from "./gameview.js";
import { onLeave } from "../app.js";
import { note } from "../diary.js";                            // 1.31.0: the Campaign's mentor counts it

const load = () => { try { return { rating: PUZZLES.start, played: 0, solved: 0, seen: [], ...JSON.parse(localStorage.getItem(PUZZLES.key) || "{}") }; } catch { return { rating: PUZZLES.start, played: 0, solved: 0, seen: [] }; } };
const save = (s) => { try { localStorage.setItem(PUZZLES.key, JSON.stringify(s)); } catch { /* full */ } };
export const expected = (me, them) => 1 / (1 + 10 ** ((them - me) / 400));
export function rated(s, puzzleRating, ok) {                        // his rating after one puzzle (Elo, K = PUZZLES.k)
  return Math.round(s.rating + PUZZLES.k * ((ok ? 1 : 0) - expected(s.rating, puzzleRating)));
}
/** Lichess's answer → { id, rating, themes, fen, solution } — the position after the game's moves; the first solution move must be legal
 *  there (if it isn't, the position one move earlier is tried, in case the game's moves run one past the puzzle's start). */
export function fromLichess(j) {
  const sans = String(j.game && j.game.pgn || "").trim().split(/\s+/).filter(Boolean), sol = (j.puzzle && j.puzzle.solution) || [];
  if (!sol.length) throw new Error("no solution in Lichess's answer");
  for (const n of [sans.length, sans.length - 1]) {
    const c = new Chess(); try { for (const s of sans.slice(0, n)) c.move(s); } catch { continue; }
    if (c.moves({ verbose: true }).some((m) => m.from + m.to + (m.promotion || "") === sol[0])) return { id: j.puzzle.id, rating: j.puzzle.rating, themes: j.puzzle.themes || [], fen: c.fen(), solution: sol };
  }
  throw new Error("the puzzle's first move doesn't fit its position");
}
async function fetchPuzzle(diff) {
  for (const url of [`${PUZZLES.api}/next?difficulty=${encodeURIComponent(diff)}`, `${PUZZLES.api}/daily`]) {
    try { const r = await fetch(url, { headers: { Accept: "application/json" } }); if (r.ok) return fromLichess(await r.json()); } catch { /* the next way */ }
  }
  throw new Error("Lichess couldn't be reached — puzzles need the internet");
}

export function renderPuzzles(v) {
  document.documentElement.setAttribute("data-board", "");
  let p = null, c = null, step = 0, busy = true, gone = false, st = load();
  onLeave(() => { gone = true; });
  v.innerHTML = `<section class="gm"><header class="gm-top"><a class="ilc-btn gm-back" href="#train" aria-label="Back to Train">‹</a>
      <div class="gm-who"><b>Puzzles</b><span id="pu-count" class="ilc-card__line"></span></div></header>
    <div id="gm-board"></div><p class="ilc-card__line rv-line" id="pu-line" role="status">Fetching a puzzle from Lichess…</p>
    <nav class="gm-bar"><select id="pu-diff" class="ilc-btn" aria-label="How hard">${PUZZLES.levels.map(([k, l]) => `<option value="${k}"${k === (st.diff || "normal") ? " selected" : ""}>${l}</option>`).join("")}</select>
      <button class="ilc-btn" id="pu-show" hidden>Show the answer</button><button class="ilc-btn ilc-btn--primary" id="pu-next" hidden>Next</button></nav>
    <nav class="gm-tools" aria-label="Board tools">${toolsHtml()}</nav>
    <p class="ilc-card__line pu-credit">Puzzles from the Lichess puzzle database (public domain).</p></section>`;
  const line = v.querySelector("#pu-line"), next = v.querySelector("#pu-next"), showB = v.querySelector("#pu-show"), diff = v.querySelector("#pu-diff");
  const board = createBoard(v.querySelector("#gm-board"), { canMove: () => !busy && !!p, onMove: (mv) => tried(mv), ask: true });
  wireTools(v, board);
  const count = () => { v.querySelector("#pu-count").textContent = `Your puzzle rating ${st.rating} · ${st.solved} of ${st.played} solved`; };
  const flip = () => !!p && new Chess(p.fen).turn() === "b";
  const uciMove = (fen, uci) => { const b = new Chess(fen), m = b.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); return [b, m]; };
  async function get() {
    busy = true; board.lock(true); next.hidden = true; showB.hidden = true; line.textContent = "Fetching a puzzle from Lichess…"; count();
    try { p = await fetchPuzzle(diff.value); } catch (e) { if (!gone) { line.textContent = e.message; next.hidden = false; next.textContent = "Try again"; } return; }
    if (gone) return;
    c = new Chess(p.fen); step = 0; board.set(c, { flip: flip() }); busy = false; board.lock(false); showB.hidden = false;
    line.innerHTML = `${c.turn() === "w" ? "White" : "Black"} to play. Rated ${esc(p.rating)}${p.themes.length ? ` · ${esc(p.themes.filter((t) => !PUZZLES.hideThemes.includes(t)).slice(0, 3).join(", "))}` : ""}.`;
  }
  function finish(ok, text) {
    const before = st.rating; st.rating = rated(st, p.rating, ok); st.played++; if (ok) { st.solved++; note("puzzle"); }
    st.seen = [...st.seen.slice(-PUZZLES.keepSeen + 1), p.id]; st.diff = diff.value; save(st); count();
    const d = st.rating - before; line.innerHTML = `${text} <span class="sub">Rating ${st.rating} (${d >= 0 ? "+" : ""}${d}).</span>`;
    sound(ok ? "win" : "loss"); busy = true; board.lock(true); showB.hidden = true; next.hidden = false; next.textContent = "Next";
  }
  function tried(mv) {
    if (busy) return;
    const b = new Chess(c.fen()), m = b.move(mv), uci = m.from + m.to + (m.promotion || ""), want = p.solution[step];
    if (uci !== want && !b.isCheckmate()) {
      board.set(c, { flip: flip() }); const [, w] = uciMove(c.fen(), want);
      return finish(false, `<b>${esc(m.san)}</b> isn't it — <b>${esc(w.san)}</b> was.`);
    }
    c = b; board.set(c, { lastMove: m, flip: flip() }); step++;
    if (step >= p.solution.length || b.isCheckmate()) return finish(true, `<b>${esc(m.san)}</b> — solved.`);
    busy = true; board.lock(true);
    setTimeout(() => {                                               // the other side's reply, as Lichess plays it
      if (gone) return;
      const [b2, r] = uciMove(c.fen(), p.solution[step]); c = b2; step++; board.set(c, { lastMove: r, flip: flip() });
      busy = false; board.lock(false); line.innerHTML = `Good — keep going. ${esc(r.san)} was the reply.`;
    }, PUZZLES.replyMs);
  }
  showB.onclick = () => { if (busy || !p) return; const [b, m] = uciMove(c.fen(), p.solution[step]); board.set(b, { lastMove: m, flip: flip() }); finish(false, `The move was <b>${esc(m.san)}</b>.`); };
  next.onclick = () => get();
  diff.onchange = () => { st.diff = diff.value; save(st); };
  get();
}
