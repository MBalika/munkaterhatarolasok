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

/* ================================================================== 2.3 pallózási módok – a 3D-s widget jelenetéből renderelt képek (img/pallo/, a widget video/pallo.html-je) */
const PW = 430, PH = 538;
const pimg = (name, tt, d) => ({ t: tt, d, W: PW, H: PH, draw: (s) => { s.textContent = ''; svg('image', { href: `img/${name.includes('/') ? name : 'pallo/' + name}.jpg?v=__VID_V__`, x: 0, y: 0, width: PW, height: PH, preserveAspectRatio: 'xMidYMid slice' }, s); } });
// 2.5 Táblás dúcolat: a dúcolódoboz beépítése ásással együtt süllyesztve – a 3D-s widget jelenetéből (img/tabla)
strip('tablas', [
  pimg('tabla/t1', EN ? 'Placing the box' : 'A doboz behelyezése', EN ? 'Pre-excavation about 1.2 m deep; the excavator lowers the assembled box into it on a four-leg chain.' : 'Kb. 1,2 m-es előkiemelés; a kotró négyágú láncon beleengedi az összeszerelt dobozt.'),
  pimg('tabla/t2', EN ? 'Digging and pushing' : 'Ásás és lenyomás', EN ? 'Digging inside the box at most 0.5 m below the edge, then the bucket back pushes it down corner by corner.' : 'Ásás a dobozban legfeljebb 0,5 m-rel az él alá, majd a kanál hátával sarkonként lenyomják.'),
  pimg('tabla/t3', EN ? 'Pipe laying' : 'Csőfektetés', EN ? 'The pipe is lowered between the two strut stations and pushed into the socket below the lower strut row.' : 'A csövet a két dúcállás között engedik le, és az alsó dúcsor alatt a tokba tolják.'),
  pimg('tabla/t4', EN ? 'Backfill and extraction' : 'Visszatöltés, kiemelés', EN ? 'Backfill in layers while the box is lifted step by step; then it moves on to the next section.' : 'Rétegenként visszatöltenek, a dobozt közben lépcsőnként emelik, majd továbbviszik.'),
]);
strip('palloA', [
  pimg('a1', EN ? 'Excavation' : 'Kiemelés', EN ? 'The full depth is dug at once – possible only because m₀ ≥ H.' : 'Teljes mélységig kiemelnek – csak azért lehet, mert m₀ ≥ H.'),
  pimg('a2', EN ? 'Planks' : 'Pallók', EN ? 'The planks are let down from the surface and stood against the walls, ~20 cm above ground.' : 'A pallókat a terepről leengedik, és a falakhoz állítják; a terep fölé kb. 20 cm-rel érnek.'),
  pimg('a3', EN ? 'Wales and struts' : 'Hevederek, dúcok', EN ? 'Two rows of wales, braced by round timber struts with wedges.' : 'Két sor heveder, gömbfa dúcokkal szembetámasztva, kiékelve.'),
  pimg('a4', EN ? 'Pipe' : 'Cső', EN ? 'The pipe is lowered between two strut stations and pushed into the socket below the lowest strut row.' : 'A csövet két dúcállás között engedik le, és a legalsó dúcsor alatt a tokba tolják.'),
]);
strip('palloB', [
  pimg('b1', EN ? 'First frame' : 'Első keret', EN ? 'Dug to m₀; all the long planks stand on the step base, sticking out far above ground; first wale and strut row.' : 'Kiemelés m₀-ig; az összes hosszú palló a lépcső fenekén áll, és messze kiáll a terep fölé; első heveder- és dúcsor.'),
  pimg('b2', EN ? 'Letting down' : 'Utánhajtás', EN ? 'After deepening, the wales are propped, the struts loosened and the planks let down one by one to the new base.' : 'Mélyítés után a hevedereket alátámasztják, a dúcokat meglazítják, a pallókat egyesével leengedik az új fenékig.'),
  pimg('b3', EN ? 'Final depth' : 'Végső mélység', EN ? 'Again for the last step; the plank tops end ~20 cm above ground, and the second strut row goes in.' : 'Ugyanez az utolsó lépcsőben; a pallók teteje kb. 20 cm-rel a terep fölött van, bekerül a második dúcsor.'),
  pimg('b4', EN ? 'Pipe' : 'Cső', EN ? 'The planks cover the full depth; the pipe lies below the lowest strut row.' : 'A pallók a teljes mélységet takarják; a cső a legalsó dúcsor alatt fekszik.'),
]);
strip('palloC', [
  pimg('c1', EN ? 'First step' : 'Első lépcső', EN ? 'Dig to m₀ ≈ 0.6 m; horizontal planks, a vertical wale and a strut.' : 'Kiemelés m₀ ≈ 0,6 m-ig; vízszintes pallók, függőleges heveder, dúc.'),
  pimg('c2', EN ? 'Changing the wales' : 'Hevedercsere', EN ? 'Next step, more planks below; the new, longer wale goes in, the old one comes out.' : 'Újabb lépcső, alá újabb pallók; az új, hosszabb heveder be, a régi ki.'),
  pimg('c3', EN ? 'Step by step' : 'Lépcsőről lépcsőre', EN ? 'The same in every step – the plank length is not limited.' : 'Ugyanez minden lépcsőben – a pallók hossza nincs korlátozva.'),
  pimg('c4', EN ? 'Complete' : 'Kész', EN ? 'The final wales are braced by two strut rows; the pipe lies below the lowest one.' : 'A végső hevedereket két dúcsor feszíti; a cső a legalsó alatt fekszik.'),
]);
strip('palloD', [
  pimg('d1', EN ? 'Driving ahead' : 'Előreverés', EN ? 'The steel trench sheets are vibrated in before any excavation – here by a vibrator on an excavator.' : 'Az acélpallókat a kiemelés előtt levibrálják – itt kotróra szerelt rázófejjel.'),
  pimg('d2', EN ? 'Digging inside' : 'Kiemelés a pallók között', EN ? 'Excavation in steps – the sheets already hold the soil.' : 'Lépcsőnként ásnak – a pallók már megtartják a talajt.'),
  pimg('d3', EN ? 'Strut rows' : 'Dúcsorok', EN ? 'Two rows of steel wales with screw props.' : 'Két sor acélheveder, csavarorsós acéldúcokkal.'),
  pimg('d4', EN ? 'Complete' : 'Kész', EN ? 'The sheet toes stay at least 30 cm in the soil, so it cannot flow in below them.' : 'A pallók vége legalább 30 cm-rel a talajban marad, így alattuk nem folyhat be a talaj.'),
]);

/* ================================================================== 3.2 széles munkagödör: összetámasztás alátámasztással és merevítéssel */
/* A 3D-s jelenetből renderelt kép (…/mt2/videos/w_szeles, mode=merev), rajta a feliratok: a horgonypontok a kép koordinátáiban (720 × 520). */
one('szelesMerev', 720, 520, (s) => {
  const W = 720, H = 520, S = open3d(s, W, H, 0);
  svg('image', { href: 'img/szeles/merev.jpg?v=__VID_V__', x: 0, y: 0, width: W, height: H, preserveAspectRatio: 'xMidYMid slice' }, S.g);
  const T = (x, y, hu, en, to, a = {}) => S.tag(x, y, EN ? en : hu, { to, fs: 11.5, ...a });
  T(10, 150, 'heveder konzolokon', 'waler on brackets', [168, 241]);
  T(10, 300, 'acél szádfal', 'steel sheet pile wall', [190, 300]);
  T(10, 352, 'hosszgerenda: vízszintes összekötés', 'longitudinal beam: horizontal tie', [283, 288]);
  T(10, 404, 'oszlop (HEB 240)', 'king post (HEB 240)', [250, 414]);
  T(10, 504, 'fúrt cölöp vagy alaptömb az oszlop alatt', 'bored pile or pad footing under the post', [253, 458]);
  T(712, 470, 'dúc: Ø 508 acélcső', 'strut: Ø 508 steel tube', [500, 398], { anchor: 'end' });
  T(712, 30, 'sarokmerevítés', 'corner brace', [556, 126], { anchor: 'end' });
  T(712, 200, 'átlós merevítés vízszintes síkban', 'diagonal bracing in plan', [356, 296], { anchor: 'end' });
  T(712, 330, 'zsúfolt munkatér', 'congested working space', [408, 262], { anchor: 'end' });
  // a vezetővonalak a képen: fehér vonal sötét szegéllyel, hogy a mintás háttéren is látsszanak
  S.top.querySelectorAll('.pr-tag line').forEach((l) => { const c = l.cloneNode(); c.setAttribute('style', 'stroke:rgba(12,14,16,.8);stroke-width:3.6;stroke-linecap:round'); l.parentNode.insertBefore(c, l); l.setAttribute('style', 'stroke:#fff;stroke-width:1.6;stroke-linecap:round'); });
  S.top.querySelectorAll('.pr-tag circle').forEach((c) => c.setAttribute('style', 'fill:#fff;stroke:rgba(12,14,16,.9);stroke-width:1.3'));
});

/* ================================================================ 05. fejezet – megtámasztó szerkezetek: a 3D-s jelenetből (…/mt2/videos/w_megtam,
   video/megtam.html) renderelt képsorok és feliratozott ábrák (img/megtam); a horgonypontok a kép 720 × 405-ös koordinátáiban */
