/* 1.31.0 — the board's sound by its material, from Iron Ledger v9.18 (his son's app). "Each piece its own" and "Struck metal" stay as they were in
   sound.js; the rest are here: five made of Kenney's Impact Sounds (CC0, vendor/sounds/materials) and two made in the page, greenstone that rings and
   drops of water. A quiet move is one light blow, a capture two harder ones, mate the hardest; a pawn sounds lighter and higher than a king; no two
   plays are the same take or quite the same pitch; a sound comes a little from its side of the board (two speakers or headphones tell). */
import { kit, sound } from "./sound.js";
import { settings } from "./store.js";
const PACK = {woodL0: [0.0, 0.0725], woodL1: [0.1725, 0.0644], woodL2: [0.3369, 0.0796], woodL3: [0.5165, 0.0714], woodM0: [0.6879, 0.1569], woodM1: [0.9449, 0.1568], woodM2: [1.2016, 0.1801], woodH0: [1.4818, 0.1621], woodH1: [1.7439, 0.1586], woodH2: [2.0025, 0.1508], stoneL0: [2.2533, 0.2339], stoneL1: [2.5872, 0.3453], stoneL2: [3.0325, 0.2268], stoneL3: [3.3592, 0.2388], stoneM0: [3.698, 0.306], stoneM1: [4.104, 0.3321], stoneM2: [4.5361, 0.3902], rock0: [5.0263, 0.5317], rock1: [5.658, 0.4988], rock2: [6.2568, 0.4572], glassL0: [6.814, 0.1075], glassL1: [7.0214, 0.1072], glassL2: [7.2287, 0.1071], glassL3: [7.4358, 0.1069], glassM0: [7.6427, 0.2742], glassM1: [8.0169, 0.2705], glassM2: [8.3874, 0.2469], steelL0: [8.7343, 0.1793], steelL1: [9.0135, 0.1303], steelL2: [9.2438, 0.1197], steelL3: [9.4635, 0.2435], steelM0: [9.807, 0.1378], steelM1: [10.0448, 0.0744], steelM2: [10.2192, 0.0588], steelH0: [10.378, 0.1642], steelH1: [10.6422, 0.1415], feltM0: [10.8837, 0.0679], feltM1: [11.0516, 0.131], feltM2: [11.2826, 0.1043], feltM3: [11.4869, 0.1355], feltH0: [11.7224, 0.2991], feltH1: [12.1215, 0.3356], click0: [12.5571, 0.07], click1: [12.7271, 0.1141], click2: [12.9412, 0.0683]};
const TAKES = {}; for (const k of Object.keys(PACK)) (TAKES[k.replace(/\d+$/, "")] ||= []).push(k);
const WEIGHT = { p: [1.14, .86], n: [1.05, .95], b: [1.08, .94], r: [.92, 1.04], q: [.9, 1.06], k: [.84, 1.1] };   // a piece's weight: its pitch and its loudness
const SIDE = .35;                                           // how far to its side a move on the a- or the h-file sounds (1: all of it)
const KING_THEN_ROOK_S = .17, AFTER_MOVE_S = .2;            // castling is two blows; a check or a new queen is heard this long after the move
/* a blow: [recording, pitch, loudness, seconds after]. The loudnesses are measured, as a phone's speaker and an ear weigh them: a quiet move as loud as
   the pieces' own voices, a capture twice that (6 dB), mate the most, felt under them all. brush: the hiss of a piece sliding, [from Hz, to Hz, loudness] */
