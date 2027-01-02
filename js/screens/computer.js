/* Play the Computer: pick an opponent, a colour and a clock, and play. Every opponent is open from the start.
   1.31.0 (Iron Ledger v9.50, his son's app): the war map is the whole screen; under it stands the opponent himself, cut out of his picture before his
   own land at dusk, with his word for you, the odds from your own rating and your record; a swipe over him, or the arrows, goes to the next one. The
   second round button shows every opponent at once, land by land (#computer/list opens there). Play opens on the two of you face to face. */
import { OPPONENTS, MAIA_OPPONENTS, MAIA3_OPPONENTS, STYLED_OPPONENTS, CLOCKS } from "../config.js";
import { settings, saveSettings, setCurrent, games, going, mayStart } from "../store.js";
import { FACTIONS, factionOf, mountMap } from "../warmap.js";
import { calm, figure, hero, miniature, myRating, recordOf, versus } from "../arena.js";
import { artOf, myFighter } from "../fightart.js";
import { pickColor, esc } from "./ui.js";
import { go, onLeave } from "../app.js";

const SAYS = { m3: (o) => `Moves people at ${o.rating} choose`, maia: (o) => `Moves people at ${o.rating} choose`, weak: () => "Stockfish, weakened a lot", sf: () => "Stockfish at this rating", ps: (o) => `Stockfish, ${o.style}` };
const SWIPE = 44;                                             // px: a finger drawn this far across him: the next opponent
const SIDES = [["w", "White"], ["r", "Either"], ["b", "Black"]];

