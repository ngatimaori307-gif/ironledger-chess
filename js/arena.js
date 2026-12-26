/* 1.31.0 — the arena, from Iron Ledger v9.50 (his son's app): what the war map, the Ladder, the Hardcore ladders, the board and Home share, so an
   opponent looks and is met the same way everywhere. figure() is his son's picture of an opponent cut out of its black; miniature() is the same figure
   as a paper piece on the map; every opponent has a word for you; odds() is the plain Elo sum from your own rating (Profile); versus() is the two of
   you face to face before the first move. Styles: css/arena.css. */
import { factionOf, FACTIONS } from "./warmap.js";
import { pictureOf, cutOf, hasPortrait } from "./portraits.js";
import { isGreat } from "./greats-who.js";
import { medal } from "./medal.js";
import { profile } from "./rating.js";
import { artOf, myFighter } from "./fightart.js";
import { esc } from "./screens/ui.js";
import { games, settings } from "./store.js";
import { sound } from "./sound.js";
export const LINES = {                                              // what each says when he is picked: in his own voice, never about a move
  "Rusty Hinge": "I squeak when I'm nervous. Squeak.", "Bent Nail": "They bent me once. I still hold things up. Mostly.", "Loose Rivet": "If something falls off, keep playing. I do.",
  "Dull Blade": "A dull sword still makes a point.",
  "Pip the Stable Boy": "The horses taught me how the knight goes.", "Tam the Baker": "Quick game? The loaves come out in twenty minutes.", "Mara the Weaver": "One loose thread, and I pull it.",
  "Odo the Miller": "Slow wheels, fine flour. Take your time.", "Bren the Blacksmith": "Everything bends if you keep hitting it.", "Isolde the Scribe": "I wrote down every game I ever lost. It is a thin book.",
  "Garrick the Sergeant": "Hold the line, I always say. Then I march.", "Elowen the Merchant": "I never give anything away. I trade.", "Aldric the Steward": "This house has been in order for thirty years.", "Seraphine the Court Champion": "Stand up straight. They're watching, and so am I.",
  "The Understudy": "I know your part by heart. Shall I go on?", "The Shadow Pupil": "I stood behind you for a hundred games. You never turned round.", "The Copyist": "A good copy needs a good original. After you.",
  "The Parrot": "Pretty move! Pretty move! Do it again!", "The Mimic": "He bows a moment before you do.", "The Echo": "You'll hear that one again.", "The Double": "One of us is going to win. One of us always does.",
  "The Stand-In": "The king is busy. They tell me I'm just as good.", "The Impostor": "Of course I'm a master. Would I wear the mask otherwise?", "The Doppelgänger": "Odd, meeting yourself on a day like this.",
  "The Changeling": "I was someone else when you sat down.", "The Looking-Glass": "Look all you like. The mistakes are yours.", "The Mirror Knight": "Every crack in this armour was somebody's best attack.",
  "The Mirror Queen": "Come closer. You'll see exactly how it ends.", "The Mirror King": "I have beaten everyone who ever looked like you.",
  "Tin Soldier": "Wound up and ready. Don't stand behind me.", "Copper Page": "I carry messages. This one is for you.", "Brass Sentry": "Nobody passes. Well. Hardly anybody.", "Bronze Guard": "I was cast before your grandfather could castle.",
  "Iron Squire": "My knight is asleep. You get me.", "Iron Knight": "Three hundred duels, and I still polish the helmet.", "Steel Captain": "My pieces don't ask why. They ask where.", "Steel Warden": "Every gate in this valley closes when I say.",
  "Forge Marshal": "I've marched through hotter places than this.", "Chain Baron": "Every link was a guest once. Sit down.", "Hammer Duke": "I know one tune. It goes bang.", "Furnace Count": "Come in, come in. I'll warm the room.",
  "The Iron Prince": "My father says I'm not ready. Prove him right.", "The Steel Queen": "I go where I like. It's in the rules.", "The Forge King": "This beard has seen off ten thousand attacks. One singed it.",
  "The Engine": "I have thought about this moment. Twenty million times.", "The Juggernaut": "I only stop at the edge of the board.", "The Colossus": "The moss grew while I was thinking. I've finished thinking.",
  "The Leviathan": "The water was calm until you made ripples.", "The Anvil": "Hammers come and go.",
  "The Duellist": "Choose your weapon. I've chosen mine.", "The Strategist": "The game began before you sat down.", "The Grand Tactician": "You see the threads? No? Good.",
};
const ELO_SCALE = 400;                                       // the Elo sum's own number: this many points apart, ten to one
const MINI_PX = 152, MINI_PAD = 9, MINI_EDGE = 4, MINI_LINE = 1.5;   // a paper piece: its canvas (px), room round it, the paper's white edge and the dark line outside that
const HILL = [[.75, "Yours to win"], [.58, "A little under you"], [.42, "A fair fight"], [.22, "A steep hill"], [.06, "A mountain"], [0, "Almost out of sight"]];   // the odds in words, from the likeliest win down
const LOWEST = 800, HIGHEST = 3190;                          // the scale of strength: the weakest and the strongest opponent (config.js OPPONENTS)
const LAST = 6;                                              // how many of the latest games are shown as beads
const VS_MS = 1750, VS_OUT_MS = 260;                         // the two face to face: how long, and the fade
const NO_FACE = { g: "shield" };                             // the opponents with no picture (Human + Guard): the emblem that stands for them, by the id's first part

