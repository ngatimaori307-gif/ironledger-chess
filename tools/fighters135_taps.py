"""1.35.0 — the five 3D fighters, as he meets them (Playwright). In the site folder: python3 -m http.server 8771, then
python3 tools/fighters135_taps.py http://127.0.0.1:8771 [folder for pictures]
Home's pair in motion and all five taking turns; a capture and a mate tapped on the flat board and in 3D: both of them in, on their filmed moves, every blow
landing on the other, then gone; his pick in Me; the places that show one picture; the still pictures where the moves can't be had; without a network, once seen."""
import asyncio, json, os, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1]; SHOTS = sys.argv[2] if len(sys.argv) > 2 else ""; fails = []
MATE = ["e2e4", "e7e5", "d1h5", "b8c6", "f1c4", "g8f6"]; TAKE = ["e2e4", "d7d5"]
SIZES = [("iPhone SE 1", 320, 568), ("iPhone 14", 390, 844), ("iPhone 14 on its side", 844, 390), ("iPad", 820, 1180), ("Android", 360, 725)]
STRIKES, HURTS = {"jab", "cross", "kick", "upper", "fly", "special"}, {"snap", "reel", "down"}
SHEETS_MAX_PX = 9_000_000                                   # the most their pictures may take at once (4 bytes a point: 36 MB)
POINT = """(s) => { const h = document.querySelector('#gm-board'); if (h.hasAttribute('data-3d')) return h.__point3d(s); const r = h.querySelector(`[data-sq="${s}"]`).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }"""
# the page keeps its own log of the pop-up: who came in, which moves each made, how far a blow was from the other when it landed, how much was read at once
WATCH = """async () => { const m = await import('./js/fightmoves.js'), log = window.__f = { kinds: '', in: 0, moved: {}, words: [], hits: 0, px: 0, gone: false }; let seen = null;
  const look = () => { const p = document.querySelector('.fight-pop'), st = p && p._stage;
    if (st && st !== seen) { seen = st; const hit = st.hit.bind(st); st.hit = (...a) => { log.hits++; return hit(...a); }; }
    if (st && st.running) { const i = st.info(); log.kinds = i.kinds.join(); log.filmed = i.filmed; log.in = Math.max(log.in, Math.min(...i.alpha)); log.gone = false; const w = p.querySelector('.f-say').textContent; if (w && !log.words.includes(w)) log.words.push(w);
      if (i.filmed) i.moves.forEach((x, k) => { if (x) (log.moved[i.kinds[k]] = log.moved[i.kinds[k]] || {})[x] = 1; }); }
    else if (log.in) log.gone = true;
    log.px = Math.max(log.px, m.kept().reduce((a, x) => a + x[1], 0)); requestAnimationFrame(look); }; look(); }"""
