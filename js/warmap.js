/* 1.26.0 — from Iron Ledger v8.82 (his son's app): the war map behind Play the Computer. */
/* v8.82 — the war map (his research 10 Dec 14:43: "the opponent selector exists … as a spread-out parchment war map on a wooden table";
   the pick-an-opponent screens "like a real game"): the land, its six regions, the roads and the standing banners. The map is painted once
   into one picture (no downloads) and tilted on the table by the browser; only the region shown has banners, so the phone holds at most
   one region's portraits. Nothing moves unless he does. Drawn for Iron Ledger; the portraits are his. */

/* A region: which opponents live there (their id's first part), its land (corners below), its sign (a 24-grid drawing), its ground. */
export const FACTIONS = [
  { id: "scrap", name: "The Scrapyard", kinds: ["weak"], land: ["N", "X2", "K", "L", "M"], ground: "#8d7a58", art: "scrap",
    sign: "M14.5 6.5a4 4 0 0 1-5 5L5 16a1.8 1.8 0 0 0 2.6 2.6l4.5-4.5a4 4 0 0 0 5-5l-2.4 2.4-2.4-.6-.6-2.4z" },
  { id: "town", name: "The Townsfolk", kinds: ["maia"], land: ["X2", "H", "I", "J", "K"], ground: "#8a9560", art: "trees",
    sign: "M4 11.5 12 5l8 6.5M6 10.5V19h12v-8.5M10.5 19v-4.5h3V19" },
  { id: "mirror", name: "The Mirror Court", kinds: ["m3"], land: ["P", "X1", "X2", "N", "O"], ground: "#7c9399", art: "lake",
    sign: "M12 3.5c3 0 5 2.7 5 6s-2 6-5 6-5-2.7-5-6 2-6 5-6zM12 15.5V20M8.5 20.5h7M9.8 7.5c.4-1 1.1-1.6 2-1.8" },
  { id: "iron", name: "The Iron March", kinds: ["sf"], max: 2299, land: ["X1", "F", "G", "H", "X2"], ground: "#96826a", art: "hills",
    sign: "M12 3.5 5 6v5.5c0 4.3 2.9 7.4 7 9 4.1-1.6 7-4.7 7-9V6zM12 3.5v17M5 11h14" },
  { id: "school", name: "The Grand School", kinds: ["ps"], land: ["A", "B", "C", "X1", "P"], ground: "#a08a5c", art: "towers",
    sign: "M12 6.5C10 5 7.5 4.5 4 4.5V18c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2V4.5c-3.5 0-6 .5-8 2zM12 6.5V20" },
  { id: "steel", name: "The Steel Crown", kinds: ["sf"], min: 2300, land: ["C", "D", "E", "F", "X1"], ground: "#7a6258", art: "peaks",
    sign: "M4 17.5 3 7.5l5 4 4-6.5 4 6.5 5-4-1 10zM4.5 20.5h15" },
];
const SIZE = 1000;                                            // the map's own units, a square
const PAINT = 1400;                                           // the picture's pixels a side (8 MB held while the map is open)
const NODE = { A: [90, 140], B: [330, 60], C: [520, 100], D: [720, 50], E: [920, 150], F: [950, 380], G: [900, 520], H: [960, 700], I: [880, 920], J: [640, 950],
  K: [480, 900], L: [300, 960], M: [100, 880], N: [50, 660], O: [110, 500], P: [60, 320], X1: [500, 350], X2: [480, 640] };
const ROUGH = 0.16, ROUGH_STEPS = 4;                          // how ragged a coast or a border is drawn, and how many times it is split
const TILT_DEG = 40, VIEW_MARGIN = 70, VIEW_TOP = 58;         // the table's tilt; room round the region shown; room above it for the furthest banners
const ROAD = { perRow: 4, inset: 46, room: 210, step: 4 };   // banners in a row across a region, how far they keep from its edge, and the width a row needs

