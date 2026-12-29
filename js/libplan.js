/* 1.36.0 — from Iron Ledger v9.71 (his son's app). */
/* v8.33 — the Book's 3D library, its plan: where the bookcases stand, how the books fill a shelf, where the camera goes, and which light
   the room is in. Plain numbers and no imports, so tools/regress_extra.py runs it in node (library3d.js draws from it).
   Units are metres; the room's centre is where he stands. */
export const PLAN = {
  radius: 6.2,                     // the bookcases' distance from the centre of the room
  arc: 34,                         // degrees between two bookcases
  eye: 1.62,                       // the camera's height standing in the room
  back: 1.0, beside: 0.11,         // he stands this far behind the room's centre; on a narrow screen further, so a whole bookcase fits with this much (m) either side of it (v9.71)
  fov: 52,                         // the camera's height of view (degrees)
  look: 2.18,                      // the height he looks at on a bookcase
  /* v9.71 (his three pictures of the room, 27 Dec 15:46): a bookcase carved in walnut, four shelves high, and broad books with their names across them, five to a shelf, instead of thin spines. tools/rooms3d/library.py CASE has the same numbers (its picture lies on this case) */
  case: { w: 3.12, h: 4.72, d: 0.52, base: 0.30, top: 0.42, side: 0.17, inset: 0.05, rows: 4, edge: 0.085, frame: 0.04 },   // width, height, depth, plinth, cornice, posts, the books' margin, shelves, a board's edge, how far the carved front stands before the books
  book: { w: [0.40, 0.56], h: 0.80, d: 0.32, gap: 0.022, row: 5, rise: 0.045 },       // a book's width (least, most) and height, its depth, the gap, how many to a shelf, how much shorter some are
  plate: { w: 1.90, h: 0.262, low: 0.055 },    // a section's brass plate, on the board over its first shelf; low: how far under the board's middle it hangs, so it covers no name above it
  across: { least: 1.46, tall: 1.9 },   // v8.84: up close, this many metres of a shelf fill the screen (more on its side: tall × width ÷ height); swipe for the rest
  near: [1.1, 0.18],               // walking up to a shelf: the nearest the camera comes (m), and the room kept either side of the books (m)
  desk: { x: 0, z: -1.45, w: 1.7, d: 0.86, h: 0.8 },   // the desk in front of him
  open: { w: 0.42, d: 0.61, t: 0.06 },                 // a book on the desk: one page's width, its height, its thickness (v9.71: upright, the shape of the books on the shelves)
  readFrom: [0, 2.12, -0.62], readAt: [0, 0.95, -1.5],          // the reading view: over the desk, looking down at the open book
  deskFrom: [0, 2.05, -0.2], deskAt: [0, 0.8, -1.5],             // the desk view: a book just put down
  scene: { dist: 0.9, top: 0.07, bottom: 0.48, fill: 0.86, tilt: -0.35, side: 1.2, left: 0.48 },   // side: from this screen shape (width ÷ height) the
                                   // picture stands on the left and the page on the right (app.css .scene-up in landscape); left: the picture's share of the width   // the picture that rises above the page: its distance from the camera, the screen
                                   // share it fits between (from the top: under the ribbon, above the page at half height), how much of that it fills, its lean back
  night: [18, 6],                  // moonlight from 18:00 to 06:00 (the eye log's evening also starts at 18:00)
};

/* The angle (radians) of bookcase k of n: the middle case straight ahead, the others round him in an arc. */
export function caseAngle(k, n) { return (k - (n - 1) / 2) * PLAN.arc * Math.PI / 180; }

/* Where a bookcase stands and the way it faces (its front looks at the centre of the room). */
export function casePlace(k, n) {
  const a = caseAngle(k, n), r = PLAN.radius;
  return { x: r * Math.sin(a), z: -r * Math.cos(a), turn: -a, angle: a };
}

/* The height of shelf s (0 = top) on a case of `shelves` shelves: the board the books stand on, and the room above it. */
export function shelfAt(s, shelves) {
  const C = PLAN.case, inner = C.h - C.base - C.top, each = inner / shelves;
  return { y: C.h - C.top - (s + 1) * each, room: each };
}

