/* Friends, and the games with them (v9.80 of Iron Ledger, 1.37.0 of Iron Ledger Chess; his word 2 Jan 14:44: "make a friends list or section so me and my
   dad can add each other and vs each other and also continue our match we didnt finish"). The same file in both apps: what one writes, the other reads.

   The book is a plain object: who I am, my friends, and the games with each. A letter to a friend says how things stand between us, all of it each time: that I
   count him a friend, every game that isn't over, and the last few that are. So a letter that is late, lost or read twice does no harm: the next one says it all
   again, and taking one in only goes forward (a longer game, a game that is over). Nothing in this file draws, keeps or sends anything.

     book    { v, key: {secret, pub}, code, name, old, friends: { <key>: friend } }
     friend  { pub, code, name, me, they, old, at, here, games: { <gid>: game }, wrote, wants, got }     me / they: "yes" | "no" | "" (what I, what he says to being friends)
             wants: his app would like this one's finished games and problem reports · got: the numbers of the parcels of them that it has (friendpost.js parcel)
     game    { gid, me: "w"|"b", mine, started, refused, m: [uci …], end: null | {how, me}, ask: null | {what, me, ply, no}, at, result, why }
             mine: I asked for it · end.how: "resign" (me: I did), "time" (me: mine ran out), "draw", "off" (called off, counts for nobody) · ask: a draw, or calling it off, asked for at that ply
             with a clock: tc "300+3", left: {w, b} in ms after each side's last move, since: when this phone saw the move that is being answered, seen: he was there to see mine */
export const BOOK = { v: 2, codeLength: 10, alphabet: "ABCDEFGHJKMNPQRSTUVWXYZ23456789", name: 24, friends: 40, plies: 1000, tellOver: 6, keepOver: 200, letterBytes: 24000, gotKept: 32 };
const SQUARES = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", PROMOTES = { q: "~", r: "*", b: "+", n: "=" };
const other = (c) => (c === "w" ? "b" : "w"), square = (i) => "abcdefgh"[i % 8] + (1 + (i >> 3)), index = (s) => "abcdefgh".indexOf(s[0]) + 8 * (s[1] - 1);

export const cleanName = (s) => String(s || "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, BOOK.name);
export const cleanFriendCode = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, BOOK.codeLength);
export const showCode = (c) => c.slice(0, 5) + "-" + c.slice(5);
/* two letters a move, one more for a promotion: a game of 200 moves each fits in a small letter */
export const packMoves = (m) => m.map((u) => SQUARES[index(u)] + SQUARES[index(u.slice(2))] + (PROMOTES[u[4]] || "")).join("");
export function unpackMoves(s) {
  const back = Object.fromEntries(Object.entries(PROMOTES).map(([k, v]) => [v, k])), out = [];
  for (const [, a, b, p] of String(s || "").matchAll(/([A-Za-z0-9_-])([A-Za-z0-9_-])([~*+=]?)/g)) out.push(square(SQUARES.indexOf(a)) + square(SQUARES.indexOf(b)) + (back[p] || ""));
  return out.slice(0, BOOK.plies);
}

/* The clock (his word 2 Jan 15:06: "pick a 1 min match or 5 min or unlimited etc multiple options"). Each phone keeps its own player's time, from the moment the other's move stands on its board to
   his answer, and says with the move how much is left: what the line between the two takes is nobody's time, and no two phones have to agree what time it is. As against the computer, the clocks start once
   each side has made a move. Out of time says the phone of the one who is; only when that phone is gone (shut, no battery) may the other say it for him, a while after his clock has reached nothing here,
   and a move of his that was under way all the same puts it right again. */
