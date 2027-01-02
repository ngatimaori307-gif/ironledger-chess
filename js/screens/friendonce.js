/* One game by a link, for somebody who isn't on the list of friends (Play a Friend as it was from 1.6; from 1.37.0 the page is js/screens/friend.js): an invite (a code and a link to send), or one
   opened. The game runs on this screen while the two phones stay connected; a dropped connection reconnects and carries on from the same move. */
import { settings, saveSettings, friendGames, saveFriendGame } from "../store.js";
import { FriendLink, inviteLink, mergeMoves, PROTOCOL } from "../friend.js";
import { newMatch, play, finish, uciObj } from "../match.js";
import { mountGame } from "./gameview.js";
import { esc } from "./ui.js";
import { sure } from "../sure.js";
import { onLeave, toast } from "../app.js";
import { record } from "../log.js";
import { myId, addFriend, invite } from "../presence.js";

function session(v, { code, host, hostColor, inviteTo = null }) {
  const kept = friendGames()[code] || {};
  let wantAgain = null, m = null, link = null, ui = null, theirName = kept.oppName || "", myColor = host ? hostColor : kept.me || null;
  const save = () => m && saveFriendGame(code, { me: m.me, moves: m.moves, oppName: theirName, result: m.result, at: Date.now() });
  const begin = (moves, me) => {
    myColor = me;
    m = newMatch({ mode: "friend", me, code, moves, oppName: theirName });
    m.listeners.push((kind) => { if (kind === "move" || kind === "end") save(); });
    ui = mountGame(v, m, {
      name: theirName || "Your friend", back: "#friend", person: true,   // 1.22.0: a person: the fighters read their name (js/fightart.js)
      paused: () => link.status !== "connected",
      status: () => link.status !== "connected" ? "Connection lost — reconnecting…" : null,
      onMine: (mv) => { link.send({ t: "move", uci: mv.from + mv.to + (mv.promotion || ""), ply: m.moves.length - 1 }); },
      resign: () => link.send({ t: "resign" }),
      offerDraw: () => { link.send({ t: "draw?" }); toast("Draw offered"); },
      againPick: () => settings.againColor || "r",
      again: (want = "r") => { settings.againColor = want; saveSettings(); wantAgain = want; link.send({ t: "again?", want }); toast("Asked for a rematch"); },
    });
    save();
  };
  const onMessage = (msg) => {
    if (msg.t === "_open") { if (!host) link.send({ t: "hello", v: PROTOCOL, name: settings.name, id: myId(), moves: kept.moves || [] }); if (ui) ui.redraw(); return; }
    if ((msg.t === "hello" || msg.t === "start") && msg.id) addFriend(msg.id, msg.name);   // a friend to invite next time
    if (msg.t === "hello" && host) {
      theirName = String(msg.name || "").slice(0, 24);
      const moves = mergeMoves(m ? m.moves : kept.moves || [], Array.isArray(msg.moves) ? msg.moves.map(String) : []);
      link.send({ t: "start", v: PROTOCOL, hostColor, moves, name: settings.name, id: myId() });
      if (!m || moves.length !== m.moves.length) begin(moves, hostColor); else ui.redraw();
      return;
    }
    if (msg.t === "start" && !host) { theirName = String(msg.name || "").slice(0, 24); begin(Array.isArray(msg.moves) ? msg.moves.map(String) : [], msg.hostColor === "w" ? "b" : "w"); return; }
    if (!m) return;
    if (msg.t === "move") {
      if (msg.ply !== m.moves.length) { record("friend", `move out of step (${msg.ply} vs ${m.moves.length})`); if (!host) link.send({ t: "hello", v: PROTOCOL, name: settings.name, moves: m.moves }); return; }
      if (m.chess.turn() === m.me || !play(m, uciObj(String(msg.uci)))) record("friend", `a move the rules refused: ${msg.uci}`);
    } else if (msg.t === "resign") finish(m, m.me === "w" ? "1-0" : "0-1", `${theirName || "your friend"} resigned`);
    else if (msg.t === "draw?") drawAsk();
    else if (msg.t === "draw!") finish(m, "1/2-1/2", "agreed");
    else if (msg.t === "draw-no") toast("Draw declined");
    else if (msg.t === "again?") againAsk(msg.want);
    else if (msg.t === "again!") restart(wantAgain, true);
    else if (msg.t === "again-no") toast(`${theirName || "Your friend"} said no to a rematch`);
  };
  const ask = (text, yes, no, words) => sure(text, { yes: words[0], no: words[1], still: () => !!m && link.status === "connected" }).then((y) => (y ? yes : no)());
  function drawAsk() { ask(`${theirName || "Your friend"} offers a draw`, () => { link.send({ t: "draw!" }); finish(m, "1/2-1/2", "agreed"); }, () => link.send({ t: "draw-no" }), ["Agree", "Play on"]); }
  function againAsk(want) {
    const yours = want === "w" ? " — you'd play Black" : want === "b" ? " — you'd play White" : "";
    ask(`${theirName || "Your friend"} wants a rematch${yours}`, () => { link.send({ t: "again!" }); restart(want, false); }, () => link.send({ t: "again-no" }), ["Play", "Not now"]);
  }
  /* The host deals the rematch: want = the colour the one who asked wants (w / b / r; none = colours swapped, as before); mine = this phone asked. */
  function restart(want, mine) {
    wantAgain = null; saveFriendGame(code, {}); kept.moves = []; if (!host) return;
    const pick = want === "r" ? (crypto.getRandomValues(new Uint8Array(1))[0] % 2 ? "w" : "b") : want;
    hostColor = pick === "w" || pick === "b" ? (mine ? pick : pick === "w" ? "b" : "w") : hostColor === "w" ? "b" : "w";
    link.send({ t: "start", v: PROTOCOL, hostColor, moves: [], name: settings.name, id: myId() }); begin([], hostColor);
  }
  link = new FriendLink({ code, host, name: settings.name, onMessage,
    onState: (s, detail) => { const el = v.querySelector("#fr-state"); if (el) el.textContent = detail || ""; if (ui) ui.redraw(); if (s === "failed" && !m) v.querySelector("#fr-state")?.classList.add("bad"); } });
  link.start();
  if (inviteTo) {                                                             // the invite pops up on their phone
    const el = () => v.querySelector("#fr-state");
    el() && (el().textContent = `Invite sent to ${inviteTo.name} — waiting for them`);
    invite(inviteTo, { code, hostColor, name: settings.name }).then((r) => { if (m) return; const e = el(); if (!e) return;
      e.textContent = { accepted: `${inviteTo.name} accepted — connecting…`, declined: `${inviteTo.name} declined`, offline: `${inviteTo.name}'s app isn't open — send the link instead` }[r]; });
  }
  onLeave(() => link.close());
  return { get myColor() { return myColor; } };
}

