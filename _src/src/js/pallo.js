// Pallózási módok lépésről lépésre (2.3) – részletes metszet: a metszősík mögött perspektívában folytatódó árok,
// az árok tengelyében álló, hosszirányban kiemelő kotró (elölnézet), kidolgozott munkások, pallók, hevederek, dúcok, ékek, cső a legalsó dúcsor alatt.
// A rajzoló (renderPallo) a 2.3 alatti álló ábráknak is ez (figs.js).
import { register, shell, seg, h, figure, clamp, lerp, fmt, onTheme, EN } from './core.js';
import { K, stage, autoRedraw } from './scene.js';
import { stepper } from './ch_ducolas.js';
const { v, F, SK, g_, R, P, C, E, Ln } = K;

/* ================================================================ geometria (m → px) */
const W = 760, HH = 470, S = 62, GY = 190, H = 3.0;
const CX = 344, BW = 1.4, XL = CX - (BW * S) / 2, XR = CX + (BW * S) / 2;
const TP = 0.05, WB = 0.16, RS = 0.07, TS = 0.05;   // palló, heveder, gömbfa dúc sugara, acélpalló
const y = (z) => GY + z * S;
const D0 = 5.5, DM = 5.4, DIG = 0.75, MAN = 0.6;   // kamera távolsága, a dúcolt árokszakasz hossza (utána a kiemelés frontja), az oldalt álló gép és a munkás helye a metszősík mögött
const fd = (d) => D0 / (D0 + d);
const pp = (x, yy, d) => { const f = fd(d); return [CX + (x - CX) * f, GY + (yy - GY) * f]; };
const inv = (pt, d) => { const f = fd(d); return [CX + (pt[0] - CX) / f, GY + (pt[1] - GY) / f]; };
const f1 = (n) => (Math.round(n * 10) / 10).toString();
const pts = (a, close = true) => 'M' + a.map((p) => f1(p[0]) + ' ' + f1(p[1])).join(' L') + (close ? 'Z' : '');
const sm = (t) => t * t * (3 - 2 * t);
const k01 = (s, a, b = a + 1) => clamp((s - a) / (b - a), 0, 1);
const win = (s, a, b, f = 0.08) => Math.min(k01(s, a, a + f), 1 - k01(s, b - f, b));
const scl = (g, f, x = CX, yy = GY) => g_(g, { transform: `translate(${f1(x)} ${f1(yy)}) scale(${f.toFixed(4)}) translate(${f1(-x)} ${f1(-yy)})` });
const op = (g, o) => (o >= 0.999 ? g : g_(g, { style: `opacity:${Math.max(0, o).toFixed(2)}` }));
const STA = [1.2, 2.8, 4.4];                     // dúcállások a metszősík mögött (m), kb. 1,6 m-enként

/* ================================================================ színátmenetek (egyszer) */
function defs() {
  K.defs();
  if (document.getElementById('pz-log')) return;
  const d = document.querySelector('#pr-defs defs');
  const lg = (id, stops, a) => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient'); g.id = id; for (const [k, val] of Object.entries(a)) g.setAttribute(k, val); stops.forEach(([o, c, opv]) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'stop'); s.setAttribute('offset', o); s.setAttribute('style', `stop-color:${c}` + (opv != null ? `;stop-opacity:${opv}` : '')); g.append(s); }); d.append(g); };
  lg('pz-log', [[0, v('halo'), 0.0], [0.18, v('halo'), 0.32], [0.45, '#000', 0], [1, '#000', 0.34]], { x1: 0, y1: 0, x2: 0, y2: 1 });
  lg('pz-logv', [[0, '#000', 0.22], [0.35, v('halo'), 0.22], [0.6, '#000', 0], [1, '#000', 0.3]], { x1: 0, y1: 0, x2: 1, y2: 0 });
  lg('pz-fog', [[0, '#000', 0], [1, '#000', 0.55]], { x1: 0, y1: 1, x2: 0, y2: 0 });
  lg('pz-sky', [[0, v('halo'), 0.0], [1, v('halo'), 0.25]], { x1: 0, y1: 0, x2: 0, y2: 1 });
  lg('pz-boom', [[0, v('halo'), 0.35], [0.4, v('halo'), 0], [1, '#000', 0.22]], { x1: 0, y1: 0, x2: 0, y2: 1 });
  lg('pz-pipe', [[0, v('halo'), 0.4], [0.5, v('halo'), 0], [1, '#000', 0.35]], { x1: 0, y1: 0, x2: 0, y2: 1 });
}

/* ================================================================ munkás – kidolgozott alak (oldalnézet), kesztyűs kézzel */
const rad = (a) => (a * Math.PI) / 180;
function limb(g, ptsA, w, col, edge) {
  const d = 'M' + ptsA.map((p) => f1(p[0]) + ' ' + f1(p[1])).join(' L');
  P(g, d, SK(edge, w + 1.6, 'stroke-linecap:round;stroke-linejoin:round'));
  P(g, d, SK(col, w, 'stroke-linecap:round;stroke-linejoin:round'));
}
function glove(g, wx, wy, ang, s, grip, back) {
  const c = Math.cos(ang), sn = Math.sin(ang), hx = wx + c * 0.05 * s, hy = wy + sn * 0.05 * s;
  const deg = (ang * 180) / Math.PI;
  E(g, hx, hy, 0.065 * s, grip ? 0.05 * s : 0.04 * s, F(back ? 'dark' : 'glove') + `;stroke:${v('dark')};stroke-width:.7`, { transform: `rotate(${deg.toFixed(1)} ${f1(hx)} ${f1(hy)})` });
  // hüvelykujj
  const tx = hx - sn * 0.035 * s + c * 0.01 * s, ty = hy + c * 0.035 * s + sn * 0.01 * s;
  E(g, tx, ty, 0.03 * s, 0.017 * s, F(back ? 'dark' : 'glove') + `;stroke:${v('dark')};stroke-width:.6`, { transform: `rotate(${(deg + 35).toFixed(1)} ${f1(tx)} ${f1(ty)})` });
  // mandzsetta
  Ln(g, wx - sn * 0.035 * s, wy + c * 0.035 * s, wx + sn * 0.035 * s, wy - c * 0.035 * s, SK('vest2', 0.03 * s, 'stroke-linecap:round'));
  return [hx, hy];
}
/**
 * Munkás. o: { x, gy, s (px/m), face (1: jobbra néz), squat 0…1, lean (°), hands: [hátsó, első] célpont vagy null, grip: [bool, bool],
 * feet: [hátsó, első] x, look (fej billentése °), vest: 'o' | 'y', cap }
 */
function worker(g0, o) {
  const s = o.s, f = o.face ?? 1, sq = o.squat ?? 0, w = g_(g0, { class: 'pz-man' });
  const th = 0.45 * s, sh = 0.45 * s, ua = 0.3 * s, fa = 0.28 * s, to = 0.52 * s;
  const lean = rad(o.lean ?? (4 + 30 * sq));
  const hipY = o.gy - 0.09 * s - (th + sh) * (1 - 0.5 * sq), hx = o.x;
  const shx = hx + f * Math.sin(lean) * to, shy = hipY - Math.cos(lean) * to;
  const feet = o.feet ?? [hx - f * (0.1 + 0.08 * sq) * s, hx + f * (0.16 + 0.12 * sq) * s];
  const leg = (fx, col, edge) => {
    const [kx, ky, ax, ay] = K.ik2(hx, hipY, fx, o.gy - 0.08 * s, th, sh, -f);
    limb(w, [[hx, hipY], [kx, ky], [ax, ay]], 0.15 * s, col, edge);
    // térdvédő és fényvisszaverő csík
    Ln(w, lerp(kx, ax, 0.38), lerp(ky, ay, 0.38), lerp(kx, ax, 0.5), lerp(ky, ay, 0.5), SK('refl', 0.15 * s));
    // bakancs: sarok → orr, vastag talp
    const bx = ax - f * 0.06 * s, by = o.gy;
    P(w, pts([[bx, by - 0.02 * s], [bx, by - 0.12 * s], [ax + f * 0.06 * s, by - 0.13 * s], [ax + f * 0.2 * s, by - 0.06 * s], [ax + f * 0.21 * s, by - 0.02 * s]]), F('boot') + `;stroke:${v('dark')};stroke-width:.7;stroke-linejoin:round`);
    R(w, Math.min(bx, ax + f * 0.21 * s) - 0.5, by - 0.03 * s, Math.abs(ax + f * 0.21 * s - bx) + 1, 0.03 * s, F('dark'), { rx: 0.012 * s });
  };
  const arm = (hand, back, grip) => {
    const sx = shx - f * 0.03 * s, sy = shy + 0.06 * s;
    const tgt = hand || [sx + f * 0.05 * s, sy + 0.55 * s];
    const [ex, ey, wx, wy] = K.ik2(sx, sy, tgt[0], tgt[1], ua, fa, f);
    limb(w, [[sx, sy], [ex, ey]], 0.12 * s, back ? 'shirt' : 'shirt', 'dark');
    limb(w, [[ex, ey], [lerp(ex, wx, 0.92), lerp(ey, wy, 0.92)]], 0.1 * s, back ? 'shirt' : 'shirt', 'dark');
    glove(w, wx, wy, Math.atan2(wy - ey, wx - ex), s, grip, back);
    return [ex, ey, wx, wy];
  };
  leg(feet[0], 'trous2', 'dark');
  arm(o.hands && o.hands[0], true, o.grip && o.grip[0]);
  leg(feet[1], 'trous', 'dark');
  // törzs: ing, mellény (fényvisszaverő csíkokkal), öv
  const nx = Math.cos(lean) * f, ny = Math.sin(lean);
  const at = (t, s2) => [lerp(hx, shx, t) + nx * s2, lerp(hipY, shy, t) + ny * s2];
  const wf = [0.14, 0.17, 0.165, 0.12], wbk = [0.13, 0.14, 0.14, 0.12], ts = [-0.06, 0.38, 0.82, 1.02];
  const body = [...ts.map((t, i) => at(t, wf[i] * s)), ...ts.slice().reverse().map((t, i) => at(t, -wbk[3 - i] * s))];
  P(w, pts(body), F('vest') + `;stroke:${v('vest2')};stroke-width:1;stroke-linejoin:round`);
  for (const t of [0.3, 0.55]) { const a = at(t, 0.175 * s), b = at(t, -0.14 * s); Ln(w, a[0], a[1], b[0], b[1], SK('refl', 0.055 * s)); }
  { const a = at(0.96, 0.02 * s), b = at(0.6, 0.06 * s); Ln(w, a[0], a[1], b[0], b[1], SK('refl', 0.04 * s, 'opacity:.9')); }
  { const a = at(0.02, 0.15 * s), b = at(0.02, -0.14 * s); Ln(w, a[0], a[1], b[0], b[1], SK('dark', 0.05 * s)); }
  // fej: nyak, arc profilból, fül, szem, orr, sisak
  const hl = lean * 0.6 + rad(o.look ?? 0) * f, hx2 = shx + f * Math.sin(hl) * 0.21 * s, hy2 = shy - Math.cos(hl) * 0.21 * s, hr = 0.105 * s;
  Ln(w, shx, shy, lerp(shx, hx2, 0.7), lerp(shy, hy2, 0.7), SK('skin2', 0.08 * s, 'stroke-linecap:round'));
  C(w, hx2, hy2, hr, F('skin') + `;stroke:${v('skin2')};stroke-width:.7`);
  P(w, `M${f1(hx2 + f * hr * 0.88)} ${f1(hy2 - 0.01 * s)} l${f1(f * 0.04 * s)} ${f1(0.035 * s)} l${f1(-f * 0.038 * s)} ${f1(0.012 * s)}Z`, F('skin') + `;stroke:${v('skin2')};stroke-width:.6`);
  C(w, hx2 + f * hr * 0.5, hy2 - 0.015 * s, 0.012 * s, F('dark'));
  E(w, hx2 - f * hr * 0.15, hy2 + 0.005 * s, 0.022 * s, 0.03 * s, F('skin2'));
  Ln(w, hx2 + f * hr * 0.55, hy2 + 0.05 * s, hx2 + f * hr * 0.82, hy2 + 0.045 * s, SK('skin2', 0.012 * s, 'stroke-linecap:round'));
  P(w, `M${f1(hx2 - f * hr * 0.95)} ${f1(hy2 + 0.02 * s)} q${f1(-f * 0.01 * s)} ${f1(0.05 * s)} ${f1(f * 0.04 * s)} ${f1(0.07 * s)}`, SK('trous2', 0.02 * s, 'opacity:.7'));
  const hc = o.cap ? 'trous' : 'helmet', hc2 = o.cap ? 'trous2' : 'helmet2';
  const hb = hy2 - 0.02 * s;
  P(w, `M${f1(hx2 - hr * 1.12)} ${f1(hb)} Q${f1(hx2 - hr * 1.08)} ${f1(hy2 - hr * 1.9)} ${f1(hx2)} ${f1(hy2 - hr * 1.9)} Q${f1(hx2 + hr * 1.08)} ${f1(hy2 - hr * 1.9)} ${f1(hx2 + hr * 1.12)} ${f1(hb)}Z`, F(hc) + `;stroke:${v(hc2)};stroke-width:.8`);
  Ln(w, hx2, hy2 - hr * 1.88, hx2, hb, SK(hc2, 0.02 * s, 'opacity:.55'));
  Ln(w, hx2 - f * hr * 1.2, hb, hx2 + f * hr * 1.85, hb + 0.006 * s, SK(hc, 0.04 * s, 'stroke-linecap:round'));
  const fr = arm(o.hands && o.hands[1], false, o.grip && o.grip[1]);
  return { sh: [shx, shy], hip: [hx, hipY], head: [hx2, hy2], hand: [fr[2], fr[3]] };
}
/** nagykalapács (ékek beverése): markolat a két kéz között, a fej a végén */
function sledge(g, a, b, len) {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(ang), s = Math.sin(ang);
  const ex = a[0] + c * len, ey = a[1] + s * len;
  Ln(g, a[0] - c * 4, a[1] - s * 4, ex, ey, SK('timber2', 3.4, 'stroke-linecap:round'));
  Ln(g, a[0] - c * 4, a[1] - s * 4, ex, ey, SK('timber', 2, 'stroke-linecap:round'));
  const hw = 7.5, hh2 = 4.2;
  P(g, pts([[ex - s * hw - c * hh2, ey + c * hw - s * hh2], [ex + s * hw - c * hh2, ey - c * hw - s * hh2], [ex + s * hw + c * hh2, ey - c * hw + s * hh2], [ex - s * hw + c * hh2, ey + c * hw + s * hh2]]), F('steel3') + `;stroke:${v('dark')};stroke-width:.8`);
  return [ex, ey];
}

