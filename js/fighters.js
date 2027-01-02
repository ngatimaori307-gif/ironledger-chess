/* 1.22.0 — from Iron Ledger v8.54–v8.61: the fighters come in at the top of the screen in every game on this site (gameview.js). */
/* v8.54 — fighters beside the board in every game mode (his words 28 Nov 23:12 and 29 Nov 11:13: "avatars for myself and dads version …
   pop up on the side of a board match and fight each other when a piece is taken … hit with a combo when a piece of theirs is taken or
   counter if a counter is played, or block if a block happens, or dodge if you avoid trades, maybe a trade of combos if yous trade pieces";
   "i want that avatar fighting the opponent for all game modes, so my avatar will vs the opponents avatar").

   Three parts:
   1. The characters (fightart.js): ronin (him), mirror (his Mirror), brawler (his dad), shadow (a person online), android (the computer).
   2. readMove(before, fen, last, prev): what a move was, read from the rules only (chess-rules.js) — never the engine, never the server.
      So it shows in games against people too (fair play: it says nothing the board doesn't already show).
   3. The stage: the two fighters themselves come in at the top of the screen when something happens (no box, no backdrop: his 12:53),
      play the exchange, and go. Transform and opacity only (his Adreno 610); nothing in Calm motion or with reduce-motion on; nothing
      when Fighters is Off. v8.55: the fighters are his own pictures (fightart.js; Home's duel shows them too). */
import { Chess } from "../vendor/chess.js";

import { artOf, aspectOf, turnFor, warm, fighterFor, myFighter } from "./fightart.js";
export { fighterFor, myFighter };

/* ---------- 2. what a move was (the rules only) ---------- */
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const HITS = { p: 1, n: 2, b: 2, r: 3, q: 4 };                // a combo's blows for the piece taken
const NAME = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
/* → null for a quiet move, else { event, by ("w"|"b"), taken, hits, check, to }.
   events: ko (mate) · draw (stalemate) · counter (took back more than was taken, or took the piece giving check) · trade (took back the
   same) · combo (a capture) · block (out of check by putting a piece between) · dodge (the king steps out of check, or an attacked piece
   moves to a safe square) · check · power (promotion) · guard (castling). prev: the last call's answer for this board (for take-backs). */
export function readMove(before, fen, last, prev) {
  if (!before || !fen || !last || last.length < 4) return null;
  let A, B; try { A = new Chess(before); B = new Chess(fen); } catch { return null; }
  const by = before.split(" ")[1] === "b" ? "b" : "w", foe = by === "w" ? "b" : "w";
  const from = last.slice(0, 2), to = last.slice(2, 4), piece = A.get(from); if (!piece) return null;
  let taken = (A.get(to) || {}).type || null;
  if (!taken && piece.type === "p" && from[0] !== to[0]) taken = "p";                      // en passant
  const check = B.inCheck(), wasCheck = A.inCheck(), base = { by, taken, check, to, piece: piece.type };
  if (B.isCheckmate()) return { ...base, event: "ko", hits: HITS[taken] || 2 };
  if (B.isStalemate()) return { ...base, event: "draw", hits: 0 };
  if (taken) {
    const hits = HITS[taken] || 1;
    const back = prev && prev.taken && prev.to === to && prev.by === foe;                   // taking back on the square where he just took
    if ((wasCheck && prev && prev.check && prev.to === to) || (back && VALUE[taken] > VALUE[prev.taken])) return { ...base, event: "counter", hits: hits + 1 };
    if (back && VALUE[taken] === VALUE[prev.taken]) return { ...base, event: "trade", hits };
    return { ...base, event: "combo", hits };
  }
  if (wasCheck) return { ...base, event: piece.type === "k" ? "dodge" : "block", hits: 0 };
  if (check) return { ...base, event: "check", hits: 0 };
  if (last.length === 5) return { ...base, event: "power", hits: 0 };
  if (piece.type === "k" && Math.abs(from.charCodeAt(0) - to.charCodeAt(0)) === 2) return { ...base, event: "guard", hits: 0 };
  if (A.isAttacked(from, foe) && !B.isAttacked(to, foe)) return { ...base, event: "dodge", hits: 0 };
  return null;
}
const SAY = { ko: "K.O.!", draw: "Draw", counter: "Counter!", trade: "Trade", combo: "Combo", block: "Block!", dodge: "Dodge!", check: "Check!", power: "Power up!", guard: "Guard up" };
export function caption(r, meName, foeName, mine) {
  const who = mine ? meName : foeName;
  const what = r.event === "combo" || r.event === "counter" || r.event === "trade" ? `${who} took a ${NAME[r.taken]}` : r.event === "ko" ? `${who} wins` : r.event === "draw" ? "No moves left" : r.event === "power" ? `${who} promoted` : r.event === "guard" ? `${who} castled` : r.event === "check" ? `${who} gives check` : r.event === "block" ? `${who} blocked the check` : `${who} got out of the way`;
  return { big: SAY[r.event] + (r.event === "combo" && r.hits > 1 ? ` ×${r.hits}` : ""), small: what };
}