export function hostScreen(v, code, hostColor, inviteTo = null) {
  const url = inviteLink(code);
  v.innerHTML = `<section class="pg"><h1 class="ilc-title">Invite a Friend</h1>
    <div class="ilc-plate col"><p class="ilc-plate__over">Game code</p><p class="code">${code}</p>
      <p>Send your friend this link. When they open it, the game starts here. You play ${hostColor === "w" ? "White" : "Black"}.</p>
      <input class="link" readonly value="${esc(url)}" aria-label="Invite link">
      <div class="row"><button class="ilc-btn ilc-btn--primary" id="share">Send the link</button><button class="ilc-btn" id="copy">Copy</button></div>
      <p class="ilc-card__line" id="fr-state">Setting up…</p>
      <p class="sub">If Messenger won't send it: tap Copy, open your chat with them and paste it — or read them the code; they type it under Friends → A game by a link.
        Come back to this screen afterwards: the game waits here.</p></div></section>`;
  v.querySelector("#copy").onclick = async () => { try { await navigator.clipboard.writeText(url); toast("Link copied"); } catch { v.querySelector(".link").select(); toast("Hold the link to copy it"); } };
  v.querySelector("#share").onclick = async () => {
    if (navigator.share) { try { await navigator.share({ text: `Play me at chess — game code ${code}: ${url}` }); return; } catch { /* closed the share sheet */ } }
    v.querySelector("#copy").click();
  };
  session(v, { code, host: true, hostColor, inviteTo });
}
export function joinScreen(v, code) {
  v.innerHTML = `<section class="pg"><h1 class="ilc-title">Joining ${code}</h1><p class="ilc-card__line" id="fr-state">Connecting…</p></section>`;
  session(v, { code, host: false });
}
