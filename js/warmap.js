/* 1.28.0 — from Iron Ledger v8.82–v8.85 (his son's app): the war map on his son's own picture (img/warmap.jpg), as in the app. */
/* v8.82 — the war map (his research 10 Dec 14:43: "the opponent selector exists … as a spread-out parchment war map on a wooden table";
   the pick-an-opponent screens "like a real game"): his own picture of the land (warmap.jpg, 10 Dec 20:16), its six regions, the roads and
   the standing banners, laid back on the table by the browser. Only the region shown has banners, so the phone holds at most one region's
   portraits. The portraits are his too. */

/* A region: which opponents live there (their id's first part), its land (borders below), its sign (a 24-grid drawing), where its name goes. */
export const FACTIONS = [
  { id: "scrap", name: "The Scrapyard", kinds: ["weak"], land: ["south", "scrapCoast", "-west2"], mark: [620, 1600],
    sign: "M14.5 6.5a4 4 0 0 1-5 5L5 16a1.8 1.8 0 0 0 2.6 2.6l4.5-4.5a4 4 0 0 0 5-5l-2.4 2.4-2.4-.6-.6-2.4z" },
  { id: "town", name: "The Townsfolk", kinds: ["maia"], land: ["east2", "townCoast", "-south"], mark: [1450, 1600],
    sign: "M4 11.5 12 5l8 6.5M6 10.5V19h12v-8.5M10.5 19v-4.5h3V19" },
  { id: "mirror", name: "The Mirror Court", kinds: ["mirror", "m3"], land: ["west2", "mirrorCoast", "-west1", "spine"], mark: [560, 1120],
    sign: "M12 3.5c3 0 5 2.7 5 6s-2 6-5 6-5-2.7-5-6 2-6 5-6zM12 15.5V20M8.5 20.5h7M9.8 7.5c.4-1 1.1-1.6 2-1.8" },
  { id: "iron", name: "The Iron March", kinds: ["sf"], max: 2299, land: ["east1", "ironCoast", "-east2", "-spine"], mark: [1440, 1050],
    sign: "M12 3.5 5 6v5.5c0 4.3 2.9 7.4 7 9 4.1-1.6 7-4.7 7-9V6zM12 3.5v17M5 11h14" },
  { id: "school", name: "The Grand School", kinds: ["ps"], land: ["west1", "schoolCoast", "-north"], mark: [560, 610],
    sign: "M12 6.5C10 5 7.5 4.5 4 4.5V18c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2V4.5c-3.5 0-6 .5-8 2zM12 6.5V20" },
  { id: "steel", name: "The Steel Crown", kinds: ["sf"], min: 2300, land: ["north", "steelCoast", "-east1"], mark: [1390, 590],
    sign: "M4 17.5 3 7.5l5 4 4-6.5 4 6.5 5-4-1 10zM4.5 20.5h15" },
];
const SIZE = 1000;                                            // the map's own units, a square
const MAP_PICTURE = "img/warmap.jpg";                 // his son's own picture (the page's folder, not the site root)
const LEAN_DEG = 24, VIEW_MARGIN = 70, VIEW_TOP = 58;         // how far the table leans back; room round the region shown; room above it for the furthest banners
const ROAD = { perRow: 4, inset: 46, room: 210, step: 4 };   // banners in a row across a region, how far they keep from its edge, and the width a row needs
/* The borders, read off his picture (PICTURE units a side): the mountains between the regions, and the coast. Two regions share each border. */
const PICTURE = 1932;
const X1 = [985, 700], X2 = [940, 1135], WEST1 = [380, 722], WEST2 = [335, 1205], EAST1 = [1580, 712], EAST2 = [1545, 1212], NORTH = [1195, 315], SOUTH = [890, 1755];
const BORDER = {
  north: [X1, [1030, 590], [1045, 480], [1030, 415], [1120, 350], NORTH], south: [X2, [1015, 1210], [1070, 1300], [1060, 1440], [1040, 1560], [960, 1650], SOUTH],
  spine: [X1, [925, 790], [985, 890], [965, 1010], X2], west1: [X1, [890, 750], [820, 715], [720, 690], [600, 672], [500, 712], WEST1], west2: [X2, [850, 1115], [750, 1140], [650, 1175], [560, 1205], WEST2],
  east1: [X1, [1080, 668], [1190, 648], [1330, 670], [1450, 676], EAST1], east2: [X2, [1040, 1085], [1140, 1135], [1280, 1165], [1400, 1195], EAST2],
  schoolCoast: [WEST1, [310, 680], [320, 620], [210, 590], [155, 550], [220, 470], [320, 450], [340, 390], [220, 260], [250, 205], [400, 240], [480, 220], [490, 290], [580, 330], [640, 330], [740, 290], [750, 220], [860, 205], [1000, 260], [1060, 210], [1165, 200], [1120, 270], NORTH],
  steelCoast: [NORTH, [1290, 250], [1410, 198], [1480, 265], [1540, 265], [1640, 320], [1720, 400], [1690, 500], [1700, 580], [1560, 660], EAST1],
  ironCoast: [EAST1, [1650, 742], [1720, 728], [1740, 830], [1780, 960], [1700, 1110], [1600, 1128], [1500, 1130], EAST2],
  townCoast: [EAST2, [1610, 1260], [1630, 1320], [1720, 1340], [1760, 1390], [1660, 1480], [1680, 1580], [1580, 1605], [1510, 1660], [1440, 1600], [1350, 1580], [1170, 1625], [1150, 1690], [1000, 1762], SOUTH],
  scrapCoast: [SOUTH, [840, 1762], [830, 1680], [800, 1590], [680, 1590], [650, 1655], [500, 1660], [390, 1580], [390, 1480], [270, 1410], [300, 1320], [360, 1240], WEST2],
  mirrorCoast: [WEST2, [330, 1160], [370, 1085], [270, 1070], [180, 990], [145, 920], [200, 830], [330, 800], WEST1],
};
/* A region's land: its borders end to end ("-": taken the other way round). */
export function outline(f) { const out = []; for (const n of f.land) out.push(...(n[0] === "-" ? [...BORDER[n.slice(1)]].reverse() : BORDER[n]).slice(0, -1)); return out.map(([x, y]) => [x * SIZE / PICTURE, y * SIZE / PICTURE]); }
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

