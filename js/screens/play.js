/* Play: the ways to play, each a card. */
import { card } from "./ui.js";
export function render(v) {
  v.innerHTML = `<section class="pg"><h1 class="ilc-title">Play</h1><p class="sub">Choose who you play against</p>
    <nav class="cards">
      ${card("#computer", "swords", "Play the Computer", "A full game at the level you choose")}
      ${card("#campaign", "scroll", "The Campaign", "Ten chapters, ten rivals, 1972 to 1978")}
      ${card("#ladder", "ladder", "The Ladder", "Win a game, climb a rung")}
      ${card("#hardcore", "shield", "Hardcore ladders", "Human, Engine, Human + Guard — every rung open")}
      ${card("#duel", "robot", "Engine Duel", "Two engine personalities play it out")}
      ${card("#friend", "handshake", "Play a Friend", "Send a link, play on two phones")}
    </nav></section>`;
}
