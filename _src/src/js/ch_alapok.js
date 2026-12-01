// 01 – Áttekintés: gödörtípusok, szempontok, egyensúlyi elvek, technológia-térkép, rézsű kalkulátor
import { $, $$, h, svg, figure, clear, fmt, rad, register, shell, slider, seg, toggle, stat, verdict, arrow, dim, pathD } from './core.js';
import { defineQuiz } from './ui.js';
import { EN } from './core.js';
import { K, MS, stage, autoRedraw, brick, starters, heap, footing, building, oblique } from './scene.js';

/* ---------------------------------------------------------------- gödörtípusok */
const TIPUS = [
  { v: 'agodor', t: 'Alapgödör', d: 'Egy <b>pontalap</b> helyéről kiemelt gödör. Jellemzően max. 1–2 m mély; kötött talajban rövid ideig (a gyors bebetonozásig) függőleges falban is kiemelhető. A betont ilyenkor közvetlenül a gödörbe öntik: az alaptest a gödröt teljesen kitölti, a gödör fala a zsaluzat (<b>talajzsalu</b>).', w: 'kb. 1,5–3 m', m: '1–2 m' },
  { v: 'aarok', t: 'Alapárok', d: 'Egy <b>sávalap</b> helyéről kiemelt árok. Síkalapozásnál döntően csak ilyen sekély árkok, gödrök készülnek. Kötött talajban a sávalap betonja az árkot teljesen kitölti: az árok fala a zsaluzat (<b>talajzsalu</b>).', w: '0,6–1,5 m', m: '1–2 m' },
  { v: 'mgodor', t: 'Munkagödör', d: 'Egy <b>egész építmény</b> – pl. pince, mélygarázs – számára kiemelt gödör. Már egy pinceszintnél legalább rézsűs kiemelés vagy megtámasztó szerkezet kell.', w: 'az építmény + munkatér', m: '3–25 m' },
  { v: 'marok', t: 'Munkaárok', d: 'Keskeny munkagödör, jellemzően <b>1–3 m</b> széles, <b>vonalas létesítményekhez</b> (közművek). Ideiglenes: a közmű elkészülte után visszatemetik.', w: '1–3 m', m: '1–6 m' },
];
register('godortipus', (root) => {
  const { viz } = shell(root, { layout: 'wide', out: false });
  const sg = seg(viz, { options: TIPUS.map((t) => ({ v: t.v, t: t.t })) });
  const W = 640, HH = 330;
  const s = figure(viz, W, HH, 'fig pr-svg');
  const txt = h('div', { class: 'verdict' });
  viz.append(txt);
  const { g_, R, P, Ln, C, F, SK, v } = K;
  const CONC = 'fill:url(#pr-s-conc)', EDGE = `stroke:${v('concedge')};stroke-width:1;stroke-linejoin:round`;
  const LAY = [{ k: 'fill', z: 0 }, { k: 'clay', z: -0.35 }, { k: 'sand', z: -2.2 }];
  // térbeli nézet: ég a távoli várossal, a talajtömb mögött és mellett világos „papír”
  const open3d = (hz) => { const S = stage(s, { W, H: HH, GY: hz, layers: [] }); R(S.g, -2, hz, W + 4, HH - hz + 2, F('labbg')); return S; };
  const pt = (O, x, y, z) => O.p(x, y, z);
  const tagTo = (S, O, x, y, text, q, a = {}) => S.tag(x, y, text, { ...a, to: pt(O, ...q) });
  // betonfelület: fedőlap (világos) mintával
  const concTop = (g, O, pts) => { const d = O.d(pts); P(g, d, F('conc1')); P(g, d, 'fill:url(#pr-p-conc)'); P(g, d, EDGE + ';fill:none'); };
  const concCut = (g, O, pts) => { const d = O.d(pts); P(g, d, CONC); P(g, d, EDGE + ';fill:none'); };
  const bar = (g, O, pts, w = 1.6) => P(g, 'M' + pts.map((q) => O.p(...q).map((c) => c.toFixed(1)).join(' ')).join(' L'), SK('rebar', w, 'stroke-linecap:round;stroke-linejoin:round') + ';fill:none');
  const manAt = (S, O, x, y, z, o = {}) => { const [X, Y] = O.p(x, y, z); K.man(S.g, { x: X, GY: Y, S: O.s, face: 1, ...o }); return [X, Y]; };
  const heapAt = (S, O, x, y, w, hh, k = 'clay') => { const [X, Y] = O.p(x, y, 0); K.spoil(S.g, { GY: Y }, X, w * O.s, hh * O.s, k); };

  /* ---- alapgödör: pontalap talajzsaluzattal + a következő alapgödör kiemelve */
  function padPit(T) {
    const O = oblique(null, { ox: 196, oy: 150, s: 48, a: 0.5, b: 0.46 });
    const S = open3d(O.p(0, 4.0, 0)[1]), g = S.g;
    const pit = { x0: -1, x1: 1, y0: -1, y1: 1, z: -1.1 }, nxt = { x0: 2.6, x1: 4.4, y0: -1, y1: 0.9, z: -1.1 };
    const B = { x0: -6.5, x1: 7.6, Y: 4.0, zb: -4.4, layers: LAY, cavs: [pit, nxt] };
    O.cavity(g, B, nxt);
    const cg = O.cavity(g, B, pit), zt = -0.05;
    concTop(cg, O, [[-1, 0, zt], [1, 0, zt], [1, 1, zt], [-1, 1, zt]]);
    O.block(g, B);
    concCut(g, O, [[-1, 0, zt], [1, 0, zt], [1, 0, -1.1], [-1, 0, -1.1]]);
    // alsó vasalás (háló) és a pillértüskék a metszetben, kengyelek
    bar(g, O, [[-0.92, 0, -1.0], [0.92, 0, -1.0]], 1.8);
    for (let x = -0.84; x <= 0.85; x += 0.21) { const [X, Y] = O.p(x, 0, -0.95); C(g, X, Y, 1.7, F('rebar')); }
    for (const sx of [-1, 1]) { bar(g, O, [[sx * 0.45, 0, -1.0], [sx * 0.15, 0, -1.0], [sx * 0.15, 0, 0.9]]); bar(g, O, [[sx * 0.15, 0.3, zt], [sx * 0.15, 0.3, 0.9]]); }
    for (const z of [0.25, 0.55, 0.85]) bar(g, O, [[-0.17, 0, z], [0.17, 0, z], [0.17, 0.32, z], [-0.17, 0.32, z], [-0.17, 0, z]], 1.1);
    O.mound(g, 3.4, 2.7, 1.3, 0.9, 0.8);
    manAt(S, O, -2.4, 2.4, 0, { face: 1 });
    manAt(S, O, 1.6, 1.5, 0, { face: 1, lean: 10 });
    S.dimV(O.p(1.3, 0, 0)[0], O.p(1.3, 0, 0)[1], O.p(1.3, 0, -1.1)[1], T.m);
    S.dimH(O.p(-1, 0, 0)[0], O.p(1, 0, 0)[0], O.p(0, 0, -1.4)[1], T.w);
    tagTo(S, O, 22, 200, EN ? 'pad footing' : 'pontalap', [-0.55, 0, -0.5]);
    tagTo(S, O, 22, 262, 'talajzsalu: a gödör fala a zsaluzat', [-1, 0, -0.85]);
    tagTo(S, O, 632, 262, 'alapgödör (kiemelve)', [3.5, 0, -0.7], { anchor: 'end' });
    tagTo(S, O, 262, 92, 'tüskék a pillérhez', [0.15, 0.3, 0.7]);
  }

  /* ---- alapárok: sávalap talajzsaluzattal, rajta a felmenő fal; hátul a csatlakozó árok még nyitva */
  function stripTrench(T) {
    const O = oblique(null, { ox: 214, oy: 150, s: 50, a: 0.5, b: 0.46 });
    const S = open3d(O.p(0, 4.2, 0)[1]), g = S.g;
    const tA = { x0: -0.3, x1: 0.3, y0: -1, y1: 3.6, z: -1.0 }, tB = { x0: 2.5, x1: 3.1, y0: -1, y1: 3.6, z: -1.0 };
    const B = { x0: -6.5, x1: 6.9, Y: 4.2, zb: -4.4, layers: LAY, cavs: [tA, tB] };
    O.cavity(g, B, tB);
    const cg = O.cavity(g, B, tA), zt = -0.04;
    concTop(cg, O, [[-0.3, 0, zt], [0.3, 0, zt], [0.3, 3.6, zt], [-0.3, 3.6, zt]]);
    O.block(g, B);
    concCut(g, O, [[-0.3, 0, zt], [0.3, 0, zt], [0.3, 0, -1.0], [-0.3, 0, -1.0]]);
    // felmenő fal (falazat) a sávalap elején
    const wx0 = -0.19, wx1 = 0.19, wy1 = 1.6, wz = 0.78, BR = F('oldwall');
    O.box(g, wx0, wx1, 0, wy1, zt, wz, { front: BR, right: BR, top: BR, shR: 0.22, shT: -0.0, edge: `stroke:${v('dark2')};stroke-width:.8;stroke-linejoin:round` });
    let dd = '';
    for (let z = zt + 0.13, r = 0; z < wz - 0.02; z += 0.13, r++) {
      const [a1, b1] = O.p(wx0, 0, z), [a2, b2] = O.p(wx1, 0, z), [a3, b3] = O.p(wx1, wy1, z);
      dd += `M${a1.toFixed(1)} ${b1.toFixed(1)} L${a2.toFixed(1)} ${b2.toFixed(1)} L${a3.toFixed(1)} ${b3.toFixed(1)} `;
      for (let y = r % 2 ? 0.12 : 0.25; y < wy1; y += 0.25) { const [c1, d1] = O.p(wx1, y, z), [c2, d2] = O.p(wx1, y, z + 0.13); dd += `M${c1.toFixed(1)} ${d1.toFixed(1)} L${c2.toFixed(1)} ${d2.toFixed(1)} `; }
    }
    P(g, dd, SK('dark2', 0.6, 'opacity:.55') + ';fill:none');
    O.mound(g, -3.0, 2.6, 1.4, 0.9, 0.75);
    manAt(S, O, 1.45, 1.6, 0, { face: 1, lean: 8 });
    S.dimV(O.p(0.6, 0, 0)[0], O.p(0.6, 0, 0)[1], O.p(0.6, 0, -1.0)[1], T.m);
    S.dimH(O.p(-0.3, 0, 0)[0], O.p(0.3, 0, 0)[0], O.p(0, 0, -1.3)[1], T.w);
    tagTo(S, O, 22, 214, 'sávalap', [-0.12, 0, -0.5]);
    tagTo(S, O, 22, 256, 'talajzsalu: az árok fala a zsaluzat', [-0.3, 0, -0.8]);
    tagTo(S, O, 632, 262, 'alapárok (kiemelve)', [2.8, 0, -0.65], { anchor: 'end' });
    tagTo(S, O, 22, 40, 'felmenő fal', [0, 0.4, wz]);
  }

  /* ---- munkagödör: határoló résfal, épülő pinceszintek, mellette a szomszéd épület pincéje */
  function bigPit(T) {
    const O = oblique(null, { ox: 318, oy: 192, s: 19 });
    const S = open3d(O.p(0, 11, 0)[1] + 2), g = S.g;
    const zp = -6.0, ws = 0.6, Bc = { x0: -5 - ws, x1: 5 + ws, y0: -1, y1: 7.5 + ws, z: zp };
    const B = { x0: -18, x1: 11.5, Y: 11, zb: -9, layers: [{ k: 'fill', z: 0 }, { k: 'sand', z: -0.8 }, { k: 'clay', z: -7.3 }], cavs: [Bc] };
    const cg = O.cavity(g, B, Bc);
    const WC = 'fill:url(#pr-concg)', wst = { front: WC, right: WC, top: F('conc1'), shR: 0.12, edge: EDGE };
    O.box(cg, -5 - ws, 5 + ws, 7.5, 7.5 + ws, zp - 3, 0, wst);
    O.box(cg, -5 - ws, -5, -1, 7.5 + ws, zp - 3, 0, wst);
    O.box(cg, 5, 5 + ws, -1, 7.5 + ws, zp - 3, 0, { ...wst, right: null });
    // résfal-táblák illesztései
    for (const y of [2.5]) P(cg, O.d([[-5, y, 0], [-5, y, zp]]).slice(0, -1), SK('concedge', 0.9) + ';fill:none');
    for (const x of [-1.7, 1.7]) P(cg, O.d([[x, 7.5, 0], [x, 7.5, zp]]).slice(0, -1), SK('concedge', 0.9) + ';fill:none');
    // alaplemez, pillérek, épülő födém
    const zs = zp + 0.6, CS = { front: WC, right: WC, top: F('conc1'), shR: 0.18, edge: EDGE };
    O.box(cg, -5, 5, -1, 7.5, zp, zs, CS);
    for (const x of [-2.5, 2.5]) O.box(cg, x - 0.25, x + 0.25, 5.25, 5.75, zs, -2.6, CS);
    O.box(cg, -5, 5, 3.8, 7.5, -2.6, -2.35, { ...CS, right: null });
    for (const x of [-2.5, 2.5]) { O.box(cg, x - 0.25, x + 0.25, 1.75, 2.25, zs, -2.6, CS); for (const dx of [-0.15, 0.15]) bar(cg, O, [[x + dx, 2.0, -2.6], [x + dx, 2.0, -1.9]], 1.2); }
    for (const x of [-2.5, 2.5]) for (const dx of [-0.15, 0.15]) bar(cg, O, [[x + dx, 5.5, -2.35], [x + dx, 5.5, -1.6]], 1.2);
    { const [X, Y] = O.p(0.6, 0.9, zs), k = (4.4 * O.s) / 48, cg2 = K.scl(cg, k, X, Y); K.carSide(cg2, X, Y, 'acc2'); }
    { const [X, Y] = O.p(-1.2, 1.3, zs); K.man(cg, { x: X, GY: Y, S: O.s * 1.1, face: 1 }); }
    { const [X, Y] = O.p(1.2, 5.2, -2.35); K.man(cg, { x: X, GY: Y, S: O.s * 1.1, face: -1 }); }
    O.block(g, B);
    // a metszetben: a falak a gödörfenék alá is lenyúlnak, az alaplemez
    for (const [x0, x1] of [[-5 - ws, -5], [5, 5 + ws]]) concCut(g, O, [[x0, 0, 0], [x1, 0, 0], [x1, 0, zp - 3], [x0, 0, zp - 3]]);
    concCut(g, O, [[-5, 0, zs], [5, 0, zs], [5, 0, zp], [-5, 0, zp]]);
    // szomszéd épület pincével
    const bx0 = -14.5, bx1 = -6.8, by1 = 7.2, bh = 6.6, [fx, fy] = O.p(bx0, 0, 0);
    building(g, fx, fy, bx1 - bx0, 2, O.s, { base: 3, door: 1 });
    O.face(g, [[bx1, 0, bh], [bx1, by1, bh], [bx1, by1, 0], [bx1, 0, 0]], F('wallh'), 0.2);
    for (let f = 0; f < 2; f++) for (const y of [1.3, 3.5, 5.7]) { const z0 = 0.5 + f * 3 + 0.55; O.face(g, [[bx1, y, z0 + 1.5], [bx1, y + 1.1, z0 + 1.5], [bx1, y + 1.1, z0], [bx1, y, z0]], 'fill:url(#pr-glass)', 0.15); }
    O.face(g, [[bx0, 0, bh], [bx1, 0, bh], [bx1, by1, bh], [bx0, by1, bh]], F('wallh2'), 0);
    S.dimV(O.p(6.3, 0, 0)[0], O.p(6.3, 0, 0)[1], O.p(6.3, 0, zp)[1], T.m);
    S.dimH(O.p(-5, 0, 0)[0], O.p(5, 0, 0)[0], O.p(0, 0, zp - 0.9)[1], T.w);
    tagTo(S, O, 22, 266, 'munkatér-határoló fal', [-5.3, 0, -4.6]);
    tagTo(S, O, 448, 74, EN ? 'basement levels' : 'pinceszintek', [2.5, 4.2, -2.4]);
    tagTo(S, O, 22, 50, 'szomszéd épület', [-12, 0, 5.5]);
  }

  /* ---- munkaárok: dúcolt közműárok, a fenéken a cső, mellette a kitermelt talaj */
  function utilityTrench(T) {
    const O = oblique(null, { ox: 312, oy: 160, s: 40, a: 0.52, b: 0.42 });
    const S = open3d(O.p(0, 5.5, 0)[1]), g = S.g;
    const tr = { x0: -0.6, x1: 0.6, y0: -1, y1: 7, z: -2.6 };
    const B = { x0: -9, x1: 5.5, Y: 5.5, zb: -4.6, layers: [{ k: 'fill', z: 0 }, { k: 'clay', z: -0.35 }, { k: 'sand', z: -1.8 }], cavs: [tr] };
    const WOOD = 'fill:url(#pr-s-wood)', TB = { front: WOOD, right: WOOD, top: WOOD, shR: 0.2, edge: `stroke:${v('dark2')};stroke-width:.7` };
    const cg = O.cavity(g, B, tr, { left: WOOD, floor: O.soil('sand') });
    for (let y = 0.3; y < 5.6; y += 0.3) P(cg, O.d([[-0.6, y, 0], [-0.6, y, -2.6]]).slice(0, -1), SK('dark2', 0.6, 'opacity:.5') + ';fill:none');   // pallók
    O.box(cg, -0.6, 0.6, -1, 7, -2.6, -2.32, { front: O.soil('sand'), right: null, top: O.soil('sand'), edge: null });   // ágyazat
    O.cylY(cg, 0, -2.07, 0.25, 0, 7, 'fill:url(#pr-concg)' + `;stroke:${v('conc2')};stroke-width:.8`);                    // közmű (cső)
    for (const z of [-0.75, -1.95]) { O.box(cg, -0.55, -0.4, -1, 7, z - 0.1, z + 0.1, TB); O.box(cg, 0.4, 0.55, -1, 7, z - 0.1, z + 0.1, { ...TB, right: null }); }
    for (const y of [5.0, 3.4, 1.8, 0.4]) for (const z of [-0.75, -1.95]) { O.rodX(cg, -0.4, 0.4, y, z, 0.05, `stroke:${v('steel2')}`); const [X, Y] = O.p(0, y, z); R(cg, X - 5, Y - 3.2, 10, 6.4, F('steel3'), { rx: 1.5 }); }
    { const [X, Y] = O.p(0.05, 3.0, -2.32); K.man(cg, { x: X, GY: Y, S: O.s, face: 1, lean: 14 }); }
    O.block(g, B);
    // a metszetben: pallók, mellgerendák (hevederek), ágyazat, a cső vége
    for (const [x0, x1] of [[-0.6, -0.55], [0.55, 0.6]]) concCut(g, O, [[x0, 0, 0.12], [x1, 0, 0.12], [x1, 0, -2.6], [x0, 0, -2.6]]);
    for (const [x0, x1] of [[-0.6, -0.55], [0.55, 0.6]]) P(g, O.d([[x0, 0, 0.12], [x1, 0, 0.12], [x1, 0, -2.6], [x0, 0, -2.6]]), WOOD);
    for (const z of [-0.75, -1.95]) for (const [x0, x1] of [[-0.55, -0.4], [0.4, 0.55]]) { const q = [[x0, 0, z + 0.1], [x1, 0, z + 0.1], [x1, 0, z - 0.1], [x0, 0, z - 0.1]]; P(g, O.d(q), WOOD); P(g, O.d(q), `stroke:${v('dark2')};stroke-width:.7;fill:none`); }
    P(g, O.d([[-0.55, 0, -2.32], [0.55, 0, -2.32], [0.55, 0, -2.6], [-0.55, 0, -2.6]]), O.soil('sand'));
    { const [X, Y] = O.p(0, 0, -2.07); K.conduit(g, X, Y, 0.25 * O.s); }
    // a kitermelt talaj a bal oldalon, csövek a jobb oldalon
    O.mound(g, -2.4, 2.9, 1.2, 2.5, 0.9);
    for (const x of [2.3, 1.65]) { O.cylY(g, x, 0.26, 0.25, 0.6, 4.6, 'fill:url(#pr-concg)' + `;stroke:${v('conc2')};stroke-width:.8`); const [X, Y] = O.p(x, 0.6, 0.26); K.conduit(g, X, Y, 0.25 * O.s); }
    manAt(S, O, 1.05, 2.0, 0, { face: -1 });
    S.dimV(O.p(0.85, 0, 0)[0], O.p(0.85, 0, 0)[1], O.p(0.85, 0, -2.6)[1], T.m);
    S.dimH(O.p(-0.6, 0, 0)[0], O.p(0.6, 0, 0)[0], O.p(0, 0, -2.9)[1], T.w);
    tagTo(S, O, 22, 204, 'dúc', [-0.1, 0.4, -0.75]);
    tagTo(S, O, 22, 244, EN ? 'wale' : 'heveder', [-0.47, 0, -1.95]);
    tagTo(S, O, 22, 284, 'palló', [-0.58, 0, -1.35]);
    tagTo(S, O, 430, 300, 'közmű', [0.2, 0, -2.07]);
  }

  const draw = (k = sg.v) => {
    const T = TIPUS.find((t) => t.v === k);
    ({ agodor: padPit, aarok: stripTrench, mgodor: bigPit, marok: utilityTrench })[k](T);
    txt.innerHTML = `<b>${T.t}</b>${T.d}`;
  };
  sg.on(draw); draw(sg.v); autoRedraw(s, () => draw());
});