/* v9.71: a section's books in rows of up to PLAN.book.row, as even as can be. → [{ part, books, row, head }]; head: this row carries the section's plate */
export function rowsOf(part) {
  const all = part.chapters || [], many = Math.max(1, Math.ceil(all.length / PLAN.book.row)), out = []; let at = 0;
  for (let r = 0; r < many; r++) { const take = Math.ceil((all.length - at) / (many - r)); out.push({ part, books: all.slice(at, at + take), row: r, head: r === 0 }); at += take; }
  return out;
}
/* The sections on the bookcases, in the Book's order: one that would be cut in two by a bookcase's end starts the next bookcase, if it fits there whole; one that is cut has its plate again. → [bookcase: rows] */
export function arrange(parts) {
  const cases = [[]], R = PLAN.case.rows;
  for (const p of parts) { const rows = rowsOf(p), last = cases[cases.length - 1]; if (last.length && last.length + rows.length > R && rows.length <= R) cases.push([]);
    for (const row of rows) { if (cases[cases.length - 1].length >= R) { cases.push([]); row.head = true; } cases[cases.length - 1].push(row); } }
  return cases;
}
/* Along a shelf: each book's centre (x from the case's middle) and width; n books of one width, standing from the left when there is room left for something beside them, else in the middle. left: that room (metres), from x on. */
export function placeRow(n, first = 0) {
  const C = PLAN.case, B = PLAN.book, inner = C.w - 2 * C.side - 2 * C.inset, w = Math.min(B.w[1], Math.max(B.w[0], (inner - B.gap * Math.max(0, n - 1)) / Math.max(1, n))), used = n * w + Math.max(0, n - 1) * B.gap, spare = inner - used;
  const beside = spare > 0.3, x0 = beside && first % 2 ? inner / 2 - used : beside ? -inner / 2 : -used / 2;            // every other shelf stands to the right
  return { books: Array.from({ length: n }, (_, i) => ({ x: x0 + w / 2 + i * (w + B.gap), w })), used, left: beside ? { from: first % 2 ? -inner / 2 : x0 + used, w: spare } : null, middle: x0 + used / 2 };
}
export function hashOf(t) { let h = 2166136261; for (const ch of t) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
/* A book's own height: a little less for some, by its name, so a shelf isn't a wall */
export const bookHigh = (id) => PLAN.book.h - PLAN.book.rise * ((hashOf(id) >>> 9) % 4) / 3;
/* A book's leather, by its name: the same as on the flat bookcases, so a book keeps its colour. */
export const leatherOf = (id, leathers) => hashOf(id) % leathers;

/* v8.84: the stretches a shelf of `used` metres is looked at in, up close: each one's middle (x from the case's middle) and its width. */
export function shelfStops(used, aspect, middle = 0) {      // middle: where the shelf's books have their middle (v9.71: some stand to one side)
  const avail = PLAN.case.w - 2 * PLAN.case.side - 2 * PLAN.case.inset;   // v8.85: a shelf of one book is still looked at a shelf wide, not a book wide
  const wide = Math.min(avail, Math.max(PLAN.across.least, PLAN.across.tall * aspect)), n = Math.max(1, Math.ceil(used / wide - 0.05));
  return { wide, at: Array.from({ length: n }, (_, i) => (n === 1 ? 0 : -(used - wide) / 2 + i * (used - wide) / (n - 1)) + middle) };
}

/* The camera's place and target: standing in the room facing case k; walked up to shelf s of case k. */
export function roomPose(k, n, aspect = 1) {
  const a = caseAngle(k, n), r = PLAN.radius, C = PLAN.case, half = Math.tan(PLAN.fov * Math.PI / 360) * aspect, back = Math.max(PLAN.back, (C.w / 2 + PLAN.beside) / half + C.d / 2 + C.frame - r);
  return { from: [-back * Math.sin(a), PLAN.eye, back * Math.cos(a)], at: [r * Math.sin(a), PLAN.look, -r * Math.cos(a)] };
}
/* How far back the camera must stand for a width of `used` metres to fill the screen across, at this screen shape (width ÷ height). */
export function fitDistance(used, aspect) {
  const half = Math.tan(PLAN.fov * Math.PI / 360) * aspect;
  return Math.max(PLAN.near[0], Math.min(PLAN.radius + PLAN.back, (used / 2 + PLAN.near[1]) / half));
}
export function nearPose(k, n, s, shelves, used = PLAN.case.w, aspect = 1, x = 0) {   // x: metres along the shelf from its middle
  const a = caseAngle(k, n), sh = shelfAt(s, shelves), y = sh.y + sh.room * 0.45, r = PLAN.radius, d = r - fitDistance(used, aspect) - PLAN.case.d / 2;   // v8.84: from the spines, not the middle of the case
  const sx = x * Math.cos(a), sz = x * Math.sin(a);
  return { from: [d * Math.sin(a) + sx, y + 0.12, -d * Math.cos(a) + sz], at: [r * Math.sin(a) + sx, y, -r * Math.cos(a) + sz] };
}

/* The room's light: "tense" (lamp and fire) for a tense chapter being read; otherwise moonlight in the evening and the night,
   daylight in the day. hour is the phone's local hour (0–23). */
/* Where the risen picture sits in the camera's own space so it fits the screen between top and bottom (shares of the height from
   the top) at this screen shape: { y, size } in metres at PLAN.scene.dist. */
export function sceneFit(aspect) {
  const S = PLAN.scene, halfH = S.dist * Math.tan(PLAN.fov * Math.PI / 360), halfW = halfH * aspect;
  if (aspect >= S.side) {                            // on its side: the left part of the screen, the page beside it
    const roomW = S.left * 2 * halfW, roomH = (1 - S.top) * 2 * halfH;
    return { x: -halfW + roomW / 2, y: -S.top * halfH, size: Math.min(roomW, roomH) * S.fill, side: true };
  }
  const mid = 1 - (S.top + S.bottom), roomH = (S.bottom - S.top) * 2 * halfH;   // mid: the space's middle in screen units (−1 bottom … 1 top)
  return { x: 0, y: mid * halfH, size: Math.min(roomH, 2 * halfW) * S.fill, side: false };
}
export function moodFor(tense, hour) {
  if (tense) return "tense";
  const [from, to] = PLAN.night;
  return hour >= from || hour < to ? "moon" : "day";
}

/* Eased share of a move done (0–1). */
export function ease(t) { t = Math.max(0, Math.min(1, t)); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