/* ---------- 3. the stage: just the two fighters over the screen (no box, no backdrop: his 12:53) ----------
   v8.56: drawn by fightrig.js on one canvas — bodies that bend and breathe, springs, hit-stops, sparks, the piece taken flying out
   (his 16:36: "id like them to feel real and animated"). The words stay page text over the canvas. */
const FIG_H = 136;                                          // a fighter's height on screen, CSS px
const POP_H = 176;                                          // the room they take at the top of the screen (a leap and a fall fit)
const HOLD_MS = 650;                                        // they stay this long after the exchange
const QUEUE_MAX = 2;                                        // fast play: older exchanges are dropped, the newest always shows
const FAST = 1.6;                                           // while another exchange waits, this one plays this much faster
const STYLE = `
.fight-pop { position: fixed; top: calc(env(safe-area-inset-top, 0px) + 4px); left: 50%; width: min(100vw, 460px); height: ${POP_H}px; z-index: 60;
  pointer-events: none; transform: translateX(-50%); }
@media (orientation: landscape) and (max-height: 520px) { .fight-pop { width: min(48vw, 380px); left: auto; right: 6px; transform: none; } }
.fight-pop[hidden] { display: none; }
.fight-pop canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.fight-pop .f-words { position: absolute; left: 0; right: 0; top: 8px; text-align: center; opacity: 0; }
.fight-pop .f-say { font: 800 20px/1.1 "Cinzel", Georgia, serif; letter-spacing: .06em; color: #ffe9a8; -webkit-text-stroke: 4px #1b1a26; paint-order: stroke fill; }
.fight-pop .f-sub { font: 700 11px/1.3 system-ui, sans-serif; color: #fff; -webkit-text-stroke: 3px #1b1a26; paint-order: stroke fill; }
.fight-pop .f-hits { position: absolute; top: 52px; font: 900 15px/1 "Cinzel", Georgia, serif; color: #fff4c8; -webkit-text-stroke: 3px #3a1606; paint-order: stroke fill; opacity: 0; }
.fight-pop .f-hits.f-left { left: 12px; } .fight-pop .f-hits.f-right { right: 12px; }`;
const cut = (s) => String(s || "").slice(0, 24);
const anim = (el, frames, ms, delay = 0, fill = "none") => el.animate(frames, { duration: ms, delay, fill, easing: "ease-out" });
/* where they stand on the canvas: feet near the bottom, apart by most of the width */
const STAND = 0.24;                                         // each stands this share of the width in from his edge
const placePop = (w, h) => ({ left: Math.max(FIG_H * 0.48, w * STAND), right: w - Math.max(FIG_H * 0.48, w * STAND), ground: h - 8, figH: FIG_H });

const still = (s) => s.motion === "calm" || matchMedia("(prefers-reduced-motion: reduce)").matches || s.fightPop === "off";
const runs = new WeakMap();                                  // board → { prev, fen, busy, queue }

/* a game screen sets board.fight = { me: () => "w" | "b", foe: () => ({ name, kind }), person: true when the other side is a person };
   kind may be left out: fighterFor(name) then, else "shadow" for a person, "android" for a computer. */
function kinds(board, settings) {
  const f = board.fight, foe = f.foe() || {};
  return { meKind: myFighter(settings), foeKind: foe.kind || fighterFor(foe.name, settings) || (f.person ? "shadow" : "android"), foeName: foe.name || (f.person ? "Them" : "Computer") };
}

/* 1.37.0: an exchange ends with the page its board is on: it had gone on over the next one */
if (typeof addEventListener === "function") addEventListener("hashchange", () => { const pop = document.querySelector(".fight-pop"); if (pop && pop.dataset.at !== location.hash) pop.hidden = true; });

/* Board.set calls this for each move it animates (a game screen's board only). */
export function onMove(board, { before, fen, last }, settings) {
  const run = runs.get(board) || { prev: null, fen: null, busy: false, queue: [] }; runs.set(board, run);
  if (!run.warmed && !still(settings)) { const k = kinds(board, settings); run.warmed = readied([k.meKind, k.foeKind]); }   // both fighters read once, at the first move
  if (run.fen !== before) run.prev = null;                    // a new game, a jump or a take-back: no "taking back" across it
  const r = readMove(before, fen, last, run.prev); run.prev = r || { by: before.split(" ")[1], taken: null, to: last && last.slice(2, 4) }; run.fen = fen;
  if (!r || still(settings) || !board.el.isConnected) return r;
  run.queue.push(r); while (run.queue.length > QUEUE_MAX) run.queue.shift();
  if (!run.busy) next(board, run, settings);
  return r;
}

