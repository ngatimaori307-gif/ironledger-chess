/* 1.29.0 — from Iron Ledger v8.96 (his son's app; his word 17 Dec: "when you lose a match you dont actually really notice until you scroll
   down thats not great"). A game's end shown on the board itself, as Chess.com and Lichess do:
     1. at once, a disc on each king's square: the winner's a gold crown, the loser's "#" for mate (else "0"), a draw "½" on both;
     2. END_PLATE_MS later (Lichess waits 500 ms), a plate over the middle of the board, from your side — Victory / Defeat / Draw, the
        reason, and the buttons under the board that already do the work (Rematch or Play again, Done); ▾ folds it to a chip that opens
        it again. It never closes by itself.
   The flat board places the discs on the squares' own boxes; on the 3D board the plate alone is shown. */
import { settings } from "./store.js";

const END_PLATE_MS = 500;                       // the plate's wait after the last move (Lichess Mobile's 500 ms)
const END_BADGE_CORNER = 0.3;                   // the disc's centre in from the square's top-right corner, in squares
const END_REASON = { checkmate: "by checkmate", "you resigned": "by resignation", resigned: "by resignation", resignation: "by resignation",
  stalemate: "by stalemate", repetition: "by repetition", "threefold repetition": "by repetition", "insufficient material": "insufficient material",
  "50-move rule": "by the 50-move rule", "fifty-move rule": "by the 50-move rule", time: "on time", timeout: "on time", agreed: "by agreement",
  "draw agreed": "by agreement" };
const END_CROWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5z" fill="currentColor"/><rect x="5" y="19" width="14" height="2" rx="1" fill="currentColor"/></svg>';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const state = { key: "", open: true, timer: 0, at: 0, kings: null, host: null };

export function endKings(fen) {                 // the squares of the two kings in a FEN
  const out = {}, rows = fen.split(" ")[0].split("/");
  rows.forEach((row, r) => { let f = 0; for (const ch of row) { if (/\d/.test(ch)) { f += Number(ch); continue; }
    if (ch === "K" || ch === "k") out[ch === "K" ? "w" : "b"] = "abcdefgh"[f] + (8 - r); f++; } });
  return out;
}
export function endVerdict(result, why, meWhite) {   // your side's word, and each king's mark
  const drawn = result === "1/2-1/2", whiteWon = result === "1-0", won = !drawn && whiteWon === meWhite;
  const w = String(why || "").toLowerCase(), mate = w === "checkmate";
  const lose = { cls: "lose", html: mate ? "#" : "0", label: mate ? "checkmated" : "lost" };
  const win = { cls: "win", html: END_CROWN, label: "won" }, half = { cls: "draw", html: "½", label: "draw" };
  return { title: drawn ? "Draw" : won ? "Victory" : "Defeat", tone: drawn ? "draw" : won ? "win" : "lose",
    reason: END_REASON[w] || w, marks: drawn ? { w: half, b: half } : whiteWon ? { w: win, b: lose } : { w: lose, b: win } };
}
function place(host) {                          // the discs over the kings, where the flat board shows them now
  const l = host && host.querySelector(":scope > .gend"); if (!l || !state.kings) return;
  const hr = host.getBoundingClientRect();
  for (const b of l.querySelectorAll(".gend-king")) {
    const cell = host.querySelector(`.bd-sq[data-sq="${state.kings[b.dataset.side]}"]`), cr = cell && cell.getBoundingClientRect();
    if (!cr || !cr.width || host.querySelector("canvas")) { b.hidden = true; continue; }   // the 3D board: the plate alone
    const size = cr.width; b.hidden = false; b.style.setProperty("--gend-sq", `${Math.round(size)}px`);
    b.style.transform = `translate(${Math.round(cr.right - size * END_BADGE_CORNER - hr.left)}px, ${Math.round(cr.top + size * END_BADGE_CORNER - hr.top)}px)`;
  }
}
function show(l) {
  const plate = l.querySelector(".gend-plate"), chip = l.querySelector(".gend-chip"); if (!plate || !chip) return;
  plate.hidden = !state.open; chip.hidden = state.open; l.dataset.shown = state.open ? "plate" : "chip"; place(state.host);
}
/* boardEnd(host, { result, why }, meWhite, fen, { again, done }) at a game's end; boardEnd(host, null) for a game going on.
   again / done: the buttons under the board that already do those jobs (a missing one isn't offered). */
export function boardEnd(host, over, meWhite, fen, opts = {}) {
  if (!host) return;
  if (!over || !over.result) { const l = host.querySelector(":scope > .gend"); if (l) l.remove(); clearTimeout(state.timer); state.key = ""; return; }
  const key = `${location.hash}|${over.result}|${fen}`, fresh = key !== state.key, v = endVerdict(over.result, over.why, meWhite);
  if (!fresh && host.querySelector(":scope > .gend")) { place(host); return; }   // a redraw of the same end: the layer stays as it is
  state.key = key; state.open = true; clearTimeout(state.timer); state.at = performance.now(); state.kings = endKings(fen); state.host = host;
  let l = host.querySelector(":scope > .gend"); if (!l) { l = document.createElement("div"); l.className = "gend"; host.append(l); }
  const again = opts.again && opts.again(), done = opts.done && opts.done();
  l.dataset.tone = v.tone;
  l.innerHTML = ["w", "b"].map((s) => `<span class="gend-king gend-${v.marks[s].cls}" data-side="${s}" role="img" aria-label="${s === "w" ? "White" : "Black"} ${v.marks[s].label}">${v.marks[s].html}</span>`).join("")
    + `<div class="gend-plate" role="dialog" aria-label="${esc(v.title)}" hidden><p class="gend-title">${esc(v.title)}</p><p class="gend-why">${esc(over.result)}${v.reason ? ` · ${esc(v.reason)}` : ""}</p>`
    + `<div class="gend-acts">${again ? `<button type="button" class="ilc-btn ilc-btn--primary" data-gend="again">${esc(again.textContent.trim())}</button>` : ""}${done ? `<button type="button" class="ilc-btn" data-gend="done">${esc(done.textContent.trim())}</button>` : ""}`
    + `</div><button type="button" class="ilc-btn gend-fold" data-gend="fold" title="See the board" aria-label="Fold this away to see the board">▾</button></div>`
    + `<button type="button" class="gend-chip" data-gend="open" hidden>${esc(v.title)} · ${esc(over.result)} <span aria-hidden="true">▴</span></button>`;
  l.onclick = (e) => {
    const t = e.target.closest("[data-gend]"); if (!t) return;
    const act = t.dataset.gend;
    if (act === "fold" || act === "open") { state.open = act === "open"; show(l); return; }
    const target = act === "again" ? opts.again && opts.again() : opts.done && opts.done(); if (target) target.click();
  };
  place(host);
  state.timer = setTimeout(() => { if (l.isConnected) show(l); }, END_PLATE_MS);
  requestAnimationFrame(() => { if (host.isConnected) host.scrollIntoView({ block: "nearest", behavior: settings.motion === "calm" ? "auto" : "smooth" }); });
}
/* the discs follow the board: a turned phone, a split window */
addEventListener("resize", () => { const h = state.host; if (h && h.isConnected && state.key) requestAnimationFrame(() => place(h)); });
