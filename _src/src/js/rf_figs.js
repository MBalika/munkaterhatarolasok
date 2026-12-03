// C07 – Résfalak: saját, statikus SVG-ábrák (a régi, beszkennelt rajzok helyett)
// A HTML-ben: <div class="rf-fig…" data-rffig="név"></div> – betöltéskor azonnal kirajzolódnak (nem lusták, így nem ugrál az oldal).
import { svg, h, pathD } from './core.js';
import { rfGrabFig, rfCutterFig, rfSlurryFig } from './rf_proc.js';

/* ------------------------------------------------------------------ rajzsegédek */
const T = (p, x, y, s, cls = 'rf-t', o = {}) => svg('text', { x, y, class: cls, text: s, ...o }, p);
const TH = (p, x, y, html, cls = 'rf-t', o = {}) => svg('text', { x, y, class: cls, html, ...o }, p);
const R = (p, x, y, w, hh, cls, o = {}) => svg('rect', { x, y, width: Math.max(0, w), height: Math.max(0, hh), class: cls, ...o }, p);
const C = (p, cx, cy, r, cls, o = {}) => svg('circle', { cx, cy, r: Math.max(0, r), class: cls, ...o }, p);
const L = (p, x1, y1, x2, y2, style, o = {}) => svg('line', { x1, y1, x2, y2, style, ...o }, p);
const P = (p, d, cls, o = {}) => svg('path', { d, class: cls, ...o }, p);
const G = (p, o = {}) => svg('g', o, p);
const sub = (a, b) => `${a}<tspan dy="0.3em" font-size="72%">${b}</tspan><tspan dy="-0.3em" font-size="72%">\u200b</tspan>`;
function mk(parent, w, hh, label, cls = '') {
  const s = svg('svg', { viewBox: `0 0 ${w} ${hh}`, class: 'rf-svg ' + cls, role: 'img', 'aria-label': label });
  parent.appendChild(s);
  return s;
}
/** nyíl: szín, vonalvastagság, fejméret */
function ar(p, x1, y1, x2, y2, col = 'var(--ink)', w = 2, hd = 8) {
  const g = G(p);
  const a = Math.atan2(y2 - y1, x2 - x1);
  L(g, x1, y1, x2 - Math.cos(a) * hd * 0.6, y2 - Math.sin(a) * hd * 0.6, `stroke:${col};stroke-width:${w};stroke-linecap:round`);
  P(g, pathD([[x2, y2], [x2 - Math.cos(a - 0.42) * hd, y2 - Math.sin(a - 0.42) * hd], [x2 - Math.cos(a + 0.42) * hd, y2 - Math.sin(a + 0.42) * hd]], true), '', { style: `fill:${col}` });
  return g;
}
/** méretvonal két végjellel, középen felirattal (vízszintes vagy függőleges) */
function dimH(p, x1, x2, y, text, o = {}) {
  const g = G(p);
  L(g, x1, y, x2, y, 'stroke:var(--muted);stroke-width:1.2');
  for (const x of [x1, x2]) L(g, x, y - 6, x, y + 6, 'stroke:var(--muted);stroke-width:1.2');
  if (o.ext) for (const x of [x1, x2]) L(g, x, y + (o.ext > 0 ? 6 : -6), x, y + o.ext, 'stroke:var(--muted);stroke-width:.8;stroke-dasharray:3 3');
  T(g, (x1 + x2) / 2 + (o.dx || 0), y + (o.dy ?? -8), text, o.cls || 'rf-tn', { 'text-anchor': 'middle' });
  return g;
}
function dimV(p, x, y1, y2, text, o = {}) {
  const g = G(p);
  L(g, x, y1, x, y2, 'stroke:var(--muted);stroke-width:1.2');
  for (const y of [y1, y2]) L(g, x - 6, y, x + 6, y, 'stroke:var(--muted);stroke-width:1.2');
  const tx = x + (o.dx ?? -10), ty = (y1 + y2) / 2;
  T(g, tx, ty, text, o.cls || 'rf-tn', { 'text-anchor': o.anchor || 'end', 'dominant-baseline': 'middle', ...(o.rot ? { transform: `rotate(-90 ${tx} ${ty})`, 'text-anchor': 'middle' } : {}) });
  return g;
}
/** felirat vezetővonallal: (x,y) a mutatott pont, (tx,ty) a szöveg helye */
function lead(p, x, y, tx, ty, text, o = {}) {
  const g = G(p);
  L(g, x, y, tx + (o.anchor === 'end' ? 4 : -4), ty - 5, 'stroke:var(--ink2);stroke-width:1');
  C(g, x, y, 2.4, 'f-ink');
  T(g, tx, ty, text, o.cls || 'rf-t', { 'text-anchor': o.anchor || 'start' });
  return g;
}
/** számozott jelölő */
function badge(p, x, y, n, r = 13) {
  const g = G(p);
  C(g, x, y, r, 'f-grp', { style: 'stroke:var(--surface);stroke-width:2.5' });
  T(g, x, y + r * 0.38, String(n), 'rf-badge', { 'text-anchor': 'middle', style: `font-size:${r * 1.1}px` });
  return g;
}
const soilBox = (p, x, y, w, hh, cls = 'f-soilA', pat = 'pat-sand', op = 0.7) => { R(p, x, y, w, hh, cls); R(p, x, y, w, hh, '', { fill: `url(#${pat})`, opacity: op }); };
const conc = (p, x, y, w, hh, o = {}) => { const g = G(p); R(g, x, y, w, hh, 'f-conc', { style: 'stroke:var(--concrete2);stroke-width:1', ...o }); R(g, x, y, w, hh, '', { fill: 'url(#pat-conc)' }); return g; };
const slurry = (p, x, y, w, hh) => { R(p, x, y, w, hh, 'f-slurry', { opacity: 0.92 }); R(p, x, y, w, hh, '', { fill: 'url(#pat-slurry)' }); };
/** vasalási armatúra (rácsos) */
function cage(p, x, y, w, hh, dx = 7, dy = 9) {
  const g = G(p, { style: 'stroke:var(--rebar);fill:none' });
  R(g, x, y, w, hh, '', { style: 'stroke-width:1.6' });
  for (let xx = x + dx; xx < x + w - 1; xx += dx) L(g, xx, y, xx, y + hh, 'stroke-width:.8');
  for (let yy = y + dy; yy < y + hh - 1; yy += dy) L(g, x, yy, x + w, yy, 'stroke-width:.8');
  return g;
}
/** kontraktorcső tölcsérrel */
function tremie(p, x, ytop, ybot, fw = 9) {
  const g = G(p);
  P(g, `M${x - fw} ${ytop} L${x + fw} ${ytop} L${x + 2} ${ytop + fw * 1.1} L${x - 2} ${ytop + fw * 1.1} Z`, 'f-steel2', { style: 'stroke:var(--ink);stroke-width:.8' });
  R(g, x - 2, ytop + fw * 1.1, 4, ybot - ytop - fw * 1.1, 'f-steel', { style: 'stroke:var(--ink);stroke-width:.6' });
  return g;
}
/** lánctalpas daru (alapgép) – x0: a talp bal széle, y: terepszint, tip: a gém csúcsa */
function crane(p, x0, y, tip, s = 1) {
  const g = G(p);
  R(g, x0, y - 9 * s, 80 * s, 9 * s, 'f-steel2', { rx: 4 * s });
  for (let i = 0; i < 6; i++) C(g, x0 + 7 * s + i * 13.2 * s, y - 4.5 * s, 2.6 * s, 'f-surface', { opacity: 0.55 });
  R(g, x0 + 8 * s, y - 31 * s, 58 * s, 22 * s, 'f-acc', { rx: 3 * s });
  R(g, x0 + 48 * s, y - 42 * s, 18 * s, 12 * s, 'f-steel', { rx: 2 * s });
  R(g, x0 + 51 * s, y - 39.5 * s, 12 * s, 7 * s, 'f-sky', { opacity: 0.9 });
  L(g, x0 + 22 * s, y - 28 * s, tip[0], tip[1], `stroke:var(--steelm2);stroke-width:${4.5 * s};stroke-linecap:round`);
  L(g, x0 + 22 * s, y - 28 * s, tip[0], tip[1], `stroke:var(--surface);stroke-width:${1.1 * s};stroke-dasharray:3 5;opacity:.6`);
  return g;
}
/** réskanál – cx: közép, yb: alsó él, w: szélesség (a harapás hossza), open: 0…1 */
function grab(p, cx, yb, w, open = 0.4) {
  const g = G(p);
  const hh = Math.max(14, w * 0.6), jaw = Math.max(10, w * 0.4);
  R(g, cx - w / 2 + 3, yb - hh - jaw, w - 6, hh, 'f-warn', { style: 'stroke:var(--ink);stroke-width:1', rx: 2 });
  const o = open * w * 0.22;
  P(g, `M${cx - w / 2 + 3} ${yb - jaw} L${cx - 2} ${yb - jaw} L${cx - 3 - o} ${yb} L${cx - w / 2 - o} ${yb - 3} Z`, 'f-steel2', { style: 'stroke:var(--ink);stroke-width:.8' });
  P(g, `M${cx + w / 2 - 3} ${yb - jaw} L${cx + 2} ${yb - jaw} L${cx + 3 + o} ${yb} L${cx + w / 2 + o} ${yb - 3} Z`, 'f-steel2', { style: 'stroke:var(--ink);stroke-width:.8' });
  return { g, top: yb - hh - jaw };
}
/** kotró (a résvezető árkához) */
function excavator(p, x0, y, bucket) {
  const g = G(p);
  R(g, x0, y - 9, 62, 9, 'f-steel2', { rx: 4 });
  R(g, x0 + 6, y - 27, 44, 18, 'f-acc', { rx: 3 });
  R(g, x0 + 32, y - 38, 16, 12, 'f-steel', { rx: 2 });
  R(g, x0 + 35, y - 35.5, 10, 6, 'f-sky', { opacity: 0.9 });
  const sh = [x0 + 10, y - 24], el = [x0 - 22, y - 52];
  P(g, pathD([sh, el, bucket]), '', { style: 'fill:none;stroke:var(--warn);stroke-width:5;stroke-linecap:round;stroke-linejoin:round' });
  P(g, `M${bucket[0] - 7} ${bucket[1] - 6} q 2 12 12 9 l 2 -10 z`, 'f-steel2', { style: 'stroke:var(--ink);stroke-width:.8' });
  return g;
}

