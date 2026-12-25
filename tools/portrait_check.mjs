/* 1.26.0 — every opponent on the war map stands once, on his own land, and has his portrait; every picture shipped belongs to one; the record
   against each is counted from the saved games. Run: node tools/portrait_check.mjs */
import { readdirSync } from "node:fs";
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} }; globalThis.matchMedia = () => ({ matches: false });
const { ALL_OPPONENTS, OPPONENTS, MAIA_OPPONENTS, MAIA3_OPPONENTS, STYLED_OPPONENTS } = await import("../js/config.js");
const { FACTIONS, factionOf, places, outline } = await import("../js/warmap.js"), { hasPortrait, portraitNames, portrait, portraitPick } = await import("../js/portraits.js");
let bad = 0; const say = (ok, what, more = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${what}${more ? " — " + more : ""}`); if (!ok) bad++; };
const opps = [...MAIA3_OPPONENTS, ...MAIA_OPPONENTS, ...OPPONENTS, ...STYLED_OPPONENTS];
say(opps.every((o) => FACTIONS.filter((f) => factionOf(o) === f).length === 1), "each of the opponents in one region", `${opps.length}`);
const inside = (pts, x, y) => { let on = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[i], [c, d] = pts[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) on = !on; } return on; };
say(FACTIONS.every((f) => { const n = opps.filter((o) => factionOf(o) === f).length; return n > 0 && places(f, n).length === n && places(f, n).every(([x, y]) => inside(outline(f), x, y)); }), "every banner on its own land");
const none = opps.filter((o) => !hasPortrait(o.name)).map((o) => o.name); say(!none.length, "every opponent has a portrait", none.join(", "));
const files = new Set(readdirSync(new URL("../img/portraits/", import.meta.url)).filter((f) => f.endsWith(".jpg"))), cuts = new Set(readdirSync(new URL("../img/portraits/cut/", import.meta.url))), want = new Set(opps.flatMap((o) => ["", "r1bqk2r/pppp1ppp/2n2n2/8/8/2N2N2/PPPP1PPP/R1B1K2R w - - 0 14", "8/5k2/8/3r4/8/2B5/5K2/8 w - - 0 50"].map((fen) => portrait(o.name, 10, fen).match(/portraits\/([^"]+)"/)[1])));
say([...want].every((f) => files.has(f)) && [...files].every((f) => want.has(f)), "every picture shown is shipped, and every one shipped is shown", [...files].filter((f) => !want.has(f)).concat([...want].filter((f) => !files.has(f))).join(", "));
say([...files].every((f) => cuts.has(f.replace(".jpg", ".png"))) && cuts.size === files.size, "every picture has its outline (1.31.0), and none is left over", `${cuts.size} of ${files.size}`);
process.exit(bad ? 1 : 0);
