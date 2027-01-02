/* 1.37.0 — friends, without a network: two phones that tell each other what stands in their books, in any order, late, twice or not at all; the clocks; his games and reports packed for his son's
   app; and no analysis of a friend's game that isn't over. node tools/friends_check.mjs */
import * as B from "../js/friendbook.js";
import { Chess } from "../vendor/chess.js";
import assert from "node:assert";
const book = (n, c) => ({ v: 2, key: { secret: "", pub: n }, code: c, name: n, old: "", friends: {} });
const tell = (from, to, now) => B.take(Chess, to, from.key.pub, from.code, JSON.parse(JSON.stringify(B.letter(from, from.friends[to.key.pub]))), now);
let K = book("Kahu", "KKKKKKKKKK"), D = book("Dad", "DDDDDDDDDD");
// K adds D
K.friends.Dad = { pub: "Dad", code: D.code, name: "", me: "yes", they: "", old: "", at: 1, here: 0, games: {} };
let n = tell(K, D); assert.deepEqual(n, [{ what: "asks", friend: "Kahu" }]); assert.deepEqual(tell(K, D), []);
D.friends.Kahu.me = "yes"; n = tell(D, K); assert.deepEqual(n, [{ what: "yes", friend: "Dad" }]); assert.equal(K.friends.Dad.name, "Dad");
// a challenge, accepted, moves
const g = B.challenge(K.friends.Dad, "w"); n = tell(K, D); assert.equal(n[0].what, "challenge"); const h = () => D.friends.Kahu.games[g.gid], mine = () => K.friends.Dad.games[g.gid];
assert.equal(h().me, "b"); assert(!B.accept(Chess, mine())); assert(B.accept(Chess, h())); n = tell(D, K); assert.deepEqual(n.map((x) => x.what), ["accepted"]);
assert(B.move(Chess, mine(), "e2e4") && !B.move(Chess, mine(), "d2d4")); n = tell(K, D); assert.deepEqual(n, [{ what: "moved", game: g.gid, san: "e4", friend: "Kahu" }]); assert.deepEqual(tell(K, D), []);
assert(!B.move(Chess, h(), "e2e4"), "an illegal move is refused"); assert.equal(h().m.length, 1); assert(B.move(Chess, h(), "e7e5")); tell(D, K); assert.equal(mine().m.length, 2);
// an old letter after a new one changes nothing
const oldLetter = JSON.parse(JSON.stringify(B.letter(K, K.friends.Dad))); B.move(Chess, mine(), "g1f3"); tell(K, D); assert.deepEqual(B.take(Chess, D, "Kahu", K.code, oldLetter), []); assert.equal(h().m.length, 3);
// a draw asked, answered no, asked again, yes
assert(B.ask(Chess, h(), "draw")); n = tell(D, K); assert.deepEqual(n, [{ what: "asked", game: g.gid, ask: "draw", friend: "Dad" }]); assert.deepEqual(tell(D, K), []); assert(B.answer(Chess, mine(), false)); n = tell(K, D); assert.deepEqual(n.map((x) => x.what), ["answered"]); assert.equal(B.status(h()), "on");
B.move(Chess, h(), "b8c6"); tell(D, K); B.ask(Chess, mine(), "draw"); tell(K, D); assert(B.standing(h())); B.move(Chess, mine(), "f1b5"); tell(K, D); assert(B.standing(h()), "his offer stands until I have moved"); B.move(Chess, h(), "a7a6"); tell(D, K); assert(!B.standing(mine()), "moving is a no");
B.ask(Chess, mine(), "draw"); tell(K, D); B.answer(Chess, h(), true); n = tell(D, K); assert.deepEqual(n.map((x) => x.what), ["over"]); assert.equal(mine().result, "1/2-1/2"); assert.equal(mine().why, "agreed"); assert.equal(h().result, "1/2-1/2");
// he can't agree to what wasn't asked, nor resign for me
const g2 = B.challenge(D.friends.Kahu, "w"); tell(D, K); B.accept(Chess, K.friends.Dad.games[g2.gid]); tell(K, D); const fake = JSON.parse(JSON.stringify(B.letter(D, D.friends.Kahu))); const fg = fake.g.find((x) => x.i === g2.gid);
fg.e = ["draw", 1]; B.take(Chess, K, "Dad", D.code, fake); assert.equal(B.status(K.friends.Dad.games[g2.gid]), "on"); fg.e = ["resign", 0]; B.take(Chess, K, "Dad", D.code, fake); assert.equal(B.status(K.friends.Dad.games[g2.gid]), "on"); B.resign(Chess, D.friends.Kahu.games[g2.gid]); n = tell(D, K); assert.equal(n[0].what, "over"); assert.equal(K.friends.Dad.games[g2.gid].result, "0-1");
// both resign at the same moment: the same result on both phones
const g3 = B.challenge(K.friends.Dad, "b"); tell(K, D); B.accept(Chess, D.friends.Kahu.games[g3.gid]); tell(D, K); B.resign(Chess, K.friends.Dad.games[g3.gid]); B.resign(Chess, D.friends.Kahu.games[g3.gid]); tell(K, D); tell(D, K); tell(K, D); assert.equal(K.friends.Dad.games[g3.gid].result, D.friends.Kahu.games[g3.gid].result);
assert.deepEqual(B.score(K.friends.Dad).won + B.score(K.friends.Dad).lost, 2); { const a = B.score(K.friends.Dad), b = B.score(D.friends.Kahu); assert.equal(a.won, b.lost); assert.equal(a.lost, b.won); assert.equal(a.drawn, b.drawn); }
// mate
const g4 = B.challenge(K.friends.Dad, "b"); tell(K, D); const dg = D.friends.Kahu.games[g4.gid]; B.accept(Chess, dg); tell(D, K); for (const [who, u] of [[D, "f2f3"], [K, "e7e5"], [D, "g2g4"], [K, "d8h4"]]) { const t = who === D ? D.friends.Kahu : K.friends.Dad; assert(B.move(Chess, t.games[g4.gid], u), u); n = who === D ? tell(D, K) : tell(K, D); } assert.equal(n[0].what, "over"); assert.equal(D.friends.Kahu.games[g4.gid].why, "checkmate"); assert.equal(D.friends.Kahu.games[g4.gid].result, "0-1");
// promotions survive the packing
assert.deepEqual(B.unpackMoves(B.packMoves(["e7e8q", "a2a1n", "h7h8b", "b2b1r", "e2e4", "a1h8"])), ["e7e8q", "a2a1n", "h7h8b", "b2b1r", "e2e4", "a1h8"]);
// the match from before the list: his phone kept it with the host's word, his dad's without; the two find each other by the old names and go on
K = book("Kahu", "KKKKKKKKKK"); D = book("Dad", "DDDDDDDDDD"); const M = ["d2d4", "d7d5", "c2c4", "e7e6", "b1c3"];
B.fromBefore(Chess, K, { id: "OLDKAHU001", list: [{ id: "OLDDAD0001", name: "Dad", at: 5 }], games: [{ code: "ABC234", me: "w", host: true, moves: M, name: "Dad", at: 5 }] });
B.fromBefore(Chess, D, { id: "OLDDAD0001", list: [{ id: "OLDKAHU001", name: "Kahu", at: 5 }], games: [{ code: "ABC234", me: "b", moves: M.slice(0, 4), name: "Kahu", at: 5 }, { code: "ZZZ222", me: "w", moves: ["e2e4"], name: "Kahu" }] });
assert.equal(Object.keys(D.friends).length, 1); assert.equal(Object.values(D.friends)[0].games["c-ZZZ222"], undefined, "a single move isn't a game");
assert(B.link(K, "old:OLDDAD0001", "Dad", D.code)); n = tell(K, D); assert.equal(D.friends.Kahu.games["c-ABC234"].m.length, 5); assert.deepEqual(n.map((x) => x.what), ["moved"]); assert(!Object.keys(D.friends).some((k) => k.startsWith("old:"))); n = tell(D, K); assert.deepEqual(n, []); assert.equal(K.friends.Dad.they, "yes"); assert(B.myTurn(D.friends.Kahu.games["c-ABC234"]));
// the same, when his phone has lost it (the one-tap app starts empty): his dad's copy comes back to him
K = book("Kahu", "QQQQQQQQQQ"); K.key.pub = "Kahu2"; K.friends.Dad = { pub: "Dad", code: D.code, name: "", me: "yes", they: "", old: "", at: 1, here: 0, games: {} }; n = tell(K, D); assert.deepEqual(n, [{ what: "asks", friend: "Kahu2" }]); D.friends.Kahu2.me = "yes"; assert(B.same(Chess, D, "Kahu", "Kahu2")); n = tell(D, K); assert.deepEqual(n.map((x) => x.what), ["yes", "back"]); assert.equal(K.friends.Dad.games["c-ABC234"].me, "w"); assert.equal(K.friends.Dad.games["c-ABC234"].m.length, 5);
// my own letter read back after the book was lost
const own = JSON.parse(JSON.stringify(B.letter(K, K.friends.Dad))); K.friends.Dad.games = {}; assert(B.takeOwn(Chess, K, "Dad", own)); assert.equal(K.friends.Dad.games["c-ABC234"].me, "w"); assert.equal(K.friends.Dad.games["c-ABC234"].m.length, 5);
// chaos: a thousand games with letters lost, late and twice; both end the same
let rnd = 7; const R = (k) => { rnd = (rnd * 1103515245 + 12345) % 2147483648; return Math.floor(rnd / 65536) % k; };
for (let t = 0; t < 120; t++) {
  const a = book("A", "AAAAAAAAAA"), b = book("B", "BBBBBBBBBB"); a.friends.B = { pub: "B", code: b.code, name: "B", me: "yes", they: "yes", old: "", at: 1, here: 0, games: {} }; b.friends.A = { pub: "A", code: a.code, name: "A", me: "yes", they: "yes", old: "", at: 1, here: 0, games: {} };
  const post = []; const write = (x, y) => post.push([x, y, JSON.parse(JSON.stringify(B.letter(x, x.friends[y.key.pub])))]); const gg = B.challenge(a.friends.B, R(2) ? "w" : "b"); write(a, b);
  for (let s = 0; s < 160; s++) {
    if (post.length && R(3)) { const k = R(post.length), [x, y, l] = post[k]; if (R(4)) { B.take(Chess, y, x.key.pub, x.code, l); } if (R(3)) post.splice(k, 1); }
    const [x, y] = R(2) ? [a, b] : [b, a], G = x.friends[y.key.pub].games[gg.gid]; if (!G) continue;
    if (B.status(G) === "offer" && !G.mine && !R(3)) { B.accept(Chess, G); write(x, y); }
    else if (B.myTurn(G)) { const c = B.play(Chess, G.m).chess, ms = c.moves({ verbose: true }), d = ms[R(ms.length)]; B.move(Chess, G, d.from + d.to + (d.promotion || "")); write(x, y); }
    else if (B.standing(G) && !B.standing(G).me && !R(4)) { B.answer(Chess, G, !R(3)); write(x, y); } else if (!R(25)) { B.ask(Chess, G, R(3) ? "draw" : "off"); write(x, y); } else if (!R(90)) { B.resign(Chess, G); write(x, y); }
  }
  for (let k = 0; k < 3; k++) for (const [x, y] of [[a, b], [b, a]]) B.take(Chess, y, x.key.pub, x.code, JSON.parse(JSON.stringify(B.letter(x, x.friends[y.key.pub]))));
  const ga = a.friends.B.games[gg.gid], gb = b.friends.A.games[gg.gid]; if (!gb) continue; assert.equal(ga.m.join(), gb.m.join(), "moves " + t); assert.equal(B.status(ga), B.status(gb), "status " + t + JSON.stringify([ga.end, gb.end, ga.ask, gb.ask])); assert.equal(ga.result, gb.result, "result " + t); assert.notEqual(ga.me, gb.me);
}
console.log("book: all good; a letter of", JSON.stringify(own).length, "bytes");
// ---- the clocks: two phones whose own clocks are an hour apart, letters that take a second and a half
{
  const a = book("A", "AAAAAAAAAA"), b = book("B", "BBBBBBBBBB"), pal = (o) => ({ pub: o.name, code: o.code, name: o.name, me: "yes", they: "yes", old: "", at: 1, here: 0, games: {} }); a.friends.B = pal(b); b.friends.A = pal(a);
  let T = 1e12; const LAG = 1500, tA = () => T, tB = () => T + 3600000, send = (x, y, now) => B.take(Chess, y, x.key.pub, x.code, JSON.parse(JSON.stringify(B.letter(x, x.friends[y.key.pub]))), now); const g = B.challenge(a.friends.B, "w", "60+0"); send(a, b, tB()); const gb = () => b.friends.A.games[g.gid], ga = () => a.friends.B.games[g.gid]; assert.equal(gb().tc, "60+0"); assert.equal(B.timeWords(gb().tc), "1 minute"); B.accept(Chess, gb()); send(b, a, tA());
  const go = (who, u, thinks) => { const [x, y, G, t] = who === "a" ? [a, b, ga, tA] : [b, a, gb, tB]; T += thinks; const ok = B.move(Chess, G(), u, true, t()); T += LAG; send(x, y, who === "a" ? tB() : tA()); return ok; };
  go("a", "e2e4", 30000); go("b", "e7e5", 40000); assert.equal(ga().left.w, 60000, "the first move of each is free"); assert.equal(B.clocks(ga(), tA()).runs, "w");
  go("a", "g1f3", 5000); assert.equal(ga().left.w, 55000); assert.equal(gb().left.w, 55000, "his own word for his time; the line costs nobody anything"); assert.equal(B.clocks(gb(), tB()).b, 60000); go("b", "b8c6", 7000); assert.equal(ga().left.b, 53000); assert.deepEqual(ga().log.slice(2), [55000, 53000]);
  T += 54000; assert(!B.flag(Chess, ga(), true, tA())); assert(!B.flag(Chess, gb(), true, tB()), "the other waits for his phone to say it"); T += 1500; assert(B.flag(Chess, ga(), true, tA())); assert.equal(ga().result, "0-1"); assert.equal(ga().why, "time"); let n2 = send(a, b, tB()); assert.equal(n2[0].what, "over"); assert.equal(gb().result, "0-1"); assert.equal(B.move(Chess, ga(), "f1b5", true, tA()), false);
  // his phone is gone: said for him, and his move that was under way puts it right
  const h = B.challenge(b.friends.A, "b", "180+2"); send(b, a, tA()); B.accept(Chess, a.friends.B.games[h.gid]); send(a, b, tB()); const hb = () => b.friends.A.games[h.gid], ha = () => a.friends.B.games[h.gid];
  B.move(Chess, ha(), "d2d4", true, tA()); send(a, b, tB()); B.move(Chess, hb(), "d7d5", true, tB()); send(b, a, tA()); T += 10000; B.move(Chess, ha(), "c2c4", true, tA()); send(a, b, tB()); assert.equal(hb().left.w, 172000, "ten seconds gone, two added"); T += 1000; B.move(Chess, hb(), "e7e6", true, tB()); send(b, a, tA());
  T += 2000; B.move(Chess, ha(), "b1c3", true, tA()); const late = JSON.parse(JSON.stringify(B.letter(a, a.friends.B))); T += 185000; assert(B.flag(Chess, hb(), false, tB())); assert.equal(hb().result, "0-1"); B.take(Chess, a, "B", b.code, JSON.parse(JSON.stringify(B.letter(b, b.friends.A))), tA()); assert.equal(B.status(ha()), "on", "nobody runs out of time on the other's word"); B.take(Chess, b, "A", a.code, late, tB()); assert.equal(B.status(hb()), "on"); assert.equal(hb().result, ""); assert(B.myTurn(hb())); assert.equal(hb().left.w, 172000);
  // he wasn't there when I moved: his clock waits for him
  B.move(Chess, hb(), "g8f6", false, tB()); T += 3600000; assert.equal(B.clocks(hb(), tB()).runs, ""); assert(!B.flag(Chess, hb(), false, tB())); B.came(b.friends.A, tB()); assert.equal(B.clocks(hb(), tB()).runs, "w"); T += 4000; assert.equal(B.clocks(hb(), tB()).w, 168000);
  // a bare king's side can't win on time
  assert(!B.canMate("8/8/8/4k3/8/8/4K3/4R3 w - - 0 1", "b") && B.canMate("8/8/8/4k3/8/8/4K3/4R3 w - - 0 1", "w"));
}
console.log("clocks: all good");