/* ================================================================== 1. A szakaszos réselés hat lépése */
const STEPS = [
  ['Résvezető gerenda', 'A rés két oldalán vasbeton gerendapár készül: ez jelöli ki és vezeti a rést.'],
  ['Primer harapások', 'A primer tábla két szélét kiharapják; a kiemelt talaj helyét azonnal zagy tölti ki.'],
  ['A tábla közepe', 'A középső harapás után a primer tábla teljes hosszában nyitva áll – zagy alatt.'],
  ['Vasalás, betonozás', 'Beemelik a vasalási armatúrát (hossztól függően 1–3 db), majd két kontraktorcsővel alulról betonoznak.'],
  ['Közbenső tábla', 'Két kész primer tábla között kiharapják a közbenső (szekunder) táblát.'],
  ['Vasalás, betonozás', 'A közbenső tábla vasalása és betonozása után a táblák összefüggő falat alkotnak.'],
];
const PX = { P1: [26, 92], S1: [92, 120], P2: [120, 186], S2: [186, 214], P3: [214, 280] };
const TY = 74, BOT = 188;
function stepFig(parent, n) {
  const s = mk(parent, 300, 200, `${n}. lépés: ${STEPS[n - 1][0]}`, 'rf-stepfig');
  R(s, 0, 0, 300, TY, 'f-sky');
  soilBox(s, 0, TY, 300, 200 - TY);
  const gw = (x1, x2) => { R(s, x1, TY - 1, x2 - x1, 8, 'f-conc', { style: 'stroke:var(--concrete2);stroke-width:.8' }); };
  const lab = (k, txt) => { const [a, b] = PX[k]; T(s, (a + b) / 2, BOT - 6, txt, 'rf-tn rf-onfill', { 'text-anchor': 'middle' }); };
  const panelConc = (k) => { const [a, b] = PX[k]; conc(s, a, TY + 4, b - a, BOT - TY - 4); };
  const panelSl = (a, b, top = TY + 3) => slurry(s, a, top, b - a, BOT - top);
  if (n === 1) {
    R(s, 150, TY, 56, 8, 'f-soilB', { opacity: 0.9 });
    gw(18, 150);
    excavator(s, 222, TY, [178, TY + 5]);
    T(s, 84, TY - 10, 'résvezető gerenda', 'rf-ts', { 'text-anchor': 'middle' });
    ar(s, 84, TY - 6, 84, TY + 1, 'var(--ink2)', 1.2, 5);
  } else {
    if (n === 2) { panelSl(26, 54); panelSl(64, 92); }
    if (n === 3) panelSl(26, 92);
    if (n === 4) {
      panelSl(26, 92); conc(s, 26, 128, 66, BOT - 128);
      cage(s, 30, TY + 6, 58, BOT - TY - 9, 7.25, 9);
      tremie(s, 43, TY - 16, BOT - 6); tremie(s, 75, TY - 16, BOT - 6);
      L(s, 59, 10, 59, TY + 6, 'stroke:var(--ink);stroke-width:1');
    }
    if (n >= 5) { panelConc('P1'); panelConc('P2'); }
    if (n === 5) panelSl(92, 120);
    if (n === 6) {
      panelSl(92, 120); conc(s, 92, 134, 28, BOT - 134);
      cage(s, 95, TY + 6, 22, BOT - TY - 9, 5.5, 9);
      tremie(s, 106, TY - 16, BOT - 6, 7);
      L(s, 106, 10, 106, TY - 16, 'stroke:var(--ink);stroke-width:1');
    }
    gw(10, 292);
    if (n === 2) { const gr = grab(s, 78, 150, 28, 0.6); L(s, 78, 10, 78, gr.top, 'stroke:var(--ink);stroke-width:1'); crane(s, 150, TY, [78, 10]); }
    if (n === 3) { const gr = grab(s, 59, 160, 28, 0.6); L(s, 59, 10, 59, gr.top, 'stroke:var(--ink);stroke-width:1'); crane(s, 150, TY, [59, 10]); }
    if (n === 4) crane(s, 160, TY, [59, 10]);
    if (n === 5) { const gr = grab(s, 106, 156, 28, 0.6); L(s, 106, 10, 106, gr.top, 'stroke:var(--ink);stroke-width:1'); crane(s, 196, TY, [106, 10]); }
    if (n === 6) crane(s, 196, TY, [106, 10]);
    if (n >= 5) { lab('P1', 'P'); lab('P2', 'P'); lab('S1', 'S'); }
    if (n <= 4) lab('P1', 'P');
  }
  return s;
}
function renderSteps(el) {
  el.classList.add('rf-steps');
  STEPS.forEach(([t, d], i) => {
    const card = h('figure', { class: 'rf-step' });
    const box = h('div', { class: 'rf-stepviz' });
    stepFig(box, i + 1);
    card.append(box, h('figcaption', {}, h('span', { class: 'rf-stepn' }, String(i + 1)), h('b', {}, t), h('span', { class: 'rf-stepd' }, d)));
    el.append(card);
  });
}

