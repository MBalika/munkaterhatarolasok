#!/usr/bin/env python3
"""A videóoldalak (video/NN.html, video/en/NN.html) hangfájl-hivatkozásához verziót ír: "NN.mp3?v=<md5>".

Így egy új zene után a böngésző nem a gyorsítótárban lévő régi MP3-at játssza le.
Az import_videos.py a végén magától futtatja; az angol videók bemásolása után külön kell:
    python3 _src/tools/version_media.py
Többször futtatva is ugyanazt adja.
"""
import hashlib, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
VID = ROOT / 'video'
RX = re.compile(r'"((?:\.\./)?)(\d\d)\.mp3(?:\?v=[0-9a-f]+)?"')


def run():
    cache, n = {}, 0
    for f in sorted(list(VID.glob('*.html')) + list((VID / 'en').glob('*.html'))):
        s = f.read_text(encoding='utf-8')

        def rep(m):
            nn = m.group(2)
            mp3 = VID / f'{nn}.mp3'
            if not mp3.exists():
                return m.group(0)
            if nn not in cache:
                cache[nn] = hashlib.md5(mp3.read_bytes()).hexdigest()[:8]
            return f'"{m.group(1)}{nn}.mp3?v={cache[nn]}"'

        t = RX.sub(rep, s)
        if t != s:
            f.write_text(t, encoding='utf-8')
            n += 1
    print('version_media:', n, 'videóoldal frissítve')


if __name__ == '__main__':
    run()