/** kézi ékverő kalapács (kb. 0,35 m-es nyél) */
function clubHammer(g, head, grip) {
  const ang = Math.atan2(grip[1] - head[1], grip[0] - head[0]), c = Math.cos(ang), s = Math.sin(ang);
  Ln(g, head[0], head[1], grip[0] + c * 3, grip[1] + s * 3, SK('timber2', 3.2, 'stroke-linecap:round'));
  Ln(g, head[0], head[1], grip[0] + c * 3, grip[1] + s * 3, SK('timber', 1.8, 'stroke-linecap:round'));
  const hw = 0.07 * S, hh2 = 0.035 * S;
  P(g, pts([[head[0] - s * hw - c * hh2, head[1] + c * hw - s * hh2], [head[0] + s * hw - c * hh2, head[1] - c * hw - s * hh2], [head[0] + s * hw + c * hh2, head[1] - c * hw + s * hh2], [head[0] - s * hw + c * hh2, head[1] + c * hw + s * hh2]]), F('steel3') + `;stroke:${v('dark')};stroke-width:.8`);
}
/** fa bak (fellépő) a munkás alatt, hogy elérje a felső dúcsort */
function trestle(g, x, gy) {
  const w = 0.5 * S, hh = 0.5 * S, x0 = x - w / 2;
  R(g, x0, gy, w, 0.06 * S, F('timber') + `;stroke:${v('timber2')};stroke-width:.8`);
  for (const dx of [0.06, 0.38]) R(g, x0 + dx * S, gy + 0.06 * S, 0.06 * S, hh - 0.06 * S, F('timber') + `;stroke:${v('timber2')};stroke-width:.7`);
  Ln(g, x0 + 0.08 * S, gy + hh * 0.6, x0 + w - 0.08 * S, gy + hh * 0.6, SK('timber2', 1.6));
}
/* ------------------------------------------------ munkáspózok */
const WIN = XL + (TP + WB) * S;                       // a bal oldali heveder belső síkja
const sup = (st) => st.men.push({ sup: true, x: 120, gy: GY, face: 1 });
/** ékbeverés a legközelebbi dúcállásban (bal ék), az árokban álló munkás; z: dúcsor, fl: a fenék, t: a mozdulat ideje */
function hammerAt(st, z, fl, t) {
  const d = 0.72, tw = inv(pp(WIN + 4, y(z), STA[0]), d), high = fl - z > 2.05, gy = y(fl - (high ? 0.5 : 0));
  const sw = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 5);
  const head = [tw[0] + 0.03 * S + sw * 0.06 * S, tw[1] - sw * 0.3 * S], th = rad(lerp(10, -40, sw));
  const grip = [head[0] + Math.cos(th) * 0.34 * S, head[1] + Math.sin(th) * 0.34 * S];
  st.men.push({ d, x: tw[0] + 0.66 * S, gy, stand: high, face: -1, lean: 14, hands: [[tw[0] + 0.24 * S, tw[1] - 0.02 * S], grip], grip: [1, 1], tool: [head, grip] });
}
/** heveder vagy dúc tartása a bal falnál (z magasságban) */
function holdAt(st, z, fl) {
  const d = 0.72, tw = inv(pp(WIN, y(z), STA[0]), d), high = fl - z > 2.05, gy = y(fl - (high ? 0.5 : 0));
  st.men.push({ d, x: tw[0] + 0.55 * S, gy, stand: high, face: -1, lean: 10, hands: [[tw[0] + 0.06 * S, tw[1] + 0.06 * S], [tw[0] + 0.1 * S, tw[1] - 0.05 * S]], grip: [1, 1] });
}
/** csavarorsós dúc meghúzása a forgatóanyánál */
function propAt(st, z, fl) {
  const d = 0.72, nut = inv(pp(CX, y(z), STA[0]), d), high = fl - z > 2.05, gy = y(fl - (high ? 0.5 : 0));
  st.men.push({ d, x: nut[0] + 0.42 * S, gy, stand: high, face: -1, lean: 12, hands: [[nut[0] - 0.02 * S, nut[1] + 0.04 * S], [nut[0] + 0.04 * S, nut[1] - 0.05 * S]], grip: [1, 1] });
}
/** csőfektetés: a homokágyon guggolva igazítja a csövet */
const pipeMan = (st, lift = 0) => st.men.push({ d: 0.95, x: CX - 0.42 * S, gy: y(H - 0.15), face: 1, squat: 0.45, hands: [[CX - 0.22 * S, y(PZ) - 0.12 * S - lift * S], [CX - 0.08 * S, y(PZ) - 0.22 * S - lift * S]], grip: [1, 1] });

/* ================================================================ kotrógép oldalnézetben (8 t-s, gumilánctalpas): az árok mellett áll – emelésnél (cső) és a rázófejes pallóverésnél */
const LB1 = 3.0, LB2 = 1.8, LBK = 0.74;   // gém, karszár, kanál (m)
function excavator(g0, o) {
  const s = S, X0 = o.X0, gy = GY, e = g_(g0, { class: 'pz-exc' });
  const m = (dx, dz) => [X0 + dx * s, gy - dz * s];
  // --- futómű
  const tl = 2.5, th = 0.56;
  P(e, `M${f1(X0 + 0.28 * s)} ${f1(gy)} H${f1(X0 + (tl - 0.28) * s)} A${f1(0.28 * s)} ${f1(0.28 * s)} 0 0 0 ${f1(X0 + (tl - 0.28) * s)} ${f1(gy - th * s)} H${f1(X0 + 0.28 * s)} A${f1(0.28 * s)} ${f1(0.28 * s)} 0 0 0 ${f1(X0 + 0.28 * s)} ${f1(gy)}Z`, F('dark') + `;stroke:${v('dark2')};stroke-width:1`);
  R(e, X0 + 0.28 * s, gy - 0.05 * s, (tl - 0.56) * s, 0.05 * s, 'fill:url(#pr-p-shoe)');
  R(e, X0 + 0.28 * s, gy - th * s, (tl - 0.56) * s, 0.05 * s, 'fill:url(#pr-p-shoe)');
  R(e, X0 + 0.22 * s, gy - 0.44 * s, (tl - 0.44) * s, 0.3 * s, F('dark2'), { rx: 0.08 * s });
  for (const [dx, r] of [[0.28, 0.2], [tl - 0.28, 0.21]]) { const [a, b] = m(dx, 0.28); C(e, a, b, r * s, F('steel3') + `;stroke:${v('dark')};stroke-width:1`); C(e, a, b, r * 0.45 * s, F('dark2')); }
  { const [a, b] = m(tl - 0.28, 0.28); for (let k = 0; k < 10; k++) { const an = (k / 10) * Math.PI * 2; Ln(e, a + Math.cos(an) * 0.13 * s, b + Math.sin(an) * 0.13 * s, a + Math.cos(an) * 0.2 * s, b + Math.sin(an) * 0.2 * s, SK('dark', 1.4)); } }
  for (let k = 0; k < 4; k++) { const [a, b] = m(0.62 + k * 0.42, 0.12); C(e, a, b, 0.07 * s, F('steel2') + `;stroke:${v('dark')};stroke-width:.8`); }
  { const [a, b] = m(1.25, 0.47); C(e, a, b, 0.055 * s, F('steel2')); }
  // tolólap a hátsó végen
  P(e, pts([m(tl - 0.05, 0.05), m(tl + 0.28, 0.0), m(tl + 0.3, 0.42), m(tl - 0.05, 0.36)]), F('exc') + `;stroke:${v('exc3')};stroke-width:.9`);
  // --- felsővázszerkezet
  const zb = th + 0.08;
  R(e, X0 + 0.6 * s, gy - zb * s, 1.3 * s, 0.08 * s, F('dark'));
  P(e, pts([m(-0.05, zb), m(-0.05, zb + 0.6), m(0.35, zb + 0.72), m(2.45, zb + 0.72), m(2.78, zb + 0.55), m(2.82, zb + 0.08), m(2.6, zb)]), F('exc') + `;stroke:${v('exc3')};stroke-width:1;stroke-linejoin:round`);
  P(e, pts([m(-0.05, zb), m(-0.05, zb + 0.6), m(0.35, zb + 0.72), m(2.45, zb + 0.72), m(2.78, zb + 0.55), m(2.82, zb + 0.08), m(2.6, zb)]), 'fill:url(#pz-boom)');
  // ellensúly és motorház
  P(e, pts([m(2.05, zb), m(2.05, zb + 0.66), m(2.45, zb + 0.66), m(2.74, zb + 0.5), m(2.78, zb + 0.08), m(2.6, zb)]), F('exc2') + `;stroke:${v('exc3')};stroke-width:.8`);
  for (let k = 0; k < 6; k++) Ln(e, ...m(1.42 + k * 0.08, zb + 0.18), ...m(1.42 + k * 0.08, zb + 0.5), SK('exc3', 1.2, 'opacity:.75'));
  R(e, ...m(1.8, zb + 0.98), 0.07 * s, 0.28 * s, F('dark2'), { rx: 1.5 });
  Ln(e, ...m(0.1, zb + 0.03), ...m(2.6, zb + 0.03), SK('dark', 1.2, 'opacity:.6'));
  // fülke
  const cab = [m(0.05, zb + 0.66), m(0.05, zb + 1.78), m(0.22, zb + 1.92), m(1.05, zb + 1.92), m(1.18, zb + 1.8), m(1.18, zb + 0.66)];
  P(e, pts(cab), F('dark2') + `;stroke:${v('dark')};stroke-width:1.2;stroke-linejoin:round`);
  const gl = [m(0.13, zb + 0.78), m(0.13, zb + 1.74), m(0.26, zb + 1.84), m(0.58, zb + 1.84), m(0.58, zb + 0.78)];
  const gl2 = [m(0.66, zb + 0.78), m(0.66, zb + 1.84), m(1.02, zb + 1.84), m(1.1, zb + 1.76), m(1.1, zb + 0.78)];
  P(e, pts(gl), 'fill:url(#pr-glass)' + `;stroke:${v('dark')};stroke-width:.8`);
  P(e, pts(gl2), 'fill:url(#pr-glass)' + `;stroke:${v('dark')};stroke-width:.8`);
  // kezelő a fülkében: sisak, váll, kéz a botkormányon
  { const [ox, oy] = m(0.72, zb + 1.32); P(e, pts([[ox - 0.1 * s, oy + 0.34 * s], [ox - 0.16 * s, oy + 0.02 * s], [ox + 0.12 * s, oy - 0.02 * s], [ox + 0.18 * s, oy + 0.34 * s]]), F('vest') + ';opacity:.9');
    C(e, ox, oy - 0.14 * s, 0.1 * s, F('skin')); P(e, `M${f1(ox - 0.11 * s)} ${f1(oy - 0.15 * s)} Q${f1(ox)} ${f1(oy - 0.36 * s)} ${f1(ox + 0.11 * s)} ${f1(oy - 0.15 * s)}Z`, F('helmet') + `;stroke:${v('helmet2')};stroke-width:.6`);
    Ln(e, ox - 0.12 * s, oy + 0.1 * s, ox - 0.3 * s, oy + 0.26 * s, SK('shirt', 0.08 * s, 'stroke-linecap:round')); C(e, ox - 0.31 * s, oy + 0.27 * s, 0.045 * s, F('glove')); }
  Ln(e, ...m(0.58, zb + 0.7), ...m(0.58, zb + 1.86), SK('dark', 2));
  R(e, ...m(0.16, zb + 2.0), 0.18 * s, 0.07 * s, F('lamp') + `;stroke:${v('dark')};stroke-width:.6`, { rx: 2 });
  Ln(e, ...m(1.12, zb + 1.5), ...m(1.32, zb + 1.62), SK('dark', 1.4)); R(e, ...m(1.3, zb + 1.72), 0.06 * s, 0.14 * s, F('dark2'));
  for (const dz of [0.95, 1.25, 1.55]) Ln(e, ...m(1.2, zb + dz), ...m(1.2, zb + dz + 0.18), SK('steel1', 1.4, 'opacity:.8'));

  // --- munkaeszköz kinematikája: a kanálfog (T) és a kanál szöge (a) adott → kanálcsukló (Wp) → könyök (Bp)
  const Fp = m(-0.02, zb + 0.32);
  const a = o.a ?? Math.PI / 2, T = o.T;
  const lb = (o.tool === 'vib' ? 0.32 : LBK) * s;
  const Wp = o.tool === 'vib' ? [T[0], T[1] - lb] : [T[0] - Math.cos(a) * lb, T[1] - Math.sin(a) * lb];
  const [bx, by, wx, wy] = K.ik2(Fp[0], Fp[1], Wp[0], Wp[1], LB1 * s, LB2 * s, 1);
  const Bp = [bx, by];
  // gém: hajlított („banán”) alak
  const ux = (bx - Fp[0]) / (LB1 * s), uy = (by - Fp[1]) / (LB1 * s), nx = -uy, ny = ux;      // n: a gém „felső” oldala (a könyök felé)
  const bend = (t) => 0.42 * s * Math.sin(Math.PI * Math.min(1, t / 0.9)) ** 0.9;
  const cen = (t) => [Fp[0] + ux * LB1 * s * t + nx * bend(t), Fp[1] + uy * LB1 * s * t + ny * bend(t)];
  const wdt = (t) => (0.2 - 0.06 * t) * s;
  const up = [], dn = [];
  for (let i = 0; i <= 16; i++) { const t = i / 16, c = cen(t), wv = wdt(t); up.push([c[0] + nx * wv, c[1] + ny * wv]); dn.push([c[0] - nx * wv, c[1] - ny * wv]); }
  // gémhenger (a felsőváz és a gém alsó oldala között)
  const cyl = (p1, p2, r1, r2) => {
    const mx = lerp(p1[0], p2[0], 0.55), my = lerp(p1[1], p2[1], 0.55);
    Ln(e, p1[0], p1[1], mx, my, SK('dark', r1 * 2 + 1.2, 'stroke-linecap:round')); Ln(e, p1[0], p1[1], mx, my, SK('mach3', r1 * 2, 'stroke-linecap:round'));
    Ln(e, mx, my, p2[0], p2[1], SK('steel3', r2 * 2 + 1, 'stroke-linecap:round')); Ln(e, mx, my, p2[0], p2[1], SK('steel1', r2 * 2, 'stroke-linecap:round'));
    C(e, p1[0], p1[1], r1 * 0.8, F('dark')); C(e, p2[0], p2[1], r2 * 0.9, F('dark'));
  };
  const cb = cen(0.42);
  cyl(m(0.25, zb + 0.18), [cb[0] - nx * wdt(0.42) * 0.9, cb[1] - ny * wdt(0.42) * 0.9], 4.4, 2.6);
  P(e, pts([...up, ...dn.slice().reverse()]), F('exc') + `;stroke:${v('exc3')};stroke-width:1.1;stroke-linejoin:round`);
  P(e, pts([...up, ...dn.slice().reverse()]), 'fill:url(#pz-boom)');
  // a gém oldallemezének fénye és hidraulikacsövek
  P(e, 'M' + up.map((p, i) => { const q = dn[i]; return f1(lerp(p[0], q[0], 0.3)) + ' ' + f1(lerp(p[1], q[1], 0.3)); }).join(' L'), SK('halo', 1.4, 'opacity:.35'));
  P(e, 'M' + up.slice(2, 15).map((p) => f1(p[0] + nx * 2.2) + ' ' + f1(p[1] + ny * 2.2)).join(' L'), SK('dark', 1.6, 'opacity:.8'));
  C(e, Fp[0], Fp[1], 0.08 * s, F('dark') + `;stroke:${v('steel1')};stroke-width:.8`);
  // karszár: a könyöknél túlnyúló sarokkal (karhenger), a végén a kanálcsukló
  const sx = (wx - bx) / (LB2 * s), sy = (wy - by) / (LB2 * s), snx = sy, sny = -sx;
  const heel = [bx - sx * 0.42 * s + snx * 0.1 * s, by - sy * 0.42 * s + sny * 0.1 * s];
  const armPts = [heel, [bx + snx * 0.13 * s, by + sny * 0.13 * s], [wx + snx * 0.08 * s, wy + sny * 0.08 * s], [wx - snx * 0.08 * s, wy - sny * 0.08 * s], [bx - snx * 0.13 * s - sx * 0.1 * s, by - sny * 0.13 * s - sy * 0.1 * s], [heel[0] - snx * 0.12 * s, heel[1] - sny * 0.12 * s]];
  // karhenger: a gém felső oldaláról a karszár sarkához
  const ca = cen(0.62);
  cyl([ca[0] + nx * wdt(0.62), ca[1] + ny * wdt(0.62)], heel, 3.8, 2.3);
  P(e, pts(armPts), F('exc') + `;stroke:${v('exc3')};stroke-width:1.1;stroke-linejoin:round`);
  Ln(e, lerp(bx, wx, 0.05) + snx * 0.05 * s, lerp(by, wy, 0.05) + sny * 0.05 * s, lerp(bx, wx, 0.85) + snx * 0.04 * s, lerp(by, wy, 0.85) + sny * 0.04 * s, SK('halo', 1.2, 'opacity:.35'));
  C(e, bx, by, 0.075 * s, F('dark') + `;stroke:${v('steel1')};stroke-width:.8`);
  // kanálhenger a karszár hátán, csuklós kapcsolórúddal
  const k1 = [lerp(bx, wx, 0.18) + snx * 0.16 * s, lerp(by, wy, 0.18) + sny * 0.16 * s];
  const lk = [wx + snx * 0.16 * s + Math.cos(a) * 0.06 * s, wy + sny * 0.16 * s + Math.sin(a) * 0.06 * s];
  if (o.tool !== 'vib') { cyl(k1, lk, 3.2, 2); Ln(e, lk[0], lk[1], wx + Math.cos(a) * 0.2 * s, wy + Math.sin(a) * 0.2 * s, SK('dark', 2.6, 'stroke-linecap:round')); }
  // --- munkaeszköz
  if (o.tool === 'vib') {
    // rázófej: a karszár végén lóg, alul befogópofa
    const vb = [wx, wy];
    Ln(e, vb[0], vb[1], T[0], T[1] - 0.62 * s, SK('dark', 3));
    const u = K.vibroUnit(e, T[0], T[1], o.ph ?? 0, { w: 0.62 * s, hb: 0.44 * s, half: 0.06 * s });
    if (o.shake) for (const dx of [-1, 1]) P(e, `M${f1(T[0] + dx * 0.42 * s)} ${f1(u.mid - 8)} q${f1(dx * 5)} 4 0 8 q${f1(dx * -5)} 4 0 8`, SK('acc', 1.6, 'opacity:.8'));
  } else {
    // kanál: csukló (0,0) → fogél (LBK, 0) a helyi tengelyen; hátoldal a „v” irányban
    const c = Math.cos(a), sn = Math.sin(a), vx = -sn * (o.flip ?? 1), vy = c * (o.flip ?? 1);
    const q = (u2, v2) => [wx + c * u2 * s + vx * v2 * s, wy + sn * u2 * s + vy * v2 * s];
    const shell = [q(-0.04, -0.08), q(-0.02, 0.2), q(0.18, 0.42), q(0.46, 0.46), q(0.66, 0.3), q(0.74, 0.06), q(0.7, -0.02), q(0.62, 0.0)];
    if (o.load > 0.02) P(e, pts([q(0.08, 0.12 - 0.14 * o.load), q(0.25, 0.36), q(0.5, 0.4), q(0.64, 0.12), q(0.6, 0.02 - 0.12 * o.load), q(0.35, -0.04 - 0.1 * o.load)]), F(o.soil ?? 'clay') + `;stroke:${v('layer')};stroke-width:.7`);
    P(e, pts([...shell, q(0.58, 0.06), q(0.18, 0.12), q(0.06, 0.02)]), F('exc2') + `;stroke:${v('exc3')};stroke-width:1.1;stroke-linejoin:round`);
    P(e, pts([q(0.0, 0.18), q(0.18, 0.38), q(0.46, 0.42)], false), SK('exc3', 1.2, 'opacity:.6'));
    for (let i = 0; i < 4; i++) { const b0 = q(0.69 + i * 0.006, 0.02 + i * 0.07); P(e, pts([b0, [b0[0] + c * 0.09 * s, b0[1] + sn * 0.09 * s], [b0[0] + vx * 0.04 * s, b0[1] + vy * 0.04 * s]]), F('dark') + `;stroke:${v('dark')};stroke-width:.5`); }
    C(e, wx, wy, 0.06 * s, F('dark') + `;stroke:${v('steel1')};stroke-width:.8`);
    if (o.hook) { const hk = q(0.12, 0.47); C(e, hk[0], hk[1], 0.05 * s, SK('dark', 2.2) + ';fill:none'); }
  }
  return { F: Fp, B: Bp, W: [wx, wy], hook: o.tool !== 'vib' ? [wx + Math.cos(a) * 0.12 * s - Math.sin(a) * 0.47 * s * (o.flip ?? 1), wy + Math.sin(a) * 0.12 * s + Math.cos(a) * 0.47 * s * (o.flip ?? 1)] : null };
}
const EX0 = XR + 1.5 * S;                    // a lánctalp eleje 1,5 m-re az árok szélétől

