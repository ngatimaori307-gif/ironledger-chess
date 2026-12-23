/* 1.30.0 — the screen stays on while a game is on (a long think let the phone go dark). Asked of the phone itself (Screen Wake Lock: iPhone from
   iOS 16.4, Chrome on Android); a phone without it, or one saving power, says no and nothing else changes. The phone takes it back whenever the
   app goes to the background, so it is asked for again when he returns. Me → "Keep the screen on during a game". */
import { settings } from "./store.js";
let lock = null, wanted = null;                          // wanted() → true while the game that asked is still on the screen
async function take() {
  if (lock || !wanted || !wanted() || settings.keepAwake === false || document.visibilityState !== "visible" || !navigator.wakeLock) return;
  try { const l = await navigator.wakeLock.request("screen"); if (!wanted || !wanted()) { l.release(); return; }
    lock = l; l.addEventListener("release", () => { if (lock === l) lock = null; }); } catch { /* the phone said no: as before */ }
}
export function keepAwake(still) { wanted = still; take(); }
export function letSleep() { wanted = null; const l = lock; lock = null; if (l) l.release().catch(() => {}); }
export const awake = () => !!lock;
document.addEventListener("visibilitychange", take);
addEventListener("hashchange", () => { if (wanted && !wanted()) letSleep(); });
