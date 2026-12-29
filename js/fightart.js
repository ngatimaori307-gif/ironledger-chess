/* 1.35.0 — from Iron Ledger v9.72 (his son's app). On this site the fighter of its owner is the old master unless he picks another
   (Me → Your fighter). */
/* The five fighters: who they are, their light, who fights for whom. Kept apart from fighters.js so Home's duel (duel.js) uses them without
   loading the chess rules.
   v9.72 — his new five (29 Dec 16:18, 16:24): his Leonardo pictures, the 3D models he had made from them and his Mixamo clips. ronin (him: the
   headband), mirror (his Mirror: the teal ninja), brawler (his dad: the old master), shadow (a person online: the hooded assassin), android
   (the computer: the white robot). They move in fightmoves.js; img/fighters/<kind>.png is each one standing in his guard (tools/fighters3d),
   360 px tall, his light baked round him (the phone draws no blur), for the places that show one picture, and for the stage where a fighter's
   moves can't be read. Each picture is decoded once and kept for the session (warm()), as since v8.55. */

export const FIGHTER_KINDS = ["ronin", "mirror", "brawler", "shadow", "android"];
const ART_DIR = "img/fighters/";
/* which way each picture faces: a fighter on the left must face right, on the right face left; the picture is turned when it doesn't */
const FACES = { ronin: "right", mirror: "right", brawler: "right", shadow: "right", android: "right" };
const ASPECT = { ronin: 232 / 360, mirror: 242 / 360, brawler: 227 / 360, shadow: 271 / 360, android: 272 / 360 };   // width ÷ height of each picture

/* how a standing picture bends where it has to do (fightrig.js): hip and neck as a share of its height from the top */
const RIG = {
  ronin:   { hip: 0.48, neck: 0.25 },
  mirror:  { hip: 0.47, neck: 0.20 },
  brawler: { hip: 0.50, neck: 0.24 },
  shadow:  { hip: 0.46, neck: 0.20 },
  android: { hip: 0.46, neck: 0.21 },
};
/* each fighter's light: his sparks, and a glow at the hands of the standing picture (shares of its width from its left and of its height) */
const hands = (l, r, rate, rgb) => [l, r].map((at) => ({ at, spread: [0.06, 0.04], rate, rgb, up: 24, size: 5 }));
const LIGHT = {
  ronin:   { spark: "#ffd36a", core: "#fff4d0", aura: hands([0.90, 0.38], [0.53, 0.35], 4, [255, 205, 110]) },
  mirror:  { spark: "#7ff7ee", core: "#e9fffc", aura: hands([0.88, 0.32], [0.55, 0.28], 4, [90, 240, 230]) },
  brawler: { spark: "#ffb347", core: "#fff1c8", aura: hands([0.12, 0.25], [0.62, 0.45], 8, [255, 150, 50]) },
  shadow:  { spark: "#c79bff", core: "#f3e8ff", aura: hands([0.85, 0.32], [0.45, 0.28], 5, [170, 100, 255]) },
  android: { spark: "#7ff0ff", core: "#eaffff", aura: hands([0.88, 0.32], [0.50, 0.28], 4, [90, 230, 255]) },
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
  return FAMILY[String((settings && (settings.me || settings.name)) || "").toLowerCase()] || OWNER_FIGHTER;   // 1.22.0: this site is his: the old master
}

/* v8.61: a layer is drawn only at a size the browser can hold: whole, at least 1 px, at most LAYER_MAX_PX a side (a NaN, an Infinity
   or a huge size gave a canvas of 0 px, and drawImage of it throws). Used by fightrig.js and fightmoves.js. */
export const LAYER_MAX_PX = 8192;
export const layerFits = (w, h) => Number.isFinite(w) && Number.isFinite(h) && w >= 1 && h >= 1 && w <= LAYER_MAX_PX && h <= LAYER_MAX_PX;
