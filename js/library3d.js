/* v8.33 (his research, queue 0EI-2, 23 Nov 02:45: "the Book as an interactive 3D library" — a cosy room to look round; glowing books on
   shelves; tap one, it comes out to the desk and opens; at a key chapter a small 3D scene rises above the page, see-through; drawings
   that draw themselves and move; the room's light follows the chapter's mood — lamp and fire for tense chapters, moonlight at night;
   the camera glides between shelf, desk and reading view, not free walking; the text stays sharp as HTML on the page).
   Everything is drawn in code with unlit materials (as room3d.js): no lights, no shadows, no downloads — light on the Adreno 610.
   The picture is drawn only when something changes; the fire and the glow move at LIB3D.fps, only while the room is on screen;
   calm motion or safe graphics: no movement, every glide happens at once. The layout comes from libplan.js. */
import * as THREE from "../vendor/three/three.module.min.js";
import { PLAN, casePlace, shelfAt, spineLook, fillShelf, roomPose, nearPose, shelfStops, sceneFit, ease } from "./libplan.js";
import { addLibProps } from "./libprops.js";   // v8.66: the rug, the armchair, the ladder, gilt, sconces, a globe, stacks, sparks

export const LIB3D = {
  glide: 750, take: 950, open: 700, rise: 900,      // ms: a camera glide, a book flying to the desk, the cover opening, the picture rising
  fps: 15,                                          // the fire's and the glow's frames a second (each one redraws the room)
  dpr: { full: 1.5, safe: 1 },                      // the sharpness drawn (device pixels per CSS pixel), capped for his phone's heat
  far: 40,
  spine: { h: 368, w: [56, 136], side: 10, ends: 34, knight: 32, lines: [0.5, 0.36, 0.26], lead: 1.14, short: 4, poor: 0.8, line: 0.05 },   // v8.84: a spine's picture (canvas px), its width as the book's own shape;
                                                    // the margins; a title on one, two or three lines, each at most this share of the width
  paintFirst: 4, paintMs: 40,                       // v8.84: the books not in sight get their titles after the room is up, this many every so often
  foil: "#E2C46E", paper: "#EFE2C2", wood: ["#3D2416", "#2A1810", "#5C3A22"],
  mood: {                                           // the room's colour, the window, the fire and the lamp for each light
    day: { tint: [1, 1, 1], sky: ["#FFF6E2", "#C9DCEB"], stars: 0, fire: 0.18, pool: 0.32, shaft: 0.12 },
    moon: { tint: [0.52, 0.6, 0.86], sky: ["#16234A", "#05091A"], stars: 70, fire: 0.42, pool: 0.5, shaft: 0.07 },
    tense: { tint: [1, 0.78, 0.56], sky: ["#2A1A22", "#0C0710"], stars: 25, fire: 1, pool: 0.85, shaft: 0 },
  },
  glow: { colour: 0xFFC766, low: 0.08, high: 0.24 },  // a key chapter's glow (a game to play through)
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
function flameTex() {
  return tex(64, 128, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h * 0.75, 2, w / 2, h * 0.6, h * 0.55);
    r.addColorStop(0, "rgba(255,250,210,1)"); r.addColorStop(0.25, "rgba(255,190,70,.95)"); r.addColorStop(0.6, "rgba(230,80,20,.6)"); r.addColorStop(1, "rgba(120,20,0,0)");
    g.fillStyle = r; g.beginPath(); g.moveTo(w / 2, 0); g.bezierCurveTo(w, h * 0.45, w, h, w / 2, h); g.bezierCurveTo(0, h, 0, h * 0.45, w / 2, 0); g.fill();
  });
}
function skyTex(m) {
  return tex(256, 256, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, m.sky[0]); s.addColorStop(1, m.sky[1]); g.fillStyle = s; g.fillRect(0, 0, w, h);
    let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < m.stars; i++) { g.fillStyle = `rgba(255,255,235,${0.4 + rnd() * 0.6})`; g.fillRect(rnd() * w, rnd() * h * 0.85, 1.6, 1.6); }
    if (m.stars) { g.fillStyle = "#F2ECD8"; g.beginPath(); g.arc(w * 0.7, h * 0.26, 16, 0, 7); g.fill(); }
    g.strokeStyle = "#1A0F08"; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14); g.lineWidth = 8; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  });
}
const FACE = '"Cinzel", Georgia, serif';
function fitText(g, text, max, size, face) {          // the largest font up to `size` that fits `max` px (v8.84: measured once, not size by size)
  g.font = `700 ${size}px ${face}`; const s = Math.max(9, Math.min(size, Math.floor(size * max / Math.max(1, g.measureText(text).width))));
  g.font = `700 ${s}px ${face}`; return s;
}
/* v8.84: a title's lines: every way to break it into one, two or three; the one that can be drawn largest. */
const measured = new Map();
function lineWidth(g, text) { if (!measured.has(text)) { g.font = `700 100px ${FACE}`; measured.set(text, g.measureText(text).width / 100); } return measured.get(text); }   // at 1 px
function titleLines(g, title, long, wide) {
  const words = title.split(" "), S = LIB3D.spine; let best = null;
  const tryIt = (lines) => { const size = Math.min(wide * S.lines[lines.length - 1], long / Math.max(...lines.map((l) => lineWidth(g, l)))); const score = size * (Math.min(...lines.slice(0, -1).map((l) => l.length), S.short) < S.short ? S.poor : 1) * (1 - S.line * lines.length);
    if (!best || score > best.score) best = { lines, size, score }; };   // a lone "The" on its own line, or a line more, only for a title much larger
  tryIt([title]);
  for (let i = 1; i < words.length; i++) { tryIt([words.slice(0, i).join(" "), words.slice(i).join(" ")]);
    for (let j = i + 1; j < words.length; j++) tryIt([words.slice(0, i).join(" "), words.slice(i, j).join(" "), words.slice(j).join(" ")]); }
  return best;
}
/* the spine's picture: plain leather now; paint() puts the bands and the title on it */
function spineTex(title, leather, key, shape) {
  const S = LIB3D.spine, h = S.h, w = Math.round(Math.max(S.w[0], Math.min(S.w[1], h * shape)));
  const t = tex(w, h, (g) => { g.fillStyle = leather; g.fillRect(0, 0, w, h); });
  t.paint = () => {
    t.paint = null; const g = t.image.getContext("2d"); t.needsUpdate = true;
    g.fillStyle = leather; g.fillRect(0, 0, w, h);
    const sh = g.createLinearGradient(0, 0, w, 0); sh.addColorStop(0, "rgba(0,0,0,.45)"); sh.addColorStop(0.3, "rgba(255,255,255,.08)"); sh.addColorStop(0.7, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(0,0,0,.5)");
    g.fillStyle = sh; g.fillRect(0, 0, w, h);
    g.fillStyle = LIB3D.foil; for (const y of [14, 22, h - 26, h - 18]) g.fillRect(4, y, w - 8, 2);
    if (key) { g.font = `700 18px ${FACE}`; g.textAlign = "center"; g.fillText("♞", w / 2, h - 36); }
    const low = S.ends + (key ? S.knight : 0), long = h - S.ends - low, T = titleLines(g, title, long, w - 2 * S.side), step = T.size * S.lead;
    g.save(); g.translate(w / 2, S.ends + long / 2); g.rotate(Math.PI / 2); g.font = `700 ${T.size}px ${FACE}`; g.textAlign = "center"; g.textBaseline = "middle";
    T.lines.forEach((l, i) => g.fillText(l, 0, (i - (T.lines.length - 1) / 2) * step)); g.restore();
    t.lines = T.lines.length; t.size = T.size;
  };
  return t;
}
function plaqueTex(label) {
  return tex(512, 96, (g, w, h) => {
    const b = g.createLinearGradient(0, 0, 0, h); b.addColorStop(0, "#E9CF86"); b.addColorStop(1, "#A87F36"); g.fillStyle = b; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#5C3E14"; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = "#24180A"; const s = fitText(g, label, w - 40, 44, FACE); g.font = `700 ${s}px ${FACE}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(label, w / 2, h / 2 + 2);
  });
}
function coverTex(title, leather) {
  return tex(256, 192, (g, w, h) => {
    g.fillStyle = leather; g.fillRect(0, 0, w, h); g.strokeStyle = LIB3D.foil; g.lineWidth = 3; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = LIB3D.foil; g.textAlign = "center"; const s = fitText(g, title, w - 50, 22, FACE); g.font = `700 ${s}px ${FACE}`; g.fillText(title, w / 2, h / 2 - 8);
    g.font = `700 26px ${FACE}`; g.fillText("♞", w / 2, h / 2 + 34);
  });
}
function pageTex() {                                   // a page of text seen from above (the real text is the HTML over it)
  return tex(128, 128, (g, w, h) => { g.fillStyle = LIB3D.paper; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(60,40,20,.28)"; for (let y = 16; y < h - 12; y += 7) g.fillRect(12, y, w - 24 - (y % 21 ? 0 : 30), 2); });
}

/* The room. opts: { cases, leathers, place, safe, calm, onPick(kind, id, title), onPlaque(part), onEmpty() }.
   Throws when the phone can't draw WebGL (book.js then shows the flat bookcases). */
export function create(host, opts) {
  const calm = !!opts.calm, safe = !!opts.safe, alive = !calm && !safe;
  const renderer = new THREE.WebGLRenderer({ antialias: !safe, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, safe ? LIB3D.dpr.safe : LIB3D.dpr.full));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.append(renderer.domElement); renderer.domElement.className = "lib3d-canvas";
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#0B0705");
  const camera = new THREE.PerspectiveCamera(PLAN.fov, 1, 0.05, LIB3D.far);
  const own = [], tinted = [], pick = [];
  const basic = (o, tint = true) => { const m = new THREE.MeshBasicMaterial({ toneMapped: false, ...o }); own.push(m); if (tint) tinted.push([m, (o.color !== undefined ? new THREE.Color(o.color) : new THREE.Color(1, 1, 1))]); return m; };
  const keep = (x) => { own.push(x); return x; };
  const mesh = (geo, mat, parent = scene) => { const m = new THREE.Mesh(geo, mat); parent.add(m); return m; };
  const wood = keep(woodTex()); wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  const woodMat = basic({ map: wood, color: 0xFFFFFF }), darkMat = basic({ color: 0x140B06 }), unit = keep(new THREE.BoxGeometry(1, 1, 1)), plane = keep(new THREE.PlaneGeometry(1, 1));
  const box = (w, h, d, x, y, z, mat, parent) => { const m = mesh(unit, mat, parent); m.scale.set(w, h, d); m.position.set(x, y, z); return m; };
  // ---- the room: round walls, a floor, a ceiling
  const R = PLAN.radius + 0.7, wt = keep(wallTex()); wt.wrapS = THREE.RepeatWrapping; wt.repeat.set(10, 1);
  const walls = mesh(keep(new THREE.CylinderGeometry(R, R, 6, 48, 1, true)), basic({ map: wt, side: THREE.BackSide, color: 0xFFFFFF })); walls.position.y = 3;
  const ft = keep(floorTex()); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(6, 6);
  mesh(keep(new THREE.CircleGeometry(R, 48)), basic({ map: ft, color: 0xFFFFFF })).rotation.x = -Math.PI / 2;
  const ceil = mesh(keep(new THREE.CircleGeometry(R, 48)), basic({ color: 0x120A06 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 6;
  /* v8.84: a book is two drawings (its leather and paper in one, its spine), not six: 62 books were 372 at every frame */
  const bodyMat = basic({ color: 0xFFFFFF, vertexColors: true }), bodies = {}, toPaint = [];   // toPaint: [bookcase, spine's picture]
  const bookGeo = (leather) => bodies[leather] || (bodies[leather] = (() => {
    const g = keep(new THREE.BoxGeometry(1, 1, 1)), FRONT = 4, TOP = 2, col = new Float32Array(g.attributes.position.count * 3), hide = new THREE.Color(leather), paper = new THREE.Color(LIB3D.paper);
    for (let i = 0; i < g.attributes.position.count; i++) (Math.floor(i / 4) === TOP ? paper : hide).toArray(col, i * 3);   // four corners a side
    const ix = [...g.index.array], front = ix.slice(FRONT * 6, FRONT * 6 + 6), rest = [...ix.slice(0, FRONT * 6), ...ix.slice(FRONT * 6 + 6)];
    g.setIndex([...rest, ...front]); g.clearGroups(); g.addGroup(0, rest.length, 0); g.addGroup(rest.length, front.length, 1);
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); return g;
  })());
  function paintCase(k) { for (let i = toPaint.length - 1; i >= 0; i--) if (toPaint[i][0] === k) { toPaint[i][1].paint(); toPaint.splice(i, 1); } }
  // ---- the bookcases
  const n = opts.cases.length, books = new Map(), used = {}, plaques = [];      // used: each shelf's books' width, for the walk up to it
  const glows = [], glowTex = keep(radialTex("rgba(255,210,120,1)", "rgba(255,210,120,0)"));
  opts.cases.forEach((parts, k) => {
    const P = casePlace(k, n), g = new THREE.Group(), C = PLAN.case; g.position.set(P.x, 0, P.z); g.rotation.y = P.turn; scene.add(g);
    box(C.w, C.h, 0.04, 0, C.h / 2, -C.d / 2, woodMat, g);                          // back
    for (const sx of [-1, 1]) box(C.side, C.h, C.d, sx * (C.w / 2 - C.side / 2), C.h / 2, 0, woodMat, g);   // sides
    box(C.w + 0.12, C.top, C.d + 0.08, 0, C.h - C.top / 2, 0.02, woodMat, g);      // cornice
    box(C.w, C.base, C.d, 0, C.base / 2, 0, darkMat, g);                           // plinth
    const shelves = Math.max(1, parts.length);
    parts.forEach((p, s) => {
      const sh = shelfAt(s, shelves);
      box(C.w - 2 * C.side, 0.035, C.d, 0, sh.y, 0, woodMat, g);                  // the board the books stand on
      const label = p.mine ? "Your books" : `${p.numeral} · ${p.part}`;
      const pt = keep(plaqueTex(label)), pl = mesh(plane, basic({ map: pt, color: 0xFFFFFF }), g);
      (plaques[k] ||= []).push(pl); pl.scale.set(0.95, 0.18, 1); pl.position.set(0, sh.y + sh.room - 0.02 - 0.09, C.d / 2 + 0.012);
      if (!p.mine) { pl.userData = { plaque: p.i }; pick.push(pl); }
      const looks = p.chapters.map((c) => spineLook(c.id, c.title, opts.leathers.length));
      const fill = fillShelf(looks, sh.room - 0.2); used[k + "/" + s] = fill.used;
      p.chapters.forEach((c, j) => {
        const L = looks[j], f = fill.books[j], leather = opts.leathers[L.c], key = !!c.games;
        const st = keep(spineTex(c.title, leather, key, f.w / f.h)); toPaint.push([k, st]);
        const b = new THREE.Mesh(bookGeo(leather), [bodyMat, basic({ map: st, color: 0xFFFFFF })]); b.scale.set(f.w, f.h, PLAN.book.d); b.position.set(f.x, sh.y + 0.0175 + f.h / 2, C.d / 2 - PLAN.book.d / 2 - 0.01);
        b.userData = { kind: p.mine ? "epub" : "chapter", id: c.id, title: c.title, leather, home: { parent: g, pos: b.position.clone(), quat: b.quaternion.clone() } };
        g.add(b); pick.push(b); books.set(c.id, b);
        if (key) { const gl = mesh(plane, new THREE.MeshBasicMaterial({ map: glowTex, color: LIB3D.glow.colour, transparent: true, opacity: LIB3D.glow.low, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), g);
          own.push(gl.material); gl.scale.set(f.w * 1.7, f.h * 1.15, 1); gl.position.set(f.x, b.position.y, C.d / 2 + 0.02); glows.push(gl); b.userData.glow = gl; }
        if (c.id === opts.place) { const rib = box(0.025, 0.22, 0.005, f.x + f.w * 0.2, sh.y + 0.0175 + f.h - 0.08, C.d / 2 - 0.005, basic({ color: 0x9E1B1B }), g); rib.userData.ribbon = true; }
      });
    });
  });
  // ---- the window (right of the cases) and the fireplace (left)
  const SIDE = 1.15;                                  // the fireplace and the window stand this many case-widths beyond the end cases
  const sideAt = (k) => { const a = (k - (n - 1) / 2) * PLAN.arc * Math.PI / 180, r = R - 0.06; return { x: r * Math.sin(a), z: -r * Math.cos(a), turn: -a }; };
  const W = sideAt(n - 1 + SIDE), win = mesh(plane, basic({ color: 0xFFFFFF })); win.scale.set(2.2, 2.0, 1); win.position.set(W.x, 2.5, W.z); win.rotation.y = W.turn;
  const F = sideAt(-SIDE), fire = new THREE.Group(); fire.position.set(F.x, 0, F.z); fire.rotation.y = F.turn; scene.add(fire);
  box(2.2, 1.7, 0.4, 0, 0.85, 0, basic({ color: 0x3A3330 }), fire); box(2.5, 0.12, 0.55, 0, 1.75, 0.05, woodMat, fire);
  box(1.3, 0.95, 0.05, 0, 0.62, 0.19, darkMat, fire);
  const ftx = keep(flameTex()), flames = [0, 1, 2].map((i) => { const m = mesh(plane, new THREE.MeshBasicMaterial({ map: ftx, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), fire);
    own.push(m.material); m.position.set((i - 1) * 0.3, 0.42, 0.23); m.scale.set(0.4, 0.62, 1); m.userData.phase = i * 2.1; return m; });
  const emberTex = keep(radialTex("rgba(255,120,40,1)", "rgba(255,80,20,0)"));
  const embers = mesh(plane, new THREE.MeshBasicMaterial({ map: emberTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), fire);
  own.push(embers.material); embers.scale.set(2.6, 1.6, 1); embers.position.set(0, 0.5, 0.3);
  // ---- the desk, the lamp and its pool of light
  const D = PLAN.desk, desk = new THREE.Group(); desk.position.set(D.x, 0, D.z); scene.add(desk);
  box(D.w, 0.06, D.d, 0, D.h - 0.03, 0, woodMat, desk);
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.07, D.h - 0.06, 0.07, lx * (D.w / 2 - 0.08), (D.h - 0.06) / 2, lz * (D.d / 2 - 0.08), darkMat, desk);
  const brass = basic({ color: 0xB08A3E }); box(0.14, 0.03, 0.14, 0.62, D.h + 0.015, -0.22, brass, desk); box(0.025, 0.42, 0.025, 0.62, D.h + 0.22, -0.22, brass, desk);
  const shade = mesh(keep(new THREE.ConeGeometry(0.16, 0.16, 20, 1, true)), new THREE.MeshBasicMaterial({ color: 0x2F5A3A, side: THREE.DoubleSide, toneMapped: false }), desk);
  own.push(shade.material); shade.position.set(0.62, D.h + 0.46, -0.22);
  const poolTex = keep(radialTex("rgba(255,215,150,1)", "rgba(255,215,150,0)"));
  const pool = mesh(plane, new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), desk);
  own.push(pool.material); pool.scale.set(1.8, 1.3, 1); pool.rotation.x = -Math.PI / 2; pool.position.set(0.2, D.h + 0.002, -0.05);
  // ---- v8.66: the library's things (libprops.js)
  const props = addLibProps({ scene, box, mesh, basic, keep, plane, glowTex, n, side: sideAt, SIDE, alive, camera });
  // ---- the book on the desk (one at a time): a closed book, then open with its pages
  let held = null, open = null, coverPivot = null;
  const deskY = D.h + 0.002;
  function deskBook(title, leather) {
    dropDeskBook();
    const O = PLAN.open, g = new THREE.Group(); g.position.set(D.x - O.w / 2, deskY, D.z); scene.add(g);   // closed: the book in the middle of the desk
    const pages = keep(pageTex()), paperM = basic({ map: pages, color: 0xFFFFFF }), leatherM = basic({ color: leather }), cover = keep(coverTex(title, leather));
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
    const lm = game.last[game.at]; if (lm) { g.fillStyle = B.last; for (const s of lm) g.fillRect(s[0] * sq, (7 - s[1]) * sq, sq, sq); }
    const rows = game.fens[game.at].split(" ")[0].split("/");
    rows.forEach((row, r) => { let f = 0; for (const ch of row) { if (/\d/.test(ch)) { f += +ch; continue; }
      const im = imgs[(ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase()]; if (im && im.complete) g.drawImage(im, f * sq + sq * 0.06, r * sq + sq * 0.02, sq * 0.88, sq * 0.88); f++; } });
    btex.needsUpdate = true;
  }
  // ---- moving things: glides (a camera or a book), drawn only while something moves
  const tweens = []; let frame = 0;
  function tween(ms, step) { return new Promise((done) => { if (calm || ms <= 0) { step(1); render(); done(); return; } tweens.push({ t0: performance.now(), ms, step, done }); if (!frame) frame = requestAnimationFrame(loop); }); }
  function loop(now) {
    frame = 0;
    for (let i = tweens.length - 1; i >= 0; i--) { const t = tweens[i], k = Math.min(1, (now - t.t0) / t.ms); t.step(ease(k)); if (k >= 1) { tweens.splice(i, 1); t.done(); } }
    render(); if (tweens.length) frame = requestAnimationFrame(loop);
  }
  const from = new THREE.Vector3(...PLAN.readFrom), at = new THREE.Vector3(...PLAN.readAt);
  function aim() { camera.position.copy(from); camera.lookAt(at); }
  function glideTo(pose, ms = LIB3D.glide) {
    const f0 = from.clone(), a0 = at.clone(), f1 = new THREE.Vector3(...pose.from), a1 = new THREE.Vector3(...pose.at);
    return tween(ms, (k) => { from.lerpVectors(f0, f1, k); at.lerpVectors(a0, a1, k); aim(); });
  }
  // ---- the light
  let moodNow = null; const skies = {};
  function setMood(m) {
    if (!LIB3D.mood[m] || m === moodNow) return; moodNow = m; const L = LIB3D.mood[m];
    for (const [mat, base] of tinted) mat.color.setRGB(base.r * L.tint[0], base.g * L.tint[1], base.b * L.tint[2]);
    win.material.map = skies[m] || (skies[m] = keep(skyTex(L))); win.material.needsUpdate = true;
    pool.material.opacity = L.pool; embers.material.opacity = L.fire * 0.5; flames.forEach((f) => { f.material.opacity = L.fire; f.visible = L.fire > 0.3; });
    props.mood(L); render();
  }
  // ---- life: the fire flickers and the key chapters glow, at LIB3D.fps, only while shown
  let life = 0, paused = false;
  function tick() {
    if (!host.isConnected || document.hidden || paused) return;   // v8.35 paused: Home's door off the screen
    const t = performance.now() / 1000;
    for (const f of flames) if (f.visible) { const p = f.userData.phase; f.scale.y = 0.62 * (0.85 + 0.15 * Math.sin(t * 7.3 + p) * Math.sin(t * 3.1 + p)); f.material.opacity = LIB3D.mood[moodNow].fire * (0.8 + 0.2 * Math.sin(t * 11 + p)); }
    if (moodNow === "tense") pool.material.opacity = LIB3D.mood.tense.pool * (0.82 + 0.18 * Math.sin(t * 9.1) * Math.sin(t * 4.3));   // the fire's light on the desk
    const gk = 0.5 + 0.5 * Math.sin(t * 1.6); for (const gl of glows) gl.material.opacity = LIB3D.glow.low + (LIB3D.glow.high - LIB3D.glow.low) * gk;
    props.tick(t); render();
  }
  if (alive) life = setInterval(tick, 1000 / LIB3D.fps);
  // ---- size and drawing
  function size() { const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    if (lift.visible) { const f = liftFit(); lift.position.x = f.x; lift.position.y = f.y; } render(); }
  function render() { renderer.render(scene, camera); }
  const onResize = () => { size(); if (close && !held) api.slide(close.stop, 0); }; addEventListener("resize", onResize);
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
  let caseNow = opts.at || 0, close = null;            // close: the shelf he has walked up to { part, stop }
  const shelfOf = (part) => { for (let k = 0; k < n; k++) { const s = opts.cases[k].findIndex((p) => p.i === part && !p.mine); if (s >= 0) return [k, s, opts.cases[k].length]; } return null; };
  function homeBook() {                              // the book flown to the desk goes back to its shelf
    if (!held) return Promise.resolve(); const b = held, h = b.userData.home; held = null;
    dropDeskBook(); b.visible = true;
    h.parent.attach(b); const pa = b.position.clone(), qa = b.quaternion.clone();
    return tween(LIB3D.take * 0.7, (k) => { b.position.lerpVectors(pa, h.pos, k); b.quaternion.slerpQuaternions(qa, h.quat, k); }).then(() => { b.position.copy(h.pos); b.quaternion.copy(h.quat); render(); });
  }
  function plaquesTo(k, x, ms = LIB3D.glide) {        // v8.84: a shelf's plaque goes along with him, so its name isn't cut off
    for (const pl of plaques[k] || []) { const x0 = pl.position.x; if (Math.abs(x0 - x) > 1e-3) tween(ms, (t) => { pl.position.x = x0 + (x - x0) * t; }); }
  }
  const api = {
    walk(k) {                                          // k: a bookcase; −1 the fireplace on the left, n the window on the right
      caseNow = Math.max(-1, Math.min(n, k)); close = null; homeBook(); paintCase(caseNow); plaques.forEach((_, i) => plaquesTo(i, 0));
      return glideTo(roomPose(caseNow < 0 ? -SIDE : caseNow >= n ? n - 1 + SIDE : caseNow, n));
    },
    near(part) { const w = shelfOf(part); if (!w) return api.walk(caseNow); caseNow = w[0]; homeBook(); paintCase(caseNow); close = { part, stop: 0 }; return api.slide(0); },
    stops() { const w = close && shelfOf(close.part); return w ? shelfStops(used[w[0] + "/" + w[1]], camera.aspect).at.length : 1; },   // v8.84: how many steps along the shelf
    slide(i, ms) {                                     // v8.84: along the shelf he is at, to stop i
      if (!close) return Promise.resolve(); const w = shelfOf(close.part), s = shelfStops(used[w[0] + "/" + w[1]], camera.aspect);
      close.stop = Math.max(0, Math.min(s.at.length - 1, i)); 
      plaquesTo(w[0], s.at[close.stop], ms); return glideTo(nearPose(w[0], n, w[1], w[2], s.wide, camera.aspect, s.at[close.stop]), ms);
    },
    at() { return caseNow; },
    pause(on) { paused = !!on; },                     // v8.35: no fire or glow frames while Home's door is scrolled away
    take(id) {                                         // the book leaves its shelf, flies to the desk and lies there closed
      const b = books.get(id); if (!b) return Promise.resolve(false);
      if (held && held !== b) homeBook();
      held = b; scene.attach(b);
      const p0 = b.position.clone(), q0 = b.quaternion.clone(), p2 = new THREE.Vector3(D.x, deskY + 0.05, D.z);
      const p1 = p0.clone().lerp(new THREE.Vector3(...PLAN.deskFrom), 0.55); p1.y += 0.4;
      const q2 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, Math.PI / 2));
      glideTo({ from: PLAN.deskFrom, at: PLAN.deskAt }, LIB3D.take);
      return tween(LIB3D.take, (k) => {
        const a = p0.clone().lerp(p1, k), c = p1.clone().lerp(p2, k); b.position.copy(a.lerp(c, k)); b.quaternion.slerpQuaternions(q0, q2, k);
      }).then(() => { b.visible = false; deskBook(b.userData.title, b.userData.leather); render(); return true; });
    },
    putBack() { const w = held; return homeBook().then(() => close ? api.slide(close.stop) : glideTo(roomPose(caseNow, n))).then(() => !!w); },   // v8.84: back to the shelf he took it from
    open() {                                           // the cover swings over, the camera comes over the open book
      if (!coverPivot) return Promise.resolve();
      const cp = coverPivot, bk = open, x0 = bk.position.x; glideTo({ from: PLAN.readFrom, at: PLAN.readAt }, LIB3D.open);
      return tween(LIB3D.open, (k) => { cp.rotation.z = Math.PI * k; bk.position.x = x0 + (D.x - x0) * k; });   // open: the spread in the middle
    },
    read(id, title, leather) {                         // straight to the reading view (a chapter opened by its address, or the next page)
      const b = books.get(id); if (b) { if (held && held !== b) homeBook(); held = b; b.visible = false; }
      if (!open || open.userData.id !== id) { deskBook(title, leather || (b && b.userData.leather) || "#3A2416"); open.userData.id = id; coverPivot.rotation.z = Math.PI; open.position.x = D.x; }
      return glideTo({ from: PLAN.readFrom, at: PLAN.readAt });
    },
    mood: setMood,
    moodNow: () => moodNow,
    raise(g) {                                         // a game's board rises over the page, drawing itself, then plays its moves
      api.lower(true);
      const sq = (u) => [u.charCodeAt(0) - 97, +u[1] - 1];
      game = { fens: [g.start, ...g.moves.map((m) => m.fen)], last: [null, ...g.moves.map((m) => [sq(m.uci.slice(0, 2)), sq(m.uci.slice(2, 4))])], at: 0, drawn: 0, timer: 0 };
      const f = liftFit(), y0 = f.y - f.size, g0 = game;          // it rises from below, out of the open book, to its place
      lift.visible = true; lift.position.set(f.x, y0, -S.dist);
      return tween(LIB3D.rise, (k) => { lift.position.y = y0 + (f.y - y0) * k; lift.material.opacity = LIB3D.board.opacity * k; }).then(() =>
        tween(LIB3D.board.drawMs, (k) => { if (game !== g0) return; game.drawn = k; drawBoard(); })).then(() => {
        if (game !== g0) return; game.drawn = 1; drawBoard(); render();
        if (calm) { game.at = game.fens.length - 1; drawBoard(); render(); return; }
        game.timer = setInterval(() => { if (!host.isConnected || game !== g0) return clearInterval(g0.timer); if (document.hidden) return;
          if (game.at >= game.fens.length - 1) { clearInterval(game.timer); return; } game.at++; drawBoard(); render(); }, LIB3D.board.moveMs);
      });
    },
    lower(now) { if (game) clearInterval(game.timer); game = null; if (now || calm) { lift.visible = false; lift.material.opacity = 0; render(); return Promise.resolve(); }
      const o0 = lift.material.opacity; return tween(LIB3D.rise / 2, (k) => { lift.material.opacity = o0 * (1 - k); }).then(() => { lift.visible = false; render(); }); },
    raised: () => !!game,
    where(what, key) {                                 // a book's or a plaque's middle on the screen (CSS px), for a tap; null when out of sight
      let o = null; if (what === "book") o = books.get(key); else o = pick.find((p) => p.userData.plaque === key);
      if (!o || !o.visible) return null; const v = new THREE.Vector3(0, 0, what === "book" ? 0.5 : 0); o.updateWorldMatrix(true, false); v.applyMatrix4(o.matrixWorld).project(camera);   // a book's spine, not its middle
      if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) return null; const r = el.getBoundingClientRect();
      return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
    },
    gameAt: () => game ? game.at : -1,
    render, size,
    dispose() {
      clearInterval(life); clearInterval(painter); if (game) clearInterval(game.timer); cancelAnimationFrame(frame); removeEventListener("resize", onResize);
      for (const o of own) if (o && o.dispose) o.dispose(); renderer.dispose(); try { renderer.forceContextLoss(); } catch { /* already lost */ } el.remove();
    },
    stats: () => ({ books: books.size, unpainted: toPaint.length, draws: renderer.info.render.calls, smallest: Math.round(Math.min(...[...books.values()].map((b) => b.material[1].map.size || 0)) * 10) / 10, cases: n, glowing: glows.length, props: props.triangles, alive: !!life, mood: moodNow, held: held ? held.userData.id : null, open: !!open, triangles: renderer.info.render.triangles, calls: renderer.info.render.calls }),
  };
  from.set(...roomPose(caseNow, n).from); at.set(...roomPose(caseNow, n).at); aim(); paintCase(caseNow); size();
  const painter = setInterval(() => {                  // the other bookcases' titles, a few at a time
    for (let i = 0; i < LIB3D.paintFirst && toPaint.length; i++) toPaint.shift()[1].paint();
    if (!toPaint.length) { clearInterval(painter); if (!alive) render(); }
  }, LIB3D.paintMs);
  return api;
}