/* ================================================================ kotró elölnézetben: az árok tengelyében, a kiemelés frontja mögött áll,
   és hosszirányban, maga felé húzva emel ki (kis 3D-s rajzoló: x oldalra, z fel, d a metszősík mögé, m; a szem a terep szintjén) */
const HEADR = 0.3;                                   // a kiemelés frontjának rézsűje (vízszintes / függőleges)
const XF = 0.2, DF = DM + HEADR * H + 0.3 + 1.85;     // a gép közepe: a gém a tengelyben (a gém 0,2 m-rel a gép közepétől jobbra ül)
const EF = { L1: 3.0, L2: 1.65, LB: 0.74, P0: [0.85, 1.25], BL: -0.2 };
const CAM3 = [0, 0, -D0];
const v3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], m3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crs3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm3 = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const P3 = (p) => pp(CX + p[0] * S, GY - p[1] * S, p[2]);
const LIGHT = nrm3([-0.45, 0.8, -0.55]);
/** egy keret (o: origó, A, B, N: tengelyek) téglatestje; c: [szín a 6 laphoz vagy egy], h: fél méretek */
function box3(faces, o, A, B, N, ha, hb, hn, col, opt = {}) {
  const P = (a, b, n) => v3(v3(v3(o, m3(A, a * ha)), m3(B, b * hb)), m3(N, n * hn));
  const F6 = [[A, [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]]], [m3(A, -1), [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]],
    [B, [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]]], [m3(B, -1), [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]],
    [N, [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [m3(N, -1), [[-1, -1, -1], [-1, 1, -1], [1, 1, -1], [1, -1, -1]]]];
  F6.forEach(([n, cs], i) => faces.push({ n, p: cs.map((c) => P(...c)), col: Array.isArray(col) ? col[i] : col, k: opt.k ?? 1, glass: opt.glass && opt.glass[i] }));
}
/** rúd (henger helyett nyolcszög-hasáb) két pont között */
function rod3(faces, a, b, r, col) {
  const ax = nrm3(sub3(b, a)); let u = crs3(ax, [0, 1, 0]); if (Math.hypot(...u) < 0.2) u = crs3(ax, [1, 0, 0]); u = nrm3(u); const w = crs3(ax, u);
  const n = 6, ring = (c) => Array.from({ length: n }, (_, i) => v3(c, v3(m3(u, Math.cos((i / n) * 2 * Math.PI) * r), m3(w, Math.sin((i / n) * 2 * Math.PI) * r))));
  const A = ring(a), B = ring(b);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; const nn = nrm3(v3(m3(u, Math.cos(((i + 0.5) / n) * 2 * Math.PI)), m3(w, Math.sin(((i + 0.5) / n) * 2 * Math.PI)))); faces.push({ n: nn, p: [A[i], A[j], B[j], B[i]], col, k: 1 }); }
}
/** a lapok kirajzolása: hátsó lapok eldobva, távolabbiak előbb, fény szerinti árnyalás */
function drawFaces(g, faces) {
  const vis = faces.filter((f) => { const c = f.p.reduce((s2, q) => v3(s2, q), [0, 0, 0]).map((x) => x / f.p.length); f.c = c; if (f.two) { if (dot3(f.n, sub3(CAM3, c)) < 0) f.n = m3(f.n, -1); return true; } return dot3(f.n, sub3(CAM3, c)) > 1e-4; });
  vis.forEach((f) => (f.dist = Math.hypot(...sub3(f.c, CAM3))));
  vis.sort((a, b) => b.dist - a.dist);
  for (const f of vis) {
    const q = f.p.map(P3), lit = Math.max(0, dot3(f.n, LIGHT));
    if (f.glass) { P(g, pts(q), 'fill:url(#pr-glass)' + `;stroke:${v('dark')};stroke-width:.6`); continue; }
    P(g, pts(q), F(f.col) + `;stroke:${v(f.col === 'exc' || f.col === 'exc2' ? 'exc3' : 'dark')};stroke-width:.5;stroke-linejoin:round`);
    const sh = (0.42 - 0.42 * lit) * f.k; if (sh > 0.02) P(g, pts(q), F('dark', sh.toFixed(2)));
  }
}
/** a gép rajza. o: { d0 (a gép közepének mélysége), x0, f, h, a (a kanálél és a kanál húrjának szöge, rad), psi (forgás, rad; − : a néző bal keze felé), load, soil } */
function excFront(g0, o) {
  const g = g_(g0, { class: 'pz-exc pz-excf' }), faces = [];
  const d0 = o.d0 ?? DF, x0 = o.x0 ?? XF, X = [1, 0, 0], Z = [0, 1, 0], Dd = [0, 0, 1];
  const O = [x0, 0, d0], Fw = [0, 0, -1], Lw = [1, 0, 0];
  const at = (f, l, z, fw = Fw, lw = Lw) => v3(v3(v3(O, m3(fw, f)), m3(lw, l)), [0, z, 0]);
  // alváz: két lánctalp, középső keret, tolólap elöl
  for (const sl of [-1, 1]) {
    box3(faces, at(0, sl * 0.93, 0.31), Dd, X, Z, 1.45, 0.23, 0.31, 'dark');
    box3(faces, at(-0.02, sl * 0.93, 0.31), Dd, X, Z, 1.3, 0.235, 0.2, 'dark2');   // görgők sávja
  }
  box3(faces, at(0, 0, 0.42), Dd, X, Z, 1.0, 0.7, 0.13, 'dark2');
  box3(faces, at(1.78, 0, 0.21), Dd, X, Z, 0.05, 1.0, 0.2, 'exc');
  for (const sl of [-1, 1]) rod3(faces, at(1.05, sl * 0.45, 0.38), at(1.72, sl * 0.45, 0.28), 0.06, 'exc2');
  // felsőváz (forgatva)
  const ps = o.psi ?? 0, fw = [Math.sin(ps), 0, -Math.cos(ps)], lw = [Math.cos(ps), 0, Math.sin(ps)];
  const U = (f, l, z) => at(f, l, z, fw, lw), Fv = fw, Lv = lw;
  box3(faces, U(0, 0, 0.67), Fv, Lv, Z, 0.55, 0.55, 0.05, 'dark');
  box3(faces, U(-0.15, 0, 1.02), Fv, Lv, Z, 1.05, 1.0, 0.3, 'exc');
  box3(faces, U(-1.12, 0, 1.0), Fv, Lv, Z, 0.16, 0.98, 0.34, 'exc2');                        // ellensúly
  box3(faces, U(-0.55, -0.5, 1.43), Fv, Lv, Z, 0.5, 0.45, 0.11, 'exc');                     // motorház
  box3(faces, U(-0.75, -0.3, 1.7), Fv, Lv, Z, 0.04, 0.04, 0.17, 'dark');                    // kipufogó
  box3(faces, U(0.3, 0.52, 1.9), Fv, Lv, Z, 0.52, 0.42, 0.58, 'dark2', { glass: [true, false, true, true, false, false] }); // fülke: elöl és oldalt üveg
  box3(faces, U(0.3, 0.52, 2.5), Fv, Lv, Z, 0.56, 0.46, 0.03, 'exc');                       // tető
  // munkaeszköz: a gém síkja a gép közepétől 0,2 m-re (a néző bal keze felé), így a tengelyben dolgozik
  const a = o.a ?? -Math.PI / 2, tipF = o.f, tipH = o.h, LB = EF.LB;
  const wf = tipF - Math.cos(a) * LB, wh = tipH - Math.sin(a) * LB;
  const [pf, ph] = EF.P0, dx = wf - pf, dy = wh - ph; let D = Math.hypot(dx, dy); D = Math.min(EF.L1 + EF.L2 - 1e-3, Math.max(Math.abs(EF.L1 - EF.L2) + 1e-3, D));
  const al = Math.atan2(dy, dx), be = Math.acos((EF.L1 * EF.L1 + D * D - EF.L2 * EF.L2) / (2 * EF.L1 * D)), t1 = al + be;
  const ef = pf + EF.L1 * Math.cos(t1), eh = ph + EF.L1 * Math.sin(t1);
  const wR = pf + D * Math.cos(al), hR = ph + D * Math.sin(al);
  const bl = EF.BL, B0 = U(pf, bl, ph), E1 = U(ef, bl, eh), W1 = U(wR, bl, hR), T1 = U(tipF, bl, tipH);
  // gém (két szakaszban, „banán”), karszár, hengerek
  const kneeF = lerp(pf, ef, 0.45) - 0.22 * Math.sin(t1), kneeH = lerp(ph, eh, 0.45) + 0.22 * Math.cos(t1);
  const K1 = U(kneeF, bl, kneeH);
  const seg3 = (a3, b3, wl, wn, col) => { const ax = nrm3(sub3(b3, a3)), N = nrm3(crs3(ax, Lv)); box3(faces, m3(v3(a3, b3), 0.5), ax, Lv, N, Math.hypot(...sub3(b3, a3)) / 2, wl, wn, col); };
  seg3(B0, K1, 0.11, 0.17, 'exc'); seg3(K1, E1, 0.1, 0.14, 'exc');
  const sax = nrm3(sub3(W1, E1)); const heel = v3(E1, m3(sax, -0.42));
  seg3(heel, W1, 0.085, 0.11, 'exc');
  rod3(faces, U(pf + 0.1, bl, ph - 0.35), v3(m3(v3(B0, K1), 0.5), [0, -0.12, 0]), 0.07, 'steel2');            // gémhenger
  rod3(faces, v3(m3(v3(K1, E1), 0.5), [0, 0.16, 0]), heel, 0.06, 'steel2');                                  // karhenger
  // kanál: a csukló (W1) és a fogél (T1) között, 0,6 m széles, hátoldala a néző felé ívelve
  const cax = nrm3(sub3(T1, W1)), cn = nrm3(crs3(Lv, cax));
  const Q = (u2, v2, l2) => v3(v3(v3(W1, m3(cax, u2 * LB / 0.74)), m3(cn, v2)), m3(Lv, l2));
  const prof = [[-0.04, -0.08], [-0.02, 0.2], [0.18, 0.42], [0.46, 0.46], [0.66, 0.3], [0.74, 0.06]];
  for (let i = 0; i < prof.length - 1; i++) { const [u1, w1] = prof[i], [u2, w2] = prof[i + 1]; const nn = nrm3(crs3(sub3(Q(u2, w2, 0), Q(u1, w1, 0)), Lv)); faces.push({ n: nn, p: [Q(u1, w1, -0.3), Q(u2, w2, -0.3), Q(u2, w2, 0.3), Q(u1, w1, 0.3)], col: 'exc2', k: 1, two: true }); }
  for (const sl of [-1, 1]) faces.push({ n: m3(Lv, sl), p: prof.map(([u2, w2]) => Q(u2, w2, sl * 0.3)), col: 'exc2', k: 0.8, two: true });
  if ((o.load ?? 0) > 0.05) { const L2 = o.load; faces.push({ n: cn, p: [Q(0.1, 0.05, -0.27), Q(0.62, 0.04, -0.27), Q(0.62, 0.04, 0.27), Q(0.1, 0.05, 0.27)].map((pq) => v3(pq, m3(cn, -0.12 * L2))), col: o.soil ? K.SOIL[o.soil][0] : 'clay', k: 0.6, two: true }); }
  for (let i = 0; i < 5; i++) box3(faces, Q(0.79, 0.02, -0.24 + i * 0.12), cax, Lv, cn, 0.06, 0.025, 0.02, 'steel3');
  // fülkében ülő kezelő (sisak, váll) – a fülke üvegén át
  drawFaces(g, faces);
  const hd = P3(U(0.32, 0.5, 2.05)), sh = P3(U(0.32, 0.5, 1.78)), f3 = fd(d0);
  P(g, pts([[sh[0] - 0.17 * S * f3, sh[1] + 0.12 * S * f3], [sh[0] - 0.15 * S * f3, sh[1] - 0.06 * S * f3], [sh[0] + 0.15 * S * f3, sh[1] - 0.06 * S * f3], [sh[0] + 0.17 * S * f3, sh[1] + 0.12 * S * f3]]), F('vest') + ';opacity:.85');
  C(g, hd[0], hd[1], 0.09 * S * f3, F('skin')); P(g, `M${f1(hd[0] - 0.1 * S * f3)} ${f1(hd[1] - 0.01 * S * f3)} Q${f1(hd[0])} ${f1(hd[1] - 0.2 * S * f3)} ${f1(hd[0] + 0.1 * S * f3)} ${f1(hd[1] - 0.01 * S * f3)}Z`, F('helmet'));
  return { tip: P3(T1), wrist: P3(W1), tipW: T1 };
}
/** kotrási ciklus elölnézetben: a kanál a dúcolt szakasz mögött, a frontnál le, maga felé húzva vág, kiemel, balra fordul és a depóniára ürít.
    e: a kiemelés mélysége (m), u ∈ [0, 1] */
