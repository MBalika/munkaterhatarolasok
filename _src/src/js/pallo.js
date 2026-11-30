// Pallózási módok lépésről lépésre (2.3) – 3D-s jelenet a Munkatérhatárolás v2 videók készletével (video/pallo.html):
// metszet az árok elején, mögötte az árok; két dúcsor; a kotró az árok tengelyében, hosszirányban emel ki; munkások pontos fogással.
// A widget a léptetővel a beágyazott 3D-lejátszót vezérli (postMessage { type: 'pz', t }); a jelenet forrása: …/mt2/videos/w_pallo.
import { register, shell, seg, h, onTheme, EN } from './core.js';
import { stepper } from './ch_ducolas.js';

export const PALL = {
  a: {
    cond: '<b>Feltétel: m₀ ≥ H</b> – a gödör a teljes mélységig kiemelhető megtámasztás nélkül (kötött talaj, talajvíz felett).', m0: 3.4, n: 5, off: 0,
    texts: [
      'Kiemelés a teljes mélységig. A kotró az árok tengelyében, a kiemelés frontja mögött áll, és hosszirányban, maga felé húzva emeli ki a talajt; a kiemelt talajt oldalra, a depóniára rakja – a depónia és az árok széle között legalább 0,5 m szabad sáv marad. Ez csak azért tehető meg, mert H &lt; m₀: a függőleges talajfal rövid ideig megáll.',
      'A pallókat a terepről egyesével leengedik, és függőlegesen a talajfalakhoz állítják; a felső végük kb. 20 cm-rel a terep fölé ér, hogy ne pereghessen be talaj. Kötött talajban hézagos pallózás is lehet – kb. minden második palló elmarad.',
      'A pallókra merőlegesen, vízszintesen elhelyezik az összefogó hevedereket – 3,0 m mélységnél két sorban, egyenletesen elosztva (0,75 és 2,25 m mélyen).',
      'A hevedereket gömbfa dúcokkal szembetámasztják, és keményfa ékpárral kiékelik; a dúcot dúckapocs rögzíti. A dúcállások az árok hosszában kb. 1,6 m-enként követik egymást.',
      'Csőfektetés: homokágy, majd a kotró az árok mellől a csövet (KG DN 300, 1,0 m) két dúcállás között engedi le, és a legalsó dúcsor alatt a lefektetett cső tokjába tolják – a teher alatt nincs ember. Utána rétegenként tömörítve visszatöltenek, a dúcolatot alulról felfelé bontják.',
    ],
  },
  b: {
    cond: '<b>Feltétel: H &gt; m₀</b> – m₀ számottevő (pl. ~1 m), de kisebb a tervezett mélységnél.', m0: 1.0, n: 7, off: 5,
    texts: [
      'Kiemelés az első lépcsőben, m₀ ≈ 1 m mélységig – a kotró az árok tengelyében áll, és hosszirányban emel ki.',
      'Beállítják a teljes hosszú (3,2 m) pallókat: az alsó végük a lépcső fenekén áll, a felső részük – mindegyiké – messze a terep fölé nyúlik. Rájuk kerül az első heveder- és dúcsor (0,75 m).',
      'A következő lépcső kiemelése: újabb ~1 m a pallók alsó vége alatt.',
      'A hevedereket ideiglenes oszlopokkal alátámasztják, a dúcok ékeit meglazítják, és a pallókat <b>egyesével leengedik</b> (utánhajtják) az új fenékig – a terepen álló munkás vezeti őket. Utána újra kiékelnek.',
      'A harmadik lépcső kiemelése a végső mélységig.',
      'Ismét alátámasztás, dúclazítás és leengedés – a pallók felső vége most kb. 20 cm-rel a terep fölött van. Lejjebb bekerül a második heveder- és dúcsor (2,25 m).',
      'Csőfektetés: a csövet két dúcállás között engedik le, és a legalsó dúcsor alatt a tokba tolják.',
    ],
  },
  c: {
    cond: '<b>Feltétel: H ≫ m₀</b>, és m₀ csak deciméter nagyságrendű (pl. 0,6 m).', m0: 0.6, n: 6, off: 12,
    texts: [
      'm₀ ≈ 0,6 m mélységig kiemelnek, a falra vízszintes pallókat (deszkákat) raknak, függőleges hevederrel fogják le, és kidúcolják.',
      'Újabb 0,6 m-es mélyítés, alá újabb vízszintes pallók. A régi hevederek mellé hosszabb, a teljes eddigi mélységet átfogó új függőleges hevederek kerülnek; kidúcolják őket, majd a régieket kiveszik.',
      'Ugyanez a 3. lépcsőben: új, hosszabb hevedergeneráció, a régi kikerül.',
      'A 4. lépcső – a pallók hossza nincs korlátozva, és nem rongálódnak, mert nem verik őket.',
      'Az 5. lépcsővel elérjük a végső mélységet; a végső függőleges hevederek két dúcsorral (0,75 és 2,25 m) feszülnek egymásnak.',
      'Csőfektetés: a csövet két dúcállás között engedik le, és a legalsó dúcsor alatt a tokba tolják. A módszer lassú, sok kézi munkát igényel – cserébe deciméteres m₀ mellett is biztonságos.',
    ],
  },
  d: {
    cond: '<b>Feltétel: m₀ = 0</b> – kohézió nélküli szemcsés talaj (finom homok, kavics), még látszólagos kohézió sincs: a fal egy pillanatig sem áll meg.', m0: 0, n: 6, off: 18,
    texts: [
      'A függőleges acélpallókat (csatornapallókat) a kiemelés <b>előtt</b> leverik, levibrálják – itt az árok mellett álló kotróra szerelt rázófejjel. Fából nem készülhet: a verést nem bírná.',
      'Az első lépcső kiemelése (~1 m) a pallók védelmében – a kotró az árok tengelyében, hosszirányban emel ki.',
      'Első heveder- és dúcsor (0,75 m): acél U-heveder és csavarorsós acéldúc.',
      'Kiemelés 2,5 m-ig, és a második heveder- és dúcsor (2,25 m).',
      'Kiemelés a végső mélységig: a pallók vége mindig legalább 30 cm-rel a talajban marad – így a talaj nem tud alattuk befolyni.',
      'Csőfektetés: a csövet két dúcállás között engedik le, és a legalsó dúcsor alatt a tokba tolják.',
    ],
  },
};

