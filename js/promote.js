/* 1.30.0 — from Iron Ledger v9.08 (his son's app): a pawn's promotion chosen on the square itself. The four pieces, in the set he plays with, stand
   over the promotion square and run towards the middle of the board, queen first; a tap beside them (or Escape) takes the move back to his
   hand — the old window in the middle of the board had no way back. Me → "Promote to a queen without asking" plays the queen at once, except
   when that would be stalemate, and on a training board (the board's `ask`), where the answer can be a knight. */
import { Chess } from "../vendor/chess.js";
const ORDER = ["q", "n", "r", "b"], NAME = { q: "Queen", n: "Knight", r: "Rook", b: "Bishop" };
const MIN_PX = 44, SETTLE_MS = 420;                      // a finger's width; placed again once a turned phone has settled

export function stalemates(fen, from, to) {              // would a queen here leave the other side without a move, not in check?
  try { const c = new Chess(fen); c.move({ from, to, promotion: "q" }); return c.isStalemate(); } catch { return true; }   // can't tell: ask
}
/* where the picker goes: the square's middle (x, y) and size, the board's box, how many pieces → { left, top, width, height, dir } */
export function layout(x, y, square, box, n) {
  const size = Math.max(MIN_PX, square), long = size * n, side = long > box.height, w = side ? long : size, h = side ? size : long;
  const first = x - box.left - size / 2, down = y < box.top + box.height / 2, back = side ? first + long > box.width : !down;
  const clamp = (v, hi) => Math.min(Math.max(0, v), Math.max(0, hi));
  return { size, width: w, height: h, left: clamp(side && back ? first + size - w : first, box.width - w),
    top: clamp(down || side ? y - box.top - size / 2 : y - box.top + size / 2 - h, box.height - h), dir: (side ? "row" : "column") + (back ? "-reverse" : "") };
}
/* open(host, { color, pieceImg, where, pick, cancel }) → { place, close }. where() = [x, y, square] on the screen now. */
export function openPicker(host, { color, pieceImg, where, pick, cancel }) {
  const layer = document.createElement("div"), box = document.createElement("div");
  layer.className = "promo"; box.className = "promo-box"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Promote to");
  box.innerHTML = ORDER.map((t) => `<button type="button" class="promo-btn" data-p="${t}" aria-label="${NAME[t]}" title="${NAME[t]}">${pieceImg({ color, type: t })}</button>`).join("");
  layer.append(box); host.append(layer);
  let timer = 0;
  const place = () => { const [x, y, sq] = where(), r = host.getBoundingClientRect(); if (!r.width) return; const p = layout(x, y, sq, r, ORDER.length);
    Object.assign(box.style, { left: `${p.left}px`, top: `${p.top}px`, width: `${p.width}px`, height: `${p.height}px`, flexDirection: p.dir }); box.style.setProperty("--promo-sq", `${p.size}px`); };
  const refit = () => { place(); clearTimeout(timer); timer = setTimeout(place, SETTLE_MS); };
  const close = () => { removeEventListener("resize", refit); clearTimeout(timer); layer.remove(); };
  layer.addEventListener("pointerdown", (e) => e.stopPropagation());
  layer.addEventListener("click", (e) => { e.stopPropagation(); const b = e.target.closest("[data-p]"); close(); if (b) pick(b.dataset.p); else cancel(); });
  layer.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); close(); cancel(); } });
  addEventListener("resize", refit); place(); box.firstElementChild.focus({ preventScroll: true });
  return { place, close };
}
