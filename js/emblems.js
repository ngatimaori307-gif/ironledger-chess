"use strict";
/* 1.19.0 — Iron Ledger's medallions (v8.65, by the developer of Iron Ledger): the sign on a card, a ladder's tab or a title becomes an
   enamel medallion — a dark domed field tinted by the look's gold, a gold rim, the drawing engraved in pale gold, a highlight — in place of
   the phone's emoji. The drawings are Iron Ledger's own (icons.js / emblems.js), only the ones this site uses. Chess pieces on the board
   and the arrows are left alone. */
const EMB_SPOTS = ".ilc-card__icon, .seg-opt > span, h1, h2";
const EMB_VIEW = 32;                                          // the medallion's grid
const EMB_R = 14.6, EMB_INNER_R = 12.4;                       // the dome and the inner bevel ring
const EMB_RIM_W = 1.7, EMB_BEVEL_W = 0.7;                     // gold rim, bevel line
const EMB_GLYPH_SCALE = 0.8, EMB_GLYPH_STROKE = 2.1;          // the 24-grid drawing, scaled into the dome; its stroke before scaling
const EMB_CUT = 0.9;                                          // the dark cut under the drawing, 24-grid px down
const EMB_PATHS = {                                           // Iron Ledger's drawings, 24 grid
  swords: "M4.5 4.5h3l9 9M4.5 4.5v3l9 9M12.5 18.5l6-6M15.5 15.5l4 4M19.5 4.5h-3l-4.5 4.5M19.5 4.5v3L15 12M11.5 12.5l-6 6M8.5 15.5l-4 4",
  shield: "M12 3.2 19 6v5.4c0 4.4-3 7.8-7 9.4-4-1.6-7-5-7-9.4V6zM9 12l2.2 2.2L15.2 10",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M6 18l1.6-1.6M16.4 7.6 18 6",
  ladder: "M7.5 3v18M16.5 3v18M7.5 7h9M7.5 11.5h9M7.5 16h9",
  knight: "M6.5 20.5h11M8 20.5V18c0-2.5 1.3-4.1 3.3-5.6l-2.9-.5-1.9 1.5c-1-.4-1.5-1.3-1.3-2.3.4-2.8 2.6-5.6 6.3-7l.7-1.6 1.6 1.5c3.2.6 5 3.4 5 7.2v8.3M13.7 8.4h.01",
  brain: "M12 5.5c-1-1.6-3.6-1.9-4.9-.3-1.7-.2-3.2 1.4-2.8 3.1-1.6.9-1.8 3.3-.3 4.4-.6 1.8.7 3.6 2.6 3.6.6 1.7 2.8 2.4 4.2 1.3M12 5.5c1-1.6 3.6-1.9 4.9-.3 1.7-.2 3.2 1.4 2.8 3.1 1.6.9 1.8 3.3.3 4.4.6 1.8-.7 3.6-2.6 3.6-.6 1.7-2.8 2.4-4.2 1.3M12 5.5v12.1M8.5 9.5c1.2 0 2 .8 2 2M15.5 9.5c-1.2 0-2 .8-2 2",
};
const EMB_OF = { "⚔": "swords", "🛡": "shield", "⚙": "gear", "🧠": "brain", "♜": "ladder", "♞": "knight", "📖": "book" };   // 1.24.0: the Library's book
/* 1.21.0 — the medallions as his son's pictures (Iron Ledger v8.68: cut out of their black and brought to one palette by Iron Ledger's
   tools/emblem_cutout.py), img/emblems/<name>.png, 96 px. A sign with a picture shows it (all six now); any picture that
   fails to load falls back to the drawn medallion above. */
