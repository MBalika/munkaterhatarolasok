// Saját rajzok a korábbi előadásanyagból átvett ábrák helyett (2026-11-29).
// Használat:  <figure class="own-fig" data-fig="név"><figcaption>…</figcaption></figure>          – egy kép
//             <div class="pr-strip own-strip" data-fig="név"></div>                              – lépéssor (mint a folyamatábrák)
// A rajz a jelenetkönyvtárból (scene.js stage/oblique, proc.js KIT) készül, a nézetbe érve rajzolódik ki;
// a helyét a viewBox előre lefoglalja, így a lusta kirajzolás nem tolja el az oldalt.
import { h, svg, EN } from './core.js';
import { K, stage, autoRedraw, oblique } from './scene.js';
const { g_, R, P, C, E, Ln, F, SK, v } = K;

const FIG = {};
/** egy kép: W × H, draw(svg) */
const one = (name, W, H, draw) => { FIG[name] = { W, H, draw }; };
/** lépéssor: lépések { t, d, W, H, draw } */
const strip = (name, steps) => { FIG[name] = { steps }; };

/* ------------------------------------------------------------------ közös elemek */
const WOOD = 'fill:url(#pr-s-wood)';
const WEDGE = `stroke:${v('timber2')};stroke-width:.7;stroke-linejoin:round`;
const WST = { front: WOOD, right: WOOD, top: F('timber'), edge: WEDGE, shR: 0.16, shT: 0 };
const STEEL = { front: F('steel2'), right: F('steel3'), top: F('steel1'), edge: `stroke:${v('steel3')};stroke-width:.7;stroke-linejoin:round`, shR: 0.1 };
/** térbeli nézet háttere: ég a távoli várossal, a horizont alatt világos „papír” */
const open3d = (s, W, H, hz) => { const S = stage(s, { W, H, GY: hz, layers: [] }); R(S.g, -2, hz, W + 4, H - hz + 2, F('labbg')); return S; };
const at = (O, x, y, z) => O.p(x, y, z);
const tagTo = (S, O, x, y, text, q, a = {}) => S.tag(x, y, text, { ...a, to: at(O, ...q) });
const manAt = (S, O, x, y, z, o = {}) => { const [X, Y] = O.p(x, y, z); K.man(o.in ?? S.g, { x: X, GY: Y, S: O.s, face: 1, ...o }); return [X, Y]; };

/* Árok hosszában nézve: az árok x irányban fut, a közeli fal ki van vágva, a túlsó fal az y = Yt síkban áll.
   A túlsó fal burkolata szemből látszik, a dúcok felénk nyúlnak (a vágásnál a bütüjük látszik). */
