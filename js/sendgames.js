/* 1.17.0 — every game sent to his son's Iron Ledger by itself (his son's word 26 Nov: "log every game with them and send them to my app
   without the share button, its for his opp book and also … the log we want for the bots he vs on my app so we can improve them aswell,
   and ours"). While this app is open it tries each friend (the people played through Play a Friend) at their invite listener on
   PeerJS's meeting server — the same one invites use, nothing paid, no server of ours. Only Iron Ledger answers "games-hello"; another
   friend's Iron Ledger Chess doesn't, so nothing is sent there. Then the games that app hasn't confirmed go over, SEND.batch at a time,
   as PGN (js/share.js). A game confirmed is never sent again. That road needs both apps open at once; the other (pack below) doesn't.
     {t:"games-hello", v, id, name} → {t:"games-want", v}      {t:"games", v, id, name, games:[{key, pgn}]} → {t:"games-ok", keys} | {t:"games-no", why} */
import { PROTOCOL } from "./friend.js";
import { friends, myId, options, PRESENCE } from "./presence.js";
import { games, settings } from "./store.js";
import { gamePgn } from "./share.js";
import { dropReports, record, reportsOut } from "./log.js";

export const SEND = { key: "ilc-sent", batch: 25, helloMs: 9000, batchMs: 30000, everyMs: 5 * 60000, keepKeys: 1500 };
const read = () => { try { return JSON.parse(localStorage.getItem(SEND.key) || "null") || {}; } catch { return {}; } };
const write = (d) => { try { localStorage.setItem(SEND.key, JSON.stringify(d)); } catch { /* full: sent again next time, kept once there */ } };
const localStamp = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;   // his own clock
const parse = (d) => { if (typeof d !== "string") return d; try { return JSON.parse(d); } catch { return null; } };

function sendTo(peer, friend) {                       // → the number sent, or 0 when that app isn't Iron Ledger, isn't open, or has them all
  const done = confirmedKeys();                         // 1.18.0: what arrived by either road isn't sent again
  const todo = games().filter((g) => g && g.pgn && g.at && !done.has(String(g.at))).reverse();   // oldest first
  if (!todo.length) return Promise.resolve(0);
  return new Promise((resolve) => {
    let sent = 0, timer = 0, over = false;
    const c = peer.connect(PRESENCE.prefix + friend.id, { reliable: true });
    const end = () => { if (over) return; over = true; clearTimeout(timer); try { c.close(); } catch { /* gone */ } resolve(sent); };
    const wait = (ms) => { clearTimeout(timer); timer = setTimeout(end, ms); };
    const next = () => {
      const batch = todo.splice(0, SEND.batch); if (!batch.length) return end();
      c.send(JSON.stringify({ t: "games", v: PROTOCOL, id: myId(), name: settings.name || "",
        games: batch.map((g) => ({ key: String(g.at), pgn: gamePgn(g, settings.name) })) }));
      wait(SEND.batchMs);
    };
    c.on("open", () => { c.send(JSON.stringify({ t: "games-hello", v: PROTOCOL, id: myId(), name: settings.name || "" })); wait(SEND.helloMs); });
    c.on("data", (d) => {
      const m = parse(d); if (!m) return;
      if (m.t === "games-want") next();
      else if (m.t === "games-ok") {
        const all = read(), mine = all[friend.id] || { keys: [] }, keys = new Set(mine.keys);
        for (const k of m.keys || []) if (!keys.has(String(k))) { keys.add(String(k)); sent++; }
        all[friend.id] = { keys: [...keys].slice(-SEND.keepKeys), last: localStamp() }; write(all);
        next();
      } else if (m.t === "games-no") end();
    });
    c.on("error", end); c.on("close", end);
    peer.on("error", (e) => { if (e.type === "peer-unavailable") end(); });
    wait(SEND.helloMs);
  });
}
/* What the other app has said it has, by either road, and (1.37.0) how the games and the app's problem reports get there when the two are never open together: with the friends' post
   (js/friendpost.js parcel). They had gone through ntfy.sh since 1.18.0 (his son's word 26 Nov 17:43: "we should be able to receive them without having both apps open at once"); since
   16 December 2026 it takes nothing from a web page any more, and not one had arrived. A parcel is numbered, sealed for his son's app alone and left in one of POST.places; the numbers his
   app has come back in its letter (friendbook.js f.got), and the place is free again. What wasn't taken by any relay, or has lain there for a day, is left once more. */
