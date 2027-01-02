/* Iron Ledger Chess — the player build. Screens by the page's #name; the bottom bar: Home · Play · Train · Friends · Me. */
import { APP, FRIEND, THEMES } from "./config.js";
import * as log from "./log.js";
import { settings } from "./store.js";
import { applyBoard } from "./looks.js";
import "./install.js";                                         // 1.34.0: listens from the start for the browser's own question
import "./quotes.js";                                          // 1.20.0: quotes beside the board (Iron Ledger v8.46, v8.67)
import "./sound.js";                                           // v1.8: taps around the app and the fireside listen from the start

log.install();

const SCREENS = { home: "home", play: "play", computer: "computer", legends: "legends", campaign: "campaign", ladder: "ladder", hardcore: "hardcore", duel: "duel", friend: "friend", game: "game", me: "me", profile: "profile", replay: "replay", train: "train", library: "library", vault: "vault" };   // 1.24.0: the Library; 1.31.0: the Vault
const TAB_OF = { home: "home", play: "play", computer: "play", legends: "play", campaign: "play", ladder: "play", hardcore: "play", duel: "play", game: "play", friend: "friend", me: "me", profile: "me", replay: "me", train: "train", library: "home", vault: "me" };
const BOARD_SCREENS = ["game", "replay", "library"];   // 1.24.0: the Library takes the screen (no tab bar)
let token = 0, leave = null;

export const view = () => document.getElementById("view");
export function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
export function applyTheme() {
  const t = THEMES.some((x) => x.id === settings.theme) ? settings.theme : THEMES[0].id;
  document.documentElement.dataset.theme = t;
  document.documentElement.dataset.motion = settings.motion === "calm" ? "calm" : "full";   // 1.31.0: what moves by its styles alone holds still too (css/arena.css)
}
export function toast(text) {
  const el = document.getElementById("toast"); el.textContent = text; el.classList.add("on");
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2600);
}
export function onLeave(fn) { leave = fn; }

let updated = false;                                          // 1.28.0: a new version took over while a board was open — shown at the next screen
async function route() {
  if (updated) { location.reload(); return; }
  const raw = location.hash.slice(1);
  const join = new RegExp(`^${FRIEND.joinHashKey}=([A-Za-z0-9]+)$`).exec(raw);
  const add = new RegExp(`^${FRIEND.addHashKey}=([A-Za-z0-9-]+)$`).exec(raw);      // 1.37.0: a friend's own link
  const [name, arg] = join ? ["friend", "join:" + join[1]] : add ? ["friend", "add:" + add[1]] : raw.split("/");
  const screen = SCREENS[name] || "home";
  if (leave) { try { leave(); } catch (e) { log.record("error", e.message, { stack: e.stack }); } leave = null; }
  document.documentElement.dataset.screen = screen;
  document.documentElement.toggleAttribute("data-board", BOARD_SCREENS.includes(screen));
  document.querySelectorAll(".ilc-tab").forEach((a) => { if (a.dataset.tab === TAB_OF[screen]) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  const mine = ++token;
  try {
    const mod = await import(`./screens/${screen}.js`);
    if (mine !== token) return;
    window.scrollTo(0, 0);
    await mod.render(view(), arg);
  } catch (e) {
    log.record("error", `screen ${screen}: ${e.message}`, { stack: e.stack });
    view().innerHTML = `<section class="pg"><h1 class="ilc-title">Something went wrong</h1><p>This screen couldn't open. It has been noted for the developer.</p><a class="ilc-btn" href="#home">Back to Home</a></section>`;
  }
}

applyTheme(); applyBoard();
document.title = APP.name;
addEventListener("hashchange", route);
route();
import("./friends.js").then((f) => f.begin()).catch((e) => log.record("info", `friends: ${e.message}`));   // 1.37.0: what friends have done while the app was shut
import("./presence.js").then((p) => p.start()).catch((e) => log.record("info", `invites not listened for: ${e.message}`));   // friends' invites pop up
import("./sendgames.js").then((s) => s.startSending()).catch((e) => log.record("info", `games not sent: ${e.message}`));   // 1.17.0: every game to his son's Iron Ledger
/* 1.28.0: a new version is used on the first opening after it is published, not the second. A phone's home-screen app often comes back
   from the background without loading the page, so it looks for a new version then too; when the new copy takes over, the page reloads at
   once — or, on a board (a game, a replay, the Library), at the next screen, so nothing he is in the middle of is lost. */
if ("serviceWorker" in navigator) {
  const hadOne = !!navigator.serviceWorker.controller;          // the first visit ever has no older copy to replace
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadOne || updated) return;
    log.record("info", "a new version took over");
    if (BOARD_SCREENS.includes(document.documentElement.dataset.screen)) updated = true; else location.reload();
  });
  navigator.serviceWorker.register("sw.js").then((reg) => {
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); });
  }).catch((e) => log.record("info", `offline copy not set up: ${e.message}`));
}
