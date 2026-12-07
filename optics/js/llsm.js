// Optics Lab build 10: light sheets - Gaussian, Bessel and a lattice-like pupil, dithered sideways as in lattice
// light-sheet microscopy. The sheet's cross-section is computed from its pupil: every pupil point is a plane wave
// (kx, kz, ky); dithering in x adds the intensities of the different kx, so I(z, y) = sum over kx of
// |sum over kz of exp(i (kz z + ky y))|^2.
(() => {
  const h = OL.h, { sel, goals, fmt } = OL.ui;
  const add = def => { const i = OL.pages.findIndex(p => p.id === "free"); OL.pages.splice(i < 0 ? OL.pages.length : i, 0, def); };

  function sheet(kind, o) {
    const n = 1.33, k = 2 * Math.PI * n / (o.lam / 1000), k0 = 2 * Math.PI / (o.lam / 1000);   // per µm
    const kout = k0 * o.naOut, kin = k0 * o.naIn, kmid = (kout + kin) / 2;
    const pupil = [];                                            // [kx, kz] points
    const NX = 81, NZ = 161;
    if (kind === "gauss") {                                     // a Gaussian sheet: a line focus with a Gaussian spread in kz
      const kw = k0 * o.naG;
      for (let j = 0; j < NZ; j++) { const kz = (j / (NZ - 1) * 2 - 1) * 2.5 * kw; pupil.push([0, kz, Math.exp(-(kz * kz) / (kw * kw))]); }
    } else {
      for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
        const kx = (i / (NX - 1) * 2 - 1) * kout, kz = (j / (NZ - 1) * 2 - 1) * kout, r = Math.hypot(kx, kz);
        if (r < kin || r > kout) continue;
        if (kind === "lattice") {      // two vertical bands near the ring's inner edge, clipped by the ring (simplified square lattice)
          const w = 0.06 * kout; if (Math.abs(Math.abs(kx) - kin) > w) continue;
        }
        pupil.push([kx, kz, 1]);
      }
    }
    // group by kx (dithering adds intensities of different kx)
    const groups = new Map(); for (const [kx, kz, a] of pupil) { const key = kx.toFixed(4); if (!groups.has(key)) groups.set(key, []); groups.get(key).push([kx, kz, a]); }
    const ZN = 81, YN = 61, zMax = o.zSpan, yMax = o.ySpan, I = new Float64Array(ZN * YN);
    for (let yi = 0; yi < YN; yi++) {
      const y = (yi / (YN - 1) * 2 - 1) * yMax;
      for (const g of groups.values()) {
        const terms = g.map(([kx, kz, a]) => [kz, a, Math.sqrt(Math.max(0, k * k - kx * kx - kz * kz)) * y]);
        for (let zi = 0; zi < ZN; zi++) {
          const z = (zi / (ZN - 1) * 2 - 1) * zMax; let re = 0, im = 0;
          for (const [kz, a, ph] of terms) { const p = kz * z + ph; re += a * Math.cos(p); im += a * Math.sin(p); }
          I[yi * ZN + zi] += re * re + im * im;
        }
      }
    }
    return { I, ZN, YN, zMax, yMax, npupil: pupil.length };
  }
  function measures(S) {
    const { I, ZN, YN, zMax, yMax } = S, mid = (YN - 1) / 2;
    const prof = Array.from({ length: ZN }, (_, zi) => I[mid * ZN + zi]), pk = Math.max(...prof);
    let lo = (ZN - 1) / 2, hi = lo; while (lo > 0 && prof[lo] > pk / 2) lo--; while (hi < ZN - 1 && prof[hi] > pk / 2) hi++;
    const fwhm = (hi - lo) / (ZN - 1) * 2 * zMax;
    const tot = prof.reduce((a, b) => a + b, 0), core = prof.slice(lo, hi + 1).reduce((a, b) => a + b, 0);
    const axis = Array.from({ length: YN }, (_, yi) => I[yi * ZN + (ZN - 1) / 2]), am = axis[mid];
    let a = mid, b = mid; while (a > 0 && axis[a] > am / 2) a--; while (b < YN - 1 && axis[b] > am / 2) b++;
    const length = (b - a) / (YN - 1) * 2 * yMax;
    return { fwhm, outside: 1 - core / tot, length, prof };
  }

  add({ id: "llsm", title: "Build 10: Lattice light-sheet", sub: "thin, long sheets of light from a ring in the pupil",
    blurb: "A light sheet lights only the plane the camera looks at. A Gaussian sheet is thin or long, never both; a ring in the pupil gives a long Bessel beam with side lobes; a lattice keeps a thin sheet with less light in the side lobes. Dithering spreads it into a sheet.",
    build: (main, side) => {
      const st = { kind: "bessel", lam: 488, naOut: 0.55, naIn: 0.48, naG: 0.15, zSpan: 4, ySpan: 30, seen: {} };
      const map = h("canvas", { width: "560", height: "300" }), pr = h("canvas", { width: "380", height: "220" });
      const busy = h("span", { class: "note" });
      main.append(h("h1", {}, "Build 10: Lattice light-sheet"),
        h("p", {}, "Chen et al. (2014) explain the trade-off: \"there is a tradeoff between the thinness of the light sheet and its effective field of view in y\", and how the dithered mode works: \"we use a galvanometer (fig. S4) to oscillate the lattice pattern back and forth in x at an amplitude larger than the lattice period and a speed fast compared to the camera exposure time\"."),
        h("div", { class: "views" }, h("div", {}, h("div", { class: "vt" }, "the dithered sheet seen from the side: propagation y (across), thickness z (up)"), map),
          h("div", {}, h("div", { class: "vt" }, "thickness profile in the middle of the sheet"), pr)), busy);
      const g = goals([
        { text: "Gaussian: make the sheet thinner than 1.5 µm and see how short it becomes", ok: () => st.seen.gaussThin },
        { text: "Bessel: a long sheet (20 µm or more) with most light outside the central sheet", ok: () => st.seen.besselLobes },
        { text: "Lattice-like pupil: under 1.5 µm thick, 20 µm long, with less light outside the sheet than the Bessel beam", ok: () => st.seen.latticeWin },
      ]);
      const math = h("div", { class: "math" });
      const run = () => { busy.textContent = "calculating…"; setTimeout(compute, 20); };
      side.append(h("h3", {}, "Goals"), g, h("h3", {}, "Sheet"),
        h("div", { class: "controls col" },
          h("label", {}, "illumination", sel([["gauss", "Gaussian sheet"], ["bessel", "Bessel beam (ring), dithered"], ["lattice", "lattice-like pupil, dithered"]], "bessel", v => { st.kind = v; run(); })),
          h("label", {}, "outer NA of the ring", sel([[0.45, "0.45"], [0.55, "0.55"], [0.65, "0.65"]], 0.55, v => { st.naOut = +v; st.naIn = Math.min(st.naIn, st.naOut - 0.02); run(); })),
          h("label", {}, "inner NA of the ring", sel([[0.35, "0.35 (thick ring)"], [0.44, "0.44"], [0.48, "0.48"], [0.52, "0.52 (thin ring)"]], 0.48, v => { st.naIn = Math.min(+v, st.naOut - 0.02); run(); })),
          h("label", {}, "Gaussian NA", sel([[0.05, "0.05"], [0.1, "0.10"], [0.15, "0.15"], [0.25, "0.25"]], 0.15, v => { st.naG = +v; run(); })),
          h("label", {}, "laser", sel([[488, "488 nm"], [560, "560 nm"], [640, "640 nm"]], 488, v => { st.lam = +v; run(); }))),
        h("p", { class: "note" }, "The lattice-like pupil keeps two vertical bands near the inner edge of the ring, clipped by the ring: this lab's simplified version of the square lattice that Chen et al. (2014) describe as two wavevectors that \"become two vertical bands in the bound lattice, which are then clipped by the annulus to create four smaller vertical bands in the rear pupil\"."),
        h("h3", {}, "The math, with your numbers"), math);
      let last = {};
      function compute() {
        const S = sheet(st.kind, st), m = measures(S); last[st.kind] = m;
        // map
        const c = map.getContext("2d"), W = map.width, H = map.height, im = c.createImageData(S.YN, S.ZN);
        let mx = 0; for (const v of S.I) if (v > mx) mx = v;
        for (let yi = 0; yi < S.YN; yi++) for (let zi = 0; zi < S.ZN; zi++) {
          const v = Math.sqrt(S.I[yi * S.ZN + zi] / mx), col = PH.magma(v), p = 4 * ((S.ZN - 1 - zi) * S.YN + yi);
          im.data[p] = col[0]; im.data[p + 1] = col[1]; im.data[p + 2] = col[2]; im.data[p + 3] = 255;
        }
        const tmp = document.createElement("canvas"); tmp.width = S.YN; tmp.height = S.ZN; tmp.getContext("2d").putImageData(im, 0, 0);
        c.imageSmoothingEnabled = true; c.drawImage(tmp, 0, 0, W, H);
        c.fillStyle = "#fff"; c.font = "11px -apple-system, sans-serif"; c.fillText(`y: ±${S.yMax} µm`, 8, H - 8); c.fillText(`z: ±${S.zMax} µm`, 8, 16);
        // profile
        const d = pr.getContext("2d"), PW = pr.width, PH_ = pr.height; d.clearRect(0, 0, PW, PH_); d.fillStyle = "#fbfcfd"; d.fillRect(0, 0, PW, PH_);
        const pm = Math.max(...m.prof); d.strokeStyle = "#2F7FC1"; d.lineWidth = 2; d.beginPath();
        m.prof.forEach((v, i) => { const x = 20 + i / (m.prof.length - 1) * (PW - 30), y = PH_ - 25 - v / pm * (PH_ - 45); i ? d.lineTo(x, y) : d.moveTo(x, y); }); d.stroke();
        d.fillStyle = "#5d6675"; d.font = "11px -apple-system, sans-serif"; d.fillText(`z from −${S.zMax} to +${S.zMax} µm; FWHM ${fmt(m.fwhm, 2)} µm`, 24, 14);
        // goals
        if (st.kind === "gauss" && m.fwhm < 1.5) st.seen.gaussThin = true;
        if (st.kind === "bessel" && m.length >= 20 && m.outside > 0.5) st.seen.besselLobes = true;
        if (st.kind === "lattice" && m.fwhm < 1.5 && m.length >= 20 && last.bessel && m.outside < last.bessel.outside) st.seen.latticeWin = true;
        busy.textContent = `${S.npupil} plane waves in the pupil`;
        const gw = (st.lam / 1000) / (Math.PI * st.naG), zr = Math.PI * gw * gw * 1.33 / (st.lam / 1000);
        math.innerHTML = `
          <div class="eq">sheet thickness (FWHM in the middle) <b>${fmt(m.fwhm, 2)} µm</b>; length along y (on-axis FWHM) <b>${m.length >= 2 * S.yMax - 0.5 ? "over " + 2 * S.yMax : fmt(m.length, 1)} µm</b>; light outside the central sheet <b>${fmt(100 * m.outside, 0)}%</b></div>
          <div class="eq">Gaussian sheet: waist w₀ ≈ λ/(π NA) = ${fmt(gw, 2)} µm and length 2 z<sub>R</sub> = 2π w₀² n/λ = ${fmt(2 * zr, 1)} µm: halving the thickness makes it four times shorter</div>
          <div class="eq">ring (Bessel): every plane wave on the ring has nearly the same k<sub>y</sub>, so the pattern hardly changes along y; a thinner ring (inner NA closer to outer NA) gives a longer beam, a wider ring a shorter one</div>
          <div class="eq">dithering: the pattern is swept in x faster than the camera exposure, so the camera sees the average over x, the sum of the intensities of the different k<sub>x</sub></div>
          <div class="note">Chen BC, Legant WR, Wang K, Shao L, Milkie DE, Davidson MW, Janetopoulos C, Wu XS, Hammer JA 3rd, Liu Z, English BP, Mimori-Kiyosue Y, Romero DP, Ritter AT, Lippincott-Schwartz J, Fritz-Laylin L, Mullins RD, Mitchell DM, Bembenek JN, Reymann AC, Böhme R, Grill SW, Wang JT, Seydoux G, Tulu US, Kiehart DP, Betzig E. Lattice light-sheet microscopy: imaging molecules to embryos at high spatiotemporal resolution. Science. 2014 Oct 24;346(6208):1257998. doi: 10.1126/science.1257998. Epub 2014 Oct 23. PMID: 25342811; PMCID: PMC4336192. Marco\'s lab: "We utilize the ZEISS LLSM L7" (Thowfeequ S, Coker H, Fritzsche M, Srinivas S et al., STAR Protoc 2025, PMID 41138190)</div>`;
        g.update();
      }
      run();
      OL.test = { st, compute, get last() { return last; }, goals: g };
    } });
})();
