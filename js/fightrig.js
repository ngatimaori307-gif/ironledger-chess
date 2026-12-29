/* v8.56 — the fighters come alive (his words 29 Nov 16:36: "make it look more captivating and visually striking like they are really
   avatars for the iron ledger chess app and not just pasted in … they dont move realistically, also when a piece is taken they just pop
   in real quick no move or combo it says combo and they disappear, id like them to feel real and animated").

   A small 2D puppet for each of his pictures, drawn on one canvas:
   - The body bends: the picture is drawn in thin horizontal slices, each shifted and stretched a little, so above the hip the body leans,
     twists and breathes while the feet stay planted; above the neck the head lags behind and catches up (follow-through).
   - Every part moves on a spring (stiffness, damping), so a blow lands, overshoots and settles instead of sliding to a stop.
   - A hit has weight: a short freeze (hit-stop), a white flash on the one hit, sparks in the striker's colour, a ring, a small shake,
     the one hit knocked back and bent over; the piece taken flies out of him.
   - Each fighter's own light lives: the brawler's chi flame, the ronin's swirl, the android's orb (fightart.js LIGHT), as glowing motes.
   His Adreno 610: one 2D canvas, pictures copied once per session (turned for their side), each fighter drawn into its own layer, sprites for every glow (no blur,
   no filter); it draws only while something is playing, and Home's duel only while it is on the screen. */
import { warm, turnFor, rigOf, lightOf, layerFits } from "./fightart.js";

export const RIG_SLICES = 40;                 // horizontal slices a picture is drawn in (more: smoother bends, more drawing)
const DPR_MAX = 2;                            // the canvas's resolution: at most twice the CSS pixels
const STEP_MAX_S = 1 / 30;                    // a long frame is cut to this (a pause doesn't fling the springs)
const SUBSTEPS = 2;                           // spring steps per frame
const SPRING = {                              // stiffness, damping (per second): lower damping, more overshoot
  x: [150, 17], lift: [210, 20], lean: [300, 19], head: [120, 8], crouch: [260, 20], rot: [200, 17] };
const BREATH = 0.012, BREATH_HZ = 0.9;        // the chest rises and falls (share of the torso), times a second
const SWAY = 0.012;                           // the idle sway of the shoulders (share of height)
const HIP_FOLLOW = 0.22;                      // how much of a lean the hips follow (the rest bends above them)
const LEG_SPREAD = 0.22;                      // legs widen this much (share) at a full crouch
const FLASH_PEAK = 0.8;                       // the hit flash: how white the one hit turns
const FLASH_DECAY = 6;                        // and how fast it fades (per second, real time)
const LAYER_PAD_X = 0.4, LAYER_PAD_Y = 1.35;  // a fighter's own layer: room for a lean each side (share of height), and its height
const SHAKE_DECAY = 9;                        // the shake dies in about 1/9 s
const SHAKE_PX = 4;                           // the shake for a blow of power 1
const KNOCK = 200;                            // the knock-back of a blow of power 1, px/s
const HITSTOP_MS = 70;                        // the freeze when a blow lands (power 1)
const PARTS_MAX = 220;                        // motes, sparks and rings alive at once
const WALL_SHARE = 0.42;                      // how much of a fighter's width may not pass the canvas's edge
const ENTER_PX = 130;                         // they come in from this far off their own side
const SHADOW_ALPHA = 0.42;                    // their contact shadows
const GLYPH = { p: "♟", n: "♞", b: "♝", r: "♜", q: "♛", k: "♚" };
export const TIMING = {                       // the beats of an exchange, ms (game time: the freezes stop it)
  enter: 420, windup: 150, dash: 170, contact: 60, gap: 200, bigGap: 320, recover: 460, exit: 320, block: 520, dodge: 560, leap: 300 };

