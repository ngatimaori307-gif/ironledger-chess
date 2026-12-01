/* 1.22.0 — from Iron Ledger v8.54–v8.62 (his son's app): the five fighters, his son's own pictures in img/fighters/. On this site the
   fighter of its owner is the bearded brawler unless he picks another (Me → Your fighter). */
/* v8.55 — the fighters are his own pictures (29 Nov 12:53: "here are the pngs i built for the 5 characters … lightweight 2D rim-light glow
   effect, subtle idle bounce animation, and preloaded asset caching so mobile performance stays fast"; "i dont think we need a background for
   the avatars just the avatars themselves on screen fighting").
   app/fighters/<kind>.png: cut from his pictures by tools/fighter_cutout.py, the rim glow baked into each picture's edge (the phone draws no
   blur), 360 px tall, about 25 KB each. Each picture is decoded once and kept for the session (warm()), so an exchange never waits on a load.
   Five fighters: ronin (him), mirror (his Mirror), brawler (his dad), shadow (a person online), android (the computer).
   Kept apart from fighters.js so Home's duel (duel.js) uses them without loading the chess rules. */

export const FIGHTER_KINDS = ["ronin", "mirror", "brawler", "shadow", "android"];
const ART_DIR = "img/fighters/";
/* which way each picture faces as drawn: a fighter on the left must face right, on the right face left; the picture is turned when it doesn't */
const FACES = { ronin: "left", mirror: "left", brawler: "right", shadow: "front", android: "left" };
const ASPECT = { ronin: 242 / 360, mirror: 250 / 360, brawler: 340 / 360, shadow: 333 / 360, android: 299 / 360 };   // width ÷ height of each picture

/* v8.56 — how each picture bends (fightrig.js): hip and neck as a share of the picture's height from the top. Above the hip the body
   leans and twists; below it the legs stay planted; above the neck the head lags behind and catches up (follow-through). */
const RIG = {
  ronin:   { hip: 0.65, neck: 0.42 },
  mirror:  { hip: 0.58, neck: 0.43 },
  brawler: { hip: 0.84, neck: 0.40 },
  shadow:  { hip: 0.63, neck: 0.52 },
  android: { hip: 0.60, neck: 0.54 },
};
/* each fighter's light: the rim glow baked in the picture, its sparks, and any living aura (points as shares of the picture's width
   from its left as drawn and of its height; spread in the same shares; turned with the picture). The brawler's chi flame burns where his body was lost in the cut, and at his hands. */
const LIGHT = {
  ronin:   { spark: "#ffd36a", core: "#fff4d0", aura: [{ at: [0.10, 0.60], spread: [0.07, 0.06], rate: 9, rgb: [80, 200, 255], up: 26, size: 5 }] },
  mirror:  { spark: "#7ff7ee", core: "#e9fffc", aura: [{ at: [0.45, 0.80], spread: [0.25, 0.06], rate: 5, rgb: [90, 240, 230], up: 18, size: 4 }] },
  brawler: { spark: "#ffb347", core: "#fff1c8", aura: [{ at: [0.50, 0.72], spread: [0.18, 0.22], rate: 26, rgb: [255, 140, 40], up: 46, size: 9 },
                                                       { at: [0.80, 0.24], spread: [0.07, 0.05], rate: 8, rgb: [255, 170, 60], up: 30, size: 6 },
                                                       { at: [0.13, 0.55], spread: [0.07, 0.05], rate: 6, rgb: [255, 150, 50], up: 26, size: 5 }] },
  shadow:  { spark: "#c79bff", core: "#f3e8ff", aura: [{ at: [0.50, 0.55], spread: [0.30, 0.30], rate: 8, rgb: [170, 100, 255], up: 20, size: 6 }] },
  android: { spark: "#7ff0ff", core: "#eaffff", aura: [{ at: [0.10, 0.42], spread: [0.06, 0.05], rate: 8, rgb: [90, 230, 255], up: 20, size: 5 }] },
};
export const rigOf = (kind) => RIG[kind] || RIG.android;
export const lightOf = (kind) => LIGHT[kind] || LIGHT.android;

export const artOf = (kind) => ART_DIR + (FACES[kind] ? kind : "android") + ".png";
export const aspectOf = (kind) => ASPECT[kind] || 0.8;
/* turned for this side? side: "left" (faces right) or "right" (faces left) */
export const turnFor = (kind, side) => (side === "left" ? FACES[kind] === "left" : FACES[kind] === "right");

const decoded = new Map();                                   // kind → a promise of a decoded image (kept for the session)
export function warm(kinds) {
  return Promise.all(kinds.map((k) => {
    const kind = FACES[k] ? k : "android";
    if (!decoded.has(kind)) {
      const img = new Image(); img.decoding = "async"; img.src = artOf(kind);
      decoded.set(kind, (img.decode ? img.decode() : new Promise((ok, no) => { img.onload = ok; img.onerror = no; })).then(() => img).catch(() => { decoded.delete(kind); return null; }));
    }
    return decoded.get(kind);
  }));
}

/* who fights for whom. A name he and his dad use picks their own; a person online is the shadow; a computer the android. */
const FAMILY = { dredd1971: "brawler" };
const OWNER_FIGHTER = "brawler";                             // 1.22.0: the site's owner, unless he picks another
export function fighterFor(name, settings) {
  const n = String(name || "").trim().toLowerCase();
  if (FAMILY[n]) return FAMILY[n];
  if (settings && settings.me && n === String(settings.me).toLowerCase()) return myFighter(settings);
  return null;
}
export function myFighter(settings) {
  const pick = settings && settings.fighterMe;
  if (pick && pick !== "auto" && FACES[pick]) return pick;
  return FAMILY[String((settings && (settings.me || settings.name)) || "").toLowerCase()] || OWNER_FIGHTER;   // 1.22.0: this site is his: the brawler
}

/* v8.61: a layer is drawn only at a size the browser can hold: whole, at least 1 px, at most LAYER_MAX_PX a side (a NaN, an Infinity
   or a huge size gave a canvas of 0 px, and drawImage of it throws). Used by fightrig.js and fightpuppet.js. */
export const LAYER_MAX_PX = 8192;
export const layerFits = (w, h) => Number.isFinite(w) && Number.isFinite(h) && w >= 1 && h >= 1 && w <= LAYER_MAX_PX && h <= LAYER_MAX_PX;
