/* The board screen, for any opponent: who you play, the board, the moves so far, and the buttons along the bottom.
   side = { name, onMine(move), resign(), offerDraw?(), status? } — the computer or a friend's phone. */
import { createBoard } from "../board.js";
import { play, finish, lastMove, myTurn, oppLabel, opponent, canTakeBack, takeBack, persist } from "../match.js";
import { esc, colorPicker } from "./ui.js";
import { settings, saveSettings } from "../store.js";
import { sound, buzz, checkBeat, heartStop, warm } from "../sound.js";
import { ask as askEyes } from "../eyes.js";
import { figure, hasFace } from "../arena.js";                        // 1.31.0: the opponent himself, cut out of his picture
import { clockText, clockName, canMate, other, running, tick } from "../gameclock.js";
import { CLOCK } from "../config.js";
import { boardEnd } from "../gameend.js";
import { setPersonGame } from "./analyse.js";
import { talker } from "../bottalk.js";                     // 1.30.0
import { keepAwake, letSleep } from "../awake.js";
import { askToKeep } from "../backup.js";
import { commentator, wake, hush } from "../commentator.js";   // 1.31.0
import { onLeave } from "../app.js";
import { chapterOf } from "../campaign.js";                     // 1.31.0

export function mountGame(v, m, side) {
  const time = m.clock || side.clock;                                  // 1.37.0: a friend's game keeps its times in the friends' book (friendbook.js); here they are only shown
  document.documentElement.setAttribute("data-board", "");             // the board takes the screen; the bottom bar comes back on the next screen
  v.innerHTML = `<section class="gm">
    <header class="gm-top"><a class="ilc-btn gm-back" href="${side.back || "#play"}" aria-label="Leave the game">‹</a>
      <span id="gm-face"></span><div class="gm-who"><b>${esc(side.name || oppLabel(m))}${side.here ? `<i class="fr-dot" id="gm-here"></i>` : ""}</b><span class="gm-line">${opponent(m) ? `<i class="gm-elo">${opponent(m).rating}</i>${opponent(m).great ? `<i class="gm-sim">simulation</i>` : ""}` : ""}<span id="gm-state" class="ilc-card__line"></span></span><span id="gm-say" class="gm-say" role="status" hidden></span></div>${time ? `<span class="gm-clock" data-side="${other(m.me)}" role="timer" aria-label="${esc(side.name)}'s clock"></span>` : ""}</header>
    <div id="gm-board"></div>
    ${time ? `<div class="gm-mine"><b>${esc(settings.name || "You")}</b><span class="ilc-card__line">${esc(side.clock ? side.clock.name : clockName(m.tc))}</span><span class="gm-clock" data-side="${m.me}" role="timer" aria-label="Your clock"></span></div>` : ""}
    <div class="gm-moves" id="gm-moves" aria-label="Moves"></div>
    ${side.note ? `<p class="gm-note" id="gm-note" role="status" hidden></p>` : ""}
    <div class="gm-end" id="gm-end" hidden></div>
    <nav class="gm-bar">
      <button class="ilc-btn" id="gm-flip" aria-label="Turn the board">⇅</button>
      ${side.offerDraw ? `<button class="ilc-btn" id="gm-draw">Offer a draw</button>` : ""}
      ${m.mode === "computer" && !m.ladder && !m.hc ? `<button class="ilc-btn" id="gm-takeback" disabled>Take back</button>` : ""}
      ${side.callOff ? `<button class="ilc-btn" id="gm-off">Call it off</button>` : ""}
      <button class="ilc-btn" id="gm-resign">Resign</button>
    </nav>
    <nav class="gm-tools" aria-label="Board tools">${toolsHtml()}</nav></section>`;
  let flip = m.me === "b";
  const board = createBoard(v.querySelector("#gm-board"), {
    canMove: () => myTurn(m) && !side.paused?.(),
    onMove: (mv) => { const done = play(m, mv); if (done) side.onMine(done); else redraw(); },
  });
  wireTools(v, board);
  /* 1.22.0 (Iron Ledger v8.54): the fighters — his and the other side's — come in at the top of the screen when a move is a capture, a
     check, a block, a dodge … read from the rules only (js/fighters.js), so it is the same in a game against a person. */
  const fight = { el: v.querySelector("#gm-board"), v3d: false, fight: { me: () => m.me, foe: () => ({ name: side.name, kind: side.person ? undefined : "android" }), person: !!side.person } };
  const say = side.person ? () => {} : talker(v.querySelector("#gm-say"), m.oppId);
  /* 1.37.0: what stands beside the board, by itself: a word that a friend has come or gone must not put down a piece he has just taken up */
  function words() {
    const st = v.querySelector("#gm-state");
    st.textContent = m.result ? "Game over" : side.status?.() || (myTurn(m) ? (m.chess.inCheck() ? "Your move — you're in check" : "Your move") : `${side.name} is thinking…`);
    const dot = v.querySelector("#gm-here"); if (dot) { const h = !!side.here(); dot.classList.toggle("on", h); dot.textContent = h ? "here" : "away"; } const nt = v.querySelector("#gm-note"); if (nt) { const t = side.note(); if (nt.textContent !== t) nt.textContent = t; nt.hidden = !t; }
  }
  let fightFen = m.chess.fen(), fightN = m.chess.history().length;
  const host = v.querySelector("#gm-board");
  function redraw() {
    if (!host.isConnected) return;                                   // 1.30.0: he left while the other side was thinking; nothing here to draw on
    const lm = lastMove(m); board.set(m.chess, { lastMove: lm, flip }); board.lock(!myTurn(m));
    const fen = m.chess.fen(), n = m.chess.history().length;
    const face = side.person ? "" : hasFace(m.oppId, side.name) ? figure(m.oppId, side.name, { fen }) : "", spot = v.querySelector("#gm-face"); if (spot.dataset.html !== face) { spot.dataset.html = face; spot.innerHTML = face; }   // 1.26.0: his portrait, by the part of the game
    if (lm && n === fightN + 1 && settings.fightPop !== "off") { const before = fightFen, last = lm.from + lm.to + (lm.promotion || ""); import("../fighters.js").then((f) => f.onMove(fight, { before, fen, last }, settings)).catch(() => {}); }
    fightFen = fen; fightN = n;
    const sans = m.chess.history();
    v.querySelector("#gm-moves").innerHTML = sans.map((s, i) => (i % 2 ? "" : `<span class="gm-no">${i / 2 + 1}.</span>`) + `<span class="gm-san${i === sans.length - 1 ? " on" : ""}">${esc(s)}</span>`).join("");
    v.querySelector("#gm-moves").scrollLeft = 1e6;
    words();
    const tb = v.querySelector("#gm-takeback"); if (tb) { tb.disabled = !canTakeBack(m); tb.hidden = !!m.result; }
    v.querySelector(".gm-top").toggleAttribute("data-check", myTurn(m) && m.chess.inCheck()); say(m);
    if (m.result) showEnd(); else boardEnd(v.querySelector("#gm-board"), null);
  }
  function showEnd() {
    const el = v.querySelector("#gm-end"); el.hidden = false;
    const word = { win: "You won", loss: "You lost", draw: "A draw", off: "Called off" }[m.mine];
    el.innerHTML = `<div class="ilc-plate"><div><div class="ilc-plate__over">${esc(m.why || "")}</div><div class="ilc-plate__rank">${word}</div></div>
      <div class="gm-again">${side.again && side.againPick ? `<div class="gm-again-pick"><span class="ilc-card__line">Rematch, you play</span>${colorPicker("ag", side.againPick(), side.againExtra || [])}</div>` : ""}${side.again ? `<button class="ilc-btn ilc-btn--primary" id="gm-again">${side.againPick ? "Rematch" : "Play again"}</button>` : ""}<a class="ilc-btn" href="${side.back || "#play"}">Done</a></div></div>`;
    v.querySelector("#gm-again")?.addEventListener("click", () => side.again(v.querySelector("input[name=ag]:checked")?.value));   // the colour he asks for (Play a Friend)
    v.querySelector("#gm-resign").hidden = true; for (const id of ["#gm-draw", "#gm-off"]) { const d = v.querySelector(id); if (d) d.hidden = true; }
    if (m.result !== "*") boardEnd(v.querySelector("#gm-board"), { result: m.result, why: m.why }, m.me === "w", m.chess.fen(),   // 1.29.0: the end on the board itself
      { again: () => v.querySelector("#gm-again"), done: () => v.querySelector("#gm-end .gm-again > a.ilc-btn"),
        foe: !side.person && hasFace(m.oppId, side.name) ? figure(m.oppId, side.name, { fen: m.chess.fen() }) : "", map: m.mode === "computer" && !m.ladder && !m.hc ? "#computer" : "", story: { won: "Turn the page", his: "The Campaign" }[chapterOf(m)] || "" });   // 1.31.0: who it was, and the way back to the map
    if (!el.dataset.eyes) { el.dataset.eyes = "1"; const q = document.createElement("div"); q.className = "eyes-ask"; el.append(q); askEyes(q, m.mode || "game"); }   // 1.15.0: once a game
  }
  const voice = side.person ? null : commentator(m, () => host.isConnected && v._game === m); if (voice) v.querySelector(".gm").addEventListener("pointerdown", wake, { once: true });
  /* 1.31.0: the clocks (js/gameclock.js). Out of time loses, unless the other side has nothing left to mate with. */
  let warned = false;
  const paint = () => { for (const el of v.querySelectorAll(".gm-clock")) { const s = el.dataset.side, t = side.clock ? side.clock.read() || {} : m.clock, ms = Math.max(0, t[s] || 0), text = clockText(ms), on = side.clock ? t.runs === s : running(m) && m.chess.turn() === s, low = ms < CLOCK.lowMs;
    if (el.textContent !== text) el.textContent = text; el.classList.toggle("run", on); el.classList.toggle("low", low); if (low && on && s === m.me && !warned) { warned = true; buzz("low"); } } };
  if (side.clock) { paint(); const beat = setInterval(() => { if (host.isConnected) paint(); else clearInterval(beat); }, CLOCK.tickMs); }
  if (m.clock) {
    paint(); const clock = tick(m, { here: () => host.isConnected && v._game === m, paint, keep: () => persist(m),
      flag: (s) => { const mate = canMate(m.chess.fen(), other(s)), me = s === m.me, them = opponent(m)?.name || "The computer"; finish(m, mate ? (s === "w" ? "0-1" : "1-0") : "1/2-1/2", `${me ? "you" : them} ran out of time${mate ? "" : `, and ${me ? them + " has" : "you have"} nothing left to mate with`}`); } });
    onLeave(() => { clock.stop(); if (v._game === m && !m.result) persist(m); });
  }
  warm();                                                            // the pieces' recording, before the first move
  if (side.person) setPersonGame(!m.result);                         // 1.29.0: no analysis board while a game against a person is on
  keepAwake(() => v.querySelector("#gm-board")?.isConnected && !m.result);          // 1.30.0: the screen stays on while the game is
  if (v.querySelector("#gm-takeback")) v.querySelector("#gm-takeback").onclick = () => takeBack(m);
  v.querySelector("#gm-flip").onclick = () => { flip = !flip; redraw(); };
  v.querySelector("#gm-resign").onclick = (e) => {
    const b = e.currentTarget; if (b.dataset.sure) { side.resign(); finish(m, m.me === "w" ? "0-1" : "1-0", "you resigned"); return; }
    b.dataset.sure = "1"; b.textContent = "Tap again to resign"; setTimeout(() => { delete b.dataset.sure; b.textContent = "Resign"; }, 3000);
  };
  v.querySelector("#gm-draw")?.addEventListener("click", () => side.offerDraw()); v.querySelector("#gm-off")?.addEventListener("click", () => side.callOff());
  m.listeners.push((kind, info) => {
    if (kind === "move") {                                         // v1.8: each piece its own voice; a heartbeat while in check (js/sound.js)
      sound(info.captured ? "capture" : "move", info); if (m.chess.inCheck()) sound("check");
      checkBeat(m.chess.fen(), m.chess.inCheck() && !m.result, () => v.querySelector("#gm-board")?.isConnected);
    }
    if (kind === "end" && side.person) setPersonGame(false);               // 1.29.0: the analysis board opens again (fair play)
    if (voice && kind === "move") voice.moved(); if (voice && kind === "end") voice.over();
    if (kind === "back") { heartStop(); hush(); }
    if (kind === "end") { letSleep(); askToKeep(); heartStop(); sound(info.mine === "win" ? "win" : info.mine === "loss" ? "loss" : info.mine === "draw" ? "draw" : "end"); }   // 1.29.0: a draw its own
    if (time) paint(); redraw();
  });
  redraw();
  return { redraw, words, board };
}