export const THEMES = {
  wood: { name: "Wood", note: "Turned pieces on a wooden board", brush: [700, 420, .003],
    move: [["woodL", 1.6, .265], ["woodM", 2.1, .116], ["click", 1.25, .04]], take: [["woodM", 1.7, .69], ["click", 1, .193], ["woodL", 1.4, .379, .07]], mate: [["woodH", 1.6, 1.041], ["woodM", 1.45, .721, .02], ["click", .9, .32]],
    check: [["woodL", 2.5, .379], ["woodL", 3, .379, .1]] },
  marble: { name: "Marble", note: "Stone set down on stone", brush: [1900, 1200, .003],
    move: [["stoneL", 1.35, .306]], take: [["stoneM", 1.45, .604], ["stoneL", 1.2, .302, .06]], mate: [["rock", 1.7, .764], ["stoneM", 1.1, .637]], check: [["stoneL", 2, .412], ["stoneL", 2.4, .412, .1]] },
  glass: { name: "Glass", note: "Clear and light",
    move: [["glassL", 1.5, .311]], take: [["glassM", 1.45, .548], ["glassL", 1.3, .274, .07]], mate: [["glassM", .95, .74], ["glassL", 1.1, .415, .05]], check: [["glassL", 2, .423], ["glassL", 2.5, .423, .11]] },
  steel: { name: "Steel", note: "Blades and plate",
    move: [["steelL", 1, .285]], take: [["steelM", 1.3, .592], ["steelL", .9, .325, .05]], mate: [["steelH", 1.2, .754], ["steelL", .7, .493, .03]], check: [["steelL", 1.5, .406], ["steelL", 1.8, .406, .1]] },
  felt: { name: "Felt", note: "The quietest: pieces with felt under them", brush: [1500, 700, .006],
    move: [["feltM", 2.4, .276]], take: [["feltH", 2.1, .436], ["feltM", 2, .262, .09]], mate: [["feltH", 1.6, .621], ["woodH", 1.2, .259]], check: [["feltM", 3, .28], ["feltM", 3.4, .28, .12]] },
  pounamu: { name: "Pounamu", note: "Greenstone that rings", made: (t, r, l) => ring(t, 1240 * r, l), move: [["", 1, .37]], take: [["", .8, .788], ["", 1.12, .473, .07]], mate: [["", .56, 1.233], ["", .84, .925, .05], ["", 1.12, .719, .1]],
    check: [["", 1.5, .401], ["", 2, .401, .11]] },
  moana: { name: "Water", note: "Drops falling into water", made: (t, r, l) => drop(t, 640 * r, l), move: [["", 1, .466]], take: [["", .74, 1.014], ["", 1.25, .71, .08], ["", 1.6, .406, .15]], mate: [["", .5, 1.889], ["", .8, 1.308, .09], ["", 1.2, 1.017, .17], ["", 1.7, .727, .24]],
    check: [["", 1.7, .413], ["", 2.2, .413, .13]] },
};
let pack = null, asked = null, out = null;
const last = {};                                            // the take played last, so the next one differs
export const load = () => (asked ||= kit.recording("materials").then((b) => { pack = b; }).catch((e) => { asked = null; throw e; }));

