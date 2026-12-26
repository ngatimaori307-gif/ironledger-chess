/* 1.33.0 — who a great player is by his opponent id. On its own, so the store and the arena can ask without the engine (js/greats.js plays). */
import { GREATS, HELD } from "./greats-data.js";
export const isGreat = (id) => String(id || "").startsWith("lg-");
/* "lg-tal-2700" (his own strength) or "lg-tal-1200" (held to 1200) → the opponent, or null */
export function greatBy(id) {
  const m = /^lg-([a-z]+)-(\d+)$/.exec(id || ""), g = m && GREATS[m[1]], rating = m && Number(m[2]); if (!g || (rating !== g.own && !HELD.includes(rating))) return null;
  return { id, name: g.name, rating, style: "legend", great: m[1] };
}
