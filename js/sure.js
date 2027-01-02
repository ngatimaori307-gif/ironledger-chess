/* 1.37.0 — the app's own question, on its own plate (his son's app has the same from v9.79). The browser's box showed the site's address over it, and on an iPhone it stops everything behind it.
   One at a time; a tap beside it, or the page changing, is a no; the tap that brought it can't answer it. */
import { esc } from "./screens/ui.js";
const SURE = { calmMs: 350 };
let line = Promise.resolve();
/* sure("Leave your game?", { more, yes, no, bad }) → true or false. still: () => false once the question has lost its point */
export function sure(text, { more = "", yes = "Yes", no = "No", bad = false, still = null } = {}) {
  const next = line.then(() => (still && !still() ? false : new Promise((ok) => {
    const el = document.createElement("div"), born = performance.now(), was = document.activeElement; el.className = "ask sure"; el.setAttribute("role", "alertdialog"); el.setAttribute("aria-modal", "true");
    el.innerHTML = `<div class="ilc-plate col"><p class="sure-q">${esc(text)}</p>${more ? `<p class="sub">${esc(more)}</p>` : ""}<div class="row"><button class="ilc-btn" data-a="n">${esc(no)}</button><button class="ilc-btn ilc-btn--primary${bad ? " bad" : ""}" data-a="y">${esc(yes)}</button></div></div>`;
    const done = (v) => { removeEventListener("hashchange", gone); removeEventListener("keydown", key); clearInterval(watch); el.remove(); if (was && was.isConnected && was.focus) was.focus({ preventScroll: true }); ok(v); };
    const gone = () => done(false), key = (e) => { if (e.key === "Escape") done(false); }, watch = setInterval(() => { if (still && !still()) done(false); }, 500);
    el.onclick = (e) => { if (e.detail > 0 && performance.now() - born < SURE.calmMs) return; const b = e.target.closest("[data-a]"); if (b) done(b.dataset.a === "y"); else if (e.target === el) done(false); };
    addEventListener("hashchange", gone); addEventListener("keydown", key); document.body.append(el); el.querySelector('[data-a="y"]').focus({ preventScroll: true });
  })));
  line = next.catch(() => false); return next;
}
/* a few choices in rows, each one of its own → { name: value }, or null. rows: [[name, label, [[value, words]], chosen]] */
export function choose(title, yes, rows) {
  const next = line.then(() => new Promise((ok) => {
    const el = document.createElement("div"), born = performance.now(); el.className = "ask sure"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
    el.innerHTML = `<div class="ilc-plate col"><p class="sure-q">${esc(title)}</p>${rows.map(([name, label, of, now]) => `<fieldset class="sure-row"><legend class="overline">${esc(label)}</legend><div>${of.map(([v, w]) => `<label class="seg-opt"><input type="radio" name="sure-${esc(name)}" value="${esc(v)}"${v === now ? " checked" : ""}><span>${esc(w)}</span></label>`).join("")}</div></fieldset>`).join("")}
      <div class="row"><button class="ilc-btn" data-a="n">Close</button><button class="ilc-btn ilc-btn--primary" data-a="y">${esc(yes)}</button></div></div>`;
    const done = (v) => { removeEventListener("hashchange", gone); removeEventListener("keydown", key); el.remove(); ok(v); }, gone = () => done(null), key = (e) => { if (e.key === "Escape") done(null); };
    const read = () => Object.fromEntries(rows.map(([name, , , now]) => [name, (el.querySelector(`input[name="sure-${name}"]:checked`) || { value: now }).value]));
    el.onclick = (e) => { if (e.detail > 0 && performance.now() - born < SURE.calmMs) return; const b = e.target.closest("[data-a]"); if (b) done(b.dataset.a === "y" ? read() : null); else if (e.target === el) done(null); };
    addEventListener("hashchange", gone); addEventListener("keydown", key); document.body.append(el);
  }));
  line = next.catch(() => null); return next;
}
