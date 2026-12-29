/* 1.35.0 — from Iron Ledger v9.72 (his son's app). */
/* v9.72 — the fighters are his own 3D characters now (his words 29 Dec 16:18: "we need to be able to finish these characters … add these
   characters instead of the one we have already"; 16:24: "add them instead of the old ones … i still have all the mixamo animations").
   His five Leonardo pictures, the 3D models he had made from them and his Mixamo clips were put together with Blender (tools/fighters3d):
   each model on a skeleton, its picture laid back over its front, each clip carried over to its proportions. The phone never draws a second
   3D scene (his Adreno 610 has the board to draw): every move was filmed beforehand, about 22 pictures a second, and is played here.
   img/fighters/<kind>/moves.json: each move's pictures (where in the sheet, where round the feet), its length, the moment the blow lands and
   how far the fist or foot reaches then. img/fighters/<kind>/<move>.webp: the pictures. A sheet is read when an exchange first needs it, and
   the ones longest unused are let go again (KEEP_PX).
   An Actor answers to fightrig.js as its Fighter does (the same springs for the whole body, flash, fade, light), so the stage, the sparks, the
   pieces that fly and Home's duel are the ones there were. */
import { lightOf, layerFits } from "./fightart.js";

const DIR = "img/fighters/";
const DEG = Math.PI / 180;
const KEEP_PX = 7_000_000;                  // the sheets kept ready, in picture points (4 bytes each: 28 MB): about two whole exchanges
const MELT_MS = 50;                         // one move melts into the next for this long: no jump between a guard and a punch
const LEAN_TURN = 14, ROT_SHARE = 0.35;     // how much of the body springs' lean and turn a filmed body still takes (it bends by itself)
const CROUCH_SQUASH = 0.12;                 // a landing presses him down by this share at most
const BODY_DEPTH = 0.07;                    // a blow goes this far (share of his height) into the one hit, so it touches
const CHAIN_MS = 120;                       // a combination: the next blow starts this long after the last one landed
const CLOSE_MS = 190;                       // stepping in before the first blow
const AFTER_MS = 260;                       // a breath after the last blow, before they step back
const EDGE_PX = 4;                          // room left between a fallen man and the stage's edge
const FLASH = 0.5;                          // how white the one hit turns (his picture was drawn flat and took 0.8; a lit body is lost in that)
const BRACE_MS = 45;                        // the short freeze when a blow meets a guard
const WIN_MS = 260;                         // the winner lifts his arms this long after the other has begun to fall
const POWER = { jab: 1, cross: 1.15, kick: 1.35, upper: 1.7, fly: 1.6, special: 1.8 };
const REACTS = { jab: "snap", cross: "reel", kick: "reel", upper: "snap", fly: "reel", special: "reel" };   // what a blow does to the one hit
const LOOK = { hit: "snap", guard: "guard" };
/* the light that comes off them: from the leading hand (l), the other (r), the chest (c) */
const MOTES = {
  ronin:   [{ bone: "l", rate: 7, rgb: [255, 205, 110], up: 24, size: 4, spread: 6 }],
  mirror:  [{ bone: "l", rate: 6, rgb: [90, 240, 230], up: 20, size: 4, spread: 6 }, { bone: "c", rate: 4, rgb: [90, 240, 230], up: 16, size: 4, spread: 16 }],
  brawler: [{ bone: "l", rate: 13, rgb: [255, 150, 50], up: 38, size: 7, spread: 7 }, { bone: "r", rate: 10, rgb: [255, 140, 40], up: 34, size: 6, spread: 7 }],
  shadow:  [{ bone: "l", rate: 7, rgb: [170, 100, 255], up: 22, size: 5, spread: 7 }, { bone: "r", rate: 7, rgb: [170, 100, 255], up: 22, size: 5, spread: 7 }],
  android: [{ bone: "c", rate: 7, rgb: [90, 230, 255], up: 18, size: 5, spread: 7 }],
};