/* Stone struck and left to ring: a bar's own tones (1, 2.76, 5.4, 8.9), the higher ones gone sooner, under a hard bright touch */
function ring(t, hz, loud) {
  for (const [k, share, len] of [[1, 1, .42], [2.756, .5, .22], [5.404, .24, .1], [8.933, .12, .05]]) {
    const o = kit.audio.createOscillator(), g = kit.audio.createGain(); o.frequency.value = hz * k; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(loud * share * .16, t + .0015); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
  }
  noiseHit(t, .008, loud * .2, 5200);
}
/* A drop: the bubble it leaves sings upward as it closes, twice */
function drop(t, hz, loud) {
  for (const [at, k, share] of [[0, 1, 1], [.055, 1.5, .45]]) {
    const o = kit.audio.createOscillator(), g = kit.audio.createGain(), s = t + at; o.frequency.setValueAtTime(hz * k, s); o.frequency.exponentialRampToValueAtTime(hz * k * 2.1, s + .07);
    g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(loud * share * .3, s + .006); g.gain.exponentialRampToValueAtTime(.0001, s + .11); o.connect(g).connect(out); o.start(s); o.stop(s + .13);
  }
}
function noiseHit(t, len, loud, hz) {
  const src = kit.audio.createBufferSource(), f = kit.audio.createBiquadFilter(), g = kit.audio.createGain(); src.buffer = kit.noiseBuf(); f.type = "highpass"; f.frequency.value = hz;
  g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); src.connect(f).connect(g).connect(out); src.start(t, Math.random()); src.stop(t + len + .01);
}
function blow(name, t, rate, level) {
  const all = TAKES[name], pick = all.length > 1 ? all.filter((k) => k !== last[name]) : all, k = last[name] = pick[Math.floor(Math.random() * pick.length)], [from, len] = PACK[k];
  const src = kit.audio.createBufferSource(), g = kit.audio.createGain(); src.buffer = pack; src.playbackRate.value = rate; g.gain.value = level; src.connect(g).connect(out); src.start(t, from, len);
}
const turned = () => { const a = document.querySelector('.bd-sq[data-sq="a1"]'), h = document.querySelector('.bd-sq[data-sq="h1"]'); return !!a && !!h && a.getBoundingClientRect().left > h.getBoundingClientRect().left; };   // Black at the bottom
/* Where it sounds from: a little to the side of the square moved to, as he sees the board */
function place(m) {
  if (!m || !m.to || !kit.audio.createStereoPanner) return kit.audio.destination;
  const p = kit.audio.createStereoPanner(), x = (m.to.charCodeAt(0) - 97 - 3.5) / 3.5; p.pan.value = x * SIDE * (turned() ? -1 : 1); p.connect(kit.audio.destination); return p;
}
function strikeAll(T, hits, t, w = [1, 1]) {
  for (const [name, rate, level, after = 0] of hits) { const r = rate * w[0] * kit.vary(kit.CLIP_VARY.pitch), l = level * w[1] * kit.vary(kit.CLIP_VARY.level); if (T.made) T.made(t + after, r, l); else blow(name, t + after, r, l); }
}
/* One move in this material, at t. False when its recordings aren't here yet: the voices of old stand in. */
export function play(id, m, t) {                              // m: chess.js's verbose move
  const T = THEMES[id]; if (!T || (!pack && !T.made)) { load().catch(() => {}); return false; }
  out = place(m); const w = WEIGHT[m.piece] || WEIGHT.p;
  const castled = /[kq]/.test(m.flags || "");
  if (castled) { strikeAll(T, T.move, t, WEIGHT.k); strikeAll(T, T.move, t + KING_THEN_ROOK_S, WEIGHT.r); return true; }
  if (String(m.san).endsWith("#")) strikeAll(T, T.mate, t); else if (m.captured) strikeAll(T, T.take, t, w); else { if (T.brush) kit.hiss(t, .07, T.brush[2], T.brush[0], T.brush[1]); strikeAll(T, T.move, t, w); }
  if (m.promotion) for (const [i, k] of [1.26, 1.5, 2].entries()) strikeAll(T, T.move.slice(0, 1), t + AFTER_MOVE_S + i * .09, [k, .7]);
  return true;
}
/* The heartbeat's place, when he has it off: the material's own two notes */
export function check(id, t, m) { const T = THEMES[id]; if (!T || (!pack && !T.made)) return false; out = place(m); strikeAll(T, T.check, t); return true; }

/* Me → Piece sounds: five moves in this sound, a pawn, a knight, a capture, castling and mate */
const TASTE = [[0, "move", { piece: "p", to: "e4" }], [480, "move", { piece: "n", to: "f3" }], [1000, "capture", { piece: "b", captured: "n", to: "c6" }], [1650, "move", { piece: "k", flags: "k", to: "g1" }], [2350, "capture", { piece: "q", captured: "p", san: "Qxf7#", to: "f7" }]];
let tasting = [];
export async function taste() {
  for (const t of tasting) clearTimeout(t); tasting = []; if (!settings.sound) return false;
  kit.wake(); if (THEMES[settings.pieceVoices]) await load().catch(() => {}); tasting = TASTE.map(([ms, kind, m]) => setTimeout(() => sound(kind, m), ms)); return true;
}
