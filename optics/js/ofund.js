// Optics Lab: the physics behind the Fundamentals pages. Everything here is checked in
// Builders/tests/test_ofund.js against a value that can be derived by hand or looked up exactly,
// so each formula card on a page can show its prediction beside the simulation's own number.
const OF = (() => {

  // ---------------------------------------------------------------- 1. waves and interference
  // Two beams of intensity I1 and I2 with phase difference delta.
  const twoBeam = (I1, I2, delta) => I1 + I2 + 2 * Math.sqrt(I1 * I2) * Math.cos(delta);
  const visibility = (I1, I2) => 2 * Math.sqrt(I1 * I2) / (I1 + I2);            // (Imax-Imin)/(Imax+Imin)
  // fringe spacing for two plane waves crossing at a full angle theta (same units as lam)
  const fringeSpacing = (lam, theta) => lam / (2 * Math.sin(theta / 2));
  // Young's double slit on a distant screen: spacing lam*L/d
  const youngSpacing = (lam, d, L) => lam * L / d;
  // temporal coherence: a source of width dLam stays in step over this path difference
  const coherenceLength = (lam, dLam) => lam * lam / dLam;
  // spatial coherence: van Cittert-Zernike transverse coherence length of an incoherent disc of
  // angular diameter alpha, taken at the first zero of the Airy correlation
  const transverseCoherence = (lam, alpha) => 1.22 * lam / alpha;

  // ---------------------------------------------------------------- 2. diffraction
  // single slit of width a: amplitude is a sinc, first zero at sin(theta) = lam/a
  function slitIntensity(x) { const u = Math.PI * x; return x === 0 ? 1 : Math.pow(Math.sin(u) / u, 2); }
  const slitFirstZero = (lam, a) => Math.asin(Math.min(1, lam / a));
  // circular aperture: the Airy pattern, I(v) = [2 J1(v)/v]^2 with v = pi D sin(theta) / lam
  function besselJ1(x) {                                     // Abramowitz and Stegun 9.4.4/9.4.6, |err| < 1.3e-8
    const ax = Math.abs(x);
    if (ax < 8) {
      const y = x * x;
      const p = x * (72362614232 + y * (-7895059235 + y * (242396853.1 + y * (-2972611.439 + y * (15704.48260 + y * (-30.16036606))))));
      const q = 144725228442 + y * (2300535178 + y * (18583304.74 + y * (99447.43394 + y * (376.9991397 + y))));
      return p / q;
    }
    const z = 8 / ax, y = z * z, xx = ax - 2.356194491;
    const p1 = 1 + y * (0.183105e-2 + y * (-0.3516396496e-4 + y * (0.2457520174e-5 + y * (-0.240337019e-6))));
    const p2 = 0.04687499995 + y * (-0.2002690873e-3 + y * (0.8449199096e-5 + y * (-0.88228987e-6 + y * 0.105787412e-6)));
    const ans = Math.sqrt(0.636619772 / ax) * (Math.cos(xx) * p1 - z * Math.sin(xx) * p2);
    return x < 0 ? -ans : ans;
  }
  const airyI = v => v === 0 ? 1 : Math.pow(2 * besselJ1(v) / v, 2);
  const AIRY_V1 = 3.831705970207512;                         // first zero of J1
  // the first dark ring: sin(theta) = 1.2197 lam / D, the 1.22 everyone quotes
  const airyFirstZeroAngle = (lam, D) => Math.asin(Math.min(1, (AIRY_V1 / Math.PI) * lam / D));
  // encircled energy of the Airy pattern out to v: 1 - J0(v)^2 - J1(v)^2
  function besselJ0(x) {
    const ax = Math.abs(x);
    if (ax < 8) {
      const y = x * x;
      const p = 57568490574 + y * (-13362590354 + y * (651619640.7 + y * (-11214424.18 + y * (77392.33017 + y * (-184.9052456)))));
      const q = 57568490411 + y * (1029532985 + y * (9494680.718 + y * (59272.64853 + y * (267.8532712 + y))));
      return p / q;
    }
    const z = 8 / ax, y = z * z, xx = ax - 0.785398164;
    const p1 = 1 + y * (-0.1098628627e-2 + y * (0.2734510407e-4 + y * (-0.2073370639e-5 + y * 0.2093887211e-6)));
    const p2 = -0.1562499995e-1 + y * (0.1430488765e-3 + y * (-0.6911147651e-5 + y * (0.7621095161e-6 + y * (-0.934935152e-7))));
    return Math.sqrt(0.636619772 / ax) * (Math.cos(xx) * p1 - z * Math.sin(xx) * p2);
  }
  const airyEncircled = v => 1 - Math.pow(besselJ0(v), 2) - Math.pow(besselJ1(v), 2);

  // ---------------------------------------------------------------- 3. lenses and imaging
  // thin lens with the Gaussian convention 1/s' = 1/f - 1/s for an object at distance s > 0 to the left
  const imageDistance = (f, s) => 1 / (1 / f - 1 / s);
  const magnification = (f, s) => -imageDistance(f, s) / s;
  // ray transfer matrices, acting on [height, angle]
  const M = { free: d => [[1, d], [0, 1]], lens: f => [[1, 0], [-1 / f, 1]] };
  const mul = (A, B) => [[A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
    [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]]];
  const chain = (...ms) => ms.reduce((a, b) => mul(b, a), [[1, 0], [0, 1]]);   // left-to-right along the bench
  const apply = (m, r) => [m[0][0] * r[0] + m[0][1] * r[1], m[1][0] * r[0] + m[1][1] * r[1]];
  const det = m => m[0][0] * m[1][1] - m[0][1] * m[1][0];
  // a 4f telescope of two lenses: angular magnification -f1/f2, beam expansion f2/f1
  const telescopeExpansion = (f1, f2) => f2 / f1;

  // ---------------------------------------------------------------- 4. resolution
  const NA = (n, thetaHalf) => n * Math.sin(thetaHalf);
  const abbe = (lam, na) => lam / (2 * na);                                   // smallest resolvable period
  const rayleigh = (lam, na) => 0.61 * lam / na;                              // first Airy zero in the image
  const sparrow = (lam, na) => 0.47 * lam / na;
  const abbeTwoSided = (lam, naObj, naCond) => lam / (naObj + naCond);        // with oblique illumination
  const axialRes = (lam, na, n) => 2 * lam * n / (na * na);                   // depth of field, common form
  const nyquist = d => d / 2;                                                 // largest pixel that still samples d
  // localisation precision, the reason super-resolution is not a contradiction
  const locPrecision = (sigma, N) => sigma / Math.sqrt(N);

  // ---------------------------------------------------------------- 5. polarization
  // Jones vectors as [ [reRe, reIm], ... ] kept simple: complex pairs {re, im}
  const cx = (re, im = 0) => ({ re, im });
  const cmul = (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
  const cadd = (a, b) => ({ re: a.re + b.re, im: a.im + b.im });
  const cabs2 = a => a.re * a.re + a.im * a.im;
  const jApply = (J, v) => [cadd(cmul(J[0][0], v[0]), cmul(J[0][1], v[1])), cadd(cmul(J[1][0], v[0]), cmul(J[1][1], v[1]))];
  const jIntensity = v => cabs2(v[0]) + cabs2(v[1]);
  const V = { lin: a => [cx(Math.cos(a)), cx(Math.sin(a))], rcp: [cx(1 / Math.SQRT2), cx(0, -1 / Math.SQRT2)], lcp: [cx(1 / Math.SQRT2), cx(0, 1 / Math.SQRT2)] };
  function polariser(a) {                                    // projector onto the axis at angle a
    const c = Math.cos(a), s = Math.sin(a);
    return [[cx(c * c), cx(c * s)], [cx(c * s), cx(s * s)]];
  }
  function waveplate(a, ret) {                               // retardance ret in radians, fast axis at a
    const c = Math.cos(a), s = Math.sin(a), e = { re: Math.cos(ret), im: Math.sin(ret) };
    const R = [[cx(c), cx(s)], [cx(-s), cx(c)]], Ri = [[cx(c), cx(-s)], [cx(s), cx(c)]];
    const D = [[cx(1), cx(0)], [cx(0), e]];
    const m2 = (A, B) => [[cadd(cmul(A[0][0], B[0][0]), cmul(A[0][1], B[1][0])), cadd(cmul(A[0][0], B[0][1]), cmul(A[0][1], B[1][1]))],
      [cadd(cmul(A[1][0], B[0][0]), cmul(A[1][1], B[1][0])), cadd(cmul(A[1][0], B[0][1]), cmul(A[1][1], B[1][1]))]];
    return m2(Ri, m2(D, R));
  }
  const malus = a => Math.cos(a) ** 2;
  const brewster = (n1, n2) => Math.atan2(n2, n1);
  const critical = (n1, n2) => n2 >= n1 ? NaN : Math.asin(n2 / n1);
  // TIRF evanescent decay depth
  const tirfDepth = (lam, n1, n2, theta) => lam / (4 * Math.PI * Math.sqrt(Math.max(0, (n1 * Math.sin(theta)) ** 2 - n2 * n2)));

  // ---------------------------------------------------------------- 6. fluorescence
  // a two-level emitter: excitation rate k_ex, decay rate 1/tau, so the excited fraction saturates
  const excitedFraction = (kex, tau) => kex * tau / (1 + 2 * kex * tau);       // steady state with stimulated terms folded in
  const emissionRate = (kex, tau, qy) => qy * excitedFraction(kex, tau) / tau;
  const saturationIntensity = (tau, sigma, lam, hc = 1.98644586e-16) =>        // hc in J*nm
    hc / (lam * sigma * 2 * tau);                                              // W per nm^2 ... kept as a scale, not an absolute
  const lifetime = (kr, knr) => 1 / (kr + knr);
  const quantumYield = (kr, knr) => kr / (kr + knr);
  const photonsBeforeBleach = (qy, bleachQY) => qy / bleachQY;                 // emitted photons per bleaching event
  // Beer-Lambert, and the molar extinction to cross-section conversion
  const transmission = (eps, c, l) => Math.pow(10, -eps * c * l);
  const crossSection = eps => 3.82e-21 * eps;                                  // cm^2 from M^-1 cm^-1
  // how many photons a localisation needs for a wanted precision
  const photonsFor = (sigma, want) => Math.pow(sigma / want, 2);

  const api = { twoBeam, visibility, fringeSpacing, youngSpacing, coherenceLength, transverseCoherence,
    slitIntensity, slitFirstZero, besselJ0, besselJ1, airyI, airyEncircled, AIRY_V1, airyFirstZeroAngle,
    imageDistance, magnification, M, mul, chain, apply, det, telescopeExpansion,
    NA, abbe, rayleigh, sparrow, abbeTwoSided, axialRes, nyquist, locPrecision,
    cx, cmul, cadd, cabs2, jApply, jIntensity, V, polariser, waveplate, malus, brewster, critical, tirfDepth,
    excitedFraction, emissionRate, saturationIntensity, lifetime, quantumYield, photonsBeforeBleach,
    transmission, crossSection, photonsFor };
  if (typeof module !== "undefined") module.exports = api;
  return api;
})();
