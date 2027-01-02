"""1.37.0, by tapping: two phones with this app. One adds the other by the link it sends, they become friends, a game of one minute, a draw asked for and not taken, one app shut and opened again, a resignation;
the game in both lists; the whole map without its medallions; the app's own question before a game is left.
    python3 tools/fake_post.py 8771 &      python3 -m http.server 8780 &      python3 tools/friends137_taps.py [pictures' folder]"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright
BASE, OUT = "http://127.0.0.1:8780/", sys.argv[1] if len(sys.argv) > 1 else ""; ROADS = json.dumps([f"ws://127.0.0.1:8771/{x}" for x in "abc"])
UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1"; done = []
def say(ok, what, more=""): done.append(ok); print("PASS" if ok else "FAIL", what, f"— {more}" if more else "", flush=True)
async def phone(br, name, w=390, h=844):
    ctx = await br.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, has_touch=True, is_mobile=True, user_agent=UA, service_workers="block")
    for host in ("lichess.org", "ntfy.sh", "0.peerjs.com", "fonts.googleapis.com", "fonts.gstatic.com"): await ctx.route(f"https://{host}/**", lambda r: r.abort())
    await ctx.add_init_script(f"if (!localStorage.getItem('il-post')) {{ localStorage.setItem('il-post', {json.dumps(ROADS)}); localStorage.setItem('ilc-settings', JSON.stringify({{ name: {json.dumps(name)} }})); }}")
    pg = await ctx.new_page(); pg.errs = []; pg.on("pageerror", lambda e: pg.errs.append(str(e)) if "localStorage" not in str(e) else None); pg.who = name; return pg
async def holds(pg, js, ms=12000):
    for _ in range(ms // 50):
        if await pg.evaluate(js): return True
        await pg.wait_for_timeout(50)
    raise RuntimeError(f"{pg.who}: waited for {js[:140]}")
async def sq(pg, *squares):
    for s in squares:
        r = await pg.evaluate("(s) => { const r = document.querySelector(`#gm-board [data-sq='${s}']`).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }", s); await pg.touchscreen.tap(*r); await pg.wait_for_timeout(150)
async def shot(pg, n):
    if OUT: await pg.screenshot(path=os.path.join(OUT, f"{n}_{pg.who}.png"))
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(); A, B = await phone(br, "Dad"), await phone(br, "Kahu", 375, 667)
        await B.goto(BASE + "#friend"); await B.wait_for_selector(".fr-code"); code = (await B.inner_text(".fr-code")).replace("-", ""); await B.wait_for_timeout(700)
        await A.goto(BASE + f"#add={code}"); await A.wait_for_selector(".ask.sure"); await A.wait_for_timeout(420); await shot(A, "1link"); await A.locator('.ask.sure [data-a="y"]').tap(); await B.wait_for_selector(".ask.sure"); await B.wait_for_timeout(420); await shot(B, "2asks"); await B.locator('.ask.sure [data-a="y"]').tap()
        await A.wait_for_selector('[data-do="challenge"]'); say(True, "a friend's link, a yes on each phone, and they are friends", code)
        await A.locator('[data-do="challenge"]').tap(); await A.wait_for_timeout(420); await A.locator('.ask.sure input[value="60+0"] + span').tap(); await A.locator('.ask.sure input[value="w"] + span').tap(); await shot(A, "3times"); await A.locator('.ask.sure [data-a="y"]').tap(); await B.wait_for_selector(".ask.sure"); await B.wait_for_timeout(420); words = await B.inner_text(".ask.sure"); await B.locator('.ask.sure [data-a="y"]').tap()
        for pg in (A, B): await pg.wait_for_selector("#gm-board [data-sq]")
        say("1 minute" in words and "You play Black" in words, "a challenge says its time and his colour", words.replace("\n", " "))
        for i, (pg, o, a, b) in enumerate([(A, B, "e2", "e4"), (B, A, "e7", "e5"), (A, B, "g1", "f3"), (B, A, "b8", "c6")], 1): await sq(pg, a, b); await holds(o, f"document.querySelectorAll('#gm-moves .gm-san').length === {i}")
        await A.wait_for_timeout(1300); clocks = await A.evaluate("[...document.querySelectorAll('.gm-clock')].map((e) => [e.textContent, e.classList.contains('run')])"); say(clocks[1][1] and not clocks[0][1] and clocks[1][0] != "1:00", "the clock of the one to move goes, on both plates", json.dumps(clocks)); await shot(A, "4clock")
        await A.locator("#gm-draw").tap(); await B.wait_for_selector(".ask.sure"); await B.wait_for_timeout(420); await B.locator('.ask.sure [data-a="n"]').tap(); await holds(A, "document.querySelector('#gm-note').textContent.includes('rather play on')"); say(True, "a draw asked for, and the answer")
        here = await B.evaluate("location.hash"); await B.goto("about:blank"); await sq(A, "f1", "b5"); await A.wait_for_timeout(600); await B.goto(BASE); await B.wait_for_selector(".hm-friend", timeout=15000); say("Your move against Dad" in await B.inner_text(".hm-friend"), "the app shut, a move meanwhile: Home says it", (await B.inner_text(".hm-friend")).replace("\n", " ")); await shot(B, "5home")
        await B.locator(".hm-friend").tap(); await B.wait_for_selector("#gm-board [data-sq]"); await holds(B, "document.querySelectorAll('#gm-moves .gm-san').length === 5"); say(await B.evaluate("location.hash") == here, "and a tap is the board, with that move on it")
        await B.locator("#gm-resign").tap(); await B.wait_for_timeout(250); await B.locator("#gm-resign").tap(); await holds(A, "!document.querySelector('#gm-end').hidden"); await A.wait_for_timeout(700); await shot(A, "6over"); rows = [await pg.evaluate("(JSON.parse(localStorage.getItem('ilc-games') || '[]')[0] || {})") for pg in (A, B)]
        say(rows[0].get("mine") == "win" and rows[1].get("mine") == "loss" and "%clk" in rows[0]["pgn"] and "TimeControl \"60+0\"" in rows[0]["pgn"], "resigned: once in each one's games, with the times", f"{rows[0].get('why')} / {rows[1].get('why')}")
        await A.evaluate("location.hash = '#computer'"); await A.wait_for_selector("[data-whole]"); await A.wait_for_timeout(900); await A.locator("[data-whole]").tap(); await A.wait_for_timeout(1300); pins = await A.evaluate("[...document.querySelectorAll('.wm-pin')].map((e) => [e.innerText.replace(/\\n/g, ' '), !!e.querySelector('.emb, img'), getComputedStyle(e.querySelector('b')).backgroundColor])"); say(len(pins) == 6 and not any(x[1] for x in pins) and all("0, 0, 0, 0" in x[2] for x in pins), "the whole map: names on the land, no medallion and no plate", "; ".join(x[0] for x in pins)); await shot(A, "7map")
        await A.locator(".wm-pin").first.tap(); await A.wait_for_timeout(900); await A.locator(".wm-play").tap(); await A.wait_for_selector("#gm-board [data-sq]"); await A.wait_for_timeout(2400); white = await A.evaluate("document.querySelector('#gm-state').textContent.startsWith('Your move')"); await sq(A, *(("e2", "e4") if white else ())); await A.wait_for_timeout(1600); await A.evaluate("location.hash = '#computer'"); await A.wait_for_selector(".wm-play"); await A.wait_for_timeout(700); await A.locator(".wm-play").tap(); await A.wait_for_timeout(600); q = await A.query_selector(".ask.sure"); say(bool(q), "another game asks first, on the app's own plate", (await q.inner_text()).replace("\n", " ") if q else ""); await shot(A, "8sure")
        if q: await A.locator('.ask.sure [data-a="n"]').tap(); await A.wait_for_timeout(300); say(await A.evaluate("location.hash") == "#computer" and not await A.query_selector(".ask.sure"), "No: he stays, and his game with him")
        say(not A.errs and not B.errs, "no page error", str((A.errs + B.errs)[:2]) if A.errs or B.errs else ""); await br.close()
    print("ALL PASS" if all(done) else "SOMETHING FAILED"); sys.exit(0 if all(done) else 1)
asyncio.run(main())