// ---- the app's own side: what was kept before the list, fair play, the parcels ----
{ const mem = new Map(); globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) }; globalThis.sessionStorage = globalThis.localStorage;
  const noop = () => {}; Object.assign(globalThis, { addEventListener: noop, removeEventListener: noop, dispatchEvent: noop, document: { addEventListener: noop, dispatchEvent: noop, visibilityState: "hidden", documentElement: { hasAttribute: () => false }, getElementById: () => null }, location: { hash: "#home", origin: "", pathname: "/" }, screen: { width: 1, height: 1 }, devicePixelRatio: 1, matchMedia: () => ({ matches: false }), emblem: () => "" });
  const line = "e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6".split(" "); mem.set("ilc-friends", JSON.stringify({ id: "DADXXXXXXX", list: [{ id: "KAHUXXXXXX", name: "Kahu", at: 1 }] })); const set = (n, at, result = null) => ({ me: "b", moves: line.slice(0, n), oppName: "Kahu", result, at });
  mem.set("ilc-friend", JSON.stringify({ OLD1: set(4, 10), OLD2: set(10, 20), DONE: set(8, 90, "1-0"), LAST: set(9, 50), TINY: set(1, 60) }));
  const F = await import("../js/friends.js"); await F.ready(); const f = F.friends()[0].f; assert.deepEqual(Object.keys(f.games).sort(), ["c-LAST", "c-OLD2"], "the last one, and the one that had got somewhere"); assert(F.state.book.friends["old:KAHUXXXXXX"]);
  const at = (n, more = []) => { const c = new Chess(); for (const u of [...line.slice(0, n), ...more]) c.move({ from: u.slice(0, 2), to: u.slice(2, 4) }); return c; };
  assert.equal(F.heldBy(at(9)), "Kahu"); assert.equal(F.heldBy(at(9, ["e7e5", "d4f3"])), "Kahu", "two half-moves on"); assert.equal(F.heldBy(at(6)), "", "an opening is anybody's"); assert.equal(F.heldBy(new Chess("8/8/8/4k3/8/8/4K3/4R3 w - - 0 1")), "");
  assert.deepEqual(F.homeLine().slice(1), ["#friend/g:c-LAST", "Move 5"]);
  // the parcels: his games and the reports, for the one whose app wants them
  const S = await import("../js/sendgames.js"), L = await import("../js/log.js"), { POST } = await import("../js/friendpost.js"), left = new Map(), log = []; F.state.post = { open: () => 3, parcel: async (to, place, what) => { log.push([place, what]); if (what) left.set(place, what); else left.delete(place); return 3; }, write: async () => 3 };
  Object.assign(f, { pub: "ab".repeat(32), code: "ABCDEFGHJK", they: "yes", wants: false, got: [] }); const pgn = "1. e4 e5 " + "{[%clk 0:05:00]} ".repeat(150), games = (n, from = 0) => Array.from({ length: n }, (_, i) => ({ at: 1000 + from + i, mode: "computer", opp: "x", me: "w", result: "1-0", why: "checkmate", mine: "win", moves: 9, pgn })); mem.set("ilc-games", JSON.stringify(games(30)));
  assert.equal(await S.pack(), 0, "nobody wants them"); f.wants = true; assert((await S.pack()) >= 2); const all = () => [...left.values()].flatMap((w) => w.games.map((g) => g.key)); assert.equal(new Set(all()).size, 30); for (const w of left.values()) assert(JSON.stringify(w).length <= POST.parcelBytes + 400, "a relay takes it"); assert.equal(await S.pack(), 0, "nothing twice");
  f.got = [...left.values()].slice(0, 1).map((w) => w.no); const first = [...left.values()][0].games.length; await S.pack(); assert.equal(S.confirmedKeys().size, first); assert.equal(all().length, 30 - first, "its place is free"); f.got = [...left.values()].map((w) => w.no); await S.pack(); assert.equal(S.confirmedKeys().size, 30); assert.equal(left.size, 0); assert.equal(S.waiting(), 0);
  for (let i = 0; i < 12; i++) { mem.set("ilc-games", JSON.stringify(games(31 + i).reverse())); await S.pack(); } assert(left.size <= POST.places); assert.equal(new Set(all()).size, 12, "one at a time, and none lost when the places run out"); const old = JSON.parse(mem.get(S.PARCEL.key)), n0 = log.length; for (const o of Object.values(old.out)) for (const q of Object.values(o)) q.at -= 2 * S.PARCEL.againMs; mem.set(S.PARCEL.key, JSON.stringify(old)); await S.pack(); assert(log.length > n0, "left once more after a day");
  L.record("error", "it broke"); await new Promise((ok) => setTimeout(ok, 60)); assert.equal(L.reportsOut().length, 1); await S.pack(); const r = [...left.values()].flatMap((w) => w.reports); assert.equal(r.length, 1); assert(r[0].message.startsWith("error: it broke")); f.got = [...left.values()].map((w) => w.no); await S.pack(); assert.equal(L.reportsOut().length, 0); assert.equal(S.confirmedKeys().size, 42); }
console.log("PASS  friends: two phones come to the same whatever the letters do, the clocks, the match from before, no analysis of it, his games and reports packed, confirmed and never lost"); process.exit(0);
