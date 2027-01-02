/* Home. 1.36.0 — his son's Home, brought over (his word 29 Dec 17:55: "can we give him a better home page, screen like mine aswell?"; Iron
   Ledger v8.35–v9.72): the Library's door across the top, a game that waits, his rating and the next man on the Ladder on one plate, the day's
   three figures struck on medallions, the fighters over PLAY, Daily Training and My Games, four ways on, his last game, a line of a master's.
   Everything is read from this phone (js/store.js), so it all stands there at once; only pictures are fetched. */
import { current, games, going, ladder, settings } from "../store.js";
import { HOME, OPPONENTS, PUZZLES } from "../config.js";
import { esc } from "./ui.js";
import { figure, hasFace } from "../arena.js";
import { profile } from "../rating.js";
import { loadReport } from "../review.js";
import { openingsCount } from "./openings.js";
import { mistakes, session } from "./train.js";
import { QUOTES } from "../quotes-data.js";
import { mountInstall } from "../install.js";
import { homeLine } from "../friends.js";

const signed = (n) => (n > 0 ? "+" : n < 0 ? "−" : "±") + Math.abs(n);
const many = (n, one, more = one + "s") => `${n} ${n === 1 ? one : more}`;
const puzzles = () => { try { return JSON.parse(localStorage.getItem(PUZZLES.key)) || {}; } catch { return {}; } };
const calm = () => settings.motion === "calm" || matchMedia("(prefers-reduced-motion: reduce)").matches;
const faceOf = (id, name, cls = "") => (hasFace(id, name) ? figure(id || "", name, { cls }) : "");

/* his rating against the computer, with its ± and what the last game did to it; before the first game, what to do */
function plate(all) {
  const p = profile(all), next = OPPONENTS.find((o) => !ladder().beaten.includes(o.id)), was = p.n > 1 ? p.history[p.n - 2].r : null, step = was === null ? null : p.rating - was;
  const mine = p.rating == null ? `<span class="hm-none">Finish a game against the computer, and your rating starts here</span>`
    : `<span class="hm-num"><b>${p.rating}</b><span>±${p.high - p.rating}</span>${step === null ? "" : `<em class="${step > 0 ? "up" : step < 0 ? "down" : ""}">${signed(step)}</em>`}</span>`;
  return `<a class="hm-plate hm-rating" href="#profile"><span class="hm-mine"><small>Your rating${p.n ? ` · ${many(p.n, "game")}` : ""}</small>${mine}</span>
    <span class="hm-rank"><small>${next ? "Next on the Ladder" : "The Ladder"}</small><b>${next ? esc(next.name) : "Climbed"}</b></span>${emblem("ladder")}</a>`;
}
/* the day's three figures: his openings due, his puzzle rating, his accuracy in the games last reviewed */
function figures(all) {
  const o = openingsCount(), z = puzzles(), accs = all.map((g) => { const r = loadReport(g.at), s = r && r.sides && r.sides[g.me === "w" ? "white" : "black"]; return s ? s.accuracy : null; }).filter((x) => typeof x === "number").slice(0, HOME.accuracyOver);
  const rows = [["#train/openings", o.due || o.fresh || (o.all ? "✓" : "—"), o.due ? (o.due === 1 ? "line due" : "lines due") : o.fresh ? "new lines" : o.all ? "lines done" : "your lines"],
    ["#train/puzzles", z.played ? z.rating : "—", "puzzle rating"], [accs.length ? "#profile/games" : "#profile", accs.length ? `${Math.round(accs.reduce((a, b) => a + b, 0) / accs.length)}%` : "—", "accuracy"]];
  return `<nav class="hm-today" aria-label="Today">${rows.map(([h, n, t]) => `<a href="${h}"><b>${n}</b><span>${t}</span></a>`).join("")}</nav>`;
}
function lastGame(g) {
  if (!g) return "";
  const name = g.opp.split(" · ")[0], word = { win: "Won", loss: "Lost", draw: "Draw" }[g.mine];
  return `<a class="hm-plate hm-last" href="#replay/${g.at}">${faceOf(g.oppId, name, g.mine === "win" ? "fell" : "")}<span class="hm-words"><small>Your last game${g.mode === "friend" ? ", against a friend" : ""}</small><b>${esc(name)}</b><span>${esc([g.opp.split(" · ")[1], g.why].filter(Boolean).join(" · "))}</span></span><strong class="is-${esc(g.mine)}">${word || ""}</strong></a>`;
}