export const TIMES = [["", "Unlimited", "Unlimited"], ["60+0", "1 minute", "1 min"], ["120+1", "2 min + 1 s", "2 + 1"], ["180+0", "3 minutes", "3 min"], ["180+2", "3 min + 2 s", "3 + 2"], ["300+0", "5 minutes", "5 min"], ["600+0", "10 minutes", "10 min"], ["900+10", "15 min + 10 s", "15 + 10"], ["1800+0", "30 minutes", "30 min"]];      // the third: on a small key
export const CLOCK = { fromPly: 2, graceMs: 8000, graceHereMs: 20000 };
const control = (tc) => { const m = /^(\d{1,5})\+(\d{1,3})$/.exec(tc || ""); return m && +m[1] ? { base: m[1] * 1000, inc: m[2] * 1000 } : null; };
export const timeWords = (tc) => (TIMES.find(([k]) => k === (tc || "")) || [0, control(tc) ? `${+(control(tc).base / 60000).toFixed(1)} min + ${control(tc).inc / 1000} s` : "Unlimited"])[1];
/* what the two clocks show now → { w, b, runs: the side whose clock is going, or "" } */
export function clocks(g, now = Date.now()) {
  if (!g.tc || !g.left) return null; const s = turn(g), runs = status(g) === "on" && g.m.length >= CLOCK.fromPly && g.since && (s === g.me || g.seen) ? s : ""; return { w: g.left.w, b: g.left.b, ...(runs ? { [s]: g.left[s] - Math.max(0, now - g.since) } : {}), runs };
}
/* Could this side still give mate at all? The rules' own test: a pawn, rook or queen; or a knight or bishop with help */
export function canMate(fen, side) {
  const own = (c) => (c === c.toUpperCase()) === (side === "w"), all = [...fen.split(" ")[0]].filter((c) => /[a-z]/i.test(c)), my = all.filter(own).map((c) => c.toLowerCase()), his = all.filter((c) => !own(c)).map((c) => c.toLowerCase());
  if (my.some((c) => "prq".includes(c))) return true; const knights = my.filter((c) => c === "n").length, bishops = my.filter((c) => c === "b").length;
  if (knights) return my.length > 2 || his.some((c) => "pnbr".includes(c)); if (!bishops) return false;
  const shades = new Set(); fen.split(" ")[0].split("/").forEach((row, y) => { let x = 0; for (const c of row) { if (/\d/.test(c)) x += +c; else { if (/b/i.test(c)) shades.add((x + y) % 2); x++; } } });
  return shades.size > 1 || [...my, ...his].some((c) => c === "p" || c === "n");
}

export const turn = (g) => (g.m.length % 2 ? "b" : "w"), myTurn = (g) => status(g) === "on" && turn(g) === g.me;
export const status = (g) => (g.end || g.result ? "over" : g.refused ? "no" : g.started ? "on" : "offer");
/* an offer stands until the other one has moved, or has said no */
export function standing(g) {
  const a = g.ask; if (!a || a.no || status(g) !== "on") return null;
  const his = a.me ? other(g.me) : g.me; for (let i = a.ply; i < g.m.length; i++) if ((i % 2 ? "b" : "w") === his) return null; return a;
}
export function newGame(me, mine, gid = "", tc = "") {
  const r = gid ? [] : crypto.getRandomValues(new Uint32Array(BOOK.codeLength)); return { gid: gid || [...r].map((x) => BOOK.alphabet[x % BOOK.alphabet.length]).join(""), me, mine, started: false, refused: false, m: [], end: null, ask: null, at: Date.now(), result: "", why: "", tc: control(tc) ? tc : "", left: control(tc) ? { w: control(tc).base, b: control(tc).base } : null, since: 0, seen: false, log: [] };
}

