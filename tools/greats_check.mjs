/* node tools/greats_check.mjs — the great players (1.33.0): the same position key, the same count of what a move does and the same worth of it as Iron
   Ledger's own (tools/reference/greats.json, written by tools/greats_pack.py); every player's file; his opening while Stockfish allows it; never a move
   outside his slack; found by his id at the strengths he can be held to. */
import assert from "node:assert"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} }; globalThis.addEventListener ||= () => {};
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), read = (f) => JSON.parse(fs.readFileSync(path.join(root, f), "utf8"));
const G = await import("../js/greats.js"), W = await import("../js/greats-who.js"), D = await import("../js/greats-data.js"), { Chess } = await import("../vendor/chess.js"), ref = read("tools/reference/greats.json");
for (const [fen, k] of ref.keys) assert.equal(G.key(fen), k, fen);
const file = (g) => { const p = read(`vendor/greats/${g}.json`); p.book = new Map(p.book.split(";").map((x) => { const i = x.indexOf(":"); return [x.slice(0, i), x.slice(i + 1)]; })); return p; };
let moves = 0;
for (const r of ref.moves) { const p = file(r.great), kept = {}; r.lines.forEach(([line, cp], i) => { const u = line[0], f = G.doing(r.fen, u, r.last, line, r.lines[0][1], kept);
  for (const [k, v] of Object.entries(r.features[i])) assert.equal(f[k] || 0, v, `${k} of ${u} in ${r.fen}`); const w = G.worth(p, r.lines[0][1] - cp) + G.lean(p, f); assert.ok(Math.abs(w - r.worth[i]) < 1e-4, `${u} ${w} ${r.worth[i]}`); moves++; }); }
const ids = Object.keys(D.GREATS), start = new Chess().fen(); assert.ok(ids.length >= 120); assert.deepEqual([...D.ERAS.flatMap((e) => e[3])].sort(), [...ids].sort());
for (const g of ids) { const p = file(g), first = G.bookAt(p, start); assert.ok(first.length && p.slack >= 15 && p.slack <= 95 && Object.values(p.weights).every(Number.isFinite), g);
  for (const [u, n] of first) { assert.ok(n > 0); new Chess().move({ from: u.slice(0, 2), to: u.slice(2, 4) }); } }
const fischer = file("fischer"), good = [["e2e4", 30], ["d2d4", 28], ["g1f3", 26], ["c2c4", 25]].map(([uci, cp]) => ({ uci, cp })); let e4 = 0; for (let i = 0; i < 300; i++) e4 += G.bookMove(fischer, start, good) === "e2e4";
assert.ok(e4 > 220, `1.e4 ${e4} of 300`); assert.ok(![...Array(60)].some(() => G.bookMove(fischer, start, [{ uci: "d2d4", cp: 300 }, { uci: "g1f3", cp: 290 }, { uci: "e2e4", cp: -200 }]) === "e2e4"));
const mid = "r1bq1rk1/pp2bppp/2n1pn2/3p4/3P4/2NBPN2/PP3PPP/R1BQ1RK1 w - - 0 10", six = ["d1c2", "a2a3", "c1d2", "f1e1", "b2b3", "d3h7"].map((uci, i) => ({ uci, cp: uci === "d3h7" ? -250 : 40 - 6 * i })), tal = file("tal");
for (let i = 0; i < 200; i++) assert.notEqual(G.choose(mid, six, tal, 2700, "e7e6"), "d3h7");
assert.equal(W.greatBy("lg-tal-1200").rating, 1200); assert.equal(W.greatBy("lg-tal-2700").name, "Mikhail Tal"); for (const x of ["lg-tal-1250", "lg-nobody-1200", "sf-1500", "", null]) assert.equal(W.greatBy(x), null);
const { opponent, oppLabel, newMatch } = await import("../js/match.js"), m = newMatch({ mode: "computer", me: "w", oppId: "lg-tal-1200" }); assert.equal(opponent(m).great, "tal"); assert.equal(oppLabel(m), "Mikhail Tal (simulation) · 1200");
const { medal } = await import("../js/medal.js"), all = ids.map((g) => medal(g, D.GREATS[g].name)); assert.equal(new Set(all).size, ids.length); assert.ok(all.every((x) => !/NaN|undefined/.test(x)));
for (const f of ["img/lands/hall.jpg", "img/rooms/shield-laurel.webp"]) assert.ok(fs.existsSync(path.join(root, f)));
console.log(`${ids.length} great players; ${moves} moves weighed as Iron Ledger weighs them; ${ref.keys.length} keys the same`);