/* ================================================================== 2. Résvezető gerenda – két kialakítás */
function renderGW(el, kind) {
  const W = 340, H = 260;
  const s = mk(el, W, H, kind === 'L' ? 'L alakú résvezető gerenda metszete' : 'Egyenes résvezető gerenda metszete');
  const TY2 = 62, hb = 96, t = 20, gap = 62, xl = 128, xr = xl + t + gap; // xl: bal fal bal síkja
  // talaj
  soilBox(s, 0, TY2, W, H - TY2, 'f-soilA', 'pat-soil', 0.8);
  // rés (zaggyal) a gerendák között és alatta
  slurry(s, xl + t, TY2 + 8, gap, H - TY2 - 8);
  P(s, `M${xl + t} ${TY2 + 8} h${gap}`, '', { style: 'stroke:var(--surface);stroke-width:1.5' });
  T(s, xl + t + gap / 2, 214, 'zagy', 'rf-ts rf-onfill', { 'text-anchor': 'middle' });
  // szakadásvonal alul
  P(s, `M${xl + t - 6} ${H - 18} l 10 -6 l 10 6 l 10 -6 l 10 6 l 10 -6 l 10 6 l 10 -6`, '', { style: 'fill:none;stroke:var(--surface);stroke-width:5' });
  P(s, `M${xl + t - 6} ${H - 18} l 10 -6 l 10 6 l 10 -6 l 10 6 l 10 -6 l 10 6 l 10 -6`, '', { style: 'fill:none;stroke:var(--muted);stroke-width:1.2' });
  // gerendák
  const beam = (x, dir) => {
    if (kind === 'L') {
      const foot = 92, ft = 20; // talp hossza (~1,0–1,5 m) és vastagsága
      const x0 = dir < 0 ? x + t - foot : x;
      P(s, dir < 0
        ? `M${x} ${TY2} h${t} v${hb} h${-foot} v${-ft} h${foot - t} Z`
        : `M${x} ${TY2} h${t} v${hb - ft} h${foot - t} v${ft} h${-foot} Z`, 'f-conc', { style: 'stroke:var(--ink);stroke-width:1.4' });
      P(s, dir < 0
        ? `M${x} ${TY2} h${t} v${hb} h${-foot} v${-ft} h${foot - t} Z`
        : `M${x} ${TY2} h${t} v${hb - ft} h${foot - t} v${ft} h${-foot} Z`, '', { fill: 'url(#pat-conc)' });
      return x0;
    }
    R(s, x, TY2, t, hb, 'f-conc', { style: 'stroke:var(--ink);stroke-width:1.4' });
    R(s, x, TY2, t, hb, '', { fill: 'url(#pat-conc)' });
    return x;
  };
  const fl = beam(xl, -1); beam(xr, 1);
  // terepszint
  L(s, 0, TY2, xl, TY2, 'stroke:var(--ink);stroke-width:1.6');
  L(s, xr + t, TY2, W, TY2, 'stroke:var(--ink);stroke-width:1.6');
  // dúcok a két gerenda között: felül és alul
  R(s, xl + t, TY2 + 10, gap, 11, 'f-timber', { style: 'stroke:var(--timber2);stroke-width:1' });
  R(s, xl + t, TY2 + hb - 21, gap, 11, 'f-timber', { style: 'stroke:var(--timber2);stroke-width:1' });
  // zagyszint
  P(s, `M${xl + t + gap - 18} ${TY2 + 26} l 6 -9 h -12 z`, '', { style: 'fill:var(--ink2)' });
  // méretek
  dimH(s, xl, xl + t, 30, '20–25 cm', { ext: 26 });
  dimV(s, 22, TY2, TY2 + hb, '1,0–1,5 m', { dx: 14, anchor: 'start', rot: true });
  L(s, 22, TY2, xl, TY2, 'stroke:var(--muted);stroke-width:.8;stroke-dasharray:3 3');
  L(s, 22, TY2 + hb, fl, TY2 + hb, 'stroke:var(--muted);stroke-width:.8;stroke-dasharray:3 3');
  if (kind === 'L') dimH(s, fl, xl + t, TY2 + hb + 20, '1,0–1,5 m', { dy: 18, ext: -18 });
  lead(s, xl + t + gap / 2, TY2 + 15, 262, 38, 'dúc', { cls: 'rf-ts' });
  L(s, xl + t + gap * 0.72, TY2 + hb - 16, 258, 36, 'stroke:var(--ink2);stroke-width:1'); C(s, xl + t + gap * 0.72, TY2 + hb - 16, 2.4, 'f-ink');
  T(s, kind === 'L' ? 316 : 300, 128, 'talaj', 'rf-ts rf-onfill', { 'text-anchor': 'end' });
}

