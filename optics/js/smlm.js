// Optics Lab: single-molecule builds - STORM, DNA-PAINT, MINFLUX.
(() => {
  const h = OL.h, { sel, goals, fmt } = OL.ui;
  const add = def => { const i = OL.pages.findIndex(p => p.id === "free"); OL.pages.splice(i < 0 ? OL.pages.length : i, 0, def); };
  const NM_PER_PX_SR = 4;                       // pixel of the super-resolution picture (nm)

  // ground-truth structures (nm, centered at 0)
  function structure(kind, spacing) {
    const pts = [];
    if (kind === "lines") { for (let y = -500; y <= 500; y += 8) { pts.push([-spacing / 2, y]); pts.push([spacing / 2, y]); } }
    else if (kind === "ring") { for (let k = 0; k < 64; k++) { const a = k / 64 * 2 * Math.PI; pts.push([50 * Math.cos(a), 50 * Math.sin(a)]); } }
    else if (kind === "grid") { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) pts.push([(i - 1.5) * spacing, (j - 1) * spacing]); }
    else if (kind === "pair") { pts.push([-spacing / 2, 0]); pts.push([spacing / 2, 0]); }
    return pts;
  }
  // draws localizations as small Gaussian spots into a canvas (super-resolution picture)
  function renderLocs(cv, locs, half, truth) {
    const ctx = cv.getContext("2d"), W = cv.width, n = W, scale = n / (2 * half);
    const acc = new Float32Array(n * n);
    for (const [x, y, s] of locs) {
      const cx = (x + half) * scale, cy = (y + half) * scale, r = Math.max(0.6, s * scale);
      const R = Math.ceil(2.5 * r);
      for (let j = Math.max(0, Math.floor(cy - R)); j <= Math.min(n - 1, Math.ceil(cy + R)); j++)
        for (let i = Math.max(0, Math.floor(cx - R)); i <= Math.min(n - 1, Math.ceil(cx + R)); i++)
          acc[j * n + i] += Math.exp(-((i - cx) ** 2 + (j - cy) ** 2) / (2 * r * r)) / (r * r);
    }
    let mx = 0; for (const v of acc) if (v > mx) mx = v;
    const im = ctx.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const c = PH.magma(Math.sqrt(acc[i] / (mx || 1))); im.data[4 * i] = c[0]; im.data[4 * i + 1] = c[1]; im.data[4 * i + 2] = c[2]; im.data[4 * i + 3] = 255; }
    ctx.putImageData(im, 0, 0);
    if (truth) { ctx.fillStyle = "rgba(80,200,255,0.9)"; for (const [x, y] of truth) { ctx.fillRect((x + half) * scale - 1, (y + half) * scale - 1, 2, 2); } }
    ctx.fillStyle = "#fff"; ctx.fillRect(W - 10 - 100 * scale, W - 14, 100 * scale, 3); ctx.font = "11px -apple-system, sans-serif"; ctx.textAlign = "right"; ctx.fillText("100 nm", W - 10, W - 20);
  }
  // one camera frame: expected photons per pixel from the bright molecules plus background, with Poisson noise
  function cameraFrame(cv, on, half, pxNm, sigNm, bg) {
    const n = Math.round(2 * half / pxNm), ctx = cv.getContext("2d"), img = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const X = -half + (i + 0.5) * pxNm, Y = -half + (j + 0.5) * pxNm; let e = bg;
      for (const m of on) e += m.photons * pxNm * pxNm / (2 * Math.PI * sigNm * sigNm) * Math.exp(-((X - m.x) ** 2 + (Y - m.y) ** 2) / (2 * sigNm * sigNm));
      img[j * n + i] = PH.poisson(e);
    }
    let mx = 0; for (const v of img) if (v > mx) mx = v;
    const tmp = document.createElement("canvas"); tmp.width = n; tmp.height = n; const tc = tmp.getContext("2d"), im = tc.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const g = Math.round(Math.min(1, img[i] / Math.max(mx, bg * 3 + 1)) * 255); im.data[4 * i] = im.data[4 * i + 1] = im.data[4 * i + 2] = g; im.data[4 * i + 3] = 255; }
    tc.putImageData(im, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(tmp, 0, 0, cv.width, cv.height);
  }
  // localizations of one frame: isolated molecules give a localization with the Mortensen precision; molecules too close
  // to each other (within 2.5 sigma of the PSF) give one wrong localization at their photon-weighted middle
  function localize(on, sigNm, pxNm, bg, emccd) {
    const out = [], used = new Set(); let merged = 0;
    for (let a = 0; a < on.length; a++) {
      if (used.has(a)) continue;
      const group = [a];
      for (let b = a + 1; b < on.length; b++) if (!used.has(b) && Math.hypot(on[a].x - on[b].x, on[a].y - on[b].y) < 2.5 * sigNm) group.push(b);
      group.forEach(g => used.add(g));
      const N = group.reduce((s, g) => s + on[g].photons, 0);
      const x = group.reduce((s, g) => s + on[g].photons * on[g].x, 0) / N, y = group.reduce((s, g) => s + on[g].photons * on[g].y, 0) / N;
      const s = PH.locPrecision(N, sigNm, pxNm, bg, emccd);
      if (group.length > 1) merged++;
      out.push([x + s * PH.gauss(), y + s * PH.gauss(), s, group.length > 1]);
    }
    return { locs: out, merged };
  }

  // ======================================================================== STORM
  add({ id: "storm", title: "Build 5: STORM", sub: "dyes that blink: photons, duty cycle, precision",
    blurb: "Dye molecules switch on one at a time, each is localized from its spot, and the localizations add up to a picture sharper than the diffraction limit. Tune photons, duty cycle, background and camera.",
    build: (main, side) => {
      const st = { kind: "lines", spacing: 40, photons: 3823, duty: 0.0005, onFrames: 2, cycles: 14, bg: 10, px: 100, emccd: true, lam: 670, NA: 1.49, running: true, frame: 0 };
      const half = 300;
      const camv = h("canvas", { width: "240", height: "240" }), srv = h("canvas", { width: "300", height: "300" }), wfv = h("canvas", { width: "240", height: "240" });
      const stat = h("div", { class: "note" });
      main.append(h("h1", {}, "Build 5: STORM"),
        h("p", {}, "Dempsey et al. (2011) name the two properties that decide the picture: \"the number of photons detected per switching event, and (ii) the on/off duty cycle (or the fraction of time a fluorophore spends in the on state)\"."),
        h("div", { class: "views" },
          h("div", {}, h("div", { class: "vt" }, "camera frame, 1.2 µm wide (blinking molecules)"), camv),
          h("div", {}, h("div", { class: "vt" }, "localizations so far (blue dots: the true molecules)"), srv),
          h("div", {}, h("div", { class: "vt" }, "all frames added: the ordinary picture"), wfv)),
        h("div", { class: "controls" },
          h("button", { class: "btn", onclick: () => { st.running = !st.running; } }, "pause / go on"),
          h("button", { class: "btn", onclick: () => reset() }, "start again"), stat));
      const g = goals([
        { text: "Two lines 40 nm apart: resolve them (precision under 17 nm, 400+ localizations, under 10% wrong)", ok: () => st.kind === "lines" && st.spacing === 40 && sig() < 17 && locs.length >= 400 && bad / locs.length < 0.1 },
        { text: "Fewer than 5% wrong localizations from overlapping molecules", ok: () => locs.length >= 100 && bad / locs.length < 0.05 },
        { text: "The 100 nm ring: see its hole (precision under 20 nm, 300+ localizations)", ok: () => st.kind === "ring" && sig() < 20 && locs.length >= 300 },
      ]);
      const math = h("div", { class: "math" });
      side.append(h("h3", {}, "Goals"), g, h("h3", {}, "Sample, dye and camera"),
        h("div", { class: "controls col" },
          h("label", {}, "structure", sel([["lines", "two lines 40 nm apart"], ["lines20", "two lines 20 nm apart"], ["ring", "ring, 100 nm wide"]], "lines", v => { st.kind = v === "lines20" ? "lines" : v; st.spacing = v === "lines20" ? 20 : 40; reset(); })),
          h("label", {}, "photons per switching event", sel([[500, "500"], [1500, "1,500"], [3823, "3,823 (Alexa 647, MEA)"], [5202, "5,202 (Alexa 647, βME)"]], 3823, v => { st.photons = +v; })),
          h("label", {}, "duty cycle", sel([[0.0005, "0.0005 (Alexa 647, MEA)"], [0.0012, "0.0012 (Alexa 647, βME)"], [0.005, "0.005"], [0.02, "0.02"]], 0.0005, v => { st.duty = +v; reset(); })),
          h("label", {}, "background (photons / pixel)", sel([[2, "2"], [10, "10"], [50, "50"], [200, "200"]], 10, v => { st.bg = +v; })),
          h("label", {}, "pixel in the sample", sel([[65, "65 nm"], [100, "100 nm"], [160, "160 nm"]], 100, v => { st.px = +v; })),
          h("label", {}, "camera", sel([["emccd", "EMCCD"], ["scmos", "sCMOS"]], "emccd", v => { st.emccd = v === "emccd"; }))),
        h("h3", {}, "The math, with your numbers"), math);
      let mols = [], locs = [], bad = 0, wf = null, raf, last = 0;
      const sigPsf = () => 0.21 * st.lam / st.NA;                                   // Gaussian width of the spot (lesson 4)
      const sig = () => PH.locPrecision(st.photons / st.onFrames, sigPsf(), st.px, st.bg, st.emccd);
      function reset() {
        mols = structure(st.kind, st.spacing).map(([x, y]) => ({ x, y, on: 0, left: Math.max(1, Math.round(PH.expo(st.cycles))), photons: 0 }));
        locs = []; bad = 0; st.frame = 0; wf = new Float32Array(60 * 60);
      }
      function stepFrame() {
        const kOff = 1 / st.onFrames, kOn = st.duty / (1 - st.duty) * kOff;     // two-state blinking with the chosen duty cycle
        for (const m of mols) {
          if (m.left <= 0) { m.on = 0; continue; }
          if (m.on) { if (Math.random() < kOff) { m.on = 0; m.left--; } }
          else if (Math.random() < kOn) m.on = 1;
          m.photons = m.on ? PH.poisson(st.photons / st.onFrames) : 0;
        }
        const on = mols.filter(m => m.on && Math.abs(m.x) < 600 && Math.abs(m.y) < 600);
        const r = localize(on, sigPsf(), st.px, st.bg, st.emccd);
        for (const L of r.locs) { locs.push(L); if (L[3]) bad++; }
        for (const m of on) { const i = Math.floor((m.x + half) / (2 * half) * 60), j = Math.floor((m.y + half) / (2 * half) * 60); if (i >= 0 && j >= 0 && i < 60 && j < 60) wf[j * 60 + i] += m.photons; }
        st.frame++;
        return on;
      }
      function frame(t) {
        if (st.running && t - last > 45) {
          let on = [];
          for (let k = 0; k < 20; k++) on = stepFrame();                    // 20 camera frames per screen update
          cameraFrame(camv, on, 600, st.px, sigPsf(), st.bg);
          renderLocs(srv, locs.slice(-6000), half, mols.map(m => [m.x, m.y]).filter(([x, y]) => Math.abs(x) < half && Math.abs(y) < half));
          // the ordinary picture: the sum of all frames, blurred by the spot
          const s2 = sigPsf() / (2 * half / 60), blur = new Float32Array(60 * 60);
          for (let j = 0; j < 60; j++) for (let i = 0; i < 60; i++) { let v = 0; for (let jj = Math.max(0, j - 6); jj < Math.min(60, j + 7); jj++) for (let ii = Math.max(0, i - 6); ii < Math.min(60, i + 7); ii++) v += wf[jj * 60 + ii] * Math.exp(-((ii - i) ** 2 + (jj - j) ** 2) / (2 * s2 * s2)); blur[j * 60 + i] = v; }
          let mx = 0; for (const v of blur) if (v > mx) mx = v;
          OL.ui.imgToCanvas(wfv, blur.map(v => v / (mx || 1)), 60, PH.magma);
          last = t;
          const onNow = mols.filter(m => m.on).length, area = Math.PI * (2 * sigPsf()) ** 2, dens = st.kind === "lines" ? 2 / 4 * 1000 / 1e6 : 0;
          stat.textContent = `frame ${st.frame}: ${onNow} molecules on now, ${locs.length} localizations, ${locs.length ? fmt(100 * bad / locs.length, 1) : "0"}% from overlapping molecules`;
          const s = sig();
          math.innerHTML = `
            <div class="eq">spot width &nbsp; σ = 0.21 λ / NA = 0.21 × ${st.lam} / ${st.NA} = <b>${fmt(sigPsf(), 0)} nm</b></div>
            <div class="eq">photons per frame &nbsp; N = ${st.photons} / ${st.onFrames} frames on = <b>${fmt(st.photons / st.onFrames, 0)}</b></div>
            <div class="eq">precision of the Gaussian-mask estimate (Mortensen 2010, Eq. 6) &nbsp; Var = σ<sub>a</sub>²/N (16/9 + 8π σ<sub>a</sub>² b² / (N a²)), σ<sub>a</sub>² = σ² + a²/12${st.emccd ? ", doubled for an EMCCD" : ""} → <b>${fmt(s, 1)} nm</b></div>
            <div class="eq">smallest distance you can resolve ≈ FWHM = 2.355 × precision = <b>${fmt(2.355 * s, 0)} nm</b></div>
            <div class="eq">molecules on at the same time: duty cycle × molecules = ${st.duty} × ${mols.length} = <b>${fmt(st.duty * mols.length, 2)}</b> on average (more than one per spot area makes wrong localizations)</div>
            <div class="note">Dempsey GT et al. Nat Methods 2011;8:1027-1036 (PMID 22056676), Table 1 for the Alexa 647 numbers; Mortensen KI et al. Nat Methods 2010;7:377-381 (PMID 20364147)</div>`;
          g.update();
        }
        raf = requestAnimationFrame(frame);
      }
      reset(); raf = requestAnimationFrame(frame);
      OL.cleanup.push(() => cancelAnimationFrame(raf));
      OL.test = { st, sig, goals: g, get n() { return locs.length; }, get bad() { return bad; }, reset };
    } });

  // ======================================================================== DNA-PAINT
  add({ id: "paint", title: "Build 6: DNA-PAINT", sub: "imager binding kinetics, qPAINT counting",
    blurb: "Short dye-labelled DNA strands bind and unbind their docking strands again and again: the imager concentration sets the dark time, the strand sets the bright time, and the blinking frequency counts the sites (qPAINT).",
    build: (main, side) => {
      const kon = 1.78e6;                                     // (M s)^-1, measured in the qPAINT paper
      const st = { kind: "grid", spacing: 20, c: 5, tb: 0.5, rate: 10000, frameS: 0.1, bg0: 5, px: 100, lam: 670, NA: 1.49, running: true, frame: 0, nCluster: 4 };
      const half = 120;
      const camv = h("canvas", { width: "240", height: "240" }), srv = h("canvas", { width: "300", height: "300" }), trace = h("canvas", { width: "560", height: "120" }), cdf = h("canvas", { width: "280", height: "200" });
      const stat = h("div", { class: "note" });
      main.append(h("h1", {}, "Build 6: DNA-PAINT"),
        h("p", {}, "Jungmann et al. (2014): \"stochastic switching between fluorescence ON- and OFF-states is implemented via repetitive, transient binding of fluorescently labeled oligonucleotides (“imager” strands) to complementary “docking” strands\"."),
        h("div", { class: "views" },
          h("div", {}, h("div", { class: "vt" }, "camera frame, 1 µm wide"), camv),
          h("div", {}, h("div", { class: "vt" }, "localizations so far (blue: docking sites)"), srv)),
        h("div", { class: "views" }, h("div", {}, h("div", { class: "vt" }, "one docking site over time: bright when an imager is bound"), trace),
          h("div", {}, h("div", { class: "vt" }, "qPAINT: dark times of the cluster"), cdf)),
        h("div", { class: "controls" }, h("button", { class: "btn", onclick: () => { st.running = !st.running; } }, "pause / go on"), h("button", { class: "btn", onclick: () => reset() }, "start again"), stat));
      const g = goals([
        { text: "Resolve the 20 nm grid (precision under 8.5 nm, 600+ localizations)", ok: () => st.kind === "grid" && sig() < 8.5 && locs.length >= 600 },
        { text: "Fewer than 5% wrong localizations from two sites bound at once", ok: () => locs.length >= 200 && bad / locs.length < 0.05 },
        { text: "qPAINT: count the sites of the cluster within ±25%", ok: () => st.kind === "cluster" && qn() > 0 && Math.abs(qn() - st.nCluster) / st.nCluster <= 0.25 && darks.length >= 40 },
      ]);
      const math = h("div", { class: "math" });
      side.append(h("h3", {}, "Goals"), g, h("h3", {}, "Sample, imager and camera"),
        h("div", { class: "controls col" },
          h("label", {}, "sample", sel([["grid", "12 docking sites, 20 nm grid"], ["cluster", "a cluster of unknown size (qPAINT)"]], "grid", v => { st.kind = v; st.nCluster = 2 + Math.floor(Math.random() * 6); reset(); })),
          h("label", {}, "imager concentration", sel([[0.5, "0.5 nM"], [2, "2 nM"], [5, "5 nM"], [20, "20 nM"]], 5, v => { st.c = +v; reset(); })),
          h("label", {}, "bright time (strand)", sel([[0.2, "0.2 s"], [0.5, "0.5 s"], [1, "1 s"], [2, "2 s"]], 0.5, v => { st.tb = +v; reset(); })),
          h("label", {}, "photons per second (bound)", sel([[3000, "3,000"], [10000, "10,000"], [30000, "30,000"]], 10000, v => { st.rate = +v; })),
          h("label", {}, "background (per pixel, at 5 nM)", sel([[1, "1"], [5, "5"], [20, "20"]], 5, v => { st.bg0 = +v; }))),
        h("h3", {}, "The math, with your numbers"), math);
      let sites = [], locs = [], bad = 0, darks = [], raf, last = 0, tr = [];
      const sigPsf = () => 0.21 * st.lam / st.NA, bg = () => st.bg0 * st.c / 5, td = () => 1 / (kon * st.c * 1e-9);
      const sig = () => PH.locPrecision(st.rate * Math.min(st.frameS, st.tb), sigPsf(), st.px, bg(), true);
      const qn = () => { if (darks.length < 10) return 0; const m = darks.reduce((a, b) => a + b, 0) / darks.length; return td() / m; };
      function reset() {
        const pts = st.kind === "grid" ? structure("grid", st.spacing) : Array.from({ length: st.nCluster }, () => [PH.gauss() * 6, PH.gauss() * 6]);
        sites = pts.map(([x, y]) => ({ x, y, bound: false, t: PH.expo(td()) }));
        locs = []; bad = 0; darks = []; tr = []; st.frame = 0; st.clusterBound = false; st.lastUnbind = null;
      }
      function step() {
        const dt = st.frameS;
        for (const s of sites) {           // exponential waiting times: dark ~ 1/(kon c), bright ~ tb
          s.t -= dt;
          while (s.t <= 0) { s.bound = !s.bound; s.t += PH.expo(s.bound ? st.tb : td()); }
        }
        // qPAINT: dark times of the whole cluster (no site bound) as the paper's cumulative distribution
        if (st.kind === "cluster") {
          const any = sites.some(s => s.bound), tnow = st.frame * dt;
          if (st.clusterBound && !any) st.lastUnbind = tnow;
          if (!st.clusterBound && any && st.lastUnbind !== null) darks.push(tnow - st.lastUnbind);
          st.clusterBound = any;
        }
        const on = sites.filter(s => s.bound).map(s => ({ x: s.x, y: s.y, photons: PH.poisson(st.rate * dt) }));
        const r = localize(on, sigPsf(), st.px, bg(), true);
        for (const L of r.locs) { locs.push(L); if (L[3]) bad++; }
        tr.push(sites[0].bound ? 1 : 0); if (tr.length > 1200) tr.shift();
        st.frame++;
        return on;
      }
      function drawTrace() {
        const c = trace.getContext("2d"), W = trace.width, H = trace.height; c.clearRect(0, 0, W, H); c.fillStyle = "#fbfcfd"; c.fillRect(0, 0, W, H);
        c.strokeStyle = "#E8871E"; c.beginPath(); tr.forEach((v, i) => { const x = i / 1200 * W, y = H - 20 - v * (H - 40); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.fillText("bright", 4, 16); c.fillText("dark", 4, H - 6); c.textAlign = "right"; c.fillText(`last ${fmt(1200 * st.frameS, 0)} s`, W - 4, H - 6);
      }
      function drawCdf() {
        const c = cdf.getContext("2d"), W = cdf.width, H = cdf.height; c.clearRect(0, 0, W, H); c.fillStyle = "#fbfcfd"; c.fillRect(0, 0, W, H);
        if (st.kind !== "cluster") { c.fillStyle = "#5d6675"; c.font = "12px -apple-system, sans-serif"; c.fillText("choose the cluster sample for qPAINT", 20, H / 2); return; }
        const d = darks.slice().sort((a, b) => a - b); if (!d.length) return;
        const tmax = Math.max(...d), m = d.reduce((a, b) => a + b, 0) / d.length;
        c.strokeStyle = "#2b4a6f"; c.beginPath(); d.forEach((t, i) => { const x = 30 + t / tmax * (W - 40), y = H - 25 - (i + 1) / d.length * (H - 40); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
        c.strokeStyle = "#E8871E"; c.setLineDash([4, 3]); c.beginPath(); for (let k = 0; k <= 50; k++) { const t = k / 50 * tmax, x = 30 + t / tmax * (W - 40), y = H - 25 - (1 - Math.exp(-t / m)) * (H - 40); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.setLineDash([]);
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.fillText("P(t) = 1 − exp(−t / τd*)", 36, 16); c.fillText(`dark time t (s), up to ${fmt(tmax, 0)} s`, 36, H - 6);
      }
      function frame(t) {
        if (st.running && t - last > 45) {
          let on = []; for (let k = 0; k < 30; k++) on = step();
          cameraFrame(camv, on, 500, st.px, sigPsf(), bg());
          renderLocs(srv, locs.slice(-8000), half, sites.map(s => [s.x, s.y]));
          drawTrace(); drawCdf(); last = t;
          stat.textContent = `${fmt(st.frame * st.frameS, 0)} s imaged: ${locs.length} localizations, ${locs.length ? fmt(100 * bad / locs.length, 1) : 0}% from two sites at once`;
          const q = qn(), ksi = kon * st.c * 1e-9;
          math.innerHTML = `
            <div class="eq">dark time of one site &nbsp; τ<sub>d</sub> = 1 / (k<sub>on</sub> c<sub>i</sub>) = 1 / (1.78·10⁶ M⁻¹s⁻¹ × ${st.c} nM) = <b>${fmt(td(), 0)} s</b></div>
            <div class="eq">bright time &nbsp; τ<sub>b</sub> = 1 / k<sub>off</sub> = <b>${st.tb} s</b>; a site is bound ${fmt(100 * st.tb / (st.tb + td()), 2)}% of the time</div>
            <div class="eq">precision per 0.1 s frame (${fmt(st.rate * Math.min(st.frameS, st.tb), 0)} photons, background ${fmt(bg(), 1)}) → <b>${fmt(sig(), 1)} nm</b></div>
            <div class="eq">qPAINT: sites = 1 / (k<sub>on</sub> c<sub>i</sub> τ<sub>d</sub>*) ${st.kind === "cluster" ? `= <b>${q ? fmt(q, 1) : "…"}</b> from ${darks.length} dark times (true: ${st.nCluster})` : "(choose the cluster)"}</div>
            <div class="note">Jungmann R et al. Nat Methods 2016;13:439-442 (PMID 27018580): "τd = (kon · ci)−1 = ξ−1" and kon = 1.78 · 10⁶ (Ms)−1 measured on cells; Jungmann R et al. Nat Methods 2014;11:313-318 (PMID 24487583)</div>`;
          g.update();
        }
        raf = requestAnimationFrame(frame);
      }
      reset(); raf = requestAnimationFrame(frame);
      OL.cleanup.push(() => cancelAnimationFrame(raf));
      OL.test = { st, sig, qn, goals: g, get n() { return locs.length; }, get bad() { return bad; }, reset, get darks() { return darks.length; } };
    } });

  // ======================================================================== MINFLUX
  add({ id: "minflux", title: "Build 7: MINFLUX", sub: "a doughnut zero finds the molecule with few photons",
    blurb: "Instead of a camera, a doughnut-shaped beam with a dark centre is placed at a few positions around the molecule: the fewer photons it gives at a position, the closer the molecule is to the doughnut's zero.",
    build: (main, side) => {
      const st = { L: 50, N: 100, x: 0, y: 0, bgFrac: 0, lam: 640, NA: 1.4, playing: true };
      const v1 = h("canvas", { width: "560", height: "260" }), v2 = h("canvas", { width: "300", height: "300", class: "draw" }), hist = h("canvas", { width: "300", height: "200" });
      main.append(h("h1", {}, "Build 7: MINFLUX"),
        h("p", {}, "Balzarotti et al. (2017) give the best possible precision in one dimension: \"For the quadratic approximation, the CRB is given by 𝜎𝐶𝑅𝐵 (𝑥) = 𝐿⁄(4√𝑁) [(2𝑥⁄𝐿)2 + 1]\", and add: \"For 𝐿 = 50 nm detecting just 100 photons yields a precision of 1.3 nm.\""),
        h("div", { class: "views" }, h("div", {}, h("div", { class: "vt" }, "one dimension: two doughnut positions L apart and the photons they collect"), v1)),
        h("div", { class: "views" }, h("div", {}, h("div", { class: "vt" }, "two dimensions: drag the molecule (orange); the doughnut visits 4 positions"), v2),
          h("div", {}, h("div", { class: "vt" }, "where 2,000 repeated measurements put the molecule (x)"), hist)));
      const g = goals([
        { text: "Reach a precision of 2 nm or better with at most 200 photons", ok: () => st.N <= 200 && sim1().sd <= 2 },
        { text: "Move the molecule to the edge of the pattern and see the precision get at least twice worse", ok: () => Math.abs(st.x) >= st.L / 2 && crb(st.x) >= 2 * crb(0) },
        { text: "Beat a camera by 10 times with the same number of photons", ok: () => sigCam() / sim1().sd >= 10 },
      ]);
      const math = h("div", { class: "math" });
      const Lsl = h("input", { type: "range", min: "10", max: "300", step: "5", value: String(st.L) }), Nsl = h("input", { type: "range", min: "20", max: "2000", step: "10", value: String(st.N) });
      const bsl = h("input", { type: "range", min: "0", max: "0.3", step: "0.01", value: "0" });
      const Lt = h("span", { class: "mono" }), Nt = h("span", { class: "mono" }), bt = h("span", { class: "mono" });
      side.append(h("h3", {}, "Goals"), g, h("h3", {}, "Pattern and photons"),
        h("div", { class: "controls col" }, h("label", {}, "pattern size L", Lsl, Lt), h("label", {}, "photons N", Nsl, Nt), h("label", {}, "background share", bsl, bt)),
        h("h3", {}, "The math, with your numbers"), math);
      for (const [el, k] of [[Lsl, "L"], [Nsl, "N"], [bsl, "bgFrac"]]) el.addEventListener("input", () => { st[k] = +el.value; cache = null; });
      const crb = x => st.L / (4 * Math.sqrt(st.N)) * ((2 * x / st.L) ** 2 + 1);
      const sigCam = () => (0.21 * st.lam / st.NA) / Math.sqrt(st.N);
      // 1D simulation: N photons split between the two exposures (zeros at -L/2 and +L/2), position from the photon ratio
      let cache = null;
      function sim1() {
        if (cache && cache.key === `${st.L}|${st.N}|${st.x}|${st.bgFrac}`) return cache;
        const L = st.L, x = st.x, est = [];
        const stray = 0.005, bgf = Math.min(1, st.bgFrac + stray), w1 = (x + L / 2) ** 2, w2 = (x - L / 2) ** 2, s = w1 + w2, p1 = (1 - bgf) * w1 / s + bgf / 2;
        for (let k = 0; k < 2000; k++) {
          let n1 = 0; for (let i = 0; i < st.N; i++) if (Math.random() < p1) n1++;
          const n2 = st.N - n1, a = Math.sqrt(n1), b = Math.sqrt(n2);
          est.push(a + b > 0 ? L / 2 * (a - b) / (a + b) : 0);
        }
        const m = est.reduce((u, v) => u + v, 0) / est.length, sd = Math.sqrt(est.reduce((u, v) => u + (v - m) ** 2, 0) / est.length);
        cache = { key: `${st.L}|${st.N}|${st.x}|${st.bgFrac}`, est, m, sd };
        return cache;
      }
      let drag = false, t = 0, raf;
      const S2 = 300, sc2 = () => (S2 - 60) / (1.6 * Math.max(st.L, 40));     // px per nm in the 2D view
      v2.addEventListener("mousedown", e => { drag = true; move(e); });
      window.addEventListener("mousemove", e => { if (drag) move(e); });
      window.addEventListener("mouseup", () => { drag = false; });
      function move(e) { const r = v2.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width * S2, py = (e.clientY - r.top) / r.height * S2; st.x = Math.round((px - S2 / 2) / sc2()); st.y = Math.round((py - S2 / 2) / sc2()); cache = null; }
      function frame() {
        t++; const r = sim1();
        Lt.textContent = `${st.L} nm`; Nt.textContent = `${st.N}`; bt.textContent = `${Math.round(st.bgFrac * 100)}%`;
        // 1D view: the two doughnut profiles (quadratic near the zero) and the molecule
        const c = v1.getContext("2d"), W = v1.width, H = v1.height, span = Math.max(1.6 * st.L, 80), X = x => W / 2 + x / span * (W - 40);
        c.clearRect(0, 0, W, H); c.fillStyle = "#fbfcfd"; c.fillRect(0, 0, W, H);
        const prof = (x0, col, act) => { c.strokeStyle = col; c.lineWidth = act ? 2.4 : 1.2; c.beginPath(); for (let k = 0; k <= 200; k++) { const x = -span / 2 + span * k / 200, I = Math.min(1, ((x - x0) / (st.L)) ** 2); const y = H - 40 - I * (H - 80); k ? c.lineTo(X(x), y) : c.moveTo(X(x), y); } c.stroke(); };
        const act = Math.floor(t / 40) % 2;
        prof(-st.L / 2, "#2F7FC1", act === 0); prof(st.L / 2, "#8b2be2", act === 1);
        c.fillStyle = "#E8871E"; c.beginPath(); c.arc(X(st.x), H - 40, 7, 0, 2 * Math.PI); c.fill();
        c.fillStyle = "#2b4a6f"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "center";
        c.fillText("zero 1", X(-st.L / 2), H - 18); c.fillText("zero 2", X(st.L / 2), H - 18); c.fillText("molecule", X(st.x), H - 52);
        const w1 = (st.x + st.L / 2) ** 2, w2 = (st.x - st.L / 2) ** 2, n1 = Math.round(st.N * w1 / (w1 + w2));
        c.textAlign = "left"; c.fillText(`photons with zero 1: about ${n1}   with zero 2: about ${st.N - n1}   →   x̂ = (L/2)(√n₁ − √n₂)/(√n₁ + √n₂)`, 14, 18);
        // 2D view: four exposures (three around a circle of diameter L, one in the centre); photons drawn as flashes
        const d = v2.getContext("2d"), s = sc2(), cx = S2 / 2, cy = S2 / 2;
        d.clearRect(0, 0, S2, S2); d.fillStyle = "#fbfcfd"; d.fillRect(0, 0, S2, S2);
        const pos = [[0, 0], ...[0, 1, 2].map(k => [st.L / 2 * Math.cos(Math.PI / 2 + k * 2 * Math.PI / 3), -st.L / 2 * Math.sin(Math.PI / 2 + k * 2 * Math.PI / 3)])];
        const cur = Math.floor(t / 25) % 4;
        d.strokeStyle = "#c9d1dc"; d.setLineDash([3, 3]); d.beginPath(); d.arc(cx, cy, st.L / 2 * s, 0, 2 * Math.PI); d.stroke(); d.setLineDash([]);
        const [qx, qy] = pos[cur], grd = d.createRadialGradient(cx + qx * s, cy + qy * s, 0, cx + qx * s, cy + qy * s, 1.2 * st.L * s);
        grd.addColorStop(0, "rgba(225,49,49,0)"); grd.addColorStop(0.45, "rgba(225,49,49,0.35)"); grd.addColorStop(1, "rgba(225,49,49,0)");
        d.fillStyle = grd; d.fillRect(0, 0, S2, S2);
        pos.forEach(([px, py], k) => { d.fillStyle = k === cur ? "#c8413b" : "#8a94a3"; d.beginPath(); d.arc(cx + px * s, cy + py * s, 4, 0, 2 * Math.PI); d.fill(); });
        const dist2 = (st.x - qx) ** 2 + (st.y - qy) ** 2, flash = Math.random() < Math.min(0.9, dist2 / (st.L * st.L) * 1.4 + st.bgFrac);
        d.fillStyle = flash ? "#ffb347" : "#E8871E"; d.beginPath(); d.arc(cx + st.x * s, cy + st.y * s, flash ? 9 : 6, 0, 2 * Math.PI); d.fill();
        d.fillStyle = "#2b4a6f"; d.font = "11px -apple-system, sans-serif"; d.fillText(`L = ${st.L} nm`, 10, 16); d.fillText("few photons = close to the zero", 10, S2 - 10);
        // histogram of the 1D estimates
        const hc = hist.getContext("2d"), HW = hist.width, HH = hist.height; hc.clearRect(0, 0, HW, HH); hc.fillStyle = "#fbfcfd"; hc.fillRect(0, 0, HW, HH);
        const lo = st.x - 5 * Math.max(r.sd, 0.5), hi = st.x + 5 * Math.max(r.sd, 0.5), nb = 40, bins = new Array(nb).fill(0);
        for (const e of r.est) { const b = Math.floor((e - lo) / (hi - lo) * nb); if (b >= 0 && b < nb) bins[b]++; }
        const bm = Math.max(...bins); hc.fillStyle = "#2F7FC1"; bins.forEach((v, i) => hc.fillRect(10 + i * (HW - 20) / nb, HH - 25 - v / bm * (HH - 45), (HW - 20) / nb - 1, v / bm * (HH - 45)));
        hc.fillStyle = "#5d6675"; hc.font = "11px -apple-system, sans-serif"; hc.fillText(`spread ${fmt(r.sd, 2)} nm`, 12, 14); hc.textAlign = "center"; hc.fillText(`${fmt(lo, 1)} … ${fmt(hi, 1)} nm`, HW / 2, HH - 8);
        math.innerHTML = `
          <div class="eq">best possible precision (1D, centre) &nbsp; σ<sub>CRB</sub>(0) = L / (4√N) = ${st.L} / (4 × √${st.N}) = <b>${fmt(crb(0), 2)} nm</b></div>
          <div class="eq">at the molecule's position x = ${st.x} nm &nbsp; σ<sub>CRB</sub>(x) = L/(4√N) [(2x/L)² + 1] = <b>${fmt(crb(st.x), 2)} nm</b></div>
          <div class="eq">simulated spread of 2,000 measurements &nbsp; <b>${fmt(r.sd, 2)} nm</b>${st.bgFrac > 0 ? " (with background, worse than the bound)" : ""}</div>
          <div class="eq">a camera with the same N photons &nbsp; σ ≈ σ<sub>PSF</sub>/√N = ${fmt(0.21 * st.lam / st.NA, 0)} / √${st.N} = <b>${fmt(sigCam(), 1)} nm</b> → MINFLUX is <b>${fmt(sigCam() / r.sd, 1)}×</b> better</div>
          <div class="note">Balzarotti F et al. Science 2017;355:606-612 (PMID 28008086); quotes from the arXiv version (1611.03401), The 2D view illustrates the pattern; the numbers come from the 1D model above, with 0.5% stray light added so that a molecule sitting exactly at a zero still gives a spread.</div>`;
        g.update();
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
      OL.cleanup.push(() => cancelAnimationFrame(raf));
      OL.test = { st, sim1, crb, sigCam, goals: g, clear: () => { cache = null; } };
    } });
})();
