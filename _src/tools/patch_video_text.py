#!/usr/bin/env python3
"""Szövegcsere egy kész (csomagolt) videó-HTML-ben, újraépítés nélkül – a kép és az időzítés változatlan marad.

A csomagolt kódban az ékezetes betűk escape-elve vannak („f\\xF6ld”, „\\u2013”), ezért a magyar szöveget
ugyanígy alakítjuk át, és pontosan egyszer kell előfordulnia (különben hibával leáll).
Használat:  python3 patch_video_text.py <video.html> <cserék.tsv>     (tsv: régi<TAB>új, soronként)
"""
import sys, pathlib


def esc(s):
    out = []
    for ch in s:
        c = ord(ch)
        if c < 128:
            out.append(ch)
        elif c < 256:
            out.append('\\x%02X' % c)
        else:
            out.append('\\u%04X' % c)
    return ''.join(out)


def patch(path, pairs):
    p = pathlib.Path(path)
    s = p.read_text(encoding='utf-8')
    for a, b in pairs:
        ea, eb = esc(a), esc(b)
        k = s.count(ea)
        if k != 1:
            sys.exit(f'{p.name}: „{a}” {k}× fordul elő (1 kellene)')
        s = s.replace(ea, eb)
    p.write_text(s, encoding='utf-8')
    print(p.name, len(pairs), 'csere')


if __name__ == '__main__':
    rows = [l.rstrip('\n').split('\t') for l in open(sys.argv[2], encoding='utf-8') if l.strip() and not l.startswith('#')]
    patch(sys.argv[1], [(r[0], r[1]) for r in rows])
