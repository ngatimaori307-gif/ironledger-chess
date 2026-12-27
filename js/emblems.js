"use strict";
/* 1.31.0 — one set of emblems, from Iron Ledger v9.49 and v9.51 (his son's app). Until now the seven pictures and the drawn medallions stood
   mixed: two reds, two golds, two rims, drawings of every size, and most screens had none. Now there is one medallion (rim, enamel and
   highlight: img/emblems/medallion.webp, laid down by css/app.css) and one drawing per sign on it, all raised in the same gold under the same
   lamp and brought to the same size. Every card, tab, title, heading and setting wears one. The board's own tools keep their plain signs.
   A drawing that can't be fetched is taken away: the medallion stands alone. */
const EMB_DIR = "img/emblems/", EMB_PX = 160;
/* The drawings kept, img/emblems/<name>.webp (tools/arena_check.mjs holds this list equal to the folder, and every name used here to the list). */
const EMB_PICS = new Set(["alert", "bell", "bishop", "board", "book", "brain", "clock", "crown", "cube", "database", "eye", "film", "flame", "gear", "glasses", "hand",
  "handshake", "heart", "home", "hourglass", "key", "king", "knight", "ladder", "laurel", "layers", "link", "lock", "map", "mask", "medal", "mic",
  "mirror", "palette", "pawn", "people", "phone", "playpause", "puzzle", "queen", "robot", "rook", "scales", "scroll", "search", "shield", "sliders", "spark",
  "speaker", "speech", "star", "swords", "target", "tree", "trophy", "user", "wand", "wrench", "zap"]);
/* A title's emblem, by its screen (and the part of it after the slash). Home's title has the app's own picture beside it. */
const EMB_SCREEN = { play: "swords", legends: "laurel", campaign: "scroll", ladder: "ladder", hardcore: "shield", duel: "robot", friend: "handshake", me: "user", profile: "medal", replay: "film", vault: "trophy", library: "book", train: "target",
  "train/mistakes": "alert", "train/openings": "tree", "train/puzzles": "puzzle", "train/endgames": "king", "train/analyse": "search", "train/blind": "eye" };
/* A heading takes one by what it is about: the first rule that fits (tools/arena_check.mjs runs every fixed heading of the site through them). */
const EMB_WORDS = [[/^look$/i, "palette"], [/^board$/i, "board"], [/^pieces$/i, "knight"], [/^settings$/i, "sliders"], [/^about$/i, "scroll"], [/your games|kept/i, "database"], [/you play|rematch/i, "swords"], [/last game/i, "swords"], [/notebook/i, "book"],
  [/invite/i, "link"], [/code/i, "key"], [/friends?/i, "people"], [/playstyle/i, "mask"], [/record/i, "medal"], [/eyes|glasses/i, "glasses"], [/costs|what really/i, "alert"], [/unique/i, "star"], [/good at/i, "laurel"], [/opening/i, "tree"],
  [/milestones/i, "medal"], [/your pieces/i, "knight"], [/moments|between rungs/i, "film"], [/hoped/i, "brain"], [/white|black/i, "swords"]];
const EMB_SIGN = { "🧠": "brain", "⚙": "gear", "🛡": "shield", "🎤": "mic", "⏳": "hourglass" };          // the signs still written at the start of a tab or a button
/* Me's settings: each row its emblem, by the control's id (js/screens/me.js). */
const EMB_SETTING = { snd: "speaker", sth: "bell", pv: "knight", hb: "heart", vib: "phone", tick: "hand", ui: "bell", amb: "flame", amv: "speaker", bview: "cube", room: "home", rlife: "spark", edge: "layers", bq: "speech", fp: "swords", fme: "user", aq: "queen",
  talk: "speech", awake: "eye", mot: "playpause", cfx: "wand", comm: "mic", clk: "clock", "bl-opp": "robot", "bl-say": "speaker", "pf-name": "user", nm: "user", cd: "key", duelWhites: "robot", duelBlacks: "robot" };
const EMB_LEAD = /^\s*((?:\p{Extended_Pictographic}|[⌀-⏿☀-➿])️?)\s*/u;

