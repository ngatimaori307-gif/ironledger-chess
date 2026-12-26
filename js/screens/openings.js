/* 1.29.0 — Train → My openings: his own repertoire drilled (js/openings.js). The position comes with the moves that led there; he plays the
   move he usually plays. Right → the card comes back later (FSRS-4.5, as My mistakes); another move → "Your usual move here is …", shown on
   the board, and it comes back soon. A move he has also played there is named, not marked wrong twice. */
import { Chess } from "../../vendor/chess.js";
import { games } from "../store.js";
import { createBoard } from "../board.js";
import { review as fsrsReview, grade, isDue } from "../fsrs.js";
import { REPERTOIRE, TRAIN } from "../config.js";
import { repertoire, lineText } from "../openings.js";
import { esc } from "./ui.js";
import { toolsHtml, wireTools } from "./gameview.js";
import { note } from "../diary.js";                            // 1.31.0: the Campaign's mentor counts it

const progress = () => { try { return JSON.parse(localStorage.getItem(REPERTOIRE.key)) || {}; } catch { return {}; } };
const saveProgress = (p) => { try { localStorage.setItem(REPERTOIRE.key, JSON.stringify(p)); } catch { /* full: this try isn't kept */ } };

export function openingsCount(now = Date.now() / 1000) {
  const all = repertoire(games()), prog = progress();
  return { all: all.length, due: all.filter((c) => prog[c.id] && isDue(prog[c.id].srs, now)).length, fresh: all.filter((c) => !prog[c.id]).length };
}
export function session(all = repertoire(games()), prog = progress(), now = Date.now() / 1000) {
  const due = all.filter((c) => prog[c.id] && isDue(prog[c.id].srs, now)).sort((a, b) => (prog[a.id].srs?.due || 0) - (prog[b.id].srs?.due || 0));
  return [...due, ...all.filter((c) => !prog[c.id])].slice(0, TRAIN.session);
}

export function renderOpenings(v) {
  const list = session();
  if (!list.length) {
    v.innerHTML = `<section class="pg"><h1 class="ilc-title">My openings</h1><p class="sub">${repertoire(games()).length
      ? "Nothing is due today — each opening comes back when you'd start to forget it."
      : `Your openings come from your games: once you've reached a position ${REPERTOIRE.minTimes} times with the same colour, your move there is yours to practise.`}</p>
      <a class="ilc-btn" href="#train">Back</a></section>`;
    return;
  }
  document.documentElement.setAttribute("data-board", "");
  let i = 0, right = 0, started = 0, busy = false, card = null;
  v.innerHTML = `<section class="gm"><header class="gm-top"><a class="ilc-btn gm-back" href="#train" aria-label="Back to Train">‹</a>
      <div class="gm-who"><b>My openings</b><span id="op-count" class="ilc-card__line"></span></div></header>
    <div id="gm-board"></div><p class="ilc-card__line rv-line" id="op-line" role="status"></p>
    <nav class="gm-bar"><button class="ilc-btn" id="op-show">Show my move</button><button class="ilc-btn ilc-btn--primary" id="op-next" hidden>Next</button></nav>
    <nav class="gm-tools" aria-label="Board tools">${toolsHtml()}</nav></section>`;
  const line = v.querySelector("#op-line"), next = v.querySelector("#op-next"), showB = v.querySelector("#op-show");
  const board = createBoard(v.querySelector("#gm-board"), { canMove: () => !busy && !!card, onMove: (mv) => tried(mv), ask: true });
  wireTools(v, board);
  const flip = () => card.me === "b";
  function load() {
    card = list[i]; busy = false; started = Date.now();
    board.set(new Chess(card.fen), { flip: flip() }); board.lock(false);
    v.querySelector("#op-count").textContent = `${i + 1} of ${list.length} · with ${card.me === "w" ? "White" : "Black"}`;
    line.innerHTML = card.line.length ? `After <b>${esc(lineText(card.line))}</b> — your move.` : "The starting position — your first move.";
    next.hidden = true; showB.hidden = false;
  }
  function done(ok, text) {
    const prog = progress(), e = prog[card.id] || { tries: 0, right: 0 }, secs = (Date.now() - started) / 1000;
    e.tries++; if (ok) e.right++; e.srs = fsrsReview(e.srs, grade(ok, secs)); prog[card.id] = e; saveProgress(prog);
    if (ok) { right++; note("line"); }
    const days = Math.max(1, Math.round((e.srs.due - Date.now() / 1000) / 86400));
    line.innerHTML = `${text} <span class="sub">Back in ${days} day${days === 1 ? "" : "s"}.</span>`;
    busy = true; board.lock(true); showB.hidden = true; next.hidden = false;
    next.textContent = i + 1 < list.length ? "Next" : `Done — ${right} of ${list.length}`;
  }
  const record = () => `${card.times} of your ${card.seen} game${card.seen === 1 ? "" : "s"} here, ${Math.round(card.score * 100)}% scored`;
  function showMine(prefix) {
    const b = new Chess(card.fen), m = b.move(card.san); board.set(b, { lastMove: m, flip: flip() });
    done(false, `${prefix}Your usual move here is <b>${esc(card.san)}</b> (${record()}).`);
  }
  function tried(mv) {
    if (busy) return; busy = true; board.lock(true);
    const b = new Chess(card.fen), m = b.move(mv);
    if (m.san === card.san) { board.set(b, { lastMove: m, flip: flip() }); return done(true, `<b>${esc(m.san)}</b> — your move here (${record()}).`); }
    if (card.others.includes(m.san)) return showMine(`<b>${esc(m.san)}</b> — you've played that here too. `);
    showMine(`<b>${esc(m.san)}</b> isn't your move here. `);
  }
  showB.onclick = () => { if (!busy) { busy = true; showMine(""); } };
  next.onclick = () => { if (i + 1 < list.length) { i++; load(); } else location.hash = "#train"; };
  load();
}
