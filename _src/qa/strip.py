import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for W, url, out in [(1440, 'index.html', 'sp_hu.jpg'), (1440, 'en.html', 'sp_en.jpg'), (390, 'index.html', 'sp_m.jpg')]:
            pg = await b.new_page(viewport={'width': W, 'height': 1100}); pg.on('pageerror', lambda e: print('E', str(e)[:300]))
            await pg.goto(f'http://localhost:8850/{url}#megtamasztas'); await pg.wait_for_timeout(2000)
            el = pg.locator('#statika').first
            for _ in range(8):
                await el.evaluate("e => e.scrollIntoView({block: 'start'})"); await pg.wait_for_timeout(800)
            await pg.wait_for_timeout(1500)
            await pg.screenshot(path=out, type='jpeg', quality=78)
            print(W, await pg.evaluate("() => { const s = document.querySelector('[data-fig=statikaVaz]'); return [s.scrollWidth, s.clientWidth, document.documentElement.scrollWidth, innerWidth]; }"))
            await pg.close()
        await b.close()
asyncio.run(main())
