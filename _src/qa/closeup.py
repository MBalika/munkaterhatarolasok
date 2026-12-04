#!/usr/bin/env python3
"""Közeli kép szabad kamerával: closeup.py <html> <out_prefix> <BPM> "<ütem> x,y,z tx,ty,tz fov" ...  (a feliratréteg elrejtve)"""
import asyncio, sys, os
from playwright.async_api import async_playwright
html = os.path.abspath(sys.argv[1]); pref = sys.argv[2]; BEAT = 60 / float(sys.argv[3])
jobs = [a.split() for a in sys.argv[4:]]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 1920, 'height': 1080}); pg.set_default_timeout(180000)
        pg.on('pageerror', lambda e: print('PAGEERR', str(e)[:400]))
        await pg.goto('file://' + html + '?render'); await pg.wait_for_function('window.ready === true || window.initError', timeout=180000)
        for i, j in enumerate(jobs):
            t = float(j[0]) * 4 * BEAT; pos = j[1]; tgt = j[2]; fov = j[3] if len(j) > 3 else '40'
            await pg.evaluate(f'window.renderAt({t})')
            await pg.evaluate(f"""(() => {{ const R = window.R, c = R.camera; c.position.set({pos}); c.fov = {fov}; c.updateProjectionMatrix(); c.lookAt({tgt}); const o = document.getElementById('c2d'); if (o) o.style.visibility = 'hidden'; R.composer.render(); }})()""")
            await pg.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            await pg.screenshot(path=f'{pref}_{i:02d}.jpg', quality=85, type='jpeg'); print('ok', j)
        await b.close()
asyncio.run(main())
