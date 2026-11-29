// Widget-jelenetek a folyamatábrák elemtárából (proc.js KIT): ugyanaz az ég, horizont, mintázott talaj, gép- és
// emberkészlet, mint a folyamatsorokon – így a laborok, kalkulátorok ábrái és a folyamatsorok egy világot mutatnak.
// Rétegrend: g (jelenet) → ov (erők, nyomásábrák, méretvonalak) → top (feliratok, mindig legfelül).
import { KIT as K } from './proc.js';
import { svg as el, clear } from './core.js';
export { K };
const { v, F, SK, g_, R, P, C, Ln } = K;

/** A gépek (kotró, daru, fúrógép) saját léptéke: kb. 16 px = 1 m. */
export const MS = 16;

/**
 * Jelenet nyitása. fig: a figure() által adott <svg>; o: { W, H, GY, layers: [{ k, y, lab }], gw, hz, ox }.
 * Visszaad: { g, ov, top, M, W, H, fk, tag, txt, dimH, dimV, force, press, gwMark, layerLabs, m }.
 * fk: feliratnagyító keskeny kijelzőre (a tényleges szélességből), hogy a 11 px-es felirat telefonon is olvasható legyen.
 */
export function stage(fig, o) {
  K.defs(); clear(fig);
  const W = o.W, H = o.H;
  fig.setAttribute('viewBox', `0 0 ${W} ${H}`);
  fig.classList.add('pr-svg', 'pr-scene');
  K.CUR.W = W;
  const cw = fig.getBoundingClientRect().width;
  const fk = cw > 0 ? Math.round(Math.max(1, Math.min(o.fmax ?? 1.7, (9.5 * W) / (11.5 * cw))) * 20) / 20 : 1;
  fig.dataset.fk = fk; fig.style.setProperty('--fk', fk);
  const M = { H, GY: o.GY, layers: o.layers, gw: o.gw, hz: o.hz, plain: o.plain };
  /* a háttér (ég, talajrétegek) csak akkor rajzolódik újra, ha változott – az animált jelenetek képkockánként hívják */
  const key = JSON.stringify([W, H, o.GY, o.layers, o.gw, o.hz, o.plain, o.ox]);
  let bg = fig._bg;
  if (bg && fig._bgKey === key && bg.parentNode === fig) { while (fig.lastChild && fig.lastChild !== bg) fig.lastChild.remove(); }
  else { clear(fig); bg = g_(fig); K.backdrop(bg, M, o.ox ?? 0, W); fig._bg = bg; fig._bgKey = key; }
  const g = g_(fig);
  const ov = g_(fig), top = g_(fig);
  const S = { fig, g, ov, top, M, W, H, fk };
  /** lekerekített hátlapú felirat, o.to: vezetővonal */
  S.tag = (x, y, text, a = {}) => K.tag(a.in ?? top, x, y, text, { ...a, fs: (a.fs ?? 11) * fk });
  /** glóriás szöveg (hátlap nélkül); a.c: szín (pr-változó neve), a.b: félkövér, a.sub: alsó index a szöveg után */
  S.txt = (x, y, text, a = {}) => {
    const t = el('text', { x, y, 'text-anchor': a.anchor ?? 'start', class: 'pr-tx pr-h' + (a.b ? ' pr-b' : '') + (a.mono ? ' pr-m' : ''), style: `font-size:${((a.fs ?? 11.5) * fk).toFixed(1)}px` + (a.c ? `;fill:${v(a.c)}` : '') }, a.in ?? top);
    if (Array.isArray(text)) text.forEach((p) => { if (typeof p === 'string') t.append(document.createTextNode(p)); else el('tspan', { dy: '0.28em', style: 'font-size:.72em', text: p.sub }, t), el('tspan', { dy: '-0.28em', text: ' ' }, t); });
    else t.textContent = text;
    return t;
  };
  /** vízszintes méretvonal, középen felirattal */
  S.dimH = (x1, x2, y, text, a = {}) => {
    const c = a.c ?? 'labline';
    y += (fk - 1) * 13 * (a.up ? -0 : 1);   /* nagyított feliratnál a vonal lejjebb kerül, hogy a szöveg ne lógjon a rajzra */
    Ln(ov, x1, y, x2, y, SK(c, 1.1));
    P(ov, `M${x1} ${y - 4} v8 M${x2} ${y - 4} v8`, SK(c, 1.1));
    if (text) S.txt((x1 + x2) / 2, y - 5 + (a.dy ?? 0), text, { anchor: 'middle', b: true, fs: a.fs ?? 11.5, c: a.tc });
  };
  /** függőleges méretvonal; a.side: -1 = a felirat balra, +1 = jobbra */
  S.dimV = (x, y1, y2, text, a = {}) => {
    const c = a.c ?? 'labline', sd = a.side ?? 1;
    Ln(ov, x, y1, x, y2, SK(c, 1.1));
    P(ov, `M${x - 4} ${y1} h8 M${x - 4} ${y2} h8`, SK(c, 1.1));
    if (text) S.txt(x + sd * 6, a.ly ?? (y1 + y2) / 2 + 4, text, { anchor: sd > 0 ? 'start' : 'end', b: true, fs: a.fs ?? 11.5, c: a.tc });
  };
  /** erőnyíl (egyenes), a.c: szín, a.w: vastagság */
  S.force = (x1, y1, x2, y2, a = {}) => {
    const L = Math.hypot(x2 - x1, y2 - y1) || 1, hs = a.s ?? 8, k = (L - hs * 0.7) / L;
    K.arrowP(a.in ?? ov, `M${x1.toFixed(1)} ${y1.toFixed(1)} L${(x1 + (x2 - x1) * k).toFixed(1)} ${(y1 + (y2 - y1) * k).toFixed(1)}`, { w: a.w ?? 2.4, c: a.c ?? 'push' });
    K.head(a.in ?? ov, x2, y2, (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI, { s: hs, c: a.c ?? 'push' });
  };
  /** nyomásábra: kitöltött sokszög kontúrral */
  S.press = (pts, c = 'push', op = 0.2) => {
    const d = 'M' + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L') + 'Z';
    P(ov, d, F(c, op) + `;stroke:${v(c)};stroke-width:1.2;stroke-linejoin:round`);
  };
  /** talajvízszint-jel */
  S.gwMark = (x, y, text) => {
    P(ov, `M${x - 6} ${y - 9} h12 l-6 8z`, F('halo') + `;stroke:${v('water')};stroke-width:1.6`);
    Ln(ov, x - 4, y + 3, x + 4, y + 3, SK('water', 1.2)); Ln(ov, x - 2, y + 6, x + 2, y + 6, SK('water', 1.2));
    if (text) S.txt(x + 10, y - 3, text, { c: 'water', b: true });
  };
  /** rétegnevek (M.layers[].lab) a megadott x-nél */
  S.layerLabs = (x = 8, a = {}) => {
    M.layers.forEach((l, k) => {
      if (!l.lab) return;
      const t0 = k === 0 ? M.GY : l.y, t1 = k + 1 < M.layers.length ? M.layers[k + 1].y : H;
      S.tag(x, l.ly ?? Math.min(t0 + 16 * fk, (t0 + t1) / 2), l.lab, { fs: 10, ...a });
    });
  };
  /** gép a jelenet léptékében: s = px/m; (x, y) körül nagyítva. Használat: const mg = S.m(px, x, GY); K.excavator(mg, M, …) */
  S.m = (px, x, y, parent) => K.scl(parent ?? g, px / MS, x, y);
  /** valós (jelenet-) koordináta → az S.m(px, x, y) csoport saját koordinátája */
  S.inv = (px, x, y) => (X, Y) => [x + ((X - x) * MS) / px, y + ((Y - y) * MS) / px];
  return S;
}

/** Újrarajzolás, ha a jelenet megjelenített szélessége annyit változik, hogy más feliratnagyítás kell. */
export function autoRedraw(fig, draw) {
  if (!('ResizeObserver' in window)) return;
  let last = 0;
  new ResizeObserver(() => {
    const w = Math.round(fig.getBoundingClientRect().width);
    if (!w || Math.abs(w - last) < 24) return;
    const first = !last; last = w;
    if (!first || fig.dataset.fk === '1') draw();
  }).observe(fig);
}

/** Téglafal (falazat) metszetben */
export function brick(g, x, y, w, hh) {
  R(g, x, y, w, hh, F('oldwall') + `;stroke:${v('dark2')};stroke-width:.7`);
  let d = '';
  for (let yy = y + 6, r = 0; yy < y + hh - 1; yy += 6, r++) { d += `M${x} ${yy} h${w} `; for (let xx = x + (r % 2 ? 5 : 10); xx < x + w - 1; xx += 10) d += `M${xx} ${yy - 6} v6 `; }
  P(g, d, SK('dark2', 0.5, 'opacity:.55'));
}
/** Kiálló tüskék (betonacél) egy betonfelületből felfelé */
export function starters(g, x0, x1, y, n = 4, hh = 12) {
  for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / n; Ln(g, x, y, x, y - hh, SK('rebar', 1.4, 'stroke-linecap:round')); }
}
/** Talajdepónia (halom) a terepen, o.k: talajfajta */
export function heap(g, M, x, w, hh, k = 'clay') { K.spoil(g, M, x, w, hh, k); }
/** Vasbeton pillér- vagy sávalap talplemeze + felmenő */
export function footing(g, cx, bot, bw, bh, sw, sh) {
  K.concrete(g, cx - bw / 2, bot - bh, bw, bh, false);
  K.concrete(g, cx - sw / 2, bot - bh - sh, sw, sh, false);
  P(g, `M${cx - bw / 2} ${bot} V${bot - bh} H${cx - sw / 2} V${bot - bh - sh} H${cx + sw / 2} V${bot - bh} H${cx + bw / 2} V${bot}Z`, SK('concedge', 1));
}