/* ---------------------------------------------------------------- szempontok (chipek) */
const FAKTOR = [
  ['Rendelkezésre álló terület', 'Van-e hely rézsűre, deponálásra, horgonyokra? Szűk városi telken csak függőleges, megtámasztott fal jöhet szóba – a horgony pedig gyakran a szomszéd telek alá nyúlna.'],
  ['Talaj', 'Kötött talajban a fal rövid ideig magától is megáll (m₀), szemcsés talajban nem. A szádpalló tömör, kemény talajon is áthatol, de köves rétegben, kőpadban előfúrás kell; puha agyagban a szegezés nem alkalmazható.'],
  ['Talajvíz', 'Talajvíz alá érő gödörnél vízzáró fal kell (szádfal, résfal, összemetsző cölöpfal, jet- vagy zagyfal) a vízzáró rétegbe kötve – vagy víztelenítés. A berlini dúcolat és a hézagos cölöpfal nem vízzáró.'],
  ['Nyitvatartás ideje', 'Rövid ideig nyitott gödörhöz ideiglenes, visszanyerhető szerkezet (szádfal, táblás dúcolat) kell; hosszú ideig nyitva tartott vagy végleges falnál korrózió, tartósság is számít.'],
  ['Környezet beépítettsége', 'Szomszéd épület mellett a fal mozgása, a verés-vibrálás rezgése (20–30 m-re is elhat) és a zaj korlátoz: ilyenkor fúrt, merev falak és merev megtámasztás (csőtámasz, födém) a nyerő.'],
  ['Létesítmény méretei', 'A gödör szélessége a dúcolhatóságot (kihajlás), a mélysége a falszerkezetet és a megtámasztási szintek számát határozza meg.'],
  ['Rendelkezésre álló eszközök', 'Milyen gépek, technológiák, szakcégek érhetők el: például hazánkban a CFA cölöpözés elterjedt, a műanyag szádfal nem.'],
];
function initFaktor() {
  const box = $('#faktorChips'), t = $('#faktorTxt'); if (!box) return;
  FAKTOR.forEach(([a, b], i) => {
    const c = h('button', { type: 'button', class: 'chip', style: { cursor: 'pointer' } }, a);
    c.addEventListener('click', () => { $$('.chip', box).forEach((x) => x.classList.remove('warn')); c.classList.add('warn'); t.innerHTML = `<b>${a}:</b> ${b}`; });
    box.append(c);
  });
}

