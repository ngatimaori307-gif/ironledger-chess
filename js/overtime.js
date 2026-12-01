/* 1.23.0 — Overtime in puzzles, from Iron Ledger v8.47 (fatigue.py), the same rules and numbers (config.js OVERTIME).
   Every My mistakes result joins the current session (a pause over gapMin minutes starts a new one). From minPuzzles on, the latest
   `window` puzzles are compared with the session's best stretch of the same length before them: slower = the middle of their times is at
   least slowRatio times as long; less accurate = at least accDrop fewer right (as a share). Overtime = both, or accuracy alone down by half
   as much again. Said once a session, with the counts behind it; from summaryMin such sessions, Train says after how many puzzles and
   minutes it usually comes. Kept on this phone only (localStorage). */
import { OVERTIME } from "./config.js";

const KEY = "ilc-overtime";
const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); return d && Array.isArray(d.sessions) ? d : { sessions: [] }; } catch { return { sessions: [] }; } };
const keep = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* full: this result isn't kept */ } };
const median = (xs) => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const round = (x) => { const f = Math.floor(x), d = x - f; return d > 0.5 ? f + 1 : d < 0.5 ? f : f % 2 ? f + 1 : f; };   // Python's round (halves to even), as fatigue.py
const midLog = (xs) => Math.exp(median(xs.map((x) => Math.log(Math.max(1, x)))));

/** puzzles of one session, oldest first ({ t, ok, s }) → the verdict, or null with too few */
export function judge(puzzles) {
  const n = puzzles.length, w = OVERTIME.window;
  if (n < OVERTIME.minPuzzles) return null;
  const last = puzzles.slice(-w), before = puzzles.slice(0, -w), stretches = [];
  for (let i = 0; i + w <= before.length; i++) stretches.push(before.slice(i, i + w));
  const acc = (st) => st.filter((p) => p.ok).length / w, secs = (st) => midLog(st.map((p) => p.s));
  const best = stretches.reduce((b, st) => (acc(st) > acc(b) || (acc(st) === acc(b) && secs(st) < secs(b)) ? st : b));
  const accBest = acc(best), accLast = acc(last), tBest = secs(best), tLast = secs(last);
  const slower = tLast >= OVERTIME.slowRatio * tBest, worse = accBest - accLast >= OVERTIME.accDrop;
  const tired = (slower && worse) || accBest - accLast >= 1.5 * OVERTIME.accDrop;   // 3 of 4 more wrong: overtime even at speed
  return { tired, slower, worse, n, window: w, rightBest: round(accBest * w), rightLast: round(accLast * w),
    secsBest: round(tBest), secsLast: round(tLast), minutes: round((puzzles[n - 1].t - puzzles[0].t) / 60) };
}
export const words = (j) => `Overtime: your last ${j.window} puzzles took about ${j.secsLast} s each and ${j.rightLast} of ${j.window} were right; ` +
  `at your best this session it was ${j.secsBest} s and ${j.rightBest} of ${j.window} (${j.n} puzzles, ${j.minutes} min).`;

/** one result; → the verdict to show (once a session) or null */
export function add(ok, seconds, now = Date.now() / 1000) {
  const d = load(), ss = d.sessions;
  if (!ss.length || now - ss[ss.length - 1].p[ss[ss.length - 1].p.length - 1].t > OVERTIME.gapMin * 60) ss.push({ p: [], said: null });
  const s = ss[ss.length - 1]; s.p.push({ t: now, ok: !!ok, s: Math.max(1, Math.trunc(seconds || 1)) });
  const j = judge(s.p); let show = null;
  if (j && j.tired && !s.said) { s.said = { at: s.p.length, minutes: j.minutes }; show = { ...j, text: words(j) }; }
  d.sessions = ss.slice(-OVERTIME.keepSessions); keep(d);
  return show;
}

/** after how many puzzles and minutes it usually showed, or null below summaryMin sessions */
export function summary() {
  const ss = load().sessions, said = ss.map((s) => s.said).filter(Boolean), long = ss.filter((s) => s.p.length >= OVERTIME.minPuzzles);
  if (said.length < OVERTIME.summaryMin) return null;
  const a = round(median(said.map((x) => x.at))), m = round(median(said.map((x) => x.minutes)));
  return `Overtime showed in ${said.length} of your ${long.length} sessions of ${OVERTIME.minPuzzles}+ puzzles, usually after about ${a} puzzles (${m} min).`;
}
