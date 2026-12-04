// 06 – Megtámasztó szerkezetek: fal-labor, horgony (részek, tervező, próbaterhelés), csőtámasz, top-down, passzív hátrahorgonyzás
import { register, shell, slider, seg, toggle, stat, verdict, svg, figure, clear, fmt, clamp, rad, loop, h, EN } from './core.js';
import { defineQuiz } from './ui.js';
import { stepper } from './ch_ducolas.js';
import { K, stage, autoRedraw, building } from './scene.js';

const txt = (p, x, y, t, cls = 't-lab', anchor = 'start', extra = {}) => {   // az a_b, a_{bc} jelölésből valódi alsó index lesz
  if (!/_/.test(String(t))) return svg('text', { x, y, class: cls, 'text-anchor': anchor, text: t, ...extra }, p);
  const el = svg('text', { x, y, class: cls, 'text-anchor': anchor, ...extra }, p); let dn = false;
  String(t).replace(/([^_]+)|_(\{[^}]*\}|[A-Za-z0-9]+)/g, (m, a, b) => { const ts = svg('tspan', a != null ? (dn ? { dy: -3 } : {}) : { dy: 3, 'font-size': '76%' }, el); ts.textContent = a != null ? a : b.replace(/[{}]/g, ''); dn = a == null; return ''; });
  return el;
};
const scrollBox = (p) => { const d = h('div', { class: 'mt-scroll' }); p.append(d); return d; }; // mobilon vízszintesen görgethető ábra
function arr(parent, x1, y1, x2, y2, cls = 'mt-ar-ink', w = 2, hd = 8) {
  const g = svg('g', { class: cls }, parent);
  const a = Math.atan2(y2 - y1, x2 - x1);
  svg('line', { x1, y1, x2: x2 - Math.cos(a) * hd * 0.8, y2: y2 - Math.sin(a) * hd * 0.8, 'stroke-width': w, 'stroke-linecap': 'round' }, g);
  svg('path', { d: `M${x2} ${y2} L${x2 - Math.cos(a - 0.45) * hd} ${y2 - Math.sin(a - 0.45) * hd} L${x2 - Math.cos(a + 0.45) * hd} ${y2 - Math.sin(a + 0.45) * hd} Z`, class: 'mt-ah' }, g);
  return g;
}
const P = (pts) => 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L ');

/* ---------------------------------------------------------------- paraméteres 3D-ablak: a megtam.html ?lab módja (a méreteket és a rajzelemeket üzenetben kapja) */
const camFit = (x0, x1, y0, y1, ax = 0.3, ay = 0.2, fov = 36) => {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, s = Math.max((x1 - x0) / 1.7, y1 - y0), d = (s / (2 * Math.tan(rad(fov / 2)))) * 1.1, n = Math.hypot(ax, ay, 1);
  return { pos: [cx + (d * ax) / n, Math.max(1.6, cy + (d * ay) / n), d / n], tgt: [cx, cy, 0], fov };
};
function lab3d(viz, mode, lab, name, q = '') {
  const box = h('div', { class: 'pz3d', style: 'position:relative;width:100%;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:#c9c2b4' });
  const load = h('div', { class: 'pz3d-load', style: 'position:absolute;inset:0;display:grid;place-items:center;font:600 14px/1.3 Inter,system-ui,sans-serif;color:#3b3833;text-align:center;padding:0 16px' }, '3D-jelenet betöltése…');
  box.append(load); viz.append(box);
  let fr = null, ready = false, last = null;
  const post = () => { if (ready && fr && fr.contentWindow && last) fr.contentWindow.postMessage({ type: 'pz', t: last.t, x: { lab: { gk: last.gk, par: last.par, items: last.items } } }, '*'); };
  addEventListener('message', (e) => { if (fr && e.source === fr.contentWindow && e.data && e.data.type === 'pz-ready') { ready = true; load.remove(); post(); } });
  const mount = () => { if (fr) return; fr = h('iframe', { src: `video/megtam.html?w&mode=${mode}&lab=${lab}&lang=${EN ? 'en' : 'hu'}&v=__VID_V__&t=0${q}`, title: name, loading: 'eager', style: 'position:absolute;inset:0;width:100%;height:100%;border:0;display:block' }); box.append(fr); };
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); mount(); } }, { rootMargin: '500px 0px' }); io.observe(box); } else mount();
  return { el: box, send(t, gk, par, items) { last = { t, gk, par, items }; post(); } };
}

