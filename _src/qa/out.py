import sys, json, asyncio
from playwright.async_api import async_playwright
# a fal-labor kijelzői és lábjegyzete: out.py <url> <szélesség> <kimenet> <js>
async def main():
    url, W, out, js = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4]
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': W, 'height': 1700}); pg.on('pageerror', lambda e: print('E', str(e)[:300]))
        await pg.goto(url); await pg.wait_for_timeout(2000); el = pg.locator('[data-w=fallabor]').first
        for _ in range(12):
            await el.evaluate("e => e.scrollIntoView({block: 'start'})"); await pg.wait_for_timeout(900)
            if await el.evaluate("e => e.children.length > 0 && Math.abs(e.getBoundingClientRect().y) < 120"): break
        await pg.wait_for_timeout(3000)
        await el.evaluate("(w, js) => { const S = (i, v) => { const r = w.querySelectorAll('input[type=range]')[i]; r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); }; const B = (t) => [...w.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith(t)).click(); eval(js); }", js)
        await pg.wait_for_timeout(6000); await el.evaluate("e => e.scrollIntoView({block: 'start'})"); await pg.wait_for_timeout(500)
        bb = await el.bounding_box(); await pg.screenshot(path=out, type='jpeg', quality=78, clip={'x': bb['x'], 'y': max(0, bb['y']), 'width': bb['width'], 'height': min(bb['height'], 1690)})
        await b.close()
asyncio.run(main())