class Spring {
  constructor([k, d]) { this.v = 0; this.t = 0; this.vel = 0; this.k = k; this.d = d; }
  step(dt) { this.vel += (this.k * (this.t - this.v) - this.d * this.vel) * dt; this.v += this.vel * dt; }
  kick(j) { this.vel += j; }
  snap(v) { this.v = this.t = v; this.vel = 0; }
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- the pictures, copied once (turned for the side) ---------- */
const prepared = new Map();
function canvasOf(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
function prep(kind, flip) {
  const key = kind + (flip ? "|t" : "");
  if (!prepared.has(key)) prepared.set(key, warm([kind]).then(([img]) => {
    if (!img) { prepared.delete(key); return null; }
    const w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) { prepared.delete(key); return null; }      // v8.61: a picture the phone dropped (0 px): not this time
    const src = canvasOf(w, h), g = src.getContext("2d");
    if (flip) { g.translate(w, 0); g.scale(-1, 1); }
    g.drawImage(img, 0, 0);
    return { src, sw: w, sh: h };
  }));
  return prepared.get(key);
}
const sprites = new Map();                    // a soft round glow of one colour (drawn once, then stamped)
function glowSprite(rgb) {
  const key = rgb.join(",");
  if (!sprites.has(key)) {
    const c = canvasOf(32, 32), g = c.getContext("2d"), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.25, `rgba(${key},0.9)`); r.addColorStop(1, `rgba(${key},0)`);
    g.fillStyle = r; g.fillRect(0, 0, 32, 32); sprites.set(key, c);
  }
  return sprites.get(key);
}
let shadowSprite = null;
function shadowOf() {
  if (!shadowSprite) {
    const c = canvasOf(64, 16), g = c.getContext("2d"), r = g.createRadialGradient(32, 8, 0, 32, 8, 32);
    r.addColorStop(0, "rgba(0,0,0,1)"); r.addColorStop(1, "rgba(0,0,0,0)");
    g.setTransform(1, 0, 0, 0.25, 0, 6); g.fillStyle = r; g.fillRect(0, -24, 64, 64); shadowSprite = c;
  }
  return shadowSprite;
}
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/* ---------- one fighter ---------- */
class Fighter {
  constructor(kind, side, art) {
    this.kind = kind; this.side = side; this.dir = side === "left" ? 1 : -1; this.art = art; this.flip = turnFor(kind, side);
    this.rig = rigOf(kind); this.light = lightOf(kind);
    for (const k of Object.keys(SPRING)) this[k] = new Spring(SPRING[k]);
    this.flash = 0; this.alpha = 1; this.fade = null; this.phase = rnd(0, 6.28); this.motes = 0; this.ghost = 0;
  }
  springs() { return [this.x, this.lift, this.lean, this.head, this.crouch, this.rot]; }
  step(dt) {
    this.head.t = this.lean.v;                                       // the head follows the body, late
    for (const s of this.springs()) s.step(dt);
    if (this.lift.v < 0 && this.lift.t <= 0) { this.lift.v = 0; if (this.lift.vel < 0) this.lift.vel = 0; }   // never through the floor
    this.phase += dt * BREATH_HZ * Math.PI * 2;
    this.ghost = Math.max(0, this.ghost - dt);
    if (this.fade) { this.fade.t += dt * 1000; const f = Math.min(1, this.fade.t / this.fade.ms); this.alpha = this.fade.from + (this.fade.to - this.fade.from) * f; if (f >= 1) this.fade = null; }
  }
  fadeTo(to, ms) { this.fade = { from: this.alpha, to, ms: Math.max(1, ms), t: 0 }; }
  rest() { for (const s of [this.x, this.lift, this.lean, this.crouch, this.rot]) s.t = 0; }
  /* the shape of the bend: Y(r) and X(r) for a row r of the picture (0 top, 1 feet), relative to the feet */
  shape(H) {
    const { hip, neck } = this.rig, br = Math.sin(this.phase) * BREATH, cr = Math.max(-0.2, Math.min(0.35, this.crouch.v));
    const legH = H * (1 - hip) * (1 - cr), torH = H * hip * (1 - cr * 0.35 + br);
    const lean = this.lean.v + Math.sin(this.phase * 0.5 + 1) * SWAY, lag = this.head.v - this.lean.v, neckT = (hip - neck) / hip;
    const Y = (r) => (r >= hip ? -(1 - r) / (1 - hip) * legH : -legH - (hip - r) / hip * torH);
    const X = (r) => {
      if (r >= hip) return lean * HIP_FOLLOW * H * Math.pow(1 - (r - hip) / (1 - hip), 1.3);
      const t = (hip - r) / hip;
      return lean * H * (HIP_FOLLOW + Math.pow(t, 1.5) * (1 - HIP_FOLLOW)) + lag * H * smooth(neckT, 1, t);
    };
    const S = (r) => (r >= hip ? 1 + Math.max(0, cr) * LEG_SPREAD : 1 - br * 0.6);
    return { X, Y, S, W: H * this.art.sw / this.art.sh };
  }
  /* where a point of the picture (shares of its width from its left as drawn, of its height) is now, on the canvas */
  pointAt(px, py, home, gy, H) {
    const { X, Y, W } = this.shape(H), sx = this.flip ? 1 - px : px;
    return [home + this.x.v * this.dir + (sx - 0.5) * W + X(py) * this.dir, gy - this.lift.v + Y(py)];
  }
  /* drawn in two steps: the slices into the fighter's own layer at the screen's resolution (edges snapped, so no seams and no
     doubled glow where slices meet; the flash whitens the layer), then the layer onto the stage, turned and faded as a whole */
  draw(g, home, gy, H, dpr) {
    if (this.alpha <= 0.01 || !(H > 0)) return;            // v8.59: no size yet (the stage not laid out, or left): nothing to draw
    const { X, Y, S, W } = this.shape(H), { src, sw, sh } = this.art, N = RIG_SLICES;
    const lw = Math.ceil((W * (1 + LEG_SPREAD) + 2 * H * LAYER_PAD_X) * dpr), lh = Math.ceil(H * LAYER_PAD_Y * dpr);
    if (!layerFits(lw, lh)) return;                          // v8.61: his 30 Nov 17:47 page error at the put below (a layer of 0 px)
    if (!this.layer || this.layer.width !== lw || this.layer.height !== lh) { this.layer = canvasOf(lw, lh); this.lg = this.layer.getContext("2d"); }
    if (!this.layer.width || !this.layer.height) { this.layer = null; return; }   // the browser didn't give it its size: this frame skipped
    const L = this.lg, cx = lw / 2, base = lh - 2;
    L.globalCompositeOperation = "source-over"; L.clearRect(0, 0, lw, lh);
    let ya = Math.round(base + Y(0) * dpr);
    for (let i = 0; i < N; i++) {
      const r0 = i / N, r1 = (i + 1) / N, rm = (r0 + r1) / 2, yb = Math.round(base + Y(r1) * dpr), ww = W * S(rm) * dpr;
      if (yb > ya) L.drawImage(src, 0, r0 * sh, sw, sh / N, cx - ww / 2 + X(rm) * this.dir * dpr, ya, ww, yb - ya);
      ya = yb;
    }
    if (this.flash > 0.02) { L.globalCompositeOperation = "source-atop"; L.fillStyle = `rgba(255,255,255,${this.flash.toFixed(3)})`; L.fillRect(0, 0, lw, lh); }
    g.save(); g.translate(home + this.x.v * this.dir, gy - this.lift.v);
    if (this.rot.v) g.rotate(this.rot.v * this.dir * Math.PI / 180);
    const put = (dx) => g.drawImage(this.layer, -cx / dpr + dx, -base / dpr, lw / dpr, lh / dpr);
    if (this.ghost > 0) { g.globalAlpha = this.alpha * 0.28 * Math.min(1, this.ghost * 6); put(-this.x.vel * this.dir * 0.06); }   // an after-image on a dash
    g.globalAlpha = this.alpha; put(0);
    g.restore();
  }
}