/* ---------------------------------------------------------------- egyensúlyi elvek */
const ELV = {
  belso: { t: 'Belső megtámasztás', p: 'Dúcolatok vagy támaszfödémek a munkatérben: a két szemközti fal nyomása egymást „oltja ki”.', ex: ['#ducolas|dúcolás', '#csotamasz|acél csőtámasz', '#topdown|támaszfödém (top-down)'] },
  befog: { t: 'Befogás', p: 'A fal a kiemelési sík alá nyúlik, ott a passzív talajellenállás támasztja meg. Önmagában (konzolosan) csak kb. 4–6 m mélységig.', ex: ['#szadfal|szádfal', '#colopfal|cölöpfal', '#berlini|berlini dúcolat', '#jetfal|jet-grouting fal'] },
  suly: { t: 'Saját vagy bevont súly', p: 'A szerkezet saját súlya, vagy a környezetéből bevont talajtömeg súlya tart – ezek a támfalak. A szegezett talajtömb is „súlytámfal-szerűen” dolgozik.', ex: ['#szegezes|talajszegezés', '#jetfal|acél nélküli jet-blokk'] },
  horgony: { t: 'Hátrahorgonyzás', p: 'A fal húzott elemmel kapaszkodik a megtámasztott talajtömeg mögé: talajhorgony vagy passzív horgony. „Tiszta” munkatér, de a szomszéd telek alá nyúlhat.', ex: ['#horgony|talajhorgony', '#passziv|passzív hátrahorgonyzás'] },
};
register('egyensuly', (root) => {
  const { ctrls, viz, out } = shell(root);
  const tg = {};
  for (const [k, e] of Object.entries(ELV)) tg[k] = toggle(ctrls, { label: e.t, value: k === 'befog' });
  const pre = seg(ctrls, { label: 'Előbeállítás', options: [{ v: 'befog', t: 'Konzolos' }, { v: 'bh', t: 'Befogott-horgonyzott' }, { v: 'duc', t: 'Dúcolt' }, { v: 'semmi', t: 'Semmi' }], value: 'befog' });
  const s = figure(viz, 640, 372, 'fig pr-svg');
  const vd = verdict(out); out.style.gridTemplateColumns = '1fr';
  const exBox = h('div', { class: 'chips' }); out.append(exBox);
  pre.on((p) => {
    const m = { befog: ['befog'], bh: ['befog', 'horgony'], duc: ['belso', 'befog'], semmi: [] }[p];
    for (const k of Object.keys(tg)) tg[k].set(m.includes(k), false);
    draw();
  });
  Object.values(tg).forEach((t) => t.on(draw));
  const { g_, R, P, Ln, F, SK, v } = K;
  function draw() {
    const on = Object.fromEntries(Object.entries(tg).map(([k, t]) => [k, t.v]));
    const any = Object.values(on).some(Boolean);
    // 1 m = 22 px; a gödör 7 m mély, a szemközti fal a jobb szélen
    const GY = 104, base = GY + 154, wx = 318, ox = 596, px = 22;
    const toe = on.befog ? base + 78 : base + 6;
    const S = stage(s, { W: 640, H: 372, GY, layers: [{ k: 'fill', y: GY, lab: 'feltöltés' }, { k: 'sand', y: GY + 30, lab: EN ? 'sand' : 'homok' }, { k: 'clay', y: base + 46, lab: EN ? 'clay' : 'agyag' }] });
    const { g, M } = S;
    // megtámasztott oldal: utca, parkoló autó
    K.carSide(g, 96, GY, 'acc2');
    K.man(g, { x: 208, GY, S: px, face: 1 });
    K.pitP(g, M, [[wx, GY], [wx, base], [ox, base], [ox, GY]]);
    // szemközti fal
    K.wallS(g, ox + 6, GY - 4, base + 80, { t: 12 });
    // a vizsgált fal (ha semmi nem tartja: kifordul)
    const fall = any ? g : g_(g, { transform: `rotate(8 ${wx} ${toe})` });
    if (on.suly) {
      const d = `M${wx - 58} ${toe} H${wx} V${GY - 6} H${wx - 16}Z`;
      P(fall, d, 'fill:url(#pr-concg)'); P(fall, d, 'fill:url(#pr-p-conc)'); P(fall, d, SK('concedge', 1.1, 'stroke-linejoin:round'));
    } else K.wallS(fall, wx - 6, GY - 6, toe, { t: 12 });
    if (!any) {
      // megcsúszó ék és repedés a terepen
      P(g, `M${wx - 8} ${base} L${wx - 118} ${GY}`, SK('mark', 1.6, 'stroke-dasharray:6 4'));
      P(g, `M${wx - 120} ${GY - 1} l4 9 l-5 6 l4 8`, SK('dark', 1.6, 'stroke-linejoin:round'));
    }
    // gödörfenék: kotró és munkás
    const mg = S.m(px * 0.86, 470, base);
    K.excavator(mg, K.at(M, base), 432, base - 16, { tool: 'dig', reach: 60 });
    K.man(g, { x: 372, GY: base, S: px, face: 1 });
    // talajvíz: a megtámasztott oldalon a gödör mélységének felénél; a gödörben a fenékig leszívva
    const H = (base - GY) / px, Dw = (toe - GY) / px, hw = H / 2, yw = GY + hw * px;
    const Ka = 0.33, gam = 19, gamS = 10, gw = 10, kp = 0.95;                         // kPa → px
    const sa = (z) => Ka * gam * Math.min(z, hw) + Ka * gamS * Math.max(0, z - hw);   // aktív talajnyomás (hatékony)
    const uw = (z) => gw * Math.max(0, z - hw);                                         // víznyomás a megtámasztott oldalon
    const up = (z) => gw * Math.max(0, z - H);                                          // víznyomás a gödör felől
    const Y = (z) => GY + z * px, xa = wx - 12;
    P(g, `M-2 ${yw} H${xa} V${toe + 40} H-2Z`, F('water', 0.13));                       // vízzel telt talaj
    P(g, `M${wx + 6} ${base} H${ox} V${toe + 40} H${wx + 6}Z`, F('water', 0.13));
    Ln(g, -2, yw, xa, yw, SK('water', 1.4, 'stroke-dasharray:6 4'));
    S.gwMark(150, yw, EN ? 'groundwater' : 'talajvíz');
    // aktív talajnyomás a fal aljáig (a talajvízszintnél megtörik: alatta csak a hatékony súly számít)
    const ra = [[xa, GY]]; for (let i = 0; i <= 40; i++) { const z = (Dw * i) / 40; ra.push([xa - sa(z) * kp, Y(z)]); } ra.push([xa, toe]);
    S.press(ra, 'push', 0.16);
    // víznyomás külön, a talajnyomásra rárakva
    const rw = []; for (let i = 0; i <= 30; i++) { const z = hw + ((Dw - hw) * i) / 30; rw.push([xa - sa(z) * kp, Y(z)]); }
    for (let i = 30; i >= 0; i--) { const z = hw + ((Dw - hw) * i) / 30; rw.push([xa - (sa(z) + uw(z)) * kp, Y(z)]); }
    S.press(rw, 'water', 0.22);
    for (let y = GY + 30; y <= toe - 4; y += 31) { const z = (y - GY) / px; S.force(xa - 2 - sa(z) * kp, y, xa - 1, y, { c: 'push' }); }
    for (let y = GY + 30 + 15.5, k = 0; y <= toe - 8; y += 31, k++) { const z = (y - GY) / px; if (z > hw + 0.6 && k % 2) S.force(xa - 2 - (sa(z) + uw(z)) * kp, y, xa - 1, y, { c: 'water', w: 1.8, s: 7 }); }
    S.txt(wx - 78, GY + 24, 'talajnyomás', { c: 'push', b: true, anchor: 'end' });
    S.txt(xa - (sa(Dw) + uw(Dw)) * kp - 6, toe - 6, 'víznyomás', { c: 'water', b: true, anchor: 'end' });
    if (on.befog) {
      // passzív ellenállás (hatékony) + a gödör felől a fenékig leszívott víz nyomása, rárakva
      const pp = 56, xp = wx + 2, gp = (y) => ((y - base) / (toe - base)) * pp;
      S.press([[xp, base], [xp + pp, toe], [xp, toe]], 'ok', 0.16);
      const rq = []; for (let i = 0; i <= 20; i++) { const y = base + ((toe - base) * i) / 20; rq.push([xp + gp(y), y]); }
      for (let i = 20; i >= 0; i--) { const y = base + ((toe - base) * i) / 20; rq.push([xp + gp(y) + up((y - GY) / px) * kp, y]); }
      S.press(rq, 'water', 0.22);
      for (let y = base + 22; y <= toe - 6; y += 24) S.force(xp + 4 + gp(y), y, xp + 1, y, { c: 'ok' });
      S.force(xp + 4 + gp(toe - 10) + up((toe - 10 - GY) / px) * kp, toe - 10, xp + 1, toe - 10, { c: 'water', w: 2 });
      S.txt(xp + pp + up(Dw) * kp + 8, toe - 26, 'passzív ellenállás', { c: 'ok', b: true });
      S.txt(xp + pp + up(Dw) * kp + 8, toe - 8, EN ? 'water pressure' : 'víznyomás', { c: 'water', b: true });
      S.dimV(xa - (sa(Dw) + uw(Dw)) * kp - 14, base, toe, 'befogás', { side: -1 });
    }
    S.gwMark(wx + 36, base, '');
    if (on.belso) {
      const y = GY + 44;
      const a = K.waleS(g, wx, y, 1, { w: 8, h: 14 }), b = K.waleS(g, ox, y, -1, { w: 8, h: 14 });
      K.pipeH(g, a, b, y, { r: 6 });
      S.force(a + 70, y + 20, a + 6, y + 20, { c: 'ok', w: 3 });
      S.tag((wx + ox) / 2, y - 18, 'dúc / csőtámasz → szemközti fal', { anchor: 'middle' });
    }
    if (on.horgony) {
      const y = GY + 42, A = K.axis(wx - 12, y, 20, -1);
      K.anchorA(g, A, 0, 130, 86, {});
      K.waleS(g, wx, y, 1, { w: 7, h: 13 });
      K.aheadS(g, K.axis(wx + 7, y, 20, -1));
      const [fx, fy] = A(60, 16), [hx, hy] = A(8, 16);
      S.force(hx, hy, fx, fy, { c: 'ok', w: 3 });
      const [bx, by] = A(176, 0);
      S.tag(bx - 6, by + 30, 'befogott szakasz', { anchor: 'middle', to: [bx, by + 6] });
      const [sx, sy] = A(70, 0);
      S.tag(sx - 30, sy - 26, 'szabad szakasz', { anchor: 'middle', to: [sx, sy - 3] });
    }
    if (on.suly) {
      S.force(wx - 26, GY + 60, wx - 26, GY + 150, { c: 'ok', w: 3.4, s: 10 });
      S.txt(wx - 34, GY + 172, 'súly (G)', { c: 'ok', b: true, anchor: 'end' });
    }
    S.layerLabs(8);
    // eredmény
    const names = Object.entries(on).filter(([, v2]) => v2).map(([k]) => ELV[k].t.toLowerCase());
    if (!any) vd.set('bad', 'Nincs egyensúly', 'A talajnyomásnak semmi nem tart ellen – a fal kifordul, a gödör beomlik.');
    else if (on.befog && !on.belso && !on.horgony && !on.suly) vd.set('warn', 'Konzolos, befogott fal', 'Csak a passzív ellenállás tart: kis mélységig (kb. 4–6 m) és ha közvetlenül mellette nincs építmény.');
    else vd.set('ok', names.length > 1 ? 'Kombinált megoldás' : ELV[Object.keys(on).find((k) => on[k])].t, names.length > 1 ? `Együtt dolgozik: ${names.join(' + ')}. Sok esetben a kombináció adja a megoldást.` : ELV[Object.keys(on).find((k) => on[k])].p);
    clear(exBox);
    for (const [k, v2] of Object.entries(on)) if (v2) for (const e of ELV[k].ex) { const [href, t] = e.split('|'); exBox.append(h('a', { class: 'chip', href }, t + ' →')); }
  }
  draw(); autoRedraw(s, draw);
});

