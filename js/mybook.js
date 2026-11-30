/* 1.24.0 — his own book, written from his games on this phone (the Library's books: js/screens/library.js; the room: js/library3d.js
   from Iron Ledger v8.33–v8.66). Nothing leaves the phone and nothing comes in: only the games he played here and their reviews.
   Four parts, each a shelf: I Openings (his first moves with each colour and how they went), II Best games (his wins, the most accurate
   first when reviewed), III Lessons (each reviewed game's blunders and mistakes with the better move), IV Opponents (who he played and how
   it went). A part with nothing in it yet is left out; with no games at all there is one chapter that says how the book fills. */
import { Chess } from "../vendor/chess.js";
import { games } from "./store.js";
import { loadReport } from "./review.js";
import { MYBOOK } from "./config.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const day = (at) => new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
const word = { win: "Won", loss: "Lost", draw: "Drawn" };
const tally = (gs) => { const t = { win: 0, draw: 0, loss: 0 }; for (const g of gs) if (t[g.mine] !== undefined) t[g.mine]++; return t; };
const tallyText = (t) => `${t.win} won · ${t.draw} drawn · ${t.loss} lost`;
const oppName = (g) => String(g.opp || "The computer").split(" · ")[0];

function sans(g) {                                            // the game's moves (SAN), or [] if its record can't be read
  try { const c = new Chess(); c.loadPgn(g.pgn || ""); return c.history(); } catch { return []; }
}
function movetext(list) {                                     // 1. e4 e5 2. Nf3 …
  return list.map((s, i) => (i % 2 ? "" : `<b class="mb-no">${i / 2 + 1}.</b> `) + esc(s)).join(" ");
}
function gameRow(g) {
  return `<li><span class="mb-res mb-${g.mine || "draw"}">${word[g.mine] || "—"}</span> against ${esc(oppName(g))}${g.oppRating ? ` (${g.oppRating})` : ""}, ${esc(day(g.at))}` +
    `${g.why ? ` <span class="mb-why">— ${esc(g.why)}</span>` : ""}</li>`;
}

function openings(all) {
  const chapters = [];
  for (const [me, colour] of [["w", "White"], ["b", "Black"]]) {
    const groups = new Map();
    for (const g of all.filter((x) => x.me === me)) {
      const s = sans(g); if (s.length < MYBOOK.openingPlies) continue;
      const key = s.slice(0, MYBOOK.openingPlies).map((m, i) => (i % 2 ? m : `${i / 2 + 1}.${m}`)).join(" ");
      if (!groups.has(key)) groups.set(key, []); groups.get(key).push(g);
    }
    [...groups.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, MYBOOK.openingsPerColour).forEach(([key, gs], k) => {
      const t = tally(gs);
      chapters.push({ id: `op-${me}-${k}`, title: `${colour}: ${key}`, games: gs.length,
        kicker: `Openings · with ${colour}`, head: `${key}`, deck: `${gs.length} game${gs.length === 1 ? "" : "s"} · ${tallyText(t)}`,
        body: `<p>With ${colour} the game went <b>${esc(key)}</b> ${gs.length === 1 ? "once" : gs.length + " times"}. ` +
          `${t.win > t.loss ? "It has served you well." : t.loss > t.win ? "It has cost you more games than it won — worth a look." : "Even so far."}</p>` +
          `<ul class="mb-games">${gs.slice(0, MYBOOK.listMax).map(gameRow).join("")}</ul>` });
    });
  }
  return chapters;
}
function best(all) {
  const wins = all.filter((g) => g.mine === "win").map((g) => { const r = loadReport(g.at); const acc = r && r.sides && r.sides[g.me === "w" ? "white" : "black"]; return { g, acc: acc ? acc.accuracy : null }; });
  wins.sort((a, b) => (b.acc ?? -1) - (a.acc ?? -1) || b.g.at - a.g.at);
  return wins.slice(0, MYBOOK.bestMax).map(({ g, acc }, k) => {
    const s = sans(g);
    return { id: `best-${k}`, title: `Beat ${oppName(g)}`, games: 1, kicker: "Best games", head: `A win against ${oppName(g)}`,
      deck: `${esc(day(g.at))} · ${g.me === "w" ? "White" : "Black"} · ${Math.ceil(s.length / 2)} moves${acc != null ? ` · ${acc}% accuracy` : ""}`,
      body: `<p>${g.why ? `It ended ${esc(g.why)}.` : "A win."}${acc == null ? " Not reviewed yet: review it from Me to see every move rated." : ""}</p><p class="mb-moves">${movetext(s)}</p>` };
  });
}
function lessons(all) {
  const out = [];
  for (const g of all) {
    const r = loadReport(g.at); if (!r || !Array.isArray(r.moves)) continue;
    const col = g.me === "w" ? "white" : "black";
    const bad = r.moves.filter((m) => m.color === col && (m.label === "blunder" || m.label === "mistake") && m.best);
    if (!bad.length) continue;
    const n = { blunder: bad.filter((m) => m.label === "blunder").length, mistake: bad.filter((m) => m.label === "mistake").length };
    out.push({ id: `les-${out.length}`, title: `${oppName(g)}: ${bad.length} to learn`, games: 0, kicker: "Lessons", head: `Against ${oppName(g)}`,
      deck: `${esc(day(g.at))} · ${n.blunder} blunder${n.blunder === 1 ? "" : "s"}, ${n.mistake} mistake${n.mistake === 1 ? "" : "s"}`,
      body: `<ul class="mb-lessons">${bad.slice(0, MYBOOK.listMax).map((m) => `<li><b>Move ${Math.ceil(m.ply / 2)}:</b> you played <b>${esc(m.san)}</b> (${m.label}); ` +
        `the better move was <b>${esc(m.best)}</b>.</li>`).join("")}</ul><p>Each one is a puzzle in Train → My mistakes.</p>` });
    if (out.length >= MYBOOK.lessonsMax) break;
  }
  return out;
}
function opponents(all) {
  const by = new Map(); for (const g of all) { const k = oppName(g); if (!by.has(k)) by.set(k, []); by.get(k).push(g); }
  return [...by.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, MYBOOK.opponentsMax).map(([name, gs], k) => {
    const t = tally(gs);
    return { id: `opp-${k}`, title: name, games: 0, kicker: "Opponents", head: name, deck: `${gs.length} game${gs.length === 1 ? "" : "s"} · ${tallyText(t)}`,
      body: `<ul class="mb-games">${gs.slice(0, MYBOOK.listMax).map(gameRow).join("")}</ul>` };
  });
}

/** → { title, parts: [{ part, chapters: [{ id, title, games, kicker, head, deck, body }] }] } */
export function myBook(all = games()) {
  const parts = [["Openings", openings(all)], ["Best games", best(all)], ["Lessons", lessons(all)], ["Opponents", opponents(all)]]
    .filter(([, ch]) => ch.length).map(([part, chapters]) => ({ part, chapters }));
  if (!parts.length) parts.push({ part: "Your book", chapters: [{ id: "start", title: "How this book fills", games: 0, kicker: "Your book", head: "A book of your own games",
    deck: "It writes itself as you play", body: "<p>Every game you finish here goes into this book: the openings you choose, your best wins, the lessons from each reviewed game and the opponents you meet. Play a game and come back.</p>" }] });
  return { title: MYBOOK.title, parts };
}
