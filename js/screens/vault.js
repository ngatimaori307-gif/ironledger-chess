/* 1.31.0 — the Vault (#vault), from Iron Ledger v9.24 (his son's app): js/vault.js finds them in his own games. A milestone reached is a medal with how many of his
   games have it; one not reached yet is shown too, unlit, so he knows what there is to find. Up to three can be pinned: they stand on his Profile. His sixteen pieces, in the
   set he plays with: what each has taken; the scratches are how often it was lost. */
import { build } from "../vault.js";
import { games, settings, saveSettings } from "../store.js";
import { loadReport } from "../review.js";
import { pieceSrc } from "../looks.js";
import { onLeave, toast } from "../app.js";
import { esc } from "./ui.js";
const PINS = 3, SCARS = 5, CODE = { pawn: "P", knight: "N", bishop: "B", rook: "R", queen: "Q", king: "K" };
const AT = [[14, 20, 46, 78], [60, 12, 88, 60], [30, 8, 74, 90], [8, 58, 40, 92], [66, 40, 94, 94]];   // where the scratches lie, on a square of 100
const day = (t) => new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }), num = (x) => x.toLocaleString();
const see = (x, word = "See it") => `<a class="ilc-btn" href="#replay/${x.at}:${x.ply || ""}:vault">${word}</a>`;
export const medal = (m, open) => `<button type="button" class="vt-medal${m.times ? "" : " wait"}" data-medal="${m.id}" aria-expanded="${!!open}">${emblem(m.emblem)}${m.times > 1 ? `<b>${m.times}</b>` : ""}<span>${esc(m.name)}</span></button>`;
const scars = (lost, played) => { const n = played ? Math.min(SCARS, Math.ceil(SCARS * lost / played)) : 0; return n ? `<svg class="vt-scars" viewBox="0 0 100 100" aria-hidden="true">${AT.slice(0, n).map(([a, b, c, d]) => `<path d="M${a} ${b}L${(a + c) / 2 + 4} ${(b + d) / 2 - 3}L${c} ${d}"/>`).join("")}</svg>` : ""; };

export async function render(v) {
  const all = games().filter((g) => g.mine); let gone = false; onLeave(() => { gone = true; });
  v.innerHTML = `<section class="pg"><h1 class="ilc-title">The Vault</h1><p class="sub" id="vt-read" role="status">Reading your games…</p></section>`;
  const d = await build(all, loadReport, (n, of) => { const p = v.querySelector("#vt-read"); if (p && !gone) p.textContent = `Reading your games: ${n} of ${of}`; }); if (gone) return;
  if (!d.games) { v.innerHTML = `<section class="pg"><h1 class="ilc-title">The Vault</h1><p class="sub">Your finished games fill it. There are none on this phone yet.</p><a class="ilc-btn ilc-btn--primary" href="#computer">Play the Computer</a></section>`; return; }
  const got = d.milestones.filter((m) => m.times);
  v.innerHTML = `<section class="pg vt"><h1 class="ilc-title">The Vault</h1><p class="sub">Rare things that happened in your own games, and what your pieces have been through.</p><div class="vt-medals pinned" id="vt-pins"></div>
    <h2 class="overline">Milestones</h2><p class="sub">${got.length} of ${d.milestones.length} found in ${num(d.games)} game${d.games === 1 ? "" : "s"}. Tap one to see what it is.${d.reviewed < d.games ? ` Three need a game's review: ${num(d.reviewed)} ${d.reviewed === 1 ? "has" : "have"} one.` : ""}</p><div class="vt-medals" id="vt-med"></div>
    <h2 class="overline">Your pieces</h2><p class="sub">Followed from their first squares through ${num(d.played)} game${d.played === 1 ? "" : "s"}, as White and as Black. The scratches are how often you lost them.</p>
    <div class="vt-army">${d.pieces.map((p) => `<button type="button" data-piece="${p.id}" aria-expanded="false"><span class="vt-pic"><img src="${pieceSrc("w" + CODE[p.emblem])}" alt="">${scars(p.lost, d.played)}</span><b>${esc(p.name)}</b><small>${num(p.took)} taken</small></button>`).join("")}</div><div id="vt-piece" role="status"></div></section>`;
  let open = ""; const q = (s) => v.querySelector(s), pins = () => (settings.vaultPins || []).filter((id) => got.some((m) => m.id === id));
  const about = (m) => `<div class="ilc-plate vt-about" role="status"><div><p>${esc(m.what)}.</p>${m.times ? `<p>${m.times === 1 ? "Once" : `In ${num(m.times)} games`}. First: ${esc(`${day(m.first.at)}, against ${m.first.opp}`)}.</p><div class="row">${see(m.first)}${m.last ? see(m.last, "See the latest") : ""}<button type="button" class="ilc-btn" data-pin="${m.id}">${pins().includes(m.id) ? "Unpin" : "Pin it"}</button></div>` : "<p>Not yet.</p>"}</div></div>`;
  const draw = () => { q("#vt-pins").innerHTML = pins().map((id) => medal(got.find((m) => m.id === id))).join(""); q("#vt-med").innerHTML = [...got, ...d.milestones.filter((m) => !m.times)].map((m) => medal(m, m.id === open) + (m.id === open ? about(m) : "")).join(""); };
  draw();
  q(".vt").onclick = (e) => {
    const b = e.target.closest("[data-medal]"), pin = e.target.closest("[data-pin]"), a = e.target.closest("[data-piece]");
    if (b) { const from = b.closest("#vt-pins"); open = open === b.dataset.medal && !from ? "" : b.dataset.medal; draw(); if (from) q(".vt-about").scrollIntoView({ block: "center" }); }
    else if (pin) { const id = pin.dataset.pin, was = pins(); if (!was.includes(id) && was.length >= PINS) { toast(`${PINS} can be pinned: unpin one first`); return; } settings.vaultPins = was.includes(id) ? was.filter((x) => x !== id) : [...was, id]; saveSettings(); draw(); }
    else if (a) {
      const on = a.getAttribute("aria-expanded") === "true"; for (const x of q(".vt-army").children) x.setAttribute("aria-expanded", "false"); if (on) { q("#vt-piece").innerHTML = ""; return; }
      a.setAttribute("aria-expanded", "true"); const p = d.pieces.find((x) => x.id === a.dataset.piece);
      q("#vt-piece").innerHTML = `<div class="ilc-plate vt-about"><div><p><b>${esc(p.name)}</b> has taken ${num(p.took)} ${p.took === 1 ? "piece" : "pieces"}, worth ${num(p.worth)}, and gone ${num(p.gone)} squares.${p.id === "e" ? "" : ` You lost it in ${num(p.lost)} of ${num(d.played)} game${d.played === 1 ? "" : "s"}.`}${p.mates ? ` It gave mate ${p.mates === 1 ? "once" : `${num(p.mates)} times`}.` : ""}</p>${p.best ? `<p>Its best game: ${p.best.took} taken against ${esc(p.best.opp)}.</p><div class="row">${see(p.best)}</div>` : ""}</div></div>`; q("#vt-piece").scrollIntoView({ block: "nearest" });
    }
  };
}
/* The pinned ones on his Profile (js/screens/profile.js) */
export async function pinned(box) {
  const want = settings.vaultPins || []; if (!box || !want.length) return; const d = await build(games().filter((g) => g.mine), loadReport); if (!box.isConnected) return;
  const ms = want.map((id) => d.milestones.find((m) => m.id === id && m.times)).filter(Boolean); box.innerHTML = ms.map((m) => medal(m)).join(""); box.onclick = (e) => { if (e.target.closest("[data-medal]")) location.hash = "#vault"; };
}
