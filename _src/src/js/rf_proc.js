// Résfal-ábrák (résfal anatómiája, réstábla-építő, réskanál, hydrofraise, zagykör) – a Mélyalapozások app proc.js-éből
// változatlanul átvett rajzolók, hogy a 4.8 Résfal fejezet a Mélyalapozások 7. fejezetével azonos legyen.
// A mintázatokat és színátmeneteket a közös proc.js defs() adja (annak bővített változata).
import { svg as el, EN } from './core.js';
import { defs } from './proc.js';

const v = (n) => `var(--pr-${n})`;
const F = (n, op) => `fill:${v(n)}` + (op != null ? `;fill-opacity:${op}` : '');
const SK = (n, w = 1, extra = '') => `fill:none;stroke:${v(n)};stroke-width:${w}` + (extra ? ';' + extra : '');
const g_ = (p, a = {}) => el('g', a, p);
const R = (p, x, y, w, hh, st, a = {}) => el('rect', { x, y, width: Math.max(0, w), height: Math.max(0, hh), style: st, ...a }, p);
const P = (p, d, st, a = {}) => el('path', { d, style: st, ...a }, p);
const C = (p, cx, cy, r, st, a = {}) => el('circle', { cx, cy, r, style: st, ...a }, p);
const E = (p, cx, cy, rx, ry, st, a = {}) => el('ellipse', { cx, cy, rx, ry, style: st, ...a }, p);
const Ln = (p, x1, y1, x2, y2, st, a = {}) => el('line', { x1, y1, x2, y2, style: st, ...a }, p);
const CUR = { W: 9999 };
const hash = (k) => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const SOIL = {
  sand: ['sand', 'pr-p-sand'], sand2: ['sand2', 'pr-p-sand'], clay: ['clay', 'pr-p-clay'], clay2: ['clay2', 'pr-p-clay'], silt: ['silt', 'pr-p-silt'],
  gravel: ['gravel', 'pr-p-gravel'], fill: ['fill', 'pr-p-fill'], peat: ['peat', 'pr-p-peat'], rock: ['rock', 'pr-p-rock'], hard: ['hard', 'pr-p-clay'],
};
const waveY = (y0, x, i) => y0 + 2.6 * Math.sin(x / 47 + i * 1.7) + 1.6 * Math.sin(x / 17 + i * 0.9);
function backdrop(g, M, ox, w) {
  const b = g_(g, { transform: `translate(${-ox} 0)` });
  const x0 = ox - 2, x1 = ox + w + 2, GY = M.GY;
  R(b, x0, 0, x1 - x0, GY + 1, 'fill:url(#pr-sky)');
  // felhők
  for (let k = Math.floor(x0 / 230) - 1; k <= Math.ceil(x1 / 230); k++) {
    const cx = k * 230 + 60 + hash(k) * 90, cy = 26 + hash(k + 9) * 34, s = 0.7 + hash(k + 3) * 0.6;
    if (hash(k + 5) < 0.3) continue;
    const c = g_(b, { style: F('cloud', 0.85) });
    E(c, cx, cy, 22 * s, 7 * s, ''); E(c, cx - 12 * s, cy + 2 * s, 12 * s, 5.5 * s, ''); E(c, cx + 10 * s, cy - 4 * s, 12 * s, 8 * s, '');
  }
  // távoli dombok
  let d = `M${x0} ${GY}`;
  for (let x = x0; x <= x1; x += 6) d += ` L${x} ${(GY - 16 - 9 * Math.sin(x / 83) - 5 * Math.sin(x / 31 + 1)).toFixed(1)}`;
  P(b, d + ` L${x1} ${GY}Z`, F('hill'));
  // távoli épületek (városszél)
  for (let k = Math.floor(x0 / 38) - 1; k <= Math.ceil(x1 / 38); k++) {
    if (hash(k * 3.1) < 0.55) continue;
    const bx = k * 38 + hash(k) * 10, bw = 18 + hash(k + 1) * 16, bh = 16 + hash(k + 2) * 40;
    R(b, bx, GY - bh, bw, bh, F('city'));
    for (let wy = GY - bh + 5; wy < GY - 8; wy += 7) for (let wx = bx + 3.5; wx < bx + bw - 4; wx += 6) R(b, wx, wy, 2.4, 3, F('cityw'));
  }
  // fák
  for (let k = Math.floor(x0 / 57) - 1; k <= Math.ceil(x1 / 57); k++) {
    if (hash(k * 7.7) < 0.45) continue;
    const tx = k * 57 + hash(k + 4) * 30, th = 10 + hash(k + 6) * 9;
    R(b, tx - 0.8, GY - 5, 1.6, 5, F('trunk'));
    E(b, tx, GY - 5 - th * 0.55, th * 0.42, th * 0.6, F('tree'));
  }
  // talajrétegek
  const L = M.layers;
  L.forEach((l, i) => {
    const top = i === 0 ? GY : l.y, bot = i + 1 < L.length ? L[i + 1].y : M.H + 4, nxt = i + 1 < L.length;
    let pd = '';
    if (i === 0) pd = `M${x0} ${GY}H${x1}`;
    else { pd = `M${x0} ${waveY(top, x0, i).toFixed(1)}`; for (let x = x0 + 5; x <= x1 + 5; x += 5) pd += ` L${x} ${waveY(top, x, i).toFixed(1)}`; }
    let pb = '';
    if (nxt) { for (let x = x1 + 5; x >= x0 - 5; x -= 5) pb += ` L${x} ${waveY(bot, x, i + 1).toFixed(1)}`; } else pb = ` L${x1} ${M.H + 4} L${x0} ${M.H + 4}`;
    const [col, pat] = SOIL[l.k];
    P(b, pd + pb + 'Z', F(col));
    P(b, pd + pb + 'Z', `fill:url(#${pat})`);
    if (i > 0) P(b, pd, SK('layer', 1, 'stroke-dasharray:6 4'));
  });
  R(b, x0, GY, x1 - x0, M.H - GY + 4, 'fill:url(#pr-deep)');
  // talajvíz
  if (M.gw) {
    R(b, x0, M.gw, x1 - x0, M.H - M.gw + 4, 'fill:url(#pr-wet)');
    Ln(b, x0, M.gw, x1, M.gw, SK('water', 1.3, 'stroke-dasharray:7 5'));
  }
  // humusz, fű
  R(b, x0, GY - 1.2, x1 - x0, 4.5, F('top'));
  R(b, x0, GY - 4.5, x1 - x0, 4, 'fill:url(#pr-p-grass)');
  Ln(b, x0, GY, x1, GY, SK('ground', 1.4));
}
function tag(g, x, y, text, o = {}) {
  // felirat lekerekített hátlapon; o.to = [px, py]: vezetővonal a pontig
  const fs = o.fs ?? 10.5, wch = fs * 0.56, tw = text.length * wch + 10, th = fs + 7;
  const anchor = o.anchor ?? 'start';
  let bx = anchor === 'end' ? x - tw : anchor === 'middle' ? x - tw / 2 : x;
  bx = Math.max(3, Math.min(CUR.W - tw - 3, bx));
  const gg = g_(g, { class: 'pr-tag' });
  if (o.to) {
    const [px, py] = o.to, lx = px < bx ? bx : px > bx + tw ? bx + tw : bx + tw / 2;
    Ln(gg, lx, y, px, py, SK('labline', 1));
    C(gg, px, py, 2.1, F('labline'));
  }
  R(gg, bx, y - th / 2, tw, th, F('labbg') + `;stroke:${v('labedge')};stroke-width:.7`, { rx: th / 2 });
  el('text', { x: bx + tw / 2, y: y + fs * 0.36, 'text-anchor': 'middle', class: 'pr-tx', style: `font-size:${fs}px`, text }, gg);
  return gg;
}
function arrowP(g, d, o = {}) {
  // vastag nyíl íves útvonallal, világos glóriával
  const w = o.w ?? 3.2;
  P(g, d, SK('halo', w + 3.2, 'stroke-linecap:round;stroke-linejoin:round;opacity:.85'));
  P(g, d, SK(o.c ?? 'acc', w, 'stroke-linecap:round;stroke-linejoin:round'));
}
function head(g, x, y, ang, o = {}) {
  const s = o.s ?? 9, c = o.c ?? 'acc', a = (ang * Math.PI) / 180;
  const p = (dx, dy) => `${(x + dx * Math.cos(a) - dy * Math.sin(a)).toFixed(1)} ${(y + dx * Math.sin(a) + dy * Math.cos(a)).toFixed(1)}`;
  const d = `M${p(0, 0)} L${p(-s, -s * 0.62)} L${p(-s * 0.72, 0)} L${p(-s, s * 0.62)}Z`;
  P(g, d, F('halo') + `;stroke:${v('halo')};stroke-width:3;stroke-linejoin:round;opacity:.85`);
  P(g, d, F(c));
}
const arrowV = (g, x, y1, y2, o = {}) => { arrowP(g, `M${x} ${y1} L${x} ${y2 + (y2 > y1 ? -6 : 6)}`, o); head(g, x, y2, y2 > y1 ? 90 : -90, o); };
const arrowH = (g, x1, x2, y, o = {}) => { arrowP(g, `M${x1} ${y} L${x2 + (x2 > x1 ? -5 : 5)} ${y}`, o); head(g, x2, y, x2 > x1 ? 0 : 180, o); };
function worker(g, x, o = {}) {
  // láthatósági mellényes munkás, oldalnézetben; o.pose: 'stand' | 'guide' (karja előre, a teher felé) | 'signal'
  const GY = o.GY, s = o.s ?? 1, dir = o.dir ?? -1, pose = o.pose ?? 'stand';
  const w = g_(g, { transform: `translate(${x} ${GY}) scale(${dir * -s} ${s})` });
  // lábak
  P(w, 'M-2.2 -13 L-3.4 0 M2 -13 L3.6 0', SK('trous', 3.4, 'stroke-linecap:round'));
  P(w, 'M-5.6 0 h4.4 M2 0 h4.6', SK('boot', 2.2, 'stroke-linecap:round'));
  Ln(w, -3, -5.5, -2.6, -3.8, SK('refl', 3.6));
  Ln(w, 3.2, -5.5, 3.4, -3.8, SK('refl', 3.6));
  // törzs (mellény)
  P(w, 'M-4.6 -24.5 Q-5.2 -18 -4 -12.4 L4.4 -12.4 Q5.4 -18 4.6 -24.5 Q0 -26.6 -4.6 -24.5Z', F('vest'));
  Ln(w, -4.8, -17.5, 5, -17.5, SK('refl', 1.5));
  Ln(w, -4.6, -14.6, 4.8, -14.6, SK('refl', 1.5));
  // karok
  if (pose === 'guide') P(w, 'M-3.4 -23 L-9.5 -18.2 L-14.5 -20.6', SK('vest', 2.6, 'stroke-linecap:round;stroke-linejoin:round'));
  else if (pose === 'signal') P(w, 'M-3.4 -23.4 L-8.6 -29.5 L-10.4 -35.5', SK('vest', 2.6, 'stroke-linecap:round;stroke-linejoin:round'));
  else P(w, 'M-3.6 -23 L-5.6 -16 L-5 -11.8', SK('vest', 2.6, 'stroke-linecap:round;stroke-linejoin:round'));
  P(w, 'M3.4 -23 L5.6 -16.4 L5.2 -12', SK('vest', 2.6, 'stroke-linecap:round;stroke-linejoin:round'));
  if (pose === 'guide') C(w, -14.8, -20.8, 1.4, F('skin'));
  else if (pose === 'signal') C(w, -10.6, -36, 1.4, F('skin'));
  // fej, sisak
  C(w, 0, -29.2, 3.3, F('skin'));
  P(w, 'M-3.9 -29.6 Q-3.8 -34.4 0.2 -34.6 Q4 -34.4 4 -29.6Z', F('helmet') + `;stroke:${v('helmet2')};stroke-width:.6`);
  Ln(w, -5.2, -29.6, 4.1, -29.6, SK('helmet', 1.4, 'stroke-linecap:round'));
  return w;
}
function crane(g, M, x, hookY, o = {}) {
  const GY = M.GY, r = g_(g, { class: 'pr-crane' });
  const bx = x + (o.reach ?? 70);
  const tx0 = bx - 30, tl = 84;
  R(r, tx0, GY - 13, tl, 13, F('dark'), { rx: 6.5 });
  R(r, tx0 + 1.5, GY - 13, tl - 3, 2.4, 'fill:url(#pr-p-shoe)');
  R(r, tx0 + 3.5, GY - 10, tl - 7, 7, F('dark2'), { rx: 3.5 });
  for (let i = 0; i < 6; i++) C(r, tx0 + 9 + (i * (tl - 18)) / 5, GY - 6.3, 2.5, F('dark'));
  R(r, tx0 + 24, GY - 17, 34, 4.5, F('dark'));
  const hy = GY - 17;
  P(r, `M${tx0 + 2} ${hy} V${hy - 20} Q${tx0 + 2} ${hy - 25} ${tx0 + 7} ${hy - 25} H${tx0 + 78} V${hy}Z`, F('crane') + `;stroke:${v('crane3')};stroke-width:.8`);
  R(r, tx0 + 66, hy - 30, 18, 30, F('crane2'), { rx: 4 });
  for (let i = 0; i < 6; i++) Ln(r, tx0 + 38 + i * 4, hy - 19, tx0 + 38 + i * 4, hy - 8, SK('crane3', 1));
  P(r, `M${tx0 + 4} ${hy - 25} V${hy - 46} H${tx0 + 22} L${tx0 + 26} ${hy - 25}Z`, F('crane') + `;stroke:${v('crane3')};stroke-width:.8`);
  P(r, `M${tx0 + 6.5} ${hy - 29} V${hy - 43} H${tx0 + 20} L${tx0 + 23} ${hy - 29}Z`, 'fill:url(#pr-glass)' + `;stroke:${v('dark')};stroke-width:1`);
  C(r, tx0 + 13, hy - 36, 2.8, F('opr'));
  P(r, `M${tx0 + 8.5} ${hy - 29.4} Q${tx0 + 9.5} ${hy - 33.5} ${tx0 + 13} ${hy - 33.3} Q${tx0 + 16.5} ${hy - 33.5} ${tx0 + 17.5} ${hy - 29.4}Z`, F('opr'));
  // gém
  const fx = tx0 + 20, fy = hy - 14, tipX = x, tipY = o.tipY ?? 22;
  const len = Math.hypot(tipX - fx, tipY - fy), ux = (tipX - fx) / len, uy = (tipY - fy) / len, nx = -uy * 4.2, ny = ux * 4.2;
  Ln(r, fx + nx, fy + ny, tipX + nx * 0.4, tipY + ny * 0.4, SK('crane2', 1.8));
  Ln(r, fx - nx, fy - ny, tipX - nx * 0.4, tipY - ny * 0.4, SK('crane2', 1.8));
  let zd = `M${fx} ${fy}`;
  for (let t = 0, s = 1; t < len - 6; t += 8, s = -s) { const k = 1 - (t / len) * 0.6; zd += ` L${(fx + ux * (t + 8) + s * nx * k).toFixed(1)} ${(fy + uy * (t + 8) + s * ny * k).toFixed(1)}`; }
  P(r, zd, SK('crane3', 0.8));
  C(r, tipX, tipY, 3.2, F('dark'));
  // gémkötél a gép hátuljáról
  Ln(r, tx0 + 72, hy - 30, tipX + 2, tipY, SK('rope', 0.9));
  // horogkötél, horog
  Ln(r, tipX, tipY + 3, x, hookY - 7, SK('rope', 1));
  R(r, x - 4, hookY - 9, 8, 7, F('crane2'), { rx: 1.5 });
  P(r, `M${x} ${hookY - 2} v3 q0 3.4 -3 3.4`, SK('dark', 1.6));
  return { hook: [x, hookY + 3] };
}
function mixer(g, M, x, dir = 1) {
  const GY = M.GY, t = g_(g, { class: 'pr-truck', transform: dir === 1 ? '' : `translate(${2 * x + 112} 0) scale(-1 1)` });
  R(t, x + 2, GY - 23, 106, 6, F('dark'));
  // dob
  const dg = g_(t, { transform: `rotate(-13 ${x + 46} ${GY - 44})` });
  E(dg, x + 46, GY - 44, 41, 17.5, 'fill:url(#pr-drum)' + `;stroke:${v('drum3')};stroke-width:.8`);
  for (let i = -2; i <= 2; i++) P(dg, `M${x + 46 + i * 15 - 6} ${GY - 60} q8 16 0 32`, SK('acc2', 2.6, 'opacity:.85'));
  E(dg, x + 8, GY - 44, 4, 10, F('drum3'));
  // dobtartó, garat, csúszda
  P(t, `M${x + 74} ${GY - 23} L${x + 80} ${GY - 52} L${x + 86} ${GY - 23}`, SK('dark2', 2.2));
  P(t, `M${x + 8} ${GY - 23} L${x + 11} ${GY - 38}`, SK('dark2', 2.2));
  P(t, `M${x + 1} ${GY - 56} l6 -7 h8 l-4 9z`, F('steel2'));
  P(t, `M${x + 3} ${GY - 33} l-10 9`, SK('steel3', 3, 'stroke-linecap:round'));
  // fülke
  P(t, `M${x + 88} ${GY - 21} V${GY - 50} Q${x + 88} ${GY - 54} ${x + 92} ${GY - 54} H${x + 103} Q${x + 112} ${GY - 52} ${x + 113} ${GY - 40} V${GY - 21}Z`, F('truck') + `;stroke:${v('truck2')};stroke-width:.8`);
  P(t, `M${x + 92} ${GY - 38} V${GY - 50} H${x + 103} Q${x + 109.5} ${GY - 49} ${x + 110} ${GY - 38}Z`, 'fill:url(#pr-glass)' + `;stroke:${v('dark')};stroke-width:.9`);
  C(t, x + 99, GY - 43, 2.6, F('opr'));
  R(t, x + 108, GY - 27, 6, 3, F('lamp'), { rx: 1 });
  // kerekek
  [x + 18, x + 34, x + 96].forEach((cx) => { C(t, cx, GY - 8, 8, F('dark')); C(t, cx, GY - 8, 4.2, F('steel2')); C(t, cx, GY - 8, 1.6, F('dark2')); });
  P(t, `M${x + 8} ${GY - 17} q18 -9 36 0 M${x + 86} ${GY - 17} q10 -8 20 0`, SK('dark2', 2));
  return t;
}
function concrete(g, x, y, w, hh, fresh = true) {
  // hűvös szürke beton, sötét kontúrral – a talajtól egyértelműen elváljon
  R(g, x, y, w, hh, fresh ? 'fill:url(#pr-freshg)' : 'fill:url(#pr-concg)');
  R(g, x, y, w, hh, 'fill:url(#pr-p-conc)');
  if (hh > 2) R(g, x + 0.5, y + 0.5, Math.max(0, w - 1), hh - 1, SK('concedge', 1.1, 'opacity:.85'));
}
function spoil(g, M, x, w, hh, k = 'clay') {
  const [col, pat] = SOIL[k], GY = M.GY;
  const d = `M${x} ${GY + 0.5} C${x + w * 0.2} ${GY - hh * 0.9} ${x + w * 0.45} ${GY - hh * 1.05} ${x + w * 0.62} ${GY - hh * 0.8} C${x + w * 0.8} ${GY - hh * 0.55} ${x + w * 0.9} ${GY - hh * 0.2} ${x + w} ${GY + 0.5}Z`;
  P(g, d, F(col) + `;stroke:${v('layer')};stroke-width:.7`);
  P(g, d, `fill:url(#${pat})`);
}
function slurry(g, x, y, w, hh) { R(g, x, y, w, hh, 'fill:url(#pr-slurryg)'); R(g, x, y, w, hh, 'fill:url(#pr-p-slurry)'); Ln(g, x, y, x + w, y, SK('slurry2', 1.4)); }
function tremie(g, cx, top, bot, o = {}) {
  const t = g_(g, { class: 'pr-tremie' });
  R(t, cx - 3.4, top + 16, 6.8, bot - top - 16, 'fill:url(#pr-cyl)');
  for (let y = top + 42; y < bot - 6; y += 30) R(t, cx - 4.6, y, 9.2, 2.4, F('steel3'));
  P(t, `M${cx - 17} ${top} L${cx - 4} ${top + 17} L${cx + 4} ${top + 17} L${cx + 17} ${top}Z`, 'fill:url(#pr-cyl)' + `;stroke:${v('steel3')};stroke-width:.8`);
  if (o.full) P(t, `M${cx - 14} ${top + 3} L${cx - 4} ${top + 15} L${cx + 4} ${top + 15} L${cx + 14} ${top + 3} Q${cx} ${top - 4} ${cx - 14} ${top + 3}Z`, F('fresh1'));
  R(t, cx - 18, top - 2, 36, 3, F('steel3'), { rx: 1 });
  return t;
}
function grab(g, cx, bot, half, open = 0.3) {
  const hh = 50, y0 = bot - hh, b = g_(g, { class: 'pr-grab' });
  R(b, cx - half * 0.62, y0, half * 1.24, 30, F('mach') + `;stroke:${v('mach3')};stroke-width:.8`, { rx: 2 });
  R(b, cx - half * 0.62, y0, half * 1.24, 6, F('mach2'));
  R(b, cx - 2, y0 + 8, 4, 18, F('steel1'));
  const o = open * 10;
  P(b, `M${cx - half * 0.62} ${y0 + 28} L${cx - half - o} ${bot - 6} Q${cx - half * 0.5 - o * 0.5} ${bot + 2} ${cx - 1} ${bot - 1} L${cx - 3} ${y0 + 30}Z`, F('mach2') + `;stroke:${v('mach3')};stroke-width:.8`);
  P(b, `M${cx + half * 0.62} ${y0 + 28} L${cx + half + o} ${bot - 6} Q${cx + half * 0.5 + o * 0.5} ${bot + 2} ${cx + 1} ${bot - 1} L${cx + 3} ${y0 + 30}Z`, F('mach2') + `;stroke:${v('mach3')};stroke-width:.8`);
  for (let i = 0; i < 3; i++) { P(b, `M${cx - half * 0.8 - o + i * 7} ${bot - 2 + i} l2 4 l2 -4z`, F('dark2')); P(b, `M${cx + half * 0.8 + o - i * 7 - 4} ${bot - 2 + i} l2 4 l2 -4z`, F('dark2')); }
  return { top: y0 };
}
function silo(g, M, x, o = {}) {
  const GY = M.GY, w = o.w ?? 24, hh = o.h ?? 92, top = GY - hh, s = g_(g, { class: 'pr-silo' });
  [x - w / 2 + 2, x + w / 2 - 2].forEach((lx) => Ln(s, lx, GY, lx, GY - 30, SK('steel3', 2.4)));
  Ln(s, x - w / 2 + 2, GY - 8, x + w / 2 - 2, GY - 24, SK('steel3', 1.2));
  P(s, `M${x - w / 2} ${GY - 40} L${x - 3} ${GY - 26} H${x + 3} L${x + w / 2} ${GY - 40}Z`, 'fill:url(#pr-cylw)' + `;stroke:${v('drum3')};stroke-width:.8`);
  R(s, x - w / 2, top + 4, w, hh - 44, 'fill:url(#pr-cylw)' + `;stroke:${v('drum3')};stroke-width:.8`);
  P(s, `M${x - w / 2} ${top + 4} Q${x} ${top - 6} ${x + w / 2} ${top + 4}Z`, F('drum2') + `;stroke:${v('drum3')};stroke-width:.8`);
  for (let y = top + 12; y < GY - 44; y += 6) Ln(s, x + w / 2 - 4, y, x + w / 2 - 1, y, SK('steel3', 0.9));
  if (o.band) R(s, x - w / 2, top + 16, w, 6, F(o.band));
  return { out: [x, GY - 26] };
}
function plant(g, M, x, o = {}) {
  const GY = M.GY, w = o.w ?? 50, hh = o.h ?? 26, p = g_(g, { class: 'pr-plant' });
  R(p, x, GY - hh, w, hh, F(o.col ?? 'cont') + `;stroke:${v('cont3')};stroke-width:.8`, { rx: 1.5 });
  for (let i = 4; i < w - 2; i += 4) Ln(p, x + i, GY - hh + 2, x + i, GY - 2, SK('cont3', 0.7, 'opacity:.6'));
  R(p, x + w * 0.62, GY - hh + 5, w * 0.28, hh * 0.45, F('dark2'), { rx: 1 });
  C(p, x + w * 0.76, GY - hh + 5 + hh * 0.22, 3.2, F('steel2'));
  return { out: [x + w, GY - hh + 8], top: GY - hh };
}
function hoseTo(g, x1, y1, x2, y2, sag = 30, cls = 'hose') {
  const d = `M${x1} ${y1} C${x1 + (x2 - x1) * 0.25} ${Math.max(y1, y2) + sag} ${x1 + (x2 - x1) * 0.75} ${Math.max(y1, y2) + sag} ${x2} ${y2}`;
  P(g, d, SK(cls, 3, 'stroke-linecap:round'));
  P(g, d, SK('hose2', 0.9, 'stroke-linecap:round;opacity:.6'));
}
const clamp01 = (x) => Math.max(0, Math.min(1, x));
function facade(g, x, y, w, hh, o = {}) {
  R(g, x, y, w, hh, F(o.col ?? 'wallh') + `;stroke:${v('wallh2')};stroke-width:.9`);
  R(g, x - 3, y - 5, w + 6, 6, F('wallh2'));
  const cols = Math.max(1, Math.floor((w - 12) / 34)), rows = Math.max(1, Math.floor((hh - 10) / 40));
  for (let r0 = 0; r0 < rows; r0++) for (let c = 0; c < cols; c++) R(g, x + 12 + c * ((w - 12) / cols), y + 10 + r0 * 40, 18, 22, 'fill:url(#pr-glass)' + `;stroke:${v('wallh2')};stroke-width:1`);
}
export const RFA = { W: 760, H: 420, GY: 92, TV: 134, CL: 270, BOT: 376, TR: [190, 210], WL: [430, 446], WR: [714, 730] };
function carSide(g, x, y, col) {
  // oldalnézeti személyautó (x: bal szél, y: kerékalj)
  P(g, `M${x} ${y - 6} Q${x} ${y - 12} ${x + 6} ${y - 12} L${x + 12} ${y - 12} L${x + 18} ${y - 19} H${x + 32} L${x + 38} ${y - 12} H${x + 44} Q${x + 48} ${y - 12} ${x + 48} ${y - 6} V${y - 3} H${x}Z`, F(col) + `;stroke:${v('dark2')};stroke-width:.7`);
  P(g, `M${x + 19.5} ${y - 17.5} H${x + 24.5} V${y - 12.5} H${x + 14.5}Z M${x + 26} ${y - 17.5} H${x + 31.5} L${x + 36} ${y - 12.5} H${x + 26}Z`, 'fill:url(#pr-glass)');
  for (const cx of [x + 10, x + 38]) { C(g, cx, y - 3, 4, F('dark')); C(g, cx, y - 3, 1.6, F('steel2')); }
}
export function anatScene(fig) {
  defs();
  fig.classList.add('pr-svg');
  const { W, H, GY, TV, CL, BOT, TR, WL, WR } = RFA, g = g_(fig);
  CUR.W = W;
  const M = { H, GY, layers: [{ k: 'fill', y: GY }, { k: 'gravel', y: GY + 12 }, { k: 'clay2', y: CL }] };
  backdrop(g, M, 0, W);
  const tw = (x1, x2) => { Ln(g, x1, TV, x2, TV, SK('water', 1.6, 'stroke-dasharray:7 4')); };
  // ---------------- bal fél: réselés zagy alatt
  silo(g, M, 22, { w: 18, h: 70, band: 'slurry2' });
  const pl = plant(g, M, 34, { w: 40, h: 22 });
  R(g, TR[0], GY + 2, TR[1] - TR[0], BOT - GY - 2, F('bore'));
  slurry(g, TR[0], GY + 6, TR[1] - TR[0], BOT - GY - 6);
  Ln(g, TR[0], GY, TR[0], BOT, SK('wall', 1)); Ln(g, TR[1], GY, TR[1], BOT, SK('wall', 1)); Ln(g, TR[0], BOT, TR[1], BOT, SK('wall', 1));
  // résvezető gerendák
  for (const [x, w] of [[TR[0] - 16, 16], [TR[1], 16]]) { R(g, x, GY - 6, w, 26, 'fill:url(#pr-concg)' + `;stroke:${v('conc2')};stroke-width:.8`); R(g, x, GY - 6, w, 26, 'fill:url(#pr-p-conc)'); }
  // réskanál a zagyban, kötélen a darugémről
  const gx = (TR[0] + TR[1]) / 2, gr = grab(g, gx, 344, 9, 0.15);
  crane(g, M, gx, gr.top - 4, { reach: -128, tipY: 12 });
  hoseTo(g, pl.out[0], pl.out[1], TR[0] - 4, GY - 6, 10);
  spoil(g, M, 236, 64, 13, 'gravel');
  tw(0, TR[0] - 16); tw(TR[1] + 16, 352);
  P(g, `M14 ${TV - 4} l6 -9 h-12z`, F('water'));
  // szintelőny: zagyszint – talajvízszint
  const dx = TR[0] - 26;
  Ln(g, dx, GY + 6, dx, TV, SK('acc', 1.6)); Ln(g, dx - 5, GY + 6, dx + 5, GY + 6, SK('acc', 1.6)); Ln(g, dx - 5, TV, dx + 5, TV, SK('acc', 1.6));
  tag(g, TR[1] + 44, GY + 26, 'zagyszint', { fs: 12, to: [TR[1] - 2, GY + 7] });
  tag(g, 26, TV - 8, EN ? 'GWT' : 'TV', { fs: 12 });
  tag(g, TR[1] + 26, 300, 'rés zaggyal', { fs: 12, to: [TR[1] - 3, 300] });
  // ---------------- elválasztó és címek
  Ln(g, 352, 0, 352, H, SK('labline', 1.2, 'stroke-dasharray:5 5'));
  tag(g, 176, 20, 'ÉPÍTÉS KÖZBEN', { fs: 13.5, anchor: 'middle' });
  tag(g, 572, 20, 'KÉSZ ÁLLAPOT', { fs: 13.5, anchor: 'middle' });
  // ---------------- jobb fél: kész mélygarázs résfallal
  facade(g, 362, 30, 54, GY - 30);
  R(g, 358, GY, 62, 12, 'fill:url(#pr-concg)' + `;stroke:${v('conc2')};stroke-width:.8`);
  const IX0 = WL[1], IX1 = WR[0], LV = [GY + 2, 146, 196], BS = [246, 262];
  R(g, IX0, GY, IX1 - IX0, BS[0] - GY, F('wallh'));
  for (let i = 0; i < LV.length; i++) {
    const y = LV[i];
    R(g, IX0, y, IX1 - IX0, 8, 'fill:url(#pr-concg)' + `;stroke:${v('conc2')};stroke-width:.7`);
    const yb = i < LV.length - 1 ? LV[i + 1] : BS[0];
    for (const cx of [IX0 + 90, IX0 + 180]) R(g, cx - 3.5, y + 8, 7, yb - y - 8, 'fill:url(#pr-concg)');
    if (i === 1) { carSide(g, IX0 + 22, yb, 'acc'); carSide(g, IX0 + 112, yb, 'water'); carSide(g, IX0 + 204, yb, 'mach'); }
    else if (i === 0) { carSide(g, IX0 + 30, yb, 'mach2'); carSide(g, IX0 + 196, yb, 'acc'); }
    else { carSide(g, IX0 + 16, yb, 'water'); carSide(g, IX0 + 212, yb, 'mach2'); }
  }
  R(g, IX0, BS[0], IX1 - IX0, BS[1] - BS[0], 'fill:url(#pr-concg)' + `;stroke:${v('conc2')};stroke-width:.8`);
  R(g, IX0, BS[0], IX1 - IX0, BS[1] - BS[0], 'fill:url(#pr-p-conc)');
  // résfalak vasalással, fejgerendával; a láb a vízzáró agyagba kötve
  for (const [x0, x1] of [WL, WR]) {
    R(g, x0, GY - 4, x1 - x0, BOT - GY + 4, 'fill:url(#pr-concg)' + `;stroke:${v('concedge')};stroke-width:1`);
    R(g, x0, GY - 4, x1 - x0, BOT - GY + 4, 'fill:url(#pr-p-conc)');
    for (const k of [0.28, 0.72]) Ln(g, x0 + (x1 - x0) * k, GY + 6, x0 + (x1 - x0) * k, BOT - 6, SK('rebar', 1.1, 'stroke-dasharray:5 3'));
    R(g, x0 - 5, GY - 16, x1 - x0 + 10, 13, F('conc2') + `;stroke:${v('concedge')};stroke-width:1`, { rx: 1 });
  }
  // talajvíz kívül, víznyomás a falon
  tw(352, 358); tw(420, WL[0]); tw(WR[1], W);
  for (const y of [170, 210, 250]) { const l = 10 + (y - TV) * 0.16; arrowH(g, WR[1] + l + 10, WR[1] + 3, y, { w: 2, s: 6, c: 'water' }); }
  tag(g, (IX0 + IX1) / 2, BS[0] - 16, 'munkatér – száraz', { fs: 12, anchor: 'middle' });
  tag(g, 10, CL - 14, 'homok, kavics', { fs: 12 });
  tag(g, 10, H - 14, 'vízzáró agyag', { fs: 12 });
}
export const PB = { W: 800, H: 566, X0: 84, PXM: 18, LEN: 35, SY: 114, GY: 150, DM: 13, DEP: 20, PY: [26, 88], TY: [50, 66] };
PB.BOT = PB.GY + PB.DM * PB.DEP;
PB.GH = 24.5;
PB.X = (m) => PB.X0 + m * PB.PXM;
const pbS = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
export function biteKin(f, n = 3) {
  if (f <= 0) return { d: 0, y: 0, open: 1, full: false, sw: 0, on: false, k: 0 };
  if (f >= 1) return { d: 1, y: 0, open: 0, full: false, sw: 0, on: false, k: n };
  const u = f * n, k = Math.min(n - 1, Math.floor(u)), ph = u - k, d0 = k / n, d1 = (k + 1) / n, sm = (a, b) => pbS((ph - a) / (b - a));
  const dig = sm(0.3, 0.44);
  return { d: d0 + (d1 - d0) * dig, y: ph < 0.46 ? sm(0.02, 0.3) : 1 - sm(0.46, 0.74), open: 1 - dig + sm(0.84, 0.92), full: ph > 0.4 && ph < 0.88, sw: sm(0.74, 0.84) - sm(0.93, 1), on: true, k: k + (ph > 0.88 ? 1 : 0) };
}
function dwGrab(g, cx, bot, half, open = 0, full = false) {
  const b = g_(g, { class: 'pr-grab' }), hw = half * 0.9, hy = bot - 24, f0 = bot - 38, f1 = bot - 88, top = bot - 104;
  const body = F('mach') + `;stroke:${v('mach3')};stroke-width:.8`;
  // fej a két kötélkoronggal
  P(b, `M${cx - hw} ${f1} L${cx - 13} ${top + 6} H${cx + 13} L${cx + hw} ${f1}Z`, body);
  R(b, cx - 12, top - 3, 24, 11, F('dark'), { rx: 2 });
  for (const s of [-1, 1]) { C(b, cx + s * 6, top + 2.5, 4.6, F('steel2')); C(b, cx + s * 6, top + 2.5, 1.5, F('dark')); }
  // vezetőkeret: két oszlop kopóléccel, keresztgerendák, andráskeresztek; középen a munkahenger
  R(b, cx - 3.6, f1 + 8, 7.2, 30, F('dark2'), { rx: 1.5 }); R(b, cx - 1.6, f1 + 36, 3.2, f0 - f1 - 30, F('steel1'));
  const mid = (f0 + f1) / 2;
  for (const [a, c] of [[f1 + 4, mid], [mid, f0 - 3]]) { Ln(b, cx - hw + 5, a, cx + hw - 5, c, SK('mach2', 2.6)); Ln(b, cx + hw - 5, a, cx - hw + 5, c, SK('mach2', 2.6)); C(b, cx, (a + c) / 2, 2.4, F('dark2')); }
  for (const s of [-1, 1]) { R(b, cx + s * hw - (s > 0 ? 6 : 0), f1, 6, f0 - f1, body); R(b, cx + s * (hw + 0.6) - (s > 0 ? 0 : 1.6), f1 + 5, 1.6, f0 - f1 - 10, F('dark')); }
  for (const y of [f1, mid - 3, f0 - 5]) R(b, cx - hw, y, 2 * hw, 6, body, { rx: 1 });
  // törzs és villa a kagylók csapjaihoz
  P(b, `M${cx - hw} ${f0} H${cx + hw} L${cx + 13} ${hy - 4} V${hy + 4} H${cx - 13} V${hy - 4}Z`, body);
  // kagylók (a csap körül nyílnak), vágóél, fogak; teli kanálban föld
  const ang = open * 38;
  for (const s of [-1, 1]) {
    const px = cx + s * 7, j = g_(b, { transform: `rotate(${(-s * ang).toFixed(1)} ${px} ${hy})` });
    if (full && open < 0.35) E(j, cx + s * half * 0.5, hy + 1, half * 0.42, 6.5, F('sand2') + `;stroke:${v('layer')};stroke-width:.6`);
    const d = `M${cx} ${hy - 5} L${cx} ${bot} Q${cx + s * half * 0.92} ${bot + 1.5} ${cx + s * half} ${bot - 14} L${cx + s * half} ${hy - 1} L${cx + s * 12} ${hy - 6}Z`;
    P(j, d, F('mach2') + `;stroke:${v('mach3')};stroke-width:.8`);
    P(j, `M${cx} ${bot} Q${cx + s * half * 0.92} ${bot + 1.5} ${cx + s * half} ${bot - 14}`, SK('dark2', 2.4, 'stroke-linecap:round'));
    P(j, `M${cx + s * half * 0.3} ${bot - 9} Q${cx + s * half * 0.7} ${bot - 8} ${cx + s * half * 0.82} ${bot - 17}`, SK('mach3', 1.2, 'opacity:.7'));
    for (let i = 0; i < 3; i++) P(j, `M${cx + s * (1 + i * 4.5)} ${bot - 0.5} l${-s * 1.5} 4.4 l${s * 3.4} -3.6z`, F('steel3'));
    C(j, px, hy, 3, F('dark')); C(j, px, hy, 1.2, F('steel1'));
  }
  return { top: top - 3, r: [[cx - 6, top - 2], [cx + 6, top - 2]] };
}
function tipper(g, M, x, dir = 1, load = 0) {
  const GY = M.GY, t = g_(g, { class: 'pr-truck', transform: dir === 1 ? '' : `translate(${2 * x + 68} 0) scale(-1 1)` });
  R(t, x + 1, GY - 14, 64, 4.5, F('dark'));
  if (load > 0.02) P(t, `M${x + 3} ${GY - 27} Q${x + 22} ${GY - 30 - 11 * load} ${x + 41} ${GY - 27}Z`, F('sand2') + `;stroke:${v('layer')};stroke-width:.6`);
  P(t, `M${x} ${GY - 28} H${x + 44} V${GY - 14.5} H${x + 3.5}Z`, F('acc') + `;stroke:${v('dark2')};stroke-width:.8`);
  for (let i = 1; i < 4; i++) Ln(t, x + 3 + i * 10.4, GY - 27, x + 3 + i * 10.4, GY - 15.5, SK('dark2', 0.8, 'opacity:.55'));
  P(t, `M${x + 47} ${GY - 13} V${GY - 31} Q${x + 47} ${GY - 34.5} ${x + 50.5} ${GY - 34.5} H${x + 58} Q${x + 65.5} ${GY - 32.5} ${x + 66.5} ${GY - 23} V${GY - 13}Z`, F('truck') + `;stroke:${v('truck2')};stroke-width:.8`);
  P(t, `M${x + 50.5} ${GY - 23} V${GY - 31.5} H${x + 58} Q${x + 63} ${GY - 30.5} ${x + 63.5} ${GY - 23}Z`, 'fill:url(#pr-glass)' + `;stroke:${v('dark')};stroke-width:.8`);
  C(t, x + 56, GY - 26.5, 2.2, F('opr')); R(t, x + 63, GY - 18.5, 4, 2.4, F('lamp'), { rx: 0.8 });
  [x + 11, x + 23, x + 56].forEach((cx) => { C(t, cx, GY - 6.2, 6.2, F('dark')); C(t, cx, GY - 6.2, 3.1, F('steel2')); C(t, cx, GY - 6.2, 1.2, F('dark2')); });
  return t;
}
const pbBig = (g, x, GY, k = 1.3) => g_(g, { transform: `translate(${x} ${GY}) scale(${k}) translate(${-x} ${-GY})` });
function pbCrane(g, M, x, hookY, side) {
  const k = 1.3, GY = M.GY; crane(pbBig(g, x, GY, k), M, x, GY + (hookY - GY) / k, { reach: side > 0 ? 62 : -116, tipY: GY + (5 - GY) / k });
}
function pbPlan(g, o) {
  const { X, PY, TY } = PB, st = o.st, L = o.L, x0 = X(0), x1 = X(PB.LEN), gw = (1 - st.gone) * st.guide;
  R(g, 0, 0, PB.W, PB.SY, F('labbg')); 
  R(g, 30, PY[0], PB.W - 60, PY[1] - PY[0], F('sand'), { rx: 3 }); R(g, 30, PY[0], PB.W - 60, PY[1] - PY[0], 'fill:url(#pr-p-sand)', { rx: 3 });
  R(g, 30, PY[0], PB.W - 60, PY[1] - PY[0], SK('layer', 1), { rx: 3 });
  tag(g, 36, 13, L.plan, { fs: 11.5 }); tag(g, 36, PB.SY - 12, L.sec, { fs: 11.5 });
  // résvezető gerendák (munkahézagokkal)
  if (gw > 0) for (const y of [TY[0] - 9, TY[1]]) { const w = (x1 - x0 + 16) * st.guide; R(g, x0 - 8, y, w, 9, 'fill:url(#pr-concg)' + `;stroke:${v('concedge')};stroke-width:.8`, { opacity: 1 - st.gone }); for (let x = x0 + 60; x < x0 - 8 + w; x += 96) Ln(g, x, y + 1, x, y + 8, SK('concedge', 0.7, 'opacity:.6')); }
  PAN_.forEach((q, i) => {
    const s = st.pan[i];
    q.bites.forEach(([a, b], j) => { if (s.b[j] > 0) { R(g, X(a), TY[0], X(b) - X(a), TY[1] - TY[0], 'fill:url(#pr-slurryg)'); R(g, X(a), TY[0], X(b) - X(a), TY[1] - TY[0], 'fill:url(#pr-p-slurry)'); } });
    if (s.conc > 0) { const gg = g_(g, { opacity: clamp01(s.conc * 1.6).toFixed(2) }); concrete(gg, X(q.x0), TY[0], X(q.x1) - X(q.x0), TY[1] - TY[0], s.conc < 1); }
    pbCages(q).forEach(([a, b], k) => { const c = clamp01(s.cage * 2 - k); if (c > 0) { R(g, X(a), TY[0] + 3, X(b) - X(a), TY[1] - TY[0] - 6, SK('rebar', 1.3), { opacity: c }); for (let x = X(a) + 6; x < X(b) - 2; x += 7) Ln(g, x, TY[0] + 3, x, TY[1] - 3, SK('rebar2', 0.6, `opacity:${(c * 0.8).toFixed(2)}`)); } });
    if (q.k === 'P') [q.x0, q.x1].forEach((xe, k) => { const c = st.pull ? s.stop : clamp01(s.stop * 2 - k); if (c > 0) R(g, X(xe) - (k ? 0 : 3.4), TY[0] - 1, 3.4, TY[1] - TY[0] + 2, F('steel3') + `;stroke:${v('dark')};stroke-width:.6`, { opacity: c }); });
    if (s.conc > 0 && s.conc < 1) pbTrem(q).forEach((xm) => { C(g, X(xm), (TY[0] + TY[1]) / 2, 3.6, F('steel1') + `;stroke:${v('steel3')};stroke-width:1`); });
    el('text', { x: (X(q.x0) + X(q.x1)) / 2, y: PY[1] - 6, 'text-anchor': 'middle', class: 'pr-tx', style: `font-size:12px;font-weight:800;paint-order:stroke;stroke:${v('sand')};stroke-width:3px;stroke-linejoin:round${q.k === 'S' ? `;fill:${v('ok')}` : ''}`, text: q.id }, g);
  });
  // a dolgozó réskanál felülről: a harapás körvonala
  for (const [i, j, f, n] of st.grabs) { const [a, b] = PAN_[i].bites[j], K = biteKin(f, n); if (K.sw < 0.5) { const mx = (X(a) + X(b)) / 2; R(g, mx - 29.5, TY[0] + 1, 59, TY[1] - TY[0] - 2, F('mach', 0.85) + `;stroke:${v('mach3')};stroke-width:1`, { rx: 2 }); Ln(g, mx, TY[0] + 2, mx, TY[1] - 2, SK('mach3', 1.2)); for (const s of [-1, 1]) C(g, (X(a) + X(b)) / 2 + s * 5, (TY[0] + TY[1]) / 2, 2, F('dark')); } }
  if (st.top > 0.45) { const k = clamp01((st.top - 0.45) / 0.55); R(g, x0 - 3, TY[0] - 3, (x1 - x0 + 6) * k, TY[1] - TY[0] + 6, 'fill:url(#pr-concg)' + `;stroke:${v('concedge')};stroke-width:1.2`, { rx: 1 }); }
}
let PAN_ = [];
const pbCages = (q) => [[q.x0 + 0.25, (q.x0 + q.x1) / 2 - 0.15], [(q.x0 + q.x1) / 2 + 0.15, q.x1 - 0.25]];
const pbTrem = (q) => [q.x0 + 1.6, q.x1 - 1.6];
function pbStatic(g, o) {
  const { W, GY, BOT, DM, X } = PB, M = { H: PB.H - PB.SY, GY, layers: [{ k: 'fill', y: GY }, { k: 'sand', y: GY + 20 }, { k: 'gravel', y: GY + 136 }, { k: 'clay2', y: GY + 218 }] };
  backdrop(g, M, 0, W);
  // zagytelep a háttérben: siló, keverő
  const far = g_(g, { opacity: 0.9 }); silo(far, M, 28, { w: 20, h: 84, band: 'slurry2' }); plant(far, M, 40, { w: 40, h: 22 });
  for (let m = 0; m <= PB.DEP; m += 5) { const y = GY + m * DM; Ln(g, X(0) - 16, y, X(0) - 8, y, SK('labline', 1.2)); el('text', { x: X(0) - 20, y: y + 4, 'text-anchor': 'end', class: 'pr-tx', style: `font-size:12px;paint-order:stroke;stroke:${v('halo')};stroke-width:3px;stroke-linejoin:round`, text: String(m) }, g); }
  el('text', { x: X(0) - 20, y: BOT + 20, 'text-anchor': 'end', class: 'pr-tx', style: `font-size:12px;paint-order:stroke;stroke:${v('halo')};stroke-width:3px;stroke-linejoin:round`, text: 'm' }, g);
  Ln(g, X(0) - 12, GY, X(0) - 12, BOT, SK('labline', 1.2));
  return M;
}
function pbDyn(g, o, M) {
  const { W, GY, BOT, DM, X } = PB, DY = BOT - GY, st = o.st, L = o.L, tt = o.t || 0, x0 = X(0), x1 = X(PB.LEN), gw = (1 - st.gone) * st.guide;
  const back = g_(g), below = g_(g), front = g_(g);
  // résvezető gerenda (a rés mögötti gerenda belső oldala)
  if (gw > 0) { const w = (x1 - x0 + 16) * st.guide, gg = g_(below, { opacity: (1 - st.gone).toFixed(2) }); R(gg, x0 - 8, GY - 4, w, 20, 'fill:url(#pr-concg)' + `;stroke:${v('concedge')};stroke-width:.9`); R(gg, x0 - 8, GY - 4, w, 20, 'fill:url(#pr-p-conc)'); for (let x = x0 + 60; x < x0 - 8 + w; x += 96) Ln(gg, x, GY - 3, x, GY + 15, SK('concedge', 0.7, 'opacity:.6'));
    if (o.step === 0 && st.guide < 1) { const xe = x0 - 8 + w; pbBig(back, xe + 8, GY, 1.3).append(mixer(g_(back), M, xe + 8, 1)); worker(front, xe - 14, { GY, dir: 1, pose: 'guide' }); } }
  PAN_.forEach((q, i) => {
    const s = st.pan[i], qx0 = X(q.x0), qx1 = X(q.x1);
    // kiemelt rész zaggyal
    q.bites.forEach(([a, b], j) => { const d = s.b[j]; if (d <= 0) return; const hh = DY * d; R(below, X(a), GY + 2, X(b) - X(a), hh - 2, F('bore')); slurry(below, X(a), GY + 6, X(b) - X(a), Math.max(0, hh - 6)); });
    const maxd = Math.max(...s.b);
    if (maxd > 0) { const a = Math.min(...q.bites.filter((_, j) => s.b[j] > 0).map((bb) => bb[0])), b = Math.max(...q.bites.filter((_, j) => s.b[j] > 0).map((bb) => bb[1])); if (s.b.every((d) => d >= 1)) P(below, `M${X(a)} ${GY + 2} V${BOT} H${X(b)} V${GY + 2}`, SK('wall', 1.1)); }
    // armatúrák
    pbCages(q).forEach(([a, b], k) => { const c = clamp01(s.cage * 2 - k); if (c <= 0) return;
      const top = GY + 4 - (1 - pbS(c)) * (DY + 30), bot = top + DY - 10, cg = g_(below);
      R(cg, X(a), top, X(b) - X(a), bot - top, SK('rebar', 1.7));
      for (let x = X(a) + 7; x < X(b) - 3; x += 8) Ln(cg, x, top, x, bot, SK('rebar', 0.8, 'opacity:.8'));
      let d = ''; for (let y = top + 14; y < bot - 4; y += 15) d += `M${X(a)} ${y}H${X(b)}`; P(cg, d, SK('rebar2', 0.8, 'opacity:.8'));
      for (let y = top + 22; y < bot - 60; y += 78) P(cg, `M${X(a) + 3} ${y + 52} L${X(b) - 3} ${y}`, SK('rebar2', 1.1, 'opacity:.7'));
      for (let y = top + 30; y < bot - 10; y += 60) for (const x of [X(a), X(b)]) C(cg, x, y, 1.7, F('spacer'));
      if (c < 1) { const cx = (X(a) + X(b)) / 2; P(front, `M${X(a) + 8} ${top} L${cx} ${top - 16} L${X(b) - 8} ${top}`, SK('rope', 1)); pbCrane(back, M, cx, top - 19, cx < 520 ? 1 : -1); } });
    // szakaszoló pallók
    if (q.k === 'P') [q.x0, q.x1].forEach((xe, k) => { const c = st.pull ? s.stop : clamp01(s.stop * 2 - k); if (c <= 0) return; const up = (1 - pbS(c)) * (DY + 26), xx = X(xe) - (k ? 0 : 4);
      R(below, xx, GY - 10 - up, 4, DY + 10, F('steel3') + `;stroke:${v('dark')};stroke-width:.6`); R(below, xx + (k ? -1.8 : 4), GY - 4 - up, 1.8, DY, F('water', 0.9)); R(below, xx - 1.5, GY - 14 - up, 7, 5, F('dark'), { rx: 1 });
      if (c < 1) { if (st.pull) Ln(front, xx + 2, GY - 14 - up, xx + 2, 0, SK('rope', 1)); else pbCrane(back, M, xx + 2, GY - 15 - up, xx < 520 ? 1 : -1); } });
    // betonozás: beton alulról, betonozócsövek tölcsérrel, mixer
    if (s.conc > 0) {
      const yc = BOT - DY * s.conc;
      concrete(below, qx0, yc, qx1 - qx0, BOT - yc, s.conc < 1);
      if (s.conc >= 1 && st.top < 0.45) { R(below, qx0, GY, qx1 - qx0, 6, F('slurry2', 0.75)); R(below, qx0, GY, qx1 - qx0, 6, 'fill:url(#pr-p-conc)'); }
      if (s.conc < 1) { const xs = pbTrem(q); xs.forEach((xm) => tremie(below, X(xm), GY - 22, Math.min(BOT - 4, yc + 34), { full: true }));
        const mx = X(xs[xs.length - 1]) + 16; pbBig(back, mx, GY, 1.3).append(mixer(g_(back), M, mx, 1)); worker(front, X(xs[0]) - 22, { GY, dir: 1, pose: 'guide' }); }
    }
  });
  // réskanál a darun, billenős a kiemelt földnek
  for (const [i, j, f, n] of st.grabs) {
    const [a, b] = PAN_[i].bites[j], K = biteKin(f, n), cx0 = (X(a) + X(b)) / 2, side = cx0 < 520 ? 1 : -1, tx = cx0 - side * 78;
    const cx = cx0 + (tx - cx0) * K.sw, yUp = GY - 10, yDn = GY + DY * K.d - (K.open > 0.5 ? 3 : 0), bot = yUp + (yDn - yUp) * K.y;
    const tr = pbBig(back, tx, GY, 1.3); tipper(tr, M, tx - 22, side > 0 ? -1 : 1, clamp01((K.k / n) * 0.85 + 0.1 * (i % 2)));
    pbCrane(back, M, cx, bot - 106, side);
    dwGrab(front, cx, bot, PB.GH, K.open, K.full);
    if (K.sw > 0.9 && K.open > 0.2 && K.open < 1) for (let k = 0; k < 7; k++) C(front, cx + (hash(k + i) - 0.5) * 30, bot + 2 + ((tt * 60 + k * 9) % 22), 1.6, F('sand2'));
    worker(front, cx0 + side * 46, { GY, dir: side > 0 ? 1 : -1, pose: 'signal' });
  }
  // fejgerenda
  if (st.top > 0.45) { const k = clamp01((st.top - 0.45) / 0.55); R(front, x0 - 3, GY - 9, (x1 - x0 + 6) * k, 15, 'fill:url(#pr-concg)' + `;stroke:${v('concedge')};stroke-width:1.2`, { rx: 1 }); R(front, x0 - 3, GY - 9, (x1 - x0 + 6) * k, 15, 'fill:url(#pr-p-conc)'); if (k > 0.6) tag(front, X(PB.LEN / 2), GY - 26, L.cap, { fs: 12.5, anchor: 'middle', to: [X(PB.LEN / 2), GY - 4] }); }
  // feliratok
  if (o.step >= 1 && o.step <= 8) tag(front, W - 8, GY + 30, L.slv, { fs: 12, anchor: 'end', to: [x1 + 2, GY + 6] });
  if (o.step === 9 && st.top < 0.45) tag(front, W - 8, GY + 30, L.head, { fs: 12, anchor: 'end', to: [x1 - 20, GY + 3] });
  if (o.step === 0) tag(front, X(4), GY - 24, L.gw, { fs: 12, to: [X(2.4), GY + 4] });
  PAN_.forEach((q) => { el('text', { x: (X(q.x0) + X(q.x1)) / 2, y: BOT + 20, 'text-anchor': 'middle', class: 'pr-tx', style: `font-size:12px;paint-order:stroke;stroke:${v('halo')};stroke-width:3px;stroke-linejoin:round`, text: q.id + (q.k === 'P' ? L.prim : L.sec2) }, front); });
}
export function panelScene(fig, o) {
  defs(); CUR.W = PB.W; PAN_ = o.pan;
  if (!fig._pb) {
    while (fig.firstChild) fig.removeChild(fig.firstChild);
    fig.classList.add('pr-svg');
    const cid = 'pbc' + Math.random().toString(36).slice(2, 7), d = el('defs', {}, fig), cp = el('clipPath', { id: cid }, d); el('rect', { x: 0, y: 0, width: PB.W, height: PB.H - PB.SY }, cp);
    const sec = g_(fig, { transform: `translate(0 ${PB.SY})`, 'clip-path': `url(#${cid})` });
    fig._pb = { M: pbStatic(g_(sec), o), dy: g_(sec), plan: g_(fig) };
  }
  const S = fig._pb;
  for (const n of [S.dy, S.plan]) while (n.firstChild) n.removeChild(n.firstChild);
  CUR.W = PB.W; pbDyn(S.dy, o, S.M); pbPlan(S.plan, o);
}
export function rfGrabFig(s, L) {
  defs(); s.classList.add('pr-svg'); const W = 400, H = 280, GY = 44, cx = 200, bot = 236, k = 1.75; CUR.W = W;
  const g = g_(s), M = { H, GY, layers: [{ k: 'fill', y: GY }, { k: 'sand', y: GY + 18 }, { k: 'gravel', y: 206 }] };
  backdrop(g, M, 0, W);
  const x0 = cx - 60, x1 = cx + 60;
  // résvezető gerenda a rés mögött, a rés zaggyal; a fenéken a még ki nem emelt talaj
  R(g, x0 - 26, GY - 5, x1 - x0 + 52, 22, 'fill:url(#pr-concg)' + `;stroke:${v('concedge')};stroke-width:.9`); R(g, x0 - 26, GY - 5, x1 - x0 + 52, 22, 'fill:url(#pr-p-conc)');
  R(g, x0, GY + 2, x1 - x0, bot + 6 - GY, F('bore')); slurry(g, x0, GY + 8, x1 - x0, bot - GY);
  P(g, `M${x0} ${bot + 8} Q${cx - 30} ${bot - 2} ${cx} ${bot - 12} Q${cx + 30} ${bot - 2} ${x1} ${bot + 8}Z`, F('gravel')); P(g, `M${x0} ${bot + 8} Q${cx - 30} ${bot - 2} ${cx} ${bot - 12} Q${cx + 30} ${bot - 2} ${x1} ${bot + 8}Z`, 'fill:url(#pr-p-gravel)');
  P(g, `M${x0} ${GY + 2} V${bot + 8} M${x1} ${GY + 2} V${bot + 8}`, SK('wall', 1.2));
  // kötelek és tömlő a darutól, a nyitott réskanál a fenéken
  Ln(g, cx - 6 * k, 0, cx - 6 * k, bot - 104 * k, SK('rope', 1.6)); Ln(g, cx + 6 * k, 0, cx + 6 * k, bot - 104 * k, SK('rope', 1.6)); P(g, `M${cx + 26} 0 Q${cx + 30} ${GY + 20} ${cx + 12} ${bot - 96 * k}`, SK('hose', 2.4));
  dwGrab(g_(g, { transform: `translate(${cx} ${bot}) scale(${k}) translate(${-cx} ${-bot})` }), cx, bot, 27, 0.8, false);
  // méret: egy harapás
  const dy = bot + 26; Ln(g, x0, dy, x1, dy, SK('labline', 1.2)); for (const x of [x0, x1]) Ln(g, x, dy - 6, x, dy + 6, SK('labline', 1.2));
  tag(g, cx, dy, L.bite, { fs: 12, anchor: 'middle' });
  tag(g, x0 + 4, GY + 34, L.slurry, { fs: 12, anchor: 'end', to: [x0 + 12, GY + 40] });
  tag(g, W - 8, 150, L.soil, { fs: 12, anchor: 'end' });
}
export function rfCutterFig(s, L) {
  defs(); s.classList.add('pr-svg'); const W = 400, H = 280, x0 = 62, x1 = 338, cy = 196, r = 50; CUR.W = W;
  const g = g_(s);
  R(g, 0, 0, W, H, F('gravel')); R(g, 0, 0, W, H, 'fill:url(#pr-p-gravel)'); R(g, 0, 150, W, H - 150, F('rock', 0.9)); R(g, 0, 150, W, H - 150, 'fill:url(#pr-p-rock)');
  P(g, `M0 150 H${W}`, SK('layer', 1, 'stroke-dasharray:6 4'));
  // rés zaggyal; a fenék a két marótárcsa ívét követi
  const fl = `M${x0} 0 V${cy + 12} A${r + 14} ${r + 14} 0 0 0 200 ${cy + 44} A${r + 14} ${r + 14} 0 0 0 ${x1} ${cy + 12} V0Z`;
  P(g, fl, F('bore')); P(g, fl, 'fill:url(#pr-slurryg)'); P(g, fl, 'fill:url(#pr-p-slurry)'); P(g, fl, SK('wall', 1.2));
  const hf = F('hf') + `;stroke:${v('hf3')};stroke-width:1`;
  // vezetőkeret: bordás lemez, oldalt vezetőlécek; középen a szívócső az iszapszivattyúval
  R(g, x0 + 14, -4, x1 - x0 - 28, 104, hf, { rx: 3 });
  for (let x = x0 + 34; x < x1 - 30; x += 15) { if (Math.abs(x - 200) < 22) continue; R(g, x, 6, 6, 84, F('hf2'), { rx: 1.5 }); }
  for (const sx of [x0 + 8, x1 - 16]) R(g, sx, 0, 8, 150, F('dark2'), { rx: 2 });
  R(g, 188, -4, 24, 176, 'fill:url(#pr-cyl)' + `;stroke:${v('steel3')};stroke-width:.9`);
  R(g, 180, 62, 40, 30, F('dark2'), { rx: 4 }); C(g, 200, 77, 9, F('steel2')); C(g, 200, 77, 3, F('dark'));
  // törmelék a szívócsőben fölfelé
  for (let i = 0; i < 6; i++) { const c = C(g, 194 + (i % 3) * 6, 160, 2.6, F('sand2') + `;stroke:${v('layer')};stroke-width:.5`); el('animate', { attributeName: 'cy', values: '168;-6', dur: '2.4s', begin: `${(-i * 0.4).toFixed(1)}s`, repeatCount: 'indefinite' }, c); }
  // hajtóművek és a szívófej
  for (const wx of [200 - 62, 200 + 62]) { P(g, `M${wx - 36} 96 H${wx + 36} L${wx + 26} ${cy - 6} H${wx - 26}Z`, F('hf2') + `;stroke:${v('hf3')};stroke-width:1`); R(g, wx - 14, 108, 28, 26, F('hf3'), { rx: 3 }); }
  P(g, `M186 172 H214 L222 ${cy + 40} H178Z`, F('dark2') + `;stroke:${v('dark')};stroke-width:.8`); R(g, 182, cy + 30, 36, 6, F('steel3'), { rx: 1 });
  // marótárcsák: fogtartók keményfém fogakkal; alul a szívófej felé forognak
  [[200 - 62, -1], [200 + 62, 1]].forEach(([wx, dir]) => {
    const w = g_(g);
    for (let i = 0; i < 12; i++) { const t = g_(w, { transform: `rotate(${i * 30} ${wx} ${cy})` }); P(t, `M${wx - 7} ${cy - r + 4} L${wx - 5 + dir * 3} ${cy - r - 12} L${wx + 6 + dir * 3} ${cy - r - 12} L${wx + 7} ${cy - r + 4}Z`, F('spacer') + `;stroke:${v('steel3')};stroke-width:.8`); P(t, `M${wx + dir * 9} ${cy - r - 17} L${wx - 3 + dir * 3} ${cy - r - 11} H${wx + 5 + dir * 3}Z`, F('dark')); }
    C(w, wx, cy, r, 'fill:url(#pr-cyl)' + `;stroke:${v('dark')};stroke-width:1.4`); C(w, wx, cy, r * 0.62, F('steel3')); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; C(w, wx + Math.cos(a) * r * 0.4, cy + Math.sin(a) * r * 0.4, 3, F('dark')); }
    C(w, wx, cy, 7, F('dark')); C(w, wx, cy, 2.6, F('steel1'));
    el('animateTransform', { attributeName: 'transform', type: 'rotate', from: `0 ${wx} ${cy}`, to: `${dir * 360} ${wx} ${cy}`, dur: '7s', repeatCount: 'indefinite' }, w);
    // forgásirány
    const rr = r * 0.8, A = (a) => [wx + Math.cos(a * Math.PI / 180) * rr, cy - Math.sin(a * Math.PI / 180) * rr];
    const [ax, ay] = A(dir < 0 ? 150 : 30), [bx, by] = A(dir < 0 ? 240 : -60);
    arrowP(g, `M${ax.toFixed(1)} ${ay.toFixed(1)} A${rr} ${rr} 0 0 ${dir < 0 ? 0 : 1} ${bx.toFixed(1)} ${by.toFixed(1)}`, { w: 2.6, c: 'acc' }); head(g, bx + (dir < 0 ? 4 : -4), by + 2, dir < 0 ? 28 : 152, { c: 'acc', s: 8 });
  });
  for (let i = 0; i < 7; i++) C(g, 172 + i * 9 + (i % 2) * 2, cy + 44 - Math.abs(i - 3) * 3, 2.4, F('sand2') + `;stroke:${v('layer')};stroke-width:.5`);
  tag(g, 250, 40, L.pipe, { fs: 12, to: [212, 46] });
  tag(g, 200, H - 14, L.chips, { fs: 12, anchor: 'middle', to: [200, cy + 36] });
}
export function rfSlurryFig(s, L) {
  defs(); s.classList.add('pr-svg'); const W = 1060, H = 470, GY = 262; CUR.W = W;
  const g = g_(s), M = { H, GY, layers: [{ k: 'fill', y: GY }, { k: 'sand', y: GY + 16 }, { k: 'gravel', y: 396 }] };
  backdrop(g, M, 0, W);
  // csővezeték áramlásjelzéssel (az útvonal az áramlás irányában halad)
  const pipe = (p, d, col, w = 7) => { P(p, d, SK('pcase', w + 2.6, 'stroke-linecap:round;stroke-linejoin:round')); P(p, d, SK(col, w, 'stroke-linecap:round;stroke-linejoin:round')); const f = P(p, d, SK('pflow', 2.2, 'stroke-dasharray:3 13;stroke-linecap:round;opacity:.8')); el('animate', { attributeName: 'stroke-dashoffset', from: '16', to: '0', dur: '0.9s', repeatCount: 'indefinite' }, f); };
  const DIRTY = 'pdirty', CLEAN = 'pclean';
  const pumpU = (x, y) => { R(g, x - 26, y - 4, 16, 16, F('cont') + `;stroke:${v('cont3')};stroke-width:.8`, { rx: 2 }); R(g, x - 20, y + 12, 34, 4, F('dark')); C(g, x, y, 15, 'fill:url(#pr-cyl)' + `;stroke:${v('dark')};stroke-width:1.2`); const im = g_(g); for (let i = 0; i < 3; i++) Ln(im, x, y, x + Math.cos(i * 2.094) * 9, y + Math.sin(i * 2.094) * 9, SK('dark2', 2.4, 'stroke-linecap:round')); C(im, x, y, 3, F('dark')); el('animateTransform', { attributeName: 'transform', type: 'rotate', from: `0 ${x} ${y}`, to: `360 ${x} ${y}`, dur: '1.6s', repeatCount: 'indefinite' }, im); };
  // ---------------- rés a hydrofraise-zel, a darun
  const x0 = 160, x1 = 250, cx = 205, BOT = 442, wy = 420;
  for (const [x, w] of [[x0 - 16, 16], [x1, 16]]) { R(g, x, GY - 6, w, 26, 'fill:url(#pr-concg)' + `;stroke:${v('concedge')};stroke-width:.8`); R(g, x, GY - 6, w, 26, 'fill:url(#pr-p-conc)'); }
  const fl = `M${x0} ${GY + 2} V${wy + 6} A26 26 0 0 0 ${cx} ${wy + 22} A26 26 0 0 0 ${x1} ${wy + 6} V${GY + 2}Z`;
  P(g, fl, F('bore')); const cg = g_(g); P(cg, fl, 'fill:url(#pr-slurryg)'); P(cg, fl, 'fill:url(#pr-p-slurry)'); P(g, fl, SK('wall', 1.1)); Ln(g, x0, GY + 8, x1, GY + 8, SK('slurry2', 1.4));
  pbCrane(g, M, cx, GY + 30, -1);
  const fy0 = GY + 44, fy1 = 398, hw = 34, hf = F('hf') + `;stroke:${v('hf3')};stroke-width:.9`;
  P(g, `M${cx - hw} ${fy0 + 10} L${cx - 12} ${fy0 - 12} H${cx + 12} L${cx + hw} ${fy0 + 10}Z`, hf);
  for (const sx of [-1, 1]) R(g, cx + sx * hw - (sx > 0 ? 7 : 0), fy0 + 8, 7, fy1 - fy0 - 8, hf);
  const mid = (fy0 + fy1) / 2;
  for (const [a, b] of [[fy0 + 12, mid], [mid, fy1 - 4]]) { Ln(g, cx - hw + 6, a, cx + hw - 6, b, SK('hf2', 3)); Ln(g, cx + hw - 6, a, cx - hw + 6, b, SK('hf2', 3)); }
  for (const y of [fy0 + 8, mid - 3, fy1 - 6]) R(g, cx - hw, y, 2 * hw, 6, hf, { rx: 1 });
  for (const wx of [cx - 20, cx + 20]) { P(g, `M${wx - 15} ${fy1} H${wx + 15} L${wx + 10} ${wy - 6} H${wx - 10}Z`, F('hf2') + `;stroke:${v('hf3')};stroke-width:.8`); const w = g_(g), dir = wx < cx ? -1 : 1; for (let i = 0; i < 10; i++) P(g_(w, { transform: `rotate(${i * 36} ${wx} ${wy})` }), `M${wx - 3} ${wy - 15} L${wx - 2 + dir * 2} ${wy - 23} L${wx + 3 + dir * 2} ${wy - 23} L${wx + 3} ${wy - 15}Z`, F('spacer') + `;stroke:${v('steel3')};stroke-width:.6`); C(w, wx, wy, 17, 'fill:url(#pr-cyl)' + `;stroke:${v('dark')};stroke-width:1.1`); C(w, wx, wy, 9, F('steel3')); C(w, wx, wy, 3, F('dark')); el('animateTransform', { attributeName: 'transform', type: 'rotate', from: `0 ${wx} ${wy}`, to: `${dir * 360} ${wx} ${wy}`, dur: '5s', repeatCount: 'indefinite' }, w); }
  R(g, cx - 10, fy1 - 30, 20, 26, F('dark2') + `;stroke:${v('dark')};stroke-width:.8`, { rx: 4 }); C(g, cx, fy1 - 17, 5.5, F('steel2'));
  // ---------------- zagykezelő telep: tartály (4), fölötte homoktalanító (3)
  const TX0 = 340, TX1 = 540, TT = 162;
  for (const x of [TX0 + 96, TX1 - 6]) Ln(g, x, 112, x, TT, SK('steel3', 3));
  R(g, TX0, TT, TX1 - TX0, GY - TT, F('cont') + `;stroke:${v('cont3')};stroke-width:1`, { rx: 2 });
  for (let x = TX0 + 8; x < TX1 - 4; x += 12) Ln(g, x, TT + 3, x, GY - 3, SK('cont3', 0.8, 'opacity:.55'));
  R(g, TX0 + 14, TT + 14, TX1 - TX0 - 28, GY - TT - 26, F('bore') + `;stroke:${v('cont3')};stroke-width:1`, { rx: 3 });
  slurry(g, TX0 + 15, TT + 34, TX1 - TX0 - 30, GY - TT - 47); P(g, `M${TX0 + 36} ${TT + 32} l6 -9 h-12z`, F('labline'));
  Ln(g, TX0 + 100, TT + 20, TX0 + 100, GY - 34, SK('steel3', 2.4)); P(g, `M${TX0 + 82} ${GY - 34} h36`, SK('steel3', 4, 'stroke-linecap:round'));
  // homoktalanító: hidrociklonok és ferde rázószita; a homok a csúszdán a depóniára hull
  const DX0 = 436, DX1 = 548;
  R(g, DX0 - 4, 108, DX1 - DX0 + 8, 8, F('steel3'), { rx: 1 });
  for (const x of [DX0 + 14, DX0 + 36, DX0 + 58]) { P(g, `M${x - 9} 78 H${x + 9} L${x + 2.5} 108 H${x - 2.5}Z`, 'fill:url(#pr-cylw)' + `;stroke:${v('drum3')};stroke-width:.8`); R(g, x - 10, 70, 20, 9, F('cont') + `;stroke:${v('cont3')};stroke-width:.7`, { rx: 2 }); }
  P(g, `M${DX0} 122 L${DX1 + 6} 142 V152 L${DX0} 132Z`, F('mach') + `;stroke:${v('mach3')};stroke-width:.9`);
  for (let x = DX0 + 8; x < DX1; x += 8) Ln(g, x, 123.5 + (x - DX0) * 0.176, x, 131 + (x - DX0) * 0.176, SK('mach3', 0.8));
  for (const x of [DX0 + 18, DX0 + 46, DX0 + 74]) arrowV(g, x, 140 + (x - DX0) * 0.176, TT + 26, { w: 1.8, s: 5, c: 'pclean' });
  P(g, `M${DX1 + 6} 146 L${DX1 + 34} 176`, SK('steel3', 5, 'stroke-linecap:round'));
  spoil(g, M, 556, 108, 46, 'gravel');
  for (let i = 0; i < 5; i++) { const c = C(g, DX1 + 36 + (i % 2) * 5, 180, 2.4, F('gravel') + `;stroke:${v('layer')};stroke-width:.5`); el('animate', { attributeName: 'cy', values: `178;${GY - 44}`, dur: '1.1s', begin: `${(-i * 0.22).toFixed(2)}s`, repeatCount: 'indefinite' }, c); }
  // ---------------- friss zagy: bentonitsiló (9), csigás adagoló, keverő (8), víz (10)
  const MX0 = 742, MX1 = 852, MT = 196;
  silo(g, M, 968, { w: 66, h: 196, band: 'slurry2' });
  P(g, `M962 ${GY - 30} L${MX1 - 22} ${MT - 12}`, SK('dark', 12.5, 'stroke-linecap:round')); P(g, `M962 ${GY - 30} L${MX1 - 22} ${MT - 12}`, SK('steel2', 10, 'stroke-linecap:round'));
  { const f = P(g, `M962 ${GY - 30} L${MX1 - 22} ${MT - 12}`, SK('steel3', 8, 'stroke-dasharray:2 7')); el('animate', { attributeName: 'stroke-dashoffset', from: '9', to: '0', dur: '0.7s', repeatCount: 'indefinite' }, f); }
  for (let i = 0; i < 4; i++) { const c = C(g, MX1 - 26 + (i % 2) * 4, MT - 6, 1.8, F('spacer')); el('animate', { attributeName: 'cy', values: `${MT - 8};${MT + 22}`, dur: '0.8s', begin: `${(-i * 0.2).toFixed(1)}s`, repeatCount: 'indefinite' }, c); }
  R(g, MX0, MT, MX1 - MX0, GY - MT, 'fill:url(#pr-cylw)' + `;stroke:${v('drum3')};stroke-width:1`, { rx: 3 });
  R(g, MX0 + 8, MT + 10, MX1 - MX0 - 16, GY - MT - 18, F('bore'), { rx: 2 }); slurry(g, MX0 + 9, MT + 24, MX1 - MX0 - 18, GY - MT - 33);
  R(g, MX0 + 34, MT - 22, 30, 14, F('cont') + `;stroke:${v('cont3')};stroke-width:.8`, { rx: 2 }); R(g, MX0 + 14, MT - 9, 70, 6, F('steel3'), { rx: 1 });
  Ln(g, MX0 + 49, MT - 4, MX0 + 49, GY - 22, SK('steel3', 2.6)); { const b = P(g, `M${MX0 + 30} ${GY - 22} h38`, SK('steel3', 4.4, 'stroke-linecap:round')); el('animate', { attributeName: 'd', values: `M${MX0 + 30} ${GY - 22} h38;M${MX0 + 44} ${GY - 22} h10;M${MX0 + 30} ${GY - 22} h38`, dur: '1.2s', repeatCount: 'indefinite' }, b); }
  P(g, `M${MX0 + 18} 120 V${MT + 4}`, SK('dark', 7.6, 'stroke-linecap:round')); P(g, `M${MX0 + 18} 120 V${MT + 4}`, SK('water', 5, 'stroke-linecap:round')); R(g, MX0 + 10, 136, 16, 7, F('acc'), { rx: 2 });
  for (let i = 0; i < 3; i++) { const c = C(g, MX0 + 18, MT + 8, 2, F('water')); el('animate', { attributeName: 'cy', values: `${MT + 6};${MT + 24}`, dur: '0.6s', begin: `${(-i * 0.2).toFixed(1)}s`, repeatCount: 'indefinite' }, c); }
  worker(g, 884, { GY, dir: 1, pose: 'stand' });
  // ---------------- csövek: talajjal terhelt zagy (2 → 3), tisztított zagy (4 → 5 → rés), friss zagy (8 → 7 → 4)
  Ln(g, 292, 90, 292, GY, SK('steel3', 3)); R(g, 285, 84, 14, 5, F('steel3'));
  pipe(g, `M${cx + 14} ${fy1 - 20} V98 Q${cx + 14} 84 ${cx + 28} 84 H${DX0 - 22} Q${DX0 - 8} 84 ${DX0 - 8} 98 V120`, DIRTY);
  pumpU(302, GY - 18);
  pipe(g, `M${TX0} ${GY - 22} H318`, CLEAN); pipe(g, `M286 ${GY - 18} H${x1 + 6} Q${x1 - 8} ${GY - 18} ${x1 - 8} ${GY - 6} V${GY + 16}`, CLEAN);
  pumpU(700, GY - 18);
  pipe(g, `M${MX0} ${GY - 22} H716`, CLEAN); pipe(g, `M686 ${GY - 18} H676 Q668 ${GY - 18} 668 ${GY - 30} V62 Q668 48 654 48 H${TX0 + 40} Q${TX0 + 26} 48 ${TX0 + 26} 62 V${TT + 22}`, CLEAN);
  const chev = (x, y, a) => { const c = g_(g, { transform: `translate(${x} ${y}) rotate(${a})` }); P(c, 'M-5 -6 L4 0 L-5 6', SK('pcase', 5.4, 'stroke-linecap:round;stroke-linejoin:round')); P(c, 'M-5 -6 L4 0 L-5 6', SK('pflow', 2.4, 'stroke-linecap:round;stroke-linejoin:round')); };
  chev(cx + 14, 190, -90); chev(330, 84, 0); chev(266, GY - 18, 180); chev(668, 140, -90); chev(540, 48, 180); chev(TX0 + 26, 112, 90); chev(728, GY - 22, 180);
  for (const [a, b, c, d] of [[150, wy, cx - 38, wy], [262, fy1 - 18, cx + 11, fy1 - 17]]) { Ln(g, a, b, c, d, SK('halo', 3.4, 'stroke-linecap:round')); Ln(g, a, b, c, d, SK('labline', 1.3)); C(g, c, d, 2.6, F('labline')); }
  // korlát és létra a tartályon
  for (let x = TX0 + 4; x <= TX0 + 84; x += 20) Ln(g, x, TT, x, TT - 16, SK('acc', 1.6));
  Ln(g, TX0 + 4, TT - 16, TX0 + 84, TT - 16, SK('acc', 2)); Ln(g, TX0 + 4, TT - 8, TX0 + 84, TT - 8, SK('acc', 1.2));
  // jelmagyarázat
  const lg = (x, col, t) => { P(g, `M${x} ${H - 18} h34`, SK('pcase', 9.6, 'stroke-linecap:round')); P(g, `M${x} ${H - 18} h34`, SK(col, 7, 'stroke-linecap:round')); tag(g, x + 44, H - 18, t, { fs: 12 }); };
  lg(330, DIRTY, L.dirty); lg(590, CLEAN, L.clean);
  tag(g, MX0 + 18, 108, L.water, { fs: 12, anchor: 'middle' });
  return [[1, 136, wy], [2, 276, fy1 - 18], [3, 580, 112], [4, 440, 222], [5, 302, GY - 52], [6, 610, GY - 26], [7, 700, GY - 52], [8, 824, 238], [9, 968, 108], [10, MX0 - 12, 150]];
}
