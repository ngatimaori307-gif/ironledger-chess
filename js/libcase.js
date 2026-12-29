/* 1.36.0 — from Iron Ledger v9.71 (his son's app). */
/* v9.71 — the Library's bookcases and books, dressed after the three pictures he made of the room (27 Dec 15:46: "here are some images i mae for the 3d library room would this be better and can you use these and make it actually better"; his picture of
   the room as it was: thin spines nobody could read). His: broad books in gilt leather with their names across them, a golden sign at the foot of each, brass plates with pointed ends, a case of dark carved walnut, light behind the books that hold a
   game. The case's front, the plates, the leather and the gilt are pictures with their light in them (tools/rooms3d/library.py), so nothing is lit on the phone; names and signs are painted here, into one picture a bookcase. His own openings carry their first
   move in large gold. The empty end of a shelf holds things of the rooms (app/rooms) or a few old volumes. */
import { hashOf, leatherOf } from "./libplan.js";

export const COVER = { w: 192, h: 282, pad: 4, face: '"Cinzel", Georgia, serif', wide: .725, tall: .43, top: .175, most: 34, lead: 1.05, sign: .36, signAt: .775, rule: .612, lines: 5, squeeze: .88, grain: .62, first: .54, apart: .06, under: .66,
  move: '700 PXpx Georgia, "Times New Roman", serif' };      // a book's picture (px); its name: the share of the width and the height it may take, from where, the largest letters, lines, how much the letters are drawn in; first, apart, under: a name in two parts, the first one's share of the height, the space between, how large the second may be beside it; the sign's size and place, and the rule's, from the top; grain: how strongly the leather shows
const PICS = { leather: "library/leather.webp", gilt: "library/gilt.webp", front: "library/front.webp", plate: "library/plate.webp", behind: "library/behind.webp", lamp: "library/lamp.webp", ladder: "library/ladder.webp" };
/* a chapter's sign: the first of these its name answers to; else one of the men, by its name */
const SIGNS = [[/world champ|crown|king|steinitz|lasker|capablanca/i, "crown"], [/immortal|evergreen|brillian|sacrific/i, "star"], [/caf|salon|r.gence|paris/i, "scroll"], [/machine|engine|computer|turk|deep|alpha|stockfish|leela|robot/i, "gear"], [/war|battle|attack|gambit/i, "swords"], [/defen[cs]e|fortress/i, "shield"], [/endgame|ending/i, "flag"], [/women|queen/i, "queen"], [/clock|time/i, "clock"],
  [/map|travel|silk|india|persia|arab|world/i, "globe"], [/learn|school|train|method|habit|study/i, "book"], [/poison|murder|mystery|crime|prison/i, "mask"], [/source|index|reading/i, "scroll"], [/puzzle|problem|combin/i, "puzzle"], [/knight/i, "knight"], [/bishop/i, "bishop"], [/rook|castle/i, "rook"], [/pawn/i, "pawn"]];
const MEN = ["king", "queen", "rook", "bishop", "knight", "pawn"], THINGS = ["globe", "helm", "compass", "chessclock", "cup", "telescope", "gramophone", "coins"];
export const signOf = (c) => { const t = c.title || ""; for (const [re, name] of SIGNS) if (re.test(t)) return name; return MEN[hashOf(c.id) % MEN.length]; };
/* what stands in the empty end of a shelf: by the shelf's own number, so it is always the same thing */
export const thingFor = (n) => THINGS[n % THINGS.length];

const kept = new Map();
export function picture(path) {                              // one of the app's pictures, asked for once; it never fails: null when it can't be had
  if (!kept.has(path)) kept.set(path, new Promise((ok) => { const im = new Image(); im.decoding = "async"; im.onload = () => ok(im); im.onerror = () => ok(null); im.src = "img/" + path; }));
  return kept.get(path);
}
/* everything the room is dressed with, before it is built (a slow phone waits at most `ms`; what comes later is left out this once) */
export async function art(ms = 4000) {
  const names = Object.keys(PICS), out = {}, wait = new Promise((ok) => setTimeout(() => ok(null), ms));
  await Promise.all([...["A", "e4"].map((t) => Promise.race([document.fonts.load(letters(t, 40), t).catch(() => null), wait])), ...names.map(async (n) => { out[n] = await Promise.race([picture(PICS[n]), wait]); })]); return out;      // the letters too: a name is measured in its own face
}

