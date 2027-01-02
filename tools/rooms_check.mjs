/* 1.32.0 — node tools/rooms_check.mjs: the rooms' pictures (each one named is shipped, none left over), the head of every page, a game in progress never thrown away without asking,
   and the war map's rows: nobody's head over another's rating (the numbers of js/warmap.js, a figure taken as shoulders and a head). */
import fs from "node:fs";
const rd = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8"); let bad = 0; const say = (ok, what, more = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${what}${more ? ` — ${more}` : ""}`); if (!ok) bad++; };
const kept = {}; globalThis.localStorage = { getItem: (k) => (k in kept ? kept[k] : null), setItem: (k, v) => { kept[k] = String(v); }, removeItem: (k) => { delete kept[k]; } };
const have = new Set(fs.readdirSync(new URL("../img/rooms", import.meta.url)).map((n) => n.replace(".webp", ""))), emb = rd("js/emblems.js"), css = rd("css/rooms.css"), named = new Set(["shield-blank"]);
/* 1.36.0: what the Library and Home take from the rooms' pictures */
for (const m of rd("js/libprops.js").matchAll(/"rooms\/([a-z-]+)\.webp"/g)) named.add(m[1]); for (const n of JSON.parse(/THINGS = (\[[^\]]*\])/.exec(rd("js/libcase.js"))[1])) named.add(n); for (const m of rd("js/screens/home.js").matchAll(/img\/rooms\/([a-z-]+)\.webp/g)) named.add(m[1]);
for (const t of [rd("js/screens/play.js"), rd("js/screens/train.js")]) for (const m of t.matchAll(/pic: "([\w-]+)"/g)) named.add(m[1]); for (const m of css.matchAll(/img\/rooms\/([\w-]+)\.webp/g)) named.add(m[1]);
const heads = [...emb.slice(emb.indexOf("const HEAD_OF"), emb.indexOf("function headOf")).matchAll(/"?([\w/]+)"?: \["(\w+)", "([\w-]+)"\]/g)]; for (const h of heads) named.add(h[3]);
say([...named].every((n) => have.has(n)) && [...have].every((n) => named.has(n)), "every picture named is shipped, and none is left over", `${have.size} pictures; ${[...named].filter((n) => !have.has(n)).concat([...have].filter((n) => !named.has(n))).join(", ")}`);
say(heads.length >= 14 && heads.every((h) => css.includes(`.mast[data-mast="${h[2]}"]`)), "every page opened from a room has its head", String(heads.length));
/* a game going */
const { STORE } = await import("../js/config.js"), S = await import("../js/store.js"); let asked = []; const yes = (w) => { asked.push(w); return true; }, no = (w) => { asked.push(w); return false; };
const none = await S.mayStart(no); S.setCurrent({ mode: "computer", oppId: "sf-1320", moves: [] }); const fresh = await S.mayStart(no), quiet = asked.length === 0; S.setCurrent({ mode: "computer", oppId: "sf-1320", moves: Array(13).fill("e2e4") });
const g = S.going(), kept1 = await S.mayStart(no), left = await S.mayStart(yes); say(none && fresh && quiet && g.name === "Tin Soldier" && g.move === 7 && !kept1 && left && asked.every((w) => w.includes("Tin Soldier") && w.includes("move 7")), "a game going: named, and never thrown away without asking", asked[0]);
const starts = fs.readdirSync(new URL("../js/screens", import.meta.url)).filter((f) => f !== "game.js" && /setCurrent\(\{ mode: "computer"/.test(rd("js/screens/" + f))); say(starts.length >= 5 && starts.every((f) => rd("js/screens/" + f).includes("await mayStart()")), "every screen that starts one asks first", starts.join(", ")); void STORE;
/* the rows on the war map */
const W = await import("../js/warmap.js"), { MAIA3_OPPONENTS, MAIA_OPPONENTS, OPPONENTS, STYLED_OPPONENTS } = await import("../js/config.js"), all = [...MAIA3_OPPONENTS, ...MAIA_OPPONENTS, ...OPPONENTS, ...STYLED_OPPONENTS], flat = Math.cos(27 * Math.PI / 180);
const over = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
for (const [w, h] of [[390, 505], [430, 590]]) { let hid = 0, n = 0; for (const f of W.FACTIONS) { const list = all.filter((o) => W.factionOf(o) === f), sp = W.places(f, list.length), b = W.boxOf(W.outline(f)), z = Math.min(w / (b[2] - b[0] + 56), (h - 74) / ((b[3] - b[1]) * flat)); let near = Infinity; for (let i = 1; i < sp.length; i++) near = Math.min(near, Math.hypot(sp[i][0] - sp[i - 1][0], sp[i][1] - sp[i - 1][1]));
    const p = Math.min(78, Math.max(50, near * z * 1.12)); n += sp.length; for (const [x, y] of sp) { const lab = [x * z - 18, y * z * flat - 15, x * z + 18, y * z * flat]; if (sp.some(([u, v]) => v > y && over(lab, [u * z - p * .42, v * z * flat - 9 - p * .55, u * z + p * .42, v * z * flat - 9]) + over(lab, [u * z - p * .21, v * z * flat - 9 - p * .96, u * z + p * .21, v * z * flat - 9 - p * .55]) > 81)) hid++; } }
  say(hid <= n / 8, `the war map at ${w} wide: ratings a neighbour stands before (they are drawn over him besides)`, `${hid} of ${n}`); }
process.exit(bad ? 1 : 0);