export const PARCEL = { key: "ilc-parcels", okKey: "ilc-ntfy", againMs: 24 * 3600000, firstMs: 9000, full: .8 };
const nread = () => { try { const d = JSON.parse(localStorage.getItem(PARCEL.okKey) || "null"); return { ok: [], ...d }; } catch { return { ok: [] }; } };
const nwrite = (d) => { try { localStorage.setItem(PARCEL.okKey, JSON.stringify({ ok: d.ok })); } catch { /* full: kept next time */ } };
const pread = () => { try { const d = JSON.parse(localStorage.getItem(PARCEL.key) || "null"); return { no: 0, out: {}, ...d }; } catch { return { no: 0, out: {} }; } };
const pwrite = (d) => { try { localStorage.setItem(PARCEL.key, JSON.stringify(d)); } catch { /* full: left again next time, kept once there */ } };
export function confirmedKeys() {                     // every game his son's app has said it has, by either road
  const out = new Set(nread().ok); for (const f of Object.values(read())) for (const k of f.keys || []) out.add(String(k)); return out;
}
export const waiting = () => new Set(Object.values(pread().out).flatMap((o) => Object.values(o)).flatMap((p) => p.keys)).size;      // on the way, not there yet
const bytes = (x) => new TextEncoder().encode(JSON.stringify(x)).length, text = (g) => ({ key: String(g.at), pgn: gamePgn(g, settings.name) });
let packing = null;
export function pack() { return packing ||= doPack().catch((e) => { record("info", `parcels: ${e.message}`); return 0; }).finally(() => { packing = null; }); }
async function doPack() {
  const [F, { POST }] = await Promise.all([import("./friends.js"), import("./friendpost.js")]), post = F.state.post; if (!post || !post.open()) return 0; let posted = 0;
  for (const { f } of F.friends()) {
    if (!f.pub || !f.wants) continue; const d = pread(), out = d.out[f.pub] ||= {};
    for (const no of f.got || []) { const p = out[no]; if (!p) continue; const n = nread(); n.ok = [...new Set([...n.ok, ...p.keys])].slice(-SEND.keepKeys); nwrite(n); dropReports(p.reports); delete out[no]; pwrite(d); await post.parcel(f, p.place, null); }
    const done = confirmedKeys(), all = games().filter((g) => g && g.pgn && g.at && !done.has(String(g.at))).reverse(), places = Array.from({ length: POST.places }, (_, i) => i);
    const open = () => places.filter((n) => !Object.values(out).some((p) => p.place === n)), under = (k) => new Set(Object.values(out).flatMap((p) => p[k])), left = () => { const a = under("keys"), b = under("reports"); return [all.filter((g) => !a.has(String(g.at))), reportsOut().filter((r) => !b.has(r.id))]; };
    let [todo, tell] = left();
    if (!open().length && (todo.length || tell.length) && Object.values(out).reduce((a, p) => a + p.size, 0) < (POST.places - 1) * POST.parcelBytes * PARCEL.full) { for (const no of Object.keys(out)) delete out[no]; [todo, tell] = left(); }      // many small ones lie there: all in as few as will hold them
    const leave = async (no, p) => { const what = { no: +no, id: myId(), games: all.filter((g) => p.keys.includes(String(g.at))).map(text), reports: reportsOut().filter((r) => p.reports.includes(r.id)) }; p.size = bytes(what); p.at = Date.now(); p.took = await post.parcel(f, p.place, what); pwrite(d); posted++; };
    for (const place of open()) {
      if (!todo.length && !tell.length) break; const p = { place, keys: [], reports: [] }; let size = 200;
      while (tell.length && size < POST.parcelBytes / 2) { const r = tell.shift(); size += bytes(r) + 1; p.reports.push(r.id); }
      while (todo.length) { const n = bytes(text(todo[0])) + 1; if (p.keys.length && size + n > POST.parcelBytes) break; const g = todo.shift(); if (n > POST.parcelBytes) continue; size += n; p.keys.push(String(g.at)); }      // (one longer than a whole parcel is no game of chess)
      if (p.keys.length || p.reports.length) { const no = ++d.no; out[no] = p; pwrite(d); await leave(no, p); }
    }
    for (const [no, p] of Object.entries(out)) if (!p.took || Date.now() - p.at > PARCEL.againMs) await leave(no, p);
  }
  return posted;
}
let running = null;
/* One round: every friend tried once. Never two rounds at once. */
export function sendNow() {
  if (running || !window.Peer || !friends().length || !navigator.onLine) return running || Promise.resolve(0);
  running = new Promise((resolve) => {
    const p = new window.Peer(options()); let total = 0, gone = false;
    const finish = () => { if (gone) return; gone = true; setTimeout(() => p.destroy(), 500); running = null; resolve(total); };
    p.on("open", async () => { for (const f of friends()) total += await sendTo(p, f); finish(); });
    p.on("error", (e) => { if (e.type !== "peer-unavailable") finish(); });
    setTimeout(finish, SEND.helloMs * 2 + SEND.batchMs * friends().length * 4);   // never left hanging
  });
  return running;
}
/* Started once: a round now, after every finished game (match.js), every SEND.everyMs while on screen, and when the app comes back. */
export function startSending() {
  const both = () => { pack(); sendNow(); };      // 1.37.0: with the friends' post (his app needn't be open) and, when it is, straight across
  sendNow(); setTimeout(pack, PARCEL.firstMs); addEventListener("ilc-letter", pack); addEventListener("ilc-report", pack);      // (the post opens a moment after the app)
  setInterval(() => { if (document.visibilityState === "visible") both(); }, SEND.everyMs);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") both(); });
  addEventListener("online", both);
  addEventListener("ilc-game-saved", both);
}