/* ================================================================ 1. FAL-LABOR – statikai vázak */
// Rankine, száraz homogén szemcsés talaj, felszíni teher nélkül; nyomások kN/m², erők kN/m.
function bisect(f, a, b, n = 80) {
  let fa = f(a);
  for (let i = 0; i < n; i++) { const m = (a + b) / 2, fm = f(m); if ((fa <= 0) === (fm <= 0)) { a = m; fa = fm; } else b = m; }
  return (a + b) / 2;
}
/** Integrálás felülről: nyomásfüggvény (pozitív = a gödör felé) + pontszerű erők → nyíró- és nyomatéki ábra */
function integrate(Ltot, pfun, forces, N = 240) {
  const dz = Ltot / N, z = [], V = [], M = [];
  let v = 0, m = 0;
  const fs = forces.slice().sort((a, b) => a.z - b.z);
  let fi = 0;
  for (let i = 0; i <= N; i++) {
    const zi = i * dz;
    if (i > 0) {
      const zp = zi - dz;
      while (fi < fs.length && fs[fi].z <= zi + 1e-9) { m += v * (fs[fi].z - zp) * 0; v += fs[fi].F; fi++; }
      const q = (pfun(zp) + pfun(zi)) / 2;
      m += v * dz + q * dz * dz / 2;
      v += q * dz;
    } else { while (fi < fs.length && fs[fi].z <= 1e-9) { v += fs[fi].F; fi++; } }
    z.push(zi); V.push(v); M.push(m);
  }
  return { z, V, M };
}
/** Tartó lehajlása rugalmas ágyazással (VEM, EI = 1): w > 0 = a gödör felé. supports: merev megtámasztások mélységei; spring: rugók a gödör alatti szakaszon. */
function deflect(Ltot, H, load, supports, N = 60, lamK = 0.22) {
  const ne = N, nn = ne + 1, nd = 2 * nn, le = Ltot / ne;
  const K = Array.from({ length: nd }, () => new Float64Array(nd));
  const F = new Float64Array(nd);
  const k = [[12, 6 * le, -12, 6 * le], [6 * le, 4 * le * le, -6 * le, 2 * le * le], [-12, -6 * le, 12, -6 * le], [6 * le, 2 * le * le, -6 * le, 4 * le * le]].map((r) => r.map((v) => v / (le * le * le)));
  for (let e = 0; e < ne; e++) { const id = [2 * e, 2 * e + 1, 2 * e + 2, 2 * e + 3]; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) K[id[i]][id[j]] += k[i][j]; }
  const lam = lamK * H; const ks = 4 / Math.pow(lam, 4); // ágyazási modulus (relatív)
  for (let i = 0; i < nn; i++) {
    const z = i * le;
    const wgt = (i === 0 || i === nn - 1) ? le / 2 : le;
    F[2 * i] += load(z) * wgt;
    if (z > H) K[2 * i][2 * i] += ks * wgt * Math.min(1, (z - H) / (0.25 * H) + 0.15);
  }
  const fixed = new Set();
  for (const a of supports) { const i = Math.round(a / le); fixed.add(2 * i); }
  for (const d of fixed) { for (let j = 0; j < nd; j++) { K[d][j] = 0; K[j][d] = 0; } K[d][d] = 1; F[d] = 0; }
  // Gauss-elimináció
  const n = nd, A = K.map((r) => Array.from(r)), b = Array.from(F);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    const piv = A[c][c] || 1e-12;
    for (let r = c + 1; r < n; r++) { const f = A[r][c] / piv; if (!f) continue; for (let j = c; j < n; j++) A[r][j] -= f * A[c][j]; b[r] -= f * b[c]; }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = b[r]; for (let j = r + 1; j < n; j++) s -= A[r][j] * x[j]; x[r] = s / (A[r][r] || 1e-12); }
  const out = []; for (let i = 0; i < nn; i++) out.push([i * le, x[2 * i]]);
  return out;
}
/** támaszszintek mélysége: n ≥ 3 esetén egyenletesen a1 és (H − gap) között; n = 2 esetén a háromszintes kiosztás felső két szintje */
function supLevels(H, n, gap) {
  const a1 = Math.min(1.5, 0.22 * H), base = Math.max(3, n), aN = Math.min(Math.max(a1 + 0.5 * (base - 1), H - gap), Math.max(a1 + 0.3 * (base - 1), H - 0.5));
  const as = []; for (let i = 0; i < n; i++) as.push(a1 + (i * (aN - a1)) / (base - 1));
  return as;
}
function wallCalc(o) {
  const { type, phi, gam, H, eta } = o;
  const Ka = Math.tan(rad(45 - phi / 2)) ** 2, Kp = Math.tan(rad(45 + phi / 2)) ** 2, Kpd = Kp / eta;
  const res = { Ka, Kp, Kpd, supports: [], forces: [], T: [], peck: null };
  if (type === 'konzol') {
    const r = Math.cbrt(Kpd / Ka); const d0 = H / (r - 1); const d = 1.2 * d0;
    const R = 0.5 * Kpd * gam * d0 * d0 - 0.5 * Ka * gam * (H + d0) ** 2;
    res.d0 = d0; res.d = d; res.Lcalc = H + d0;
    res.p = (z) => Ka * gam * z - (z > H ? Kpd * gam * (z - H) : 0);
    res.forces = [{ z: H + d0, F: R, kind: 'C' }];
  } else if (type === 'egy-szabad') {
    const a = o.a;
    const f = (d) => 0.5 * Ka * gam * (H + d) ** 2 * ((2 / 3) * (H + d) - a) - 0.5 * Kpd * gam * d * d * (H + (2 / 3) * d - a);
    const d = bisect(f, 0.01, 4 * H);
    const T = 0.5 * Ka * gam * (H + d) ** 2 - 0.5 * Kpd * gam * d * d;
    res.d0 = d; res.d = d; res.Lcalc = H + d; res.T = [{ z: a, T }];
    res.p = (z) => Ka * gam * z - (z > H ? Kpd * gam * (z - H) : 0);
    res.forces = [{ z: a, F: -T, kind: 'T' }]; res.supports = [a];
  } else if (type === 'egy-befogott') {
    const a = o.a;
    const x = (Ka * H) / (Kpd - Ka);
    const zH = H + x;
    const net = (z) => Ka * gam * z - (z > H ? Kpd * gam * (z - H) : 0);
    // reakciók az egyenértékű tartón (horgony + nulla nyomatékú pont)
    let Fn = 0, Mn = 0; const n = 400;
    for (let i = 0; i < n; i++) { const z = (i + 0.5) * zH / n; const q = net(z) * zH / n; Fn += q; Mn += q * (zH - z); }
    const T = Mn / (zH - a); const R = Fn - T;
    const y = Math.sqrt((6 * Math.max(R, 0)) / ((Kpd - Ka) * gam));
    res.d0 = x + y; res.d = x + 1.2 * y; res.Lcalc = H + x + y; res.T = [{ z: a, T }]; res.x = x;
    res.p = net;
    const R2 = 0.5 * (Kpd - Ka) * gam * y * y - R; // a talppontbeli helyettesítő erő
    res.forces = [{ z: a, F: -T, kind: 'T' }, { z: H + x + y, F: R2, kind: 'C' }]; res.supports = [a];
  } else if (type === 'tobb-befogott') {
    // több szinten megtámasztott, befogott fal: a legalsó támasz alatt nagyobb szabad szakasz, a talp befogása is dolgozik
    const nL = o.nL, as = supLevels(H, nL, Math.min(4.5, Math.max(3.0, 0.35 * H)));
    const p = 0.65 * Ka * gam * H; // Peck-féle látszólagos talajnyomás a gödörfenékig
    const x = (Ka * H) / (Kpd - Ka), zH = H + x, aL = as[nL - 1];
    const net = (z) => (z <= H ? p : Ka * gam * z - Kpd * gam * (z - H));
    // Blum-féle egyenértékű tartó a legalsó támasz és a nulla nyomású pont között
    let Fn = 0, Mn = 0; const n = 400;
    for (let i = 0; i < n; i++) { const z = aL + ((i + 0.5) * (zH - aL)) / n; const q = (net(z) * (zH - aL)) / n; Fn += q; Mn += q * (z - aL); }
    const R = Mn / (zH - aL), Teq = Fn - R;
    const T = as.map((ai, i) => { const up = i === 0 ? ai : (ai - as[i - 1]) / 2; return { z: ai, T: i === nL - 1 ? p * up + Teq : p * (up + (as[i + 1] - ai) / 2) }; });
    const y = Math.sqrt((6 * Math.max(R, 0)) / ((Kpd - Ka) * gam));
    res.d0 = x + y; res.d = x + 1.2 * y; res.Lcalc = H + x + y; res.T = T; res.supports = as; res.peck = p; res.x = x;
    res.p = net;
    const R2 = 0.5 * (Kpd - Ka) * gam * y * y - R; // a talppontbeli helyettesítő erő
    res.forces = [...T.map((t) => ({ z: t.z, F: -t.T, kind: 'T' })), { z: H + x + y, F: R2, kind: 'C' }];
  } else {
    const nL = o.nL, as = supLevels(H, nL, Math.min(3.0, Math.max(2.0, 0.25 * H)));
    const p = 0.65 * Ka * gam * H; // Peck-féle látszólagos talajnyomás homokra
    const T = as.map((ai, i) => {
      const up = i === 0 ? ai : (ai - as[i - 1]) / 2;
      const dn = i === nL - 1 ? (H - ai) / 2 : (as[i + 1] - ai) / 2;
      return { z: ai, T: p * (up + dn) };
    });
    // befogás: nyomatéki egyensúly a legalsó támaszra (szabadon támaszkodó talp), Rankine az alsó támasz alatt
    const aL = as[nL - 1];
    const f = (d) => {
      let Mv = 0; const n = 200;
      for (let i = 0; i < n; i++) { const z = aL + (i + 0.5) * (H + d - aL) / n; Mv += Ka * gam * z * (z - aL) * (H + d - aL) / n; }
      let Mp = 0; for (let i = 0; i < n; i++) { const z = H + (i + 0.5) * d / n; Mp += Kpd * gam * (z - H) * (z - aL) * d / n; }
      return Mv - Mp;
    };
    const d = bisect(f, 0.01, 3 * H);
    res.d0 = d; res.d = d; res.Lcalc = H + d; res.T = T; res.supports = as; res.peck = p;
    res.p = (z) => (z <= H ? p : Ka * gam * z - Kpd * gam * (z - H));
    // a talajreakció a gödör alatt + a talppont a nyíróerő zárására
    res.forces = T.map((t) => ({ z: t.z, F: -t.T, kind: 'T' }));
  }
  res.Ltot = H + res.d;
  // nyomatéki ábra a számítási hosszon (a lezáró hibát a talpon helyettesítő erő veszi fel)
  let I = integrate(res.Lcalc, res.p, res.forces);
  const nE = I.z.length - 1, V0 = I.V[nE], M0 = I.M[nE];
  if (Math.abs(V0) > 1e-6 || Math.abs(M0) > 1e-6) {
    const Rb = -M0 / Math.max(0.01, res.Lcalc - H), Ct = -V0 - Rb;
    I = integrate(res.Lcalc, res.p, [...res.forces, { z: H, F: Rb, kind: 'R' }, { z: res.Lcalc, F: Ct, kind: 'R' }]);
  }
  res.I = I;
  let Mmax = 0; I.M.forEach((m) => { if (Math.abs(m) > Math.abs(Mmax)) Mmax = m; });
  res.Mmax = Mmax;
  return res;
}
register('fallabor', (root) => {
  const { ctrls, viz, out } = shell(root, { foot: '<b>Egyszerűsített, szemléltető számítás</b> – Rankine-féle talajnyomás (K<sub>a</sub>, K<sub>p</sub>), száraz homogén szemcsés talaj (γ = 19 kN/m³), felszíni teher és talajvíz nélkül; a passzív talajnyomást η = 1,35 · 1,4 = 1,89-cel osztjuk. Konzolos fal: Blum-módszer, d = 1,2·d₀. Egy szinten szabadon támaszkodó: nyomatéki egyensúly a horgonypontra. Egy szinten befogott: Blum-féle egyenértékű tartó, a talp alatti rész 1,2-szeresével. Több szint: Peck-féle 0,65·K<sub>a</sub>·γ·H látszólagos nyomás, a befogás a legalsó támaszra felírt egyensúlyból. Több szint, befogott: a legalsó támasz alatt Blum-féle egyenértékű tartó a nulla nyomású pontig, a talp alatti rész 1,2-szeresével. Az alakváltozás csak jelleg (rugalmasan ágyazott tartó, torzítva). <b>A fal ellenőrzése:</b> vasbeton résfal 1 m széles sávja, C30/37 beton (f<sub>cd</sub> = 20 N/mm²), B500B betonacél (f<sub>yd</sub> = 435 N/mm²), húzott vasalás Ø25/15 cm (A<sub>s</sub> = 3272 mm²/m), hasznos magasság d = h − 100 mm. M<sub>Ed</sub> = 1,35·M<sub>max</sub>; M<sub>Rd</sub> = A<sub>s</sub>·f<sub>yd</sub>·(d − x<sub>c</sub>/2), ahol x<sub>c</sub> = A<sub>s</sub>·f<sub>yd</sub> / (b·f<sub>cd</sub>). Csak tiszta hajlítás: a nyírást, a normálerőt, a repedéstágasságot, az építési fázisokat és a fal merevségének hatását nem vizsgáljuk.' });
  const sType = seg(ctrls, { label: 'Statikai váz', vert: true, options: [
    { v: 'konzol', t: 'a) Szabadon álló, befogott (konzolos)' },
    { v: 'egy-szabad', t: 'b) Egy szinten megtámasztott, szabadon támaszkodó' },
    { v: 'egy-befogott', t: 'c) Egy szinten megtámasztott, befogott' },
    { v: 'tobb', t: 'd) Több szinten megtámasztott, szabadon támaszkodó' },
    { v: 'tobb-befogott', t: 'e) Több szinten megtámasztott, befogott' },
  ], value: 'egy-szabad' });
  const sH = slider(ctrls, { label: 'Kiemelési mélység', sym: 'H', min: 2, max: 14, step: 0.5, value: 7, unit: 'm' });
  // a fal: vasbeton résfal – a vastagság a hajlítási ellenőrzéshez kell
  const sW = seg(ctrls, { label: 'Vasbeton résfal vastagsága', options: [{ v: 0.4, t: '40 cm' }, { v: 0.6, t: '60 cm' }, { v: 0.8, t: '80 cm' }], value: 0.6 });
  sW.el.append(h('span', { class: 'ctl-hint', html: 'C30/37 beton, B500B betonacél, húzott vasalás: Ø25/15 cm' }));
  const sPhi = slider(ctrls, { label: 'Belső súrlódási szög', sym: 'φ', min: 22, max: 40, step: 1, value: 32, unit: '°' });
  const sA = slider(ctrls, { label: 'Horgony / dúc szintje', sym: 'a', min: 0.5, max: 4, step: 0.1, value: 1.5, unit: 'm' });
  const sN = slider(ctrls, { label: 'Támaszszintek száma', sym: 'n', min: 2, max: 4, step: 1, value: 3 });
  const GAM = 19, ETA = 1.89; // rögzített: a talaj térfogatsúlya és a passzív oldali biztonság (1,35 · 1,4)
  ctrls.append(h('div', { class: 'ctl' }, h('span', { class: 'ctl-lab', html: 'Rögzített adatok' }), h('span', { class: 'ctl-hint', html: 'Térfogatsúly: γ = 19 kN/m³<br>Biztonság a passzív oldalon: η = 1,35 · 1,4 = 1,89 (Eurocode 7), K<sub>p,d</sub> = K<sub>p</sub> / η' })));
  const L3 = lab3d(viz, 'horgony', 'fal', 'Fal-labor: talajnyomás, befogás, nyomaték');
  const leg = h('div', { class: 'legend', html: '<span><i style="background:var(--mt-act)"></i>aktív talajnyomás</span><span><i style="background:var(--mt-pas)"></i>passzív talajellenállás (K<sub>p</sub>/η)</span><span><i style="background:var(--accent)"></i>megtámasztás</span><span><i style="background:transparent;border:1.5px dashed var(--bad)"></i>alakváltozás (torzítva)</span><span><i style="background:var(--mt-momc)"></i>nyomatéki ábra M(z)</span>' });
  viz.append(leg);
  for (const [k, v] of [['--mt-act', 'rgba(222,74,58,.75)'], ['--mt-pas', 'rgba(60,140,230,.8)'], ['--mt-momc', '#f0b429']]) leg.style.setProperty(k, v);
  leg.append(h('span', { html: '<i style="background:transparent;border:1.5px dashed #2f9e62"></i>a fal teherbírása (M<sub>Rd</sub> / 1,35)' }));
  viz.append(out); out.classList.add('in-viz'); // a kijelzők és az ítéletek közvetlenül az ábra alatt, a vezérlők melletti üres helyen
  const sKa = stat(out, { label: 'Aktív tényező K<sub>a</sub>', d: 3 });
  const sKp = stat(out, { label: 'Passzív tényező K<sub>p</sub>', d: 2 });
  const sD = stat(out, { label: 'Befogási mélység d', unit: 'm', d: 2 });
  const sL = stat(out, { label: 'Teljes falhossz', unit: 'm', d: 1 });
  const sT = stat(out, { label: 'Támaszerő összesen', unit: 'kN/m', d: 0 });
  const sM = stat(out, { label: 'Max. nyomaték', unit: 'kNm/m', d: 0 });
  const sMEd = stat(out, { label: 'Tervezési nyomaték M<sub>Ed</sub>', unit: 'kNm/m', d: 0 });
  const sMRd = stat(out, { label: 'Nyomatéki teherbírás M<sub>Rd</sub>', unit: 'kNm/m', d: 0 });
  const sUt = stat(out, { label: 'Kihasználtság', unit: '%', d: 0 });
  const vd = verdict(out); vd.el.style.gridColumn = '1 / -1';
  const vw = verdict(out); vw.el.style.gridColumn = '1 / -1';

  function draw() {
    const type = sType.v;
    sA.el.hidden = !(type === 'egy-szabad' || type === 'egy-befogott');
    sN.el.hidden = !(type === 'tobb' || type === 'tobb-befogott');
    // konzolos falnál 7 m-nél mélyebb kiemelés irreális: a csúszka ott megáll
    sH.input.max = type === 'konzol' ? 7 : 14;
    if (type === 'konzol') sH.set(Math.min(sH.v, 7), false);
    sA.input.max = Math.max(0.6, sH.v - 1).toFixed(1);
    if (sA.v > sH.v - 1) sA.set(Math.max(0.5, sH.v - 1), false);
    const H = sH.v;
    const r = wallCalc({ type, phi: sPhi.v, gam: GAM, H, eta: ETA, a: sA.v, nL: sN.v });
    // a résfal hajlítási ellenőrzése (1 m széles sáv): C30/37, B500B, Ø25/15 cm húzott vasalás, d = h − 100 mm
    const tw = sW.v, As = (Math.PI * 12.5 * 12.5) / 0.15, fcd = 30 / 1.5, fyd = 500 / 1.15, dEff = tw * 1000 - 100, xc = (As * fyd) / (1000 * fcd);
    const MRd = (As * fyd * (dEff - xc / 2)) / 1e6, MEd = 1.35 * Math.abs(r.Mmax), ut = MEd / MRd, wOk = ut <= 1;
    const Lt = r.Ltot, gam = GAM, zc = (z) => -Math.min(z, 34), xs = -tw, items = [];
    const pa = (z) => (r.peck != null && z <= H ? r.peck : r.Ka * gam * z);
    const ps = (0.36 * Math.max(Lt, 6)) / Math.max(r.Ka * gam * Lt, r.Kpd * gam * (r.Lcalc - H), r.peck || 0, 1); // a nyomásábrák léptéke (m / kPa)
    // aktív talajnyomás a megtámasztott oldalon (a fal felé mutat)
    const act = []; for (let i = 0; i <= 40; i++) { const z = (i / 40) * r.Lcalc; act.push([xs - pa(z) * ps, zc(z)]); }
    items.push({ k: 'poly', p: [[xs, 0], ...act, [xs, zc(r.Lcalc)]], f: 'rgba(222,74,58,.36)', s: '#ff7b6c', w: 3 });
    for (let z = Math.max(0.8, r.Lcalc / 9); z < r.Lcalc - 0.2; z += Math.max(0.8, r.Lcalc / 9)) if (pa(z) * ps > 0.6) items.push({ k: 'arr', a: [xs - pa(z) * ps, zc(z)], b: [xs - 0.06, zc(z)], s: '#ffc2ba', w: 3.5, hd: 18 });
    // passzív talajellenállás a gödör alatt
    const pas = []; for (let i = 0; i <= 30; i++) { const z = H + (i / 30) * (r.Lcalc - H); pas.push([r.Kpd * gam * (z - H) * ps, zc(z)]); }
    items.push({ k: 'poly', p: [[0, -H], ...pas, [0, zc(r.Lcalc)]], f: 'rgba(60,140,230,.4)', s: '#7dbcff', w: 3 });
    // támaszerők
    r.T.forEach((t, i) => items.push({ k: 'arr', a: [3.8, -t.z], b: [1.15, -t.z], s: '#ffb020', w: 7, hd: 26 }, { k: 'txt', p: [4.0, -t.z], al: 'left', size: 26, t: r.T.length > 1 ? `T_${i + 1} = ${fmt(t.T, 0)} kN/m` : `T = ${fmt(t.T, 0)} kN/m` }));
    // a Blum-féle helyettesítő erő és a 20 % többlet határa
    r.forces.filter((f) => f.kind === 'C').forEach((f) => items.push({ k: 'arr', a: [xs - 2.8, zc(f.z)], b: [xs - 0.05, zc(f.z)], s: '#ffffff', w: 6, hd: 24 }, { k: 'txt', p: [xs - 3.0, zc(f.z)], al: 'right', size: 25, t: 'C (Blum)' }));
    if (r.d > r.d0 + 0.01) items.push({ k: 'line', p: [[xs - 0.7, zc(r.Lcalc)], [0.7, zc(r.Lcalc)]], s: '#ffffff', w: 3, dash: [10, 8] });
    // alakváltozás (torzítva)
    const wd = deflect(Lt, H, pa, r.supports, 60, type === 'konzol' ? 0.075 : 0.22), wmax = Math.max(...wd.map((p) => Math.abs(p[1])), 1e-9), ws = 1.5 / wmax;
    items.push({ k: 'line', p: wd.map(([z, w]) => [0.14 + w * ws, zc(z)]), s: '#ff4a3a', w: 6, dash: [18, 13], halo: 1 });
    // méretek, feliratok
    items.push({ k: 'dim', a: [10.6, 0], b: [10.6, -H], t: `H = ${fmt(H, 1)} m`, size: 27 }, { k: 'dim', a: [10.6, -H], b: [10.6, zc(Lt)], t: `d = ${fmt(r.d, 1)} m`, size: 27 });
    items.push({ k: 'txt', p: [xs - 5.2, 1.1], t: 'megtámasztott talaj', size: 23 });
    // nyomatéki ábra külön táblán
    const xM = 17.0, mw = 2.5, MRk = MRd / 1.35, Mlim = MRk <= 1.3 * Math.abs(r.Mmax), Mabs = Math.max(...r.I.M.map(Math.abs), Mlim ? MRk : 0, 1), zE = r.I.z[r.I.z.length - 1], ax = 'rgba(255,255,255,.75)';
    items.push({ k: 'poly', p: [[xM - mw - 0.9, 2.5], [xM + mw + 0.9, 2.5], [xM + mw + 0.9, zc(Lt) - 0.7], [xM - mw - 0.9, zc(Lt) - 0.7]], f: 'rgba(20,24,29,.66)' });
    items.push({ k: 'line', p: [[xM, 0], [xM, zc(Lt)]], s: ax, w: 2.5 }, { k: 'line', p: [[xM - 0.35, 0], [xM + 0.35, 0]], s: ax, w: 2.5 }, { k: 'line', p: [[xM - 0.35, -H], [xM + 0.35, -H]], s: ax, w: 2.5 });
    items.push({ k: 'poly', p: [[xM, 0], ...r.I.z.map((z, i) => [xM + (r.I.M[i] / Mabs) * mw * 0.95, zc(z)]), [xM, zc(zE)]], f: wOk ? 'rgba(255,196,60,.62)' : 'rgba(235,70,55,.6)', s: wOk ? '#ffc43c' : '#ff5a4a', w: 3 });
    if (Mlim) for (const sg of [-1, 1]) items.push({ k: 'line', p: [[xM + (sg * MRk * mw * 0.95) / Mabs, 0.4], [xM + (sg * MRk * mw * 0.95) / Mabs, zc(Lt)]], s: wOk ? '#7be0a3' : '#ff8a7d', w: 3, dash: [12, 9] });
    items.push({ k: 'txt', p: [xM, 1.55], t: 'M(z)', size: 30, bare: 1 });
    items.push({ k: 'txt', p: [1.3, 1.75], al: 'left', size: 23, t: `vasbeton résfal · ${fmt(tw * 100, 0)} cm`, bd: wOk ? null : '#ff5a4a' });
    const iM = r.I.M.findIndex((m) => m === r.Mmax);
    if (iM >= 0) items.push({ k: 'txt', p: [xM + (r.Mmax / Mabs) * mw * 0.5, zc(r.I.z[iM])], t: `${fmt(Math.abs(r.Mmax), 0)}`, size: 26, bare: 1 });
    const hg = { D: H, toe: zc(Lt), rows: r.T.map((t) => -t.z), ang: 15, LF: 5, LB: 6.5, phi: sPhi.v, dw: tw, pr: tw / 2, capW: tw + 0.25 };
    L3.send(5, JSON.stringify(hg), { hg, cam: camFit(-Math.max(12.8, 0.8 + 0.36 * Math.max(Lt, 6) + 1.6), 21.2, zc(Lt) - 1.5, 3.2) }, items);
    // kijelzők
    sKa.set(r.Ka); sKp.set(r.Kp);
    sD.set(r.d, r.d > 1.5 * H ? 'warn' : null);
    sL.set(Lt);
    const Tsum = r.T.reduce((s, t) => s + t.T, 0);
    sT.set(Tsum, null, type === 'konzol' ? '–' : null);
    sM.set(Math.abs(r.Mmax));
    let st = 'ok', title = '', msg = '';
    if (type === 'konzol') {
      if (H > 6) { st = 'bad'; title = 'Túl mély a konzolos falhoz'; msg = 'A befogott falak egyéb megtámasztás nélkül csak pár méteres (max. 4–6 m) kiemelésig állékonyak. Kell horgony, dúc vagy födém!'; }
      else if (H > 4) { st = 'warn'; title = 'A konzolos határ közelében'; msg = 'Konzolosan max. 4–6 m – és csak akkor, ha közvetlenül mellette nincs építmény. Nézd meg, mennyit csökken a befogás és a nyomaték egy horgonnyal!'; }
      else { title = 'Konzolos fal'; msg = `A fal a passzív talajellenállás révén befogott; a talp körül fordul el (C pont). d = 1,2·d₀ = ${fmt(r.d, 1)} m.`; }
    } else if (type === 'egy-szabad') { title = 'Szabadon támaszkodó talp'; msg = 'Rövidebb fal, de nagyobb mezőnyomaték: a talp kissé elmozdulhat, a fal „két támaszú tartóként” dolgozik (horgony + passzív talajellenállás).'; }
    else if (type === 'egy-befogott') { title = 'Befogott talp'; msg = `Hosszabb fal, de kisebb mezőnyomaték: a talp befogása negatív nyomatékot ébreszt. A nulla nyomatékú pont kb. ${fmt(r.x, 2)} m-rel a gödör alja alatt van.`; }
    else if (type === 'tobb-befogott') { title = 'Többtámaszú, befogott fal'; msg = `Mélyebb gödörnél a legalsó támasz alatt nagyobb szakasz marad szabadon: itt a befogás is dolgozik, a gödör alja alatt befogási nyomaték alakul ki. A nulla nyomatékú pont kb. ${fmt(r.x, 2)} m-rel a gödör alja alatt van – a fal hosszabb, a legalsó mező nyomatéka kisebb.`; }
    else { title = 'Határozatlan, többtámaszú tartó'; msg = 'Mély gödörnél több szinten kell megtámasztani: a támaszerők itt a Peck-féle látszólagos talajnyomásból, hatásterület alapján adódnak – a valódi eloszlás az építési fázisoktól is függ.'; }
    vd.set(st, title, msg);
    // a fal megfelelősége hajlításra
    sMEd.set(MEd); sMRd.set(MRd); sUt.set(ut * 100, wOk ? (ut > 0.9 ? 'warn' : 'ok') : 'bad');
    const cm = fmt(tw * 100, 0);
    if (wOk) vw.set('ok', `A ${cm} cm-es résfal hajlításra megfelel`, `M<sub>Ed</sub> = 1,35 · ${fmt(Math.abs(r.Mmax), 0)} = ${fmt(MEd, 0)} kNm/m ≤ M<sub>Rd</sub> = ${fmt(MRd, 0)} kNm/m (kihasználtság: ${fmt(ut * 100, 0)} %).`);
    else vw.set('bad', `A ${cm} cm-es résfal hajlításra nem felel meg`, `M<sub>Ed</sub> = 1,35 · ${fmt(Math.abs(r.Mmax), 0)} = ${fmt(MEd, 0)} kNm/m > M<sub>Rd</sub> = ${fmt(MRd, 0)} kNm/m (kihasználtság: ${fmt(ut * 100, 0)} %). Vastagabb fal, erősebb vasalás vagy több megtámasztási szint kell.`);
  }
  [sType, sH, sPhi, sA, sN, sW].forEach((s) => s.on(draw));
  draw();
});