/* ================================================================ a widget: léptető + beágyazott 3D-lejátszó */
const BAR = 3.0;   // egy lépés a jelenetben 3 s
register('duc-pallozas', (root) => {
  const { ctrls, viz } = shell(root, { out: false });
  const mode = seg(ctrls, { label: 'Pallózási mód', vert: true, options: [{ v: 'a', t: 'a) Állított pallózás' }, { v: 'b', t: 'b) Utánhajtott pallózás' }, { v: 'c', t: 'c) Vízszintes pallózás, lépcsős mélyítés' }, { v: 'd', t: 'd) Előrevert pallózás' }], value: 'a' });
  const cond = h('div', { class: 'dc-cond' });
  ctrls.append(cond);
  const box = h('div', { class: 'pz3d', style: 'position:relative;width:100%;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:#c9c2b4' });
  const load = h('div', { class: 'pz3d-load', style: 'position:absolute;inset:0;display:grid;place-items:center;font:600 14px/1.3 Inter,system-ui,sans-serif;color:#3b3833;text-align:center;padding:0 16px' }, '3D-jelenet betöltése…');
  box.append(load);
  viz.append(box);
  const stepBox = h('div', {});
  viz.append(stepBox);
  let cur = 'a', want = 0, fr = null, ready = false;
  const send = () => { if (ready && fr && fr.contentWindow) fr.contentWindow.postMessage({ type: 'pz', t: want }, '*'); };
  const draw = (s) => { want = (PALL[cur].off + Math.min(s, PALL[cur].n - 0.003)) * BAR; send(); };   // a mód utolsó pillanata ne essen át a következő mód elejére
  addEventListener('message', (e) => { if (fr && e.source === fr.contentWindow && e.data && e.data.type === 'pz-ready') { ready = true; load.remove(); send(); } });
  const mount = () => {
    if (fr) return;
    fr = h('iframe', { src: `video/pallo.html?w&lang=${EN ? 'en' : 'hu'}&v=__VID_V__&t=${want}`, title: EN ? 'Trench shoring methods – 3D' : 'Pallózási módok – 3D', loading: 'eager', style: 'position:absolute;inset:0;width:100%;height:100%;border:0;display:block' });
    box.append(fr);
  };
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); mount(); } }, { rootMargin: '600px 0px' }); io.observe(box); } else mount();
  const stp = stepper(stepBox, { n: PALL.a.n, texts: PALL.a.texts, intro: 'Indítsd el a lejátszást, vagy lépj végig a folyamaton lépésenként. Az árok elején metszetet látsz, mögötte az árok folytatódik; a kotró az árok tengelyében, a kiemelés frontja mögött áll, és hosszirányban emel ki.', draw, speed: 0.32, maxDt: 0.2 });
  const setMode = (m) => { cur = m; cond.innerHTML = PALL[m].cond; stp.reset(PALL[m].n, PALL[m].texts); };
  mode.on(setMode);
  onTheme(() => stp.redraw());
  setMode('a');
  // képernyőképekhez: root._pz(m, s) – adott állapot
  root._pz = (m, s) => { cur = m; draw(s); };
  root._pzReady = () => ready;
});
