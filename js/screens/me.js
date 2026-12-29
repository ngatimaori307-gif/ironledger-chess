/* Me: the way to his Profile (rating, record, games), the look, sound, problem reports and what the app is built from. */
import { mountInstall } from "../install.js";
import { APP, THEMES, CAPTURE_FX, PACES } from "../config.js";
import { CHOICES as COMMENTATOR, sample } from "../commentator.js";
import { settings, saveSettings, games, ladder } from "../store.js";
import { applyTheme, toast } from "../app.js";
import { BOARDS, PIECE_SETS, pieceSrc, boardThumb, applyBoard, pieceSet } from "../looks.js";
import { card, esc } from "./ui.js";
import { OPPONENTS } from "../config.js";
import { profile } from "../rating.js";
import { saveCopy, readCopy, bringBack, MAX_BYTES } from "../backup.js";
const RELOAD_MS = 1800;                                  // long enough to read what came back
import { SCENE_NAMES, SCENE_VOLUMES, fireside } from "../sound.js";
import { THEMES as MATERIALS, taste } from "../soundthemes.js";      // 1.31.0: the board's sound by its material
const FIGHTER_PICKS = [["auto", "Picked for you"], ["brawler", "Old master"], ["ronin", "Headband"], ["shadow", "Hooded assassin"], ["mirror", "Teal ninja"], ["android", "Robot"]];   // 1.35.0: Iron Ledger's names

