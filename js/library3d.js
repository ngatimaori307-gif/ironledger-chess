/* 1.36.0 — from Iron Ledger v9.71 (his son's app). */
/* v8.33 (his research, queue 0EI-2, 23 Nov 02:45: "the Book as an interactive 3D library" — a cosy room to look round; glowing books on
   shelves; tap one, it comes out to the desk and opens; at a key chapter a small 3D scene rises above the page, see-through; drawings
   that draw themselves and move; the room's light follows the chapter's mood — lamp and fire for tense chapters, moonlight at night;
   the camera glides between shelf, desk and reading view, not free walking; the text stays sharp as HTML on the page).
   Unlit materials (as room3d.js): no lights, no shadows, no downloads — light on the Adreno 610.
   v9.71 (his three pictures of the room, 27 Dec 15:46): carved bookcases four shelves high, broad books with their names across them; what they are dressed with is libcase.js and app/library, made by tools/rooms3d/library.py.
   The picture is drawn only when something changes; the fire and the glow move at LIB3D.fps, only while the room is on screen;
   calm motion or safe graphics: no movement, every glide happens at once. The layout comes from libplan.js. */
import * as THREE from "../vendor/three/three.module.min.js";
import { PLAN, casePlace, shelfAt, arrange, placeRow, bookHigh, roomPose, nearPose, shelfStops, sceneFit, ease } from "./libplan.js";
import { COVER, HALO, art, picture, bookOf, paintCover, coverCanvas, plateCanvas, haloCanvas, volumes, insideCanvas, thingFor } from "./libcase.js";
import { addLibProps, LIBPROPS, EDGE } from "./libprops.js";   // v8.66: the rug, the armchair, the ladder, gilt, sconces, a globe, stacks, sparks

export const LIB3D = {
  glide: 750, take: 950, open: 700, rise: 900,      // ms: a camera glide, a book flying to the desk, the cover opening, the picture rising
  fps: 15,                                          // the fire's and the glow's frames a second (each one redraws the room)
  dpr: { full: 2.1, safe: 1 },                      // the sharpness drawn (device pixels per CSS pixel): his screen's own, so a book's name can be read; the room is drawn only when something in it moves
  far: 40, there: 0.001,                            // there: nearer than this he stands at the place already
  paintMs: 60,                                      // the bookcases not in sight get their books' names after the room is up, a bookcase a time
  atlas: { cols: 5, sharp: 4 },                     // a bookcase's books in one picture, so many side by side; how sharp it stays seen from the side
  thing: { most: 0.62, least: 0.3, foot: 0.047, back: 0.10 }, volume: { w: 0.105, h: 0.66 },      // what stands at a shelf's empty end: its size, the empty strip under it in its picture, how far it stands back; an old volume
  lamp: { w: 0.94, h: 1.49, x: 0.18, z: 0.55, glow: 1.7, bulb: 0.79 },       // the reading lamp on its small table, beside every other bookcase (left of it); bulb: how high in its picture the light is
  foil: "#E2C46E", paper: "#EFE2C2", wood: ["#3D2416", "#2A1810", "#5C3A22"],
  mood: {                                           // the room's colour, the window, the fire and the lamp for each light
    day: { tint: [1, 1, 1], sky: ["#FFF6E2", "#C9DCEB"], stars: 0, fire: 0.18, pool: 0.32, shaft: 0.12 },
    moon: { tint: [0.95, 0.92, 0.92], sky: ["#16234A", "#05091A"], stars: 70, fire: 0.42, pool: 0.5, shaft: 0.07 },
    tense: { tint: [1, 0.88, 0.74], sky: ["#2A1A22", "#0C0710"], stars: 25, fire: 1, pool: 0.85, shaft: 0 },
  },
  glow: { colour: 0xFFB04A, low: 0.62, high: 1, wide: 1.9, tall: 1.4 },  // the light behind a book that holds a game to play through, and how much larger than the book it is; round its edges: libcase.js HALO
  board: { px: 512, opacity: 0.9, drawMs: 1100, moveMs: 1100, light: "#E8D2A6", dark: "#8A5A36", last: "rgba(255, 214, 90, .55)" },
};

