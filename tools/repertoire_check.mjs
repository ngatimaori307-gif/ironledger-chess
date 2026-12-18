// his own repertoire from four made-up games: as White he plays 1.e4 every time and 2.Nf3 after 1...e5 (twice) — those are his cards
import { repertoire, lineText } from "../js/openings.js";
const g = (pgn, me, mine, at) => ({ pgn, me, mine, at });
const all = [g("1. e4 e5 2. Nf3 Nc6 3. Bb5 a6", "w", "win", 1), g("1. e4 e5 2. Nf3 Nf6 3. Nxe5", "w", "loss", 2), g("1. e4 c5 2. Nc3", "w", "draw", 3),
  g("1. d4 d5 2. c4 e6", "b", "win", 4), g("1. d4 d5 2. Nf3 Nf6", "b", "draw", 5)];
const r = repertoire(all);
const show = r.map((c) => `${c.me} ${lineText(c.line)} → ${c.san} ×${c.times}/${c.seen} ${c.others.join(",")}`);
console.log(show.join("\n"));
const ok = show.includes("w the starting position → e4 ×3/3 ") && show.includes("w 1.e4 e5 → Nf3 ×2/2 ") && show.includes("b 1.d4 → d5 ×2/2 ")
  && !show.some((s) => s.includes("c5")) && r.length === 3;
console.log(ok ? "PASS his repertoire: e4, Nf3 after 1...e5, ...d5 against 1.d4; one-off positions left out" : "FAIL"); process.exit(ok ? 0 : 1);
