// Optics Lab: MINFLUX physics for "On the table 7" (Balzarotti et al. 2017, Science; arXiv version with the supplement).
// - the doughnut: the vectorial focus (vfocus.js) of the 642 nm beam behind the vortex phase plate and the quarter-wave
//   plate, plus a floor of 0.2 % of the crest (the paper's measured upper limit for the doughnut minimum);
// - the four exposures of eq. (S23): one zero at the origin and three on a circle of diameter L;
// - the photon shares p_i with a homogeneous background, eq. (S27): p_i = (C I(r - r_i) + b) / sum_j (C I(r - r_j) + b);
// - the Cramer-Rao bound as the arithmetic mean of the two variances, eq. (S24), from the multinomial Fisher information;
// - a maximum-likelihood localization of simulated photon counts.
const MFX = (() => {
  const VFm = typeof VF !== "undefined" ? VF : require("./vfocus.js");
  const LAM = 642, LAMEM = 700, NOIL = 1.518, FLOOR = 0.002, SBR_APD1 = 13.6, D1 = 420, D2 = 2500, L0 = 100;
  const HALF = 300, STEP = 2;                                   // the fine map: ±300 nm in 2 nm steps
  const cache = new Map();
  // the focus for a setting: NA, quarter-wave plate angle (deg), vortex plate in or out
  function beam(NA, qwp, vvp) {
    const key = `${NA}|${qwp}|${vvp}`; if (cache.has(key)) return cache.get(key);
    const pol = VFm.jones(qwp), P = VFm.pupil(NA, NOIL, 40, { vortex: vvp ? 1 : 0, pol });
    const xs = VFm.grid(HALF, STEP), xd = VFm.grid(600, 10);
    const f = VFm.map(P, LAM, xs, xs), d = VFm.map(P, LAM, xd, xd);
    let mx = 0; for (const v of d.I) mx = Math.max(mx, v);
    const fine = new Float64Array(f.I.length), disp = new Float64Array(d.I.length), zshare = new Float64Array(d.I.length);
    for (let i = 0; i < fine.length; i++) fine[i] = f.I[i] / mx;
    for (let i = 0; i < disp.length; i++) { disp[i] = d.I[i] / mx; zshare[i] = d.Iz[i] / mx; }
    if (vvp) {                                                   // the measured imperfection: a weak focused spot filling the zero
      const P0 = VFm.pupil(NA, NOIL, 40, { pol }), s1 = VFm.map(P0, LAM, xs, xs), s2 = VFm.map(P0, LAM, xd, xd);
      const c1 = s1.I[(xs.length * xs.length - 1) / 2], c2 = s2.I[(xd.length * xd.length - 1) / 2];
      for (let i = 0; i < fine.length; i++) fine[i] += FLOOR * s1.I[i] / c1;
      for (let i = 0; i < disp.length; i++) disp[i] += FLOOR * s2.I[i] / c2;
    }
    const n = xs.length, c = (n - 1) / 2, nd = xd.length, cd = (nd - 1) / 2;
    let crest = 0, ringR = 0; for (let j = cd; j < nd; j++) if (disp[cd * nd + j] > crest) { crest = disp[cd * nd + j]; ringR = xd[j]; }
    const B = { NA, qwp, vvp, fine, disp, zshare, xs, xd, n, nd, zero: fine[c * n + c], crest, ringR };
    cache.set(key, B); return B;
  }
  // bilinear lookup on the fine map (nm); outside it, the coarse picture map
  function at(B, x, y) {
    const u = (x + HALF) / STEP, v = (y + HALF) / STEP;
    if (u >= 0 && v >= 0 && u < B.n - 1 && v < B.n - 1) {
      const j = Math.floor(u), i = Math.floor(v), a = u - j, b = v - i, n = B.n, F = B.fine;
      return (1 - a) * (1 - b) * F[i * n + j] + a * (1 - b) * F[i * n + j + 1] + (1 - a) * b * F[(i + 1) * n + j] + a * b * F[(i + 1) * n + j + 1];
    }
    const u2 = Math.min(B.nd - 1.001, Math.max(0, (x + 600) / 10)), v2 = Math.min(B.nd - 1.001, Math.max(0, (y + 600) / 10));
    const j = Math.floor(u2), i = Math.floor(v2), a = u2 - j, b = v2 - i, n = B.nd, F = B.disp;
    return (1 - a) * (1 - b) * F[i * n + j] + a * (1 - b) * F[i * n + j + 1] + (1 - a) * b * F[(i + 1) * n + j] + a * b * F[(i + 1) * n + j + 1];
  }
  // eq. (S23): r_0 = origin, r_i = (L/2)(cos(2πi/3), sin(2πi/3)), i = 1..3
  const positions = L => [[0, 0], ...[1, 2, 3].map(i => [L / 2 * Math.cos(2 * Math.PI * i / 3), L / 2 * Math.sin(2 * Math.PI * i / 3)])];
  // the photon-share model for an intensity function I(x, y); the background b = 1 per exposure, and the brightness C is set
  // so that the signal-to-background ratio at the origin, eq. (S28), equals sbr0 for the reference separation L0 = 100 nm
  function model(I, L, sbr0) {
    const pos = positions(L), pos0 = positions(L0);
    const C = sbr0 >= 1e8 ? 1e8 : 4 * sbr0 / pos0.reduce((a, [px, py]) => a + I(-px, -py), 0);
    const bg = sbr0 >= 1e8 ? 0 : 1;
    const lam = (x, y) => pos.map(([px, py]) => C * I(x - px, y - py) + bg);
    const p = (x, y) => { const l = lam(x, y), s = l[0] + l[1] + l[2] + l[3]; return l.map(v => v / s); };
    const sbrAt = (x, y) => bg ? pos.reduce((a, [px, py]) => a + C * I(x - px, y - py), 0) / 4 : Infinity;
    return { L, pos, C, p, lam, sbrAt };
  }
  // eq. (S24): sigma~ = sqrt( (F⁻¹_xx + F⁻¹_yy) / 2 ), with the Fisher matrix F = N Σ_i (∇p_i)(∇p_i)ᵀ / p_i
  function crb(M, x, y, N, h = 0.25) {
    const p = M.p(x, y), px1 = M.p(x + h, y), px0 = M.p(x - h, y), py1 = M.p(x, y + h), py0 = M.p(x, y - h);
    let Fxx = 0, Fyy = 0, Fxy = 0;
    for (let i = 0; i < 4; i++) { const dx = (px1[i] - px0[i]) / (2 * h), dy = (py1[i] - py0[i]) / (2 * h); Fxx += dx * dx / p[i]; Fyy += dy * dy / p[i]; Fxy += dx * dy / p[i]; }
    const det = Fxx * Fyy - Fxy * Fxy; return Math.sqrt(0.5 * (Fxx + Fyy) / det / N);
  }
  // signal-to-background ratio at the origin for L0 = 100 nm, by detector: 13.6 with APD 1 at NA 1.40 (Balzarotti et al.,
  // fig. 3); otherwise scaled by the share of the molecule's light inside the pinhole (Gaussian detection spot,
  // sigma = 0.21 λ_em/NA) over the pinhole area (a homogeneous background: an assumption)
  const eta = (d, NA) => { const s = 0.21 * LAMEM / NA; return 1 - Math.exp(-((d / 2) ** 2) / (2 * s * s)); };
  const sbr0For = (det, NA) => det === 1 ? SBR_APD1 * eta(D1, NA) / eta(D1, 1.4) : SBR_APD1 * eta(D2, NA) / eta(D1, 1.4) * (D1 / D2) ** 2;
  // a seeded random generator, a multinomial draw and the maximum-likelihood localization (coarse grid, then fine)
  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function simulate(M, x, y, N, reps, seed = 7) {
    const r = rng(seed), p = M.p(x, y), cum = [p[0], p[0] + p[1], p[0] + p[1] + p[2]];
    const R = 0.75 * M.L, cs = Math.max(0.5, M.L / 60), grid = [];
    for (let gy = -R; gy <= R + 1e-9; gy += cs) for (let gx = -R; gx <= R + 1e-9; gx += cs) grid.push([gx, gy, M.p(gx, gy).map(Math.log)]);
    const est = [];
    for (let k = 0; k < reps; k++) {
      const n = [0, 0, 0, 0]; for (let q = 0; q < N; q++) { const u = r(); n[u < cum[0] ? 0 : u < cum[1] ? 1 : u < cum[2] ? 2 : 3]++; }
      let best = -Infinity, bx = 0, by = 0;
      for (const [gx, gy, lp] of grid) { const v = n[0] * lp[0] + n[1] * lp[1] + n[2] * lp[2] + n[3] * lp[3]; if (v > best) { best = v; bx = gx; by = gy; } }
      const fs = Math.max(0.1, cs / 8); let b2 = -Infinity, fx = bx, fy = by;
      for (let dy = -cs; dy <= cs + 1e-9; dy += fs) for (let dx = -cs; dx <= cs + 1e-9; dx += fs) { const lp = M.p(bx + dx, by + dy); const v = n[0] * Math.log(lp[0]) + n[1] * Math.log(lp[1]) + n[2] * Math.log(lp[2]) + n[3] * Math.log(lp[3]); if (v > b2) { b2 = v; fx = bx + dx; fy = by + dy; } }
      est.push([fx, fy, n]);
    }
    const mx = est.reduce((a, e) => a + e[0], 0) / reps, my = est.reduce((a, e) => a + e[1], 0) / reps;
    const vx = est.reduce((a, e) => a + (e[0] - mx) ** 2, 0) / (reps - 1), vy = est.reduce((a, e) => a + (e[1] - my) ** 2, 0) / (reps - 1);
    return { est, mean: [mx, my], sd: Math.sqrt((vx + vy) / 2), bias: Math.hypot(mx - x, my - y) };
  }
  // the doughnut of eq. (S16), for the tests: I = 4 e ln2 (r²/fwhm²) exp(-4 ln2 r²/fwhm²)
  const s16 = fwhm => (x, y) => { const q = (x * x + y * y) / (fwhm * fwhm); return 4 * Math.E * Math.LN2 * q * Math.exp(-4 * Math.LN2 * q); };
  return { beam, at, positions, model, crb, sbr0For, eta, simulate, s16, LAM, LAMEM, NOIL, FLOOR, SBR_APD1, D1, D2, L0 };
})();
if (typeof module !== "undefined") module.exports = MFX;
