// Táblás dúcolat és csúszósínes rendszer lépésről lépésre (2.5) – 3D-s jelenet a Munkatérhatárolás v2 videók készletével (video/tabla.html):
// metszet az árok elején, mögötte az árok; a 20 t-s kotró az árok tengelyében, a doboz túlsó vége mögött áll, a dobozt a kanál hátával sarkonként nyomja le;
// a cső a két dúcállás között kerül a helyére. A widget a léptetővel a beágyazott 3D-lejátszót vezérli (postMessage { type: 'pz', t }); forrás: …/mt2/videos/w_tabla.
import { register, shell, seg, h, onTheme, EN } from './core.js';
import { stepper } from './ch_ducolas.js';

export const TABL = {
  a: {
    n: 12, off: 0,
    cond: '<b>Ásással együtt süllyesztés</b> – laza talajban és forgalom mellett ez a kötelező: a doboz a kiemeléssel együtt halad lefelé, a dolgozónak nem kell védtelen árokba lépnie.',
    texts: [
      'Előkiemelés kb. 1,2 m mélyre, egy doboznyi hosszon. A kotró az árok tengelyében áll, és hosszirányban emel ki; a dúcolódobozt (két tábla, köztük állítható dúcok) közben a parton összeszerelik.',
      'A dobozt négyágú lánccal az előkiemelésbe engedik. A teher útjában senki sem állhat; a jelzőember irányítja a kotrógép kezelőjét.',
      'Ásás a dobozon belül – legfeljebb <b>0,5 m-rel</b> a tábla éle alá. A kanál a két dúcállás közötti mezőben dolgozik.',
      'Lenyomás a távolabbi végen: a kotró a kanala hátával <b>sarokról sarokra</b>, felváltva a bal és a jobb táblát nyomja. A két tábla között legfeljebb 10 cm lehet, így a dúcok dőlése nem lépi túl az <b>1:20</b>-at.',
      'Ugyanez a közelebbi végen: a doboz ismét vízszintes, az éle 0,5 m-rel mélyebben van.',
      'Ismétlés: ásás legfeljebb 0,5 m-rel az él alá, majd lenyomás. Az alapdoboz teteje már csak kb. 20 cm-rel van a terep fölött.',
      'Rákerülnek a <b>toldó táblák</b>: a kotró egyenként, a parton hosszirányban a doboz mellé, majd keresztben a helyükre emeli őket, és csapokkal az alaptáblák tetejéhez rögzítik.',
      'Ismétlés kis lépésekben: a talajt sosem ássák 0,5 m-nél mélyebben a tábla éle alá.',
      'A doboz eléri a végső mélységet (3,2 m).',
      'A doboz pereme legalább 10 cm-rel a terep fölé ér (itt 50 cm-rel). Bekerül a létra, amely a perem fölé legalább 1 m-rel kinyúlik, és az élvédelem.',
      'Csőfektetés: a kotró a csövet (KG DN 500, 2,0 m) a partról a két dúcállás közé emeli és leengedi – a dúcok alatt 1,45 m szabad magasság van –, majd a lefektetett cső tokjába tolja. A teher alatt senki sem áll; a munkás csak a betolásnál vezeti a cső végét.',
      'Visszatöltés és kiemelés felváltva: a munkás kimegy, rétegenként visszatöltenek, közben a nagy gép láncon lépcsőnként emeli a dobozt – a talajfal így sosem marad megtámasztás nélkül. Utána a dobozt a következő szakaszba viszik.',
    ],
  },
  b: {
    n: 3, off: 12,
    cond: '<b>Beállítás kész árokba</b> – csak ideiglenesen állékony (kötött) talajban, rövid szakaszon.',
    texts: [
      'Az árkot egyszerre a teljes mélységig (itt 2,2 m) kiássák, a doboznál kissé szélesebbre – ez csak <b>ideiglenesen állékony</b> talajban és rövid szakaszon megengedett.',
      'A kész dobozt négyágú lánccal az árokba engedik; ekkor senki sem lehet az árokban.',
      'A doboz <b>passzív pajzs</b>: a talaj addig mozdul, amíg rá nem fekszik a táblára – ezért a doboz és a talajfal közti rést azonnal kitöltik. Laza talajban, forgalom mellett ez a mód nem megengedett.',
    ],
  },
  c: {
    n: 8, off: 15,
    cond: '<b>Csúszósínes rendszer</b> – mélyebb árkokhoz és nagy átmérőjű csövekhez: a dúcok csak a sínkereteken vannak, köztük a mező szabad. Az 5 m-es sínkeretek emeléséhez nagyobb (kb. 30 t-s) kotró kell.',
    texts: [
      'Előkiemelés legfeljebb 1,25 m mélyre.',
      'Beemelik az első lemezeket a két talajfalhoz, a vágóéllel lefelé.',
      'Beemelik a két sínkeretet: egy keret két függőleges acélsínből és a köztük futó görgős kocsiból (dúcból) áll. A lemezek vége a sínek belső vezetőhornyába kerül.',
      'Kb. 0,5 m ásás, majd a kotró a kanala hátával egyenként lenyomja a <b>síneket</b>.',
      'Ismétlés kis lépésekben: a kotró lenyomja a <b>lemezeket</b>, kiás, majd ismét a síneket nyomja le – egyik elem sem járhat 0,5 m-nél többel a többi előtt.',
      'A toldó lemezek a sínek <b>második (külső) vezetőhornyába</b> kerülnek, az alsó lemezek fölé.',
      'Ismétlés a végső mélységig (4,2 m).',
      'A görgős kocsi tetszőleges magasságba állítható: magasra húzzák, így alatta nagy átmérőjű cső is befér. A vasbeton csövet (DN 1000, 2,5 m) a partról a két sínkeret közé emelik, leengedik, és a kocsi alatt a tokba tolják. Egyszeres, kettős, illetve hármas sínnel kb. 3,7, 7,4, illetve 8,5 m mélységig alkalmazható.',
    ],
  },
};

