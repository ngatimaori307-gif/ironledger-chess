/* 1.25.0 — checks the offline copy (sw.js) keeps only a set of files that all match the published version.
   His dad's iPhone, 1 Dec: "Importing binding name 'OVERTIME' is not found" — three versions went up within seconds, GitHub's servers
   handed out a new overtime.js beside an old config.js, and the phone kept that mixed copy. Run: node tools/sw_check.mjs [sw.js path]
   Stand-ins: the phone's stores (caches), the network (fetch) and the service worker's events; the hashing is the real Web Crypto. */
import { readFileSync } from "fs";
import vm from "vm";
import { webcrypto } from "crypto";
const SW = process.argv[2] || new URL("../sw.js", import.meta.url).pathname;
const ORIGIN = "https://example.github.io/ironledger-chess/";
const code = readFileSync(SW, "utf8");
const FILES = JSON.parse(code.match(/const FILES = (\[[\s\S]*?\]);/)[1]);
const site = (f) => readFileSync(new URL("../" + (f === "./" ? "index.html" : f), import.meta.url));
let bad = 0;
const say = (ok, what, more = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${what}${more ? " — " + more : ""}`); if (!ok) bad++; };

function world(served) {                         // a fresh phone: its stores, and a network that serves `served(path)`
  const stores = new Map();
  const key = (r) => new URL(typeof r === "string" ? r : r.url, ORIGIN).pathname.replace(/^\/ironledger-chess\//, "") || "./";
  const store = (name) => { if (!stores.has(name)) stores.set(name, new Map()); const m = stores.get(name);
    return { put: async (r, res) => { m.set(key(r), res); }, match: async (r) => { const v = m.get(key(r)); return v ? v.clone() : undefined; },
             addAll: async (fs) => { for (const f of fs) m.set(key(f), new Response(served(key(f)))); } }; };
  const caches = { open: async (n) => store(n), delete: async (n) => stores.delete(n), keys: async () => [...stores.keys()],
                   match: async (r) => { for (const n of stores.keys()) { const v = await store(n).match(r); if (v) return v; } } };
  const events = {}, fetched = [];
  const fetch = async (r) => { const p = key(r); fetched.push(p); return new Response(served(p)); };
  const self = { addEventListener: (t, f) => { events[t] = f; }, skipWaiting: () => {}, clients: { claim: () => {} } };
  const ctx = vm.createContext({ self, caches, fetch, crypto: webcrypto, Request: class extends Request { constructor(u, o) { super(new URL(u, ORIGIN), o); } },
                                 Response, URL, location: new URL(ORIGIN), console, Promise, Uint8Array });
  vm.runInContext(code, ctx);
  const install = () => new Promise((res) => { let p; events.install({ waitUntil: (x) => { p = x; } }); p.then(() => res(true), (e) => res(e.message)); });
  const get = async (path) => { let p; events.fetch({ request: new Request(new URL(path, ORIGIN)), respondWith: (x) => { p = x; } }); return p ? (await p).text() : null; };
  return { stores, caches, install, get, fetched };
}
const NAME = code.match(/const CACHE = "([^"]+)"/)[1];
// 1. every file as published → the copy is kept, every file in it
{ const w = world((p) => site(p)); const r = await w.install(); const n = w.stores.get(NAME)?.size || 0;
  say(r === true && n === FILES.length, "every file as published: the offline copy is kept, whole", `${n} of ${FILES.length} files`); }
// 2. the servers still hand out an old config.js (the 1 Dec mix) → no copy kept; the phone keeps its old one
{ const w = world((p) => p === "js/config.js" ? Buffer.from("export const APP = {};\n") : site(p));
  await (await w.caches.open("ilc-older")).put("js/config.js", new Response("export const OLD = 1;\n"));
  const r = await w.install();
  say(r !== true && !w.stores.has(NAME) && w.stores.has("ilc-older"), "an old config.js among new files: the mixed copy is refused, the old copy kept", String(r)); }
// 3. its own copy only: a file left in an older store is never served beside this version's files
{ const w = world((p) => p === "js/zz-only-old.js" ? Buffer.from("new") : site(p)); await w.install();
  await (await w.caches.open("ilc-older")).put("js/zz-only-old.js", new Response("old"));
  const t = await w.get("js/zz-only-old.js");
  say(t === "new" && w.fetched.includes("js/zz-only-old.js"), "a file only in an older copy comes from the network, not the older copy"); }
process.exit(bad ? 1 : 0);