export function render(v) {
  const all = games(), cur = current(), waits = going(), due = session(mistakes()).length, last = all[0], q = QUOTES[Math.floor(Date.now() / 864e5) % QUOTES.length];
  const train = due ? `${many(due, "mistake")} to put right` : all.length ? "Puzzles, openings and endgames" : "Puzzles and endgames";
  v.innerHTML = `<section class="pg hm">
    <a class="hm-door home-head" href="#library"><span class="hm-room" aria-hidden="true"><img src="img/rooms/library-door.webp" width="900" height="750" alt="" decoding="async"></span>
      <span class="hm-top"><h1>Iron Ledger Chess</h1><b>The Library</b></span><span class="hm-foot"><span>${all.length ? `${many(all.length, "game")} of yours, written up as a book` : "Your own games will fill these shelves"}</span><i class="hm-gold">Step inside ›</i></span></a>
    ${cur ? `<a class="hm-plate hm-carry" href="#game/resume">${faceOf(cur.oppId, waits ? waits.name : "")}<span class="hm-words"><small>Your game waits</small><b>${esc(waits ? waits.name : "The computer")}</b><span>${waits ? `Move ${waits.move}` : "Not begun yet"}</span></span><i class="hm-gold">Carry on</i></a>` : ""}
    <div class="hm-friends"></div>
    ${plate(all)}
    ${figures(all)}
    <a class="hm-play home-duel" href="#play"><b>Play</b><small>Every way to play</small></a>
    <nav class="hm-two"><a class="hm-plate" href="#train">${emblem("puzzle")}<span><b>Daily Training</b><small>${train}</small></span></a>
      <a class="hm-plate" href="#profile/games">${emblem("database")}<span><b>My Games</b><small>${last ? `Latest: ${{ win: "won", loss: "lost", draw: "drew" }[last.mine] || "played"} against ${esc(last.opp.split(" · ")[0])}` : "Every game you finish is kept here"}</small></span></a></nav>
    <nav class="hm-four" aria-label="More">${[["#legends", "laurel", "Hall of Legends"], ["#ladder", "ladder", "The Ladder"], ["#campaign", "scroll", "The Campaign"], ["#friend", "handshake", "Friends"]].map(([h, e, t]) => `<a href="${h}">${emblem(e)}<span>${t}</span></a>`).join("")}</nav>
    ${lastGame(last)}
    ${settings.boardQuotes === "off" ? "" : `<figure class="hm-quote"><blockquote>${esc(q.text)}</blockquote><figcaption>${esc(q.name)}</figcaption></figure>`}
    <div class="home-install" hidden></div>
  </section>`;
  const spot = v.querySelector(".hm-friends"), line = () => { const l = homeLine(), html = l ? `<a class="hm-plate hm-friend" href="${l[1]}">${emblem("handshake")}<span><small>Friends</small><b>${esc(l[0])}</b></span><i class="hm-gold">${esc(l[2])} ›</i></a>` : ""; if (spot.dataset.is !== html) { spot.dataset.is = html; spot.innerHTML = html; } };      // 1.37.0: his move against a friend
  const news = () => { if (spot.isConnected) line(); else document.removeEventListener("ilc-friends", news); }; line(); document.addEventListener("ilc-friends", news);
  mountInstall(v.querySelector(".home-install"));                 // 1.34.0: on the Home Screen, until it is there or put away
  const door = v.querySelector(".hm-door");
  door.onclick = (e) => { if (calm() || e.metaKey || e.ctrlKey) return; e.preventDefault(); import("./library.js").catch(() => {}); door.classList.add("opening"); setTimeout(() => { location.hash = "#library"; }, HOME.openMs); };   // he walks in
  const play = v.querySelector(".hm-play");                       // 1.22.0: the fighters, a pair at a time; the word alone when Fighters is Off
  if (settings.fightPop !== "off") import("../fightduel.js").then((d) => { if (play.isConnected) d.mountDuel(play, settings); }).catch(() => {});
}