strip('mtHorgony', [
  pimg('megtam/h1', EN ? 'Dig to below the row' : 'Kiemelés a sor alá', EN ? 'Excavation may go only about 0.5 m below the level of the anchor row – no deeper until the anchor is working.' : 'A kiemelés csak kb. 0,5 m-rel mehet a horgonysor szintje alá – mélyebbre addig nem, amíg a horgony nem dolgozik.'),
  pimg('megtam/h2', EN ? 'Drilling with casing' : 'Fúrás béléscsővel', EN ? 'The anchor rig drills behind the wall at an inclination of 15–30°, protected by casing – even under the neighbouring plot.' : 'A horgonyfúró 15–30°-os lejtéssel, béléscső védelmében fúr a fal mögé – akár a szomszéd telek alá is.'),
  pimg('megtam/h3', EN ? 'Strands, grouting' : 'Pászmák, injektálás', EN ? 'The strands are pushed into the hole, the fixed length is grouted with cement grout and the casing is withdrawn; if necessary, post-grouting follows.' : 'A feszítőpászmákat a furatba tolják, a befogott szakaszt cementhabarccsal injektálják, a béléscsövet kihúzzák; szükség esetén utóinjektálnak.'),
  pimg('megtam/h4', EN ? 'Waler, stressing, lock-off' : 'Heveder, feszítés, lekötés', EN ? 'The grout hardens in 8–12 days. The anchor head on the waler is test-loaded with a hollow jack, then locked off at 80–90% of the design force.' : 'A habarcs 8–12 nap alatt szilárdul. A hevederre ülő horgonyfejet üreges sajtóval próbaterhelik, majd a tervezett erő 80–90%-ára lekötik.'),
  pimg('megtam/h5', EN ? 'Next row' : 'Következő sor', EN ? 'Below the locked-off anchor row excavation continues to below the next row – the cycle is repeated row by row down to the bottom.' : 'A lekötött horgonysor alatt folytatódik a kiemelés a következő sor alá – a ciklus soronként ismétlődik a gödörfenékig.'),
]);
strip('mtPassziv', [
  pimg('megtam/p1', EN ? 'Wall and anchor wall' : 'Fal és horgonyfal', EN ? 'The main wall is driven, and outside the active wedge forming behind it the anchor wall (a driven I-section, a short sheet pile wall or a row of piles).' : 'Leverik a fő falat, és a mögötte kialakuló aktív éken kívül a horgonyfalat (levert I-tartót, rövid szádfalat vagy cölöpsort).'),
  pimg('megtam/p2', EN ? 'Trenches, tie rods' : 'Árok, horgonyrudak', EN ? 'The rods are laid in narrow trenches 0.8–1.0 m below the surface and connected to the walers of the two walls.' : 'A felszín alatt 0,8–1,0 m-re, keskeny árkokban fektetik le a rudakat, és a két fal hevederéhez kötik.'),
  pimg('megtam/p3', EN ? 'Slack out, backfill' : 'Lazaság ki, visszatöltés', EN ? 'No prestress: the turnbuckle only takes out the slack, then the trenches are backfilled and compacted in layers.' : 'Nem feszítik elő: a feszítőzárral csak a lazaságot veszik ki, majd az árkokat rétegenként tömörítve visszatöltik.'),
  pimg('megtam/p4', EN ? 'Excavation' : 'Kiemelés', EN ? 'During excavation the wall moves a few centimetres, the rod is tensioned, and passive earth resistance develops in front of the anchor wall.' : 'Kiemeléskor a fal néhány centimétert elmozdul, a rúd megfeszül, és a horgonyfal előtt kialakul a passzív talajellenállás.'),
]);
strip('mtCso', [
  pimg('megtam/c1', EN ? 'First lift' : 'Első fogás', EN ? 'Once the diaphragm wall and the capping beam are complete, the pit is dug to just below the first strut level.' : 'A résfal és a fejgerenda elkészülte után az első dúcszint alá emelnek ki.'),
  pimg('megtam/c2', EN ? 'First strut row' : 'Első dúcsor', EN ? 'The tube struts are craned in between the capping beams and preloaded at their jacked end – so the wall moves less.' : 'A csőtámaszokat daruval emelik be a fejgerendák közé, és a sajtós végükön előfeszítik – így a fal kevésbé mozdul el.'),
  pimg('megtam/c3', EN ? 'Waler, second row' : 'Mellgerenda, 2. dúcsor', EN ? 'After the next lift a steel waler goes onto brackets on the walls and carries the next strut row; corner braces in the corners.' : 'Újabb kiemelés után a falakra konzolokon acél mellgerenda kerül, erre támaszkodik a következő dúcsor; a sarkokban sarokmerevítők.'),
  pimg('megtam/c4', EN ? 'Deepening' : 'Továbbmélyítés', EN ? 'Excavation continues below the struts with small machines; in a deep pit further strut levels follow.' : 'A dúcok alatt, kis gépekkel folytatódik a kiemelés; mély gödörnél újabb dúcsorok következnek.'),
  pimg('megtam/c5', EN ? 'Base slab, removal' : 'Alaplemez, bontás', EN ? 'A strut is removed only when the permanent structure (base slab, floor slab) already takes over the load – from the bottom up.' : 'A támaszt csak akkor bontják, ha a végleges szerkezet (alaplemez, födém) már átveszi a terhet – alulról felfelé.'),
]);
strip('mtTopdown', [
  pimg('megtam/t1', EN ? 'Walls, piles, columns' : 'Falak, cölöpök, oszlopok', EN ? 'From the surface the diaphragm walls are built, then the bored piles of the intermediate supports; the steel columns are plunged into the fresh concrete.' : 'A felszínről elkészülnek a résfalak, majd a közbenső támaszok fúrt cölöpjei; a friss betonba beállítják az acéloszlopokat.'),
  pimg('megtam/t2', EN ? 'Top slab on the ground' : 'Felső födém talajzsalun', EN ? 'After a shallow dig the top slab is cast on the ground, with a muck-out opening. It props the walls as a diaphragm.' : 'Kis kiemelés után a felső födém a talajra betonozva készül, talajkiadó nyílással. Tárcsaként támasztja a falakat.'),
  pimg('megtam/t3', EN ? 'Excavating under the slab' : 'Kiemelés a födém alatt', EN ? 'Under the slab, in a confined space, small machines excavate; the soil is lifted out through the opening with a grab.' : 'A födém alatt, szűk térben, kis gépekkel emelnek ki; a talajt a nyíláson át, markolóval szállítják ki.'),
  pimg('megtam/t4', EN ? 'Intermediate slab, further down' : 'Közbenső födém, tovább lefelé', EN ? 'The intermediate slab is cast – another prop for the walls – and excavation continues below it.' : 'Elkészül a közbenső födém – újabb támasz a falaknak –, alatta folytatódik a kiemelés.'),
  pimg('megtam/t5', EN ? 'Base slab – the building rises' : 'Alaplemez – felül már épül', EN ? 'Finally the base slab is cast. For a building the superstructure can rise at the same time.' : 'Végül az alaplemez készül el. Épületnél közben a felszerkezet felfelé is épülhet.'),
]);
const fig3d = (name, img, tags) => one(name, 720, 405, (s) => {
  const W = 720, H = 405, S = open3d(s, W, H, 0);
  svg('image', { href: `img/megtam/${img}.jpg?v=__VID_V__`, x: 0, y: 0, width: W, height: H, preserveAspectRatio: 'xMidYMid slice' }, S.g);
  for (const [x, y, hu, en, to] of tags) S.tag(x, y, EN ? en : hu, { to, fs: 11.5, ...(x > W / 2 ? { anchor: 'end' } : {}) });
  S.top.querySelectorAll('.pr-tag line').forEach((l) => { const c = l.cloneNode(); c.setAttribute('style', 'stroke:rgba(12,14,16,.8);stroke-width:3.6;stroke-linecap:round'); l.parentNode.insertBefore(c, l); l.setAttribute('style', 'stroke:#fff;stroke-width:1.6;stroke-linecap:round'); });
  S.top.querySelectorAll('.pr-tag circle').forEach((c) => c.setAttribute('style', 'fill:#fff;stroke:rgba(12,14,16,.9);stroke-width:1.3'));
});
fig3d('mtHorgony3d', 'fig_h', [
  [10, 112, 'szabad szakasz: pászmák védőcsőben', 'free length: strands in a sheath', [288, 196]],
  [10, 286, 'befogott szakasz: injektált habarcstest', 'fixed length: grouted body', [175, 303]],
  [10, 392, 'összemetsző cölöpfal (a metszetben vasalt cölöp)', 'secant pile wall (a reinforced pile in section)', [383, 350]],
  [712, 28, 'fejgerenda', 'capping beam', [388, 88]],
  [712, 66, 'horgonyfejek a hevederen (2 × U)', 'anchor heads on the waler (2 × U)', [441, 146]],
  [712, 392, 'kiemelés: mindig csak a következő sor alá', 'excavation: only to below the next row', [570, 312]],
]);
fig3d('mtPassziv3d', 'fig_p', [
  [10, 60, 'heveder a horgonyfal mögött', 'waler behind the anchor wall', [192, 149]],
  [10, 104, 'horgonyrúd 0,8–1,0 m mélyen', 'tie rod 0.8–1.0 m deep', [209, 176]],
  [10, 300, 'feszítőzár', 'turnbuckle', [283, 186]],
  [10, 392, 'horgonyfal (rövid szádfal)', 'anchor wall (short sheet piles)', [144, 214]],
  [712, 60, 'heveder (2 × U) a rúdfejekkel', 'waler (2 × U) with the rod ends', [485, 159]],
  [712, 392, 'fő szádfal', 'main sheet pile wall', [416, 382]],
]);
fig3d('mtCso3d', 'fig_c', [
  [10, 60, 'fejgerenda', 'capping beam', [81, 124]],
  [10, 270, 'acél csőtámasz Ø 610', 'steel tube strut Ø 610', [240, 136]],
  [10, 392, 'résfal', 'diaphragm wall', [120, 330]],
  [712, 24, 'sarokmerevítő', 'corner brace', [360, 34]],
  [712, 132, 'sajtós vég: előfeszítés', 'jacked end: preload', [513, 172]],
  [712, 300, 'mellgerenda (HEB 600) konzolokon', 'waler (HEB 600) on brackets', [513, 232]],
  [712, 392, 'harmadik dúcszint', 'third strut level', [343, 335]],
]);
fig3d('mtTopdown3d', 'fig_t', [
  [10, 40, 'közben már épül a felszerkezet', 'the superstructure already rises', [160, 60]],
  [10, 250, 'közbenső födém', 'intermediate slab', [213, 226]],
  [10, 330, 'acéloszlop fúrt cölöpben', 'steel column in a bored pile', [258, 278]],
  [10, 392, 'résfal', 'diaphragm wall', [174, 383]],
  [712, 40, 'talajkiadó nyílás', 'muck-out opening', [387, 133]],
  [712, 196, 'felső födém: tárcsaként támaszt', 'top slab: props as a diaphragm', [446, 148]],
  [712, 392, 'kiemelés a födém alatt', 'excavation below the slab', [440, 300]],
]);

/* 3.3 ferde dúcok: a 3D-s widget jelenetéből renderelt képek (img/szeles, a widget video/szeles.html-je, mode=ferde) */
strip('szelesFerde', [
  pimg('szeles/f1', EN ? 'Soil berm' : 'Talajpadka', EN ? 'The sheet pile wall stands; the middle of the pit is excavated, a soil berm is left along the wall. Above the berm the waler goes onto the sheet piles.' : 'Áll a szádfal; a gödör közepét kiemelik, a fal mellett talajpadka marad. A padka fölött a szádfalra kerül a heveder.'),
  pimg('szeles/f2', EN ? 'Base slab in the middle' : 'Alaplemez középen', EN ? 'The inner part of the base slab is cast; steel thrust brackets are fixed at its edge for the struts.' : 'Elkészül az alaplemez belső része; a szélére acél talpkonzolok kerülnek a dúcok számára.'),
  pimg('szeles/f3', EN ? 'Raking struts' : 'Ferde dúcok', EN ? 'Raking steel tube struts go in every 2.5 m from the waler to the thrust brackets; they are preloaded with a jack and locked.' : 'A hevedertől a talpkonzolokig 2,5 m-enként ferde acélcső dúcok kerülnek be; sajtóval előfeszítik, majd rögzítik.'),
  pimg('szeles/f4', EN ? 'Berm out, edge strip' : 'Padka ki, peremsáv', EN ? 'With the struts in place the wall is supported along its full length: the berm is removed in one go, then the mesh and the edge strip are made over the full length.' : 'A dúcsor után a fal végig meg van támasztva: a padkát egyben kiemelik, majd a teljes hosszon vasháló és peremsáv készül.'),
  pimg('szeles/f5', EN ? 'Basement wall, slab' : 'Pincefal, födém', EN ? 'The basement wall is built with openings at the struts, together with the top slab, and backfilled behind. Only then are the struts removed and the openings concreted.' : 'A pincefal a dúcok helyén ablakokkal, a felső födémmel együtt készül; mögé visszatöltenek. Csak ezután bontják a dúcokat, és bebetonozzák az ablakokat.'),
]);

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

