/* 1.30.0 — node tools/board130_check.mjs: the promotion picker's place, take-backs, the opponents' lines and the copy of his games, with no page. */
import assert from "node:assert/strict";
import { layout, stalemates } from "../js/promote.js";
import { moment, voiceOf, VOICE } from "../js/bottalk.js";
import { newMatch, play, takeBack, canTakeBack, finish, uciObj } from "../js/match.js";
import { profile } from "../js/rating.js";
import { makeCopy, readCopy, bringBack, KEYS } from "../js/backup.js";
import { Chess } from "../vendor/chess.js";

const store = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { if (store.full === k) throw new Error("full"); m.set(k, String(v)); }, removeItem: (k) => m.delete(k), all: () => Object.fromEntries(m) }; };
// the picker: the queen on the square, everything inside the board, a finger wide, from any corner and on a low 3D board
const box = { left: 10, top: 100, width: 360, height: 360 }, low = { ...box, height: 160 };
for (const b of [box, low]) for (const [x, y] of [[32, 122], [347, 122], [32, b.top + b.height - 22], [347, b.top + b.height - 22], [190, 122]]) {
  const p = layout(x, y, 45, b, 4); assert(p.size >= 44 && p.left >= 0 && p.top >= 0 && p.left + p.width <= b.width + .01 && p.top + p.height <= b.height + .01, JSON.stringify(p));
  const rev = p.dir.endsWith("reverse"), qx = b.left + p.left + (p.dir.startsWith("row") && rev ? p.width - p.size / 2 : p.size / 2), qy = b.top + p.top + (p.dir.startsWith("column") && rev ? p.height - p.size / 2 : p.size / 2);
  assert(Math.abs(qx - x) <= 23 && Math.abs(qy - y) <= 23, `the queen on the square: ${qx},${qy} for ${x},${y}`);
}
assert.equal(stalemates("8/k1P5/8/2K5/8/8/8/8 w - - 0 1", "c7", "c8"), true); assert.equal(stalemates("4k3/P7/8/8/8/8/8/4K3 w - - 0 1", "a7", "a8"), false);
// take-backs
const m = newMatch({ mode: "computer", me: "w", oppId: "sf-1320" }); assert(!canTakeBack(m)); const go = (...us) => us.forEach((u) => assert(play(m, uciObj(u)), u));
go("e2e4"); assert(!canTakeBack(m), "not while the computer thinks"); go("e7e5", "g1f3", "b8c6"); let told = 0; m.listeners.push((k) => { if (k === "back") told++; });
assert(takeBack(m) && m.moves.join() === "e2e4,e7e5" && m.chess.history().join() === "e4,e5" && m.takebacks === 1 && told === 1);
for (const k of [{ ladder: true }, { hc: "human" }, { mode: "friend" }]) { const x = newMatch({ mode: "computer", me: "w", oppId: "sf-1320", moves: ["e2e4", "e7e5"], ...k }); assert(!takeBack(x), "none on The Ladder, Hardcore or against a friend"); }
const b = newMatch({ mode: "computer", me: "b", oppId: "sf-1320", moves: ["e2e4"] }); assert(!takeBack(b), "the computer's first move stays");
const g = { mode: "computer", oppId: "sf-1320", oppRating: 1320, kind: "sf", mine: "win", at: 1, pgn: "1. e4" }; assert.equal(profile([g]).n, 1); assert.equal(profile([{ ...g, takebacks: 1 }]).n, 0); assert.equal(profile([{ ...g, takebacks: 1 }]).record.sf.win, 1);
// the opponents' lines
const at = (fen, mv) => { const c = new Chess(fen); return c.move(mv); };
assert.equal(moment(null, null, "w"), "start"); assert.equal(moment(at("3qk3/8/8/8/8/8/8/3QK3 b - - 0 1", "Qxd1+"), null, "w"), "took"); assert.equal(moment(at("3qk3/8/8/8/8/8/8/3QK3 w - - 0 1", "Qxd8+"), null, "w"), "lost");
assert.equal(moment(at("4k3/8/8/8/8/8/8/R3K3 w - - 0 1", "Ra8+"), null, "w"), "checked"); assert.equal(moment(at("4k3/8/8/8/8/8/8/4K2R w K - 0 1", "O-O"), null, "b"), "castle"); assert.equal(moment(at("4k3/8/8/8/8/8/8/4K2R w K - 0 1", "O-O"), null, "w"), null);
assert.equal(moment(null, "1-0", "w"), "loss"); assert.equal(moment(null, "1-0", "b"), "win");
assert.deepEqual(["sf-1320", "sf-2600", "weak-800", "maia-1500", "m3-1900", "g-1500", "ps-tactical-2000"].map(voiceOf), ["armoury", "great", "scrap", "village", "mirrors", "mirrors", "masters"]);
for (const v of Object.values(VOICE)) for (const l of Object.values(v).flat()) assert(l.length <= 36 && !/\b(blunder|mistake|winning|losing|stockfish|eval)/i.test(l), l);
// the copy
const g1 = { at: 100, pgn: "1. e4" }, g2 = { at: 200, pgn: "1. d4" }, g3 = { at: 300, pgn: "1. c4" };
const old = store({ "ilc-games": JSON.stringify([g2, g1]), "ilc-settings": '{"theme":"toroa"}', "ilc-ladder": '{"beaten":["a","b"]}', "ilc-ntfy": "secret", "ilc-current": '{"moves":["e2e4"]}' }), copy = makeCopy(old);
assert(!JSON.stringify(copy).includes("secret") && !KEYS.includes("ilc-ntfy") && !KEYS.includes("ilc-peer-server"), "the topic names never leave the phone");
const fresh = store({ "ilc-games": JSON.stringify([g3, g2]), "ilc-ladder": '{"beaten":["c"]}', "ilc-current": '{"moves":["d2d4"]}' }), r = bringBack(readCopy(JSON.stringify(copy)), fresh), now = fresh.all();
assert.deepEqual(r, { games: 3, added: 1 }); assert.deepEqual(JSON.parse(now["ilc-games"]).map((x) => x.at), [300, 200, 100]); assert.deepEqual(JSON.parse(now["ilc-ladder"]).beaten.sort(), ["a", "b", "c"]);
assert.equal(now["ilc-settings"], '{"theme":"toroa"}'); assert.equal(now["ilc-current"], '{"moves":["d2d4"]}', "the game he is in stays");
for (const bad of ["", "{}", "[1]", '{"kind":"iron-ledger-chess-copy"}', JSON.stringify({ ...copy, data: { "ilc-games": '[{"at":"x"}]' } }), JSON.stringify({ ...copy, data: { "ilc-games": "not json" } })]) assert.throws(() => readCopy(bad), Error, bad);
const tight = store({ "ilc-games": JSON.stringify([g3]) }), was = JSON.stringify(tight.all()); store.full = "ilc-ladder"; assert.throws(() => bringBack(readCopy(JSON.stringify(copy)), tight), /Nothing was changed/); store.full = null; assert.equal(JSON.stringify(tight.all()), was, "no room: everything as it was");
console.log("board130_check: the picker, take-backs, the opponents' lines and the copy of his games — all right");
