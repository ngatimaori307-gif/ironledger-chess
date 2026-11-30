/* v8.60 — the 3D room made detailed and stylised, like the fighters (his words 29 Nov 18:49: "if we can make those really cool detailed
   stylised avatars than we can do the same for the 3d room a really detailed stylised room and same for library and all upcoming visual
   designs"; 30 Nov 00:16 "make the 3D room and the library as detailed and stylised as the fighters").
   The fighters are glossy vinyl toys: round shapes, strong colours, a soft key light and a bright edge. The room's things are made the
   same way, in code: low-poly shapes whose light is painted into their vertices once, when the room is built (a key light from the
   window, a fill from the room, a gloss where the camera sees it — the room turns with the camera, so the camera always stands on its
   +z side and the gloss stays true). So they cost no lights, no shadows and no new shader on the Adreno 610: two meshes (one painted,
   one with a small picture sheet), a few glows.
   On the table round the board: his ledger with IRON LEDGER in gold and a pencil, a chess clock, a cup of tea with steam (Study) or a
   candle on a stack of books (Night). On the far wall: tall bookcases either side of the window, curtains, and a painted view through
   it — hills and trees by day, a moonlit valley with lit windows at night. */
import * as THREE from "../vendor/three/three.module.min.js";

export const PROPS = {
  maxTriangles: 6000,                           // the room's things together stay under this (the board's pieces are 3,000 each)
  sheet: 512,                                   // the picture sheet's side (px): clock faces, the ledger's cover, the bookcases, curtains
  /* where things stand (squares; the board is 8.64 wide with its plinth to 4.54; -z is the window's side, +z the camera's) */
  at: {                                         // x, z, turn (radians): behind the board and at its far corners, where his camera sees
    ledger: [-4.6, -6.6, 0.3],                  // the table (a lower camera sees more of them; the board itself is never covered)
    pencil: [-3.0, -5.6, -0.5],
    clock: [4.4, -6.4, -0.2],
    cup: [6.5, -3.4, 0],
    books: [-6.4, -3.8, 0.18],
  },
  case: { w: 3.2, h: 9.4, gap: 0.2 },           // a bookcase on the far wall, each side of the window
  curtain: { w: 2.3, drop: 7.0 },              // from above the window to just under the table's top
  light: {                                      // the light painted into the things, per room
    study: { key: [-0.35, 0.8, -0.5], keyRGB: [1.0, 0.95, 0.86], fill: [0.42, 0.46, 0.52], gloss: 0.38, glossPow: 26, bounce: 0.3, rim: 0.22, rimRGB: [1, 0.96, 0.9], fade: 0 },
    night: { key: [-0.5, 0.75, 0.25], keyRGB: [1.0, 0.72, 0.42], fill: [0.2, 0.21, 0.3], gloss: 0.32, glossPow: 30, bounce: 0.4, rim: 0.3, rimRGB: [1, 0.7, 0.4], fade: 0.45 },
  },
  steam: { wisps: 3, rise: 1.4, sway: 0.08, life: 3.2, opacity: 0.22 },   // Study: the tea's steam (squares, seconds)
  flame: { size: 0.34, glow: 1.9, flicker: 0.12 },                          // Night: the candle
  palette: {
    walnut: "#6B4226", walnutDark: "#3E2617", brass: "#C9A04A", ivory: "#F1E6CF", leather: "#21463A", porcelain: "#F4F1EA",
    tea: "#6A3A16", wax: "#EFE3C4", books: ["#7A1F24", "#1F3B66", "#2E5E3A", "#7A5A1E", "#4B2A5E", "#8A3B12", "#16444A"],
    pencil: "#E9B21F", graphite: "#454545", wood: "#D9B98A", curtain: { study: ["#7E2A2A", "#4F1414"], night: ["#3A2547", "#1E1226"] },
  },
};