const EMB_PIC_DIR = "img/emblems/", EMB_PIC_PX = 96;
const EMB_PICS = new Set(["book", "brain", "gear", "knight", "ladder", "shield", "swords"]);
function embPic(span, name) {                                  // the picture, or the drawn medallion if it can't be loaded
  const img = document.createElement("img"); img.className = "emb-img"; img.alt = ""; img.decoding = "async";
  img.width = img.height = EMB_PIC_PX; img.src = EMB_PIC_DIR + name + ".png";
  img.addEventListener("error", () => { const svg = embSvg(name); if (svg) span.innerHTML = svg; else span.replaceWith(document.createTextNode(span.dataset.sign + " ")); }, { once: true });
  span.replaceChildren(img); span.dataset.pic = name;
}
const EMB_LEAD = /^\s*((?:\p{Extended_Pictographic}|[⌀-⏿☀-➿])(?:️|‍(?:\p{Extended_Pictographic}|[☀-➿])️?)*)\s*/u;
let embCount = 0;
function embPath(name) { return EMB_PATHS[name] || ""; }
function embName(sign) {
  const bare = sign.replace(/️/g, "");
  return EMB_OF[sign] || EMB_OF[bare] || "";
}
function embSvg(name) {
  const d = embPath(name); if (!d) return "";
  const id = "emb" + (++embCount), c = EMB_VIEW / 2, off = c - 12 * EMB_GLYPH_SCALE;
  const glyph = (cls, dy) => `<path class="${cls}" d="${d}" transform="translate(${off} ${off + dy}) scale(${EMB_GLYPH_SCALE})" fill="none" stroke-width="${EMB_GLYPH_STROKE}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<svg class="emb-svg" viewBox="0 0 ${EMB_VIEW} ${EMB_VIEW}" aria-hidden="true" focusable="false">`
    + `<defs><radialGradient id="${id}f" cx="38%" cy="30%" r="78%"><stop offset="0" class="emb-f0"/><stop offset=".55" class="emb-f1"/><stop offset="1" class="emb-f2"/></radialGradient>`
    + `<linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="emb-r0"/><stop offset=".5" class="emb-r1"/><stop offset="1" class="emb-r2"/></linearGradient></defs>`
    + `<circle cx="${c}" cy="${c}" r="${EMB_R}" fill="url(#${id}f)" stroke="url(#${id}r)" stroke-width="${EMB_RIM_W}"/>`
    + `<circle class="emb-bevel" cx="${c}" cy="${c}" r="${EMB_INNER_R}" fill="none" stroke-width="${EMB_BEVEL_W}"/>`
    + glyph("emb-cut", EMB_CUT * EMB_GLYPH_SCALE) + glyph("emb-line", 0)
    + `<ellipse class="emb-shine" cx="${c - 3.2}" cy="${c - 6.4}" rx="7.2" ry="3.6"/></svg>`;
}
function embApply(root) {                                     // the leading sign of each spot, once
  for (const el of (root || document).querySelectorAll(`:is(${EMB_SPOTS}):not([data-emb])`)) {
    el.dataset.emb = "-";
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let t = tw.nextNode();
    while (t && !t.textContent.trim()) t = tw.nextNode();
    if (!t || t.parentElement.closest(".emb, svg")) continue;
    const m = EMB_LEAD.exec(t.textContent); if (!m) continue;
    const name = embName(m[1]); if (!name || !(EMB_PICS.has(name) || embPath(name))) continue;
    const span = document.createElement("span"); span.className = "emb"; span.setAttribute("aria-hidden", "true");
    span.dataset.sign = m[1];
    if (EMB_PICS.has(name)) embPic(span, name); else span.innerHTML = embSvg(name);
    t.textContent = t.textContent.slice(m[0].length); t.parentNode.insertBefore(span, t); el.dataset.emb = name;
  }
}
let embQueued = false;
function embSoon() { if (embQueued) return; embQueued = true; requestAnimationFrame(() => { embQueued = false; embApply(document); }); }
document.addEventListener("DOMContentLoaded", () => { embApply(document); new MutationObserver(embSoon).observe(document.body, { childList: true, subtree: true }); });