/* One emblem as HTML (the pages' templates) … */
function emblem(name) { return EMB_PICS.has(name) ? `<span class="emb" aria-hidden="true" data-pic="${name}"><img class="emb-img" src="${EMB_DIR}${name}.webp" width="${EMB_PX}" height="${EMB_PX}" alt="" decoding="async"></span>` : ""; }
/* … and as an element */
function embMake(name) { const t = document.createElement("template"); t.innerHTML = emblem(name); return t.content.firstChild; }
function embWord(text) { const t = text.replace(/\s+/g, " ").trim(), r = t && EMB_WORDS.find(([re]) => re.test(t)); return r ? r[1] : ""; }
/* 1.32.0: a page's head (Iron Ledger v9.55, css/rooms.css): the ground of the room it was opened from, and the picture it was opened with (img/rooms) */
const HEAD_OF = { campaign: ["play", "shield-map"], ladder: ["play", "shield-ladder"], hardcore: ["play", "shield-shield"], duel: ["play", "robot"], friend: ["play", "shield-handshake"], me: ["me", "cup"], profile: ["me", "cup"], vault: ["me", "chest"],
  "train/mistakes": ["train", "anvil"], "train/openings": ["train", "ledger"], "train/puzzles": ["train", "cards"], "train/endgames": ["train", "endgame"], "train/analyse": ["train", "telescope"], "train/blind": ["train", "helm"] };
function headOf(title, screen, part) {
  const is = HEAD_OF[`${screen}/${part}`] || HEAD_OF[screen] || HEAD_OF[document.documentElement.dataset.screen]; if (!is || !title.parentElement.classList.contains("pg")) return;
  const [ground, name] = is, shield = name.startsWith("shield"), box = document.createElement("span"); box.className = "mast-thing"; box.setAttribute("aria-hidden", "true");
  box.innerHTML = `<img${shield ? ' class="is-shield"' : ""} src="img/rooms/${name}.webp" width="${shield ? 240 : 300}" height="${shield ? 281 : 300}" alt="" decoding="async">`; title.classList.add("mast"); title.dataset.mast = ground; title.append(box);
}
function embApply() {
  const [screen, part = ""] = location.hash.slice(1).split("/"), title = document.querySelector("main h1.ilc-title:not(.title-xl):not([data-emb])");
  if (title) headOf(title, screen, part.split(":")[0]);
  if (title) { const name = EMB_SCREEN[`${screen}/${part.split(":")[0]}`] || EMB_SCREEN[screen] || EMB_SCREEN[document.documentElement.dataset.screen] || ""; title.dataset.emb = name || "-"; if (name) title.prepend(embMake(name)); }
  for (const h of document.querySelectorAll("main :is(h2.overline, h3.ps-h, h3.ill-h):not([data-emb])")) { const name = embWord(h.textContent); h.dataset.emb = name || "-"; if (name) h.prepend(embMake(name)); }
  for (const el of document.querySelectorAll("main :is(.seg-opt > span, .ilc-btn):not([data-emb])")) {
    el.dataset.emb = "-"; const t = el.firstChild; if (!t || t.nodeType !== 3) continue; const m = EMB_LEAD.exec(t.textContent), name = m && EMB_SIGN[m[1].replace(/️/g, "")]; if (!name) continue;
    t.textContent = t.textContent.slice(m[0].length); el.prepend(embMake(name)); el.dataset.emb = name;
  }
  for (const el of document.querySelectorAll("main :is(.switch, .field):not([data-emb])")) {
    const c = el.querySelector("input, select"), name = (c && EMB_SETTING[c.id]) || ""; el.dataset.emb = name || "-"; if (name) (el.classList.contains("switch") ? el : el.querySelector("label") || el).prepend(embMake(name));
  }
}
if (typeof document !== "undefined") {                         // (tools/arena_check.mjs reads this file without a page)
  let queued = false;
  const soon = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; embApply(); }); };
  document.addEventListener("error", (e) => { const t = e.target; if (t && t.classList && t.classList.contains("emb-img")) t.remove(); }, true);
  document.addEventListener("DOMContentLoaded", () => { embApply(); new MutationObserver(soon).observe(document.body, { childList: true, subtree: true }); });
}