/* ---------- light painted into the vertices ---------- */
const V3 = (a) => new THREE.Vector3(...a).normalize();
function paint(geo, hex, L, opts = {}) {
  /* every vertex: base × (fill + key·max(0, n·key) + a weaker bounce from the other side) + gloss towards the camera's side + a bright edge where the surface turns away */
  const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals();
  const n = g.attributes.normal, p = g.attributes.position, c = new Float32Array(p.count * 3), base = new THREE.Color(hex);
  const key = V3(L.key), back = V3([-L.key[0], 0.25, -L.key[2]]), eye = V3([0, 0.75, 1]), half = key.clone().add(eye).normalize(), N = new THREE.Vector3(), m = opts.matrix;
  const nm = m ? new THREE.Matrix3().getNormalMatrix(m) : null, P = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    N.fromBufferAttribute(n, i); if (nm) N.applyMatrix3(nm).normalize();
    P.fromBufferAttribute(p, i); if (m) P.applyMatrix4(m);
    const d = Math.max(0, N.dot(key)) + Math.max(0, N.dot(back)) * L.bounce, s = Math.pow(Math.max(0, N.dot(half)), L.glossPow) * L.gloss * (opts.gloss ?? 1);
    const rim = Math.pow(1 - Math.max(0, N.dot(eye)), 3) * L.rim, far = 1 - L.fade * Math.min(1, Math.hypot(P.x, P.z) / 12);
    for (let k = 0; k < 3; k++) {
      const b = [base.r, base.g, base.b][k];
      c[3 * i + k] = Math.min(1, (b * (L.fill[k] + L.keyRGB[k] * d * 0.9) + s + rim * L.rimRGB[k] * b) * far);
    }
  }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return g;
}
/* geometries placed and merged into one (non-indexed; position, colour, and uv when every part has one) */
function merge(parts) {
  const geos = parts.map(([geo, m]) => { const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (m) g.applyMatrix4(m); return g; });
  const out = new THREE.BufferGeometry(), names = ["position", "normal", "color", "uv"].filter((a) => geos.every((g) => g.attributes[a]));
  for (const a of names) {
    const size = geos[0].attributes[a].itemSize, arr = new Float32Array(geos.reduce((t, g) => t + g.attributes[a].count * size, 0));
    let o = 0; for (const g of geos) { arr.set(g.attributes[a].array, o); o += g.attributes[a].array.length; }
    out.setAttribute(a, new THREE.BufferAttribute(arr, size));
  }
  for (const g of geos) g.dispose();
  return out;
}
const place = (x, y, z, turn = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, 0)), new THREE.Vector3(sx, sy, sz));
const times = (a, b) => new THREE.Matrix4().multiplyMatrices(a, b);