/** függőleges pallók a túlsó falon (y = Yt), x0 → x1, zt … zb */
function vPlanks(g, O, Yt, x0, x1, zt, zb, o = {}) {
  const t = o.t ?? 0.06, pw = o.pw ?? 0.24;
  for (let x = x0; x < x1 - 0.02; x += pw) O.box(g, x, Math.min(x1, x + pw - 0.008), Yt - t, Yt, zb, zt, o.st ?? WST);
}
/** vízszintes pallók (deszkák) a túlsó falon, alulról felfelé */
function hBoards(g, O, Yt, x0, x1, zt, zb, o = {}) {
  const t = o.t ?? 0.06, ph = o.ph ?? 0.22;
  for (let z = zb; z < zt - 0.02; z += ph) O.box(g, x0, x1, Yt - t, Yt, z, Math.min(zt, z + ph - 0.014), o.st ?? WST);
}
/** vízszintes heveder a pallók előtt */
function waleX(g, O, Yf, x0, x1, z, o = {}) { const t = o.t ?? 0.14, hh = o.h ?? 0.17; O.box(g, x0, x1, Yf - t, Yf, z - hh / 2, z + hh / 2, o.st ?? WST); }
/** függőleges heveder (oszlop) a pallók előtt */
function postX(g, O, Yf, x, zt, zb, o = {}) { const t = o.t ?? 0.14, w = o.w ?? 0.17; O.box(g, x, x + w, Yf - t, Yf, zb, zt, o.st ?? WST); }
/** kör keresztmetszetű dúc y irányban (felénk), a vágott bütüvel */
function strutY(g, O, x, z, y0, y1, r = 0.075, o = {}) {
  const col = o.col ?? 'timber';
  O.cylY(g, x, z, r, y0, y1, F(col) + `;stroke:${v(o.col2 ?? 'timber2')};stroke-width:.8`);
  if (col === 'timber') O.cylY(g, x, z, r, y0, y1, WOOD + ';opacity:.5');
  O.cylY(g, x, z + r * 0.45, r * 0.32, y0, y1, F('halo', 0.2));
  const [cx, cy] = O.p(x, y0, z), Rr = r * O.s;
  C(g, cx, cy, Rr, F(col === 'timber' ? 'timber' : 'steel1') + `;stroke:${v(o.col2 ?? 'timber2')};stroke-width:.9`);
  if (col === 'timber') { C(g, cx, cy, Rr * 0.62, SK('timber2', 0.6) + ';fill:none'); C(g, cx, cy, Rr * 0.28, SK('timber2', 0.6) + ';fill:none'); }
}
/** metszet a jobb oldali vágáson (x = X1): pl. a fenék alá hajtott pallóvég */
function cutR(g, O, X1, y0, y1, z0, z1, st = WOOD) { const q = [[X1, y0, z1], [X1, y1, z1], [X1, y1, z0], [X1, y0, z0]]; O.face(g, q, st, 0.12); P(g, O.d(q), WEDGE + ';fill:none'); }
/** lefelé mutató nyíl (utánhajtás) */
function downArrow(S, x, y, len, c = 'acc') { S.force(x, y - len, x, y, { c, w: 2.4, s: 8 }); }
/** árok a talajtömbben: c = { x0, x1, Yt, Y, dig, zb, layers }; visszaadja a vágott csoportot (az árok belseje) */
function trench(S, O, c) {
  const cav = { x0: c.x0 - 0.01, x1: c.x1 + 0.01, y0: -0.01, y1: c.Yt, z: -c.dig };
  const B = { x0: c.x0, x1: c.x1, Y: c.Y, zb: c.zb, layers: c.layers, cavs: [cav] };
  O.block(S.g, B);
  return { B, cav, cg: O.cavity(S.g, B, cav) };
}
const LAYT = [{ k: 'fill', z: 0 }, { k: 'clay', z: -0.4 }, { k: 'sand', z: -2.9 }];

