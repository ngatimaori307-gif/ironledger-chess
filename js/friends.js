/* 1.37.0 — friends (his son's word 2 Jan: "make a friends list or section so me and my dad can add each other and vs each other and also continue our match we didnt finish … when sending a
   match request to a friend i can pick a 1 min match or 5 min or unlimited"). What stands in the book and how two phones come to the same: friendbook.js. How a letter gets there when the other
   app is shut: friendpost.js. Both are the same files as in his son's app. Here: the book is kept on this phone, the post is open while the app is on the screen, what comes is told on
   whatever page he is, a finished game goes to his games, and his games and the app's problem reports go to his son's app with the same post (sendgames.js). */
import { Chess } from "../vendor/chess.js";
import * as B from "./friendbook.js";
import { Post, newKey, codeOf, isHere } from "./friendpost.js";
import { settings, saveSettings, friendGames, addGame } from "./store.js";
import { myId, friends as before } from "./presence.js";
import { clkComment } from "./gameclock.js";
import { sure } from "./sure.js";
import { esc } from "./screens/ui.js";
import { record } from "./log.js";
export { B, isHere };
export const FR = { key: "ilc-book", keepMs: 150, restMs: 45000, bannerMs: 9000, againMs: 60000, clockMs: 500, claimKeptMs: 120000, heldFrom: 8, heldOn: 2, kept: 3, keptPlies: 10 };
const me = { book: null, post: null, making: null, looked: 0, rest: 0 };
export const state = me;
const emit = (kind, news = []) => document.dispatchEvent(new CustomEvent("ilc-friends", { detail: { kind, news } }));
const read = () => { try { const b = JSON.parse(localStorage.getItem(FR.key) || "null"); return b && b.friends && b.key ? b : null; } catch { return null; } };