/* ---------- the picture sheet: clock faces, the ledger's cover, bookcases, curtains ---------- */
/* each region: [x, y, w, h] in px of the sheet → uv box */
const REG = { face: [0, 0, 128, 128], cover: [128, 0, 256, 128], caseA: [0, 128, 256, 384], caseB: [256, 128, 256, 384], curtain: [384, 0, 128, 128] };
function sheet(kind, P) {
  const S = P.sheet, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d");
  let seed = 23; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // a clock face: ivory dial, numerals as ticks, two hands, a brass bezel
  { const [x, y, w] = REG.face, r = w / 2; g.fillStyle = P.palette.brass; g.beginPath(); g.arc(x + r, y + r, r - 2, 0, 7); g.fill();
    const d = g.createRadialGradient(x + r * 0.8, y + r * 0.7, 4, x + r, y + r, r * 0.86); d.addColorStop(0, "#FFFDF6"); d.addColorStop(1, "#E4D6B8");
    g.fillStyle = d; g.beginPath(); g.arc(x + r, y + r, r * 0.84, 0, 7); g.fill();
    g.strokeStyle = "#2B1E14"; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.lineWidth = i % 3 ? 2 : 5; g.beginPath(); g.moveTo(x + r + Math.sin(a) * r * 0.66, y + r - Math.cos(a) * r * 0.66); g.lineTo(x + r + Math.sin(a) * r * 0.78, y + r - Math.cos(a) * r * 0.78); g.stroke(); }
    g.lineCap = "round"; g.lineWidth = 6; g.beginPath(); g.moveTo(x + r, y + r); g.lineTo(x + r + r * 0.32, y + r - r * 0.36); g.stroke();
    g.lineWidth = 4; g.beginPath(); g.moveTo(x + r, y + r); g.lineTo(x + r - r * 0.08, y + r - r * 0.62); g.stroke();
    g.fillStyle = "#B8262A"; g.beginPath(); g.moveTo(x + r + r * 0.5, y + r * 0.42); g.lineTo(x + r + r * 0.62, y + r * 0.5); g.lineTo(x + r + r * 0.47, y + r * 0.56); g.fill();   // the flag
    g.fillStyle = "#2B1E14"; g.beginPath(); g.arc(x + r, y + r, 5, 0, 7); g.fill(); }
  // the ledger's cover: green leather, a gold rule, IRON LEDGER
  { const [x, y, w, h] = REG.cover; const l = g.createLinearGradient(x, y, x + w, y + h); l.addColorStop(0, "#2B5B4B"); l.addColorStop(1, "#173329");
    g.fillStyle = l; g.fillRect(x, y, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.12})`; g.fillRect(x + rnd() * w, y + rnd() * h, 2, 2); }
    g.strokeStyle = P.palette.brass; g.lineWidth = 3; g.strokeRect(x + 10, y + 10, w - 20, h - 20); g.lineWidth = 1; g.strokeRect(x + 16, y + 16, w - 32, h - 32);
    g.fillStyle = "#E2C46E"; g.font = "bold 30px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("IRON", x + w / 2, y + h * 0.4); g.fillText("LEDGER", x + w / 2, y + h * 0.66); }
  // two bookcases: dark wood, five shelves of spines of every colour, a few lying flat, a little brass and a plant
  for (const [name, s0] of [["caseA", 5], ["caseB", 11]]) {
    const [x, y, w, h] = REG[name]; seed = s0 * 977;
    const wood = g.createLinearGradient(x, 0, x + w, 0); wood.addColorStop(0, P.palette.walnutDark); wood.addColorStop(0.5, P.palette.walnut); wood.addColorStop(1, P.palette.walnutDark);
    g.fillStyle = wood; g.fillRect(x, y, w, h); g.fillStyle = "#1A0F08"; g.fillRect(x + 12, y + 12, w - 24, h - 24);   // the back, in shadow
    const shelves = 5, sh = (h - 24) / shelves;
    for (let k = 0; k < shelves; k++) {
      const top = y + 12 + k * sh, floor = top + sh - 8; let bx = x + 14;
      while (bx < x + w - 22) {
        const lay = rnd() < 0.08, bw = lay ? 0 : 8 + rnd() * 12, bh = sh * (0.55 + rnd() * 0.35), col = P.palette.books[Math.floor(rnd() * P.palette.books.length)];
        if (lay) { const lw = 40 + rnd() * 20; if (bx + lw > x + w - 14) break; for (let j = 0; j < 3; j++) { g.fillStyle = P.palette.books[(j * 3 + k) % 7]; g.fillRect(bx, floor - (j + 1) * 9, lw, 8); } bx += lw + 3; continue; }
        if (rnd() < 0.05 && bx < x + w - 50) { g.fillStyle = P.palette.brass; g.beginPath(); g.arc(bx + 12, floor - 12, 11, 0, 7); g.fill(); g.fillStyle = "rgba(255,240,200,.6)"; g.beginPath(); g.arc(bx + 8, floor - 16, 4, 0, 7); g.fill(); bx += 28; continue; }
        const tilt = rnd() < 0.1 ? 0.12 : 0; g.save(); g.translate(bx, floor); g.rotate(tilt);
        const sp = g.createLinearGradient(0, 0, bw, 0); sp.addColorStop(0, col); sp.addColorStop(0.45, shade(col, 1.35)); sp.addColorStop(1, shade(col, 0.6));
        g.fillStyle = sp; g.fillRect(0, -bh, bw, bh); g.fillStyle = "rgba(226,196,110,.85)"; g.fillRect(1, -bh + bh * 0.12, bw - 2, 2); g.fillRect(1, -bh * 0.22, bw - 2, 2);
        g.restore(); bx += bw + 1;
      }
      g.fillStyle = P.palette.walnut; g.fillRect(x + 10, floor, w - 20, 8); g.fillStyle = "rgba(255,220,170,.18)"; g.fillRect(x + 10, floor, w - 20, 2);
    }
  }
  // a curtain: deep folds, light on their ridges
  { const [x, y, w, h] = REG.curtain, [a, b] = P.palette.curtain[kind] || P.palette.curtain.study;
    for (let i = 0; i < w; i++) { const f = 0.5 + 0.5 * Math.sin(i / w * Math.PI * 6); g.fillStyle = mix(b, a, 0.35 + 0.65 * f); g.fillRect(x + i, y, 1, h); }
    const v = g.createLinearGradient(0, y, 0, y + h); v.addColorStop(0, "rgba(0,0,0,0.25)"); v.addColorStop(0.3, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.3)"); g.fillStyle = v; g.fillRect(x, y, w, h); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function shade(hex, k) { const c = new THREE.Color(hex).multiplyScalar(k); return "#" + c.getHexString(); }
function mix(a, b, t) { return "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString(); }
/* a plane whose uv shows one region of the sheet */
function sheetPlane(w, h, reg, S) {
  const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv, [x, y, rw, rh] = reg;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * rw) / S, 1 - (y + (1 - uv.getY(i)) * rh) / S);
  return geo;
}

/* the window's view, painted: hills, trees and a soft sun by day; a moonlit valley, stars and lit windows at night */
export function viewPainting(kind) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d"), w = 512, h = 256, night = kind === "night";
  let seed = 41; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const sky = g.createLinearGradient(0, 0, 0, h); if (night) { sky.addColorStop(0, "#0B1430"); sky.addColorStop(0.7, "#1E2C55"); sky.addColorStop(1, "#33406A"); } else { sky.addColorStop(0, "#8EC3EA"); sky.addColorStop(0.65, "#D7ECF6"); sky.addColorStop(1, "#FFF3DA"); }
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  if (night) { for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(255,255,240,${0.3 + rnd() * 0.7})`; g.beginPath(); g.arc(rnd() * w, rnd() * h * 0.6, rnd() * 1.3 + 0.3, 0, 7); g.fill(); }
    const m = g.createRadialGradient(390, 60, 10, 390, 60, 70); m.addColorStop(0, "rgba(255,250,225,.55)"); m.addColorStop(1, "rgba(255,250,225,0)"); g.fillStyle = m; g.fillRect(300, 0, 180, 140);
    g.fillStyle = "#F6F0D8"; g.beginPath(); g.arc(390, 60, 20, 0, 7); g.fill(); g.fillStyle = "#1E2C55"; g.beginPath(); g.arc(398, 55, 17, 0, 7); g.fill(); }
  else { const s = g.createRadialGradient(110, 70, 8, 110, 70, 90); s.addColorStop(0, "rgba(255,250,220,1)"); s.addColorStop(1, "rgba(255,250,220,0)"); g.fillStyle = s; g.fillRect(0, 0, 260, 200);
    for (let i = 0; i < 5; i++) { const cx = 60 + i * 100 + rnd() * 30, cy = 30 + rnd() * 40; g.fillStyle = "rgba(255,255,255,.75)"; for (let j = 0; j < 4; j++) { g.beginPath(); g.ellipse(cx + j * 14, cy + (j % 2) * -6, 20, 11, 0, 0, 7); g.fill(); } } }
  const hills = night ? ["#24304F", "#1A2440", "#111931"] : ["#9CC48A", "#6FA36A", "#4E8452"];
  hills.forEach((col, k) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); const base = h * (0.55 + k * 0.13);
    for (let x = 0; x <= w; x += 16) g.lineTo(x, base - Math.sin(x / (90 + k * 30) + k * 2) * (18 - k * 3) - Math.sin(x / 37 + k) * 5); g.lineTo(w, h); g.fill();
    for (let i = 0; i < 3 + k * 2; i++) { const x = rnd() * w, y = base - Math.sin(x / (90 + k * 30) + k * 2) * (18 - k * 3) + 3, r = 4 + k * 3 + rnd() * 3;   // round, toy-like trees
      g.fillStyle = night ? "#0A0F1E" : "#5A3A22"; g.fillRect(x - r * 0.12, y - r * 1.2, r * 0.24, r * 1.2);                                                  // a trunk
      g.fillStyle = night ? "#0D1426" : shade(col, 0.62); g.beginPath(); g.arc(x, y - r * 1.7, r, 0, 7); g.arc(x - r * 0.6, y - r * 1.3, r * 0.7, 0, 7); g.arc(x + r * 0.6, y - r * 1.3, r * 0.7, 0, 7); g.fill();
      if (!night) { g.fillStyle = "rgba(255,255,210,.32)"; g.beginPath(); g.arc(x - r * 0.35, y - r * 2.05, r * 0.42, 0, 7); g.fill(); } } });
  if (night) for (let i = 0; i < 9; i++) { const x = 40 + rnd() * 430, y = h * 0.72 + rnd() * 50; g.fillStyle = "rgba(255,200,110,.95)"; g.fillRect(x, y, 4, 4); g.fillStyle = "rgba(255,200,110,.2)"; g.beginPath(); g.arc(x + 2, y + 2, 7, 0, 7); g.fill(); }
  return c;
}

