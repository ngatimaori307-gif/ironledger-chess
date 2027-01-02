/* 1.31.0 — from Iron Ledger v8.82–v9.50 (his son's app): the war map on his son's own picture (img/warmap.jpg). It fills the screen and is moved
   like any map: a finger drags it, two pinch it, a flick carries on, a tap on a land flies there. The opponents stand on the land as paper pieces
   cut from his son's portraits, on a road from the weakest to the strongest that turns gold as he beats them; his own fighter stands by the next one
   and walks on when it falls. The land round the one shown goes dim; the volcano smokes, clouds and birds pass (never with Moving pieces off).
   Only transforms and opacity move, and only one land's pieces are on the page, for a phone's graphics. No imports here. */

/* A land: which opponents live there (their id's first part), its ground (borders below), its emblem (emblems.js), the colour of its light, where its name is written on the whole map. */
export const FACTIONS = [
  { id: "scrap", name: "The Scrapyard", kinds: ["weak"], land: ["south", "scrapCoast", "-west2"], mark: [640, 1625], emblem: "wrench", tone: "#FF8A3C" },
  { id: "town", name: "The Townsfolk", kinds: ["maia"], land: ["east2", "townCoast", "-south"], mark: [1370, 1275], emblem: "home", tone: "#FFD078" },
  { id: "mirror", name: "The Mirror Court", kinds: ["mirror", "m3"], land: ["west2", "mirrorCoast", "-west1", "spine"], mark: [600, 1125], emblem: "mirror", tone: "#B8C8FF" },
  { id: "iron", name: "The Iron March", kinds: ["sf"], max: 2299, land: ["east1", "ironCoast", "-east2", "-spine"], mark: [1370, 815], emblem: "shield", tone: "#FFB060" },
  { id: "school", name: "The Grand School", kinds: ["ps"], land: ["west1", "schoolCoast", "-north"], mark: [600, 630], emblem: "book", tone: "#FFDC90" },
  { id: "steel", name: "The Steel Crown", kinds: ["sf"], min: 2300, land: ["north", "steelCoast", "-east1"], mark: [1390, 575], emblem: "crown", tone: "#FF5A28" },
];
const SIZE = 1000;                                            // the map's own units, a square
const MAP_PICTURE = "img/warmap.jpg";                 // his son's own picture (the page's folder, not the site root)
const LEAN = { land: 27, whole: 6 }, VIEW_MARGIN = 56, VIEW_TOP = { land: 74, whole: 94 };   // how far the table leans back (degrees), in a land and over the whole map; room round the land shown; room above it for the land's name and the furthest pieces
const ROAD = { perRow: 4, inset: 46, room: 210, step: 4 };   // pieces in a row across a land, how far they keep from its edge, and the width a row needs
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
  let left = n, below = null;
  for (let r = 0; r < rows; r++) {
    const inRow = Math.ceil(left / (rows - r)), y = rows === 1 ? (top + low) / 2 : low - (low - top) * r / (rows - 1);
    const [a, b] = spanAt(pts, y), xs = rowOf(inRow, a + ROAD.inset, b - ROAD.inset, below); below = xs;
    for (let i = 0; i < inRow; i++) out.push([xs[r % 2 ? inRow - 1 - i : i], y]);
    left -= inRow;
  }
  return out;
}
/* 1.32.0: a row stands in the gaps of the row before it (nearer to him), so nobody's head hides another's rating: of the ways to space n pieces between x0 and x1,
   the one that leaves the most room to those below, and to each other. */
