#!/bin/bash
# fmt_all.sh – a fmtjust kódrészlet frissítése és újraépítés minden appban (magyar + angol)
I=/home/claude/inv; Q=/home/claude/qa5
ok(){ grep -E "hiányzó|nem készült|elcsúszott|rror|található" | cut -c1-200; }
cp $Q/fmtjust.js $I/melyalapozasok/_src/src/js/fmtjust.js; cp $Q/fmtjust.js $I/sikalapokaterohatasok/_src/src/js/fmtjust.js
python3 $Q/fmt_install.py $I/sikalapoktervezese/_src/js/core.js $I/kedvezotlen-altalaj/_src/src/js/guard.js $I/vedekezesakarossullyedesekellen/src/guard.js $I/geotechnika-bemutato/_src/guard.js $I/sikalapokallekonysagvizsgalata/src/app.js $I/BME-Alapozas/_src/app.js $I/BME-Alapozas/_src/ar-labor/guard.js $I/BME-Alapozas/helyszinelok/index.html $I/BME-Alapozas/tippelj/index.html $I/BME-Alapozas/telek/index.html $I/talajfelderites/index.html $I/sikalapok-sullyedesszamitasa/index.html $I/sikalapok-teherbirasszamitasa/index.html $I/cfa-colop-3d/index.html $I/cfa-colop-3d/ar/index.html $I/cfa-colop-3d/scene.html | grep -vc frissítve
for r in melyalapozasok sikalapokaterohatasok sikalapoktervezese kedvezotlen-altalaj; do (cd $I/$r; echo "== $r"; python3 _src/build.py 2>&1 | ok) & done; wait
for r in vedekezesakarossullyedesekellen sikalapokallekonysagvizsgalata; do (cd $I/$r; echo "== $r"; python3 build.py 2>&1 | ok) & done
(cd $I/geotechnika-bemutato; python3 _src/build.py >/dev/null 2>&1; python3 _src/ar-labor/build.py 2>&1 | ok)
(cd $I/BME-Alapozas; python3 _src/build.py 2>&1 | ok; python3 _src/build_sub.py 2>&1 | ok; python3 _src/ar-labor/build.py 2>&1 | ok; python3 _src/allvagydol/build.py 2>&1 | ok)
wait
(cd $I/sikalapok-sullyedesszamitasa && python3 i18n/build_en.py 2>&1 | ok) & (cd $I/sikalapok-teherbirasszamitasa && python3 _i18n/build_en.py 2>&1 | ok) & (cd $I/talajfelderites && python3 _i18n/build_en.py 2>&1 | ok) & (cd $I/cfa-colop-3d/i18n && python3 build_en.py 2>&1 | ok)
wait; echo kész
