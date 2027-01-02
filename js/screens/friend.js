/* Friends (#friend; 1.37.0). The games that are going, whose move it is; the friends, who of them is here now, how they stand; his code and the place for theirs; and a single game by a link, for
   somebody who isn't on the list (friendonce.js). The book, the post and what is told on other pages: js/friends.js. The board: friendtable.js. */
import { FRIEND } from "../config.js";
import { settings, saveSettings } from "../store.js";
import { newCode, cleanCode } from "../friend.js";
import * as F from "../friends.js";
import { Chess } from "../../vendor/chess.js";
import { tinies } from "../tiny.js";
import { sure, choose } from "../sure.js";
import { esc, colorPicker, pickColor } from "./ui.js";
import { go, onLeave, toast } from "../app.js";
const { B } = F, DAY = 86400000;
const day = (at) => { const d = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / DAY); return d <= 0 ? "today" : d === 1 ? "yesterday" : d < 7 ? new Date(at).toLocaleDateString(undefined, { weekday: "long" }) : new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short" }); };
const hue = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7), initials = (s) => s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
const face = (f) => { const n = f.as || f.name || "?"; return `<span class="fr-face${F.isHere(f) ? " on" : ""}" style="--h:${hue(n)}" aria-hidden="true">${esc(initials(n))}</span>`; };

export async function render(v, arg = "") {
  if (arg.startsWith("join:")) return (await import("./friendonce.js")).joinScreen(v, cleanCode(arg.slice(5)));
  if (arg.startsWith("g:")) return (await import("./friendtable.js")).table(v, arg.slice(2));
  v.innerHTML = `<section class="pg"><h1 class="ilc-title">Friends</h1><p class="sub">Your friends, and your games with them on their own phone and yours.</p><div id="fr-page"></div></section>`;
  await F.ready(); const box = v.querySelector("#fr-page"); if (!box || !box.isConnected) return; draw(box);
  const news = (e) => { if (!box.isConnected) return; if (e.detail.kind === "state") { post(box); return faces(box); } const a = document.activeElement, id = a && box.contains(a) && a.tagName === "INPUT" ? a.id : ""; draw(box); const n = id && box.querySelector("#" + id); if (n) { n.value = a.value; n.focus({ preventScroll: true }); } };
  document.addEventListener("ilc-friends", news); onLeave(() => document.removeEventListener("ilc-friends", news));
  if (arg.startsWith("add:")) { history.replaceState(null, "", "#friend"); const c = B.cleanFriendCode(arg.slice(4)); if (c.length === B.BOOK.codeLength && await sure(`Add the friend with the code ${B.showCode(c)}?`, { more: "They are asked, and then you can challenge each other.", yes: "Add", no: "Not now" })) add(box, c, true); }
}
const game = ({ f, g }) => { const { chess } = B.play(Chess, g.m), san = chess.history().pop(), my = B.myTurn(g);
  return `<li class="fr-game${my ? " mine" : ""}"><a href="#friend/g:${esc(g.gid)}"><canvas data-fen="${esc(chess.fen())}" data-side="${g.me === "b" ? "black" : "white"}" width="192" height="192" aria-hidden="true"></canvas>
    <span class="fr-say"><b>${esc(F.nameOf(f))}</b><span class="fr-turn">${my ? "Your move" : "Their move"}</span><small>Move ${1 + (g.m.length >> 1)}${g.tc ? ` · ${B.timeWords(g.tc)}` : ""} · you play ${g.me === "w" ? "White" : "Black"}${san ? ` · ${g.m.length % 2 === (g.me === "w" ? 1 : 0) ? "you" : "they"} played ${esc(san)} ${day(g.at)}` : ""}</small></span><span class="ilc-btn${my ? " ilc-btn--primary" : ""}">${my ? "Play" : "Look"}</span></a></li>`; };
const offer = ({ f, g }) => `<li class="fr-row">${face(f)}<span class="fr-say"><b>${g.mine ? `You challenged ${esc(F.nameOf(f))}` : `${esc(F.nameOf(f))} challenges you`}</b><small>${B.timeWords(g.tc)} · you play ${g.me === "w" ? "White" : "Black"}${g.mine ? " · waiting for their answer" : ""}</small></span>
    <span class="fr-keys">${g.mine ? `<button class="ilc-btn" data-do="refuse" data-g="${esc(g.gid)}">Take back</button>` : `<button class="ilc-btn" data-do="refuse" data-g="${esc(g.gid)}">No</button><button class="ilc-btn ilc-btn--primary" data-do="accept" data-g="${esc(g.gid)}">Play</button>`}</span></li>`;