export function ready() {
  return me.making ||= (async () => {
    let b = read(); if (!b) { const key = newKey(); b = { v: B.BOOK.v, key, code: await codeOf(key.pub), name: "", old: "", friends: {}, card: null }; } me.book = b; b.name = B.cleanName(settings.name);
    if (!b.before) {                                             // who he played before the list, and the games left unfinished then: every one was kept, and none could be gone back to. The last one, and of the others those that had got somewhere
      const kept = Object.entries(friendGames()).filter(([, g]) => g && !g.result && Array.isArray(g.moves) && g.moves.length >= B.CLOCK.fromPly).map(([code, g]) => ({ code, me: g.me, moves: g.moves, name: g.oppName, at: g.at || 0 })).sort((a, b) => b.at - a.at).filter((g, i) => !i || g.moves.length >= FR.keptPlies).slice(0, FR.kept);
      B.fromBefore(Chess, b, { id: myId(), list: before(), games: kept }); b.before = true;
    }
    me.post = new Post({ book: b, onLetter, onOwn: (pub, text) => { if (B.takeOwn(Chess, b, pub, text)) { keep(); emit("book"); } }, onState: (k) => { if (k === "wrote") { keep(); return; } for (const [, f] of list()) if (isHere(f) && B.came(f)) { keep(); emit("book"); } emit("state"); } });
    keep(); setInterval(flags, FR.clockMs); wake(); document.addEventListener("visibilitychange", seen); addEventListener("pagehide", () => me.post.here(false)); addEventListener("pageshow", seen);
    addEventListener("online", () => { if (!me.post.resting) for (const r of me.post.roads) r.start(); });
    addEventListener("storage", (e) => { if (e.key !== FR.key) return; const o = read(); if (!o || o.key.pub !== b.key.pub) return; Object.assign(b, B.mergeBooks(Chess, b, o), { key: b.key, code: b.code }); emit("book"); });      // the app open twice
    return me;
  })().catch((e) => { me.making = null; record("error", `friends: ${e.message}`, { stack: e.stack }); throw e; });
}
const list = () => Object.entries(me.book.friends).filter(([, f]) => f.me !== "no");
export const friends = () => list().map(([key, f]) => ({ key, f })).sort((a, b) => (isHere(b.f) - isHere(a.f)) || nameOf(a.f).localeCompare(nameOf(b.f)));
export const nameOf = (f) => f.as || f.name || (f.code ? B.showCode(f.code) : "your friend");
export function gameOf(gid) { for (const [key, f] of Object.entries(me.book.friends)) if (f.games[gid]) return { key, f, g: f.games[gid] }; return null; }
let due = 0; const put = () => { try { localStorage.setItem(FR.key, JSON.stringify(me.book)); } catch (e) { record("error", `the friends' book wasn't kept: ${e.message}`); } };
function keep() { if (!due) due = setTimeout(() => { due = 0; put(); }, FR.keepMs); }
function wake() { clearTimeout(me.rest); if (document.visibilityState !== "visible") return; me.post.wake(); me.post.card().catch(() => {}); links(); save(); }
function seen() {
  if (document.visibilityState === "visible") { clearTimeout(me.rest); if (me.post.resting) wake(); else me.post.here(true); return; }
  if (due) { clearTimeout(due); due = 0; put(); } me.post.here(false); clearTimeout(me.rest); me.rest = setTimeout(() => me.post.rest(), FR.restMs);      // a look at a message and back keeps the post open
}
/* somebody from before the list: his new app is found by the fingerprint of the name his old one had, and the two are joined without a question */
async function links() {
  if (Date.now() - me.looked < FR.againMs) return; me.looked = Date.now();
  for (const [key, f] of list()) { if (f.pub || !f.old) continue; const pub = await me.post.findWas(f.old).catch(() => null); if (pub && B.link(me.book, key, pub, await codeOf(pub))) { keep(); me.post.write(me.book.friends[pub]); emit("book"); } }
}
async function onLetter(pub, code, text) {
  const news = B.take(Chess, me.book, pub, code, text), f = me.book.friends[pub]; if (f) { B.prune(f); if (f.me === "yes" && !f.wrote) me.post.write(f); } keep();
  emit("book", news); save(); tell(news); dispatchEvent(new CustomEvent("ilc-letter", { detail: pub }));      // (sendgames.js: which parcels his son's app has)
}
/* somebody out of time, whatever page he is on */
function flags() { for (const [key, f] of list()) for (const g of Object.values(f.games)) if (g.tc && B.status(g) === "on" && B.flag(Chess, g, isHere(f))) { sent(f); const news = [{ what: "over", friend: key, game: g.gid }]; emit("book", news); save(); tell(news); } }
/* a finished game with a friend goes to his games, once. One that was called for the other (his phone was gone) waits a little: a move of his may still come */
function save() {
  for (const [, f] of Object.entries(me.book.friends)) for (const g of Object.values(f.games)) {
    if (g.saved || B.status(g) !== "over" || g.result === "*" || g.m.length < 2 || (g.end && g.end.claim && Date.now() - g.at < FR.claimKeptMs)) continue; g.saved = true; const chess = new Chess(), his = nameOf(f), times = g.tc && g.m.every((_, i) => Number.isFinite((g.log || [])[i]));
    g.m.forEach((u, i) => { chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); if (times) chess.setComment(clkComment(g.log[i])); });
    const date = new Date(g.at); for (const [k, v] of Object.entries({ White: g.me === "w" ? "You" : his, Black: g.me === "b" ? "You" : his, Result: g.result, Date: date.toISOString().slice(0, 10).replace(/-/g, "."), ...(g.tc ? { TimeControl: g.tc } : {}) })) chess.setHeader(k, v);
    addGame({ at: Date.now(), mode: "friend", opp: his, me: g.me, result: g.result, why: why(g, his), mine: g.result === "1/2-1/2" ? "draw" : (g.result === "1-0") === (g.me === "w") ? "win" : "loss", moves: g.m.length, pgn: chess.pgn(), ladder: false }); keep();
  }
}

