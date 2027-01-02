/* 1.29.0 — Train → Analysis board, from Iron Ledger's Explore: any position, moves for both sides, Stockfish's evaluation and its best three
   moves (tap one to play it), Back, Turn the board, Start again. Evaluations are labelled with their depth, as Iron Ledger labels them
   ("Stockfish, depth N"). Fair play, as Iron Ledger's ONLINE_LOCKED: it refuses while a game against a person is going on. */
import { Chess } from "../../vendor/chess.js";
import { createBoard } from "../board.js";
import * as engine from "../engine.js";
import { ANALYSE } from "../config.js";
import { esc } from "./ui.js";
import { toolsHtml, wireTools } from "./gameview.js";
import { onLeave } from "../app.js";
import { heldBy } from "../friends.js";

export const personGameOn = () => { try { return sessionStorage.getItem(ANALYSE.lockKey) === "1"; } catch { return false; } };
export function setPersonGame(on) { try { if (on) sessionStorage.setItem(ANALYSE.lockKey, "1"); else sessionStorage.removeItem(ANALYSE.lockKey); } catch { /* none */ } }
/** a score for the side to move → White's view, as text: +0.35 / −1.20 / White mates / Black mates */
export function evalText(cp, turn) {
  if (cp == null) return "—";
  const w = turn === "w" ? cp : -cp;
  if (Math.abs(w) >= ANALYSE.mateCp) return w > 0 ? "White mates" : "Black mates";
  return `${w > 0 ? "+" : w < 0 ? "−" : ""}${(Math.abs(w) / 100).toFixed(2)}`;
}

export function renderAnalyse(v) {
  if (personGameOn()) {
    v.innerHTML = `<section class="pg"><h1 class="ilc-title">Analysis board</h1><p class="sub">Not while your game against a person is going on —
      fair play. It opens again when that game ends.</p><a class="ilc-btn" href="#train">Back</a></section>`;
    return;
  }
  document.documentElement.setAttribute("data-board", "");
  let c = new Chess(), moves = [], flip = false, ask = 0, gone = false;
  onLeave(() => { gone = true; });
  v.innerHTML = `<section class="gm"><header class="gm-top"><a class="ilc-btn gm-back" href="#train" aria-label="Back to Train">‹</a>
      <div class="gm-who"><b>Analysis board</b><span id="an-eval" class="ilc-card__line"></span></div></header>
    <div id="gm-board"></div>
    <div class="gm-moves" id="an-moves" aria-label="Moves"></div>
    <div class="an-lines" id="an-lines" role="status"></div>
    <nav class="gm-bar"><button class="ilc-btn" id="an-back" aria-label="Take back a move">⟲ Back</button><button class="ilc-btn" id="an-flip" aria-label="Turn the board">⇅</button>
      <button class="ilc-btn" id="an-new">Start again</button></nav>
    <nav class="gm-tools" aria-label="Board tools">${toolsHtml()}</nav></section>`;
  const board = createBoard(v.querySelector("#gm-board"), { canMove: () => !c.isGameOver(), onMove: (mv) => play(mv) });
  wireTools(v, board);
  const evalEl = v.querySelector("#an-eval"), linesEl = v.querySelector("#an-lines");
  function show(last = null) {
    board.set(c, { lastMove: last, flip });
    const sans = c.history();
    v.querySelector("#an-moves").innerHTML = sans.map((s, i) => (i % 2 ? "" : `<span class="gm-no">${i / 2 + 1}.</span>`) + `<span class="gm-san${i === sans.length - 1 ? " on" : ""}">${esc(s)}</span>`).join("");
    v.querySelector("#an-moves").scrollLeft = 1e6;
    think();
  }
  async function think() {
    const me = ++ask, fen = c.fen(), turn = c.turn();
    if (c.isGameOver()) { evalEl.textContent = c.isCheckmate() ? `${turn === "w" ? "Black" : "White"} has mated` : "Drawn"; linesEl.innerHTML = ""; return; }
    const who = heldBy(c); if (who) { evalEl.textContent = `That's your game with ${who}. No engine on it until it's over.`; linesEl.innerHTML = ""; return; }      // 1.37.0: a friend's game that waits
    evalEl.textContent = "Stockfish is thinking…"; linesEl.innerHTML = "";
    try {
      const ls = await engine.lines(fen, { multipv: ANALYSE.lines, depth: ANALYSE.depth, ms: ANALYSE.ms });
      if (gone || me !== ask || !ls.length) return;
      evalEl.textContent = `${evalText(ls[0].cp, turn)} · Stockfish, depth ${ls.depth}`;
      linesEl.innerHTML = ls.map((l) => { const b = new Chess(fen); let m; try { m = b.move({ from: l.uci.slice(0, 2), to: l.uci.slice(2, 4), promotion: l.uci[4] }); } catch { return ""; }
        return `<button type="button" class="ilc-btn an-line" data-uci="${esc(l.uci)}">${esc(m.san)} <span class="sub">${esc(evalText(l.cp, turn))}</span></button>`; }).join("");
    } catch (e) { if (!gone && me === ask) evalEl.textContent = `Stockfish couldn't look: ${e.message}`; }
  }
  function rebuild(list) { const g = new Chess(); for (const s of list) g.move(s); moves = list; return g; }   // the game kept as its moves
  function play(mv) {
    const b = new Chess(c.fen()); let m; try { m = b.move(mv); } catch { return; }
    c = rebuild([...moves, m.san]); show(m);
  }
  linesEl.onclick = (e) => { const b = e.target.closest("[data-uci]"); if (b) { const u = b.dataset.uci; play({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } };
  v.querySelector("#an-back").onclick = () => { if (!moves.length) return; c = rebuild(moves.slice(0, -1)); show(); };
  v.querySelector("#an-flip").onclick = () => { flip = !flip; board.set(c, { flip }); };
  v.querySelector("#an-new").onclick = () => { c = rebuild([]); show(); };
  show();
}
