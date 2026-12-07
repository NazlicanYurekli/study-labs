// Optics Lab: setups of Marco Fritzsche's and Narain Karedla's labs.
// Build 8: traction force microscopy (TFM). Build 9 (MIET/GIET) is added below when ready.
(() => {
  const h = OL.h, { sel, goals, fmt } = OL.ui;
  const add = def => { const i = OL.pages.findIndex(p => p.id === "free"); OL.pages.splice(i < 0 ? OL.pages.length : i, 0, def); };

  add({ id: "tfm", title: "Build 8: Traction force microscopy", sub: "Marco's lab: beads in a soft gel show the cell's forces",
    blurb: "A cell pulls on a soft gel through its adhesions; fluorescent beads in the gel move, and their movement gives the forces. Choose the gel, the bead density and the tracking precision of your microscope.",
    build: (main, side) => {
      const METHODS = { wf: ["widefield TFM", 1.0, 10], sim: ["TIRF-SIM TFM", 0.5, 5], sted: ["STED TFM", 0.2, 3] };   // [name, bead spacing µm, tracking nm] (this lab's example values)
      const st = { E: 10, nu: 0.5, T: 1000, method: "sim", spacing: 0.5, sigma: 5, pair: false, nuSeen: new Set([0.5]), pull: 1, playing: true };
      const FIELD = 30;                                          // µm
      const cv = h("canvas", { width: "560", height: "560", class: "draw" }), prof = h("canvas", { width: "380", height: "240" });
      main.append(h("h1", {}, "Build 8: Traction force microscopy"),
        h("p", {}, "Barbieri et al. (2021), from Marco's lab: \"The finite diffraction limit of a fluorescence microscope imposes a fundamental upper limit on the bead densities in conventional fluorescence microscopy, profoundly constraining the spatial resolution of TFM.\""),
        h("div", { class: "views" }, h("div", {}, h("div", { class: "vt" }, "top view of the gel: beads (dots) and their measured movement (arrows, magnified)"), cv),
          h("div", {}, h("div", { class: "vt" }, "displacement along a line through two adhesions"), prof,
            h("p", { class: "note" }, "Blue: the true displacement of the gel. Orange: what the beads report (only where there is a bead, with the tracking noise)."))));
      const g = goals([
        { text: "Detect a 250 Pa pull on a 10 kPa gel (beads near the adhesions move more than 3 × the tracking noise)", ok: () => st.T <= 250 && st.E >= 10 && detect() >= 5 },
        { text: "Tell apart two adhesions 1 µm apart (bead spacing at most 0.5 µm, signal above the noise)", ok: () => st.pair && st.spacing <= 0.5 && detect() >= 5 },
        { text: "See what a Poisson's ratio of 0.3 instead of 0.5 does to the displacements", ok: () => st.nuSeen.has(0.3) && st.nuSeen.has(0.5) },
      ]);
      const math = h("div", { class: "math" });
      side.append(h("h3", {}, "Goals"), g, h("h3", {}, "Gel, cell and microscope"),
        h("div", { class: "controls col" },
          h("label", {}, "gel stiffness E", sel([[1, "1 kPa"], [5, "5 kPa"], [10, "10 kPa"], [30, "30 kPa"]], 10, v => { st.E = +v; compute(); })),
          h("label", {}, "Poisson's ratio ν", sel([[0.5, "0.5 (incompressible)"], [0.45, "0.45"], [0.3, "0.3"]], 0.5, v => { st.nu = +v; st.nuSeen.add(+v); compute(); })),
          h("label", {}, "pull of each adhesion", sel([[250, "250 Pa"], [1000, "1 kPa"], [5000, "5 kPa"]], 1000, v => { st.T = +v; compute(); })),
          h("label", {}, "adhesions", sel([["ring", "around the cell"], ["pair", "two, 1 µm apart"]], "ring", v => { st.pair = v === "pair"; compute(); })),
          h("label", {}, "microscope", sel(Object.entries(METHODS).map(([k, m]) => [k, `${m[0]} (beads ${m[1]} µm apart, ${m[2]} nm)`]), "sim", v => { st.method = v; st.spacing = METHODS[v][1]; st.sigma = METHODS[v][2]; makeBeads(); compute(); }))),
        h("p", { class: "note" }, "Bead spacing and tracking precision are this lab's example values for each microscope."),
        h("h3", {}, "The math, with your numbers"), math);
      // adhesions: patches of 1 µm² pulling towards the cell centre, each split into 16 point forces
      function adhesions() {
        if (st.pair) return [[-0.5, 0, 1, 0], [0.5, 0, -1, 0]].map(([x, y, dx, dy]) => ({ x, y, dx, dy }));
        return Array.from({ length: 8 }, (_, k) => { const a = k / 8 * 2 * Math.PI; return { x: 9 * Math.cos(a), y: 6 * Math.sin(a), dx: -Math.cos(a), dy: -Math.sin(a) * 1.5 }; })
          .map(f => { const n = Math.hypot(f.dx, f.dy); return { ...f, dx: f.dx / n, dy: f.dy / n }; });
      }
      let beads = [], disp = [], forces = [];
      function makeBeads() {
        beads = []; const s = st.spacing, rnd = PH.seeded(5);
        for (let x = -FIELD / 2; x < FIELD / 2; x += s) for (let y = -FIELD / 2; y < FIELD / 2; y += s) beads.push([x + (rnd() - 0.5) * s * 0.8, y + (rnd() - 0.5) * s * 0.8]);
      }
      // Boussinesq: surface displacement of an elastic half-space from a point force F at distance r (nm, with E in Pa)
      function uAt(x, y) {
        let ux = 0, uy = 0; const E = st.E * 1000, nu = st.nu;
        for (const f of forces) {
          const rx = x - f.x, ry = y - f.y, r = Math.max(0.15, Math.hypot(rx, ry)), dot = (rx * f.Fx + ry * f.Fy) / (r * r);
          const k = (1 + nu) / (Math.PI * E * r) * 1e3;              // T [Pa] x area [µm²] / r [µm] -> nm
          ux += k * ((1 - nu) * f.Fx + nu * dot * rx); uy += k * ((1 - nu) * f.Fy + nu * dot * ry);
        }
        return [ux, uy];
      }
      function compute() {
        forces = [];
        for (const a of adhesions()) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++)
          forces.push({ x: a.x + (i - 1.5) * 0.25, y: a.y + (j - 1.5) * 0.25, Fx: st.T * a.dx * 0.0625, Fy: st.T * a.dy * 0.0625 });   // 1 µm² split into 16
        const rnd = PH.seeded(11);
        disp = beads.map(([x, y]) => { const [ux, uy] = uAt(x, y); return [ux, uy, ux + st.sigma * PH.gauss(rnd), uy + st.sigma * PH.gauss(rnd)]; });
        update();
      }
      function detect() {      // beads within 1.5 µm of an adhesion whose true displacement exceeds 3 x the tracking noise
        const A = adhesions(); let n = 0;
        beads.forEach(([x, y], i) => { if (A.some(a => Math.hypot(x - a.x, y - a.y) < 1.5) && Math.hypot(disp[i][0], disp[i][1]) > 3 * st.sigma) n++; });
        return n;
      }
      let t = 0, raf;
      function draw() {
        t++; const c = cv.getContext("2d"), S = cv.width, sc = S / FIELD, X = x => S / 2 + x * sc, Y = y => S / 2 - y * sc, pull = 0.5 - 0.5 * Math.cos(t / 40);
        c.fillStyle = "#0f172a"; c.fillRect(0, 0, S, S);
        // the cell
        c.strokeStyle = "rgba(148,163,184,0.7)"; c.lineWidth = 1.5; c.beginPath();
        if (st.pair) c.ellipse(X(0), Y(0), 3.5 * sc, 2.5 * sc, 0, 0, 2 * Math.PI); else c.ellipse(X(0), Y(0), 10 * sc, 7 * sc, 0, 0, 2 * Math.PI); c.stroke();
        for (const a of adhesions()) { c.fillStyle = "rgba(232,135,30,0.85)"; c.fillRect(X(a.x) - 0.5 * sc, Y(a.y) - 0.5 * sc, sc, sc); }
        // beads, moved by the (magnified) displacement while the cell pulls; arrows on a subset
        const mag = 1500 / Math.max(1e-6, maxU());                   // the largest displacement drawn as 1.5 µm
        const step = Math.max(1, Math.round(0.8 / st.spacing));
        c.fillStyle = "rgba(74,222,128,0.85)";
        beads.forEach(([x, y], i) => { const [ux, uy] = disp[i]; c.fillRect(X(x + ux * mag * pull / 1000) - 1, Y(y + uy * mag * pull / 1000) - 1, st.spacing < 0.3 ? 1.5 : 2.5, st.spacing < 0.3 ? 1.5 : 2.5); });
        c.strokeStyle = "rgba(251,191,36,0.9)"; c.lineWidth = 1;
        beads.forEach(([x, y], i) => {
          const ix = Math.round((x + FIELD / 2) / st.spacing), iy = Math.round((y + FIELD / 2) / st.spacing);
          if (ix % step || iy % step) return;
          const [, , mx, my] = disp[i]; const L = Math.hypot(mx, my); if (L < 3 * st.sigma) return;
          c.beginPath(); c.moveTo(X(x), Y(y)); c.lineTo(X(x + mx * mag / 1000), Y(y + my * mag / 1000)); c.stroke();
        });
        c.fillStyle = "#cbd5e1"; c.font = "11px -apple-system, sans-serif"; c.fillText(`${FIELD} × ${FIELD} µm; arrows: measured movement, longest ≈ ${fmt(maxU(), 0)} nm`, 8, S - 8);
        c.fillStyle = "#fff"; c.fillRect(S - 10 - 5 * sc, 12, 5 * sc, 3); c.fillText("5 µm", S - 10 - 5 * sc, 28);
        raf = requestAnimationFrame(draw);
      }
      function maxU() { let m = 0; for (const d of disp) m = Math.max(m, Math.hypot(d[0], d[1])); return m; }
      function update() {
        // profile along the line through the adhesions (y = 0 for the pair, the long axis for the ring)
        const c = prof.getContext("2d"), W = prof.width, H = prof.height; c.clearRect(0, 0, W, H); c.fillStyle = "#fbfcfd"; c.fillRect(0, 0, W, H);
        const xs = st.pair ? [-3, 3] : [-14, 14], pts = [];
        for (let k = 0; k <= 300; k++) { const x = xs[0] + (xs[1] - xs[0]) * k / 300; pts.push([x, uAt(x, 0)[0]]); }
        const near = beads.map((b, i) => [b, i]).filter(([b]) => Math.abs(b[1]) < st.spacing / 2 && b[0] >= xs[0] && b[0] <= xs[1]);
        const all = pts.map(p => p[1]).concat(near.map(([, i]) => disp[i][2])), lo = Math.min(...all, -3 * st.sigma), hi = Math.max(...all, 3 * st.sigma);
        const X = x => 40 + (x - xs[0]) / (xs[1] - xs[0]) * (W - 50), Y = v => H - 25 - (v - lo) / (hi - lo) * (H - 45);
        c.fillStyle = "rgba(200,65,59,0.08)"; c.fillRect(40, Y(3 * st.sigma), W - 50, Y(-3 * st.sigma) - Y(3 * st.sigma));
        c.strokeStyle = "#2F7FC1"; c.lineWidth = 1.6; c.beginPath(); pts.forEach(([x, v], k) => k ? c.lineTo(X(x), Y(v)) : c.moveTo(X(x), Y(v))); c.stroke();
        c.fillStyle = "#E8871E"; for (const [b, i] of near) { c.beginPath(); c.arc(X(b[0]), Y(disp[i][2]), 2.5, 0, 2 * Math.PI); c.fill(); }
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.fillText("sideways displacement (nm)", 44, 14); c.fillText(`${xs[0]} … ${xs[1]} µm along the line; shaded band: ±3 × tracking noise`, 44, H - 6);
        c.fillText(`${fmt(hi, 0)}`, 4, Y(hi) + 4); c.fillText(`${fmt(lo, 0)}`, 4, Y(lo));
        const m = maxU(), Tmin = st.T * 3 * st.sigma / Math.max(m, 1e-9);
        math.innerHTML = `
          <div class="eq">displacement of the gel surface from a point force F at distance r (Boussinesq):<br>u = (1 + ν) / (π E r) · [ (1 − ν) F + ν (F·r̂) r̂ ]</div>
          <div class="eq">${st.pair ? "two adhesions" : "a ring of 8 adhesions"} of 1 µm² each, pulling with ${st.T} Pa on a ${st.E} kPa gel (ν = ${st.nu}) → largest movement <b>${fmt(m, 0)} nm</b></div>
          <div class="eq">tracking noise ${st.sigma} nm per bead → the weakest pull you can still see (3 × noise) ≈ <b>${fmt(Tmin, 0)} Pa</b> (forces and displacements scale together)</div>
          <div class="eq">beads ${st.spacing} µm apart: the displacement field is sampled every ${st.spacing} µm, so features smaller than about ${fmt(2 * st.spacing, 1)} µm are lost</div>
          <div class="eq">Poisson's ratio: ν enters both terms; Javanmardi et al. (2021) from Marco's lab note that a value of 0.5 is usually assumed although the material's own value may differ.</div>
          <div class="note">Barbieri L, Colin-York H, Korobchevskaya K, Li D, Wolfson DL, Karedla N, Schneider F, Ahluwalia BS, Seternes T, Dalmo RA, Dustin ML, Li D, Fritzsche M. Two-dimensional TIRF-SIM-traction force microscopy (2D TIRF-SIM-TFM). Nat Commun. 2021 Apr 12;12(1):2169. doi: 10.1038/s41467-021-22377-9. PMID: 33846317; PMCID: PMC8041833. Javanmardi Y, Colin-York H, Szita N, Fritzsche M, Moeendarbary E. Quantifying cell-generated forces: Poisson\'s ratio matters. Commun Phys. 2021 Nov 4;4:237. doi: 10.1038/s42005-021-00740-y. PMID: 34841089; PMCID: PMC7612038</div>`;
        g.update();
      }
      makeBeads(); compute(); raf = requestAnimationFrame(draw);
      OL.cleanup.push(() => cancelAnimationFrame(raf));
      OL.test = { st, detect, maxU, compute, makeBeads, goals: g };
    } });
})();

