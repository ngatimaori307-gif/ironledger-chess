/* 1.26.0: Play the Computer on the war map (Iron Ledger v8.82), every opponent open from the start; "Show as a list" is the list it was.
   Play the Computer: pick an opponent by name and rating, pick a colour, start. Four kinds, one list at a time: Maia-3 and Maia
   (they play like people at their rating), Stockfish, and Stockfish with a style (js/personality.js). */
import { OPPONENTS, MAIA_OPPONENTS, MAIA3_OPPONENTS, STYLED_OPPONENTS, ALL_OPPONENTS } from "../config.js";
import { settings, saveSettings, setCurrent, games } from "../store.js";
import { FACTIONS, factionOf, mountMap } from "../warmap.js";
import { portrait } from "../portraits.js";
import { colorPicker, pickColor, esc } from "./ui.js";
import { go } from "../app.js";

const KINDS = [
  ["m3", "Maia-3", "Maia-3 plays the moves people at that rating play, mistakes and all — one network for every rating, the newest. The first game downloads it (10 MB), once."],
  ["maia", "Maia", "The first Maia: a network for each rating, small and quick."],
  ["sf", "Stockfish", ""],
  ["ps", "Styled", "Stockfish with a style: among its best moves it picks the one that suits it — checks and sacrifices, the centre and sound pawns, or a safe king. The rating is approximate."],
];
const kindOf = (o) => (o.style ? "ps" : o.m3 ? "m3" : o.maia ? "maia" : "sf");

export function render(v, arg) { (arg === "list" ? list : warMap)(v); }
function begin(oppId, col) {
  settings.lastOpp = oppId; settings.lastColor = col; saveSettings();
  setCurrent({ mode: "computer", me: pickColor(col), oppId, moves: [], startedAt: Date.now(), ladder: false });
  go("#game/resume");
}
/* what he has done against each opponent, from his saved games: { id: { win, loss, draw } } */
export function recordOf(all) {
  const out = {}; for (const g of all) if (g.mode === "computer" && g.oppId && !g.takebacks && ["win", "loss", "draw"].includes(g.mine)) (out[g.oppId] ||= { win: 0, loss: 0, draw: 0 })[g.mine]++;
  return out;
}
const SAYS = { m3: (o) => `Moves people at ${o.rating} choose`, maia: (o) => `Moves people at ${o.rating} choose`, weak: () => "Stockfish, weakened a lot", sf: () => "Stockfish at this rating", ps: (o) => `Stockfish, ${o.style}` };
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function warMap(v) {
  const shown = {}; for (const o of [...MAIA3_OPPONENTS, ...MAIA_OPPONENTS, ...OPPONENTS, ...STYLED_OPPONENTS]) { const f = factionOf(o); if (f) (shown[f.id] ||= []).push(o); }
  for (const l of Object.values(shown)) l.sort((a, b) => a.rating - b.rating);
  const lands = FACTIONS.filter((f) => (shown[f.id] || []).length), rec = recordOf(games()), beaten = (o) => !!(rec[o.id] && rec[o.id].win), face = (o, px) => portrait(o.name, px);
  let opp = Object.values(shown).flat().find((o) => o.id === settings.lastOpp) || shown.town[0], land = factionOf(opp).id, color = settings.lastColor || "w";
  v.innerHTML = `<section class="pg wm"><h1 class="ilc-title">Choose your opponent</h1>
    <div class="wm-lands-bar" role="tablist" aria-label="Regions">${lands.map((f) => `<button type="button" role="tab" data-go="${f.id}" aria-label="${f.name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${f.sign}"/></svg></button>`).join("")}</div>
    <p class="wm-title"></p><div class="wm-table"><div class="wm-view"></div></div><div class="wm-dock" aria-label="Opponents here"></div><div class="wm-card"></div>
    <a class="wm-list" href="#computer/list">Show as a list</a></section>`;
  const q = (s) => v.querySelector(s), dock = q(".wm-dock");
  const pickLand = (id) => { if (id === land) return; land = id; const l = shown[id]; opp = l.find((o) => !beaten(o)) || l[l.length - 1]; draw(); };
  const pick = (o) => { opp = o; draw(); };
  const m = mountMap(q(".wm-view"), { shown, esc, beaten, portrait: face, onPick: pick, onFaction: pickLand });
  function draw() {
    const f = lands.find((x) => x.id === land), l = shown[land], r = rec[opp.id];
    for (const b of v.querySelectorAll("[data-go]")) b.setAttribute("aria-selected", String(b.dataset.go === land));
    q(".wm-title").innerHTML = `<b>${f.name}</b><span>${l.filter(beaten).length} of ${l.length} beaten</span>`;
    if (dock.dataset.land !== land) { dock.dataset.land = land; dock.innerHTML = l.map((o) => `<button type="button" data-opp="${o.id}"${beaten(o) ? ' class="beaten"' : ""} aria-label="${esc(`${o.name}, ${o.rating}`)}">${face(o, 54)}<span>${o.rating}</span></button>`).join(""); }
    for (const b of dock.children) { const on = b.dataset.opp === opp.id; b.setAttribute("aria-pressed", String(on)); if (on) dock.scrollTo({ left: b.offsetLeft - (dock.clientWidth - b.offsetWidth) / 2, behavior: calm() ? "auto" : "smooth" }); }
    q(".wm-card").innerHTML = `<div class="wm-who">${face(opp, 62)}<div><b>${esc(opp.name)}</b><span>${opp.rating} · ${esc(SAYS[opp.id.split("-")[0]](opp))}</span><span>${r ? `You: ${r.win} won · ${r.loss} lost · ${r.draw} drawn` : "Not played yet"}</span></div></div>
      <div class="wm-go"><div class="wm-side" role="group" aria-label="You play">${[["w", "White"], ["r", "Either"], ["b", "Black"]].map(([k, t]) => `<button type="button" data-side="${k}" aria-pressed="${k === color}">${t}</button>`).join("")}</div><button type="button" class="ilc-btn ilc-btn--primary wm-play">Play</button></div>`;
    m.show(land, opp.id);
  }
  q(".wm").onclick = (e) => {
    const land2 = e.target.closest("[data-go]"), o = e.target.closest("[data-opp]"), side = e.target.closest("[data-side]");
    if (land2) pickLand(land2.dataset.go);
    else if (o) pick(shown[land].find((x) => x.id === o.dataset.opp));
    else if (side) { color = side.dataset.side; for (const b of v.querySelectorAll("[data-side]")) b.setAttribute("aria-pressed", String(b === side)); }
    else if (e.target.closest(".wm-play")) begin(opp.id, color);
  };
  draw();
}

