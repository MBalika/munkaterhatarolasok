import sys, os, asyncio, json
from playwright.async_api import async_playwright
# state.py <page> <width> <jobs.json>   jobs: [[out, selector, js, wait_ms], …]  (js: a `w` változó a widget gyökere)
async def main():
    url, W = sys.argv[1], int(sys.argv[2]); jobs = json.load(open(sys.argv[3]))
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': W, 'height': 1500})
        pg.on('pageerror', lambda e: print('E', str(e)[:400]))
        await pg.goto(url); await pg.wait_for_timeout(2000); cur = None
        for out, sel, js, wait in jobs:
            el = pg.locator(sel).first
            if sel != cur:
                for _ in range(12):
                    await el.evaluate("e => e.scrollIntoView({block: 'start'})"); await pg.wait_for_timeout(1000)
                    if await el.evaluate("e => e.children.length > 0 && Math.abs(e.getBoundingClientRect().y) < 120"): break
                await pg.wait_for_timeout(9000); cur = sel
            if js: await el.evaluate("(w, js) => { const S = (i, v) => { const r = w.querySelectorAll('input[type=range]')[i]; r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); }; const B = (t) => { [...w.querySelectorAll('button, label, .seg *')].find((b) => b.textContent.trim().startsWith(t)).click(); }; const C = (i) => w.querySelectorAll('input[type=checkbox]')[i].click(); eval(js); }", js)
            await pg.wait_for_timeout(wait)
            await el.evaluate("e => e.scrollIntoView({block: 'start'})"); await pg.wait_for_timeout(400)
            t = el.locator(os.environ.get('INNER', '.pz3d')).first; bb = await t.bounding_box()
            await pg.screenshot(path=out, type='jpeg', quality=80, clip={'x': bb['x'], 'y': bb['y'], 'width': bb['width'], 'height': bb['height']}, timeout=90000)
        await b.close()
asyncio.run(main())
