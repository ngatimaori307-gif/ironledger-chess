/* 1.22.0 — from Iron Ledger v8.53–v8.62: the five fighters on Home, above Play the Computer (a pair at a time, three exchanges each). */
/* v8.53 — Play the Computer on Home: two fighters facing off in a stance (his word 28 Nov 23:12: "make play the computer a cool little
   anime avatar character standing across from bot anime avatar character animated in a fighting stance").
   Both characters are the app's own drawings (inline SVG, no picture file to load): YOU on the left, a martial artist in a white gi with
   a red headband; the COMPUTER on the right, an android in gunmetal plates with a cyan visor. They breathe in their stance, his headband
   tails move, he throws a jab and the android blocks it, and a spark flickers between them.

   His graphics chip (Adreno 610): only transforms and opacity move (no blur, no filter, no layout); the scene stops when it is off the
   screen or the tab is hidden, and stands still in the calm motion setting or with the phone's "reduce motion" on.

   v8.54: the same fighters that fight beside the board in every game mode (fighters.js). v8.55: his own pictures (fightart.js).
   v8.56: they come alive (fightrig.js): drawn on a canvas over the stage, they breathe, bend and trade blows on springs — a combo, a
   block, a dodge, a flying kick — every few seconds, only while the tile is on the screen; no backdrop, the title in 3D letters.
   v8.62 (his word 30 Nov 20:16: "we could have all 5 fighters maybe switching between each other and fighting on the home page instead
   of just the two we have now"): after DUEL_ROUND exchanges the pair steps out and the next pair steps in. duelPairs() gives five pairs,
   his fighter against the computer first; every fighter fights twice in the five, once on each side, never against itself. */
import { myFighter, FIGHTER_KINDS } from "./fightart.js";

const DUEL_VIEW_W = 320, DUEL_VIEW_H = 150;          // the scene's own units (the SVG scales to the tile's width)
const DUEL_GROUND_Y = 138;                           // where the fighters' feet stand
const DUEL_YOU_X = 104, DUEL_BOT_X = 216;            // each fighter's centre line
const DUEL_FIG_H = 122;                              // v8.55: his pictures' height on the stage (feet on the floor, head under the top edge)
const DUEL_MAX_H = 190;                              // on a wide window the stage keeps this height and fills the width (its sky trimmed), not bars at the sides
const DUEL_STILL_CLASS = "dl-still";                 // added while the scene is off the screen or motion is calm
const DUEL_FPS = 30;                                 // v8.56: Home's duel idles at 30 frames a second (a game's exchange runs at 60)
const DUEL_GAP_MS = [1800, 3600];                    // the pause between two exchanges, shortest and longest
const DUEL_ROUND = 3;                                // v8.62: exchanges before the next pair steps in
const DUEL_STEP = 2;                                 // v8.62: pair i is fighters i and i + DUEL_STEP of the five (all five, each twice)
/* v8.62: the five pairs, in order. K starts with his fighter, the computer two places on, so the first pair is the one Home always had. */
export function duelPairs(me) {
  const foe = me === "android" ? "shadow" : "android";             // if he chose the android himself, the shadow stands across
  const rest = FIGHTER_KINDS.filter((k) => k !== me && k !== foe), K = [me, rest[0], foe, ...rest.slice(1)];
  return K.map((k, i) => [k, K[(i + DUEL_STEP) % K.length]]);
}
const DUEL_MOVES = [                                 // what Home's two get up to, and how often (weights)
  [{ event: "combo", hits: 2, by: "w" }, 3], [{ event: "block", by: "w" }, 2], [{ event: "dodge", by: "b" }, 2], [{ event: "combo", hits: 3, by: "b" }, 1],
  [{ event: "check", by: "w" }, 1], [{ event: "counter", hits: 2, by: "w" }, 1]];

const STYLE = `
.duel { position: relative; }
.dl-scene { display: block; width: 100%; height: min(${DUEL_MAX_H}px, ${(100 * DUEL_VIEW_H / DUEL_VIEW_W).toFixed(3)}cqw); }   /* cqw: the tile's own width (.duel is the container) */
.dl-rig { position: absolute; left: 0; top: 0; width: 100%; height: 100%; pointer-events: none; }`;

/* v8.56: the fighters themselves are drawn by fightrig.js on a canvas: they breathe, bend, trade blows on springs. No backdrop (his 17:01:
   "get rid of the background just have the fighters and have play the computer written in big popped out 3d words"): the SVG only
   holds the stage's shape, the title is the tile's own words in 3D letters (hall.css). */