/* ---------- a book's cover ---------- */
const gold = (g, y0, y1) => { const v = g.createLinearGradient(0, y0, 0, y1); v.addColorStop(0, "#FFF3CB"); v.addColorStop(.45, "#F6D488"); v.addColorStop(.75, "#D9A048"); v.addColorStop(1, "#F0CB78"); return v; };
const MOVE = /^((\d+\.{1,3})?[KQRBN]?[a-h]?x?[a-h][1-8]\s?)+$/, letters = (text, size) => (MOVE.test(text) ? COVER.move.replace("PX", size) : `700 ${size}px ${COVER.face}`);      // a move by itself on a line keeps its small letters (Cinzel has none): 1.e4, not 1.E4
const widths = new Map();
function wide(g, text) { if (!widths.has(text)) { g.font = letters(text, 100); widths.set(text, g.measureText(text).width / 100); } return widths.get(text); }      // at 1 px
/* a long name in two parts, the first large and the rest under it in smaller letters, as on the books in his picture ("Paul Morphy", under it "American genius"): at its colon, or where "his", "her" or "from" goes on after a comma */
export function nameParts(title) {
  const at = title.indexOf(": "); if (at > 2) return [title.slice(0, at), title.slice(at + 2)];
  const m = /^([^,]{4,}), ((?:his|her|from)\s.+)$/i.exec(title); return m ? [m[1], m[2]] : [title, ""];
}
const capitals = (word) => (/(^|\W)[KQRBN]?x?[a-h][1-8]/.test(word) ? word : word.toUpperCase());      // a move keeps its letters: 1.Nf3
/* a name's lines: every way to break it into up to COVER.lines, the one that can be drawn largest in w × h; a lone short word on a line only where that makes the letters much larger */
export function nameLines(g, title, w, h, most = COVER.most) {
  const words = title.split(/\s+/).filter(Boolean).map(capitals), n = words.length; let best = null;
  const cuts = (from, lines) => { if (from === n) return tryIt(lines); if (lines.length >= COVER.lines) return; for (let to = from + 1; to <= n; to++) cuts(to, [...lines, words.slice(from, to).join(" ")]); };
  const tryIt = (lines) => { const size = Math.min(most, h / (lines.length * COVER.lead), w / Math.max(...lines.map((l) => wide(g, l) * COVER.squeeze))), alone = lines.slice(0, -1).filter((l) => l.length < 4).length, score = size * (1 - .06 * alone) * (1 - .015 * lines.length); if (!best || score > best.score + 1e-6) best = { lines, size, score }; };
  if (n > 9) { const half = Math.ceil(n / COVER.lines); tryIt(Array.from({ length: Math.ceil(n / half) }, (_, i) => words.slice(i * half, (i + 1) * half).join(" "))); } else cuts(0, []);
  return best || { lines: [""], size: most, score: 0 };
}
/* one book in its bookcase's picture, its corner at (x, y). b: { title, leather, sign (a picture), big ("e4": his openings by their first move) } → { lines, size } */
export function paintCover(g, x, y, b, pics) {
  const C = COVER, w = C.w, h = C.h, mid = w / 2; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.fillStyle = b.leather; g.fillRect(0, 0, w, h);
  if (pics.leather) { g.globalCompositeOperation = "hard-light"; g.globalAlpha = C.grain; g.drawImage(pics.leather, 0, 0, w, h); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; }
  const round = g.createLinearGradient(0, 0, w, 0), fall = g.createLinearGradient(0, 0, 0, h);                 // its back is round: dark where it turns away, the lamp on its left
  for (const [at, c] of [[0, "rgba(0, 0, 0, .66)"], [.07, "rgba(0, 0, 0, .22)"], [.2, "rgba(255, 226, 180, .13)"], [.38, "rgba(255, 226, 180, .06)"], [.7, "rgba(0, 0, 0, .06)"], [.92, "rgba(0, 0, 0, .34)"], [1, "rgba(0, 0, 0, .74)"]]) round.addColorStop(at, c);
  for (const [at, c] of [[0, "rgba(255, 214, 150, .16)"], [.05, "rgba(255, 214, 150, .04)"], [.5, "rgba(0, 0, 0, 0)"], [1, "rgba(0, 0, 0, .34)"]]) fall.addColorStop(at, c);
  g.fillStyle = round; g.fillRect(0, 0, w, h); g.fillStyle = fall; g.fillRect(0, 0, w, h);
  if (pics.gilt) g.drawImage(pics.gilt, 0, 0, w, h); else { g.strokeStyle = "#D6AC58"; g.lineWidth = 2.5; g.strokeRect(w * .085, h * .055, w * .83, h * .89); }
  g.textAlign = "center"; g.textBaseline = "middle";
  const struck = (text, tx, ty, size) => { g.save(); g.translate(tx, ty); g.scale(C.squeeze, 1); g.font = letters(text, size); g.fillStyle = "rgba(6, 2, 0, .92)"; g.fillText(text, 1.4, size * .075 + 1.2); g.fillText(text, -.6, .8); g.fillStyle = gold(g, -size * .42, size * .42); g.fillText(text, 0, 0); g.restore(); };
  if (b.big) { const L = nameLines(g, b.title, w * C.wide, h * .16); L.lines.forEach((l, i) => struck(l, mid, h * .20 + (i + .5) * L.size * C.lead, L.size)); const rows = b.big.split(" "), s = Math.min(h * (rows.length > 1 ? .21 : .30), ...rows.map((t) => w * .72 / wide(g, t)));      // 1.36.0: his first move and the answer, one under the other
    rows.forEach((t, i) => { g.save(); g.translate(mid, h * .60 + (i - (rows.length - 1) / 2) * s * 1.08); g.font = letters(t, s); g.fillStyle = "rgba(10, 4, 1, .85)"; g.fillText(t, 2, 3); g.fillStyle = gold(g, -s * .4, s * .4); g.fillText(t, 0, 0); g.restore(); }); g.restore(); return { lines: L.lines.length, size: L.size }; }
  const [name, rest] = nameParts(b.title), box = h * C.tall, L = nameLines(g, name, w * C.wide, rest ? box * C.first : box), M = rest ? nameLines(g, rest, w * C.wide, box * (1 - C.first - C.apart), L.size * C.under) : null;
  const one = L.lines.length * L.size * C.lead, gap = M ? box * C.apart : 0, all = one + gap + (M ? M.lines.length * M.size * C.lead : 0), y0 = h * C.top + (box - all) / 2;
  L.lines.forEach((l, i) => struck(l, mid, y0 + (i + .5) * L.size * C.lead, L.size)); if (M) M.lines.forEach((l, i) => struck(l, mid, y0 + one + gap + (i + .5) * M.size * C.lead, M.size));
  g.fillStyle = gold(g, h * C.rule - 2, h * C.rule + 2); g.fillRect(w * .30, h * C.rule + h * .022, w * .40, 1.8); g.save(); g.translate(mid, h * C.rule + h * .025); g.rotate(Math.PI / 4); g.fillRect(-3, -3, 6, 6); g.restore();
  if (b.sign) { const s = w * C.sign; g.drawImage(b.sign, mid - s / 2, h * C.signAt - s / 2, s, s); }
  g.restore(); return { lines: L.lines.length, size: L.size };
}
/* a few old volumes with no name: what fills a shelf's end. One picture for the whole room, volumes side by side; wide: how many */
export function volumes(leathers, many = 7) {
  const c = document.createElement("canvas"); c.width = 64 * many; c.height = 256; const g = c.getContext("2d");
  for (let i = 0; i < many; i++) { const x = i * 64, top = 14 + (hashOf("v" + i) % 34); g.fillStyle = leathers[(i * 5 + 2) % leathers.length]; g.fillRect(x + 1, top, 62, 256 - top); const s = g.createLinearGradient(x, 0, x + 64, 0); s.addColorStop(0, "rgba(0,0,0,.62)"); s.addColorStop(.28, "rgba(255,235,200,.16)"); s.addColorStop(.7, "rgba(0,0,0,.10)"); s.addColorStop(1, "rgba(0,0,0,.66)"); g.fillStyle = s; g.fillRect(x, top, 64, 256 - top);
    for (const k of [.10, .16, .52, .84, .90]) { g.fillStyle = gold(g, 0, 256); g.globalAlpha = .82; g.fillRect(x + 5, top + (256 - top) * k, 54, k === .52 ? 2 : 3); g.globalAlpha = 1; } }
  return c;
}
/* a section's plate: its number and its name in gold on old brass, as in his pictures */
export function plateCanvas(plate, label) {
  const c = document.createElement("canvas"), W = 860, H = 118, END = 90, mid = W / 2; c.width = W; c.height = H; const g = c.getContext("2d");
  if (plate) { const k = plate.height / H, e = END * k; g.drawImage(plate, 0, 0, e, plate.height, 0, 0, END, H); g.drawImage(plate, e, 0, plate.width - 2 * e, plate.height, END, 0, W - 2 * END, H); g.drawImage(plate, plate.width - e, 0, e, plate.height, W - END, 0, END, H); }      // its pointed ends as they are, its middle drawn out
  else { g.fillStyle = "#4A3517"; g.fillRect(30, 14, W - 60, 90); }
  let size = 52; g.font = `700 ${size}px ${COVER.face}`; const room = 660, need = g.measureText(label.toUpperCase()).width; size = Math.min(size, size * room / Math.max(1, need)); const lines = size < 33 && label.includes(" ") ? 2 : 1;
  const words = label.toUpperCase().split(" "); let rows = [label.toUpperCase()]; if (lines === 2) { let best = null; for (let i = 1; i < words.length; i++) { const r = [words.slice(0, i).join(" "), words.slice(i).join(" ")], m = Math.max(...r.map((t) => wide(g, t))); if (!best || m < best[0]) best = [m, r]; } rows = best[1]; size = Math.min(37, room / best[0]); }
  g.font = `700 ${size}px ${COVER.face}`; g.textAlign = "center"; g.textBaseline = "middle"; rows.forEach((t, i) => { const y = 60 + (i - (rows.length - 1) / 2) * size * 1.05; g.fillStyle = "rgba(12, 6, 1, .9)"; g.fillText(t, mid + 1.6, y + 3); g.save(); g.translate(0, y); g.fillStyle = gold(g, -size * .42, size * .42); g.fillText(t, mid, 0); g.restore(); }); return c;
}
/* the light round a book that holds a game to play through: along its edges, falling off outwards; the cover itself stays clear. A book's picture lies in its middle, HALO.in of it wide and high */
export const HALO = { px: [160, 216], in: .80 };
export function haloCanvas() {
  const c = document.createElement("canvas"), [w, h] = HALO.px; c.width = w; c.height = h; const g = c.getContext("2d"), x = w * (1 - HALO.in) / 2, y = h * (1 - HALO.in) / 2, bw = w * HALO.in, bh = h * HALO.in;
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.rect(x + bw - 1, y + 1, -(bw - 2), bh - 2); g.clip("evenodd"); for (const [blur, a] of [[15, .9], [7, .9], [2.5, 1]]) { g.shadowColor = `rgba(255, 190, 90, ${a})`; g.shadowBlur = blur; g.fillStyle = "#FFC25E"; g.fillRect(x, y, bw, bh); } g.restore();
  return c;
}
/* the inside of a case: dark boards, the light falling from each shelf's top */
export function insideCanvas(rows) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 384; const g = c.getContext("2d"), h = c.height / rows; g.fillStyle = "#1C0E07"; g.fillRect(0, 0, 256, 384); g.globalAlpha = .5; for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? "#2E190D" : "#120804"; g.fillRect((i * 53) % 256, 0, 2 + i % 5, 384); } g.globalAlpha = 1;
  for (let r = 0; r < rows; r++) { const y = r * h, v = g.createRadialGradient(128, y + h * .2, 4, 128, y + h * .35, 150); v.addColorStop(0, "rgba(255, 170, 80, .62)"); v.addColorStop(.5, "rgba(210, 110, 40, .26)"); v.addColorStop(1, "rgba(0, 0, 0, .35)"); g.fillStyle = v; g.fillRect(0, y, 256, h); const t = g.createLinearGradient(0, y, 0, y + h); t.addColorStop(0, "rgba(0,0,0,.62)"); t.addColorStop(.12, "rgba(0,0,0,0)"); t.addColorStop(.85, "rgba(0,0,0,0)"); t.addColorStop(1, "rgba(0,0,0,.55)"); g.fillStyle = t; g.fillRect(0, y, 256, h); }
  for (const x of [0, 1]) { const s = g.createLinearGradient(x ? 256 : 0, 0, x ? 216 : 40, 0); s.addColorStop(0, "rgba(0,0,0,.75)"); s.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = s; g.fillRect(0, 0, 256, 384); } return c;
}
/* a book's cover by itself, for the one on the desk: twice as sharp as on its shelf */
export function coverCanvas(b, pics, times = 2) { const c = document.createElement("canvas"); c.width = COVER.w * times; c.height = COVER.h * times; const g = c.getContext("2d"); g.scale(times, times); paintCover(g, 0, 0, b, pics); return c; }
/* a book as the room needs it: its leather, its sign, the large letters of his own first-move books */
const SHELF_SIGN = { op: "tree", best: "star", les: "book", opp: "swords" };              // 1.36.0: his own four shelves (js/mybook.js), each with its sign
export function bookOf(c, part, leathers) { const m = /^(White|Black): (.+)$/.exec(c.title || ""), moves = m && MOVE.test(m[2]);
  return { id: c.id, title: moves ? m[1] : c.title, name: c.title, leather: leathers[leatherOf(c.id, leathers.length)], sign: SHELF_SIGN[String(c.id).split("-")[0]] || signOf(c), big: moves ? m[2] : "", game: !!c.games }; }