/* soft round glow for the flame, its halo and the steam */
function glowTexture(rgb) {
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(0.35, `rgba(${rgb},.55)`); r.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* Builds the things for a room kind. W: the room's walls ({half, floor, ceiling}); tableY: the table's top; win: the window ({w, h, y}).
   Returns { group, own (to dispose), tick(now, dt) → true when something moved, count: {meshes, triangles} } */
export function makeProps(kind, W, tableY, win) {
  const L = PROPS.light[kind]; if (!L) return null;
  const P = PROPS, C = P.palette, own = [], group = new THREE.Group(); group.name = "roomprops";
  const painted = [], pictured = [];                     // [geometry (painted, at its place), null]
  const put = (geo, hex, m, opts) => { const g = paint(geo, hex, L, { matrix: m, ...opts }); g.applyMatrix4(m); painted.push([g, null]); geo.dispose(); };
  const putPic = (geo, m, hex = "#FFFFFF") => { const g = paint(geo, hex, L, { matrix: m, gloss: 0.5 }); g.applyMatrix4(m); pictured.push([g, null]); geo.dispose(); };
  const y0 = tableY;
  // his ledger: a thick green book, pages showing at the edge, the cover's picture on top; a yellow pencil beside it
  { const [x, z, t] = P.at.ledger, M = place(x, y0, z, t), bw = 3.0, bd = 2.2, bh = 0.36;   // wide side to the camera: the title reads
    put(new THREE.BoxGeometry(bw, 0.06, bd), C.leather, times(M, place(0, 0.03, 0)));
    put(new THREE.BoxGeometry(bw - 0.1, bh - 0.12, bd - 0.12), C.ivory, times(M, place(0, bh / 2, 0.03)), { gloss: 0.2 });
    put(new THREE.BoxGeometry(bw, bh, 0.1), C.leather, times(M, place(0, bh / 2, -bd / 2 + 0.05)));   // the spine, away from the camera
    const top = sheetPlane(bw, bd, REG.cover, P.sheet); top.rotateX(-Math.PI / 2);
    putPic(top, times(M, place(0, bh + 0.001, 0)));
    put(new THREE.BoxGeometry(bw, 0.06, bd), C.leather, times(M, place(0, bh - 0.03, 0)));
    const [px, pz, pt] = P.at.pencil, PM = times(place(px, y0 + 0.09, pz, pt), new THREE.Matrix4().makeRotationZ(Math.PI / 2));
    put(new THREE.CylinderGeometry(0.09, 0.09, 2.4, 6), C.pencil, PM);
    put(new THREE.ConeGeometry(0.09, 0.28, 6), C.wood, times(PM, place(0, -1.34, 0, 0, 1, -1, 1)));
    put(new THREE.ConeGeometry(0.035, 0.1, 6), C.graphite, times(PM, place(0, -1.5, 0, 0, 1, -1, 1)));
    put(new THREE.CylinderGeometry(0.095, 0.095, 0.2, 8), "#C8C8C8", times(PM, place(0, 1.25, 0)));
    put(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 8), "#E58A9A", times(PM, place(0, 1.42, 0))); }
  // the chess clock: a walnut case with a sloped face, two dials, brass buttons (one pressed)
  { const [x, z, t] = P.at.clock, M = place(x, y0, z, t);
    put(new THREE.BoxGeometry(2.4, 1.1, 0.9), C.walnut, times(M, place(0, 0.55, 0)));
    put(new THREE.BoxGeometry(2.5, 0.08, 1.0), C.walnutDark, times(M, place(0, 0.04, 0)));
    put(new THREE.BoxGeometry(2.46, 0.1, 0.96), C.walnutDark, times(M, place(0, 1.12, 0)));
    for (const s of [-1, 1]) {
      putPic(sheetPlane(0.82, 0.82, REG.face, P.sheet), times(M, place(s * 0.6, 0.6, 0.456)));
      put(new THREE.CylinderGeometry(0.14, 0.17, s < 0 ? 0.12 : 0.26, 10), C.brass, times(M, place(s * 0.6, 1.17 + (s < 0 ? 0.06 : 0.13), 0)));
    } }
  if (kind === "study") {
    // a cup of tea on its saucer
    const [x, z] = P.at.cup, M = place(x, y0, z);
    const cupProfile = [[0, 0], [0.32, 0], [0.36, 0.05], [0.42, 0.25], [0.5, 0.55], [0.56, 0.72], [0.52, 0.72], [0.46, 0.55], [0.38, 0.25], [0, 0.1]].map(([a, b]) => new THREE.Vector2(a, b));
    put(new THREE.LatheGeometry([[0, 0], [0.75, 0], [0.82, 0.06], [0.8, 0.09], [0.4, 0.05], [0, 0.05]].map(([a, b]) => new THREE.Vector2(a, b)), 20), C.porcelain, M);
    put(new THREE.LatheGeometry(cupProfile, 20), C.porcelain, times(M, place(0, 0.06, 0)));
    put(new THREE.TorusGeometry(0.17, 0.045, 6, 12, Math.PI * 1.25), C.porcelain, times(M, times(place(0.52, 0.46, 0), new THREE.Matrix4().makeRotationZ(-Math.PI * 0.6))));
    const tea = new THREE.CircleGeometry(0.48, 20); tea.rotateX(-Math.PI / 2); put(tea, C.tea, times(M, place(0, 0.66, 0)), { gloss: 1.6 });
    put(new THREE.TorusGeometry(0.535, 0.022, 4, 28), "#3F6FB0", times(M, times(place(0, 0.71, 0), new THREE.Matrix4().makeRotationX(Math.PI / 2))));   // a blue band at the rim
  } else {
    // a stack of books with a candle on top
    const [x, z, t] = P.at.books, M = place(x, y0, z, t); let h = 0;
    for (const [w, d, th, col, turn] of [[2.6, 1.9, 0.42, C.books[0], 0], [2.3, 1.7, 0.36, C.books[1], 0.12], [2.0, 1.5, 0.32, C.books[2], -0.08]]) {
      const BM = times(M, place(0, h, 0, turn));
      put(new THREE.BoxGeometry(w, th, d), col, times(BM, place(0, th / 2, 0)));
      put(new THREE.BoxGeometry(w - 0.12, th - 0.1, d + 0.004), C.ivory, times(BM, place(0.07, th / 2, 0)), { gloss: 0.15 });
      h += th;
    }
    put(new THREE.CylinderGeometry(0.5, 0.56, 0.08, 16), C.brass, times(M, place(0, h + 0.04, 0)));
    put(new THREE.CylinderGeometry(0.22, 0.23, 1.0, 14), C.wax, times(M, place(0, h + 0.58, 0)), { gloss: 0.6 });
    put(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 4), "#4A3A30", times(M, place(0, h + 1.12, 0)));
    group.userData.flameAt = new THREE.Vector3(0, h + 1.3, 0).applyMatrix4(M);
  }
  // the far wall: a bookcase each side of the window, its frame in relief; curtains at the window's sides
  { const zW = -W.half + 0.06, cw = P.case.w, ch = P.case.h, cx = win.w / 2 + P.curtain.w * 0.55 + cw / 2 + P.case.gap, cy = tableY - 1.2 + ch / 2;
    for (const [s, reg] of [[-1, REG.caseA], [1, REG.caseB]]) {
      putPic(sheetPlane(cw, ch, reg, P.sheet), place(s * cx, cy, zW + 0.4));
      put(new THREE.BoxGeometry(cw + 0.3, 0.3, 0.9), C.walnut, place(s * cx, cy + ch / 2 + 0.15, zW + 0.45));
      for (const e of [-1, 1]) put(new THREE.BoxGeometry(0.2, ch, 0.9), C.walnut, place(s * cx + e * (cw / 2 + 0.05), cy, zW + 0.45));
    }
    const top = win.y + win.h / 2 + 0.4;
    for (const s of [-1, 1]) putPic(sheetPlane(P.curtain.w, P.curtain.drop, REG.curtain, P.sheet), place(s * (win.w / 2 + P.curtain.w * 0.2), top - P.curtain.drop / 2, zW + 0.3));
    put(new THREE.CylinderGeometry(0.08, 0.08, win.w + P.curtain.w * 1.6, 8), C.brass, times(place(0, top + 0.05, zW + 0.35), new THREE.Matrix4().makeRotationZ(Math.PI / 2)));
    for (const s of [-1, 1]) put(new THREE.SphereGeometry(0.16, 10, 8), C.brass, place(s * (win.w / 2 + P.curtain.w * 0.8 + 0.1), top + 0.05, zW + 0.35)); }
  // two meshes: the painted things, and those with the picture sheet
  const pm = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), geoA = merge(painted); own.push(pm, geoA);
  const sheetTex = sheet(kind, P), tm = new THREE.MeshBasicMaterial({ vertexColors: true, map: sheetTex, toneMapped: false, transparent: false }), geoB = merge(pictured); own.push(sheetTex, tm, geoB);
  const meshA = new THREE.Mesh(geoA, pm), meshB = new THREE.Mesh(geoB, tm); meshA.name = "props"; meshB.name = "props-pictured";
  group.add(meshA, meshB);
  // the life: steam over the tea, or the candle's flame and its halo
  const live = [];
  if (kind === "study") {
    const t = glowTexture("255,255,255"); own.push(t); const [x, z] = P.at.cup;
    for (let i = 0; i < P.steam.wisps; i++) {
      const m = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }); own.push(m);
      const sp = new THREE.Sprite(m); sp.scale.set(0.5, 0.8, 1); sp.position.set(x, y0 + 0.9, z); sp.renderOrder = 7; group.add(sp);
      live.push((now) => { const f = ((now / 1000 + i * P.steam.life / P.steam.wisps) % P.steam.life) / P.steam.life;
        sp.position.set(x + Math.sin(now / 700 + i * 2) * P.steam.sway * (1 + f * 3), y0 + 0.9 + f * P.steam.rise, z); sp.scale.set(0.4 + f * 0.7, 0.7 + f * 0.8, 1);
        m.opacity = P.steam.opacity * Math.sin(f * Math.PI); });
    }
  } else if (group.userData.flameAt) {
    const at = group.userData.flameAt, tf = glowTexture("255,214,120"), th = glowTexture("255,150,60"); own.push(tf, th);
    const fm = new THREE.SpriteMaterial({ map: tf, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const hm = new THREE.SpriteMaterial({ map: th, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35, toneMapped: false }); own.push(fm, hm);
    const flame = new THREE.Sprite(fm), halo = new THREE.Sprite(hm); flame.scale.set(P.flame.size * 0.7, P.flame.size * 1.4, 1); halo.scale.setScalar(P.flame.glow);
    flame.position.copy(at); halo.position.copy(at); flame.renderOrder = halo.renderOrder = 7; group.add(halo, flame);
    live.push((now) => { const k = 1 + P.flame.flicker * (Math.sin(now / 83) * 0.6 + Math.sin(now / 37) * 0.4);
      flame.scale.set(P.flame.size * 0.7 * k, P.flame.size * 1.4 * (2 - k), 1); hm.opacity = 0.35 * k; flame.position.x = at.x + Math.sin(now / 120) * 0.02; });
  }
  live.forEach((f) => f(0));
  const tris = (geoA.attributes.position.count + geoB.attributes.position.count) / 3;
  return { group, own, count: { meshes: 2, triangles: tris, sprites: group.children.filter((o) => o.isSprite).length }, tick(now) { for (const f of live) f(now); return live.length > 0; } };
}