/** Léptékhelyes épület oldalnézetben: x (bal szél), GY (terep), w és k px/m; emeletenként 3 m, ablakok, lábazat, párkány. o.base: pinceszint mélysége m-ben. */
export function building(g, x, GY, wm, floors, k, o = {}) {
  const b = g_(g, { class: 'pr-block' }), w = wm * k, fh = 3 * k, hh = floors * fh + 0.5 * k;
  if (o.base) { R(b, x, GY, w, o.base * k, 'fill:url(#pr-concg)'); R(b, x, GY, w, o.base * k, 'fill:url(#pr-p-conc)'); R(b, x, GY, w, o.base * k, SK('concedge', 1) + ';fill:none'); }
  R(b, x, GY - hh, w, hh, F(o.col ?? 'wallh') + `;stroke:${v('wallh2')};stroke-width:.8`);
  R(b, x, GY - 0.5 * k, w, 0.5 * k, F('wallh2', 0.55));
  const n = Math.max(2, Math.round(wm / 2.3)), pw = w / n, ww = Math.min(1.15 * k, pw * 0.56), wh = 1.55 * k;
  for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
    const wx = x + pw * (i + 0.5) - ww / 2, wy = GY - 0.5 * k - (f + 1) * fh + 0.55 * k;
    if (f === 0 && i === (o.door ?? -1)) { R(b, wx, GY - 2.3 * k, ww, 2.3 * k, F('dark2') + `;stroke:${v('wallh2')};stroke-width:.6`); continue; }
    R(b, wx, wy, ww, wh, 'fill:url(#pr-glass)' + `;stroke:${v('wallh2')};stroke-width:.7`);
    if (k > 9) P(b, `M${wx + ww / 2} ${wy} v${wh} M${wx} ${wy + wh * 0.38} h${ww}`, SK('wallh2', 0.6));
    R(b, wx - 1, wy + wh, ww + 2, Math.max(1, 0.1 * k), F('wallh2'));
  }
  for (let f = 1; f < floors; f++) Ln(b, x, GY - 0.5 * k - f * fh, x + w, GY - 0.5 * k - f * fh, SK('wallh2', 0.5, 'opacity:.6'));
  R(b, x - 0.25 * k, GY - hh - 0.3 * k, w + 0.5 * k, 0.32 * k, F('wallh2'));
  return b;
}