/* ================================================================== 1.4 rézsűs munkagödör – elvi metszet */
one('rezsuElv', 640, 380, (s) => {
  const W = 640, H = 380, GY = 112, k = 26;
  const S = stage(s, { W, H, GY, layers: [{ k: 'fill', y: GY }, { k: 'clay', y: GY + 0.8 * k }, { k: 'sand', y: GY + 5.6 * k }] });
  const { g, M, ov } = S;
  const xc = 262, pad = [376, GY + 3.5 * k], pad2 = [415, GY + 3.5 * k], toe = [512, GY + 6.5 * k];
  const ft = toe[1];
  // depónia a szakadólapon kívül, munkás
  K.spoil(g, M, 84, 112, 1.55 * k, 'clay');
  // övárok a rézsűkorona mögött
  P(g, `M${xc - 26} ${GY} L${xc - 20} ${GY + 7} L${xc - 12} ${GY + 7} L${xc - 6} ${GY}Z`, 'fill:url(#pr-pitg)');
  P(g, `M${xc - 23} ${GY + 4.5} L${xc - 9} ${GY + 4.5} L${xc - 12} ${GY + 7} L${xc - 20} ${GY + 7}Z`, F('water', 0.75));
  // a gödör: rézsű padkával, talpárok, gödörfenék
  K.pitP(g, M, [[xc, GY], pad, pad2, toe, [toe[0] + 6, ft + 11], [toe[0] + 22, ft + 11], [toe[0] + 28, ft], [W + 4, ft], [W + 4, GY]]);
  P(g, `M${toe[0] + 3} ${ft + 5.5} L${toe[0] + 25} ${ft + 5.5} L${toe[0] + 22} ${ft + 11} L${toe[0] + 6} ${ft + 11}Z`, F('water', 0.75));
  C(g, toe[0] + 14, ft + 7.5, 3.2, F('steel1') + `;stroke:${v('steel3')};stroke-width:1`);
  // csapadékvíz a padkán (lejtés a rézsű felé, vízelvezető)
  P(g, `M${pad[0] + 3} ${pad[1] - 2} h${pad2[0] - pad[0] - 6}`, SK('water', 2.2, 'stroke-linecap:round;opacity:.8'));
  // kotró a gödör fenekén, a rézsűláb közelében
  const mk = 0.72, tipX = toe[0] + 40;
  const mg = K.scl(g, mk, tipX, ft); K.excavator(mg, K.at(M, ft), tipX, ft - 12, { tool: 'dig', reach: 40 });
  K.man(g, { x: 152, GY, S: k, face: 1 });
  // méretezési felszíni teher a szakadólapon belül
  for (let x = 174; x <= 230; x += 14) S.force(x, GY - 30, x, GY - 2, { c: 'push', w: 1.8, s: 6 });
  Ln(ov, 168, GY - 30, 236, GY - 30, SK('push', 1.6));
  // szakadólap
  P(ov, `M${toe[0]} ${ft} C ${toe[0] - 92} ${ft - 14}, ${xc - 30} ${GY + 90}, ${152} ${GY}`, SK('push', 1.8, 'stroke-dasharray:8 5;stroke-linecap:round'));
  // hajlásszög a rézsűlábnál
  const bt = Math.atan2(toe[1] - pad2[1], toe[0] - pad2[0]), r = 40;
  Ln(ov, toe[0] - 62, ft, toe[0], ft, SK('labline', 1.1, 'stroke-dasharray:4 3'));
  P(ov, `M${toe[0] - r} ${ft} A${r} ${r} 0 0 1 ${(toe[0] - r * Math.cos(bt)).toFixed(1)} ${(ft - r * Math.sin(bt)).toFixed(1)}`, SK('acc', 2));
  S.txt(toe[0] - r - 6, ft - 10, 'β', { anchor: 'end', b: true, fs: 15, c: 'acc' });
  // méretek
  S.dimV(608, GY, pad[1], '3–5 m', { side: -1 });
  S.dimH(pad[0], pad2[0], pad[1] - 16, EN ? 'berm ≥ 1 m' : 'padka ≥ 1 m', { fs: 10.5 });
  // feliratok
  S.tag(28, GY - 66, EN ? 'spoil heap: outside the slip surface' : 'deponált talaj: a szakadólapon kívül', { to: [96, GY - 30] });
  S.tag(250, GY - 48, EN ? 'q ≥ 10 kPa in the design' : 'q ≥ 10 kPa a méretezésben', { anchor: 'start' });
  S.tag(300, GY + 34, EN ? 'catch drain' : 'övárok', { to: [xc - 16, GY + 4] });
  S.tag(150, GY + 140, EN ? 'slip surface' : 'szakadólap', { to: [262, GY + 92] });
  S.tag(612, ft + 40, EN ? 'toe drain' : 'talpárok', { anchor: 'end', to: [toe[0] + 14, ft + 8] });
  S.tag(toe[0] - 54, ft + 34, EN ? 'β ≤ φ  (if c = 0)' : 'β ≤ φ  (ha c = 0)', { anchor: 'end', to: [toe[0] - 30, ft - 8] });
  S.tag(446, GY + 26, EN ? 'water drained' : 'vízelvezetés', { anchor: 'start', to: [pad[0] + 24, pad[1] - 3] });
});

