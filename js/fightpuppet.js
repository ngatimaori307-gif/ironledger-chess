/* v8.58 — the fighters as jointed puppets (his words 29 Nov 16:46: "how do we get the real feal fighting animation and combos in and for
   it too look smooth and real, cant you use an engine or something like the old stickman simulators"; 20:10 "proceed").
   His five A-pose pictures were cut into ten parts each (tools/fighter_rig.py: head, torso, upper arms, forearms, thighs, shins), with
   the joints placed by hand. Here each joint turns on its own spring towards the pose of the moment — a guard, a jab, a cross, a kick,
   an uppercut, a block, a dodge, a recoil, a fall, a bow — so a punch is the arm that throws it, and every limb overshoots and settles.
   The puppet answers to fightrig.js exactly as the v8.56 picture did (the same springs for the whole body: x, lift, lean, head, crouch,
   rot; the same flash, fade and layer), so every exchange plays as before, now with limbs. If its parts can't be read, fightrig.js
   falls back to the single picture. */
import { lightOf, layerFits } from "./fightart.js";

const DIR = "img/fighters/";
const DEG = Math.PI / 180;
const JOINT_SPRING = [230, 19];             // a joint's stiffness and damping (per second): a limb arrives fast, overshoots a little
const LIMP_SPRING = [45, 6];                // knocked down: the limbs flop
const LEAN_DEG = 70;                        // the body springs' lean (share of height) as the torso's angle
const HEAD_LAG_DEG = 60;                    // the head's lag behind the torso, as an angle
const CROUCH_DEG = 55;                      // a full crouch bends the thighs and knees this much
const CROUCH_DROP = 0.42;                   // … and lowers the hips this share of the legs' length
const BREATH_DEG = 1.6, BREATH_HZ = 0.9;    // breathing: the torso rocks this much, this often
const POSE_HOLD_MS = 190;                   // a blow's pose is held this long, then the guard comes back
/* v8.59: the fall as a ragdoll — each joint a weight, each bone a stick of fixed length, gravity, the floor and its friction (Verlet,
   as the stickman games do), so a fighter knocked out crumples and comes to rest on the ground instead of tipping over stiff. */
const RAG = {
  gravity: 2300,          // picture px per second² (a figure is 420 px ≈ 1.8 m tall, so about 9.8 m/s²)
  iters: 16,              // passes over the sticks per step: more holds the lengths tighter
  push: 700,              // the blow's push on the head (px/s, away from the striker); the feet get none, so he topples back
  lift: 120,              // … and upwards, so he leaves the floor a little
  friction: 0.82,         // a point on the floor keeps this share of its sideways speed each step
  grip: 40,               // … and slower than this (px/s) it doesn't slide at all (the floor's grip: no slow creep once down)
  damp: 0.99,             // air and the joints' own friction: speed kept each step
  radius: 7,              // a limb point's thickness above the floor
  forward: 0.2,           // … to a spot this share of his height nearer the striker: lying, he is longer than he stood wide, and the
                          // stage's edge is behind him (measured: a fallen fighter is about 180 px long on the 360 px stage)
  pull: 8,               // how fast (per second) the middle of the body is drawn back over where he stood, so he lies where he stood
                          // and stays on the canvas: the legs slide out a little as the head goes back
  substep: 1 / 120,       // the simulation's step (seconds): steady whatever the frame rate
  settle: 1.0,            // after this long (s), each point's speed apart from the whole body's …
  settleDamp: 0.9,        // … keeps only this share each step (a limb swinging like a pendulum stops),
  still: 10,              // and below this speed (px/s) he is still: the simulation stops (no jitter, no work)
  most: 2.5,              // … or after this long (s) whatever: the last tremor of the sticks is under a pixel a second
};
/* v8.59: which far-side parts are drawn in front of the torso in a pose. The pictures face the camera, so a guard or a rear-hand blow
   brings the far fist across the chest; drawn behind the torso it vanished (0FN: the shadow's and the Mirror's far arm). */
const FRONT = { guard: ["foreB"], block: ["foreB"], windup: ["foreB"], cross: ["armB", "foreB"], upper: ["armB", "foreB"], power: [] };
/* poses: limbs as an angle from straight down, + towards the opponent; torso and head from straight up, + leaning towards him.
   F: the arm or leg nearer the opponent, B: the far one. A part a pose doesn't name keeps the guard's angle. */