const ROW = { tight: .62, tries: 10, wide: .4 };             // how close pieces may move up (of the widest spacing), how finely it is tried, what their own spacing counts for
function rowOf(n, x0, x1, below) {
  const most = n > 1 ? (x1 - x0) / (n - 1) : 0; let best = null;
  for (let a = ROW.tries; a >= 0; a--) { const gap = most * (ROW.tight + (1 - ROW.tight) * a / ROW.tries), slack = x1 - x0 - gap * (n - 1);
    for (let b = 0; b <= ROW.tries; b++) { const xs = Array.from({ length: n }, (_, i) => x0 + slack * (n === 1 && !below ? .5 : b / ROW.tries) + gap * i);
      const score = (below ? Math.min(...xs.map((x) => Math.min(...below.map((o) => Math.abs(x - o))))) : 0) + ROW.wide * gap; if (!best || score > best[0] + 1e-6) best = [score, xs]; } }
  return best[1];
}
export function factionOf(o) { const kind = o.id.split("-")[0]; return FACTIONS.find((f) => f.kinds.includes(kind) && (f.max === undefined || o.rating <= f.max) && (f.min === undefined || o.rating >= f.min)) || null; }

/* A line drawn smoothly through these points (Catmull and Rom's curve), closed or open. */
export function curve(pts, closed) {
  const n = pts.length, at = (i) => (closed ? pts[(i + n) % n] : pts[Math.min(n - 1, Math.max(0, i))]); if (n < 2) return ""; let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)], k = 1 / 6;
    d += `C${(b[0] + (c[0] - a[0]) * k).toFixed(1)} ${(b[1] + (c[1] - a[1]) * k).toFixed(1)} ${(c[0] - (e[0] - b[0]) * k).toFixed(1)} ${(c[1] - (e[1] - b[1]) * k).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`; }
  return d + (closed ? "Z" : "");
}

/* ---------- on the table ---------- */
const CAM = { fly: 720, settle: 380, near: 3.2, out: .72, tap: 9, carry: 170 };   // ms of a flight to a land and of a settling; how close it can be brought (× the land's own view); pinched under this share of it: the whole map; a finger that moved less (px) is a tap; a flick carries on this many ms
const PIECE = { least: 50, most: 78, share: 1.12 };           // px: a paper piece as wide as the room between two on the road, and a little more
const WHOLE = [35, 45, 965, 965];                             // the whole map, its torn edges past the frame
const VEIL = { px: 250, dark: "rgba(18, 10, 5, .60)", soft: [30, 20, 11, 0] };   // the dark over the other lands: drawn small and enlarged, so its edge is soft without a blur; the widths of its soft edge
const LIFE = `<i class="wl-glow"></i>${"<i class=\"wl-smoke\"></i>".repeat(4)}${[[697, 188], [712, 205], [727, 190], [741, 214], [689, 221]].map(([x, y]) => `<i class="wl-lamp" style="left:${x}px;top:${y}px"></i>`).join("")}<i class="wl-cloud"></i><i class="wl-cloud"></i><i class="wl-cloud"></i>
  <svg class="wl-birds" viewBox="0 0 90 44" aria-hidden="true"><path d="M4 20q8-9 14 0q7-9 14 0"/><path d="M38 9q7-8 12 0q6-8 12 0"/><path d="M56 31q6-7 10 0q5-7 10 0"/></svg>`;
/* shown: { land id: its opponents, weakest first }. Handed in by the page: esc, beaten(o), label(o), emblem(name) → HTML, piece(canvas, o) draws one, me: his fighter's picture.
   Returns { show(land id, opponent id), whole(), step(by) }. onPick(opponent), onLand(id), onWhole() are called for what is done on the map itself. */
