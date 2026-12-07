// Optics Lab: "On the table 3" - a MIET setup built from the parts in Chen, Karedla and Enderlein's Methods (2024):
// pulsed 640 nm diode laser, single-mode fiber and a 4× objective as collimator, quad-band dichroic, 100×/1.49 objective,
// a pinhole, long-pass and band-pass filters, two SPADs and a TCSPC event timer; the sample sits on 10 nm gold + 10 nm silica.
// Live views: the filled pupil and the focal spot (scalar Debye integral), the pinhole image and the axial section, the
// photon-arrival histogram, the MIET curve, and lifetime and height images of a T cell's lower membrane.
(() => {
  const h = OL.h, { sel, fmt } = OL.ui;
  const add = def => { const i = OL.pages.findIndex(p => p.id === "free"); OL.pages.splice(i < 0 ? OL.pages.length : i, 0, def); };

  // ---------------------------------------------------------------- optics of the focus (scalar Debye integral)
  function j0(x) {                                     // Bessel J0 (rational approximation, Numerical Recipes bessj0)
    const ax = Math.abs(x);
    if (ax < 8) { const y = x * x;
      return (57568490574.0 + y * (-13362590354.0 + y * (651619640.7 + y * (-11214424.18 + y * (77392.33017 + y * (-184.9052456)))))) /
             (57568490411.0 + y * (1029532985.0 + y * (9494680.718 + y * (59272.64853 + y * (267.8532712 + y))))); }
    const z = 8 / ax, y = z * z, xx = ax - 0.785398164;
    const p = 1 + y * (-0.1098628627e-2 + y * (0.2734510407e-4 + y * (-0.2073370639e-5 + y * 0.2093887211e-6)));
    const q = -0.1562499995e-1 + y * (0.1430488765e-3 + y * (-0.6911147651e-5 + y * (0.7621095161e-6 - y * 0.934935152e-7)));
    return Math.sqrt(0.636619772 / ax) * (Math.cos(xx) * p - z * Math.sin(xx) * q);
  }
  // field of a focused beam: pupil amplitude exp(-(ρ/W)²) with fill F = W / pupil radius (F > 50: an evenly filled pupil)
  function debye(NA, n, lam, F, r, z, nth = 160) {
    const a = Math.asin(Math.min(0.9999, NA / n)), sa = Math.sin(a), k = 2 * Math.PI * n / lam; let re = 0, im = 0;
    for (let i = 0; i < nth; i++) {
      const th = (i + 0.5) / nth * a, s = Math.sin(th), c = Math.cos(th);
      const A = (F > 50 ? 1 : Math.exp(-((s / sa) ** 2) / (F * F))) * Math.sqrt(c) * j0(k * r * s) * s, ph = k * z * c;
      re += A * Math.cos(ph); im += A * Math.sin(ph);
    }
    return re * re + im * im;
  }
  const fwhmOf = (f, top = 5000) => { const m = f(0); let lo = 0, hi = top; for (let i = 0; i < 50; i++) { const x = (lo + hi) / 2; if (f(x) > m / 2) lo = x; else hi = x; } return 2 * lo; };

  // ---------------------------------------------------------------- parts (from Chen et al. 2024 unless noted)
  const N1 = 1.518, NA = 1.49, FOBJ = 180 / 100, FPH = 180, FREP = 40e6, LEX = 640, LEM = 690, PHI = 0.8;
  const COLL = { 4: { name: "4× objective as collimator (f = 45 mm), as in the paper", f: 45 }, 10: { name: "10× objective (f = 18 mm)", f: 18 }, 20: { name: "20× objective (f = 9 mm)", f: 9 } };
  const COL = { laser: "#e0457b", fiber: "#d4a017", collimator: "#1f8fd6", "clean-up filter": "#7a9e1f", dichroic: "#b64ad6", objective: "#2e9d5b",
    sample: "#6f6fe0", "long-pass": "#0f9d8a", "pinhole lens": "#9b6bdf", pinhole: "#e07a12", "band-pass": "#3f8f6a", SPADs: "#b38f00", "TCSPC": "#c8413b" };

  add({ id: "t3", title: "On the table 3: MIET", sub: "a confocal lifetime microscope on gold: lifetime → height",
    blurb: "The MIET setup of Chen, Karedla and Enderlein (2024), part by part: collimate the pulsed laser, fill the objective, align and size the pinhole, set the count rate, then scan a T cell on gold and turn every fluorescence lifetime into a height.",
    build: (main) => {
      const S = { coll: 10, mfd: 4.0, dz: 0.3, ph: 30, phx: 12, phy: -8, power: 50, N: 300, tau0: 3.1, irf: 300 };
      const st = { step: 0, done: [false, false, false, false, false], scanned: false };
      let selName = "collimator", lit = new Set(), vz = new Set(), demoOn = false, scanRow = Infinity, histN = null;
      const cv = h("canvas", { width: "1000", height: "500", class: "bench" }), knobs = h("div", { class: "posbox" }), stepBox = h("div", { class: "card-step" });
      const pupCv = h("canvas", { width: "220", height: "220" }), spotCv = h("canvas", { width: "300", height: "200" });
      const phCv = h("canvas", { width: "220", height: "220" }), axCv = h("canvas", { width: "300", height: "220" });
      const tcCv = h("canvas", { width: "420", height: "240" }), calCv = h("canvas", { width: "420", height: "260" });
      const imgH = h("canvas", { width: "200", height: "200" }), imgT = h("canvas", { width: "200", height: "200" }), imgM = h("canvas", { width: "200", height: "200" }), prof = h("canvas", { width: "620", height: "170" });
      const note1 = h("div", { class: "note" }), note2 = h("div", { class: "note" }), note3 = h("div", { class: "note" }), note5 = h("div", { class: "note", style: "max-width:620px" });

      // ------------------------------------------------------------ calculations
      let cache = {};
      const memo = (key, f) => (cache[key] !== undefined ? cache[key] : (cache[key] = f()));
      const zGrid = Array.from({ length: 61 }, (_, i) => -1500 + 50 * i);
      function beamAtPupil() {                           // fiber mode (waist MFD/2) → collimator → 400 mm to the objective's back focal plane
        const lam = LEX * 1e-6, f = COLL[S.coll].f, w0 = S.mfd / 2000;
        let q = PH.C(f + S.dz, Math.PI * w0 * w0 / lam);   // waist at the fiber tip, f + δ before the lens
        const iq = (a => { const d = a.re * a.re + a.im * a.im; return PH.C(a.re / d, -a.im / d); })(q);
        const ql = (a => { const d = a.re * a.re + a.im * a.im; return PH.C(a.re / d, -a.im / d); })(PH.C(iq.re - 1 / f, iq.im));
        const qp = PH.C(ql.re + 400, ql.im), w = PH.wOf(qp, lam), waistAt = -ql.re;
        return { W: w, D: 2 * w, waistAt, Dformula: 4 * lam * f / (Math.PI * w0 * 2) };
      }
      function calc() {
        const B = beamAtPupil(), rp = NA * FOBJ, F = (B.W) / rp;
        const lat = memo("lat" + F.toFixed(3), () => fwhmOf(r => debye(NA, N1, LEX, F, r, 0)));
        const latU = memo("latU", () => fwhmOf(r => debye(NA, N1, LEX, 1e9, r, 0)));
        const exAx = memo("exAx" + F.toFixed(3), () => zGrid.map(z => debye(NA, N1, LEX, F, 0, z)));
        // detection: the emission fills the pupil; its in-focus image, and the share that passes a pinhole of radius a/M
        const tab = memo("tab", () => { const R = [], dr = 6; let tot = 0; for (let r = 0; r <= 6000; r += dr) { const I = debye(NA, N1, LEM, 1e9, r, 0, 140); R.push(I); tot += I * 2 * Math.PI * (r + dr / 2) * dr; } return { R, dr, tot }; });
        const M = FPH / FOBJ, aS = S.ph / 2 / M * 1000;      // pinhole radius in the sample, nm
        const eta = memo("eta" + S.ph, () => zGrid.map(z => { let s = 0; const dr = Math.max(4, aS / 60); for (let r = dr / 2; r < aS; r += dr) s += debye(NA, N1, LEM, 1e9, r, z, 140) * 2 * Math.PI * r * dr; return s / tab.tot; }));
        const conf = exAx.map((v, i) => v * eta[i]);
        const fw = arr => { const m = Math.max(...arr), i0 = arr.indexOf(m); let a = i0, b = i0; while (a > 0 && arr[a] > m / 2) a--; while (b < arr.length - 1 && arr[b] > m / 2) b++;
          const xa = zGrid[a] + (zGrid[a + 1] - zGrid[a]) * (arr[a] - m / 2) / (arr[a] - arr[a + 1]), xb = zGrid[b - 1] + (zGrid[b] - zGrid[b - 1]) * (arr[b - 1] - m / 2) / (arr[b - 1] - arr[b]); return xb - xa; };
        // the share of the in-focus emission spot that passes the pinhole where it stands (offset in µm at the pinhole)
        const Iat = r => { const i = r / tab.dr, k = Math.floor(i); return k >= tab.R.length - 1 ? 0 : tab.R[k] + (i - k) * (tab.R[k + 1] - tab.R[k]); };
        const pass = (ox, oy) => { let s = 0; const nr = 40, nt = 48; for (let i = 0; i < nr; i++) for (let j = 0; j < nt; j++) { const r = aS * Math.sqrt((i + 0.5) / nr), t = 2 * Math.PI * (j + 0.5) / nt; s += Iat(Math.hypot(r * Math.cos(t) - ox, r * Math.sin(t) - oy)); } return s * Math.PI * aS * aS / (nr * nt) / tab.tot; };
        const ox = S.phx / M * 1000, oy = S.phy / M * 1000, det = pass(ox, oy), det0 = memo("det0" + S.ph, () => pass(0, 0));
        const AU = S.ph / (1.22 * LEM / NA * M / 1000);
        const R = 30 * S.power * det / 0.55 * 1000;              // detected counts per second (scaled so that 10 µW through a centred 1.8 AU pinhole gives about 300 kcps)
        return { B, rp, F, lat, latU, exAx, eta, conf, axFW: fw(conf), exFW: fw(exAx), M, aS, det, det0, AU, R, mu: R / FREP, tab, Iat };
      }
      // MIET: lifetime against height for 10 nm gold + 10 nm silica, emission 690 nm, quantum yield 0.8
      let mietCurve = null;
      function miet() {
        if (mietCurve) return mietCurve;
        const s = MIET.stack("gold", { lam: LEM, gold: 10, spacer: 10, nMedium: 1.33 }), P = MIET.prepare(LEM, s.layers, s.sheet);
        const z = [], t = []; for (let hh = 0; hh <= 200; hh += 1) { z.push(hh); t.push(MIET.lifetime(P, Math.max(0.5, hh), PHI)); }
        mietCurve = { z, t, P }; return mietCurve;
      }
      const tauRel = hh => { const c = miet(), i = Math.max(0, Math.min(199, Math.floor(hh))), f = hh - i; return c.t[i] + f * (c.t[i + 1] - c.t[i]); };
      const slope = hh => (tauRel(Math.min(199, hh + 1)) - tauRel(Math.max(0, hh - 1))) / (Math.min(199, hh + 1) - Math.max(0, hh - 1));
      const heightOf = tr => { const c = miet(); if (tr <= c.t[0]) return 0; for (let i = 0; i < 200; i++) if (c.t[i + 1] >= tr) return i + (tr - c.t[i]) / (c.t[i + 1] - c.t[i]); return 200; };

      // ------------------------------------------------------------ the T cell's lower membrane (made up for the simulation)
      const NPX = 48, FOVc = 12, rnd = PH.seeded(21), contacts = Array.from({ length: 26 }, () => { const r = 3.6 * Math.sqrt(rnd()), a = rnd() * 2 * Math.PI; return { x: r * Math.cos(a), y: r * Math.sin(a), d: 28 + 12 * rnd(), s: 0.25 + 0.15 * rnd() }; });
      const waves = Array.from({ length: 5 }, () => ({ kx: (rnd() - 0.5) * 1.6, ky: (rnd() - 0.5) * 1.6, p: rnd() * 6.28, a: 3 + 4 * rnd() }));
      const truth = new Float64Array(NPX * NPX).fill(NaN);
      for (let i = 0; i < NPX; i++) for (let j = 0; j < NPX; j++) {
        const x = (j + 0.5) / NPX * FOVc - FOVc / 2, y = (i + 0.5) / NPX * FOVc - FOVc / 2, r = Math.hypot(x, y);
        if (r > 4.4 + 0.25 * Math.sin(5 * Math.atan2(y, x))) continue;
        let hh = 55 + waves.reduce((s, w) => s + w.a * Math.sin(w.kx * x + w.ky * y + w.p), 0) + 25 * Math.max(0, (r - 3.4)) ** 2;
        for (const c of contacts) hh -= c.d * Math.exp(-((x - c.x) ** 2 + (y - c.y) ** 2) / (2 * c.s * c.s));
        truth[i * NPX + j] = Math.max(12, hh);
      }
      let meas = null;
      function measure() {                               // one lifetime per pixel from N photons (first moment; IRF and shot noise)
        const r = PH.seeded(9), sI = S.irf / 2.3548 / 1000, out = { tau: new Float64Array(NPX * NPX).fill(NaN), hgt: new Float64Array(NPX * NPX).fill(NaN) };
        for (let p = 0; p < NPX * NPX; p++) { if (!isFinite(truth[p])) continue; const tau = S.tau0 * tauRel(truth[p]); const tm = tau + Math.sqrt(tau * tau + sI * sI) / Math.sqrt(S.N) * PH.gauss(r); out.tau[p] = tm; out.hgt[p] = heightOf(tm / S.tau0); }
        meas = out;
      }
      // photon arrival times for one pixel: IRF (Gaussian) + exponential decay, 64 ps bins over 0-12.5 ns
      function arrivals(tau, n, seed) { const r = PH.seeded(seed), sI = S.irf / 2.3548 / 1000, bins = new Array(196).fill(0); let sum = 0, cnt = 0;
        for (let k = 0; k < n; k++) { const t = 1.0 + sI * PH.gauss(r) + PH.expo(tau, r); const b = Math.floor(t / 0.064); if (b >= 0 && b < 196) bins[b]++; sum += t; cnt++; }
        return { bins, tauHat: sum / cnt - 1.0 }; }

      // ------------------------------------------------------------ steps
      const steps = [
        { title: "Step 1: collimate the laser and fill the objective", guide: { what: "The laser light reaches the table through a single-mode fiber; an objective used backwards (the collimator) turns the light leaving the fiber tip into a parallel beam D wide.", why: "For a small focus the beam must fill the objective's back aperture, D ≥ 2·NA·f<sub>obj</sub> = 5.4 mm. A narrower beam uses only the middle of the objective, like a lower NA, and the focus gets wider.", doit: "In the parts menu choose the 4× objective as collimator, then click the <b>collimator</b> on the table and move it to 0.00 mm from its focal point.", see: "The formula on the table shows D = 9.2 mm and F above 1; in picture 1 the dashed beam circle is larger than the pupil and your focus curve lies on the grey ideal one." }, text: [
            "The pulsed laser reaches the table through a single-mode fiber, and an objective used backwards makes its light a parallel beam.",
            "The fiber tip must sit exactly in the collimator's focal point, and the beam must be at least as wide as the objective's back aperture, or the focus in the sample gets larger.",
            "Choose the collimator and move it along the beam until the card “The focus in the sample” agrees with the ideal spot."],
          ok: o => Math.abs(S.dz) <= 0.05 && o.F >= 1 },
        { title: "Step 2: align the pinhole", guide: { what: "The fluorescence goes back through the objective and the dichroic; a 180 mm lens focuses it onto the pinhole, 100 times magnified.", why: "Only light from the focus lands in the hole; a pinhole that is off blocks the in-focus light too.", doit: "Click the <b>pinhole</b> on the table and move it in x and y until the share η on the table is highest.", see: "In picture 2 (left) the yellow pinhole circle sits on the bright spot, and η reaches its centred value." }, text: [
            "The fluorescence comes back through the objective and the dichroic, and a 180 mm lens focuses it onto the pinhole, magnified M = 180 mm / 1.8 mm = 100 times.",
            "Move the pinhole stage until the counts are highest: the card “How much light the pinhole passes” shows the share."],
          ok: o => o.det >= 0.95 * o.det0 },
        { title: "Step 3: choose the pinhole size", guide: { what: "The pinhole size decides how much out-of-focus light is cut away.", why: "Measured in Airy units (1 AU = the size of the focus image), 1 AU sections sharply but loses light; about 2 AU keeps light and still sections. The paper's 100 µm pinhole is 1.77 AU here.", doit: "In the parts menu choose the 100 µm pinhole.", see: "In picture 2 (right) the blue confocal curve narrows to about 450 nm; the pink dashed ring on the left shows 1 AU." }, text: [
            "A small pinhole blocks out-of-focus light (a thinner axial section) but also some in-focus light; a large one passes more but sections less.",
            "Measure the pinhole in Airy units and choose one between 1 and 2; the paper's 100 µm pinhole is about 1.8 Airy units here."],
          ok: o => o.AU >= 1 && o.AU <= 2 },
        { title: "Step 4: set the laser power for the count rate", guide: { what: "Each laser pulse can bring at most one counted photon (TCSPC times the first photon only).", why: "If more than a few per cent of the pulses bring a photon, the second one is lost and the decay looks faster (pile-up). Chen et al. kept 100-500 kcps at 40 MHz.", doit: "In the parts menu set the laser power to 10 µW.", see: "The formula on the table shows μ at about 1%; the note under picture 3 says ✓ in the paper's range." }, text: [
            "TCSPC times one photon per laser pulse at most, so the detected rate must stay a small fraction of the 40 MHz pulse rate.",
            "Chen et al. adjusted the power for 100-500 kcps; set the power so that the count rate lies in that range."],
          ok: o => o.R >= 100e3 && o.R <= 500e3 },
        { title: "Step 5: measure the T cell's lower membrane", guide: { what: "Every pixel's photons give a lifetime τ; near the gold τ is shorter.", why: "The MIET curve τ(h) (picture 4) turns each τ into a height h; the precision σ<sub>h</sub> = σ<sub>τ</sub>/|dτ/dh| improves with more photons and where the curve is steep.", doit: "In the parts menu choose 3,000 photons per pixel, then press <b>scan the cell</b> in picture 5 (or the demonstration).", see: "In picture 5 the measured height image matches the true one; the close contacts appear as dark spots at 15-25 nm." }, text: [
            "Every pixel's photons give a lifetime, and the MIET curve turns the lifetime into a height above the gold.",
            "Choose the photons per pixel so that the height precision at 50 nm is 3 nm or better, then press “scan the cell” (or the demonstration) and compare the measured heights with the true ones."],
          ok: o => st.scanned && sigH(50) <= 3 },
      ];
      const sigTau = hh => { const tau = S.tau0 * tauRel(hh), sI = S.irf / 2.3548 / 1000; return Math.sqrt(tau * tau + sI * sI) / Math.sqrt(S.N); };
      const sigH = hh => sigTau(hh) / (S.tau0 * Math.abs(slope(hh)));
      const g = OL.formulas.chips(steps, st, k => { st.step = k; update(); });

      // ------------------------------------------------------------ the formula cards
      const GROUPS = { pupil: ["beamD", "pupilD", "spot"], pin: ["mag", "au", "pass", "axial"], tc: ["rate", "sigtau", "scan"], cal: ["mietf", "sigh"] };
      const fb = OL.formulas.boards({ colors: COL, onLight: s => { lit = s; drawTable(); }, onPick: n => { if (["collimator", "pinhole"].includes(n)) { selName = n; update(); } }, onChange: () => update() }, GROUPS);
      OL.vizHover = set => { vz = set; drawViews(cur); };
      OL.cleanup.push(() => { OL.vizHover = null; });
      const CH = "Chen, Karedla & Enderlein 2024 (E-cadherin MIET), Methods", HA = "Hauke et al. 2023, ACS Nano";
      function cards(o) {
        const f = COLL[S.coll].f, lamT = { sym: "λ", val: "640 nm", part: "laser", how: "PicoQuant LDH-D-C 640 (Chen et al. 2024)" };
        const um = v => fmt(v, v < 10 ? 2 : 1);
        const tau50 = S.tau0 * tauRel(50);
        // simulations
        const rep = S.N > 2000 ? 100 : 300, r = PH.seeded(4); let s1 = 0, s2 = 0, hs1 = 0, hs2 = 0;
        for (let k = 0; k < rep; k++) { const a = arrivals(tau50, S.N, 100 + k); s1 += a.tauHat; s2 += a.tauHat ** 2; const hh = heightOf(a.tauHat / S.tau0); hs1 += hh; hs2 += hh * hh; }
        const sdTau = Math.sqrt(Math.max(0, s2 / rep - (s1 / rep) ** 2)), sdH = Math.sqrt(Math.max(0, hs2 / rep - (hs1 / rep) ** 2));
        const em = Math.exp(-o.mu), pile = (1 - em - o.mu * em) / (1 - em);    // exact Poisson share of counted pulses that carry a second photon
        const cs = [
          { id: "beamD", viz: "beam", steps: [0], title: "The laser beam after the collimator", lhs: "D", rhs: "4 · {lam} · {f} / (π · {mfd})",
            terms: { D: { sym: "D" }, lam: lamT, f: { sym: "f<sub>c</sub>", val: `${f} mm`, part: "collimator", how: "the objective used as collimator: 180 mm / its magnification (Olympus tube lens 180 mm, handout Table 1)" },
              mfd: { sym: "MFD", val: `${S.mfd} µm`, part: "fiber", how: "the fiber's mode field diameter (from its data sheet)" } },
            result: `${fmt(o.B.Dformula, 2)} mm`,
            sim: { what: "the Gaussian beam calculation, 400 mm after the collimator", val: `${fmt(o.B.D, 2)} mm`, agree: Math.abs(S.dz) <= 0.05 ? Math.abs(o.B.D - o.B.Dformula) / o.B.Dformula < 0.03 : null, diff: fmt(100 * Math.abs(o.B.D - o.B.Dformula) / o.B.Dformula, 1) + "% apart",
              why: Math.abs(S.dz) > 0.05 ? `The collimator stands ${fmt(S.dz, 2)} mm off its focal point, so the beam is not parallel and grows or shrinks on its way.` : "" },
            note: "Chen et al. report a 12 mm beam from their 4× objective; with this formula that means a mode field diameter of about 3 µm.",
            deriv: ["Why D = 4λf/(π·MFD)", ["The fiber's light leaves the tip as a Gaussian beam with the waist radius w₀ = MFD/2.", "A lens at its focal length from a waist makes a new waist of radius λf/(πw₀) (the same law as the focus of a parallel beam, run backwards).", "So the parallel beam has the diameter D = 2λf/(πw₀) = 4λf/(π·MFD)."]],
            quotes: [{ src: "handout_p11.txt", text: "The required beam diameter can be calculated using the following formula", cite: "Lab 2 handout, p. 11 (fiber coupling, the same law)" }] },
          { id: "pupilD", viz: "pupil", steps: [0], title: "The objective's back aperture", lhs: "Dp", rhs: "2 · {NA} · {fo}",
            terms: { Dp: { sym: "D<sub>p</sub>" }, NA: { sym: "NA", val: "1.49", part: "objective", how: "Olympus UApoN 100× oil, 1.49" }, fo: { sym: "f<sub>obj</sub>", val: "1.8 mm", part: "objective", how: "180 mm / 100 (Olympus tube lens)" } },
            result: `${fmt(2 * NA * FOBJ, 2)} mm`, note: `Your beam is ${fmt(o.B.D, 2)} mm wide: the fill factor F = W / r<sub>p</sub> (1/e² radius over pupil radius) is <b>${fmt(o.F, 2)}</b>${o.F >= 1 ? " <span class='okc'>✓ filled</span>" : " <span class='noc'>underfilled</span>"}.`,
            deriv: ["Why the pupil is 2·NA·f", ["By the Abbe sine condition a ray at height ρ in the back focal plane leaves at n sin θ = ρ/f.", "The steepest ray has n sin θ = NA, so the pupil radius is NA·f and its diameter 2·NA·f."]] },
          { id: "spot", viz: "spot", steps: [0], title: "The focus in the sample", lead: "For an evenly filled pupil the focus has the half width 0.51 λ/NA; an underfilled pupil gives a wider spot.",
            lhs: "dx", rhs: "0.51 · {lam} / {NA}", terms: { dx: { sym: "Δx" }, lam: lamT, NA: { sym: "NA", val: "1.49", part: "objective", how: "the objective" } },
            result: `${fmt(0.51 * LEX / NA, 0)} nm`,
            sim: { what: `the scalar Debye integral for your fill factor F = ${fmt(o.F, 2)}`, val: `${fmt(o.lat, 0)} nm`, agree: o.lat <= 1.1 * o.latU ? true : null, diff: `${fmt(100 * (o.lat / o.latU - 1), 0)}% wider than an evenly filled pupil (${fmt(o.latU, 0)} nm)`,
              why: o.lat > 1.1 * o.latU ? "The Gaussian beam lights mostly the centre of the pupil, so the objective works like one of lower NA: fill the pupil (F ≥ 1)." : "" },
            deriv: ["Where 0.51 λ/NA comes from", ["An evenly lit circular pupil focuses to the Airy pattern [2J₁(v)/v]² with v = 2π·NA·r/λ.", "It falls to half at v = 1.616, so the full width at half maximum is 2 × 1.616/(2π) · λ/NA = 0.51 λ/NA.", "The simulation integrates the field over the pupil (scalar Debye integral, vector effects left out) with the Gaussian beam as the pupil's weighting."]] },
          { id: "mag", steps: [1, 2], title: "The magnification onto the pinhole", lhs: "M", rhs: "{fl} / {fo}",
            terms: { M: { sym: "M" }, fl: { sym: "f<sub>L</sub>", val: "180 mm", part: "pinhole lens", how: "the achromat that focuses onto the pinhole (180 mm in Hauke et al. 2023)" }, fo: { sym: "f<sub>obj</sub>", val: "1.8 mm", part: "objective", how: "180 mm / 100" } },
            result: fmt(o.M, 0), quotes: [{ src: "hauke2023_miet.txt", text: "focused onto a pinhole (100 μm, Thorlabs) with a 180 mm achromatic lens", cite: HA }] },
          { id: "au", viz: "airy", steps: [2], title: "The pinhole in Airy units", lhs: "AU", rhs: "{d} / (1.22 · {le} · {M} / {NA})",
            terms: { AU: { sym: "AU" }, d: { sym: "d<sub>ph</sub>", val: `${S.ph} µm`, part: "pinhole", how: "the pinhole (side panel)" }, le: { sym: "λ<sub>em</sub>", val: "690 nm", part: "band-pass", how: "the dye's emission passed by the HC692/40 band-pass" }, M: { sym: "M", val: fmt(o.M, 0), card: "mag", how: "the magnification" }, NA: { sym: "NA", val: "1.49", part: "objective", how: "the objective" } },
            result: fmt(o.AU, 2), note: `One Airy unit, the diameter of the Airy disk's first dark ring, is ${fmt(1.22 * LEM / NA * o.M / 1000, 1)} µm at the pinhole.`,
            deriv: ["Why 1.22 λ/NA", ["The first dark ring of the Airy pattern lies at r = 0.61 λ/NA, so the Airy disk is 1.22 λ/NA across.", "At the pinhole everything is M times larger: one Airy unit is 1.22·λ·M/NA."]] },
          { id: "pass", viz: "phspot", steps: [1, 2], title: "How much light the pinhole passes", lhs: "eta", rhs: "∫<sub>pinhole</sub> {I}(r − {r0}) dA",
            terms: { eta: { sym: "η" }, I: { sym: "I<sub>det</sub>", val: "the Airy spot", part: "objective", how: "the in-focus image of the fluorescence, from the scalar Debye integral" }, r0: { sym: "r₀", val: `(${S.phx}, ${S.phy}) µm`, part: "pinhole", how: "where the pinhole stage stands, sideways" } },
            result: `${fmt(100 * o.det, 1)}% (centred: ${fmt(100 * o.det0, 1)}%)`,
            note: "This share counts only the light from the focal plane; light from above or below it is spread out at the pinhole, so it passes less: that is the sectioning in the next card." },
          { id: "axial", viz: "axial", steps: [2], title: "The axial section", lead: "The confocal signal from a point at height z is the excitation there times the share of its light that passes the pinhole.",
            lhs: "Iz", rhs: "{Iex}(z) · {eta}(z)", terms: { Iz: { sym: "I<sub>conf</sub>" }, Iex: { sym: "I<sub>ex</sub>", val: `FWHM ${fmt(o.exFW, 0)} nm`, part: "collimator", card: "spot", how: "the focus of the laser along the axis" }, eta: { sym: "η", val: `${fmt(o.AU, 2)} AU`, part: "pinhole", card: "au", how: "the pinhole's share for a point at height z" } },
            result: `FWHM ${fmt(o.axFW, 0)} nm along the axis`,
            note: "For a point on the axis; a whole fluorescent layer gives a somewhat thicker section.",
            quotes: [{ src: "hauke2023_miet.txt", text: "a thin axial section with a thickness between 500 nm and 1 μm, determined by the numerical aperture of the objective and the pinhole diameter", cite: HA }] },
          { id: "rate", viz: "rate", steps: [3], title: "Photons per laser pulse", lhs: "mu", rhs: "{R} / {f}",
            terms: { mu: { sym: "μ" }, R: { sym: "R", val: `${fmt(o.R / 1000, 0)} kcps`, part: ["laser", "SPADs"], how: "the detected count rate: laser power × the share the optics pass" }, f: { sym: "f<sub>rep</sub>", val: "40 MHz", part: "laser", how: "the laser's repetition rate (Chen et al. 2024)" } },
            result: `${fmt(100 * o.mu, 2)}% of the pulses bring a photon`,
            sim: { what: "of the pulses that bring a photon, the exact Poisson calculation finds a second one in", val: `${fmt(100 * pile, 3)}%`, agree: Math.abs(pile - o.mu / 2) / (o.mu / 2) < 0.05, diff: `the formula μ/2 gives ${fmt(50 * o.mu, 3)}%`,
              why: "TCSPC times only the first photon of a pulse; the second is lost and the decay looks faster (pile-up). Keeping μ at a few per cent keeps that loss small." },
            deriv: ["Why the loss is about μ/2", ["Photons per pulse follow a Poisson law with the mean μ: P(n) = μⁿe^(−μ)/n!.", "Among the pulses that bring at least one photon, the share with two or more is [1 − e^(−μ) − μe^(−μ)] / [1 − e^(−μ)].", "For small μ this is μ/2: at 1% of the pulses, about 0.5% of the counted pulses lose a photon."]],
            quotes: [{ src: "chen2024_ecad_miet.txt", text: "The power of the laser is adjusted until a maximum count rate of 100–500 kcps is reached.", cite: CH }] },
          { id: "sigtau", viz: "hist", steps: [4], title: "How precisely N photons give the lifetime", lhs: "st", rhs: "{tau} / √{N}",
            terms: { st: { sym: "σ<sub>τ</sub>" }, tau: { sym: "τ", val: `${fmt(tau50, 3)} ns`, card: "mietf", how: "the lifetime at 50 nm above the gold" }, N: { sym: "N", val: `${S.N}`, how: "photons per pixel (side panel)" } },
            result: `${fmt(tau50 / Math.sqrt(S.N) * 1000, 0)} ps`,
            sim: { what: `${rep} simulated pixels at 50 nm (photon times with the IRF) scatter by`, val: `${fmt(sdTau * 1000, 0)} ps`, agree: Math.abs(sdTau - tau50 / Math.sqrt(S.N)) / (tau50 / Math.sqrt(S.N)) < 0.15, diff: "" ,
              why: `The simulation also contains the instrument response (${S.irf} ps FWHM), which adds a little: √(τ² + σ<sub>IRF</sub>²)/√N.` },
            deriv: ["Why τ/√N", ["For an exponential decay the photon times have the mean τ and the standard deviation τ.", "The mean of N such times scatters by τ/√N, and the mean arrival time (after the pulse) is the simplest estimate of τ."]] },
          { id: "scan", steps: [4], title: "How long the scan takes", lhs: "ts", rhs: "{Np} · {N} / {R}",
            terms: { ts: { sym: "t" }, Np: { sym: "pixels", val: `${NPX}×${NPX}`, how: "the image" }, N: { sym: "N", val: `${S.N}`, how: "photons per pixel" }, R: { sym: "R", val: `${fmt(o.R / 1000, 0)} kcps`, card: "rate", part: "SPADs", how: "the count rate" } },
            result: `${fmt(NPX * NPX * S.N / o.R, 1)} s (on the membrane only; more photons cost time)` },
          { id: "mietf", viz: "curve", steps: [4], title: "From lifetime to height (MIET)", lead: "S(h) is the emission rate of the dye at height h above the gold relative to free space, from the Fresnel reflection of the gold/silica stack.",
            lhs: "tr", rhs: "1 / (1 − {phi} + {phi} · {Sh})",
            terms: { tr: { sym: "τ/τ₀" }, phi: { sym: "φ", val: `${PHI}`, how: "the dye's quantum yield (0.8, as in the calculations of Chen et al. 2024)" }, Sh: { sym: "S(h)", val: fmt(MIET.rates(miet().P, 50).Siso, 3) + " at 50 nm", part: "sample", how: "10 nm gold + 10 nm silica (Chen et al. 2024), emission 690 nm, random orientation" } },
            result: `${fmt(tauRel(50), 3)} at 50 nm, so τ = ${fmt(tau50, 2)} ns with τ₀ = ${S.tau0} ns`,
            deriv: ["Why τ/τ₀ = 1/(1 − φ + φS)", ["The decay rate is the sum of the radiative and the non-radiative rates: k = k<sub>r</sub> + k<sub>nr</sub>.", "Near the gold the radiative part changes by the factor S(h), the non-radiative part does not: k(h) = S(h)·k<sub>r</sub> + k<sub>nr</sub>.", "With φ = k<sub>r</sub>/(k<sub>r</sub> + k<sub>nr</sub>), τ/τ₀ = k(∞)/k(h) = 1/(φS + 1 − φ).", "Chen et al. write it as τ<sub>f</sub>/τ₀ = S₀/(φS + (1 − φ)S₀), with S normalized by the free-space power S₀."]],
            quotes: [{ src: "chen2024_miet_giet.txt", text: "By knowing the quantum yield of fluorescence ϕ (ratio of radiative to total transition rate), one can calculate the observable fluorescence lifetime", cite: "Chen, Karedla & Enderlein 2024 (MIET/GIET)" }] },
          { id: "sigh", viz: "sigh", steps: [4], title: "How precisely the height is measured", lhs: "sh", rhs: "{st} / |d{tau}/d{hh}|",
            terms: { sh: { sym: "σ<sub>h</sub>" }, st: { sym: "σ<sub>τ</sub>", val: `${fmt(sigTau(50) * 1000, 0)} ps`, card: "sigtau", how: "the lifetime precision (with the IRF)" }, tau: { sym: "τ", val: "", card: "mietf", how: "" }, hh: { sym: "h", val: `slope ${fmt(S.tau0 * Math.abs(slope(50)) * 1000, 1)} ps/nm at 50 nm`, card: "mietf", how: "the steepness of the MIET curve" } },
            result: `${fmt(sigH(50), 2)} nm at 50 nm`,
            sim: { what: `the heights of those ${rep} simulated pixels scatter by`, val: `${fmt(sdH, 2)} nm`, agree: Math.abs(sdH - sigH(50)) / sigH(50) < 0.15, diff: "" },
            deriv: ["Why σ<sub>h</sub> = σ<sub>τ</sub>/|dτ/dh|", ["A small error δτ in the lifetime moves the height read off the curve by δh = δτ / (dτ/dh).", "So the height scatters by the lifetime's scatter divided by the curve's slope: steep curve, precise height."]] },
        ];
        for (const c of cs) c.now = c.steps.includes(st.step);
        return cs;
      }

      // ------------------------------------------------------------ drawing
      let cur = null;
      function drawTable() {
        const ctx = cv.getContext("2d"), W = cv.width, Hc = cv.height, sx = W / 900, X = x => x * sx, Y = y => Hc - y * sx;
        ctx.clearRect(0, 0, W, Hc); ctx.fillStyle = "#2f3640"; ctx.fillRect(0, 0, W, Hc);
        ctx.fillStyle = "#4a5361"; for (let x = 12.5; x < 900; x += 25) for (let y = 12.5; y < 330; y += 25) { ctx.beginPath(); ctx.arc(X(x), Y(y), 1.6, 0, 2 * Math.PI); ctx.fill(); }
        ctx.fillStyle = "#3b4452"; ctx.strokeStyle = "#94a3b8"; ctx.fillRect(X(340), Y(445), 200 * sx, 105 * sx); ctx.strokeRect(X(340), Y(445), 200 * sx, 105 * sx);
        ctx.fillStyle = "#cbd5e1"; ctx.font = "13px -apple-system, sans-serif"; ctx.textAlign = "left"; ctx.fillText("inverted microscope (Olympus)", X(348), Y(350));
        const red = "#f87171", em = "#4ade80", o = cur;
        const line = (pts, col, w, dash) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.shadowColor = col; ctx.shadowBlur = 6; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))); ctx.stroke(); ctx.setLineDash([]); ctx.shadowBlur = 0; };
        // fiber from the laser to the collimator
        ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(110), Y(400)); ctx.bezierCurveTo(X(170), Y(400), X(90), Y(300), X(160), Y(300)); ctx.stroke();
        const bw = o ? Math.max(1.5, Math.min(8, o.B.D * 0.7)) : 3;
        line([[200, 300], [440, 300], [440, 380]], red, bw);
        if (o && o.det > 0.001) line([[440, 380], [440, 220], [470, 220], [870, 220]], em, 2, [6, 4]);
        line([[640, 220], [640, 120]], em, 2, [6, 4]);
        const box = (x, y, w, hh, name, sub) => { ctx.fillStyle = "#111827"; ctx.strokeStyle = name === selName ? "#fbbf24" : "#9ca3af"; ctx.lineWidth = 1.2; ctx.fillRect(X(x - w / 2), Y(y + hh / 2), w * sx, hh * sx); ctx.strokeRect(X(x - w / 2), Y(y + hh / 2), w * sx, hh * sx); label(name, x, y + hh / 2 + 6); if (sub) { ctx.fillStyle = "#9ca3af"; ctx.font = "11px -apple-system, sans-serif"; ctx.textAlign = "center"; ctx.fillText(sub, X(x), Y(y) + 4); } };
        const label = (name, x, y, dy = 0) => { const s = name === selName; ctx.font = (s ? "bold " : "") + "13px -apple-system, sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = s ? "#fbbf24" : "#e5e7eb"; ctx.fillText(name, X(x), Y(y) + dy);
          if (COL[name]) { const w = ctx.measureText(name).width; ctx.fillStyle = COL[name]; ctx.beginPath(); ctx.arc(X(x) - w / 2 - 8, Y(y) + dy - 4, 4.5, 0, 2 * Math.PI); ctx.fill(); } };
        const lens = (x, y, vertical, name) => { ctx.fillStyle = "rgba(147,197,253,0.55)"; ctx.strokeStyle = name === selName ? "#fbbf24" : "#cbd5e1"; ctx.lineWidth = 2; ctx.beginPath(); if (vertical) ctx.ellipse(X(x), Y(y), 4, 12.7 * sx, 0, 0, 2 * Math.PI); else ctx.ellipse(X(x), Y(y), 12.7 * sx, 4, 0, 0, 2 * Math.PI); ctx.fill(); ctx.stroke(); };
        const filt = (x, y, vertical, col) => { ctx.fillStyle = col; if (vertical) ctx.fillRect(X(x) - 3, Y(y + 12), 6, 24 * sx); else ctx.fillRect(X(x - 12), Y(y) - 3, 24 * sx, 6); };
        box(70, 400, 80, 30, "laser", "pulsed 640 nm"); label("fiber", 130, 345);
        ctx.fillStyle = "#64748b"; ctx.fillRect(X(160), Y(306), (40 + (S.dz) * 30) * sx, 12 * sx); label("collimator", 180, 318);
        filt(300, 300, true, "#84cc16"); label("clean-up filter", 300, 322);
        ctx.strokeStyle = "#e9d5ff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X(428), Y(288)); ctx.lineTo(X(452), Y(312)); ctx.stroke(); label("dichroic", 482, 300, 4);
        ctx.strokeStyle = "#86efac"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(X(440), Y(380), 12 * sx, 0, 2 * Math.PI); ctx.stroke(); label("objective", 440, 398); label("sample", 440, 425);
        filt(440, 250, false, "#2dd4bf"); label("long-pass", 488, 250, 4);
        ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X(428), Y(208)); ctx.lineTo(X(452), Y(232)); ctx.stroke();
        lens(520, 220, true, "pinhole lens"); label("pinhole lens", 520, 242);
        const phX = 700; ctx.fillStyle = "#cbd5e1"; ctx.fillRect(X(phX) - 3, Y(236), 6, 12 * sx); ctx.fillRect(X(phX) - 3, Y(216), 6, 12 * sx); label("pinhole", phX, 246);
        lens(760, 220, true, ""); ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 2; ctx.strokeRect(X(630), Y(230), 20 * sx, 20 * sx); ctx.beginPath(); ctx.moveTo(X(630), Y(210)); ctx.lineTo(X(650), Y(230)); ctx.stroke();
        filt(820, 220, true, "#22c55e"); filt(640, 160, false, "#22c55e"); label("band-pass", 820, 244);
        box(870, 220, 36, 26, "SPADs", ""); box(640, 105, 36, 26, "", "");
        box(760, 70, 110, 34, "TCSPC", "HydraHarp 400"); ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(870), Y(207)); ctx.lineTo(X(870), Y(70)); ctx.lineTo(X(815), Y(70)); ctx.moveTo(X(640), Y(92)); ctx.lineTo(X(640), Y(70)); ctx.lineTo(X(705), Y(70)); ctx.stroke();
        const pos = { laser: [70, 400, 50], fiber: [130, 350, 30], collimator: [180, 300, 30], "clean-up filter": [300, 300, 22], dichroic: [440, 300, 22], objective: [440, 380, 22], sample: [440, 420, 26],
          "long-pass": [440, 250, 20], "pinhole lens": [520, 220, 22], pinhole: [phX, 225, 22], "band-pass": [820, 220, 20], SPADs: [870, 220, 26], TCSPC: [760, 70, 60] };
        for (const n of lit) { const p = pos[n]; if (!p) continue; ctx.save(); ctx.strokeStyle = COL[n]; ctx.lineWidth = 3; ctx.shadowColor = COL[n]; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), p[2], 0, 2 * Math.PI); ctx.stroke(); ctx.restore(); }
        ctx.fillStyle = "#9ca3af"; ctx.font = "13px -apple-system, sans-serif"; ctx.textAlign = "right"; ctx.fillText("top view, drawn schematically (not to scale); parts from Chen et al. 2024", W - 10, Hc - 8);
        const role = (t, x, y) => { ctx.fillStyle = "#94a3b8"; ctx.font = "11px -apple-system, sans-serif"; ctx.textAlign = "center"; ctx.fillText(t, X(x), Y(y)); };
        role("pulses 40 million times a second", 70, 372); role("makes the beam parallel", 180, 286); role("passes only 640 nm", 300, 340); role("sends the laser up", 500, 318);
        role("the gold-coated coverslip", 440, 438); role("blocks the laser", 488, 236); role("focuses on the pinhole", 520, 202); role("keeps only the focus", 700, 202); role("count single photons", 870, 196); role("times each photon", 760, 46);
        if (o) {
          const P = (x, y) => [X(x), Y(y)], at = { laser: P(70, 400), fiber: P(130, 350), coll: P(180, 300), obj: P(440, 380), sample: P(440, 420), lens: P(520, 220), ph: P(700, 225), bp: P(820, 220), spad: P(870, 220), tc: P(760, 70) };
          const FORM = [
            { title: "STEP 1 · a parallel beam that fills the objective", lines: [
              { tpl: "{D} = 4 · {lam} · {fc} / (π · {mfd}) = " + fmt(o.B.Dformula, 2) + " mm", syms: { D: { t: "D" }, lam: { t: "λ", c: COL.laser, to: at.laser }, fc: { t: "f", sub: "c", c: COL.collimator, to: at.coll }, mfd: { t: "MFD", c: COL.fiber, to: at.fiber } } },
              { tpl: "{F} = (D/2) / ({NA} · {fo}) = " + fmt(o.F, 2) + (o.F >= 1 ? "  ✓ filled" : "  (needs ≥ 1)"), syms: { F: { t: "F" }, NA: { t: "NA", c: COL.objective, to: at.obj }, fo: { t: "f", sub: "obj", c: COL.objective } } }], point: [180, 300, "move the collimator"] },
            { title: "STEP 2 · the pinhole on the focused fluorescence", lines: [
              { tpl: "{M} = {fl} / {fo} = 180 / 1.8 = 100", syms: { M: { t: "M" }, fl: { t: "f", sub: "L", c: COL["pinhole lens"], to: at.lens }, fo: { t: "f", sub: "obj", c: COL.objective, to: at.obj } } },
              { tpl: "{eta} = share of the spot inside the pinhole = " + fmt(100 * o.det, 1) + " %", syms: { eta: { t: "η", c: COL.pinhole, to: at.ph } } }], point: [700, 225, "move the pinhole"] },
            { title: "STEP 3 · the pinhole in Airy units", lines: [
              { tpl: "{AU} = {d} / (1.22 · {le} · M / {NA}) = " + fmt(o.AU, 2), syms: { AU: { t: "AU" }, d: { t: "d", sub: "ph", c: COL.pinhole, to: at.ph }, le: { t: "λ", sub: "em", c: COL["band-pass"], to: at.bp }, NA: { t: "NA", c: COL.objective, to: at.obj } } }], point: [700, 225, "pinhole size: Parts menu"] },
            { title: "STEP 4 · photons per laser pulse", lines: [
              { tpl: "{mu} = {R} / {f} = " + fmt(o.R / 1000, 0) + " kcps / 40 MHz = " + fmt(100 * o.mu, 2) + " %", syms: { mu: { t: "μ" }, R: { t: "R", c: COL.SPADs, to: at.spad }, f: { t: "f", sub: "rep", c: COL.laser, to: at.laser } } }], point: [70, 400, "laser power: Parts menu"] },
            { title: "STEP 5 · lifetime → height", lines: [
              { tpl: "{tr} = 1 / (1 − φ + φ · {S})", syms: { tr: { t: "τ/τ₀", c: COL.TCSPC, to: at.tc }, S: { t: "S(h)", c: COL.sample, to: at.sample } } },
              { tpl: "{sh} = {st} / |dτ/dh| = " + fmt(sigH(50), 2) + " nm at 50 nm", syms: { sh: { t: "σ", sub: "h" }, st: { t: "σ", sub: "τ", c: COL.TCSPC } } }], point: [760, 70, "photons: Parts; then scan"] }];
          const F = FORM[st.step];
          OL.ov.draw(ctx, 14, cv.height - 34, F.lines, { title: F.title, size: 15, anchor: "bl" });
          if (!demoOn) OL.ov.pointer(ctx, X(F.point[0]) - 6, Y(F.point[1]) - 6, F.point[2]);
        }
      }
      const HOT = "#fb923c";
      function axes(c, W, H, l, b, t, r, xl, yl) { c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.beginPath(); c.moveTo(l, t); c.lineTo(l, b); c.lineTo(r, b); c.stroke(); c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(xl, (l + r) / 2, H - 4); c.save(); c.translate(10, (t + b) / 2); c.rotate(-Math.PI / 2); c.fillText(yl, 0, 0); c.restore(); }
      function drawViews(o) {
        if (!o) return;
        // 1. the pupil, filled by the beam
        { const c = pupCv.getContext("2d"), W = 220, cx = 110, R = 70, sc = R / o.rp; c.clearRect(0, 0, W, W); c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, W);
          const g2 = c.createRadialGradient(cx, cx, 0, cx, cx, Math.min(108, o.B.W * sc * 1.6)); g2.addColorStop(0, "rgba(248,113,113,0.95)"); g2.addColorStop(0.62, "rgba(248,113,113,0.3)"); g2.addColorStop(1, "rgba(248,113,113,0)"); c.fillStyle = g2; c.fillRect(0, 0, W, W);
          c.strokeStyle = vz.has("pupil") ? HOT : "#e2e8f0"; c.lineWidth = vz.has("pupil") ? 4 : 2; c.beginPath(); c.arc(cx, cx, R, 0, 2 * Math.PI); c.stroke();
          c.strokeStyle = vz.has("beam") ? HOT : "rgba(248,113,113,0.9)"; c.lineWidth = vz.has("beam") ? 3 : 1.5; c.setLineDash([4, 3]); c.beginPath(); c.arc(cx, cx, Math.min(105, o.B.W * sc), 0, 2 * Math.PI); c.stroke(); c.setLineDash([]);
          c.fillStyle = "#e2e8f0"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(`pupil ${fmt(2 * o.rp, 2)} mm (solid) · beam ${fmt(o.B.D, 2)} mm (dashed)`, cx, 14);
          const bw = Math.min(105, o.B.W * sc); OL.ov.draw(c, 6, W - 6, [{ tpl: "{F} = {W} / {rp} = " + fmt(o.F, 2), syms: { F: { t: "F" }, W: { t: "W", c: "#f87171", to: [cx + bw * 0.71, cx + bw * 0.71] }, rp: { t: "NA·f", sub: "obj", c: "#e2e8f0", to: [cx - R * 0.71, cx + R * 0.71] } } }], { anchor: "bl", size: 12 }); }
        // the focal spot, laterally
        { const c = spotCv.getContext("2d"), W = 300, H = 200, l = 30, b = H - 24, t = 12, r = W - 10; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); axes(c, W, H, l, b, t, r, "distance from the focus centre (nm)", "intensity");
          const X = x => l + (r - l) * (x + 600) / 1200, F = o.F, I0 = debye(NA, N1, LEX, F, 0, 0), U0 = debye(NA, N1, LEX, 1e9, 0, 0);
          const curve = (f, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i <= 120; i++) { const x = -600 + 10 * i, y = b - (b - t) * f(Math.abs(x)); i ? c.lineTo(X(x), y) : c.moveTo(X(x), y); } c.stroke(); };
          curve(x => debye(NA, N1, LEX, 1e9, x, 0) / U0, "#94a3b8", 1.5); curve(x => debye(NA, N1, LEX, F, x, 0) / I0, vz.has("spot") ? HOT : "#e0457b", vz.has("spot") ? 3 : 2);
          c.fillStyle = "#5d6675"; c.textAlign = "center"; for (const x of [-500, -250, 0, 250, 500]) c.fillText(String(x), X(x), b + 12);
          c.textAlign = "left"; c.fillStyle = "#e0457b"; c.fillText(`your focus: FWHM ${fmt(o.lat, 0)} nm`, l + 6, t + 10); c.fillStyle = "#64748b"; c.fillText(`evenly filled pupil: ${fmt(o.latU, 0)} nm`, l + 6, t + 24);
          if (vz.has("spot")) { const y = b - (b - t) / 2; c.strokeStyle = HOT; c.lineWidth = 2; c.beginPath(); c.moveTo(X(-o.lat / 2), y); c.lineTo(X(o.lat / 2), y); c.stroke(); }
          OL.ov.draw(c, r, t + 32, [{ tpl: "{dx} = 0.51 · {lam} / {NA} = " + fmt(0.51 * LEX / NA, 0) + " nm", syms: { dx: { t: "Δx", c: "#e0457b", to: [X(o.lat / 2), b - (b - t) / 2], label: "half height" }, lam: { t: "λ", c: "#e0457b" }, NA: { t: "NA", c: "#2e9d5b" } } }], { anchor: "tr", size: 12, dark: false }); }
        // 2. the pinhole plane
        { const c = phCv.getContext("2d"), W = 220, cx = 110, span = 120, sc = W / span;     // ±60 µm at the pinhole
          const im = c.createImageData(W, W), I00 = o.Iat(0);
          for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const rr = Math.hypot(x - cx, y - cx) / sc / o.M * 1000, v = Math.pow(o.Iat(rr) / I00, 0.35), p = 4 * (y * W + x); im.data[p] = 30 + 40 * v; im.data[p + 1] = 40 + 200 * v; im.data[p + 2] = 50 + 90 * v; im.data[p + 3] = 255; }
          c.putImageData(im, 0, 0);
          c.strokeStyle = vz.has("phspot") || vz.has("airy") ? HOT : "#fde68a"; c.lineWidth = vz.has("phspot") || vz.has("airy") ? 3 : 2; c.beginPath(); c.arc(cx + S.phx * sc, cx - S.phy * sc, S.ph / 2 * sc, 0, 2 * Math.PI); c.stroke();
          if (vz.has("airy")) { c.strokeStyle = "#f472b6"; c.lineWidth = 2; c.setLineDash([4, 3]); c.beginPath(); c.arc(cx, cx, 1.22 * LEM / NA * o.M / 1000 / 2 * sc, 0, 2 * Math.PI); c.stroke(); c.setLineDash([]); c.fillStyle = "#f9a8d4"; c.font = "bold 11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("1 Airy unit (dashed)", cx, W - 20); }
          const rAU = 1.22 * LEM / NA * o.M / 1000 / 2 * sc; c.strokeStyle = "#f472b6"; c.lineWidth = 1.5; c.setLineDash([4, 3]); c.beginPath(); c.arc(cx, cx, rAU, 0, 2 * Math.PI); c.stroke(); c.setLineDash([]);
          c.fillStyle = "#e5e7eb"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(`pinhole plane ±60 µm · passes ${fmt(100 * o.det, 1)}%`, cx, 13);
          OL.ov.draw(c, 4, W - 4, [{ tpl: "{AU} = {d} / {one} = " + fmt(o.AU, 2), syms: { AU: { t: "AU" }, d: { t: "d", sub: "ph", c: "#fde68a", to: [cx + S.phx * sc + S.ph / 2 * sc * 0.71, cx - S.phy * sc - S.ph / 2 * sc * 0.71] }, one: { t: "1 AU", c: "#f472b6", to: [cx - rAU * 0.71, cx + rAU * 0.71] } } }], { anchor: "bl", size: 12 }); }
        // the axial section
        { const c = axCv.getContext("2d"), W = 300, H = 220, l = 30, b = H - 26, t = 14, r = W - 10; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); axes(c, W, H, l, b, t, r, "height z (nm)", "relative signal");
          const X = z => l + (r - l) * (z + 1500) / 3000, mx = a => Math.max(...a), on = vz.has("axial");
          c.fillStyle = "rgba(47,127,193,0.10)"; c.fillRect(X(-500), t, X(500) - X(-500), b - t);
          const plot = (arr, col, w) => { const m = mx(arr); c.strokeStyle = col; c.lineWidth = w; c.beginPath(); arr.forEach((v, i) => { const x = X(zGrid[i]), y = b - (b - t) * v / m; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); };
          plot(o.exAx, "#f87171", 1.5); plot(o.eta, "#22c55e", 1.5); plot(o.conf, on ? HOT : "#1d4ed8", on ? 3.5 : 2.5);
          c.fillStyle = "#5d6675"; c.textAlign = "center"; for (const z of [-1500, -750, 0, 750, 1500]) c.fillText(String(z), X(z), b + 12);
          { const m3 = Math.max(...o.conf), k = o.conf.findIndex(v => v >= m3 / 2), xh = X(zGrid[Math.max(0, k)]), yh = b - (b - t) * 0.5; OL.ov.draw(c, r, b - 40, [{ tpl: "{Ic} = {Ie} · {eta}", syms: { Ic: { t: "I", sub: "conf", c: "#1d4ed8", to: [xh, yh], label: "FWHM " + fmt(o.axFW, 0) + " nm" }, Ie: { t: "I", sub: "ex", c: "#ef4444", to: [X(0), t + 2] }, eta: { t: "η(z)", c: "#16a34a", to: [X(900), b - (b - t) * o.eta[48] / Math.max(...o.eta)] } } }], { anchor: "br", size: 12, dark: false }); }
          c.textAlign = "left"; c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#f87171"; c.fillText("excitation", l + 4, t + 10); c.fillStyle = "#16a34a"; c.fillText("pinhole share", l + 4, t + 23); c.fillStyle = "#1d4ed8"; c.fillText(`confocal: ${fmt(o.axFW, 0)} nm`, l + 4, t + 36); c.fillStyle = "#64748b"; c.fillText("blue band: 1 µm", r - 70, t + 10); }
        // 3. photons in time
        { const c = tcCv.getContext("2d"), W = 420, H = 240, l = 36, b = H - 26, t = 14, r = W - 10; c.clearRect(0, 0, W, H); c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
          const tau = S.tau0 * tauRel(50), n = histN === null ? S.N * 10 : histN, a = arrivals(tau, n, 77), ref = arrivals(S.tau0, n, 78), m = Math.max(...a.bins, ...ref.bins, 1);
          const X = i => l + (r - l) * i / 196, Y = v => b - (b - t) * Math.log10(1 + v) / Math.log10(1 + m);
          c.fillStyle = "rgba(148,163,184,0.35)"; ref.bins.forEach((v, i) => c.fillRect(X(i), Y(v), (r - l) / 196, b - Y(v)));
          c.fillStyle = vz.has("hist") ? HOT : "#5eead4"; a.bins.forEach((v, i) => c.fillRect(X(i), Y(v), Math.max(1, (r - l) / 196 - 0.5), b - Y(v)));
          c.strokeStyle = "#475569"; c.beginPath(); c.moveTo(l, b); c.lineTo(r, b); c.stroke(); c.fillStyle = "#94a3b8"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center";
          for (let ns = 0; ns <= 12; ns += 2) c.fillText(ns + " ns", X(ns / 0.064), b + 13);
          c.textAlign = "left"; c.fillStyle = "#e2e8f0"; c.fillText(`${n} photons at 50 nm above gold: τ = ${fmt(a.tauHat, 2)} ns (teal)`, l + 4, t + 6); c.fillStyle = "#94a3b8"; c.fillText(`on plain glass: τ₀ = ${fmt(ref.tauHat, 2)} ns (grey); log scale`, l + 4, t + 20);
          if (vz.has("rate")) { c.fillStyle = HOT; c.font = "bold 12px -apple-system, sans-serif"; c.fillText(`${fmt(100 * o.mu, 2)}% of the 40 MHz pulses bring a photon`, l + 4, t + 36); }
          { const bi = Math.round((1 + a.tauHat) / 0.064); OL.ov.draw(c, r, t + 40, [{ tpl: "{tau} = ⟨t⟩ − t₀ = " + fmt(a.tauHat, 2) + " ns", syms: { tau: { t: "τ", c: "#5eead4", to: [X(bi), Y(a.bins[bi] || 1)], label: "1/e of the peak" } } }, { tpl: "{st} = τ / √N = " + fmt(a.tauHat / Math.sqrt(n) * 1000, 0) + " ps", syms: { st: { t: "σ", sub: "τ", c: "#fde68a" } } }], { anchor: "tr", size: 12 }); }
          c.save(); c.translate(12, (t + b) / 2); c.rotate(-Math.PI / 2); c.fillStyle = "#94a3b8"; c.textAlign = "center"; c.fillText("photons per 64 ps (log)", 0, 0); c.restore(); c.textAlign = "center"; c.fillText("time after the laser pulse", (l + r) / 2, H - 2); }
        // 4. the MIET curve
        { const c = calCv.getContext("2d"), W = 420, H = 260, l = 40, b = H - 28, t = 14, r = W - 12; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); axes(c, W, H, l, b, t, r, "height above the gold h (nm)", "τ / τ₀");
          const cu = miet(), X = z => l + (r - l) * z / 200, Y = v => b - (b - t) * v / 1.05, on = vz.has("curve");
          c.strokeStyle = on ? HOT : "#2F7FC1"; c.lineWidth = on ? 3.5 : 2; c.beginPath(); cu.z.forEach((z, i) => i ? c.lineTo(X(z), Y(cu.t[i])) : c.moveTo(X(z), Y(cu.t[i]))); c.stroke();
          c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (const z of [0, 50, 100, 150, 200]) c.fillText(String(z), X(z), b + 13); c.textAlign = "right"; for (const v of [0, 0.5, 1]) c.fillText(v.toFixed(1), l - 4, Y(v) + 4);
          const t50 = tauRel(50), sh = sigH(50);
          c.strokeStyle = "rgba(232,135,30,0.7)"; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(X(50), b); c.lineTo(X(50), Y(t50)); c.lineTo(l, Y(t50)); c.stroke(); c.setLineDash([]);
          c.fillStyle = "#E8871E"; c.beginPath(); c.arc(X(50), Y(t50), 6, 0, 2 * Math.PI); c.fill();
          if (vz.has("sigh")) { c.strokeStyle = HOT; c.lineWidth = 4; c.beginPath(); c.moveTo(X(50 - sh), Y(t50)); c.lineTo(X(50 + sh), Y(t50)); c.stroke(); c.fillStyle = HOT; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(`±${fmt(sh, 2)} nm`, X(50 + sh) + 6, Y(t50) + 4); }
          c.fillStyle = "#2b4a6f"; c.textAlign = "left"; c.font = "11px -apple-system, sans-serif"; c.fillText("10 nm gold + 10 nm silica, 690 nm, φ = 0.8, random orientation", l + 6, t + 6);
          OL.ov.draw(c, r, b - 8, [{ tpl: "{tr} = 1 / (1 − φ + φ · S(h)) = " + fmt(t50, 3), syms: { tr: { t: "τ/τ₀", c: "#E8871E", to: [X(50), Y(t50)] } } }, { tpl: "at {hh}", syms: { hh: { t: "h = 50 nm", c: "#2F7FC1", to: [X(50), b] } } }], { anchor: "br", size: 12, dark: false }); }
        drawImages();
      }
      const turbo = v => { v = Math.max(0, Math.min(1, v)); const c = [[48, 18, 59], [70, 107, 227], [41, 187, 236], [49, 241, 152], [164, 252, 60], [237, 208, 58], [251, 128, 34], [180, 34, 4]]; const p = v * (c.length - 1), i = Math.min(c.length - 2, Math.floor(p)), f = p - i; return c[i].map((x, k) => Math.round(x + f * (c[i + 1][k] - x))); };
      function drawImages() {
        if (!meas) return;
        const put = (cvx, arr, lo, hi, title) => { const c = cvx.getContext("2d"), W = cvx.width, im = c.createImageData(NPX, NPX);
          for (let p = 0; p < NPX * NPX; p++) { const row = Math.floor(p / NPX), v = arr[p], show = isFinite(v) && row < scanRow; const col = show ? turbo((v - lo) / (hi - lo)) : [12, 16, 24]; im.data[4 * p] = col[0]; im.data[4 * p + 1] = col[1]; im.data[4 * p + 2] = col[2]; im.data[4 * p + 3] = 255; }
          const tmp = document.createElement("canvas"); tmp.width = NPX; tmp.height = NPX; tmp.getContext("2d").putImageData(im, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(tmp, 0, 0, W, W);
          c.fillStyle = "#fff"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(title, 6, 14); c.fillRect(8, W - 10, W * 2 / FOVc, 3); c.fillText("2 µm", 8, W - 14); };
        const full = scanRow; scanRow = Infinity; put(imgH, truth, 0, 100, "true height 0-100 nm"); scanRow = full;
        put(imgT, meas.tau, S.tau0 * tauRel(0), S.tau0 * tauRel(100), `lifetime ${fmt(S.tau0 * tauRel(0), 1)}-${fmt(S.tau0 * tauRel(100), 1)} ns`); put(imgM, meas.hgt, 0, 100, "measured height 0-100 nm");
        const c = prof.getContext("2d"), W = 620, H = 170, l = 40, b = H - 24, t = 12, r = W - 10, row = Math.floor(NPX / 2) + 3; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); axes(c, W, H, l, b, t, r, "position along the row (µm)", "height (nm)");
        const X = j => l + (r - l) * j / (NPX - 1), Y = v => b - (b - t) * v / 100;
        c.fillStyle = "#5d6675"; c.textAlign = "right"; for (const v of [0, 50, 100]) c.fillText(String(v), l - 4, Y(v) + 4);
        c.strokeStyle = "#1d4ed8"; c.lineWidth = 2; c.beginPath(); let pen = false; for (let j = 0; j < NPX; j++) { const v = truth[row * NPX + j]; if (!isFinite(v)) { pen = false; continue; } pen ? c.lineTo(X(j), Y(v)) : c.moveTo(X(j), Y(v)); pen = true; } c.stroke();
        if (row < scanRow) { c.fillStyle = "#e0457b"; for (let j = 0; j < NPX; j++) { const v = meas.hgt[row * NPX + j]; if (isFinite(v)) { c.beginPath(); c.arc(X(j), Y(v), 2.6, 0, 2 * Math.PI); c.fill(); } } }
        c.textAlign = "left"; c.fillStyle = "#1d4ed8"; c.fillText("true height", l + 6, t + 8); c.fillStyle = "#e0457b"; c.fillText(`measured, ${S.N} photons per pixel`, l + 90, t + 8);
        let n = 0, s2 = 0; for (let p = 0; p < NPX * NPX; p++) if (isFinite(truth[p]) && Math.floor(p / NPX) < scanRow) { n++; s2 += (meas.hgt[p] - truth[p]) ** 2; }
        note5.innerHTML = n ? `Across the cell the measured heights differ from the true ones by <b>${fmt(Math.sqrt(s2 / n), 2)} nm</b> (root mean square), against σ<sub>h</sub> = ${fmt(sigH(50), 2)} nm predicted at 50 nm, and σ<sub>h</sub> = ${fmt(sigH(90), 2)} nm at 90 nm: the error grows where the MIET curve gets flatter, at the cell's edge where the membrane rises. The membrane is made up for this simulation: about 55 nm above the gold, with close contacts down to about 15-25 nm.` : "";
      }

      // ------------------------------------------------------------ demonstration: scanning the cell
      function runDemo() {
        const saved = { ...S }, savedStep = st.step;
        Object.assign(S, { coll: 4, dz: 0, phx: 0, phy: 0, ph: 100, power: 10, N: Math.max(S.N, 1000) }); st.step = 4; demoOn = true; measure();
        const seg = (dur, caption, at) => ({ dur, caption, at });
        const segs = [
          seg(4000, "<b>The pulsed laser fires 40 million times per second.</b> The focus sits on the cell's lower membrane, and the dye there is excited by each pulse.", () => { scanRow = 0; histN = 0; }),
          seg(6000, "<b>Each detected photon is timed against its laser pulse</b> (the HydraHarp 400 resolves 16 ps), and the times pile up into the decay histogram.", u => { histN = Math.round(20 + u * u * S.N * 10); }),
          seg(4000, "<b>Near the gold the dye hands energy to the metal,</b> so it decays faster than on glass (grey): the lifetime shrinks with the height.", () => { histN = S.N * 10; }),
          seg(8000, "<b>Line by line,</b> the scan collects one lifetime per pixel; the MIET curve turns each lifetime into a height.", u => { scanRow = Math.floor(u * NPX); }),
          seg(5000, `<b>The close contacts appear as dark spots</b> at 15-25 nm in the measured height image. With ${S.N} photons per pixel the height is precise to about ${fmt(sigH(50), 1)} nm.`, () => { scanRow = NPX; })];
        OL.formulas.demo(segs, { title: "a MIET measurement", host: main.querySelectorAll(".fpanel")[4], onTick: () => update(true),
          onEnd: keep => { demoOn = false; scanRow = Infinity; histN = null; if (!keep) { Object.assign(S, saved); st.step = savedStep; } else st.scanned = true; syncSelects(); measure(); update(); } });
      }

      // ------------------------------------------------------------ page
      const SEL = {}, ctl = (label, opts, v, f, key) => { const e = sel(opts, v, x => { f(x); update(); }); if (key) SEL[key] = e; return h("label", {}, label, e); };
      const syncSelects = () => { for (const [k, e] of Object.entries(SEL)) e.value = String(S[k]); };
      const PN = OL.formulas.panel;
      const partsRows = [
        ["pulsed diode laser", "PicoQuant LDH-D-C 640: 640 nm, 50 ps pulses, 40 MHz", { src: "chen2024_ecad_miet.txt", text: "A pulsed diode laser (λexc = 640 nm, LDH-D-C 640, PicoQuant), which has a pulse width of 50 ps FWHM and repetition rate of 40 MHz" }],
        ["clean-up filter", "Semrock LD01-640/8", { src: "chen2024_ecad_miet.txt", text: "a clean-up filter (LD01-640/8 Semrock)" }],
        ["collimator", "Olympus 4× objective, giving a 12 mm beam", { src: "chen2024_ecad_miet.txt", text: "A beam of 12 mm diameter, which was collimated from an infinity-corrected 4× objective" }],
        ["dichroic", "Semrock Di01-R405/488/561/635", { src: "chen2024_ecad_miet.txt", text: "a dichroic mirror (Di01-R405/488/561/635, Semrock)" }],
        ["objective", "Olympus UApoN 100×, oil, NA 1.49", { src: "chen2024_ecad_miet.txt", text: "a high numerical aperture objective (UApoN 100X, oil, 1.49 N.A., Olympus)" }],
        ["pinhole", "100 µm", { src: "chen2024_ecad_miet.txt", text: "The emission light was focused into a pinhole of 100 μm diameter" }],
        ["filters", "Semrock BLP01-647R-25 long-pass; Semrock BrightLine HC692/40 band-pass", { src: "chen2024_ecad_miet.txt", text: "a long-pass filter (BLP01-647R-25, Semrock) and two band-pass filters (Brightline HC692/40, Semrock)" }],
        ["detectors", "two PicoQuant τ-SPAD single-photon avalanche diodes", { src: "chen2024_ecad_miet.txt", text: "refocused onto two avalanche photodiodes" }],
        ["TCSPC", "PicoQuant HydraHarp 400, 16 ps", { src: "chen2024_ecad_miet.txt", text: "a multi-channel picosecond event timer (Hydraharp 400, PicoQuant) with 16 ps time resolution" }],
        ["substrate", "10 nm gold film + 10 nm silica spacer on glass", { src: "chen2024_ecad_miet.txt", text: "a substrate consisting of a 10 nm gold film and a 10 nm silica spacer" }]];
      const PARTQ = partsRows.map(r => r[2]);
      const partsCard = h("details", { class: "part", open: "" }, h("summary", {}, "Parts: choose them here"),
        h("div", { class: "partsgrid" },
          ctl("collimator", Object.entries(COLL).map(([k, c]) => [k, c.name]), S.coll, v => { S.coll = +v; }, "coll"),
          ctl("fiber mode field diameter", [[3.0, "3.0 µm"], [4.0, "4.0 µm"], [5.0, "5.0 µm"]], S.mfd, v => { S.mfd = +v; }, "mfd"),
          ctl("pinhole", [[30, "30 µm"], [50, "50 µm"], [100, "100 µm (the paper)"], [150, "150 µm"]], S.ph, v => { S.ph = +v; }, "ph"),
          ctl("laser power at the sample", [[1, "1 µW"], [3, "3 µW"], [10, "10 µW"], [20, "20 µW"], [50, "50 µW"]], S.power, v => { S.power = +v; }, "power"),
          ctl("photons per pixel", [[100, "100"], [300, "300"], [1000, "1,000"], [3000, "3,000"], [10000, "10,000"]], S.N, v => { S.N = +v; measure(); }, "N"),
          ctl("free lifetime τ₀ (measured on glass)", [[1.8, "1.8 ns"], [3.1, "3.1 ns (GFP, Hauke et al. 2023)"], [4.0, "4.0 ns"]], S.tau0, v => { S.tau0 = +v; measure(); }, "tau0"),
          ctl("instrument response (laser + detector)", [[100, "100 ps"], [300, "300 ps"], [500, "500 ps"]], S.irf, v => { S.irf = +v; measure(); }, "irf")),
        h("details", { class: "part" }, h("summary", {}, "The real parts, from the Methods of Chen, Karedla & Enderlein 2024"),
          h("p", { class: "note", style: "max-width:none" }, "How to read a Methods section as a parts list: every part comes with its maker and part number, and you can look up its data sheet. Each line below quotes the paper word for word."),
          h("div", { html: `<table class="tbl small">${partsRows.map((r, i) => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td class="note">“${PARTQ[i].text}”</td></tr>`).join("")}</table>` })));
      const scanBtn = h("button", { class: "btn primary", onclick: () => { st.scanned = true; scanRow = Infinity; measure(); update(); } }, "scan the cell");
      main.append(h("h1", {}, "On the table 3: MIET"),
        h("p", {}, "A confocal fluorescence-lifetime microscope on a gold-coated coverslip, built from the parts that Chen, Karedla and Enderlein list in their Methods (2024). Near the gold a dye's lifetime gets shorter, so the lifetime tells its height. Click the collimator or the pinhole on the table to get their knobs."),
        h("div", { class: "tblbar" }, g, h("button", { class: "btn demo", onclick: () => runDemo() }, "▶ demonstrate: a MIET measurement")), cv, knobs, stepBox, partsCard,
        PN("1 · Filling the objective", "The laser beam in the objective's back aperture (left) and the focus it makes in the sample (right).", [h("div", { class: "row" }, pupCv, spotCv), note1], fb.el("pupil")),
        PN("2 · The pinhole", "The image of the fluorescence at the pinhole (left) and how the pinhole cuts the out-of-focus light (right).", [h("div", { class: "row" }, phCv, axCv), note2], fb.el("pin")),
        PN("3 · Photons in time (TCSPC)", "The arrival times of the photons after each laser pulse, on a log scale.", [tcCv, note3], fb.el("tc")),
        PN("4 · From lifetime to height", "The MIET curve for the paper's substrate: the lifetime rises with the height above the gold.", [calCv], fb.el("cal")),
        OL.formulas.panel("5 · The T cell's lower membrane", "True height, measured lifetime and measured height for every pixel, and one row across the cell.", [h("div", { class: "row" }, imgH, imgT, imgM), prof, h("div", { class: "controls" }, scanBtn), note5], h("div", { class: "note" }, "The height of every pixel comes from its lifetime through the MIET curve of panel 4; its precision follows the card “How precisely the height is measured”.")));

      function knobPanel() {
        knobs.innerHTML = "";
        const btn = (t, f) => h("button", { class: "btn", onclick: () => { f(); update(); } }, t);
        if (selName === "collimator") knobs.append(h("span", {}, `collimator: ${fmt(S.dz, 2)} mm from its focal point  `), btn("−0.5", () => S.dz -= 0.5), btn("−0.05", () => S.dz -= 0.05), btn("−0.01", () => S.dz -= 0.01), btn("+0.01", () => S.dz += 0.01), btn("+0.05", () => S.dz += 0.05), btn("+0.5", () => S.dz += 0.5));
        else if (selName === "pinhole") knobs.append(h("span", {}, `pinhole stage: x ${S.phx} µm, y ${S.phy} µm  `), btn("x −5", () => S.phx -= 5), btn("x −1", () => S.phx -= 1), btn("x +1", () => S.phx += 1), btn("x +5", () => S.phx += 5), btn("y −5", () => S.phy -= 5), btn("y −1", () => S.phy -= 1), btn("y +1", () => S.phy += 1), btn("y +5", () => S.phy += 5));
        else knobs.append(h("span", { class: "note" }, "Click the collimator or the pinhole on the table to get its knobs."));
      }
      const toMm = e => { const r = cv.getBoundingClientRect(), sx = cv.width / 900; return [(e.clientX - r.left) * cv.width / r.width / sx, (cv.height - (e.clientY - r.top) * cv.height / r.height) / sx]; };
      const PARTS = [["laser", 70, 400], ["fiber", 130, 350], ["collimator", 180, 300], ["clean-up filter", 300, 300], ["dichroic", 440, 300], ["objective", 440, 380], ["sample", 440, 420], ["long-pass", 440, 250], ["pinhole lens", 520, 220], ["pinhole", 700, 225], ["band-pass", 820, 220], ["SPADs", 870, 220], ["TCSPC", 760, 70]];
      const nearest = (x, y) => PARTS.map(([n, px, py]) => ({ n, d: Math.hypot(px - x, py - y) })).sort((a, b) => a.d - b.d)[0];
      cv.addEventListener("mousemove", e => { const [x, y] = toMm(e), n = nearest(x, y); fb.select(n && n.d < 30 ? n.n : selName); });
      cv.addEventListener("mouseleave", () => fb.select(selName));
      cv.addEventListener("mousedown", e => { const [x, y] = toMm(e), n = nearest(x, y); if (n && n.d < 30 && ["collimator", "pinhole"].includes(n.n)) { selName = n.n; update(); } });

      function update(light) {
        const o = calc(); cur = o;
        if (!demoOn && steps[st.step].ok(o)) st.done[st.step] = true;
        drawTable(); drawViews(o);
        note1.innerHTML = `Fill factor F = ${fmt(o.F, 2)}: ${o.F >= 1 ? "the pupil is filled." : "the beam is narrower than the pupil."}`;
        note2.innerHTML = `${S.ph} µm = ${fmt(o.AU, 2)} Airy units; it passes ${fmt(100 * o.det, 1)}% of the in-focus light.`;
        note3.innerHTML = `Count rate ${fmt(o.R / 1000, 0)} kcps at ${S.power} µW: ${fmt(100 * o.mu, 2)}% of the pulses bring a photon ${o.R > 500e3 ? "<span class='noc'>(more than the paper's 500 kcps)</span>" : o.R < 100e3 ? "<span class='noc'>(less than the paper's 100 kcps)</span>" : "<span class='okc'>✓ in the paper's range</span>"}.`;
        if (light) return;
        knobPanel();
        const s = steps[st.step];
        stepBox.innerHTML = ""; stepBox.append(h("h3", {}, s.title), ...(s.guide ? [["What happens", s.guide.what], ["Why", s.guide.why], ["Do this", s.guide.doit], ["You will see", s.guide.see]].map(([k, v]) => h("div", { class: "guide-row" }, h("div", { class: "guide-k" }, k), h("div", { class: "guide-v", html: v }))) : s.text.map(t => h("p", {}, t))), h("div", { class: "controls" },
          h("button", { class: "btn", onclick: () => { if (st.step > 0) { st.step--; update(); } } }, "◀ previous step"),
          h("span", { class: st.done[st.step] ? "okc" : "noc" }, st.done[st.step] ? "✓ done" : "not yet"),
          h("button", { class: "btn", onclick: () => { if (st.step < steps.length - 1) { st.step++; update(); } } }, "next step ▶")));
        g.update(); fb.select(selName); fb.render(cards(o));
      }
      let pulseT = 0; const pulse = () => { if (cur) drawTable(); pulseT = setTimeout(pulse, 160); }; pulse(); OL.cleanup.push(() => clearTimeout(pulseT));
      measure(); update();
      OL.test = { S, st, steps, update, calc, debye, fwhmOf, tauRel, heightOf, sigH, sigTau, arrivals, measure, runDemo, get meas() { return meas; }, truth, get vz() { return vz; } };
    } });
})();
