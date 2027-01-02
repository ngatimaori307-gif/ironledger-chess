/* 1.33.0 — the Hall of Legends, from Iron Ledger v9.58 (his son's app). The great players, age by age, each a struck medal; a tap stands him on his plinth with what his own games
   show of him, the strength he is to play at, and Play. The game is an ordinary one against the computer. */
import { ERAS, GREATS, HELD } from "../greats-data.js";
import { eraTone, medal } from "../medal.js";
import { myRating, odds, oddsWords, record, recordOf, versus } from "../arena.js";
import { games, mayStart, saveSettings, setCurrent, settings } from "../store.js";
import { CLOCKS } from "../config.js";
import { esc, pickColor } from "./ui.js";
import { sound } from "../sound.js";
import { go, onLeave } from "../app.js";
const NO_RATING = 1200;                                      // "my level" while there is no rating yet
const ERA_SIGN = { romantic: "scroll", classical: "crown", postwar: "hourglass", fischer: "board", kasparov: "flame", today: "star" };
const LEAST_BAR = .12;                                       // a bar that can still be seen
const TRAIT = {                                              // a habit of the choices (greats.features): more of it than the other legends, less of it
  check: ["Likes a check", "Holds his checks back"], capture: ["Takes what he can", "Lets a take wait"], king_near: ["Goes for the king", "Leaves the king alone"], sacrifice: ["Puts pieces where they can be taken", "Moves only where he is guarded"], pawn_storm: ["Pawns forward at the king", "No pawns at the king"],
  threat: ["Threatens something bigger", "Seldom threatens"], mobility: ["Makes room for his pieces", "Does without much room"], pawn_structure: ["Keeps his pawns sound", "Lives with weak pawns"], centre: ["Holds the centre", "Lets the centre go"], queen_trade: ["Trades queens", "Keeps the queens on"],
  king_cover: ["Keeps his king covered", "Leaves his king open"], castle: ["Castles at once", "In no hurry to castle"], threat_against: ["Leaves men hanging for more", "Guards everything"], recapture: ["Takes back at once", "Lets the take-back wait"], retreat: ["Steps back in time", "Seldom steps back"],
  knight: ["Plays with his knights", "Leaves his knights be"], bishop: ["Plays with his bishops", "Leaves his bishops be"], rook: ["Plays with his rooks", "Leaves his rooks be"], queen: ["Plays with his queen", "Leaves his queen be"], king: ["Moves his king", "Leaves his king be"], trade: ["Trades pieces", "Shuns trades"],
  offer: ["Offers trades", "Offers no trades"], ahead_trade: ["Trades once he is ahead", "Ahead, he keeps the pieces on"], space: ["Pawns into their half", "Keeps his pawns back"], flank: ["Pushes the side pawns", "Leaves the side pawns"], heart: ["Pushes the centre pawns", "Leaves the centre pawns"],
  bishop_knight: ["Gives a bishop for a knight", "Keeps his bishops"], knight_bishop: ["Hunts their bishops", "Leaves their bishops"], pressing: ["Piles up the pressure", "Lets the pressure go"], pressed: ["Happy under pressure", "Slips out of pressure"], king_late: ["Walks his king in the ending", "Keeps his king back in the ending"],
  castle_long: ["Castles long", "Never castles long"], outpost: ["Plants knights deep", "Few knights deep"], open_file: ["Rooks to open files", "Rooks behind pawns"], invest: ["Gives up material", "Gives up nothing"], gain: ["Wins material when he can", "Lets material go by"] };
