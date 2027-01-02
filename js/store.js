/* What the app keeps on the phone: settings, the ladder, finished games and the game in progress (localStorage). */
import { STORE, DEFAULTS, GAMES_KEPT, ALL_OPPONENTS } from "./config.js";
import { greatBy } from "./greats-who.js";

function read(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; } }
function write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } }

export const settings = { ...DEFAULTS, ...read(STORE.settings, {}) };
export function saveSettings() { return write(STORE.settings, settings); }

export function ladder() { return read(STORE.ladder, { beaten: [] }); }
export function beat(id) { const l = ladder(); if (!l.beaten.includes(id)) l.beaten.push(id); write(STORE.ladder, l); return l; }

export function games() { return read(STORE.games, []); }
export function addGame(g) { const all = [g, ...games()].slice(0, GAMES_KEPT); write(STORE.games, all);
  try { dispatchEvent(new Event("ilc-game-saved")); } catch { /* no window (tests) */ } return all; }   // 1.17.0: js/sendgames.js sends it

export function current() { return read(STORE.current, null); }
export function setCurrent(g) { if (g) write(STORE.current, g); else localStorage.removeItem(STORE.current); }
/* 1.32.0: the game he has going against the computer (null: none); and the question before another takes its place. Until now a new game
   from Play the Computer, The Ladder, Hardcore or a replay's What if threw it away without a word (only the Campaign asked). */
export function going() { const c = current(); return c && c.mode === "computer" && c.moves && c.moves.length ? { name: (ALL_OPPONENTS.find((o) => o.id === c.oppId) || greatBy(c.oppId) || {}).name || "the computer", move: Math.ceil(c.moves.length / 2) } : null; }
const question = (words, how) => import("./sure.js").then((s) => s.sure(words, how));      // 1.37.0: on the app's own plate, not in the browser's box
export async function mayStart(ask = question) { const g = going(); return !g || !!await ask(`Leave your game with ${g.name} at move ${g.move}?`, { more: "It can't be carried on after that.", yes: "Leave it", no: "Keep it", bad: true }); }

export function friendGames() { return read(STORE.friend, {}); }
export function saveFriendGame(code, g) { const all = friendGames(); all[code] = g; write(STORE.friend, all); }
