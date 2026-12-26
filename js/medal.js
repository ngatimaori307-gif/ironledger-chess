/* 1.33.0 — a great player's medal: his letters struck in the metal of his age, a laurel round them for a world champion. No likeness is drawn. */
import { ERAS, GREATS } from "./greats-data.js";
import { esc } from "./screens/ui.js";
const ERA_TONE = { romantic: "#C98A4B", classical: "#C9B08A", postwar: "#7FA08C", fischer: "#7E9CC4", kasparov: "#B4574A", today: "#D9B24C" };
export const eraTone = (era) => ERA_TONE[era] || ERA_TONE.today;
export function medal(gid, name, size = 88) {
  const era = (ERAS.find((e) => e[3].includes(gid)) || ["today"])[0], tone = eraTone(era), crowned = !!GREATS[gid]?.crown, words = name.replace(/^Mir /, "").split(/[\s-]+/).filter((w) => /^[A-ZÀ-Ž]/.test(w)), letters = (words.length > 1 ? words[0][0] + words[words.length - 1][0] : name.slice(0, 2)).toUpperCase(), u = "md" + gid;
  const leaf = (a, side) => { const r = 33.5, x = 50 + side * r * Math.cos(a), y = 50 + r * Math.sin(a), turn = side * (a * 180 / Math.PI + 62) + (side < 0 ? 180 : 0); return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="6.2" ry="2.5" transform="rotate(${turn.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; };
  const laurel = crowned ? `<g fill="#F6DC92" stroke="#5A3A10" stroke-width=".7">${[-.72, -.4, -.08, .24, .56, .88, 1.2].map((a) => leaf(a, 1) + leaf(a, -1)).join("")}</g>` : "";
  const text = (dx, dy, fill) => `<text x="${50 + dx}" y="${60.5 + dy}" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-weight="700" font-size="${crowned ? 27 : 32}" fill="${fill}">${esc(letters)}</text>`;
  return `<svg class="medal" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><defs><linearGradient id="${u}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF0BE"/><stop offset=".35" stop-color="#D8A846"/><stop offset=".7" stop-color="#7A5218"/><stop offset="1" stop-color="#E8C46A"/></linearGradient>
    <radialGradient id="${u}f" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".45" stop-color="${tone}" stop-opacity="0"/><stop offset="1" stop-color="#120A05" stop-opacity=".62"/></radialGradient></defs>
    <circle cx="50" cy="50" r="48" fill="url(#${u}r)" stroke="#2A180B" stroke-width="1.5"/><circle cx="50" cy="50" r="44.6" fill="none" stroke="#5A3A10" stroke-width="2.6" stroke-dasharray="1.4 2.1"/><circle cx="50" cy="50" r="41.5" fill="${tone}" stroke="#2A180B" stroke-width="1.2"/><circle cx="50" cy="50" r="41" fill="url(#${u}f)"/>${laurel}
    ${text(1.1, 1.3, "#1B0F06")}${text(-.8, -.9, "#FFF3CF")}${text(0, 0, crowned ? "#F0CF7A" : "#E9DCC0")}</svg>`;
}
