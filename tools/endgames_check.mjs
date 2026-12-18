// Train → Endgames' judge (js/screens/endgames.js, Iron Ledger endtrain.judge): mate, promotion, a draw by the rules, holding 25 moves.
import { Chess } from "../vendor/chess.js";
globalThis.localStorage = { getItem: () => null, setItem: () => {} }; globalThis.document = { documentElement: { setAttribute() {} } };
const { EXERCISES, judge } = await import("../js/endgames.js").catch(async (e) => { console.log("FAIL import", e.message); process.exit(1); });
const ex = (id) => EXERCISES.find((x) => x.id === id);
let ok = EXERCISES.length === 10 && EXERCISES.every((e) => { try { new Chess(e.fen); return true; } catch { return false; } });
// queen mate: a mated black king → solved
const q = ex("kqk"), c1 = new Chess("7k/8/6K1/8/8/8/8/5Q2 w - - 0 1"); c1.move("Qf8#");
const j1 = judge(q, c1, "w"); ok &&= j1.done && j1.solved && j1.why === "checkmate" && j1.mine === 1;
// stalemate in a win exercise → not solved
const c2 = new Chess("7k/5K2/8/8/8/8/8/6Q1 w - - 0 1"); c2.move("Qg6"); const j2 = judge(q, c2, "w"); ok &&= j2.done && !j2.solved && j2.why === "stalemate";
// Lucena: promoting → solved
const l = ex("lucena"), c3 = new Chess("1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1"); c3.move("Rd1+"); c3.move("Ke7"); c3.move("Kc7"); c3.move("Rc2+"); c3.move("Kb6"); c3.move("Rb2+"); c3.move("Kc6"); c3.move("Rc2+"); c3.move("Kb5"); c3.move("Rb2+"); c3.move("Kc4"); c3.move("Rc2+"); c3.move("Kb3"); c3.move("Rc8"); c3.move("b8=Q");
const j3 = judge(l, c3, "w"); ok &&= j3.done && j3.solved && j3.why === "promoted";
// hold: the pawn taken → insufficient material → solved for a draw goal
const h = ex("kpk-hold"), c4 = new Chess("8/8/8/4k3/4P3/8/2K5/8 b - - 0 1"); c4.move("Kxe4"); const j4 = judge(h, c4, "w");
ok &&= j4.done && j4.solved && j4.why === "insufficient material";
// the count of his moves when the other side starts
const c5 = new Chess(h.fen); c5.move("Kd4"); c5.move("Kd6"); const j5 = judge(h, c5, "w"); ok &&= !j5.done && j5.mine === 1;
console.log(ok ? "PASS endgames: ten positions; mate, stalemate, promotion, a draw held, his moves counted" : `FAIL ${JSON.stringify([j1, j2, j3, j4, j5])}`); process.exit(ok ? 0 : 1);