/* ================================================================== 3. Réskanál és marótárcsák */
function renderGrab(el) {
  const s = mk(el, 400, 280, 'Résmarkoló: a nyitott réskanál a zagyos résben');
  rfGrabFig(s, { bite: '≈ 2,8–2,9 m – egy harapás', slurry: 'zagy', soil: 'talaj' });
}
function renderCutter(el) {
  const s = mk(el, 400, 280, 'Hydrofraise: két ellentétesen forgó marótárcsa, középen a szívócsonk');
  rfCutterFig(s, { pipe: 'szívócső', chips: 'a törmelék a szívócsonkba jut' });
}

/* ================================================================== 4. A zagy útja (hydrofraise, zagykezelő telep) */
function renderZagykor(el) {
  const s = mk(el, 1060, 470, 'A zagy útja hydrofraise-zel végzett réselésnél: marótárcsa, bontószivattyú, homoktalanító, tartály, szivattyúk, keverő, bentonitsiló', 'rf-zagy');
  const B = rfSlurryFig(s, { dirty: 'talajjal terhelt zagy', clean: 'tisztított, ill. friss zagy', water: 'víz' });
  for (const [n, x, y] of B) badge(s, x, y, n, 15);
}

/* ================================================================== 5. Nyomások a rés falán (σp, σv, σx) */
function renderPress(el) {
  const W = 760, H = 580;
  const s = mk(el, W, H, 'A zagynyomás és a víz- és talajnyomás a rés falán a mélység mentén', 'rf-press');
  // számpélda (szemléltető): homok φ = 32°, γ = 18 / γ′ = 10 kN/m³, h = 2,0 m, t = 0,5 m, ρ = 1,08 g/cm³, L = 5,6 m, D = 20 m
  const D = 20, t = 0.5, hw = 2, gb = 10.8, gw = 10, phi = 32 * Math.PI / 180, Lr = 5.6;
  const Ka = Math.tan(Math.PI / 4 - phi / 2) ** 2, s2 = Math.sin(2 * phi);
  const y0 = 64, ky = (500 - y0) / D, X0 = 300, kx = 1.1;
  const Y = (z) => y0 + z * ky;
  // talajtömbök
  soilBox(s, 46, y0, X0 - 34 - 46, Y(D) - y0, 'f-soilA', 'pat-sand', 0.35);
  soilBox(s, X0, y0, W - 10 - X0, Y(D) - y0, 'f-soilA', 'pat-sand', 0.35);
  R(s, X0 - 34, y0, 34, Y(D) - y0, 'f-slurry', { opacity: 0.35 });
  // résvezető
  R(s, X0 - 50, y0, 16, 1.2 * ky, 'f-conc', { style: 'stroke:var(--ink);stroke-width:1' });
  R(s, X0, y0, 16, 1.2 * ky, 'f-conc', { style: 'stroke:var(--ink);stroke-width:1' });
  // nyomások
  const sp = (z) => Math.max(0, (z - t) * gb);
  const sv = (z) => Math.max(0, (z - hw) * gw);
  const pts = []; let sx = 0, sxr = 0, sigv = 0; const dz = 0.05;
  for (let z = 0; z <= D + 1e-9; z += dz) {
    pts.push([z, sx, sxr]);
    const g = z < hw ? 18 : 10;
    sx += (Ka * g - sx * s2 / Lr) * dz; sigv += g * dz; sxr = Ka * sigv;
  }
  // σp (balra, sraffozva)
  P(s, pathD([[X0, Y(t)], [X0, Y(D)], [X0 - sp(D) * kx, Y(D)]], true), '', { style: 'fill:color-mix(in srgb, var(--bento) 30%, transparent);stroke:var(--ink);stroke-width:1.4' });
  for (let z = t + 0.8; z < D; z += 0.8) L(s, X0 - sp(z) * kx, Y(z), X0, Y(z), 'stroke:var(--ink2);stroke-width:.7');
  // σv (jobbra, kék)
  P(s, pathD([[X0, Y(hw)], [X0, Y(D)], [X0 + sv(D) * kx, Y(D)]], true), 'f-water', { style: 'stroke:var(--water);stroke-width:1.4' });
  // σx külön tengelyen: boltozódással (folytonos, a mélységgel határértékhez tart) és Rankine szerint (szaggatott)
  const X1 = X0 + sv(D) * kx + 56, last = pts[pts.length - 1];
  P(s, pathD([...pts.map(([z, a]) => [X1 + a * kx, Y(z)]), [X1, Y(D)], [X1, Y(0)]], true), '', { style: 'fill:color-mix(in srgb, var(--rebar) 34%, transparent);stroke:none' });
  L(s, X1, y0, X1, Y(D), 'stroke:var(--ink2);stroke-width:1.2');
  P(s, pathD(pts.map(([z, , b]) => [X1 + b * kx, Y(z)])), '', { style: 'fill:none;stroke:var(--bad);stroke-width:1.8;stroke-dasharray:7 5' });
  P(s, pathD(pts.map(([z, a]) => [X1 + a * kx, Y(z)])), '', { style: 'fill:none;stroke:var(--ink);stroke-width:2.4' });
  T(s, X1 - 28, Y(16.2) - 8, '+', 'rf-tbig', { 'text-anchor': 'middle' });
  // tengely, szintek
  ar(s, 30, y0 - 20, 30, y0 + 70, 'var(--ink)', 1.6, 8); T(s, 18, y0 + 66, 'z', 'rf-t', { 'text-anchor': 'middle', style: 'font-style:italic' });
  L(s, 46, y0, X0 - 50, y0, 'stroke:var(--ink);stroke-width:1.6'); L(s, X0 + 16, y0, W - 10, y0, 'stroke:var(--ink);stroke-width:1.6');
  L(s, X0 - 34, Y(t), X0, Y(t), 'stroke:var(--ink2);stroke-width:1.2');
  P(s, `M${X0 - 17} ${Y(t) - 1} l 6 -9 h -12 z`, '', { style: 'fill:var(--ink2)' });
  L(s, 46, Y(hw), X0 - 34, Y(hw), 'stroke:var(--water);stroke-width:1.4;stroke-dasharray:6 4'); L(s, X0, Y(hw), W - 10, Y(hw), 'stroke:var(--water);stroke-width:1.4;stroke-dasharray:6 4');
  P(s, `M${80} ${Y(hw) - 1} l 6 -9 h -12 z`, '', { style: 'fill:var(--water)' });
  T(s, 92, Y(hw) - 4, 'talajvízszint', 'rf-ts t-water rf-onfill');
  T(s, X0 - 17, y0 - 12, 'zagyszint', 'rf-ts', { 'text-anchor': 'middle' });
  // feliratok
  TH(s, X0 - 110, Y(15), sub('σ', 'p'), 'rf-tbig', { 'text-anchor': 'middle' });
  T(s, X0 - 110, Y(15) + 34, 'zagynyomás', 'rf-ts', { 'text-anchor': 'middle' });
  TH(s, X0 + 64, Y(16.2), sub('σ', 'v'), 'rf-tbig', { 'text-anchor': 'middle' });
  T(s, X0 + 64, Y(16.2) + 34, 'víznyomás', 'rf-ts', { 'text-anchor': 'middle' });
  const [zA, aA] = pts[Math.round(12 / dz)];
  lead(s, X1 + aA * kx, Y(zA), X1 + 96, Y(13.4), 'boltozódással', { cls: 'rf-ts rf-onfill' });
  const [zB, , bB] = pts[Math.round(8.5 / dz)];
  lead(s, X1 + bB * kx, Y(zB), X1 + 96, Y(6.4), 'Rankine-féle', { cls: 'rf-ts t-bad rf-onfill' });
  TH(s, X1 + 150, Y(16.2), sub('σ', 'x'), 'rf-tbig', { 'text-anchor': 'middle' });
  T(s, X1 + 150, Y(16.2) + 34, 'talajnyomás', 'rf-ts rf-onfill', { 'text-anchor': 'middle' });
  // összevetés a talpon
  const yb = Y(D) + 30;
  T(s, X0 - sp(D) * kx, yb, `${Math.round(sp(D))} kPa`, 'rf-tn', { 'text-anchor': 'middle' });
  T(s, X0 + sv(D) * kx, yb, `${Math.round(sv(D))} kPa`, 'rf-tn', { 'text-anchor': 'middle' });
  T(s, X1 + last[1] * kx, yb, `${Math.round(last[1])} kPa`, 'rf-tn', { 'text-anchor': 'middle' });
  T(s, X1 + last[2] * kx + 8, yb + 20, `${Math.round(last[2])} kPa`, 'rf-tn t-bad', { 'text-anchor': 'middle' });
  T(s, 46, yb + 20, 'z = 20 m', 'rf-tn');
}