const opg = (g, o) => g_(g, o.op != null && o.op < 1 ? { style: `opacity:${Math.max(0, o.op).toFixed(2)}` } : {});
/** Fa elem (palló, gerenda): o.end – bütü (keresztmetszet, átlós jellel), különben erezett oldalnézet; o.op: átlátszóság */
export function timber(g, x, y, w, hh, o = {}) {
  const t = opg(g, o);
  R(t, x, y, w, hh, F(o.col ?? 'timber') + `;stroke:${v('timber2')};stroke-width:.8`, o.rx ? { rx: o.rx } : {});
  if (o.end) P(t, `M${x} ${y} l${w} ${hh} M${x + w} ${y} l${-w} ${hh}`, SK('timber2', 0.7, 'opacity:.75'));
  else if (w > hh) { for (const k of [0.3, 0.68]) Ln(t, x + 2, y + hh * k, x + w - 2, y + hh * k, SK('timber2', 0.6, 'opacity:.55')); }
  else if (hh > 14) { for (const k of [0.34, 0.7]) Ln(t, x + w * k, y + 2, x + w * k, y + hh - 2, SK('timber2', 0.6, 'opacity:.55')); }
  return t;
}
/** Gömbfa dúc vízszintesen, a végein keményfa ékpárral (o.loose: meglazított ék pirossal) */
export function logH(g, x1, x2, y, r = 5, o = {}) {
  const p = opg(g, o);
  R(p, x1 + 4, y - r, x2 - x1 - 8, 2 * r, F('timber') + `;stroke:${v('timber2')};stroke-width:.8`, { rx: r * 0.45 });
  Ln(p, x1 + 8, y - r * 0.4, x2 - 8, y - r * 0.4, SK('halo', 1.1, 'opacity:.28'));
  Ln(p, x1 + 8, y + r * 0.45, x2 - 8, y + r * 0.45, SK('timber2', 0.7, 'opacity:.6'));
  if (o.wedge !== false) for (const [x, d] of [[x1, 1], [x2, -1]]) P(p, `M${x} ${y - r - 2.5} l${d * 5} 2 v${2 * r + 1} l${-d * 5} 2Z`, F(o.loose ? 'mark' : 'timber2') + `;stroke:${v('dark2')};stroke-width:.5`);
  return p;
}
/** Csavarorsós (állítható) acéldúc: két menetes orsó, középen a forgatható cső, a végeken fejlemez */
export function prop(g, x1, x2, y, r = 4, o = {}) {
  const p = opg(g, o), L = x2 - x1, m = (x1 + x2) / 2;
  R(p, x1 + 2, y - r * 0.55, L - 4, r * 1.1, F('steel1') + `;stroke:${v('steel3')};stroke-width:.6`);
  let d = '';
  for (let x = x1 + 5; x < x1 + L * 0.24; x += 3) d += `M${x} ${y - r * 0.55} l1.4 ${r * 1.1} `;
  for (let x = x2 - L * 0.24 + 1; x < x2 - 4; x += 3) d += `M${x} ${y - r * 0.55} l1.4 ${r * 1.1} `;
  P(p, d, SK('steel3', 0.6));
  R(p, x1 + L * 0.24, y - r, L * 0.52, 2 * r, 'fill:url(#pr-cylh)' + `;stroke:${v('steel3')};stroke-width:.8`, { rx: 1.5 });
  R(p, m - r * 0.8, y - r * 1.3, r * 1.6, r * 2.6, F('acc') + `;stroke:${v('dark2')};stroke-width:.6`, { rx: 1.2 });
  for (const x of [x1, x2 - 2.8]) R(p, x, y - r * 1.8, 2.8, r * 3.6, F('steel3'));
  return p;
}
/** Zöld / piros mélységjelző sáv (pl. m₀: a szabadon megálló mélység) */
export function depthBar(g, x, y0, y1, c = 'ok') { Ln(g, x, y0, x, y1, SK(c, 4.5, 'stroke-linecap:round')); }

