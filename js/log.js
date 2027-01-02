/* Problem log: every uncaught error, refused promise, engine failure, lost connection and long stall is kept on the phone, and
   sent to his son's app with the friends' post (1.37.0: js/sendgames.js; ntfy.sh, which carried them, takes nothing from a web page any more). report() is the text Me → Report a problem copies. */
import { APP, LOG } from "./config.js";

let entries = load();
let lastSent = 0, pending = null, sendOn = () => true;

function load() { try { return JSON.parse(localStorage.getItem(LOG.key) || "[]"); } catch { return []; } }
function save() { try { localStorage.setItem(LOG.key, JSON.stringify(entries.slice(-LOG.keep))); } catch { /* storage full or blocked */ } }

export function device() {
  const n = navigator, s = screen;
  return { ua: n.userAgent, lang: n.language, screen: `${s.width}×${s.height} @${devicePixelRatio}`, standalone: matchMedia("(display-mode: standalone)").matches || !!n.standalone,
    memory: n.deviceMemory || null, cores: n.hardwareConcurrency || null, online: n.onLine };
}

export function record(kind, message, extra = {}) {
  const e = { at: new Date().toISOString(), kind, message: String(message).slice(0, 500), screen: location.hash || "#home", ...extra };
  entries.push(e); entries = entries.slice(-LOG.keep); save();
  if (kind !== "info" && !(kind === "stall" && extra.ms < LOG.sendStallMs)) queueSend(e);
  return e;
}

function queueSend(e) {
  if (!sendOn()) return;
  pending = e; const wait = Math.max(0, lastSent + LOG.sendAtMostEveryMs - Date.now());
  clearTimeout(queueSend.t); queueSend.t = setTimeout(flush, wait);
}
function flush() {
  if (!pending) return; const e = pending; pending = null; lastSent = Date.now();
  const d = device();
  const message = `${e.kind}: ${e.message}\n${e.stack || ""}\nscreen ${e.screen} · ${APP.name} ${APP.version}\n${d.ua}\n${d.screen}${d.standalone ? " · home screen app" : ""}`;
  keepOut([...reportsOut(), { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, time: Math.floor(Date.now() / 1000), title: `${APP.name}: ${e.kind}`, message }]);
  try { dispatchEvent(new Event("ilc-report")); } catch { /* no window (tests) */ }
}
/* the reports that are on their way: kept until his son's app has said it has them */
function keepOut(rows) { try { localStorage.setItem(LOG.outKey, JSON.stringify(rows.slice(-LOG.outKept))); } catch { /* storage full or blocked */ } }
export function reportsOut() { try { const r = JSON.parse(localStorage.getItem(LOG.outKey) || "[]"); return Array.isArray(r) ? r : []; } catch { return []; } }
export function dropReports(ids) { if (ids && ids.length) keepOut(reportsOut().filter((r) => !ids.includes(r.id))); }

export function report() {
  const d = device();
  const head = [`${APP.name} ${APP.version} (${APP.build})`, d.ua, `screen ${d.screen}${d.standalone ? ", home screen app" : ""}`, `cores ${d.cores ?? "?"} · memory ${d.memory ?? "?"} GB`, ""];
  return head.concat(entries.slice(-60).map((e) => `${e.at} [${e.kind}] ${e.screen} ${e.message}${e.stack ? "\n  " + e.stack.split("\n").slice(0, 4).join("\n  ") : ""}`)).join("\n");
}
export function count() { return entries.filter((e) => e.kind !== "info").length; }
export function clear() { entries = []; save(); }
export function setSending(fn) { sendOn = fn; }

export function install() {
  addEventListener("error", (ev) => record("error", ev.message || "error", { stack: ev.error && ev.error.stack, src: `${ev.filename || ""}:${ev.lineno || ""}` }));
  addEventListener("unhandledrejection", (ev) => { const r = ev.reason; record("promise", (r && r.message) || String(r), { stack: r && r.stack }); });
  /* 1.8.1: a long gap between frames is a freeze only if the app wasn't away. On iPhone a home-screen app back from the background
     can draw its first frame before it says it is visible again (his dad's report 19 Nov 23:08: "froze for 25066 ms" on Carry On,
     which never blocks here). So a gap is judged LOG.resumeWaitMs later: if the app came back (visible, pageshow, focus, resume)
     around it, it is kept on the phone as "back after N s" and not sent; otherwise it is a stall as before. */
  let last = performance.now(), backAt = -Infinity;
  const back = () => { backAt = performance.now(); last = backAt; };
  const judge = (start, end) => setTimeout(() => {
    const ms = Math.round(end - start);
    if (backAt >= start - LOG.resumeSlackMs && backAt <= end + LOG.resumeWaitMs) record("info", `back after ${Math.round(ms / 1000)} s away`, { ms });
    else record("stall", `the page froze for ${ms} ms`, { ms });
  }, LOG.resumeWaitMs);
  const tick = (now) => { if (now - last > LOG.slowFrameMs && document.visibilityState === "visible") judge(last, now); last = now; requestAnimationFrame(tick); };
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") back(); else last = performance.now(); });
  for (const ev of ["pageshow", "focus", "resume"]) addEventListener(ev, back);
  document.addEventListener("resume", back);
  requestAnimationFrame(tick);
  record("info", "opened");
}