function scene() {
  return `<svg class="dl-scene" viewBox="0 0 ${DUEL_VIEW_W} ${DUEL_VIEW_H}" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Two of the fighters, squared up" xmlns="http://www.w3.org/2000/svg">
</svg>`;
}
/* the stage's units → the canvas's CSS px: as large as both its width and its height allow, in the middle, on its floor */
function placeDuel(w, h) {
  const k = Math.min(w / DUEL_VIEW_W, h / DUEL_VIEW_H), ox = (w - DUEL_VIEW_W * k) / 2, oy = h - DUEL_VIEW_H * k;   // 1.35.0: whole on every window (on a wide one, or a phone on its side, their heads were cut off)
  return { left: ox + DUEL_YOU_X * k, right: ox + DUEL_BOT_X * k, ground: oy + DUEL_GROUND_Y * k, figH: DUEL_FIG_H * k };
}
let calm = () => false;                              // 1.22.0: set from the site's settings by mountDuel (Me → Moving pieces)
const stillMotion = () => calm() || matchMedia("(prefers-reduced-motion: reduce)").matches;
function pick() {
  const total = DUEL_MOVES.reduce((a, [, w]) => a + w, 0); let x = Math.random() * total;
  for (const [m, w] of DUEL_MOVES) { x -= w; if (x <= 0) return m; }
  return DUEL_MOVES[0][0];
}

/* host: the element the scene goes in (Home's Play the Computer tile). Returns the scene, or null if it isn't on the page any more.
   The canvas draws only while the tile is on the screen, the app is in front and motion is full; otherwise it holds one still frame. */
export function mountDuel(host, settings) {
  if (!host || !host.isConnected) return null;
  calm = () => settings.motion === "calm" || settings.fightPop === "off";
  let box = host.querySelector(".duel");
  if (!box) { box = document.createElement("span"); box.className = "duel"; box.setAttribute("aria-hidden", "true"); host.prepend(box); }
  if (!document.getElementById("duel-style")) { const st = document.createElement("style"); st.id = "duel-style"; st.textContent = STYLE; document.head.append(st); }
  if (box._stage) box._stage.stop();
  box.innerHTML = scene() + `<canvas class="dl-rig"></canvas>`;
  host.classList.add("has-duel");
  const svg = box.firstElementChild, cv = box.querySelector(".dl-rig"), me = myFighter(settings);
  let seen = true, timer = 0;
  const live = () => seen && !document.hidden && !stillMotion() && box.isConnected;
  const go = async () => {
    const { Stage, exchange } = await import("./fightrig.js");
    const { TIMING } = await import("./fightrig.js");
    const st = new Stage(cv, placeDuel, { fps: DUEL_FPS }); box._stage = st;
    const pairs = duelPairs(me); let at = 0, rounds = 0; box._pair = () => pairs[at];
    if (!(await st.cast(...pairs[0])) || !box.isConnected) return;
    st.fit(); st.tick(0); st.draw();                                  // one still frame first (calm motion keeps just this)
    const run = () => { if (!box.isConnected) { st.stop(); document.removeEventListener("visibilitychange", run); return; } if (live()) { st.fit(); st.start(); } else st.stop(); };
    const swap = async () => {                                         // v8.62: the pair steps out, the next steps in
      const next = (at + 1) % pairs.length;                             // 1.35.0: cast() reads the next two
      st.exit(); await st.after(TIMING.exit + 40); if (!box.isConnected) return;
      if (await st.cast(...pairs[next])) { at = next; box.dataset.pair = pairs[at].join("-"); }
      st.fit(); st.enter(); await st.after(TIMING.enter);
    };
    const loop = async () => {
      if (!box.isConnected) { st.stop(); return; }
      if (live() && !st.cues.length) {
        if (rounds >= DUEL_ROUND) { rounds = 0; try { await swap(); } catch { /* the same pair goes on */ } }
        else { const m = { ...pick() }; await st.ready(m, m.by === "w"); if (!box.isConnected) return; exchange(st, m, m.by === "w"); rounds++; }
      }
      if (box.isConnected) timer = setTimeout(loop, DUEL_GAP_MS[0] + Math.random() * (DUEL_GAP_MS[1] - DUEL_GAP_MS[0]));
    };
    box.dataset.pair = pairs[0].join("-");
    box._run = run; run(); clearTimeout(timer); timer = setTimeout(loop, DUEL_GAP_MS[0]);
    document.addEventListener("visibilitychange", run);
  };
  go().catch(() => {});
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((ents) => { for (const e of ents) { seen = e.isIntersecting; svg.classList.toggle(DUEL_STILL_CLASS, !seen); if (box._run) box._run(); } });
    io.observe(svg); svg._dlObserver = io;
  }
  return svg;
}

export { scene as duelScene, DUEL_STILL_CLASS, placeDuel };