/**
 * Az oldal régi, osztályokkal színezett rajzai (f-soilA, f-conc, f-sky …: beágyazott ábrák és a még nem jelenetként rajzolt widgetek)
 * is a folyamatsorok anyagmintáit kapják: összetett minták (alapszín + textúra), amelyekre a proc.css hivatkozik.
 */
export function skinDefs() {
  K.defs();
  const d = document.querySelector('#pr-defs defs');
  if (!d || document.getElementById('pr-s-sand')) return;
  const mk = (id, col, tex) => {
    const t = document.getElementById(tex), w = +(t?.getAttribute('width') || 24), hh = +(t?.getAttribute('height') || 24);
    const p = el('pattern', { id, width: w, height: hh, patternUnits: 'userSpaceOnUse' }, d);
    el('rect', { width: w, height: hh, style: `fill:${v(col)}` }, p);
    el('rect', { width: w, height: hh, style: `fill:url(#${tex})` }, p);
  };
  mk('pr-s-sand', 'sand', 'pr-p-sand'); mk('pr-s-clay', 'clay', 'pr-p-clay'); mk('pr-s-silt', 'silt', 'pr-p-silt'); mk('pr-s-gravel', 'gravel', 'pr-p-gravel');
  mk('pr-s-clay2', 'clay2', 'pr-p-clay'); mk('pr-s-fill', 'fill', 'pr-p-fill'); mk('pr-s-conc', 'conc1', 'pr-p-conc'); mk('pr-s-conc2', 'conc2', 'pr-p-conc');
  mk('pr-s-mix', 'mix1', 'pr-p-mix'); mk('pr-s-wood', 'timber', 'pr-p-wood');
  // a régi, pöttyös talajminták kiürítése (a rájuk rajzolt fedőrétegek így nem duplázzák a textúrát)
  for (const id of ['pat-sand', 'pat-clay', 'pat-soil', 'pat-gravel']) { const o = document.getElementById(id); if (o) o.replaceChildren(); }
}
/** Ég, távoli város és fák sávja egy régi rajz „ég” téglalapja helyére: (x0…x1) szélességben, a terepszint GY */
export function skyBand(parent, x0, x1, GY, before = null) {
  K.defs();
  const g = el('g', {}); parent.insertBefore(g, before);
  const cp = 'skc' + Math.random().toString(36).slice(2, 8);
  const c = el('clipPath', { id: cp }, g); el('rect', { x: x0, y: 0, width: x1 - x0, height: GY + 1 }, c);
  const b = el('g', { 'clip-path': `url(#${cp})` }, g);
  K.backdrop(b, { H: GY, GY, layers: [] }, x0, x1 - x0);
  return g;
}