/* ================================================================ 2. A talajhorgony részei */
const PARTS = {
  fej: { t: 'Horgonyfej', d: 'Az erőt a falról a horgonyra a horgonyfejen keresztül adjuk át. A falra alátét (teherelosztó lemez) kerül, ez adja meg a horgony irányát; a pászmákat az ékes horgonytárcsában kúpos ékek rögzítik.' },
  heveder: { t: 'Fal és heveder (mellgerenda)', d: 'Egy horgony több falelemet (cölöpöt, szádpallót, résfalpanelt) támaszt meg a teherelosztó heveder, mellgerenda mentén.' },
  szabad: { t: 'Szabad szakasz (horgonyszár)', d: 'Elmozdulást biztosít, nincs erőátadás a talajra: közvetíti az erőt a fej és a befogott szakasz között. Nagy szilárdságú Dywidag-rúd vagy leggyakrabban acélpászmák, védőcsőben; a furatot cementhabarccsal töltik ki. Legalább 4 m.' },
  csuszo: { t: 'Aktív csúszólap', d: 'A megtámasztott talajtömeg lehetséges csúszólapja. A befogott szakasznak ezen túl kell kezdődnie – különben a horgony a mozgó talajtömeggel együtt mozdulna.' },
  befogott: { t: 'Befogott (injektált) szakasz', d: 'Itt történik az erőátadás: az injektált test köpenymenti nyírással adja át az erőt a talajnak. Jellemzően 4–9 m hosszú, túlnyúlik az aktív csúszólapon.' },
  paszma: { t: 'Pászmák, távtartók', d: 'Jellemzően 3–7 pászma (a felveendő erő függvényében). Egy Ø15,7 mm-es pászma szakítóereje kb. 279 kN (≈ 28 t) – öt ilyen már több mint 100 t-t bír. A befogott szakaszon távtartók tartják szét őket.' },
  mandzsetta: { t: 'Mandzsettás injektálócső', d: 'A pászmák mellett végigfutó, szelepes (mandzsettás) cső: ezen át történik a nagy nyomású (utó)injektálás, amely szétrepeszti és kiszélesíti az elsődleges habarcstestet.' },
};
register('horgonyreszek', (root) => {
  const { ctrls, viz } = shell(root, { out: false });
  const sP = seg(ctrls, { label: 'Részek', vert: true, options: Object.entries(PARTS).map(([v, o]) => ({ v, t: o.t })), value: 'fej' });
  const info = h('div', { class: 'verdict' });
  const W = 760, HH = 344;
  const fig = figure(scrollBox(viz), W, HH);
  viz.append(info);
  let tt = 0;
  function draw() {
    const sel = sP.v;
    const St = stage(fig, { W, H: HH, GY: -3, layers: [{ k: 'clay', y: -3 }], plain: true });
    const g = St.g, { F, SK, R: Rc, P: Pp, C: Cc, Ln, v, pts } = K;
    const grp = (k) => {
      const e = K.g_(g, { class: 'mt-part' + (sel === k ? ' mt-sel' : '') });
      e.setAttribute('tabindex', 0); e.setAttribute('role', 'button'); e.setAttribute('aria-label', PARTS[k].t);
      e.addEventListener('click', () => sP.set(k)); e.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') sP.set(k); });
      return e;
    };
    // munkagödör a fal előtt
    K.pit(g, St.M, -4, 84, HH + 6);
    // geometria: a horgony tengelye a heveder külső síkjától
    const ax = 54, ay = 122, ang = 17, Lw = 52 / Math.cos(rad(ang)), Lf = 330, Lb = 300;
    const A = K.axis(ax, ay, ang, 1);
    // csúszólap
    const gc = grp('csuszo');
    Ln(gc, 122, HH, 336, 0, SK('push', 2.2, 'stroke-dasharray:9 6'));
    Pp(gc, `M104 ${HH} L122 ${HH} L336 0 L104 0Z`, F('push', 0.07));
    // furat a szabad szakaszon (cementhabarccsal kitöltve) + befogott, injektált habarcstest
    const gb = grp('befogott');
    const up = [], dn = [];
    for (let i = 0; i <= 26; i++) { const u = Lf + (i / 26) * Lb, e = i === 0 || i === 26 ? 0.55 : 1; up.push(A(u, -(15 + Math.sin(i * 1.7) * 3.4) * e)); dn.unshift(A(u, (15 + Math.cos(i * 1.3) * 3.4) * e)); }
    Pp(gb, `M${pts(...up, ...dn)}Z`, F('grout2') + `;stroke:${v('concedge')};stroke-width:1.2;stroke-linejoin:round`);
    Pp(gb, `M${pts(...up, ...dn)}Z`, 'fill:url(#pr-p-conc)');
    for (let i = 0; i < 7; i++) for (const sg of [-1, 1]) { const [x1, y1] = A(Lf + 30 + i * 38, sg * 26), [x2, y2] = A(Lf + 12 + i * 38, sg * 26); arr(gb, x1, y1, x2, y2, 'mt-ar-shear', 1.5, 5.5); }
    // szabad szakasz: furat + védőcső
    const gs = grp('szabad');
    Pp(gs, `M${pts(A(Lw, -10), A(Lf + 4, -10), A(Lf + 4, 10), A(Lw, 10))}Z`, F('grout1', 0.8) + `;stroke:${v('concedge')};stroke-width:.8`);
    Pp(gs, `M${pts(A(Lw - 20, -6), A(Lf, -6), A(Lf, 6), A(Lw - 20, 6))}Z`, F('dark2') + `;stroke:${v('dark')};stroke-width:.8`);
    Pp(gs, `M${pts(A(Lw - 18, -3.6), A(Lf - 2, -3.6))}`, SK('halo', 1.3, 'opacity:.3'));
    // pászmák (a védőcsőben együtt futnak, a befogott szakaszon a távtartók szétnyitják őket) – a fejen túlnyúlnak
    const gp = grp('paszma');
    for (const o of [-1, 0, 1]) {
      const q = [A(-56, o * 6.5), A(-16, o * 6.5), A(Lw - 22, o * 3), A(Lf, o * 3)];
      for (let i = 0; i < 6; i++) { q.push(A(Lf + 22 + i * 50, o * 8.5)); q.push(A(Lf + 47 + i * 50, o * 2.2)); }
      q.pop(); q.push(A(Lf + Lb - 8, o * 1.5));
      Pp(gp, `M${pts(...q)}`, SK('steel3', 3.2, 'stroke-linejoin:round;stroke-linecap:round'));
      Pp(gp, `M${pts(...q)}`, SK('steel1', 1.5, 'stroke-linejoin:round;stroke-linecap:round;stroke-dasharray:3.4 1.6'));
    }
    for (let i = 0; i < 6; i++) { const [x, y] = A(Lf + 22 + i * 50, 0); Cc(gp, x, y, 4.6, F('spacer') + `;stroke:${v('dark2')};stroke-width:.8`); }
    // mandzsettás injektálócső a pászmák alatt
    const gm = grp('mandzsetta');
    Pp(gm, `M${pts(A(Lw - 26, 12.5), A(Lf, 12.5), A(Lf + Lb - 10, 11))}`, SK('hose', 3.4, 'stroke-linecap:round;stroke-linejoin:round'));
    for (let i = 0; i < 6; i++) {
      const [x, y] = A(Lf + 16 + i * 48, 11.8);
      Pp(gm, `M${pts(A(Lf + 10 + i * 48, 9.4), A(Lf + 22 + i * 48, 9.4), A(Lf + 22 + i * 48, 14.2), A(Lf + 10 + i * 48, 14.2))}Z`, F('acc') + `;stroke:${v('dark2')};stroke-width:.6`);
      if (sel === 'mandzsetta') { const ph = (tt + i * 0.17) % 1; Cc(gm, x, y + 4 + ph * 15, 2.6, F('grout1', 1 - ph) + `;stroke:${v('concedge')};stroke-width:.5;stroke-opacity:${(1 - ph).toFixed(2)}`); }
    }
    // fal (vasbeton) és heveder: két U-szelvény, közte megy át a horgony
    const gw = grp('heveder');
    K.wallS(gw, 94, -6, HH + 6, { t: 20 });
    Pp(gw, `M${pts(A(Lw - 30, -7.5), A(Lw + 2, -7.5), A(Lw + 2, 7.5), A(Lw - 30, 7.5))}Z`, F('dark2'));
    for (const [y, d] of [[ay - 36, 1], [ay + 12, -1]]) {
      Rc(gw, 56, y, 28, 24, 'fill:url(#pr-cylh)' + `;stroke:${v('steel3')};stroke-width:1`);
      Pp(gw, d > 0 ? `M56 ${y} h28 v4 h-22 v16 h22 v4 h-28Z` : `M56 ${y} h28 v4 h-22 v16 h22 v4 h-28Z`, F('steel2') + `;stroke:${v('steel3')};stroke-width:.9`);
    }
    for (const y of [ay - 46, ay + 40]) { Rc(gw, 76, y, 8, 5, F('steel3')); Rc(gw, 70, y + 0.8, 6, 3.4, F('dark2')); }
    // horgonyfej: iránybeállító (ék alakú) alátét, teherelosztó lemez, ékes horgonytárcsa a kúpos ékekkel
    const gf = grp('fej');
    Pp(gf, `M56 ${ay - 26} L56 ${ay + 26} L${pts(A(-9, 23), A(-9, -23))}Z`, F('steel3') + `;stroke:${v('dark')};stroke-width:.8`);
    Pp(gf, `M${pts(A(-9, -25), A(-15, -25), A(-15, 25), A(-9, 25))}Z`, F('steel2') + `;stroke:${v('dark')};stroke-width:.8`);
    Pp(gf, `M${pts(A(-15, -15), A(-34, -15), A(-34, 15), A(-15, 15))}Z`, 'fill:url(#pr-cylh)' + `;stroke:${v('dark')};stroke-width:.9`);
    for (const o of [-1, 0, 1]) Pp(gf, `M${pts(A(-30, o * 6.5 - 3.4), A(-41, o * 6.5 - 2), A(-41, o * 6.5 + 2), A(-30, o * 6.5 + 3.4))}Z`, F('acc') + `;stroke:${v('dark2')};stroke-width:.6`);
    // erő: a talajnyomást a fal a hevederen át adja a horgonyra
    arr(St.ov, 168, 46, 108, 46, 'mt-ar-acc', 2.6, 9);
    St.txt(174, 50, 'talajnyomás → fal → horgony', { fs: 11, b: true });
    // feliratok
    St.tag(6, HH - 12, 'munkagödör', { fs: 10 });
    St.tag(...A(-34, -34), EN ? 'anchor head' : 'horgonyfej', { fs: 10.5, anchor: 'middle' });
    St.txt(308, 20, 'aktív csúszólap', { anchor: 'end', c: 'push', b: true });
    { const [x, y] = A((Lw + Lf) / 2, -22); St.txt(x, y, 'szabad szakasz ≥ 4 m', { anchor: 'middle', b: true }); }
    { const [x, y] = A(Lf + Lb / 2, 50); St.txt(x, y, 'befogott szakasz 4–9 m', { anchor: 'middle', b: true }); }
    const p = PARTS[sel];
    info.innerHTML = `<b>${p.t}</b><p class="small" style="margin:6px 0 0">${p.d}</p>`;
  }
  sP.on(draw); draw(); autoRedraw(fig, draw);
  loop(fig, (t) => { tt = t; if (sP.v === 'mandzsetta') draw(); });
});

