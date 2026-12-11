/* 1.24.0 — the Library, from Iron Ledger v8.33–v8.66 (his son's app): a round room of bookcases drawn in code (js/library3d.js, its things
   js/libprops.js, the layout js/libplan.js), and in it one book: his own, written from his games on this phone (js/mybook.js).
   #library: the room. Swipe or ‹ › to look round; a brass plaque walks up to its shelf; a book tapped flies to the desk with its card
   (Read / Put it back). #library/<chapter>: the chapter as a newspaper page, the text sharp HTML. The phone that can't draw the room gets
   the same shelves as a list. Calm motion (Me → Moving pieces off): every glide happens at once, no fire or glow moving. */
import { settings } from "../store.js";
import { onLeave } from "../app.js";
import { myBook } from "../mybook.js";
import { moodFor } from "../libplan.js";
import { esc } from "./ui.js";

const PER_CASE = 3;                                            // shelves on one bookcase
const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
const LEATHERS = ["#5A1E1E", "#1F3D2B", "#1E2A44", "#3A2416", "#2B2B2B", "#174A33", "#6B2A18", "#3B1F3A"];   // Iron Ledger's: gold foil reads on each
const PLACE_KEY = "ilc-library-place";                         // the chapter he read last (its ribbon)

const calm = () => settings.motion === "calm" || matchMedia("(prefers-reduced-motion: reduce)").matches;
const placeGet = () => { try { return localStorage.getItem(PLACE_KEY) || ""; } catch { return ""; } };
const placeSet = (id) => { try { localStorage.setItem(PLACE_KEY, id); } catch { /* not kept */ } };
function casesOf(book) {
  const parts = book.parts.map((p, i) => ({ ...p, i, numeral: NUMERALS[i] || String(i + 1) })), cases = [];
  for (let k = 0; k < parts.length; k += PER_CASE) cases.push(parts.slice(k, k + PER_CASE));
  return cases;
}
const chapters = (book) => book.parts.flatMap((p, i) => p.chapters.map((c, j) => ({ ...c, pi: i, part: p.part, n: j + 1, of: p.chapters.length })));

export function render(v, arg) {
  const book = myBook();
  if (arg) return page(v, book, decodeURIComponent(arg));
  return room(v, book);
}