/**
 * A régi (osztályokkal rajzolt) metszetek díszítése: o.sky = [x0, x1, GY] – ég a távoli várossal (a rajz 1. eleme, az ég-téglalap mögé-fölé);
 * o.men = [[x, GY, S, face?, hands?]] – léptékhelyes munkások; o.exc = [kanálX, fenékY, S, reach?, talaj?, tükrözve?] – kotró a gödörfenéken.
 */
export function decor(g, o = {}) {
  K.defs(); (g.ownerSVGElement || g).classList.add('pr-svg');
  if (o.sky) skyBand(g, o.sky[0], o.sky[1], o.sky[2], g.children[o.after ?? 1] || null);
  if (o.exc) {
    const [tx, fy, S, reach, soil, flip] = o.exc;
    let mg = K.scl(g, (0.88 * S) / MS, tx, fy); if (flip) mg = K.mir(mg, tx);
    K.excavator(mg, { GY: fy, H: fy, layers: [] }, tx, fy - 12, { tool: 'dig', reach: reach ?? 46, soil: soil ?? 'sand' });
  }
  for (const m of o.men || []) K.man(g, { x: m[0], GY: m[1], S: m[2], face: m[3] ?? 1, hands: m[4] });
}

/* ------------------------------------------------------------------ térbeli (ferde axonometrikus) tömbábra
   Kabinet-vetület: a homlokfelület (y = 0) torzítatlan, a mélység (y) jobbra-fel fut (a, b arányban).
   1 egység = 1 m; z felfelé, a terep z = 0. A talajtömb homlok- és jobb oldala metszet (rétegekkel), a teteje gyep.
   Gödör / árok: cav = { x0, x1, y0, y1, z } (z < 0 a fenék). A tömb élén átvágott gödör a metszetben is látszik. */