const POSES = {
  guard:  { armF: 55, foreF: 128, armB: 6, foreB: 150, thighF: 16, shinF: 0, thighB: -16, shinB: -6, torso: 4, head: 0 },
  windup: { armF: 38, foreF: 145, armB: -25, foreB: 70, torso: -10, thighF: 22, thighB: -22 },
  jab:    { armF: 90, foreF: 92, torso: 12, head: 6 },
  cross:  { armB: 88, foreB: 92, armF: 30, foreF: 140, torso: 20, head: 8, thighB: -26 },
  kick:   { thighF: 92, shinF: 98, thighB: -8, shinB: -4, torso: -16, armF: 25, foreF: 95, armB: -40, foreB: 10 },
  upper:  { armB: 125, foreB: 172, armF: 40, foreF: 120, torso: 14, head: -6 },
  hit:    { armF: 18, foreF: 55, armB: -40, foreB: -15, torso: -22, head: -20, thighF: 8, thighB: -24 },
  block:  { armF: 38, foreF: 172, armB: 26, foreB: 166, torso: -4, head: 4 },
  dodge:  { torso: -30, head: -14, armF: 28, foreF: 105, armB: 10, foreB: 90, thighB: -30 },
  power:  { armF: 155, foreF: 178, armB: -150, foreB: -176, torso: -5, head: -10 },
  bow:    { torso: 42, head: 22, armF: 8, foreF: 4, armB: -4, foreB: -6 },
  down:   { armF: 130, foreF: 150, armB: -110, foreB: -140, thighF: 35, shinF: 15, thighB: 15, shinB: -10, torso: 0, head: -25 },
};
const STYLE_POSE = { jab: "jab", cross: "cross", kick: "kick", upper: "upper" };
/* each fighter's light on the puppet: motes from the end of a limb (his 16:39: "an aura … like whats coming off his hands") */
const LIGHT = {
  ronin:   [{ bone: "foreF", rate: 9, rgb: [80, 200, 255], up: 26, size: 5, spread: 7 }],
  mirror:  [{ bone: "foreF", rate: 6, rgb: [90, 240, 230], up: 20, size: 4, spread: 6 }, { bone: "torso", at: 0.7, rate: 4, rgb: [90, 240, 230], up: 16, size: 4, spread: 18 }],
  brawler: [{ bone: "foreF", rate: 14, rgb: [255, 150, 50], up: 40, size: 8, spread: 8 }, { bone: "foreB", rate: 10, rgb: [255, 140, 40], up: 36, size: 7, spread: 8 }],
  shadow:  [{ bone: "foreF", rate: 7, rgb: [170, 100, 255], up: 22, size: 6, spread: 8 }, { bone: "foreB", rate: 7, rgb: [170, 100, 255], up: 22, size: 6, spread: 8 }],
  android: [{ bone: "foreB", rate: 10, rgb: [90, 230, 255], up: 20, size: 6, spread: 6 }],
};

