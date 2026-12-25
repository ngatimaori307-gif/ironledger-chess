/* 1.31.0 — the Grandmaster Campaign, from Iron Ledger v9.35's campaign.py (his son's app): ten chapters (js/campaign-text.js), each with a rival, a mentor's
   task and a page for the notebook. begin() picks the ten rivals once, out of the opponents here, by his rating: the first a little under it, each at least as
   strong as the one before. A chapter is won by a game against its rival in Play the Computer, played after the chapter opened, with the colour it asks for.
   The task is his to do or leave: done, the notebook's page is his before the game. Nothing else here waits for any of it. next() turns the page. No runs of
   days, no points. The road is kept on the phone (ilc-campaign) and goes into a saved copy. */
import { CHAPTERS, EPILOGUE } from "./campaign-text.js";
import { ALL_OPPONENTS } from "./config.js";
import { games } from "./store.js";
import { since } from "./diary.js";
const KEY = "ilc-campaign", NEAR = 80, START = 1200, TOP = 2800;   // the app's CAMPAIGN_NEAR (points a rival of the chapter's own kind may stand further off), _START, _TOP
export const TASKS = { puzzle: [(n) => `Solve ${n} puzzles`, "#train/puzzles"], line: [(n) => `Answer ${n} positions from your openings`, "#train/openings"],
  endgame: [(n) => `Win or hold ${n === 1 ? "an endgame" : `${n} endgames`}`, "#train/endgames"], review: [(n) => `Look over ${n === 1 ? "a game" : `${n} games`} of yours with Review`, "#me"] };
const kindOf = (o) => o.id.split("-")[0];
const short = (o) => o.name.replace(/ \([^)]*\)$/, "");      // "The Duellist (Aggressive)" is The Duellist in the story

const read = () => {
  let d; try { d = JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
  const ok = d && Number.isInteger(d.at) && d.at >= 0 && d.at <= CHAPTERS.length && Number.isFinite(d.since) && Array.isArray(d.won) && Array.isArray(d.rivals) && d.rivals.length === CHAPTERS.length && d.rivals.every((id) => ALL_OPPONENTS.some((o) => o.id === id));
  return ok ? d : null;
};
const write = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { throw new Error("The phone has no room to keep the Campaign."); } return d; };

/* Ten opponents, no two alike and each at least as strong as the last, standing as near as the whole road allows to what each chapter asks (level + step); one
   of the chapter's own kind or style may stand NEAR points further off than another. */
export function rivals(level, opponents) {
  const by = new Map(); for (const o of opponents) { const who = short(o); if (!by.has(who)) by.set(who, []); by.get(who).push(o); }      // one person, whatever his style
  const slots = [...by.values()].sort((a, b) => a[0].rating - b[0].rating || (a[0].name < b[0].name ? -1 : 1));
  const cost = (ch, o) => { const kind = kindOf(o), fits = ch.style && o.style ? o.style === ch.style : ch.style ? false : ch.kinds.includes(kind);      // a chapter with a style wants that style first, then its kinds
    return Math.abs(o.rating - Math.min(TOP, level + ch.step)) + (fits ? 0 : ch.kinds.includes(kind) ? NEAR : 1.5 * NEAR); };
  let best = Array.from({ length: slots.length + 1 }, () => [0, []]);                    // best[j]: the cheapest road so far that uses only the first j of them
  for (const ch of CHAPTERS) {
    const now = [[Infinity, []]];
    slots.forEach((slot, j) => { const o = slot.reduce((a, b) => (cost(ch, b) < cost(ch, a) ? b : a)), [c, road] = best[j], sum = c + cost(ch, o), last = now[now.length - 1]; now.push(sum < last[0] ? [sum, [...road, o]] : last); });
    best = now;
  }
  return best[best.length - 1][1];
}
const pool = () => ALL_OPPONENTS.filter((o) => ["weak", "maia", "sf", "ps"].includes(kindOf(o)));
export function begin(level, now = Date.now()) { const lv = Math.round(level || START); write({ begun: now, level: lv, rivals: rivals(lv, pool()).map((o) => o.id), at: 0, since: now, won: [] }); return state(); }

/* The game that wins the chapter he is in: against its rival, his colour, his win, begun or not before, but finished after the chapter opened. */
const winner = (d, all) => all.find((g) => g.mode === "computer" && g.at >= d.since && g.oppId === d.rivals[d.at] && g.me === CHAPTERS[d.at].color && g.mine === "win") || null;
const task = (d) => { const [kind, n] = CHAPTERS[d.at].task, [say, href] = TASKS[kind]; return { say: say(n), href, done: Math.min(n, since(kind, d.since)), of: n }; };

export function state(all = games()) {
  const d = read(); if (!d) return { begun: false, chapters: CHAPTERS.length };
  const him = (i) => ALL_OPPONENTS.find((o) => o.id === d.rivals[i]), told = (t, i) => t.replaceAll("{rival}", short(him(i)));
  const out = { begun: true, at: d.at, chapters: CHAPTERS.length, level: d.level, road: CHAPTERS.map((c) => ({ place: c.place, year: c.year })),
    done: CHAPTERS.slice(0, d.at).map((c, i) => ({ place: c.place, year: c.year, rival: short(him(i)), game: d.won[i], page: c.page, before: told(c.before, i), after: told(c.after, i) })) };
  if (d.at >= CHAPTERS.length) return { ...out, epilogue: EPILOGUE };
  const c = CHAPTERS[d.at], o = him(d.at), g = winner(d, all), t = task(d);
  return { ...out, now: { place: c.place, year: c.year, rival: o, name: short(o), color: c.color, before: told(c.before, d.at), after: g ? told(c.after, d.at) : "", won: g ? g.at : null, task: t, page: g || t.done >= t.of ? c.page : null } };
}
export function next(now = Date.now(), all = games()) {
  const d = read(); if (!d || d.at >= CHAPTERS.length) throw new Error("There is no chapter to turn."); const g = winner(d, all); if (!g) throw new Error("This chapter's game isn't won yet.");
  write({ ...d, won: [...d.won, g.at], at: d.at + 1, since: now }); return state(all);
}
export function leave() { localStorage.removeItem(KEY); return state(); }
/* For the board: "won" when this opponent's chapter has just been won, "his" when it is his chapter, "" otherwise */
export function chapterOf(m) { const n = state().now; return !n || m.mode !== "computer" || m.oppId !== n.rival.id || m.me !== n.color ? "" : n.won ? "won" : "his"; }