/* ================================================================== 2.3 pallózási módok */
// a) állított pallózás: a teljes mélység kiemelése után függőleges pallók, vízszintes hevederek, dúcok
one('palloA', 640, 360, (s) => {
  const W = 640, H = 360, O = oblique(null, { ox: 46, oy: 104, s: 70, a: 0.5, b: 0.42 });
  const S = open3d(s, W, H, 54);
  const X1 = 6.2, Yt = 1.25, dig = 2.3, top = 0.08, t = 0.06, tw = 0.14, Yf = Yt - t;
  const { cg } = trench(S, O, { x0: -1.5, x1: X1, Yt, Y: 3.0, dig, zb: -3.4, layers: LAYT });
  vPlanks(cg, O, Yt, -1.5, X1, top, -dig);
  for (const z of [-0.45, -1.75]) waleX(cg, O, Yf, -1.5, X1, z, { t: tw });
  manAt(S, O, 2.55, 0.55, -dig, { in: cg, face: -1, lean: 3 });
  for (const x of [5.3, 3.5, 1.7]) for (const z of [-0.45, -1.75]) strutY(cg, O, x, z, 0, Yf - tw);
  vPlanks(S.g, O, Yt, -1.5, X1, top, 0);
  O.mound(S.g, 4.6, 2.3, 1.3, 0.55, 0.5, 'clay');
  tagTo(S, O, 14, 300, EN ? 'vertical planks' : 'függőleges pallók', [0.5, Yt - t, -1.1]);
  tagTo(S, O, 222, 334, EN ? 'horizontal wale' : 'vízszintes heveder', [2.6, Yf - tw, -1.75], { anchor: 'start' });
  tagTo(S, O, 446, 334, EN ? 'strut' : 'dúc', [5.3, 0.2, -1.75], { anchor: 'start' });
  tagTo(S, O, 14, 22, EN ? 'top ~5 cm above ground' : 'a palló kb. 5 cm-rel a terep fölé ér', [1.2, Yt - 0.03, top]);
  tagTo(S, O, 626, 300, EN ? 'excavation base' : 'gödör fenékszintje', [6.0, 0.5, -dig], { anchor: 'end' });
});

// b), c) lépéssorok: kisebb nézet
const PV = { X1: 4.4, Yt: 1.1, Y: 2.6, zb: -3.3, layers: LAYT };
const pView = () => oblique(null, { ox: 26, oy: 92, s: 42, a: 0.5, b: 0.42 });
const PW = 290, PH = 250;
function pbScene(s, st) {
  const O = pView(), S = open3d(s, PW, PH, 46), { X1, Yt } = PV, t = 0.06, tw = 0.13, Yf = Yt - t;
  const dig = [0.9, 0.9, 1.9][st];
  const { cg } = trench(S, O, { ...PV, x0: -1, x1: X1, dig });
  if (st > 0) {
    const pb = st === 1 ? -1.35 : -2.35, ptop = st === 1 ? 0.55 : 0.1, zs = st === 1 ? [-0.4] : [-0.4, -1.45];
    vPlanks(cg, O, Yt, -1, X1, ptop, pb);
    for (const z of zs) waleX(cg, O, Yf, -1, X1, z, { t: tw });
    for (const x of [3.6, 1.2]) for (const z of zs) strutY(cg, O, x, z, 0, Yf - tw, 0.07);
    cutR(S.g, O, X1, Yt - t, Yt, pb, -dig);
    vPlanks(S.g, O, Yt, -1, X1, ptop, 0);
    if (st === 1) {
      tagTo(S, O, 160, 236, EN ? 'driven below the base' : 'a fenék alá hajtva', [X1, Yt - 0.03, (pb - dig) / 2 - 0.1], { anchor: 'start' });
      tagTo(S, O, 10, 236, EN ? 'wale + struts' : 'heveder + dúcok', [1.2, 0.3, -0.4]);
    } else {
      const [ax, ay] = O.p(2.4, Yt - 0.03, ptop); downArrow(S, ax, ay - 3, 26);
      S.tag(ax + 10, ay - 26, EN ? 'driven down' : 'utánhajtás', { anchor: 'start' });
      tagTo(S, O, 10, 236, EN ? 'new wale + struts' : 'új heveder + dúcok', [1.2, 0.3, -1.45]);
    }
  } else {
    S.dimV(O.p(X1, 0, 0)[0] + 10, O.p(0, 0, 0)[1], O.p(0, 0, -dig)[1], 'm₀', { side: 1 });
    tagTo(S, O, 10, 236, EN ? 'unsupported face' : 'szabad talajfal', [1.6, Yt, -0.5]);
  }
  return S;
}
strip('palloB', [
  { t: EN ? 'Dig to m₀' : 'Kiemelés m₀-ig', d: EN ? 'The trench is dug to the depth m₀ that stands unsupported for a short time.' : 'Az árkot addig a mélységig emelik ki, amely rövid ideig megtámasztás nélkül is megáll (m₀).', W: PW, H: PH, draw: (s) => pbScene(s, 0) },
  { t: EN ? 'Planks, wales, struts' : 'Pallók, heveder, dúcok', d: EN ? 'The planks are set and driven a little below the base; wales and struts brace them.' : 'A pallókat beállítják és a fenék alá hajtják, hevederrel és dúcokkal kitámasztják.', W: PW, H: PH, draw: (s) => pbScene(s, 1) },
  { t: EN ? 'Deepen, drive down' : 'Mélyítés, utánhajtás', d: EN ? 'Each further step is dug and the planks are driven down after it; a new wale and strut row follows.' : 'Fogásonként mélyítenek, a pallókat utánhajtják, majd újabb heveder- és dúcsor következik.', W: PW, H: PH, draw: (s) => pbScene(s, 2) },
]);

