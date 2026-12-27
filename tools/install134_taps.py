"""1.34.0 — run: python3 -m http.server 8771 (in the site folder), then python3 tools/install134_taps.py http://127.0.0.1:8771 (needs Playwright). The card that puts the app on the Home Screen: on an iPhone and an iPad the taps one by one, on
Android one button that asks the browser's own question once; Not now puts it away on Home and Me keeps it; from the Home Screen, and where the browser has nothing to offer, there is none."""
import asyncio, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1]; fails = []
SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1"
IPAD = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15"      # an iPad says it is a Mac; its fingers give it away
ANDROID = "Mozilla/5.0 (Linux; Android 16; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36"
SIZES = [("iPhone SE 1", SAFARI, 320, 568), ("iPhone 14", SAFARI, 390, 844), ("iPhone 15 Pro Max", SAFARI, 430, 932), ("iPhone 14 on its side", SAFARI, 844, 390), ("iPad", IPAD, 820, 1180), ("Android", ANDROID, 360, 725)]
OFFER = """() => { const e = new Event("beforeinstallprompt", { cancelable: true }); e.prompt = () => { window.__asked = (window.__asked || 0) + 1; }; e.userChoice = Promise.resolve({ outcome: "accepted" }); dispatchEvent(e); return e.defaultPrevented; }"""
CARD = """(at) => { const el = document.querySelector(at), c = el && el.querySelector(".in-card"); if (!c || el.hidden) return null; const r = c.getBoundingClientRect(); return { steps: c.querySelectorAll(".in-steps li").length, words: c.innerText.replace(/\\s+/g, " "),
  small: [...c.querySelectorAll("button")].filter((b) => b.getBoundingClientRect().height < 44).length, out: r.left < 0 || r.right > innerWidth + .5, wide: document.documentElement.scrollWidth - innerWidth }; }"""
def say(ok, what, more=""):
    print(("PASS  " if ok else "FAIL  ") + what + (f" — {more}" if more else ""), flush=True)
    if not ok: fails.append(what)
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch()
        async def fresh(ua, w, h, home=False):
            ctx = await br.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, is_mobile=True, has_touch=True, user_agent=ua, service_workers="block"); await ctx.route("https://lichess.org/**", lambda r: r.abort())
            if ua == IPAD: await ctx.add_init_script("Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 })")
            if home: await ctx.add_init_script("Object.defineProperty(navigator, 'standalone', { get: () => true })")
            pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:200])); await pg.goto(BASE + "/#home"); await pg.wait_for_selector(".home-head"); await pg.wait_for_timeout(700); return ctx, pg, errs
        for name, ua, w, h in SIZES:
            ctx, pg, errs = await fresh(ua, w, h); droid = ua == ANDROID; card = await pg.evaluate(CARD, ".home-install")
            if droid:
                none, held = card is None, await pg.evaluate(OFFER); card = await pg.evaluate(CARD, ".home-install"); say(none and held and card and card["steps"] == 0 and "Install" in card["words"] and not card["small"] and not card["out"] and card["wide"] <= 0, f"{name}: nothing until the browser offers; then one button", str(card))
                await pg.locator('.home-install [data-in="go"]').scroll_into_view_if_needed(); await pg.locator('.home-install [data-in="go"]').tap(); await pg.wait_for_timeout(300); say(await pg.evaluate("window.__asked") == 1 and await pg.evaluate(CARD, ".home-install") is None, f"{name}: the browser's own question, asked once")
                await pg.reload(); await pg.wait_for_selector(".home-head"); await pg.wait_for_timeout(500); await pg.evaluate(OFFER)
            else: say(card and card["steps"] == 4 and "Tap Share" in card["words"] and "three dots" in card["words"] and "Add to Home Screen" in card["words"] and not card["small"] and not card["out"] and card["wide"] <= 0, f"{name}: the taps, one by one", str(card))
            b = pg.locator('.home-install [data-in="no"]'); await b.scroll_into_view_if_needed(); await b.tap(); gone = await pg.evaluate(CARD, ".home-install"); await pg.reload(); await pg.wait_for_selector(".home-head"); await pg.wait_for_timeout(500)
            if droid: await pg.evaluate(OFFER)
            still = await pg.evaluate(CARD, ".home-install"); await pg.evaluate("location.hash = '#me'"); await pg.wait_for_selector(".me-install", state="attached"); await pg.wait_for_timeout(500); me = await pg.evaluate(CARD, ".me-install")
            say(gone is None and still is None and me and "Not now" not in me["words"] and not me["out"] and me["wide"] <= 0, f"{name}: Not now puts it away on Home, and Me keeps it", str(me)); say(not errs, f"{name}: no page errors", "; ".join(errs[:2])); await ctx.close()
        ctx, pg, errs = await fresh(SAFARI, 390, 844, home=True); one = await pg.evaluate(CARD, ".home-install"); await pg.evaluate("location.hash = '#me'"); await pg.wait_for_selector(".me-install", state="attached"); await pg.wait_for_timeout(500)
        say(one is None and await pg.evaluate(CARD, ".me-install") is None and not errs, "opened from the Home Screen: no card anywhere"); await ctx.close()
        ctx, pg, errs = await fresh("Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0", 1200, 800); say(await pg.evaluate(CARD, ".home-install") is None and not errs, "a browser with nothing to offer: no card"); await ctx.close(); await br.close()
    print("ALL PASS" if not fails else f"{len(fails)} FAILED"); sys.exit(bool(fails))
asyncio.run(main())
