/* The Ladder: every opponent in order; beat a rung to open the next. 1.31.0 (Iron Ledger v9.50): a tower of the opponents themselves, the strongest at
   the top, gold as far as you have climbed; the next one stands large above it, the ones beyond him are shadows until you reach them. */
import { OPPONENTS, LADDER } from "../config.js";
import { ladder, games, setCurrent, settings, saveSettings, mayStart } from "../store.js";
import { figure, hero, myRating, recordOf, scene, versus } from "../arena.js";
import { artOf, myFighter } from "../fightart.js";
import { esc, colorPicker, pickColor, IN_TURN } from "./ui.js";
import { go } from "../app.js";

export function render(v) {
  const beaten = new Set(ladder().beaten), i = OPPONENTS.findIndex((o) => !beaten.has(o.id)), nextIdx = i < 0 ? OPPONENTS.length : i, next = OPPONENTS[nextIdx], rec = recordOf(games()), you = myRating();
  const me = settings.fightPop === "off" ? "" : `<img class="tw-me" src="${artOf(myFighter(settings))}" alt="">`;
  v.innerHTML = `<section class="pg"><h1 class="ilc-title">The Ladder</h1><p class="sub">Win ${LADDER.winsToClimb === 1 ? "a game" : LADDER.winsToClimb + " games"} against a rung to climb to the next. ${Math.min(nextIdx, OPPONENTS.length)} of ${OPPONENTS.length} beaten.</p>
    ${next ? hero({ id: next.id, name: next.name, rating: next.rating, sub: "your next rung", you, rec: rec[next.id] || {}, after: `<div class="row"><button type="button" class="ilc-btn ilc-btn--primary" data-id="${next.id}">Play</button></div>` }) : `<p class="ilc-plate"><b>Every rung is beaten. The Ladder is yours.</b></p>`}
    <div class="ilc-plate col"><h2 class="overline">You play</h2>${colorPicker("col", settings.ladderColor || IN_TURN[0], [IN_TURN])}</div>
    <ol class="tower" reversed>${OPPONENTS.map((o, k) => { const state = beaten.has(o.id) || k < nextIdx ? "beaten" : k === nextIdx ? "you" : "locked";
      return `<li class="${state}" style="${scene(o.id, o.rating)}"><button type="button" data-id="${o.id}"${state === "locked" ? " disabled" : ""} aria-label="${esc(`${o.name}, ${o.rating}${state === "beaten" ? ", beaten: play again" : state === "you" ? ", your next rung: play" : ", not open yet"}`)}">
        ${figure(o.id, o.name)}<span class="tw-words"><b>${esc(o.name)}</b><small>${state === "you" ? "you are here" : state === "locked" ? "not open yet" : "beaten · play again"}</small></span>${state === "you" ? me : state === "locked" ? emblem("lock") : ""}<strong>${o.rating}</strong></button></li>`; }).reverse().join("")}</ol></section>`;
  v.querySelector(".pg").onclick = async (e) => {                     // 1.31.0: on this screen alone. It sat on the page itself and stayed there, so after a look at the Ladder a Play tapped in Hardcore or the list started a Ladder game
    const b = e.target.closest("[data-id]"); if (!b || b.disabled || !await mayStart()) return;
    const won = ladder().beaten.length, col = v.querySelector("input[name=col]:checked")?.value || IN_TURN[0], o = OPPONENTS.find((x) => x.id === b.dataset.id);   // 1.9.0: his colour, or in turn as before
    settings.ladderColor = col; saveSettings(); const side = col === IN_TURN[0] ? (won % 2 ? "b" : "w") : pickColor(col);
    setCurrent({ mode: "computer", me: side, oppId: o.id, moves: [], startedAt: Date.now(), ladder: true });
    versus({ id: o.id, name: o.name, rating: o.rating, you, white: side === "w" }); go("#game/resume");
  };
}