function pcScene(s, st) {
  const O = pView(), S = open3d(s, PW, PH, 46), { X1, Yt } = PV, t = 0.06, tw = 0.13, Yf = Yt - t, m = 0.9;
  const dig = [m, m, 2 * m, 2 * m][st];
  const { cg } = trench(S, O, { ...PV, x0: -1, x1: X1, dig });
  const posts = [0.35, 2.1, 3.85];
  if (st > 0) {
    const zb = st === 3 ? -2 * m : -m, pz = st === 3 ? [0.12, -2 * m + 0.02] : [0.12, -m + 0.04];
    hBoards(cg, O, Yt, -1, X1, 0.02, zb);
    for (const x of posts) postX(cg, O, Yf, x - 0.08, pz[0], pz[1], { t: tw });
    const zs = st === 3 ? [-0.35, -1.45] : [-0.45];
    for (const x of posts.slice().reverse()) for (const z of zs) strutY(cg, O, x, z, 0, Yf - tw, 0.07);
    for (const x of posts) postX(S.g, O, Yf, x - 0.08, pz[0], 0, { t: tw });
  }
  const dx = O.p(X1, 0, 0)[0] + 10;
  if (st === 0) S.dimV(dx, O.p(0, 0, 0)[1], O.p(0, 0, -m)[1], 'm', { side: 1 });
  if (st === 2) S.dimV(dx, O.p(0, 0, -m)[1], O.p(0, 0, -2 * m)[1], 'm', { side: 1 });
  if (st === 1) { tagTo(S, O, 10, 236, EN ? 'horizontal boards' : 'vízszintes pallók', [1.2, Yt - 0.03, -0.75]); tagTo(S, O, 150, 26, EN ? 'vertical wale' : 'függőleges heveder', [2.06, Yf - tw, -0.1], { anchor: 'start' }); }
  if (st === 2) tagTo(S, O, 10, 236, EN ? 'unsupported step' : 'szabad lépcső', [1.2, Yt, -1.5]);
  if (st === 3) tagTo(S, O, 10, 236, EN ? 'boards to the base' : 'pallózás a fenékig', [1.2, Yt - 0.03, -1.6]);
  return S;
}
strip('palloC', [
  { t: 'A', d: EN ? 'Dig the first step to the depth m that stands unsupported.' : 'Az első fogást a megtámasztás nélkül megálló m mélységig emelik ki.', W: PW, H: PH, draw: (s) => pcScene(s, 0) },
  { t: 'B', d: EN ? 'Horizontal boards along the face, vertical wales and struts.' : 'A falra vízszintes pallók kerülnek, elé függőleges hevederek és dúcok.', W: PW, H: PH, draw: (s) => pcScene(s, 1) },
  { t: 'C', d: EN ? 'The next step is dug below the boarded part.' : 'A bepallózott rész alatt kiemelik a következő lépcsőt.', W: PW, H: PH, draw: (s) => pcScene(s, 2) },
  { t: 'D', d: EN ? 'Boards are added down to the base; longer wales, more struts.' : 'A pallózást a fenékig folytatják; hosszabb hevederek, újabb dúcsor.', W: PW, H: PH, draw: (s) => pcScene(s, 3) },
]);

