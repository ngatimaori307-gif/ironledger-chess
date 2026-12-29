"""1.36.0 — the photograph in Home's door: the Library's own 3D room as this site draws it, with a player's books on the shelves (tools/reference/sample-games.json: made-up games), the lamps and the fire lit.
In the site folder: python3 -m http.server 8771, then python3 tools/door.py http://127.0.0.1:8771 (needs Playwright and Pillow) → img/rooms/library-door.webp"""
import asyncio, io, json, os, sys, time
from PIL import Image
from playwright.async_api import async_playwright
BASE = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "..", "img", "rooms", "library-door.webp")
W, H, SIDE = 1200, 1000, 900                                  # the window it is taken in, and the picture's width
def sample():
    d = json.load(open(os.path.join(HERE, "reference", "sample-games.json"), encoding="utf-8")); now = int(time.time() * 1000); games = [{**{k: v for k, v in g.items() if k != "ago"}, "at": now - g["ago"]} for g in d["games"]]
    return games, {str(games[int(i)]["at"]): r for i, r in d["reports"].items()}
async def main(fonts=None):
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); c = await b.new_context(viewport={"width": W, "height": H}, device_scale_factor=1.5, service_workers="block")
        if fonts: await fonts(c)
        pg = await c.new_page(); await pg.goto(BASE + "/#home"); await pg.evaluate("([g, r]) => { localStorage.setItem('ilc-games', JSON.stringify(g)); localStorage.setItem('ilc-reports', JSON.stringify(r)); }", list(sample())); await pg.reload(); await pg.wait_for_timeout(600)
        await pg.evaluate("location.hash = '#library'"); await pg.wait_for_function("() => { const h = document.querySelector('.lib-3d'); return h && h.lib; }", timeout=60000)
        await pg.evaluate("async () => { const L = document.querySelector('.lib-3d').lib; await L.walk(0); L.mood('tense'); await L.settled(); await new Promise((ok) => setTimeout(ok, 1500)); for (const q of ['.lbr-top', '.lbr-foot', '.lib-still']) document.querySelector(q).style.display = 'none'; }"); await pg.wait_for_timeout(600)
        shot = await pg.locator(".lib-3d canvas").screenshot(); await b.close(); im = Image.open(io.BytesIO(shot)).convert("RGB"); im = im.resize((SIDE, round(im.height * SIDE / im.width)), Image.LANCZOS); im.save(OUT, "WEBP", quality=82, method=6); print(OUT, im.size, os.path.getsize(OUT))
if __name__ == "__main__": asyncio.run(main())
