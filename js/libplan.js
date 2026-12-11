/* v8.33 — the Book's 3D library, its plan: where the bookcases stand, how the books fill a shelf, where the camera goes, and which light
   the room is in. Plain numbers and no imports, so tools/regress_extra.py runs it in node (library3d.js draws from it).
   Units are metres; the room's centre is where he stands. */
export const PLAN = {
  radius: 6.2,                     // the bookcases' distance from the centre of the room
  arc: 34,                         // degrees between two bookcases
  eye: 1.62,                       // the camera's height standing in the room
  back: 1.0,                       // he stands this far behind the room's centre, so a whole bookcase fits an upright phone
  fov: 52,                         // the camera's height of view (degrees)
  look: 1.95,                      // the height he looks at on a bookcase
  case: { w: 3.0, h: 4.3, d: 0.5, base: 0.3, top: 0.22, side: 0.09, inset: 0.1 },   // a bookcase: width, height, depth, plinth, cornice, side boards, the books' margin
  book: { w: [0.085, 0.15], h: [0.72, 0.94], d: 0.36, gap: 0.008, room: 0.1, grow: 2 },   // a spine's width and height, the book's depth, the gap, the room kept
                                   // above it; grow (v8.84): books fill their shelf, up to this much thicker, so a title is read from the room
  across: { least: 1.35, tall: 1.5 },   // v8.84: up close, this many metres of a shelf fill the screen (more on its side: tall × width ÷ height); swipe for the rest
  near: [1.1, 0.18],               // walking up to a shelf: the nearest the camera comes (m), and the room kept either side of the books (m)
  desk: { x: 0, z: -1.45, w: 1.7, d: 0.86, h: 0.8 },   // the desk in front of him
  open: { w: 0.62, d: 0.44, t: 0.05 },                 // a book lying open on the desk: one page's width, its height, its thickness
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

/* A spine's look from its chapter's id and title (the same hash as the flat bookcases, so a book keeps its leather):
   a longer title gets a thicker book. Returns { w, h, c } in metres and the leather's index. */
export function hashOf(t) { let h = 2166136261; for (const ch of t) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function spineLook(id, title, leathers) {
  const B = PLAN.book, h = hashOf(id), long = Math.min(1, (title || "").length / 34);
  return { w: B.w[0] + (B.w[1] - B.w[0]) * long, h: B.h[0] + (B.h[1] - B.h[0]) * ((h >>> 11) % 100) / 99, c: h % leathers };
}

/* v8.84: the stretches a shelf of `used` metres is looked at in, up close: each one's middle (x from the case's middle) and its width. */
export function shelfStops(used, aspect) {
  const avail = PLAN.case.w - 2 * PLAN.case.side - 2 * PLAN.case.inset;   // v8.85: a shelf of one book is still looked at a shelf wide, not a book wide
  const wide = Math.min(avail, Math.max(PLAN.across.least, PLAN.across.tall * aspect)), n = Math.max(1, Math.ceil(used / wide - 0.05));
  return { wide, at: Array.from({ length: n }, (_, i) => n === 1 ? 0 : -(used - wide) / 2 + i * (used - wide) / (n - 1)) };
}

/* Books along a shelf: each book's centre (x from the case's middle), width and height, all fitted inside the case.
   The books are all made thicker or thinner by one share, to fill the shelf (at most `grow` times); when one is taller than the room it is
   made shorter. Returns { books: [{ x, w, h }], fit }. */
export function fillShelf(looks, roomH) {
  const C = PLAN.case, B = PLAN.book, avail = C.w - 2 * C.side - 2 * C.inset;
  const want = looks.reduce((s, b) => s + b.w, 0) + B.gap * Math.max(0, looks.length - 1), fit = want > 0 ? Math.min(B.grow, avail / want) : 1;   // gaps between books only
  let x = -Math.min(avail, want * fit) / 2; const books = [];          // the row stands in the middle of the shelf
  for (const b of looks) {
    const w = b.w * fit; books.push({ x: x + w / 2, w, h: Math.min(b.h, roomH - B.room) }); x += w + B.gap * fit;
  }
  return { books, fit, used: Math.min(avail, want * fit) };
}

/* The camera's place and target: standing in the room facing case k; walked up to shelf s of case k. */
export function roomPose(k, n) {
  const a = caseAngle(k, n), r = PLAN.radius;
  return { from: [-PLAN.back * Math.sin(a), PLAN.eye, PLAN.back * Math.cos(a)], at: [r * Math.sin(a), PLAN.look, -r * Math.cos(a)] };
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