/* ================================================================ a widget: léptető + beágyazott 3D-lejátszó */
const BAR = 3.0;   // egy lépés a jelenetben 3 s
// lejátszáskor egy-egy lépés ennyi másodpercig tart (a sok mozdulatú lépések lassabban, hogy a gép mozgása valószerű maradjon)
const DUR = { a: [4.5, 6, 4.5, 5.5, 5.5, 7.5, 8, 7.5, 8, 3.5, 8, 12], b: [4.5, 6, 7], c: [4.5, 7, 7, 9.5, 11, 7, 8, 8] };
register('duc-tablas', (root) => {
  const { ctrls, viz } = shell(root, { out: false });
  const mode = seg(ctrls, { label: 'Beépítési mód', vert: true, options: [{ v: 'a', t: 'Ásással együtt süllyesztés' }, { v: 'b', t: 'Beállítás kész árokba' }, { v: 'c', t: 'Csúszósínes rendszer' }], value: 'a' });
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
  const draw = (s) => { want = (TABL[cur].off + Math.min(s, TABL[cur].n - 0.003)) * BAR; send(); };
  addEventListener('message', (e) => { if (fr && e.source === fr.contentWindow && e.data && e.data.type === 'pz-ready') { ready = true; load.remove(); send(); } });
  const mount = () => {
    if (fr) return;
    fr = h('iframe', { src: `video/tabla.html?w&lang=${EN ? 'en' : 'hu'}&v=__VID_V__&t=${want}`, title: EN ? 'Trench boxes and slide rail system – 3D' : 'Táblás dúcolat – 3D', loading: 'eager', style: 'position:absolute;inset:0;width:100%;height:100%;border:0;display:block' });
    box.append(fr);
  };
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); mount(); } }, { rootMargin: '600px 0px' }); io.observe(box); } else mount();
  const stp = stepper(stepBox, { n: TABL.a.n, texts: TABL.a.texts, intro: 'Indítsd el a lejátszást, vagy lépj végig a folyamaton lépésenként. Az árok elején metszetet látsz; a 20 t-s kotró az árok tengelyében, a doboz túlsó vége mögött áll.', draw, speed: (s) => { const D = DUR[cur]; return 1 / D[Math.min(D.length - 1, Math.max(0, Math.floor(s + 1e-6)))]; }, maxDt: 0.2 });
  const setMode = (m) => { cur = m; cond.innerHTML = TABL[m].cond; stp.reset(TABL[m].n, TABL[m].texts); };
  mode.on(setMode);
  onTheme(() => stp.redraw());
  setMode('a');
  root._pz = (m, s) => { cur = m; draw(s); };
  root._pzReady = () => ready;
});
