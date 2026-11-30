/* 1.13.0: every stylesheet's comments are closed and its braces balanced. An unclosed comment silently hides the rules after it
   (it hid the page layout while 1.13.0 was built). Run: node tools/css_check.mjs */
import { readFileSync, readdirSync } from "node:fs";
let bad = 0;
for (const f of readdirSync(new URL("../css/", import.meta.url))) {
  if (!f.endsWith(".css")) continue;
  const css = readFileSync(new URL("../css/" + f, import.meta.url), "utf8"), open = (css.match(/\/\*/g) || []).length;
  /* a comment left open runs on to the next comment's end: its text then holds another "/*" — and the rules between are gone */
  const swallowing = [...css.matchAll(/\/\*([\s\S]*?)\*\//g)].find((m) => m[1].includes("/*"));
  const closed = css.replace(/\/\*[\s\S]*?\*\//g, ""), unclosed = closed.includes("/*") || !!swallowing;
  let depth = 0, low = 0; for (const ch of closed) { if (ch === "{") depth++; if (ch === "}") depth--; low = Math.min(low, depth); }
  if (unclosed || depth || low < 0) { bad++; console.log(`${f}: ${unclosed ? "a comment never closed (line " + (css.slice(0, swallowing ? swallowing.index : css.lastIndexOf("/*")).split("\n").length) + ") " : ""}${depth || low < 0 ? "braces don't balance" : ""}`); }
  else console.log(`${f}: ${open} comments closed, braces balanced`);
}
/* 1.24.0: every var(--name) used without a fallback is defined somewhere (a declaration with an undefined one is dropped whole: the
   Library's page lost its margins to a --space-5 that isn't in tokens.css). A name set from script or with a fallback is fine. */
const sheets = readdirSync(new URL("../css/", import.meta.url)).filter((f) => f.endsWith(".css")).map((f) => [f, readFileSync(new URL("../css/" + f, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "")]);
const scripts = readdirSync(new URL("../js/", import.meta.url), { recursive: true }).filter((f) => String(f).endsWith(".js")).map((f) => readFileSync(new URL("../js/" + f, import.meta.url), "utf8")).join("\n");
const defined = new Set(sheets.flatMap(([, c]) => [...c.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1])));
for (const m of scripts.matchAll(/["'`](--[\w-]+)["'`]|(--[\w-]+)\s*:/g)) defined.add(m[1] || m[2]);   // setProperty("--x") or an inline style="--x: …"
for (const [f, c] of sheets) {
  const missing = [...new Set([...c.matchAll(/var\(\s*(--[\w-]+)\s*\)/g)].map((m) => m[1]).filter((n) => !defined.has(n)))];
  if (missing.length) { bad++; console.log(`${f}: var() of a name never defined: ${missing.join(", ")}`); }
}
console.log(`custom properties: ${defined.size} defined, every var() without a fallback found`);
process.exit(bad ? 1 : 0);
