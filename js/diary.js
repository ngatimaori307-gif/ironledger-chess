/* 1.31.0 — what he has trained, and when: a short list on the phone (kind, time), so the Campaign's mentor can see that a task was done after a chapter
   opened. Nothing else reads it, and it never leaves the phone but in a copy he saves himself (js/backup.js). */
const KEY = "ilc-diary", KEPT = 400;                           // the newest so many; a chapter asks for thirty at most
export const KINDS = ["puzzle", "line", "endgame", "review"];
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v.filter((e) => Array.isArray(e) && KINDS.includes(e[0]) && Number.isFinite(e[1])) : []; } catch { return []; } };
export function note(kind, at = Date.now()) { if (!KINDS.includes(kind)) return; try { localStorage.setItem(KEY, JSON.stringify([...read(), [kind, at]].slice(-KEPT))); } catch { /* the phone is full: this one isn't counted */ } }
export const since = (kind, from) => read().filter(([k, at]) => k === kind && at >= from).length;