/* ================================================================== 5. fejezet: megtámasztás, horgonyok */
const sec = (s, W, H, GY, layers) => stage(s, { W, H, GY, layers: layers.map((l) => ({ k: l[0], y: l[1] })) });
/** horgony a fejtől a talajba: (x, y) fej, ang lejtés, dir -1 = balra; Lf szabad, Lb befogott hossz (px) */
function anchorAt(g, x, y, ang, dir, Lf, Lb, o = {}) {
  const A = K.axis(x, y, ang, dir);
  if (o.bore !== false) { const r = 6; P(g, `M${K.pts(A(0, -r), A(Lf + Lb, -r), A(Lf + Lb, r), A(0, r))}Z`, F('bore', 0.55)); }
  K.anchorA(g, A, 0, Lf, Lb);
  if (o.head !== false) K.aheadS(g, A);
  return A;
}
/** statikai vázak: konzolos, egy támaszú szabadon támaszkodó, egy támaszú befogott, több támaszú */
function vazScene(s, k) {
  const W = 220, H = 260, GY = 62, xw = 120, dig = GY + 112, bot = [dig + 74, dig + 34, dig + 74, dig + 34][k];
  const S = sec(s, W, H, GY, [['fill', GY], ['clay', GY + 14], ['sand', GY + 128]]), { g, M } = S;
  K.pitP(g, M, [[xw + 5, GY], [xw + 5, dig], [W + 4, dig], [W + 4, GY]]);
  K.wallS(g, xw, GY - 8, bot, { t: 10, cap: true });
  const ys = [[], [GY + 18], [GY + 18], [GY + 18, GY + 56, GY + 94]][k];
  for (const y of ys) anchorAt(g, xw - 5, y, 16, -1, 46, 40);
  // alakváltozás (szaggatott) és a befogás jelölése
  const dx = [26, 10, 7, 4][k];
  const d = k === 0 ? `M${xw + 9 + dx} ${GY - 8} Q${xw + 9 + dx * 0.4} ${dig} ${xw + 9} ${bot}` : k === 3 ? `M${xw + 9} ${GY - 8} Q${xw + 9 + dx * 2} ${GY + 37} ${xw + 9} ${GY + 56} Q${xw + 9 + dx * 2} ${GY + 75} ${xw + 9} ${GY + 94} Q${xw + 9 + dx * 2.6} ${dig} ${xw + 9 - 2} ${bot}`
    : `M${xw + 9} ${GY - 8} Q${xw + 9 + dx * 3.2} ${(GY + dig) / 2} ${xw + 9 + (k === 1 ? -3 : 0)} ${bot}`;
  P(S.ov, d, SK('acc', 2, 'stroke-dasharray:5 4;stroke-linecap:round') + ';fill:none');
  S.dimV(W - 16, GY, dig, 'h', { side: -1 });
  S.dimV(W - 16, dig, bot, 't', { side: -1 });
  if (k === 0 || k === 2) S.tag(xw + 16, bot - 6, EN ? 'fixed' : 'befogás', { fs: 10, anchor: 'start' });
  if (k === 1 || k === 3) S.tag(xw + 16, bot - 4, EN ? 'free support' : 'szabad támaszkodás', { fs: 10, anchor: 'start' });
  return S;
}
const pimgD = (name) => { const p = pimg(name, '', ''); return { W: p.W, H: p.H, draw: p.draw }; };   // 3D-ből renderelt csempe (a felirat a képen van, nyelvenként külön kép)
strip('statikaVaz', [
  { t: EN ? 'Cantilever' : 'Konzolos fal', d: EN ? 'Free-standing wall fixed in the ground: deep embedment, large moment.' : 'Szabadon álló, a talajban befogott fal: nagy befogási mélység és nyomaték.', ...pimgD(`megtam/st1${EN ? '_en' : ''}`) },
  { t: EN ? 'One level, free' : 'Egy támasz, támaszkodó', d: EN ? 'Supported at one level, freely supported at the toe: short embedment.' : 'Egy szinten megtámasztott, a talpán szabadon támaszkodó fal: rövid befogás.', ...pimgD(`megtam/st2${EN ? '_en' : ''}`) },
  { t: EN ? 'One level, fixed' : 'Egy támasz, befogott', d: EN ? 'Supported at one level and fixed at the toe: longer embedment, smaller span moment.' : 'Egy szinten megtámasztott és befogott fal: hosszabb befogás, kisebb mezőnyomaték.', ...pimgD(`megtam/st3${EN ? '_en' : ''}`) },
  { t: EN ? 'Several levels' : 'Több támasz', d: EN ? 'Supported at several levels: continuous beam, short embedment.' : 'Több szinten megtámasztott fal: többtámaszú tartó, rövid befogás.', ...pimgD(`megtam/st4${EN ? '_en' : ''}`) },
]);

/* a talajhorgony részei */
one('horgonyReszek', 640, 330, (s) => {
  const W = 640, H = 330, GY = 70, xw = 470, dig = 286;
  const S = sec(s, W, H, GY, [['fill', GY], ['clay', GY + 16], ['sand', GY + 140]]), { g, M, ov } = S;
  K.pitP(g, M, [[xw + 8, GY], [xw + 8, dig], [W + 4, dig], [W + 4, GY]]);
  // csúszólap
  P(ov, `M${xw} ${dig + 20} L${xw - 168} ${GY}`, SK('push', 1.8, 'stroke-dasharray:8 5'));
  // talajnyomás a falon
  S.press([[xw - 8, GY], [xw - 8, dig + 20], [xw - 74, dig + 20]], 'push', 0.14);
  K.wallS(g, xw, GY - 10, dig + 34, { t: 16, cap: true });
  const ang = 18, Lf = 196, Lb = 190;
  const A = anchorAt(g, xw - 8, 150, ang, -1, Lf, Lb);
  // heveder a fal előtt
  R(g, xw + 8, 140, 12, 20, F('steel2') + `;stroke:${v('steel3')};stroke-width:.8`);
  K.aheadS(g, K.axis(xw + 20, 150, ang, -1));
  // nyírófeszültség a habarcstesten
  for (let L = Lf + 20; L < Lf + Lb - 10; L += 34) { const [a1, b1] = A(L, -11), [a2, b2] = A(L + 18, -11); S.force(a1, b1, a2, b2, { c: 'acc', w: 1.6, s: 5 }); const [c1, d1] = A(L, 11), [c2, d2] = A(L + 18, 11); S.force(c1, d1, c2, d2, { c: 'acc', w: 1.6, s: 5 }); }
  // méretek a tengely mentén
  const dimA = (L0, L1, txt) => { const [x0, y0] = A(L0, -26), [x1, y1] = A(L1, -26); Ln(ov, x0, y0, x1, y1, SK('labline', 1.1)); for (const [x, y] of [[x0, y0], [x1, y1]]) C(ov, x, y, 2.2, F('labline')); const [tx, ty] = A((L0 + L1) / 2, -36); S.txt(tx, ty, txt, { anchor: 'middle', b: true, fs: 12 }); };
  dimA(0, Lf, EN ? 'free length' : 'szabad hossz');
  dimA(Lf, Lf + Lb, EN ? 'fixed (grouted) length' : 'befogott (injektált) hossz');
  K.man(g, { x: 580, GY: dig, S: 26, face: -1 });
  S.tag(626, 112, EN ? 'anchor head on the wale' : 'horgonyfej a hevederen', { anchor: 'end', to: [xw + 22, 150] });
  S.tag(20, 300, EN ? 'grout body: transfers the force by skin friction' : 'habarcstest: palástsúrlódással adja át az erőt', { to: A(Lf + Lb * 0.6, 6) });
  S.tag(20, 34, EN ? 'strands in a sheath (free length)' : 'pászmák védőcsőben (szabad hossz)', { anchor: 'start', to: A(Lf * 0.42, 3) });
  S.tag(330, 44, EN ? 'slip surface' : 'csúszólap', { anchor: 'start', to: [xw - 120, GY + 50] });
  S.tag(626, 256, EN ? 'earth pressure on the wall' : 'talajnyomás a falon', { anchor: 'end', to: [xw - 30, 250] });
});

/* rudas horgony feje */
one('rudasFej', 400, 300, (s) => {
  const W = 400, H = 300, S = stage(s, { W, H, GY: 0, layers: [], plain: true }), { g, ov } = S;
  R(g, -2, -2, W + 4, H + 4, F('labbg'));
  // talaj és vasbeton fal metszete
  R(g, 0, 0, 170, H, 'fill:url(#pr-s-clay)');
  K.concrete(g, 170, 0, 60, H, false); R(g, 170, 0, 60, H, 'fill:url(#pr-p-conc)');
  const ang = -22 * Math.PI / 180, cx = 232, cy = 150, ux = Math.cos(ang), uy = Math.sin(ang);
  const at = (L, n = 0) => [cx + ux * L - uy * n, cy + uy * L + ux * n];
  // furat és injektált test a talajban
  P(g, `M${K.pts(at(-260, -10), at(-60, -10), at(-60, 10), at(-260, 10))}Z`, F('grout2') + `;stroke:${v('grout2')};stroke-width:1`);
  // menetes rúd (bordázott)
  P(g, `M${K.pts(at(-260, -5), at(120, -5), at(120, 5), at(-260, 5))}Z`, 'fill:url(#pr-cylh)' + `;stroke:${v('steel3')};stroke-width:.8`);
  for (let L = -250; L < 118; L += 7) { const [a, b] = at(L, -5), [c, d] = at(L + 3, 5); Ln(g, a, b, c, d, SK('steel3', 0.9, 'opacity:.7')); }
  // alátétlemez a fal síkján, ékalátét, gömbcsuklós anya
  R(g, 230, 70, 14, 160, F('steel2') + `;stroke:${v('steel3')};stroke-width:1`);
  P(g, `M244 112 L262 104 L262 196 L244 188Z`, F('steel1') + `;stroke:${v('steel3')};stroke-width:1`);
  const [nx, ny] = at(44, 0);
  P(g, `M${K.pts(at(30, -20), at(36, -20), at(36, 20), at(30, 20))}Z`, F('steel1') + `;stroke:${v('steel3')};stroke-width:1`);
  P(g, `M${K.pts(at(36, -17), at(62, -17), at(62, 17), at(36, 17))}Z`, F('steel2') + `;stroke:${v('steel3')};stroke-width:1.1`);
  for (const n of [-8, 0, 8]) { const [a, b] = at(36, n), [c, d] = at(62, n); Ln(g, a, b, c, d, SK('steel3', 0.8, 'opacity:.6')); }
  S.tag(20, 40, EN ? 'threaded bar (ribbed)' : 'menetes (bordázott) rúd', { to: at(-120, -4) });
  S.tag(20, 262, EN ? 'grouted borehole' : 'injektált furat', { to: at(-160, 9) });
  S.tag(380, 40, EN ? 'bearing plate' : 'alátétlemez', { anchor: 'end', to: [237, 84] });
  S.tag(380, 262, EN ? 'self-locking nut, wedge washer' : 'önzáró anya, ékalátét', { anchor: 'end', to: [nx, ny + 10] });
});

