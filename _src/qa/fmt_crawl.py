# crawl.py <url> <out_prefix> [width] – fejezetenként friss lap: (1) nem sorkizárt, legalább háromsoros szövegblokkok, (2) a hiányzó kotróképek pózai
import asyncio, sys, json, collections
from playwright.async_api import async_playwright
url=sys.argv[1]; out=sys.argv[2]; W=int(sys.argv[3]) if len(sys.argv)>3 else 1440; TABS=sys.argv[4] if len(sys.argv)>4 else ''
JS="""()=>{ const out=[]; const seen=new Set(); const w=document.createTreeWalker(document.querySelector('main')||document.body,NodeFilter.SHOW_TEXT); let n;
 while((n=w.nextNode())){ if(!n.nodeValue.trim()) continue; let el=n.parentElement; if(!el||el.closest('svg,script,style,button,select,option,code,pre,table,nav,header,.vcard,.ytc,.ytm')) continue;
  while(el && getComputedStyle(el).display.startsWith('inline')) el=el.parentElement; if(!el||seen.has(el)||!el.offsetParent) continue; seen.add(el);
  const r=document.createRange(); r.selectNodeContents(el); const tops=[]; for(const q of r.getClientRects()){ if(!q.width||!q.height) continue; if(!tops.some(t=>Math.abs(t-q.top)<q.height*0.6)) tops.push(q.top);} let kl=0; const L=(e)=>{const r=document.createRange(); r.selectNodeContents(e); const t=[]; for(const q of r.getClientRects()){ if(!q.width||!q.height) continue; if(!t.some(x=>Math.abs(x-q.top)<q.height*0.6)) t.push(q.top);} return t.length;};
  for(const c of el.children){ const d=getComputedStyle(c); if(c.tagName==='BR'||d.display.startsWith('inline')||d.display==='none'||d.display==='contents'||d.position==='absolute') continue; kl+=L(c); }
  if(tops.length-kl<3) continue; { const c0=getComputedStyle(el); const lh0=parseFloat(c0.lineHeight)||parseFloat(c0.fontSize)*1.4; if(el.offsetHeight<lh0*2.5) continue; } if(el.matches('h1,h2,h3,h4,h5,h6,label,summary,dt')||el.closest('label')||parseInt(getComputedStyle(el).fontWeight)>=600||parseFloat(getComputedStyle(el).fontSize)>=22) continue;
  const cs=getComputedStyle(el); if(cs.textAlign==='justify') continue;
  const sig=(e)=>e.tagName.toLowerCase()+(e.className&&typeof e.className==='string'?'.'+e.className.trim().split(/\\s+/).join('.'):'');
  out.push([sig(el.parentElement)+' > '+sig(el), cs.textAlign, tops.length, el.textContent.replace(/[\\u00ad\\u2060]/g,'').slice(0,50)]); }
 return out; }"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        async def newpage():
            pg=await b.new_page(viewport={'width':W,'height':1000})
            await pg.route('**/*', lambda r: r.abort() if ('/video/' in r.request.url or r.request.resource_type in ('media',) or not r.request.url.startswith('http://localhost')) else r.continue_())
            return pg
        agg=collections.OrderedDict(); need={}; crashed=[]; ids=['*']
        pg=await newpage(); pg.set_default_timeout(30000); await pg.add_init_script("window.__churn={};addEventListener('DOMContentLoaded',()=>{const last=new WeakMap();new MutationObserver(rs=>{for(const r of rs){const e=r.target.nodeType===1?r.target:r.target.parentElement;if(!e||e.closest('svg'))continue;const t=e.textContent;if(last.get(e)===t){const A=e.closest('[data-w],[data-widget],[data-proc],[id]');const k=(A&&A!==e?(A.dataset.w||A.dataset.widget||A.dataset.proc||A.id)+' ':'')+e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\\s+/).join('.'):'');window.__churn[k]=(window.__churn[k]||0)+1;}last.set(e,t);}}).observe(document.body,{childList:true,characterData:true,subtree:true});});"); await pg.goto(url, wait_until='domcontentloaded'); await pg.wait_for_timeout(4000)
        nt=await pg.evaluate("(s)=>s?document.querySelectorAll(s).length:0", TABS); H=0
        for ti in range(max(1,nt)):
            if nt:
                await pg.evaluate("([s,i])=>document.querySelectorAll(s)[i].click()", [TABS,ti]); await pg.wait_for_timeout(900)
            H=await pg.evaluate("()=>document.documentElement.scrollHeight"); y=0
            while y<H:
                await pg.evaluate("(y)=>window.scrollTo(0,y)", y); await pg.wait_for_timeout(110); y+=800; H=await pg.evaluate("()=>document.documentElement.scrollHeight")
            await pg.wait_for_timeout(1500)
            for _ in range(40):
                if not await pg.evaluate("()=>window.__fmtJustBusy"): break
                await pg.wait_for_timeout(250)
            await pg.wait_for_timeout(700)
            for sg,ta,n,tx in await pg.evaluate(JS):
                k=(sg,ta); agg.setdefault(k,[0,'',tx,n]); agg[k][0]+=1
        for q in await pg.evaluate("()=>Object.values(window.__excNeed||{})"): need[q['key']]=q
        ch=await pg.evaluate('()=>window.__churn'); ch=sorted([(v,k) for k,v in ch.items() if v>=25], reverse=True)[:12]
        print('magasság',H,'| ismételt írás:',ch)
        json.dump(list(need.values()), open(out+'_need.json','w'))
        with open(out+'_just.txt','w') as f:
            f.write(f"fejezet {len(ids)} hiba {crashed}\n")
            for (sg,ta),(c,cid,tx,n) in sorted(agg.items(), key=lambda kv:-kv[1][0]): f.write(f"{c:3d} {ta:7s} {cid:12s} {sg[:95]} | {tx}\n")
        print('fejezet',len(ids),'póz',len(need),'nem sorkizárt fajta',len(agg),'hiba',crashed)
        await b.close()
asyncio.run(main())