function frontDigPose(u, eA, eB) {
  const fd0 = DF - (DM - 0.25), ff = DF - (DM + HEADR * eB + 0.05);     // a kanál indulása a fenéken (a front tövében) és a vágás vége (a front tetején)
  const K_ = [[0, fd0 + 0.05, 0.7, rad(-80), 0, 0], [0.16, fd0, -eA + 0.3, rad(-100), 0, 0], [0.3, fd0 - 0.05, -eB + 0.05, rad(-128), 0.1, 0],
    [0.45, ff + 0.1, -eB * 0.45, rad(-160), 0.6, 0], [0.55, ff - 0.05, 0.25, rad(-195), 1, 0], [0.65, ff + 0.3, 1.5, rad(-190), 1, -0.2],
    [0.77, 3.0, 1.9, rad(-188), 1, -1.45], [0.86, 3.1, 1.75, rad(-95), 0.05, -1.45], [0.94, fd0, 1.2, rad(-82), 0, -0.3], [1, fd0 + 0.05, 0.7, rad(-80), 0, 0]];
  let i = 0; while (i < K_.length - 2 && u > K_[i + 1][0]) i++;
  const A = K_[i], B = K_[i + 1], t = sm(clamp((u - A[0]) / (B[0] - A[0]), 0, 1)), L = (k) => lerp(A[k], B[k], t);
  const dig = i === 2 ? t : i > 2 ? 1 : 0;
  return { f: L(1), h: L(2), a: L(3), load: L(4), psi: L(5), dig, dump: i === 7 ? t : 0 };
}
/** szállítási / várakozó helyzet elölnézetben: kanál a földön a gép előtt; k = 0 hátrébb (3 m), k = 1 munkahelyzetben */
const FPARK = { d0: DF + 0.5, f: 2.75, h: 0.16, a: rad(-165), load: 0, psi: 0 };
const frontRest = (k) => { const u = sm(k); return { d0: lerp(FPARK.d0, DF, u), f: lerp(FPARK.f, DF - (DM - 0.2), u), h: lerp(FPARK.h, 0.7, u), a: lerp(FPARK.a, rad(-80), u), load: 0, psi: 0 }; };
/** a kiemelt föld a gép bal oldalán (a néző felől balra) – itt üríti a kanalat */
function backHeap(g, hgt, sk) {
  if (hgt < 0.05) return;
  const xc = XF - 3.0, dc = DF - 0.3, n = 14, pt = [];
  for (let i = 0; i <= n; i++) { const t = i / n, x = xc - 1.2 + 2.4 * t, z = hgt * Math.sin(Math.PI * t) ** 0.8; pt.push(P3([x, z, dc])); }
  P(g, pts(pt), F(K.SOIL[sk][0]) + `;stroke:${v('layer')};stroke-width:.6`); P(g, pts(pt), `fill:url(#${K.SOIL[sk][1]})`);
  P(g, pts(pt), F('dark', 0.12));
}
/* egy kiemelési fogás: kanál le az árokba, merítés, kiemelés, ürítés a depóniára (a metszősík mögött DIG mélységben) */
function digPose(u, zFloor, zNew, heapX) {
  const T0 = [CX - 0.15 * S, GY - 1.0 * S], A0 = rad(98);
  const T1 = [XL + 0.28 * S, y(zFloor) - 2], A1 = rad(118);
  const T2 = [XR - 0.34 * S, y(zNew) - 2], A2 = rad(-4);
  const T3 = [CX + 0.1 * S, GY - 1.35 * S], A3 = rad(-42);
  const T4 = [heapX + 0.25 * S, GY - 1.75 * S], A4 = rad(-42);
  const T5 = [heapX + 0.1 * S, GY - 1.5 * S], A5 = rad(128);
  const K_ = [[0, T0, A0, 0], [0.18, T1, A1, 0], [0.4, T2, A2, 1], [0.58, T3, A3, 1], [0.74, T4, A4, 1], [0.86, T5, A5, 0], [1, T0, A0, 0]];
  let i = 0; while (i < K_.length - 2 && u > K_[i + 1][0]) i++;
  const [t0, P0, a0, l0] = K_[i], [t1, P1, a1, l1] = K_[i + 1], t = sm(clamp((u - t0) / (t1 - t0), 0, 1));
  // merítés közben a fenék süllyed
  const dig = i === 1 ? t : i > 1 ? 1 : 0;
  const load = i === 1 ? t : i >= 2 && i < 4 ? 1 : i === 4 ? 1 - t : 0;
  return { T: [lerp(P0[0], P1[0], t), lerp(P0[1], P1[1], t)], a: lerp(a0, a1, t), load, dig, dump: i === 4 ? t : 0 };
}
/** a kotró helyzete: near = 0 hátul, szállítási helyzetben (kanál a földön); near = 1 munkahelyzetben, a kanál az árok fölött */
const RDY = { T: [CX - 0.15 * S, GY - 1.0 * S], a: rad(98) };
const RAMP = 0.12;
function machPose(near) {
  const aw = sm(1 - near), X0 = EX0 + aw * 3.0 * S;
  return { X0, T: [lerp(RDY.T[0], X0 - 2.3 * S, aw), lerp(RDY.T[1], GY - 0.02 * S, aw)], a: lerp(RDY.a, rad(75), aw), load: 0 };
}
/** munkán kívül: hátrébb áll; a munkaszakaszok [a, b] elején odagördül, a végük után visszagördül */
function idle(st, s, ivs) {
  if (st.exc || st.exF) return;
  const near = Math.max(0, ...ivs.map(([a, b]) => (s < a || s > b + RAMP ? 0 : Math.min(k01(s, a, a + RAMP), 1 - k01(s, b, b + RAMP)))));
  if (near > 0.001) st.exc = { ...machPose(near), soil: st.soil };   // az árok mellé áll (csőemelés)
  else st.exF = { ...FPARK };                                          // egyébként az árok tengelyében, a front mögött vár, kanala a terepen
}
const mixPose = (A, B, t) => { const r = { ...B, T: [lerp(A.T[0], B.T[0], t), lerp(A.T[1], B.T[1], t)], a: lerp(A.a, B.a, t) }; const xa = A.X0 ?? EX0, xb = B.X0 ?? EX0; if (xa !== EX0 || xb !== EX0) r.X0 = lerp(xa, xb, t); return r; };
/** gépi művelet az [a, b] szakaszban: odagördül, átvált a művelet helyzetébe, pose(τ), majd vissza alaphelyzetbe */
function act(st, s, a, b, pose) {
  if (s < a || s > b) return null;
  if (s < a + RAMP) { st.exc = { ...machPose(k01(s, a, a + RAMP)), soil: st.soil }; return null; }
  const m0 = a + RAMP, i0 = m0 + 0.06, i1 = b - 0.06;
  const R0 = { ...machPose(1) };
  if (s < i0) { st.exc = { ...mixPose(R0, pose(0), sm(k01(s, m0, i0))), soil: st.soil }; return null; }
  if (s > i1) { st.exc = { ...mixPose(pose(1), R0, sm(k01(s, i1, b))), soil: st.soil }; return null; }
  const tau = k01(s, i0, i1);
  st.exc = { ...pose(tau), soil: st.soil };
  return tau;
}
/** csőszakasz leengedése lánccal a kanál füléről (a metszősík mögött) */
function lowering(st, s, a, b) {
  const lp = (t) => ({ T: [CX + 0.06 * S, lerp(GY - 1.9 * S, y(PZ) - 1.1 * S, t)], a: rad(-70), load: 0, hook: true });
  const tau = act(st, s, a, b, lp);
  if (tau == null) return;
  const t = sm(tau);
  st.exc.chain = [CX, lerp(GY - 1.0 * S, y(PZ) - 0.3 * S, t), 0.3 * S];
  st.hang = [CX, lerp(GY - 0.75 * S, y(PZ), t)];
}