/* passzív hátrahorgonyzás vázlata */
one('passzivVaz', 600, 320, (s) => {
  const W = 600, H = 320, GY = 82, xw = 470, dig = 256;
  const S = sec(s, W, H, GY, [['fill', GY], ['clay', GY + 16], ['sand', GY + 150]]), { g, M, ov } = S;
  K.pitP(g, M, [[xw + 4, GY], [xw + 4, dig], [W + 4, dig], [W + 4, GY]]);
  // csúszólap a fal talpától φ hajlással – a horgonyfal ezen kívül áll
  const toe = [xw, dig + 30];
  P(ov, `M${toe[0]} ${toe[1]} L${toe[0] - 300} ${GY}`, SK('push', 1.8, 'stroke-dasharray:8 5'));
  P(ov, `M${toe[0] - 60} ${toe[1]} A60 60 0 0 0 ${(toe[0] - 60 * Math.cos(0.5)).toFixed(1)} ${(toe[1] - 60 * Math.sin(0.5)).toFixed(1)}`, SK('acc', 1.6) + ';fill:none');
  Ln(ov, toe[0] - 80, toe[1], toe[0], toe[1], SK('labline', 1, 'stroke-dasharray:3 3'));
  S.txt(toe[0] - 70, toe[1] - 12, 'φ', { b: true, fs: 14, c: 'acc', anchor: 'end' });
  // megtámasztó fal (acél tartó + pallózás), horgonyrúd, horgonyfal (levert I tartó)
  K.hbeamS(g, xw, GY - 14, toe[1], { w: 9 });
  R(g, xw + 5, GY, 5, dig - GY, F('timber') + `;stroke:${v('timber2')};stroke-width:.6`);
  const ya = GY + 26, xa = 92;
  P(g, `M${xa - 30} ${GY} L${xa - 30} ${GY + 34} L${xw - 6} ${GY + 34} L${xw - 6} ${GY}Z`, 'fill:url(#pr-s-fill)');
  Ln(g, xa, ya, xw + 14, ya, SK('steel3', 3.4)); Ln(g, xa, ya - 1, xw + 14, ya - 1, SK('steel1', 1));
  R(g, xw + 10, ya - 8, 5, 16, F('steel3')); C(g, xw + 18, ya, 4, F('steel2') + `;stroke:${v('dark2')};stroke-width:.7`);
  K.hbeamS(g, xa, GY - 14, GY + 120, { w: 9 });
  R(g, xa - 18, ya - 8, 5, 16, F('steel3'));
  // keményfa ék a fal talpánál
  P(g, `M${xw + 6} ${dig - 6} L${xw + 56} ${dig} L${xw + 6} ${dig}Z`, F('timber2') + `;stroke:${v('dark')};stroke-width:.6`);
  S.tag(250, 40, EN ? 'anchor rod (in a shallow trench)' : 'horgonyrúd (sekély árokban)', { anchor: 'middle', to: [280, ya] });
  S.tag(20, 300, EN ? 'driven I-beam (anchor wall)' : 'levert I tartó (horgonyfal)', { to: [xa, GY + 90] });
  S.tag(590, 300, EN ? 'hardwood wedge' : 'keményfa ék', { anchor: 'end', to: [xw + 30, dig - 3] });
  S.tag(330, 136, EN ? 'slip surface' : 'szakadólap', { anchor: 'start', to: [300, 170] });
});

/* milánói (top-down) módszer térben */
one('milano3d', 640, 400, (s) => {
  const W = 640, H = 400, O = oblique(null, { ox: 70, oy: 112, s: 30, a: 0.5, b: 0.42 });
  const S = open3d(s, W, H, 58);
  const B = 14, L = 9, dig = 6.4, t = 0.7;
  const cav = { x0: 0, x1: B, y0: -0.01, y1: L, z: -dig };
  const blk = { x0: -2, x1: B + 3, Y: 10, zb: -9.2, layers: [{ k: 'fill', z: 0 }, { k: 'clay', z: -0.8 }, { k: 'sand', z: -5.6 }], cavs: [cav] };
  O.block(S.g, blk);
  const cg = O.cavity(S.g, blk, cav, { left: 'fill:url(#pr-s-conc)', back: 'fill:url(#pr-s-conc)' });
  // a még ki nem emelt talaj a közbenső födém alatt, hátul rézsűsen
  O.box(cg, 0, B, 4.2, L, -dig, -3.3, { front: O.soil('sand'), right: null, top: O.soil('sand'), edge: null });
  // cölöpök és pillérek
  const cols = [3.5, 7.0, 10.5];
  for (const y of [6.5, 2.5]) for (const x of cols) O.box(cg, x - 0.18, x + 0.18, y - 0.18, y + 0.18, -dig - 0.1, 0, STEEL);
  // közbenső födém (a talajra betonozva), felső födém
  const CS = { front: 'fill:url(#pr-s-conc)', right: 'fill:url(#pr-s-conc)', top: F('conc1'), shR: 0.15 };
  O.box(cg, 0, B, 0, L, -3.3 - 0.45, -3.3, CS);
  manAt(S, O, 5.2, 1.4, -dig, { in: cg, face: 1, lean: 8 });
  const [ex, ey] = O.p(9.2, 1.6, -dig); const mg = K.scl(cg, 0.62, ex, ey); K.excavator(mg, K.at({ GY: ey }, ey), ex, ey - 12, { tool: 'dig', reach: 34 });
  // felső födém talajkiadó nyílással (a terepszinten)
  O.box(S.g, -0.4, B + 0.4, 0, L, -t, 0, CS);
  O.face(S.g, [[9.5, 2.2, 0.01], [12.2, 2.2, 0.01], [12.2, 5.8, 0.01], [9.5, 5.8, 0.01]], F('dark', 0.55));
  // résfal metszete elöl (bal és jobb)
  O.box(S.g, -0.6, 0, 0, L, -dig - 1.6, 0, { front: 'fill:url(#pr-s-conc2)', right: null, top: F('conc2') });
  O.box(S.g, B, B + 0.6, 0, L, -dig - 1.6, 0, { front: 'fill:url(#pr-s-conc2)', right: 'fill:url(#pr-s-conc2)', top: F('conc2') });
  // forgalom a felső födémen
  const [cx, cy] = O.p(2.2, 4.0, 0); K.car(S.g, cx, cy, 'acc2'); const [cx2, cy2] = O.p(5.6, 6.6, 0); K.car(S.g, cx2, cy2, 'cont');
  tagTo(S, O, 16, 30, EN ? 'top slab: the surface is returned early' : 'felső födém: a felszín hamar visszaadható', [3.6, 1.0, 0.02]);
  tagTo(S, O, 626, 30, EN ? 'opening for removing the soil' : 'talajkiadó nyílás', [11, 3.6, 0.02], { anchor: 'end' });
  tagTo(S, O, 16, 384, EN ? 'diaphragm wall' : 'résfal', [-0.3, 0, -4.5]);
  tagTo(S, O, 16, 346, EN ? 'intermediate slab cast on the ground' : 'közbenső födém a talajra betonozva', [2.0, 0, -3.5]);
  tagTo(S, O, 626, 384, EN ? 'digging under the slab' : 'kiemelés a födém alatt', [9.6, 1.0, -dig + 0.5], { anchor: 'end' });
  tagTo(S, O, 626, 346, EN ? 'column on a pile' : 'pillér cölöpön', [10.5, 2.5, -5.0], { anchor: 'end' });
});