export function render(v, arg) {
  const shown = {}; for (const o of [...MAIA3_OPPONENTS, ...MAIA_OPPONENTS, ...OPPONENTS, ...STYLED_OPPONENTS]) { const f = factionOf(o); if (f) (shown[f.id] ||= []).push(o); }
  for (const l of Object.values(shown)) l.sort((a, b) => a.rating - b.rating);
  const lands = FACTIONS.filter((f) => (shown[f.id] || []).length), all = lands.flatMap((f) => shown[f.id]), rec = recordOf(games()), you = myRating();
  const beaten = (o) => !!(rec[o.id] && rec[o.id].win), landOf = (o) => lands.find((f) => f.id === factionOf(o).id), says = (o) => `${o.name}, ${o.rating}`;
  const fair = you ? all.filter((o) => !beaten(o)).sort((a, b) => Math.abs(a.rating - you) - Math.abs(b.rating - you))[0] : null;
  let opp = all.find((o) => o.id === settings.lastOpp) || shown.town[0], land = landOf(opp).id, color = settings.lastColor || "w", mode = arg === "list" ? "all" : "land", came = "";
  v.innerHTML = `<div class="wm" data-mode="${mode}"><h1 class="sr-only">Choose your opponent</h1><div class="wm-view"></div><div class="wm-all"${mode === "all" ? "" : " hidden"}></div>
    <div class="wm-top"><button type="button" class="wm-tool" data-whole aria-label="The whole map">${emblem("map")}<b>Full map</b></button><button type="button" class="wm-tool" data-all aria-label="Every opponent">${emblem("people")}<b>Everyone</b></button><a class="wm-tool" href="#legends" aria-label="The legends">${emblem("laurel")}<b>Legends</b></a>
      <div class="wm-title"><button type="button" data-step="-1" aria-label="The land before">‹</button><p class="wm-name" aria-live="polite"></p><button type="button" data-step="1" aria-label="The next land">›</button></div></div>
    <section class="wm-card" aria-label="Your opponent"></section></div>`;
  const root = v.querySelector(".wm"), q = (s) => root.querySelector(s), roll = q(".wm-all"), bar = document.querySelector(".ilc-tabbar");
  const fit = () => root.style.setProperty("--wm-b", `${Math.round(bar.getBoundingClientRect().height)}px`); fit(); addEventListener("resize", fit); onLeave(() => removeEventListener("resize", fit));   // the map ends where the tabs begin
  const stand = (host, o) => miniature(host.querySelector("canvas"), o.name).then((ok) => { if (!ok) { host.innerHTML = emblem("robot"); host.classList.add("drawn"); } host.classList.add("up"); });
  const m = mountMap(q(".wm-view"), { shown, esc, beaten, label: says, emblem, piece: stand, me: settings.fightPop === "off" ? "" : artOf(myFighter(settings)), still: calm(), onPick: (o) => pick(o), onLand: (id) => goLand(id), onWhole: () => wholeMap() });
  const title = (name, sub) => { q(".wm-name").innerHTML = `<b>${esc(name)}</b><span>${esc(sub)}</span>`; };
  const setMode = (to) => { mode = to; root.dataset.mode = to; roll.hidden = to !== "all"; q("[data-whole]").setAttribute("aria-pressed", String(to === "whole")); q("[data-all]").setAttribute("aria-pressed", String(to === "all")); };
  const pick = (o, way = "") => { if (!o) return; came = way || (o === opp ? "" : "up"); opp = o; land = landOf(o).id; if (mode === "whole") setMode("land"); draw(); };
  const goLand = (id) => { const list = shown[id]; setMode("land"); if (id !== land || !list.includes(opp)) { opp = list.find((o) => !beaten(o)) || list[list.length - 1]; came = "up"; } land = id; draw(); };
  const wholeMap = () => { setMode("whole"); title("The whole map", `${all.filter(beaten).length} of ${all.length} beaten`); m.whole(); };
  const step = (by) => pick(all[(all.indexOf(opp) + by + all.length) % all.length], by > 0 ? "right" : "left");
  const toHim = (smooth) => roll.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "center", behavior: smooth && !calm() ? "smooth" : "auto" });
  function roster() {                                         // every opponent at once, land by land; made the first time it is opened
    if (!roll.dataset.made) { roll.dataset.made = "1";
      roll.innerHTML = lands.map((f) => { const list = shown[f.id]; return `<section style="--tone:${f.tone}"><h2>${emblem(f.emblem)}<span>${esc(f.name)}</span><small>${list.filter(beaten).length} / ${list.length}</small></h2><div class="wm-grid">${list.map((o) => `<button type="button" class="wm-tile${beaten(o) ? " beaten" : ""}" data-opp="${o.id}" aria-label="${esc(says(o))}${beaten(o) ? ", beaten" : ""}">${figure(o.id, o.name)}<i>${o.rating}</i>${o === fair ? "<em>Your match</em>" : ""}</button>`).join("")}</div></section>`; }).join(""); }
    for (const b of roll.querySelectorAll("[data-opp]")) b.setAttribute("aria-pressed", String(b.dataset.opp === opp.id));
  }
  function card() {
    const g = going(); q(".wm-card").innerHTML = `${g ? `<a class="wm-carry" href="#game/resume">${emblem("playpause")}<span>Carry on with <b>${esc(g.name)}</b>, move ${g.move}</span></a>` : ""}${hero({ id: opp.id, name: opp.name, rating: opp.rating, sub: SAYS[opp.id.split("-")[0]](opp), you, rec: rec[opp.id] || {}, cls: came })}
      <button type="button" class="wm-turn" data-turn="-1" aria-label="The opponent before">‹</button><button type="button" class="wm-turn" data-turn="1" aria-label="The next opponent">›</button>
      <div class="wm-go"><div class="wm-side" role="group" aria-label="You play">${SIDES.map(([k, t]) => `<button type="button" data-side="${k}" aria-pressed="${k === color}">${t}</button>`).join("")}</div>
      <div class="wm-sel"><select class="wm-clock" aria-label="Clock">${CLOCKS.map(([k, n]) => `<option value="${k}"${k === (settings.clock || "") ? " selected" : ""}>${n}</option>`).join("")}</select></div>
      <button type="button" class="wm-play" aria-label="Play ${esc(opp.name)}">${emblem("swords")}<b>Play</b></button></div>`;
    q(".wm-clock").onchange = (e) => { settings.clock = e.target.value; saveSettings(); };
    came = ""; rise();
  }
  /* 1.37.0 (Iron Ledger v9.78): a man with more to say stands higher over the map's edge. He had pushed the map up instead: it hopped under the finger, and the next rating touched was another land */
  function rise() { const h = root.querySelector(".wm-card .ar-hero"); h.style.marginTop = ""; if (mode !== "all" && getComputedStyle(root).flexDirection === "column") h.style.marginTop = `${Math.min(0, Math.round((parseFloat(getComputedStyle(h).minHeight) || 0) - h.getBoundingClientRect().height))}px`; }
  function draw() { const f = lands.find((x) => x.id === land), list = shown[land]; title(f.name, `${list.filter(beaten).length} of ${list.length} beaten`); card(); if (mode === "all") roster(); else m.show(land, opp.id); }
  async function begin() {
    if (!await mayStart()) return; const me = pickColor(color); settings.lastOpp = opp.id; settings.lastColor = color; saveSettings();
    setCurrent({ mode: "computer", me, oppId: opp.id, moves: [], startedAt: Date.now(), ladder: false, tc: settings.clock || "" });
    versus({ id: opp.id, name: opp.name, rating: opp.rating, you, white: me === "w" }); go("#game/resume");                       // the board is made ready behind the two of them
  }
  root.onclick = (e) => {
    const on = (s) => e.target.closest(s); let b;
    if (on("[data-whole]")) { if (mode === "whole") goLand(land); else wholeMap(); }
    else if (on("[data-all]")) { if (mode === "all") goLand(land); else { setMode("all"); draw(); toHim(); } }
    else if ((b = on("[data-step]"))) { const by = Number(b.dataset.step); if (mode !== "all") { m.step(by); return; } const i = lands.findIndex((f) => f.id === land), next = lands[(i + by + lands.length) % lands.length]; opp = shown[next.id][0]; land = next.id; draw(); toHim(true); }
    else if ((b = on("[data-turn]"))) step(Number(b.dataset.turn));
    else if ((b = on("[data-opp]"))) pick(all.find((x) => x.id === b.dataset.opp));
    else if ((b = on("[data-side]"))) { color = b.dataset.side; settings.lastColor = color; saveSettings(); for (const x of root.querySelectorAll("[data-side]")) x.setAttribute("aria-pressed", String(x === b)); }
    else if (on(".wm-play")) begin();
  };
  let from = null; const cardBox = q(".wm-card");                                       // a finger across him: the next one
  cardBox.addEventListener("pointerdown", (e) => { from = e.target.closest(".ar-hero") ? [e.clientX, e.clientY] : null; });
  cardBox.addEventListener("pointerup", (e) => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; from = null; if (Math.abs(dx) > SWIPE && Math.abs(dx) > 2 * Math.abs(dy)) step(dx < 0 ? 1 : -1); });
  setMode(mode); draw(); if (mode === "all") toHim();
}