/* ---------------------------------------------------------------- technológia-térkép */
const TECH = [
  ['rezsu', 0, 'Rézsűs kiemelés', 'Legegyszerűbb, de sok hely kell', '#rezsu', ''],
  ['arok', 1, 'Munkaárok dúcolása', 'Palló, heveder, dúc – szembetámasz', '#ducolas', '01'],
  ['tabla', 1, 'Táblás dúcolat', 'Előregyártott dúcolótáblák', '#tablas', '02'],
  ['szeles', 1, 'Széles munkagödör dúcolása', 'Kihajlás, ferde dúcok', '#szeles', '03'],
  ['berlini', 2, 'Berlini dúcolat', 'I/H-tartók + pallók, talajvíz felett', '#berlini', 'BME'],
  ['jet', 2, 'Jet-grouting fal', 'Acél jet-oszlopokban, kvázi vízzáró', '#jetfal', 'BME'],
  ['zagy', 2, 'Erősített zagyfal', 'Önszilárduló zagy + acélgerendák', '#zagyfal', 'BME'],
  ['dsm', 2, 'Mélykevert fal', 'Helyben kevert talajbeton + acél', '#dsmfal', 'BME'],
  ['szad', 2, 'Acél szádfal', 'Zárakkal kapcsolt, vízzáró, visszahúzható', '#szadfal', 'BME'],
  ['szadanyag', 2, 'Fa, vb., műanyag szádfal', 'Végleges partfalak, kikötők', '#szadanyag', '09'],
  ['colop', 2, 'Cölöpfal', 'Hézagos, érintkező, összemetsző', '#colopfal', 'BME'],
  ['resfal', 2, 'Réselt fal (résfal)', 'Merev, vízzáró, gyakran végleges', '#resfal', 'BME'],
  ['horgony', 3, 'Talajhorgony', 'Feszített, injektált – tiszta munkatér', '#horgony', '12'],
  ['passziv', 3, 'Passzív hátrahorgonyzás', 'Horgonyfal a szakadólapon kívül', '#passziv', '15'],
  ['cso', 3, 'Acél csőtámasz', 'Szemközti falak összetámasztása', '#csotamasz', '13'],
  ['topdown', 3, 'Támaszfödém (top-down)', 'Milánói módszer: felülről lefelé', '#topdown', '14'],
  ['szeg', 5, 'Talajszegezés', 'Szegek + háló + lőttbeton, lépcsőnként', '#szegezes', '11'],
  ['fagy', 4, 'Fagyasztott fal', 'Ideiglenes jégfal a talajban', '#fagyasztas', '16'],
  ['gat', 4, 'Gát élővízben', 'Munkatér a folyómederben', '#gat', '17'],
  ['vizalatti', 4, 'Víz alatti alaplemez', 'Lehorgonyzás felúszás ellen', '#vizalatti', '18'],
];
// Bélyegkép a technológia-kártyák tetejére: kis jelenet ugyanabból az elemtárból, mint a folyamatsorok (200 × 84, 1 m ≈ 5 px).
// A falaknál a munkatér felőli homlokzat látszik (így különböznek egymástól), a többinél a keresztmetszet.
function icon(k) {
  const s = svg('svg', { viewBox: '0 0 200 84', class: 'ti', 'aria-hidden': 'true', preserveAspectRatio: 'xMidYMid slice' });
  const { g_, R, P, C, Ln, F, SK, v } = K;
  const front = ['berlini', 'jet', 'zagy', 'dsm', 'szad', 'szadanyag', 'colop', 'resfal', 'fagy'].includes(k);
  const GY = front ? -8 : 26, FL = 66;
  const S = stage(s, { W: 200, H: 84, GY, plain: true, layers: front ? [{ k: k === 'fagy' ? 'sand' : 'clay', y: GY }] : [{ k: 'sand', y: GY }, { k: 'clay', y: 70 }], ...(k === 'gat' ? { GY: 62, hz: 22, layers: [{ k: 'gravel', y: 62 }] } : {}) });
  const { g, M } = S;
  const pit = (x0, x1, bot = FL) => K.pitP(g, M, [[x0, GY], [x0, bot], [x1, bot], [x1, GY]]);
  const exc = (x, y, sc = 0.44) => { const e = K.scl(g, sc, x, y); K.excavator(e, K.at(M, y), x, y - 12, { tool: 'dig', reach: 40 }); };
  const shade = (x, w) => { R(g, x, 0, w * 0.22, 84, F('dark', 0.16)); R(g, x + w * 0.78, 0, w * 0.22, 84, F('dark', 0.1)); R(g, x + w * 0.3, 0, w * 0.16, 84, F('halo', 0.22)); };
  const floor = (y = 70) => { R(g, 0, y, 200, 84 - y, F('sand')); R(g, 0, y, 200, 84 - y, 'fill:url(#pr-p-sand)'); Ln(g, 0, y, 200, y, SK('ground', 1.4)); };
  switch (k) {
    case 'rezsu': K.pitP(g, M, [[30, GY], [78, FL], [150, FL], [182, GY]]); exc(104, FL); break;
    case 'arok': pit(86, 114, 72); K.plankS(g, 86, GY - 5, 72, 1); K.plankS(g, 114, GY - 5, 72, -1);
      for (const y of [37, 54]) { const a = K.waleS(g, 89.6, y, 1, { w: 4.5, h: 8 }), b = K.waleS(g, 110.4, y, -1, { w: 4.5, h: 8 }); K.propH(g, a, b, y); }
      K.conduit(g, 100, 65.5, 6); K.spoil(g, M, 22, 44, 12, 'sand'); break;
    case 'tabla': pit(78, 122, 72); K.tbox(g, 78, 122, GY - 6, 70); K.conduit(g, 100, 65, 6.5); break;
    case 'szeles': pit(34, 166); K.plankS(g, 34, GY - 5, FL + 10, 1, { t: 4 }); K.plankS(g, 166, GY - 5, FL + 10, -1, { t: 4 });
      for (const d of [1, -1]) { const wx = d > 0 ? 38 : 162; K.waleS(g, wx, 38, d, { w: 5, h: 9 }); K.pipeL(g, wx + d * 5, 39, wx + d * 40, FL - 3, 2.6); R(g, wx + d * 40 - 7, FL - 5, 14, 6, 'fill:url(#pr-concg)'); }
      exc(92, FL, 0.4); break;
    case 'berlini': K.boardsF(g, 0, 200, 0, 56, { h: 8, wedge: false }); for (const x of [22, 74, 126, 178]) K.hbeamF(g, x, -4, 90, { w: 9 }); break;
    case 'jet': for (let x = 12; x < 210; x += 25) K.column(g, x, -6, 90, 15, 'jet'); for (let x = 12; x < 210; x += 25) K.hbeamF(g, x, -4, 90, { w: 7, hidden: true }); floor(); break;
    case 'zagy': K.slurry(g, 0, -2, 200, 90); for (let x = 20; x < 200; x += 40) K.hbeamF(g, x, -4, 90, { w: 8, hidden: true }); floor(); break;
    case 'dsm': for (let x = 0; x < 200; x += 40) { K.column(g, x + 20, -6, 90, 20.6, 'mix'); Ln(g, x, 0, x, 84, SK('dark2', 0.7, 'opacity:.5')); } for (let x = 20; x < 200; x += 40) K.hbeamF(g, x, -4, 90, { w: 8, hidden: true }); floor(); break;
    case 'szad': K.sheetF(g, -4, -4, 90, { pw: 13, n: 16 }); floor(72); break;
    case 'szadanyag':
      for (let x = 0; x < 66; x += 11) { R(g, x, 0, 11, 84, F('timber') + `;stroke:${v('timber2')};stroke-width:.7`); R(g, x, 0, 11, 84, 'fill:url(#pr-p-wood)'); }
      for (let x = 66; x < 134; x += 17) { K.concrete(g, x, -2, 17, 90, false); }
      for (let x = 134; x < 200; x += 11) { R(g, x, 0, 11, 84, F('pclean') + `;stroke:${v('steel3')};stroke-width:.6`); R(g, x + 1.5, 0, 2.5, 84, F('halo', 0.35)); }
      floor(72); break;
    case 'colop': for (let x = 0; x < 200; x += 25) { R(g, x, 0, 25, 84, 'fill:url(#pr-concg)'); R(g, x, 0, 25, 84, 'fill:url(#pr-p-conc)'); shade(x, 25); Ln(g, x, 0, x, 84, SK('concedge', 1)); } floor(72); break;
    case 'resfal': K.concrete(g, -2, -2, 204, 90, false); for (const x of [50, 100, 150]) { P(g, `M${x} 0 V84`, SK('concedge', 1.6)); P(g, `M${x + 2.5} 0 V84`, SK('halo', 0.9, 'opacity:.5')); } R(g, 0, 0, 200, 9, F('conc2')); Ln(g, 0, 9, 200, 9, SK('concedge', 1)); floor(72); break;
    case 'fagy': for (let x = 14; x < 210; x += 28) K.ice(g, x, -8, 92, 17); for (let x = 14; x < 210; x += 28) K.freezePipe(g, x, 2, 80); break;
    case 'horgony': case 'passziv': case 'szeg': {
      K.pitP(g, M, [[-4, GY], [-4, FL], [58, FL], [58, GY]]);
      if (k === 'szeg') {
        R(g, 58, GY - 2, 4.5, FL - GY + 2, 'fill:url(#pr-mixg)'); R(g, 58, GY - 2, 4.5, FL - GY + 2, SK('concedge', 0.8) + ';fill:none');
        for (const y of [33, 43, 53, 62]) K.nailA(g, K.axis(60.5, y, 12, 1), 84);
      } else {
        K.wallS(g, 63, GY - 5, 90, { t: 9 });
        if (k === 'horgony') { const y = 37; K.anchorA(g, K.axis(67, y, 22, 1), 0, 62, 50, {}); K.waleS(g, 58.5, y, -1, { w: 4, h: 9 }); K.aheadS(g, K.axis(54.5, y, 22, 1)); }
        else { const y = 36; Ln(g, 58, y, 168, y, SK('rebar', 1.8)); K.concrete(g, 164, GY + 2, 7, 26, false); K.waleS(g, 58.5, y, -1, { w: 4, h: 9 }); P(g, `M67 ${FL} L112 ${GY}`, SK('mark', 1.2, 'stroke-dasharray:4 3')); }
      }
      exc(14, FL, 0.4); break; }
    case 'cso': case 'topdown': {
      pit(40, 160, k === 'cso' ? FL : 60); K.wallS(g, 36, GY - 5, 90, { t: 9 }); K.wallS(g, 164, GY - 5, 90, { t: 9 });
      if (k === 'cso') for (const y of [36, 52]) { const a = K.waleS(g, 40.5, y, 1, { w: 4.5, h: 9 }), b = K.waleS(g, 159.5, y, -1, { w: 4.5, h: 9 }); K.pipeH(g, a, b, y, { r: 3.4 }); }
      else { K.slab(g, 40.5, 159.5, GY - 1, 5.5); K.slab(g, 40.5, 159.5, 44, 5); K.concrete(g, 97.5, GY + 4.5, 5, 80, false); R(g, 118, GY - 1.5, 16, 6.5, F('halo', 0.9)); exc(64, 60, 0.3); }
      break; }
    case 'gat': {
      K.sheetS(g, 58, 12, 84); K.sheetS(g, 142, 12, 84);
      R(g, 60.5, 21, 79, 41.5, 'fill:url(#pr-pitg)'); Ln(g, 60.5, 62, 139.5, 62, SK('ground', 1.3));
      K.pipeH(g, 61, 139, 30, { r: 2.6 }); K.pier(g, 100, 62, 40, 13); break; }
    case 'vizalatti': {
      pit(40, 160, 68); K.wallS(g, 36, GY - 5, 90, { t: 9 }); K.wallS(g, 164, GY - 5, 90, { t: 9 });
      K.water(g, 40.5, 34, 119, 26); K.concrete(g, 40.5, 59, 119, 9, false);
      for (let x = 58; x < 150; x += 21) { Ln(g, x, 66, x, 84, SK('rebar', 1.6)); R(g, x - 2.6, 73, 5.2, 12, F('grout2', 0.85), { rx: 2 }); }
      break; }
  }
  return s;
}
function initTechmap() {
  const box = $('#techmap'); if (!box) return;
  for (const [k, g, t, sub, href, v] of TECH) {
    box.append(h('a', { class: `tech grp${g === 5 ? 3 : g}`, href, 'data-g': g }, icon(k), v ? h('span', { class: v === 'BME' ? 'tv yt' : 'tv' }, '▶ ' + v) : null, h('b', {}, t), h('span', {}, sub)));
  }
  const f = $('#techFilter');
  f?.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $$('button', f).forEach((x) => x.classList.toggle('on', x === b));
    $$('.tech', box).forEach((el) => { el.hidden = !(b.dataset.f === 'all' || el.dataset.g === b.dataset.f); });
  });
}

