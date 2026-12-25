/* 1.20.0 — Iron Ledger's quotes beside the board (v8.46, made a reading card in v8.67; by the developer of Iron Ledger): a legend's own
   words, with who said it and where, in empty space beside the board while a game is on; the words arrive one after another, then the
   speaker. It runs on a clock only: it never reads a move, a position or the game, so it carries nothing about the game (safe against a
   person). It shows only where nothing is (checked point by point) and never takes a tap. Me → Quotes beside the board: On / Off. */
import { settings } from "./store.js";
import { QUOTES } from "./quotes-data.js";
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  const QUOTE_FIRST_MS = 8000, QUOTE_EVERY_MS = 45000, QUOTE_SHOW_MS = 15000, QUOTE_FADE_MS = 900, QUOTE_TICK_MS = 1000;
  /* v8.67 (his word 1 Dec 01:43: "i need the quotes … too look better and for when they pop up for it too look natural"): a quote stays as long
     as it takes to read (a word every QUOTE_READ_MS, at least QUOTE_SHOW_MIN_MS, at most QUOTE_SHOW_MS); its words come in one after another
     (QUOTE_WORD_MS apart, the whole line in at most QUOTE_WORDS_MAX_MS), then who said it. */
  const QUOTE_READ_MS = 380, QUOTE_SHOW_MIN_MS = 9000, QUOTE_WORD_MS = 55, QUOTE_WORDS_MAX_MS = 1600;
  const QUOTE_MIN_SIDE_PX = 150, QUOTE_MAX_W_PX = 340, QUOTE_MIN_BELOW_PX = 92, QUOTE_MAX_BELOW_PX = 200, QUOTE_GAP_PX = 12, QUOTE_SAMPLES = 4, QUOTE_STEP_PX = 24, QUOTE_TRIES = 12;
  const BUSY = "button, a, select, input, textarea, label, nav, header, footer, .bd, [role], [class*='plate'], [class*='bar'], [class*='ilc-'], .gm-moves, .gm-mine, .gm-end, canvas, svg";   // 1.31.0: the moves' strip too, empty as it is before the first move
  let list = [], at = 0, next = QUOTE_FIRST_MS, shownAt = 0, box = null, asked = false, stayMs = QUOTE_SHOW_MS;
  const wanted = () => settings.boardQuotes !== "off" && document.documentElement.hasAttribute("data-board") && !document.hidden;
  function free(r) {                                                // every sample point lands on empty page, not on anything he uses
    for (let i = 0; i < QUOTE_SAMPLES; i++) for (let j = 0; j < QUOTE_SAMPLES; j++) {
      const x = r.x + (r.w * (i + 0.5)) / QUOTE_SAMPLES, y = r.y + (r.h * (j + 0.5)) / QUOTE_SAMPLES;
      if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
      const e = document.elementFromPoint(x, y);
      if (!e || e === box || (box && box.contains(e)) || e === document.documentElement || e === document.body || e.id === "view") continue;
      if (e.closest(BUSY) || [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return false;   // its own words, not a wrapper's
    }
    return true;
  }
  function room() {
    const b = document.querySelector("#view .bd"); if (!b) return null;
    const r = b.getBoundingClientRect(), sides = [["right", innerWidth - r.right], ["left", r.left]].sort((p, q) => q[1] - p[1]);
    for (const [side, w0] of sides) {
      const w = Math.min(QUOTE_MAX_W_PX, w0 - 2 * QUOTE_GAP_PX); if (w < QUOTE_MIN_SIDE_PX) continue;
      const h = Math.min(QUOTE_MAX_BELOW_PX * 2, Math.max(QUOTE_MIN_BELOW_PX, r.height / 2)), x = side === "right" ? r.right + QUOTE_GAP_PX : r.left - QUOTE_GAP_PX - w;
      for (let y = Math.max(QUOTE_GAP_PX, r.top); y + h <= Math.min(innerHeight - QUOTE_GAP_PX, r.bottom + h / 2); y += QUOTE_STEP_PX)   // down the strip: the first empty stretch
        if (free({ x, y, w, h })) return { x, y, w, h, where: side };
    }
    let low = 0;                                                    // upright: the band under the lowest thing on the screen
    for (const e of document.querySelectorAll("#view *")) { const q = e.getBoundingClientRect(); if (q.height && q.width && getComputedStyle(e).position !== "fixed") low = Math.max(low, q.bottom); }
    let floor = innerHeight;                                        // above any bar fixed to the bottom
    for (const e of document.querySelectorAll("body *")) { if (e === box || (box && box.contains(e))) continue; const cs = getComputedStyle(e); if (cs.position !== "fixed" || cs.display === "none" || cs.visibility === "hidden" || +cs.opacity === 0) continue;   /* an unseen toast is no bar */ const q = e.getBoundingClientRect(); if (q.height && q.width > innerWidth / 3 && q.top > innerHeight / 2) floor = Math.min(floor, q.top); }
    const rect = { x: QUOTE_GAP_PX, y: low + QUOTE_GAP_PX, w: innerWidth - 2 * QUOTE_GAP_PX, h: Math.min(QUOTE_MAX_BELOW_PX, floor - low - 2 * QUOTE_GAP_PX) };
    return rect.h >= QUOTE_MIN_BELOW_PX && free(rect) ? { ...rect, where: "below" } : null;
  }
  function hide() { if (box) { box.classList.add("leave"); box.classList.remove("show"); const b = box; setTimeout(() => { if (b.parentNode && !b.classList.contains("show")) b.remove(); }, QUOTE_FADE_MS); box = null; } shownAt = 0; }
  function show() {
    if (!list.length) return false;
    if (box) hide();                                              // one card at a time
    const where = room(); if (!where) return false;
    const el = document.createElement("aside"); el.className = "board-quote" + (settings.motion === "calm" ? " calm" : ""); el.dataset.where = where.where; el.setAttribute("aria-live", "off");
    el.style.cssText = `left:${Math.round(where.x)}px;top:${Math.round(where.y)}px;width:${Math.round(where.w)}px;max-height:${Math.round(where.h)}px`;
    document.body.appendChild(el);
    for (let k = 0; k < Math.min(QUOTE_TRIES, list.length); k++) {    // the next quote that fits the room whole, with who and where
      const q = list[at++ % list.length];
      const words = q.text.split(/\s+/).filter(Boolean), step = Math.min(QUOTE_WORD_MS, QUOTE_WORDS_MAX_MS / Math.max(1, words.length));
      const face = `<span class="qav" aria-hidden="true">${esc(q.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join(""))}</span>`;
      el.innerHTML = `<blockquote>${words.map((w, i) => `<span class="qw" style="--d:${Math.round(i * step)}ms">${esc(w)}</span>`).join(" ")}</blockquote>`
        + `<cite style="--d:${Math.round(words.length * step + 150)}ms">${face}<span><b>${esc(q.name)}</b><small>${esc(q.source)}</small></span></cite>`;
      if (el.scrollHeight <= el.clientHeight + 1) {
        requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("show"))); box = el; shownAt = Date.now();
        stayMs = Math.max(QUOTE_SHOW_MIN_MS, Math.min(QUOTE_SHOW_MS, words.length * QUOTE_READ_MS + QUOTE_WORDS_MAX_MS)); return true;
      }
    }
    el.remove(); return false;
  }
  function tick() {
    if (!wanted()) { hide(); next = QUOTE_FIRST_MS; return; }
    if (!asked) { asked = true; list = [...QUOTES].sort(() => Math.random() - 0.5); }
    if (box) { if (Date.now() - shownAt >= stayMs) { hide(); next = QUOTE_EVERY_MS; } return; }
    next -= QUOTE_TICK_MS;
    if (next <= 0) next = show() ? 0 : QUOTE_EVERY_MS / 3;          // no room now: look again a little later
  }
  addEventListener("hashchange", hide);
  addEventListener("resize", hide);
  addEventListener("ilc-game-saved", hide);                       // 1.31.0: the game is over: its end needs the room (it covered the rematch's colours)
  setInterval(tick, QUOTE_TICK_MS);
  window.ILQuotes = { show, hide, room, free, state: () => ({ shown: !!box, next, count: list.length }) };   // for the tests