class Spring {
  constructor([k, d], v = 0) { this.v = v; this.t = v; this.vel = 0; this.k = k; this.d = d; }
  step(dt) { this.vel += (this.k * (this.t - this.v) - this.d * this.vel) * dt; this.v += this.vel * dt; }
  kick(j) { this.vel += j; }
  snap(v) { this.v = this.t = v; this.vel = 0; }
}
/* the ragdoll: points and sticks, in the picture's own pixels */
class Ragdoll {
  /* pts: name → [x, y] where the joints are now; sticks: pairs held at their present length; ground: the floor's y */
  constructor(pts, sticks, ground, radius) {
    this.p = {}; for (const [n, [x, y]] of Object.entries(pts)) this.p[n] = { x, y, px: x, py: y, r: radius[n] || RAG.radius };
    this.s = sticks.filter(([a, b]) => this.p[a] && this.p[b]).map(([a, b]) => [a, b, Math.hypot(this.p[a].x - this.p[b].x, this.p[a].y - this.p[b].y)]);
    this.ground = ground; this.acc = 0; this.x0 = this.centreX(); this.t = 0; this.done = false;
    const under = Math.max(...Object.values(this.p).map((q) => q.y + q.r - ground));   // a foot's end point may sit below the floor line:
    if (under > 0) for (const q of Object.values(this.p)) { q.y -= under; q.py -= under; }   // lift the body, with no speed, so the floor doesn't fling it
  }
  centreX() { const v = Object.values(this.p); return (Math.min(...v.map((q) => q.x - q.r)) + Math.max(...v.map((q) => q.x + q.r))) / 2; }   // the middle of what is drawn
  /* a velocity (px/s) for every point: share t of the push by its height above the floor */
  shove(dir, height) {
    for (const q of Object.values(this.p)) {
      const t = Math.max(0, Math.min(1, (this.ground - q.y) / height));
      q.px = q.x + dir * RAG.push * t * RAG.substep; q.py = q.y + RAG.lift * t * RAG.substep;   // backwards: the picture faces the striker
    }
  }
  step(dt) {
    if (this.done) return;
    this.acc = Math.min(this.acc + dt, 0.1);
    while (this.acc >= RAG.substep) { this.acc -= RAG.substep; this.tick(RAG.substep); }
    if (this.t > RAG.most || (this.t > RAG.settle && this.speed() < RAG.still)) { this.done = true; this.endSpeed = this.speed(); for (const q of Object.values(this.p)) { q.px = q.x; q.py = q.y; } }
  }
  tick(h) {
    this.t += h; const pts = Object.values(this.p), late = this.t > RAG.settle;
    let mx = 0, my = 0; for (const q of pts) { mx += q.x - q.px; my += q.y - q.py; } mx /= pts.length; my /= pts.length;
    for (const q of pts) {
      let vx = (q.x - q.px) * RAG.damp, vy = (q.y - q.py) * RAG.damp;
      if (late) { vx = mx + (vx - mx) * RAG.settleDamp; vy = my + (vy - my) * RAG.settleDamp; }   // limbs stop swinging about the body;
      q.px = q.x; q.py = q.y;                                                                  // the body as a whole still falls
      q.x += vx; q.y += vy + RAG.gravity * h * h;
    }
    for (let i = 0; i < RAG.iters; i++) {
      for (const [a, b, len] of this.s) {
        const A = this.p[a], B = this.p[b], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1e-6, k = (d - len) / d / 2;
        A.x += dx * k; A.y += dy * k; B.x -= dx * k; B.y -= dy * k;
      }
      for (const q of Object.values(this.p)) if (q.y > this.ground - q.r) {
        q.y = this.ground - q.r; q.px = Math.abs(q.x - q.px) < RAG.grip * h ? q.x : q.x - (q.x - q.px) * RAG.friction; if (q.py < q.y) q.py = q.y;
      }
    }
    const back = (this.centreX() - this.x0) * Math.min(1, RAG.pull * h);   // a little each tick: he lies where he stood
    if (back) for (const q of Object.values(this.p)) { q.x -= back; q.px -= back; }
  }
  /* the largest speed of any point, px/s (0 once he lies still) */
  speed() { return Math.max(...Object.values(this.p).map((q) => Math.hypot(q.x - q.px, q.y - q.py))) / RAG.substep; }
}
/* the turn (and move) that takes a part from its rest line (j0 → e0) onto its present line (j1 → e1) */
const onto = (j0, e0, j1, e1) => {
  const a = Math.atan2(e1[1] - j1[1], e1[0] - j1[0]) - Math.atan2(e0[1] - j0[1], e0[0] - j0[0]), c = Math.cos(a), s = Math.sin(a);
  return [c, s, -s, c, j1[0] - (c * j0[0] - s * j0[1]), j1[1] - (s * j0[0] + c * j0[1])];
};
const loaded = new Map();
/* the parts picture and its rig, read once a session; null if either can't be read */
export function loadPuppet(kind) {
  if (!loaded.has(kind)) loaded.set(kind, Promise.all([
    fetch(DIR + kind + ".rig.json").then((r) => (r.ok ? r.json() : null)),
    new Promise((ok) => { const i = new Image(); i.decoding = "async"; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = DIR + kind + ".parts.png"; }),
  ]).then(([rig, img]) => (rig && img && rig.parts ? { rig, img } : null)).catch(() => null).then((r) => { if (!r) loaded.delete(kind); return r; }));
  return loaded.get(kind);
}
const fromDown = (v) => Math.atan2(v[0], v[1]);                       // a bone's direction as an angle from straight down
const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const about = (x, y, ang) => { const c = Math.cos(ang), s = Math.sin(ang); return [c, s, -s, c, x - c * x + s * y, y - s * x - c * y]; };   // turn by ang about (x, y)
const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