/* ================================================================ 3. Horgonytervező */
register('horgonytervezo', (root) => {
  const { ctrls, viz, out } = shell(root, { foot: 'A csúszólapot a gödör aljától, 45° + φ/2 hajlással rajzoljuk (egyszerűsítés). A szabad szakasznak a csúszólapon túl még legalább max(1,5 m; H/5) távolságra kell nyúlnia, és legalább 4 m-nek kell lennie. Szemléltető – a tényleges hosszat a kihúzódási teherbírás és a mély csúszólap (Kranz) vizsgálata adja.' });
  const sH = slider(ctrls, { label: 'Kiemelési mélység', sym: 'H', min: 4, max: 20, step: 0.5, value: 10, unit: 'm' });
  const sA = slider(ctrls, { label: 'Horgonysor mélysége', sym: 'a', min: 1, max: 8, step: 0.1, value: 2.5, unit: 'm' });
  const sAl = slider(ctrls, { label: 'Hajlásszög', sym: 'α', min: 10, max: 35, step: 1, value: 20, unit: '°', hint: 'Jellemzően 15–30° a vízszinteshez.' });
  const sPhi = slider(ctrls, { label: 'Belső súrlódási szög', sym: 'φ', min: 22, max: 40, step: 1, value: 30, unit: '°' });
  const sLb = slider(ctrls, { label: 'Befogott szakasz', sym: 'L<sub>b</sub>', min: 3, max: 12, step: 0.5, value: 7, unit: 'm', hint: 'Jellemzően 4–9 m.' });
  const sP = slider(ctrls, { label: 'Telekhatár a faltól', min: 0, max: 20, step: 0.5, value: 4, unit: 'm' });
  const tB = toggle(ctrls, { label: 'Szomszéd épület pincével (−3,5 m)', value: true });
  const L3 = lab3d(viz, 'horgony', 'terv', 'Horgonytervező');
  const sLf = stat(out, { label: 'Szükséges szabad szakasz', unit: 'm', d: 1 });
  const sL = stat(out, { label: 'Teljes horgonyhossz', unit: 'm', d: 1 });
  const sR = stat(out, { label: 'Vízszintes kinyúlás', unit: 'm', d: 1 });
  const sO = stat(out, { label: 'A szomszéd telek alatt', unit: 'm', d: 1 });
  const sZ = stat(out, { label: 'A horgonyvég mélysége', unit: 'm', d: 1 });
  const vd = verdict(out); vd.el.style.gridColumn = '1 / -1';
  function draw() {
    sA.input.max = Math.max(1.2, sH.v - 1).toFixed(1); if (sA.v > sH.v - 1) sA.set(sH.v - 1, false);
    const H = sH.v, a = sA.v, al = rad(sAl.v), phi = sPhi.v, Lb = sLb.v;
    const th = rad(45 + phi / 2);
    // a csúszólap: x_s(z) = (H - z)/tan(th) a faltól; a horgonyirány: x = u cos al, z = a + u sin al
    const uS = (H - a) / (Math.tan(th) * Math.cos(al) + Math.sin(al)); // metszéspont a horgonytengely mentén
    const margin = Math.max(1.5, H / 5);
    const LfReq = Math.max(4, uS + margin);
    const L = LfReq + Lb;
    const R = L * Math.cos(al), zEnd = a + L * Math.sin(al);
    const over = R - sP.v;
    const cl = Math.cos(al), sl = Math.sin(al), xr = -0.4, AP = (u) => [xr - u * cl, -a - u * sl], Pd = sP.v, xp = xr - Pd, yB = -Math.max(H + 3.2, zEnd + 1.6);
    const bx1 = xp - 0.8, bx0 = bx1 - 14, bOn = tB.v && bx1 - bx0 > 3, items = [];
    let hit = false, uHit = 0;
    if (tB.v) for (let u = 0; u <= L; u += 0.1) { const x = u * cl, z = a + u * sl; if (x >= Pd + 0.8 && x <= Pd + 14.8 && z <= 3.5 + 0.3) { hit = true; uHit = u; break; } }
    // telekhatár + szomszéd
    items.push({ k: 'line', p: [[xp, bOn ? 11.5 : 4.5], [xp, yB + 0.3]], s: '#ffb020', w: 5, dash: [20, 13], halo: 1 });
    items.push({ k: 'txt', p: [xp, yB + 1.1], t: 'telekhatár', al: 'left', dx: 14, size: 24, c: '#1b1e22', bg: 'rgba(255,176,32,.95)' }, { k: 'txt', p: [xp, yB + 1.1], t: '← szomszéd telek', al: 'right', dx: -14, size: 24 });
    if (bOn) items.push({ k: 'txt', p: [(bx0 + bx1) / 2, -1.9], t: 'pince', size: 24 });
    // csúszólap
    items.push({ k: 'line', p: [[xr, -H], [xr - H / Math.tan(th), 0]], s: '#ff5a4a', w: 5, dash: [22, 15], halo: 1 });
    items.push({ k: 'txt', p: [xr - H / Math.tan(th), 0], t: `csúszólap (${fmt(45 + phi / 2, 0)}°)`, dy: -40, size: 24, c: '#ffc2ba' });
    // csúszólap-metszés, ráhagyás, szakaszhosszak
    items.push({ k: 'dot', p: AP(uS), r: 11 });
    items.push({ k: 'txt', p: AP((uS + LfReq) / 2), t: `+${fmt(LfReq - uS, 1)} m`, dy: -40, size: 25, bare: 1, c: '#ffc2ba' });
    items.push({ k: 'txt', p: AP(LfReq * 0.45), t: `L_f = ${fmt(LfReq, 1)} m`, dy: 48, size: 26 }, { k: 'txt', p: AP(LfReq + Lb / 2), t: `L_b = ${fmt(Lb, 1)} m`, dy: 58, size: 26 });
    if (hit) items.push({ k: 'ring', p: AP(uHit + 0.5), r: 40, w: 8 });
    items.push({ k: 'dim', a: [5.4, 0], b: [5.4, -H], t: `H = ${fmt(H, 1)} m`, dx: 94, size: 27 });
    const hg = { D: H, toe: -(H + 2.5), rows: [-a], ang: sAl.v, LF: LfReq + 0.4 / cl, LB: Lb, phi };
    const bld = bOn ? { x0: bx0, x1: bx1, fl: 3, base: 3.5 } : null;
    L3.send(5, JSON.stringify([hg, bld]), { hg, bld, cam: camFit(xr - Math.max(R + 2.5, Pd + 7), 8.5, yB, bOn ? 7.5 : 3.4) }, items);
    // kijelzők
    sLf.set(LfReq, LfReq === 4 ? null : null);
    sL.set(L, L > 30 ? 'bad' : L > 25 ? 'warn' : 'ok');
    sR.set(R);
    sO.set(Math.max(0, over), over > 0 ? 'warn' : 'ok', over > 0 ? null : 'nem nyúlik át');
    sZ.set(zEnd);
    const msgs = [];
    let st = 'ok';
    if (L > 30) { st = 'bad'; msgs.push('A horgony hosszabb 30 m-nél – legfeljebb 25–30 m-es horgonyok készülnek. Több horgonysor vagy más megtámasztás kell.'); }
    else if (L > 25) { st = 'warn'; msgs.push('25 m feletti horgonyhossz – a gyakorlati határ közelében.'); }
    if (Lb < 4 || Lb > 9) { st = st === 'bad' ? st : 'warn'; msgs.push('A befogott szakasz jellemzően 4–9 m; 9 m felett már alig nő a teherbírás.'); }
    if (sAl.v < 15 || sAl.v > 30) { st = st === 'bad' ? st : 'warn'; msgs.push('A horgonyok a vízszintessel jellemzően 15–30°-os szöget zárnak be.'); }
    if (hit) { st = 'bad'; msgs.push('A horgony beleütközik a szomszéd pincéjébe! Meredekebb horgony, mélyebb horgonysor – vagy csőtámasz kell.'); }
    if (over > 0) msgs.push(`A horgony ${fmt(over, 1)} m-rel a szomszéd telek alá nyúlik – jogi kérdés (tulajdonosi hozzájárulás), és meglévő műtárgyakba ütközhet.`);
    vd.set(st, st === 'ok' ? (over > 0 ? 'Geometriailag rendben' : 'Rendben') : st === 'warn' ? 'Figyelem' : 'Így nem jó', msgs.length ? '<ul class="mt-ul">' + msgs.map((m) => `<li>${m}</li>`).join('') + '</ul>' : 'A befogott szakasz a csúszólapon túl kezdődik, és a horgony a saját telken marad.');
  }
  [sH, sA, sAl, sPhi, sLb, sP, tB].forEach((s) => s.on(draw));
  draw();
});