/* 1.35.0 (Iron Ledger v9.72): their moves, or the still pictures where those can't be read */
const readied = (pair) => import("./fightmoves.js").then((m) => Promise.all(pair.map(m.loadMoves))).then((b) => (b.every(Boolean) ? b : warm(pair))).catch(() => warm(pair));

async function next(board, run, settings) {
  const r = run.queue.shift(); if (!r) { run.busy = false; return; }
  if (!board.el.isConnected || !board.fight) { run.queue.length = 0; run.busy = false; return; }
  run.busy = true;
  const { meKind, foeKind, foeName } = kinds(board, settings), mine = r.by === board.fight.me(), meName = "You";
  await (run.warmed || readied([meKind, foeKind]));            // read already after the first move: no wait in play
  const { Stage, exchange, TIMING } = await import("./fightrig.js");
  /* v8.57 (his 18:46: "after the opponent dodged the characters popped up in 3d but a few seconds later the screen flashed for a second"):
     the cause isn't known yet (his full test will say whether the 3D graphics were lost then). What is in the fight's hands: one pop, one
     canvas and one stage for the whole visit, its fighters' drawing layers kept and used again (v8.56 made new ones at every exchange,
     for the phone's graphics memory to clear), and each exchange noted in the error console's record, so a 3D loss can be lined up with it. */
  let pop = document.querySelector(".fight-pop");
  if (!pop) {
    if (!document.getElementById("fight-style")) { const st = document.createElement("style"); st.id = "fight-style"; st.textContent = STYLE; document.head.append(st); }
    pop = document.createElement("div"); pop.className = "fight-pop"; pop.setAttribute("role", "status"); document.body.append(pop);
    pop.innerHTML = `<canvas aria-hidden="true"></canvas><div class="f-hits"></div><div class="f-words"><div class="f-say"></div><div class="f-sub"></div></div>`;
  }
  pop.hidden = false; pop.dataset.at = location.hash;
  const words = caption(r, meName, foeName, mine);
  pop.querySelector(".f-say").textContent = cut(words.big); pop.querySelector(".f-sub").textContent = cut(words.small);   // page text: no markup needed
  pop.setAttribute("aria-label", `${words.big} ${words.small}`);
  const say = pop.querySelector(".f-words"), hits = pop.querySelector(".f-hits");
  const stage = pop._stage || (pop._stage = new Stage(pop.querySelector("canvas"), placePop, {}));
  stage.opts.onHit = (n, by) => {
    if (n < 2) return;                                         // the counter from the second blow on, on the striker's side
    hits.className = "f-hits " + (by === stage.L ? "f-left" : "f-right"); hits.textContent = `${n} HITS`;
    anim(hits, [{ opacity: 1, transform: "scale(1.6)" }, { opacity: 1, transform: "scale(1)" }, { opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(1)" }], 900);
  };
  if (!(await stage.cast(meKind, foeKind))) { run.busy = false; return next(board, run, settings); }
  await stage.ready(r, mine);                                  // 1.35.0: the sheets of the moves this exchange is made of
  const note = (what) => { if (window.ILDev && window.ILDev.trace) window.ILDev.trace("fight", `${r.event} ${what} (canvas ${stage.cv.width}×${stage.cv.height}${board.v3d ? ", 3D board" : ""})`); };
  stage.fit(); stage.speed = run.queue.length ? FAST : 1; stage.start(); note("shown");
  stage.enter(); anim(say, [{ opacity: 0, transform: "scale(.7)" }, { opacity: 1, transform: "scale(1)" }], TIMING.enter * 0.6, 0, "forwards");
  const lead = TIMING.enter * 0.6; let ms = 0;
  stage.at(lead, () => { ms = exchange(stage, r, mine); });      // the exchange starts as they land
  await stage.after(lead + 1); await stage.after(ms + HOLD_MS);
  stage.exit(); anim(say, [{ opacity: 1 }, { opacity: 0 }], TIMING.exit, 0, "forwards");
  await stage.after(TIMING.exit + 40);
  stage.stop(); stage.g.setTransform(1, 0, 0, 1, 0, 0); stage.g.clearRect(0, 0, stage.cv.width, stage.cv.height); note("gone");
  next(board, run, settings);
}