/* ================================================================ talaj, depónia, anyagok */
const SOILS = { a: 'hard', b: 'silt', c: 'sand2', d: 'sand' };
function heapDraw(g, k, hgt) {
  if (hgt < 0.02) return;
  const x1 = XL - 0.6 * S, w = (1.5 + hgt * 1.1) * S, x0 = x1 - w;
  K.spoil(g, { GY }, x0, w, hgt * S, k);
  // rögök a felszínén
  for (let i = 0; i < 7; i++) { const t = 0.15 + i * 0.11, xx = x0 + w * t, yy = GY - hgt * S * Math.sin(Math.PI * t) * 0.9; E(g, xx, yy + 2, 3.2, 2.2, F(K.SOIL[k][0]) + `;stroke:${v('layer')};stroke-width:.6`); }
}
/** fa anyagdepó a bal szélen: pallók, hevederek, gömbfa dúcok bütüből nézve */
function stock(g, kind) {
  const x0 = 14, gy = GY;
  if (kind === 'steel') {
    for (let i = 0; i < 6; i++) R(g, x0, gy - 4 - i * 4.2, 1.6 * S, 3.6, F('steel2') + `;stroke:${v('steel3')};stroke-width:.7`, { rx: 1 });
    return;
  }
  R(g, x0 - 2, gy - 5, 1.3 * S, 5, F('dark2'));
  for (let i = 0; i < 4; i++) R(g, x0, gy - 8 - i * 3.6, 1.2 * S, 3.2, F('timber') + `;stroke:${v('timber2')};stroke-width:.6`);
  for (let i = 0; i < 3; i++) { const cx = x0 + 8 + i * 10, cy = gy - 26; C(g, cx, cy, 4.6, F('timber') + `;stroke:${v('timber2')};stroke-width:.8`); C(g, cx, cy, 2.2, SK('timber2', 0.6) + ';fill:none'); }
  { const cx = x0 + 13, cy = gy - 34.5; C(g, cx, cy, 4.6, F('timber') + `;stroke:${v('timber2')};stroke-width:.8`); C(g, cx, cy, 2.2, SK('timber2', 0.6) + ';fill:none'); }
}

/* ================================================================ az árok: perspektivikus folytatás a metszősík mögött */
function corridor(g, st) {
  const e = st.e;
  if (e < 0.02) { if (st.exF) { backHeap(g, st.heapB ?? 0, st.soil); excFront(g, { ...st.exF, soil: st.soil }); } return; }
  const fl = st.bf != null ? Math.min(e, st.bf) : e;
  const yF = y(e), sk = st.soil;
  const far = (x, yy) => pp(x, yy, DM);
  // a kiemelés frontja (rézsűs talajhomlok a dúcolt szakasz végén), bal fal (megvilágított), jobb fal (árnyékos), fenék
  const dH = DM + HEADR * e, head = [far(XL, yF), far(XR, yF), pp(XR, GY, dH), pp(XL, GY, dH)];
  P(g, pts(head), F(K.SOIL[sk][0])); P(g, pts(head), `fill:url(#${K.SOIL[sk][1]})`); P(g, pts(head), F('dark', 0.22));
  for (const xw of [XL, XR]) P(g, pts([far(xw, GY), far(xw, yF), pp(xw, GY, dH)]), F(K.SOIL[sk][0]) + ';' + `stroke:${v('layer')};stroke-width:.4`);
  const wallL = [[XL, GY], [XL, yF], far(XL, yF), far(XL, GY)], wallR = [[XR, GY], far(XR, GY), far(XR, yF), [XR, yF]];
  P(g, pts(wallL), F(K.SOIL[sk][0])); P(g, pts(wallL), `fill:url(#${K.SOIL[sk][1]})`); P(g, pts(wallL), F('dark', 0.12));
  P(g, pts(wallR), F(K.SOIL[sk][0])); P(g, pts(wallR), `fill:url(#${K.SOIL[sk][1]})`); P(g, pts(wallR), F('dark', 0.38));
  const floor = [[XL, yF], [XR, yF], far(XR, yF), far(XL, yF)];
  P(g, pts(floor), F(K.SOIL[sk][0])); P(g, pts(floor), F('halo', 0.12));
  for (let d = 0.6; d < DM; d += 0.9) { const a = pp(XL, yF, d), b = pp(XR, yF, d); Ln(g, a[0] + 3, a[1], b[0] - 3, b[1], SK('layer', 0.7, 'opacity:.45;stroke-dasharray:3 5')); }
  // a falakon: burkolat (pallók, deszkák, acélpallók) és hevederek
  for (const side of [-1, 1]) {
    const xw = side < 0 ? XL : XR, inw = side < 0 ? 1 : -1, shade = side < 0 ? 0.0 : 0.3;
    for (const pk of st.planks || []) {
      if (pk.o <= 0) continue;
      const zt = Math.max(-0.25, side < 0 ? pk.top : pk.topR ?? pk.top), zb = Math.min(side < 0 ? pk.bot : pk.botR ?? pk.bot, e);
      if (zb <= zt) continue;
      const xs = xw + inw * (pk.kind === 'sv' ? TS : TP) * S;
      const q = [[xs, y(zt)], [xs, y(zb)], pp(xs, y(zb), DM), pp(xs, y(zt), DM)];
      const gg = op(g, pk.o);
      P(gg, pts(q), F(pk.kind === 'sv' ? 'steel2' : 'timber') + `;stroke:${v(pk.kind === 'sv' ? 'steel3' : 'timber2')};stroke-width:.6`);
      if (pk.kind !== 'sv') P(gg, pts(q), 'fill:url(#pr-p-wood);opacity:.7');
      P(gg, pts(q), F('dark', shade + 0.05));
      if (pk.kind === 'th') for (let z = zt; z < zb - 0.01; z += 0.2) { const a = [xs, y(z)], b = pp(xs, y(z), DM); Ln(gg, a[0], a[1], b[0], b[1], SK('timber2', 0.8, 'opacity:.75')); }
      else { const stp = pk.kind === 'sv' ? 0.375 : 0.25; for (let d = stp; d < DM; d += stp) { const a = pp(xs, y(zt), d), b = pp(xs, y(zb), d); Ln(gg, a[0], a[1], b[0], b[1], SK(pk.kind === 'sv' ? 'steel3' : 'timber2', pk.kind === 'sv' && Math.abs((d / 0.75) % 1) > 0.1 ? 0.6 : 1, 'opacity:.8')); } }
    }
    for (const wl of st.walers || []) {
      if (wl.o <= 0 || wl.z > fl) continue;
      const gg = op(g, wl.o), x0 = xw + inw * TP * S, x1 = xw + inw * (TP + WB) * S, z0 = wl.z - WB / 2, z1 = wl.z + WB / 2;
      const face = [[x1, y(z0)], [x1, y(z1)], pp(x1, y(z1), DM), pp(x1, y(z0), DM)];
      const topf = [[x0, y(z0)], [x1, y(z0)], pp(x1, y(z0), DM), pp(x0, y(z0), DM)];
      const col = wl.steel ? 'steel2' : 'timber', col2 = wl.steel ? 'steel3' : 'timber2';
      P(gg, pts(topf), F(col) + ';' + 'opacity:.95'); P(gg, pts(topf), F('halo', 0.25));
      P(gg, pts(face), F(col) + `;stroke:${v(col2)};stroke-width:.7`); P(gg, pts(face), F('dark', shade + 0.08));
      if (!wl.steel) P(gg, pts(face), 'fill:url(#pr-p-wood);opacity:.6');
      else { const mid = [[x1, y(wl.z)], pp(x1, y(wl.z), DM)]; Ln(gg, mid[0][0], mid[0][1], mid[1][0], mid[1][1], SK('steel3', 1.2)); }
    }
  }
  // a kotró a front mögött (elölnézet), előtte a közelebbi dúcállások
  if (st.exF) { backHeap(g, st.heapB ?? 0, sk); const r = excFront(g, { ...st.exF, soil: sk }); st._tip = r.tip;
    if (st.exF.dump > 0.05 && st.exF.dump < 0.98) for (let i = 0; i < 4; i++) { const t = (st.exF.dump * 1.4 + i * 0.17) % 1, w = r.tip; E(g, w[0] - 3 + i * 2, lerp(w[1] + 3, GY - 3, t), 1.6, 1.1, F(K.SOIL[sk][0])); } }
  // távoli fogó-elemek a dúcállásokban (hátulról előre): függőleges hevederek, alátámasztó oszlopok, dúcok
  for (let i = STA.length - 1; i >= 0; i--) {
    const d = STA[i], f = fd(d);
    for (const sd of st.soldiers || []) {
      if (sd.o <= 0) continue;
      for (const side of [-1, 1]) {
        const x1 = side < 0 ? XL + (TP + WB) * S : XR - (TP + WB) * S, x0 = side < 0 ? XL + TP * S : XR - TP * S;
        const zb = Math.min(sd.z1, fl);
        const q = [pp(x1, y(sd.z0), d), pp(x1, y(zb), d), pp(x1, y(zb), d + 0.16), pp(x1, y(sd.z0), d + 0.16)];
        const q2 = [pp(x0, y(sd.z0), d), pp(x1, y(sd.z0), d), pp(x1, y(zb), d), pp(x0, y(zb), d)];
        const gg = op(g, sd.o);
        P(gg, pts(q), F('timber2') + `;stroke:${v('timber2')};stroke-width:.5`);
        P(gg, pts(q2), F('timber') + `;stroke:${v(sd.hl && i === 0 ? 'acc' : 'timber2')};stroke-width:${sd.hl && i === 0 ? 2 : 0.6}`); P(gg, pts(q2), 'fill:url(#pz-logv)');
        if (f > 0.6) for (const kk of [0.32, 0.7]) { const a = pp(lerp(x0, x1, kk), y(sd.z0) + 3, d), b = pp(lerp(x0, x1, kk), y(zb) - 3, d); Ln(gg, a[0], a[1], b[0], b[1], SK('timber2', 0.6, 'opacity:.55')); }
      }
    }
    for (const po of st.posts || []) {
      if (po.o <= 0) continue;
      for (const side of [-1, 1]) {
        const x0 = side < 0 ? XL + TP * S + 2 : XR - TP * S - 2 - 0.12 * S;
        const a = pp(x0, y(po.z + WB / 2), d), b = pp(x0 + 0.12 * S, y(e), d);
        R(op(g, po.o), a[0], a[1], b[0] - a[0], b[1] - a[1], F('timber') + `;stroke:${v('timber2')};stroke-width:.6`);
      }
    }
    for (const su of st.struts || []) {
      if (su.o <= 0 || su.z > fl) continue;
      strut(op(g, su.o), su, d);
    }
  }
}
/** dúc a d mélységben (d = 0: a metszősíkban, ékekkel, dúckapoccsal) */
function strut(g, su, d) {
  const f = fd(d), soldier = su.sold ? WB : 0;
  const xa = XL + (TP + WB) * S + (su.inset ?? 0), xb = XR - (TP + WB) * S - (su.inset ?? 0);
  const [ax, ay] = pp(xa, y(su.z), d), [bx] = pp(xb, y(su.z), d);
  if (su.steel) {
    // csavarorsós acéldúc: cső, két menetes orsó, forgatóanya, homloklemezek
    const r = 0.05 * S * f, L = bx - ax, m = (ax + bx) / 2;
    R(g, ax + 2 * f, ay - r * 0.55, L - 4 * f, r * 1.1, F('steel1') + `;stroke:${v('steel3')};stroke-width:.6`);
    R(g, ax + L * 0.22, ay - r, L * 0.56, 2 * r, 'fill:url(#pr-cylh)' + `;stroke:${v('steel3')};stroke-width:.8`, { rx: 1.5 });
    let th2 = '';
    for (let x = ax + 4 * f; x < ax + L * 0.22; x += 2.6 * f) th2 += `M${f1(x)} ${f1(ay - r * 0.55)} l${f1(1.2 * f)} ${f1(r * 1.1)} `;
    for (let x = bx - L * 0.22 + 1; x < bx - 4 * f; x += 2.6 * f) th2 += `M${f1(x)} ${f1(ay - r * 0.55)} l${f1(1.2 * f)} ${f1(r * 1.1)} `;
    P(g, th2, SK('steel3', 0.6));
    R(g, m - r, ay - r * 1.35, 2 * r, r * 2.7, F('acc') + `;stroke:${v('dark2')};stroke-width:.6`, { rx: 1.2 });
    for (const x of [ax, bx - 3 * f]) R(g, x, ay - r * 1.9, 3 * f, r * 3.8, F('steel3'));
    return;
  }
  const r = RS * S * f;
  const x1 = ax + 0.05 * S * f, x2 = bx - 0.05 * S * f;
  R(g, x1, ay - r, x2 - x1, 2 * r, F('timber') + `;stroke:${v('timber2')};stroke-width:.8`, { rx: r * 0.5 });
  R(g, x1, ay - r, x2 - x1, 2 * r, 'fill:url(#pz-log)', { rx: r * 0.5 });
  if (f > 0.55) { // kéreg- és repedésvonalak
    P(g, `M${f1(x1 + 6 * f)} ${f1(ay - r * 0.35)} h${f1((x2 - x1) * 0.3)} M${f1(x1 + (x2 - x1) * 0.5)} ${f1(ay + r * 0.3)} h${f1((x2 - x1) * 0.35)} M${f1(x1 + (x2 - x1) * 0.2)} ${f1(ay + r * 0.55)} h${f1((x2 - x1) * 0.18)}`, SK('timber2', 0.7, 'opacity:.6'));
  }
  // keményfa ékpár mindkét végén (meglazítva piros)
  const wc = su.loose ? 'mark' : 'timber2';
  for (const [x, dd] of [[ax, 1], [bx, -1]]) {
    const ww = 0.05 * S * f, hgt = r * 2.5;
    P(g, pts([[x, ay - hgt / 2], [x + dd * ww, ay - hgt / 2 + 1.5 * f], [x + dd * ww, ay + hgt / 2], [x, ay + hgt / 2]]), F(wc) + `;stroke:${v('dark')};stroke-width:.6`);
    Ln(g, x, ay + hgt / 2, x + dd * ww, ay - hgt / 2 + 1.5 * f, SK('dark', 0.6, 'opacity:.7'));
  }
  // dúckapocs (vas „kutya”) a heveder és a dúc között
  if (f > 0.7 && !su.loose) for (const [x, dd] of [[ax, 1], [bx, -1]]) P(g, `M${f1(x - dd * 3 * f)} ${f1(ay - r - 3 * f)} v${f1(-2 * f)} h${f1(dd * 12 * f)} v${f1(4 * f)}`, SK('dark', 1.3 * f, 'stroke-linejoin:round'));
}
/** a metszősík elemei (d = 0): pallók, deszkák, hevederek, függőleges hevederek, oszlopok és a dúcok */
function front(g, st) {
  const e = st.e;
  for (const pk of st.planks || []) {
    if (pk.o <= 0) continue;
    const gg = op(g, pk.o);
    for (const side of [-1, 1]) {
      if (pk.side && pk.side !== side) continue;
      if (side > 0 && pk.oR != null && pk.oR <= 0) continue;
      const tp = pk.kind === 'sv' ? TS : TP, x0 = side < 0 ? XL : XR - tp * S;
      const top = side < 0 ? pk.top : pk.topR ?? pk.top, bot = side < 0 ? pk.bot : pk.botR ?? pk.bot;
      if (pk.kind === 'th') {
        for (let z = pk.top; z < pk.bot - 0.01; z += 0.2) R(gg, x0, y(z) + 0.6, tp * S, 0.2 * S - 1.2, F('timber') + `;stroke:${v('timber2')};stroke-width:.7`);
        continue;
      }
      if (pk.kind === 'sv') {
        R(gg, x0, y(top), tp * S, (bot - top) * S, F('steel2') + `;stroke:${v('steel3')};stroke-width:.8`);
        Ln(gg, x0 + tp * S * 0.5, y(top) + 2, x0 + tp * S * 0.5, y(bot) - 2, SK('steel3', 0.8, 'opacity:.7'));
        R(gg, x0 - 0.5, y(top), tp * S + 1, 3, F('steel3'));
        P(gg, pts([[x0, y(bot)], [x0 + tp * S, y(bot)], [x0 + tp * S * 0.5, y(bot) + 4]]), F('steel3'));
        continue;
      }
      R(gg, x0, y(top), tp * S, (bot - top) * S, F('timber') + `;stroke:${v('timber2')};stroke-width:.8`);
      R(gg, x0, y(top), tp * S, (bot - top) * S, 'fill:url(#pz-logv)');
      Ln(gg, x0 + tp * S * 0.5, y(top) + 3, x0 + tp * S * 0.5, y(bot) - 3, SK('timber2', 0.6, 'opacity:.6'));
    }
  }
  for (const wl of st.walers || []) {
    if (wl.o <= 0) continue;
    const gg = op(g, wl.o);
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? XL + TP * S : XR - (TP + WB) * S, y0 = y(wl.z) - (WB * S) / 2, w2 = WB * S;
      if (wl.steel) {
        R(gg, x0, y0, w2, w2, F('steel2') + `;stroke:${v('steel3')};stroke-width:.9`);
        R(gg, x0 + 1.4, y0 + 1.4, w2 - 2.8, w2 - 2.8, F('steel1', 0.5));
        Ln(gg, x0 + w2 / 2, y0 + 1, x0 + w2 / 2, y0 + w2 - 1, SK('steel3', 1.4));
        continue;
      }
      // gerenda bütüje évgyűrűkkel és repedéssel
      R(gg, x0, y0, w2, w2, F('timber') + `;stroke:${v('timber2')};stroke-width:.9`, { rx: 1 });
      const ccx = x0 + w2 * (side < 0 ? 0.42 : 0.58), ccy = y0 + w2 * 0.55;
      for (const rr of [0.18, 0.34, 0.5]) C(gg, ccx, ccy, w2 * rr, SK('timber2', 0.55, 'opacity:.65') + ';fill:none');
      Ln(gg, ccx, ccy, ccx + (side < 0 ? 1 : -1) * w2 * 0.4, ccy - w2 * 0.3, SK('timber2', 0.7));
    }
  }
}
/** homokágy és cső (DN 400 beton): a metszősíkban a csőfal, mögötte a csőtest a távolba fut */
const PR = 0.26, PZ = H - 0.15 - PR;
function pipe(g, st) {
  const p = st.pipe;
  if (!p || p.o <= 0) return;
  const gg = op(g, p.o), r = PR * S, yc = y(PZ);
  // homokágy
  const bt = y(H - 0.15), bq = [[XL + TP * S, bt], [XR - TP * S, bt], pp(XR - TP * S, bt, DM), pp(XL + TP * S, bt, DM)];
  P(gg, pts(bq), F('sand2')); P(gg, pts(bq), 'fill:url(#pr-p-sand)');
  R(gg, XL + TP * S, bt, (BW - 2 * TP) * S, 0.15 * S, F('sand2') + `;stroke:${v('layer')};stroke-width:.6`); R(gg, XL + TP * S, bt, (BW - 2 * TP) * S, 0.15 * S, 'fill:url(#pr-p-sand)');
  if (p.laid <= 0) return;
  // csőtest a távolba (konvex burok: elöl r, hátul r·f)
  const dEnd = lerp(0.2, DM, p.laid), fe = fd(dEnd), yce = GY + (yc - GY) * fe;
  const hull = [[CX - r, yc], [CX - r * fe, yce], [CX - r * 0.71 * fe, yce - r * 0.71 * fe], [CX, yce - r * fe], [CX + r * 0.71 * fe, yce - r * 0.71 * fe], [CX + r * fe, yce], [CX + r, yc]];
  P(gg, pts(hull), F('conc1') + `;stroke:${v('conc2')};stroke-width:.8`); P(gg, pts(hull), 'fill:url(#pz-pipe)'); P(gg, pts(hull), 'fill:url(#pr-p-conc);opacity:.6');
  for (let d = 2; d < dEnd; d += 2) { const f = fd(d), cy = GY + (yc - GY) * f; P(gg, `M${f1(CX - r * f)} ${f1(cy)} A${f1(r * f)} ${f1(r * f)} 0 0 1 ${f1(CX + r * f)} ${f1(cy)}`, SK('conc2', 2.2 * f)); }
}
/** a cső metszete a metszősíkban: csőfal és a sötét belső tér */
function pipeCut(g, st) {
  const p = st.pipe;
  if (!p || p.o <= 0 || p.laid <= 0) return;
  const gg = op(g, p.o), r = PR * S, yc = y(PZ);
  C(gg, CX, yc, r, 'fill:url(#pr-concg)' + `;stroke:${v('conc2')};stroke-width:1`); C(gg, CX, yc, r, 'fill:url(#pr-p-conc);opacity:.5');
  C(gg, CX, yc, r * 0.77, F('dark2') + `;stroke:${v('conc2')};stroke-width:.8`);
  C(gg, CX, yc - r * 0.08, r * 0.6, F('dark', 0.5));
}
/** visszatöltés (rétegenként tömörítve) a metszetben és a távolban */
function backfill(g, st) {
  if (st.bf == null || st.bf >= st.e - 0.005) return;
  const t = y(st.bf), b = y(st.e);
  const q = [[XL, t], [XR, t], pp(XR, t, DM), pp(XL, t, DM)];
  P(g, pts(q), F('fill')); P(g, pts(q), 'fill:url(#pr-p-fill)'); P(g, pts(q), F('halo', 0.12));
  R(g, XL, t, XR - XL, b - t, F('fill')); R(g, XL, t, XR - XL, b - t, 'fill:url(#pr-p-fill)');
  for (let yy = b - 0.2 * S; yy > t + 2; yy -= 0.2 * S) Ln(g, XL, yy, XR, yy, SK('layer', 0.8, 'stroke-dasharray:5 4'));
  Ln(g, XL, t, XR, t, SK('ground', 1.3));
}
/** a kotró a metszősík mögött (DIG), a terepen állva */
function machine(g, st) {
  const ex = st.exc;
  if (!ex) return;
  const gg = scl(g, fd(DIG));
  const r = excavator(gg, { X0: EX0, ...ex });
  // a kanálból hulló rögök a depóniára
  if (ex.dump > 0.05 && ex.dump < 0.98) for (let i = 0; i < 5; i++) { const t = (ex.dump * 1.4 + i * 0.13) % 1; const yy = lerp(ex.T[1] + 8, GY - st.heap * S * 0.7, t); E(gg, ex.T[0] - 6 + i * 4 + Math.sin(i * 3) * 3, yy, 3.4 - i * 0.3, 2.3, F(K.SOIL[st.soil][0]) + `;stroke:${v('layer')};stroke-width:.5`); }
  if (ex.chain) {
    // lánc a kanál füléről a csőhöz (a cső a metszősík mögött ereszkedik)
    const [hx, hy] = r.hook, c = ex.chain;
    Ln(gg, hx, hy, c[0] - c[2], c[1], SK('dark', 1.4)); Ln(gg, hx, hy, c[0] + c[2], c[1], SK('dark', 1.4));
  }
  return r;
}
/** leeresztett csőszakasz a kanálon lógva (a DIG mélységben, a kotró csoportjában rajzolva) */
function hangingPipe(g, st) {
  const hp = st.hang;
  if (!hp) return;
  const gg = scl(g, fd(DIG)), r = PR * S;
  // a csövet oldalnézetben látjuk: hosszú henger a nézet irányában → elölnézetben kör, mögötte a test
  C(gg, hp[0], hp[1], r, 'fill:url(#pr-concg)' + `;stroke:${v('conc2')};stroke-width:1`);
  C(gg, hp[0], hp[1], r * 0.77, F('dark2'));
  Ln(gg, hp[0] - r, hp[1], hp[0] + r, hp[1], SK('dark', 1.6, 'opacity:.6'));
}