export const calm = () => settings.motion === "calm" || matchMedia("(prefers-reduced-motion: reduce)").matches;
const plain = (name) => String(name).replace(/\s*\(.*$/, "");   // "The Duellist (Aggressive)" → "The Duellist"
export const lineOf = (name) => LINES[plain(name)] || "";
const url = (path) => `url(&quot;${esc(new URL(path, document.baseURI).href)}&quot;)`;   // whole addresses: Safari and Chrome read a bare one in a custom property against different folders

/* An opponent cut out of his picture; one with no picture stands as an emblem. */
export function figure(id, name, { fen = "", cls = "" } = {}) {
  const pic = pictureOf(name, fen); if (!pic && isGreat(id)) return `<span class="figure drawn ${cls}">${medal(String(id).split("-")[1], plain(name), 120)}</span>`;      // 1.33.0
  if (!pic) return `<span class="figure drawn ${cls}">${emblem(NO_FACE[String(id).split("-")[0]] || "robot")}</span>`;
  return `<span class="figure ${cls}" role="img" aria-label="${esc(name)}" style="--pic:${url(pic)};--cut:${url(cutOf(pic))}"></span>`;
}
export const scene = (id, rating) => { const f = landOf(id, rating); return `--tone:${f.tone};--scene:${url(`img/lands/${f.id}.jpg`)}`; };
const picture = (src) => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
/* The same figure as a paper piece: a white paper edge and a thin dark line round it, drawn once on a small canvas. */
export async function miniature(canvas, name) {
  const pic = pictureOf(name); if (!pic) return false;
  const [im, cut] = await Promise.all([picture(pic), picture(cutOf(pic))]).catch(() => []); if (!im || !cut) return false;
  const px = MINI_PX, s = px - 2 * MINI_PAD, layer = () => { const c = document.createElement("canvas"); c.width = c.height = px; return c; };
  const shape = (colour) => { const c = layer(), g = c.getContext("2d"); g.drawImage(cut, MINI_PAD, 2 * MINI_PAD, s, s); g.globalCompositeOperation = "source-in"; g.fillStyle = colour; g.fillRect(0, 0, px, px); return c; };
  const fig = layer(), f = fig.getContext("2d"); f.drawImage(cut, MINI_PAD, 2 * MINI_PAD, s, s); f.globalCompositeOperation = "source-in"; f.drawImage(im, MINI_PAD, 2 * MINI_PAD, s, s);
  canvas.width = canvas.height = px; const g = canvas.getContext("2d");
  for (const [r, colour] of [[MINI_EDGE + MINI_LINE, "#2a180b"], [MINI_EDGE, "#fbf1d8"]]) { const c = shape(colour); for (let a = 0; a < 16; a++) g.drawImage(c, r * Math.cos(a * Math.PI / 8), r * Math.sin(a * Math.PI / 8)); }
  g.drawImage(fig, 0, 0); return true;
}
/* What a game against him should bring, by Elo's own sum from your rating (Profile): 0…1, null while you have none. */
export const odds = (them, you) => (you ? 1 / (1 + 10 ** ((them - you) / ELO_SCALE)) : null);
export const oddsWords = (p) => (p === null ? "" : `${Math.min(99, Math.max(1, Math.round(100 * p)))} in 100`);
export const myRating = () => profile(games()).rating ?? null;
/* Your record with each opponent, from the games kept on this phone (one with a take-back isn't counted, as in the rating):
   { id: { win, loss, draw, last: ["w", "l", "d" …] } }, the last few oldest first. hc: only that Hardcore ladder's games. */
export function recordOf(all, hc = "") {
  const out = {}, bead = { win: "w", loss: "l", draw: "d" };
  for (const g of [...all].sort((a, b) => a.at - b.at)) {
    if (g.mode !== "computer" || !g.oppId || g.takebacks || !bead[g.mine] || (hc && g.hc !== hc)) continue;
    const r = (out[g.oppId] ||= { win: 0, loss: 0, draw: 0, last: [] }); r[g.mine]++; r.last = [...r.last, bead[g.mine]].slice(-LAST);
  }
  return out;
}
export function record(r) {
  if (!r || !(r.win + r.loss + r.draw)) return `<span class="ar-rec">Not played yet</span>`;
  const word = { w: "won", l: "lost", d: "drawn" };
  return `<span class="ar-rec">${r.win} won · ${r.loss} lost · ${r.draw} drawn</span><span class="ar-beads" role="img" aria-label="The last ${r.last.length}: ${r.last.map((x) => word[x]).join(", ")}">${r.last.map((x) => `<i class="${x}"></i>`).join("")}</span>`;
}
/* The scale of strength: you and the opponent on one line, from the weakest opponent to the strongest. */
export function scale(them, you) {
  const at = (r) => Math.min(100, Math.max(0, 100 * (r - LOWEST) / (HIGHEST - LOWEST))).toFixed(1);
  return `<span class="ar-scale" role="img" aria-label="${you ? `You ${you}, ` : ""}${them} on a scale from ${LOWEST} to ${HIGHEST}"><i class="ar-them" style="left:${at(them)}%"></i>${you ? `<i class="ar-you" style="left:${at(you)}%"></i>` : ""}</span>`;
}
/* The land an opponent lives in, by his id and rating; the Iron March for one with no land of his own. */
const HALL = { id: "hall", name: "The Hall of Legends", tone: "#E8C46A" };
export const hasFace = (id, name) => isGreat(id) || hasPortrait(name);      // 1.33.0: a picture of his son's, or a great player's medal
export const landOf = (id, rating) => isGreat(id) ? HALL : factionOf({ id: String(id), rating }) || FACTIONS.find((f) => f.id === "iron");
/* The opponent before his own land at dusk: his figure, his name and word for you, the odds and the record. With href he is a link. */
export function hero({ id, name, rating, sub = "", you = null, rec = null, cls = "framed", href = "", label = "", after = "" }) {
  const p = odds(rating, you), tag = href ? "a" : "div", say = lineOf(name);
  return `<${tag} class="ar-hero ${cls}"${href ? ` href="${href}"` : ""}${label ? ` aria-label="${esc(label)}"` : ""} style="${scene(id, rating)}">${figure(id, name)}<div class="ar-words"><b>${esc(name)}</b><span class="ar-sub"><em>${rating}</em> ${esc(sub)}</span>
    ${say ? `<q>${esc(say)}</q>` : ""}${scale(rating, you)}${p === null ? "" : `<span class="ar-odds"><b>${HILL.find(([least]) => p >= least)[1]}</b> <span>${oddsWords(p)}</span></span>`}${rec === null ? "" : `<span class="ar-recline">${record(rec)}</span>`}${after}</div></${tag}>`;
}
/* Face to face: your fighter from one side, the opponent from the other, the names and ratings, the colour you have. A tap skips it; none with Moving
   pieces off or with the fighters off. The board is made ready behind the two of them. */
export async function versus({ id, name, rating, you = myRating(), white }) {
  if (calm() || settings.fightPop === "off") return;
  const box = document.createElement("div"); box.className = "vs"; box.setAttribute("role", "img"); box.setAttribute("aria-label", `You against ${name}`);
  box.innerHTML = `<div class="vs-half vs-foe" style="${scene(id, rating)}">${figure(id, name)}<p><b>${esc(name)}</b><span>${rating}</span></p></div>
    <div class="vs-half vs-me"><img src="${artOf(myFighter(settings))}" alt=""><p><b>${esc(settings.name || "You")}</b><span>${you ? `${you} · ` : ""}you have ${white ? "White" : "Black"}</span></p></div><div class="vs-mark" aria-hidden="true"><i>VS</i></div>`;
  document.body.append(box); sound("castle");                            // two blows: they meet
  await new Promise((done) => { const t = setTimeout(done, VS_MS); box.onclick = () => { clearTimeout(t); done(); }; });
  box.classList.add("out"); setTimeout(() => box.remove(), VS_OUT_MS);
}
