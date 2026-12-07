// Optics Lab physics: complex numbers, Gaussian beams (q parameter), apertures, FFT, Airy pattern, TIRF.
const PH = (() => {
  const C = (re, im = 0) => ({ re, im });
  const add = (a, b) => C(a.re + b.re, a.im + b.im);
  const inv = a => { const d = a.re * a.re + a.im * a.im; return C(a.re / d, -a.im / d); };

  // Gaussian beam in mm. q: complex beam parameter, 1/q = 1/R - i lambda / (pi w^2)
  function qFromWaist(w0, lam) { return C(0, Math.PI * w0 * w0 / lam); }
  function wOf(q, lam) { const iq = inv(q); return Math.sqrt(-lam / (Math.PI * iq.im)); }
  function rOf(q) { const iq = inv(q); return Math.abs(iq.re) < 1e-15 ? Infinity : 1 / iq.re; }
  function lens(q, f) { const iq = inv(q); return inv(C(iq.re - 1 / f, iq.im)); }
  function withRadius(q, w, lam) { const R = rOf(q); return inv(C(isFinite(R) ? 1 / R : 0, -lam / (Math.PI * w * w))); }

  // propagate a collimated beam (waist w0 at z = 0) through components sorted by z.
  // component: {z, type: "lens" | "pinhole" | "iris", f (mm), d (diameter, mm)}
  // returns samples [{z, w, R}], per-component info and the transmitted fraction.
  function beam(comps, lam, w0, zMax, step = 0.25) {
    const list = comps.filter(c => c.z >= 0 && c.z <= zMax).slice().sort((a, b) => a.z - b.z);
    let q = qFromWaist(w0, lam), z = 0, T = 1, k = 0;
    const samples = [], info = new Map();
    for (let s = 0; s <= zMax + 1e-9; s += step) {
      while (k < list.length && list[k].z <= s) {
        const c = list[k];
        q = add(q, C(c.z - z, 0)); z = c.z;
        const wIn = wOf(q, lam);
        const rec = { wIn, qIn: q, T: 1 };
        if (c.type === "lens") { q = lens(q, c.f); }
        else if (c.type === "pinhole" || c.type === "iris") {
          const a = c.d / 2;
          rec.T = 1 - Math.exp(-2 * a * a / (wIn * wIn)); T *= rec.T;
          // a cutting aperture: the beam after it is drawn as a Gaussian whose radius moves from the incoming one
          // (nothing cut) toward 0.52 a (a beam cut down to a small disk), weighted by the share of light cut off
          const lost = 1 - rec.T, wEff = wIn * (1 - lost) + 0.52 * a * lost;
          if (wEff < wIn * 0.999) q = withRadius(q, wEff, lam);
        }
        rec.qOut = q; rec.wOut = wOf(q, lam);
        info.set(c, rec); k++;
      }
      const qs = add(q, C(s - z, 0));
      samples.push({ z: s, w: wOf(qs, lam), R: rOf(qs) });
    }
    return { samples, info, T, qEnd: add(q, C(zMax - z, 0)) };
  }
  // the waist made by a lens: position (mm after the lens) and radius
  function waistAfter(qOut, lam) { return { dz: -qOut.re, w0: Math.sqrt(qOut.im * lam / Math.PI) }; }

  // ---------- FFT (radix 2, in place) ----------
  function fft1(re, im, inverse) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = 2 * Math.PI / len * (inverse ? 1 : -1), wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let j = 0; j < len / 2; j++) {
          const ar = re[i + j], ai = im[i + j];
          const br = re[i + j + len / 2] * cr - im[i + j + len / 2] * ci, bi = re[i + j + len / 2] * ci + im[i + j + len / 2] * cr;
          re[i + j] = ar + br; im[i + j] = ai + bi; re[i + j + len / 2] = ar - br; im[i + j + len / 2] = ai - bi;
          const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
        }
      }
    }
    if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  }
  function fft2(re, im, n, inverse = false) {
    const rr = new Float64Array(n), ri = new Float64Array(n);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) { rr[x] = re[y * n + x]; ri[x] = im[y * n + x]; }
      fft1(rr, ri, inverse);
      for (let x = 0; x < n; x++) { re[y * n + x] = rr[x]; im[y * n + x] = ri[x]; }
    }
    for (let x = 0; x < n; x++) {
      for (let y = 0; y < n; y++) { rr[y] = re[y * n + x]; ri[y] = im[y * n + x]; }
      fft1(rr, ri, inverse);
      for (let y = 0; y < n; y++) { re[y * n + x] = rr[y]; im[y * n + x] = ri[y]; }
    }
  }
  // frequency index with the zero frequency at the center (fftshift order): k in -n/2 … n/2-1
  const fidx = (i, n) => (i < n / 2 ? i : i - n);

  // ---------- Airy ----------
  function j1(x) {   // Bessel J1: rational approximation (as in Numerical Recipes, bessj1)
    const ax = Math.abs(x);
    if (ax < 8) {
      const y = x * x;
      const n = x * (72362614232.0 + y * (-7895059235.0 + y * (242396853.1 + y * (-2972611.439 + y * (15704.48260 + y * (-30.16036606))))));
      const d = 144725228442.0 + y * (2300535178.0 + y * (18583304.74 + y * (99447.43394 + y * (376.9991397 + y))));
      return n / d;
    }
    const z = 8 / ax, y = z * z, xx = ax - 2.356194491;
    const p = 1 + y * (0.183105e-2 + y * (-0.3516396496e-4 + y * (0.2457520174e-5 + y * (-0.240337019e-6))));
    const q = 0.04687499995 + y * (-0.2002690873e-3 + y * (0.8449199096e-5 + y * (-0.88228987e-6 + y * 0.105787412e-6)));
    const ans = Math.sqrt(0.636619772 / ax) * (Math.cos(xx) * p - z * Math.sin(xx) * q);
    return x < 0 ? -ans : ans;
  }
  function airy(r, lam, na) { const v = 2 * Math.PI * na * r / lam; if (Math.abs(v) < 1e-9) return 1; const t = 2 * j1(v) / v; return t * t; }

  // ---------- TIRF ----------
  function depth(lamNm, thetaDeg, n1, n2) { const s = Math.pow(n1 * Math.sin(thetaDeg * Math.PI / 180), 2) - n2 * n2; return s > 0 ? lamNm / (4 * Math.PI * Math.sqrt(s)) : Infinity; }

  // ---------- colours ----------
  function magma(x) {
    const c = [[0, 0, 4], [59, 15, 112], [140, 41, 129], [222, 73, 104], [254, 159, 109], [252, 253, 191]];
    const p = Math.max(0, Math.min(0.9999, x)) * (c.length - 1), i = Math.floor(p), f = p - i;
    return c[i].map((v, k) => Math.round(v + f * (c[i + 1][k] - v)));
  }
  function seeded(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  // random numbers for the single-molecule builds
  function gauss(r = Math.random) { let u = 0, v = 0; while (u === 0) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function poisson(lam, r = Math.random) {
    if (lam <= 0) return 0;
    if (lam > 30) return Math.max(0, Math.round(lam + Math.sqrt(lam) * gauss(r)));
    const L = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1;
  }
  function expo(mean, r = Math.random) { return -mean * Math.log(1 - r()); }
  // localization precision (nm) of the Gaussian-mask estimate (Mortensen et al. 2010, Eq. 6; doubled variance for an EMCCD)
  function locPrecision(N, sigmaNm, pixelNm, bPerPixel, emccd) {
    if (N <= 0) return Infinity;
    const sa2 = sigmaNm * sigmaNm + pixelNm * pixelNm / 12;
    const v = sa2 / N * (16 / 9 + 8 * Math.PI * sa2 * bPerPixel / (N * pixelNm * pixelNm));
    return Math.sqrt(emccd ? 2 * v : v);
  }
  return { C, beam, waistAfter, wOf, rOf, fft2, fidx, airy, depth, magma, seeded, gauss, poisson, expo, locPrecision };
})();