// ======================================================================== build 9: MIET / GIET (Narain)
(() => {
  const h = OL.h, { sel, goals, fmt } = OL.ui;
  const add = def => { const i = OL.pages.findIndex(p => p.id === "free"); OL.pages.splice(i < 0 ? OL.pages.length : i, 0, def); };
  add({ id: "miet", title: "Build 9: MIET and GIET", sub: "Narain's lab: the lifetime tells the height above gold or graphene",
    blurb: "A dye close to a thin gold film or a sheet of graphene hands its energy to the surface, so its fluorescence lifetime gets shorter the closer it is: measure the lifetime and read off the height with nanometre precision.",
    build: (main, side) => {
      const st = { kind: "gold10", lam: 660, phi: 0.8, nMed: 1.33, spacer: 0, z: 50, N: 3000, tau0: 4.0, seen: new Set() };
      const cv = h("canvas", { width: "560", height: "330", class: "draw" }), dec = h("canvas", { width: "380", height: "240" });
      main.append(h("h1", {}, "Build 9: MIET and GIET"),
        h("p", {}, "Chen, Karedla and Enderlein (2024): \"MIET/GIET relies on the electrodynamic coupling of a fluorescent emitter to either surface plasmons in a thin metal film (MIET)\" or to graphene, and the lifetime curve is close to a straight line where \"the distance range where the r.h.s. of Eq. (3) is an acceptable approximation is ca. 30–70–nm for MIET (gold layer), and ca. 10–25 nm for GIET (graphene)\"."),
        h("div", { class: "views" }, h("div", {}, h("div", { class: "vt" }, "lifetime against height (calculated for your stack); drag the molecule"), cv),
          h("div", {}, h("div", { class: "vt" }, "the measured decay: photon arrival times after the laser pulse"), dec)));
      const g = goals([
        { text: "On 10 nm gold, measure a 50 nm height to better than 2 nm (ideal limit)", ok: () => st.kind === "gold10" && Math.abs(st.z - 50) <= 3 && prec() < 2 },
        { text: "With graphene, put the molecule where the curve is steepest (10-25 nm)", ok: () => st.kind === "graphene" && st.z >= 10 && st.z <= 25 },
        { text: "At 100 nm height: gold still measures (under 5 nm), graphene no longer does (over 20 nm)", ok: () => st.seen.has("gold100") && st.seen.has("graph100") },
      ]);
      const math = h("div", { class: "math" });
      side.append(h("h3", {}, "Goals"), g, h("h3", {}, "Substrate, dye and measurement"),
        h("div", { class: "controls col" },
          h("label", {}, "substrate", sel([["gold10", "10 nm gold on glass"], ["gold20", "20 nm gold on glass"], ["graphene", "graphene on glass"]], "gold10", v => { st.kind = v; prep(); })),
          h("label", {}, "emission", sel([[580, "580 nm"], [660, "660 nm"], [720, "720 nm"]], 660, v => { st.lam = +v; prep(); })),
          h("label", {}, "quantum yield", sel([[0.3, "0.3"], [0.6, "0.6"], [0.8, "0.8"], [1, "1.0"]], 0.8, v => { st.phi = +v; prep(); })),
          h("label", {}, "sample", sel([[1.33, "water (1.33)"], [1.37, "cell (about 1.37)"]], 1.33, v => { st.nMed = +v; prep(); })),
          h("label", {}, "silica spacer", sel([[0, "none"], [10, "10 nm"]], 0, v => { st.spacer = +v; prep(); })),
          h("label", {}, "photons measured", sel([[500, "500"], [3000, "3,000"], [20000, "20,000"]], 3000, v => { st.N = +v; draw(); })),
          h("label", {}, "free lifetime τ₀", sel([[2.5, "2.5 ns"], [4.0, "4.0 ns"]], 4.0, v => { st.tau0 = +v; draw(); }))),
        h("h3", {}, "The math, with your numbers"), math);
      let curve = [], P = null;
      function prep() {
        const s = MIET.stack(st.kind === "graphene" ? "graphene" : "gold", { lam: st.lam, gold: st.kind === "gold20" ? 20 : 10, spacer: st.spacer, nMedium: st.nMed });
        P = MIET.prepare(st.lam, s.layers, s.sheet);
        curve = []; for (let z = 0.5; z <= 200; z += 1) curve.push([z, MIET.lifetime(P, z, st.phi)]);
        draw();
      }
      const tauAt = z => { const i = Math.max(0, Math.min(curve.length - 2, Math.floor(z - 0.5))), f = (z - curve[i][0]); return curve[i][1] + f * (curve[i + 1][1] - curve[i][1]); };
      const slope = z => (tauAt(Math.min(199, z + 1)) - tauAt(Math.max(0.5, z - 1))) / (Math.min(199, z + 1) - Math.max(0.5, z - 1));
      const prec = () => { const t = tauAt(st.z), s = Math.abs(slope(st.z)); return s > 1e-6 ? (t / Math.sqrt(st.N)) / s : Infinity; };
      let drag = false;
      const X = z => 50 + z / 200 * (cv.width - 70), Y = t => cv.height - 40 - t / 1.15 * (cv.height - 70);
      cv.addEventListener("mousedown", e => { drag = true; setZ(e); });
      window.addEventListener("mousemove", e => { if (drag) setZ(e); });
      window.addEventListener("mouseup", () => { drag = false; });
      function setZ(e) { const r = cv.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * cv.width; st.z = Math.round(Math.max(1, Math.min(200, (x - 50) / (cv.width - 70) * 200))); draw(); }
      function draw() {
        if (!curve.length) return;
        const c = cv.getContext("2d"), W = cv.width, H = cv.height; c.clearRect(0, 0, W, H); c.fillStyle = "#fbfcfd"; c.fillRect(0, 0, W, H);
        c.strokeStyle = "#c9d1dc"; c.beginPath(); c.moveTo(50, 20); c.lineTo(50, H - 40); c.lineTo(W - 20, H - 40); c.stroke();
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center";
        for (const z of [0, 50, 100, 150, 200]) c.fillText(z + " nm", X(z), H - 24);
        c.textAlign = "right"; for (const t of [0, 0.5, 1]) c.fillText(t.toFixed(1), 44, Y(t) + 4);
        c.save(); c.translate(14, H / 2); c.rotate(-Math.PI / 2); c.textAlign = "center"; c.fillText("lifetime τ / τ₀", 0, 0); c.restore();
        c.textAlign = "center"; c.fillText("height above the surface", W / 2, H - 6);
        const band = st.kind === "graphene" ? [10, 25] : [30, 70];
        c.fillStyle = "rgba(47,127,193,0.08)"; c.fillRect(X(band[0]), 20, X(band[1]) - X(band[0]), H - 60);
        c.strokeStyle = "#2F7FC1"; c.lineWidth = 2; c.beginPath(); curve.forEach(([z, t], i) => i ? c.lineTo(X(z), Y(t)) : c.moveTo(X(z), Y(t))); c.stroke();
        const t = tauAt(st.z), sp = prec();
        c.strokeStyle = "rgba(232,135,30,0.5)"; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(X(st.z), H - 40); c.lineTo(X(st.z), Y(t)); c.lineTo(50, Y(t)); c.stroke(); c.setLineDash([]);
        c.fillStyle = "#E8871E"; c.beginPath(); c.arc(X(st.z), Y(t), 7, 0, 2 * Math.PI); c.fill();
        if (isFinite(sp) && sp < 60) { c.strokeStyle = "#E8871E"; c.lineWidth = 3; c.beginPath(); c.moveTo(X(st.z - sp), Y(t)); c.lineTo(X(st.z + sp), Y(t)); c.stroke(); }
        c.fillStyle = "#2b4a6f"; c.textAlign = "left"; c.fillText(`blue band: the near-linear range named in Chen et al. 2024 (${band[0]}-${band[1]} nm)`, 58, 16);
        // decay histogram (TCSPC) for this height
        const d = dec.getContext("2d"), DW = dec.width, DH = dec.height; d.clearRect(0, 0, DW, DH); d.fillStyle = "#fbfcfd"; d.fillRect(0, 0, DW, DH);
        const tau = t * st.tau0, nb = 60, tmax = 3 * st.tau0, bins = new Array(nb).fill(0);
        for (let k = 0; k < Math.min(st.N, 20000); k++) { const at = PH.expo(tau); const b = Math.floor(at / tmax * nb); if (b < nb) bins[b]++; }
        const bm = Math.max(...bins, 1);
        d.fillStyle = "#2F7FC1"; bins.forEach((v, i) => { const hgt = Math.log10(1 + v) / Math.log10(1 + bm) * (DH - 50); d.fillRect(30 + i * (DW - 40) / nb, DH - 25 - hgt, (DW - 40) / nb - 1, hgt); });
        d.fillStyle = "#5d6675"; d.font = "11px -apple-system, sans-serif"; d.fillText(`${st.N} photons, τ = ${fmt(tau, 2)} ns (log scale)`, 34, 14); d.fillText(`0 … ${fmt(tmax, 0)} ns after the pulse`, 34, DH - 8);
        if (st.kind !== "graphene" && st.z === 100) st.seen.add(sp < 5 ? "gold100" : "x"); if (st.kind === "graphene" && st.z === 100 && sp > 20) st.seen.add("graph100");
        math.innerHTML = `
          <div class="eq">emission rate near the surface, relative to free space: S = (S<sub>⊥</sub> + 2 S<sub>∥</sub>)/3 from the Fresnel reflection of the stack (dipole emission near interfaces)</div>
          <div class="eq">lifetime &nbsp; τ/τ₀ = 1 / (1 − φ + φ·S) with quantum yield φ = ${st.phi}: at ${st.z} nm → <b>${fmt(t, 3)}</b> (τ = ${fmt(t * st.tau0, 2)} ns)</div>
          <div class="eq">ideal lifetime precision from N photons (single exponential, no background) &nbsp; σ<sub>τ</sub> = τ/√N = ${fmt(t * st.tau0 / Math.sqrt(st.N) * 1000, 0)} ps</div>
          <div class="eq">height precision &nbsp; σ<sub>h</sub> = σ<sub>τ</sub> / |dτ/dh| = <b>${isFinite(sp) ? fmt(sp, 2) + " nm" : "∞"}</b> (slope ${fmt(Math.abs(slope(st.z)) * 1000, 2)} per µm, in units of τ₀)</div>
          <div class="eq">Hauke et al. (2023): "with a few thousand of detected photons one typically achieves an axial resolution down to a few nanometers". Real data add background, the instrument response and the dye's orientation to this ideal limit.</div>
          <div class="note">${"Chen T, Karedla N, Enderlein J. Nat Commun. 2024;15(1):1789 (PMID 38413608). Hauke L, ..., Karedla N, Rehfeldt F, Enderlein J. ACS Nano. 2023;17(9):8242-8251 (PMID 36995274)."} Gold: Johnson & Christy 1972 optical constants; graphene: a sheet with the conductivity e²/4ħ</div>`;
        g.update();
      }
      prep();
      OL.test = { st, prec, tauAt, prep, draw, goals: g };
    } });
})();