let OBL_ID = 0;
export function oblique(S, o) {
  const s = o.s, a = o.a ?? 0.55, b = o.b ?? 0.36, ox = o.ox, oy = o.oy;
  const p = (x, y, z) => [ox + s * (x + a * y), oy - s * (z + b * y)];
  const d = (pts) => 'M' + pts.map((q) => { const [X, Y] = p(q[0], q[1], q[2]); return X.toFixed(1) + ' ' + Y.toFixed(1); }).join(' L') + 'Z';
  const O = { s, a, b, p, d };
  O.poly = (g, pts, st) => P(g, d(pts), st);
  O.face = (g, pts, fill, shade) => { const dd = d(pts); P(g, dd, fill); if (shade) P(g, dd, F('dark', shade)); return dd; };
  O.soil = (k) => `fill:url(#pr-s-${k})`;
  /** rétegzett függőleges lap: ptsAt(zt, zb) → a sáv négy sarka */
  O.bands = (g, layers, zTop, zBot, ptsAt, shade) => {
    for (let i = 0; i < layers.length; i++) {
      const zt = Math.min(zTop, layers[i].z), zb = Math.max(zBot, i + 1 < layers.length ? layers[i + 1].z : -1e9);
      if (zt <= zb) continue;
      O.face(g, ptsAt(zt, zb), O.soil(layers[i].k), shade);
      if (i > 0 && layers[i].z <= zTop && layers[i].z > zBot) { const q = ptsAt(zt, zt); P(g, `M${p(...q[0]).map((c) => c.toFixed(1)).join(' ')} L${p(...q[1]).map((c) => c.toFixed(1)).join(' ')}`, SK('layer', 0.9)); }
    }
  };
  /** téglatest: a homlok-, jobb- és fedőlap; st: { top, front, right, edge } stílusok, st.shR: a jobb oldal árnyéka */
  O.box = (g, x0, x1, y0, y1, z0, z1, st = {}) => {
    const T = [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], Fr = [[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0]], Rt = [[x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [x1, y0, z0]];
    const e = st.edge ?? `stroke:${v('concedge')};stroke-width:.9;stroke-linejoin:round`;
    if (st.right !== null) { O.face(g, Rt, st.right ?? st.front, st.shR ?? 0.2); if (e) P(g, d(Rt), e + ';fill:none'); }
    if (st.top !== null) { O.face(g, T, st.top ?? st.front, st.shT ?? 0); if (e) P(g, d(T), e + ';fill:none'); }
    if (st.front !== null) { O.face(g, Fr, st.front, st.shF ?? 0); if (e) P(g, d(Fr), e + ';fill:none'); }
  };
  const clipX = (B, c) => [Math.max(B.x0, c.x0), Math.min(B.x1, c.x1), Math.max(0, c.y0), Math.min(B.Y, c.y1)];
  /** a talajtömb (B: { x0, x1, Y, zb, layers, cavs }) külső lapjai: gyepes tető a gödrök nyílásával, homlok- és jobb oldali metszet */
  O.block = (g, B) => {
    const cavs = B.cavs ?? [];
    // tető (gyep), a gödrök nyílásaival
    let top = d([[B.x0, 0, 0], [B.x1, 0, 0], [B.x1, B.Y, 0], [B.x0, B.Y, 0]]);
    for (const c of cavs) { const [x0, x1, y0, y1] = clipX(B, c); top += ' ' + d([[x0, y0, 0], [x0, y1, 0], [x1, y1, 0], [x1, y0, 0]]); }
    P(g, top, F('grass') + ';fill-rule:evenodd'); P(g, top, 'fill:url(#pr-p-grass);fill-rule:evenodd'); P(g, top, F('halo', 0.08) + ';fill-rule:evenodd');
    // homlok- és jobb oldal: a rétegek a gödrök metszete nélkül (kivágás: evenodd vágómaszk)
    const side = (pts, gaps, ptsAt, shade) => {
      const id = 'obl' + ++OBL_ID, cp = el('clipPath', { id }, g);
      el('path', { d: d(pts) + gaps.map((q) => ' ' + d(q)).join(''), 'clip-rule': 'evenodd' }, cp);
      const sg = g_(g, { 'clip-path': `url(#${id})` });
      O.bands(sg, B.layers, 0, B.zb, ptsAt, shade);
      P(sg, d(pts.slice(0, 2).concat([[pts[1][0], pts[1][1], -0.12], [pts[0][0], pts[0][1], -0.12]])), F('top', 0.55));   // humusz
    };
    side([[B.x0, 0, 0], [B.x1, 0, 0], [B.x1, 0, B.zb], [B.x0, 0, B.zb]],
      cavs.filter((c) => c.y0 <= 0).map((c) => [[c.x0, 0, 0], [c.x0, 0, c.z], [c.x1, 0, c.z], [c.x1, 0, 0]]),
      (zt, zb) => [[B.x0, 0, zt], [B.x1, 0, zt], [B.x1, 0, zb], [B.x0, 0, zb]], 0);
    side([[B.x1, 0, 0], [B.x1, B.Y, 0], [B.x1, B.Y, B.zb], [B.x1, 0, B.zb]],
      cavs.filter((c) => c.x1 >= B.x1).map((c) => { const y0 = Math.max(0, c.y0), y1 = Math.min(B.Y, c.y1); return [[B.x1, y0, 0], [B.x1, y0, c.z], [B.x1, y1, c.z], [B.x1, y1, 0]]; }),
      (zt, zb) => [[B.x1, 0, zt], [B.x1, B.Y, zt], [B.x1, B.Y, zb], [B.x1, 0, zb]], 0.2);
    // élek
    const E = SK('dark', 1.1, 'opacity:.55;stroke-linejoin:round') + ';fill:none';
    P(g, d([[B.x0, B.Y, 0], [B.x1, B.Y, 0], [B.x1, 0, 0], [B.x0, 0, 0]]).slice(0, -1), E);
    P(g, d([[B.x1, 0, 0], [B.x1, 0, B.zb]]).slice(0, -1), E);
    P(g, d([[B.x1, B.Y, 0], [B.x1, B.Y, B.zb]]).slice(0, -1), E);
  };
  /** gödör belseje: hátsó és bal fal, fenék – a nyílásra és a metszetre vágva. Visszaadja a vágott csoportot (a tartalomnak).
   *  w: a falak kitöltése (alapból a rétegek), floor: a fenék kitöltése */
  O.cavity = (g, B, c, w = {}) => {
    const [x0, x1, y0, y1] = clipX(B, c);
    const id = 'obl' + ++OBL_ID, cp = el('clipPath', { id }, g);
    let dd = d([[x0, y0, 0], [x0, y1, 0], [x1, y1, 0], [x1, y0, 0]]);
    if (c.y0 <= 0) dd += ' ' + d([[x0, 0, 0], [x0, 0, c.z], [x1, 0, c.z], [x1, 0, 0]]);
    if (c.x1 >= B.x1) dd += ' ' + d([[B.x1, y0, 0], [B.x1, y0, c.z], [B.x1, y1, c.z], [B.x1, y1, 0]]);
    el('path', { d: dd }, cp);
    const cg = g_(g, { 'clip-path': `url(#${id})` });
    O.face(cg, [[x0, y0, c.z], [x1, y0, c.z], [x1, y1, c.z], [x0, y1, c.z]], w.floor ?? O.soil(B.layers[B.layers.length - 1].k), 0.18);
    if (y1 < B.Y) { if (w.back) O.face(cg, [[x0, y1, 0], [x1, y1, 0], [x1, y1, c.z], [x0, y1, c.z]], w.back, 0.14); else O.bands(cg, B.layers, 0, c.z, (zt, zb) => [[x0, y1, zt], [x1, y1, zt], [x1, y1, zb], [x0, y1, zb]], 0.16); }
    if (x0 > B.x0) { if (w.left) O.face(cg, [[x0, y0, 0], [x0, y1, 0], [x0, y1, c.z], [x0, y0, c.z]], w.left, 0.3); else O.bands(cg, B.layers, 0, c.z, (zt, zb) => [[x0, y0, zt], [x0, y1, zt], [x0, y1, zb], [x0, y0, zb]], 0.32); }
    return cg;
  };
  /** y irányú henger (cső): r sugár, tengely (x, z), y0 → y1; st: palást, a homloklap a hívóé */
  O.cylY = (g, x, z, r, y0, y1, st) => {
    const [ax, ay] = p(x, y0, z), [bx, by] = p(x, y1, z), L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L, ny = (bx - ax) / L, R2 = r * s;
    P(g, `M${(ax + nx * R2).toFixed(1)} ${(ay + ny * R2).toFixed(1)} L${(bx + nx * R2).toFixed(1)} ${(by + ny * R2).toFixed(1)} A${R2} ${R2} 0 0 0 ${(bx - nx * R2).toFixed(1)} ${(by - ny * R2).toFixed(1)} L${(ax - nx * R2).toFixed(1)} ${(ay - ny * R2).toFixed(1)}Z`, st);
  };
  /** x irányú rúd (dúc, cső) két pont között a képsíkban */
  O.rodX = (g, x0, x1, y, z, r, st) => { const [ax, ay] = p(x0, y, z), [bx, by] = p(x1, y, z); Ln(g, ax, ay, bx, by, st + `;stroke-width:${(2 * r * s).toFixed(1)};stroke-linecap:butt`); };
  /** talajkupac (depónia): elliptikus halom a terepen, (cx, cy) közép, rx × ry alap, hh magasság; hátulról előre rajzolt, fénnyel árnyalt rácsból */
  O.mound = (g, cx, cy, rx, ry, hh, k = 'clay') => {
    const n = 16, m = 12, zf = (u, w) => { const q = 1 - u * u - w * w; return q > 0 ? hh * Math.pow(q, 0.75) : 0; };
    const L = [-0.45, -0.55, 0.7], ln = Math.hypot(...L);
    for (let j = m - 1; j >= 0; j--) for (let i = 0; i < n; i++) {
      const u0 = -1 + (2 * i) / n, u1 = u0 + 2 / n, w0 = -1 + (2 * j) / m, w1 = w0 + 2 / m;
      const z00 = zf(u0, w0), z10 = zf(u1, w0), z11 = zf(u1, w1), z01 = zf(u0, w1);
      if (z00 + z10 + z11 + z01 <= 0) continue;
      const dx = 2 * rx / n, dy = 2 * ry / m, gx = ((z10 + z11) - (z00 + z01)) / (2 * dx), gy = ((z01 + z11) - (z00 + z10)) / (2 * dy);
      const nn = Math.hypot(gx, gy, 1), dot = (-gx * L[0] - gy * L[1] + L[2]) / (nn * ln);
      const q = [[cx + u0 * rx, cy + w0 * ry, z00], [cx + u1 * rx, cy + w0 * ry, z10], [cx + u1 * rx, cy + w1 * ry, z11], [cx + u0 * rx, cy + w1 * ry, z01]];
      const dd = d(q); P(g, dd, O.soil(k) + ';stroke:none'); P(g, dd, F('dark', Math.max(0, Math.min(0.38, 0.32 - 0.3 * dot))) + `;stroke:${v('clay')};stroke-width:.35;stroke-opacity:.35`);
    }
  };
  return O;
}