/* ================================================================ 4. Próbaterhelés és lekötés */
register('horgonyproba', (root) => {
  const { ctrls, viz, out } = shell(root, { foot: 'Szemléltető diagram: a rugalmas megnyúlás Δ = P·L<sub>app</sub>/(E·A), ahol L<sub>app</sub> ≈ L<sub>f</sub> + L<sub>b</sub>/2, E = 195 GPa, A = n·150 mm² (Ø15,7 mm-es pászma, f<sub>pk</sub> = 1860 MPa → 279 kN/pászma). A terhelési lépcsők az EN ISO 22477-5 ciklikus vizsgálatához hasonlóak; a próbaterhelés itt 1,25·T<sub>d</sub> (a nemzeti előírások 1,1–1,5 között változnak). A maradó elmozdulás és a kúszás becsült érték.' });
  const sN = slider(ctrls, { label: 'Pászmák száma', sym: 'n', min: 3, max: 7, step: 1, value: 5 });
  const sLf = slider(ctrls, { label: 'Szabad szakasz', sym: 'L<sub>f</sub>', min: 4, max: 20, step: 0.5, value: 9, unit: 'm' });
  const sLb = slider(ctrls, { label: 'Befogott szakasz', sym: 'L<sub>b</sub>', min: 4, max: 9, step: 0.5, value: 7, unit: 'm' });
  const sTd = slider(ctrls, { label: 'Tervezett horgonyerő', sym: 'T<sub>d</sub>', min: 200, max: 1200, step: 10, value: 600, unit: 'kN' });
  const sLo = slider(ctrls, { label: 'Lekötés a tervezett erő', min: 80, max: 90, step: 1, value: 85, unit: '%-ára', hint: 'Jellemzően 80–90%.' });
  const bGo = h('button', { type: 'button', class: 'btn btn-line btn-sm' }, '▶ Próbaterhelés indítása');
  ctrls.append(bGo);
  const W = 760, HH = 380;
  const L3 = lab3d(viz, 'horgony', 'proba', 'Horgony próbaterhelése', '&cam=5.6,-0.9,6.6,0.9,-2.15,-0.5,34');
  const fig = figure(scrollBox(viz), W, HH);
  const g = svg('g', {}, fig);
  const sPp = stat(out, { label: 'Próbaterhelés P<sub>p</sub>', unit: 'kN', d: 0 });
  const sU = stat(out, { label: 'Pászmák kihasználtsága P<sub>p</sub>/F<sub>pk</sub>', unit: '%', d: 0 });
  const sDe = stat(out, { label: 'Rugalmas megnyúlás P<sub>p</sub>-nél', unit: 'mm', d: 1 });
  const sLk = stat(out, { label: 'Lekötési erő', unit: 'kN', d: 0 });
  let prog = 1, anim = false, t0 = 0;
  const seq = [0.1, 0.4, 0.1, 0.55, 0.1, 0.7, 0.1, 0.85, 0.1, 1.0, 1.0, 0.1, -1];
  function path() {
    const n = sN.v, A = n * 150, E = 195000, Td = sTd.v, Pp = 1.25 * Td, Lapp = (sLf.v + sLb.v / 2) * 1000;
    const de = (P) => (P * 1000 * Lapp) / (E * A);
    const el = (P) => de(P) - de(0.1 * Pp);                 // rugalmas rész a 0,1·Pp alapterheléstől
    const dp = (f) => 0.11 * el(Pp) * f * f;                // maradó elmozdulás a csúcsterhelés függvényében (becslés)
    const pts = [[0, 0.1 * Pp]]; let hold = 0, peakPrev = 0.1;
    const peaks = [0.4, 0.55, 0.7, 0.85, 1.0];
    for (const f of peaks) {
      const d0 = dp(peakPrev), d1 = dp(f);
      for (let k = 1; k <= 14; k++) { const P = Pp * (0.1 + (f - 0.1) * k / 14); const r = (P - 0.1 * Pp) / ((f - 0.1) * Pp); pts.push([d0 + el(P) + (d1 - d0) * r * r, P]); }
      if (f === 1.0) { const last = pts[pts.length - 1]; for (let k = 1; k <= 8; k++) pts.push([last[0] + 1.2 * Math.log10(1 + k), Pp]); hold = pts.length - 1; }
      const cr = f === 1.0 ? 1.2 * Math.log10(9) : 0;
      for (let k = 1; k <= 10; k++) { const P = Pp * (f - (f - 0.1) * k / 10); pts.push([d1 + cr + el(P), P]); }
      peakPrev = f;
    }
    const base = pts[pts.length - 1][0], Plo = (sLo.v / 100) * Td;
    for (let k = 1; k <= 10; k++) { const P = 0.1 * Pp + (Plo - 0.1 * Pp) * k / 10; pts.push([base + el(P), P]); }
    return { pts, Pp, hold, de: el(Pp), Fpk: n * 279 };
  }
  function draw() {
    clear(g);
    const D = path();
    const x0 = 70, y0 = HH - 46, w = W - 110, hh = HH - 90;
    const xmax = Math.max(...D.pts.map((p) => p[0])) * 1.15 + 1;
    const ymax = Math.max(D.Pp * 1.1, D.Fpk * 0.85);
    const X = (v) => x0 + (v / xmax) * w, Y = (v) => y0 - (v / ymax) * hh;
    // rács
    for (let i = 0; i <= 5; i++) { const v = (ymax / 5) * i; svg('line', { x1: x0, y1: Y(v), x2: x0 + w, y2: Y(v), class: 'grid' }, g); txt(g, x0 - 6, Y(v) + 4, fmt(v, 0), 't-sm', 'end'); }
    for (let i = 0; i <= 5; i++) { const v = (xmax / 5) * i; svg('line', { x1: X(v), y1: y0, x2: X(v), y2: y0 - hh, class: 'grid' }, g); txt(g, X(v), y0 + 16, fmt(v, 0), 't-sm', 'middle'); }
    txt(g, x0 + w, y0 + 34, 'fejelmozdulás [mm]', 't-sm', 'end');
    txt(g, x0 - 50, y0 - hh - 12, 'P [kN]', 't-sm');
    // határvonalak
    const l80 = 0.8 * D.Fpk;
    if (l80 < ymax) { svg('line', { x1: x0, y1: Y(l80), x2: x0 + w, y2: Y(l80), class: 's-bad', 'stroke-dasharray': '6 5', 'stroke-width': 1.2 }, g); txt(g, x0 + w - 4, Y(l80) - 5, '0,8·F_pk (vizsgálati határ)', 't-sm t-bad halo', 'end'); }
    svg('line', { x1: x0, y1: Y(sTd.v), x2: x0 + w, y2: Y(sTd.v), class: 's-muted', 'stroke-dasharray': '3 4' }, g);
    txt(g, x0 + 4, Y(sTd.v) - 5, 'T_d', 't-sm halo');
    // görbe a haladásig
    const n = D.pts.length - 1;
    const upto = prog * n;
    const vis = [];
    for (let i = 0; i <= Math.floor(upto); i++) vis.push(D.pts[i]);
    if (upto < n) { const i = Math.floor(upto), f = upto - i; const a = D.pts[i], b = D.pts[i + 1]; vis.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
    svg('path', { d: P(vis.map(([x, y]) => [X(x), Y(y)])), class: 'mt-curve', fill: 'none' }, g);
    const nvis = vis.length;
    [0.4, 0.55, 0.7, 0.85, 1.0].forEach((f, i) => {
      const idx = 1 + i * 24 + 14 - 1 + (f === 1.0 ? 0 : 0);
      if (idx < nvis) { const q = D.pts[idx]; svg('circle', { cx: X(q[0]), cy: Y(q[1]), r: 3.5, class: 'f-grp' }, g); txt(g, X(q[0]) - 6, Y(q[1]) - 7, fmt(f, 2).replace(/0$/, '') + '·P_p', 't-sm halo', 'end'); }
    });
    const last = vis[vis.length - 1];
    svg('circle', { cx: X(last[0]), cy: Y(last[1]), r: 5, class: 'f-acc' }, g);
    if (prog >= 1) {
      const lo = D.pts[D.pts.length - 1];
      txt(g, X(lo[0]) + 8, Y(lo[1]) + 4, `lekötés: ${fmt(lo[1], 0)} kN`, 't-num halo');
      txt(g, X(D.pts[D.hold][0]) + 8, Y(D.pts[D.hold][1]) - 6, 'tartás – kúszás mérése', 't-sm halo');
    }
    L3.send(3.36 + 0.42 * clamp(last[1] / D.Pp, 0, 1), 'p', null, [{ k: 'hud', x: 0.035, y: 0.09, al: 'left', size: 34, t: `P = ${fmt(last[1], 0)} kN` }, { k: 'hud', x: 0.035, y: 0.2, al: 'left', size: 27, t: `fejelmozdulás: ${fmt(last[0], 1)} mm` }]);
    sPp.set(D.Pp);
    const u = D.Pp / D.Fpk * 100;
    sU.set(u, u > 80 ? 'bad' : u > 70 ? 'warn' : 'ok');
    sDe.set(D.de);
    sLk.set((sLo.v / 100) * sTd.v);
  }
  [sN, sLf, sLb, sTd, sLo].forEach((s) => s.on(() => { prog = 1; draw(); }));
  bGo.onclick = () => { anim = true; prog = 0; t0 = performance.now(); };
  draw();
  loop(fig, () => { if (!anim) return; prog = clamp((performance.now() - t0) / 9000, 0, 1); if (prog >= 1) anim = false; draw(); });
});

/* ================================================================ 5. Acél csőtámasz: kihajlás + hőmérséklet */
register('csotamasz', (root) => {
  const { ctrls, viz, out } = shell(root, { foot: 'Szemléltető számítás (EN 1993-1-1 szerinti kihajlás, melegen hengerelt cső: „a” görbe, α = 0,21; γ<sub>M1</sub> = 1,0; csuklós végek, kihajlási hossz = L). A gátolt hőtágulásból: ΔN = α<sub>T</sub>·E·A·ΔT·b, α<sub>T</sub> = 1,2·10⁻⁵ 1/°C, b = gátoltság (merev fal + merev talaj ≈ 0,7, merev fal + gyenge talaj ≈ 0,5). Az önsúlyból adódó hajlítást itt nem vesszük figyelembe.' });
  const sL = slider(ctrls, { label: 'Dúchossz (gödörszélesség)', sym: 'L', min: 4, max: 40, step: 0.5, value: 18, unit: 'm' });
  const sD = slider(ctrls, { label: 'Csőátmérő', sym: 'D', min: 300, max: 1500, step: 10, value: 610, unit: 'mm' });
  const sTk = slider(ctrls, { label: 'Falvastagság', sym: 't', min: 8, max: 30, step: 0.5, value: 12.5, unit: 'mm' });
  const sS = seg(ctrls, { label: 'Acélminőség', options: [{ v: 235, t: 'S235' }, { v: 275, t: 'S275' }, { v: 355, t: 'S355' }], value: 355 });
  const sN = slider(ctrls, { label: 'Dúcerő a talajnyomásból', sym: 'N<sub>Ed</sub>', min: 0, max: 8000, step: 50, value: 2500, unit: 'kN' });
  const sT = slider(ctrls, { label: 'Felmelegedés', sym: 'ΔT', min: 0, max: 40, step: 1, value: 20, unit: '°C' });
  const sB = slider(ctrls, { label: 'Gátoltság', sym: 'b', min: 0.3, max: 0.7, step: 0.05, value: 0.5, d: 2 });
  const tDay = toggle(ctrls, { label: 'Napi hőmérséklet-ciklus (animáció)', value: false });
  const W = 760, HH = 200;
  const L3 = lab3d(viz, 'cso', 'cso', 'Csőtámasz: kihajlás és hőtágulás');
  const fig = figure(scrollBox(viz), W, HH);
  fig.classList.add('mt-chart');
  const oNcr = stat(out, { label: 'Euler-féle kritikus erő', unit: 'kN', d: 0 });
  const oNb = stat(out, { label: 'Kihajlási ellenállás N<sub>b,Rd</sub>', unit: 'kN', d: 0 });
  const oDT = stat(out, { label: 'Hőmérsékleti többleterő', unit: 'kN', d: 0 });
  const oU = stat(out, { label: 'Kihasználtság', unit: '%', d: 0 });
  const vd = verdict(out); vd.el.style.gridColumn = '1 / -1';
  let hour = 14;
  const calc = (L, dT) => {
    const D = sD.v, t = Math.min(sTk.v, D / 2 - 1), fy = +sS.v, E = 210000;
    const A = (Math.PI / 4) * (D * D - (D - 2 * t) ** 2), I = (Math.PI / 64) * (D ** 4 - (D - 2 * t) ** 4);
    const Npl = (A * fy) / 1000, Ncr = (Math.PI ** 2 * E * I) / ((L * 1000) ** 2) / 1000;
    const lb = Math.sqrt(Npl / Ncr), ph = 0.5 * (1 + 0.21 * (lb - 0.2) + lb * lb);
    const chi = Math.min(1, 1 / (ph + Math.sqrt(Math.max(0, ph * ph - lb * lb))));
    const dN = (1.2e-5 * E * A * dT * sB.v) / 1000;
    return { A, I, Npl, Ncr, lb, chi, Nb: chi * Npl, dN };
  };
  function draw() {
    const dT = tDay.v ? sT.v * (0.5 - 0.5 * Math.cos(((hour - 7) / 24) * 2 * Math.PI)) : sT.v; // 7 óra körül minimum, 19 óra körül maximum
    const c = calc(sL.v, dT);
    const NEd = sN.v + c.dN, u = NEd / c.Nb;
    // ------- felső rész: a munkagödör 3D-ben – a dúcok a felmelegedéssel pirosodnak, túlterhelve kihajlanak
    const Lm = sL.v, rr = sD.v / 2000, bow = u > 1 ? Math.min(0.07 * Lm, 0.3 + (u - 1) * 1.2) : 0, post = sL.v > 26;
    const yT = -0.4 + rr + 0.75, z0 = -2.6, aw = Math.min(2.8, Lm * 0.22), col = u > 1 ? '#ff4a3a' : '#ffb020', items = [];
    const nSeg = Math.ceil(sL.v / 12);
    items.push({ k: 'dim', a: [-Lm / 2, 0.7, -28.6], b: [Lm / 2, 0.7, -28.6], t: `L = ${fmt(sL.v, 1)} m · Ø${fmt(sD.v, 0)}×${fmt(sTk.v, 1)} mm · S${sS.v}`, dy: -36, size: 27 });
    items.push({ k: 'arr', a: [-Lm / 2 + 0.3, yT, z0], b: [-Lm / 2 + 0.3 + aw, yT, z0], s: col, w: 8, hd: 28 }, { k: 'arr', a: [Lm / 2 - 0.3, yT, z0], b: [Lm / 2 - 0.3 - aw, yT, z0], s: col, w: 8, hd: 28 });
    items.push({ k: 'txt', p: [0, yT, z0], t: `N_{Ed} + ΔN_T = ${fmt(NEd, 0)} kN`, size: 27, bd: col });
    items.push({ k: 'hud', x: 0.5, y: 0.93, size: 24, t: `${nSeg} db ${sL.v / nSeg <= 12 ? '≤12' : fmt(sL.v / nSeg, 1)} m-es csőelem, karimás toldással` });
    if (post) items.push({ k: 'txt', p: [0.5, -7.2, z0 - 0.6], al: 'left', dx: 16, size: 23, t: 'közbenső alátámasztás (cölöpön)' });
    if (tDay.v) items.push({ k: 'hud', x: 0.03, y: 0.09, al: 'left', size: 26, t: `${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.floor((hour % 1) * 60)).padStart(2, '0')} · ΔT = ${fmt(dT, 1)} °C · N = ${fmt(NEd, 0)} kN` });
    const sC = Math.max(Lm, 13);
    L3.send(4, JSON.stringify([Lm, rr, Math.round(bow * 20), post]), { cs: { B: Lm, r: rr, post }, bow, hot: dT / 40, sun: tDay.v ? clamp(Math.sin(((hour - 5.5) / 14) * Math.PI), 0, 1) : 1,
      cam: { pos: [0.34 * sC, 0.5 * sC + 1.5, 0.92 * sC + 1], tgt: [0, -5.2, -0.42 * sC], fov: 42 } }, items);
    // ------- alsó rész: a diagram táblája
    const St = stage(fig, { W, H: HH, GY: 0, layers: [{ k: 'sand', y: 0 }] });
    const g = St.g;
    K.R(g, -2, -2, W + 4, HH + 4, K.F('labbg') + `;stroke:${K.v('labedge')};stroke-width:1`);
    // ------- alsó rész: N_b,Rd(L) görbe
    const px0 = 80, py0 = HH - 34, pw = W - 120, ph = 132;
    const Nmax = Math.max(calc(4, 0).Npl, NEd) * 1.05;
    const X = (L) => px0 + ((L - 4) / 36) * pw, Y = (N) => py0 - (N / Nmax) * ph;
    svg('line', { x1: px0, y1: py0, x2: px0 + pw, y2: py0, class: 'axis' }, g);
    svg('line', { x1: px0, y1: py0, x2: px0, y2: py0 - ph, class: 'axis' }, g);
    for (let L = 4; L <= 40; L += 4) txt(g, X(L), py0 + 14, String(L), 't-sm', 'middle');
    txt(g, px0 + pw, py0 + 28, 'dúchossz L [m]', 't-sm', 'end');
    for (let k = 0; k <= 4; k++) { const N = (Nmax / 4) * k; txt(g, px0 - 6, Y(N) + 4, fmt(N, 0), 't-sm', 'end'); svg('line', { x1: px0, y1: Y(N), x2: px0 + pw, y2: Y(N), class: 'grid' }, g); }
    txt(g, px0 - 60, py0 - ph - 8, 'N [kN]', 't-sm');
    const curve = [], eul = [];
    for (let L = 4; L <= 40; L += 0.5) { const cc = calc(L, 0); curve.push([X(L), Y(cc.Nb)]); if (cc.Ncr < Nmax * 1.2) eul.push([X(L), Y(Math.min(cc.Ncr, Nmax * 1.2))]); }
    svg('rect', { x: X(10), y: py0 - ph, width: X(15) - X(10), height: ph, class: 'mt-band' }, g);
    txt(g, X(12.5), py0 - ph + 12, '10–15 m felett: a hőtágulás meghatározó', 't-sm halo', 'middle');
    svg('rect', { x: X(26), y: py0 - ph, width: X(40) - X(26), height: ph, class: 'mt-band2' }, g);
    if (eul.length > 1) svg('path', { d: P(eul), class: 's-muted', fill: 'none', 'stroke-dasharray': '4 4' }, g);
    svg('path', { d: P(curve), class: 'mt-curve', fill: 'none' }, g);
    svg('line', { x1: px0, y1: Y(NEd), x2: px0 + pw, y2: Y(NEd), class: u > 1 ? 's-bad' : 's-ok', 'stroke-width': 1.6, 'stroke-dasharray': '7 5' }, g);
    svg('line', { x1: px0, y1: Y(sN.v), x2: px0 + pw, y2: Y(sN.v), class: 's-muted', 'stroke-width': 1, 'stroke-dasharray': '2 4' }, g);
    St.txt(px0 + pw - 4, Y(NEd) - 5, ['N', { sub: 'Ed' }, '+ ΔN', { sub: 'T' }, `= ${fmt(NEd, 0)} kN`], { anchor: 'end', b: true, fs: 10.5 });
    svg('circle', { cx: X(sL.v), cy: Y(c.Nb), r: 6, class: u > 1 ? 'f-bad' : 'f-acc' }, g);
    St.txt(X(sL.v) + 9, Y(c.Nb) - 8, ['N', { sub: 'b,Rd' }], { fs: 10.5, b: true });
    oNcr.set(c.Ncr); oNb.set(c.Nb); oDT.set(c.dN);
    oU.set(u * 100, u > 1 ? 'bad' : u > 0.85 ? 'warn' : 'ok');
    const m = [];
    if (u > 1) m.push('A dúc kihajlik! Nagyobb átmérő / falvastagság, jobb acél, rövidebb kihajlási hossz (közbenső alátámasztás) vagy sűrűbb dúckiosztás kell.');
    if (sL.v > 26) m.push('25–28 m felett közbenső alátámasztás szükséges.');
    if (sL.v > 12) m.push(`${fmt(sL.v, 1)} m: a szállítható (jellemzően 12 m, különleges esetben 14–18 m-es) elemekből toldással állítják össze.`);
    if (c.dN > 0.15 * c.Nb && sL.v >= 10) m.push(`A hőmérsékleti többleterő a teherbírás ${fmt((c.dN / c.Nb) * 100, 0)}%-a – 10–15 m-nél hosszabb dúcnál erre méretezni kell.`);
    vd.set(u > 1 ? 'bad' : u > 0.85 ? 'warn' : 'ok', u > 1 ? 'Kihajlás!' : u > 0.85 ? 'Közel a határhoz' : 'Megfelel', m.length ? '<ul class="mt-ul">' + m.map((x) => `<li>${x}</li>`).join('') + '</ul>' : 'A dúc a talajnyomásból és a felmelegedésből adódó erőt is biztonsággal viseli.');
  }
  [sL, sD, sTk, sS, sN, sT, sB, tDay].forEach((s) => s.on(draw));
  draw(); autoRedraw(fig, draw);
  loop(L3.el, (t, dt) => { if (!tDay.v) return; hour = (hour + dt * 1.6) % 24; draw(); });
});

/* ================================================================ 7. Passzív hátrahorgonyzás – hol álljon a horgonyfal? */
register('passziv', (root) => {
  const { ctrls, viz, out } = shell(root, { foot: 'Elhelyezési szabály: a fő fal aktív éke és a horgonyfal passzív éke nem fedheti egymást. Itt a fő fal talppontjából 45° + φ/2, a horgonyfal alsó élétől 45° − φ/2 hajlású síkokat rajzolunk (biztonságos oldalon lévő egyszerűsítés). Az elmozdulás szemléltető, torzított.' });
  const sH = slider(ctrls, { label: 'Kiemelési mélység', sym: 'H', min: 2, max: 8, step: 0.5, value: 5, unit: 'm' });
  const sDd = slider(ctrls, { label: 'A fő fal befogása', sym: 'd', min: 1, max: 6, step: 0.5, value: 3, unit: 'm' });
  const sPhi = slider(ctrls, { label: 'Belső súrlódási szög', sym: 'φ', min: 24, max: 40, step: 1, value: 30, unit: '°' });
  const sHa = slider(ctrls, { label: 'Horgonyfal magassága', sym: 'h<sub>a</sub>', min: 1.5, max: 4, step: 0.25, value: 2.5, unit: 'm' });
  const sL = slider(ctrls, { label: 'A horgonyfal távolsága', sym: 'L', min: 2, max: 20, step: 0.25, value: 7, unit: 'm' });
  const sT = slider(ctrls, { label: 'A horgonyrúd mélysége', min: 0.8, max: 1.0, step: 0.05, value: 0.9, unit: 'm', d: 2, hint: 'Jellemzően 0,8–1,0 m-re a felszín alatt, keskeny árokban.' });
  const bGo = h('button', { type: 'button', class: 'btn btn-line btn-sm' }, '▶ Kiemelés');
  ctrls.append(bGo);
  const L3 = lab3d(viz, 'passziv', 'pas', 'Hol álljon a horgonyfal?');
  const oMin = stat(out, { label: 'Szükséges távolság L<sub>min</sub>', unit: 'm', d: 1 });
  const oRat = stat(out, { label: 'L / H', d: 2 });
  const oSt = stat(out, { label: 'Állapot' });
  const vd = verdict(out); vd.el.style.gridColumn = '1 / -1';
  let ex = 1, anim = false, t0 = 0;
  function draw() {
    const H = sH.v, d = sDd.v, phi = sPhi.v, ha = sHa.v, L = sL.v;
    const ca = 1 / Math.tan(rad(45 + phi / 2)), cp = 1 / Math.tan(rad(45 - phi / 2));
    const xa = (H + d) * ca;        // az aktív sík felszíni pontja a faltól
    const xpS = L - ha * cp;        // a passzív sík felszíni pontja
    const Lmin = xa + ha * cp;
    const inside = L < (H + d - ha) * ca; // a horgonyfal alja az aktív éken belül
    const state = inside ? 'bad' : L < Lmin ? 'warn' : 'ok';
    const e = ex * H, mv = ex * (state === 'ok' ? 0.2 : state === 'warn' ? 0.4 : 0.75), mvA = mv * (state === 'bad' ? 0.92 : state === 'warn' ? 0.45 : 0.12); // m – torzított elmozdulás
    const xm = -0.38, items = [];   // a fal metszeti vonala: az ékek a fal talpától indulnak
    // ékek a metszeten: a fő fal aktív éke és a horgonyfal passzív éke
    items.push({ k: 'poly', p: [[xm, -(H + d)], [xm - xa, 0], [xm, 0]], f: 'rgba(222,74,58,.3)' }, { k: 'line', p: [[xm, -(H + d)], [xm - xa, 0]], s: '#ff5a4a', w: 5, dash: [22, 15], halo: 1 });
    items.push({ k: 'poly', p: [[xm - L, -ha], [xm - xpS, 0], [xm - L, 0]], f: 'rgba(60,140,230,.36)' }, { k: 'line', p: [[xm - L, -ha], [xm - xpS, 0]], s: '#4aa8ff', w: 5, dash: [22, 15], halo: 1 });
    items.push({ k: 'txt', p: [xm - xa * 0.3, -(H + d) * 0.42], t: 'aktív ék', size: 27, c: '#ffc2ba' }, { k: 'txt', p: [xm - L + Math.min(ha * cp, L) * 0.3, -ha * 0.45], t: 'passzív ék', size: 25, c: '#c4e1ff' });
    // méretek
    items.push({ k: 'dim', a: [xm - L, 2.0], b: [xm, 2.0], t: `L = ${fmt(L, 2)} m`, dy: -36, size: 27 });
    items.push({ k: 'dim', a: [xm - Lmin, 3.9], b: [xm, 3.9], t: `L_{min} = ${fmt(Lmin, 1)} m`, dy: -36, size: 25, s: '#58d68d', c: '#a8f3c5', dash: [12, 9] });
    if (e > 1) items.push({ k: 'dim', a: [5.6, 0], b: [5.6, -e], t: `H = ${fmt(H, 1)} m`, dx: 92, size: 27 });
    if (ex > 0.95) items.push({ k: 'txt', p: [1.3 + mv, 1.0], t: 'néhány cm →', al: 'left', size: 25, c: '#ffc2ba' });
    items.push({ k: 'txt', p: [xm - L * 0.45, -sT.v], t: 'feszítőzár', dy: 46, size: 23 });
    const pv = { D: H, toe: -(H + d), LA: L, aTop: 0.15, aToe: -ha, yR: -sT.v };
    L3.send(4, JSON.stringify(pv), { pv, ex, mv, mvA, cam: camFit(-Math.max(L + 3.5, Lmin + 2.5, 9), 9.5, -(H + d + 1.2), 5.4) }, items);
    oMin.set(Lmin); oRat.set(L / H);
    oSt.set(0, state, state === 'ok' ? 'rendben' : state === 'warn' ? 'átfedés' : 'éken belül');
    vd.set(state, state === 'ok' ? 'A horgonyfal jó helyen van' : state === 'warn' ? 'Az ékek átfedik egymást – csökkent ellenállás' : 'A horgonyfal az aktív éken belül van – nincs ellenállás',
      state === 'ok' ? 'A két csúszólap legfeljebb a terepen találkozik: a horgonyfal előtt a teljes passzív ék kialakulhat. Feszítés nélkül a fal néhány cm-t mozdul, mire a rúd megfeszül.'
        : state === 'warn' ? `A passzív ék belelóg a fő fal mozgó talajékébe. Told hátrébb a horgonyfalat legalább ${fmt(Lmin, 1)} m-re – vagy mélyebb, rövidebb horgonyfal kell.`
          : 'A horgonyfal a talajjal együtt mozdul: a rúd nem kap ellenállást. Rossz helyen a horgonyfal semmit sem ér!');
  }
  [sH, sDd, sPhi, sHa, sL, sT].forEach((s) => s.on(() => { if (!anim) ex = 1; draw(); }));
  bGo.onclick = () => { anim = true; t0 = performance.now(); ex = 0; };
  draw();
  loop(L3.el, () => { if (!anim) return; ex = clamp((performance.now() - t0) / 3500, 0, 1); if (ex >= 1) anim = false; draw(); });
});

/* ================================================================ 3D-s, léptethető építési sorrend (video/megtam.html – a w_megtam jelenet;
   a léptető üzenetben vezérli: { type: 'pz', t }) – data-mode: horgony | passziv | cso | topdown */
const MT3D = {
  horgony: { n: 5, name: 'Talajhorgony – 3D', intro: 'Lépj végig a horgonyzott fal építésén! Elöl a talaj metszetét látod: a horgony a metszősíkban fut, így a talajban lévő része is látszik.', foot: 'Szemléltető 3D-modell valós arányokkal: Ø 80 cm-es összemetsző cölöpfal, 8,6 m mély gödör, két horgonysor 20°-os hajlással, 6,5 m szabad és 8,0 m befogott szakasszal, 1,95 m-enként; heveder: 2 × U 300.', texts: [
    'Áll az <b>összemetsző cölöpfal</b> a fejgerendával. A kiemelés csak kb. <b>0,5 m-rel</b> mehet a horgonysor szintje alá – mélyebbre addig nem, amíg a horgony nem dolgozik.',
    'A lánctalpas <b>horgonyfúró</b> a lövegtalpát a furat tengelyébe állítja, és <b>béléscső</b> védelmében, 15–30°-os hajlással fúr a fal mögé.',
    'A furatba tolják a <b>pászmákat</b>: a szabad szakaszon védőcsőben futnak, a befogott szakaszon távtartók tartják őket. Alulról felfelé <b>injektálnak</b>, közben a béléscsövet kihúzzák; az utóinjektálás kiszélesíti a habarcstestet.',
    'A falra konzolokon <b>heveder</b> (2 × U) kerül, rá a horgonyfejek. 8–12 nap szilárdulás után az <b>üreges sajtó</b> lépcsőkben megfeszíti a pászmákat, majd a tervezett erő <b>80–90%-án</b> az ékek lekötik a horgonyt.',
    'A lekötött sor alatt folytatódik a kiemelés a <b>következő sor</b> alá, és a ciklus megismétlődik. A befogott szakasz mindig az <b>aktív csúszólapon túl</b> van – ezért olyan hosszú a horgony.',
  ] },
  passziv: { n: 4, name: 'Passzív hátrahorgonyzás – 3D', intro: 'Lépj végig a passzív hátrahorgonyzás építésén! A metszet az egyik horgonyrúd síkjában megy át.', foot: 'Szemléltető 3D-modell valós arányokkal: 4,6 m mély gödör, acél szádfal, a horgonyfal 10 m-rel mögötte, horgonyrudak 0,9 m mélyen, 2,5 m-enként, feszítőzárral; heveder: 2 × U 260.', texts: [
    'A <b>fő szádfal</b> pallóit vezetőoszlopos gép vibrátora veri le – a pallót segédkötél állítja fel. Mögötte, az aktív éken kívül, kotróra szerelt vibrátorral készül a rövidebb <b>horgonyfal</b>.',
    'A fő fal előtt először csak a rudak szintje alá emelnek ki. A két fal között keskeny <b>árkokat</b> ásnak, és 0,8–1,0 m mélyen lefektetik a <b>horgonyrudakat</b>. A rudak a fő fal munkatér felőli és a horgonyfal túloldali <b>hevederére</b> támaszkodnak.',
    'A rudakat <b>nem feszítik elő</b>: a feszítőzárral csak <b>feszesre húzzák</b> őket. Ezután az árkokat rétegenként, tömörítve <b>visszatöltik</b>.',
    'A fő fal előtt a végső szintig folytatják a kiemelést. A fal <b>néhány centimétert</b> elmozdul, a rudak megfeszülnek, és a horgonyfal előtt kialakul a <b>passzív talajellenállás</b>. A fő fal aktív éke és a horgonyfal passzív éke nem fedheti egymást.',
  ] },
  cso: { n: 5, name: 'Acél csőtámasz – 3D', intro: 'Lépj végig a csőtámaszos munkagödör építésén! Elöl a résfalak és a talaj metszete látszik.', foot: 'Szemléltető 3D-modell valós arányokkal: 16 m széles, 12,4 m mély résfalas gödör, három dúcszint Ø 610-es acélcsövekből 4,5 m-enként; a felső sor a fejgerendára, az alsók HEB 600 mellgerendára támaszkodnak.', texts: [
    'Elkészült a <b>résfal</b> és a <b>fejgerenda</b>. Az első fogásban csak az első dúcszint alá emelnek ki.',
    'A <b>csőtámaszokat</b> daruval emelik be a két fejgerenda közé. A <b>sajtós végükön</b> előfeszítik őket, így a fal mozgása már a következő kiemelés előtt lecsökken. A dúc vége <b>fix</b> is lehet: ilyenkor a helyszínen pontosan lemérik, és méretre szabják.',
    'Újabb kiemelés után a falakra konzolokon acél <b>mellgerenda</b> kerül, erre támaszkodik a második dúcsor. A végfalnál a sarkokat ferde <b>sarokmerevítők</b> fogják össze.',
    'A dúcok alatt, kis gépekkel folytatódik a kiemelés, majd beépül a <b>harmadik dúcszint</b> – a dúcok a gödörben dolgozó gépeknek akadályt jelentenek.',
    'A végső mélységen elkészül az <b>alaplemez</b>. A dúcokat csak akkor bontják – <b>alulról felfelé</b> –, ha a végleges szerkezet (alaplemez, födémek) már átveszi a terhüket.',
  ] },
  topdown: { n: 5, name: 'Támaszfödém – 3D', intro: 'Lépj végig a milánói (top-down) módszer fázisain! A metszet az első oszlopsoron megy át.', foot: 'Szemléltető 3D-modell valós arányokkal: 17 m széles műtárgy résfalakkal, acéloszlopok Ø 100 cm-es fúrt cölöpökön 6 m-enként, 60 cm-es felső födém talajkiadó nyílással, két pinceszint.', texts: [
    'A felszínről elkészülnek a <b>résfalak</b>, majd a közbenső támaszok <b>fúrt cölöpjei</b>. A friss betonba daruval állítják be az <b>acéloszlopokat</b> – takarásban, ezért a pontosságuk elmarad a hagyományos szerkezetépítésétől.',
    'Kis kiemelés után a <b>felső födém</b> a talajra (szerelőbetonra) betonozva készül, <b>talajkiadó nyílással</b>. A födém tárcsaként megtámasztja a falakat, a felszín hamar visszaadható.',
    'A födém alatt, szűk és mesterségesen megvilágított, szellőztetett térben emelnek ki. Előbb a nyílás alatti sávot mélyíti a kötélen függő markoló, majd a daru <b>kis kotrót</b> ereszt le a nyíláson át, amely padkásan bontja tovább a talajt. A talajt a markoló hozza fel, a födémen álló teherautó viszi el.',
    'Az új szinten – megint talajzsalun – elkészül a <b>közbenső födém</b>, a falak következő támasza. Alatta folytatódik a kiemelés; fent közben már állhatnak a felszerkezet pillérei.',
    'A végső mélységen elkészül az <b>alaplemez</b>. Épületnél a <b>felszerkezet</b> ezalatt felfelé is épül – ezért rövidül le az építési idő.',
  ] },
};
register('mt3d', (root) => {
  const mode = root.dataset.mode, D = MT3D[mode]; if (!D) return;
  const { viz } = shell(root, { layout: 'wide', out: false, foot: D.foot });
  const box = h('div', { class: 'pz3d', style: 'position:relative;width:100%;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:#c9c2b4' });
  const load = h('div', { class: 'pz3d-load', style: 'position:absolute;inset:0;display:grid;place-items:center;font:600 14px/1.3 Inter,system-ui,sans-serif;color:#3b3833;text-align:center;padding:0 16px' }, '3D-jelenet betöltése…');
  box.append(load); viz.append(box);
  const stepBox = h('div', {}); viz.append(stepBox);
  let sNow = 0, fr = null, ready = false;
  const send = () => { if (ready && fr && fr.contentWindow) fr.contentWindow.postMessage({ type: 'pz', t: Math.min(D.n, sNow) }, '*'); };
  addEventListener('message', (e) => { if (fr && e.source === fr.contentWindow && e.data && e.data.type === 'pz-ready') { ready = true; load.remove(); send(); } });
  const mount = () => { if (fr) return; fr = h('iframe', { src: `video/megtam.html?w&mode=${mode}&lang=${EN ? 'en' : 'hu'}&v=__VID_V__&t=0`, title: D.name, loading: 'eager', style: 'position:absolute;inset:0;width:100%;height:100%;border:0;display:block' }); box.append(fr); };
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); mount(); } }, { rootMargin: '500px 0px' }); io.observe(box); } else mount();
  stepper(stepBox, { n: D.n, texts: D.texts, intro: D.intro, draw: (s) => { sNow = s; send(); }, speed: 0.22, maxDt: 0.2 });
});