/* ================================================================ címkék, méretek */
function marks(St, st, mode) {
  const m0 = st.m0;
  // H és m₀ a bal oldali talajban
  St.dimV(XL - 118, GY, y(H), 'H = 3,0 m', { side: -1, c: 'labline' });
  if (m0 <= 0) St.txt(XL - 18, GY + 22, 'm₀ = 0', { anchor: 'end', b: true, c: 'mark' });
  else {
    const dd = Math.min(m0, H + 0.35);
    K.Ln(St.ov, XL - 10, GY + 2, XL - 10, y(dd) - 2, K.SK('ok', 4.5, 'stroke-linecap:round'));
    St.txt(XL - 18, y(dd) - 4, `m₀ ≈ ${fmt(m0, 1)} m`, { anchor: 'end', b: true, c: 'ok' });
  }
  for (const L of st.labels || []) St.tag(L[0], L[1], L[2], { to: L[3], anchor: L[4] ?? 'start' });
}

/* ================================================================ egy állapot kirajzolása */
export function renderPallo(fig, st, o = {}) {
  defs();
  const sk = st.soil;
  const St = stage(fig, { W, H: HH, GY, layers: [{ k: 'fill', y: GY }, { k: sk, y: GY + 0.22 * S }, { k: sk === 'sand' || sk === 'sand2' ? 'gravel' : 'clay2', y: y(H) + 0.55 * S }] });
  const g = St.g;
  // a kiemelt árok: a metszetben kivágás, mögötte a perspektivikus folytatás
  if (st.e > 0.02) { R(g, XL, GY - 4.8, XR - XL, 4.8, F('hill')); }
  if (st.heapB == null) st.heapB = (st.heap ?? 0) * 0.9;
  corridor(g, st);
  heapDraw(g, sk, st.heap ?? 0);
  stock(g, st.stock);
  pipe(g, st);
  backfill(g, st);
  machine(g, st);
  hangingPipe(g, st);
  // munkások az árokban (a metszősík mögött, kicsit kisebben)
  for (const mn of st.men || []) if (mn.d) { const gg = scl(g, fd(mn.d)); if (mn.stand) trestle(gg, mn.x, mn.gy); worker(gg, { s: S, ...mn }); if (mn.tool) clubHammer(gg, mn.tool[0], mn.tool[1]); }
  pipeCut(g, st);
  front(g, st);
  for (const mn of st.men || []) if (!mn.d) {
    if (mn.sup) { // művezető: a gép munkája közben irányít, egyébként a tervet nézi
      const busy = (st.exc && st.exc.X0 == null) || !!st.exF;
      if (busy) worker(g, { s: S, ...mn, hands: [[mn.x + 0.42 * S, GY - 1.02 * S], [mn.x + 0.72 * S, GY - 1.62 * S]], look: -10 });
      else { const hb = [mn.x + 0.36 * S, GY - 1.08 * S]; worker(g, { s: S, ...mn, look: 18, hands: [[hb[0] + 0.02 * S, hb[1] + 0.1 * S], [hb[0] + 0.12 * S, hb[1] - 0.02 * S]], grip: [1, 1] }); P(g, pts([[hb[0] - 0.02 * S, hb[1] - 0.16 * S], [hb[0] + 0.22 * S, hb[1] - 0.12 * S], [hb[0] + 0.18 * S, hb[1] + 0.2 * S], [hb[0] - 0.06 * S, hb[1] + 0.16 * S]]), F('cloud') + `;stroke:${v('dark2')};stroke-width:1`); for (let k = 0; k < 3; k++) Ln(g, hb[0] + 0.0 * S, hb[1] - 0.08 * S + k * 0.07 * S, hb[0] + 0.14 * S, hb[1] - 0.05 * S + k * 0.07 * S, SK('dark2', 0.8, 'opacity:.6')); }
    } else worker(g, { s: S, ...mn });
  }
  if (o.bare) { St.tag = () => {}; St.dimV = () => {}; }
  if (st.extra) st.extra(g, St);
  if (!o.bare) marks(St, st, st.mode);
  return St;
}

