/* 1.36.0 — from Iron Ledger v9.71 (his son's app). */
/* v8.66 — the library's things (his word 1 Dec 00:16: "with the 3d library on home page can we make it even more realistic and stylised like our avatars"): what makes the room library3d.js builds a library someone reads in.
   v9.71 (his three pictures of the room, 27 Dec 15:46): they were built of boxes with their light painted on; beside the bookcases made after his pictures they are pictures now too, modelled and lit where the app is made (tools/rooms3d/hearthside.py), each
   on one plain shape that faces him: a hearth with a chimney-piece in the cases' walnut and real flames in it, a tall window behind red curtains with the sky of the hour in its panes, a wing chair turned to the fire, a globe, candles on the wall between two
   bookcases, a ladder on its brass rail, a leather-topped desk, a round rug. They come after the bookcases, so the room is there at once. Unlit, no lights, no shadows: the Adreno 610 pays almost nothing; the flames, the sparks and the glows move only with the
   room's life (not calm, not safe), at the room's own frame rate. */
import * as THREE from "../vendor/three/three.module.min.js";
import { PLAN, casePlace } from "./libplan.js";
import { picture } from "./libcase.js";

export const LIBPROPS = {
  maxTriangles: 5000,                                 // the whole set's budget (t_v866 counts it)
  rug: { r: 1.55, tint: 0xA89C90 },
  ladder: { h: 4.56, w: 0.56, rungs: 11, lean: 0.155, beside: 0.02, wood: "#6B4426", brass: "#7E5E2B", shine: "#D8B56A" },      // beside: how far its middle stands from the bookcase's end
  gilt: { colour: "#C9A24D", h: 0.022 },
  hearth: { w: 3.0, h: 4.3, before: 0.42, glow: [2.7, 1.9, 0.62], flames: [[-0.24, 0.20, 0.44, 0.66, 0], [0.22, 0.20, 0.46, 0.72, 5], [0.0, 0.24, 0.56, 0.92, 9]] },      // before: how far before the round wall; a flame: x, its foot, width, height, which picture it starts with
  flame: { frames: 14, every: 1 },                    // app/rooms/flame.png, the torches' own: its pictures side by side; one more each beat of the room
  window: { w: 2.9, h: 3.9, up: 0.35, before: 0.36, pane: [1.70, 2.28, 2.06], round: 0.373 },      // up: its foot above the floor; pane: the sky's width, height and middle; round: how much of that height is the round head
  chair: { w: 1.30, h: 1.416, at: 0.62, in: 0.80 },   // at: along the wall from the hearth, in bookcase steps; in: how far out from the middle of the room (share of the wall)
  globe: { size: 1.02, foot: 0.047, at: -0.54, in: 0.70 },
  sconce: { size: 0.62, y: 3.35, glow: 0xFFB566, wide: 1.15, flicker: [0.50, 0.80] },
  stack: { size: 0.66, foot: 0.047, x: -0.86, z: 0.12 },   // books on the floor beside the chair
  sparks: { count: 7, rise: 0.9, size: 0.05, colour: 0xFFB04A },
};
export const EDGE = 0.3;                                 // a picture's points fainter than this aren't drawn: they would hide what stands behind them
const THINGS = { hearth: "library/hearth.webp", window: "library/window.webp", chair: "library/chair.webp", sconce: "library/sconce.webp", desk: "library/desk.webp", rug: "library/rug.webp", globe: "rooms/globe.webp", stack: "rooms/stack.webp", flame: "rooms/flame.webp" };

/* room: what library3d.js shares — scene, box(w,h,d,x,y,z,mat,parent), mesh(geo,mat,parent), basic(opts, tint), keep(x), photo(picture, settings) → a texture, tint(mat) (the room's light on something that came late), later(promise), here() (is the room still there),
   plane, glowTex (a soft round light), n (bookcases), side(k, before) (a place on the wall), SIDE, desk (PLAN.desk), alive, camera, carved, ladder.
   Returns { tick(t), mood(L), sky(texture), triangles, things }. */