/* ---------- on the table ---------- */
/* shown: { faction id: its opponents, weakest first }. onPick(opponent), onFaction(id).
   Returns { show(faction id, opponent id), whole() }: one region with its banners, or the whole map with the regions' names. */
export function mountMap(box, { shown, portrait, esc, beaten, onPick, onFaction }) {
  const lands = FACTIONS.filter((f) => (shown[f.id] || []).length);
  box.innerHTML = `<div class="wm-plane"><img src="${MAP_PICTURE}" alt="" decoding="async" draggable="false"><svg class="wm-lands" viewBox="0 0 ${SIZE} ${SIZE}" aria-hidden="true">${lands.map((f) => `<path data-land="${f.id}" d="${pathOf(outline(f))}"/>`).join("")}<path class="wm-road"/></svg>
    <div class="wm-spot"></div><div class="wm-flags"></div><div class="wm-names">${lands.map((f) => `<button type="button" data-land="${f.id}" style="left:${f.mark[0] / PICTURE * SIZE}px;top:${f.mark[1] / PICTURE * SIZE}px">${f.name.replace("The ", "")}</button>`).join("")}</div></div>`;
  const plane = box.querySelector(".wm-plane"), flags = box.querySelector(".wm-flags"), spot = box.querySelector(".wm-spot"), road = box.querySelector(".wm-road"); plane.style.width = plane.style.height = SIZE + "px";
  let now = "", at = "", wide = false;
  const frame = () => {
    const f = FACTIONS.find((x) => x.id === now), [x0, y0, x1, y1] = wide || !f ? WHOLE : boxOf(outline(f)), w = box.clientWidth, h = box.clientHeight, t = LEAN_DEG * Math.PI / 180; if (!w || !h) return;
    const top = wide ? 0 : VIEW_TOP, room = wide ? 0 : VIEW_MARGIN, scale = Math.min(w / (x1 - x0 + room), (h - top) / ((y1 - y0) * Math.cos(t)));
    plane.style.transform = `translate(${w / 2}px, ${h / 2 + top / 2}px) rotateX(${LEAN_DEG}deg) scale3d(${scale.toFixed(3)}, ${scale.toFixed(3)}, ${scale.toFixed(3)}) translate(${(-(x0 + x1) / 2).toFixed(1)}px, ${(-(y0 + y1) / 2).toFixed(1)}px)`;
    plane.style.setProperty("--wm-up", `rotateX(${-LEAN_DEG}deg) scale3d(${(1 / scale).toFixed(3)}, ${(1 / scale).toFixed(3)}, 1)`); box.classList.toggle("whole", wide);
  };
  const light = () => { for (const b of flags.children) b.classList.toggle("on", b.dataset.id === at); const b = flags.querySelector(".on"); spot.hidden = !b; if (b) { spot.style.left = b.style.left; spot.style.top = b.style.top; } };
  const show = (id, opp) => {
    const list = shown[id] || []; at = opp;
    if (id !== now || wide) {
      now = id; wide = false; for (const p of box.querySelectorAll("path[data-land]")) p.classList.toggle("on", p.dataset.land === id);
      const spots = places(FACTIONS.find((x) => x.id === id), list.length);
      road.setAttribute("d", spots.length > 1 ? "M" + spots.map(([x, y]) => `${x.toFixed(0)} ${y.toFixed(0)}`).join("L") : "");
      flags.innerHTML = list.map((o, i) => `<button type="button" class="wm-flag${i === list.length - 1 && list.length > 1 ? " boss" : ""}${beaten(o) ? " beaten" : ""}" data-id="${esc(o.id)}" style="left:${spots[i][0].toFixed(0)}px;top:${spots[i][1].toFixed(0)}px" aria-label="${esc(`${o.persona || o.name}, ${o.rating}`)}">${portrait(o, 44)}<i>${o.rating}</i></button>`).join("");
      frame();
    }
    light();
  };
  let from = null, swiped = false;                            // a swipe across the map: the next region
  box.onclick = (e) => {
    if (swiped) { swiped = false; return; }
    const b = e.target.closest(".wm-flag"), land = e.target.closest("[data-land]");
    if (b) onPick((shown[now] || []).find((o) => o.id === b.dataset.id)); else if (land && (wide || land.dataset.land !== now)) onFaction(land.dataset.land);
  };
  box.addEventListener("pointerdown", (e) => { swiped = false; from = e.isPrimary ? [e.clientX, e.clientY] : null; });
  box.addEventListener("pointerup", (e) => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; from = null; if (wide || Math.abs(dx) < SWIPE_PX || Math.abs(dx) < 2 * Math.abs(dy)) return;
    const order = lands.map((f) => f.id), i = order.indexOf(now); swiped = true; onFaction(order[(i + (dx < 0 ? 1 : order.length - 1)) % order.length]); });
  const ro = new ResizeObserver(() => { if (!box.isConnected) { ro.disconnect(); return; } if (now) frame(); }); ro.observe(box);
  return { show, whole: () => { wide = true; frame(); } };
}
const SWIPE_PX = 50;
const WHOLE = [35, 45, 965, 965];                             // the whole map, its torn edges past the frame