/* ---- what he does. Each is done here at once and goes off by itself: no answer from the other phone is waited for. ---- */
const sent = (f) => { keep(); emit("book"); if (me.post.resting) wake(); return me.post.write(f); };
export async function add(text) {
  const code = B.cleanFriendCode(text); if (code.length !== B.BOOK.codeLength) return { why: `A friend code has ${B.BOOK.codeLength} letters and numbers` }; if (code === me.book.code) return { why: "That's your own code" };
  const have = Object.entries(me.book.friends).find(([, f]) => f.code === code); if (have && have[1].me === "yes" && have[1].they !== "no") return { why: have[1].they === "yes" ? `${nameOf(have[1])} is on your list already` : "Asked already: waiting for their yes" };
  if (!me.post.open()) return { why: "No way out to the internet just now" };
  const pub = have ? have[1].pub : await me.post.find(code); if (!pub) return { why: "Nobody with that code yet. They open Friends in their app once, then it works" };
  const f = me.book.friends[pub] ||= { pub, code, name: "", me: "", they: "", old: "", at: Date.now(), here: 0, games: {} }; f.me = "yes"; f.at = Date.now(); sent(f); return { f, key: pub, yes: f.they === "yes" };
}
export function befriend(key, yes) { const f = me.book.friends[key]; if (!f) return; if (yes) { f.me = "yes"; f.at = Date.now(); } else B.forget(f); return sent(f); }
export function drop(key) { delete me.book.friends[key]; keep(); emit("book"); }
export const challenge = (key, colour, tc = "") => { const f = me.book.friends[key], g = B.challenge(f, colour === "r" ? (crypto.getRandomValues(new Uint8Array(1))[0] % 2 ? "w" : "b") : colour, tc); sent(f); return g.gid; };
const act = (gid, what) => { const x = gameOf(gid); if (!x || !what(x.g, isHere(x.f))) return false; sent(x.f); save(); return true; };
export const accept = (gid) => act(gid, (g) => B.accept(Chess, g)), refuse = (gid) => act(gid, (g) => B.refuse(Chess, g)), resign = (gid) => act(gid, (g) => B.resign(Chess, g)), move = (gid, uci) => act(gid, (g, here) => B.move(Chess, g, uci, here)), ask = (gid, what) => act(gid, (g) => B.ask(Chess, g, what)), answer = (gid, yes) => act(gid, (g) => B.answer(Chess, g, yes));
export function rename(key, as) { const f = me.book.friends[key]; if (f) { f.as = B.cleanName(as); keep(); emit("book"); } }
export function myName(n) { const was = me.book.name; me.book.name = B.cleanName(n); if (me.book.name !== was) for (const [, f] of list()) if (f.pub) me.post.write(f); keep(); }
/* an entry that could be the same person as this new friend: his games wait there, and nobody answers under it any more */
const maybeSame = (key) => { const f = me.book.friends[key]; return f ? list().find(([k, o]) => k !== key && (!o.pub || !isHere(o)) && (o.name.toLowerCase() === f.name.toLowerCase() || (!o.pub && Object.keys(o.games).length))) : null; };

/* ---- what came, told on whatever page he is ---- */
export const why = (g, his) => (g.why === "resigned" ? (g.end && g.end.me ? "you resigned" : `${his} resigned`) : g.why.startsWith("time") ? `${g.end && g.end.me ? "you" : his} ran out of ${g.why}` : g.why);
const won = (g) => (g.result === "1/2-1/2" ? "a draw" : g.result === "*" ? "it counts for nobody" : (g.result === "1-0") === (g.me === "w") ? "you won" : "you lost");
export function banner(text, go, key = "Play") {
  let el = document.getElementById("fr-banner"); if (!el) { el = document.createElement("div"); el.id = "fr-banner"; el.className = "fr-banner"; el.setAttribute("role", "status"); document.body.append(el); }
  el.innerHTML = `<span>${esc(text)}</span>${go ? `<button type="button" class="ilc-btn ilc-btn--primary" data-go>${esc(key)}</button>` : ""}<button type="button" class="fr-x" data-x aria-label="Close">✕</button>`; el.hidden = false; clearTimeout(banner.t); banner.t = setTimeout(() => { el.hidden = true; }, FR.bannerMs);
  el.onclick = (e) => { if (e.target.closest("[data-go]")) location.hash = go; if (e.target.closest("[data-go], [data-x]")) el.hidden = true; }; try { navigator.vibrate && navigator.vibrate(60); } catch { /* none */ }
}
addEventListener("hashchange", () => { const el = document.getElementById("fr-banner"); if (el) el.hidden = true; });
const busy = () => document.documentElement.hasAttribute("data-board");      // a game is on: nothing stands up over it, a line at the top says it
async function tell(news) {
  for (const n of news) {
    const f = me.book.friends[n.friend], x = n.game ? gameOf(n.game) : null; if (!f) continue; const who = nameOf(f), at = n.game ? "#friend/g:" + n.game : "#friend"; if ((n.game && location.hash === at) || (n.what === "moved" && location.hash === "#friend")) continue;
    if (n.what === "asks") { if (busy()) banner(`${who} would like to be your friend`, "#friend", "Look"); else if (await sure(`${who} would like to be your friend`, { more: `Their code is ${B.showCode(f.code)}.`, yes: "Add", no: "Later", still: () => f.me === "" })) await welcome(n.friend); }
    else if (n.what === "yes") banner(`${who} is your friend now`, "#friend", "Look"); else if (n.what === "no") banner(`${who} isn't on your list any more`);
    else if (n.what === "challenge") { if (busy()) banner(`${who} challenges you`, "#friend", "Look"); else if (await sure(`${who} challenges you`, { more: `${B.timeWords(x.g.tc)}. You play ${x.g.me === "b" ? "Black" : "White"}.`, yes: "Play", no: "Later", still: () => B.status(x.g) === "offer" && !!gameOf(n.game) }) && accept(n.game)) location.hash = at; }
    else if (n.what === "accepted") { if (location.hash === "#friend" && !busy()) location.hash = at; else banner(`${who} plays. ${B.myTurn(x.g) ? "Your move" : "Their move"}`, at); }
    else if (n.what === "refused") banner(`${who} doesn't play just now`); else if (n.what === "back") banner(`Your game with ${who} is here: move ${1 + (x.g.m.length >> 1)}`, at, "Go on");
    else if (n.what === "moved") banner(`${who} played ${n.san}. Your move`, at); else if (n.what === "over") banner(`${who}: ${why(x.g, who)}: ${won(x.g)}`, at, "Look"); else if (n.what === "asked") banner(n.ask === "draw" ? `${who} offers a draw` : `${who} would call the game off`, at, "Look");
  }
}
/* a new friend let in; and is it somebody he had already, on another phone? */
export async function welcome(key) {
  befriend(key, true); const was = maybeSame(key); if (!was) return; const n = Object.values(was[1].games).find((g) => B.status(g) === "on");
  if (await sure(`Is this the same ${nameOf(was[1])} as before?`, { more: n ? `Then your game goes on: move ${1 + (n.m.length >> 1)}.` : "Then the two are one on your list.", yes: "The same", no: "Somebody else" }) && B.same(Chess, me.book, was[0], key)) sent(me.book.friends[key]);
}