export function mountMap(box, { shown, esc, beaten, label, emblem, piece, me, still, onPick, onLand, onWhole }) {
  const lands = FACTIONS.filter((f) => (shown[f.id] || []).length), shape = Object.fromEntries(lands.map((f) => [f.id, outline(f)])), won = (id) => shown[id].filter(beaten).length;
  box.innerHTML = `<div class="wm-plane"><img src="${MAP_PICTURE}" alt="" decoding="async" draggable="false">${still ? "" : `<div class="wm-life" aria-hidden="true">${LIFE}</div>`}<canvas class="wm-veil" width="${VEIL.px}" height="${VEIL.px}"></canvas>
    <svg class="wm-lands" viewBox="0 0 ${SIZE} ${SIZE}" aria-hidden="true">${lands.map((f) => `<path data-land="${f.id}" d="${curve(shape[f.id], true)}"/>`).join("")}<path class="wm-road"/><path class="wm-road gone"/></svg>
    <div class="wm-spot"></div><div class="wm-flags"></div><div class="wm-names">${lands.map((f) => `<button type="button" class="wm-pin${won(f.id) === shown[f.id].length ? " held" : ""}" data-land="${f.id}" style="left:${(f.mark[0] / PICTURE * SIZE).toFixed(0)}px;top:${(f.mark[1] / PICTURE * SIZE).toFixed(0)}px"><b>${f.name.replace("The ", "")}</b><i>${won(f.id)} of ${shown[f.id].length}</i></button>`).join("")}</div></div>`;
  const q = (s) => box.querySelector(s), plane = q(".wm-plane"), flags = q(".wm-flags"), spot = q(".wm-spot"), veil = q(".wm-veil").getContext("2d"); plane.style.width = plane.style.height = SIZE + "px";
  let now = "", at = "", wide = false, home = { x: SIZE / 2, y: SIZE / 2, z: 1 }, cam = { ...home };
  const lean = () => (wide ? LEAN.whole : LEAN.land), flat = () => Math.cos(lean() * Math.PI / 180);
  const lay = (ms) => {                                       // the table under the camera
    const { x, y, z } = cam, w = box.clientWidth, h = box.clientHeight, drop = (wide ? VIEW_TOP.whole : VIEW_TOP.land) / 2; plane.style.transition = ms && !still ? `transform ${ms}ms cubic-bezier(.22, .72, .2, 1)` : "none";
    plane.style.transform = `translate(${w / 2}px, ${(h / 2 + drop).toFixed(1)}px) rotateX(${lean()}deg) scale3d(${z.toFixed(4)}, ${z.toFixed(4)}, ${z.toFixed(4)}) translate(${(-x).toFixed(1)}px, ${(-y).toFixed(1)}px)`;
    plane.style.setProperty("--wm-up", `rotateX(${-lean()}deg) scale3d(${(1 / z).toFixed(4)}, ${(1 / z).toFixed(4)}, 1)`);
  };
  const frame = (ms) => {                                     // the land (or the whole map) as large as the window lets it be
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; const [x0, y0, x1, y1] = wide || !now ? WHOLE : boxOf(shape[now]), room = wide ? 0 : VIEW_MARGIN, top = wide ? VIEW_TOP.whole : VIEW_TOP.land;
    home = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Math.min(w / (x1 - x0 + room), (h - top) / ((y1 - y0) * flat())) }; cam = { ...home }; box.classList.toggle("whole", wide); lay(ms);
  };
  const keep = () => {                                        // never past the map's edge, never closer than it can be read
    const w = box.clientWidth, h = box.clientHeight, low = home.z * (wide ? 1 : CAM.out * .8); cam.z = Math.min(home.z * CAM.near, Math.max(low, cam.z));
    const hold = (v, half, a, b) => (2 * half >= b - a ? (a + b) / 2 : Math.min(b - half, Math.max(a + half, v))); cam.x = hold(cam.x, w / 2 / cam.z, 0, SIZE); cam.y = hold(cam.y, h / 2 / (cam.z * flat()), 0, SIZE);
  };
  const dim = () => {
    const k = VEIL.px / SIZE, g = veil; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, VEIL.px, VEIL.px); if (wide || !now) return; g.setTransform(k, 0, 0, k, 0, 0); g.globalCompositeOperation = "source-over"; g.fillStyle = VEIL.dark; g.fillRect(0, 0, SIZE, SIZE);
    const p = new Path2D(curve(shape[now], true)); g.globalCompositeOperation = "destination-out"; g.lineJoin = "round"; for (const w of VEIL.soft) { g.globalAlpha = w ? .32 : 1; if (w) { g.lineWidth = w; g.stroke(p); } else g.fill(p); } g.globalAlpha = 1;
  };
  const stand = (b) => b && [parseFloat(b.style.left), parseFloat(b.style.top)];
  const light = () => { let on = null; for (const b of flags.querySelectorAll(".wm-flag")) { const is = b.dataset.id === at; b.classList.toggle("on", is); b.setAttribute("aria-pressed", String(is)); if (is) on = b; } spot.hidden = !on; if (on) { spot.style.left = on.style.left; spot.style.top = on.style.top; } };
  const next = (list) => { const i = list.findIndex((o) => !beaten(o)); return i < 0 ? list.length : i; };   // where his road has got to
  const march = (id, list, spots) => {                        // his own fighter by the next opponent; if one has fallen since he last looked, he walks on from there
    if (!me) return; const i = Math.min(next(list), list.length - 1), key = "ilc-road-" + id, beside = (j) => [spots[j][0] - 26 / home.z, spots[j][1] + 12 / home.z]; let was = i; try { const v = localStorage.getItem(key); if (v !== null) was = Math.min(+v, i); localStorage.setItem(key, String(i)); } catch { /* no storage */ }
    const el = document.createElement("img"); el.className = "wm-me"; el.src = me; el.alt = ""; const go = (j) => { const [x, y] = beside(j); el.style.left = x.toFixed(0) + "px"; el.style.top = y.toFixed(0) + "px"; }; go(was); flags.append(el);
    if (was !== i) setTimeout(() => { el.classList.add("walk"); go(i); setTimeout(() => el.classList.remove("walk"), 1500); }, still ? 0 : CAM.fly + 200);
  };
  const show = (id, opp) => {
    const list = shown[id] || [], fresh = id !== now || wide; at = opp;
    if (fresh) {
      now = id; wide = false; for (const p of box.querySelectorAll("path[data-land]")) p.classList.toggle("on", p.dataset.land === id);
      const spots = places(FACTIONS.find((x) => x.id === id), list.length), done = next(list); frame(CAM.fly); dim();
      let near = Infinity; for (let i = 1; i < spots.length; i++) near = Math.min(near, Math.hypot(spots[i][0] - spots[i - 1][0], spots[i][1] - spots[i - 1][1])); flags.style.setProperty("--piece", Math.round(Math.min(PIECE.most, Math.max(PIECE.least, near * home.z * PIECE.share))) + "px");
      q(".wm-road").setAttribute("d", curve(spots)); q(".wm-road.gone").setAttribute("d", done > 1 ? curve(spots.slice(0, Math.min(done + 1, spots.length))) : "");
      flags.innerHTML = list.map((o, i) => `<button type="button" class="wm-flag${i === list.length - 1 && list.length > 1 ? " boss" : ""}${beaten(o) ? " beaten" : ""}" data-id="${esc(o.id)}" style="left:${spots[i][0].toFixed(0)}px;top:${spots[i][1].toFixed(0)}px;--i:${i}" aria-label="${esc(label(o))}"><span class="wm-piece"><canvas width="2" height="2"></canvas></span><i>${o.rating}</i></button>`).join("");
      for (const b of flags.querySelectorAll(".wm-flag")) { const o = list.find((x) => x.id === b.dataset.id); piece(b.querySelector(".wm-piece"), o); }
      march(id, list, spots);
    }
    light(); return fresh;
  };
  const whole = () => { wide = true; now = now || (lands[0] && lands[0].id) || ""; dim(); frame(CAM.fly); };

  /* the fingers: one drags, two pinch, a flick carries on; pinched far enough out of a land: the whole map; pinched into the whole map: the land in the middle */
  const down = new Map(); let moved = false, last = null, speed = [0, 0], span = 0;
  const landAt = (cx, cy) => { const e = document.elementFromPoint(cx, cy), p = e && e.closest("[data-land]"); return p && box.contains(p) ? p.dataset.land : ""; };
  const mid = () => { const p = [...down.values()]; return p.length > 1 ? [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2] : p[0]; }, gap = () => { const p = [...down.values()]; return p.length > 1 ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : 0; };
  const zoomAt = (k, cx, cy) => { const r = box.getBoundingClientRect(), dx = cx - r.left - r.width / 2, dy = (cy - r.top - r.height / 2) / flat(), z = cam.z; cam.z = Math.min(home.z * CAM.near, z * k); cam.x += dx / z - dx / cam.z; cam.y += dy / z - dy / cam.z; };
  box.addEventListener("pointerdown", (e) => { down.set(e.pointerId, [e.clientX, e.clientY]); if (down.size === 1) moved = false; last = [...mid(), performance.now()]; span = gap(); speed = [0, 0]; });
  box.addEventListener("pointermove", (e) => {
    if (!down.has(e.pointerId)) return; down.set(e.pointerId, [e.clientX, e.clientY]); const [x, y] = mid(), t = performance.now(), dx = x - last[0], dy = y - last[1];
    if (!moved && down.size === 1 && Math.hypot(dx, dy) < CAM.tap) return; if (!moved) { moved = true; box.classList.add("held"); try { box.setPointerCapture(e.pointerId); } catch { /* the finger has gone */ } }
    if (down.size > 1 && span) { zoomAt(gap() / span, x, y); span = gap(); } cam.x -= dx / cam.z; cam.y -= dy / (cam.z * flat()); const dt = Math.max(1, t - last[2]); speed = [.6 * speed[0] + .4 * dx / dt, .6 * speed[1] + .4 * dy / dt]; last = [x, y, t]; keep(); lay(0);
  });
  const up = (e) => {
    if (!down.delete(e.pointerId)) return; if (down.size) { last = [...mid(), performance.now()]; span = 0; return; } box.classList.remove("held"); if (!moved) return;
    if (!wide && cam.z < home.z * CAM.out) { onWhole(); return; }
    if (wide && cam.z > home.z * 1.9) { const r = box.getBoundingClientRect(), id = landAt(r.left + r.width / 2, r.top + r.height / 2); if (id) { onLand(id); return; } }
    if (performance.now() - last[2] < 60) { cam.x -= speed[0] * CAM.carry / cam.z; cam.y -= speed[1] * CAM.carry / (cam.z * flat()); } keep(); lay(CAM.settle);
  };
  box.addEventListener("pointerup", up); box.addEventListener("pointercancel", up);
  box.addEventListener("wheel", (e) => { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); if (!wide && cam.z < home.z * CAM.out) { onWhole(); return; } keep(); lay(120); }, { passive: false });
  /* 1.32.0: whom a finger means. Each man's box is a square, larger than he is, and those in front lie over the ratings and heads behind them: a tap on a rating chose the man
     before it. A rating is its own man's; else, of the men under the finger, the one whose middle is nearest. */
  const manAt = (x, y, first) => {
    if (!first) return null; let near = first, least = Infinity;
    for (const b of flags.querySelectorAll(".wm-flag")) {
      const l = b.querySelector("i").getBoundingClientRect(), r = b.getBoundingClientRect(); if (x > l.left - 3 && x < l.right + 3 && y > l.top - 2 && y < l.bottom + 4) return b;
      const d = Math.hypot(x - (r.left + r.right) / 2, y - (r.top + .45 * r.height)); if (x > r.left && x < r.right && y > r.top && y < r.bottom && d < least) { least = d; near = b; }
    }
    return near;
  };
  box.onclick = (e) => {
    if (moved) { moved = false; return; } const b = manAt(e.clientX, e.clientY, e.target.closest(".wm-flag")), land = e.target.closest("[data-land]");
    if (b) onPick((shown[now] || []).find((o) => o.id === b.dataset.id)); else if (land && (wide || land.dataset.land !== now)) onLand(land.dataset.land);
  };
  const ro = new ResizeObserver(() => { if (!box.isConnected) { ro.disconnect(); return; } if (now) frame(0); }); ro.observe(box);
  return { show, whole, step: (by) => { const order = lands.map((f) => f.id), i = order.indexOf(now); onLand(order[(i + by + order.length) % order.length]); } };
}
