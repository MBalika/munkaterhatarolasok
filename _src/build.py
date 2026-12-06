#!/usr/bin/env python3
"""Összeállítja a ../index.html-t (magyar) és a ../en.html-t (angol, Vercel cleanUrls → /en):
src/index.src.html + src/chapters/*.html (névsorrendben) + beágyazott CSS + esbuild-del csomagolt JS (three.js is benne).
Használat:  cd _src && npm install && (cd i18n && npm install) && python3 build.py
            python3 build.py catalog  → a fordítandó szövegek munkalapja (i18n/ws.tsv)

Fejlesztői (részleges) build – nem írja felül az index.html-t, csak magyar:
  BUILD_ID=ducolas MODULES=ch_ducolas CHAPTERS=02,03 python3 build.py   →  ../dev-ducolas.html
  (MODULES: a betöltendő fejezetmodulok vesszővel; CHAPTERS: a chapters/ fájlnév-előtagjai)

Az angol változat a magyar forrásból készül: az i18n/apply.mjs a fordítási egységeket (HTML-szövegek, attribútumok,
JS-karakterláncok – a BME-videók adatai is, src/js/data.js) az i18n/en_*.tsv párjai szerint cseréli (.en/), és abból
épül az en.html. Ha a magyar szöveg változik és nincs hozzá fordítás, az angol build leáll (a hiányzók: i18n/missing.tsv).
A magyar forrásba az angolhoz szükséges kapcsokat (EN jelző, nyelvváltó, angol tördelési szabályok) az i18n/prep_hu.py teszi bele.
"""
def _bxt(h):  # dobozcímek középre (formázás skill) – boxtitle.inc.html a build.py mellett (a Mélyalapozások appból)
    import pathlib as _p
    s = (_p.Path(__file__).resolve().parent / 'boxtitle.inc.html').read_text(encoding='utf-8')
    return h if 'id="bxt-js"' in h else h.replace('</head>', s + '</head>', 1)
VA = '<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments);};</script><script defer src="/_vercel/insights/script.js"></script>\n'
def _kp(h):  # frissítéskor ugyanott marad az oldal (közös keep-pos.js, a <head> elején)
    import pathlib as _p
    js = (_p.Path(__file__).resolve().parent / 'src' / 'keep-pos.min.js').read_text(encoding='utf-8')
    return h if '/*keep-pos*/' in h else h.replace('<head>', '<head>\n<script>' + js + '</script>', 1)
def _va(h):  # Vercel Web Analytics (látogatottság-mérés) – a buildnek kell beszúrnia, különben újraépítéskor elveszik
    return h if '/_vercel/insights/script.js' in h else h.replace('</head>', VA + '</head>', 1)
import json, os, subprocess, sys, pathlib, re, shutil, glob
os.environ['ATTRS'] = 'data-sub,data-title,data-kick,data-tag,data-note,data-caps'   # a widgetek címei, alcímei, a videókártyák feliratai is fordítandók

R = pathlib.Path(__file__).resolve().parent
os.chdir(R)
SRC = R / 'src'
I18N = R / 'i18n'
BID = os.environ.get('BUILD_ID', '')
MODS = [m for m in os.environ.get('MODULES', '').split(',') if m]
CHS = [c for c in os.environ.get('CHAPTERS', '').split(',') if c]
SITE = 'https://munkaterhatarolasok.vercel.app'
ALT = f'<link rel="alternate" hreflang="hu" href="{SITE}/">\n<link rel="alternate" hreflang="en" href="{SITE}/en">\n<link rel="alternate" hreflang="x-default" href="{SITE}/">\n'
REDIR = "<script>/*nyelv*/try{if(localStorage.getItem('alap-lang')==='en'&&!/[?&]hu\\b/.test(location.search))location.replace('en'+location.hash)}catch(e){}</script>\n"
# az angolul is elérhető tananyagok: az angol oldal ezek /en változatára mutat
EN_SITES = ['bme-alapozas', 'talajfelderites', 'sikalapoktervezese', 'sikalapok-teherbirasszamitasa', 'sikalapokallekonysagvizsgalata',
            'sikalapok-sullyedesszamitasa', 'vedekezesakarossullyedesekellen', 'kedvezotlen-altalaj', 'sikalapokaterohatasok', 'melyalapozasok']
