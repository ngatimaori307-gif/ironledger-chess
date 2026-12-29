/* 1.24.0, new in 1.36.0 — the Library, Iron Ledger's (his son's app) as it stands since v9.71: a round room of carved walnut bookcases, broad leather books with their names across them, a fire to the left, a window to the
   right (js/library3d.js, its things js/libprops.js, the books js/libcase.js, the layout js/libplan.js), and in it one book in volumes: his own, written from his games on this phone (js/mybook.js).
   #library: the room. Swipe or the arrows to look round; a brass plate walks up to its shelf; a book tapped flies to the desk with its card (Read / Put it back); the glowing ones hold a game. #library/<chapter>: the
   chapter as a newspaper page, the text sharp HTML. A phone that can't draw the room gets the same shelves as a list. Moving pieces off: every glide happens at once, no fire or glow moving. */
import { settings } from "../store.js";
import { onLeave } from "../app.js";
import { myBook } from "../mybook.js";
import { moodFor } from "../libplan.js";
import { esc } from "./ui.js";

const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
const LEATHERS = ["#5A1E1E", "#1F3D2B", "#1E2A44", "#3A2416", "#2B2B2B", "#174A33", "#6B2A18", "#3B1F3A"];   // Iron Ledger's: gold reads on each
const PLACE_KEY = "ilc-library-place";                         // the chapter he read last (its ribbon)
const SAY = { room: "Swipe to look round · tap a brass plate, or a book", near: "Tap a book · swipe along the shelf · tap the wall to go back" };

const calm = () => settings.motion === "calm" || matchMedia("(prefers-reduced-motion: reduce)").matches;
const placeGet = () => { try { return localStorage.getItem(PLACE_KEY) || ""; } catch { return ""; } };
const placeSet = (id) => { try { localStorage.setItem(PLACE_KEY, id); } catch { /* not kept */ } };
const sign = (name, px) => `<img alt="" src="img/library/${name}.webp" width="${px}" height="${px}" decoding="async">`;
const chapters = (book) => book.parts.flatMap((p, i) => p.chapters.map((c, j) => ({ ...c, pi: i, part: p.part, n: j + 1, of: p.chapters.length })));

export function render(v, arg) {
  const book = myBook();
  if (arg) return page(v, book, decodeURIComponent(arg));
  return room(v, book);
}