function tex(w, h, paint) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function woodTex() {                                 // dark grain for the bookcases, the desk and the panelling
  return tex(256, 256, (g, w, h) => {
    const [a, b, c] = LIB3D.wood; const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, a); v.addColorStop(0.5, c); v.addColorStop(1, b);
    g.fillStyle = v; g.fillRect(0, 0, w, h); g.globalAlpha = 0.18;
    for (let i = 0; i < 60; i++) { g.strokeStyle = i % 2 ? "#000" : "#7A5030"; g.lineWidth = 1 + (i % 3); const x = (i * 37) % w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 8, h / 3, x - 8, 2 * h / 3, x + 3, h); g.stroke(); }
  });
}
function wallTex() {                                 // panelled walls: dark wood below, warm plaster above
  return tex(512, 512, (g, w, h) => {
    const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, "#5A4232"); v.addColorStop(0.55, "#3E2C20"); v.addColorStop(1, "#241710"); g.fillStyle = v; g.fillRect(0, 0, w, h);
    const p = h * 0.6; g.fillStyle = "#2A1810"; g.fillRect(0, p, w, h - p); g.fillStyle = "rgba(255,220,170,.10)"; g.fillRect(0, p, w, 5);
    g.strokeStyle = "rgba(0,0,0,.4)"; g.lineWidth = 3; for (let x = 0; x < w; x += 128) g.strokeRect(x + 12, p + 20, 104, h - p - 36);
  });
}
function floorTex() {
  return tex(256, 256, (g, w, h) => {
    g.fillStyle = "#24160D"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) { g.fillStyle = y % 64 ? "#2C1B10" : "#21140B"; g.fillRect(0, y, w, 30); g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(0, y + 30, w, 2); }
  });
}
function radialTex(inner, outer) {
  return tex(128, 128, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, inner); r.addColorStop(1, outer); g.fillStyle = r; g.fillRect(0, 0, w, h); });
}
function skyTex(m) {                                    // what is seen through the window's panes: a round head, as the frame has
  return tex(192, 256, (g, w, h) => {
    const top = h * LIBPROPS.window.round; g.beginPath(); g.moveTo(0, h); g.lineTo(0, top); g.ellipse(w / 2, top, w / 2, top, 0, Math.PI, 2 * Math.PI); g.lineTo(w, h); g.closePath(); g.clip();
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, m.sky[0]); s.addColorStop(1, m.sky[1]); g.fillStyle = s; g.fillRect(0, 0, w, h);
    let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < m.stars; i++) { g.fillStyle = `rgba(255,255,235,${0.4 + rnd() * 0.6})`; g.fillRect(rnd() * w, rnd() * h * 0.85, 1.3, 1.3); }
    if (m.stars) { const mx = w * 0.62, my = h * 0.27, halo = g.createRadialGradient(mx, my, 8, mx, my, 60); halo.addColorStop(0, "rgba(190,205,255,.45)"); halo.addColorStop(1, "rgba(190,205,255,0)"); g.fillStyle = halo; g.fillRect(0, 0, w, h); g.fillStyle = "#F4EFDC"; g.beginPath(); g.arc(mx, my, 13, 0, 7); g.fill(); g.fillStyle = "rgba(170,165,150,.35)"; for (const [x, y, r] of [[-4, -3, 3], [4, 2, 4], [-2, 6, 2.4]]) { g.beginPath(); g.arc(mx + x, my + y, r, 0, 7); g.fill(); } }
    g.fillStyle = m.stars ? "rgba(3,5,12,.9)" : "rgba(58,74,62,.55)"; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 6) g.lineTo(x, h * (0.86 - 0.035 * Math.sin(x * 0.055) - 0.02 * Math.sin(x * 0.21 + 1) - 0.008 * (x % 18 ? 0 : 1))); g.lineTo(w, h); g.closePath(); g.fill();      // trees along the bottom
  });
}
/* v9.71: the pictures the room is dressed with, before it is built */
export const ready = () => art();
function pageTex() {                                   // a page of text seen from above (the real text is the HTML over it)
  return tex(128, 128, (g, w, h) => { g.fillStyle = LIB3D.paper; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(60,40,20,.28)"; for (let y = 16; y < h - 12; y += 7) g.fillRect(12, y, w - 24 - (y % 21 ? 0 : 30), 2); });
}

/* The room. opts: { parts (the Book's sections, his own among them: { i, numeral, part, chapters, mine }), pics (ready()), leathers, place, safe, calm, onPick(kind, id, title), onPlaque(part), onEmpty() }.
   Throws when the phone can't draw WebGL (book.js then shows the flat bookcases). */
export function create(host, opts) {
  const calm = !!opts.calm, safe = !!opts.safe, alive = !calm && !safe;
  const renderer = new THREE.WebGLRenderer({ antialias: !safe, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, safe ? LIB3D.dpr.safe : LIB3D.dpr.full));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.append(renderer.domElement); renderer.domElement.className = "lib3d-canvas";
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#0B0705");
  const camera = new THREE.PerspectiveCamera(PLAN.fov, 1, 0.05, LIB3D.far);
  const own = [], tinted = [], pick = [], pics = opts.pics || {}, late = [];      // late: pictures still on their way
  const photo = (im, set = {}) => { const t = keep(new THREE.Texture(im)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LIB3D.atlas.sharp; Object.assign(t, set); t.needsUpdate = true; return t; };
  const basic = (o, tint = true) => { const m = new THREE.MeshBasicMaterial({ toneMapped: false, ...o }); own.push(m); if (tint) tinted.push([m, (o.color !== undefined ? new THREE.Color(o.color) : new THREE.Color(1, 1, 1))]); return m; };
  const keep = (x) => { own.push(x); return x; };
  const mesh = (geo, mat, parent = scene) => { const m = new THREE.Mesh(geo, mat); parent.add(m); return m; };
  const wood = keep(woodTex()); wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  const woodMat = basic({ map: wood, color: 0xFFFFFF }), darkMat = basic({ color: 0x140B06 }), unit = keep(new THREE.BoxGeometry(1, 1, 1)), plane = keep(new THREE.PlaneGeometry(1, 1));
  const box = (w, h, d, x, y, z, mat, parent) => { const m = mesh(unit, mat, parent); m.scale.set(w, h, d); m.position.set(x, y, z); return m; };
  // ---- the room: round walls, a floor, a ceiling
  const R = PLAN.radius + 0.7, wt = pics.behind ? photo(pics.behind, { wrapS: THREE.RepeatWrapping }) : keep(wallTex()); wt.wrapS = THREE.RepeatWrapping; wt.repeat.set(pics.behind ? 3 : 10, 1);      // v9.71: far shelves and lamps, out of focus
  const walls = mesh(keep(new THREE.CylinderGeometry(R, R, 6, 48, 1, true)), basic({ map: wt, side: THREE.BackSide, color: pics.behind ? 0xB9A893 : 0xFFFFFF })); walls.position.y = 3;
  const ft = keep(floorTex()); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(6, 6);
  mesh(keep(new THREE.CircleGeometry(R, 48)), basic({ map: ft, color: 0xFFFFFF })).rotation.x = -Math.PI / 2;
  const ceil = mesh(keep(new THREE.CircleGeometry(R, 48)), basic({ color: 0x120A06 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 6;
  /* v8.84: a book is two drawings (its leather and paper in one, its cover), not six: 62 books were 372 at every frame */
  const bodyMat = basic({ color: 0xFFFFFF, vertexColors: true }), bodies = {};
  const bookGeo = (leather) => bodies[leather] || (bodies[leather] = (() => {
    const g = keep(new THREE.BoxGeometry(1, 1, 1)), FRONT = 4, TOP = 2, col = new Float32Array(g.attributes.position.count * 3), hide = new THREE.Color(leather), paper = new THREE.Color(LIB3D.paper);
    for (let i = 0; i < g.attributes.position.count; i++) (Math.floor(i / 4) === TOP ? paper : hide).toArray(col, i * 3);   // four corners a side
    const ix = [...g.index.array], front = ix.slice(FRONT * 6, FRONT * 6 + 6), rest = [...ix.slice(0, FRONT * 6), ...ix.slice(FRONT * 6 + 6)];
    g.setIndex([...rest, ...front]); g.clearGroups(); g.addGroup(0, rest.length, 0); g.addGroup(rest.length, front.length, 1);
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); return g;
  })());
  /* v8.90 (his full test 11 Dec 17:42: "2,019 ms on book — book.js (import.then)", the room's build): a bookcase's covers share one picture and one material; each book's front points at its own place in it. Painted when its signs are here: the bookcase he
     looks at first, the others one after another. */
  const plan = arrange(opts.parts), n = plan.length, C = PLAN.case, B = PLAN.book, books = new Map(), atlases = [], rowAt = {}, plaques = [], glows = [], glowTex = keep(radialTex("rgba(255,214,130,1)", "rgba(255,170,60,0)")), haloTex = keep(new THREE.CanvasTexture(haloCanvas())); haloTex.colorSpace = THREE.SRGBColorSpace;      // rowAt: "case/shelf" → its books' width and middle, for the walk up to it
  const TALL = COVER.h + COVER.pad, WIDE = COVER.w + COVER.pad, inside = keep(new THREE.CanvasTexture(insideCanvas(C.rows))), insideMat = basic({ map: inside, color: 0xFFFFFF }), topMat = basic({ map: wood, color: 0x9A7C62 }); inside.colorSpace = THREE.SRGBColorSpace;
  const frontMat = pics.front ? basic({ map: photo(pics.front), color: 0xFFFFFF, alphaTest: 0.5 }) : null, oldCanvas = volumes(opts.leathers), oldTex = keep(new THREE.CanvasTexture(oldCanvas)), oldMat = basic({ map: oldTex, color: 0xFFFFFF, alphaTest: 0.5 }), MANY = oldCanvas.width / 64; oldTex.colorSpace = THREE.SRGBColorSpace;
  const old = (many, x, y, z, g) => { const k = Math.min(MANY, many), geo = keep(new THREE.PlaneGeometry(1, 1)), uv = geo.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, uv.getX(i) * k / MANY); const m = mesh(geo, oldMat, g); m.scale.set(k * LIB3D.volume.w, LIB3D.volume.h, 1); m.position.set(x + k * LIB3D.volume.w / 2, y + LIB3D.volume.h / 2, z); return k * LIB3D.volume.w; };
  const thing = (seed, x, w, y, z, g) => { const s = Math.min(LIB3D.thing.most, w); late.push(picture(`rooms/${thingFor(seed)}.webp`).then((im) => { if (!im || !host.isConnected) return; const m = mesh(plane, basic({ map: photo(im), color: 0xFFFFFF, transparent: true, alphaTest: EDGE }), g); m.scale.set(s, s, 1); m.position.set(x + w / 2, y + s / 2 - s * LIB3D.thing.foot, z); m.renderOrder = 1; tint(m.material); })); };
  const fillEnd = (from, w, seed, y, g) => {                  // the empty end of a shelf: a thing, and old volumes where there is room for them too
    const z = C.d / 2 - LIB3D.thing.back - C.frame, V = LIB3D.volume.w; if (w < LIB3D.thing.least) return; const t = Math.min(LIB3D.thing.most, w); let left = w - t - 0.04, x = from;
    if (left > 2.5 * V) { const k = Math.floor(left / V), one = seed % 2 ? k : Math.ceil(k / 2); x += old(one, x, y, z - 0.06, g) + 0.02; thing(seed, x, t, y, z, g); x += t; if (k - one > 1) old(k - one, x + 0.02, y, z - 0.06, g); } else thing(seed, from + left / 2, t, y, z, g);
  };
  plan.forEach((rows, k) => {
    const P = casePlace(k, n), g = new THREE.Group(), slots = [], canvas = document.createElement("canvas"), tex = keep(new THREE.CanvasTexture(canvas)), mat = basic({ map: tex, color: 0xFFFFFF }); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = LIB3D.atlas.sharp;
    g.position.set(P.x, 0, P.z); g.rotation.y = P.turn; scene.add(g); atlases.push({ canvas, tex, mat, slots, painted: false }); plaques[k] = [];
    const back = mesh(plane, insideMat, g); back.scale.set(C.w - 2 * C.side + 0.04, C.h - C.base - C.top, 1); back.position.set(0, C.base + (C.h - C.base - C.top) / 2, -C.d / 2 + 0.03);
    for (const sx of [-1, 1]) box(C.side - 0.02, C.h - 0.02, C.d, sx * (C.w / 2 - C.side / 2), C.h / 2, -0.01, woodMat, g);      // the sides
    box(C.w, C.top - 0.04, C.d, 0, C.h - C.top / 2 - 0.02, -0.01, woodMat, g); box(C.w, C.base, C.d, 0, C.base / 2, -0.01, darkMat, g);
    if (frontMat) { const f = mesh(plane, frontMat, g); f.scale.set(C.w + 0.14, C.h + 0.04, 1); f.position.set(0, C.h / 2, C.d / 2 + C.frame); }      // the carved front, one picture (library.py front): the same size as there
    else box(C.w + 0.1, C.top, C.d + 0.06, 0, C.h - C.top / 2, 0.02, woodMat, g);
    for (let s = 0; s < C.rows; s++) {
      const sh = shelfAt(s, C.rows), y = sh.y + C.edge / 2, row = rows[s]; if (s < C.rows - 1 || !frontMat) box(C.w - 2 * C.side, C.edge * 0.8, C.d - 0.03, 0, sh.y, -0.015, topMat, g);      // the board the books stand on
      if (!row) { const inner = C.w - 2 * C.side - 2 * C.inset; let x = -inner / 2, i = 0; while (inner / 2 - x > 0.5) { const w = Math.min(inner / 2 - x, 1.32); fillEnd(x, w, k * 5 + s * 3 + i++, y, g); x += w + 0.03; } continue; }      // a shelf with no section on it yet
      const p = row.part, L = placeRow(row.books.length, k + s); rowAt[k + "/" + s] = { used: L.used, middle: L.middle }; if (L.left) fillEnd(L.left.from + (L.left.from < 0 && L.left.from < L.middle ? 0 : 0.05), L.left.w - 0.05, k * 5 + s * 3, y, g);
      if (row.head) { const t = keep(new THREE.CanvasTexture(plateCanvas(pics.plate, `${p.numeral} · ${p.part}`))), pl = mesh(plane, basic({ map: t, color: 0xFFFFFF, transparent: true }), g); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LIB3D.atlas.sharp;
        pl.scale.set(PLAN.plate.w, PLAN.plate.h, 1); pl.position.set(0, sh.y + sh.room - (s ? PLAN.plate.low : 0.0), C.d / 2 + C.frame + 0.012); pl.renderOrder = 2; plaques[k].push(pl); pl.userData = { plaque: p.mine ? "mine" : p.i }; pick.push(pl); }
      row.books.forEach((c, j) => {
        const f = L.books[j], b = bookOf(c, p, opts.leathers), high = bookHigh(c.id), m = new THREE.Mesh(bookGeo(b.leather), [bodyMat, mat]), front = C.d / 2 - 0.045; m.scale.set(f.w, high, B.d); m.position.set(f.x, y + high / 2, front - B.d / 2);
        m.userData = { kind: p.mine ? "epub" : "chapter", id: c.id, title: c.title, leather: b.leather, cover: b, home: { parent: g, pos: m.position.clone(), quat: m.quaternion.clone(), size: m.scale.clone() } }; g.add(m); pick.push(m); books.set(c.id, m); slots.push({ m, b });
        if (b.game) { const gl = mesh(plane, new THREE.MeshBasicMaterial({ map: glowTex, color: LIB3D.glow.colour, transparent: true, opacity: LIB3D.glow.low, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), g); own.push(gl.material); gl.scale.set(f.w * LIB3D.glow.wide, high * LIB3D.glow.tall, 1); gl.position.set(f.x, m.position.y + high * 0.10, front - B.d - 0.02);
          const ha = mesh(plane, new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, opacity: LIB3D.glow.low, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), g); own.push(ha.material); ha.scale.set(f.w / HALO.in, high / HALO.in, 1); ha.position.set(f.x, m.position.y, front + 0.004); ha.renderOrder = 1; glows.push(gl, ha); m.userData.glow = [gl, ha]; }
        if (c.id === opts.place) { const rib = box(0.05, 0.30, 0.004, f.x + f.w * 0.27, y + high - 0.12, front + 0.004, basic({ color: 0xA31D1B }), g); rib.userData.ribbon = true; box(0.05, 0.02, 0.10, f.x + f.w * 0.27, y + high + 0.008, front - 0.045, basic({ color: 0x7A1513 }), g); }
      });
    }
    canvas.width = LIB3D.atlas.cols * WIDE + COVER.pad; canvas.height = Math.max(1, Math.ceil(slots.length / LIB3D.atlas.cols)) * TALL + COVER.pad; const c2 = canvas.getContext("2d");
    slots.forEach((q, i) => { q.x = COVER.pad + (i % LIB3D.atlas.cols) * WIDE; q.y = COVER.pad + Math.floor(i / LIB3D.atlas.cols) * TALL; c2.fillStyle = q.b.leather; c2.fillRect(q.x - COVER.pad / 2, q.y - COVER.pad / 2, WIDE, TALL);
      const geo = keep(bookGeo(q.b.leather).clone()), uv = geo.attributes.uv; for (let v = 16; v < 20; v++) uv.setXY(v, (q.x + uv.getX(v) * COVER.w) / canvas.width, 1 - (q.y + (1 - uv.getY(v)) * COVER.h) / canvas.height); q.m.geometry = geo; });      // the front of the box (+z, corners 16–19) on its place in the picture
    if (pics.lamp && k % 2 === 0) { const q = LIB3D.lamp, m = mesh(plane, basic({ map: photo(pics.lamp), color: 0xFFFFFF, transparent: true, alphaTest: EDGE }), g); m.scale.set(q.w, q.h, 1); m.position.set(-(C.w / 2 + q.x), q.h / 2, C.d / 2 + q.z); m.renderOrder = 3; const gl = mesh(plane, new THREE.MeshBasicMaterial({ map: glowTex, color: 0xFF9A3C, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), g); own.push(gl.material); gl.scale.set(q.glow, q.glow, 1); gl.position.set(m.position.x, q.h * q.bulb, m.position.z - 0.02); gl.renderOrder = 2; }
  });
  const signs = {}; let painting = Promise.resolve();
  function paintCase(k) {                                // the names and signs of a bookcase's books, once its signs' pictures are here
    const A = atlases[k]; if (!A || A.painted) return; A.painted = true;
    const names = [...new Set(A.slots.map((q) => q.b.sign).filter(Boolean))]; late.push(painting = Promise.all(names.map(async (x) => { signs[x] = signs[x] || await picture(`emblems/${x}.webp`); })).then(() => { if (!host.isConnected || gone) return; const g = A.canvas.getContext("2d");
      for (const q of A.slots) { const r = paintCover(g, q.x, q.y, { ...q.b, sign: signs[q.b.sign] }, pics); q.m.userData.size = r.size; q.m.userData.lines = r.lines; } A.done = true; A.tex.needsUpdate = true; soon(); }));
  }
  // ---- the window (right of the cases) and the fireplace (left): libprops.js
  const SIDE = 1.15;                                  // the fireplace and the window stand this many case-widths beyond the end cases
  const sideAt = (k, before = 0.06) => { const a = (k - (n - 1) / 2) * PLAN.arc * Math.PI / 180, r = R - before; return { x: r * Math.sin(a), z: -r * Math.cos(a), turn: -a }; };      // before: how far before the round wall
  // ---- the desk and the pool of lamp light on it
  const D = PLAN.desk, desk = new THREE.Group(); desk.position.set(D.x, 0, D.z); scene.add(desk);
  box(D.w, 0.06, D.d, 0, D.h - 0.03, 0, woodMat, desk);
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.07, D.h - 0.06, 0.07, lx * (D.w / 2 - 0.08), (D.h - 0.06) / 2, lz * (D.d / 2 - 0.08), darkMat, desk);
  const poolTex = keep(radialTex("rgba(255,215,150,1)", "rgba(255,215,150,0)"));
  const pool = mesh(plane, new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), desk);
  own.push(pool.material); pool.scale.set(1.8, 1.3, 1); pool.rotation.x = -Math.PI / 2; pool.position.set(0.2, D.h + 0.003, -0.05);
  // ---- v8.66: the library's things (libprops.js)
  const props = addLibProps({ scene, box, mesh, basic, keep, photo, plane, glowTex, n, side: sideAt, SIDE, alive, camera, carved: !!frontMat, ladder: pics.ladder && photo(pics.ladder), tint, later: (p) => { late.push(p); }, here: () => host.isConnected && !gone });
  // ---- the book on the desk (one at a time): a closed book, then open with its pages
  let held = null, open = null, coverPivot = null;
  const deskY = D.h + 0.002;
  function deskBook(b) {                             // b: bookOf's (libcase.js)
    dropDeskBook();
    const O = PLAN.open, g = new THREE.Group(); g.position.set(D.x - O.w / 2, deskY, D.z); scene.add(g);   // closed: the book in the middle of the desk
    const pages = keep(pageTex()), paperM = basic({ map: pages, color: 0xFFFFFF }), leatherM = basic({ color: b.leather }), cover = keep(new THREE.CanvasTexture(coverCanvas({ ...b, sign: signs[b.sign] }, pics))); cover.colorSpace = THREE.SRGBColorSpace; cover.anisotropy = LIB3D.atlas.sharp;
    box(O.w, O.t, O.d, O.w / 2, O.t / 2, 0, paperM, g);                              // the right-hand pages
    box(O.w + 0.02, 0.008, O.d + 0.02, O.w / 2, 0.004, 0, leatherM, g);
    coverPivot = new THREE.Group(); coverPivot.position.set(0, O.t, 0); g.add(coverPivot);
    box(O.w, O.t, O.d, O.w / 2, -O.t / 2, 0, paperM, coverPivot);                     // the left-hand pages (they turn over with the cover)
    box(O.w + 0.02, 0.01, O.d + 0.02, O.w / 2, 0.005, 0, [leatherM, leatherM, basic({ map: cover, color: 0xFFFFFF }), leatherM, leatherM, leatherM], coverPivot);   // the cover, its title up
    open = g; return g;
  }
  function dropDeskBook() { if (open) { scene.remove(open); open = null; coverPivot = null; } }
  // ---- the picture that rises above the page (a game's board, drawn as it rises, then its moves)
  const S = PLAN.scene, bc = document.createElement("canvas"); bc.width = bc.height = LIB3D.board.px;
  const btex = keep(new THREE.CanvasTexture(bc)); btex.colorSpace = THREE.SRGBColorSpace;
  scene.add(camera);                                 // the picture rides with the camera, so it always fits the screen above the page
  const lift = mesh(plane, new THREE.MeshBasicMaterial({ map: btex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), camera);
  own.push(lift.material); lift.visible = false; lift.renderOrder = 10;
  const liftFit = () => { const f = sceneFit(camera.aspect); lift.scale.set(f.size, f.size, 1); lift.rotation.x = S.tilt; return f; };
  const imgs = {}; for (const [k, src] of Object.entries(window.WOOD_PIECES || {})) { const im = new Image(); im.onload = () => { if (game) drawBoard(); }; im.src = src; imgs[k] = im; }
  let game = null;                                   // { fens, last: [[from, to]], at, drawn (0–1), timer }
  function drawBoard() {
    const g = bc.getContext("2d"), px = bc.width, sq = px / 8, B = LIB3D.board; g.clearRect(0, 0, px, px);
    const shown = game ? game.drawn : 1;              // squares appear rank by rank, then the pieces
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const reveal = Math.max(0, Math.min(1, shown * 10 - (7 - r) - f / 8)); if (!reveal) continue;
      g.globalAlpha = reveal; g.fillStyle = (r + f) % 2 ? B.dark : B.light; g.fillRect(f * sq, r * sq, sq, sq);
    }
    g.globalAlpha = 1; if (!game || shown < 1) { btex.needsUpdate = true; return; }
    const from = (i) => (game.flip ? 7 - i : i) * sq;   // v9.52: a Black line of his is seen from Black's side
    const lm = game.last[game.at]; if (lm) { g.fillStyle = B.last; for (const s of lm) g.fillRect(from(s[0]), from(7 - s[1]), sq, sq); }
    const rows = game.fens[game.at].split(" ")[0].split("/");
    rows.forEach((row, r) => { let f = 0; for (const ch of row) { if (/\d/.test(ch)) { f += +ch; continue; }
      const im = imgs[(ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase()]; if (im && im.complete) g.drawImage(im, from(f) + sq * 0.06, from(r) + sq * 0.02, sq * 0.88, sq * 0.88); f++; } });
    btex.needsUpdate = true;
  }
  // ---- moving things: glides (a camera or a book), drawn only while something moves
  const tweens = []; let frame = 0;
  function tween(ms, step) { return new Promise((done) => { if (calm || ms <= 0) { step(1); soon(); done(); return; } tweens.push({ t0: performance.now(), ms, step, done }); if (!frame) frame = requestAnimationFrame(loop); }); }
  function loop(now) {
    frame = 0;
    for (let i = tweens.length - 1; i >= 0; i--) { const t = tweens[i], k = Math.min(1, (now - t.t0) / t.ms); t.step(ease(k)); if (k >= 1) { tweens.splice(i, 1); t.done(); } }
    render(); if (tweens.length) frame = requestAnimationFrame(loop);
  }
  /* v9.71: one picture a frame, however many things ask for it. The hearth, the window, the chair, the globe … come within a tenth of a second of each other, and each had the whole room drawn for itself: thirty times, while he stood at the door. */
  function soon() { if (!frame && !gone) frame = requestAnimationFrame(loop); }
  const from = new THREE.Vector3(...PLAN.readFrom), at = new THREE.Vector3(...PLAN.readAt);
  function aim() { camera.position.copy(from); camera.lookAt(at); }
  let gliding = 0;                                   // glides of the camera under way
  function glideTo(pose, ms = LIB3D.glide) {
    const f0 = from.clone(), a0 = at.clone(), f1 = new THREE.Vector3(...pose.from), a1 = new THREE.Vector3(...pose.at);
    if (!gliding && f0.distanceTo(f1) < LIB3D.there && a0.distanceTo(a1) < LIB3D.there) { soon(); return Promise.resolve(); }      // he stands there already (as when the door opens): no glide on the spot
    gliding++; return tween(ms, (k) => { from.lerpVectors(f0, f1, k); at.lerpVectors(a0, a1, k); aim(); }).then((x) => { gliding--; return x; });
  }
  // ---- the light
  let moodNow = null; const skies = {}; function tint(mat) { if (!moodNow) return; const T = LIB3D.mood[moodNow].tint, e = tinted.find((x) => x[0] === mat); if (e) mat.color.setRGB(e[1].r * T[0], e[1].g * T[1], e[1].b * T[2]); soon(); }
  function setMood(m) {
    if (!LIB3D.mood[m] || m === moodNow) return; moodNow = m; const L = LIB3D.mood[m];
    for (const [mat, base] of tinted) mat.color.setRGB(base.r * L.tint[0], base.g * L.tint[1], base.b * L.tint[2]);
    props.sky(skies[m] || (skies[m] = keep(skyTex(L)))); pool.material.opacity = L.pool; props.mood(L); soon();
  }
  // ---- life: the fire flickers and the key chapters glow, at LIB3D.fps, only while shown
  let life = 0, paused = false, gone = false;
  function tick() {
    if (!host.isConnected || document.hidden || paused) return;   // v8.35 paused: Home's door off the screen
    const t = performance.now() / 1000;
    if (moodNow === "tense") pool.material.opacity = LIB3D.mood.tense.pool * (0.82 + 0.18 * Math.sin(t * 9.1) * Math.sin(t * 4.3));   // the fire's light on the desk
    const gk = 0.5 + 0.5 * Math.sin(t * 1.6); for (const gl of glows) gl.material.opacity = LIB3D.glow.low + (LIB3D.glow.high - LIB3D.glow.low) * gk;
    props.tick(t); soon();
  }
  if (alive) life = setInterval(tick, 1000 / LIB3D.fps);
  // ---- size and drawing
  function size() { const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    if (lift.visible) { const f = liftFit(); lift.position.x = f.x; lift.position.y = f.y; } }
  function render() { renderer.render(scene, camera); }      // at once: a glide's own frame, and a canvas that a new size has just emptied; everything else asks with soon()
  const facing = (k) => roomPose(k < 0 ? -SIDE : k >= n ? n - 1 + SIDE : k, n, camera.aspect);      // −1 the fireplace, n the window
  const onResize = () => { size(); if (!held) { if (close) api.slide(close.stop, 0); else if (inRoom) glideTo(facing(caseNow), 0); } render(); }; addEventListener("resize", onResize);
  // ---- taps: a spine, a plaque, or the room
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null;
  const el = renderer.domElement;
  el.onpointerdown = (e) => { down = { x: e.clientX, y: e.clientY }; };
  el.onpointerup = (e) => {
    if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; down = null;
    if (Math.hypot(dx, dy) > (opts.swipe || 40)) { if (opts.onSwipe && Math.abs(dx) > Math.abs(dy)) opts.onSwipe(dx < 0 ? 1 : -1); return; }
    const r = el.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(pick, false)[0];
    if (!hit) { if (opts.onEmpty) opts.onEmpty(); return; }
    const u = hit.object.userData;
    if (u.plaque !== undefined) { if (opts.onPlaque) opts.onPlaque(u.plaque); }
    else if (u.id && opts.onPick) opts.onPick(u.kind, u.id, u.title);
  };
  // ---- what book.js asks for
  let caseNow = opts.at || 0, close = null, inRoom = true;            // close: the shelf he has walked up to { part, stop }; inRoom: he stands in it, not over a page
  /* v9.71: a section can stand on two shelves or three: the stretches he walks along are those of all of them, in the Book's order. → [{ k (bookcase), s (shelf), x, wide }] */
  const stretches = (part) => plan.flatMap((rows, k) => rows.flatMap((r, s) => { if (r.part.i !== part || r.part.mine) return []; const row = rowAt[k + "/" + s], q = shelfStops(row.used, camera.aspect, row.middle); return q.at.map((x) => ({ k, s, x, wide: q.wide })); }));
  const lit = (b, on) => { for (const x of b.userData.glow || []) x.visible = on; };      // the light round a book stays with it on its shelf
  function homeBook() {                              // the book flown to the desk goes back to its shelf
    if (!held) return Promise.resolve(); const b = held, h = b.userData.home; held = null;
    dropDeskBook(); b.visible = true;
    h.parent.attach(b); const pa = b.position.clone(), qa = b.quaternion.clone(), sa = b.scale.clone();
    return tween(LIB3D.take * 0.7, (k) => { b.position.lerpVectors(pa, h.pos, k); b.quaternion.slerpQuaternions(qa, h.quat, k); b.scale.lerpVectors(sa, h.size, k); }).then(() => { b.position.copy(h.pos); b.quaternion.copy(h.quat); b.scale.copy(h.size); if (held !== b) lit(b, true); soon(); });
  }
  function plaquesTo(k, x, ms = LIB3D.glide) {        // v8.84: a shelf's plaque goes along with him, so its name isn't cut off
    for (const pl of plaques[k] || []) { const x0 = pl.position.x; if (Math.abs(x0 - x) > 1e-3) tween(ms, (t) => { pl.position.x = x0 + (x - x0) * t; }); }
  }
  const api = {
    walk(k) {                                          // k: a bookcase; −1 the fireplace on the left, n the window on the right
      inRoom = true; caseNow = Math.max(-1, Math.min(n, k)); close = null; homeBook(); paintCase(caseNow); plaques.forEach((_, i) => plaquesTo(i, 0));
      return glideTo(facing(caseNow));
    },
    near(part) { if (!stretches(part).length) return api.walk(caseNow); inRoom = true; homeBook(); close = { part, stop: 0 }; return api.slide(0); },
    stops() { return close ? Math.max(1, stretches(close.part).length) : 1; },   // v8.84: how many steps along the shelf (v9.71: or shelves)
    count: n,                                          // v9.71: how many bookcases there are
    caseOf(id) { const b = books.get(id); return b ? atlases.findIndex((A) => A.slots.some((q) => q.m === b)) : -1; },      // the bookcase a book stands in
    settled: () => Promise.all(late),                  // what was still being fetched or painted is done (the door's picture, the journeys)
    slide(i, ms) {                                     // v8.84: along the shelf he is at, to stop i
      const all = close ? stretches(close.part) : []; if (!all.length) return Promise.resolve();
      close.stop = Math.max(0, Math.min(all.length - 1, i)); const q = all[close.stop]; caseNow = q.k; paintCase(q.k); plaquesTo(q.k, q.x, ms); return glideTo(nearPose(q.k, n, q.s, C.rows, q.wide, camera.aspect, q.x), ms);
    },
    at() { return caseNow; },
    pause(on) { paused = !!on; },                     // v8.35: no fire or glow frames while Home's door is scrolled away
    take(id) {                                         // the book leaves its shelf, flies to the desk and lies there closed
      const b = books.get(id); if (!b) return Promise.resolve(false);
      if (held && held !== b) homeBook();
      held = b; lit(b, false); scene.attach(b);
      const O = PLAN.open, p0 = b.position.clone(), q0 = b.quaternion.clone(), s0 = b.scale.clone(), s2 = new THREE.Vector3(O.w, O.d, O.t), p2 = new THREE.Vector3(D.x, deskY + O.t / 2, D.z);
      const p1 = p0.clone().lerp(new THREE.Vector3(...PLAN.deskFrom), 0.55); p1.y += 0.4;
      const q2 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));      // v9.71: on its back, its name to him
      glideTo({ from: PLAN.deskFrom, at: PLAN.deskAt }, LIB3D.take);
      return tween(LIB3D.take, (k) => {
        const a = p0.clone().lerp(p1, k), c = p1.clone().lerp(p2, k); b.position.copy(a.lerp(c, k)); b.quaternion.slerpQuaternions(q0, q2, k); b.scale.lerpVectors(s0, s2, k);
      }).then(() => { if (held !== b) return false; b.visible = false; deskBook(b.userData.cover); soon(); return true; });
    },
    putBack() { const w = held; return homeBook().then(() => close ? api.slide(close.stop) : glideTo(facing(caseNow))).then(() => !!w); },   // v8.84: back to the shelf he took it from
    open() {                                           // the cover swings over, the camera comes over the open book
      if (!coverPivot) return Promise.resolve();
      const cp = coverPivot, bk = open, x0 = bk.position.x; glideTo({ from: PLAN.readFrom, at: PLAN.readAt }, LIB3D.open);
      return tween(LIB3D.open, (k) => { cp.rotation.z = Math.PI * k; bk.position.x = x0 + (D.x - x0) * k; });   // open: the spread in the middle
    },
    read(id, title, leather) {                         // straight to the reading view (a chapter opened by its address, or the next page)
      inRoom = false;
      const b = books.get(id); if (b) { if (held && held !== b) homeBook(); held = b; b.visible = false; lit(b, false); }
      if (!open || open.userData.id !== id) { deskBook(b ? b.userData.cover : { title, leather: leather || "#3A2416", sign: "", big: "" }); open.userData.id = id; coverPivot.rotation.z = Math.PI; open.position.x = D.x; }
      return glideTo({ from: PLAN.readFrom, at: PLAN.readAt });
    },
    mood: setMood,
    moodNow: () => moodNow,
    raise(g) {                                         // a game's board rises over the page, drawing itself, then plays its moves
      api.lower(true);
      const sq = (u) => [u.charCodeAt(0) - 97, +u[1] - 1];
      game = { fens: [g.start, ...g.moves.map((m) => m.fen)], last: [null, ...g.moves.map((m) => [sq(m.uci.slice(0, 2)), sq(m.uci.slice(2, 4))])], at: 0, drawn: 0, timer: 0, flip: g.color === "black" };
      const f = liftFit(), y0 = f.y - f.size, g0 = game;          // it rises from below, out of the open book, to its place
      lift.visible = true; lift.position.set(f.x, y0, -S.dist);
      return tween(LIB3D.rise, (k) => { lift.position.y = y0 + (f.y - y0) * k; lift.material.opacity = LIB3D.board.opacity * k; }).then(() =>
        tween(LIB3D.board.drawMs, (k) => { if (game !== g0) return; game.drawn = k; drawBoard(); })).then(() => {
        if (game !== g0) return; game.drawn = 1; drawBoard(); soon();
        if (calm) { game.at = game.fens.length - 1; drawBoard(); soon(); return; }
        game.timer = setInterval(() => { if (!host.isConnected || game !== g0) return clearInterval(g0.timer); if (document.hidden) return;
          if (game.at >= game.fens.length - 1) { clearInterval(game.timer); return; } game.at++; drawBoard(); soon(); }, LIB3D.board.moveMs);
      });
    },
    lower(now) { if (game) clearInterval(game.timer); game = null; if (now || calm) { lift.visible = false; lift.material.opacity = 0; soon(); return Promise.resolve(); }
      const o0 = lift.material.opacity; return tween(LIB3D.rise / 2, (k) => { lift.material.opacity = o0 * (1 - k); }).then(() => { lift.visible = false; soon(); }); },
    raised: () => !!game,
    where(what, key) {                                 // a book's or a plaque's middle on the screen (CSS px), for a tap; null when out of sight
      let o = null; if (what === "book") o = books.get(key); else o = pick.find((p) => p.userData.plaque === key);
      if (!o || !o.visible) return null; const v = new THREE.Vector3(0, 0, what === "book" ? 0.5 : 0); o.updateWorldMatrix(true, false); v.applyMatrix4(o.matrixWorld).project(camera);   // a book's spine, not its middle
      if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) return null; const r = el.getBoundingClientRect();
      return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
    },
    gameAt: () => game ? game.at : -1,
    render, size() { size(); render(); },
    dispose() {
      gone = true; clearInterval(life); clearInterval(painter); if (game) clearInterval(game.timer); cancelAnimationFrame(frame); removeEventListener("resize", onResize);
      for (const o of own) if (o && o.dispose) o.dispose(); renderer.dispose(); try { renderer.forceContextLoss(); } catch { /* already lost */ } el.remove();
    },
    stats: () => ({ books: books.size, sheets: atlases.length, unpainted: atlases.filter((A) => !A.done).length, draws: renderer.info.render.calls, smallest: Math.round(Math.min(...[...books.values()].map((b) => b.userData.size || 0)) * 10) / 10, pictures: renderer.info.memory.textures, cases: n, glowing: [...books.values()].filter((b) => b.userData.glow).length, props: props.triangles, things: [...new Set(props.things)], alive: !!life, mood: moodNow, held: held ? held.userData.id : null, open: !!open, triangles: renderer.info.render.triangles, calls: renderer.info.render.calls }),
  };
  size(); caseNow = Math.max(0, Math.min(n - 1, caseNow)); from.set(...facing(caseNow).from); at.set(...facing(caseNow).at); aim(); paintCase(caseNow); render();
  const painter = setInterval(() => {                  // the other bookcases' titles, a few at a time
    const next = atlases.findIndex((A) => !A.painted); if (next >= 0) painting.then(() => paintCase(next));         // v8.90: a whole bookcase, one upload
    else clearInterval(painter);
  }, LIB3D.paintMs);
  return api;
}
