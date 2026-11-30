/* v8.66 — the library's things (his word 1 Dec 00:16: "with the 3d library on home page can we make it even more realistic and stylised like
   our avatars"). The room library3d.js builds had cases, a fire, a desk and a window; this adds what makes it a library someone reads in, in
   the same stylised hand as the 3D room's things (roomprops.js): a round Persian rug under the desk, a wing-back leather armchair turned to
   the fire, a rolling ladder against a bookcase, gilt lines along every cornice and plinth, a brass sconce between each pair of cases with
   its candle glow, a globe on a stand by the desk, books stacked on the floor, and sparks rising from the fire. Low-poly shapes with the
   light painted in (unlit materials, as the rest of the room: no lights, no shadows), so the Adreno 610 pays almost nothing; the sparks and
   the candle glows move only with the room's life (not calm, not safe), at the room's own frame rate. Drawn for Iron Ledger; nothing copied. */
import * as THREE from "../vendor/three/three.module.min.js";
import { PLAN, casePlace } from "./libplan.js";

export const LIBPROPS = {
  maxTriangles: 5000,                                 // the whole set's budget (t_v866 counts it)
  rug: { r: 1.55, px: 512, ring: ["#5E1A1A", "#7B2A1E", "#1E2C4A", "#C9A24D", "#5E1A1A", "#2A3B5C", "#8E3324", "#E2C46E"], fringe: "#D8C7A0" },
  chair: { leather: "#5B1F1A", dark: "#3A120F", shine: "#8A3A2E", wood: "#2A1810", seat: 0.46, w: 0.86, d: 0.82, back: 1.15 },
  ladder: { h: 3.6, w: 0.5, rungs: 9, lean: 0.17, wood: "#6B4426", brass: "#B08A3E" },
  gilt: { colour: "#C9A24D", h: 0.022 },
  sconce: { y: 4.55, plate: "#8E6924", glow: 0xFFC27A, size: 0.9, flicker: [0.55, 0.85] },
  globe: { r: 0.24, sea: "#2C4B5E", land: "#B79A5E", stand: "#3D2416", brass: "#B08A3E", px: 256 },
  stacks: [["#5A1E1E", "#1F3D2B", "#3A2416"], ["#1E2A44", "#6B2A18", "#174A33", "#3B1F3A"]],
  sparks: { count: 7, rise: 0.9, size: 0.06, colour: 0xFFB04A },
  place: { chair: 0.86, globeAt: -0.55, globe: 0.74 },   // along the wall (a case-step from the middle), and how far in from it: out of the views of the cases
};