function room(v, book) {
  const parts = book.parts.map((p, i) => ({ ...p, i, numeral: NUMERALS[i] || String(i + 1) })), all = chapters(book), place = placeGet(), was = all.find((c) => c.id === place);
  v.innerHTML = `<section class="lib-room" aria-label="The Library"><img class="lib-still" src="img/rooms/library-door.webp" alt="" decoding="async">
    <div class="lib-3d" aria-hidden="true"></div>
    <header class="lbr-top"><a class="lib-close" href="#home" aria-label="Leave the Library">${sign("back", 44)}</a><span class="lbr-name"><b>${esc(book.title)}</b><i aria-hidden="true"></i></span>
      <a class="lib-go" href="#library/${esc((was || all[0]).id)}">${was ? "Carry on" : "Start"}</a></header>
    <div class="lib-flat" hidden>${parts.map((p) => `<section class="lib-shelf"><h2 class="overline">${p.numeral} · ${esc(p.part)}</h2>
      ${p.chapters.map((c) => `<a class="ilc-card lib-spine" href="#library/${esc(c.id)}"><span><span class="ilc-card__name">${esc(c.title)}</span><span class="ilc-card__line">${esc(c.deck)}</span></span></a>`).join("")}</section>`).join("")}</div>
    <footer class="lbr-foot"><button type="button" data-walk="-1" aria-label="To the left">${sign("next", 30)}</button><span class="lbr-dots" aria-hidden="true"></span><button type="button" data-walk="1" aria-label="To the right">${sign("next", 30)}</button>
      <p class="lib-hint">${SAY.room}</p></footer>
    <div class="lib-take" hidden></div></section>`;
  const box = v.querySelector(".lib-room"), host = v.querySelector(".lib-3d"), take = v.querySelector(".lib-take"), name = v.querySelector(".lbr-name b"), dots = v.querySelector(".lbr-dots"), hint = v.querySelector(".lib-hint");
  let lib = null, look = 0, stop = 0, near = false, gone = false;      // look: the way he faces, a bookcase, or -1 the fire, or past the last one the window; near: he has walked up to a shelf
  const flat = () => { host.remove(); box.classList.add("is-flat"); v.querySelector(".lib-flat").hidden = false; };
  const putBack = () => { take.hidden = true; take.innerHTML = ""; if (lib) lib.putBack(); };
  const show = () => { const n = near ? lib.stops() : lib.count, at = near ? stop : look; dots.innerHTML = n > 1 ? Array.from({ length: n }, (_, k) => `<i${k === at ? ' class="on"' : ""}></i>`).join("") : ""; box.classList.toggle("near", near); box.classList.toggle("along", near && n > 1); hint.textContent = near ? SAY.near : SAY.room; };
  const back = () => { near = false; name.textContent = book.title; lib.walk(look); show(); };
  const walk = (d) => { if (!lib) return;
    if (near) { if (!take.hidden) return; stop = Math.max(0, Math.min(lib.stops() - 1, stop + d)); lib.slide(stop); return show(); }
    if (!take.hidden) putBack(); look = Math.max(-1, Math.min(lib.count, look + d)); lib.walk(look); show(); };
  onLeave(() => { gone = true; if (lib) lib.dispose(); lib = null; });
  import("../library3d.js").then(async ({ create, ready }) => {
    const pics = await ready(); if (gone) return;
    try {
      lib = create(host, { parts, pics, leathers: LEATHERS, place, calm: calm(), safe: false,
        onSwipe: walk,
        onPlaque: (i) => { if (!take.hidden) putBack(); near = true; stop = 0; name.textContent = parts[i].part; lib.near(i); look = Math.max(0, Math.min(lib.count - 1, lib.at())); show(); },
        onEmpty: () => { if (!take.hidden) putBack(); else if (near) back(); },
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
      host.lib = lib; lib.mood(moodFor(false, new Date().getHours())); lib.walk(0); show(); box.classList.add("on");
    } catch (e) { lib = null; flat(); }                          // no WebGL here: the same shelves as a list
  }).catch(flat);
  box.onclick = (e) => { const b = e.target.closest("[data-walk]"); if (b) return walk(Number(b.dataset.walk)); if (near && e.target.closest(".lib-close")) { e.preventDefault(); if (!take.hidden) putBack(); back(); } };      // up close the ring goes back to the room first
}

function page(v, book, id) {
  const all = chapters(book), k = all.findIndex((c) => c.id === id);
  if (k < 0) { location.hash = "#library"; return; }
  const c = all[k], prev = all[k - 1], next = all[k + 1]; placeSet(c.id);
  v.innerHTML = `<article class="lib-page" aria-label="${esc(c.title)}">
    <header class="lib-top"><a class="ilc-btn" href="#library" aria-label="Back to the Library">‹</a><b class="lib-name">${esc(book.title)}</b></header>
    <div class="np"><p class="np-mast">${esc(book.title)}</p><p class="np-dateline">${NUMERALS[c.pi] || c.pi + 1} · ${esc(c.part)} · chapter ${c.n} of ${c.of}</p>
      <p class="np-kicker">${esc(c.kicker)}</p><h1 class="np-head">${esc(c.head)}</h1><p class="np-deck">${c.deck}</p>
      <div class="np-body">${c.body}</div></div>
    <nav class="lib-turn">${prev ? `<a class="ilc-btn" href="#library/${esc(prev.id)}">‹ ${esc(prev.title)}</a>` : "<span></span>"}${next ? `<a class="ilc-btn" href="#library/${esc(next.id)}">${esc(next.title)} ›</a>` : `<a class="ilc-btn" href="#library">The Library</a>`}</nav>
  </article>`;
}