/* The rules are chess.js, the same file in both apps. play(moves) → { chess, moves: the legal ones from the start, san: the last of them as it is written } */
export function play(Chess, moves) {
  const chess = new Chess(), ok = []; let san = "";
  for (const u of moves) { let d = null; try { d = chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { break; } if (!d) break; ok.push(d.from + d.to + (d.promotion || "")); san = d.san; }
  return { chess, moves: ok, san };
}
/* what the board itself decides, and what was agreed or given up → [result, why, whose doing] */
function ending(g, chess) {
  if (chess.isCheckmate()) return [chess.turn() === "w" ? "0-1" : "1-0", "checkmate"];
  if (chess.isStalemate()) return ["1/2-1/2", "stalemate"];
  if (chess.isInsufficientMaterial()) return ["1/2-1/2", "not enough pieces to mate"];
  if (chess.isThreefoldRepetition()) return ["1/2-1/2", "the same position three times"];
  if (chess.isDraw()) return ["1/2-1/2", "the fifty-move rule"];
  if (!g.end) return ["", ""];
  if (g.end.how === "time") { const lost = g.end.me ? g.me : other(g.me), can = canMate(chess.fen(), other(lost)); return can ? [lost === "w" ? "0-1" : "1-0", "time"] : ["1/2-1/2", "time, with nothing left to mate with"]; }
  if (g.end.how === "resign") return [(g.end.me ? g.me : other(g.me)) === "w" ? "0-1" : "1-0", "resigned"];
  return g.end.how === "draw" ? ["1/2-1/2", "agreed"] : ["*", "called off"];
}
export function settle(Chess, g) {                                      // the moves made legal, the result worked out again
  const p = play(Chess, g.m); g.m = p.moves; g.san = p.san; if (g.end && g.end.claim && g.m.length > g.end.ply) g.end = null;      // (said for him, and he had moved all the same)
  [g.result, g.why] = ending(g, p.chess); return p.chess;
}

/* ---- what he says and what I have, made one. Both phones come to the same whichever way round it is done. ---- */
const moreMoves = (a, b) => { const [s, l] = a.length <= b.length ? [a, b] : [b, a]; return s.every((u, i) => l[i] === u) || s.length < l.length ? l : a.join() < b.join() ? a : b; };
const endKey = (g) => { const e = g.end; return e ? `${{ resign: 1, time: e.claim ? 4 : 2, draw: 3, off: 5 }[e.how]}${["resign", "time"].includes(e.how) ? (e.me ? g.me : other(g.me)) : ""}` : "9"; };
function oneAsk(a, b, g) {                                              // the later one; a "no" to it counts; two asks for the same thing are a yes
  if (!a || !b) return [a || b, null]; if (a.ply !== b.ply) return [a.ply > b.ply ? a : b, null];
  if (a.me !== b.me) return a.what === b.what && !a.no && !b.no ? [a, { how: a.what, me: false }] : [(a.me ? g.me : other(g.me)) === "w" ? a : b, null];
  return [{ ...a, no: a.no || b.no }, null];
}
export function mergeGame(Chess, mine, his, own = false, now = Date.now()) {
  const g = { ...mine }, had = mine.m.length; g.started = mine.started || his.started;
  g.m = moreMoves(mine.m, his.m); g.refused = (mine.refused || his.refused) && g.m.length < 2;
  const holds = (e) => own || (!!mine.end && !mine.end.claim && !e.claim) || (!e.me && (e.how === "resign" || (e.how === "time" && !e.claim) || !!(mine.ask && mine.ask.me && mine.ask.what === e.how && !mine.ask.no)));      // he can't give up for me, nor agree to what I never asked
  const ends = [mine, his].filter((x) => x.end && (x === mine || holds(x.end))).sort((a, b) => (endKey(a) < endKey(b) ? -1 : 1)); g.end = ends.length ? ends[0].end : null;
  const [ask, both] = oneAsk(mine.ask, his.ask, g); g.ask = ask; if (both && !g.end) g.end = both;
  if (g.end && g.end.claim && g.m.length > g.end.ply) g.end = null;
  if (mine.tc) {                                                        // each side's time is what its own phone says
    const h = other(g.me); g.left = { ...mine.left }; if (his.left && !own && his.m.length >= (mine.told || 0)) { g.left[h] = his.left[h]; g.told = his.m.length; }
    if (own && his.left && his.m.length > had) g.left = { ...his.left }; if (g.m.length > had) { g.since = now; g.seen = true; g.log = [...(mine.log || [])]; if (g.m.length === had + 1 && turn(g) === g.me) g.log[had] = Math.round(g.left[h]); }
  }
  g.at = Math.max(mine.at || 0, his.at || 0); if (g.m.join() !== mine.m.join() || endKey(g) !== endKey(mine)) settle(Chess, g);      // (the whole game is played through for it: only when something has changed)
  return { game: g, moved: g.m.length - had };
}

/* ---- letters ---- */
const packGame = (g) => ({ i: g.gid, w: g.me === "w" ? 1 : 0, y: g.mine ? 1 : 0, s: g.refused ? 2 : g.started ? 1 : 0, m: packMoves(g.m), e: g.end ? [g.end.how, g.end.me ? 1 : 0, g.end.ply || 0, g.end.claim ? 1 : 0] : 0, ...(g.tc ? { c: g.tc, k: [Math.round(g.left.w), Math.round(g.left.b)] } : {}), q: g.ask ? [g.ask.what, g.ask.me ? 1 : 0, g.ask.ply, g.ask.no ? 1 : 0] : 0, t: g.at, l: g.san || "" });      // l: the last move in words, for the phone's own notice of it (friendwatch.py)
/* his letter's game seen from my side (own: my own letter, read back) */
function unpackGame(p, own) {
  if (!p || typeof p.i !== "string" || !/^[A-Za-z0-9-]{4,24}$/.test(p.i)) return null; const x = (v) => (own ? !!v : !v), e = Array.isArray(p.e) && ["resign", "time", "draw", "off"].includes(p.e[0]) ? p.e : null, q = Array.isArray(p.q) && ["draw", "off"].includes(p.q[0]) ? p.q : null;
  const tc = control(p.c) ? p.c : "", most = tc ? 20 * control(tc).base + 3600000 : 0, left = tc && Array.isArray(p.k) ? { w: Math.min(most, Math.max(0, Number(p.k[0]) || 0)), b: Math.min(most, Math.max(0, Number(p.k[1]) || 0)) } : tc ? { w: control(tc).base, b: control(tc).base } : null;
  return { gid: p.i, me: !!p.w === own ? "w" : "b", mine: x(p.y), started: p.s === 1, refused: p.s === 2, m: unpackMoves(p.m), end: e ? { how: e[0], me: x(e[1]), ...(e[0] === "time" ? { ply: Math.max(0, e[2] | 0), claim: !!e[3] } : {}) } : null, ask: q ? { what: q[0], me: x(q[1]), ply: Math.max(0, q[2] | 0), no: !!q[3] } : null, at: Number(p.t) || 0, result: "", why: "", tc, left, since: Date.now(), seen: true, log: [] };
}
export function letter(book, f, extra = {}) {
  const all = Object.values(f.games).sort((a, b) => b.at - a.at), on = all.filter((g) => status(g) !== "over" && status(g) !== "no"), done = all.filter((g) => !on.includes(g)).slice(0, BOOK.tellOver), out = { v: BOOK.v, n: book.name, f: f.me === "yes" ? 1 : 0, g: f.me === "yes" ? [...on, ...done].map(packGame) : [], ...extra };
  if (book.old) out.old = book.old; while (out.g.length && JSON.stringify(out).length > BOOK.letterBytes) out.g.pop(); return out;
}
/* A letter taken into the book → what is new in it: [{ what, friend, game?, san? }]
     asks (he would be my friend) · yes · no · challenge · accepted · refused · moved · asked · answered · over · back (a game of ours this phone hadn't got) */
export function take(Chess, book, pub, code, text, now = Date.now()) {
  if (!text || typeof text !== "object" || pub === book.key.pub) return []; const news = []; let key = pub, f = book.friends[pub];
  if (!f && text.f !== 1) return [];
  const known = !f && text.old ? Object.keys(book.friends).find((k) => !book.friends[k].pub && book.friends[k].old === text.old) : null;
  if (known) { f = book.friends[known]; delete book.friends[known]; Object.assign(f, { pub, code }); book.friends[pub] = f; }      // someone from before the list: the same person, by the name his app had then
  if (!f) { if (Object.keys(book.friends).length >= BOOK.friends) return []; f = book.friends[pub] = { pub, code, name: cleanName(text.n) || "Somebody", me: "", they: "", old: "", at: now, here: 0, games: {} }; }
  const was = f.they; f.they = text.f === 1 ? "yes" : "no"; if (text.n) f.name = cleanName(text.n) || f.name; if (typeof text.old === "string") f.old = text.old.slice(0, BOOK.codeLength); f.wants = text.w === 1; f.got = Array.isArray(text.got) ? text.got.filter(Number.isInteger).slice(-BOOK.gotKept) : [];
  if (f.they !== was) { f.at = now; if (f.they === "no") { if (f.me === "yes") news.push({ what: "no", friend: key }); } else if (f.me === "") news.push({ what: "asks", friend: key }); else if (f.me === "yes" && !f.before) news.push({ what: "yes", friend: key }); }
  if (f.me !== "yes" || f.they !== "yes") return news;
  for (const p of Array.isArray(text.g) ? text.g.slice(0, BOOK.keepOver) : []) { const his = unpackGame(p, false); if (his) news.push(...takeGame(Chess, f, his, now).map((n) => ({ ...n, friend: key }))); }
  return news;
}
function takeGame(Chess, f, his, now) {
  const mine = f.games[his.gid];
  if (!mine) {
    if (his.refused) return []; settle(Chess, his); if (!his.started && his.mine) return [];        // (my own challenge, which this phone no longer knows, isn't mine to answer)
    f.games[his.gid] = his; return status(his) === "offer" ? [{ what: "challenge", game: his.gid }] : status(his) === "on" ? [{ what: "back", game: his.gid }] : [];
  }
  const before = status(mine), asked = standing(mine), { game, moved } = mergeGame(Chess, mine, his, false, now); f.games[his.gid] = game; const after = status(game), asks = standing(game), one = { game: his.gid };
  if (after === "over") return before === "over" ? [] : [{ what: "over", ...one }];
  if (before === "offer" && after === "no") return [{ what: "refused", ...one }];
  const out = []; if (before === "offer" && after === "on" && game.mine) out.push({ what: "accepted", ...one });
  if (moved > 0 && turn(game) === game.me) out.push({ what: "moved", ...one, san: game.san });
  if (asks && !asks.me && !(asked && !asked.me && asked.ply === asks.ply)) out.push({ what: "asked", ...one, ask: asks.what });
  if (asked && asked.me && game.ask && game.ask.no) out.push({ what: "answered", ...one, ask: asked.what });
  return out;
}
/* my own letter read back from the post (this phone's book was lost or is older): what it says of my side counts as mine */
export function takeOwn(Chess, book, pub, text) {
  const f = book.friends[pub]; if (!f || !text || text.f !== 1 || !Array.isArray(text.g)) return false; let changed = false;
  for (const p of text.g) { const g = unpackGame(p, true), mine = g && f.games[g.gid]; if (!g) continue; if (!mine) { settle(Chess, g); f.games[g.gid] = g; changed = true; continue; }
    const was = JSON.stringify(mine); g.ask = mine.ask || g.ask; f.games[g.gid] = mergeGame(Chess, mine, g, true).game; changed = changed || JSON.stringify(f.games[g.gid]) !== was; }
  return changed;
}

/* ---- what I do. Each says whether it could be done; the letter is written afterwards. ---- */
const touch = (Chess, g) => { g.at = Date.now(); settle(Chess, g); return true; };
export const challenge = (f, me, tc = "") => { const g = newGame(me, true, "", tc); f.games[g.gid] = g; return g; };
export const accept = (Chess, g) => (status(g) === "offer" && !g.mine ? ((g.started = true), (g.since = Date.now()), touch(Chess, g)) : false);
export const refuse = (Chess, g) => (status(g) === "offer" ? ((g.refused = true), touch(Chess, g)) : false);                    // his challenge, or my own taken back
/* here: he is there to see it (friendpost.js isHere); else his clock waits until he comes (came) */
export function move(Chess, g, uci, here = true, now = Date.now()) {
  if (!myTurn(g)) return false; const n = g.m.length, c = clocks(g, now); if (c && c[g.me] <= 0) { flag(Chess, g, here, now); return false; }
  g.m = [...g.m, uci]; if (g.ask && !standing(g)) g.ask = null; touch(Chess, g); if (g.m.length === n) return false;
  if (c) { g.left = { ...g.left, [g.me]: c[g.me] + (c.runs ? control(g.tc).inc : 0) }; g.log = [...(g.log || [])]; g.log[n] = Math.round(g.left[g.me]); g.since = now; g.seen = here; } return true;
}
export function came(f, now = Date.now()) { let n = 0; for (const g of Object.values(f.games)) if (g.tc && status(g) === "on" && !myTurn(g) && !g.seen) { g.seen = true; g.since = now; n++; } return n; }
/* Is somebody out of time? Mine: my phone says so. His: only when his own hasn't said it a good while after. → true: the game is over by it */
export function flag(Chess, g, here, now = Date.now()) {
  const c = clocks(g, now); if (!c || !c.runs) return false; const my = c.runs === g.me; if (c[c.runs] > (my ? 0 : -(here ? CLOCK.graceHereMs : CLOCK.graceMs))) return false;
  g.left = { ...g.left, [c.runs]: 0 }; g.end = { how: "time", me: my, ply: g.m.length, ...(my ? {} : { claim: true }) }; return touch(Chess, g);
}
export const resign = (Chess, g) => (status(g) === "on" ? ((g.end = { how: "resign", me: true }), touch(Chess, g)) : false);
export const ask = (Chess, g, what) => (status(g) === "on" && !standing(g) ? ((g.ask = { what, me: true, ply: g.m.length, no: false }), touch(Chess, g)) : false);
export function answer(Chess, g, yes) { const a = standing(g); if (!a || a.me) return false; if (yes) g.end = { how: a.what, me: true }; else g.ask = { ...a, no: true }; return touch(Chess, g); }

/* The same person on another phone, or in the new app: the games of the one from before go to him, and the old entry with them */
export function same(Chess, book, before, now) {
  const a = book.friends[before], b = book.friends[now]; if (!a || !b || a === b) return false;
  for (const g of Object.values(a.games)) b.games[g.gid] = b.games[g.gid] ? mergeGame(Chess, b.games[g.gid], g, true).game : g;
  b.old = b.old || a.old; delete book.friends[before]; return true;
}
export function forget(f) { f.me = "no"; f.games = {}; f.at = Date.now(); }
/* how we stand: { won, lost, drawn } over the games that count */
export function score(f) {
  const s = { won: 0, lost: 0, drawn: 0 }; for (const g of Object.values(f.games)) { if (g.result === "1/2-1/2") s.drawn++; else if (g.result === "1-0" || g.result === "0-1") s[(g.result === "1-0") === (g.me === "w") ? "won" : "lost"]++; } return s;
}
export function prune(f) {                                             // the games over long ago are in My games: only so many stay here
  const over = Object.values(f.games).filter((g) => ["over", "no"].includes(status(g))).sort((a, b) => b.at - a.at); for (const g of over.slice(BOOK.keepOver)) delete f.games[g.gid]; for (const g of over) if (status(g) === "no" && Date.now() - g.at > 86400000 * 3) delete f.games[g.gid];
}
/* two copies of one book (two windows of the app): everything of both */
export function mergeBooks(Chess, mine, his) {
  const out = { ...mine, friends: { ...mine.friends } };
  for (const [k, f] of Object.entries(his.friends || {})) {
    const m = out.friends[k]; if (!m) { out.friends[k] = f; continue; } const late = (f.at || 0) > (m.at || 0) ? f : m, games = late.me === "no" ? {} : { ...m.games };
    if (late.me !== "no") for (const g of Object.values(f.games)) games[g.gid] = games[g.gid] ? mergeGame(Chess, games[g.gid], g, true).game : g; out.friends[k] = { ...m, ...late, games, wrote: !m.wrote || (f.wrote && f.wrote.created_at > m.wrote.created_at) ? f.wrote : m.wrote };
  }
  for (const [k, f] of Object.entries(out.friends)) if (!f.pub && f.old) { const now = Object.keys(out.friends).find((x) => out.friends[x].pub && out.friends[x].old === f.old); if (now) same(Chess, out, k, now); }      // one copy knew him by his new key already
  return out;
}
/* his key is found (his card on the post): the entry from before gets it */
export function link(book, key, pub, code) { const f = book.friends[key]; if (!f || f.pub || book.friends[pub]) return false; delete book.friends[key]; Object.assign(f, { pub, code }); book.friends[pub] = f; return true; }

/* ---- from before the list (Play a Friend, v7.91–v9.79 and 1.6–1.36): who was played then, and the games left unfinished ---- */
export function fromBefore(Chess, book, { id, list = [], games = [] }) {
  if (id) book.old = id;
  for (const f of list) if (f.id && !Object.values(book.friends).some((x) => x.old === f.id)) book.friends["old:" + f.id] = { pub: "", code: "", name: cleanName(f.name) || "Friend", me: "yes", they: "", old: f.id, before: true, at: f.at || Date.now(), here: 0, games: {} };
  for (const k of games) {                                             // { code, me, host, moves, name, at }
    const moves = play(Chess, Array.isArray(k.moves) ? k.moves.map(String) : []).moves; if (moves.length < 2 || !["w", "b"].includes(k.me)) continue;
    const old = Object.values(book.friends).filter((f) => f.old), named = old.filter((f) => cleanName(k.name) && f.name.toLowerCase() === cleanName(k.name).toLowerCase()); let f = named[0] || (old.length === 1 ? old[0] : null);
    if (!f) f = book.friends["kept:" + k.code] = { pub: "", code: "", name: cleanName(k.name) || "Friend", me: "yes", they: "", old: "", before: true, at: k.at || Date.now(), here: 0, games: {} };
    const g = { ...newGame(k.me, !!k.host, "c-" + k.code), started: true, m: moves, at: k.at || Date.now() }; settle(Chess, g); if (status(g) === "on" && !f.games[g.gid]) f.games[g.gid] = g;
  }
  return book;
}
