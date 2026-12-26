"""1.29.0 — run: python3 -m http.server 8771 (in the site folder), then python3 tools/screen_sweep.py http://127.0.0.1:8771 (needs Playwright).
Every screen of his dad's site at 360 × 725 (and Train's new ones), flat and 3D board setting: page errors, failed modules, a sideways
scroll wider than the screen. Two seeded games so Me, Profile, the book and My openings have something."""
import asyncio, json, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1]
GAMES = [{"pgn": "1. e4 e5 2. Nf3 Nc6 3. Bb5 a6", "me": "w", "mine": "win", "at": 1700000000000, "mode": "computer", "opp": "Rusty Hinge · 800", "result": "1-0", "why": "checkmate", "moves": 6},
         {"pgn": "1. e4 e5 2. Nf3 Nf6 3. Nxe5", "me": "w", "mine": "loss", "at": 1700000100000, "mode": "computer", "opp": "Rusty Hinge · 800", "result": "0-1", "why": "you resigned", "moves": 5}]
ROUTES = ["home", "play", "computer", "computer/list", "legends", "campaign", "vault", "ladder", "hardcore", "duel", "friend", "me", "profile", "train", "train/mistakes", "train/openings",
          "train/puzzles", "train/endgames", "train/endgames:lucena", "train/analyse", "train/blind", "library"]
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); bad = []
        for view in ("flat", "3d"):
            ctx = await br.new_context(viewport={"width": 360, "height": 725}, device_scale_factor=2)
            await ctx.route("https://lichess.org/**", lambda r: r.abort())
            await ctx.add_init_script("if (!localStorage.getItem('ilc-games')) localStorage.setItem('ilc-games', " + json.dumps(json.dumps(GAMES)) + ");"
                                      "localStorage.setItem('ilc-settings', JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('ilc-settings') || '{}'), { boardView: '" + view + "' })))")
            pg = await ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
            pg.on("console", lambda m: errs.append("console: " + m.text[:160]) if m.type == "error" and "ERR_TUNNEL" not in m.text and "ERR_FAILED" not in m.text and "net::" not in m.text else None)
            for r in ROUTES:
                errs.clear()
                await pg.goto(BASE + "/#" + r); await pg.wait_for_timeout(1800)
                wide = await pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1 ? document.documentElement.scrollWidth : 0")
                if errs or wide: bad.append({"view": view, "route": r, "errors": errs[:3], "wider": wide})
            await ctx.close()
        print(json.dumps(bad, indent=1) if bad else "ALL SCREENS CLEAN (flat and 3D)"); await br.close()
asyncio.run(main())