function list(v) {
  const chosen = settings.lastOpp && ALL_OPPONENTS.some((o) => o.id === settings.lastOpp) ? settings.lastOpp : MAIA3_OPPONENTS[0].id;
  /* v1.6.1: each opponent has its own Play button (as The Ladder's rungs). v1.6.0 only selected the row on a tap; its one Start
     button sat below the list and the bottom bar, and the list scrolled inside the page, so on an iPhone a tap seemed to do nothing. */
  const row = (o) => `<div class="opp${o.id === chosen ? " opp--last" : ""}" data-kind="${kindOf(o)}">
      <span class="opp-name">${esc(o.name)}</span><span class="opp-rating">${o.rating}</span>
      <button class="ilc-btn ilc-btn--primary opp-play" data-id="${o.id}" aria-label="Play ${esc(o.name)}">Play</button></div>`;
  const group = kindOf(ALL_OPPONENTS.find((o) => o.id === chosen));
  v.innerHTML = `<section class="pg"><h1 class="ilc-title">Play the Computer</h1><p class="sub">Pick your colour, then tap Play beside an opponent. The rating is roughly how strong it plays. <a href="#computer">Back to the map</a></p>
    <h2 class="overline">You play</h2>${colorPicker("col", settings.lastColor || "w")}
    <div class="seg opp-tabs" role="radiogroup" aria-label="Kind of opponent">${KINDS.map(([k, l]) =>
      `<label class="seg-opt"><input type="radio" name="grp" value="${k}"${k === group ? " checked" : ""}><span>${l}</span></label>`).join("")}</div>
    <p class="sub opp-note"></p>
    <div class="opp-list" aria-label="Opponents" data-grp="${group}">${[...MAIA3_OPPONENTS, ...MAIA_OPPONENTS, ...OPPONENTS, ...STYLED_OPPONENTS].map(row).join("")}</div></section>`;
  const rows = v.querySelector(".opp-list"), note = v.querySelector(".opp-note");
  const show = (g) => { rows.dataset.grp = g; note.textContent = KINDS.find(([k]) => k === g)[2]; note.hidden = !note.textContent; };
  show(group); v.querySelectorAll("input[name=grp]").forEach((r) => { r.onchange = () => show(r.value); });
  rows.onclick = (e) => { const b = e.target.closest("[data-id]") || e.target.closest(".opp")?.querySelector("[data-id]"); if (b) begin(b.dataset.id, v.querySelector("input[name=col]:checked").value); };
}
