import sys, os, asyncio
from playwright.async_api import async_playwright
# wshot.py <page> <out_prefix> <width> selector...   (env: WAIT ms, INNER selector, VH viewport height)
WAIT = int(os.environ.get('WAIT', '2500')); INNER = os.environ.get('INNER'); VH = int(os.environ.get('VH', '1500'))
async def main():
    url, pfx, W = sys.argv[1], sys.argv[2], int(sys.argv[3]); sels = sys.argv[4:]
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': W, 'height': VH})
        pg.on('pageerror', lambda e: print('E', str(e)[:400]))
        await pg.goto(url); await pg.wait_for_timeout(2000)
        for i, s in enumerate(sels):
            el = pg.locator(s).first
            for _ in range(12):
                await el.evaluate("e => e.scrollIntoView({block: 'start'})"); await pg.wait_for_timeout(1000)
                if await el.evaluate("e => e.children.length > 0 && Math.abs(e.getBoundingClientRect().y) < 120"): break
            await pg.wait_for_timeout(WAIT)
            await el.evaluate("e => e.scrollIntoView({block: 'start'})"); await pg.wait_for_timeout(600)
            t = el.locator(INNER).first if INNER else el
            bb = await t.bounding_box()
            await pg.screenshot(path=f'{pfx}_{i}.jpg', type='jpeg', quality=80, clip={'x': max(0, bb['x']), 'y': max(0, bb['y']), 'width': min(W, bb['width']), 'height': min(bb['height'], VH - max(0, bb['y']))}, timeout=90000)
        await b.close()
asyncio.run(main())