POST = []   # (részlet, csere) a kész angol HTML-ben – ahol a fordítókészlet nem elég
META = {
  'hu': ('Munkatérhatárolások',
         'Interaktív tananyag a munkatérhatárolásokról: dúcolás, berlini dúcolat, szádfal, cölöpfal, jet-grouting- és zagyfal, '
         'talajszegezés, talajhorgony, csőtámasz, top-down, fagyasztott fal – animációs videókkal, a BME Építőmérnöki Kar technológiai bemutató videóival, kalkulátorokkal, 3D gödörtervezővel, kvízekkel.',
         'interaktív tananyag', 'hu'),
  'en-GB': ('Excavation support',
            'Interactive learning module on excavation support: trench shoring, soldier pile walls, sheet pile walls, pile walls, jet grout and slurry walls, '
            'soil nailing, ground anchors, steel struts, top-down construction, frozen walls – with animated videos, the technology demonstration videos of the BME Faculty of Civil Engineering, calculators, a 3D excavation designer and quizzes.',
            'interactive learning module', 'en-gb'),
}


def _vidv():  # a videók verziója (VID_V): a video/ és img/thumb/ fájlok tartalmából – új videó után magától változik, a böngésző nem a régit mutatja
    import hashlib
    hh = hashlib.md5()
    for p in sorted(list((R.parent / 'video').glob('*.html')) + list((R.parent / 'video' / 'en').glob('*.html')) + list((R.parent / 'img' / 'thumb').rglob('*.jpg')) + list((R.parent / 'img' / 'pallo').glob('*.jpg')) + list((R.parent / 'img' / 'tabla').glob('*.jpg')) + list((R.parent / 'img' / 'szeles').glob('*.jpg')) + list((R.parent / 'img' / 'megtam').glob('*.jpg')) + list((R.parent / 'img' / 'yt').rglob('*.jpg'))):
        hh.update(str(p.relative_to(R.parent)).encode()); hh.update(p.read_bytes())
    return hh.hexdigest()[:8]