/* a horgonyok felhasználási területei – kis jelenetek */
const UW = 260, UH = 170;
function useScene(s, k) {
  const W = UW, H = UH;
  if (k === 'tamfal') {
    const S = sec(s, W, H, 54, [['fill', 54], ['clay', 64], ['sand', 120]]), { g, M } = S;
    K.pitP(g, M, [[154, 54], [154, 140], [W + 4, 140], [W + 4, 54]]);
    K.wallS(g, 148, 48, 160, { t: 12, cap: true });
    anchorAt(g, 142, 76, 18, -1, 50, 54); anchorAt(g, 142, 112, 18, -1, 44, 54);
    K.man(g, { x: 210, GY: 140, S: 20, face: -1 });
  } else if (k === 'alagut') {
    const S = sec(s, W, H, 26, [['clay', 26], ['rock', 46]]), { g } = S;
    const cx = 130, cy = 104;
    for (let i = 0; i < 9; i++) { const a = Math.PI * (1.08 + i * 0.105); const x0 = cx + 50 * Math.cos(a), y0 = cy + 50 * Math.sin(a) * 0.95; anchorAt(g, x0, y0, 180 - a * 180 / Math.PI, -1, 8, 30, { head: false }); }
    P(g, `M${cx - 52} ${cy + 52} L${cx - 52} ${cy} A52 50 0 0 1 ${cx + 52} ${cy} L${cx + 52} ${cy + 52}Z`, 'fill:url(#pr-s-conc)' + `;stroke:${v('conc2')};stroke-width:1.2`);
    P(g, `M${cx - 42} ${cy + 52} L${cx - 42} ${cy} A42 40 0 0 1 ${cx + 42} ${cy} L${cx + 42} ${cy + 52}Z`, F('pitb'));
    R(g, cx - 42, cy + 40, 84, 12, F('dark2', 0.8)); K.car(g, cx - 18, cy + 40, 'acc2');
  } else if (k === 'hidfo') {
    const S = sec(s, W, H, 92, [['fill', 92], ['clay', 104], ['sand', 140]]), { g } = S;
    R(g, 120, 32, 12, 64, 'fill:url(#pr-concg)'); P(g, `M${126} 32 L${30} 88 M126 40 L50 88 M126 48 L70 88`, SK('steel3', 1.4));
    P(g, `M126 32 L246 76 M126 40 L246 80`, SK('steel3', 1.4));
    R(g, 0, 84, W, 6, F('conc2'));
    K.concrete(g, 14, 88, 46, 26, false);
    for (const x of [22, 36, 50]) anchorAt(g, x, 114, 90, 1, 6, 30, { head: false });
  } else if (k === 'felusz') {
    const S = sec(s, W, H, 56, [['fill', 56], ['sand', 66], ['clay', 134]]), { g, M } = S;
    K.water(g, 0, 70, W, 64);
    K.concrete(g, 60, 52, 140, 70, false); R(g, 72, 60, 116, 52, F('pitb'));
    for (const x of [80, 130, 180]) anchorAt(g, x, 122, 90, 1, 8, 34, { head: false });
    for (const x of [100, 160]) S.force(x, 112, x, 86, { c: 'water', w: 2.2, s: 7 });
  } else if (k === 'torony') {
    const S = sec(s, W, H, 128, [['fill', 128], ['clay', 138]]), { g } = S;
    P(g, `M124 128 L128 20 L132 20 L136 128Z`, F('wallh') + `;stroke:${v('wallh2')};stroke-width:.8`);
    C(g, 130, 22, 4, F('steel2')); for (const a of [0, 120, 240]) { const r = a * Math.PI / 180; Ln(g, 130, 22, 130 + 46 * Math.cos(r - 1.2), 22 + 46 * Math.sin(r - 1.2), SK('wallh', 3.4, 'stroke-linecap:round')); }
    K.concrete(g, 98, 124, 64, 14, false);
    for (const x of [104, 156]) anchorAt(g, x, 138, 90, 1, 4, 24, { head: false });
  } else if (k === 'viz') {
    const S = sec(s, W, H, 110, [['sand', 110], ['clay', 138]]), { g } = S;
    K.water(g, 0, 70, 120, 40); K.water(g, 140, 92, W - 140, 18);
    K.concrete(g, 110, 46, 30, 64, false); P(g, `M118 46 L118 30 L132 30 L132 46`, SK('steel3', 2));
    K.concrete(g, 80, 106, 120, 12, false);
    for (const x of [92, 124, 156, 188]) anchorAt(g, x, 118, 90, 1, 4, 26, { head: false });
    for (const x of [30, 60]) S.force(x, 88, x + 20, 88, { c: 'water', w: 2, s: 6 });
  } else if (k === 'szikla') {
    const S = sec(s, W, H, 40, [['rock', 40]]), { g, M } = S;
    K.pitP(g, M, [[60, 40], [190, 140], [W + 4, 140], [W + 4, 40]]);
    for (let i = 0; i < 4; i++) { const t = 0.15 + i * 0.22, x = 60 + 130 * t, y = 40 + 100 * t; anchorAt(g, x, y, 15, -1, 16, 40); }
    R(g, 196, 136, 64, 6, F('dark2')); K.car(g, 210, 136, 'acc2');
  } else if (k === 'kikoto') {
    const S = sec(s, W, H, 48, [['fill', 48], ['sand', 60], ['clay', 140]]), { g, M } = S;
    K.pitP(g, M, [[150, 48], [150, 150], [W + 4, 150], [W + 4, 48]]);
    K.water(g, 150, 78, W - 150, 72);
    K.wallS(g, 146, 42, 160, { t: 12, cap: true });
    anchorAt(g, 140, 64, 18, -1, 50, 40); anchorAt(g, 140, 98, 18, -1, 50, 40);
    P(g, `M176 64 H254 L246 92 H186Z`, F('push') + `;stroke:${v('dark')};stroke-width:.8`); R(g, 196, 46, 30, 18, F('wallh') + `;stroke:${v('wallh2')};stroke-width:.8`);
  } else {
    const S = sec(s, W, H, 50, [['fill', 50], ['clay', 64], ['sand', 130]]), { g, M } = S;
    K.pitP(g, M, [[150, 50], [168, 150], [W + 4, 150], [W + 4, 50]]);
    P(g, `M138 44 L156 44 L176 152 L138 152Z`, F('oldwall') + `;stroke:${v('wallh2')};stroke-width:.9`);
    for (let y = 56; y < 150; y += 12) Ln(g, 138, y, 138 + 18 + (y - 44) * 0.18, y, SK('wallh2', 0.7, 'opacity:.7'));
    anchorAt(g, 160, 80, 16, -1, 50, 44); anchorAt(g, 166, 118, 16, -1, 50, 44);
  }
}
for (const k of ['tamfal', 'alagut', 'hidfo', 'felusz', 'torony', 'viz', 'szikla', 'kikoto', 'regi']) one('use_' + k, UW, UH, (s) => useScene(s, k));

/* ================================================================== 4. fejezet: falszerkezetek (galériaképek, 400 × 300) */
const GW = 400, GH = 300;
const paper = (s, W = GW, H = GH) => { const S = stage(s, { W, H, GY: 0, layers: [], plain: true }); R(S.g, -2, -2, W + 4, H + 4, F('labbg')); return S; };
const lab = (S, x, y, t, a = {}) => S.txt(x, y, t, { b: true, fs: a.fs ?? 12, anchor: a.anchor ?? 'start', c: a.c });
/** alaprajzi sáv: fent a talaj, lent a munkatér */
function planBand(g, x0, x1, yTop, yBot, yWall) {
  R(g, x0, yTop, x1 - x0, yWall - yTop, 'fill:url(#pr-s-sand)');
  R(g, x0, yWall, x1 - x0, yBot - yWall, F('pitb'));
}
/** H-tartó alaprajzban (gerinc függőlegesen a falra merőleges) */
function hPlan(g, x, y, w = 14, d = 16) {
  R(g, x - w / 2, y - d / 2, w, 3, F('steel3')); R(g, x - w / 2, y + d / 2 - 3, w, 3, F('steel3')); R(g, x - 1.2, y - d / 2, 2.4, d, F('steel3'));
}

/* berlini dúcolat térben: balra vízszintes pallózás a tartók között, jobbra függőleges pallózás hevederrel */
one('berliniRajz', GW, GH, (s) => {
  const O = oblique(null, { ox: 18, oy: 74, s: 38, a: 0.5, b: 0.42 }), S = open3d(s, GW, GH, 40);
  const X1 = 8.4, Yt = 1.6, dig = 3.4, t = 0.08;
  const { cg } = trench(S, O, { x0: -1, x1: X1, Yt, Y: 3.4, dig, zb: -5.4, layers: LAYT });
  const beams = [0.4, 2.5, 4.6, 6.7];
  // H-tartók (a fenék alá is lenyúlnak), köztük vízszintes pallók; az utolsó mezőben függőleges pallók hevederrel
  for (const x of beams) O.box(cg, x - 0.09, x + 0.09, Yt - 0.36, Yt, -dig, 0.25, STEEL);
  for (let i = 0; i < 2; i++) hBoards(cg, O, Yt - 0.06, beams[i] + 0.09, beams[i + 1] - 0.09, 0.02, -dig + 0.05, { t });
  vPlanks(cg, O, Yt - 0.02, beams[2] + 0.09, beams[3] - 0.09, 0.05, -dig + 0.05, { t, pw: 0.21 });
  for (const z of [-0.8, -2.4]) waleX(cg, O, Yt - 0.1, beams[2] - 0.15, beams[3] + 0.15, z, { t: 0.14 });
  for (const x of beams) O.box(S.g, x - 0.09, x + 0.09, Yt - 0.36, Yt, 0, 0.25, STEEL);
  tagTo(S, O, 10, 282, EN ? 'H-beam (soldier pile)' : 'I/H tartó', [beams[0], Yt - 0.36, -2.8]);
  tagTo(S, O, 200, 282, EN ? 'horizontal lagging' : 'vízszintes pallózás', [3.3, Yt - 0.1, -2.0], { anchor: 'middle' });
  tagTo(S, O, 390, 22, EN ? 'vertical planks + wale' : 'függőleges pallók + heveder', [5.6, Yt - 0.24, -0.8], { anchor: 'end' });
});

/* azonos elvű hézagos falak alaprajzban */
one('hezagosFalak', GW, GH, (s) => {
  const S = paper(s), { g } = S;
  const cell = (cx, cy, name, k) => {
    const x0 = cx - 92, x1 = cx + 92, top = cy - 34, bot = cy + 40, yw = cy + 6;
    planBand(g, x0, x1, top, bot, yw);
    const xs = [x0 + 30, cx, x1 - 30];
    for (let i = 0; i < 2; i++) {
      const a = xs[i], b = xs[i + 1];
      if (k === 0) { R(g, a + 7, yw - 8, b - a - 14, 6, WOOD + `;stroke:${v('timber2')};stroke-width:.6`); }
      else { const st = 'fill:url(#pr-s-conc)' + `;stroke:${v('conc2')};stroke-width:.8`; if (k === 1) P(g, `M${a + 8} ${yw - 2} Q${(a + b) / 2} ${yw - 18} ${b - 8} ${yw - 2} L${b - 8} ${yw + 4} Q${(a + b) / 2} ${yw - 10} ${a + 8} ${yw + 4}Z`, st); else R(g, a + 6, yw - 6, b - a - 12, 10, st); }
    }
    for (const x of xs) {
      if (k === 0) hPlan(g, x, yw - 5);
      else if (k === 1) { C(g, x, yw - 6, 10, 'fill:url(#pr-s-conc)' + `;stroke:${v('conc2')};stroke-width:.9`); C(g, x, yw - 6, 6.5, SK('rebar', 0.9, 'stroke-dasharray:2 2') + ';fill:none'); }
      else if (k === 2) R(g, x - 7, yw - 14, 14, 18, 'fill:url(#pr-s-conc2)' + `;stroke:${v('conc2')};stroke-width:.9`);
      else R(g, x - 5, yw - 22, 10, 30, 'fill:url(#pr-s-conc2)' + `;stroke:${v('conc2')};stroke-width:.9`);
    }
    lab(S, cx, top - 8, name, { anchor: 'middle' });
  };
  cell(100, 72, EN ? 'Berlin type' : 'berlini', 0); cell(300, 72, EN ? 'Lutetian type' : 'lutéciai', 1);
  cell(100, 212, EN ? 'Parisian type' : 'párizsi', 2); cell(300, 212, EN ? 'Moscow type' : 'moszkvai', 3);
  S.txt(200, 290, EN ? 'top: soil side · bottom: excavation side' : 'fent: talaj felőli oldal · lent: munkatér felőli oldal', { anchor: 'middle', fs: 10.5 });
});