/* the same wobble every time, and the same on both sides of a border: seeded by the two corners' names */
function seeded(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296; }
function edge(a, b) {
  const [p, q] = a < b ? [a, b] : [b, a], rnd = seeded(p + "|" + q); let pts = [NODE[p], NODE[q]];
  for (let k = 0; k < ROUGH_STEPS; k++) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], d = Math.hypot(x1 - x0, y1 - y0), o = (rnd() - .5) * 2 * d * ROUGH;
      out.push([(x0 + x1) / 2 - (y1 - y0) / d * o, (y0 + y1) / 2 + (x1 - x0) / d * o], pts[i]); }
    pts = out;
  }
  return a < b ? pts : pts.reverse();
}
export function outline(f) { const out = []; f.land.forEach((n, i) => out.push(...edge(n, f.land[(i + 1) % f.land.length]).slice(0, -1))); return out; }
function pathOf(pts) { return "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z"; }
function spanAt(pts, y) {                                     // the region's width at this height: [left, right], its widest stretch
  const xs = []; for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length]; if ((y0 <= y) !== (y1 <= y)) xs.push(x0 + (y - y0) / (y1 - y0) * (x1 - x0)); }
  xs.sort((a, b) => a - b); let best = null; for (let i = 0; i + 1 < xs.length; i += 2) if (!best || xs[i + 1] - xs[i] > best[1] - best[0]) best = [xs[i], xs[i + 1]];
  return best;
}
export function boxOf(pts) { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
/* Where a region's n banners stand: a road winding up it, the weakest at the bottom, the strongest at the top. */
export function places(f, n) {
  const pts = outline(f), [, y0, , y1] = boxOf(pts), rows = Math.max(1, Math.ceil(n / ROAD.perRow)), out = [];
  const wide = []; for (let y = y0 + ROAD.inset; y <= y1 - ROAD.inset / 2; y += ROAD.step) { const s = spanAt(pts, y); if (s && s[1] - s[0] >= 2 * ROAD.inset + ROAD.room) wide.push(y); }   // where the land is wide enough for a row
  const top = wide[0], low = wide[wide.length - 1];
  let left = n;
  for (let r = 0; r < rows; r++) {
    const inRow = Math.ceil(left / (rows - r)), y = rows === 1 ? (top + low) / 2 : low - (low - top) * r / (rows - 1);
    const [a, b] = spanAt(pts, y), x0 = a + ROAD.inset, x1 = b - ROAD.inset;
    for (let i = 0; i < inRow; i++) { const k = inRow === 1 ? .5 : i / (inRow - 1); out.push([x0 + (x1 - x0) * (r % 2 ? 1 - k : k), y]); }
    left -= inRow;
  }
  return out;
}
export function factionOf(o) { const kind = o.id.split("-")[0]; return FACTIONS.find((f) => f.kinds.includes(kind) && (f.max === undefined || o.rating <= f.max) && (f.min === undefined || o.rating >= f.min)) || null; }

/* ---------- the picture ---------- */
const INK = "rgba(58,36,18,";
function paint(shown) {
  const c = document.createElement("canvas"); c.width = c.height = PAINT; const g = c.getContext("2d"), rnd = seeded("iron ledger");
  g.scale(PAINT / SIZE, PAINT / SIZE);
  const sheet = g.createRadialGradient(500, 480, 120, 500, 500, 720); sheet.addColorStop(0, "#ecdcb4"); sheet.addColorStop(.7, "#dcc592"); sheet.addColorStop(1, "#a98650");
  g.fillStyle = sheet; g.fillRect(0, 0, SIZE, SIZE);
  for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() < .5 ? "rgba(90,60,25,.05)" : "rgba(255,245,215,.06)"; g.fillRect(rnd() * SIZE, rnd() * SIZE, 1 + rnd() * 14, 1 + rnd() * 2); }   // the paper's fibres
  for (let i = 0; i < 9; i++) { const x = rnd() * SIZE, y = rnd() * SIZE, r = 30 + rnd() * 90, s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, "rgba(110,72,30,.16)"); s.addColorStop(1, "rgba(110,72,30,0)"); g.fillStyle = s; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  const land = new Path2D(), whole = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P"], coast = [];
  whole.forEach((n, i) => coast.push(...edge(n, whole[(i + 1) % whole.length]).slice(0, -1))); land.addPath(new Path2D(pathOf(coast)));
  g.strokeStyle = INK + ".16)"; for (const w of [34, 22, 12]) { g.lineWidth = w; g.stroke(land); }                // the sea's lines along the coast
  for (const f of FACTIONS) {
    const p = new Path2D(pathOf(outline(f))), [x0, y0, x1, y1] = boxOf(outline(f));
    g.save(); g.clip(p); g.globalAlpha = .5; g.fillStyle = f.ground; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.globalAlpha = 1;
    const marks = { scrap: 16, trees: 46, lake: 1, hills: 26, towers: 9, peaks: 20 }[f.art], spots = [];
    for (let i = 0; i < marks; i++) spots.push([x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0)]);
    spots.sort((a, b) => a[1] - b[1]); for (const [x, y] of spots) ART[f.art](g, x, y, rnd, [x0, y0, x1, y1]);
    g.restore();
  }
  g.setLineDash([9, 7]); g.lineWidth = 2.2; g.strokeStyle = INK + ".6)"; for (const f of FACTIONS) g.stroke(new Path2D(pathOf(outline(f)))); g.setLineDash([]);
  g.lineWidth = 3.4; g.strokeStyle = INK + ".85)"; g.lineJoin = "round"; g.stroke(land);
  for (const f of FACTIONS) {                                 // each region's road, from its weakest to its strongest
    const road = places(f, (shown[f.id] || []).length); if (road.length < 2) continue;
    g.beginPath(); road.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineCap = "round"; g.lineJoin = "round";
    g.strokeStyle = "rgba(240,224,184,.75)"; g.lineWidth = 8; g.stroke(); g.setLineDash([3, 9]); g.strokeStyle = INK + ".8)"; g.lineWidth = 3.2; g.stroke(); g.setLineDash([]);
  }
  compass(g, 890, 830, 62);
  g.strokeStyle = INK + ".5)"; g.lineWidth = 3; g.strokeRect(16, 16, SIZE - 32, SIZE - 32); g.lineWidth = 1; g.strokeRect(25, 25, SIZE - 50, SIZE - 50);
  return c;
}
const peak = (g, x, y, h, dark) => {
  g.beginPath(); g.moveTo(x - h * .75, y); g.lineTo(x, y - h); g.lineTo(x + h * .75, y); g.closePath(); g.fillStyle = "rgba(226,205,160,.9)"; g.fill();
  g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + h * .75, y); g.lineTo(x + h * .12, y); g.lineTo(x - h * .1, y - h * .45); g.closePath(); g.fillStyle = dark; g.fill();
  g.beginPath(); g.moveTo(x - h * .75, y); g.lineTo(x, y - h); g.lineTo(x + h * .75, y); g.strokeStyle = INK + ".8)"; g.lineWidth = 2; g.stroke();
};
const ART = {
  peaks: (g, x, y, rnd) => peak(g, x, y, 34 + rnd() * 34, "rgba(84,52,40,.75)"),
  hills: (g, x, y, rnd) => peak(g, x, y, 16 + rnd() * 18, "rgba(96,72,48,.6)"),
  trees: (g, x, y, rnd) => { const r = 7 + rnd() * 6; g.fillStyle = "rgba(70,84,44,.75)"; g.beginPath(); g.arc(x, y - r, r, 0, 7); g.fill(); g.strokeStyle = INK + ".7)"; g.lineWidth = 1.3; g.stroke(); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 5); g.stroke(); },
  scrap: (g, x, y, rnd) => { g.strokeStyle = INK + ".6)"; g.lineWidth = 2; const r = 8 + rnd() * 9; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, r * .4, 0, 7); g.stroke();
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.beginPath(); g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a) * (r + 5), y + Math.sin(a) * (r + 5)); g.stroke(); } },
  towers: (g, x, y, rnd) => { const w = 13 + rnd() * 6, h = 30 + rnd() * 20; g.fillStyle = "rgba(232,214,172,.95)"; g.fillRect(x - w / 2, y - h, w, h); g.strokeStyle = INK + ".75)"; g.lineWidth = 1.8; g.strokeRect(x - w / 2, y - h, w, h);
    g.fillStyle = "rgba(120,48,36,.8)"; g.beginPath(); g.moveTo(x - w * .7, y - h); g.lineTo(x, y - h - w * 1.1); g.lineTo(x + w * .7, y - h); g.closePath(); g.fill(); g.stroke(); },
  lake: (g, x, y, rnd, [x0, y0, x1, y1]) => { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) * .34, ry = (y1 - y0) * .3; g.fillStyle = "rgba(92,128,140,.6)"; g.beginPath(); g.ellipse(cx, cy, rx, ry, .1, 0, 7); g.fill(); g.strokeStyle = INK + ".6)"; g.lineWidth = 2; g.stroke();
    g.strokeStyle = "rgba(235,240,236,.5)"; g.lineWidth = 2; for (let k = 0; k < 16; k++) { const a = rnd() * 7, d = Math.sqrt(rnd()) * .85, px = cx + Math.cos(a) * rx * d, py = cy + Math.sin(a) * ry * d; g.beginPath(); g.moveTo(px - 12, py); g.quadraticCurveTo(px, py - 5, px + 12, py); g.stroke(); } },
};
function compass(g, x, y, r) {
  g.save(); g.translate(x, y); g.strokeStyle = INK + ".7)"; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, r * .62, 0, 7); g.stroke();
  for (let k = 0; k < 8; k++) { const len = k % 2 ? r * .6 : r, w = r * (k % 2 ? .09 : .14); g.save(); g.rotate(k * Math.PI / 4); g.beginPath(); g.moveTo(0, -len); g.lineTo(w, 0); g.lineTo(0, 0); g.closePath(); g.fillStyle = INK + ".85)"; g.fill(); g.beginPath(); g.moveTo(0, -len); g.lineTo(-w, 0); g.lineTo(0, 0); g.closePath(); g.fillStyle = "rgba(240,224,184,.9)"; g.fill(); g.stroke(); g.restore(); }
  g.restore();
}

