/* 1.32.0 — Play and Train as places of their own (from Iron Ledger v9.55, his son's app; the pictures, img/rooms, are its own). Play is a stone wall
   between two torches with a shield for each way to play; Train is a workbench with a thing for each way to practise. A finger on one says at the top
   what it is for; lifted, it opens. Under each stands what is there now. A swipe goes from one to the other. Only transforms and opacity move, and
   nothing at all with Moving pieces off. */
import { esc } from "./screens/ui.js";
import { go, onLeave } from "./app.js";
const DIR = "img/rooms/", BIG = [420, 366], SHIELD = [240, 281], THING = [300, 300];
const BURN = { frames: 14, ms: 84 };                          // the flames' pictures, and how long each stands
const SWIPE = { far: 64, slope: 1.8 };                        // px across, and how much more across than down, that is a swipe
const still = () => document.documentElement.dataset.motion === "calm" || matchMedia("(prefers-reduced-motion: reduce)").matches;
const pic = (name, [w, h]) => `<img src="${DIR}${name}.webp" width="${w}" height="${h}" alt="" decoding="async" draggable="false">`;
const fire = `<span class="fire" aria-hidden="true"><i></i></span>`;

/* items: [{ href, pic (img/rooms; none: its emblem on a plain shield), emb, name, line (what it is for), now (what stands there), live }] */
export function mountRoom(v, { kind, title, sub, items, beside }) {
  const thing = (t, i) => { const size = t.pic === "shield-big-swords" ? BIG : kind === "play" ? SHIELD : THING;
    return `<a class="thing${i ? "" : " first"}${t.live ? " live" : ""}" href="${t.href}" data-say="${esc(t.line)}" aria-label="${esc(`${t.name}: ${t.line}`)}" style="--i:${i}"><span class="thing-pic">${pic(t.pic || "shield-blank", size)}${t.pic ? "" : emblem(t.emb)}${t.pic === "anvil" ? '<i class="spark"></i><i class="spark"></i><i class="spark"></i>' : ""}</span><b class="thing-name ${kind === "play" ? "plate" : "tag"}">${esc(t.name)}</b><span class="thing-now">${esc(t.now || "")}</span></a>`; };
  v.innerHTML = `<section class="room${still() ? "" : " fresh"}" data-room="${kind}"><header class="room-head">${kind === "play" ? `<span class="torch l" aria-hidden="true">${fire}</span><span class="torch r" aria-hidden="true">${fire}</span>` : ""}<h1>${esc(title)}</h1><p class="room-say" aria-live="polite">${esc(sub)}</p></header>
    <nav class="things" aria-label="${esc(title)}">${items.map(thing).join("")}</nav></section>`;
  const room = v.firstElementChild, say = room.querySelector(".room-say"); let held = null, from = null;
  const let_ = () => { if (held) held.classList.remove("held"); held = null; }, hold = (a) => { let_(); if (!a) return; held = a; a.classList.add("held"); say.textContent = a.dataset.say; };
  room.addEventListener("pointerdown", (e) => { from = [e.clientX, e.clientY]; hold(e.target.closest(".thing")); });
  room.addEventListener("pointercancel", () => { from = null; let_(); });
  room.addEventListener("pointerup", (e) => { const start = from; from = null; let_(); if (!start || e.pointerType === "mouse" || !beside) return; const dx = e.clientX - start[0], dy = e.clientY - start[1];
    if (Math.abs(dx) > SWIPE.far && Math.abs(dx) > SWIPE.slope * Math.abs(dy)) { room.dataset.swiped = "1"; setTimeout(() => delete room.dataset.swiped, 400); go(beside); } });
  room.addEventListener("click", (e) => { if (room.dataset.swiped && e.target.closest(".thing")) e.preventDefault(); });
  room.addEventListener("focusin", (e) => { const a = e.target.closest(".thing"); if (a) say.textContent = a.dataset.say; });
  room.addEventListener("contextmenu", (e) => { if (e.target.closest(".thing")) e.preventDefault(); });      // a finger held long reads what it is, not the phone's menu
  const flames = [...room.querySelectorAll(".fire > i")]; if (!flames.length || still()) return;
  let n = 0; const t = setInterval(() => { if (!room.isConnected) { clearInterval(t); return; } if (document.hidden) return; n = (n + 1) % BURN.frames; flames.forEach((f, i) => { f.style.transform = `translateX(${-100 * ((n + 5 * i) % BURN.frames) / BURN.frames}%)`; }); }, BURN.ms);
  onLeave(() => clearInterval(t));
}