/* ================================================================== 3.2 széles gödör: összetámasztás alátámasztással és merevítéssel */
/** x irányú acélcső (dúc): hengeres árnyalás, karimák a végeken */
function tubeX(g, O, x0, x1, y, z, r) {
  const [ax, ay] = O.p(x0, y, z), [bx] = O.p(x1, y, z), R2 = r * O.s;
  R(g, ax, ay - R2, bx - ax, 2 * R2, 'fill:url(#pr-cylh)' + `;stroke:${v('steel3')};stroke-width:.8`);
  for (const xx of [ax + 2, bx - 4]) R(g, xx, ay - R2 - 2, 2.4, 2 * R2 + 4, F('steel3'));
}
one('szelesMerev', 640, 400, (s) => {
  const W = 640, H = 400, O = oblique(null, { ox: 92, oy: 118, s: 34, a: 0.5, b: 0.42 });
  const S = open3d(s, W, H, 54);
  const B = 9.0, dig = 4.6, L = 8.4, zs = -1.3;
  const cav = { x0: 0, x1: B, y0: -0.01, y1: L, z: -dig };
  const blk = { x0: -2.8, x1: B + 3.2, Y: 9.6, zb: -6.2, layers: [{ k: 'fill', z: 0 }, { k: 'clay', z: -0.6 }, { k: 'sand', z: -3.6 }], cavs: [cav] };
  O.block(S.g, blk);
  const cg = O.cavity(S.g, blk, cav, { left: 'fill:url(#pr-sheetg)', back: 'fill:url(#pr-sheetg)' });
  // szádfal hullámai a bal és a hátsó falon
  for (let y = 0.25; y < L; y += 0.5) P(cg, O.d([[0.02, y, 0.15], [0.02, y, -dig]]).slice(0, -1), SK('dark', 0.8, 'opacity:.45'));
  for (let x = 0.25; x < B; x += 0.5) P(cg, O.d([[x, L - 0.02, 0.15], [x, L - 0.02, -dig]]).slice(0, -1), SK('dark', 0.8, 'opacity:.4'));
  // munkások a gödör fenekén, az oszlopok között
  manAt(S, O, 4.4, 2.2, -dig, { in: cg, face: 1, lean: 14, squat: 0.2 });
  manAt(S, O, 7.4, 4.9, -dig, { in: cg, face: -1, lean: 6 });
  const rows = [7.0, 4.6, 2.2], px = [3.0, 6.0];
  // hevederek (bal és jobb fal), vízszintes összekötések az oszlopok fölött, átlós merevítés a dúcsík alatt
  O.box(cg, 0, 0.32, 0.4, L - 0.2, zs - 0.22, zs + 0.22, STEEL);
  O.box(cg, B - 0.32, B, 0.4, L - 0.2, zs - 0.22, zs + 0.22, STEEL);
  for (const x of px) O.box(cg, x - 0.13, x + 0.13, rows[2] - 0.15, rows[0] + 0.15, zs - 0.46, zs - 0.2, STEEL);
  const dg = (a, b) => { const [x1, y1] = O.p(...a), [x2, y2] = O.p(...b); Ln(cg, x1, y1, x2, y2, SK('steel3', 2.4, 'stroke-linecap:round')); Ln(cg, x1, y1 - 0.8, x2, y2 - 0.8, SK('steel1', 0.8, 'opacity:.7')); };
  for (let i = 0; i < 2; i++) { const ya = rows[i + 1], yb = rows[i]; dg([px[0], ya, zs - 0.3], [px[1], yb, zs - 0.3]); dg([px[1], ya, zs - 0.3], [px[0], yb, zs - 0.3]); }
  // oszlopok (függőleges alátámasztás) és dúcok, hátulról előre
  for (const y of rows) {
    for (const x of px) {
      O.box(cg, x - 0.11, x + 0.11, y - 0.11, y + 0.11, -dig, zs - 0.46, STEEL);
      O.box(cg, x - 0.4, x + 0.4, y - 0.4, y + 0.4, -dig, -dig + 0.25, { front: 'fill:url(#pr-s-conc)', right: 'fill:url(#pr-s-conc)', top: F('conc1') });
    }
    tubeX(cg, O, 0.32, B - 0.32, y, zs, 0.2);
  }
  // a gödör fenekéről nézve: a dúcok, oszlopok és merevítések „erdeje”
  tagTo(S, O, 14, 30, EN ? 'strut (steel tube)' : 'dúc (acélcső)', [1.2, rows[0], zs + 0.1]);
  tagTo(S, O, 626, 30, EN ? 'horizontal tie between the struts' : 'vízszintes összekötés a dúcok között', [px[1], rows[0] - 0.6, zs - 0.33], { anchor: 'end' });
  tagTo(S, O, 626, 66, EN ? 'diagonal bracing in plan' : 'átlós merevítés vízszintes síkban', [4.5, 5.8, zs - 0.3], { anchor: 'end' });
  tagTo(S, O, 14, 352, EN ? 'vertical support (post)' : 'függőleges alátámasztás (oszlop)', [px[0], rows[2], zs - 1.6]);
  tagTo(S, O, 14, 386, EN ? 'wale on the sheet pile wall' : 'heveder a szádfalon', [0.25, 1.0, zs]);
  tagTo(S, O, 626, 386, EN ? 'crowded working space' : 'zsúfolt munkatér', [6.6, 3.0, -dig + 0.6], { anchor: 'end' });
});

