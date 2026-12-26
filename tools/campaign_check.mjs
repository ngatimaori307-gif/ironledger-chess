/* 1.31.0 — the Campaign checked without a page: node tools/campaign_check.mjs
   The ten rivals are the ones Iron Ledger's campaign.py picks from the same opponents at the same rating (tools/reference/campaign_rivals.json, made by it); a chapter is won
   only by its own game; the task counts what was done after the chapter opened; the page turned; a damaged road starts anew; every link and task leads somewhere. */
import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const kept = new Map(); globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
globalThis.dispatchEvent = () => {}; globalThis.Event = class {};
const { CHAPTERS, EPILOGUE } = await import("../js/campaign-text.js"), cp = await import("../js/campaign.js"), { note, KINDS } = await import("../js/diary.js"), { ALL_OPPONENTS } = await import("../js/config.js"), { KEYS } = await import("../js/backup.js");
const pool = ALL_OPPONENTS.filter((o) => ["weak", "maia", "sf", "ps"].includes(o.id.split("-")[0])), ref = JSON.parse(readFileSync(new URL("./reference/campaign_rivals.json", import.meta.url), "utf8"));
for (const [level, ids] of Object.entries(ref)) assert.deepEqual(cp.rivals(Number(level), pool).map((o) => o.id), ids, `the road from ${level}`);
for (let lv = 400; lv <= 3000; lv += 50) { const r = cp.rivals(lv, pool), who = r.map((o) => o.name.replace(/ \(.*/, "")); assert.equal(r.length, 10); assert.equal(new Set(who).size, 10, "no two alike"); assert.ok(r.every((o, i) => !i || o.rating >= r[i - 1].rating), "none weaker than the one before"); }
const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8"), train = readFileSync(new URL("../js/screens/train.js", import.meta.url), "utf8");
const goes = (h) => { const [s, part] = h.slice(1).split("/"); return new RegExp(`\\b${s}: "`).test(app) && (!part || s !== "train" || new RegExp(`arg[^;\\n]*"${part}"`).test(train)); };
assert.equal(CHAPTERS.length, 10); assert.ok(EPILOGUE.includes("Good practice"));
for (const c of CHAPTERS) { assert.ok(["w", "b"].includes(c.color) && KINDS.includes(c.task[0]) && cp.TASKS[c.task[0]] && c.task[1] > 0, c.place); assert.ok(goes(c.page[1]) && goes(cp.TASKS[c.task[0]][1]), `${c.place}: ${c.page[1]}`); assert.ok(!/[<>]/.test(c.before + c.after + c.page.join(""))); }
let now = 1000; const all = []; const game = (o, me, mine, at, mode = "computer") => all.unshift({ at, mode, oppId: o, me, mine });
assert.equal(cp.state(all).begun, false); let s = cp.begin(1300, now); assert.equal(s.now.name.includes("("), false); assert.ok(!s.now.before.includes("{rival}") && s.now.page === null && s.level === 1300);
game("sf-2500", "w", "win", 1001); game(s.now.rival.id, "b", "win", 1002); game(s.now.rival.id, "w", "loss", 1003); game(s.now.rival.id, "w", "win", 999); game(s.now.rival.id, "w", "win", 1004, "friend");
assert.equal(cp.state(all).now.won, null, "another opponent, the other colour, a loss, one from before, a friend's: none turns the page"); assert.throws(() => cp.next(now, all), /isn't won yet/);
note("puzzle", 900); for (let i = 0; i < 4; i++) note("puzzle", 1100 + i); assert.deepEqual([cp.state(all).now.task.done, cp.state(all).now.page], [4, null]); note("puzzle", 1200); s = cp.state(all); assert.ok(s.now.task.done === 5 && s.now.page, "the task done: his page before the game");
note("nonsense", 1300); assert.ok(!kept.get("ilc-diary").includes("nonsense"));
for (let i = 0; i < 10; i++) { s = cp.state(all); assert.equal(cp.chapterOf({ mode: "computer", oppId: s.now.rival.id, me: s.now.color }), "his"); now += 1000; game(s.now.rival.id, s.now.color, "win", now); s = cp.state(all); assert.ok(s.now.won === now && s.now.after && s.now.page); s = cp.next(now + 1, all); assert.equal(s.at, i + 1); assert.equal(s.done.length, i + 1); }
assert.equal(s.epilogue, EPILOGUE); assert.ok(!s.now); assert.throws(() => cp.next(now, all), /no chapter/); assert.equal(cp.leave().begun, false);
for (const bad of ["{", "[]", '{"at":3}', JSON.stringify({ at: 0, since: 1, won: [], rivals: Array(10).fill("gone-1") })]) { kept.set("ilc-campaign", bad); assert.equal(cp.state([]).begun, false, bad); }
assert.ok(KEYS.includes("ilc-campaign") && KEYS.includes("ilc-diary"), "in a saved copy");
console.log(`OK  the Campaign: ${Object.keys(ref).length} roads as Iron Ledger picks them, ten chapters won one by one, its tasks counted, its pages lead somewhere`);