/* ---------- the sheets ---------- */
const sheets = new Map();                   // "kind/move" → { img, px, used, wait }
const wanted = new Map();                   // kind → the moves its exchange of the moment needs: never let go
let tick = 0;
async function readSheet(url) {
  if (typeof createImageBitmap === "function" && typeof fetch === "function") {
    const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`);
    return createImageBitmap(await r.blob());
  }
  return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
}
function letGo() {
  let px = 0; for (const s of sheets.values()) px += s.px;
  for (const [key, s] of [...sheets].sort((a, b) => a[1].used - b[1].used)) {
    if (px <= KEEP_PX) return;
    const [kind, move] = key.split("/"); if (!s.img || (wanted.get(kind) || []).includes(move)) continue;
    if (s.img.close) s.img.close();
    px -= s.px; sheets.delete(key);
  }
}
/* the sheets of these moves, ready to draw. A move whose sheet can't be read plays as the guard. */
export async function want(kind, moves) {
  wanted.set(kind, moves);
  await Promise.all(moves.map((m) => {
    const key = `${kind}/${m}`; let s = sheets.get(key);
    if (!s) { s = { img: null, px: 0, used: 0 }; sheets.set(key, s);
      s.wait = readSheet(`${DIR}${key}.webp`).then((img) => { s.img = img; s.px = img.width * img.height; }).catch(() => { sheets.delete(key); }); }
    s.used = ++tick; return s.wait;
  }));
  letGo();
}
/* the two who are on now: nobody else's sheets are held on to */
export async function onStage(kinds) {
  for (const k of [...wanted.keys()]) if (!kinds.includes(k)) wanted.delete(k);
  await Promise.all([...new Set(kinds)].map((k) => want(k, wanted.get(k) && wanted.get(k).includes("guard") ? wanted.get(k) : ["guard"])));
}
export const sheetOf = (kind, move) => { const s = sheets.get(`${kind}/${move}`); return s && s.img; };
export const kept = () => [...sheets].map(([k, s]) => [k, s.px]);
const books = new Map();
/* a fighter's moves, read once; null if they can't be read (fightrig.js shows his still picture then) */
export function loadMoves(kind) {
  if (!books.has(kind)) books.set(kind, fetch(`${DIR}${kind}/moves.json`).then((r) => (r.ok ? r.json() : null))
    .then(async (b) => { if (!b || !b.moves || !b.moves.guard) return null; await want(kind, ["guard"]); return sheetOf(kind, "guard") ? b : null; })
    .catch(() => null).then((b) => { if (!b) books.delete(kind); return b; }));
  return books.get(kind);
}

class Spring {
  constructor([k, d]) { this.v = 0; this.t = 0; this.vel = 0; this.k = k; this.d = d; }
  step(dt) { this.vel += (this.k * (this.t - this.v) - this.d * this.vel) * dt; this.v += this.vel * dt; }
  kick(j) { this.vel += j; }
  snap(v) { this.v = this.t = v; this.vel = 0; }
}
const LUNGE = [460, 40];                    // closing in he is quicker than drifting back: there before the blow is
const SPRING = { x: [190, 24], lift: [210, 20], lean: [300, 19], head: [120, 8], crouch: [260, 20], rot: [200, 17] };

/* ---------- one fighter ---------- */
export class Actor {
  /* side: "left" faces right, as filmed; the right-hand fighter is drawn mirrored */
  constructor(kind, side, book) {
    this.kind = kind; this.side = side; this.dir = side === "left" ? 1 : -1; this.flip = side !== "left"; this.book = book;
    this.light = { ...lightOf(kind), aura: [] }; this.puppetLight = MOTES[kind] || [];
    const g = book.moves.guard.f[0]; this.art = { sw: g[2], sh: book.fig }; this.rig = { hip: 0.5, neck: 0.18 };
    for (const k of Object.keys(SPRING)) this[k] = new Spring(SPRING[k]);
    this.flash = 0; this.alpha = 1; this.fade = null; this.ghost = 0; this.motes = 0; this.clock = Math.random() * 900; this.limp = false;
    this.now = { m: "guard", t0: 0 }; this.from = null; this.meltT = 0; this.chase = null;
  }
  springs() { return [this.x, this.lift, this.lean, this.head, this.crouch, this.rot]; }
  move(name) { return this.book.moves[name]; }
  /* the picture of the moment: { m, i (number), mix (how far towards the next, a loop only) } */
  at() {
    const M = this.move(this.now.m), t = this.clock - this.now.t0;
    if (M.loop) { const p = (t / M.ms) * M.n % M.n, i = Math.floor(p); return { m: this.now.m, i, next: (i + 1) % M.n, mix: p - i }; }
    return { m: this.now.m, i: Math.max(0, Math.min(M.n - 1, Math.floor(t / M.ms * M.n))), next: 0, mix: 0 };
  }
  play(name) {
    if (!this.move(name)) return;
    this.from = this.at(); this.meltT = this.clock; this.now = { m: name, t0: this.clock };
  }
  /* what fightrig.js asks for: a blow, a reaction, a guard, a fall … (a wind-up is part of every blow as it was filmed) */
  act(name, ms, style) {
    if (name === "windup") return;
    const m = name === "hit" ? REACTS[style] || LOOK.hit : name;
    if (name !== "down" && name !== "guard" && this.limp) return;                 // down is down until the next exchange
    this.limp = name === "down"; this.play(m);
  }
  setPose(name, snap = false) { if (name !== "guard") return; this.limp = false; if (this.now.m !== "guard" || snap) { this.now = { m: "guard", t0: this.clock }; this.from = null; } }
  rest() { this.chase = null; for (const s of [this.x, this.lift, this.lean, this.crouch, this.rot]) s.t = 0; }        // the filmed move comes back to the guard by itself
  step(dt) {
    [this.x.k, this.x.d] = this.chase ? LUNGE : SPRING.x; if (this.chase) this.x.t = this.chase();
    this.clock += dt * 1000; for (const s of this.springs()) s.step(dt);
    const M = this.move(this.now.m); if (!M.loop && !this.limp && this.clock - this.now.t0 >= M.ms) { this.now = { m: "guard", t0: this.clock }; this.from = null; }
    if (this.lift.v < 0 && this.lift.t <= 0) { this.lift.v = 0; if (this.lift.vel < 0) this.lift.vel = 0; }
    this.ghost = Math.max(0, this.ghost - dt);
    if (this.fade) { this.fade.t += dt * 1000; const f = Math.min(1, this.fade.t / this.fade.ms); this.alpha = this.fade.from + (this.fade.to - this.fade.from) * f; if (f >= 1) this.fade = null; }
  }
  fadeTo(to, ms) { this.fade = { from: this.alpha, to, ms: Math.max(1, ms), t: 0 }; }
  /* where a point is now, on the canvas: a hand or the chest (bone), or shares of a standing body */
  pointAt(px, py, home, gy, H, bone) {
    const s = H / this.book.fig, a = this.at(), P = this.move(a.m).p[a.i];
    const [x, y] = bone && P && P[bone] ? P[bone] : [(px - 0.5) * this.art.sw, (py - 1) * this.book.fig];
    return [home + this.x.v * this.dir + x * s * this.dir, gy - this.lift.v + y * s];
  }
  /* one picture, laid round the feet at (0, 0), in canvas units: s = canvas px per picture point */
  stamp(g, ref, i, s) {
    const M = this.move(ref.m); let img = sheetOf(this.kind, ref.m), f = M.f[i];
    if (!img) { img = sheetOf(this.kind, "guard"); f = this.move("guard").f[0]; if (!img) return; }   // not read yet: the guard
    g.drawImage(img, f[0], f[1], f[2], f[3], f[4] * s, f[5] * s, f[2] * s, f[3] * s);
  }
  draw(g, home, gy, H, dpr) {
    if (this.alpha <= 0.01 || !(H > 0)) return;
    const s = H / this.book.fig, cur = this.at(), melt = this.from ? Math.min(1, (this.clock - this.meltT) / MELT_MS) : 1, pure = melt >= 1 && cur.mix < 0.02;
    const turn = (this.rot.v * ROT_SHARE + this.lean.v * LEAN_TURN) * DEG, press = 1 - Math.max(0, Math.min(1, this.crouch.v)) * CROUCH_SQUASH;
    const up = Math.min(this.lift.v, gy + this.move(cur.m).f[cur.i][5] * s);        // a leap stays under the stage's top edge (the robot's flying kick rises 1.23 of his height)
    g.save(); g.translate(home + this.x.v * this.dir, gy - up); g.scale(this.dir, press); if (turn) g.rotate(turn);
    if (pure && this.flash <= 0.02) {                                               // most frames: one picture, straight onto the stage
      if (this.ghost > 0) { g.globalAlpha = this.alpha * 0.28 * Math.min(1, this.ghost * 6); g.translate(-this.x.vel * 0.06, 0); this.stamp(g, cur, cur.i, s); g.translate(this.x.vel * 0.06, 0); }
      g.globalAlpha = this.alpha; this.stamp(g, cur, cur.i, s); g.restore(); return;
    }
    const [bw, bh] = this.book.box, lw = Math.ceil(bw * s * dpr), lh = Math.ceil(bh * s * dpr); if (!layerFits(lw, lh)) { g.restore(); return; }
    if (!this.layer || this.layer.width !== lw || this.layer.height !== lh) { this.layer = document.createElement("canvas"); this.layer.width = lw; this.layer.height = lh; this.lg = this.layer.getContext("2d"); }
    if (!this.layer.width || !this.layer.height) { this.layer = null; g.restore(); return; }
    const L = this.lg, k = s * dpr, ox = bw / 2, oy = bh - this.book.foot;            // the feet's place in the layer, picture points
    L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = "source-over"; L.globalAlpha = 1; L.clearRect(0, 0, lw, lh);
    L.setTransform(1, 0, 0, 1, ox * k, oy * k); L.globalCompositeOperation = "lighter";   // shares that add up to one: a clean melt, nothing shines through
    if (melt < 1) { L.globalAlpha = 1 - melt; this.stamp(L, this.from, this.from.i, k); }
    L.globalAlpha = melt * (1 - cur.mix); this.stamp(L, cur, cur.i, k);
    if (cur.mix) { L.globalAlpha = melt * cur.mix; this.stamp(L, cur, cur.next, k); }
    L.setTransform(1, 0, 0, 1, 0, 0); L.globalAlpha = 1;
    if (this.flash > 0.02) { L.globalCompositeOperation = "source-atop"; L.fillStyle = `rgba(255,255,255,${this.flash.toFixed(3)})`; L.fillRect(0, 0, lw, lh); }
    g.globalAlpha = this.alpha; g.drawImage(this.layer, -ox * s, -oy * s, bw * s, bh * s); g.restore();
  }
}

/* ---------- who throws what: made once for an exchange, so the sheets are there before it starts ---------- */
const pick = (a) => a[Math.floor(Math.random() * a.length)];
/* the blows of a combination of n, the last one a finisher when it is check or the end */
export function blows(n, finish) {
  const row = n <= 1 ? [pick(["jab", "cross", "kick"])] : n === 2 ? ["jab", pick(["cross", "kick"])] : n === 3 ? ["jab", "cross", "kick"] : ["jab", "cross", "kick", "special"];
  if (finish) row[row.length - 1] = pick(["upper", "special"]);
  return row;
}
export function plan(r) {
  const p = { event: r.event, me: [], them: [] };                                    // me: the one whose move it is
  if (r.event === "combo") p.me = blows(r.hits, r.check);
  else if (r.event === "trade") { p.them = blows(r.hits, false); p.me = blows(r.hits, false); }
  else if (r.event === "counter") { p.them = ["cross"]; p.me = blows(r.hits, true); }
  else if (r.event === "check") p.me = ["fly"];
  else if (r.event === "block" || r.event === "dodge") p.them = [pick(["cross", "kick"])];
  else if (r.event === "ko") p.me = blows(Math.max(2, r.hits), true);
  return p;
}
/* every move the two need for it */
export function needs(p) {
  const back = (row) => row.map((b) => REACTS[b]), me = ["guard", ...p.me], them = ["guard", ...p.them, ...back(p.me)];
  if (p.event === "trade") me.push(...back(p.them));
  if (p.event === "counter" || p.event === "dodge") me.push("dodge");
  if (p.event === "block" || p.event === "guard") me.push("block");
  if (p.event === "power") me.push("power");
  if (p.event === "ko") { me.push("power"); them.push("down"); }
  if (p.event === "draw") { me.push("bow"); them.push("bow"); }
  return { me: [...new Set(me)], them: [...new Set(them)] };
}

/* ---------- the exchanges, played with real moves. Each returns its length, ms (game time). ---------- */
const gapOf = (st) => st.geo.right - st.geo.left;
/* step in so far that this blow's fist or foot reaches him, and stay with him while he moves, until it lands (or until told to go back) */
function closeIn(st, A, V, style) {
  const s = st.geo.figH / A.book.fig, M = A.move(style);
  A.chase = () => Math.max(0, gapOf(st) - V.x.v - M.reach[0] * s - BODY_DEPTH * st.geo.figH); A.x.t = A.chase();
}
function land(st, A, V, style, count, piece, power = POWER[style]) {
  const M = A.move(style), s = st.geo.figH / A.book.fig;
  const at = [st.home(A) + (A.x.v + M.reach[0] * s) * A.dir, st.geo.ground - A.lift.v + M.reach[1] * s];
  A.chase = null; st.hit(A, V, power, style, count, piece, at); V.flash = Math.min(V.flash, FLASH);
}
/* knocked out: down, and drawn in from the edge far enough that all of him lies on the stage */
function fall(st, V) {
  const s = st.geo.figH / V.book.fig, behind = -Math.min(...V.move("down").f.map((q) => q[4])) * s, room = V.side === "left" ? st.geo.left : st.w - st.geo.right;
  V.act("down"); V.x.t = Math.max(0, behind + EDGE_PX - room); V.rot.snap(0);
}
/* a row of blows from t0; → when the last has come back to the guard */
function row(st, A, V, styles, { piece = null, ko = false } = {}, t0 = 0) {
  let t = t0 + CLOSE_MS;
  st.at(t0, () => { closeIn(st, A, V, styles[0]); A.ghost = 0.2; });
  styles.forEach((style, i) => {
    const M = A.move(style), last = i === styles.length - 1;
    const begin = Math.max(t0, t - (i ? 0 : M.hit * 0.45));                          // the first blow is on its way while he still steps in
    st.at(begin, () => { closeIn(st, A, V, style); A.act(style); });
    st.at(begin + M.hit, () => { land(st, A, V, style, i + 1, i === 0 ? piece : null); if (last && ko) fall(st, V); });
    t = begin + M.hit + (last ? M.ms - M.hit : CHAIN_MS);
  });
  if (ko) { st.at(t + WIN_MS, () => { A.rest(); A.act("power"); }); return t + WIN_MS + A.move("power").ms; }
  st.at(t, () => { A.rest(); V.rest(); });
  return t + AFTER_MS;
}
export function playOut(st, r, p, me, them) {
  const H = st.geo.figH, piece = r.taken ? { type: r.taken, colour: r.by === "w" ? "b" : "w" } : null;
  /* he strikes, the other is gone or braced: when the blow would land */
  const swing = (t, style) => { const M = them.move(style); st.at(t, () => { closeIn(st, them, me, style); them.act(style); }); st.at(t + M.hit * 0.6, () => { them.chase = null; }); return t + M.hit; };
  switch (r.event) {
    case "combo": return row(st, me, them, p.me, { piece });
    case "trade": {                                                                  // his piece went first, on the same square
      const t = row(st, them, me, p.them, { piece: { type: r.taken, colour: r.by } });
      return row(st, me, them, p.me, { piece }, t - AFTER_MS * 0.4);
    }
    case "counter": {                                                                // he swings, he is read, the answer is harder
      const hit = swing(CLOSE_MS * 0.6, p.them[0]);
      st.at(Math.max(0, hit - 190), () => { me.act("dodge"); me.x.t = -0.12 * H; }); st.at(hit, () => st.whoosh(them));
      st.at(hit + 170, () => { them.rest(); me.rest(); });
      return row(st, me, them, p.me, { piece }, hit + 230);
    }
    case "check": return row(st, me, them, ["fly"], {});                              // a flying kick: the one in check reels
    case "block": {                                                                  // his blow meets a braced guard
      const hit = swing(CLOSE_MS * 0.6, p.them[0]), B = me.move("block");
      st.at(Math.max(0, hit - B.ms * 0.4), () => me.act("block"));
      st.at(hit, () => { st.shield(me, me.light.spark); me.x.kick(-90 * H / 136); st.freeze = BRACE_MS; st.shake = 2 * H / 136; });
      st.at(hit + B.ms * 0.6, () => { them.rest(); me.rest(); }); return hit + B.ms * 0.6 + AFTER_MS;
    }
    case "dodge": {                                                                  // he lunges; the other is already gone
      const hit = swing(CLOSE_MS * 0.6, p.them[0]), D = me.move("dodge");
      st.at(Math.max(0, hit - D.ms * 0.35), () => { me.act("dodge"); me.x.t = -0.2 * H; me.ghost = 0.25; }); st.at(hit, () => st.whoosh(them));
      st.at(hit + D.ms * 0.65, () => { them.rest(); me.rest(); }); return hit + D.ms * 0.65 + AFTER_MS;
    }
    case "power": { const M = me.move("power"); st.at(0, () => me.act("power")); st.at(M.ms * 0.45, () => { st.rise(me); me.flash = 0.6; }); return M.ms + AFTER_MS; }
    case "guard": { const M = me.move("block"); st.at(0, () => me.act("block")); st.at(M.ms * 0.35, () => st.shield(me, me.light.spark)); return M.ms + AFTER_MS; }
    case "ko": return row(st, me, them, p.me, { piece, ko: true });
    case "draw": { for (const f of [me, them]) st.at(0, () => f.act("bow")); return me.move("bow").ms + AFTER_MS; }
  }
  return 0;
}
