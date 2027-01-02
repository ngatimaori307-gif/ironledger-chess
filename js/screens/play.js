/* Play: the ways to play. 1.32.0: a wall of shields (js/rooms.js), each with what stands there now; a card a way until then. */
import { mountRoom } from "../rooms.js";
import { ALL_OPPONENTS, OPPONENTS } from "../config.js";
import { games, going, ladder } from "../store.js";
import { recordOf } from "../arena.js";
import { GREATS } from "../greats-data.js";
import { state as campaign } from "../campaign.js";
export function render(v) {
  const waits = going(), rec = recordOf(games()), all = ALL_OPPONENTS.filter((o) => !o.guard), beaten = all.filter((o) => rec[o.id] && rec[o.id].win).length, rungs = ladder().beaten.length; let c = {}; try { c = campaign(); } catch { /* a chapter unread: its line is left out */ }
  mountRoom(v, { kind: "play", title: "Play", sub: "Choose who you play against", beside: "#train", items: [
    { href: "#computer", pic: "shield-big-swords", name: "Play the Computer", line: "A full game at the level you choose", now: waits ? `Your game waits: move ${waits.move}` : beaten ? `${beaten} of ${all.length} beaten` : "", live: !!waits },
    { href: "#legends", pic: "shield-laurel", name: "Hall of Legends", line: "The great players, with the openings and habits of their own games", now: `${Object.keys(GREATS).length} players` },
    { href: "#campaign", pic: "shield-map", name: "The Campaign", line: "Ten chapters, ten rivals, 1972 to 1978", now: !c.begun ? "Not begun" : c.now ? `Chapter ${c.at + 1} of ${c.chapters}` : "Read to the end" },
    { href: "#ladder", pic: "shield-ladder", name: "The Ladder", line: "Win a game, climb a rung", now: `${Math.min(rungs, OPPONENTS.length)} of ${OPPONENTS.length}` },
    { href: "#hardcore", pic: "shield-shield", name: "Hardcore ladders", line: "Human, Engine, Human + Guard: every rung open" },
    { href: "#duel", emb: "robot", name: "Engine Duel", line: "Two engine personalities play it out" },
    { href: "#friend", pic: "shield-handshake", name: "Friends", line: "Challenge them, on their phone and yours" },
  ] });
}