/* ================================================================== 6. Betonozás: réstábla */
function renderBeton(el) {
  const W = 1000, H = 580;
  const s = mk(el, W, H, 'Réstábla betonozása: munkaszint, betonozási és visszavésési szint, betonszint, armatúra, betonozó tölcsér és csövek', 'rf-beton');
  s.setAttribute('viewBox', `120 0 ${W - 120} ${H}`);
  const TY6 = 150, BOT6 = 540, Bz = 430; // terep, talp, pillanatnyi betonszint
  const LV = [[TY6, 'munkaszint'], [TY6 + 22, 'betonozási szint'], [TY6 + 46, 'visszavésési szint'], [Bz, 'betonszint']];
  // talaj
  soilBox(s, 0, TY6, W, BOT6 + 26 - TY6, 'f-soilA', 'pat-soil', 0.55);
  dimV(s, 152, TY6, BOT6, 'résmélység', { rot: true, dx: -12 });
  // ---------- réstábla (hosszmetszet + felülnézet)
  const x0 = 330, x1 = 720;
  slurry(s, x0, TY6, x1 - x0, BOT6 - TY6);
  conc(s, x0, Bz, x1 - x0, BOT6 - Bz);
  conc(s, x0 - 26, TY6 + 4, 26, BOT6 - TY6 - 4); conc(s, x1, TY6 + 4, 26, BOT6 - TY6 - 4);
  L(s, x0, TY6, x0, BOT6, 'stroke:var(--ink);stroke-width:1.4'); L(s, x1, TY6, x1, BOT6, 'stroke:var(--ink);stroke-width:1.4');
  cage(s, x0 + 14, TY6 + 12, 168, BOT6 - TY6 - 22, 12, 14);
  cage(s, x0 + 208, TY6 + 12, 168, BOT6 - TY6 - 22, 12, 14);
  const tx = [x0 + 98, x0 + 292];
  for (const x of tx) tremie(s, x, TY6 - 50, BOT6 - 12, 16);
  // felülnézet
  const py = 52;
  R(s, x0 - 60, py, x1 - x0 + 120, 40, '', { style: 'fill:var(--surface2);stroke:var(--ink);stroke-width:1;stroke-dasharray:6 4' });
  R(s, x0, py, x1 - x0, 40, 'f-conc', { opacity: 0.55, style: 'stroke:var(--ink);stroke-width:1.6' });
  R(s, x0 + 14, py + 7, 168, 26, '', { style: 'fill:none;stroke:var(--rebar);stroke-width:1.6', rx: 6 });
  R(s, x0 + 208, py + 7, 168, 26, '', { style: 'fill:none;stroke:var(--rebar);stroke-width:1.6', rx: 6 });
  for (const x of tx) { C(s, x, py + 20, 11, '', { style: 'fill:var(--surface);stroke:var(--ink);stroke-width:1.4' }); C(s, x, py + 20, 3.5, 'f-ink'); }
  dimH(s, x0, x1, 24, 'panel hossza', { ext: 28 });
  T(s, tx[0] + 22, TY6 - 34, 'betonozó tölcsér', 'rf-ts');
  T(s, tx[1] + 10, 372, 'betonozó cső', 'rf-ts rf-onfill');
  T(s, tx[1] + 10, 389, '(kontraktorcső)', 'rf-ts rf-onfill');
  T(s, x0 + 196, Bz + 62, 'friss beton', 'rf-ts rf-onfill', { 'text-anchor': 'middle' });
  lead(s, x0 + 380, 300, 760, 300, 'armatúra', { cls: 'rf-ts' });
  T(s, (x0 + x1) / 2, BOT6 + 22, 'réstábla – felülnézet és hosszmetszet', 'rf-tb', { 'text-anchor': 'middle' });
  T(s, x0 + 8, 260, 'zagy', 'rf-ts rf-onfill');
  // ---------- résfal keresztmetszet
  const cx0 = 860, cw = 44;
  slurry(s, cx0, TY6, cw, BOT6 - TY6);
  conc(s, cx0, Bz, cw, BOT6 - Bz);
  for (const x of [cx0 - 18, cx0 + cw]) { R(s, x, TY6 - 4, 18, 44, 'f-conc2', { style: 'stroke:var(--ink);stroke-width:1.2' }); R(s, x, TY6 - 4, 18, 44, '', { fill: 'url(#pat-conc)' }); }
  cage(s, cx0 + 8, TY6 + 12, cw - 16, BOT6 - TY6 - 22, 7, 14);
  dimH(s, cx0, cx0 + cw, 116, 'falvastagság', { ext: 30 });
  lead(s, cx0 + cw + 10, TY6 + 14, 940, 214, 'résvezető', { cls: 'rf-ts', anchor: 'middle' });
  T(s, cx0 + cw / 2, BOT6 + 22, 'résfal metszete', 'rf-tb', { 'text-anchor': 'middle' });
  // ---------- szintvonalak
  for (const [y, t] of LV) {
    L(s, 160, y, 326, y, 'stroke:var(--ink2);stroke-width:1;stroke-dasharray:12 4 2 4');
    L(s, 748, y, 842, y, 'stroke:var(--ink2);stroke-width:1;stroke-dasharray:12 4 2 4');
    P(s, `M${176} ${y - 1} l 6 -9 h -12 z`, '', { style: 'fill:var(--ink2)' });
    T(s, 190, y - 4, t, 'rf-ts');
  }
}
/* kiegészítő ábrák: szerkezeti elemek metszete, vasalási részlet */
function renderShapes(el) {
  const s = mk(el, 420, 170, 'Résfallal készíthető szerkezeti elemek metszete: téglalap, T és kereszt alakú');
  const cs = 'fill:var(--concrete);stroke:var(--ink);stroke-width:1.6';
  R(s, 40, 50, 100, 40, '', { style: cs, rx: 3 });
  P(s, 'M176 34 h 84 v 28 h -28 v 50 h -28 v -50 h -28 Z', '', { style: cs });
  P(s, 'M318 26 h 28 v 30 h 30 v 28 h -30 v 30 h -28 v -30 h -30 v -28 h 30 Z', '', { style: cs });
  const lb = [[90, 'réstábla'], [218, 'T alakú'], [332, 'kereszt']];
  for (const [x, t] of lb) T(s, x, 150, t, 'rf-t', { 'text-anchor': 'middle' });
}
function renderCover(el) {
  const s = mk(el, 420, 190, 'Vasalási részlet: szabad távolság az acélbetétek között és betontakarás');
  P(s, 'M20 30 H 350 V 150 H 60 Q 20 150 20 110 Z', '', { style: 'fill:var(--concrete);stroke:var(--ink);stroke-width:1.6' });
  P(s, 'M20 30 H 350 V 150 H 60 Q 20 150 20 110 Z', '', { fill: 'url(#pat-conc)' });
  P(s, 'M350 112 H 80 Q 56 112 56 88 V 30', '', { style: 'fill:none;stroke:var(--rebar);stroke-width:5;stroke-linecap:round' });
  for (const x of [110, 270]) C(s, x, 98, 12, 'f-rebar', { style: 'stroke:var(--ink);stroke-width:1.2' });
  dimH(s, 122, 258, 70, 'szabad távolság', { dy: -10, cls: 'rf-tn rf-tn15' });
  dimV(s, 376, 114.5, 150, '', {});
  L(s, 350, 114.5, 384, 114.5, 'stroke:var(--muted);stroke-width:.8;stroke-dasharray:3 3'); L(s, 350, 150, 384, 150, 'stroke:var(--muted);stroke-width:.8;stroke-dasharray:3 3');
  T(s, 370, 178, 'betontakarás', 'rf-t', { 'text-anchor': 'middle' });
  lead(s, 266, 106, 196, 140, 'acélbetétek', { cls: 'rf-t rf-onfill', anchor: 'end' });
}

/* ------------------------------------------------------------------ indítás */
const RENDER = {
  steps: renderSteps,
  'gw-L': (el) => renderGW(el, 'L'),
  'gw-I': (el) => renderGW(el, 'I'),
  grab: renderGrab,
  cutter: renderCutter,
  zagykor: renderZagykor,
  press: renderPress,
  beton: renderBeton,
  shapes: renderShapes,
  cover: renderCover,
};
function renderAll() {
  document.querySelectorAll('[data-rffig]').forEach((el) => {
    if (el.dataset.done) return;
    const fn = RENDER[el.dataset.rffig];
    if (!fn) { console.warn('Nincs ilyen résfal-ábra:', el.dataset.rffig); return; }
    try { fn(el); el.dataset.done = '1'; } catch (e) { console.error('Résfal-ábra hiba:', el.dataset.rffig, e); }
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderAll); else renderAll();