/* ================================================================ kvíz */
defineQuiz('megtamasztas', 'Kvíz – megtámasztó szerkezetek', [
  { q: 'Konzolosan (egyéb megtámasztás nélkül) kb. milyen kiemelési mélységig állékonyak a befogott munkatér-határoló falak?', a: ['max. 4–6 m-ig', 'max. 1 m-ig', '15–20 m-ig', 'bármilyen mélységig, ha elég hosszú a fal'], c: 0, e: 'Csak pár méteres, max. 4–6 m-es kiemelésig – és csak ha közvetlenül mellettük nincs építmény.' },
  { q: 'Melyik NEM a munkatér-határoló falak négy statikai alaptípusa közül való?', a: ['Több szinten befogott, megtámasztás nélküli', 'Szabadon álló, befogott', 'Egy szinten megtámasztott, szabadon támaszkodó', 'Több szinten megtámasztott, szabadon támaszkodó'], c: 0, e: 'A négy típus: szabadon álló befogott; egy szinten megtámasztott szabadon támaszkodó; egy szinten megtámasztott befogott; több szinten megtámasztott szabadon támaszkodó.' },
  { q: 'Hol történik a talajhorgonyban az erőátadás a talajra?', a: ['A befogott (injektált) szakaszon, az aktív csúszólapon túl', 'A horgonyfejnél', 'A szabad szakasz teljes hosszán', 'Egyenletesen a horgony teljes hosszán'], c: 0, e: 'A szabad szakasz védőcsőben fut, nincs erőátadás; a befogott szakasz túlnyúlik az aktív csúszólapon.' },
  { q: 'Mekkora a talajhorgonyok jellemző hajlása és legnagyobb hossza?', a: ['15–30°, legfeljebb 25–30 m', '45–60°, legfeljebb 10 m', '0–5°, legfeljebb 50 m', '90°, a hossz nem korlátozott'], c: 0, e: 'A vízszintessel 15–30°-os hajlással, legfeljebb 25–30 m hosszal készülnek; a befogási szakasz 4–9 m.' },
  { q: 'Miért a legrövidebb horgonyhossz 8 m?', a: ['Mert a szabad és az injektált szakasz is legalább 4 m', 'Mert ennyi a fúrócső hossza', 'Mert 8 m alatt nem lehet injektálni', 'Mert a szomszéd telek 8 m-re van'], c: 0, e: 'A szabad és az injektált szakasz is legalább 4 m-es, így a legrövidebb horgonyhossz 8 m.' },
  { q: 'Mennyi idő szilárdulás után és mekkora erőre feszítik elő a horgonyt?', a: ['8–12 nap után, a tervezett igénybevétel 80–90%-ára', 'azonnal, a tervezett erő 150%-ára', '1 nap után, a tervezett erő 20%-ára', 'soha nem feszítik elő'], c: 0, e: 'Szilárdulás (8–12 nap) után a pászmákat a fejen keresztül előfeszítik a tervezett igénybevétel 80–90%-ára, majd a horgonyfejen rögzítik; minden horgonyról próbaterhelési jegyzőkönyv készül.' },
  { q: 'Mikor gazdaságos jellemzően az acél csőtámaszok alkalmazása?', a: ['Ha horgony nem készíthető, vagy nagyon mély (15–20 m feletti) gödörnél a szomszéd épületek mozgását korlátozni kell', 'Minden 3 m-nél sekélyebb gödörnél', 'Ha a gödör nagyon széles (100 m felett)', 'Csak élővízben'], c: 0, e: 'Ha a talaj vagy a szomszédos földalatti terek miatt horgony nem készíthető, illetve 15–20 m-nél mélyebb munkatérnél, ahol horgonyokkal nem lehetne kellően merev falat építeni.' },
  { q: 'Mi válik meghatározóvá a 10–15 m-nél hosszabb csőtámaszoknál?', a: ['A hőtágulásból eredő tengelyirányú nyomóerő', 'A szél', 'A korrózió', 'A cső saját súlya miatti lehajlás – semmi más'], c: 0, e: 'A napon felmelegedő dúc tágulna, de a falak közé szorítva nem tud – a többleterőre méretezni kell.' },
  { q: 'Mi a top-down (milánói) módszer lényege?', a: ['A falak és a pillérek után előbb a felső födém készül, és a további szinteket a födém alatt emelik ki', 'Előbb kiemelik a teljes gödröt, majd alulról felfelé építenek', 'A födémeket daruval emelik a helyükre', 'A gödröt fagyasztással biztosítják'], c: 0, e: 'Talajzsalun elkészül a felső födém, amely tárcsaként megtámasztja a falakat; a további szintek a födém alatt, bányászati módszerrel készülnek.' },
  { q: 'Hol kell elhelyezni a passzív hátrahorgonyzás horgonyfalát?', a: ['A fő fal aktív csúszóékén kívül, úgy, hogy a passzív éke ne fedje a fő fal aktív ékét', 'Közvetlenül a fő fal mögött, 0,5 m-re', 'A munkagödör közepén', 'Mindegy, csak elég mély legyen'], c: 0, e: 'A szakadólapon kívül kell lennie; ha a mozgó talajéken belül áll, a talajjal együtt mozdul, és nem ad ellenállást.' },
]);