function canvasTex(w, h, paint) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function rugTex() {                                   // concentric bands, a medallion, a lozenge border; light from the lamp painted on
  const R = LIBPROPS.rug;
  return canvasTex(R.px, R.px, (g, w) => {
    const c = w / 2, bands = R.ring.length;
    for (let i = 0; i < bands; i++) { g.fillStyle = R.ring[i]; g.beginPath(); g.arc(c, c, c * (1 - i / (bands + 1)), 0, 7); g.fill(); }
    g.strokeStyle = R.ring[3]; g.lineWidth = 3;
    for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, r1 = c * 0.86, r2 = c * 0.74;   // the border's lozenges
      g.beginPath(); g.moveTo(c + r1 * Math.cos(a), c + r1 * Math.sin(a)); g.lineTo(c + (r1 + r2) / 2 * Math.cos(a + 0.13), c + (r1 + r2) / 2 * Math.sin(a + 0.13));
      g.lineTo(c + r2 * Math.cos(a), c + r2 * Math.sin(a)); g.lineTo(c + (r1 + r2) / 2 * Math.cos(a - 0.13), c + (r1 + r2) / 2 * Math.sin(a - 0.13)); g.closePath(); g.stroke(); }
    g.fillStyle = R.ring[7]; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.beginPath(); g.ellipse(c + c * 0.3 * Math.cos(a), c + c * 0.3 * Math.sin(a), c * 0.09, c * 0.035, a, 0, 7); g.fill(); }
    const lamp = g.createRadialGradient(c * 1.15, c * 0.8, 0, c * 1.15, c * 0.8, c); lamp.addColorStop(0, "rgba(255,214,150,.28)"); lamp.addColorStop(1, "rgba(255,214,150,0)");
    g.fillStyle = lamp; g.fillRect(0, 0, w, w);
    const edge = g.createRadialGradient(c, c, c * 0.6, c, c, c); edge.addColorStop(0, "rgba(0,0,0,0)"); edge.addColorStop(1, "rgba(0,0,0,.45)"); g.fillStyle = edge; g.fillRect(0, 0, w, w);
  });
}
function leatherTex() {                               // buttoned (tufted) leather: diamonds of creases, a button at each crossing, a sheen
  const C = LIBPROPS.chair;
  return canvasTex(256, 256, (g, w, h) => {
    const v = g.createLinearGradient(0, 0, w, h); v.addColorStop(0, C.shine); v.addColorStop(0.45, C.leather); v.addColorStop(1, C.dark); g.fillStyle = v; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 2; const s = 42;
    for (let k = -h; k < w + h; k += s) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + h, h); g.stroke(); g.beginPath(); g.moveTo(k, h); g.lineTo(k + h, 0); g.stroke(); }
    g.fillStyle = "rgba(0,0,0,.55)"; for (let y = 0; y <= h; y += s / 2) for (let x = ((y / (s / 2)) % 2) * s / 2; x <= w; x += s) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); }
  });
}
function globeTex() {                                 // an old map: sea, blotted continents, gold meridians
  const G = LIBPROPS.globe;
  return canvasTex(G.px * 2, G.px, (g, w, h) => {
    g.fillStyle = G.sea; g.fillRect(0, 0, w, h); g.fillStyle = G.land;
    const blobs = [[0.18, 0.35, 0.09, 0.16], [0.24, 0.62, 0.05, 0.13], [0.5, 0.3, 0.07, 0.1], [0.53, 0.58, 0.06, 0.15], [0.72, 0.33, 0.14, 0.12], [0.82, 0.7, 0.05, 0.06]];
    for (const [x, y, rx, ry] of blobs) { g.beginPath(); g.ellipse(x * w, y * h, rx * w, ry * h, 0.4, 0, 7); g.fill(); }
    g.strokeStyle = "rgba(226,196,110,.55)"; g.lineWidth = 1.5; for (let k = 1; k < 12; k++) { g.beginPath(); g.moveTo(k * w / 12, 0); g.lineTo(k * w / 12, h); g.stroke(); }
    for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(0, k * h / 6); g.lineTo(w, k * h / 6); g.stroke(); }
    const shade = g.createLinearGradient(0, 0, w, 0); shade.addColorStop(0, "rgba(0,0,0,.35)"); shade.addColorStop(0.5, "rgba(255,230,180,.12)"); shade.addColorStop(1, "rgba(0,0,0,.35)");
    g.fillStyle = shade; g.fillRect(0, 0, w, h);
  });
}

/* room: what library3d.js shares — scene, box(w,h,d,x,y,z,mat,parent), mesh(geo,mat,parent), basic(opts, tint), keep(x), plane,
   glowTex (a soft round light), n (bookcases), side(k) (a place on the wall), SIDE, desk (PLAN.desk), alive.
   Returns { tick(t), mood(L), triangles }. */
