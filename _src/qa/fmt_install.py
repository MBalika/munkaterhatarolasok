# fmt_install.py <fájl…> – a fmtjust kódrészlet beillesztése vagy frissítése: .js fájl végére fűzve, .html fájlban a </body> elé <script>-ben
import sys, re
SN=open('/home/claude/qa5/fmtjust.js',encoding='utf8').read().strip()
RX=re.compile(r"/\* fmtjust 2026-12-04.*?/\* /fmtjust \*/", re.S)
for p in sys.argv[1:]:
    s=open(p,encoding='utf8').read()
    if RX.search(s): s=RX.sub(lambda m: SN, s); how='frissítve'
    elif p.endswith('.js'): s=s.rstrip('\n')+'\n\n'+SN+'\n'; how='hozzáfűzve'
    else:
        i=s.rfind('</body>'); assert i>0, p
        s=s[:i]+'<script>\n'+SN+'\n</script>\n'+s[i:]; how='beillesztve'
    open(p,'w',encoding='utf8').write(s); print(p, how)
