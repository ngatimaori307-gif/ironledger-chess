/* 1.37.0 — the post between friends, over a stand-in for the relays: python3 tools/fake_post.py 8771 & node tools/friendpost_check.mjs 8771. Found by code, asked, accepted, challenged, played; one away, a relay that refuses, one that is shut, one that has
   lost everything; the parcels */
import { createRequire } from "node:module"; const require = createRequire(import.meta.url);
if (!globalThis.WebSocket) globalThis.WebSocket = require("ws");
const P = Number(process.argv[2] || 8771), roads = ["a", "b", "c"].map((x) => `ws://127.0.0.1:${P}/${x}`), ctl = (q) => fetch(`http://127.0.0.1:${P}/ctl?${q}`).then((r) => r.json()), kept = (r) => fetch(`http://127.0.0.1:${P}/kept?road=${r}`).then((x) => x.json());
globalThis.localStorage = { getItem: (k) => (k === "il-post" ? JSON.stringify(roads) : null), setItem() {} };
import assert from "node:assert"; const B = await import("../js/friendbook.js"), F = await import("../js/friendpost.js"), { Chess } = await import("../vendor/chess.js");
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), until = async (f, what, ms = 6000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error("waited for: " + what); await wait(20); } return Date.now() - t; };
async function phone(name) { const key = F.newKey(), book = { v: 2, key, code: await F.codeOf(key.pub), name, old: "", friends: {} }, news = []; const post = new F.Post({ book, onLetter: (pub, code, text) => news.push(...B.take(Chess, book, pub, code, text)), onOwn: (pub, text) => B.takeOwn(Chess, book, pub, text), onState() {} }); return { book, post, news }; }
const K = await phone("Kahu"), D = await phone("Dad"); K.post.wake(); D.post.wake(); await until(() => K.post.open() === 3 && D.post.open() === 3, "the roads open");
assert.equal(await D.post.card(), 3); assert.equal(await K.post.find("AAAAAAAAAA"), null, "a code nobody has"); const pub = await K.post.find(D.book.code); assert.equal(pub, D.book.key.pub);
K.book.friends[pub] = { pub, code: D.book.code, name: "", me: "yes", they: "", old: "", at: 1, here: 0, games: {} }; assert.equal(await K.post.write(K.book.friends[pub]), 3); await until(() => D.news.length, "he is asked"); assert.equal(D.news.pop().what, "asks"); const kd = K.book.friends[pub], dk = D.book.friends[K.book.key.pub]; assert.equal(dk.name, "Kahu"); dk.me = "yes"; D.post.write(dk); await until(() => K.news.length, "he says yes"); assert.equal(K.news.pop().what, "yes");
// nothing readable lies at the relays
const lying = JSON.stringify(await kept("a")); assert(!/Kahu|Dad|e2e4/.test(lying)); assert.equal((await kept("a")).length, 3);
// both here
K.post.here(true); await until(() => F.isHere(dk) && F.isHere(kd), "both here");
// a challenge and moves: how fast
const g = B.challenge(kd, "w"); K.post.write(kd); await until(() => D.news.some((n) => n.what === "challenge"), "the challenge"); B.accept(Chess, dk.games[g.gid]); D.post.write(dk); await until(() => K.news.some((n) => n.what === "accepted"), "accepted");
const mine = () => kd.games[g.gid], his = () => dk.games[g.gid]; let slow = 0; for (const [i, u] of ["e2e4", "e7e5", "g1f3", "b8c6", "f1b5", "a7a6"].entries()) { const [f, p, get] = i % 2 ? [dk, D.post, his] : [kd, K.post, mine]; assert(B.move(Chess, get(), u)); p.write(f); slow = Math.max(slow, await until(() => mine().m.length === i + 1 && his().m.length === i + 1, "move " + u)); } console.log("a move is there within", slow, "ms here (", F.POST.writeMs, "of them waiting for more)");
assert.equal((await kept("b")).filter((e) => e.pubkey === K.book.key.pub).length, 1, "only the newest letter is kept");
// he goes; I move; he comes back
await D.post.rest(); await until(() => !F.isHere(kd), "he has gone"); B.move(Chess, mine(), "b5a4"); await K.post.write(kd); await K.post.rest(); D.news.length = 0; D.post.wake(); await until(() => his().m.length === 7, "the move that waited for him"); assert.deepEqual(D.news.map((n) => n.what), ["moved"]);
// one relay refuses, one is shut: the third is enough
await ctl("road=a&refuse=1"); await ctl("road=b&shut=1"); await wait(100); K.post.wake(); await until(() => K.post.open() === 2, "two open"); B.move(Chess, his(), "g8f6"); await D.post.write(dk); await until(() => mine().m.length === 8, "over the third alone"); assert(D.post.state().find((r) => r.road.endsWith("/a")).said.startsWith("blocked"));
// it comes back empty and is given what I wrote
await ctl("road=b&forget=1"); await ctl("road=b&shut=0"); await until(() => D.post.open() === 3, "the shut one again", 9000); await wait(400); const b = await kept("b"); assert(b.some((e) => e.pubkey === D.book.key.pub && e.created_at === dk.wrote.created_at), "the letter is put there again");
// my phone has lost its games: my own letter and his bring them back
await ctl("road=a&refuse=0"); const lost = { ...K.book, friends: { [pub]: { ...kd, games: {}, wrote: null } } }, K2 = { book: lost, news: [] }; await K.post.rest(); K2.post = new F.Post({ book: lost, onLetter: (p, c, t) => K2.news.push(...B.take(Chess, lost, p, c, t)), onOwn: (p, t) => B.takeOwn(Chess, lost, p, t), onState() {} }); K2.post.wake(); await until(() => (lost.friends[pub].games[g.gid] || { m: [] }).m.length === 8, "the game is back"); assert.equal(lost.friends[pub].games[g.gid].me, "w");
// a stranger who copies his card's code isn't taken for him, and a letter somebody else writes in his name opens nothing
const X = await phone("X"); X.book.code = D.book.code; X.post.wake(); await until(() => X.post.open() === 3, "x"); await X.post.card(); assert.equal(await K2.post.find(D.book.code), D.book.key.pub); assert.equal(await F.unseal(K.book, D.book.key.pub, K.book.key.pub, await F.seal(X.book, K.book.key.pub, { v: 2, f: 1, g: [] })), null);
// parcels of games from his dad's app: each in its place, sealed, each once; one that is taken up leaves its place empty
{ const gets = []; await K2.post.listen(async (p, w) => { gets.push([p, w]); }); const put = (place, no, games) => D.post.parcel(dk, place, { no, id: "DAD0LD2345", games }); assert.equal(await put(0, 1, [{ key: "1", pgn: "1. e4 e5" }]), 3); assert.equal(await put(1, 2, [{ key: "2", pgn: "1. d4 d5" }]), 3);
  await until(() => gets.length === 2, "two parcels"); await wait(200); assert.equal(gets.length, 2); assert.equal(gets[0][0], D.book.key.pub); assert.deepEqual(gets.map((g) => g[1].no).sort(), [1, 2]); assert.equal(gets[0][1].games[0].pgn, "1. e4 e5"); const at = (await kept("a")).filter((e) => e.tags[0][1].startsWith("ilc-parcel-")); assert.equal(at.length, 2); assert(!JSON.stringify(at).includes("e4 e5")); assert(!at.some((e) => e.tags.some((t) => t[0] === "p")), "a parcel isn't among the letters");
  assert.equal(await D.post.parcel(dk, 0, null), 3); await wait(200); assert.equal(gets.length, 2); assert.equal((await kept("a")).filter((e) => e.tags[0][1].startsWith("ilc-parcel-0")).map((e) => e.content).join(), ""); }
// quick moves push the stamp ahead of the time; "off" is believed all the same
{ await until(() => F.isHere(dk) || (K2.post.here(true), true), "here"); for (let i = 0; i < 5; i++) { dk.games[g.gid].at++; await D.post.write(dk); } const his2 = lost.friends[D.book.key.pub]; await until(() => F.isHere(his2), "he is here"); await D.post.rest(); await until(() => !F.isHere(his2), "gone after quick letters", 1500); }
console.log("PASS  the post between friends"); process.exit(0);