function room(v, book) {
  const cases = casesOf(book), all = chapters(book), place = placeGet(), at = all.find((c) => c.id === place);
  v.innerHTML = `<section class="lib-room" aria-label="The Library">
    <div class="lib-3d" aria-hidden="true"></div>
    <header class="lib-top"><a class="ilc-btn lib-close" href="#home" aria-label="Leave the Library">‹</a><b class="lib-name">${esc(book.title)}</b>
      <a class="ilc-btn lib-go" href="#library/${esc((at || all[0]).id)}">${at ? "Carry on" : "Start"}</a></header>
    <div class="lib-flat" hidden>${book.parts.map((p, i) => `<section class="lib-shelf"><h2 class="overline">${NUMERALS[i] || i + 1} · ${esc(p.part)}</h2>
      ${p.chapters.map((c) => `<a class="ilc-card lib-spine" href="#library/${esc(c.id)}"><span><span class="ilc-card__name">${esc(c.title)}</span><span class="ilc-card__line">${esc(c.deck)}</span></span></a>`).join("")}</section>`).join("")}</div>
    <nav class="lib-walk" aria-label="Bookcases"><button type="button" class="ilc-btn" data-walk="-1" aria-label="The bookcase to the left">‹</button>
      <span class="lib-hint">Swipe to look round · tap a brass plaque · tap a book</span>
      <button type="button" class="ilc-btn" data-walk="1" aria-label="The bookcase to the right">›</button></nav>
    <div class="lib-take" hidden></div></section>`;
  const host = v.querySelector(".lib-3d"), take = v.querySelector(".lib-take");
  let lib = null, look = 0, gone = false;
  const flat = () => { v.querySelector(".lib-flat").hidden = false; v.querySelector(".lib-walk").hidden = true; host.remove(); v.querySelector(".lib-room").classList.add("is-flat"); };
  const putBack = () => { take.hidden = true; take.innerHTML = ""; if (lib) lib.putBack(); };
  let near = false, stop = 0;                                  // up close to a shelf: the arrows and a swipe go along it (Iron Ledger v8.84)
  const room_ = v.querySelector(".lib-room"), hint = v.querySelector(".lib-hint");
  const along = (on) => { near = on; stop = 0; room_.classList.toggle("near", on); room_.classList.toggle("along", on && lib.stops() > 1);
    hint.textContent = on ? "Swipe along · tap a book · tap the wall to go back" : "Swipe to look round · tap a brass plaque · tap a book"; };
  const walk = (to) => { if (!lib) return;
    if (near) { if (!take.hidden) return; stop = Math.max(0, Math.min(lib.stops() - 1, stop + (to - look))); lib.slide(stop); return; }
    look = Math.max(-1, Math.min(cases.length, to)); putBack(); lib.walk(look); };
  onLeave(() => { gone = true; if (lib) lib.dispose(); lib = null; });
  import("../library3d.js").then(({ create }) => {
    if (gone) return;
    try {
      lib = create(host, { cases, leathers: LEATHERS, place, calm: calm(), safe: false, swipe: 40,
        onSwipe: (d) => walk(look + d),
        onPlaque: (i) => { putBack(); lib.near(i); along(true); },
        onEmpty: () => { if (!take.hidden) putBack(); else { along(false); lib.walk(look); } },
        onPick: (kind, id, title) => {
          const c = all.find((x) => x.id === id); if (!c) return;
          take.hidden = false;
          take.innerHTML = `<div class="ilc-plate lib-card"><div><div class="ilc-plate__over">${NUMERALS[c.pi] || c.pi + 1} · ${esc(c.part)} · ${c.n} of ${c.of}</div>
            <div class="ilc-plate__rank">${esc(title)}</div><p class="ilc-card__line">${esc(c.deck)}</p>
            <div class="lib-acts"><a class="ilc-btn ilc-btn--primary" href="#library/${esc(id)}" data-read="1">Read</a><button type="button" class="ilc-btn" data-back="1">Put it back</button></div></div></div>`;
          lib.take(id);
          take.querySelector("[data-read]").onclick = (e) => { e.preventDefault(); lib.open().then(() => { location.hash = "#library/" + id; }); };
          take.querySelector("[data-back]").onclick = putBack;
        } });
      host.lib = lib; lib.mood(moodFor(false, new Date().getHours())); lib.walk(0);
    } catch (e) { lib = null; flat(); }                          // no WebGL here: the same shelves as a list
  }).catch(flat);
  v.querySelector(".lib-walk").onclick = (e) => { const b = e.target.closest("[data-walk]"); if (b) walk(look + Number(b.dataset.walk)); };
}

function page(v, book, id) {
  const all = chapters(book), k = all.findIndex((c) => c.id === id);
  if (k < 0) { location.hash = "#library"; return; }
  const c = all[k], prev = all[k - 1], next = all[k + 1]; placeSet(c.id);
  v.innerHTML = `<article class="lib-page" aria-label="${esc(c.title)}">
    <header class="lib-top"><a class="ilc-btn lib-close" href="#library" aria-label="Back to the Library">‹</a><b class="lib-name">${esc(book.title)}</b></header>
    <div class="np"><p class="np-mast">${esc(book.title)}</p><p class="np-dateline">${NUMERALS[c.pi] || c.pi + 1} · ${esc(c.part)} · chapter ${c.n} of ${c.of}</p>
      <p class="np-kicker">${esc(c.kicker)}</p><h1 class="np-head">${esc(c.head)}</h1><p class="np-deck">${c.deck}</p>
      <div class="np-body">${c.body}</div></div>
    <nav class="lib-turn">${prev ? `<a class="ilc-btn" href="#library/${esc(prev.id)}">‹ ${esc(prev.title)}</a>` : "<span></span>"}${next ? `<a class="ilc-btn" href="#library/${esc(next.id)}">${esc(next.title)} ›</a>` : `<a class="ilc-btn" href="#library">The Library</a>`}</nav>
  </article>`;
}