/* U (Larssen) és Z (Hoesch) hullámprofil a zárakkal */
function lockAt(g, x, y, up) { C(g, x, y, 4.2, F('steel2') + `;stroke:${v('steel3')};stroke-width:1.2`); C(g, x, y, 1.6, F('labbg')); }
one('szadProfil', GW, GH, (s) => {
  const S = paper(s), { g, ov } = S, st = SK('steel3', 4.2, 'stroke-linejoin:round;stroke-linecap:round') + ';fill:none', st2 = SK('steel1', 1.4, 'stroke-linejoin:round') + ';fill:none';
  // U: a zárak a fal tengelyében
  const yU = 92, h = 26, bw = 120, x0 = 24;
  let d = `M${x0} ${yU}`, locks = [];
  for (let i = 0; i < 3; i++) { const a = x0 + i * bw, sg = i % 2 ? -1 : 1; d += ` L${a + 22} ${yU + sg * h} L${a + bw - 22} ${yU + sg * h} L${a + bw} ${yU}`; locks.push(a + bw); }
  P(g, d, st); P(g, d, st2); locks.slice(0, 2).forEach((x) => lockAt(g, x, yU));
  Ln(ov, x0 - 6, yU, 384, yU, SK('labline', 0.9, 'stroke-dasharray:4 3'));
  lab(S, 200, 34, EN ? 'U-profile (Larssen)' : 'U-hullámprofil (Larssen)', { anchor: 'middle', fs: 13 });
  S.tag(250, yU + 48, EN ? 'interlock on the wall axis' : 'zár a fal tengelyében', { fs: 10, to: [locks[0], yU + 4] });
  // Z: a zárak a szélső szálban
  const yZ = 222;
  d = `M${x0} ${yZ - h}`; locks = [];
  for (let i = 0; i < 3; i++) { const a = x0 + i * bw, sg = i % 2 ? 1 : -1; d += ` L${a + 34} ${yZ + sg * h} L${a + bw - 34} ${yZ - sg * h} L${a + bw} ${yZ - sg * h}`; locks.push([a + bw, yZ - sg * h]); }
  P(g, d, st); P(g, d, st2); locks.slice(0, 2).forEach(([x, y]) => lockAt(g, x, y));
  Ln(ov, x0 - 6, yZ, 384, yZ, SK('labline', 0.9, 'stroke-dasharray:4 3'));
  lab(S, 200, 168, EN ? 'Z-profile (Hoesch)' : 'Z-hullámprofil (Hoesch)', { anchor: 'middle', fs: 13 });
  S.tag(250, yZ + 56, EN ? 'interlock in the outer fibre' : 'zár a szélső szálban', { fs: 10, to: [locks[1][0], locks[1][1] + 4] });
  // méretek: profilmagasság h, rendszerszélesség b
  S.dimV(392, yU - h, yU + h, 'h', { side: -1 });
  S.dimH(x0, x0 + 2 * bw, yZ + 32, '', {});
  S.txt(x0 + bw, yZ + 46, EN ? 'b (two piles)' : 'b (két palló)', { anchor: 'middle', b: true, fs: 11 });
});

/* szádpalló-szelvénytípusok */
one('szadSzelveny', GW, GH, (s) => {
  const S = paper(s), { g } = S, st = SK('steel3', 3.4, 'stroke-linejoin:round') + ';fill:none';
  const row = (y, name, fn) => { lab(S, 14, y - 30, name, { fs: 11.5 }); fn(y); };
  const zwave = (x0, y, n, w = 46, h = 12) => { let d = `M${x0} ${y - h}`; for (let i = 0; i < n; i++) { const a = x0 + i * w, sg = i % 2 ? 1 : -1; d += ` L${a + w * 0.35} ${y + sg * h} L${a + w * 0.65} ${y - sg * h} L${a + w} ${y - sg * h}`; } P(g, d, st); };
  row(60, EN ? 'Combined wall: tubular piles + intermediate piles' : 'Kombinált fal: csőcölöp + köztes pallók', (y) => { for (const x of [50, 210, 370]) { C(g, x, y, 18, 'fill:url(#pr-cyl)' + `;stroke:${v('steel3')};stroke-width:1.2`); C(g, x, y, 14, F('labbg')); } zwave(70, y, 3, 40, 9); zwave(230, y, 3, 40, 9); });
  row(132, EN ? 'Built-up: H-beams + Z piles' : 'Összetett szelvény: H-tartó + Z-pallók', (y) => { for (const x of [40, 200, 360]) { R(g, x - 3, y - 18, 6, 36, F('steel2') + `;stroke:${v('steel3')};stroke-width:.8`); R(g, x - 14, y - 18, 28, 4, F('steel3')); R(g, x - 14, y + 14, 28, 4, F('steel3')); } zwave(56, y, 3, 43, 10); zwave(216, y, 3, 43, 10); });
  row(204, EN ? 'AZ piles (Z-shaped)' : 'AZ pallók (Z-szelvény)', (y) => zwave(20, y, 8, 46, 13));
  row(276, EN ? 'Larssen piles (U-shaped)' : 'Larssen-pallók (U-szelvény)', (y) => { let d = `M20 ${y}`; for (let i = 0; i < 4; i++) { const a = 20 + i * 92, sg = i % 2 ? -1 : 1; d += ` L${a + 18} ${y + sg * 14} L${a + 74} ${y + sg * 14} L${a + 92} ${y}`; } P(g, d, st); });
});

/* ------------------------------------------------------------------ szádfal-keresztmetszetek (áttekintő kártyák, 240 × 104, alaprajzi metszet) */
const SPW = 240, SPH = 104, SPY = 52;
const spSteel = () => SK('steel3', 3.6, 'stroke-linejoin:round;stroke-linecap:round') + ';fill:none';
const spSteelHi = () => SK('steel1', 1.2, 'stroke-linejoin:round') + ';fill:none';
const spAxis = (g) => Ln(g, 6, SPY, SPW - 6, SPY, SK('labline', 0.8, 'stroke-dasharray:4 3'));
const spDot = (g, x, y) => C(g, x, y, 1.6, F('rebar'));
// 1. U (Larssen): a zárak a fal tengelyében
one('sp_u', SPW, SPH, (s) => {
  const { g } = paper(s, SPW, SPH); spAxis(g);
  const bw = 72, h = 18, x0 = 12, L = []; let d = `M${x0} ${SPY}`;
  for (let i = 0; i < 3; i++) { const a = x0 + i * bw, sg = i % 2 ? -1 : 1; d += ` L${a + 14} ${SPY + sg * h} L${a + bw - 14} ${SPY + sg * h} L${a + bw} ${SPY}`; L.push(a + bw); }
  P(g, d, spSteel()); P(g, d, spSteelHi()); L.slice(0, 2).forEach((x) => lockAt(g, x, SPY));
});
// 2. Z: a zárak a szélső szálban
one('sp_z', SPW, SPH, (s) => {
  const { g } = paper(s, SPW, SPH); spAxis(g);
  const bw = 72, h = 18, f = 16, x0 = 12, L = []; let d = `M${x0} ${SPY - h}`;
  for (let i = 0; i < 3; i++) { const a = x0 + i * bw, sg = i % 2 ? -1 : 1; d += ` L${a + f} ${SPY - sg * h} L${a + bw - f} ${SPY + sg * h} L${a + bw} ${SPY + sg * h}`; L.push([a + bw, SPY + sg * h]); }
  P(g, d, spSteel()); P(g, d, spSteelHi()); L.slice(0, 2).forEach(([x, y]) => lockAt(g, x, y));
});
// 3. sík palló: körcellák és összekötő ívek
one('sp_as', SPW, SPH, (s) => {
  const { g } = paper(s, SPW, SPH);
  const r = 40, c1 = 62, c2 = 178, a = (35 * Math.PI) / 180, dx = r * Math.cos(a), dy = r * Math.sin(a);
  P(g, `M${c1 + dx} ${SPY - dy} Q120 ${SPY - 34} ${c2 - dx} ${SPY - dy} L${c2 - dx} ${SPY + dy} Q120 ${SPY + 34} ${c1 + dx} ${SPY + dy}Z`, 'fill:url(#pr-s-sand)');
  for (const cx of [c1, c2]) C(g, cx, SPY, r, 'fill:url(#pr-s-sand)');
  const arc = `M${c1 + dx} ${SPY - dy} Q120 ${SPY - 34} ${c2 - dx} ${SPY - dy} M${c1 + dx} ${SPY + dy} Q120 ${SPY + 34} ${c2 - dx} ${SPY + dy}`;
  for (const cx of [c1, c2]) { C(g, cx, SPY, r, SK('steel3', 3, '') + ';fill:none'); for (let k = 0; k < 12; k++) { const t = (k / 12) * Math.PI * 2; C(g, cx + r * Math.cos(t), SPY + r * Math.sin(t), 1.9, F('steel1') + `;stroke:${v('steel3')};stroke-width:.8`); } }
  P(g, arc, SK('steel3', 3, '') + ';fill:none');
});
// 4. kombinált fal: H-tartók és közbenső Z-pallópárok
one('sp_combi', SPW, SPH, (s) => {
  const { g } = paper(s, SPW, SPH); spAxis(g);
  const xs = [26, 120, 214], hh = 22, fw = 30;
  for (let j = 0; j < 2; j++) {
    const a = xs[j] + fw / 2, b = xs[j + 1] - fw / 2, w = (b - a) / 2, h = 10;
    let d = `M${a} ${SPY - hh + 2}`;
    d += ` L${a + 8} ${SPY - hh + 2} L${a + w - 6} ${SPY + h} L${a + w + 6} ${SPY + h} L${b - 8} ${SPY - hh + 2} L${b} ${SPY - hh + 2}`;
    P(g, d, SK('steel3', 3, 'stroke-linejoin:round') + ';fill:none'); lockAt(g, a + w, SPY + h);
  }
  for (const x of xs) { R(g, x - fw / 2, SPY - hh, fw, 5, F('steel3')); R(g, x - fw / 2, SPY + hh - 5, fw, 5, F('steel3')); R(g, x - 2, SPY - hh, 4, 2 * hh, F('steel2') + `;stroke:${v('steel3')};stroke-width:.8`); }
});
// 5. könnyű, hidegen alakított (omega) profil, átfedéssel
one('sp_cold', SPW, SPH, (s) => {
  const { g } = paper(s, SPW, SPH); spAxis(g);
  const bw = 66, h = 14, x0 = 14;
  for (let i = 0; i < 3; i++) {
    const a = x0 + i * bw, d = `M${a - 4} ${SPY + h} L${a + 14} ${SPY + h} L${a + 22} ${SPY - h} L${a + 46} ${SPY - h} L${a + 54} ${SPY + h} L${a + bw + 4} ${SPY + h}`;
    P(g, d, SK('steel3', 2, 'stroke-linejoin:round') + ';fill:none'); P(g, d, SK('steel1', 0.7, 'stroke-linejoin:round') + ';fill:none');
  }
});
// 6. sík, négyszög keresztmetszetű vasbeton palló, horony-eresztékkel
one('sp_rcflat', SPW, SPH, (s) => {
  const { g } = paper(s, SPW, SPH);
  const w = 70, t = 22, x0 = 15;
  for (let i = 0; i < 3; i++) {
    const a = x0 + i * w, y = SPY - t / 2;
    P(g, `M${a} ${y} H${a + w - 2} V${y + 7} H${a + w + 4} V${y + t - 7} H${a + w - 2} V${y + t} H${a} V${y + t - 7} H${a + 6} V${y + 7} H${a}Z`, 'fill:url(#pr-s-conc)' + `;stroke:${v('conc2')};stroke-width:1`);
    for (let x = a + 12; x < a + w - 6; x += 12) { spDot(g, x, y + 4.5); spDot(g, x, y + t - 4.5); }
  }
});
// 7. hullámos keresztmetszetű vasbeton palló
one('sp_rcwave', SPW, SPH, (s) => {
  const { g } = paper(s, SPW, SPH);
  const t = 14, A = 14, L = 76, x0 = 6, x1 = 234, yy = (x) => SPY + A * Math.sin(((x - x0) / L) * Math.PI * 2) - t / 2;
  let top = '', bot = '';
  for (let x = x0; x <= x1; x += 3) top += `${x === x0 ? 'M' : ' L'}${x} ${yy(x).toFixed(1)}`;
  for (let x = x1; x >= x0; x -= 3) bot += ` L${x} ${(yy(x) + t).toFixed(1)}`;
  P(g, top + bot + 'Z', 'fill:url(#pr-s-conc)' + `;stroke:${v('conc2')};stroke-width:1`);
  for (let x = x0 + L; x < x1; x += L) Ln(g, x, yy(x) - 1, x, yy(x) + t + 1, SK('conc2', 1.2));
  for (let x = x0 + 8; x < x1; x += 10) { spDot(g, x, yy(x) + 3.5); spDot(g, x, yy(x) + t - 3.5); }
});
// 8. bordázott, T jellegű vasbeton palló
one('sp_rcrib', SPW, SPH, (s) => {
  const { g } = paper(s, SPW, SPH);
  const w = 70, tf = 12, x0 = 15, y = SPY - 16;
  for (let i = 0; i < 3; i++) {
    const a = x0 + i * w, c = a + w / 2;
    P(g, `M${a + 1} ${y} H${a + w - 1} V${y + tf} H${c + 8} V${y + 36} H${c - 8} V${y + tf} H${a + 1}Z`, 'fill:url(#pr-s-conc)' + `;stroke:${v('conc2')};stroke-width:1`);
    for (let x = a + 8; x < a + w - 4; x += 10) spDot(g, x, y + 4);
    spDot(g, c - 3.5, y + 31); spDot(g, c + 3.5, y + 31);
  }
});
// 9. műanyag (PVC) palló: vékony, bordázott U-hullám
one('sp_pvc', SPW, SPH, (s) => {
  const { g } = paper(s, SPW, SPH); spAxis(g);
  const bw = 54, h = 14, x0 = 12; let d = `M${x0} ${SPY}`;
  for (let i = 0; i < 4; i++) { const a = x0 + i * bw, sg = i % 2 ? -1 : 1; d += ` L${a + 10} ${SPY + sg * h} L${a + bw - 10} ${SPY + sg * h} L${a + bw} ${SPY}`; }
  P(g, d, SK('water', 4.2, 'stroke-linejoin:round') + ';fill:none'); P(g, d, SK('cloud', 1.3, 'stroke-linejoin:round') + ';fill:none');
  for (let i = 0; i < 4; i++) { const a = x0 + i * bw, sg = i % 2 ? -1 : 1; for (const xx of [a + 20, a + bw / 2, a + bw - 20]) Ln(g, xx, SPY + sg * h, xx, SPY + sg * (h - 5), SK('water', 1.8)); }
});
// 10. vasbeton kitöltésű műanyag fal: bennmaradó zsaluzat
one('sp_pvcrc', SPW, SPH, (s) => {
  const { g } = paper(s, SPW, SPH);
  const w = 70, t = 26, x0 = 15, y = SPY - t / 2;
  for (let i = 0; i < 3; i++) {
    const a = x0 + i * w;
    R(g, a + 2, y, w - 4, t, 'fill:url(#pr-s-conc)', { rx: 3 });
    R(g, a + 2, y, w - 4, t, SK('water', 2.6) + ';fill:none', { rx: 3 });
    for (let x = a + 12; x < a + w - 8; x += 12) { spDot(g, x, y + 6); spDot(g, x, y + t - 6); }
    if (i < 2) { C(g, a + w, y + 6, 3.4, F('cloud') + `;stroke:${v('water')};stroke-width:1.6`); C(g, a + w, y + t - 6, 3.4, F('cloud') + `;stroke:${v('water')};stroke-width:1.6`); }
  }
});
// 11. fa szádpalló: négyszög keresztmetszetű pallók, horony-eresztékkel
one('sp_wood', SPW, SPH, (s) => {
  const { g } = paper(s, SPW, SPH);
  const w = 54, t = 18, x0 = 12, y = SPY - t / 2;
  for (let i = 0; i < 4; i++) {
    const a = x0 + i * w;
    P(g, `M${a} ${y} H${a + w - 1} V${y + 6} H${a + w + 5} V${y + t - 6} H${a + w - 1} V${y + t} H${a} V${y + t - 6} H${a + 6} V${y + 6} H${a}Z`, WOOD + ';' + WEDGE);
  }
});