/* ================================================================ a négy mód lépései */
export const PALL = {
  a: {
    cond: '<b>Feltétel: m₀ ≥ H</b> – a gödör a teljes mélységig kiemelhető megtámasztás nélkül (kötött talaj, talajvíz felett).', m0: 3.4, n: 6,
    texts: [
      'Kiemelés a teljes mélységig. A kotró az árok tengelyében, a kiemelés frontja mögött áll, és hosszirányban, maga felé húzva emeli ki a talajt; a földet oldalra, a depóniára rakja – a depónia és az árok széle között legalább 0,5 m szabad sáv marad. Ez csak azért tehető meg, mert H &lt; m₀: a függőleges talajfal rövid ideig megáll.',
      'A pallókat függőlegesen a talajfalakhoz állítják, és beterítik vele a falat; a felső végük kb. 20 cm-rel a terep fölé ér, hogy ne pereghessen be talaj. Kötött talajban hézagos pallózás is lehet – kb. minden második palló elmarad.',
      'A pallókra merőlegesen, vízszintesen elhelyezik az összefogó hevedereket – itt három sorban, egymás fölött azonos síkban.',
      'A hevedereket gömbfa dúcokkal szembetámasztják, és keményfa ékekkel kiékelik; a dúcokat dúckapocs rögzíti. A dúcállások az árok hosszában kb. 1,6 m-enként követik egymást.',
      'Védett munkatér: homokágyat terítenek, a csövet a kotró a dúcállások között engedi le, és a legalsó dúcsor alatti szabad térben kerül a helyére.',
      'Visszatöltés rétegenként (15–20 cm) tömörítve, a bontás alulról felfelé halad: egy dúc csak akkor jöhet ki, ha alatta már tömörített talaj támaszt. A pallókat húzzák ki utoljára.',
    ],
  },
  b: {
    cond: '<b>Feltétel: H &gt; m₀</b> – m₀ számottevő (pl. ~1 m), de kisebb a tervezett mélységnél.', m0: 1.0, n: 7,
    texts: [
      'Kiemelés az első lépcsőben, m₀ ≈ 1 m mélységig – a kotró az árok tengelyében áll, és hosszirányban emel ki.',
      'Elkészül az első keret: a 3,2 m hosszú pallók alsó vége a lépcső fenekén áll, a felső része még messze a terep fölé nyúlik; rájuk heveder és dúc kerül.',
      'A következő lépcső kiemelése (újabb ~1 m): a kotró a dúcolt szakasz végén, a front mögül emel ki; a pallók vége most a régi fenék szintjén „lóg”.',
      'A hevedereket ideiglenes oszlopokkal alátámasztják, a dúcok ékeit meglazítják, és a pallókat <b>egyesével leengedik</b> (utánhajtják) az új fenékig – a terepen álló munkás vezeti őket. Utána újra kiékelnek, és lejjebb új heveder- és dúcsor kerül be.',
      'Újabb lépcső kiemelése a végső mélységig.',
      'Ismét alátámasztás, utánhajtás, új dúcsor – a pallók felső vége most kb. 20 cm-rel a terep fölött van.',
      'Kész: a pallók a teljes mélységet takarják. A cső a legalsó dúcsor alatti szabad térben, homokágyon fekszik.',
    ],
  },
  c: {
    cond: '<b>Feltétel: H ≫ m₀</b>, és m₀ csak deciméter nagyságrendű (pl. 0,6 m).', m0: 0.6, n: 6,
    texts: [
      'm₀ ≈ 0,6 m mélységig kiemelnek, a falra vízszintes pallókat (deszkákat) raknak, függőleges hevederrel fogják le, és kidúcolják.',
      'Újabb 0,6 m-es mélyítés, alá újabb vízszintes pallók. A régi hevederek mellé hosszabb, a teljes eddigi mélységet átfogó új függőleges hevederek kerülnek; kidúcolják őket, majd a régieket kiveszik.',
      'Ugyanez a 3. lépcsőben: új, hosszabb hevedergeneráció, a régi kikerül.',
      'A 4. lépcső – a pallók hossza nincs korlátozva, és nem rongálódnak, mert nem verik őket.',
      'Az 5. lépcsővel elérjük a végső mélységet; a végső hevederek három dúcsorral feszülnek egymásnak.',
      'Kész a dúcolat, a cső a legalsó dúcsor alatt fekszik. A módszer lassú, sok kézi munkát igényel – cserébe deciméteres m₀ mellett is biztonságos.',
    ],
  },
  d: {
    cond: '<b>Feltétel: m₀ = 0</b> – kohézió nélküli szemcsés talaj (finom homok, kavics), még látszólagos kohézió sincs: a fal egy pillanatig sem áll meg.', m0: 0, n: 6,
    texts: [
      'A függőleges acélpallókat (csatornapallókat) a kiemelés <b>előtt</b> leverik, levibrálják – itt a kotróra szerelt rázófejjel. Fából nem készülhet: a verést nem bírná.',
      'Az első lépcső kiemelése a pallók védelmében – a kotró az árok tengelyében, a pallósorok között, hosszirányban emel ki.',
      'Első heveder- és dúcsor: acélheveder és csavarorsós acéldúc.',
      'A következő lépcső kiemelése, újabb heveder és dúc.',
      'Kiemelés a végső mélységig, harmadik dúcsor.',
      'Kész: a pallók vége mindig legalább 30 cm-rel a talajban marad – így a talaj nem tud alattuk befolyni. A cső a legalsó dúcsor alatt fekszik.',
    ],
  },
};

/* ------------------------------------------------ közös: kiemelés kotróval egy szakaszban (s ∈ [a, b]) – a gép az árok tengelyében,
   a kiemelés frontja mögött áll, hosszirányban emel ki; a szakasz elején odagördül, a végén hátrébb áll */
function digging(st, s, a, b, z0, z1, passes = 2, noRamp = false, ramp = RAMP) {
  const t = k01(s, a, b);
  if (t <= 0 || t >= 1) return t >= 1 ? z1 : z0;
  const r = ramp / (b - a), ri = noRamp ? 0 : r;
  st.exc = null;
  if (t < ri) { st.exF = frontRest(t / ri); return z0; }
  if (t > 1 - r) { st.exF = frontRest(1 - (t - (1 - r)) / r); return z1; }
  const u = ((t - ri) / (1 - ri - r)) * passes, k = Math.min(passes - 1, Math.floor(u)), uu = u - k;
  const zA = lerp(z0, z1, k / passes), zB = lerp(z0, z1, (k + 1) / passes);
  const ps = frontDigPose(uu, zA, zB);
  st.exF = { f: ps.f, h: ps.h, a: ps.a, load: ps.load, psi: ps.psi, dump: ps.dump };
  return lerp(zA, zB, ps.dig);
}
const heapH = (vol) => 0.34 * Math.sqrt(Math.max(0, vol));            // depónia magassága (m) a kiemelt mélységből
const ROWS = [0.45, 1.2, 1.95];

