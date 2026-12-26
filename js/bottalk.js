/* 1.30.0 — from Iron Ledger v9.08 (his son's app): the opponents talk. A short line beside the opponent's name at the start, on a check, a queen
   or rook taken, a promotion, castling, the endgame and the end. Chosen from what anyone sees on the board: no engine is asked and no line says
   a move was good or bad (that would be help during a game). Never in a game against a person. Me → "Opponents talk". */
import { settings } from "./store.js";
const SHOW_MS = 3600, GAP = 5, HEAVY = "qr", END_MATERIAL = 26, GREAT_FROM = 2400;
const WORTH = { q: 9, r: 5, b: 3, n: 3, p: 1 };
export const VOICE = {
  armoury: { start: ["Visor down. Begin.", "I hold this line.", "Reporting for duty."], check: ["Your king. Mind him.", "Halt, king.", "Spear to the crown."],
    checked: ["Shield up.", "My king moves for no one. Usually.", "Noted. Parrying."], took: ["That one stays with me.", "One more for the armoury.", "Taken in good order."],
    lost: ["A dent. I march on.", "That will need hammering out.", "I have fought with less."], promo: ["Promoted in the field.", "From the ranks to the crown."],
    castle: ["Gate closed.", "Behind the wall."], endgame: ["Few left standing. Good.", "Close ranks."], win: ["The line held.", "Stand down. Good fight."], loss: ["My sword is yours.", "Well fought. I yield."], draw: ["Neither wall fell.", "Honours even."] },
  great: { start: ["The furnace is lit.", "Sit. The iron is hot.", "You asked for me by name."], check: ["Kneel or run.", "The bell tolls for your king."],
    checked: ["You reached my door.", "Few get this far."], took: ["Into the fire.", "Melted down."], lost: ["You drew sparks.", "The metal remembers."],
    promo: ["A crown, forged in front of you."], castle: ["The gates of the keep close."], endgame: ["Only embers now.", "The hall grows quiet."],
    win: ["The forge goes dark. Come back.", "Your name is in the ledger."], loss: ["The ledger has a new entry. Yours.", "You broke the iron."], draw: ["Tempered, both of us."] },
  scrap: { start: ["Creak. Ready.", "I was oiled once.", "Mind the splinters."], check: ["Squeak! Check!", "Ooh, your king."], checked: ["Rattle.", "That's my good side."],
    took: ["Finders keepers.", "I'll use that for parts."], lost: ["That bit was loose anyway.", "Clunk."], promo: ["Look at me! Polished!"], castle: ["Hinge shut."],
    endgame: ["Fewer things to trip on."], win: ["Even a bent nail holds.", "Did I win? I won!"], loss: ["Back to the drawer.", "Good hinge-work, you."], draw: ["We both squeak on."] },
  village: { start: ["Evening. White or bread first?", "Good to see you at the board.", "The kettle's on. Let's play."], check: ["Pardon me. Check.", "Careful, your king's in the draught."],
    checked: ["Oh! Up I get, king.", "You've a sharp eye."], took: ["I'll mind this for you.", "Thank you kindly."], lost: ["Ah. I was fond of that one.", "Well, there it goes."],
    promo: ["From the fields to the throne!"], castle: ["In out of the rain."], endgame: ["Nearly closing time.", "Just a few of us left."],
    win: ["Good game. Same time tomorrow?", "That one goes on the tavern wall."], loss: ["You'll be the talk of the market.", "Well played, neighbour."], draw: ["Half a loaf each."] },
  mirrors: { start: ["Do I know you?", "I have seen this before.", "Hello. Hello."], check: ["Look closer. Check.", "Your king, or mine?"], checked: ["I would have done that.", "How familiar."],
    took: ["Now it is on my side.", "The picture changes."], lost: ["A crack in the glass.", "You can keep the likeness."], promo: ["Another face."], castle: ["Behind the glass."],
    endgame: ["Fewer reflections now."], win: ["You looked away first."], loss: ["The glass is yours.", "I only copied. You played."], draw: ["Neither of us blinked."] },
  you: { start: ["I know what you're thinking.", "You against you."], check: ["You'd have played it too."], checked: ["We do like that, don't we."], took: ["You taught me that."], lost: ["We always forget that one."],
    promo: ["Our favourite part."], castle: ["Same as always."], endgame: ["This is where we find out."], win: ["Study me."], loss: ["You've moved on. Good."], draw: ["We know each other too well."] },
  masters: { start: ["Shall we?", "Let the board speak.", "I have a plan. Have you?"], check: ["Check.", "The king must answer."], checked: ["A fair question.", "I hear you."], took: ["The trade suits me.", "Accepted."],
    lost: ["An investment.", "Position before pieces."], promo: ["The long walk ends."], castle: ["Order first."], endgame: ["Now it is technique.", "The quiet part."],
    win: ["A good struggle.", "Look at move ten again."], loss: ["Your plan was the better one.", "Instructive."], draw: ["Balance, kept."] },
};
export function voiceOf(id) {
  const parts = String(id || "").split("-"), kind = parts[0], elo = Number(parts[parts.length - 1]) || 0;
  return kind === "maia" ? "village" : kind === "m3" || kind === "g" ? "mirrors" : kind === "weak" ? "scrap" : kind === "ps" ? "masters" : elo >= GREAT_FROM ? "great" : "armoury";
}
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const pieces = (fen) => fen.split(" ")[0].replace(/[^a-zA-Z]/g, "");
const material = (fen) => [...pieces(fen).toLowerCase()].reduce((n, c) => n + (WORTH[c] || 0), 0);
/* what just happened, for the opponent of `me`: last = chess.js's verbose move (before, after, color, san, promotion, captured) or null at the start */
export function moment(last, over, me) {
  if (over) return over === "1/2-1/2" ? "draw" : (over === "1-0") === (me === "w") ? "loss" : "win";           // the opponent's side of it
  if (!last) return "start";
  const his = last.color !== me;
  if (last.promotion) return his ? "promo" : null;
  if (last.captured && HEAVY.includes(last.captured)) return his ? "took" : "lost";
  if (/[+#]$/.test(last.san)) return his ? "check" : "checked";
  if (his && last.san.startsWith("O-O")) return "castle";
  return material(last.before) > END_MATERIAL && material(last.after) <= END_MATERIAL ? "endgame" : null;
}
/* one game's talker: say(m) after every redraw; el = the empty span beside his name */
export function talker(el, oppId) {
  let said = -99, seen = "", timer = 0;
  return (m) => {
    if (String(oppId).startsWith("lg-") || settings.botTalk === false || !el.isConnected) return null;
    const h = m.chess.history({ verbose: true }), n = h.length, key = `${n}|${m.result || ""}`; if (key === seen) return null; seen = key;
    if (n < said) said = -99;                              // a move taken back
    const what = moment(h[n - 1] || null, m.result, m.me); if (!what || (what !== "start" && !m.result && n - said < GAP)) return null;
    const lines = VOICE[voiceOf(oppId)][what], line = lines[hash(`${what}|${m.startedAt}|${n}`) % lines.length];
    said = n; el.textContent = line; el.hidden = false; clearTimeout(timer); timer = setTimeout(() => { el.hidden = true; }, SHOW_MS); return line;
  };
}
