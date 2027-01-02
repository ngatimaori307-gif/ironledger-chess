/* v9.56 — a small board drawn on one canvas, for lists: the position itself beside its name (Endgame School's classic ten). The app's own wooden men,
   each picture read once; no board of the page's is made for it. Drawn when it comes near the window. */
const MEN = {}, SQUARES = { light: "#D9BC8A", dark: "#7C4C2B", edge: "#1B0B03" }, NEAR = "240px", GROW = 1.1;   // a man a little larger than his square, with a dark edge: he is 9 to 17 px high
function man(code) { return MEN[code] ||= new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = (window.WOOD_PIECES || {})[code] || ""; }); }
export function placed(fen) {                                // [{ code: "wK", file, rank }] from the first part of a FEN, rank 0 at the top
  return fen.split(" ")[0].split("/").flatMap((row, r) => { let f = 0; const out = []; for (const c of row) { if (c >= "1" && c <= "8") f += +c; else out.push({ code: (c === c.toUpperCase() ? "w" : "b") + c.toUpperCase(), file: f++, rank: r }); } return out; });
}
export async function tiny(cv, fen, black) {
  const px = Math.round((cv.clientWidth || 72) * Math.min(3, devicePixelRatio || 1)), s = px / 8, g = cv.getContext("2d"); cv.width = cv.height = px;
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { g.fillStyle = (r + f) % 2 ? SQUARES.dark : SQUARES.light; g.fillRect(Math.floor(f * s), Math.floor(r * s), Math.ceil(s), Math.ceil(s)); }
  for (const p of placed(fen)) { const i = await man(p.code), f = black ? 7 - p.file : p.file, r = black ? 7 - p.rank : p.rank; if (!i || !cv.isConnected) continue; g.shadowColor = SQUARES.edge; g.shadowBlur = s * .12; const w = s * GROW, o = (w - s) / 2; g.drawImage(i, f * s - o, r * s - o * 2, w, w); g.shadowBlur = s * .05; g.drawImage(i, f * s - o, r * s - o * 2, w, w); }
}
export function tinies(root) {                               // every canvas[data-fen] under root, as it comes near
  const see = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { see.unobserve(e.target); tiny(e.target, e.target.dataset.fen, e.target.dataset.side === "black"); } }, { rootMargin: NEAR });
  for (const c of root.querySelectorAll("canvas[data-fen]")) see.observe(c);
}