def build(src, lang, outname):
    entry = f'{src}/js/main.js'
    if BID:
        main = (src / 'js' / 'main.js').read_text(encoding='utf-8')
        lines = [l for l in main.splitlines() if not (l.startswith("import './") and l[len("import './"):].split('.js')[0] not in MODS)]
        (src / 'js' / f'_dev_{BID}.js').write_text('\n'.join(lines) + '\n', encoding='utf-8')
        entry = f'{src}/js/_dev_{BID}.js'
    outjs = f'dist/app{"-" + BID if BID else ""}{"-en" if lang != "hu" else ""}.js'
    r = subprocess.run(['npx', 'esbuild', entry, '--bundle', '--format=iife', '--minify', '--target=es2019',
                        '--outfile=' + outjs, '--log-level=warning', '--legal-comments=none'], capture_output=True, text=True)
    if r.returncode:
        print(r.stderr); sys.exit(1)
    if r.stderr.strip():
        print(r.stderr)

    css = (R / 'src' / 'fonts.css').read_text(encoding='utf-8') + (src / 'style.css').read_text(encoding='utf-8') + ''.join('\n/* ' + p.name + ' */\n' + p.read_text(encoding='utf-8') for p in sorted((src / 'css').glob('*.css')))
    body = (src / 'index.src.html').read_text(encoding='utf-8')
    chapters = ''.join((p.read_text(encoding='utf-8') + '\n') for p in sorted((src / 'chapters').glob('*.html')) if not CHS or any(p.name.startswith(c) for c in CHS))
    body = body.replace('<!--CHAPTERS-->', chapters)
    if lang != 'hu':   # a nyelvváltó a magyar oldalra mutat
        a = 'id="langSw" href="en" hreflang="en" lang="en"'; assert body.count(a) == 1
        body = body.replace(a, 'id="langSw" href="./" hreflang="hu" lang="hu"')
    js = (R / outjs).read_text(encoding='utf-8').replace('</script', '<\\/script')
    js = js.replace('__VID_V__', _vidv())

    TITLE, DESC, OGS, HY = META[lang]
    # saját tárhelyről kiszolgált betűk (fonts/ – @fontsource csomagokból), nincs Google Fonts hívás
    fonts = ('<link rel="preload" href="fonts/barlow-condensed-latin-800-normal.woff2" as="font" type="font/woff2" crossorigin>'
             '<link rel="preload" href="fonts/inter-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>')
    icon = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 34 34'%3E%3Crect width='34' height='34' rx='8' fill='%231d2024'/%3E"
            "%3Cpath d='M5 11h7v17h10V11h7' fill='none' stroke='%23f0a33a' stroke-width='2.6' stroke-linejoin='round'/%3E"
            "%3Cpath d='M12 15h10M12 21h10' stroke='%23cfc9bc' stroke-width='2.2'/%3E%3C/svg%3E")
    # elválasztás (Hyphenopoly 6, saját tárhelyről; a GUARD a hyphenators.hu / en-gb függvényt használja)
    hyph = ('<script src="vendor/hyphenopoly/Hyphenopoly_Loader.js"></script>\n'
            '<script>Hyphenopoly.config({ require: { "' + HY + '": "FORCEHYPHENOPOLY" }, setup: { hide: "none", selectors: { ".hyphenate": { minWordLength: 6, compound: "auto" } } } });</script>')
    theme_boot = ("<script>try{var t=localStorage.getItem('mt-theme');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t}catch(e){}</script>")
    html = f'''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{TITLE}</title>
<meta name="description" content="{DESC}">
<meta name="theme-color" content="#15171a">
<meta property="og:title" content="{TITLE} – {OGS}">
<meta property="og:description" content="{DESC}">
<meta property="og:image" content="img/thumb/{'en/01' if lang != 'hu' else '08'}.jpg">
<link rel="icon" href="{icon}">
{ALT if not BID else ''}{REDIR if lang == 'hu' and not BID else ''}{theme_boot}
{fonts}
{hyph}
<style>
{css}
</style>
</head>
<body>
{body}
<script>{js}</script>
</body>
</html>
'''
    if lang != 'hu':
        for x, y in POST: assert html.count(x) == 1, x; html = html.replace(x, y)
        for s in EN_SITES: html = re.sub(rf'https://{s}\.vercel\.app/?(#[\w-]+)?(?=["\'`])', lambda m, s=s: f'https://{s}.vercel.app/en' + (m.group(1) or ''), html)
    (R.parent / outname).write_text(_kp(_va(_bxt(html))), encoding='utf-8')
    print(outname, len(html) // 1024, 'KB')


FILES = ['index.src.html', *[f'chapters/{p.name}' for p in sorted((SRC / 'chapters').glob('*.html'))], *[f'js/{p.name}' for p in sorted((SRC / 'js').glob('*.js')) if not p.name.startswith('_dev_')]]
if sys.argv[1:2] == ['catalog']:
    r = subprocess.run(['node', str(I18N / 'worksheet.mjs'), str(SRC), *FILES], capture_output=True, text=True)
    (I18N / 'ws.tsv').write_text(r.stdout, encoding='utf-8'); print(r.stdout.count('\n'), 'egység → i18n/ws.tsv', r.stderr[-500:]); sys.exit(0)

build(SRC, 'hu', f'dev-{BID}.html' if BID else 'index.html')
if BID: sys.exit(0)

# ---- angol változat ----
EN = R / '.en'; shutil.rmtree(EN, ignore_errors=True); (EN / 'js').mkdir(parents=True); (EN / 'chapters').mkdir()
shutil.copy(SRC / 'style.css', EN / 'style.css'); (EN / 'css').mkdir()
for p in (SRC / 'css').glob('*.css'): shutil.copy(p, EN / 'css' / p.name)
tsv = ','.join(sorted(glob.glob(str(I18N / 'en_*.tsv'))))
if not tsv: sys.exit('nincs fordítás (i18n/en_*.tsv)')
r = subprocess.run(['node', str(I18N / 'apply.mjs'), str(SRC), str(EN), tsv, *FILES], capture_output=True, text=True, cwd=I18N,
                   env={**os.environ, 'STRICT': '1', 'NUMFIX': '1'})
print(r.stdout.strip())
if r.returncode:
    print(r.stderr[-2500:]); sys.exit('Az angol változat nem készült el (a hiányzók: i18n/missing.tsv).')
if (I18N / 'missing.tsv').exists(): (I18N / 'missing.tsv').unlink()
# tizedesvessző → pont: a HTML-szövegben (címkék között) és a JS-literálokban (acorn); tg → tan
for f in FILES:
    p = EN / f; t = p.read_text(encoding='utf-8')
    if f.endswith('.html'):
        t = re.sub(r'>([^<]*)<', lambda m: '>' + re.sub(r'(?<=\d),(?=\d)', '.', re.sub(r'\btg(?=[  ][αδφ\d(]|²)', 'tan', m.group(1))) + '<', t)
        p.write_text(t, encoding='utf-8')
r = subprocess.run(['node', str(I18N / 'numfix_js.mjs'), *[str(EN / f) for f in FILES if f.endswith('.js')]], capture_output=True, text=True, env={**os.environ, 'MODULE': '1'})
print(r.stdout.strip().replace('\n', ' · '))
if r.returncode: print(r.stderr); sys.exit(1)
for f in FILES:
    if f.endswith('.js'):
        p = EN / f; t = p.read_text(encoding='utf-8'); t = re.sub(r'\btg(?=[  ][αδφ$\d(]|²)', 'tan', t); t = re.sub(r'\bctg(?=[  ][αδφ$\d(]|²)', 'cot', t); p.write_text(t, encoding='utf-8')
# az angol oldalon a BME-videók helyett azok eredeti angol változatai (Geotech Project csatorna) – i18n/yt_en.json;
# amelyiknek nincs angol változata, az marad, „in Hungarian” jelzéssel
YE = json.loads((I18N / 'yt_en.json').read_text(encoding='utf-8'))
p = EN / 'js' / 'data.js'; t = p.read_text(encoding='utf-8')
def _yt(m):
    hu, d = m.group(1), json.loads(m.group(2)); e = YE['videos'].get(hu)
    if e: d.update({k: e[k] for k in ('title', 'dur', 'playlist', 'list', 'caps')}); d['ch'] = YE['channel']; hu = e['id']
    else: d['note'] = 'in Hungarian'
    return f'  "{hu}": {json.dumps(d, ensure_ascii=False)},'
t, nyt = re.subn(r'^  "([A-Za-z0-9_-]{11})": (\{.*\}),$', _yt, t, flags=re.M); p.write_text(t, encoding='utf-8')
SWAP = {**{hu: e['id'] for hu, e in YE['videos'].items()}, **YE['lists']}
rx = re.compile('|'.join(map(re.escape, SWAP))); nsw = 0
for p in [*(EN / 'js').glob('*.js'), *(EN / 'chapters').glob('*.html'), *EN.glob('*.html')]:
    t = p.read_text(encoding='utf-8'); t2, k = rx.subn(lambda m: SWAP[m.group(0)], t)
    if k: p.write_text(t2, encoding='utf-8'); nsw += k
print('YouTube-adatsor:', nyt, '· cserélt hivatkozás:', nsw)
build(EN, 'en-GB', 'en.html')