/* 1.30.0: a copy of his games saved to a file, and brought back (js/backup.js). What a file holds is said before anything is changed. */
function wireCopy(v) {
  const say = (t) => { v.querySelector("#cp-say").textContent = t; }, file = v.querySelector("#cp-file"), open = v.querySelector("#cp-open"); let ready = null;
  v.querySelector("#cp-save").onclick = async () => { try { const r = await saveCopy(); say(r === "stopped" ? "Not saved." : r === "shared" ? "Copy handed over." : "Copy saved to your downloads."); } catch (e) { say("The copy couldn't be made: " + e.message); } };
  open.onclick = () => {
    if (!ready) { file.click(); return; }
    try { const r = bringBack(ready); say(`${r.added} game${r.added === 1 ? "" : "s"} brought back. You have ${r.games} now.`); setTimeout(() => location.reload(), RELOAD_MS); } catch (e) { say(e.message); }
    ready = null; open.textContent = "Bring a copy back";
  };
  file.onchange = async () => {
    const f = file.files[0]; file.value = ""; ready = null; open.textContent = "Bring a copy back"; if (!f) return;
    try { if (f.size > MAX_BYTES) throw new Error("That file is too large to be a copy of your games.");
      ready = readCopy(await f.text()); const n = ready.games.length; open.textContent = "Yes, bring it back";
      say(`This copy has ${n} game${n === 1 ? "" : "s"}, saved ${new Date(ready.copy.saved).toLocaleDateString()}. Its games join the ones here; its settings replace yours. Tap again to bring it back.`);
    } catch (e) { say(e.message); }
  };
}
export function render(v) {
  const g = games(), w = g.filter((x) => x.mine === "win").length, d = g.filter((x) => x.mine === "draw").length, l = g.filter((x) => x.mine === "loss").length;
  const rung = ladder().beaten.length, p = profile(g);
  v.innerHTML = `<section class="pg"><h1 class="ilc-title">Me</h1>
    <a class="me-profile" href="#profile"><div class="ilc-plate"><div><div class="ilc-plate__over">${esc(settings.name || "Your profile")} ›</div><div class="ilc-plate__rank">${w} won · ${d} drawn · ${l} lost</div>
      <div class="ilc-card__line">${p.rating == null ? "Rating, record and every game to replay" : `Rating ${p.rating}${p.provisional ? " (provisional)" : ""} · record and every game to replay`}</div></div>
      <div><div class="ilc-plate__over">The Ladder</div><div class="ilc-plate__fig">${rung}<small>/${OPPONENTS.length}</small></div></div></div></a>
    <nav class="cards">${card("#vault", "trophy", "The Vault", "Rare things from your own games, and what your pieces have been through")}</nav>
    <h2 class="overline">Look</h2>
    <div class="themes" role="radiogroup" aria-label="Look">${THEMES.map((t) => `<label class="theme" data-theme="${t.id}"><input type="radio" name="th" value="${t.id}"${t.id === settings.theme ? " checked" : ""}>
      <span class="sw"><i style="background:var(--sq-light)"></i><i style="background:var(--sq-dark)"></i></span><span>${esc(t.name)}</span></label>`).join("")}</div>
    <h2 class="overline">Board</h2>
    <div class="looks boards" role="radiogroup" aria-label="Board">${BOARDS.map((b) => `<label class="look-tile" title="${esc(b.name)}"><input type="radio" name="bd" value="${b.id}"${b.id === (settings.board || "look") ? " checked" : ""}>
      ${b.file ? `<img class="look-pic" src="${boardThumb(b)}" alt="" loading="lazy">` : `<span class="look-pic sw"${b.light ? ` style="--l:${b.light};--d:${b.dark}"` : ""}><i></i><i></i><i></i><i></i></span>`}<span>${esc(b.name)}</span></label>`).join("")}</div>
    <h2 class="overline">Pieces</h2>
    <div class="looks sets" role="radiogroup" aria-label="Pieces">${PIECE_SETS.map((s) => `<label class="look-tile" title="${esc(s.name)}"><input type="radio" name="ps" value="${s.id}"${s.id === pieceSet().id ? " checked" : ""}>
      <span class="look-pic set-pic"><img src="${pieceSrc("wN", s.id)}" alt="" loading="lazy"><img src="${pieceSrc("bQ", s.id)}" alt="" loading="lazy"></span><span>${esc(s.name)}</span></label>`).join("")}</div>
    <p class="ilc-card__line" id="set-by"></p>
    <h2 class="overline">Settings</h2>
    <label class="switch"><span>Sounds</span><input type="checkbox" id="snd"${settings.sound ? " checked" : ""}></label>
    <div class="field"><label for="pv">Piece sounds</label><select id="pv">${[["characters", "Each piece its own"], ["metal", "Struck metal"], ...Object.entries(MATERIALS).map(([k, T]) => [k, T.name])].map(([k, l]) => `<option value="${k}"${k === settings.pieceVoices ? " selected" : ""}>${l}</option>`).join("")}</select>
      <button type="button" class="ilc-btn" id="pv-hear">Hear it</button></div>
    <label class="switch"><span>Heartbeat in check</span><input type="checkbox" id="hb"${settings.checkBeat !== false ? " checked" : ""}></label>
    <label class="switch"><span>Vibrate on checks, captures and results</span><input type="checkbox" id="vib"${settings.vibrate !== false ? " checked" : ""}></label>
    <label class="switch"><span>A light tick on each move</span><input type="checkbox" id="tick"${settings.moveBuzz !== false ? " checked" : ""}></label>
    <div class="field"><label for="ui">Sounds around the app</label><select id="ui">${[["off", "Off"], ["soft", "Soft"], ["on", "Full"]].map(([k, l]) => `<option value="${k}"${k === settings.uiSound ? " selected" : ""}>${l}</option>`).join("")}</select></div>
    <div class="field"><label for="amb">Fireside</label><select id="amb">${SCENE_NAMES.map(([k, l]) => `<option value="${k}"${k === settings.ambience ? " selected" : ""}>${l}</option>`).join("")}</select></div>
    <div class="field"><label for="amv">Fireside volume</label><select id="amv">${SCENE_VOLUMES.map(([k, l]) => `<option value="${k}"${k === Number(settings.ambienceVol) ? " selected" : ""}>${l}</option>`).join("")}</select></div>
    <div class="field"><label for="bview">Board view</label><select id="bview">${[["flat", "Flat"], ["3d", "3D"]].map(([k, l]) => `<option value="${k}"${k === (settings.boardView || "flat") ? " selected" : ""}>${l}</option>`).join("")}</select></div>
    <div class="field"><label for="room">3D surroundings</label><select id="room">${[["off", "None"], ["study", "Study"], ["night", "Night"]].map(([k, l]) => `<option value="${k}"${k === (settings.room3d || "off") ? " selected" : ""}>${l}</option>`).join("")}</select></div>
    <label class="switch"><span>Room life: dust in the light, the lamp breathing</span><input type="checkbox" id="rlife"${settings.room3dLife !== false ? " checked" : ""}></label>
    <label class="switch"><span>A raised board, its side and shadow</span><input type="checkbox" id="edge"${settings.boardEdge !== "flat" ? " checked" : ""}></label>
    <div class="field"><label for="bq">Quotes beside the board</label><select id="bq">${[["on", "On"], ["off", "Off"]].map(([k, l]) => `<option value="${k}"${k === (settings.boardQuotes || "on") ? " selected" : ""}>${l}</option>`).join("")}</select></div>
    <div class="field"><label for="fp">Fighters in games</label><select id="fp">${[["on", "On"], ["off", "Off"]].map(([k, l]) => `<option value="${k}"${k === (settings.fightPop || "on") ? " selected" : ""}>${l}</option>`).join("")}</select></div>
    <div class="field"><label for="fme">Your fighter</label><select id="fme">${FIGHTER_PICKS.map(([k, l]) => `<option value="${k}"${k === (settings.fighterMe || "auto") ? " selected" : ""}>${l}</option>`).join("")}</select></div>
    <label class="switch"><span>Promote to a queen without asking</span><input type="checkbox" id="aq"${settings.autoQueen ? " checked" : ""}></label>
    <label class="switch"><span>Opponents talk</span><input type="checkbox" id="talk"${settings.botTalk !== false ? " checked" : ""}></label>
    <div class="field"><label for="comm">A commentator, against the computer</label><select id="comm">${COMMENTATOR.map(([k, l]) => `<option value="${k}"${k === (settings.commentator || "off") ? " selected" : ""}>${l}</option>`).join("")}</select>
      <button type="button" class="ilc-btn" id="comm-hear">Hear it</button></div>
    <div class="field"><label for="clk">Against a clock, the computer</label><select id="clk">${PACES.map(([k, l]) => `<option value="${k}"${k === (settings.clockPace || "now") ? " selected" : ""}>${l}</option>`).join("")}</select></div>
    <label class="switch"><span>Keep the screen on during a game</span><input type="checkbox" id="awake"${settings.keepAwake !== false ? " checked" : ""}></label>
    <label class="switch"><span>Moving pieces</span><input type="checkbox" id="mot"${settings.motion !== "calm" ? " checked" : ""}></label>
    <div class="field"><label for="cfx">When a piece is taken</label><select id="cfx">${CAPTURE_FX.map(([k, l]) => `<option value="${k}"${k === settings.captureFx ? " selected" : ""}>${l}</option>`).join("")}</select></div>
    <h2 class="overline">Your games</h2>
    <p class="ilc-card__line">Your ${g.length} game${g.length === 1 ? "" : "s"} and settings are kept on this phone only. Save a copy now and then, and bring it back on a new phone.</p>
    <div class="me-copy"><button type="button" class="ilc-btn" id="cp-save">Save a copy</button><button type="button" class="ilc-btn" id="cp-open">Bring a copy back</button>
      <input type="file" id="cp-file" accept=".json,application/json" hidden></div>
    <p class="ilc-card__line" id="cp-say" role="status"></p>
    <div class="me-install" hidden></div>
    <h2 class="overline">About</h2>
    <p class="ilc-card__line">${APP.name} ${APP.version}. The sets are modern Māori art, his own designs. If something goes wrong, a short problem report (what happened, the phone's model and browser, the app's version) goes to the developer so it can be fixed. Chess engine: Stockfish 19 (GPL-3.0, <a href="https://github.com/official-stockfish/Stockfish">source</a>; in the browser by Stockfish.js). Opponents like people: Maia-3 (AGPL-3.0, <a href="https://github.com/CSSLab/maia3">source</a>) and Maia (GPL-3.0, <a href="https://github.com/CSSLab/maia-chess">source</a>), CSSLab, University of Toronto. Sounds: recordings from Moodist (Pixabay licence / CC0) and Kenney's RPG Audio (CC0) — <a href="vendor/sounds/CREDITS.md">list</a>. Boards and the other piece sets: Lichess and its artists, each under its own licence (<a href="vendor/lichess/COPYING.md">list</a>). Rules: chess.js. Connections: PeerJS. This app's own source: <a href="https://github.com/ngatimaori307-gif/ironledger-chess">ironledger-chess</a>.</p>
  </section>`;
  mountInstall(v.querySelector(".me-install"), "kept");
  v.querySelector(".themes").onchange = (e) => { settings.theme = e.target.value; saveSettings(); applyTheme(); };
  const by = () => { const s = pieceSet(); v.querySelector("#set-by").textContent = `${s.name}: ${s.by ? "by " + s.by + " · " : ""}${s.licence}`; };
  by();
  v.querySelector(".boards").onchange = (e) => { settings.board = e.target.value; saveSettings(); applyBoard(); };
  v.querySelector(".sets").onchange = (e) => { settings.pieces = e.target.value; saveSettings(); by(); };
  v.querySelector("#snd").onchange = (e) => { settings.sound = e.target.checked; saveSettings(); };
  const set = (id, key, conv = (x) => x) => { v.querySelector(id).onchange = (e) => { settings[key] = conv(e.target.type === "checkbox" ? e.target.checked : e.target.value); saveSettings(); if (key.startsWith("ambience")) fireside(); }; };
  set("#pv", "pieceVoices"); v.querySelector("#pv").addEventListener("change", () => taste()); v.querySelector("#pv-hear").onclick = async () => { if (!(await taste())) toast("Sounds are off: switch them on first"); };
  set("#hb", "checkBeat"); set("#vib", "vibrate"); set("#tick", "moveBuzz");   // 1.29.0: the board felt (Iron Ledger v9.04)
  set("#ui", "uiSound"); set("#amb", "ambience"); set("#amv", "ambienceVol", Number);
  v.querySelector("#bview").onchange = (e) => { settings.boardView = e.target.value; saveSettings(); };   // 1.11.0: the next board opened
  set("#aq", "autoQueen"); set("#talk", "botTalk"); set("#awake", "keepAwake");   // 1.30.0
  set("#comm", "commentator"); set("#clk", "clockPace"); v.querySelector("#comm-hear").onclick = () => (typeof speechSynthesis === "undefined" ? toast("This phone's browser has no voice") : sample());   // 1.31.0
  wireCopy(v);
  set("#bq", "boardQuotes");
  set("#fp", "fightPop"); set("#fme", "fighterMe");   // 1.22.0: the fighters (Iron Ledger v8.54)   // 1.20.0: quotes beside the board
  set("#room", "room3d"); set("#rlife", "room3dLife");   // 1.16.0: the 3D board's room (Iron Ledger v8.26), for the next board opened
  v.querySelector("#edge").onchange = (e) => { settings.boardEdge = e.target.checked ? "raised" : "flat"; saveSettings(); applyBoard(); };
  v.querySelector("#mot").onchange = (e) => { settings.motion = e.target.checked ? "full" : "calm"; saveSettings(); applyTheme(); };
  v.querySelector("#cfx").onchange = (e) => { settings.captureFx = e.target.value; saveSettings(); };
}
