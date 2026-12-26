/* 1.29.0 — Train → Endgames, Iron Ledger's "classic ten" (endtrain.py EXERCISES: the same positions, goals and hints, each checked there
   with Stockfish 19): mate with queen, rook, two bishops, bishop and knight; king and pawn both ways; Lucena; Philidor; queen against rook;
   the wrong bishop. Stockfish defends at full strength (Iron Ledger uses the tablebase where it can; here Stockfish alone, ENDGAMES.depth).
   Judged as endtrain.judge: mate, a draw by the rules, a promotion for "promote", ENDGAMES.holdMoves of your moves for "hold". */
import { Chess } from "../../vendor/chess.js";
import { createBoard } from "../board.js";
import * as engine from "../engine.js";
import { ENDGAMES } from "../config.js";
import { EXERCISES, judge } from "../endgames.js";
import { sound } from "../sound.js";
import { esc } from "./ui.js";
import { onLeave } from "../app.js";
import { note } from "../diary.js";                            // 1.31.0: the Campaign's mentor counts it

/* 1.31.0: each exercise wears the piece it is about (Iron Ledger v9.51): the strongest one on the board after the kings */
const PIECE_EMBLEM = [["q", "queen"], ["r", "rook"], ["b", "bishop"], ["n", "knight"], ["p", "pawn"]];
export const endgameEmblem = (x) => (PIECE_EMBLEM.find(([k]) => x.fen.split(" ")[0].toLowerCase().includes(k)) || ["k", "king"])[1];
const progress = () => { try { return JSON.parse(localStorage.getItem(ENDGAMES.key)) || {}; } catch { return {}; } };
const saveProgress = (p) => { try { localStorage.setItem(ENDGAMES.key, JSON.stringify(p)); } catch { /* full */ } };

export function renderEndgames(v, id) {
  const e = EXERCISES.find((x) => x.id === id);
  if (!e) {
    const prog = progress();
    v.innerHTML = `<section class="pg"><h1 class="ilc-title">Endgames</h1><p class="sub">The classic ten, against Stockfish's best defence.</p>
      <nav class="cards">${EXERCISES.map((x) => { const p = prog[x.id] || {};
        return `<a class="ilc-card" href="#train/endgames:${x.id}"><span class="ilc-card__icon${p.solved ? " done" : ""}" aria-hidden="true">${emblem(endgameEmblem(x))}</span><span><span class="ilc-card__name">${esc(x.title)}</span>
          <span class="ilc-card__line">You play ${x.colour} · ${x.goal === "win" ? "win it" : "hold the draw"}${p.solved ? ` · solved (best ${p.best} moves)` : p.tries ? ` · ${p.tries} tr${p.tries === 1 ? "y" : "ies"}` : ""}</span></span><span class="ilc-card__go" aria-hidden="true">›</span></a>`; }).join("")}</nav>
      <a class="ilc-btn" href="#train">Back</a></section>`;
    return;
  }
  document.documentElement.setAttribute("data-board", "");
  let c = new Chess(e.fen), busy = true, gone = false, over = false;
  const startTurn = c.turn(), me = e.colour[0];
  onLeave(() => { gone = true; });
  v.innerHTML = `<section class="gm"><header class="gm-top"><a class="ilc-btn gm-back" href="#train/endgames" aria-label="Back to Endgames">‹</a>
      <div class="gm-who"><b>${esc(e.title)}</b><span id="eg-state" class="ilc-card__line"></span></div></header>
    <div id="gm-board"></div><p class="ilc-card__line rv-line" id="eg-line" role="status">${esc(e.hint)}</p>
    <nav class="gm-bar"><button class="ilc-btn" id="eg-again">Start again</button><a class="ilc-btn" href="#train/endgames">All ten</a></nav></section>`;
  const state = v.querySelector("#eg-state"), line = v.querySelector("#eg-line");
  const board = createBoard(v.querySelector("#gm-board"), { canMove: () => !busy && !over && c.turn() === me, onMove: (mv) => mine(mv), ask: true });
  const flip = me === "b";
  const say = () => { state.textContent = `You play ${e.colour} · ${e.goal === "win" ? "win it" : "hold the draw"} · move ${judge(e, c, startTurn).mine}`; };
  function end(j) {
    over = true; busy = true; board.lock(true);
    const prog = progress(), p = prog[e.id] || { tries: 0, solved: false, best: null }; p.tries++;
    if (j.solved) { p.solved = true; p.best = p.best ? Math.min(p.best, j.mine) : j.mine; }
    prog[e.id] = p; saveProgress(prog); if (j.solved) note("endgame"); sound(j.solved ? "win" : "loss");
    line.innerHTML = j.solved ? `<b>Solved</b> — ${esc(j.why)}, in ${j.mine} moves.` : `<b>Not this time</b> — ${esc(j.why)}. ${esc(e.hint)}`;
  }
  async function reply() {
    busy = true; board.lock(true); say(); line.textContent = "Stockfish is defending…";
    try {
      const r = await engine.analyse(c.fen(), { depth: ENDGAMES.depth, ms: ENDGAMES.ms });
      if (gone || over) return;
      const m = c.move({ from: r.best.slice(0, 2), to: r.best.slice(2, 4), promotion: r.best[4] });
      board.set(c, { lastMove: m, flip }); sound(m.captured ? "capture" : "move", m);
      const j = judge(e, c, startTurn); if (j.done) return end(j);
      busy = false; board.lock(false); line.textContent = e.hint; say();
    } catch (err) { if (!gone) { line.textContent = `Stockfish couldn't move: ${err.message}`; } }
  }
  function mine(mv) {
    if (busy || over) return;
    const b = new Chess(c.fen()); let m; try { m = b.move(mv); } catch { return; }
    c.move(mv); board.set(c, { lastMove: m, flip }); sound(m.captured ? "capture" : "move", m);
    const j = judge(e, c, startTurn); if (j.done) return end(j);
    reply();
  }
  v.querySelector("#eg-again").onclick = () => renderEndgames(v, id);
  board.set(c, { flip }); say();
  if (c.turn() !== me) reply(); else { busy = false; board.lock(false); }
}