/* kihajlási hossz két síkban: oldalnézet és felülnézet, alátámasztás nélkül és alátámasztással */
function buckle(S, x0, x1, y, n, amp, c, vert) {
  let d = ''; const N = 60;
  for (let i = 0; i <= N; i++) { const t = i / N, x = x0 + (x1 - x0) * t, w = amp * Math.abs(Math.sin(Math.PI * n * t)) * (i % 2 ? 1 : 1); const yy = y - w * (vert ? 1 : 1); d += (i ? ' L' : 'M') + x.toFixed(1) + ' ' + yy.toFixed(1); }
  P(S.ov, d, SK(c, 2, 'stroke-dasharray:6 4;stroke-linecap:round') + ';fill:none');
}
function bkScene(s, plan) {
  const W = 300, H = 250, S = stage(s, { W, H, GY: 0, layers: [], plain: true });
  R(S.g, -2, -2, W + 4, H + 4, F('labbg'));
  const x0 = 34, x1 = 266, yA = 78, yB = 186, wallC = 'sheet2';
  const wall = (x) => { R(S.g, x - 7, 30, 14, 200, 'fill:url(#pr-sheetg)'); Ln(S.g, x, 30, x, 230, SK('dark', 0.8, 'opacity:.4')); };
  wall(x0 - 7); wall(x1 + 7);
  const strut = (y) => R(S.g, x0, y - 5, x1 - x0, 10, 'fill:url(#pr-cylh)' + `;stroke:${v('steel3')};stroke-width:.8`);
  // fent: alátámasztás nélkül – egy nagy félhullám; lent: két alátámasztással – három kis félhullám
  const xs = [x0 + (x1 - x0) / 3, x0 + 2 * (x1 - x0) / 3];
  strut(yA); buckle(S, x0, x1, yA, 1, 30, 'push');
  S.dimH(x0, x1, yA + 30, 'L');
  if (!plan) {
    strut(yB);
    for (const x of xs) { R(S.g, x - 4, yB + 5, 8, 228 - yB, F('steel2') + `;stroke:${v('steel3')};stroke-width:.7`); R(S.g, x - 12, 226, 24, 6, F('conc2')); }
    buckle(S, x0, x1, yB, 3, 12, 'ok');
    S.dimH(x0, xs[0], yB + 26, 'L/3');
  } else {
    const y1 = yB - 14, y2 = yB + 30;
    for (const [a, b] of [[xs[0], xs[1]]]) { Ln(S.g, a, y1, b, y2, SK('steel3', 2.2)); Ln(S.g, b, y1, a, y2, SK('steel3', 2.2)); }
    strut(y1); strut(y2);
    for (const x of xs) R(S.g, x - 4, y1 - 4, 8, y2 - y1 + 8, F('steel2') + `;stroke:${v('steel3')};stroke-width:.7`);
    buckle(S, x0, x1, y1, 3, 12, 'ok');
    S.dimH(x0, xs[0], y2 + 22, 'L/3');
  }
  S.txt(W / 2, 22, plan ? (EN ? 'plan view' : 'felülnézet') : (EN ? 'side view' : 'oldalnézet'), { anchor: 'middle', b: true, fs: 12 });
  return S;
}
strip('szelesKihajlas', [
  { t: EN ? 'In the vertical plane' : 'Függőleges síkban', d: EN ? 'Posts standing on the excavation base hold up the struts: the buckling length drops from L to L/3, the critical force rises ninefold.' : 'A gödör fenekére állított oszlopok alátámasztják a dúcokat: a kihajlási hossz L-ről L/3-ra csökken, a kritikus erő kilencszeresére nő.', W: 300, H: 250, draw: (s) => bkScene(s, false) },
  { t: EN ? 'In the horizontal plane' : 'Vízszintes síkban', d: EN ? 'Horizontal ties and diagonal bracing link the struts to each other: sideways buckling is stopped at the same points.' : 'A vízszintes összekötések és az átlós merevítés a dúcokat egymáshoz kötik: az oldalirányú kihajlást ugyanott megfogják.', W: 300, H: 250, draw: (s) => bkScene(s, true) },
]);

