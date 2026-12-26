"""1.33.0 — run: python3 -m http.server 8771 (in the site folder), then python3 tools/legends133_taps.py http://127.0.0.1:8771 (needs Playwright). The Hall of Legends tapped as he taps, at an iPhone's
sizes: from Play and from the map; every shelf; a name found; a player on his plinth; his strength, my colour, Play; a move of mine and his answer on the board; the game carried on from Home."""
import asyncio, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1]; fails = []; SIZES = [("iPhone SE 1", 320, 568), ("iPhone SE 3", 375, 667), ("iPhone 14", 390, 844), ("iPhone 15 Pro Max", 430, 932), ("SE 1 on its side", 568, 320), ("SE 3 on its side", 667, 375), ("on its side", 844, 390), ("iPad", 820, 1180)]
# the map, one land: every rating's box, and the boxes of the buttons over the map with the words under them
MARKS = """() => { const q = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, seen = (e) => !!e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== "hidden";
  const tools = [...document.querySelectorAll(".wm-tool")].filter(seen).map((e) => { const b = e.querySelector("b"), r = q(e), n = seen(b) ? q(b) : r; return [e.textContent.trim(), Math.min(r[0], n[0]), r[1], Math.max(r[2], n[2]), Math.max(r[3], n[3])]; }), title = q(document.querySelector(".wm-title"));
  const marks = [...document.querySelectorAll(".wm-flag")].map((s) => [s.getAttribute("aria-label"), s.querySelector("i")]).filter(([, i]) => seen(i)).map(([n, i]) => [n, ...q(i)]), over = (a, b) => Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 2 && Math.min(a[4], b[4]) - Math.max(a[2], b[2]) > 2;
  return { land: document.querySelector(".wm-name b").textContent, n: marks.length, hid: marks.flatMap((m) => [...tools, ["the name", ...title]].filter((t) => over(m, t)).map((t) => m[0] + " under " + t[0])), clash: tools.filter((t) => over(t, ["the name", ...title])).map((t) => t[0]), out: tools.filter((t) => t[1] < 0 || t[3] > innerWidth).map((t) => t[0]) }; }"""
def say(ok, what, more=""):
    print(("PASS  " if ok else "FAIL  ") + what + (f" — {more}" if more else ""), flush=True)
    if not ok: fails.append(what)
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch()
        for name, w, h in SIZES:
            ctx = await br.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, is_mobile=True, has_touch=True); await ctx.route("https://lichess.org/**", lambda r: r.abort()); pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
            await pg.goto(BASE + "/#play"); await pg.wait_for_selector(".room"); await pg.wait_for_timeout(700); t = pg.locator('.thing[href="#legends"]'); await t.scroll_into_view_if_needed(); await t.tap(); await pg.wait_for_selector(".gh-man")
            n = await pg.evaluate("[document.querySelectorAll('.gh-man .medal').length, document.querySelectorAll('.gh-era').length, document.documentElement.scrollWidth - innerWidth]"); say(n[0] >= 120 and n[1] == 6 and n[2] <= 0, f"{name}: from Play to the hall, everyone on a shelf, nothing wider than the phone", str(n))
            await pg.locator(".gh-find").fill("capab"); await pg.wait_for_timeout(200); left = await pg.evaluate("[...document.querySelectorAll('.gh-man')].filter((e) => e.offsetParent).map((e) => e.dataset.great)"); await pg.locator('[data-great="capablanca"]').tap(); await pg.wait_for_selector(".gh-plinth:not([hidden])"); await pg.wait_for_timeout(500)
            box = await pg.evaluate("(() => { const r = document.querySelector('.gh-in').getBoundingClientRect(), b = [...document.querySelectorAll('.gh-in button, .gh-in select')].filter((e) => e.getBoundingClientRect().height < 40).length; return [r.left >= -1, r.right <= innerWidth + 1, r.bottom <= innerHeight + 1, b]; })()"); text = await pg.inner_text(".gh-in")
            say(left == ["capablanca"] and box == [True, True, True, 0] and "World Champion 1921" in text and "Against 1.e4" in text, f"{name}: found by name; his plinth inside the phone, every button a finger high", f"{left} {box}")
            await pg.locator('.gh-in [data-at="mine"]').tap(); await pg.locator('.gh-in [data-side="w"]').tap(); on = await pg.evaluate("[...document.querySelectorAll('.gh-in [aria-pressed=\"true\"]')].map((e) => e.dataset.at || e.dataset.side)"); await pg.locator(".gh-play").tap(); await pg.wait_for_function("location.hash === '#game/resume'"); await pg.wait_for_timeout(2600)
            cur = await pg.evaluate("JSON.parse(localStorage.getItem('ilc-current')).oppId"); who = await pg.inner_text(".gm-who"); say(on == ["mine", "w"] and cur == "lg-capablanca-1200" and "Capablanca" in who and "simulation" in who, f"{name}: my level and White; the game is against him, called a simulation", f"{cur} · {who}")
            if name in ("iPhone 14", "iPad"):
                b = await pg.locator("#gm-board").bounding_box(); sq = lambda f, r: (b["x"] + (f + .5) * b["width"] / 8, b["y"] + (7.5 - r) * b["height"] / 8); await pg.touchscreen.tap(*sq(4, 1)); await pg.wait_for_timeout(300); await pg.touchscreen.tap(*sq(4, 3))
                await pg.wait_for_function("(JSON.parse(localStorage.getItem('ilc-current')) || { moves: [] }).moves.length === 2", timeout=90000); mv = await pg.evaluate("JSON.parse(localStorage.getItem('ilc-current')).moves"); face = await pg.locator("#gm-face .medal").count(); said = await pg.evaluate("(() => { const s = document.querySelector('#gm-say'); return !!s && !s.hidden && !!s.textContent; })()")
                say(mv[0] == "e2e4" and mv[1] in ("e7e5", "c7c5", "e7e6", "c7c6", "d7d6") and face == 1 and not said, f"{name}: he answers with an opening of his own, his medal beside the board, no words put in his mouth", str(mv))
                await pg.goto(BASE + "/#home"); await pg.wait_for_timeout(700); say("José Raúl Capablanca" in await pg.inner_text("main"), f"{name}: Home names him in Carry On")
            await pg.goto(BASE + "/#computer"); await pg.wait_for_selector('.wm-top a[href="#legends"]'); await pg.wait_for_timeout(900); hit = await pg.evaluate("[...document.querySelectorAll('.wm-tool')].map((e) => { const r = e.getBoundingClientRect(), q = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!q && e.contains(q); })"); say(hit == [True, True, True], f"{name}: the map's three buttons, none on top of another", str(hit)); seen = []
            for _ in range(6): seen.append(await pg.evaluate(MARKS)); await pg.locator('[data-step="1"]').tap(); await pg.wait_for_timeout(1100)
            say(len({x["land"] for x in seen}) == 6 and sum(x["n"] for x in seen) >= 61 and not any(x["hid"] or x["clash"] or x["out"] for x in seen), f"{name}: land after land, nobody's rating under a button", str([x for x in seen if x["hid"] or x["clash"] or x["out"]] or sum(x["n"] for x in seen))); await pg.locator('.wm-top a[href="#legends"]').tap(); await pg.wait_for_timeout(700); say(await pg.evaluate("location.hash") == "#legends", f"{name}: and from the map's button")
            say(not errs, f"{name}: no page errors", "; ".join(errs[:2])); await ctx.close()
        await br.close()
    print("ALL PASS" if not fails else f"{len(fails)} FAILED"); sys.exit(bool(fails))
asyncio.run(main())
