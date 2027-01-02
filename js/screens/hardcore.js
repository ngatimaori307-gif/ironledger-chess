/* The Hardcore ladders, as Iron Ledger's: Human (Maia-3), Engine (Stockfish), Human + Guard (Maia-3 checked by Stockfish). Every
   rung open; a rung is beaten at half the points or more from at least two games; his record on each rung from his own games. */
import { HARDCORE, HARDCORE_LADDERS, MAIA3_OPPONENTS, OPPONENTS, GUARD_OPPONENTS } from "../config.js";
import { games, settings, saveSettings, setCurrent, mayStart } from "../store.js";
import { figure, hero, myRating, recordOf, scene, versus } from "../arena.js";      // 1.31.0: the opponents themselves, a tower of them
import { artOf, myFighter } from "../fightart.js";
import { colorPicker, pickColor, esc } from "./ui.js";
import { go } from "../app.js";
import { reviews } from "../review.js";

const RUNGS = { human: MAIA3_OPPONENTS, engine: OPPONENTS, guard: GUARD_OPPONENTS };
const ABOUT = {
  human: "Maia-3: the moves real players of that rating make, mistakes included.",
  engine: "Stockfish: weakened below 1320, then its own strength limit up to its full strength.",
  guard: "Maia-3 picks a human move; Stockfish checks it, and a move that would be a mistake is swapped for Maia-3's next likeliest one that isn't. Human style, no hanging pieces.",
};
export function rungs(ladder, all = games()) {
  return RUNGS[ladder].map((o) => {
    const mine = all.filter((g) => g.hc === ladder && g.oppId === o.id && g.mine);
    const pts = mine.reduce((a, g) => a + ({ win: 1, draw: 0.5, loss: 0 })[g.mine], 0);
    return { ...o, played: mine.length, won: mine.filter((g) => g.mine === "win").length, drawn: mine.filter((g) => g.mine === "draw").length,
      lost: mine.filter((g) => g.mine === "loss").length, beaten: mine.length >= HARDCORE.beatenGames && pts >= HARDCORE.beatenScore * mine.length };
  });
}
export function render(v, arg) {
  const which = HARDCORE_LADDERS.some(([k]) => k === arg) ? arg : settings.lastHardcore || "human";
  v.innerHTML = `<section class="pg"><h1 class="ilc-title">Hardcore ladders</h1>
    <p class="sub">No help, no take-backs. Every rung is open; a rung is beaten at ${Math.round(100 * HARDCORE.beatenScore)} % or more from at least ${HARDCORE.beatenGames} games.</p>
    <div class="seg" role="radiogroup" aria-label="Ladder">${HARDCORE_LADDERS.map(([k, l]) =>
      `<label class="seg-opt"><input type="radio" name="hl" value="${k}"${k === which ? " checked" : ""}><span>${l}</span></label>`).join("")}</div>
    <p class="sub" id="hc-about"></p><p class="sub" id="hc-todo"></p>
    <div id="hc-next"></div>
    <h2 class="overline">You play</h2>${colorPicker("col", settings.lastColor || "w")}
    <ol class="tower" id="hc-rungs" reversed></ol></section>`;
  const me = settings.fightPop === "off" ? "" : `<img class="tw-me" src="${artOf(myFighter(settings))}" alt="">`;
  const show = (k) => {
    settings.lastHardcore = k; saveSettings(); history.replaceState(null, "", `#hardcore/${k}`);
    v.querySelector("#hc-about").textContent = ABOUT[k];
    const done = reviews(), todo = games().filter((g) => g.hc === k && g.mine && !done[g.at]?.reviewed);   // as Iron Ledger: finished, not reviewed
    v.querySelector("#hc-todo").innerHTML = todo.length ? `<a href="#replay/${todo[0].at}">${todo.length} game${todo.length === 1 ? "" : "s"} to review between rungs ›</a>` : "";
    const rs = rungs(k), you = rs.find((r) => !r.beaten);
    v.querySelector("#hc-next").innerHTML = you ? hero({ id: you.id, name: you.name, rating: you.rating, sub: "your next rung", you: myRating(), rec: recordOf(games(), k)[you.id] || {}, after: `<div class="row"><button type="button" class="ilc-btn ilc-btn--primary" data-id="${you.id}">Play</button></div>` }) : `<p class="ilc-plate"><b>Every rung of this ladder is beaten.</b></p>`;
    v.querySelector("#hc-rungs").innerHTML = rs.map((r) => {
      const rec = r.played ? `${r.won} won · ${r.drawn} drawn · ${r.lost} lost` : "not played yet";
      return `<li class="${r.beaten ? "beaten" : r === you ? "you" : ""}" style="${scene(r.id, r.rating)}"><button type="button" data-id="${r.id}" aria-label="${esc(`${r.name}, ${r.rating}, ${rec}: play`)}">${figure(r.id, r.name)}
        <span class="tw-words"><b>${esc(r.name)}</b><small>${r === you ? "you are here · " : ""}${rec}</small></span>${r === you ? me : ""}<strong>${r.rating}</strong></button></li>`;
    }).reverse().join("");
  };
  show(which);
  v.querySelectorAll("input[name=hl]").forEach((r) => { r.onchange = () => show(r.value); });
  v.querySelector(".pg").onclick = async (e) => {
    const b = e.target.closest("[data-id]"); if (!b || !await mayStart()) return;
    const col = v.querySelector("input[name=col]:checked").value; settings.lastColor = col; saveSettings();
    const side = pickColor(col), o = RUNGS[settings.lastHardcore].find((x) => x.id === b.dataset.id);
    setCurrent({ mode: "computer", me: side, oppId: o.id, moves: [], startedAt: Date.now(), ladder: false, hc: settings.lastHardcore });
    versus({ id: o.id, name: o.name, rating: o.rating, white: side === "w" });
    go("#game/resume");
  };
}
