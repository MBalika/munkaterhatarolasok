import asyncio, sys
from playwright.async_api import async_playwright
# sec.py <url> <szélesség> <kimenet> <kezdő szelektor> <záró szelektor>  – a két elem közötti rész képe
async def main():
    url, W, out, a, b = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4], sys.argv[5]
    async with async_playwright() as p:
        br = await p.chromium.launch()
        pg = await br.new_page(viewport={'width': W, 'height': 1000}); pg.on('pageerror', lambda e: print('E', str(e)[:300]))
        await pg.goto(url); await pg.wait_for_timeout(2000)
        for _ in range(8):
            await pg.locator(a).first.evaluate("e => e.scrollIntoView({block: 'start'})"); await pg.wait_for_timeout(700)
        y0 = await pg.locator(a).first.evaluate("e => e.getBoundingClientRect().top + scrollY"); y1 = await pg.locator(b).first.evaluate("e => e.getBoundingClientRect().top + scrollY")
        await pg.set_viewport_size({'width': W, 'height': int(min(4200, y1 - y0 + 40))}); await pg.evaluate('y => scrollTo(0, y)', y0 - 10); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=out, type='jpeg', quality=80); print(W, int(y1 - y0), await pg.evaluate('() => document.documentElement.scrollWidth'))
        await br.close()
asyncio.run(main())