export function addLibProps(room) {
  const { scene, box, mesh, basic, keep, plane, glowTex, n, side, SIDE, alive } = room, D = PLAN.desk, C = PLAN.case;
  const glows = [], sparks = []; let tris = 0;
  const count = (geo) => { const g = geo.index ? geo.index.count / 3 : geo.attributes.position.count / 3; return g; };
  const add = (m) => { tris += count(m.geometry); return m; };
  const boxT = (...a) => add(box(...a));
  const additive = (colour, opacity) => { const m = new THREE.MeshBasicMaterial({ map: glowTex, color: colour, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); keep(m); return m; };
  // ---- the rug, under the desk
  const rug = add(mesh(keep(new THREE.CircleGeometry(LIBPROPS.rug.r, 40)), basic({ map: keep(rugTex()), color: 0xFFFFFF })));
  rug.rotation.x = -Math.PI / 2; rug.position.set(D.x, 0.004, D.z + 0.2);
  const fringe = add(mesh(keep(new THREE.RingGeometry(LIBPROPS.rug.r, LIBPROPS.rug.r + 0.05, 40)), basic({ color: LIBPROPS.rug.fringe })));
  fringe.rotation.x = -Math.PI / 2; fringe.position.set(D.x, 0.003, D.z + 0.2);
  // ---- gilt lines on every case: along the cornice and the plinth
  const gilt = basic({ color: LIBPROPS.gilt.colour }), Gh = LIBPROPS.gilt.h;
  for (let k = 0; k < n; k++) {
    const P = casePlace(k, n), g = new THREE.Group(); g.position.set(P.x, 0, P.z); g.rotation.y = P.turn; scene.add(g);
    boxT(C.w + 0.13, Gh, 0.01, 0, C.h - C.top + Gh, C.d / 2 + 0.065, gilt, g);
    boxT(C.w + 0.13, Gh, 0.01, 0, C.h - Gh / 2, C.d / 2 + 0.065, gilt, g);
    boxT(C.w, Gh, 0.01, 0, C.base - Gh / 2, C.d / 2 + 0.006, gilt, g);
  }
  // ---- a sconce between each pair of cases, its candle glow on the wall
  const S = LIBPROPS.sconce, plateM = basic({ color: S.plate }), candleM = basic({ color: 0xEFE2C2 });
  for (let k = 0; k < n - 1; k++) {
    const W = side(k + 0.5), g = new THREE.Group(); g.position.set(W.x, 0, W.z); g.rotation.y = W.turn; scene.add(g);
    boxT(0.12, 0.3, 0.03, 0, S.y, 0.02, plateM, g); boxT(0.05, 0.05, 0.16, 0, S.y - 0.06, 0.1, plateM, g);
    boxT(0.035, 0.14, 0.035, 0, S.y + 0.04, 0.17, candleM, g);
    const gl = add(mesh(plane, additive(S.glow, S.flicker[1]), g)); gl.scale.set(S.size, S.size * 1.2, 1); gl.position.set(0, S.y + 0.12, 0.19); gl.userData.phase = k * 1.7; glows.push(gl);
  }
  // ---- the armchair, turned to the fire
  const Ch = LIBPROPS.chair, leather = basic({ map: keep(leatherTex()), color: 0xFFFFFF }), legs = basic({ color: Ch.wood });
  const F = side(-SIDE + 0.55), chair = new THREE.Group(); chair.position.set(F.x * LIBPROPS.place.chair, 0, F.z * LIBPROPS.place.chair); chair.rotation.y = F.turn + Math.PI * 0.82; scene.add(chair);
  boxT(Ch.w, 0.2, Ch.d, 0, Ch.seat, 0, leather, chair);                                         // seat cushion
  boxT(Ch.w, Ch.back, 0.16, 0, Ch.seat + Ch.back / 2, -Ch.d / 2 + 0.08, leather, chair);         // back
  for (const sx of [-1, 1]) {
    boxT(0.14, 0.32, Ch.d, sx * (Ch.w / 2 - 0.07), Ch.seat + 0.16, 0, leather, chair);           // arms
    boxT(0.2, 0.5, 0.14, sx * (Ch.w / 2 - 0.1), Ch.seat + Ch.back - 0.3, -Ch.d / 2 + 0.16, leather, chair);   // the wings
    for (const sz of [-1, 1]) boxT(0.06, Ch.seat - 0.1, 0.06, sx * (Ch.w / 2 - 0.08), (Ch.seat - 0.1) / 2, sz * (Ch.d / 2 - 0.08), legs, chair);
  }
  boxT(Ch.w - 0.04, 0.12, Ch.d - 0.04, 0, Ch.seat - 0.1, 0, basic({ color: Ch.dark }), chair);   // the skirt under the cushion
  // ---- the rolling ladder, against the last case
  const L = LIBPROPS.ladder, lk = Math.max(0, n - 2), P = casePlace(lk, n), lad = new THREE.Group();
  lad.position.set(P.x, 0, P.z); lad.rotation.y = P.turn; scene.add(lad);
  const rail = new THREE.Group(); rail.position.set(C.w * 0.28, 0, C.d / 2 + 0.75); rail.rotation.x = -L.lean; lad.add(rail);
  const ladM = basic({ color: L.wood }), brassM = basic({ color: L.brass });
  for (const sx of [-1, 1]) boxT(0.05, L.h, 0.05, sx * L.w / 2, L.h / 2, 0, ladM, rail);
  for (let r = 1; r <= L.rungs; r++) boxT(L.w, 0.035, 0.06, 0, r * L.h / (L.rungs + 1), 0, ladM, rail);
  for (const sx of [-1, 1]) boxT(0.07, 0.07, 0.07, sx * L.w / 2, 0.035, 0, brassM, rail);       // the wheels
  boxT(C.w * 0.9, 0.03, 0.03, 0, C.h - C.top - 0.05, C.d / 2 + 0.1, brassM, lad);              // the brass rail it hangs from
  // ---- a globe on a stand by the desk
  const Gb = LIBPROPS.globe, GW = side(LIBPROPS.place.globeAt), globe = new THREE.Group(); globe.position.set(GW.x * LIBPROPS.place.globe, 0, GW.z * LIBPROPS.place.globe); scene.add(globe);
  boxT(0.05, 0.62, 0.05, 0, 0.31, 0, basic({ color: Gb.stand }), globe);
  for (const a of [0, 2.1, 4.2]) { const f = boxT(0.32, 0.03, 0.05, 0.13 * Math.cos(a), 0.03, 0.13 * Math.sin(a), basic({ color: Gb.stand }), globe); f.rotation.y = -a; }
  const ball = add(mesh(keep(new THREE.SphereGeometry(Gb.r, 20, 14)), basic({ map: keep(globeTex()), color: 0xFFFFFF }), globe)); ball.position.y = 0.62 + Gb.r; ball.rotation.z = 0.41;
  const mer = add(mesh(keep(new THREE.TorusGeometry(Gb.r + 0.025, 0.01, 6, 32)), basic({ color: Gb.brass }), globe)); mer.position.y = ball.position.y; mer.rotation.z = 0.41;
  // ---- books stacked on the floor beside the desk and by the chair
  LIBPROPS.stacks.forEach((cols, s) => {
    const base = s ? [chair.position.x + 0.7, chair.position.z + 0.3] : [D.x + D.w / 2 + 0.35, D.z + 0.1];
    cols.forEach((c, i) => { const b = boxT(0.38 - i * 0.03, 0.07, 0.27 - i * 0.015, base[0], 0.035 + i * 0.07, base[1], basic({ color: c })); b.rotation.y = (i % 2 ? 0.25 : -0.12) + s; });
  });
  // ---- sparks rising from the fire (only with the room's life)
  const Fp = side(-SIDE), Sp = LIBPROPS.sparks;
  if (alive) for (let i = 0; i < Sp.count; i++) {
    const m = add(mesh(plane, additive(Sp.colour, 0))); m.scale.set(Sp.size, Sp.size, 1); m.userData = { phase: i / Sp.count, dx: (i % 3 - 1) * 0.18 }; sparks.push(m);
  }
  const fireAt = new THREE.Vector3(Fp.x * 0.97, 0.55, Fp.z * 0.97);
  let fireOn = 1;
  return {
    triangles: tris,
    mood(Lm) { fireOn = Lm.fire; for (const g of glows) g.material.opacity = S.flicker[1] * (0.6 + 0.4 * Lm.fire); },
    tick(t) {
      for (const g of glows) g.material.opacity = (S.flicker[0] + (S.flicker[1] - S.flicker[0]) * (0.5 + 0.5 * Math.sin(t * 5.3 + g.userData.phase) * Math.sin(t * 2.2 + g.userData.phase))) * (0.6 + 0.4 * fireOn);
      for (const s of sparks) { const k = (t * 0.35 + s.userData.phase) % 1; s.position.set(fireAt.x + s.userData.dx + 0.08 * Math.sin(t * 3 + s.userData.phase * 9), fireAt.y + k * Sp.rise, fireAt.z);
        s.material.opacity = fireOn > 0.3 ? (1 - k) * 0.9 : 0; s.quaternion.copy(room.camera.quaternion); }
    },
  };
}