/* ------------------------------------------------------------------ cölöpfal-típusok alaprajzban (kártyák, 240 × 104): fent a talaj, lent a munkatér */
function cpPlan(s, kind) {
  const { g } = paper(s, SPW, SPH);
  const n = 4, D = 34, sp = kind === 'h' || kind === 'j' ? 58 : kind === 'e' ? 34 : 27, r = D / 2, yc = 46;
  const sec = kind === 'm' || kind === 'mr', x0 = (SPW - (n - 1) * sp) / 2, xs = Array.from({ length: sec ? 7 : n }, (_, i) => x0 - (sec ? sp * 1.5 : 0) + i * sp);
  const th = (25 * Math.PI) / 180, ya = yc + r * Math.sin(th), dxa = r * Math.cos(th), gap = sp - D, crown = yc - Math.min(0.3 * gap, r * 0.6);
  let face = `M0 0 L${SPW} 0 L${SPW} ${ya}`;
  for (let i = xs.length - 1; i > 0; i--) {
    const xb = xs[i] - dxa, xa = xs[i - 1] + dxa;
    face += ` L${xs[i] + dxa} ${ya} L${xb} ${ya}` + (kind === 'h' ? ` Q${(xa + xb) / 2} ${2 * crown - ya} ${xa} ${ya}` : ` L${xa} ${ya}`);
  }
  face += ` L${xs[0] - dxa} ${ya} L0 ${ya}Z`;
  R(g, 0, 0, SPW, SPH, F('pitb'));
  P(g, face, 'fill:url(#pr-s-clay)');
  if (kind === 'j') for (let i = 0; i < xs.length - 1; i++) C(g, (xs[i] + xs[i + 1]) / 2, yc - 6, gap / 2 + 9, F('grout1') + `;stroke:${v('grout2')};stroke-width:1`);
  if (kind === 'h') for (let i = 0; i < xs.length - 1; i++) {   // lőttbeton hálóval a talajfelületen, mögötte szivárgó
    const xa = xs[i] + dxa, xb = xs[i + 1] - dxa, xm = (xa + xb) / 2, qy = 2 * crown - ya, t = 5;
    P(g, `M${xa} ${ya} Q${xm} ${qy} ${xb} ${ya} L${xb - 1} ${ya + t} Q${xm} ${qy + t} ${xa + 1} ${ya + t}Z`, F('conc2') + `;stroke:${v('conc2')};stroke-width:.6`);
    C(g, xm, crown - 2.5, 2.6, F('labbg') + `;stroke:${v('water')};stroke-width:1.2`);
  }
  const pile = (x, prim) => {
    C(g, x, yc, r, (prim ? F('grout1') : 'fill:url(#pr-s-conc)') + `;stroke:${v('conc2')};stroke-width:1.1`);
    if (!prim) { C(g, x, yc, r - 4.5, SK('rebar', 1.1) + ';fill:none'); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; C(g, x + (r - 4.5) * Math.cos(a), yc + (r - 4.5) * Math.sin(a), 1.4, F('rebar')); } }
  };
  if (kind === 'm' || kind === 'mr') { xs.forEach((x, i) => { if (i % 2 === 0) pile(x, true); }); xs.forEach((x, i) => { if (i % 2) { pile(x, false); if (kind === 'mr') hPlan(g, x, yc, 13, 15); } }); }
  else xs.forEach((x) => pile(x, false));
}
for (const k of ['h', 'e', 'm', 'mr', 'j']) one('cp_' + k, SPW, SPH, (s) => cpPlan(s, k));

/* résfal (markolásos, zagy alatti technológia) lépései – hosszmetszet */
one('resfalLepes', GW, GH, (s) => {
  const GY = 70, bot = 266, S = sec(s, GW, GH, GY, [['fill', GY], ['clay', GY + 12], ['sand', GY + 120]]), { g } = S;
  const P1 = [20, 96], P2 = [100, 176], P3 = [180, 256], P4 = [260, 336];
  R(g, 14, GY - 2, 380, 10, 'fill:url(#pr-concg)');  // vezetőfal
  // 1. kész tábla, 2. betonozás kontraktor-csővel, 3. zárócsövek + vasalás, 4. kiemelés zagy alatt
  K.concrete(g, P1[0], GY + 8, P1[1] - P1[0], bot - GY - 8, false);
  K.slurry(g, P2[0], GY + 8, P2[1] - P2[0], 120); K.concrete(g, P2[0], GY + 128, P2[1] - P2[0], bot - GY - 128, true);
  R(g, (P2[0] + P2[1]) / 2 - 3, GY - 40, 6, 200, F('steel2') + `;stroke:${v('steel3')};stroke-width:.7`);
  K.slurry(g, P3[0], GY + 8, P3[1] - P3[0], bot - GY - 8);
  for (const x of [P3[0] + 6, P3[1] - 6]) R(g, x - 5, GY - 16, 10, bot - GY + 12, 'fill:url(#pr-cyl)' + `;stroke:${v('steel3')};stroke-width:.7`);
  R(g, P3[0] + 16, GY + 14, P3[1] - P3[0] - 32, bot - GY - 30, SK('rebar', 1.3) + ';fill:none');
  for (let y = GY + 24; y < bot - 20; y += 16) Ln(g, P3[0] + 16, y, P3[1] - 16, y, SK('rebar', 0.8));
  K.slurry(g, P4[0], GY + 8, P4[1] - P4[0], 150);
  const gr = K.grab(g, (P4[0] + P4[1]) / 2, GY + 150, 16, 0.35); Ln(g, (P4[0] + P4[1]) / 2, GY - 60, (P4[0] + P4[1]) / 2, gr.top, SK('rope', 1.2));
  const num = (x, n) => { C(g, x, GY - 24, 10, F('acc')); S.txt(x, GY - 20, String(n), { anchor: 'middle', b: true, fs: 11, c: 'labbg' }); };
  num((P1[0] + P1[1]) / 2, 4); num((P2[0] + P2[1]) / 2 + 18, 3); num((P3[0] + P3[1]) / 2, 2); num((P4[0] + P4[1]) / 2 + 22, 1);
  S.tag(390, 290, EN ? 'excavation under bentonite slurry' : 'kiemelés bentonitzagy alatt', { anchor: 'end', fs: 10, to: [(P4[0] + P4[1]) / 2 + 20, GY + 120] });
  S.tag(10, 290, EN ? 'concreting with a tremie pipe' : 'betonozás kontraktor-csővel', { fs: 10, to: [(P2[0] + P2[1]) / 2, GY + 170] });
  S.tag(200, 36, EN ? 'guide walls' : 'vezetőfalak', { anchor: 'middle', fs: 10, to: [230, GY + 2] });
});