def say(ok, what, detail=""):
    print(("PASS  " if ok else "FAIL  ") + what + (f" — {detail}" if detail else ""), flush=True)
    if not ok: fails.append(what)
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        async def fresh(w, h, sw="block", **settings):
            ctx = await br.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, is_mobile=True, has_touch=True, service_workers=sw); pg = await ctx.new_page(); errs = []
            for host in ("lichess.org", "ntfy.sh", "0.peerjs.com"): await ctx.route(f"https://{host}/**", lambda r: r.abort())
            pg.on("pageerror", lambda e: errs.append((e.stack or str(e))[:300])); await pg.goto(BASE + "/#home"); await pg.wait_for_selector(".home-head")
            await pg.evaluate("(s) => localStorage.setItem('ilc-settings', JSON.stringify({ ...JSON.parse(localStorage.getItem('ilc-settings') || '{}'), quotes: 'off', ...s }))", settings); await pg.reload(); await pg.wait_for_selector(".home-head"); return ctx, pg, errs
        async def game(pg, moves, settle):
            await pg.evaluate("(m) => localStorage.setItem('ilc-current', JSON.stringify({ mode: 'computer', me: 'w', oppId: 'sf-1320', moves: m, startedAt: Date.now(), ladder: false }))", moves)
            await pg.goto(BASE + "/#home"); await pg.reload(); await pg.wait_for_timeout(400); await pg.goto(BASE + "/#game/resume"); await pg.wait_for_timeout(settle); await pg.evaluate(WATCH)
        async def tap(pg, *squares):
            for s in squares: x, y = await pg.evaluate(POINT, s); await pg.touchscreen.tap(x, y); await pg.wait_for_timeout(300)
        async def out(pg, ms=16000):
            for _ in range(ms // 200):
                f = await pg.evaluate("window.__f")
                if f["gone"]: break
                await pg.wait_for_timeout(200)
            return f
        for name, w, h in SIZES:                             # Home's pair
            ctx, pg, errs = await fresh(w, h); box = pg.locator(".duel").first; await box.scroll_into_view_if_needed(); await pg.wait_for_timeout(1500)
            d = await pg.evaluate("""() => { const b = document.querySelector('.duel'), st = b && b._stage; if (!st) return null; const i = st.info(), c = b.querySelector('canvas'), px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let lit = 0, edge = 0;
                for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (px[(y * c.width + x) * 4 + 3] > 200) { lit++; if (x < 2 || x > c.width - 4 || y < 2) edge++; }
                return { kinds: i.kinds.join(), filmed: i.filmed, running: i.running, frames: i.frames, lit, edge, wide: document.documentElement.scrollWidth - innerWidth }; }""")
            say(d and d["filmed"] and d["running"] and d["kinds"] == "brawler,android" and d["lit"] > 2000 and not d["edge"] and d["wide"] <= 0 and not errs, f"{name}: Home: the old master and the robot, in motion, whole on their stage", str(d) + "".join(errs[:1]))
            if SHOTS: await pg.screenshot(path=os.path.join(SHOTS, f"home_{w}.png"))
            await ctx.close()
        ctx, pg, errs = await fresh(390, 844); await pg.locator(".duel").first.scroll_into_view_if_needed(); seen = set()
        for _ in range(60):
            pair = await pg.evaluate("(() => { const b = document.querySelector('.duel'), st = b && b._stage; return st && st.L ? [b.dataset.pair, st.L.kind, st.R.kind] : null; })()")
            if pair and pair[0] == f"{pair[1]}-{pair[2]}": seen.add(pair[0])
            if len({k for x in seen for k in x.split("-")}) == 5: break
            await pg.wait_for_timeout(1500)
        say(len({k for x in seen for k in x.split("-")}) == 5 and not errs, "Home: all five take turns", str(sorted(seen))); await ctx.close()
        for view, settle in (("flat", 1200), ("3d", 3200)):  # a game against the computer
            for name, w, h in SIZES if view == "flat" else SIZES[1:3]:
                ctx, pg, errs = await fresh(w, h, boardView=view, fightPop="on"); await game(pg, TAKE, settle); await tap(pg, "e4", "d5")
                if SHOTS: await pg.wait_for_timeout(700); await pg.screenshot(path=os.path.join(SHOTS, f"take_{view}_{w}.png"))
                f = await out(pg); mine, his = set(f["moved"].get("brawler", {})), set(f["moved"].get("android", {}))
                say(f["filmed"] and f["kinds"] == "brawler,android" and f["in"] > .95 and mine & STRIKES and his & HURTS and f["hits"] and f["gone"] and f["px"] <= SHEETS_MAX_PX and any(x.startswith("Combo") for x in f["words"]) and not errs,
                    f"[{view}] {name}: a pawn taken: the old master strikes, the robot is hit, both go", json.dumps(f) + "".join(errs[:1]))
                await game(pg, MATE, settle); await tap(pg, "h5", "f7"); f = await out(pg)
                say(f["filmed"] and {"power"} <= set(f["moved"].get("brawler", {})) and "down" in f["moved"].get("android", {}) and "K.O.!" in f["words"] and not errs, f"[{view}] {name}: mate: he goes down, the winner lifts his arms", json.dumps(f["moved"]) + "".join(errs[:1])); await ctx.close()
        ctx, pg, errs = await fresh(390, 844); await pg.goto(BASE + "/#me"); await pg.wait_for_selector("#fme", state="attached"); names = await pg.evaluate("[...document.querySelectorAll('#fme option')].map((o) => o.textContent)")
        await pg.evaluate("document.querySelector('#fme').closest('details') && (document.querySelector('#fme').closest('details').open = true)"); await pg.locator("#fme").scroll_into_view_if_needed(); await pg.select_option("#fme", "ronin"); await pg.wait_for_timeout(300); await pg.goto(BASE + "/#home"); await pg.reload(); await pg.wait_for_timeout(2500)
        say(names[1:] == ["Old master", "Headband", "Hooded assassin", "Teal ninja", "Robot"] and (await pg.evaluate("document.querySelector('.duel')._stage.info().kinds[0]")) == "ronin" and not errs, "Me → Your fighter: the headband picked, and Home shows him", ", ".join(names)); await ctx.close()
        for name, w, h in SIZES:                             # the places with one picture
            ctx, pg, errs = await fresh(w, h); bad = []
            for where in ("ladder", "hardcore", "computer"):
                await pg.goto(BASE + "/#" + where); await pg.wait_for_timeout(1500)
                bad += await pg.evaluate("""(where) => [...document.querySelectorAll('img[src*="img/fighters/"]')].filter((i) => i.offsetParent).map((i) => { const r = i.getBoundingClientRect(), a = r.width / r.height, n = i.naturalWidth / i.naturalHeight, f = getComputedStyle(i).objectFit; return [where, i.src.split('/').pop(), !!i.naturalWidth, Math.abs(a - n) < .04 || f === 'contain' || f === 'cover']; }).filter((x) => !x[2] || !x[3])""", where)
                if SHOTS and w == 390: await pg.screenshot(path=os.path.join(SHOTS, f"{where}.png"))
            say(not bad and not errs, f"{name}: the Ladder, Hardcore and the map show him undistorted", str(bad) + "".join(errs[:1])); await ctx.close()
        ctx, pg, errs = await fresh(390, 844); await ctx.route("**/img/fighters/*/moves.json", lambda r: r.abort()); await pg.reload(); await pg.wait_for_timeout(2500); i = await pg.evaluate("document.querySelector('.duel')._stage.info()")
        say(not i["filmed"] and i["kinds"] == ["brawler", "android"] and i["frames"] > 5 and not errs, "their moves not to be had: the still pictures stand there and fight as before", str(i)); await ctx.close()
        ctx = await br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, service_workers="allow"); pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        await pg.goto(BASE + "/#home"); await pg.evaluate("navigator.serviceWorker.ready.then(() => 1)"); await pg.wait_for_timeout(1500); await pg.reload(); await pg.wait_for_timeout(9000); await ctx.set_offline(True); await pg.reload(); await pg.wait_for_timeout(3000)
        i = await pg.evaluate("(() => { const b = document.querySelector('.duel'); return b && b._stage ? b._stage.info() : null; })()"); say(i and i["filmed"] and i["frames"] > 5 and not errs, "without a network, once seen: they move all the same", str(i) + "".join(errs[:1])); await ctx.close()
    print("ALL PASS" if not fails else f"{len(fails)} FAILED"); sys.exit(bool(fails))
asyncio.run(main())