/* ================================================================== megjelenítés */
function mk(W, H, label) { return svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'pr-svg own-svg', role: 'img', 'aria-label': label }); }
function hook(s, draw) { const go = () => { try { draw(s); } catch (e) { console.error('Saját ábra hiba', e); } }; go(); autoRedraw(s, go); }
function boot() {
  const jobs = [];
  document.querySelectorAll('[data-fig]').forEach((el) => {
    const D = FIG[el.dataset.fig]; if (!D || el.dataset.done) return; el.dataset.done = '1';
    if (D.steps) {
      el.classList.add('pr-strip'); el.dataset.n = D.steps.length;
      el.style.gridTemplateColumns = D.steps.map((st) => `minmax(0, ${st.W}fr)`).join(' ');
      D.steps.forEach((st, i) => {
        const s = mk(st.W, st.H, `${i + 1}. ${st.t}`);
        el.append(h('figure', { class: 'pr-col', style: `--w:${st.W}` }, s, h('figcaption', {}, h('b', {}, h('i', {}, String(i + 1)), st.t), h('span', {}, st.d))));
        jobs.push([el, s, st.draw]);
      });
    } else {
      const s = mk(D.W, D.H, el.querySelector('figcaption')?.textContent.trim() || '');
      el.prepend(s); jobs.push([el, s, D.draw]);
    }
  });
  if (!('IntersectionObserver' in window)) { jobs.forEach(([, s, d]) => hook(s, d)); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    jobs.filter((j) => j[0] === e.target).forEach(([, s, d]) => hook(s, d));
  }), { rootMargin: '700px 0px' });
  new Set(jobs.map((j) => j[0])).forEach((el) => io.observe(el));
}
// kevés képből álló galéria (2–5 kép): PC-n a teljes szélességet kitöltő, egyenletes sor
function fitGalleries() { document.querySelectorAll('.gal').forEach((g) => { const n = g.querySelectorAll(':scope > figure').length; if (n >= 2 && n <= 5) { g.classList.add('gal-fit'); g.style.setProperty('--n', n); } }); }
const start = () => { fitGalleries(); boot(); };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
