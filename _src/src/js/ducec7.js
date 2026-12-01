// Munkaárok dúcolatának egyszerű ellenőrzése az EC7 (MSZ EN 1997-1) szerint – tiszta számítás, DOM nélkül.
// Talajnyomás: p_h(z) = K_h·σ′_v(z) + u(z); tervezési érték DA2*: p_Ed = γ_G·p_G + γ_Q·p_Q.
// Fa elemek az EC5 szerint (C24, k_mod = 0,65 – 3. használati osztály, közepes időtartam; γ_M = 1,3; k_cr = 0,67).
export const EC = { gG: 1.35, gQ: 1.5, gw: 10, kmod: 0.65, gM: 1.3, kcr: 0.67, fmk: 24, fvk: 4.0, fc0k: 21, E05: 7400 };
const rad = (d) => (d * Math.PI) / 180;

/** Szimpson-integrál [a, b] szakaszon */
function integ(f, a, b, n = 120) {
  if (b <= a) return 0;
  const hh = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * hh) * (i % 2 ? 4 : 2);
  return (s * hh) / 3;
}

/**
 * o: { H, g (kN/m³), phi (°), c (kPa), q (kPa), state: 'a' | 'k' | '0', zw (m, talajvízszint a terep alatt; ≥ H: nincs víz az árok mélységén belül),
 *      n (dúcsorok), s (m, dúcok hosszirányú távolsága), B (m, árokszélesség a talajfalak között), t (m, palló), b (m, heveder oldalhossza), d (m, gömbfa dúc átmérője) }
 */
export function ducEC7(o) {
  const { H, g, phi, c, q, state, n, s, B, t, b, d } = o;
  const zw = o.zw ?? 99;
  const Ka = Math.tan(rad(45 - phi / 2)) ** 2, K0 = 1 - Math.sin(rad(phi)), sKa = Math.sqrt(Ka);
  const sv = (z, qq) => qq + g * Math.min(z, zw) + (g - EC.gw) * Math.max(0, z - zw);   // hatékony függőleges feszültség
  const u = (z) => EC.gw * Math.max(0, z - zw);                                          // pórusvíznyomás (a kiszivattyúzott árok felé)
  const pa = (z, qq) => { const s0 = sv(z, qq); return Math.max(Ka * s0 - 2 * c * sKa, 0.2 * s0); };
  const p0 = (z, qq) => K0 * sv(z, qq);
  const pe = (z, qq) => (state === 'a' ? pa(z, qq) : state === '0' ? p0(z, qq) : 0.5 * (pa(z, qq) + p0(z, qq)));
  const pG = (z) => pe(z, 0) + u(z);                       // állandó: talaj- és víznyomás
  const pQ = (z) => pe(z, q) - pe(z, 0);                   // esetleges: a felszíni teher hatása
  const pk = (z) => pG(z) + pQ(z);
  const pd = (z) => EC.gG * pG(z) + EC.gQ * pQ(z);
  const Kh = state === 'a' ? Ka : state === '0' ? K0 : 0.5 * (Ka + K0);
  // dúcsorok: egyenletes kiosztás, egyenlő függőleges tehermezők (h = H/n)
  const hh = H / n;
  const rows = [];
  for (let i = 0; i < n; i++) {
    const z0 = i * hh, z1 = (i + 1) * hh;
    const w = integ(pd, z0, z1);                            // kN/m – a heveder vonalterhe
    rows.push({ z: (i + 0.5) * hh, z0, z1, w, N: w * s });
  }
  const Ed = integ(pd, 0, H), Ek = integ(pk, 0, H);
  const wmax = Math.max(...rows.map((r) => r.w)), Nmax = wmax * s;
  // szilárdságok (MPa)
  const fmd = (EC.kmod * EC.fmk) / EC.gM, fvd = (EC.kmod * EC.fvk) / EC.gM, fc0d = (EC.kmod * EC.fc0k) / EC.gM;
  // palló (1 m szélességre): a mértékadó mező a legalsó – kéttámaszú (ill. h/2 hosszú konzolos) tartó
  const pmax = pd(H);
  const kh = (x) => Math.min(Math.max(Math.pow(0.15 / x, 0.2), 1), 1.3);
  const khP = kh(t);      // méretfüggő tényező hajlításra (h < 150 mm)
  const MP = (pmax * hh * hh) / 8, VP = (pmax * hh) / 2;
  const sigP = MP / ((t * t) / 6) / 1000, tauP = (1.5 * VP) / (EC.kcr * t) / 1000;
  const uP = Math.max(sigP / (khP * fmd), tauP / fvd);
  // heveder: kéttámaszú tartó a dúcok között
  const khH = kh(b);
  const MH = (wmax * s * s) / 8, VH = (wmax * s) / 2;
  const sigH = MH / ((b * b * b) / 6) / 1000, tauH = (1.5 * VH) / (EC.kcr * b * b) / 1000;
  const uH = Math.max(sigH / (khH * fmd), tauH / fvd);
  // dúc: gömbfa, mindkét végén csuklós, kihajlási hossz a két heveder között
  const L = Math.max(0.2, B - 2 * (t + b));
  const A = (Math.PI * d * d) / 4, i_ = d / 4, lam = L / i_;
  const lrel = (lam / Math.PI) * Math.sqrt(EC.fc0k / EC.E05);
  const kk = 0.5 * (1 + 0.2 * (lrel - 0.3) + lrel * lrel);
  const kc = lrel <= 0.3 ? 1 : 1 / (kk + Math.sqrt(kk * kk - lrel * lrel));
  const NbRd = kc * A * fc0d * 1000;
  const uD = Nmax / NbRd;
  return {
    Ka, K0, Kh, sv, u, pG, pQ, pk, pd, rows, Ed, Ek, pm: Ed / H, wmax, Nmax, hh,
    fmd, fvd, fc0d, pmax, khP, MP, VP, sigP, tauP, uP, khH, MH, VH, sigH, tauH, uH, L, A, lam, lrel, kc, NbRd, uD,
    water: zw < H,
  };
}