/* önszilárduló zagyfal acélszelvényekkel – alaprajz: a zagy a szelvények között boltozódik */
one('zagyfalBolt', GW, GH, (s) => {
  const S = paper(s), { g, ov } = S, yw = 150;
  planBand(g, 0, GW, 40, 270, yw + 22);
  R(g, 0, yw - 22, GW, 44, F('slurry1')); R(g, 0, yw - 22, GW, 44, 'fill:url(#pr-p-slurry)');
  const xs = [40, 146, 252, 358];
  for (let i = 0; i < 3; i++) { const a = xs[i] + 8, b = xs[i + 1] - 8; P(ov, `M${a} ${yw + 12} Q${(a + b) / 2} ${yw - 30} ${b} ${yw + 12}`, SK('acc', 2.2, 'stroke-dasharray:6 4') + ';fill:none'); }
  for (const x of xs) hPlan(g, x, yw, 22, 34);
  for (let x = 20; x < GW; x += 34) S.force(x, 56, x, yw - 26, { c: 'push', w: 1.6, s: 6 });
  R(g, 0, yw + 24, GW, 10, F('steel2') + `;stroke:${v('steel3')};stroke-width:.8`);
  for (const x of [93, 305]) R(g, x - 6, yw + 34, 12, 100, 'fill:url(#pr-cyl)' + `;stroke:${v('steel3')};stroke-width:.8`);
  S.tag(390, 30, EN ? 'earth and water pressure' : 'talaj- és víznyomás', { anchor: 'end', fs: 10 });
  S.tag(10, 106, EN ? 'self-hardening slurry' : 'önszilárduló zagy', { fs: 10, to: [60, yw - 14] });
  S.tag(200, 100, EN ? 'arching between the sections' : 'boltozódás a szelvények között', { anchor: 'middle', fs: 10, to: [199, yw - 8] });
  S.tag(390, 236, EN ? 'steel section' : 'acélszelvény', { anchor: 'end', fs: 10, to: [358, yw + 10] });
  S.tag(10, 262, EN ? 'wale + struts (excavation side)' : 'heveder + dúcok (munkatér)', { fs: 10, to: [93, yw + 70] });
});

/* cölöpfal-típusok alaprajzban */
one('colopTipus', GW, GH, (s) => {
  const S = paper(s), { g } = S;
  const pile = (x, y, r, k) => {
    if (k === 'p') C(g, x, y, r, 'fill:url(#pr-s-conc2)' + `;stroke:${v('conc2')};stroke-width:1`);
    else { C(g, x, y, r, 'fill:url(#pr-s-conc)' + `;stroke:${v('conc2')};stroke-width:1.1`); C(g, x, y, r * 0.7, SK('rebar', 1.2, 'stroke-dasharray:3 2') + ';fill:none'); }
    if (k === 'h') hPlan(g, x, y, 12, 14);
  };
  const row = (y, name, fn) => { lab(S, 14, y - 24, name, { fs: 11.5 }); fn(y); };
  const r = 14;
  row(54, EN ? 'contiguous with gaps' : 'hézagos', (y) => { for (let x = 140; x < 390; x += 42) pile(x, y, r, 's'); });
  row(122, EN ? 'contiguous (touching)' : 'érintkező', (y) => { for (let x = 140; x < 390; x += 28) pile(x, y, r, 's'); });
  row(190, EN ? 'secant' : 'összemetsző', (y) => { for (let x = 140, i = 0; x < 390; x += 22, i++) if (i % 2 === 0) pile(x, y, r, 'p'); for (let x = 162, i = 1; x < 390; x += 44) pile(x, y, r, 's'); });
  row(258, EN ? 'secant, reinforced' : 'összemetsző, erősített', (y) => { for (let x = 140, i = 0; x < 390; x += 22, i++) if (i % 2 === 0) pile(x, y, r, 'p'); for (let x = 162; x < 390; x += 44) pile(x, y, r, 'h'); });
  S.txt(14, 292, EN ? 'light: plain · dark: reinforced pile' : 'világos: vasalatlan · sötét: vasalt cölöp', { fs: 10 });
});

/* ================================================================== 6. fejezet: talajszegezés (galériaképek) */
/** kis jelenet-ablak a képen belül: beágyazott svg saját koordinátákkal */
function win(parent, x, y, w, h) {
  const sv = svg('svg', { x, y, width: w, height: h, viewBox: `0 0 ${w} ${h}`, overflow: 'hidden' }, parent);
  return g_(sv);
}
const sky = (g, w, gy) => { R(g, 0, 0, w, gy, 'fill:url(#pr-sky)'); };
const soil = (g, d, k = 'clay') => { P(g, d, `fill:url(#pr-s-${k})`); };
const grassL = (g, x0, x1, y) => { R(g, x0, y - 3, x1 - x0, 3.5, F('grass')); };
const nail = (g, x, y, ang, L) => K.nailA(g, K.axis(x, y, ang, -1), L);
const shot = (g, x, y0, y1) => { R(g, x, y0, 6, y1 - y0, 'fill:url(#pr-s-conc)' + `;stroke:${v('conc2')};stroke-width:.7`); Ln(g, x + 2, y0, x + 2, y1, SK('rebar', 0.8, 'stroke-dasharray:3 2')); };
one('szegFazis', GW, GH, (s) => {
  const S = paper(s), { g } = S, w = 190, h = 128;
  const cell = (cx, cy, k, title) => {
    const c = win(g, cx, cy, w, h), gy = 30, xw = 104, lv = [62, 62, 62, 96][k];
    sky(c, w, gy);
    soil(c, `M0 ${gy} H${xw} V${lv} H${w} V${h} H0Z`, 'clay'); grassL(c, 0, xw, gy);
    R(c, xw, gy, w - xw, lv - gy, F('pitb'));
    if (k >= 1) { nail(c, xw, 40, 12, 64); nail(c, xw, 54, 12, 60); }
    if (k === 3) { nail(c, xw, 70, 12, 58); }
    if (k >= 2) shot(c, xw, gy - 2, lv - 2);
    if (k === 3) R(c, xw, lv - 2, 1, 1, F('pitb'));
    if (k === 0 || k === 3) { const mg = K.scl(c, 0.42, xw + 24, lv); K.excavator(mg, K.at({ GY: lv }, lv), xw + 24, lv - 10, { tool: 'dig', reach: 32 }); }
    if (k === 1) { R(c, xw + 10, 44, 60, 6, F('mach')); R(c, xw + 40, 50, 30, 12, F('mach2')); Ln(c, xw + 2, 47, xw + 12, 47, SK('steel3', 2)); }
    if (k === 2) { P(c, `M${w - 30} ${lv - 8} L${xw + 10} 44`, SK('hose', 2.2) + ';fill:none'); for (let i = 0; i < 6; i++) C(c, xw + 9 + i * 2, 42 + (i % 3) * 3, 1.2, F('conc2')); }
    R(g, cx, cy, w, h, SK('line', 1) + ';fill:none', { rx: 6 });
    S.txt(cx + 8, cy + h + 14, title, { b: true, fs: 11.5 });
  };
  cell(6, 6, 0, EN ? 'a) Excavation' : 'a) Talajkiemelés'); cell(204, 6, 1, EN ? 'b) Nailing' : 'b) Szegezés');
  cell(6, 156, 2, EN ? 'c) Mesh + shotcrete' : 'c) Vasháló + lőtt beton'); cell(204, 156, 3, EN ? 'd) Next lift' : 'd) Következő fogás');
});

one('szegAlkalmaz', GW, GH, (s) => {
  const S = paper(s), { g } = S, w = 124, h = 108;
  const cell = (cx, cy, k, title) => {
    const c = win(g, cx, cy, w, h), gy = 34;
    sky(c, w, h);
    if (k === 0) { soil(c, `M0 ${gy} H64 V${h} H0Z`); grassL(c, 0, 64, gy); R(c, 10, gy - 26, 40, 26, F('wallh') + `;stroke:${v('wallh2')};stroke-width:.7`); P(c, `M6 ${gy - 26} L30 ${gy - 40} L54 ${gy - 26}Z`, F('roof')); R(c, 64, gy, 60, h - gy, F('pitb')); for (const y of [44, 60, 76, 92]) nail(c, 64, y, 10, 46); shot(c, 64, gy, h); }
    if (k === 1) { soil(c, `M0 ${gy - 10} L30 ${gy - 10} L100 ${h - 14} L${w} ${h - 14} V${h} H0Z`); grassL(c, 0, 30, gy - 10); for (let i = 0; i < 4; i++) { const t = 0.18 + i * 0.22, x = 30 + 70 * t, y = gy - 10 + (h - gy - 4) * t; nail(c, x, y, 12, 40); } R(c, 100, h - 16, 24, 3, F('dark2')); }
    if (k === 2) { soil(c, `M0 ${gy} H70 V${h} H0Z`); grassL(c, 0, 70, gy); P(c, `M60 ${gy - 4} L74 ${gy - 4} L82 ${h} L60 ${h}Z`, F('oldwall') + `;stroke:${v('wallh2')};stroke-width:.7`); for (const y of [50, 70, 90]) nail(c, 66, y, 12, 50); }
    if (k === 3) { soil(c, `M0 ${gy} L22 ${gy} L52 ${h - 16} L72 ${h - 16} L102 ${gy} L${w} ${gy} V${h} H0Z`, 'sand'); grassL(c, 0, 22, gy); grassL(c, 102, w, gy); R(c, 50, h - 18, 24, 3, F('dark2')); for (const t of [0.3, 0.65]) { nail(c, 22 + 30 * t, gy + (h - 16 - gy) * t, 14, 26); const A = K.axis(102 - 30 * t, gy + (h - 16 - gy) * t, 14, 1); K.nailA(c, A, 26); } }
    if (k === 4) { soil(c, `M0 ${gy} L50 ${gy} L110 ${h - 8} L${w} ${h - 8} V${h} H0Z`); grassL(c, 0, 50, gy); R(c, 26, gy - 6, 20, 6, F('conc2')); P(c, `M30 ${gy - 6} L36 4 L42 ${gy - 6}`, SK('steel3', 1.2) + ';fill:none'); Ln(c, 26, 14, 46, 14, SK('steel3', 1)); for (let i = 0; i < 3; i++) { const t = 0.22 + i * 0.25; nail(c, 50 + 60 * t, gy + (h - 8 - gy) * t, 14, 34); } }
    if (k === 5) { soil(c, `M0 ${gy} H70 V${h} H0Z`); grassL(c, 0, 70, gy); R(c, 18, gy - 30, 46, 30, F('wallh') + `;stroke:${v('wallh2')};stroke-width:.7`); R(c, 18, gy, 46, 22, F('wallh2', 0.7)); R(c, 70, gy, 54, h - gy, F('pitb')); for (const y of [gy + 30, gy + 46, gy + 62]) nail(c, 70, y, 8, 50); shot(c, 70, gy, h); }
    R(g, cx, cy, w, h, SK('line', 1) + ';fill:none', { rx: 6 });
    S.txt(cx + w / 2, cy + h + 14, title, { anchor: 'middle', b: true, fs: 10.5 });
  };
  const T = EN ? ['excavation', 'slope', 'old wall', 'cutting', 'at a pylon', 'by a building'] : ['munkagödör', 'rézsű', 'régi támfal', 'bevágás', 'oszlop mellett', 'épület mellett'];
  for (let i = 0; i < 6; i++) cell(6 + (i % 3) * 131, 6 + Math.floor(i / 3) * 146, i, T[i]);
});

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