/* ---------------------------------------------------------------- rézsű kalkulátor */
register('rezsu', (root) => {
  const { ctrls, viz, out } = shell(root, { foot: '<b>Szemléltető</b> geometriai összevetés: a rézsű megengedhető hajlását a valóságban állékonysági vizsgálat adja (szemcsés talajban elméletileg β ≤ φ). A padkát 4 m felett 1,5 m szélesen, a terhelésmentes sávot ~1 m-rel vettük fel.' });
  const sH = slider(ctrls, { label: 'Kiemelési mélység', sym: 'H', min: 1, max: 14, step: 0.5, value: 6, unit: 'm' });
  const tal = seg(ctrls, { label: 'Talaj', options: [{ v: 'sz', t: 'Szemcsés (c = 0)' }, { v: 'k', t: 'Kötött' }], value: 'sz' });
  const sPhi = slider(ctrls, { label: 'Belső súrlódási szög', sym: 'φ', min: 25, max: 40, step: 1, value: 32, unit: '°' });
  const sB = slider(ctrls, { label: 'Rézsűhajlás', sym: 'β', min: 18, max: 70, step: 1, value: 30, unit: '°', hint: 'Hajlás 1 : n, ahol n = 1/tg β' });
  const sD = slider(ctrls, { label: 'Szomszéd épület távolsága', sym: 'd', min: 2, max: 30, step: 0.5, value: 14, unit: 'm', hint: 'a gödör aljának szélétől (a függőleges fal helyétől)' });
  const s = figure(viz, 660, 390, 'fig pr-svg');
  const oA = stat(out, { label: 'Rézsű vízszintes kiterjedése', unit: 'm' });
  const oV = stat(out, { label: 'Többlet kiemelés oldalanként', unit: 'm³/fm', d: 1 });
  const oN = stat(out, { label: 'Hajlás', d: 2 });
  const vd = verdict(out); vd.el.style.gridColumn = '1 / -1';
  const { g_, R, P, Ln, F, SK, v } = K;
  const draw = () => {
    const H = sH.v, beta = sB.v, phi = sPhi.v, d = sD.v, sz = tal.v === 'sz';
    sPhi.el.style.display = sz ? '' : 'none';
    const n = 1 / Math.tan(rad(beta));
    const padka = H > 4 ? 1.5 : 0;
    const a = H * n + padka; // vízszintes kiterjedés
    const V = (H * H * n) / 2 + padka * (H / 2);
    // lépték: a rézsű, a szomszéd épület és a gödörfenék egy része férjen ki
    const W = 660, FH = 390, GY = 152, bw = 9, strip = 1;
    const span = Math.max(a + 4, d + bw + 0.6, 14);
    const k = Math.min(462 / span, 205 / H, 23);
    const X0 = 478;
    const X = (m) => X0 - m * k, Y = (m) => GY + m * k;
    const S = stage(s, { W, H: FH, GY, layers: sz ? [{ k: 'fill', y: GY }, { k: 'sand', y: GY + 0.8 * k }, { k: 'gravel', y: GY + Math.max(4, H * 0.75) * k }] : [{ k: 'fill', y: GY }, { k: 'clay', y: GY + 0.8 * k }, { k: 'clay2', y: GY + Math.max(4, H * 0.75) * k }] });
    const { g, M, ov } = S;
    const conflict = a + strip > d;
    // szomszéd épület pincével (a rézsű mögött), 1 m = 14 egység a tömb saját rajzában
    building(g, X(d + bw), GY, bw, 2, k, { base: 2.2, door: 1 });
    // a gödör: rézsű (padkával), a gödörfenék a jobb szélig
    const pts = [[X(a), GY]];
    if (padka) pts.push([X((H / 2) * n + padka), Y(H / 2)], [X((H / 2) * n), Y(H / 2)]);
    pts.push([X(0), Y(H)], [W + 4, Y(H)], [W + 4, GY]);
    K.pitP(g, M, pts);
    if (conflict) {
      const xe = X(Math.min(a + strip, d + bw));
      R(ov, xe, GY - 3, X(d) - xe, 2.2 * k + 6, F('mark', 0.3) + `;stroke:${v('mark')};stroke-width:1.2;stroke-dasharray:5 3`);
    }
    // terhelésmentes sáv a rézsűkorona mögött, mögötte depónia és munkás
    R(g, X(a + strip), GY - 3.5, strip * k, 3.5, F('ok', 0.9));
    const free = d - a - strip;
    if (!conflict && free > 7) heap(g, M, X(a + strip + 4.6), 3.4 * k, 1.1 * k, sz ? 'sand' : 'clay');
    if (!conflict && free > 2.4) K.man(g, { x: X(a + strip + 1.3), GY, S: k, face: 1 });
    // gödörfenék: kotró a rézsűlábnál (léptékben), ha kifér
    const mk = Math.min(1.25, k / MS), tipX = X0 + 26 * mk;
    if (tipX + (44 + 62) * mk < W - 4) { const mg = K.scl(g, mk, tipX, Y(H)); K.excavator(mg, K.at(M, Y(H)), tipX, Y(H) - 12, { tool: 'dig', reach: 44 }); }
    // a függőleges fal változata szaggatottal + a mélység
    Ln(ov, X(0), GY - 10, X(0), Y(H) + 14, SK('steel3', 2.4, 'stroke-dasharray:7 4'));
    P(ov, `M${X(0) - 5} ${GY} h10 M${X(0) - 5} ${Y(H)} h10`, SK('labline', 1.2));
    S.txt(X(0) - 8, GY + 16 * S.fk, 'H = ' + fmt(H, 1) + ' m', { anchor: 'end', b: true });
    S.tag(X(0) + 12, Y(H) + 24, 'itt állna a függőleges fal', { fs: 10, to: [X(0), Y(H) + 10] });
    // méretek, feliratok
    S.dimH(X(a), X(0), GY - 30, fmt(a, 1) + ' m');
    S.txt(X(H * n * (padka ? 0.25 : 0.5)) - 12, Y(H * (padka ? 0.75 : 0.5)) + 20 * S.fk, `β = ${beta}°`, { anchor: 'end', b: true, fs: 12.5 });
    if (!conflict && free > 6) S.tag(X(a + strip) + 4, GY - 54, 'terhelésmentes sáv', { anchor: 'end', fs: 10, to: [X(a + strip / 2), GY - 5] });
    S.tag(X(d + bw / 2), GY + 2.2 * k + 16, 'szomszéd épület', { anchor: 'middle', fs: 10 });
    oA.set(a, conflict ? 'bad' : null);
    oV.set(V);
    oN.set(0, null, '1 : ' + fmt(n, 2));
    if (conflict) vd.set('bad', 'Nem fér el – megtámasztott fal kell', `A rézsű (és a terhelésmentes sáv) ${fmt(a + strip - d, 1)} m-rel a szomszéd épület alá nyúlna. Itt függőleges, megtámasztott határolás kell.`);
    else if (sz && beta > phi) vd.set('bad', 'Túl meredek', `Kohéziómentes talajban a rézsű nem lehet meredekebb a belső súrlódási szögnél: β = ${beta}° > φ = ${phi}°.`);
    else if (!sz && beta > 60) vd.set('warn', 'Csak rövid ideig, ellenőrzéssel', 'Kötött talajban meredekebb rézsű is megállhat rövid ideig, de kiszáradás, átázás, rétegvíz rontja – állékonysági vizsgálat kell.');
    else vd.set('ok', 'Elfér', `A rézsű ${fmt(a, 1)} m széles sávot foglal el oldalanként${padka ? ', 1,5 m-es padkával' : ''}. Ne feledd: a kiemelt talajt a szakadólapon kívül kell deponálni, majd rétegesen visszatömöríteni.`);
  };
  [sH, sPhi, sB, sD].forEach((c) => c.on(draw)); tal.on(draw);
  draw(); autoRedraw(s, draw);
});