/* ------------------------------------------------ a) állított pallózás */
function stA(s) {
  const st = { mode: 'a', soil: SOILS.a, m0: PALL.a.m0, stock: 'timber', men: [], labels: [] };
  st.e = s < 1 ? digging(st, s, 0, 1, 0, H, 3) : H;
  st.heap = heapH(Math.min(st.e, H) * 2.4);
  const bf = s > 5.005 ? lerp(H, 0, sm(k01(s, 5.1, 5.85))) : null;
  if (bf != null) st.bf = bf;
  // pallók: lecsúsznak a helyükre (elöl), a távolban sorban megjelennek
  const kp = sm(k01(s, 1, 1.7)), pull = sm(k01(s, 5.85, 6));
  if (s >= 1) st.planks = [{ kind: 'tv', top: -0.2 - (1 - kp) * 1.4 - pull * 3.4, bot: H - (1 - kp) * 1.4 - pull * 3.4, o: s < 1.02 ? 0 : 1 - pull }];
  const vis = (z) => (bf == null ? 1 : clamp((bf - (z + 0.15)) / 0.15, 0, 1));
  st.walers = ROWS.map((z, i) => ({ z, o: sm(k01(s, 2 + i * 0.2, 2.35 + i * 0.2)) * vis(z) }));
  st.struts = ROWS.map((z, i) => ({ z, o: sm(k01(s, 3 + i * 0.22, 3.25 + i * 0.22)) * vis(z) }));
  st.pipe = s > 4.005 ? { o: 1, laid: sm(k01(s, 4.5, 4.92)) } : null;
  lowering(st, s, 4.005, 4.5);
  idle(st, s, [[4.005, 4.5]]);
  // munkások: a k. lépés az (k−1, k] szakasz – a lépés végén a lépés eredménye látszik
  const kk = Math.ceil(s - 0.005), tl = s - (kk - 1);
  if (kk <= 1) sup(st);
  else if (kk === 2) { // palló beállítása: a terepről leengedi, az árokban állva igazítja
    st.men.push({ x: XL - 0.45 * S, gy: GY, face: 1, squat: 0.45, hands: [[XL + 4, y(-0.2 - (1 - kp) * 1.4) + 6], [XL + 6, y(-0.2 - (1 - kp) * 1.4) + 18]], grip: [1, 1], lean: 30 });
    st.men.push({ d: 0.72, x: XR - 0.42 * S, gy: y(H), face: 1, hands: [[XR - 6, y(H - 1.6)], [XR - 6, y(H - 1.1)]], grip: [1, 1] });
  } else if (kk === 3) { holdAt(st, ROWS[Math.min(2, Math.floor(tl / 0.34))], H); sup(st); }
  else if (kk === 4) { const k = Math.min(2, Math.floor(tl / 0.34)); hammerAt(st, ROWS[k], H, tl * 3 - k); sup(st); }
  else if (kk === 5) { pipeMan(st, (1 - k01(s, 4.5, 4.92)) * 0.5); sup(st); }
  else if (bf != null && bf > 0.3) { // döngölés a visszatöltésen
    st.men.push({ d: 0.72, x: CX + 0.2 * S, gy: y(bf), face: -1, hands: [[CX - 0.18 * S, y(bf) - 0.82 * S], [CX - 0.12 * S, y(bf) - 0.86 * S]], grip: [1, 1], lean: 12 });
    st.extra = (g) => { const gg = scl(g, fd(0.72)), j = Math.sin(s * 90) * 1.5; K.R(gg, CX - 0.5 * S, y(bf) - 0.1 * S + j, 0.42 * S, 0.1 * S, K.F('steel3')); K.R(gg, CX - 0.44 * S, y(bf) - 0.36 * S + j, 0.3 * S, 0.26 * S, K.F('mach') + `;stroke:${K.v('mach3')};stroke-width:.8`, { rx: 3 }); K.Ln(gg, CX - 0.28 * S, y(bf) - 0.36 * S, CX - 0.15 * S, y(bf) - 0.84 * S, K.SK('dark2', 2.2)); };
  } else sup(st);
  if (s > 3.9 && s <= 4.005) st.labels = [[XR + 1.6 * S, y(0.1), 'palló', [XR - 2, y(0.35)]], [XR + 1.6 * S, y(0.85), EN ? 'wale' : 'heveder', [XR - (TP + WB / 2) * S, y(ROWS[1] + 0.05)]], [XR + 1.6 * S, y(1.65), 'dúc', pp(CX + 0.3 * S, y(ROWS[1]), STA[0])], [XR + 1.6 * S, y(2.45), EN ? 'wedge, strut dog' : 'ék, dúckapocs', pp(XR - (TP + WB) * S - 3, y(ROWS[2]), STA[0])]];
  if (s > 4.9 && s <= 5.005) st.labels = [[XR + 1.6 * S, y(2.05), EN ? 'lowest strut row' : 'legalsó dúcsor', pp(XR - (TP + WB) * S - 6, y(ROWS[2]), STA[0])], [XR + 1.6 * S, y(2.75), EN ? 'pipe on sand bed' : 'cső homokágyon', [CX + PR * S, y(PZ)]]];
  return st;
}
/* ------------------------------------------------ b) utánhajtott pallózás */
function stB(s) {
  const st = { mode: 'b', soil: SOILS.b, m0: PALL.b.m0, stock: 'timber', men: [], labels: [] };
  const L = 3.2;
  let e;
  if (s < 1) e = digging(st, s, 0, 1, 0, 1);
  else if (s < 2) e = 1;
  else if (s < 3) e = digging(st, s, 2, 3, 1, 2);
  else if (s < 4) e = 2;
  else if (s < 5) e = digging(st, s, 4, 5, 2, 3);
  else e = 3;
  st.e = e;
  st.heap = heapH(e * 2.4);
  // utánhajtás: az alátámasztás és a dúclazítás után a pallókat egyesével leengedik az új fenékig – előbb a bal, aztán a jobb oldalon; a terepen álló munkás vezeti
  const W1 = [3.2, 3.8], W2 = [5.2, 5.8];
  const tw = (w) => k01(s, w[0] + 0.08, w[1] - 0.06);
  const dl = (w) => sm(clamp(tw(w) / 0.45, 0, 1)), dr = (w) => sm(clamp((tw(w) - 0.55) / 0.45, 0, 1));
  const dL = dl(W1) + dl(W2), dR = dr(W1) + dr(W2);
  const kp = sm(k01(s, 1, 1.35));
  if (s >= 1) st.planks = [{ kind: 'tv', top: 1 - L + dL, bot: 1 + dL, topR: 1 - L + dR, botR: 1 + dR, o: s < 1.35 ? kp : 1, below: true }];
  const rows = [[0.45, 1.4], [1.2, 3.78], [1.95, 5.78]];
  const loose1 = s > 3.12 && s < 3.8, loose2 = s > 5.12 && s < 5.8;
  st.walers = rows.map(([z, t0]) => ({ z, o: sm(k01(s, t0, t0 + 0.1)) }));
  st.struts = rows.map(([z, t0], i) => ({ z, o: sm(k01(s, t0 + 0.08, t0 + 0.18)), loose: (loose1 && i === 0) || (loose2 && i <= 1) }));
  const po1 = s > 3 && s < 4 ? Math.min(k01(s, 3.0, 3.12), 1 - k01(s, 3.85, 3.95)) : 0;
  const po2 = s > 5 && s < 6 ? Math.min(k01(s, 5.0, 5.12), 1 - k01(s, 5.85, 5.95)) : 0;
  st.posts = [{ z: 0.45, o: po1 }, { z: 1.2, o: po2 }];
  st.extra = (g, St) => {
    if (po1 > 0.5 || po2 > 0.5) St.tag(XR + 1.5 * S, y(e) - 30, EN ? 'temporary posts' : 'ideiglenes alátámasztás', { to: pp(XR - TP * S - 0.08 * S, y(e) - 20, STA[0]) });
    const lw = [W1, W2].find((w) => s > w[0] + 0.06 && s < w[1] - 0.04);
    if (lw) { const side = tw(lw) < 0.5 ? -1 : 1, top = side < 0 ? 1 - L + dL : 1 - L + dR; St.tag(side < 0 ? XL - 0.5 * S : XR + 0.5 * S, 22, EN ? 'planks let down one by one' : 'a pallókat egyesével leengedik', { anchor: side < 0 ? 'end' : 'start', to: [side < 0 ? XL + 2 : XR - 2, y(top) + 4] }); }
  };
  st.pipe = s > 6.005 ? { o: 1, laid: sm(k01(s, 6.5, 6.92)) } : null;
  lowering(st, s, 6.005, 6.5);
  idle(st, s, [[6.005, 6.5]]);
  // munkások
  const kk = Math.ceil(s - 0.005), tl = s - (kk - 1);
  const lwm = [W1, W2].find((w) => s > w[0] + 0.06 && s < w[1] - 0.04);
  if (lwm) { // a pallót a terepen, az árok szélén állva két kézzel fogja és vezeti lefelé
    const side = tw(lwm) < 0.5 ? -1 : 1, xp = side < 0 ? XL - 1 : XR + 1;
    st.men.push({ x: side < 0 ? XL - 0.4 * S : XR + 0.4 * S, gy: GY, face: side < 0 ? 1 : -1, lean: 8, hands: [[xp, GY - 1.12 * S], [xp, GY - 0.86 * S]], grip: [1, 1] });
  }
  if (kk <= 1 || kk === 3 || kk === 5) sup(st);
  else if (kk === 2) { if (tl < 0.5) holdAt(st, 0.45, 1); else hammerAt(st, 0.45, 1, (tl - 0.5) * 2); }
  else if ((kk === 4 || kk === 6) && tl > 0.8) hammerAt(st, kk === 4 ? 1.2 : 1.95, kk === 4 ? 2 : 3, (tl - 0.8) * 5);
  else if ((kk === 4 || kk === 6) && (po1 > 0 || po2 > 0)) st.men.push({ d: 0.72, x: CX + 0.15 * S, gy: y(e), face: -1, hands: [[WIN + 10, y(e - 0.7)], [WIN + 12, y(e - 0.45)]], grip: [1, 1], lean: 10 });
  else if (kk === 7) pipeMan(st, (1 - k01(s, 6.5, 6.92)) * 0.5);
  else sup(st);
  if (s > 6.9) st.labels = [[XL - 0.5 * S, y(-1.5), EN ? 'top ~20 cm above ground' : 'kb. 20 cm-rel a terep fölött', [XL + 1, y(-0.2)], 'end'], [XR + 1.6 * S, y(2.75), EN ? 'pipe below the lowest strut row' : 'cső a legalsó dúcsor alatt', [CX + PR * S, y(PZ)]]];
  return st;
}
/* ------------------------------------------------ c) vízszintes pallózás, lépcsős mélyítés */
function stC(s) {
  const st = { mode: 'c', soil: SOILS.c, m0: PALL.c.m0, stock: 'timber', men: [], labels: [] };
  const m = 0.6, k = Math.min(5, Math.floor(s) + 1), t = s - (k - 1);
  let e;
  if (s >= 5) e = H;
  else { const z0 = m * (k - 1), z1 = m * k; e = t < 0.5 ? digging(st, t, 0, 0.5, z0, z1, 1, false, 0.07) : z1; }
  st.e = e;
  st.heap = heapH(e * 2.4);
  // deszkák lépcsőnként
  st.planks = [];
  for (let j = 1; j <= Math.min(5, k); j++) { const o = j < k || s >= 5 ? 1 : sm(k01(t, 0.5, 0.6)); if (o > 0) st.planks.push({ kind: 'th', top: m * (j - 1), bot: m * j, o }); }
  // függőleges hevedergenerációk: az új (hosszabb) be, utána a régi ki
  const strutZ = (D) => { const n = D < 0.7 ? 1 : D < 1.9 ? 2 : 3; return n === 1 ? [D / 2] : n === 2 ? [0.3, D - 0.35] : [0.35, 1.15, 1.95].map((z) => Math.min(z, D - 0.35)); };
  st.soldiers = []; st.struts = [];
  for (let j = Math.max(1, k - 1); j <= Math.min(5, k); j++) {
    const D = m * j;
    let o, hl = false;
    if (s >= 5) o = j === 5 ? 1 : 0;
    else if (j === k - 1) o = 1 - sm(k01(t, 0.82, 0.97));
    else { o = sm(k01(t, 0.6, 0.7)); hl = t < 0.97 && t > 0.6 && j > 1; }
    if (o <= 0) continue;
    const zEnd = Math.min(D, e);
    st.soldiers.push({ z0: -0.1, z1: zEnd, o, hl });
    for (const z of strutZ(D)) st.struts.push({ z, o, sold: true, inset: j === k && j > 1 && s < 5 ? 0 : 0 });
  }
  st.pipe = s > 5.005 ? { o: 1, laid: sm(k01(s, 5.5, 5.92)) } : null;
  lowering(st, s, 5.005, 5.5);
  idle(st, s, [[5.005, 5.5]]);
  const kk = Math.ceil(s - 0.005), tl = s - (kk - 1);
  if (kk >= 1 && kk <= 5 && tl >= 0.5 && tl < 0.6) st.men.push({ d: 0.72, x: CX + 0.12 * S, gy: y(e), face: -1, hands: [[XL + TP * S + 6, y(e - 0.12)], [XL + TP * S + 8, y(e - 0.05)]], grip: [1, 1], squat: 0.55, lean: 38 });
  else if (kk >= 1 && kk <= 5 && tl >= 0.6) hammerAt(st, strutZ(m * kk).slice(-1)[0], e, (tl - 0.6) * 2.5);
  else if (kk === 6) pipeMan(st, (1 - k01(s, 5.5, 5.92)) * 0.5);
  else sup(st);
  st.extra = (g, St) => {
    if (s < 5 && t > 0.6 && t < 0.97 && k > 1) St.tag(XR + 1.4 * S, y(Math.max(0.3, e - 0.9)), EN ? 'new, longer vertical wale' : 'új, hosszabb függőleges heveder', { to: pp(XR - (TP + WB / 2) * S, y(Math.max(0.2, e - 0.6)), STA[0]) });
    if (s < 5 && t > 0.82 && k > 1) St.tag(XR + 1.4 * S, y(Math.max(0.3, e - 0.2)), EN ? 'old wale removed' : 'a régi heveder kikerül', {});
    if (s >= 5.9) { St.tag(XR + 1.4 * S, y(0.5), EN ? 'horizontal planks (boards)' : 'vízszintes pallók', { to: [XR - 2, y(0.7)] }); St.tag(XR + 1.4 * S, y(2.7), EN ? 'pipe below the lowest strut row' : 'cső a legalsó dúcsor alatt', { to: [CX + PR * S, y(PZ)] }); }
  };
  return st;
}
/* ------------------------------------------------ d) előrevert pallózás */
function stD(s) {
  const st = { mode: 'd', soil: SOILS.d, m0: PALL.d.m0, stock: 'steel', men: [], labels: [] };
  let e;
  if (s < 1) e = 0;
  else if (s < 2) e = digging(st, s, 1, 2, 0, 1);
  else if (s < 3) e = 1;
  else if (s < 4) e = digging(st, s, 3, 3.55, 1, 2);
  else if (s < 5) e = digging(st, s, 4, 4.55, 2, 3);
  else e = 3;
  st.e = e;
  st.heap = heapH(e * 2.4);
  // acélpallók verése: előbb a bal, aztán a jobb oldali (elöl), a távolban már levert pallók
  const LS = 3.6, tL = sm(k01(s, 0.05, 0.48)), tR = sm(k01(s, 0.52, 0.95));
  const topL = lerp(-2.2, -0.2, tL), topR = lerp(-2.2, -0.2, tR);
  st.planks = [{ kind: 'sv', top: topL, bot: topL + LS, topR, botR: topR + LS, o: 1, oR: s < 0.5 ? 0 : 1, below: true }];
  if (s < 1) {
    const side = s < 0.5 ? -1 : 1, tp = side < 0 ? topL : topR, x = side < 0 ? XL + TS * S / 2 : XR - TS * S / 2;
    st.exc = { tool: 'vib', T: inv([x, y(tp) + 2], DIG), a: rad(90), ph: s * 300, shake: (side < 0 ? tL : tR) < 0.999 };
    if (s > 0.955) { const k = sm(k01(s, 0.955, 1)); st.exc = k < 0.5 ? { ...st.exc, T: [st.exc.T[0], st.exc.T[1] - k * 1.2 * S], shake: false } : { ...mixPose({ T: [st.exc.T[0], st.exc.T[1] - 0.6 * S], a: rad(90) }, machPose(0), (k - 0.5) * 2), soil: st.soil }; }
  }
  const rows = [[0.5, 2], [1.25, 3.55], [2.0, 4.55]];
  st.walers = rows.map(([z, t0]) => ({ z, o: sm(k01(s, t0, t0 + 0.2)), steel: true }));
  st.struts = rows.map(([z, t0]) => ({ z, o: sm(k01(s, t0 + 0.15, t0 + 0.4)), steel: true }));
  st.pipe = s > 5.005 ? { o: 1, laid: sm(k01(s, 5.5, 5.92)) } : null;
  lowering(st, s, 5.005, 5.5);
  idle(st, s, [[5.005, 5.5]]);
  const kk = Math.ceil(s - 0.005), tl = s - (kk - 1);
  if (kk <= 2) sup(st);
  else if (kk === 3 || (kk === 4 && tl > 0.55) || (kk === 5 && tl > 0.55)) propAt(st, kk === 3 ? 0.5 : kk === 4 ? 1.25 : 2.0, e);
  else if (kk === 6) pipeMan(st, (1 - k01(s, 5.5, 5.92)) * 0.5);
  else sup(st);
  st.extra = (g, St) => {
    if (s < 1 && st.exc && st.exc.tool === 'vib') { const vp = pp(st.exc.T[0] + 0.32 * S, st.exc.T[1] - 0.35 * S, DIG); St.tag(XR + 2.9 * S, 22, EN ? 'excavator-mounted vibrator' : 'kotróra szerelt rázófej', { to: vp }); }
    if (s > 5.9) { St.dimV(XR + 0.5 * S, y(H), y(topR + LS), '≥ 30 cm a talajban', { c: 'ok', tc: 'ok' }); St.tag(XR + 1.6 * S, y(0.6), EN ? 'steel trench sheet' : 'acél csatornapalló', { to: [XR - 2, y(0.85)] }); St.tag(XR + 1.6 * S, y(1.5), EN ? 'screw prop' : 'csavarorsós acéldúc', { to: [CX + 0.25 * S, y(1.25)] }); }
  };
  return st;
}
const STATE = { a: stA, b: stB, c: stC, d: stD };
export const palloState = (m, s) => STATE[m](s);

/* ================================================================ a widget */
register('duc-pallozas', (root) => {
  const { ctrls, viz } = shell(root, { out: false });
  const mode = seg(ctrls, { label: 'Pallózási mód', vert: true, options: [{ v: 'a', t: 'a) Állított pallózás' }, { v: 'b', t: 'b) Utánhajtott pallózás' }, { v: 'c', t: 'c) Vízszintes pallózás, lépcsős mélyítés' }, { v: 'd', t: 'd) Előrevert pallózás' }], value: 'a' });
  const cond = h('div', { class: 'dc-cond' });
  ctrls.append(cond);
  const fig = figure(viz, W, HH, 'fig pr-svg');
  const stepBox = h('div', {});
  viz.append(stepBox);
  let cur = 'a';
  const draw = (s) => renderPallo(fig, STATE[cur](s));
  const stp = stepper(stepBox, { n: PALL.a.n, texts: PALL.a.texts, intro: 'Indítsd el a lejátszást, vagy lépj végig a folyamaton lépésenként. A kotró az árok tengelyében, a kiemelés frontja mögött áll, és hosszirányban emel ki; a metszősík mögött az árok perspektívában folytatódik.', draw, speed: 0.32 });
  const setMode = (m) => { cur = m; cond.innerHTML = PALL[m].cond; stp.reset(PALL[m].n, PALL[m].texts); };
  mode.on(setMode);
  onTheme(() => stp.redraw());
  autoRedraw(fig, () => stp.redraw());
  setMode('a');
  // képernyőképekhez: root._pz(m, s) – adott állapot kirajzolása
  root._pz = (m, s) => { cur = m; renderPallo(fig, STATE[m](s)); };
});