/* Fair play: a game with a friend that isn't over has no analysis board, however long it waits: none of its positions from the heldFrom-th half-move, and none up to heldOn half-moves past where
   it stands (his son's app holds to the same, friendkeep.py). → the friend's name, or "" */
const posKey = (c) => c.fen().split(" ").slice(0, 2).join(" "); let held = { of: "", at: new Map() };
export function heldBy(chess) {
  const b = me.book || read(); if (!b) return ""; const going = Object.values(b.friends).flatMap((f) => Object.values(f.games).filter((g) => B.status(g) === "on").map((g) => ({ who: nameOf(f), m: g.m }))), of = going.map((x) => x.who + x.m.join("")).join("|");
  if (held.of !== of) {
    held = { of, at: new Map() };
    for (const { who, m } of going) { const c = new Chess(); for (let i = 0; i < m.length; i++) { c.move({ from: m[i].slice(0, 2), to: m[i].slice(2, 4), promotion: m[i][4] }); if (i + 1 >= FR.heldFrom) held.at.set(posKey(c), who); }
      const on = (left) => { for (const mv of c.moves({ verbose: true })) { c.move(mv); held.at.set(posKey(c), who); if (left > 1) on(left - 1); c.undo(); } }; if (m.length >= FR.heldFrom) on(FR.heldOn); }
  }
  return held.at.get(posKey(chess)) || "";
}
/* Home: whose move it is, if it is his → [words, where, what the key says], or null */
export function homeLine() {
  if (!me.book) return null; const all = list(), mine = all.flatMap(([, f]) => Object.values(f.games).map((g) => ({ f, g }))).filter(({ g }) => B.myTurn(g) || (B.status(g) === "offer" && !g.mine)).sort((a, b) => b.g.at - a.g.at), asks = all.filter(([, f]) => f.me === "" && f.they === "yes");
  if (mine.length) { const { f, g } = mine[0]; return g.started ? [`Your move against ${nameOf(f)}`, mine.length === 1 ? "#friend/g:" + g.gid : "#friend", `Move ${1 + (g.m.length >> 1)}`] : [`${nameOf(f)} challenges you`, "#friend", "Look"]; }
  return asks.length ? [`${nameOf(asks[0][1])} would like to be your friend`, "#friend", "Look"] : null;
}
/* once, when the app stands (app.js): for somebody with friends, now or from before the list. Somebody without any is asked about only when he opens Friends */
export const begin = () => { if (read() || before().length) return ready(); };