const nth = (n) => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
const MOVE1 = { white: "With White", e4: "Against 1.e4", d4: "Against 1.d4" };
const flat = (s) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const pct = (x) => `${Math.round(100 * x)}%`, SHOWN = 0.01;                       // a first move he chose less than once in a hundred isn't listed
/* His habits where he stands out from the other legends (Iron Ledger's greats_make.py: the choices he had, not a count of moves): [words, his place among them, how far of the bar, towards or away]. */
export function habitsOf(o, among = Object.keys(GREATS).length) {
  return (o.says || []).filter(([k]) => TRAIT[k]).map(([k, sign, at]) => ({ words: TRAIT[k][sign > 0 ? 0 : 1], place: nth(at), bar: sign * Math.max(LEAST_BAR, 1 - (at - 1) / (among / 4)) }));
}
export const nearest = (elos, r) => elos.reduce((a, b) => (Math.abs(b - r) < Math.abs(a - r) ? b : a), elos[0]);
const SIDES = [["w", "White"], ["r", "Either"], ["b", "Black"]];
export function render(v) {
  const rec = recordOf(games()), you = myRating(), all = ERAS.flatMap(([era, , , ids]) => ids.map((g) => ({ gid: g, era, ...GREATS[g] }))), idOf = (o, elo = o.own) => `lg-${o.gid}-${elo}`, beaten = (o) => !!rec[idOf(o)]?.win, of = (g) => all.find((o) => o.gid === g);
  const wish = settings.legendsAt; let held = wish === "mine" || HELD.includes(Number(wish)) ? wish : "own", opp = null, color = settings.lastColor || "w"; const mine = nearest(HELD, you || NO_RATING), eloOf = (o) => held === "own" ? o.own : held === "mine" ? mine : Number(held);      // his own strength, mine, or any of the seventeen between 800 and 2400
  v.innerHTML = `<section class="pg"><h1 class="ilc-title">Hall of Legends</h1><p>The great players, each with the openings and habits of the games they really played.</p>
    <div class="gh-tools"><input class="gh-find" type="search" placeholder="Find a player" aria-label="Find a player" autocomplete="off"><button type="button" class="ilc-btn gh-any">Surprise me</button></div>
    <nav class="gh-eras" aria-label="The ages">${ERAS.map(([e, n]) => `<button type="button" class="ilc-btn" data-era="${e}">${esc(n.replace(/^The /, ""))}</button>`).join("")}</nav>
    ${ERAS.map(([e, n, y, ids]) => `<section class="gh-era" id="gh-${e}" style="--tone:${eraTone(e)}"><h2 data-emb="-">${emblem(ERA_SIGN[e])}<span>${esc(n)}</span><small>${esc(y)}</small></h2><div class="gh-shelf">${ids.map((g) => { const o = of(g); return `<button type="button" class="gh-man${beaten(o) ? " beaten" : ""}" data-great="${g}" aria-label="${esc(`${o.name}, ${o.own}${beaten(o) ? ", beaten" : ""}`)}">${medal(g, o.name, 88)}<b>${esc(o.name)}</b><i>${o.own}</i></button>`; }).join("")}</div></section>`).join("")}
    <p class="gh-none" hidden>Nobody by that name here.</p><p class="gh-from">Every opening and habit is counted from the games they really played. The moves are the app's, in their taste.</p>
    <div class="gh-plinth" role="dialog" aria-modal="true" aria-label="The player" hidden></div></section>`;
  const q = (s) => v.querySelector(s), card = q(".gh-plinth");
  function draw() {
    const o = opp, elo = eloOf(o), p = odds(elo, you), line = Object.entries(MOVE1).filter(([k]) => o.opens[k]).map(([k, t]) => `<li><span>${t}</span><b>${o.opens[k].filter(([, s]) => s >= SHOWN).map(([m, s]) => `${esc(m)} <small>${pct(s)}</small>`).join(" ")}</b></li>`).join(""), her = SHE.has(o.gid), t = (s) => (her ? s.replace(/\bhis\b/g, "her").replace(/\bhe\b/g, "she") : s);
    card.style.setProperty("--tone", eraTone(o.era));
    card.innerHTML = `<div class="gh-in"><button type="button" class="gh-x" data-x aria-label="Close">✕</button>
      <div class="gh-face">${medal(o.gid, o.name, 132)}<div><h2 data-emb="-">${esc(o.name)}</h2>${o.crown ? `<p class="gh-crown">${esc(o.crown)}</p>` : ""}<p class="gh-games">${o.games.toLocaleString()} games, ${o.from} to ${o.to}</p>${record(rec[idOf(o, elo)])}</div></div>
      ${o.quote ? `<blockquote class="gh-quote">${esc(o.quote[0])}<cite>${esc(o.quote[1])}</cite></blockquote>` : ""}<h3 data-emb="-">${t("What his games show")}</h3><ul class="gh-habits">${habitsOf(o).map((h) => `<li><span>${esc(t(h.words))}</span><i class="${h.bar < 0 ? "less" : ""}" style="--w:${Math.abs(h.bar).toFixed(2)}"></i><b>${h.place}</b></li>`).join("") || `<li><span>${t("In nothing does he stand far from the others.")}</span></li>`}</ul><p class="gh-note">${t(`${o.says.length ? `Place among the ${Object.keys(GREATS).length}, by the moves he chose when he had others as good. ` : ""}Found Stockfish's first choice ${Math.round(100 * o.agrees)} times in 100.`)}</p>
      <h3 data-emb="-">${t("How he opens")}</h3><ul class="gh-opens">${line}</ul>
      <div class="gh-at" role="group" aria-label="Strength">${[["own", t(`At his own ${o.own}`)], ["mine", `At my level ${mine}`]].map(([k, w]) => `<button type="button" class="ilc-btn" data-at="${k}" aria-pressed="${k === held}">${w}</button>`).join("")}
        <select class="gh-level" aria-label="Another level"${HELD.includes(Number(held)) ? ` data-on` : ""}><option value="">Another level</option>${HELD.map((x) => `<option value="${x}"${String(x) === held ? " selected" : ""}>At ${x}</option>`).join("")}</select></div>
      <div class="gh-go"><div class="gh-side" role="group" aria-label="You play">${SIDES.map(([k, w]) => `<button type="button" class="ilc-btn" data-side="${k}" aria-pressed="${k === color}">${w}</button>`).join("")}</div>
        <select class="gh-clock" aria-label="Clock">${CLOCKS.map(([k, n]) => `<option value="${k}"${k === (settings.clock || "") ? " selected" : ""}>${n}</option>`).join("")}</select><button type="button" class="ilc-btn ilc-btn--primary gh-play">Play ${esc(o.name.split(" ").pop())}</button></div>${p === null ? "" : `<p class="gh-odds">About ${oddsWords(p)} for you at this strength.</p>`}</div>`;
    q(".gh-clock").onchange = (e) => { settings.clock = e.target.value; saveSettings(); }; q(".gh-level").onchange = (e) => strength(e.target.value || "own");
  }
  const strength = (to) => { held = to; settings.legendsAt = to; saveSettings(); const at = card.firstElementChild.scrollTop; draw(); card.firstElementChild.scrollTop = at; };
  const close = () => { card.hidden = true; if (opp) q(`[data-great="${opp.gid}"]`)?.focus({ preventScroll: true }); };
  const open = (g) => { opp = of(g); if (!opp) return; draw(); card.hidden = false; card.firstElementChild.scrollTop = 0; sound("move"); card.querySelector("[data-x]").focus({ preventScroll: true }); };
  async function begin() {
    if (!await mayStart()) return; const me = pickColor(color), elo = eloOf(opp), id = idOf(opp, elo);
    setCurrent({ mode: "computer", me, oppId: id, moves: [], startedAt: Date.now(), ladder: false, tc: settings.clock || "" });
    versus({ id, name: opp.name, rating: elo, you, white: me === "w" }); go("#game/resume");
  }
  v.firstElementChild.onclick = (e) => {
    const on = (s) => e.target.closest(s); let b;
    if ((b = on("[data-great]"))) open(b.dataset.great);
    else if ((b = on("[data-era]"))) q("#gh-" + b.dataset.era).scrollIntoView({ block: "start" });
    else if (on(".gh-any")) { const left = all.filter((o) => !beaten(o)), from = left.length ? left : all; open(from[Math.floor(Math.random() * from.length)].gid); }
    else if ((b = on("[data-at]"))) strength(b.dataset.at);
    else if ((b = on("[data-side]"))) { color = b.dataset.side; settings.lastColor = color; saveSettings(); draw(); }
    else if (on(".gh-play")) begin();
    else if (on("[data-x]") || e.target === card) close();
  };
  const esckey = (e) => { if (e.key === "Escape" && !card.hidden) close(); }; addEventListener("keydown", esckey); onLeave(() => removeEventListener("keydown", esckey));
  q(".gh-find").oninput = (e) => {
    const w = flat(e.target.value.trim()); let n = 0;
    for (const s of v.querySelectorAll(".gh-era")) { let here = 0; for (const b of s.querySelectorAll(".gh-man")) { b.hidden = !!w && !flat(of(b.dataset.great).name).includes(w); if (!b.hidden) here++; } s.hidden = !here; n += here; }
    q(".gh-none").hidden = !!n;
  };
}
const SHE = new Set(["gaprindashvili", "chiburdanidze", "polgar", "polgars", "xiejun", "stefanova", "kosteniuk", "koneru", "hou", "juwenjun"]);