/* 1.10.0 — Iron Ledger's board tools (v8.12 ✎ Draw with four inks, v8.11 ◫ layers): ✎ turns drawing on (a drag draws an arrow, a
   tap circles a square; the same again removes it); the dot picks the ink (orange, green, blue, red — an ink with two or more arrows
   is a path, numbered in the order drawn); ⌫ clears this position's drawings; ◫ Tension shows who attacks what. Drawings and
   layers are your own marks and counts, never the engine's, so they work in every game, a friend's too. */
export const INK_NAMES = ["orange", "green", "blue", "red"];
export function toolsHtml() {
  return `<button class="ilc-btn gm-tool" id="gm-pen" aria-pressed="false" aria-label="Draw arrows and circles">✎ Draw</button>
    <button class="ilc-btn gm-tool gm-ink" id="gm-ink" data-ink="0" aria-label="Ink: orange" hidden><span></span></button>
    <button class="ilc-btn gm-tool" id="gm-wipe" aria-label="Clear the drawings here" hidden>⌫</button>
    <button class="ilc-btn gm-tool" id="gm-tension" aria-pressed="${!!settings.layerTension}" aria-label="Tension: who attacks what">◫ Tension</button>`;
}
export function wireTools(v, board) {
  const pen = v.querySelector("#gm-pen"), inkB = v.querySelector("#gm-ink"), wipe = v.querySelector("#gm-wipe"), ten = v.querySelector("#gm-tension");
  if (!pen) return;
  pen.onclick = () => { const on = board.draw(pen.getAttribute("aria-pressed") !== "true"); pen.setAttribute("aria-pressed", on); inkB.hidden = wipe.hidden = !on; };
  inkB.onclick = () => { const k = board.ink(board.ink() + 1); inkB.dataset.ink = k; inkB.setAttribute("aria-label", "Ink: " + INK_NAMES[k]); };
  wipe.onclick = () => board.clearMarks();
  ten.onclick = () => { settings.layerTension = !settings.layerTension; saveSettings(); ten.setAttribute("aria-pressed", settings.layerTension); board.layers(); };
}