function friend({ key, f }) {
  const s = B.score(f), name = F.nameOf(f), last = Math.abs(f.here || 0), how = !f.pub ? "Their app hasn't got Friends yet" : f.they === "no" ? "Said no for now" : f.they !== "yes" ? "Asked. Waiting for their yes" : F.isHere(f) ? "Here now" : last ? `Seen ${day(last)}` : "Away";
  return `<li class="fr-row">${face(f)}<span class="fr-say"><b>${esc(name)}</b><small>${how}${s.won + s.lost + s.drawn ? ` · you ${s.won}, they ${s.lost}${s.drawn ? `, drawn ${s.drawn}` : ""}` : ""}</small></span>
    <span class="fr-keys">${f.pub && f.they === "yes" ? `<button class="ilc-btn ilc-btn--primary" data-do="challenge" data-k="${esc(key)}">Challenge</button>` : !f.pub && f.old ? `<button class="ilc-btn" data-do="invite" data-k="${esc(key)}">Invite</button>` : ""}<button class="ilc-btn fr-more" data-do="more" data-k="${esc(key)}" aria-label="More about ${esc(name)}">⋯</button></span></li>`;
}
function draw(box) {
  const all = F.friends(), games = all.flatMap(({ f }) => Object.values(f.games).map((g) => ({ f, g }))), by = (a, b) => (B.myTurn(b.g) - B.myTurn(a.g)) || b.g.at - a.g.at, on = games.filter(({ g }) => B.status(g) === "on").sort(by), offers = games.filter(({ g }) => B.status(g) === "offer").sort(by);
  const asks = all.filter(({ f }) => f.me === "" && f.they === "yes"), mine = all.filter((x) => !asks.includes(x)), me = F.state.book, open = (box.querySelector(".fr-once") || {}).open, typed = (box.querySelector("#fr-code") || {}).value || "";
  box.innerHTML = `${asks.length ? `<div class="ilc-plate col"><h2 class="overline">They'd like to be your friend</h2><ul class="fr-list">${asks.map(({ key, f }) => `<li class="fr-row">${face(f)}<span class="fr-say"><b>${esc(F.nameOf(f))}</b><small>Code ${B.showCode(f.code)}</small></span><span class="fr-keys"><button class="ilc-btn" data-do="no" data-k="${esc(key)}">No</button><button class="ilc-btn ilc-btn--primary" data-do="yes" data-k="${esc(key)}">Add</button></span></li>`).join("")}</ul></div>` : ""}
    ${on.length || offers.length ? `<div class="ilc-plate col"><h2 class="overline">Your games</h2><ul class="fr-list">${offers.map(offer).join("")}${on.map(game).join("")}</ul></div>` : ""}
    <div class="ilc-plate col"><h2 class="overline">Your friends</h2>${mine.length ? `<ul class="fr-list">${mine.map(friend).join("")}</ul>` : `<p class="sub">Nobody yet. Send your code, or type theirs.</p>`}</div>
    <div class="ilc-plate col"><h2 class="overline">Add a friend</h2><div class="fr-mine"><span><small>Your code</small><b class="fr-code">${B.showCode(me.code)}</b></span><span class="fr-keys"><button class="ilc-btn ilc-btn--primary" data-do="send">Send it</button><button class="ilc-btn" data-do="copy">Copy</button></span></div>
      <div class="field"><label for="fr-name">Your name, as they see it</label><input id="fr-name" maxlength="${B.BOOK.name}" value="${esc(settings.name)}" placeholder="e.g. Dad" autocomplete="off"></div>
      <div class="field"><label for="fr-code">Their code</label><div class="fr-add"><input id="fr-code" maxlength="14" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${esc(typed)}"><button class="ilc-btn ilc-btn--primary" data-do="add">Add</button></div></div><p class="sub" id="fr-why" role="status"></p></div>
    <details class="ilc-plate col fr-once"${open ? " open" : ""}><summary>A game by a link</summary><p class="sub">For somebody who isn't on your list. They play in their browser, nothing to install; both keep the app open while you play.</p>
      ${colorPicker("col", "r")}<button class="ilc-btn wide" data-do="link">Make the link</button>
      <div class="field"><label for="cd">Have a game code?</label><div class="fr-add"><input id="cd" maxlength="${FRIEND.codeLength}" autocapitalize="characters" autocomplete="off"><button class="ilc-btn" data-do="join">Join</button></div></div></details>
    <p class="sub fr-post" id="fr-post"></p>`;
  box.onclick = (e) => { const b = e.target.closest("[data-do]"); if (b) Promise.resolve(DO[b.dataset.do](box, b.dataset.k || b.dataset.g, b)).catch((x) => toast(x.message)); };
  box.querySelector("#fr-name").onchange = (e) => { settings.name = B.cleanName(e.target.value); e.target.value = settings.name; saveSettings(); F.myName(settings.name); };
  box.querySelector("#fr-code").onkeydown = (e) => { if (e.key === "Enter") DO.add(box); }; tinies(box); post(box);
}
function post(box) { const el = box.querySelector("#fr-post"), n = F.state.post.open(); if (el) el.textContent = n ? `Your letters go over ${n} of ${F.state.post.roads.length} free relays. Only your friend can read them.` : "Looking for a way out to the internet…"; }
function faces(box) { for (const { key, f } of F.friends()) { const b = box.querySelector(`[data-do="more"][data-k="${CSS.escape(key)}"]`), at = b && b.closest("li").querySelector(".fr-face"); if (at && at.classList.contains("on") !== F.isHere(f)) { draw(box); return; } } }
async function add(box, code) {
  const say = (t) => { const el = box.querySelector("#fr-why"); if (el) el.textContent = t; }, key = (off) => { const b = box.querySelector('[data-do="add"]'); if (b) b.disabled = off; }; key(true); say("Looking for them…");
  for (let i = 0; i < 20 && !F.state.post.open(); i++) await new Promise((ok) => setTimeout(ok, 250));      // (opened by a friend's link: the roads are still opening)
  const r = await F.add(code).catch((e) => ({ why: e.message })); key(false); if (r.why) { say(r.why + "."); return; }
  const i = box.querySelector("#fr-code"); if (i) i.value = ""; if (r.yes) { draw(box); await F.welcome(r.key); } else { draw(box); say("Asked. They are on your list as soon as they say yes."); }
}
const shareText = () => `Add me in Iron Ledger: my friend code is ${B.showCode(F.state.book.code)}. ${location.origin}${location.pathname}#${FRIEND.addHashKey}=${F.state.book.code}`;
const DO = {
  yes: (b, k) => F.welcome(k), no: (b, k) => F.befriend(k, false), accept: (b, g) => { if (F.accept(g)) go("#friend/g:" + g); }, refuse: (b, g) => F.refuse(g), add: (box) => add(box, box.querySelector("#fr-code").value),
  async challenge(b, k) { const f = F.state.book.friends[k], c = await choose(`Challenge ${F.nameOf(f)}`, "Challenge", [["time", "Time for each", B.TIMES.map(([v, , w]) => [v, w]), settings.friendTime || ""], ["colour", "You play", [["w", "White"], ["b", "Black"], ["r", "Either"]], settings.friendColour || "r"]]); if (!c) return;
    settings.friendTime = c.time; settings.friendColour = c.colour; saveSettings(); F.challenge(k, c.colour, c.time); toast(F.isHere(f) ? `${F.nameOf(f)} is asked` : `${F.nameOf(f)} sees it when they open their app`); },
  async invite(b, k) { const f = F.state.book.friends[k], c = await choose(`Invite ${F.nameOf(f)}`, "Invite", [["colour", "You play", [["w", "White"], ["b", "Black"], ["r", "Either"]], "r"]]); if (c) once((m, v) => m.hostScreen(v, newCode(), pickColor(c.colour), { id: f.old, name: F.nameOf(f) })); },
  async send(b) { if (navigator.share) { try { await navigator.share({ text: shareText() }); return; } catch (x) { if (x.name === "AbortError") return; } } return DO.copy(b, null, null, true); },
  async copy(b, k, key, whole) { try { await navigator.clipboard.writeText(whole ? shareText() : B.showCode(F.state.book.code)); toast(whole ? "Copied: paste it in a message to them" : "Your code is copied"); } catch { toast(`Your code: ${B.showCode(F.state.book.code)}`); } },
  async more(b, k) { const f = F.state.book.friends[k], name = F.nameOf(f), c = await choose(name, "Do it", [["what", f.code ? `Code ${B.showCode(f.code)}` : "What now?", [["name", "Call them something else"], ["off", "Take them off the list"]], "name"]]); if (!c) return;
    if (c.what === "name") { const li = [...b.querySelectorAll('[data-do="more"]')].find((x) => x.dataset.k === k).closest("li"), say = li.querySelector(".fr-say"); say.innerHTML = `<input class="fr-as" maxlength="${B.BOOK.name}" aria-label="What you call them" value="${esc(name)}">`; const i = say.firstChild; i.focus(); i.select(); const done = () => F.rename(k, i.value); i.onchange = done; i.onblur = () => { if (i.isConnected) done(); }; i.onkeydown = (e) => { if (e.key === "Enter") i.blur(); }; }
    else if (await sure(`Take ${name} off your list?`, { more: "Your games with them that aren't over go too. Finished ones stay in your games.", yes: "Take off", no: "Keep", bad: true })) { await F.befriend(k, false); if (!f.pub) F.drop(k); } },
  link: (box) => { const c = pickColor(box.querySelector("input[name=col]:checked").value); once((m, v) => m.hostScreen(v, newCode(), c)); },
  join: (box) => { const c = cleanCode(box.querySelector("#cd").value); if (c.length === FRIEND.codeLength) once((m, v) => m.joinScreen(v, c)); else toast(`A game code has ${FRIEND.codeLength} letters and numbers`); },
};
const once = async (f) => f(await import("./friendonce.js"), document.getElementById("view"));