/* ---------- the stage: two fighters, their light, the blows ---------- */
export class Stage {
  /* canvas: the element drawn on. place(w, h) → { left, right, ground, figH } in CSS px: where they stand. opts.fps: frames a second
     (Home's duel idles at 30). opts.onHit(count, by): a blow landed (the words count the combo). */
  constructor(canvas, place, opts = {}) {
    this.cv = canvas; this.g = canvas.getContext("2d"); this.place = place; this.opts = opts;
    this.parts = []; this.cues = []; this.clock = 0; this.freeze = 0; this.shake = 0; this.speed = 1;
    this.raf = 0; this.running = false; this.last = 0; this.ends = []; this.L = this.R = null; this.frames = 0;
  }
  async cast(leftKind, rightKind) {
    this.parts = []; this.cues = []; this.ends = []; this.freeze = 0; this.shake = 0;
    if (this.L && this.R && this.L.kind === leftKind && this.R.kind === rightKind) {   // v8.57: the same two again: their layers are used again
      for (const f of [this.L, this.R]) { for (const s of f.springs()) s.snap(0); f.flash = 0; f.alpha = 0; f.fade = null; f.ghost = 0; if (f.setPose) { f.limp = false; f.act("guard"); f.setPose("guard", true); } }
      return true;
    }
    /* v9.72: his own 3D characters with real moves (fightmoves.js); the single picture of each where theirs can't be read, for both alike */
    let P = null; try { P = await import("./fightmoves.js"); } catch { /* the pictures, as v8.56 */ }
    const books = P ? await Promise.all([P.loadMoves(leftKind), P.loadMoves(rightKind)]) : [], filmed = books.length === 2 && books.every(Boolean);
    this.moves = filmed ? P : null; this.next = null; if (filmed) await P.onStage([leftKind, rightKind]);
    const one = async (kind, side, book) => {
      if (filmed) return new P.Actor(kind, side, book);
      const art = await prep(kind, turnFor(kind, side)); return art ? new Fighter(kind, side, art) : null;
    };
    const [L, R] = await Promise.all([one(leftKind, "left", books[0]), one(rightKind, "right", books[1])]);
    if (!L || !R) return false;
    this.L = L; this.R = R;
    return true;
  }
  /* v9.72: what the two will do in this exchange is settled first and its pictures read, so it starts whole */
  async ready(r, mine) {
    if (!this.moves || !this.L || !this.R) return;
    const p = this.moves.plan(r), n = this.moves.needs(p), me = mine ? this.L : this.R, them = mine ? this.R : this.L; this.next = { r, p };
    if (me.kind === them.kind) await this.moves.want(me.kind, [...new Set([...n.me, ...n.them])]);
    else await Promise.all([this.moves.want(me.kind, n.me), this.moves.want(them.kind, n.them)]);
  }
  info() { return { filmed: !!this.moves, moves: [this.L && this.L.now && this.L.now.m, this.R && this.R.now && this.R.now.m], kinds: [this.L && this.L.kind, this.R && this.R.kind], alpha: [this.L ? +this.L.alpha.toFixed(2) : 0, this.R ? +this.R.alpha.toFixed(2) : 0],
    figH: Math.round(this.geo ? this.geo.figH : 0), running: this.running, frames: this.frames }; }
  fit() {
    const w = this.cv.clientWidth, h = this.cv.clientHeight, dpr = Math.min(DPR_MAX, window.devicePixelRatio || 1);
    if (this.cv.width !== Math.round(w * dpr) || this.cv.height !== Math.round(h * dpr)) { this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr); }
    this.dpr = dpr; this.geo = this.place(w, h); this.w = w; this.h = h;
  }
  /* the timeline: fn runs when the stage's clock (which the freezes stop) reaches ms from now */
  at(ms, fn) { this.cues.push({ t: this.clock + ms, fn }); }
  after(ms) { return new Promise((ok) => this.ends.push({ t: this.clock + ms, ok })); }
  start() { if (this.running) return; this.running = true; this.last = 0; this.raf = requestAnimationFrame((t) => this.frame(t)); }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }
  frame(now) {
    if (!this.running) return;
    this.raf = requestAnimationFrame((t) => this.frame(t));
    const fps = this.opts.fps || 60;
    if (this.last && now - this.last < 1000 / fps - 4) return;
    const real = this.last ? Math.min(STEP_MAX_S, (now - this.last) / 1000) : 1 / fps; this.last = now;
    if (this.cv.clientWidth !== this.w || this.cv.clientHeight !== this.h) this.fit();   // the window changed shape
    this.tick(real); this.draw(); this.frames++;
  }
  tick(real) {
    let dt = real * this.speed;
    if (this.freeze > 0) { this.freeze -= real * 1000; dt = 0; }          // a hit-stop: the world holds, the shake goes on
    this.clock += dt * 1000;
    for (const c of this.cues.filter((c) => c.t <= this.clock)) { this.cues.splice(this.cues.indexOf(c), 1); c.fn(); }
    for (const e of this.ends.filter((e) => e.t <= this.clock)) { this.ends.splice(this.ends.indexOf(e), 1); e.ok(); }
    if (dt > 0) for (const f of [this.L, this.R]) if (f) for (let i = 0; i < SUBSTEPS; i++) f.step(dt / SUBSTEPS);
    for (const f of [this.L, this.R]) {                                // the canvas's edges are walls: a knock-back stops at them
      if (!f || !this.geo || f.fade || f.alpha < 0.99) continue;             // not while they come in or go
      const half = this.geo.figH * f.art.sw / f.art.sh * WALL_SHARE, home = this.home(f), at = home + f.x.v * f.dir;
      const lo = half, hi = this.w - half;
      if (at < lo || at > hi) { f.x.v = ((at < lo ? lo : hi) - home) * f.dir; if (f.x.vel < 0) f.x.vel = 0; }
    }
    this.shake = Math.max(0, this.shake - real * SHAKE_DECAY * Math.max(1, this.shake));
    for (const f of [this.L, this.R]) if (f) f.flash = Math.max(0, f.flash - real * FLASH_DECAY);   // the flash fades in real time, through the freeze
    if (dt > 0) this.motes(dt);
    for (const p of this.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.grav || 0) * dt; p.vx *= p.drag || 1; if (p.vr) p.r += p.vr * dt; }
    this.parts = this.parts.filter((p) => p.life > 0);
  }
  home(f) { return f.side === "left" ? this.geo.left : this.geo.right; }
  motes(dt) {                                                           // each fighter's own light, rising
    for (const f of [this.L, this.R]) {
      if (!f || f.alpha < 0.3) continue;
      for (const a of f.puppetLight || []) {                           // v8.58: a puppet's light comes off its hands
        f.motes += dt * a.rate / (f.puppetLight.length || 1);
        if (f.motes < 1 || this.parts.length >= PARTS_MAX) continue;
        f.motes -= 1; const s = this.geo.figH / 136, [x, y] = f.pointAt(0, 0, this.home(f), this.geo.ground, this.geo.figH, a.bone, a.at || 1), life = rnd(0.45, 0.9);
        this.parts.push({ kind: "mote", x: x + rnd(-a.spread, a.spread) * s, y: y + rnd(-a.spread, a.spread) * s, vx: rnd(-6, 6) * s, vy: -a.up * s * rnd(0.6, 1.3), life, max: life, size: a.size * s * rnd(0.7, 1.3), rgb: a.rgb, owner: f });
      }
      for (const a of f.light.aura) {
        f.motes += dt * a.rate;
        while (f.motes >= 1 && this.parts.length < PARTS_MAX) {
          f.motes -= 1;
          const [x, y] = f.pointAt(a.at[0] + rnd(-a.spread[0], a.spread[0]), a.at[1] + rnd(-a.spread[1], a.spread[1]), this.home(f), this.geo.ground, this.geo.figH);
          const s = this.geo.figH / 136, life = rnd(0.45, 0.9);
          this.parts.push({ kind: "mote", x, y, vx: rnd(-6, 6) * s, vy: -a.up * s * rnd(0.6, 1.3), life, max: life, size: a.size * s * rnd(0.7, 1.3), rgb: a.rgb, owner: f });
        }
        if (f.motes >= 1) f.motes = 0;
      }
    }
  }
  draw() {
    const g = this.g, { left, right, ground, figH } = this.geo;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, this.w, this.h);
    if (this.shake > 0.05) g.translate(rnd(-1, 1) * this.shake, rnd(-1, 1) * this.shake * 0.6);
    const sh = shadowOf();
    for (const f of [this.L, this.R]) {                                // contact shadows: smaller and fainter in the air
      if (!f || f.alpha <= 0.01) continue;
      const W = figH * f.art.sw / f.art.sh * 0.7, up = Math.min(1, f.lift.v / (figH * 0.5));
      g.globalAlpha = SHADOW_ALPHA * f.alpha * (1 - up * 0.6);
      g.drawImage(sh, (f === this.L ? left : right) + f.x.v * f.dir - W * (1 - up * 0.4) / 2, ground - 7, W * (1 - up * 0.4), 14);
    }
    g.globalAlpha = 1;
    for (const f of [this.L, this.R]) if (f) f.draw(g, f === this.L ? left : right, ground, figH, this.dpr);
    g.globalCompositeOperation = "lighter";
    for (const p of this.parts) {
      const k = p.life / p.max;
      if (p.kind === "mote") { g.globalAlpha = Math.min(1, k * 1.6) * 0.85 * (p.owner ? p.owner.alpha : 1); const s = p.size * (0.6 + k * 0.6); g.drawImage(glowSprite(p.rgb), p.x - s, p.y - s, s * 2, s * 2); }
      else if (p.kind === "spark") { g.globalAlpha = Math.min(1, k * 1.5); g.strokeStyle = p.col; g.lineWidth = p.w * k + 0.5; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); g.stroke(); }
      else if (p.kind === "ring") { g.globalAlpha = k * 0.9; g.strokeStyle = p.col; g.lineWidth = 3 * k + 0.5; g.beginPath(); g.arc(p.x, p.y, p.r0 + (1 - k) * p.grow, 0, Math.PI * 2); g.stroke(); }
      else if (p.kind === "burst") { g.globalAlpha = k; const s = p.size * (1.4 - k * 0.4); g.drawImage(glowSprite(p.rgb), p.x - s, p.y - s, s * 2, s * 2); }
    }
    g.globalCompositeOperation = "source-over";
    for (const p of this.parts) {
      if (p.kind !== "glyph") continue;
      const k = p.life / p.max; g.globalAlpha = Math.min(1, k * 2);
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.font = `${Math.round(p.size)}px "Noto Sans Symbols 2", "Segoe UI Symbol", serif`;
      g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 3; g.strokeStyle = p.edge; g.strokeText(p.ch, 0, 0); g.fillStyle = p.col; g.fillText(p.ch, 0, 0); g.restore();
    }
    g.globalAlpha = 1;
  }

  /* ---------- moves (each sets where the springs go, or kicks them) ---------- */
  windup(f) { f.lean.t = -0.07; f.crouch.t = 0.07; if (f.act) f.act("windup", TIMING.windup + 40); }
  dash(f, share) { f.x.t = (this.geo.right - this.geo.left) * share; f.lean.t = 0.1; f.crouch.t = 0.02; f.ghost = 0.18; f.lean.kick(1.2); }
  strike(f, style) {
    const s = this.geo.figH / 136;
    if (f.act) f.act(style, style === "kick" || style === "upper" ? 260 : 190);   // v8.58: the limb that throws it
    if (style === "jab") { f.lean.kick(3.0); f.x.kick(120 * s); }
    else if (style === "cross") { f.lean.kick(3.6); f.rot.kick(55); f.x.kick(150 * s); }
    else if (style === "kick") { f.lean.kick(-1.6); f.lift.kick(150 * s); f.x.kick(110 * s); f.rot.kick(-30); }
    else if (style === "upper") { f.crouch.kick(-0.9); f.lift.kick(200 * s); f.lean.kick(2.8); f.rot.kick(60); f.x.kick(90 * s); }
  }
  contactPoint(a, v) {                                                   // where the blow lands: the front of the one hit, chest high
    const H = this.geo.figH, W = H * v.art.sw / v.art.sh, chest = (v.rig.hip + v.rig.neck) / 2;
    return [this.home(v) + v.x.v * v.dir + v.dir * W * 0.22, this.geo.ground - v.lift.v - H * (1 - chest) * 0.95];
  }
  hit(a, v, power, style, count, piece, at) {
    const [x, y] = at || this.contactPoint(a, v), s = this.geo.figH / 136, col = a.light.spark, rgb = hexRgb(col);
    v.x.kick(-KNOCK * power * s); v.lean.kick(-1.7 * power); v.head.kick(-2.0 * power); if (v.act) v.act("hit", 160 + 60 * power, style); v.crouch.kick(0.5 * power); v.flash = FLASH_PEAK;
    if (!v.book && (style === "upper" || style === "kick")) { v.lift.kick(150 * power * s); v.rot.kick(-70 * power); }   // a filmed body reels by itself
    for (let i = 0, n = Math.round(9 + 6 * power); i < n; i++) {
      const ang = rnd(0, Math.PI * 2), sp = rnd(160, 420) * s * (0.7 + power * 0.3);
      this.parts.push({ kind: "spark", x, y, vx: Math.cos(ang) * sp + a.dir * 120 * s, vy: Math.sin(ang) * sp, drag: 0.9, life: rnd(0.18, 0.36), max: 0.36, col: i % 3 ? col : a.light.core, w: 2.4 * s });
    }
    this.parts.push({ kind: "burst", x, y, vx: 0, vy: 0, life: 0.16, max: 0.16, size: 26 * s * power, rgb: [255, 255, 255] });
    this.parts.push({ kind: "ring", x, y, vx: 0, vy: 0, life: 0.3, max: 0.3, r0: 6 * s, grow: 34 * s * power, col });
    for (let i = 0; i < 4; i++) this.parts.push({ kind: "mote", x, y, vx: rnd(-90, 90) * s, vy: rnd(-120, 20) * s, life: 0.4, max: 0.4, size: 7 * s, rgb });
    this.shake = Math.max(this.shake, SHAKE_PX * power * s); this.freeze = Math.max(this.freeze, HITSTOP_MS * (0.7 + 0.3 * power));
    if (piece && GLYPH[piece.type]) {                                     // the piece taken flies out of him
      this.parts.push({ kind: "glyph", ch: GLYPH[piece.type], col: piece.colour === "w" ? "#fbf3df" : "#22180f", edge: piece.colour === "w" ? "#2a1d10" : "#f3dca0",
        x, y: y - 6 * s, vx: -v.dir * rnd(70, 110) * s, vy: -rnd(260, 320) * s, grav: 620 * s, r: 0, vr: -v.dir * rnd(5, 9), life: 1.1, max: 1.1, size: 30 * s });
    }
    if (this.opts.onHit) this.opts.onHit(count, a);
  }
  shield(f, col) {
    const H = this.geo.figH, W = H * f.art.sw / f.art.sh, s = H / 136;
    const x = this.home(f) + f.x.v * f.dir + f.dir * W * 0.3, y = this.geo.ground - H * 0.55;
    this.parts.push({ kind: "ring", x, y, vx: 0, vy: 0, life: 0.38, max: 0.38, r0: 18 * s, grow: 16 * s, col });
    this.parts.push({ kind: "burst", x, y, vx: 0, vy: 0, life: 0.2, max: 0.2, size: 20 * s, rgb: hexRgb(col) });
    for (let i = 0; i < 6; i++) this.parts.push({ kind: "spark", x, y: y + rnd(-14, 14) * s, vx: -f.dir * rnd(-60, 160) * s, vy: rnd(-160, 160) * s, drag: 0.9, life: 0.22, max: 0.22, col, w: 2 * s });
  }
  rise(f) {                                                              // a power-up: light pours up out of him
    const H = this.geo.figH, s = H / 136, rgb = hexRgb(f.light.spark);
    for (let i = 0; i < 26; i++) {
      const [x, y] = f.pointAt(rnd(0.15, 0.85), rnd(0.2, 1), this.home(f), this.geo.ground, H);
      this.parts.push({ kind: "mote", x, y, vx: rnd(-10, 10) * s, vy: -rnd(60, 140) * s, life: rnd(0.6, 1.1), max: 1.1, size: rnd(5, 9) * s, rgb });
    }
    const [cx, cy] = f.pointAt(0.5, 0.55, this.home(f), this.geo.ground, H);
    this.parts.push({ kind: "ring", x: cx, y: cy, vx: 0, vy: 0, life: 0.5, max: 0.5, r0: 20 * s, grow: 50 * s, col: f.light.spark });
  }
  whoosh(f) {                                                            // a miss: streaks where the blow went through air
    const H = this.geo.figH, s = H / 136, [x, y] = f.pointAt(0.5, 0.45, this.home(f), this.geo.ground, H);
    for (let i = 0; i < 5; i++) this.parts.push({ kind: "spark", x: x + f.dir * 30 * s, y: y + rnd(-18, 18) * s, vx: f.dir * rnd(380, 520) * s, vy: 0, drag: 0.92, life: 0.2, max: 0.2, col: "#ffffff", w: 1.6 * s });
  }
  enter() {
    for (const f of [this.L, this.R]) { f.x.snap(-ENTER_PX * this.geo.figH / 136); f.alpha = 0; f.fadeTo(1, TIMING.enter * 0.45); f.rest(); f.lean.kick(1.6); f.ghost = 0.3; }
    this.at(TIMING.enter * 0.55, () => { for (const f of [this.L, this.R]) f.crouch.kick(0.9); });   // they land, and sink into it
  }
  exit() { for (const f of [this.L, this.R]) { f.x.t = -ENTER_PX * 0.6 * this.geo.figH / 136; f.lean.t = -0.05; f.fadeTo(0, TIMING.exit); } }
}

