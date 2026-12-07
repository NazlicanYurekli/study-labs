// Optics Lab: lifetime of a dipole emitter above a layered substrate (gold film or graphene on glass), as used in
// MIET / GIET. Classical dipole emission near interfaces: the emission rate relative to free space, for dipoles
// perpendicular and parallel to the surface, from the Fresnel reflection coefficients of the layer stack
// (as derived in Novotny & Hecht, Principles of Nano-Optics, chapter on dipole emission near planar interfaces).
const MIET = (() => {
  const C = (re, im = 0) => ({ re, im });
  const add = (a, b) => C(a.re + b.re, a.im + b.im), sub = (a, b) => C(a.re - b.re, a.im - b.im);
  const mul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
  const div = (a, b) => { const d = b.re * b.re + b.im * b.im; return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
  const csqrt = a => { const r = Math.hypot(a.re, a.im), x = Math.sqrt((r + a.re) / 2), y = Math.sign(a.im || 1) * Math.sqrt(Math.max(0, (r - a.re) / 2)); const z = C(x, y); return z.im < 0 ? C(-z.re, -z.im) : z; };
  const cexp = a => { const e = Math.exp(a.re); return C(e * Math.cos(a.im), e * Math.sin(a.im)); };
  const sc = (a, k) => C(a.re * k, a.im * k);

  // gold, Johnson & Christy (1972), via the refractiveindex.info database: [wavelength µm, n, k]
  const AU = [[0.5209, 0.62, 2.081], [0.5486, 0.43, 2.455], [0.5821, 0.29, 2.863], [0.6168, 0.21, 3.272], [0.6595, 0.14, 3.697],
              [0.7045, 0.13, 4.103], [0.7560, 0.14, 4.542], [0.8211, 0.16, 5.083]];
  function epsGold(lamNm) {
    const l = lamNm / 1000; let i = 0; while (i < AU.length - 2 && AU[i + 1][0] < l) i++;
    const [l0, n0, k0] = AU[i], [l1, n1, k1] = AU[i + 1], f = Math.max(0, Math.min(1, (l - l0) / (l1 - l0)));
    const n = n0 + f * (n1 - n0), k = k0 + f * (k1 - k0);
    return C(n * n - k * k, 2 * n * k);
  }
  // layers from the emitter side down: [{eps, d (nm)}...], last = substrate (d ignored). sheet: graphene at the top
  // surface of layer index sheetAt (between layer sheetAt-1 and sheetAt), normalized conductivity sigma/(eps0 c) = pi*alpha.
  function reflections(kappa, layers, sheet) {     // kappa = in-plane wave vector / k0 (complex allowed)
    const kz = layers.map(L => csqrt(sub(L.eps, mul(kappa, kappa))));
    const N = layers.length - 1;
    let Rs = null, Rp = null;
    for (let j = N - 1; j >= 0; j--) {
      const a = j, b = j + 1, S = sheet && sheet.at === b ? sheet.sigma : 0;
      const rs = div(sub(sub(kz[a], kz[b]), C(S)), add(add(kz[a], kz[b]), C(S)));
      const pa = mul(layers[b].eps, kz[a]), pb = mul(layers[a].eps, kz[b]), pc = sc(mul(kz[a], kz[b]), S);
      const rp = div(add(sub(pa, pb), pc), add(add(pa, pb), pc));
      if (Rs === null) { Rs = rs; Rp = rp; continue; }
      const ph = cexp(mul(C(0, 2), sc(kz[b], layers[b].k0d)));        // phase through layer b
      Rs = div(add(rs, mul(Rs, ph)), add(C(1), mul(mul(rs, Rs), ph)));
      Rp = div(add(rp, mul(Rp, ph)), add(C(1), mul(mul(rp, Rp), ph)));
    }
    return { rs: Rs, rp: Rp };
  }
  // precompute the angular parts once per geometry; then the rate at any height is a sum with exponentials
  function prepare(lamNm, layers, sheet) {
    const k0 = 2 * Math.PI / lamNm;
    layers.forEach(L => { L.k0d = k0 * (L.d || 0); });
    const n1 = Math.sqrt(layers[0].eps.re), k1 = k0 * n1;
    const prop = [], evan = [];
    // propagating part: s = sin t, t in [0, pi/2)
    const nt = 600;
    for (let i = 0; i < nt; i++) {
      const t = (i + 0.5) / nt * Math.PI / 2, s = Math.sin(t), cz = Math.cos(t);
      const { rs, rp } = reflections(C(n1 * s), layers, sheet);
      prop.push({ w: Math.PI / 2 / nt, cz, Aperp: sc(rp, s * s * s), Apar: sub(sc(rs, s), sc(rp, s * cz * cz)) });
    }
    // evanescent part: s = cosh u, the 1/q singularity is absorbed (ds/q = du); fine steps where the plasmon modes sit
    const pushU = (u0, u1, n) => { for (let i = 0; i < n; i++) { const u = u0 + (i + 0.5) / n * (u1 - u0), s = Math.cosh(u), q = Math.sinh(u);
      const { rs, rp } = reflections(C(n1 * s), layers, sheet);
      evan.push({ w: (u1 - u0) / n, q, Aperp: sc(rp, s * s * s), Apar: add(sc(rs, s), sc(rp, s * q * q)) }); } };
    pushU(0, 3, 6000); pushU(3, 9, 3000);
    return { k1, prop, evan };
  }
  // relative emission rates S_perp, S_par at height z (nm) above the top surface
  function rates(P, z) {
    let ip = C(0), ia = C(0);
    for (const e of P.prop) { const ph = cexp(C(0, 2 * P.k1 * z * e.cz)); ip = add(ip, sc(mul(e.Aperp, ph), e.w)); ia = add(ia, sc(mul(e.Apar, ph), e.w)); }
    let ep = C(0), ea = C(0);
    for (const e of P.evan) { const f = Math.exp(-2 * P.k1 * z * e.q); if (f < 1e-12) continue; ep = add(ep, sc(e.Aperp, f * e.w)); ea = add(ea, sc(e.Apar, f * e.w)); }
    // the evanescent integrand carries the factor 1/sqrt(1 - s^2) = -i/q, absorbed with ds = q du: multiply by -i
    const Sperp = 1 + 1.5 * (ip.re + ep.im);
    const Spar = 1 + 0.75 * (ia.re + ea.im);
    return { Sperp, Spar, Siso: (Sperp + 2 * Spar) / 3 };
  }
  // lifetime relative to free space (in the emitter medium), for quantum yield phi and random orientation
  function lifetime(P, z, phi) { const S = rates(P, z).Siso; return 1 / (1 - phi + phi * S); }
  function stack(kind, opt) {
    const water = { eps: C(opt.nMedium * opt.nMedium) }, glass = { eps: C(1.52 * 1.52) }, silica = { eps: C(1.46 * 1.46), d: opt.spacer };
    if (kind === "gold") {
      const L = [water]; if (opt.spacer > 0) L.push(silica); L.push({ eps: epsGold(opt.lam), d: opt.gold }); L.push(glass);
      return { layers: L, sheet: null };
    }
    const L = [water]; if (opt.spacer > 0) L.push(silica); L.push(glass);       // graphene on top of the spacer (or glass)
    return { layers: L, sheet: { at: 1, sigma: Math.PI / 137.036 } };
  }
  return { prepare, rates, lifetime, stack, epsGold, C };
})();
if (typeof module !== "undefined") module.exports = MIET;
