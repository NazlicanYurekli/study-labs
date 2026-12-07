// Optics Lab: "On the table 2" - objective-type TIRF on a breadboard in front of an inverted microscope.
// The laser is expanded, a TIRF lens focuses it into the objective's back focal plane (BFP), and a stage that carries
// M3 and the TIRF lens together moves that focus sideways: the farther from the axis, the steeper the beam at the sample.
// Live views: the BFP, the light wave at the glass-sample interface (exact Fresnel fields, animated), the intensity above
// the glass, the spot on the ceiling and the camera image of a T cell on the glass.
(() => {
  const h = OL.h, { sel, goals, fmt } = OL.ui;
  const add = def => { const i = OL.pages.findIndex(p => p.id === "free"); OL.pages.splice(i < 0 ? OL.pages.length : i, 0, def); };
  const D2R = Math.PI / 180, C = PH.C;
  const cadd = (a, b) => C(a.re + b.re, a.im + b.im), cmul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
  const cdiv = (a, b) => { const d = b.re * b.re + b.im * b.im; return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
  const cexp = a => { const e = Math.exp(a.re); return C(e * Math.cos(a.im), e * Math.sin(a.im)); };
  const cabs2 = a => a.re * a.re + a.im * a.im;
  const qProp = (q, d) => C(q.re + d, q.im);
  const qLens = (q, f) => { const iq = cdiv(C(1, 0), q); return cdiv(C(1, 0), C(iq.re - 1 / f, iq.im)); };
  const N1 = 1.518;                                     // cover glass (#1.5) and immersion oil

  // ---------------------------------------------------------------- the light wave at the interface (s-polarized, exact)
  // a plane wave in the glass (n1) meets the sample (n2) with n1 sin θ = naEff; wave vectors in units of k0 = 2π/λ
  function fresnel(n1, n2, naEff) {
    const kx = naEff, kz1 = Math.sqrt(Math.max(0, n1 * n1 - kx * kx)), q = n2 * n2 - kx * kx;
    const kz2 = q >= 0 ? C(Math.sqrt(q), 0) : C(0, Math.sqrt(-q));       // imaginary: the evanescent wave decays into the sample
    const den = cadd(C(kz1, 0), kz2);
    return { kx, kz1, kz2, r: cdiv(C(kz1 - kz2.re, -kz2.im), den), t: cdiv(C(2 * kz1, 0), den), tir: q < 0 };
  }
  // the complex field at (x, z), both in vacuum wavelengths; the incoming wave has amplitude 1; z > 0 is the sample
  function fieldAt(F, x, z) {
    const k = 2 * Math.PI;
    if (z < 0) return cadd(cexp(C(0, k * (F.kx * x + F.kz1 * z))), cmul(F.r, cexp(C(0, k * (F.kx * x - F.kz1 * z)))));
    return cmul(F.t, cexp(C(-k * F.kz2.im * z, k * (F.kx * x + F.kz2.re * z))));
  }
  // share of a Gaussian spot (1/e² radius w) inside a circle of radius a, centred off by "off" (numerical)
  const erfc = x => {                                   // Abramowitz & Stegun 7.1.26 (error below 1.5e-7)
    const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-x * x);
    return x >= 0 ? y : 2 - y;
  };
  function circlePass(a, w, off) {
    if (a > off + 4 * w) return 1;
    if (off > a + 4 * w) return 0;
    if (w < a / 20) return 0.5 * erfc(Math.SQRT2 * (off - a) / w);     // a small spot meets the edge as if it were straight
    const nr = 200, nt = 64; let s = 0;
    for (let i = 0; i < nr; i++) for (let j = 0; j < nt; j++) {
      const r = a * Math.sqrt((i + 0.5) / nr), th = 2 * Math.PI * (j + 0.5) / nt, x = r * Math.cos(th) - off, y = r * Math.sin(th);
      s += Math.exp(-2 * (x * x + y * y) / (w * w));
    }
    return Math.min(1, s * (Math.PI * a * a / (nr * nt)) * 2 / (Math.PI * w * w));
  }
  // fast Gaussian blur of an n×n image (three box blurs for wide kernels, an exact kernel for narrow ones)
  function blur(img, n, sigma) {
    if (sigma < 0.3) return img;
    const out = new Float64Array(n * n), tmp = new Float64Array(n * n);
    if (sigma < 3) {
      const R = Math.ceil(3.5 * sigma), k = []; let ks = 0;
      for (let i = -R; i <= R; i++) { const v = Math.exp(-i * i / (2 * sigma * sigma)); k.push(v); ks += v; }
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let i = -R; i <= R; i++) { const xx = x + i; if (xx >= 0 && xx < n) s += img[y * n + xx] * k[i + R]; } tmp[y * n + x] = s / ks; }
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let i = -R; i <= R; i++) { const yy = y + i; if (yy >= 0 && yy < n) s += tmp[yy * n + x] * k[i + R]; } out[y * n + x] = s / ks; }
      return out;
    }
    const r = Math.max(1, Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2));   // three boxes of width 2r+1 ≈ a Gaussian of this sigma
    let a = Float64Array.from(img), b = new Float64Array(n * n);
    for (let pass = 0; pass < 3; pass++) {
      for (let y = 0; y < n; y++) { let s = 0; for (let x = -r; x <= r; x++) s += x >= 0 && x < n ? a[y * n + x] : 0;
        for (let x = 0; x < n; x++) { b[y * n + x] = s / (2 * r + 1); const xa = x + r + 1, xr = x - r; if (xa < n) s += a[y * n + xa]; if (xr >= 0) s -= a[y * n + xr]; } }
      for (let x = 0; x < n; x++) { let s = 0; for (let y = -r; y <= r; y++) s += y >= 0 && y < n ? b[y * n + x] : 0;
        for (let y = 0; y < n; y++) { a[y * n + x] = s / (2 * r + 1); const ya = y + r + 1, yr = y - r; if (ya < n) s += b[ya * n + x]; if (yr >= 0) s -= b[yr * n + x]; } }
    }
    return a;
  }

  // ---------------------------------------------------------------- parts and choices
  const OBJ = [
    { name: "100× / 1.49 oil, tube lens 200 mm (Nikon)", M: 100, NA: 1.49, fTL: 200 },
    { name: "60× / 1.49 oil, tube lens 180 mm (Olympus)", M: 60, NA: 1.49, fTL: 180 },
    { name: "100× / 1.46 oil, tube lens 164.5 mm (Zeiss)", M: 100, NA: 1.46, fTL: 164.5 },
    { name: "60× / 1.20 water, tube lens 180 mm (Olympus)", M: 60, NA: 1.20, fTL: 180 }];
  const DYE = { 488: { name: "a green dye (emits about 520 nm)", em: 520 }, 561: { name: "a red dye (emits about 600 nm)", em: 600 }, 640: { name: "a far-red dye (emits about 670 nm)", em: 670 } };
  const CUBES = { 488: { name: "488 cube: dichroic edge 500 nm, emission 525/50", edge: 500, band: [500, 550] },
    561: { name: "561 cube: dichroic edge 570 nm, emission 600/50", edge: 570, band: [575, 625] },
    640: { name: "640 cube: dichroic edge 655 nm, emission 690/50", edge: 655, band: [665, 715] },
    quad: { name: "quad-band cube: 405/488/561/640", quad: true } };
  const CAMS = { scmos: { name: "sCMOS, 6.5 µm pixels", p: 6.5, read: 1.6, em: false }, emccd: { name: "EMCCD, 16 µm pixels", p: 16, read: 0.3, em: true } };
  const G = { laserX: 110, row: 120, L1x: 150, M3x: 560, cubeY: 380, up: 60, tubeX: 680, camX: 780, ceil: 2000 };
  const COL = { laser: "#e0457b", L1: "#1f8fd6", L2: "#0f9d8a", "TIRF stage": "#e07a12", "TIRF lens": "#9b6bdf", objective: "#2e9d5b",
    sample: "#6f6fe0", "filter cube": "#b64ad6", "tube lens": "#7a9e1f", camera: "#b38f00" };

  add({ id: "t2", title: "On the table 2: TIRF", sub: "laser into the back focal plane, the angle, the evanescent wave",
    blurb: "Objective-type TIRF as a real setup: expand the laser, focus it into the objective's back focal plane, move the focus outward until the light is totally reflected, and set the depth of the evanescent wave. Watch the light wave at the glass and the camera image of a T cell.",
    build: (main, side) => {
      let vz = new Set();                                   // drawn elements that a hovered formula symbol belongs to
      const S = { lam: 488, w0: 0.5, f1: 30, f2: 150, L2x: 150 + 30 + 150 + 2.5, fT: 250, yL: 194, s: 0.6, obj: 0, n2: 1.33, cube: "488", cam: "scmos" };
      const st = { step: 0, done: [false, false, false, false, false] };
      let selName = "L2", lit = new Set(), playing = true, phase = 0, raf = 0, demoOn = false;
      const cv = h("canvas", { width: "1000", height: "500", class: "bench" });
      const waveCv = h("canvas", { width: "440", height: "260", class: "wave" }), izCv = h("canvas", { width: "270", height: "260" });
      const bfpCv = h("canvas", { width: "320", height: "320" }), ceilCv = h("canvas", { width: "270", height: "150" }), camCv = h("canvas", { width: "300", height: "300" });
      const knobs = h("div", { class: "posbox" }), stepBox = h("div", { class: "card-step" });
      const waveNote = h("div", { class: "note", style: "max-width:440px" }), camNote = h("div", { class: "note", style: "max-width:300px" }), ceilNote = h("div", { class: "note", style: "max-width:270px" }), bfpNote = h("div", { class: "note", style: "max-width:220px" });
      let waveMode = "field";
      const playBtn = h("button", { class: "btn", onclick: () => { playing = !playing; playBtn.textContent = playing ? "❚❚ pause" : "▶ play"; } }, "❚❚ pause");
      const modeBtn = h("button", { class: "btn", onclick: () => { waveMode = waveMode === "field" ? "intensity" : "field"; modeBtn.textContent = waveMode === "field" ? "show the intensity |E|²" : "show the field E"; } }, "show the intensity |E|²");

      // ------------------------------------------------------------ the beam through the setup (Gaussian q, thin lenses)
      function walk(q, pos, to, lenses, lam, out) {
        const ls = lenses.filter(l => l.at > pos - 1e-9 && l.at <= to).sort((a, b) => a.at - b.at);
        for (const L of [...ls, { at: to, f: 0 }]) {
          while (pos < L.at - 1e-9) { const ds = Math.min(2, L.at - pos); q = qProp(q, ds); pos += ds; out.push([pos, PH.wOf(q, lam)]); }
          if (L.f) q = qLens(q, L.f);
        }
        return q;
      }
      function beam() {
        const lam = S.lam * 1e-6, O = OBJ[S.obj], fo = O.fTL / O.M, s1 = [], s2 = [];
        let q = C(0, Math.PI * S.w0 * S.w0 / lam);
        q = walk(q, G.laserX, G.M3x + S.s, [{ at: G.L1x, f: S.f1 }, { at: S.L2x, f: S.f2 }], lam, s1);
        q = walk(q, G.row, S.yL, [], lam, s2);
        const W = PH.wOf(q, lam);
        q = qLens(q, S.fT);
        q = walk(q, S.yL, G.cubeY, [], lam, s2);
        const qBFP = qProp(q, G.up);
        const wBFP = PH.wOf(qBFP, lam), delta = qBFP.re, waist = Math.sqrt(qBFP.im * lam / Math.PI), zRb = qBFP.im;
        const qo = qLens(qProp(qBFP, fo), fo), qS = qProp(qo, fo);           // the objective as a thin lens f_obj after the BFP
        const ws = PH.wOf(qS, lam), outWaist = -qo.re - fo, wc = PH.wOf(qProp(qS, G.ceil), lam);
        return { lam, fo, O, W, wBFP, waist, zRb, delta, ws, outWaist, wc, s1, s2, collim: S.L2x - G.L1x - S.f1 - S.f2, lensToBFP: G.cubeY + G.up - S.yL };
      }
      // everything that follows from the stage position: angle, regime, depth, Fresnel field
      function optics() {
        const B = beam(), O = B.O, naEff = S.s / B.fo, n2 = S.n2;
        const cube = CUBES[S.cube], dye = DYE[S.lam];
        const reflects = cube.quad || S.lam < cube.edge, passes = cube.quad || (dye.em > cube.edge && dye.em >= cube.band[0] && dye.em <= cube.band[1]);
        const pupil = circlePass(B.fo * O.NA, Math.max(B.wBFP, 1e-4), Math.abs(S.s));
        const F = fresnel(N1, n2, Math.min(naEff, N1 - 1e-9));
        const thg = Math.asin(Math.min(1, naEff / N1)), tir = naEff > n2 && naEff < N1;
        const d = tir ? S.lam / (4 * Math.PI * Math.sqrt(naEff * naEff - n2 * n2)) : Infinity;
        const th2 = !tir && naEff < n2 ? Math.asin(naEff / n2) : NaN;
        return { B, O, naEff, n2, thg, th2, tir, d, F, I0: cabs2(F.t), pupil, reflects, passes, dye, cube, light: (reflects ? 1 : 0) * pupil };
      }

      // ------------------------------------------------------------ the T cell (emitters in µm; z above the glass)
      const FOV = 12, rnd = PH.seeded(11), em = { clusters: [], rest: [] };
      for (let i = 0; i < 55; i++) { const r = 3.7 * Math.sqrt(rnd()), a = rnd() * 2 * Math.PI; em.clusters.push({ x: r * Math.cos(a), y: r * Math.sin(a), z: 0.015, b: 3600 }); }
      for (let i = 0; i < 2600; i++) { const r = 4.0 * Math.sqrt(rnd()), a = rnd() * 2 * Math.PI; em.rest.push({ x: r * Math.cos(a), y: r * Math.sin(a), z: 0.02 + 0.01 * rnd(), b: 150 }); }   // the contact membrane
      for (let i = 0; i < 4200; i++) {                                    // the cell's upper membrane: a cap of a sphere (radius 4.5 µm, centre 0.5 µm up)
        let x, y, z; do { const u = 2 * rnd() - 1, a = rnd() * 2 * Math.PI, s = Math.sqrt(1 - u * u); x = 4.5 * s * Math.cos(a); y = 4.5 * s * Math.sin(a); z = 0.5 + 4.5 * u; } while (z < 0.1);
        em.rest.push({ x, y, z, b: 150 });
      }
      for (let i = 0; i < 40; i++) { let x, y, z; do { x = (rnd() * 2 - 1) * 4; y = (rnd() * 2 - 1) * 4; z = 0.3 + rnd() * 4.2; } while (x * x + y * y + (z - 0.5) ** 2 > 3.9 ** 2); em.rest.push({ x, y, z, b: 3000 }); }  // vesicles
      const ZB = [0, 0.01, 0.02, 0.03, 0.05, 0.075, 0.1, 0.15, 0.2, 0.3, 0.5, 0.75, 1, 1.5, 2, 3, 4, 5, 6.5];
      let layers = null, layerKey = "";
      function psfSigma(lamEm, NA) {                       // the Gaussian with the same half width as the Airy pattern (nm)
        let lo = 0, hi = lamEm / NA; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (PH.airy(m, lamEm, NA) > 0.5) lo = m; else hi = m; }
        return 2 * lo / 2.3548;
      }
      function buildLayers(o) {
        const ps = CAMS[S.cam].p / o.O.M, n = Math.round(FOV / ps), lamEm = o.dye.em, NA = o.O.NA;
        const key = [ps, lamEm, NA, S.n2].join("|"); if (key === layerKey) return; layerKey = key;
        const s0 = psfSigma(lamEm, NA) / 1000, zR = 4 * Math.PI * s0 * s0 * S.n2 / (lamEm / 1000);   // simple defocus model: σ(z) = σ₀√(1 + (z/z_R)²)
        const put = (list, img) => { for (const e of list) { const j = Math.floor((e.x + FOV / 2) / ps), i = Math.floor((e.y + FOV / 2) / ps); if (i >= 0 && i < n && j >= 0 && j < n) img[i * n + j] += e.b; } };
        const mk = (list, z) => { const img = new Float64Array(n * n); put(list, img); return { z, img: blur(img, n, s0 * Math.sqrt(1 + (z / zR) ** 2) / ps) }; };
        const L = [mk(em.clusters, 0.015)];
        for (let k = 0; k < ZB.length - 1; k++) { const sub = em.rest.filter(e => e.z >= ZB[k] && e.z < ZB[k + 1]); if (!sub.length) continue; L.push(mk(sub, sub.reduce((a, e) => a + e.z, 0) / sub.length)); }
        const centres = em.clusters.map(e => Math.floor((e.y + FOV / 2) / ps) * n + Math.floor((e.x + FOV / 2) / ps));
        layers = { n, ps, s0, zR, L, centres };
      }
      // excitation (relative to the incoming intensity) at (x, y, z) in µm
      function excitation(o, ws) {
        const c = Math.cos(o.thg);
        if (o.tir) { const dd = o.d / 1000; return (x, y, z) => o.light * o.I0 * Math.exp(-z / dd) * Math.exp(-2 * ((x * c) ** 2 + y * y) / (ws * ws)); }
        const t2 = isFinite(o.th2) ? o.th2 : 0, T = o.naEff < o.n2 ? o.I0 : 0, c2 = Math.cos(t2), s2 = Math.sin(t2);
        return (x, y, z) => o.light * T * Math.exp(-2 * y * y / (ws * ws)) * Math.exp(-2 * (x * c2 - z * s2) ** 2 / (ws * ws));
      }
      function mediumDepth(o, ws) {                          // µm of lit medium above the centre (for the background of free dye)
        if (o.tir) return o.light * o.I0 * o.d / 1000;
        if (o.naEff >= o.n2) return 0;
        const s2 = Math.sin(o.th2 || 0); return o.light * o.I0 * Math.min(100, s2 > 1e-6 ? ws * 0.6267 / s2 : 100);
      }
      let camInfo = {};
      function renderCamera(o) {
        buildLayers(o);
        const { n, ps, L, centres } = layers, ws = o.B.ws * 1000, ex = excitation(o, ws), med = 0.6 * mediumDepth(o, ws);
        const sig = new Float64Array(n * n), clus = new Float64Array(n * n), gain = o.passes ? 1 : 0;
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          const x = (j + 0.5) * ps - FOV / 2, y = (i + 0.5) * ps - FOV / 2, p = i * n + j; let s = 0;
          for (let k = 0; k < L.length; k++) { const v = ex(x, y, L[k].z) * L[k].img[p]; s += v; if (k === 0) clus[p] = v * gain; }
          sig[p] = (s + med) * gain;
        }
        let S0 = 0, B0 = 0; for (const p of centres) { S0 += clus[p]; B0 += sig[p] - clus[p]; }
        camInfo = { sbr: B0 > 0 ? S0 / B0 : Infinity, peak: S0 / centres.length, n, ps };
        const cam = CAMS[S.cam], r = PH.seeded(5), img = new Float64Array(n * n);
        for (let p = 0; p < n * n; p++) { let ph = PH.poisson(sig[p], r); if (cam.em) ph += Math.sqrt(ph) * PH.gauss(r); img[p] = 100 + ph + cam.read * PH.gauss(r); }   // EMCCD: the gain doubles the photon variance
        const sorted = Float64Array.from(img).sort(), lo = sorted[Math.floor(0.005 * n * n)], hi = Math.max(lo + 5, sorted[Math.floor(0.998 * n * n)]);
        OL.ui.imgToCanvas(camCv, img.map(v => (v - lo) / (hi - lo)), n, v => PH.magma(v));
        const c = camCv.getContext("2d"); c.fillStyle = "#fff"; c.fillRect(12, 284, 2 / FOV * 300, 4); c.font = "11px -apple-system, sans-serif"; c.fillText("2 µm", 12, 279);
        let best = centres[0]; for (const p of centres) if (clus[p] > clus[best]) best = p;
        camInfo.best = best; camBase = c.getImageData(0, 0, camCv.width, camCv.height);
        drawCamOverlay(o, true);
      }

      let camBase = null;
      function drawCamOverlay(o, fresh) {
        if (!camBase || !layers) return;
        const c = camCv.getContext("2d"), sc = camCv.width / layers.n, HOT = "#fb923c";
        if (!fresh) c.putImageData(camBase, 0, 0);
        if (vz.has("r") && camInfo.best !== undefined) {
          const n = layers.n, i = Math.floor(camInfo.best / n), j = camInfo.best % n, rpx = 0.61 * o.dye.em / o.O.NA / (layers.ps * 1000) * sc;
          c.save(); c.strokeStyle = HOT; c.lineWidth = 2.5; c.shadowColor = HOT; c.shadowBlur = 8; c.beginPath(); c.arc((j + 0.5) * sc, (i + 0.5) * sc, rpx, 0, 2 * Math.PI); c.stroke(); c.restore();
          c.fillStyle = HOT; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(`r = ${fmt(0.61 * o.dye.em / o.O.NA, 0)} nm`, (j + 0.5) * sc + rpx + 4, (i + 0.5) * sc + 4);
        }
        if (vz.has("ps")) {                                  // a corner of the image, enlarged so that single pixels show
          const k = 6, z = 13, x0 = camCv.width - k * z - 8, y0 = 8, src = c.getImageData(Math.floor(camCv.width / 2), Math.floor(camCv.width / 2), Math.ceil(k * sc), Math.ceil(k * sc));
          c.save(); c.fillStyle = "#000"; c.fillRect(x0 - 2, y0 - 2, k * z + 4, k * z + 4);
          for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) { const px = 4 * (Math.floor((a + 0.5) * sc) * src.width + Math.floor((b + 0.5) * sc)); c.fillStyle = `rgb(${src.data[px]},${src.data[px + 1]},${src.data[px + 2]})`; c.fillRect(x0 + b * z, y0 + a * z, z - 1, z - 1); }
          c.strokeStyle = HOT; c.lineWidth = 2; c.strokeRect(x0 - 2, y0 - 2, k * z + 4, k * z + 4); c.fillStyle = HOT; c.font = "bold 11px -apple-system, sans-serif"; c.textAlign = "right"; c.fillText(`1 pixel = ${fmt(layers.ps * 1000, 0)} nm`, camCv.width - 8, y0 + k * z + 16); c.restore();
        }
      }
      // ------------------------------------------------------------ drawing the table
      function drawTable(o) {
        const ctx = cv.getContext("2d"), W = cv.width, Hc = cv.height, sx = W / 900, X = x => x * sx, Y = y => Hc - y * sx, B = o.B;
        ctx.clearRect(0, 0, W, Hc); ctx.fillStyle = "#2f3640"; ctx.fillRect(0, 0, W, Hc);
        ctx.fillStyle = "#4a5361"; for (let x = 12.5; x < 900; x += 25) for (let y = 12.5; y < 290; y += 25) { ctx.beginPath(); ctx.arc(X(x), Y(y), 1.6, 0, 2 * Math.PI); ctx.fill(); }
        ctx.fillStyle = "#3b4452"; ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1.5; ctx.fillRect(X(430), Y(445), 330 * sx, 145 * sx); ctx.strokeRect(X(430), Y(445), 330 * sx, 145 * sx);
        ctx.fillStyle = "#cbd5e1"; ctx.font = "14px -apple-system, sans-serif"; ctx.textAlign = "left"; ctx.fillText("inverted microscope (top view)", X(440), Y(308));
        const col = S.lam < 500 ? "#38bdf8" : S.lam < 600 ? "#facc15" : "#f87171";
        // the laser beam: its 1/e² radius drawn to scale
        const band = (pts, along) => {
          ctx.fillStyle = col + "70"; ctx.beginPath();
          pts.forEach(([p, w], i) => { const v = Math.max(0.7, w * sx); const [a, b] = along(p, v); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); });
          for (let i = pts.length - 1; i >= 0; i--) { const [p, w] = pts[i], v = Math.max(0.7, w * sx); const [a, b] = along(p, -v); ctx.lineTo(a, b); }
          ctx.closePath(); ctx.fill();
        };
        ctx.shadowColor = col; ctx.shadowBlur = 8;
        band(B.s1, (p, v) => [X(p), Y(G.row) - v]);
        band(B.s2, (p, v) => [X(G.M3x + S.s) + v, Y(p)]);
        ctx.shadowBlur = 0;
        if (o.reflects) { ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(560 + S.s), Y(G.cubeY), 5, 0, 2 * Math.PI); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X(560 + S.s), Y(G.cubeY), 1.8, 0, 2 * Math.PI); ctx.fill(); }
        // emission: down through the dichroic, out of the side port to the camera
        if (o.passes && o.light > 0.01) { ctx.strokeStyle = "#4ade80"; ctx.setLineDash([6, 5]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(575), Y(G.cubeY)); ctx.lineTo(X(G.camX), Y(G.cubeY)); ctx.stroke(); ctx.setLineDash([]); }
        const label = (name, x, y, dy) => {
          const s = name === selName; ctx.font = (s ? "bold " : "") + "14px -apple-system, sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = s ? "#fbbf24" : "#e5e7eb"; ctx.fillText(name, X(x), Y(y) + dy);
          if (COL[name]) { const w = ctx.measureText(name).width; ctx.fillStyle = COL[name]; ctx.beginPath(); ctx.arc(X(x) - w / 2 - 9, Y(y) + dy - 5, 5, 0, 2 * Math.PI); ctx.fill(); }
        };
        const lens = (x, y, half, vertical, name) => { ctx.fillStyle = "rgba(147,197,253,0.55)"; ctx.strokeStyle = name === selName ? "#fbbf24" : "#cbd5e1"; ctx.lineWidth = 2; ctx.beginPath();
          if (vertical) ctx.ellipse(X(x), Y(y), 4, half * sx, 0, 0, 2 * Math.PI); else ctx.ellipse(X(x), Y(y), half * sx, 4, 0, 0, 2 * Math.PI); ctx.fill(); ctx.stroke(); };
        ctx.fillStyle = "#111827"; ctx.strokeStyle = "#9ca3af"; ctx.lineWidth = 1; ctx.fillRect(X(20), Y(G.row + 15), 90 * sx, 30 * sx); ctx.strokeRect(X(20), Y(G.row + 15), 90 * sx, 30 * sx);
        label("laser", 65, G.row, 5);
        lens(G.L1x, G.row, 12.7, true, "L1"); label("L1", G.L1x, G.row, -24);
        lens(S.L2x, G.row, 12.7, true, "L2"); label("L2", S.L2x, G.row, -24);
        // the TIRF stage carries M3 and the TIRF lens
        const xs = G.M3x + S.s;
        ctx.fillStyle = "rgba(224,122,18,0.18)"; ctx.strokeStyle = selName === "TIRF stage" ? "#fbbf24" : "rgba(224,122,18,0.7)"; ctx.lineWidth = 1.5;
        ctx.fillRect(X(xs - 22), Y(S.yL + 16), 44 * sx, (S.yL - G.row + 34) * sx); ctx.strokeRect(X(xs - 22), Y(S.yL + 16), 44 * sx, (S.yL - G.row + 34) * sx);
        ctx.strokeStyle = selName === "TIRF stage" ? "#fbbf24" : "#cbd5e1"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X(xs - 9), Y(G.row - 9)); ctx.lineTo(X(xs + 9), Y(G.row + 9)); ctx.stroke();
        label("TIRF stage", xs + 70, G.row - 2, 5); ctx.fillStyle = "#cbd5e1"; ctx.font = "12px -apple-system, sans-serif"; ctx.fillText("M3", X(xs + 20), Y(G.row) + 20);
        lens(xs, S.yL, 12.7, false, "TIRF lens"); label("TIRF lens", xs + 62, S.yL, 5);
        // inside the microscope
        ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 1.5; ctx.strokeRect(X(545), Y(395), 30 * sx, 30 * sx); ctx.beginPath(); ctx.moveTo(X(545), Y(365)); ctx.lineTo(X(575), Y(395)); ctx.stroke();
        ctx.strokeStyle = "#86efac"; ctx.beginPath(); ctx.arc(X(560), Y(G.cubeY), 13 * sx, 0, 2 * Math.PI); ctx.stroke();
        label("filter cube", 560, G.cubeY, 36); label("objective", 560, G.cubeY, -24);
        ctx.fillStyle = "#cbd5e1"; ctx.font = "12px -apple-system, sans-serif"; ctx.fillText("(points up; the sample sits above it)", X(560), Y(G.cubeY) - 42);
        lens(G.tubeX, G.cubeY, 12.7, true, "tube lens"); label("tube lens", G.tubeX, G.cubeY, -24);
        ctx.fillStyle = "#111827"; ctx.strokeStyle = "#9ca3af"; ctx.fillRect(X(G.camX), Y(G.cubeY + 18), 32 * sx, 36 * sx); ctx.strokeRect(X(G.camX), Y(G.cubeY + 18), 32 * sx, 36 * sx); label("camera", G.camX + 16, G.cubeY, -28);
        // rings around the parts a formula symbol comes from
        const pos = { laser: [65, G.row, 50], L1: [G.L1x, G.row, 24], L2: [S.L2x, G.row, 24], "TIRF stage": [xs, (G.row + S.yL) / 2, 36], "TIRF lens": [xs, S.yL, 26],
          objective: [560, G.cubeY, 22], sample: [560, G.cubeY, 32], "filter cube": [560, G.cubeY, 40], "tube lens": [G.tubeX, G.cubeY, 24], camera: [G.camX + 16, G.cubeY, 30] };
        for (const name of lit) { const p = pos[name]; if (!p) continue; ctx.save(); ctx.strokeStyle = COL[name]; ctx.lineWidth = 3; ctx.shadowColor = COL[name]; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), p[2], 0, 2 * Math.PI); ctx.stroke(); ctx.restore(); }
        if (!o.reflects) { ctx.fillStyle = "#fca5a5"; ctx.font = "bold 16px -apple-system, sans-serif"; ctx.textAlign = "left"; ctx.fillText(`✗ the ${S.lam} nm laser passes through this dichroic: no light reaches the sample`, 14, 24); }
        else if (!o.passes) { ctx.fillStyle = "#fca5a5"; ctx.font = "bold 16px -apple-system, sans-serif"; ctx.textAlign = "left"; ctx.fillText(`✗ this cube's emission filter blocks your dye's light (${o.dye.em} nm)`, 14, 24); }
        ctx.fillStyle = "#9ca3af"; ctx.font = "13px -apple-system, sans-serif"; ctx.textAlign = "right"; ctx.fillText("breadboard 900 × 300 mm and the microscope, top view; the beam radius is drawn to scale", W - 10, Hc - 8);
        // what each part does, in small grey letters under its name
        const role = (t, x, y) => { ctx.fillStyle = "#94a3b8"; ctx.font = "11px -apple-system, sans-serif"; ctx.textAlign = "center"; ctx.fillText(t, X(x), Y(y)); };
        role("makes the light", 65, G.row - 26); role("widen the beam", (G.L1x + S.L2x) / 2, G.row - 30); role("turns the beam", xs + 22, G.row - 30);
        role("focuses into the back focal plane", xs + 120, S.yL - 14); role("reflects the laser up, passes the fluorescence", 560, G.cubeY - 52);
        role("tilts the beam by h", 560, G.cubeY + 52); role("makes the image", G.tubeX, G.cubeY - 44); role("records it", G.camX + 16, G.cubeY - 48);
        // the formula of this step, drawn on the table, with a line from each symbol to its part
        const P = (x, y) => [X(x), Y(y)], lamC = COL.laser, fo = B.fo;
        const at = { laser: P(65, G.row), L1: P(G.L1x, G.row), L2: P(S.L2x, G.row), stage: P(xs, (G.row + S.yL) / 2), lens: P(xs, S.yL), obj: P(560, G.cubeY), cube: P(560, G.cubeY) };
        const Ds = 2 * S.w0 * (S.f2 / S.f1) * (fo / S.fT) * 1000;
        const FORM = [
          { title: "STEP 1 · the lit field at the sample", lines: [
            { tpl: "{Ds} = 2 · {w0} · ({f2} / {f1}) · ({fo} / {fT}) = " + fmt(Ds, 0) + " µm", syms: { Ds: { t: "D", sub: "s" }, w0: { t: "w₀", c: COL.laser, to: at.laser }, f2: { t: "f₂", c: COL.L2, to: at.L2 }, f1: { t: "f₁", c: COL.L1, to: at.L1 }, fo: { t: "f", sub: "obj", c: COL.objective, to: at.obj }, fT: { t: "f", sub: "T", c: COL["TIRF lens"], to: at.lens } } },
            { tpl: "{L} = {f1} + {f2} = " + (S.f1 + S.f2) + " mm   (now " + fmt(S.L2x - G.L1x, 1) + " mm)", syms: { L: { t: "L" }, f1: { t: "f₁", c: COL.L1 }, f2: { t: "f₂", c: COL.L2 } } }], point: [S.L2x, G.row, "move L2"] },
          { title: "STEP 2 · the angle is set by h", lines: [
            { tpl: "{na} = {h} / {fo} = " + fmt(S.s, 3) + " / " + fmt(fo, 2) + " = " + fmt(o.naEff, 3), syms: { na: { t: "n₁ sin θ" }, h: { t: "h", c: COL["TIRF stage"], to: at.stage }, fo: { t: "f", sub: "obj", c: COL.objective, to: at.obj } } }], point: [xs, (G.row + S.yL) / 2, "set h = 0"] },
          { title: "STEP 3 · focus into the back focal plane", lines: [
            { tpl: "{dl} = {dist} − {fT} = " + fmt(B.lensToBFP, 1) + " − " + S.fT + " = " + fmt(B.lensToBFP - S.fT, 1) + " mm", syms: { dl: { t: "δ" }, dist: { t: "(lens → BFP)", c: COL["TIRF lens"], to: at.lens }, fT: { t: "f", sub: "T", c: COL["TIRF lens"] } } },
            { tpl: "{zp} = {fo}² / {dl}  →  ∞ when δ = 0 (a parallel beam)", syms: { zp: { t: "z′" }, fo: { t: "f", sub: "obj", c: COL.objective, to: at.obj }, dl: { t: "δ", c: COL["TIRF lens"] } } }], point: [xs, S.yL, "move the TIRF lens"] },
          { title: "STEP 4 · total internal reflection", lines: [
            { tpl: "{h} > {hc} = {fo} · {n2} = " + fmt(fo * S.n2, 3) + " mm   (h = " + fmt(S.s, 3) + " mm)", syms: { h: { t: "h", c: COL["TIRF stage"], to: at.stage }, hc: { t: "h", sub: "c" }, fo: { t: "f", sub: "obj", c: COL.objective, to: at.obj }, n2: { t: "n₂", c: COL.sample } } },
            { tpl: "{h} < {fo} · {NA} = " + fmt(fo * o.O.NA, 3) + " mm  (inside the pupil)", syms: { h: { t: "h", c: COL["TIRF stage"] }, fo: { t: "f", sub: "obj", c: COL.objective }, NA: { t: "NA", c: COL.objective } } }], point: [xs, (G.row + S.yL) / 2, "move outward"] },
          { title: "STEP 5 · the depth of the evanescent wave", lines: [
            { tpl: "{d} = {lam} / (4π √(({h} / {fo})² − {n2}²)) = " + (o.tir ? fmt(o.d, 0) + " nm" : "– (no TIR yet)"), syms: { d: { t: "d" }, lam: { t: "λ", c: lamC, to: at.laser }, h: { t: "h", c: COL["TIRF stage"], to: at.stage }, fo: { t: "f", sub: "obj", c: COL.objective, to: at.obj }, n2: { t: "n₂", c: COL.sample } } }], point: [xs, (G.row + S.yL) / 2, "fine steps"] }];
        const F = FORM[st.step];
        OL.ov.draw(ctx, 14, 40, F.lines, { title: F.title, size: 16 });
        if (!demoOn) OL.ov.pointer(ctx, X(F.point[0]) - 6, Y(F.point[1]) - 6, F.point[2]);
      }

      // ------------------------------------------------------------ the live wave view
      const NXw = 220, NZw = 130, PXL = 40, Z0row = 50;      // 40 cells per vacuum wavelength; the glass surface 50 cells from the top
      const waveImg = waveCv.getContext("2d").createImageData(NXw, NZw), waveTmp = document.createElement("canvas"); waveTmp.width = NXw; waveTmp.height = NZw;
      let cur = null;
      function drawWave() {
        if (!cur) return;
        const o = cur, F = o.F, k = 2 * Math.PI, ctx = waveCv.getContext("2d"), Wd = waveCv.width, Hd = waveCv.height, sc = Wd / NXw;
        const rgb = S.lam < 500 ? [56, 230, 210] : S.lam < 600 ? [250, 214, 70] : [248, 96, 96];
        const exr = new Float64Array(NXw), exi = new Float64Array(NXw);
        for (let i = 0; i < NXw; i++) { const x = (i - NXw / 2) / PXL; exr[i] = Math.cos(k * F.kx * x - phase); exi[i] = Math.sin(k * F.kx * x - phase); }
        const on = o.light > 0.001 ? 1 : 0;
        for (let j = 0; j < NZw; j++) {
          const z = (Z0row - j) / PXL; let ar, ai;          // the z-part of the field at this row
          if (z < 0) { const a = cexp(C(0, k * F.kz1 * z)), b = cmul(F.r, cexp(C(0, -k * F.kz1 * z))); ar = a.re + b.re; ai = a.im + b.im; }
          else { const t = cmul(F.t, cexp(C(-k * F.kz2.im * z, k * F.kz2.re * z))); ar = t.re; ai = t.im; }
          for (let i = 0; i < NXw; i++) {
            const re = (ar * exr[i] - ai * exi[i]) * on, p = 4 * (j * NXw + i);
            let r, g, b;
            // linear brightness: what you see is proportional to the field
            if (waveMode === "field") { const u = Math.min(1, Math.max(0, re / 2)), d = Math.max(0, -re / 2) * 0.15; r = rgb[0] * u + 20 * d; g = rgb[1] * u + 30 * d; b = rgb[2] * u + 45 * d; }
            else { const I = (ar * ar + ai * ai) * on / 4, c = PH.magma(Math.min(1, Math.sqrt(I))); r = c[0]; g = c[1]; b = c[2]; }
            if (z < 0) { r += 10; g += 14; b += 24; }
            waveImg.data[p] = r; waveImg.data[p + 1] = g; waveImg.data[p + 2] = b; waveImg.data[p + 3] = 255;
          }
        }
        waveTmp.getContext("2d").putImageData(waveImg, 0, 0);
        ctx.imageSmoothingEnabled = true; ctx.clearRect(0, 0, Wd, Hd); ctx.drawImage(waveTmp, 0, 0, Wd, Hd);
        const yI = Z0row * sc;
        ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, yI); ctx.lineTo(Wd, yI); ctx.stroke();
        ctx.font = "12px -apple-system, sans-serif"; ctx.fillStyle = "#e5e7eb"; ctx.textAlign = "left";
        ctx.fillText(`sample (buffer), n₂ = ${S.n2}`, 8, 16); ctx.fillText(`cover glass, n₁ = ${N1}`, Wd - 150, Hd - 8);
        // the direction of the incoming beam and the angle
        const th = o.thg, cx = Wd / 2, L = 70;
        ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(cx, yI); ctx.lineTo(cx, yI + 80); ctx.stroke(); ctx.setLineDash([]);
        ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - L * Math.sin(th), yI + L * Math.cos(th)); ctx.lineTo(cx - 6 * Math.sin(th), yI + 6 * Math.cos(th)); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, yI, 30, Math.PI / 2, Math.PI / 2 + th); ctx.stroke();
        ctx.textAlign = "center"; ctx.fillText(`θ = ${fmt(th / D2R, 1)}°`, cx - 22, yI + 100);
        const HOT = "#fb923c", glow = on => { ctx.shadowColor = on ? HOT : "transparent"; ctx.shadowBlur = on ? 12 : 0; };
        if (vz.has("theta")) { glow(true); ctx.strokeStyle = HOT; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx - L * Math.sin(th), yI + L * Math.cos(th)); ctx.lineTo(cx, yI); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, yI, 30, Math.PI / 2, Math.PI / 2 + th); ctx.stroke(); ctx.fillStyle = HOT; ctx.font = "bold 14px -apple-system, sans-serif"; ctx.fillText(`θ = ${fmt(th / D2R, 1)}°`, cx - 22, yI + 100); glow(false); ctx.font = "12px -apple-system, sans-serif"; }
        if (vz.has("thc")) { const tc = Math.asin(Math.min(1, S.n2 / N1)); glow(true); ctx.strokeStyle = "#f472b6"; ctx.lineWidth = 2.5; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(cx, yI); ctx.lineTo(cx - 95 * Math.sin(tc), yI + 95 * Math.cos(tc)); ctx.stroke(); ctx.setLineDash([]); glow(false); ctx.fillStyle = "#f9a8d4"; ctx.textAlign = "right"; ctx.fillText(`θc = ${fmt(tc / D2R, 1)}°`, cx - 95 * Math.sin(tc) - 4, yI + 95 * Math.cos(tc)); ctx.textAlign = "center"; }
        if (vz.has("n1") || vz.has("n2")) { glow(true); ctx.strokeStyle = HOT; ctx.lineWidth = 2; if (vz.has("n2")) ctx.strokeRect(4, 3, 120, 18); if (vz.has("n1")) ctx.strokeRect(4, Hd - 21, 150, 18); glow(false); }
        if (o.light > 0.001 && o.naEff > 0.05 && o.naEff < N1) {         // Λ: the distance between two crests along the surface, moving with the wave
          const Lam = 1 / o.naEff, x0 = (((phase - Math.atan2(F.t.im, F.t.re)) / (2 * Math.PI * o.naEff)) % Lam + Lam) % Lam - NXw / PXL / 2 + Lam;
          const px = x => (x + NXw / PXL / 2) * PXL * sc, on2 = vz.has("Lambda");
          if (on2 || o.tir) { glow(on2); ctx.strokeStyle = on2 ? HOT : "rgba(255,255,255,0.45)"; ctx.lineWidth = on2 ? 3 : 1; const yb = yI + 10; ctx.beginPath(); ctx.moveTo(px(x0), yb - 5); ctx.lineTo(px(x0), yb + 5); ctx.moveTo(px(x0), yb); ctx.lineTo(px(x0 + Lam), yb); ctx.moveTo(px(x0 + Lam), yb - 5); ctx.lineTo(px(x0 + Lam), yb + 5); ctx.stroke(); glow(false); if (on2) { ctx.fillStyle = HOT; ctx.font = "bold 13px -apple-system, sans-serif"; ctx.fillText(`Λ = ${fmt(S.lam / o.naEff, 0)} nm`, px(x0 + Lam / 2), yb + 18); ctx.font = "12px -apple-system, sans-serif"; } }
        }
        if (vz.has("theta2") && !o.tir && isFinite(o.th2)) { const t2 = o.th2; glow(true); ctx.strokeStyle = HOT; ctx.lineWidth = 3; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(cx, yI); ctx.lineTo(cx, yI - 80); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(cx, yI); ctx.lineTo(cx + 90 * Math.sin(t2), yI - 90 * Math.cos(t2)); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, yI, 34, -Math.PI / 2, -Math.PI / 2 + t2); ctx.stroke(); glow(false); ctx.fillStyle = HOT; ctx.font = "bold 13px -apple-system, sans-serif"; ctx.fillText(`θ₂ = ${fmt(t2 / D2R, 1)}°`, cx + 30, yI - 46); ctx.font = "12px -apple-system, sans-serif"; }
        ctx.textAlign = "right";
        if (o.light < 0.001) ctx.fillText("no light reaches the sample", Wd - 8, 34);
        else if (o.tir) {
          const dpx = o.d / S.lam * PXL * sc;                 // the depth d in canvas pixels
          const onD = vz.has("d");
          if (onD) { ctx.fillStyle = "rgba(251,146,60,0.18)"; ctx.fillRect(0, yI - dpx, Wd, dpx); ctx.shadowColor = "#fb923c"; ctx.shadowBlur = 12; }
          ctx.strokeStyle = onD ? "#fb923c" : "#fde68a"; ctx.lineWidth = onD ? 3.5 : 1.5; ctx.beginPath(); ctx.moveTo(Wd - 30, yI); ctx.lineTo(Wd - 30, yI - dpx); ctx.moveTo(Wd - 36, yI - dpx); ctx.lineTo(Wd - 24, yI - dpx); ctx.stroke(); ctx.shadowBlur = 0;
          ctx.fillStyle = onD ? "#fb923c" : "#fde68a"; if (onD) ctx.font = "bold 14px -apple-system, sans-serif"; ctx.fillText(`d = ${fmt(o.d, 0)} nm`, Wd - 40, yI - dpx - 4); ctx.font = "12px -apple-system, sans-serif";
          ctx.fillStyle = "#e5e7eb"; ctx.fillText("total internal reflection: only the evanescent wave enters", Wd - 8, 34);
        } else if (o.naEff >= o.n2) ctx.fillText("beyond the pupil or the glass: no light", Wd - 8, 34);
        else ctx.fillText(`the wave travels on into the sample at θ₂ = ${fmt(o.th2 / D2R, 1)}°`, Wd - 8, 34);
        ctx.textAlign = "left"; ctx.fillStyle = "#9ca3af"; ctx.fillText(`window ${fmt(NXw / PXL * S.lam / 1000, 2)} µm wide`, 8, Hd - 24);
        // the formulas on the picture: each symbol points to its place in the wave
        const mid = Math.PI / 2 + th / 2, arcPt = [cx + 30 * Math.cos(mid), yI + 30 * Math.sin(mid)], glassPt = [70, yI + 120], samplePt = [70, yI - 70];
        const NE = fmt(o.naEff, 3), lines = [{ tpl: "{n1} sin {th} = " + fmt(N1, 3) + " · sin " + fmt(th / D2R, 1) + "° = " + NE, syms: { n1: { t: "n₁", c: "#93c5fd", to: glassPt, label: "glass" }, th: { t: "θ", c: "#fb923c", to: arcPt } } }];
        if (o.tir) { const dpx = o.d / S.lam * PXL * sc;
          lines.push({ tpl: "{d} = {lam} / (4π √(" + NE + "² − {n2}²)) = " + fmt(o.d, 0) + " nm", syms: { d: { t: "d", c: "#fde68a", to: [Wd - 30, yI - dpx / 2] }, lam: { t: "λ", c: "#f9a8d4" }, n2: { t: "n₂", c: "#a5b4fc", to: samplePt, label: "sample" } } });
          lines.push({ tpl: "{La} = {lam} / " + NE + " = " + fmt(S.lam / o.naEff, 0) + " nm (crest to crest)", syms: { La: { t: "Λ", c: "#e2e8f0", to: [Wd * 0.3, yI + 10] }, lam: { t: "λ", c: "#f9a8d4" } } }); }
        else if (o.naEff < o.n2 && o.naEff > 0.01) { const t2 = o.th2; lines.push({ tpl: "{n2} sin {t2} = " + NE + "  →  θ₂ = " + fmt(t2 / D2R, 1) + "°", syms: { n2: { t: "n₂", c: "#a5b4fc", to: samplePt, label: "sample" }, t2: { t: "θ₂", c: "#fb923c", to: [cx + 60 * Math.sin(t2), yI - 60 * Math.cos(t2)] } } }); }
        OL.ov.draw(ctx, 6, Hd - 6, lines, { anchor: "bl", size: 13 });
      }
      let tick = 0;
      function loop() { if (playing) phase += 0.09; drawWave(); if (cur && ++tick % 4 === 0) drawTable(cur); raf = requestAnimationFrame(loop); }
      raf = requestAnimationFrame(loop);
      OL.cleanup.push(() => cancelAnimationFrame(raf));

      // ------------------------------------------------------------ the static views
      function drawIz(o) {
        const c = izCv.getContext("2d"), W = izCv.width, Hh = izCv.height, l = 40, b = Hh - 34, t = 14, r = W - 12;
        c.clearRect(0, 0, W, Hh); c.fillStyle = "#fff"; c.fillRect(0, 0, W, Hh);
        const zmax = o.tir ? Math.max(300, 4 * o.d) : 1000, Imax = 4.2;
        const X = z => l + (r - l) * z / zmax, Y = I => b - (b - t) * I / Imax;
        c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.beginPath(); c.moveTo(l, t); c.lineTo(l, b); c.lineTo(r, b); c.stroke();
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center";
        for (let k = 0; k <= 4; k++) { const z = zmax * k / 4; c.fillText(fmt(z, 0), X(z), b + 13); }
        c.fillText("height above the glass z (nm)", (l + r) / 2, b + 27);
        c.textAlign = "right"; for (const I of [0, 1, 2, 3, 4]) c.fillText(String(I), l - 4, Y(I) + 4);
        c.save(); c.translate(11, (t + b) / 2); c.rotate(-Math.PI / 2); c.textAlign = "center"; c.fillText("I / I(incoming)", 0, 0); c.restore();
        const on = o.light > 0.001 ? o.light : 0;
        const formula = z => on * (o.tir ? o.I0 * Math.exp(-z / o.d) : (o.naEff < o.n2 ? o.I0 : 0));
        c.strokeStyle = "#2b4a6f"; c.lineWidth = 2; c.beginPath(); for (let k = 0; k <= 100; k++) { const z = zmax * k / 100; k ? c.lineTo(X(z), Y(formula(z))) : c.moveTo(X(z), Y(formula(z))); } c.stroke();
        c.fillStyle = "#e07a12"; for (let k = 0; k <= 12; k++) { const z = zmax * k / 12, I = on * cabs2(fieldAt(o.F, 0, z / S.lam)); c.beginPath(); c.arc(X(z), Y(I), 3.2, 0, 2 * Math.PI); c.fill(); }
        if (o.tir && on) OL.ov.draw(c, r, t + 2, [{ tpl: "{I} = {I0} · e^(−z / {d})", syms: { I: { t: "I(z)" }, I0: { t: "I₀", c: "#c2410c", to: [X(0) + 3, Y(formula(0))] }, d: { t: "d", c: "#2b4a6f", to: [X(o.d), Y(formula(o.d))], label: fmt(o.d, 0) + " nm" } } }], { anchor: "tr", size: 13, dark: false });
        if (vz.has("I0") && on) { c.strokeStyle = "#fb923c"; c.lineWidth = 3; c.beginPath(); c.arc(X(0), Y(formula(0)), 8, 0, 2 * Math.PI); c.stroke(); c.fillStyle = "#c2410c"; c.textAlign = "left"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText(`I₀ = ${fmt(formula(0), 2)}`, X(0) + 12, Y(formula(0)) + 4); c.font = "11px -apple-system, sans-serif"; c.lineWidth = 1; }
        if (o.tir && vz.has("d")) { c.fillStyle = "rgba(251,146,60,0.15)"; c.fillRect(X(0), t, X(o.d) - X(0), b - t); c.strokeStyle = "#fb923c"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(X(o.d), Y(0)); c.lineTo(X(o.d), Y(formula(o.d))); c.stroke(); c.lineWidth = 1; }
        if (o.tir) { c.strokeStyle = "#9ca3af"; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(X(o.d), Y(0)); c.lineTo(X(o.d), Y(formula(o.d))); c.stroke(); c.setLineDash([]); c.fillStyle = "#5d6675"; c.textAlign = "left"; c.fillText(`d: I falls to 1/e`, X(o.d) + 4, Y(formula(o.d)) - 6); }
      }
      function drawBfp(o) {
        const c = bfpCv.getContext("2d"), W = bfpCv.width, cx = W / 2, cy = W / 2 - 30, R = W * 0.3, B = o.B, rp = B.fo * o.O.NA, sc = R / rp;
        c.clearRect(0, 0, W, W); c.fillStyle = "#fbfcfd"; c.fillRect(0, 0, W, W);
        c.fillStyle = "#eef3f9"; c.beginPath(); c.arc(cx, cy, R, 0, 2 * Math.PI); c.fill(); c.strokeStyle = "#2b4a6f"; c.lineWidth = 1.5; c.stroke();
        const rc = B.fo * o.n2 * sc;
        if (rc < R) { c.fillStyle = "rgba(47,127,193,0.20)"; c.beginPath(); c.arc(cx, cy, R, 0, 2 * Math.PI); c.arc(cx, cy, rc, 0, 2 * Math.PI, true); c.fill(); }
        c.setLineDash([4, 3]); c.beginPath(); c.arc(cx, cy, Math.min(rc, 200), 0, 2 * Math.PI); c.stroke(); c.setLineDash([]);
        c.strokeStyle = "#cbd5e1"; c.beginPath(); c.moveTo(cx - R - 6, cy); c.lineTo(cx + R + 6, cy); c.moveTo(cx, cy - R - 6); c.lineTo(cx, cy + R + 6); c.stroke();
        const x = cx + S.s * sc, rr = Math.max(3.5, B.wBFP * sc), lc = S.lam < 500 ? "#00a6d6" : S.lam < 600 ? "#a5c400" : "#e03131", HOT = "#ea580c";
        if (vz.has("pupil")) { c.save(); c.strokeStyle = HOT; c.lineWidth = 4; c.shadowColor = HOT; c.shadowBlur = 10; c.beginPath(); c.arc(cx, cy, R, 0, 2 * Math.PI); c.stroke(); c.restore(); }
        if ((vz.has("thc") || vz.has("n2")) && rc < 200) { c.save(); c.strokeStyle = "#db2777"; c.lineWidth = 3; c.setLineDash([5, 3]); c.beginPath(); c.arc(cx, cy, rc, 0, 2 * Math.PI); c.stroke(); c.restore(); }
        { const on = vz.has("h") || vz.has("theta"); c.save(); c.strokeStyle = on ? HOT : "#94a3b8"; c.fillStyle = c.strokeStyle; c.lineWidth = on ? 3 : 1.2; if (on) { c.shadowColor = HOT; c.shadowBlur = 8; }
          if (Math.abs(S.s) * sc > 6) { const xe = Math.min(W - 4, x) - Math.sign(S.s) * 6; c.beginPath(); c.moveTo(cx, cy + 14); c.lineTo(xe, cy + 14); c.stroke(); c.beginPath(); c.moveTo(xe + Math.sign(S.s) * 6, cy + 14); c.lineTo(xe, cy + 10); c.lineTo(xe, cy + 18); c.fill(); }
          if (on) { c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(`h = ${fmt(S.s, 3)} mm`, (cx + Math.min(W - 4, x)) / 2, cy + 30); } c.restore(); }
        { const a = fb.list.bfp.asked.hset; if (vz.has("htarget") && a && a.shown) { const ht = B.fo * Math.sqrt(o.n2 ** 2 + (S.lam / (4 * Math.PI * 100)) ** 2); c.save(); c.strokeStyle = HOT; c.lineWidth = 2; c.setLineDash([3, 3]); c.beginPath(); c.arc(cx + ht * sc, cy, 7, 0, 2 * Math.PI); c.stroke(); c.restore(); c.fillStyle = HOT; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("d = 100 nm here", cx + ht * sc - 30, cy - 12); } }
        c.fillStyle = lc; c.beginPath(); c.arc(Math.min(W - 4, x), cy, rr, 0, 2 * Math.PI); c.fill();
        if (vz.has("wbfp")) { const zx = 172, zy = 46, zr = Math.min(30, B.wBFP * sc * 25 + 4); c.save(); c.fillStyle = "#fff"; c.strokeStyle = "#ea580c"; c.lineWidth = 2; c.beginPath(); c.arc(zx, zy, 34, 0, 2 * Math.PI); c.fill(); c.stroke(); c.fillStyle = lc; c.globalAlpha = 0.85; c.beginPath(); c.arc(zx, zy, zr, 0, 2 * Math.PI); c.fill(); c.globalAlpha = 1; c.fillStyle = "#9a3412"; c.font = "bold 11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(`w = ${fmt(B.wBFP * 1000, 1)} µm`, zx, zy + 48); c.font = "10px -apple-system, sans-serif"; c.fillText("(25× enlarged)", zx, zy + 60); c.restore(); }
        c.fillStyle = "#2b4a6f"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center";
        c.fillText(`solid circle: the pupil edge, f·NA = ${fmt(rp, 2)} mm`, cx, 12); c.fillText(rc < R ? `dashed circle: f·n₂ = ${fmt(B.fo * o.n2, 2)} mm (critical angle)` : `f·n₂ = ${fmt(B.fo * o.n2, 2)} mm lies outside the pupil`, cx, 26);
        c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("← axis of the objective (h = 0)", cx + 4, cy - 6);
        OL.ov.draw(c, 8, W - 8, [{ tpl: "{na} = {h} / {fo} = " + fmt(o.naEff, 3), syms: { na: { t: "n₁ sin θ" }, h: { t: "h", c: "#ea580c", to: [Math.min(W - 4, x), cy] }, fo: { t: "f", sub: "obj", c: "#2e9d5b" } } },
          { tpl: "TIRF when {hc} < h < {hm}", syms: { hc: { t: "f·n₂", c: "#2563eb", to: [cx - rc * 0.7, cy - rc * 0.7], label: fmt(B.fo * o.n2, 2) + " mm" }, hm: { t: "f·NA", c: "#2b4a6f", to: [cx + R * 0.7, cy - R * 0.7], label: fmt(rp, 2) + " mm" } } }], { anchor: "bl", size: 13, dark: false });
        bfpNote.innerHTML = `The laser focus sits <b>h = ${fmt(S.s, 3)} mm</b> from the axis; in the blue ring (between f·n₂ and f·NA) the light is totally reflected. ${o.pupil < 0.99 ? `<span class="noc">The pupil edge cuts ${fmt(100 * (1 - o.pupil), 0)}% of the beam.</span>` : ""}`;
      }
      function drawCeiling(o) {
        const c = ceilCv.getContext("2d"), W = 270, Hh = 150, mid = W / 2, span = 1500, X = x => mid + x / span * (W / 2 - 10);
        c.clearRect(0, 0, W, Hh); c.fillStyle = "#f1f5f9"; c.fillRect(0, 0, W, 40); c.fillStyle = "#fff"; c.fillRect(0, 40, W, Hh - 40);
        c.fillStyle = "#334155"; c.fillRect(mid - 8, Hh - 22, 16, 18); c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("objective", mid, Hh - 26);
        let txt;
        if (o.light < 0.001) txt = "No light reaches the sample.";
        else if (o.naEff < 1) {
          const ta = Math.asin(o.naEff), xc = G.ceil * Math.tan(ta), wc = o.B.wc / Math.cos(ta);
          const lc = S.lam < 500 ? "#00a6d6" : S.lam < 600 ? "#a5c400" : "#e03131";
          c.strokeStyle = lc + "88"; c.lineWidth = 2; c.beginPath(); c.moveTo(mid, Hh - 22); c.lineTo(X(Math.min(xc, span * 1.05)), 40); c.stroke();
          if (xc < span && vz.has("ceil")) { c.save(); c.strokeStyle = "#ea580c"; c.lineWidth = 3; c.beginPath(); c.ellipse(X(xc), 22, Math.max(2.5, wc / span * (W / 2 - 10)) + 5, 14, 0, 0, 2 * Math.PI); c.stroke(); c.restore(); }
          if (xc < span) { c.fillStyle = lc; c.globalAlpha = 0.85; c.beginPath(); c.ellipse(X(xc), 22, Math.max(2.5, wc / span * (W / 2 - 10)), 9, 0, 0, 2 * Math.PI); c.fill(); c.globalAlpha = 1; }
          txt = xc < span ? `Spot ${fmt(xc / 1000, 2)} m from the point above the objective, radius ${fmt(o.B.wc, 0)} mm.` : "The beam leaves so flat that it hits the wall, not the ceiling.";
        } else txt = o.tir ? "Totally reflected at the cover glass: no light leaves the sample, the ceiling is dark." : "The light enters the buffer but is totally reflected at its top surface (air): the ceiling is dark.";
        c.fillStyle = "#475569"; c.textAlign = "left"; c.fillText("ceiling (seen from the side)", 6, 12);
        if (o.light >= 0.001 && o.naEff < 1) { const ta = Math.asin(o.naEff), xc = G.ceil * Math.tan(ta); if (xc < span) OL.ov.draw(c, W - 4, Hh - 4, [{ tpl: "{x} = 2 m · tan {ta},  sin θ_air = n₁ sin θ", syms: { x: { t: "x", c: "#2563eb", to: [X(xc), 30] }, ta: { t: "θ", sub: "air", c: "#ea580c" } } }], { anchor: "br", size: 12, dark: false }); }
        ceilNote.textContent = txt;
      }

      // ------------------------------------------------------------ steps
      const steps = [
        { title: "Step 1: expand and collimate the laser", guide: { what: "The laser beam is only about 1 mm wide. Two lenses, L1 and L2, widen it: a beam expander, f₂/f₁ times wider.", why: "Later the TIRF lens and the objective shrink the beam again by f<sub>obj</sub>/f<sub>T</sub>, so the width here decides how much of your sample is lit: with a 1 mm beam only 1 mm × 2/250 = 8 µm, less than one T cell.", doit: "In the parts menu choose L2 = 200 mm, then click <b>L2</b> on the table and move it until L1 and L2 stand f₁ + f₂ = 230 mm apart (the formula on the table shows “now … mm”).", see: "The formula D<sub>s</sub> on the table reaches 53 µm; between L2 and M3 the drawn beam keeps the same width (it is parallel)." },
          text: ["The expander sets how wide the illuminated field at the sample is, because the TIRF lens and the objective shrink the beam by f_obj/f_T.",
                 "Without an expander a 1 mm laser beam would light a field of only 1 mm × 2/250 = 8 µm, smaller than one T cell.",
                 "Choose L2 so that the field is at least 50 µm wide (predict it first in the card “The illuminated field”), then move L2 along the rail until it stands f₁ + f₂ from L1."],
          ok: o => Math.abs(o.B.collim) <= 0.5 && 2 * S.w0 * (S.f2 / S.f1) * (o.B.fo / S.fT) * 1000 >= 50 },
        { title: "Step 2: centre the beam on the objective's axis", guide: { what: "The TIRF stage moves M3 and the TIRF lens sideways together, so the laser focus slides across the objective's back focal plane by h.", why: "Where the focus sits in that plane sets the angle of the beam at the sample: n₁ sin θ = h/f<sub>obj</sub>. At h = 0 the beam leaves straight up (epi-illumination).", doit: "Click the <b>TIRF stage</b> (the orange plate around M3) and press −0.1 and −0.01 until h = 0.", see: "Picture 2: the laser dot in the centre of the back focal plane. Picture 3: the ceiling spot right above the objective. Picture 1: the wave fronts lie flat." },
          text: ["The distance h of the laser focus from the axis of the back focal plane sets the angle at the sample: n₁ sin θ = h / f_obj.",
                 "Centre it first (h = 0): the beam then leaves the objective straight up, epi-illumination, and makes a spot on the ceiling right above the objective.",
                 "Move the TIRF stage sideways; it carries M3 and the TIRF lens together, so the beam stays centred on the lens while its focus moves in the back focal plane."],
          ok: o => Math.abs(S.s) <= 0.01 },
        { title: "Step 3: focus the TIRF lens into the back focal plane", guide: { what: "The TIRF lens focuses the wide, parallel laser beam to a small spot, f<sub>T</sub> = 250 mm behind it.", why: "That spot must lie exactly in the objective's back focal plane (BFP); only then does the beam leave the objective parallel. A spot δ off makes the beam focus z′ = f<sub>obj</sub>²/δ above the sample, and the field is lit unevenly.", doit: "Click the <b>TIRF lens</b> and move it along the beam until “lens → BFP” equals 250 mm (δ = 0 in the formula on the table).", see: "δ goes to 0 in the formula on the table, and the card “Where the beam focuses after the objective” shows ∞ (a parallel beam)." },
          text: ["The beam leaves the objective parallel only when the laser focus lies in the back focal plane, f_T behind the TIRF lens.",
                 "Move the TIRF lens along the beam until the spot on the ceiling is smallest; the card “Where the beam focuses after the objective” shows how far off you are.",
                 "Example: a focus 1 mm off makes the beam focus f²/δ = (2 mm)²/1 mm = 4 mm above the sample, so it spreads out fast and lights the field unevenly."],
          ok: o => Math.abs(o.B.delta) <= 0.5 && Math.abs(S.s) <= 0.05 },
        { title: "Step 4: go to total internal reflection", guide: { what: "Moving the TIRF stage outward tilts the beam at the sample more and more.", why: "When n₁ sin θ = h/f<sub>obj</sub> becomes larger than the sample's index n₂ = 1.33, light can no longer enter the sample: it is totally reflected, and only an evanescent wave reaches a little way in. This happens at h<sub>c</sub> = f<sub>obj</sub>·n₂ = 2.66 mm; the beam must stay inside the pupil, h < f<sub>obj</sub>·NA = 2.98 mm.", doit: "Click the <b>TIRF stage</b> and press +0.1 until h is between 2.66 and 2.98 mm (try 2.80).", see: "Picture 1: above the glass the waves stop travelling and only a thin glow stays (the bracket d). Picture 3: the ceiling goes dark. Picture 2: the dot sits in the blue ring." },
          text: ["Move the TIRF stage outward: the beam tilts, its ceiling spot runs towards the wall, and once h > f_obj·n₂ the light no longer leaves the glass.",
                 "Watch the wave view: below the critical angle the wave travels on into the sample; above it only the evanescent wave stays, gliding along the glass and fading within about 100 nm.",
                 "Stay inside the pupil, h < f_obj·NA, or the edge of the objective cuts the beam."],
          ok: o => o.tir && o.light >= 0.95 },
        { title: "Step 5: set the depth to 100 nm", guide: { what: "In total internal reflection the evanescent wave fades with height z as I₀·e<sup>−z/d</sup>, and d depends only on h now.", why: "d = λ/(4π√((h/f<sub>obj</sub>)² − n₂²)): the farther out, the thinner the lit layer. About 100 nm lights the T cell's contact with the glass and nothing above it.", doit: "First work out h for d = 100 nm in the card “The stage position for a depth you want” (picture 2), then click the <b>TIRF stage</b> and set h with the 0.002 mm steps.", see: "The bracket d on the wave picture and the formula on the table read 100 nm; the camera (picture 4) shows only the bright microclusters." },
          text: ["Once λ, n₁, n₂ and the objective are fixed, the depth d is set by h alone.",
                 "Work out the stage position for d = 100 nm in the card “The stage position for a depth you want”, set it, and check the depth card.",
                 "Then compare the camera image with epi (h = 0): in TIRF only the microclusters at the contact stay bright, and the haze from the cell body is gone."],
          ok: o => o.tir && o.light >= 0.95 && o.d >= 95 && o.d <= 105 },
      ];
      const g = OL.formulas.chips(steps, st, k => { st.step = k; update(); });

      // ------------------------------------------------------------ the formula cards
      const GROUPS = { wave: ["angle", "crit", "snell", "depth", "I0", "period"], bfp: ["fobj", "clip", "bfp", "hset"], ceil: ["dist", "field", "newton"], cam: ["pixel", "res"] };
      const fb = OL.formulas.boards({ colors: COL,
        onLight: s => { lit = s; drawTable(cur); },
        onPick: n => { if (["L2", "TIRF stage", "TIRF lens"].includes(n)) { selName = n; update(); } },
        onChange: () => update() }, GROUPS);
      OL.vizHover = set => { vz = set; if (cur) { drawIz(cur); drawBfp(cur); drawCamOverlay(cur); drawCeiling(cur); } };
      OL.cleanup.push(() => { OL.vizHover = null; });
      function cardsT2(o) {
        const B = o.B, lam = S.lam, fo = B.fo, O = o.O, n2 = S.n2, h0 = S.s, um = v => fmt(v * 1000, v * 1000 < 10 ? 2 : 1) + " µm";
        const lamT = { sym: "λ", val: `${lam} nm`, part: "laser", how: "the laser line (side panel)" };
        const n1T = { sym: "n₁", val: `${N1}`, part: "objective", viz: "n1", how: "the cover glass (#1.5) and the immersion oil" };
        const n2T = { sym: "n₂", val: `${n2}`, part: "sample", viz: "n2", how: "what sits on the glass (side panel)" };
        const foT = { sym: "f<sub>obj</sub>", val: `${fmt(fo, 3)} mm`, part: "objective", card: "fobj", how: "the objective's focal length" };
        const hT = { sym: "h", val: `${fmt(h0, 3)} mm`, part: "TIRF stage", viz: "h", how: "how far the TIRF stage has moved the laser focus from the axis of the back focal plane" };
        const naT = { sym: "n₁ sin θ", val: fmt(o.naEff, 4), card: "angle", viz: "theta", how: "set by h" };
        const fTT = { sym: "f<sub>T</sub>", val: `${S.fT} mm`, part: "TIRF lens", how: "the TIRF lens (side panel)" };
        const f1T = { sym: "f₁", val: `${S.f1} mm`, part: "L1", how: "L1 (side panel)" }, f2T = { sym: "f₂", val: `${S.f2} mm`, part: "L2", how: "L2 (side panel)" };
        const w0T = { sym: "w₀", val: `${fmt(S.w0, 2)} mm`, part: "laser", how: "the laser's 1/e² beam radius (side panel)" };
        const ax = OL.derivations || {}, b4 = (ax.b4 || [])[0], b1f = (ax.b1 || []).find(d => d[0].startsWith("Why the focus radius")), b1t = (ax.b1 || []).find(d => d[0].startsWith("Why the telescope"));
        const AX = "Axelrod 1981, J Cell Biol 89:141";
        // simulation readings
        const F = o.F, on = o.light > 0.001;
        const z1 = 0.05, Isurf = cabs2(fieldAt(F, 0, 1e-9)), I1 = cabs2(fieldAt(F, 0, z1)), dSim = o.tir ? z1 * lam / Math.log(Isurf / I1) : NaN;
        let perSim = NaN; { let last = null, xs = []; for (let x = 0; x <= 3; x += 0.0005) { const v = fieldAt(F, x, 1e-6).re; if (last !== null && Math.sign(v) !== Math.sign(last)) xs.push(x); last = v; } if (xs.length > 2) perSim = 2 * (xs[xs.length - 1] - xs[0]) / (xs.length - 1) * lam; }
        let thcSim = NaN; for (let t = 0; t < 90; t += 0.005) { const Fx = fresnel(N1, n2, N1 * Math.sin(t * D2R)); if (cabs2(Fx.r) > 1 - 1e-12) { thcSim = t; break; } }
        let th2Sim = NaN; if (!o.tir && o.naEff < n2 && o.naEff > 1e-6) { const e = 1e-4, ph = (x, z) => Math.atan2(fieldAt(F, x, z).im, fieldAt(F, x, z).re); const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); const kxs = wrap(ph(e, 0.3) - ph(0, 0.3)) / e, kzs = wrap(ph(0, 0.3 + e) - ph(0, 0.3)) / e; th2Sim = Math.atan2(kxs, kzs) / D2R; }
        let rZero = NaN; { const lamEm = o.dye.em; let best = 1, arg = 0; for (let r = 0.4; r <= 0.8; r += 0.00005) { const v = PH.airy(r * lamEm / O.NA, lamEm, O.NA); if (v < best) { best = v; arg = r; } } rZero = arg; }
        const thc = Math.asin(Math.min(1, n2 / N1)) / D2R, Ds = 2 * S.w0 * (S.f2 / S.f1) * (fo / S.fT);
        const per = lam / o.naEff, wB = lam * 1e-6 * S.fT * S.f1 / (Math.PI * S.w0 * S.f2), newton = fo * fo / B.delta, gNewton = fo * fo * B.delta / (B.delta ** 2 + B.zRb ** 2);
        const hFor100 = fo * Math.sqrt(n2 * n2 + (lam / (4 * Math.PI * 100)) ** 2), ps = CAMS[S.cam].p / O.M * 1000, res = 0.61 * o.dye.em / O.NA;
        const pct = (a, b) => fmt(100 * Math.abs(a - b) / Math.abs(b), 2) + "% apart";
        const cards = [
          { id: "dist", steps: [0], title: "The lens distance for a parallel beam", lhs: "Ld", rhs: "{f1} + {f2}", terms: { Ld: { sym: "L" }, f1: f1T, f2: f2T },
            result: `${S.f1 + S.f2} mm`, note: `Now L1 and L2 stand ${fmt(S.L2x - G.L1x, 1)} mm apart, Δ = ${fmt(B.collim, 1)} mm ${Math.abs(B.collim) <= 0.5 ? "<span class='okc'>✓</span>" : "(move L2 along the rail)"}.`,
            deriv: b1t },
          { id: "field", steps: [0], title: "The illuminated field at the sample",
            lead: "The TIRF lens and the objective form a second telescope that shrinks the expanded beam by f<sub>obj</sub>/f<sub>T</sub>.",
            lhs: "Ds", rhs: "2 · {w0} · ({f2} / {f1}) · ({fo} / {fT})", terms: { Ds: { sym: "D<sub>s</sub>" }, w0: w0T, f2: f2T, f1: f1T, fo: foT, fT: fTT },
            result: `${fmt(Ds * 1000, 1)} µm`,
            ask: { label: "predict the 1/e² diameter of the illuminated field with your lenses (in µm)", answer: Ds * 1000, unit: "µm", tol: 0.05 },
            sim: { what: "the beam calculation (q through every part) at the sample plane: 2w", val: `${fmt(2 * B.ws * 1000, 1)} µm`, agree: Math.abs(2 * B.ws - Ds) / Ds < 0.05 ? true : null, diff: pct(2 * B.ws, Ds),
              why: Math.abs(2 * B.ws - Ds) / Ds < 0.05 ? "" : "They differ while L2 or the TIRF lens is not yet in place: the formula assumes a parallel beam and a focus exactly in the back focal plane." },
            note: `A T cell is about 10 µm wide; your camera sees ${fmt(FOV, 0)} µm here. A Gaussian field is even only near its centre: within ±${fmt(Ds * 1000 / 4, 0)} µm the intensity stays above 61%.`,
            deriv: ["Why the field is 2w₀·(f₂/f₁)·(f<sub>obj</sub>/f<sub>T</sub>)", [
              "The expander makes the laser f₂/f₁ times wider: W = w₀·f₂/f₁ at the TIRF lens.",
              "The TIRF lens focuses this beam into the back focal plane, and the objective makes it parallel again: together they are a telescope with the magnification f<sub>obj</sub>/f<sub>T</sub>.",
              "So the beam radius at the sample is W·f<sub>obj</sub>/f<sub>T</sub> and the 1/e² diameter is twice that.",
              `With your parts: 2 × ${S.w0} mm × (${S.f2}/${S.f1}) × (${fmt(fo, 3)}/${S.fT}) = ${fmt(Ds * 1000, 1)} µm.`]] },
          { id: "fobj", steps: [1, 3, 4], title: "The objective's focal length",
            lhs: "fo", rhs: "{fTL} / {M}", terms: { fo: { sym: "f<sub>obj</sub>" }, fTL: { sym: "f<sub>TL</sub>", val: `${O.fTL} mm`, part: "objective", how: "the tube lens the maker designed the objective for (handout Table 1)" }, M: { sym: "M", val: `${O.M}`, part: "objective", how: "the magnification written on the objective" } },
            result: `${fmt(fo, 3)} mm`,
            deriv: ["Why f<sub>obj</sub> = f<sub>TL</sub>/M", [
              "The sample sits in the objective's front focal plane and the camera in the tube lens's back focal plane: the two lenses form a 4f system.",
              "A point at the height y in the sample leaves the objective as a parallel beam at the angle y/f<sub>obj</sub>.",
              "The tube lens focuses that beam at the height f<sub>TL</sub>·y/f<sub>obj</sub> on the camera, so M = f<sub>TL</sub>/f<sub>obj</sub>.",
              `So f<sub>obj</sub> = f<sub>TL</sub>/M: ${O.fTL} mm / ${O.M} = ${fmt(fo, 3)} mm, which is why a 100× objective has a focal length of only about 2 mm.`]],
            quotes: [{ src: "handout_p4.txt", text: "The magnification of an infinity-corrected objective relies on the focal length of the tube lens", cite: "Lab 2 handout, p. 4" }] },
          { id: "angle", viz: "theta", steps: [1, 3, 4], title: "The angle at the sample (Abbe sine condition)",
            lhs: "na", rhs: "{h} / {fo}", terms: { na: { sym: "n₁ sin θ" }, h: hT, fo: foT },
            result: `${fmt(o.naEff, 4)}, so θ = ${o.naEff < N1 ? fmt(o.thg / D2R, 2) + "° in the glass" : "– (beyond the glass)"}`,
            note: o.naEff > O.NA ? `<span class="noc">This is more than the NA (${O.NA}): the focus lies outside the pupil.</span>` : `The steepest beam this objective allows is n₁ sin θ = NA = ${O.NA}, at h = f·NA = ${fmt(fo * O.NA, 3)} mm.`,
            deriv: ["Why moving the focus sideways tilts the beam", [
              "A well-corrected objective obeys the Abbe sine condition: a point at the distance h from the axis in its back focal plane becomes a parallel beam at the sample with n₁ sin θ = h/f<sub>obj</sub>.",
              "That is also what the NA means: the edge of the pupil, h = f<sub>obj</sub>·NA, gives the steepest beam, n₁ sin θ = NA.",
              "The TIRF stage moves the laser focus sideways in the back focal plane, so it sets h, and with it θ, directly.",
              "Example: h = 2.9 mm with f<sub>obj</sub> = 2 mm gives n₁ sin θ = 1.45 and, with n₁ = 1.518, θ = 72.8°."]] },
          { id: "newton", viz: "ceil", steps: [2], title: "Where the beam focuses after the objective",
            lead: "δ is how far the laser focus misses the back focal plane; z′ is where the beam leaving the objective comes to a focus, measured from the sample plane.",
            lhs: "zp", rhs: "{fo}² / {dl}", terms: { zp: { sym: "z′" }, fo: foT, dl: { sym: "δ", val: `${fmt(B.delta, 2)} mm`, part: "TIRF lens", how: "the TIRF lens's position along the beam (and L2's collimation) decide where its focus lies" } },
            result: Math.abs(B.delta) < 1e-6 ? "∞: a parallel beam" : `${fmt(newton, 2)} mm`,
            sim: { what: "the Gaussian beam calculation puts the waist after the objective at", val: `${fmt(B.outWaist, 2)} mm`,
              agree: Math.abs(B.delta) > 3 * B.zRb ? Math.abs(B.outWaist - newton) / Math.abs(newton) < 0.1 : null, diff: Math.abs(B.delta) > 3 * B.zRb ? pct(B.outWaist, newton) : "",
              why: Math.abs(B.delta) > 3 * B.zRb ? "" : `Close to the focus a Gaussian beam follows z′ = f²δ/(δ² + z<sub>R</sub>²) = ${fmt(gNewton, 3)} mm, with the focus's Rayleigh length z<sub>R</sub> = ${fmt(B.zRb, 2)} mm: at δ = 0 the waist sits in the sample plane and the beam stays parallel over ±πw<sub>s</sub>²/λ = ±${fmt(Math.PI * B.ws * B.ws / B.lam, 1)} mm.` },
            deriv: ["Why the beam focuses at f²/δ", [
              "Newton's form of the lens equation measures distances from the focal points: x·x′ = f².",
              "The laser focus sits δ away from the objective's back focal point, so the light leaving the objective focuses x′ = f²/δ away from the front focal point, the sample plane.",
              "With f<sub>obj</sub> = 2 mm and δ = 1 mm, x′ = 4 mm: the beam at the sample is far from parallel.",
              "As δ → 0, x′ → ∞: the beam leaves parallel, which is the aim of step 3."]] },
          { id: "bfp", viz: "wbfp", steps: [2, 3], title: "The laser spot in the back focal plane",
            lhs: "wb", rhs: "{lam} · {fT} · {f1} / (π · {w0} · {f2})", terms: { wb: { sym: "w<sub>BFP</sub>" }, lam: lamT, fT: fTT, f1: f1T, w0: w0T, f2: f2T },
            result: um(wB),
            sim: { what: "the beam calculation's focus radius", val: um(B.waist), agree: Math.abs(B.waist - wB) / wB < 0.03, diff: pct(B.waist, wB) },
            note: `The TIRF ring is f<sub>obj</sub>·(NA − n₂) = ${O.NA > n2 ? fmt(fo * (O.NA - n2) * 1000, 0) + " µm" : "0 µm (no ring)"} wide, ${O.NA > n2 ? fmt(fo * (O.NA - n2) / wB, 0) + " times" : "–"} the spot radius: the small spot is what lets you pick one angle.`,
            deriv: b1f },
          { id: "crit", viz: "thc", steps: [3], title: "The critical angle",
            lhs: "tc", rhs: "arcsin({n2} / {n1})", terms: { tc: { sym: "θ<sub>c</sub>" }, n2: n2T, n1: n1T },
            result: `${fmt(thc, 2)}°, reached at h<sub>c</sub> = f<sub>obj</sub>·n₂ = ${fmt(fo * n2, 3)} mm`,
            sim: { what: "the Fresnel wave reflects all light (|r|² = 1) from", val: `${fmt(thcSim, 2)}°`, agree: Math.abs(thcSim - thc) < 0.01, diff: "" },
            deriv: ["Why nothing passes beyond θ<sub>c</sub>", [
              "Snell's law n₁ sin θ = n₂ sin θ₂ has no solution when n₁ sin θ > n₂, because sin θ₂ would have to exceed 1.",
              "The limit n₁ sin θ<sub>c</sub> = n₂ is the critical angle; beyond it all the light is reflected.",
              `In the back focal plane this is the circle h<sub>c</sub> = f<sub>obj</sub>·n₂: ${fmt(fo, 2)} mm × ${n2} = ${fmt(fo * n2, 3)} mm.`,
              "An objective can reach it only if NA > n₂, so a 1.20 water objective can never do TIRF on water (1.33)."]],
            quotes: [{ src: "axelrod1981.txt", text: "a light beam in the substrate that is obliquely incident upon the substrate liquid interface at an angle greater than the critical angle of refraction", cite: AX }] },
          { id: "snell", viz: "theta2", steps: [3], title: "Below the critical angle: the inclined beam",
            lhs: "t2", rhs: "arcsin({na} / {n2})", terms: { t2: { sym: "θ₂" }, na: naT, n2: n2T },
            result: !o.tir && o.naEff < n2 ? `${fmt(o.th2 / D2R, 2)}° in the sample` : "– (no wave travels into the sample now)",
            sim: !o.tir && o.naEff < n2 && o.naEff > 1e-6 ? { what: "the direction of the wave crests in the sample", val: `${fmt(th2Sim, 2)}°`, agree: Math.abs(th2Sim - o.th2 / D2R) < 0.05, diff: "" } : null,
            note: !o.tir && o.naEff < n2 && o.naEff > 1e-6 ? `At the centre this beam lights a ${fmt(2 * B.ws * 1000 / Math.sin(o.th2), 0)} µm tall slab (2w<sub>s</sub>/sin θ₂), taller than the cell: a thin inclined sheet (HILO) needs a narrower beam.` : "",
            deriv: ["Snell's law and the inclined sheet", [
              "Along the surface the wave keeps n₁ sin θ, so in the sample n₂ sin θ₂ = n₁ sin θ.",
              "Close to the critical angle θ₂ approaches 90°: the beam runs almost along the glass.",
              "A beam of diameter 2w<sub>s</sub> tilted by θ₂ from the vertical crosses a vertical line over 2w<sub>s</sub>/sin θ₂, so the lit slab is only thin if the beam itself is narrow."]] },
          { id: "depth", viz: "d", steps: [3, 4], title: "The depth of the evanescent wave",
            lhs: "d", rhs: "{lam} / (4π · √({na}² − {n2}²))", terms: { d: { sym: "d" }, lam: lamT, na: naT, n2: n2T },
            result: o.tir ? `${fmt(o.d, 1)} nm` : "– (no total reflection yet)",
            sim: o.tir ? { what: "the wave's intensity falls from the surface to 0.05λ above it; that decay gives", val: `${fmt(dSim, 1)} nm`, agree: Math.abs(dSim - o.d) / o.d < 0.001, diff: pct(dSim, o.d) } : null,
            note: o.tir ? `A molecule ${fmt(o.d, 0)} nm above the glass gets 37% of the surface intensity, one at 300 nm only ${fmt(100 * Math.exp(-300 / o.d), 1)}%.` : "",
            deriv: b4 ? [b4[0], [...b4[1], "Axelrod's own numbers check it: in his Fig. 2, light at θ = 72.5° in a quartz cube (n₁ = 1.44) at 514.5 nm on salt solution (critical angle 67.5°, so n₂ = 1.44 × sin 67.5° = 1.330) gives d = 120 nm, and this formula gives 120.1 nm."]] : null,
            quotes: [{ src: "axelrod1981.txt", text: "The evanescent wave propagates parallel to the surface with an intensity I that decays exponentially with perpendicular distance z from the surface", cite: AX }] },
          { id: "I0", viz: "I0", steps: [3, 4], title: "How bright the surface is (s-polarized light)",
            lhs: "I0", rhs: "4 cos²{th} / (1 − {n2}² / {n1}²)", terms: { I0: { sym: "I₀ / I<sub>in</sub>" }, th: { sym: "θ", val: `${fmt(o.thg / D2R, 2)}°`, card: "angle", viz: "theta", how: "the angle in the glass" }, n2: n2T, n1: n1T },
            result: o.tir ? fmt(4 * Math.cos(o.thg) ** 2 / (1 - (n2 / N1) ** 2), 3) : "– (this form holds beyond the critical angle)",
            sim: o.tir ? { what: "|E|² of the wave right at the surface", val: fmt(Isurf, 3), agree: Math.abs(Isurf - 4 * Math.cos(o.thg) ** 2 / (1 - (n2 / N1) ** 2)) < 1e-6, diff: "" } : null,
            note: "At the critical angle the surface is 4 times brighter than the incoming beam; towards 90° it goes dark. Here the laser is s-polarized (its field along the surface).",
            deriv: ["Where I₀ comes from", [
              "For s-polarized light the Fresnel transmission coefficient is t = 2n₁cos θ / (n₁cos θ + n₂cos θ₂).",
              "Beyond the critical angle sin θ₂ = n₁sin θ/n₂ > 1, so n₂cos θ₂ becomes imaginary: i·√(n₁²sin²θ − n₂²).",
              "Then |t|² = 4n₁²cos²θ / (n₁²cos²θ + n₁²sin²θ − n₂²) = 4cos²θ / (1 − n₂²/n₁²).",
              "At the critical angle cos²θ = 1 − n₂²/n₁², so I₀ = 4 times the incoming intensity; at 90° it falls to 0."]],
            quotes: [{ src: "axelrod1981.txt", text: "the intensity of the evanescent wave at z = 0, is on the order of the incident light intensity except for angles of incidence very near the critical angle", cite: AX }] },
          { id: "period", viz: "Lambda", steps: [3], title: "The wave along the surface",
            lhs: "La", rhs: "{lam} / {na}", terms: { La: { sym: "Λ" }, lam: lamT, na: naT },
            result: o.naEff > 1e-6 ? `${fmt(per, 1)} nm` : "∞ (straight up)",
            sim: isFinite(perSim) && o.naEff > 0.05 ? { what: "the distance between crests along the glass in the wave view", val: `${fmt(perSim, 1)} nm`, agree: Math.abs(perSim - per) / per < 0.002, diff: pct(perSim, per) } : null,
            note: `A free wave in the sample can't repeat faster than λ/n₂ = ${fmt(lam / n2, 1)} nm along the surface; when Λ is shorter (n₁ sin θ > n₂) it can't travel away from the glass and stays as the evanescent wave.`,
            deriv: ["Why Λ = λ/(n₁ sin θ)", [
              "At the surface the fields on both sides must match at every point, so they share the same spatial frequency along the surface, k<sub>x</sub> = (2π/λ)·n₁ sin θ.",
              "So the wave repeats every Λ = 2π/k<sub>x</sub> = λ/(n₁ sin θ) along the glass.",
              "In the sample k<sub>x</sub>² + k<sub>z</sub>² = (2πn₂/λ)²; when k<sub>x</sub> > 2πn₂/λ, k<sub>z</sub> must be imaginary, which is the exponential decay."]] },
          { id: "clip", viz: "pupil", steps: [3], title: "The pupil: how far out the focus may go",
            lhs: "rp", rhs: "{fo} · {NA}", terms: { rp: { sym: "r<sub>pupil</sub>" }, fo: foT, NA: { sym: "NA", val: `${O.NA}`, part: "objective", viz: "pupil", how: "written on the objective" } },
            result: `${fmt(fo * O.NA, 3)} mm`,
            sim: { what: "the share of the laser spot inside the pupil (numerical integral)", val: `${fmt(100 * o.pupil, 1)}%`, agree: null },
            note: `The TIRF ring runs from f·n₂ = ${fmt(fo * n2, 3)} mm to f·NA = ${fmt(fo * O.NA, 3)} mm.`,
            deriv: ["Why light beyond f·NA is lost", [
              "The pupil is the objective's back aperture; its radius f·NA belongs to the steepest beam the objective can make.",
              "A focus farther out lands on the metal around the aperture and is blocked.",
              "Because the spot has a width w<sub>BFP</sub>, it starts to be cut about 2w<sub>BFP</sub> before the edge: the share inside needs a numerical integral when the spot is off-centre, as with the pinhole in On the table 1."]] },
          { id: "hset", viz: "htarget", steps: [4], title: "The stage position for a depth you want",
            lhs: "hh", rhs: "{fo} · √({n2}² + ({lam} / (4π · {dw}))²)", terms: { hh: { sym: "h" }, fo: foT, n2: n2T, lam: lamT, dw: { sym: "d", val: "100 nm", how: "the depth you want (step 5)" } },
            result: hFor100 / fo > O.NA ? `${fmt(hFor100, 3)} mm: beyond this objective's pupil (${fmt(fo * O.NA, 3)} mm), so 100 nm is out of reach` : `${fmt(hFor100, 3)} mm`,
            ask: { label: "work out where the TIRF stage must stand for d = 100 nm (in mm)", answer: hFor100, unit: "mm", tol: 0.005 },
            deriv: ["Turning the depth formula round", [
              "Solve d = λ/(4π√(n₁²sin²θ − n₂²)) for n₁ sin θ: n₁ sin θ = √(n₂² + (λ/(4πd))²).",
              "The sine condition gives h = f<sub>obj</sub>·n₁ sin θ.",
              "So h = f<sub>obj</sub>·√(n₂² + (λ/(4πd))²): a thinner layer needs a larger h."]] },
          { id: "pixel", viz: "ps", steps: [4], title: "The pixel size in the sample",
            lhs: "ps", rhs: "{pc} / {M}", terms: { ps: { sym: "p<sub>s</sub>" }, pc: { sym: "p<sub>cam</sub>", val: `${CAMS[S.cam].p} µm`, part: "camera", viz: "ps", how: "the camera's pixel (side panel)" }, M: { sym: "M", val: `${O.M}`, part: ["objective", "tube lens"], how: "the objective with its own maker's tube lens" } },
            result: `${fmt(ps, 1)} nm`, note: `Nyquist asks for at most half the resolution, ${fmt(res / 2, 0)} nm: ${ps <= res / 2 ? "<span class='okc'>✓ fine enough</span>" : "<span class='noc'>too coarse: the image is undersampled</span>"}.`,
            deriv: ["Why p<sub>s</sub> = p<sub>cam</sub>/M", ["The camera sees the sample magnified M times, so one camera pixel covers p<sub>cam</sub>/M of the sample.", "To record details of size r without losing them, a pixel must be at most r/2 (Nyquist).", `${CAMS[S.cam].p} µm / ${O.M} = ${fmt(ps, 1)} nm.`]] },
          { id: "res", viz: "r", steps: [4], title: "The resolution of the image",
            lhs: "rr", rhs: "0.61 · {le} / {NA}", terms: { rr: { sym: "r" }, le: { sym: "λ<sub>em</sub>", val: `${o.dye.em} nm`, part: "filter cube", how: `${o.dye.name}, passed by the emission filter` }, NA: { sym: "NA", val: `${O.NA}`, part: "objective", how: "written on the objective" } },
            result: `${fmt(res, 0)} nm`,
            sim: { what: "the first dark ring of the computed Airy pattern lies at", val: `${fmt(rZero, 4)} λ/NA`, agree: Math.abs(rZero - 0.6098) < 0.001, diff: "" },
            deriv: ["Why 0.61 λ/NA", ["The image of a point is the Airy pattern I(r) = [2J₁(v)/v]² with v = 2π·NA·r/λ.", "Its first dark ring lies at the first zero of J₁, v = 3.832, so r = 3.832/(2π) · λ/NA = 0.61 λ/NA.", "Rayleigh called two points resolved when one sits on the other's first dark ring."]] },
        ];
        for (const c of cards) c.now = c.steps.includes(st.step);
        return [...cards.filter(c => c.now), ...cards.filter(c => !c.now)];
      }

      // ------------------------------------------------------------ side panel
      const ctl = (label, opts, v, f) => h("label", {}, label, sel(opts, v, x => { f(x); update(); }));
      const demoBtn = h("button", { class: "btn demo", onclick: () => runDemo() }, "▶ demonstrate: from epi to TIRF");
      const partsCard = h("details", { class: "part", open: "" }, h("summary", {}, "Parts: choose them here"),
        h("div", { class: "partsgrid" },
          ctl("laser", [[488, "488 nm"], [561, "561 nm"], [640, "640 nm"]], S.lam, v => { S.lam = +v; }),
          ctl("laser beam radius (1/e²)", [[0.35, "0.35 mm"], [0.5, "0.5 mm"], [0.75, "0.75 mm"]], S.w0, v => { S.w0 = +v; }),
          ctl("L1", [[25, "f = 25 mm"], [30, "f = 30 mm"], [50, "f = 50 mm"]], S.f1, v => { S.f1 = +v; }),
          ctl("L2", [[100, "f = 100 mm"], [150, "f = 150 mm"], [200, "f = 200 mm"], [300, "f = 300 mm"]], S.f2, v => { S.f2 = +v; }),
          ctl("TIRF lens", [[200, "f = 200 mm"], [250, "f = 250 mm"], [300, "f = 300 mm"]], S.fT, v => { S.fT = +v; }),
          ctl("objective", OBJ.map((o, i) => [i, o.name]), S.obj, v => { S.obj = +v; }),
          ctl("sample", [[1.33, "buffer, n = 1.33"], [1.38, "inside a cell, n ≈ 1.38 (an estimate)"]], S.n2, v => { S.n2 = +v; }),
          ctl("filter cube", Object.entries(CUBES).map(([k, c]) => [k, c.name]), S.cube, v => { S.cube = v; }),
          ctl("camera", Object.entries(CAMS).map(([k, c]) => [k, c.name]), S.cam, v => { S.cam = v; })),
        h("details", { class: "part" }, h("summary", {}, "Parts list"), h("div", { html: `<table class="tbl small">${[
          ["laser", "488, 561 or 640 nm, TEM00, 1/e² radius 0.35-0.75 mm, linearly polarized"], ["L1, L2", "beam expander: two positive lenses f₁ + f₂ apart (Keplerian)"],
          ["M3", "Ø1\" mirror on the TIRF stage, turns the beam towards the microscope"], ["TIRF lens", "achromat f = 200-300 mm, on the TIRF stage, focuses the laser into the back focal plane"],
          ["TIRF stage", "one-axis translation stage with a micrometre screw, carries M3 and the TIRF lens"], ["filter cube", "dichroic mirror (reflects the laser up) and emission filter"],
          ["objective", "high-NA oil objective (NA above the sample's index)"], ["tube lens", "inside the microscope, focuses the image on the camera"], ["camera", "sCMOS or EMCCD at the side port"]].map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td></tr>`).join("")}</table>` })));
      const PN = OL.formulas.panel;
      main.append(h("h1", {}, "On the table 2: TIRF"),
        h("p", {}, "Objective-type TIRF puts the laser focus off-centre in the objective's back focal plane: the beam then leaves the objective at a steep angle and is totally reflected at the cover glass. Click a part on the table, then use its knobs; below the table every picture has its formulas beside it."),
        h("div", { class: "tblbar" }, g, demoBtn), cv, knobs, stepBox, partsCard,
        PN("1 · The light at the cover glass", "Hover an underlined symbol and its place in the picture lights up. Move the TIRF stage and watch the numbers and the wave change together.",
          [h("div", { class: "vt" }, "The light wave (side view, live)"), waveCv, h("div", { class: "controls" }, playBtn, modeBtn), waveNote, h("div", { class: "vt" }, "Intensity above the glass: formula (line), wave (dots)"), izCv], fb.el("wave")),
        PN("2 · The back focal plane", "Where the laser focus sits in the back focal plane decides the angle at the sample.", [bfpCv, bfpNote], fb.el("bfp")),
        PN("3 · Into the objective and onto the ceiling", "The expander, the TIRF lens and the objective decide how wide and how parallel the beam is at the sample.", [ceilCv, ceilNote], fb.el("ceil")),
        PN("4 · The camera image", "A T cell on the glass: microclusters at the contact, the contact membrane, the upper membrane and vesicles inside.", [camCv, camNote], fb.el("cam")));

      function runDemo() {
        const saved = { ...S }, savedStep = st.step, O = OBJ[S.obj], fo = O.fTL / O.M, hc = fo * S.n2, hmax = fo * O.NA - 0.04;
        S.L2x = G.L1x + S.f1 + S.f2; S.yL = G.cubeY + G.up - S.fT; S.s = 0; st.step = 3; demoOn = true;
        const dAt = hh => S.lam / (4 * Math.PI * Math.sqrt((hh / fo) ** 2 - S.n2 ** 2)), seg = (dur, caption, at) => ({ dur, caption, at });
        const segs = O.NA > S.n2 ? [
          seg(3500, "<b>Epi.</b> The laser focus sits on the axis of the back focal plane (h = 0), so the beam leaves the objective straight up, θ = 0, and lights the whole cell.", () => { S.s = 0; }),
          seg(6500, "<b>Moving the focus outward tilts the beam:</b> n₁ sin θ = h / f<sub>obj</sub> grows with h, and the wave in the glass leans over.", u => { S.s = u * 0.88 * hc; }),
          seg(4500, "<b>Still below the critical angle,</b> the wave travels on into the sample, bent by Snell's law to θ₂: an inclined beam.", u => { S.s = (0.88 + 0.1 * u) * hc; }),
          seg(4500, `<b>The critical angle:</b> at h = f<sub>obj</sub>·n₂ = ${fmt(hc, 2)} mm, n₁ sin θ = n₂ = ${S.n2}. The surface becomes 4 times brighter than the beam, and the depth is still infinite.`, u => { S.s = (0.98 + 0.02 * u) * hc; }),
          seg(7000, "<b>Total internal reflection.</b> No wave leaves the glass any more; only the evanescent wave stays, and its depth d shrinks as h grows: watch d in the formula and the bracket in the picture.", u => { S.s = hc + 0.003 + u * (hmax - hc - 0.003); }),
          seg(5000, `<b>Near the pupil edge</b> the depth is smallest, d = ${fmt(dAt(hmax), 0)} nm. The camera now shows only the microclusters at the contact; the haze from the cell body is gone.`, () => { S.s = hmax; })]
        : [seg(3000, "<b>Epi.</b> The beam leaves straight up.", () => { S.s = 0; }),
           seg(7000, `<b>This objective's NA (${O.NA}) is below n₂ = ${S.n2}:</b> even at the edge of its pupil n₁ sin θ = ${O.NA} < n₂, so it can never reach the critical angle. TIRF needs an oil objective with NA 1.45 or more.`, u => { S.s = u * (fo * O.NA - 0.02); })];
        OL.formulas.demo(segs, { title: "from epi to TIRF", host: main.querySelector(".fpanel"), onTick: () => update(), onEnd: keep => { demoOn = false; if (!keep) { Object.assign(S, saved); st.step = savedStep; } update(); } });
      }
      function knobPanel() {
        knobs.innerHTML = "";
        const btn = (txt, fn) => h("button", { class: "btn", onclick: () => { fn(); update(); } }, txt);
        if (selName === "L2") knobs.append(h("span", {}, `L2 along the rail: ${fmt(S.L2x - G.L1x, 1)} mm after L1  `), btn("−5", () => S.L2x -= 5), btn("−0.5", () => S.L2x -= 0.5), btn("−0.1", () => S.L2x -= 0.1), btn("+0.1", () => S.L2x += 0.1), btn("+0.5", () => S.L2x += 0.5), btn("+5", () => S.L2x += 5));
        else if (selName === "TIRF stage") knobs.append(h("span", {}, `TIRF stage sideways: h = ${fmt(S.s, 3)} mm  `), btn("−0.1", () => S.s -= 0.1), btn("−0.01", () => S.s -= 0.01), btn("−0.002", () => S.s -= 0.002), btn("+0.002", () => S.s += 0.002), btn("+0.01", () => S.s += 0.01), btn("+0.1", () => S.s += 0.1));
        else if (selName === "TIRF lens") knobs.append(h("span", {}, `TIRF lens along the beam: ${fmt(G.cubeY + G.up - S.yL, 1)} mm to the back focal plane  `), btn("−5", () => S.yL += 5), btn("−1", () => S.yL += 1), btn("−0.2", () => S.yL += 0.2), btn("+0.2", () => S.yL -= 0.2), btn("+1", () => S.yL -= 1), btn("+5", () => S.yL -= 5));
        else knobs.append(h("span", { class: "note" }, "Click L2, the TIRF stage or the TIRF lens on the table to get its knobs."));
      }
      const toMm = e => { const r = cv.getBoundingClientRect(), sx = cv.width / 900; return [(e.clientX - r.left) * cv.width / r.width / sx, (cv.height - (e.clientY - r.top) * cv.height / r.height) / sx]; };
      const partsAt = () => [["laser", 65, G.row], ["L1", G.L1x, G.row], ["L2", S.L2x, G.row], ["TIRF stage", G.M3x + S.s, G.row], ["TIRF lens", G.M3x + S.s, S.yL], ["objective", 560, G.cubeY + 12], ["filter cube", 560, G.cubeY - 12], ["tube lens", G.tubeX, G.cubeY], ["camera", G.camX + 16, G.cubeY]];
      const nearest = (x, y) => partsAt().map(([n, px, py]) => ({ n, d: Math.hypot(px - x, py - y) })).sort((a, b) => a.d - b.d)[0];
      cv.addEventListener("mousemove", e => { const [x, y] = toMm(e), n = nearest(x, y); fb.select(n && n.d < 30 ? n.n : selName); });
      cv.addEventListener("mouseleave", () => fb.select(selName));
      cv.addEventListener("mousedown", e => { const [x, y] = toMm(e), n = nearest(x, y); if (n && n.d < 30 && ["L2", "TIRF stage", "TIRF lens"].includes(n.n)) { selName = n.n; update(); } });

      function update() {
        S.yL = Math.max(130, Math.min(300, S.yL)); S.L2x = Math.max(G.L1x + 20, Math.min(G.M3x - 30, S.L2x)); S.s = Math.max(-4, Math.min(4, S.s));
        const o = optics(); cur = o;
        if (!demoOn && steps[st.step].ok(o)) st.done[st.step] = true;
        drawTable(o); drawIz(o); drawBfp(o); drawCeiling(o); renderCamera(o);
        camNote.innerHTML = o.light < 0.001 || !o.passes ? "No image." : `Pixel ${fmt(layers.ps * 1000, 0)} nm (${layers.n} × ${layers.n} pixels). The microclusters at the contact stand <b>${fmt(camInfo.sbr, 1)}×</b> above the light from everything else at the same spots${o.tir ? "" : " (in TIRF this number jumps)"}. Out-of-focus light uses a simple blur model.`;
        waveNote.innerHTML = `Computed from the Fresnel equations for s-polarized light, ${fmt(NXw / PXL * S.lam / 1000, 2)} µm wide; bright lines are the crests of the field. ${o.tir ? "Above the glass the field only decays: the evanescent wave." : ""}`;
        knobPanel();
        const s = steps[st.step];
        stepBox.innerHTML = "";
        stepBox.append(h("h3", {}, s.title), ...(s.guide ? [["What happens", s.guide.what], ["Why", s.guide.why], ["Do this", s.guide.doit], ["You will see", s.guide.see]].map(([k, v]) => h("div", { class: "guide-row" }, h("div", { class: "guide-k" }, k), h("div", { class: "guide-v", html: v }))) : s.text.map(t => h("p", {}, t))), h("div", { class: "controls" },
          h("button", { class: "btn", onclick: () => { if (st.step > 0) { st.step--; update(); } } }, "◀ previous step"),
          h("span", { class: st.done[st.step] ? "okc" : "noc" }, st.done[st.step] ? "✓ done" : "not yet"),
          h("button", { class: "btn", onclick: () => { if (st.step < steps.length - 1) { st.step++; update(); } } }, "next step ▶")));
        g.update();
        fb.select(selName); fb.render(cardsT2(o));
      }
      update();
      OL.test = { S, st, steps, update, fb, optics, runDemo, get vz() { return vz; }, beam, fresnel, fieldAt, get lit() { return lit; }, get cam() { return camInfo; }, select: n => { selName = n; } };
    } });
})();
