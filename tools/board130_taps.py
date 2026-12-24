"""1.30.0 — the new board tapped as he does, flat and 3D, at an iPhone's width (Playwright). In the site folder: python3 -m http.server 8771, then
python3 tools/board130_taps.py http://127.0.0.1:8771
Every control in Me is changed and its setting read back (1.29.0 shipped three that no longer saved: a comment had swallowed them)."""
import asyncio, json, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1]; fails = []
PROMO = ["e2e4", "d7d5", "e4d5", "c7c6", "d5c6", "g8f6", "c6b7", "f6d5"]; MATE = ["e2e4", "e7e5", "d1h5", "b8c6", "f1c4", "g8f6"]
def say(ok, what, detail=""):
    print(("PASS  " if ok else "FAIL  ") + what + (f" — {detail}" if detail else ""), flush=True)
    if not ok: fails.append(what)
POINT = """(s) => { const h = document.querySelector('#gm-board'); if (h.hasAttribute('data-3d')) return h.__point3d(s); const r = h.querySelector(`[data-sq="${s}"]`).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }"""
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        for view in ("flat", "3d"):
            ctx = await br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, service_workers="block", accept_downloads=True); pg = await ctx.new_page(); errs = []
            for host in ("lichess.org", "ntfy.sh", "0.peerjs.com"): await ctx.route(f"https://{host}/**", lambda r: r.abort())
            pg.on("pageerror", lambda e: errs.append((e.stack or str(e))[:400]))
            await pg.goto(BASE + "/#home"); await pg.wait_for_timeout(900)
            async def game(moves, **s):
                await pg.goto(BASE + "/#home"); await pg.wait_for_timeout(300)
                await pg.evaluate("""([m, s]) => { localStorage.setItem('ilc-settings', JSON.stringify({ ...JSON.parse(localStorage.getItem('ilc-settings') || '{}'), ...s }));
                  localStorage.setItem('ilc-current', JSON.stringify({ mode: 'computer', me: 'w', oppId: 'sf-1320', moves: m, startedAt: Date.now(), ladder: false })); }""", [moves, {"boardView": view, "fightPop": "off", "quotes": "off", **s}])
                await pg.reload(); await pg.wait_for_timeout(300); await pg.goto(BASE + "/#game/resume"); await pg.wait_for_timeout(2600 if view == "3d" else 1200)
            tap = lambda s: pg.evaluate(POINT, s)
            async def click(s): x, y = await tap(s); await pg.mouse.click(x, y); await pg.wait_for_timeout(250)
            moves = lambda: pg.evaluate("(document.querySelector('#gm-moves') || {}).innerText.replace(/\\s+/g, ' ')")
            await game(PROMO, autoQueen=False); on = await pg.evaluate("document.querySelector('#gm-board').hasAttribute('data-3d')"); say(on == (view == "3d"), f"[{view}] the board in the view asked for", str(on))
            before = await moves(); await click("b7"); await click("a8"); await pg.wait_for_timeout(300)
            q = await pg.evaluate("""() => { const h = document.querySelector('#gm-board').getBoundingClientRect(), b = [...document.querySelectorAll('.promo-btn')].map((x) => { const r = x.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return [x.title, Math.round(r.width), x.contains(t), r.left >= h.left - 1 && r.right <= h.right + 1 && r.top >= h.top - 1 && r.bottom <= h.bottom + 1]; }); return b; }""")
            say([x[0] for x in q] == ["Queen", "Knight", "Rook", "Bishop"] and all(x[1] >= 44 and x[2] and x[3] for x in q), f"[{view}] a promotion: four pieces on the square, a finger wide, on the board", json.dumps(q)); await pg.screenshot(path=f"/tmp/run/site_promo_{view}.png")
            x, y = await tap("g4"); await pg.mouse.click(x, y); await pg.wait_for_timeout(250); say(not await pg.locator(".promo").count() and await moves() == before, f"[{view}] a tap beside it takes the move back")
            await click("b7"); await click("a8"); await pg.locator(".promo-btn[title=Knight]").click(); await pg.wait_for_timeout(500); say("bxa8=N" in await moves(), f"[{view}] the knight tapped", (await moves())[-40:])
            await game(PROMO, autoQueen=True); await click("b7"); await click("a8"); await pg.wait_for_timeout(400); say("bxa8=Q" in await moves() and not await pg.locator(".promo").count(), f"[{view}] a queen without asking, once chosen")
            # hold and slide: an arrow; nothing played
            await game([], autoQueen=False); a, b = await tap("g1"), await tap("f3"); say(await pg.locator("#gm-say").is_visible(), f"[{view}] the opponent says a line at the start", await pg.inner_text("#gm-say"))
            tops = []
            for _ in range(12): tops.append(await pg.evaluate("Math.round(document.querySelector('#gm-board').getBoundingClientRect().top)")); await pg.wait_for_timeout(500)
            say(len(set(tops)) == 1 and await pg.locator("#gm-say").is_hidden(), f"[{view}] the line comes and goes and the board stays where it is", str(sorted(set(tops))))
            async def slide():
                await pg.mouse.move(*a); await pg.mouse.down(); await pg.wait_for_timeout(650)
                for i in range(1, 7): await pg.mouse.move(a[0] + (b[0] - a[0]) * i / 6, a[1] + (b[1] - a[1]) * i / 6); await pg.wait_for_timeout(25)
                await pg.mouse.up(); await pg.wait_for_timeout(250); return await pg.evaluate("document.querySelectorAll('.bd-marks > *').length")
            n1 = await slide(); n2 = await slide(); say(n1 > 0 and n2 == 0 and not (await moves()).strip(), f"[{view}] held and slid: an arrow, nothing played; again: gone", f"{n1} → {n2}")
            await pg.mouse.move(*a); await pg.mouse.down()
            for i in range(1, 7): await pg.mouse.move(a[0] + (b[0] - a[0]) * i / 6, a[1] + (b[1] - a[1]) * i / 6); await pg.wait_for_timeout(16)
            await pg.mouse.up(); await pg.wait_for_timeout(300); say("Nf3" in await moves(), f"[{view}] dragged at once: the move, as before", await moves())
            # a busy page: it hears nothing for 0.8 s after the finger comes down, and the whole drag is over by then
            await game(["e2e4", "e7e5"]); a, b = await tap("g1"), await tap("f3")
            await pg.evaluate("document.querySelector('#gm-board').addEventListener('pointerdown', () => { const t = performance.now(); while (performance.now() - t < 800) { /* busy */ } })")
            await pg.mouse.move(*a); sent = [asyncio.ensure_future(pg.mouse.down())]
            for i in range(1, 7): await asyncio.sleep(.03); sent.append(asyncio.ensure_future(pg.mouse.move(a[0] + (b[0] - a[0]) * i / 6, a[1] + (b[1] - a[1]) * i / 6)))
            await asyncio.sleep(.03); sent.append(asyncio.ensure_future(pg.mouse.up())); await asyncio.gather(*sent); await pg.wait_for_timeout(700)
            say("Nf3" in await moves() and not await pg.evaluate("document.querySelectorAll('.bd-marks > *').length"), f"[{view}] a drag while the page is busy: the move, not an arrow", await moves())
            await game([]); await click("g1"); await click("f3")
            # take back
            for _ in range(60):
                if await pg.evaluate("!document.querySelector('#gm-takeback').disabled"): break
                await pg.wait_for_timeout(250)
            got = await moves(); await pg.click("#gm-takeback"); await pg.wait_for_timeout(500); cur = await pg.evaluate("JSON.parse(localStorage.getItem('ilc-current'))")
            say(len(got.split()) == 3 and not (await moves()).strip() and cur["moves"] == [] and cur["takebacks"] == 1, f"[{view}] Take back: my move and the answer gone", f"{got} → {await moves()!r}")
            # a win: leaves, the plate, discs on both kings
            await game(MATE); await click("h5"); await click("f7"); leaves = 0
            for _ in range(12): leaves = max(leaves, await pg.locator(".gend-confetti").count()); await pg.wait_for_timeout(60)
            await pg.screenshot(path=f"/tmp/run/site_win_{view}.png"); await pg.wait_for_timeout(1800); end = await pg.evaluate("[document.querySelector('.gend-title').textContent, document.querySelectorAll('.gend-king:not([hidden])').length, document.querySelectorAll('.gend-confetti').length]")
            wide = []
            for w in (360, 390, 412): await pg.set_viewport_size({"width": w, "height": 780}); await pg.wait_for_timeout(300); wide.append(await pg.evaluate("document.documentElement.scrollWidth - innerWidth"))
            await pg.set_viewport_size({"width": 390, "height": 844}); say(max(wide) <= 0, f"[{view}] after a game nothing is wider than the screen", str(wide))
            say(end == ["Victory", 2, 0] and leaves == 1, f"[{view}] a win: Victory, a disc on each king, brass leaves once and gone", f"{end} · leaves {leaves}")
            await game(["e2e4"]); await pg.goto(BASE + "/#home"); await pg.wait_for_timeout(6000)      # left while the computer thinks
            say(not errs, f"[{view}] no page errors", "; ".join(errs[:3])); await ctx.close()
        # Me: every control saves
        ctx = await br.new_context(viewport={"width": 390, "height": 844}, service_workers="block", accept_downloads=True); pg = await ctx.new_page(); await pg.goto(BASE + "/#me"); await pg.wait_for_timeout(1500)
        dead = await pg.evaluate("""async () => { const out = [], read = () => localStorage.getItem('ilc-settings') || ''; const all = [...document.querySelectorAll('#view .switch input, #view .field select')];
          for (const e of all) { const a = read(); if (e.type === 'checkbox') e.checked = !e.checked; else e.selectedIndex = (e.selectedIndex + 1) % e.options.length; e.dispatchEvent(new Event('change', { bubbles: true })); await new Promise((k) => setTimeout(k, 20)); if (read() === a) out.push(e.id); }
          return [all.length, out]; }"""); say(dead[0] >= 20 and not dead[1], f"Me: every one of {dead[0]} controls saves what it is set to", str(dead[1]))
        await pg.evaluate("localStorage.setItem('ilc-games', JSON.stringify([{ at: 5, pgn: '1. e4', mine: 'win', mode: 'computer', opp: 'Tin Soldier · 1320' }]))"); await pg.reload(); await pg.wait_for_timeout(900)
        async with pg.expect_download() as d: await pg.click("#cp-save")
        path = await (await d.value).path(); await pg.evaluate("localStorage.setItem('ilc-games', JSON.stringify([{ at: 9, pgn: '1. d4', mine: 'loss', mode: 'computer', opp: 'Tin Soldier · 1320' }]))")
        await pg.set_input_files("#cp-file", path); await pg.wait_for_timeout(500); told = await pg.inner_text("#cp-say"); still = await pg.evaluate("JSON.parse(localStorage.getItem('ilc-games')).length"); await pg.click("#cp-open"); await pg.wait_for_timeout(300)
        n = await pg.evaluate("JSON.parse(localStorage.getItem('ilc-games')).map((g) => g.at)"); say("1 game" in told and still == 1 and n == [9, 5], "Me: a copy saved to a file, then brought back beside the games here", f"{told[:60]} · {n}")
        await pg.wait_for_timeout(2500); await pg.set_input_files("#cp-file", {"name": "x.json", "mimeType": "application/json", "buffer": b"{}"}); await pg.wait_for_timeout(400); say("isn't a copy" in await pg.inner_text("#cp-say"), "Me: another file is refused in plain words"); await pg.screenshot(path="/tmp/run/site_me.png")
        await br.close()
    print("ALL TAPS PASS" if not fails else f"{len(fails)} FAILED"); sys.exit(1 if fails else 0)
asyncio.run(main())