/* ---------- on the table ---------- */
/* shown: { faction id: its opponents, weakest first }. onPick(opponent), onFaction(id). Returns { show(faction id, opponent id) }. */
export function mountMap(box, { shown, portrait, esc, beaten, onPick, onFaction }) {
  box.innerHTML = `<div class="wm-plane"><svg class="wm-lands" viewBox="0 0 ${SIZE} ${SIZE}" aria-hidden="true">${FACTIONS.map((f) => `<path data-land="${f.id}" d="${pathOf(outline(f))}"/>`).join("")}</svg><div class="wm-spot"></div><div class="wm-flags"></div></div>`;
  const plane = box.querySelector(".wm-plane"), flags = box.querySelector(".wm-flags"), spot = box.querySelector(".wm-spot"); plane.style.width = plane.style.height = SIZE + "px";
  plane.prepend(paint(shown)); let now = "", at = "", scale = 1;
  const frame = (f) => {
    const [x0, y0, x1, y1] = boxOf(outline(f)), w = box.clientWidth, h = box.clientHeight, t = TILT_DEG * Math.PI / 180; if (!w || !h) return;
    scale = Math.min(w / (x1 - x0 + VIEW_MARGIN), (h - VIEW_TOP) / ((y1 - y0) * Math.cos(t)));
    plane.style.transform = `translate(${w / 2}px, ${h / 2 + VIEW_TOP / 2}px) rotateX(${TILT_DEG}deg) scale3d(${scale.toFixed(3)}, ${scale.toFixed(3)}, ${scale.toFixed(3)}) translate(${(-(x0 + x1) / 2).toFixed(1)}px, ${(-(y0 + y1) / 2).toFixed(1)}px)`;
    plane.style.setProperty("--wm-up", `rotateX(${-TILT_DEG}deg) scale3d(${(1 / scale).toFixed(3)}, ${(1 / scale).toFixed(3)}, 1)`);
  };
  const light = () => { for (const b of flags.children) b.classList.toggle("on", b.dataset.id === at); const b = flags.querySelector(".on"); spot.hidden = !b; if (b) { spot.style.left = b.style.left; spot.style.top = b.style.top; } };
  const show = (id, opp) => {
    const f = FACTIONS.find((x) => x.id === id), list = shown[id] || []; at = opp;
    if (id !== now) {
      now = id; for (const p of box.querySelectorAll("[data-land]")) p.classList.toggle("on", p.dataset.land === id);
      const spots = places(f, list.length);
      flags.innerHTML = list.map((o, i) => `<button type="button" class="wm-flag${i === list.length - 1 && list.length > 1 ? " boss" : ""}${beaten(o) ? " beaten" : ""}" data-id="${esc(o.id)}" style="left:${spots[i][0].toFixed(0)}px;top:${spots[i][1].toFixed(0)}px" aria-label="${esc(`${o.name}, ${o.rating}`)}">${portrait(o, 44)}<i>${o.rating}</i></button>`).join("");
      frame(f);
    }
    light();
  };
  flags.onclick = (e) => { const b = e.target.closest(".wm-flag"); if (b) onPick((shown[now] || []).find((o) => o.id === b.dataset.id)); };
  let from = null;                                            // a swipe across the map: the next region
  box.addEventListener("pointerdown", (e) => { from = e.isPrimary ? [e.clientX, e.clientY] : null; });
  box.addEventListener("pointerup", (e) => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; from = null; if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < 2 * Math.abs(dy)) return;
    const order = FACTIONS.filter((f) => (shown[f.id] || []).length).map((f) => f.id), i = order.indexOf(now); onFaction(order[(i + (dx < 0 ? 1 : order.length - 1)) % order.length]); });
  const ro = new ResizeObserver(() => { if (!box.isConnected) { ro.disconnect(); return; } if (now) frame(FACTIONS.find((f) => f.id === now)); }); ro.observe(box);
  return { show };
}
const SWIPE_PX = 50;
