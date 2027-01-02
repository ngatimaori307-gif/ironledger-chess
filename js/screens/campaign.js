/* 1.31.0 — the Campaign (#campaign), from Iron Ledger v9.35: a book of ten chapters. The one he is in lies open, those behind him are there to read again, and
   the notebook fills up. js/campaign.js keeps the road. A rival is played in Play the Computer like any other opponent, with the colour the chapter asks for. */
import * as cp from "../campaign.js";
import * as arena from "../arena.js";
import { mayStart, setCurrent, settings } from "../store.js";
import { sure } from "../sure.js";
import { go, toast } from "../app.js";
import { esc } from "./ui.js";
const say = (t) => `<p>${esc(t.replace(/"([^"]+)"/g, "“$1”").replace(/'/g, "’"))}</p>`;
const leaf = ([words, href, name]) => `<li><p>${esc(words)}</p><a href="${esc(href)}">${esc(name)}</a></li>`;
export function render(v) {
  let d = cp.state(); const you = arena.myRating();
  v.innerHTML = `<section class="pg"><h1 class="ilc-title">The Campaign</h1><div id="cp"></div></section>`; const box = v.querySelector("#cp");
  function draw() {
    if (!d.begun) {
      box.innerHTML = `<div class="cp-page"><h2>1972 to 1978</h2><p>A wet night, a chess club, an old man with a green notebook. Ten chapters, and in each a rival out of the opponents here, a little stronger than the last. The first stands a little below your rating.</p>
        <p>Win a chapter's game and the page turns. Nothing else in the app waits for it.</p><button type="button" class="ilc-btn ilc-btn--primary" id="cp-go">Begin</button></div>`; return;
    }
    const n = d.now, pages = [...d.done.map((c) => c.page), ...(n && n.page ? [n.page] : [])];
    box.innerHTML = `<ol class="cp-road" aria-label="The road">${d.road.map((c, i) => `<li class="${i < d.at ? "past" : i === d.at ? "here" : ""}"${i === d.at ? ' aria-current="step"' : ""} title="${esc(c.place)}, ${c.year}"><span>${i + 1}</span></li>`).join("")}</ol>
      ${n ? `<div class="cp-page"><small>Chapter ${d.at + 1} of ${d.chapters} · ${n.year}</small><h2>${esc(n.place)}</h2>${say(n.won ? n.after : n.before)}
        ${n.won ? `<div class="cp-acts"><button type="button" class="ilc-btn ilc-btn--primary" id="cp-next">${d.at + 1 < d.chapters ? "Turn the page" : "The last page"}</button><a class="ilc-btn" href="#replay/${n.won}">The game</a></div>`
      : `${arena.hero({ id: n.rival.id, name: n.rival.name, rating: n.rival.rating, sub: `You have ${n.color === "w" ? "White" : "Black"}`, you, after: `<button type="button" class="ilc-btn ilc-btn--primary cp-play" id="cp-play">Play</button>` })}
        <div class="cp-task"><p><b>First, if you like:</b> ${esc(n.task.say)}. <span class="cp-count">${n.task.done} of ${n.task.of}</span></p>${n.task.done >= n.task.of ? "<p>Done. The page in your notebook is yours before the game.</p>" : `<a class="ilc-btn" href="${esc(n.task.href)}">Go and do it</a>`}</div>`}</div>`
      : `<div class="cp-page"><small>1979</small><h2>The back room</h2>${say(d.epilogue)}</div>`}
      ${pages.length ? `<div class="cp-book"><h2 class="overline">The green notebook</h2><ol>${pages.map(leaf).join("")}</ol></div>` : ""}
      ${d.done.length ? `<details class="cp-past"><summary>The chapters behind you</summary>${d.done.map((c) => `<h3>${esc(c.place)}, ${c.year}</h3>${say(c.before)}${say(c.after)}<a href="#replay/${c.game}">Your game against ${esc(c.rival)}</a>`).join("")}</details>` : ""}
      <button type="button" class="ilc-btn cp-again" id="cp-leave">Start the Campaign again</button>`;
  }
  box.onclick = async (e) => {
    const on = (id) => e.target.closest("#" + id);
    try {
      if (on("cp-go")) { d = cp.begin(you); draw(); }
      else if (on("cp-next")) { d = cp.next(); draw(); scrollTo({ top: 0, behavior: arena.calm() ? "auto" : "smooth" }); }
      else if (on("cp-leave")) { if (!await sure("Begin again from the first chapter?", { more: "Your games stay.", yes: "Begin again", no: "Stay here", bad: true })) return; d = cp.leave(); draw(); }
      else if (on("cp-play")) {
        if (!await mayStart()) return; const n = d.now, o = n.rival;
        setCurrent({ mode: "computer", me: n.color, oppId: o.id, moves: [], startedAt: Date.now(), ladder: false, tc: settings.clock || "" });
        arena.versus({ id: o.id, name: o.name, rating: o.rating, you, white: n.color === "w" }); go("#game/resume");
      }
    } catch (x) { toast(x.message); }
  };
  draw();
}