export function addLibProps(room) {
  const { scene, box, mesh, basic, keep, photo, plane, glowTex, n, side, SIDE, alive } = room, D = PLAN.desk, C = PLAN.case, P_ = LIBPROPS;
  const glows = [], sparks = [], flames = [], things = []; let tris = 0;      // things: which pictures have come (a check names a missing one)
  const count = (geo) => (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
  const add = (m) => { tris += count(m.geometry); return m; };
  const boxT = (...a) => add(box(...a));
  const additive = (colour, opacity) => { const m = new THREE.MeshBasicMaterial({ map: glowTex, color: colour, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); keep(m); return m; };
  const at = (g, W, dy = 0) => { g.position.set(W.x, dy, W.z); g.rotation.y = W.turn; scene.add(g); return g; };
  /* a thing: its picture on a plain shape w × h, its foot on the ground of `parent`, when it has come */
  const thing = (name, w, h, x, foot, z, parent, set = {}, done) => room.later(picture(THINGS[name]).then((im) => { if (!im || !room.here()) return; const m = add(mesh(plane, basic({ map: photo(im), color: 0xFFFFFF, transparent: true, alphaTest: EDGE, ...set }), parent)); m.scale.set(w, h, 1); m.position.set(x, foot + Math.abs(h) / 2, z); m.renderOrder = 1; things.push(name); if (done) done(m); room.tint(m.material); }));
  // ---- the rug under the desk, the desk's leather
  const flat = (name, geo, w, d, y, z, colour) => room.later(picture(THINGS[name]).then((im) => { if (!im || !room.here()) return; const m = add(mesh(geo, basic({ map: photo(im), color: colour, transparent: name === "rug" }))); m.scale.set(w, d, 1); m.rotation.x = -Math.PI / 2; m.position.set(D.x, y, z); things.push(name); room.tint(m.material); }));
  flat("rug", plane, 2 * P_.rug.r, 2 * P_.rug.r, 0.004, D.z + 0.2, P_.rug.tint); flat("desk", plane, D.w, D.d, D.h + 0.0015, D.z, 0xFFFFFF);
  // ---- gilt lines on every case: along the cornice and the plinth (v9.71: not on a carved one, which has its own)
  const gilt = basic({ color: P_.gilt.colour }), Gh = P_.gilt.h;
  if (!room.carved) for (let k = 0; k < n; k++) {
    const P = casePlace(k, n), g = new THREE.Group(); g.position.set(P.x, 0, P.z); g.rotation.y = P.turn; scene.add(g);
    boxT(C.w + 0.13, Gh, 0.01, 0, C.h - C.top + Gh, C.d / 2 + 0.065, gilt, g);
    boxT(C.w + 0.13, Gh, 0.01, 0, C.h - Gh / 2, C.d / 2 + 0.065, gilt, g);
    boxT(C.w, Gh, 0.01, 0, C.base - Gh / 2, C.d / 2 + 0.006, gilt, g);
  }
  // ---- candles on the wall between each pair of cases
  const S = P_.sconce;
  for (let k = 0; k < n - 1; k++) {
    const g = at(new THREE.Group(), side(k + 0.5, 0.05)); thing("sconce", S.size, S.size, 0, S.y, 0, g);
    const gl = add(mesh(plane, additive(S.glow, S.flicker[1]), g)); gl.scale.set(S.wide, S.wide, 1); gl.position.set(0, S.y + S.size * 0.82, 0.02); gl.userData.phase = k * 1.7; glows.push(gl);
  }
  /* ---- the rolling ladder, at the last bookcase but one. v9.52 (his picture 26 Dec 01:22): it stood in front of the books, over a
     third of their titles; now it stands at the bookcase's end (v9.71: leaning on it, as in his picture), clear of the names */
  const L = P_.ladder, lk = Math.max(0, n - 2), P = casePlace(lk, n), lad = new THREE.Group();
  lad.position.set(P.x, 0, P.z); lad.rotation.y = P.turn; scene.add(lad);
  const rail = new THREE.Group(); rail.position.set(C.w / 2 + L.beside, 0, C.d / 2 + 0.12 + L.h * Math.sin(L.lean)); rail.rotation.x = -L.lean; lad.add(rail);
  if (room.ladder) { const m = add(mesh(plane, basic({ map: room.ladder, color: 0xFFFFFF, transparent: true, alphaTest: EDGE, side: THREE.DoubleSide }), rail)); m.scale.set(L.w + 0.04, L.h + 0.04, 1); m.position.y = L.h / 2; m.renderOrder = 4; }
  else {
    const ladM = basic({ color: L.wood }); for (const sx of [-1, 1]) boxT(0.05, L.h, 0.05, sx * L.w / 2, L.h / 2, 0, ladM, rail);
    for (let r = 1; r <= L.rungs; r++) boxT(L.w, 0.035, 0.06, 0, r * L.h / (L.rungs + 1), 0, ladM, rail);
  }
  const y0 = C.h - C.top / 2, z0 = C.d / 2 + 0.15; boxT(C.w * 0.96, 0.030, 0.02, 0, y0, z0, basic({ color: L.brass }), lad); boxT(C.w * 0.96, 0.008, 0.02, 0, y0 + 0.006, z0 + 0.002, basic({ color: L.shine }), lad);      // the brass rail it hangs from, the light along it
  // ---- the hearth, its flames, the glow before it
  const H = P_.hearth, hg = at(new THREE.Group(), side(-SIDE, H.before)); thing("hearth", H.w, H.h, 0, 0, 0, hg);
  room.later(picture(THINGS.flame).then((im) => { if (!im || !room.here()) return;
    for (const [x, foot, w, h, first] of H.flames) { const t = photo(im); t.repeat.set(1 / P_.flame.frames, 1); const m = add(mesh(plane, basic({ map: t, color: 0xFFFFFF, transparent: true, depthWrite: false }, false), hg)); m.scale.set(w, h, 1); m.position.set(x, foot + h / 2, 0.03 + flames.length * 0.012); m.renderOrder = 2; m.userData = { at: first, t }; t.offset.x = first / P_.flame.frames; flames.push(m); }
    things.push("flame");
    burn(); }));
  const embers = add(mesh(plane, additive(0xFF7A28, 0.5), hg)); embers.scale.set(H.glow[0], H.glow[1], 1); embers.position.set(0, H.glow[2], 0.10); embers.renderOrder = 3;
  // ---- the window: curtains and frame; the sky is laid behind its panes by sky()
  const W = P_.window, wg = at(new THREE.Group(), side(n - 1 + SIDE, W.before), W.up); thing("window", W.w, W.h, 0, 0, 0, wg);
  const pane = add(mesh(plane, basic({ color: 0xFFFFFF, transparent: true }), wg)); pane.scale.set(W.pane[0], W.pane[1], 1); pane.position.set(0, W.pane[2], -0.03);
  // ---- the wing chair, turned to the fire; the globe by the desk; books on the floor by the chair
  const Ch = P_.chair, cw = side(-SIDE + Ch.at), cg = new THREE.Group(); cg.position.set(cw.x * Ch.in, 0, cw.z * Ch.in); cg.rotation.y = cw.turn; scene.add(cg); thing("chair", -Ch.w, Ch.h, 0, 0, 0, cg, { side: THREE.DoubleSide });
  const Gb = P_.globe, gw = side(Gb.at), gg = new THREE.Group(); gg.position.set(gw.x * Gb.in, 0, gw.z * Gb.in); gg.rotation.y = gw.turn; scene.add(gg); thing("globe", Gb.size, Gb.size, 0, -Gb.size * Gb.foot, 0, gg);
  const St = P_.stack; thing("stack", St.size, St.size, St.x, -St.size * St.foot, St.z, cg);
  // ---- sparks rising from the fire (only with the room's life)
  const Sp = P_.sparks;
  if (alive) for (let i = 0; i < Sp.count; i++) {
    const m = add(mesh(plane, additive(Sp.colour, 0), hg)); m.scale.set(Sp.size, Sp.size, 1); m.position.z = 0.12; m.renderOrder = 4; m.userData = { phase: i / Sp.count, dx: (i % 3 - 1) * 0.18 }; sparks.push(m);
  }
  let fireOn = 1;
  const burn = () => { for (const f of flames) { f.visible = fireOn > 0.3; f.material.opacity = Math.min(1, 0.25 + 0.9 * fireOn); } };
  return {
    get triangles() { return tris; }, things,
    mood(Lm) { fireOn = Lm.fire; embers.material.opacity = 0.62 * Lm.fire; burn(); for (const g of glows) g.material.opacity = S.flicker[1] * (0.6 + 0.4 * Lm.fire); },
    sky(t) { pane.material.map = t; pane.material.needsUpdate = true; },
    tick(t) {
      for (const g of glows) g.material.opacity = (S.flicker[0] + (S.flicker[1] - S.flicker[0]) * (0.5 + 0.5 * Math.sin(t * 5.3 + g.userData.phase) * Math.sin(t * 2.2 + g.userData.phase))) * (0.6 + 0.4 * fireOn);
      if (fireOn > 0.3) for (const f of flames) { f.userData.at = (f.userData.at + P_.flame.every) % P_.flame.frames; f.userData.t.offset.x = f.userData.at / P_.flame.frames; }
      embers.material.opacity = 0.62 * fireOn * (0.85 + 0.15 * Math.sin(t * 7.3) * Math.sin(t * 3.1));
      for (const s of sparks) { const k = (t * 0.35 + s.userData.phase) % 1; s.position.x = s.userData.dx + 0.08 * Math.sin(t * 3 + s.userData.phase * 9); s.position.y = 0.45 + k * Sp.rise; s.material.opacity = fireOn > 0.3 ? (1 - k) * 0.9 : 0; }
    },
  };
}