defineQuiz('alapok', 'Kvíz – áttekintés', [
  { q: 'Mi a különbség az alapárok és a munkaárok között?', a: ['Az alapárok egy sávalap, a munkaárok egy egész létesítmény (pl. közmű) számára készül', 'A munkaárok mindig mélyebb 6 m-nél', 'Nincs különbség, a kettő szinonima', 'Az alapárok mindig rézsűs, a munkaárok mindig dúcolt'], c: 0, e: 'Alaptest helyén alapárok/alapgödör, egész építmény számára munkaárok/munkagödör. A munkaárok keskeny (jellemzően 1–3 m), vonalas létesítményekhez.' },
  { q: 'Melyik NEM tartozik a munkagödör nagyságát meghatározó tényezők közé?', a: ['Az építmény méretei', 'A közlekedési, szállítási igények', 'A víztelenítési igények', 'A talaj belső súrlódási szöge'], c: 3, e: 'A gödör nagyságát az építmény méretei, a közlekedési-szállítási igények és a víztelenítési igények határozzák meg. A talaj tulajdonságai (pl. a súrlódási szög) a határolás <i>módját</i> befolyásolják.' },
  { q: 'Melyik a négy egyensúlyi elv egyike?', a: ['Hátrahorgonyzás a megtámasztandó talajtömeg mögé', 'A talaj felfagyasztása mindig', 'A talajvíz megemelése', 'A gödör lefedése fóliával'], c: 0, e: 'Belső megtámasztás, befogás, saját vagy bevont súly, hátrahorgonyzás – és ezek kombinációi.' },
  { q: 'Mi igaz a végleges munkatérhatárolásra?', a: ['Az építmény része lesz (pl. mélygarázs, aluljáró, alagút)', 'Mindig fából készül', 'Az építmény elkészülte után elbontják', 'Csak rézsűs lehet'], c: 0, e: 'Az ideiglenes határolás szerepe a felszín alatti építmény elkészülte után megszűnik; a végleges az építmény része lesz.' },
]);
defineQuiz('rezsu', 'Kvíz – rézsűs munkatérhatárolás', [
  { q: 'Kohéziómentes szemcsés talajban mekkora lehet legfeljebb a rézsű hajlásszöge?', a: ['A belső súrlódási szög (β ≤ φ)', '45° + φ/2', 'Bármekkora, ha a rézsű rövid', '90°, ha nincs talajvíz'], c: 0, e: 'Kohéziómentes talajban a rézsűhajlás nem lehet nagyobb a belső súrlódási szögnél. A pontos értéket állékonysági vizsgálat adja.' },
  { q: 'Milyen magasság felett célszerű a rézsűbe padkát építeni?', a: ['3–5 m felett', '0,5 m felett', '20 m felett', 'Soha nem célszerű'], c: 0, e: 'Magasabb, 3–5 m-nél nagyobb rézsűnél padka beépítése célszerű.' },
  { q: 'Mekkora felszíni terhelés vehető figyelembe a rézsű méretezésénél szabvány szerint (minimum)?', a: ['10 kPa', '1 kPa', '100 kPa', '0 kPa, mert tilos deponálni'], c: 0, e: 'Célszerű előírni, hogy a szakadólapon belül ne legyen deponálás, ugyanakkor a méretezésben min. 10 kPa felszíni teher figyelembe vehető.' },
  { q: 'Melyik réteghelyzet különösen veszélyes rézsűs kiemelésnél?', a: ['A gödör felé lejtő agyagréteg, főleg rétegvízzel', 'A vízszintes, kemény agyagréteg a gödörfenék alatt', 'A gödörtől elfelé lejtő homokréteg', 'A terepszint közeli humuszréteg'], c: 0, e: 'A befelé lejtő agyagréteg mentén – különösen rétegvíz mellett – a rézsű megcsúszhat; a talajvíz nem várt emelkedése is okozhat rézsűmozgást.' },
  { q: 'Hogyan nő a rézsűs kiemelés talajtömege a gödör mélységével (azonos rézsűhajlásnál)?', a: ['A mélység négyzetével', 'A mélységgel egyenesen arányosan', 'A mélység köbével', 'Nem függ a mélységtől'], c: 0, e: 'A rézsű keresztmetszete háromszög: területe H²-tel arányos – ezért mély gödörnél a rézsű nem feltétlenül a legolcsóbb megoldás.' },
]);

function init() { initFaktor(); initTechmap(); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
