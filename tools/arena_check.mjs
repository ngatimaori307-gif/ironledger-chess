/* 1.31.0 — node tools/arena_check.mjs: the emblems, the opponents, the clocks, the board's sounds and the commentator, with no page. */
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} }; globalThis.matchMedia = () => ({ matches: false });
const at = (p) => new URL("../" + p, import.meta.url), text = (p) => readFileSync(at(p), "utf8"), names = (dir, ext) => readdirSync(at(dir)).filter((f) => f.endsWith(ext)).map((f) => f.slice(0, -ext.length));

/* the emblems: the list and the folder hold the same drawings, every name used has one, every fixed heading of every screen takes one */
const emb = text("js/emblems.js"), E = new Function(emb + "; return { EMB_PICS, EMB_SCREEN, EMB_WORDS, EMB_SIGN, EMB_SETTING, embWord, emblem };")(), pics = names("img/emblems", ".webp").filter((n) => n !== "medallion");
assert.deepEqual([...E.EMB_PICS].sort(), pics.sort(), "the list and the folder"); assert(statSync(at("img/emblems/medallion.webp")).size > 1000);
const pages = [...readdirSync(at("js/screens")).map((f) => "js/screens/" + f), ...readdirSync(at("js")).filter((f) => f.endsWith(".js")).map((f) => "js/" + f)].map((f) => [f, text(f)]), html = text("index.html");
const used = new Set([...Object.values(E.EMB_SCREEN), ...E.EMB_WORDS.map(([, n]) => n), ...Object.values(E.EMB_SIGN), ...Object.values(E.EMB_SETTING)]);
for (const [, s] of pages) { for (const m of s.matchAll(/emblem\("([a-z]+)"\)/g)) used.add(m[1]); for (const m of s.matchAll(/card\("#[^"]+", "([a-z]+)"/g)) used.add(m[1]); }
for (const m of html.matchAll(/img\/emblems\/([a-z]+)\.webp/g)) used.add(m[1]);
const { FACTIONS, factionOf } = await import("../js/warmap.js"), { EXERCISES } = await import("../js/endgames.js"); for (const f of FACTIONS) used.add(f.emblem);
for (const x of EXERCISES) used.add({ q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" }[["q", "r", "b", "n", "p"].find((k) => x.fen.split(" ")[0].toLowerCase().includes(k))] || "king");
const { MILESTONES, ROLES } = await import("../js/vault.js"); for (const [, n] of [...MILESTONES, ...ROLES]) used.add(n);
const lost = [...used].filter((n) => !E.EMB_PICS.has(n)), idle = pics.filter((n) => !used.has(n)); assert(!lost.length, "named without a drawing: " + lost); assert(!idle.length, "drawings nothing uses: " + idle);
const heads = new Set(pages.flatMap(([, s]) => [...s.matchAll(/<h[23] class="(?:overline|ps-h|ill-h)">([^<$`]{3,60})/g)].map((m) => m[1].trim()))), bare = [...heads].filter((h) => !E.embWord(h)); assert(heads.size > 15 && !bare.length, "headings with no emblem: " + bare);
const rows = [...text("js/screens/me.js").matchAll(/(?:type="checkbox"|<select) id="(\w+)"/g)].map((m) => m[1]), plain = rows.filter((id) => !E.EMB_SETTING[id]); assert(rows.length > 18 && !plain.length, "settings with no emblem: " + plain);
for (const [f, s] of pages) assert(!/ilc-card__icon"[^>]*>(?!\$\{emblem\()/.test(s), `${f}: a card with a bare sign`);

/* the opponents: each on his own land, with his picture, his outline and a word of his own; the odds, the record */
globalThis.window = globalThis; globalThis.addEventListener = () => {}; globalThis.document = { hidden: false, baseURI: "http://site/", documentElement: { dataset: {}, hasAttribute: () => false }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] };
const { ALL_OPPONENTS, CLOCKS } = await import("../js/config.js"), A = await import("../js/arena.js"), { pictureOf, cutOf } = await import("../js/portraits.js"), opps = ALL_OPPONENTS.filter((o) => !o.guard);
for (const o of opps) { assert(A.lineOf(o.name).length > 8 && A.lineOf(o.name).length < 70, o.name); assert(factionOf(o), o.id); statSync(at(pictureOf(o.name))); statSync(at(cutOf(pictureOf(o.name)))); statSync(at(`img/lands/${factionOf(o).id}.jpg`)); }
assert.equal(new Set(Object.values(A.LINES)).size, Object.keys(A.LINES).length, "no two say the same"); assert(Object.keys(A.LINES).every((n) => opps.some((o) => o.name.replace(/ \(.*/, "") === n)), "a line for nobody");
assert.equal(A.odds(1500, 1500), .5); assert(Math.abs(A.odds(1900, 1500) - 1 / 11) < 1e-9); assert.equal(A.odds(1500, null), null); assert.equal(A.oddsWords(A.odds(3190, 800)), "1 in 100");
const g = (i, mine, more = {}) => ({ at: i, mode: "computer", oppId: "sf-1320", mine, ...more }), rec = A.recordOf([g(9, "win"), g(1, "loss"), g(2, "draw"), g(3, "win", { takebacks: 1 }), ...[4, 5, 6, 7, 8].map((i) => g(i, "loss")), g(10, "win", { mode: "friend" })])["sf-1320"];
assert.deepEqual(rec, { win: 1, loss: 6, draw: 1, last: ["l", "l", "l", "l", "l", "w"] }, "the last six, oldest first; a take-back not counted");

/* the clocks: the increment, the game's own text, a closed app, out of time with nothing left to mate with, the computer's pace */
const C = await import("../js/gameclock.js"), M = await import("../js/match.js"), { Chess } = await import("../vendor/chess.js");
for (const [tc] of CLOCKS) assert.equal(!!C.freshClock(tc), !!tc); assert.equal(C.clockText(312400), "5:13"); assert.equal(C.clockText(9340), "0:09.3"); assert.equal(C.clockText(3723000), "1:02:03"); assert.equal(C.clkComment(312400), "[%clk 0:05:12]");
const m = M.newMatch({ mode: "computer", me: "w", oppId: "sf-1320", tc: "300+3" }); assert(!C.running(m)); M.play(m, M.uciObj("e2e4")); assert(!C.running(m)); M.play(m, M.uciObj("e7e5")); assert(C.running(m) && m.clock.w === 303000 && m.clock.b === 303000);
m.clock.w -= 20000; M.play(m, M.uciObj("g1f3")); const kept = JSON.parse(JSON.stringify({ ...m, chess: undefined, listeners: undefined })), back = M.newMatch(kept); assert.equal(back.clock.w, 286000); assert.equal(back.chess.pgn(), m.chess.pgn(), "a closed app keeps every move's clock");
assert.match(m.chess.pgn(), /1\. e4 \{\[%clk 0:05:03\]\} e5 \{\[%clk 0:05:03\]\} 2\. Nf3 \{\[%clk 0:04:46\]\}/); const read = new Chess(); read.loadPgn(m.chess.pgn()); assert.equal(read.history().join(" "), "e4 e5 Nf3", "read back by the site's own screens");
M.play(m, M.uciObj("b8c6")); assert(M.takeBack(m) && m.clock.log.length === 2 && !/Nf3/.test(m.chess.pgn())); assert.equal(M.newMatch({ mode: "computer", me: "w", oppId: "sf-1320" }).clock, null);
for (const [fen, side, can] of [["8/8/4k3/8/8/4K3/8/8 w - - 0 1", "w", false], ["8/8/4k3/8/8/4K1N1/8/8 w - - 0 1", "w", false], ["8/8/4k1p1/8/8/4K1N1/8/8 w - - 0 1", "w", true], ["8/8/4k3/8/8/4K1P1/8/8 w - - 0 1", "w", true], ["8/8/4k3/8/8/4KBB1/8/8 w - - 0 1", "w", true], ["8/8/4kq2/8/8/4KB2/8/8 w - - 0 1", "w", false]]) assert.equal(C.canMate(fen, side), can, fen);
for (let i = 0; i < 400; i++) { const left = 1000 + 700 * i, ms = C.pace({ base: 300, inc: 3, left, ply: i % 60, took: i % 3 === 0 }); assert(ms > 0 && ms < left, `${ms} of ${left}`); }

/* the board's sounds: every recording named is inside the file; the commentator tells what is on the board */
const S = await import("../js/soundthemes.js"), pack = new Function("return " + text("js/soundthemes.js").match(/const PACK = (\{.*?\});/)[1])(); assert.equal(Object.keys(S.THEMES).length, 7);
for (const [id, T] of Object.entries(S.THEMES)) for (const hits of [T.move, T.take, T.mate, T.check]) for (const [n] of hits) assert(T.made || Object.keys(pack).some((k) => k.replace(/\d+$/, "") === n), `${id}: ${n}`); for (const ext of ["ogg", "m4a"]) assert(statSync(at(`vendor/sounds/materials.${ext}`)).size > 50000);
const K = await import("../js/commentator.js"), heard = (fen, san, o = {}) => { const c = new Chess(fen); return K.say(c.move(san), { ply: 20, ...o }); };
assert.equal(heard("4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1", "O-O"), "castle"); assert.equal(heard("4k3/8/8/8/8/8/8/R3K3 w Q - 0 1", "Ra8+"), "check"); assert.equal(heard("3qk3/8/8/8/8/8/8/3QK3 w - - 0 1", "Qxd8+"), "q"); assert.equal(heard("6k1/5ppp/8/8/8/8/8/R3K3 w Q - 0 1", "Ra8#"), "mate");
assert.equal(heard("4k3/P7/8/8/8/8/8/4K3 w - - 0 1", "a8=N"), "under"); assert.equal(heard("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", "e4", { ply: 1 }), "start"); assert.equal(heard("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", "e4", { since: 10 }), "quiet");
assert.equal(new Set(Object.keys(K.LINES)).size, Object.keys(K.RANK).length); for (const l of Object.values(K.LINES).flat()) assert(l.length < 48 && !/\b(blunder|mistake|winning|losing|better|should|stockfish)/i.test(l), l);
console.log(`arena_check: ${pics.length} emblems, every heading (${heads.size}) and setting (${rows.length}) with one; ${opps.length} opponents, each with his land, his outline and his word; the clocks, the sounds, the commentator — all right`);
