/* The board of a game with a friend (#friend/g:<game>; 1.37.0). The game stands in the friends' book (js/friends.js); here it is shown and moved in, on the same board as every other game
   (gameview.js). It waits as long as it has to: a move made while the friend is away is left for them, and one of theirs that has come is played on the board where he left it. */
import { mountGame } from "./gameview.js";
import { newMatch, play, finish, uciObj } from "../match.js";
import * as F from "../friends.js";
import { sure } from "../sure.js";
import { onLeave, toast, go } from "../app.js";
import { setPersonGame } from "./analyse.js";
const { B } = F;

export async function table(v, gid) {
  await F.ready(); const x = F.gameOf(gid), st = x && B.status(x.g); if (location.hash !== "#friend/g:" + gid) return; if (!x || st === "offer" || st === "no") { go("#friend"); return; }
  const name = F.nameOf(x.f), m = newMatch({ mode: "friend", me: x.g.me, code: gid, moves: x.g.m, oppName: name }); m.booked = true; let asked = "", gone = false;      // booked: friends.js puts it among his games once it is over, wherever he is then
  const now = () => F.gameOf(gid) || x, on = () => !gone && B.status(now().g) === "on", here = () => F.isHere(now().f);
  const note = () => { const { f, g } = now(), s = B.standing(g), my = B.myTurn(g), said = s && s.me ? (s.what === "draw" ? " You offered a draw." : " You asked to call it off.") : g.ask && g.ask.me && g.ask.no && g.ask.ply >= g.m.length - 1 ? (g.ask.what === "draw" ? " They'd rather play on." : " They don't want to call it off.") : "";
    return B.status(g) === "over" ? "" : (my ? "" : f.gone === 0 ? "No internet just now: your move waits here and goes by itself." : g.tc && !g.seen && g.m.length >= B.CLOCK.fromPly ? `${name} is away: their clock starts when they see your move.` : !f.pub ? `${name}'s app hasn't got Friends yet. Your move waits here until it has.` : here() ? "" : `${name} sees it when they open their app.`) + said; };
  const ui = mountGame(v, m, { name, back: "#friend", person: true, here, note, clock: x.g.tc ? { name: B.timeWords(x.g.tc), read: () => B.clocks(now().g) } : null,
    status: () => (B.myTurn(now().g) ? null : "Their move"),
    onMine: (mv) => { if (!F.move(gid, mv.from + mv.to + (mv.promotion || ""))) again(); },
    resign: () => F.resign(gid), offerDraw: () => { if (F.ask(gid, "draw")) toast(`Draw offered to ${name}`); ui.words(); },
    callOff: async () => { if (await sure("Call this game off?", { more: `It counts for nobody, if ${name} agrees.`, yes: "Ask them", no: "Play on", still: on }) && F.ask(gid, "off")) { toast(`${name} is asked`); ui.words(); } },
    againPick: () => (x.g.me === "w" ? "b" : "w"), again: (c) => { const y = now(); F.challenge(y.key, c || "r", y.g.tc); toast(`${name} is asked for another game`); go("#friend"); } });
  const again = () => { off(); table(v, gid); };              // the book has it another way than the board (two phones that had gone apart, a flag that fell first): as the book has it
  const sync = () => {
    if (gone || !document.contains(v.querySelector("#gm-board"))) return; const y = F.gameOf(gid); if (!y) return off(); const his = y.g.m; if (his.length < m.moves.length || m.moves.some((u, i) => u !== his[i])) return again();
    for (const u of his.slice(m.moves.length)) play(m, uciObj(u)); if (B.status(y.g) === "over" && !m.result) finish(m, y.g.result, F.why(y.g, name)); setPersonGame(!m.result); ui.words();      // (the board itself is drawn by play and finish, and only then)
    const s = B.standing(y.g), q = s && !s.me ? s.what + s.ply : ""; if (!q) { asked = ""; return; } if (q === asked) return; asked = q;      // what they ask stands over the board until it is answered, or a move is made
    sure(s.what === "draw" ? `${name} offers a draw` : `${name} would call this game off`, { yes: "Agree", no: "Play on", still: () => { const z = on() && B.standing(now().g); return !!z && !z.me && z.what + z.ply === q; } }).then((yes) => { const z = on() && B.standing(now().g); if (z && !z.me && z.what + z.ply === q) { F.answer(gid, yes); sync(); } });
  };
  const off = () => { gone = true; document.removeEventListener("ilc-friends", sync); setPersonGame(false); };
  document.addEventListener("ilc-friends", sync); onLeave(off); sync();
}
