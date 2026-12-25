/* 1.30.0 — his games, kept safe. Everything he has done here lives in this browser on this phone: clearing Safari's data, or a new phone, took it
   with it. Me → Your games: "Save a copy" writes one file (through the phone's own share sheet, to Files, iCloud or a message); "Bring a copy back" reads
   it. Bringing back never loses a game: the file's games are joined with the ones here. Only his play and settings go in the file (KEYS), never
   the topic names, the friends' connection or the problem log. */
import { APP, GAMES_KEPT } from "./config.js";
export const KEYS = ["ilc-settings", "ilc-ladder", "ilc-games", "ilc-current", "ilc-hc-reviews", "ilc-puzzles", "ilc-openings", "ilc-endgames",
  "ilc-lichess-puzzles", "ilc-campaign", "ilc-diary", "ilc-overtime", "ilc-eyes", "ilc-eyes-glasses", "ilc-illusions"];
export const KIND = "iron-ledger-chess-copy", MAX_BYTES = 20 * 1024 * 1024;
const parse = (t) => { try { return JSON.parse(t); } catch { return undefined; } };
const gameKey = (g) => `${g.at}|${g.pgn || ""}`;
export function makeCopy(store = localStorage, now = new Date()) {
  const data = {}; for (const k of KEYS) { const t = store.getItem(k); if (t != null) data[k] = t; }
  return { kind: KIND, version: 1, app: APP.version, saved: now.toISOString(), data };
}
/* reads a file's text → { copy, games } or throws in plain words; nothing is written here */
export function readCopy(text) {
  const c = parse(text); if (!c || c.kind !== KIND || !c.data || typeof c.data !== "object") throw new Error("That file isn't a copy saved from Iron Ledger Chess.");
  for (const [k, t] of Object.entries(c.data)) if (KEYS.includes(k) && typeof t !== "string") throw new Error("That copy is damaged.");
  const games = c.data["ilc-games"] == null ? [] : parse(c.data["ilc-games"]);
  if (!Array.isArray(games) || games.some((g) => !g || typeof g !== "object" || !Number.isFinite(g.at) || typeof g.pgn !== "string")) throw new Error("The games in that copy can't be read.");
  return { copy: c, games };
}
/* → { games: how many there are now, added: how many came back }. A key is replaced only when the phone takes every write; otherwise all as it was. */
export function bringBack({ copy, games }, store = localStorage) {
  const here = parse(store.getItem("ilc-games")) || [], have = new Set(here.map(gameKey)), extra = games.filter((g) => !have.has(gameKey(g)));
  const all = [...here, ...extra].sort((a, b) => b.at - a.at).slice(0, GAMES_KEPT), before = {}, ladder = (t) => (parse(t) || {}).beaten || [];
  const next = {}; for (const k of KEYS) if (copy.data[k] != null && parse(copy.data[k]) !== undefined) next[k] = copy.data[k];
  if (next["ilc-ladder"]) next["ilc-ladder"] = JSON.stringify({ ...parse(next["ilc-ladder"]), beaten: [...new Set([...ladder(store.getItem("ilc-ladder")), ...ladder(next["ilc-ladder"])])] });   // a rung beaten stays beaten
  if (store.getItem("ilc-current") != null) delete next["ilc-current"];                    // the game he is in the middle of now stays
  next["ilc-games"] = JSON.stringify(all);
  try { for (const [k, t] of Object.entries(next)) { before[k] = store.getItem(k); store.setItem(k, t); } }
  catch { for (const [k, t] of Object.entries(before)) { if (t == null) store.removeItem(k); else store.setItem(k, t); } throw new Error("The phone has no room for it. Nothing was changed."); }
  return { games: all.length, added: extra.length };
}
export async function saveCopy() {                       // → "shared" · "saved" · "stopped" (he closed the share sheet)
  const c = makeCopy(), name = `iron-ledger-chess-${c.saved.slice(0, 10)}.json`, file = new File([JSON.stringify(c)], name, { type: "application/json" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: "Iron Ledger Chess games" }); return "shared"; } catch (e) { if (e && e.name === "AbortError") return "stopped"; }
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return "saved";
}
/* asked once a game is finished: the browser is told this is worth keeping (Safari clears a site unused for weeks unless it is on the home screen) */
export function askToKeep() { try { navigator.storage?.persist?.().catch(() => {}); } catch { /* not offered */ } }