export class Puppet {
  /* side: "left" faces right. The picture faces right: the right-hand fighter is drawn mirrored, so F is always its right side. */
  constructor(kind, side, data) {
    this.kind = kind; this.side = side; this.dir = side === "left" ? 1 : -1; this.flip = side !== "left"; this.data = data;
    const { rig } = data; this.light = { ...lightOf(kind), aura: [] }; this.puppetLight = LIGHT[kind] || [];
    this.parts = Object.fromEntries(rig.parts.map((p) => [p.name.replace(/L$/, "B").replace(/R$/, "F"), p]));   // L/R → far/near
    const torso = this.parts.torso, head = this.parts.head;
    this.art = { sw: rig.size[0], sh: rig.size[1] };
    this.rig = { hip: torso.joint[1] / rig.size[1], neck: head.joint[1] / rig.size[1] };
    this.restDir = {};                                                    // each bone's direction in the picture
    for (const [n, p] of Object.entries(this.parts)) this.restDir[n] = p.end ? fromDown([p.end[0] - p.joint[0], p.end[1] - p.joint[1]]) : Math.PI;
    for (const k of ["x", "lift", "lean", "head", "crouch", "rot"]) this[k] = new Spring([150, 17]);
    Object.assign(this.x, { k: 150, d: 17 }); Object.assign(this.lift, { k: 210, d: 20 }); Object.assign(this.lean, { k: 300, d: 19 });
    Object.assign(this.head, { k: 120, d: 8 }); Object.assign(this.crouch, { k: 260, d: 20 }); Object.assign(this.rot, { k: 200, d: 17 });
    this.j = Object.fromEntries(Object.keys(this.parts).map((n) => [n, new Spring(JOINT_SPRING)]));
    this.flash = 0; this.alpha = 1; this.fade = null; this.phase = Math.random() * 6.28; this.motes = 0; this.ghost = 0;
    this.poseName = "guard"; this.until = 0; this.clock = 0; this.limp = false; this.rag = null;
    const top = head.at[1];                                               // the head's line: the neck to the top of the head
    this.headTop = [head.joint[0], top];
    this.setPose("guard", true);
  }
  springs() { return [this.x, this.lift, this.lean, this.head, this.crouch, this.rot, ...Object.values(this.j)]; }
  /* the target angle (the turn from the picture's own pose, radians) of every joint for a pose */
  setPose(name, snap = false) {
    const p = { ...POSES.guard, ...(POSES[name] || {}) };
    for (const [n, s] of Object.entries(this.j)) {
      const want = n === "torso" || n === "head" ? Math.PI - (p[n] || 0) * DEG : (p[n] || 0) * DEG;
      let turn = this.restDir[n] - want; turn = Math.atan2(Math.sin(turn), Math.cos(turn));   // the short way round
      if (snap) s.snap(turn); else s.t = turn;
    }
    this.poseName = name;
    const front = FRONT[name] || FRONT.guard, draw = this.data.rig.draw.map((d) => d.replace(/L$/, "B").replace(/R$/, "F"));
    const back = draw.filter((n) => !front.includes(n)), at = back.indexOf("head") + 1;   // the far parts named go after the head
    this.order = [...back.slice(0, at), ...draw.filter((n) => front.includes(n)), ...back.slice(at)];
  }
  /* the points of the body now (the picture's pixels), from the pose of the moment */
  points() {
    const M = this.pose(), P = this.parts, at = (n, q) => apply(M[n], q[0], q[1]);
    const ht = this.headTop;
    return {
      pelvis: at("torso", P.torso.joint), neck: at("torso", P.torso.end), top: at("head", ht),
      shB: at("armB", P.armB.joint), elB: at("foreB", P.foreB.joint), haB: at("foreB", P.foreB.end),
      shF: at("armF", P.armF.joint), elF: at("foreF", P.foreF.joint), haF: at("foreF", P.foreF.end),
      hiB: at("thighB", P.thighB.joint), knB: at("shinB", P.shinB.joint), foB: at("shinB", P.shinB.end),
      hiF: at("thighF", P.thighF.joint), knF: at("shinF", P.shinF.joint), foF: at("shinF", P.shinF.end),
    };
  }
  /* knocked out: the body becomes a ragdoll from where it stands, shoved away from the striker */
  fall() {
    const pts = this.points(), body = ["pelvis", "neck", "shB", "shF", "hiB", "hiF"], sticks = [];
    for (let i = 0; i < body.length; i++) for (let j = i + 1; j < body.length; j++) sticks.push([body[i], body[j]]);   // the trunk is rigid
    sticks.push(["neck", "top"], ["top", "shB"], ["top", "shF"], ["shB", "elB"], ["elB", "haB"], ["shF", "elF"], ["elF", "haF"],
      ["hiB", "knB"], ["knB", "foB"], ["hiF", "knF"], ["knF", "foF"], ["top", "pelvis"]);
    const hr = Math.abs(this.parts.head.joint[1] - this.headTop[1]) * 0.45;
    this.rag = new Ragdoll(pts, sticks, this.data.rig.ground, { top: hr, neck: hr * 0.6 });
    this.rag.shove(1, this.data.rig.ground - pts.top[1]);
    this.rag.x0 += RAG.forward * this.data.rig.size[1];
  }
  /* every part's transform while a ragdoll */
  ragPose() {
    const P = this.parts, p = this.rag.p, q = (n) => [p[n].x, p[n].y], R = {};
    R.torso = onto(P.torso.joint, P.torso.end, q("pelvis"), q("neck"));
    R.head = onto(P.head.joint, this.headTop, q("neck"), q("top"));
    for (const [n, a, b] of [["armB", "shB", "elB"], ["foreB", "elB", "haB"], ["armF", "shF", "elF"], ["foreF", "elF", "haF"],
      ["thighB", "hiB", "knB"], ["shinB", "knB", "foB"], ["thighF", "hiF", "knF"], ["shinF", "knF", "foF"]]) R[n] = onto(P[n].joint, P[n].end, q(a), q(b));
    return R;
  }
  /* a move of the exchange: hold the pose, then the guard again (a fall stays down) */
  act(name, holdMs = POSE_HOLD_MS) {
    const pose = STYLE_POSE[name] || name; if (!POSES[pose]) return;
    const fell = pose === "down" && !this.rag;
    if (fell) { this.fall(); this.rot.t = 0; this.lean.t = 0; this.x.t = 0; }   // the ragdoll moves the body: no knock-back slide too               // the ragdoll falls; the whole picture no longer tips over
    if (pose !== "down") this.rag = null;
    this.limp = pose === "down";
    for (const s of Object.values(this.j)) [s.k, s.d] = this.limp ? LIMP_SPRING : JOINT_SPRING;
    this.setPose(pose); this.until = this.limp ? Infinity : this.clock + holdMs;
    if (pose === "hit") { this.j.head.kick(-9); this.j.torso.kick(-5); for (const n of ["armF", "foreF", "armB", "foreB"]) this.j[n].kick((Math.random() - 0.5) * 14); }
  }
  step(dt) {
    this.clock += dt * 1000;
    if (this.poseName !== "guard" && this.clock >= this.until) this.setPose("guard");
    for (const s of this.springs()) s.step(dt);
    if (this.rag) this.rag.step(dt);
    if (this.lift.v < 0 && this.lift.t <= 0) { this.lift.v = 0; if (this.lift.vel < 0) this.lift.vel = 0; }
    this.phase += dt * BREATH_HZ * Math.PI * 2;
    this.ghost = Math.max(0, this.ghost - dt);
    if (this.fade) { this.fade.t += dt * 1000; const f = Math.min(1, this.fade.t / this.fade.ms); this.alpha = this.fade.from + (this.fade.to - this.fade.from) * f; if (f >= 1) this.fade = null; }
  }
  fadeTo(to, ms) { this.fade = { from: this.alpha, to, ms: Math.max(1, ms), t: 0 }; }
  rest() { for (const s of [this.x, this.lift, this.lean, this.crouch, this.rot]) s.t = 0; if (!this.limp) this.setPose("guard"); }
  /* every part's transform, in the picture's own pixels (feet at the rig's ground) */
  pose() {
    if (this.rag) return this.ragPose();
    const P = this.parts, cr = Math.max(-0.2, Math.min(0.4, this.crouch.v)), legLen = P.thighF.end && P.shinF.end ? Math.hypot(P.thighF.end[0] - P.thighF.joint[0], P.thighF.end[1] - P.thighF.joint[1]) + Math.hypot(P.shinF.end[0] - P.shinF.joint[0], P.shinF.end[1] - P.shinF.joint[1]) : 100;
    const lean = this.lean.v * LEAN_DEG * DEG + Math.sin(this.phase) * BREATH_DEG * DEG, lag = (this.head.v - this.lean.v) * HEAD_LAG_DEG * DEG;
    const extra = { torso: -lean, head: -lean - lag, thighF: -cr * CROUCH_DEG * DEG, shinF: cr * CROUCH_DEG * 1.4 * DEG, thighB: cr * CROUCH_DEG * 0.7 * DEG, shinB: -cr * CROUCH_DEG * 0.6 * DEG };
    const drop = legLen * (1 - Math.cos(cr * CROUCH_DEG * DEG)) * CROUCH_DROP * 2.4, root = [1, 0, 0, 1, 0, drop], M = {}, abs = {};   // the hips sink as the knees bend
    for (const n of ["torso", "thighF", "thighB", "head", "armF", "armB", "shinF", "shinB", "foreF", "foreB"]) {
      const p = P[n], parent = p.parent ? p.parent.replace(/L$/, "B").replace(/R$/, "F") : null;
      abs[n] = this.j[n].v + (extra[n] || 0);
      const base = parent ? M[parent] : root;
      const local = abs[n] - (parent ? abs[parent] : 0);
      M[n] = mul(base, about(p.joint[0], p.joint[1], local));
    }
    return M;
  }
  /* where a point is now, on the stage: a limb's end ({bone, at}), or shares of the picture (as the v8.56 picture took them) */
  pointAt(px, py, home, gy, H, bone, at = 1) {
    const s = H / this.data.rig.size[1], g = this.data.rig.ground, W = this.data.rig.size[0];
    let x, y;
    if (bone) { const p = this.parts[bone], M = this.pose(), e = p.end || [p.joint[0], p.joint[1] - 60]; [x, y] = apply(M[bone], p.joint[0] + (e[0] - p.joint[0]) * at, p.joint[1] + (e[1] - p.joint[1]) * at); }
    else { x = px * W; y = py * this.data.rig.size[1]; }
    return [home + this.x.v * this.dir + (x - W / 2) * s * (this.flip ? -1 : 1), gy - this.lift.v + (y - g) * s];
  }
  draw(g, home, gy, H, dpr) {
    if (this.alpha <= 0.01 || !(H > 0)) return;            // no size yet: a canvas of 0 px can't be drawn (the Hall journey's page error)
    const { rig, img } = this.data, s = H / rig.size[1] * dpr, W = rig.size[0];
    const lw = Math.ceil(W * 2.2 * s), lh = Math.ceil(rig.size[1] * 1.5 * s);
    if (!layerFits(lw, lh)) return;                          // v8.61: never a layer of 0 px (fightart.js layerFits)
    if (!this.layer || this.layer.width !== lw || this.layer.height !== lh) { this.layer = document.createElement("canvas"); this.layer.width = lw; this.layer.height = lh; this.lg = this.layer.getContext("2d"); }
    if (!this.layer.width || !this.layer.height) { this.layer = null; return; }   // the browser didn't give it its size: this frame skipped
    const L = this.lg, cx = lw / 2, base = lh - 2, M = this.pose();
    L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = "source-over"; L.clearRect(0, 0, lw, lh);
    const fx = this.flip ? -1 : 1;                                       // into the layer: feet at (cx, base), mirrored for the right-hand fighter
    for (const n of this.order) {
      const p = this.parts[n], m = M[n];
      L.setTransform(s * fx * m[0], s * m[1], s * fx * m[2], s * m[3], cx + s * fx * (m[4] - W / 2), base + s * (m[5] - rig.ground));
      L.drawImage(img, p.src[0], p.src[1], p.size[0], p.size[1], p.at[0], p.at[1], p.size[0], p.size[1]);
    }
    L.setTransform(1, 0, 0, 1, 0, 0);
    if (this.flash > 0.02) { L.globalCompositeOperation = "source-atop"; L.fillStyle = `rgba(255,255,255,${this.flash.toFixed(3)})`; L.fillRect(0, 0, lw, lh); }
    g.save(); g.translate(home + this.x.v * this.dir, gy - this.lift.v);
    if (this.rot.v) g.rotate(this.rot.v * this.dir * DEG);
    const put = (dx) => g.drawImage(this.layer, -cx / dpr + dx, -base / dpr, lw / dpr, lh / dpr);
    if (this.ghost > 0) { g.globalAlpha = this.alpha * 0.28 * Math.min(1, this.ghost * 6); put(-this.x.vel * this.dir * 0.06); }
    g.globalAlpha = this.alpha; put(0);
    g.restore();
  }
}
export { POSES, LIGHT as PUPPET_LIGHT, RAG, FRONT };
