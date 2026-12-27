/* 1.34.0 — the app on the phone's Home Screen, like any other. On Android and on a computer it is one button and the browser asks the rest. An iPhone or iPad has no such button for a page, so the taps are shown one by one, with the signs that
   stand on them. Never shown in the app that is on the Home Screen already; Not now puts it away on Home, and Me keeps it. */
import { esc } from "./screens/ui.js";
const KEY = "ilc-install";                                   // "no" once it has been put away
let ask = null;                                              // the browser's own question, held until he taps
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ask = e; document.querySelectorAll("[data-install]").forEach(draw); });
addEventListener("appinstalled", () => { ask = null; document.querySelectorAll("[data-install]").forEach((el) => { el.hidden = true; }); });
export const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
export const apple = (ua = navigator.userAgent, touch = navigator.maxTouchPoints) => /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && touch > 1);      // an iPad says it is a Mac
const away = () => { try { return localStorage.getItem(KEY) === "no"; } catch { return false; } };
const sign = (d) => `<svg class="in-sign" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const DOTS = sign("M5 12h.01M12 12h.01M19 12h.01").replace('stroke-width="1.8"', 'stroke-width="3.4"'), SHARE = sign("M8 10H6v10.5h12V10h-2M12 15V3M8.5 6.5L12 3l3.5 3.5"), PLUS = sign("M4.5 4.5h15v15h-15zM12 8.5v7M8.5 12h7"), DONE = sign("M4.5 12.5l5 5 10-11");
/* From iOS 26 Safari's bar shows no Share of its own any more (its small bar, the one a new iPhone has): it is behind the three dots. An older one, or an iPad, shows it at once. */
const STEPS = [[DOTS, "Tap the three dots", "at the bottom right. No dots? Share is in the bar itself"], [SHARE, "Tap Share", "the box with the arrow out of it"], [PLUS, "Add to Home Screen", "pull the list up a little if it isn't there"], [DONE, "Add", "and the knight stands among your apps"]];
function draw(el) {
  const kept = el.dataset.install === "kept", none = standalone() || (!kept && away()) || (!ask && !apple()); el.hidden = none; if (none) { el.innerHTML = ""; return; }
  el.innerHTML = `<section class="ilc-plate in-card"><h2 class="ilc-card__name">Put it on your ${apple() ? "Home Screen" : "device"}</h2><p>It opens like any other app, full screen, and plays with no internet.</p>${ask ? `<button type="button" class="ilc-btn ilc-btn--primary" data-in="go">Install</button>`
    : `<ol class="in-steps">${STEPS.map(([pic, name, more]) => `<li>${pic}<span><b>${esc(name)}</b> <small>${esc(more)}</small></span></li>`).join("")}</ol>`}${kept ? "" : `<button type="button" class="ilc-btn" data-in="no">Not now</button>`}</section>`;
  el.onclick = async (e) => {
    const b = e.target.closest("[data-in]"); if (!b) return;
    if (b.dataset.in === "no") { try { localStorage.setItem(KEY, "no"); } catch { /* it comes back next time */ } el.hidden = true; return; }
    const q = ask; ask = null; if (!q) return; q.prompt(); await q.userChoice.catch(() => null); draw(el);
  };
}
/* A place for it on a page: where = "home" (until it is put away) or "kept" (Me: always there) */
export function mountInstall(el, where = "home") { el.dataset.install = where; draw(el); }