/* ---------- the exchanges: what each move of the game looks like. Each returns its length, ms (game time). ---------- */
const STYLES = ["jab", "cross", "kick"];
const DASH_SHARE = 0.5;                       // a combo's dash closes this share of the gap between them
function combo(st, A, V, { hits, finish, piece, ko }, t0 = 0) {
  const T = TIMING; let t = t0;
  st.at(t, () => st.windup(A)); t += T.windup;
  st.at(t, () => st.dash(A, DASH_SHARE)); t += T.dash;
  for (let i = 0; i < hits; i++) {
    const big = i === hits - 1 && finish, style = big ? "upper" : STYLES[i % STYLES.length];
    st.at(t, () => st.strike(A, style));
    st.at(t + T.contact, () => st.hit(A, V, big ? 1.9 : 1 + i * 0.15, style, i + 1, i === 0 ? piece : null));
    t += big ? T.bigGap : T.gap;
  }
  if (ko) { st.at(t - T.gap / 2, () => { V.x.t = -30 * st.geo.figH / 136; V.rot.t = -78; V.lean.t = -0.1; if (V.act) V.act("down"); }); st.at(t + T.recover, () => { A.rest(); }); return t + T.recover * 2; }
  st.at(t, () => { A.rest(); V.rest(); });
  return t + T.recover;
}
export function exchange(st, r, mine) {
  const me = mine ? st.L : st.R, them = mine ? st.R : st.L, T = TIMING;
  if (st.moves) return st.moves.playOut(st, r, st.next && st.next.r === r ? st.next.p : st.moves.plan(r), me, them);   // v9.72: real moves
  const piece = r.taken ? { type: r.taken, colour: r.by === "w" ? "b" : "w" } : null;
  switch (r.event) {
    case "combo": return combo(st, me, them, { hits: r.hits, finish: r.check, piece });
    case "trade": {
      const back = { type: r.taken, colour: r.by };                       // his piece went first, on the same square
      const t = combo(st, them, me, { hits: r.hits, piece: back });
      return combo(st, me, them, { hits: r.hits, piece }, t - T.recover / 2);
    }
    case "counter": {                                                     // he swings, he is read, the answer is harder
      st.at(0, () => st.windup(them)); st.at(T.windup, () => { st.dash(them, 0.38); st.strike(them, "cross"); });
      st.at(T.windup + T.contact, () => { me.lean.t = -0.2; me.x.t = -16 * st.geo.figH / 136; st.whoosh(them); if (me.act) me.act("dodge", 200); });
      st.at(T.windup + T.dash + 120, () => { them.rest(); me.rest(); });
      return combo(st, me, them, { hits: r.hits, finish: true, piece }, T.windup + T.dash + 140);
    }
    case "check": {                                                       // a flying kick: the one in check reels
      st.at(0, () => { st.windup(me); me.crouch.t = 0.12; });
      st.at(T.windup, () => { me.crouch.t = 0; me.lift.kick(380 * st.geo.figH / 136); st.dash(me, 0.4); me.lean.t = 0.16; });
      st.at(T.windup + T.leap, () => { st.strike(me, "kick"); st.hit(me, them, 1.5, "kick", 1, null); });
      st.at(T.windup + T.leap + 140, () => me.crouch.kick(1.2));
      st.at(T.windup + T.leap + 260, () => { me.rest(); them.rest(); });
      return T.windup + T.leap + 260 + T.recover;
    }
    case "block": {                                                       // his blow meets a braced guard
      st.at(0, () => st.windup(them)); st.at(T.windup, () => { st.dash(them, 0.36); me.crouch.t = 0.08; me.lean.t = -0.05; if (me.act) me.act("block", T.block); });
      st.at(T.windup + T.dash, () => st.strike(them, "cross"));
      st.at(T.windup + T.dash + T.contact, () => { st.shield(me, me.light.spark); me.x.kick(-110 * st.geo.figH / 136); them.lean.kick(-1.8); st.freeze = HITSTOP_MS * 0.7; st.shake = SHAKE_PX * 0.5; });
      st.at(T.windup + T.dash + T.block / 2, () => { them.rest(); me.rest(); });
      return T.windup + T.dash + T.block;
    }
    case "dodge": {                                                       // he lunges; the other is already gone
      st.at(0, () => st.windup(them)); st.at(T.windup, () => st.dash(them, 0.4));
      st.at(T.windup + T.dash - 40, () => { me.lean.t = -0.24; me.x.t = -24 * st.geo.figH / 136; me.lift.kick(90); me.ghost = 0.25; if (me.act) me.act("dodge", T.dodge / 2); });
      st.at(T.windup + T.dash, () => { st.strike(them, "cross"); st.whoosh(them); });
      st.at(T.windup + T.dash + T.dodge / 2, () => { them.rest(); me.rest(); });
      return T.windup + T.dash + T.dodge;
    }
    case "power": case "guard": {                                         // a promotion lights him up; castling settles him behind his guard
      st.at(0, () => { me.crouch.t = 0.12; me.lean.t = -0.04; });
      st.at(260, () => { me.crouch.t = 0; me.lift.kick(r.event === "power" ? 170 : 60); if (me.act) me.act(r.event === "power" ? "power" : "block", 320); if (r.event === "power") { st.rise(me); me.flash = 0.7; } else st.shield(me, me.light.spark); });
      st.at(560, () => me.rest());
      return 560 + T.recover;
    }
    case "ko": return combo(st, me, them, { hits: Math.max(2, r.hits), finish: true, piece, ko: true });
    case "draw": {
      for (const f of [me, them]) { st.at(0, () => { f.lean.t = 0.1; f.crouch.t = 0.05; if (f.act) f.act("bow", 650); else f.lean.t = 0.26; }); st.at(700, () => f.rest()); }
      return 700 + T.recover;
    }
  }
  return 0;
}
