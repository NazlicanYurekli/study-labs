// Optics Lab: "On the table 7" - MINFLUX on the setup of Balzarotti et al. (2017), fig. S13 and section 6.5: the 642 nm
// laser through a polarization-maintaining fibre, an electro-optic modulator (EOM), a half-wave plate and a Glan-Thompson
// prism, the vortex phase plate (VVP 1a), a quarter-wave plate, two electro-optic deflectors (EOD x, y), a piezo tip/tilt
// mirror, the dichroic DM1, the Leica HCX PL APO 100x/1.40-0.70 oil objective, the sample on a piezo stage, the emission
// filter F2, a multimode fibre as the pinhole and the avalanche photodiodes (APD 1: 420 nm pinhole, APD 2: 2.5 µm).
// Physics: vfocus.js (vectorial focus) and minflux_physics.js (exposures, photon shares, Cramér-Rao bound, MLE).
(() => {
  const h = OL.h, { sel, fmt } = OL.ui, K = OL.tablekit, M = MFX;
  const add = def => { const i = OL.pages.findIndex(p => p.id === "free"); OL.pages.splice(i < 0 ? OL.pages.length : i, 0, def); };
  const BA = "Balzarotti et al. 2017, supplement 6.5", BAS = "Balzarotti et al. 2017, fig. S13 parts list", BAM = "Balzarotti et al. 2017";
  const COL = { "642 nm laser": "#e03131", EOM: "#f59f00", "λ/2 + GT": "#94a3b8", VVP: "#d6336c", "λ/4": "#7048e8", EODs: "#1c7ed6", "tip/tilt mirror": "#66a80f", DM1: "#ae3ec9", objective: "#2e9d5b", sample: "#6f6fe0", F2: "#0f9d8a", "APD 1": "#b38f00", "APD 2": "#a17a00", FPGA: "#868e96" };
  const QW = [[-45, "−45°"], [-22.5, "−22.5°"], [0, "0° (stays linear)"], [22.5, "+22.5°"], [45, "+45°"]];

  add({ id: "t7", title: "On the table 7: MINFLUX", sub: "Balzarotti's setup: the doughnut, its polarization, the pinhole, L, 2 nm",
    blurb: "The MINFLUX microscope of Balzarotti et al. (2017) with its real parts: make the doughnut with the vortex phase plate, give it the right circular polarization so its centre is truly dark, choose the pinhole, choose the pattern size L, and localize one molecule to 2 nm with 500 photons.",
    build: (main) => {
      const S = { vvp: false, qwp: 0, NA: 1.4, det: 2, L: 300, N: 500, mx: 0, my: 0 };
      const st = { step: 0, done: [false, false, false, false, false] };
      let selName = "VVP", lit = new Set(), vz = new Set(), demoOn = false, sim = null, simKey = "";
      const LS = [10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150, 200, 250, 300];
      function physics() {
        const B = M.beam(S.NA, S.qwp, S.vvp), I = (x, y) => M.at(B, x, y), sbr0 = M.sbr0For(S.det, S.NA);
        const mod = M.model(I, S.L, sbr0), crb = M.crb(mod, S.mx, S.my, S.N), crb0 = M.crb(mod, 0, 0, S.N);
        const curve = LS.map(L => [L, M.crb(M.model(I, L, sbr0), 0, 0, S.N)]), other = LS.map(L => [L, M.crb(M.model(I, L, M.sbr0For(3 - S.det, S.NA)), 0, 0, S.N)]);
        let best = curve[0]; for (const c of curve) if (c[1] < best[1]) best = c;
        const fwhmEq = 2 * Math.sqrt(Math.LN2) * B.ringR;                      // the S16 doughnut with the same ring radius
        const s26 = L => L / (2 * Math.sqrt(2 * S.N)) / (1 - L * L * Math.LN2 / (fwhmEq * fwhmEq));
        const sigDet = 0.21 * M.LAMEM / S.NA, au = 1.22 * M.LAMEM / S.NA, d = S.det === 1 ? M.D1 : M.D2;
        const lam = mod.lam(S.mx, S.my), tot = lam.reduce((a, v) => a + v, 0), counts = lam.map(v => S.N * v / tot);
        return { B, I, sbr0, mod, crb, crb0, curve, other, best, fwhmEq, s26, sigDet, au, d, counts, sbr: mod.sbrAt(S.mx, S.my), cam: sigDet / Math.sqrt(S.N), zeroPct: 100 * B.zero / B.crest };
      }
      let cur = null;
      const runSim = (reps = 300) => { const o = cur; sim = M.simulate(o.mod, S.mx, S.my, S.N, reps, 11); simKey = key(); };
      const key = () => JSON.stringify(S);
      // ------------------------------------------------------------ the table
      const cv = h("canvas", { width: "1000", height: "500", class: "bench" }), knobs = h("div", { class: "posbox" }), stepBox = h("div", { class: "card-step" });
      const pupCv = h("canvas", { width: "300", height: "300" }), focCv = h("canvas", { width: "300", height: "300" }), proCv = h("canvas", { width: "320", height: "300" });
      const pinCv = h("canvas", { width: "320", height: "320" }), expCv = h("canvas", { width: "360", height: "360" }), barCv = h("canvas", { width: "220", height: "360" }), curCv = h("canvas", { width: "440", height: "300" });
      const simBtn = h("button", { class: "btn", onclick: () => { runSim(); update(); } }, "▶ localize the molecule 300 times");
      const P = { laser: [60, 380], EOM: [215, 380], gt: [285, 380], VVP: [350, 380], qwp: [410, 380], eodx: [470, 380], eody: [520, 380], tt: [590, 380], dm: [590, 210], obj: [690, 210], F2: [500, 210], lens: [440, 210], fib: [390, 210], apd1: [300, 210], apd2: [390, 110], fpga: [790, 360] };
      function drawTable() {
        const b = K.board(cv, 900, 450, COL, selName), o = cur, ctx = b.ctx; b.clear(450);
        const red = "#f87171", dough = S.vvp ? "#fb7185" : red;
        // fibre from the laser to the collimator
        ctx.strokeStyle = "#fca5a5"; ctx.lineWidth = 2; ctx.beginPath(); for (let x = 95; x <= 140; x += 1) { const y = 380 + 6 * Math.sin((x - 95) / 4); x === 95 ? ctx.moveTo(b.X(x), b.Y(y)) : ctx.lineTo(b.X(x), b.Y(y)); } ctx.stroke();
        b.beam([[150, 380], [590, 380]], red, 3); b.beam([[350, 380], [590, 380], [590, 210], [690, 210]], dough, S.vvp ? 4 : 3);
        b.box(60, 380, 70, 28, "642 nm laser", "642 nm"); b.label("642 nm laser", 60, 402, -4, 12);
        b.box(150, 380, 18, 18, "", ""); b.label("PM fibre + collimator", 128, 340, 0, 10);
        b.box(215, 380, 40, 22, "EOM", "EOM"); b.label("EOM", 215, 402, -4, 12);
        b.plate(272, 380, "#cbd5e1", "λ/2 + GT"); b.box(298, 380, 20, 20, "λ/2 + GT", ""); ctx.strokeStyle = "#cbd5e1"; ctx.beginPath(); ctx.moveTo(b.X(288), b.Y(370)); ctx.lineTo(b.X(308), b.Y(390)); ctx.stroke(); b.label("λ/2 + GT", 285, 402, -4, 12);
        // the vortex plate: a colour wheel when it is in the beam
        if (S.vvp) { for (let a = 0; a < 360; a += 10) { ctx.fillStyle = `hsl(${a},80%,60%)`; ctx.beginPath(); ctx.moveTo(b.X(350), b.Y(380)); ctx.arc(b.X(350), b.Y(380), 13 * b.sx, -a * Math.PI / 180, -(a + 11) * Math.PI / 180, true); ctx.fill(); } }
        else { ctx.strokeStyle = "rgba(214,51,108,0.6)"; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(b.X(350), b.Y(330), 12 * b.sx, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]); b.label("(out of the beam)", 350, 312, 0, 10); }
        b.label("VVP", 350, 402, -4, 12);
        b.plate(410, 380, "#b197fc", "λ/4"); b.label("λ/4", 410, 402, -4, 12); b.label(`${S.qwp > 0 ? "+" : ""}${S.qwp}°`, 410, 362, 0, 10);
        b.box(470, 380, 32, 20, "EODs", "EOD x"); b.box(520, 380, 32, 20, "EODs", "EOD y"); b.label("EODs", 495, 402, -4, 12);
        b.mirror(590, 380, -45, "tip/tilt mirror"); b.label("tip/tilt mirror", 620, 402, -4, 12);
        b.lens(590, 330, "", false, 10); b.lens(590, 270, "", false, 10); b.label("telescope", 640, 300, 0, 10);
        b.mirror(590, 210, -45, "DM1"); ctx.strokeStyle = "#e599f7"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(b.X(581), b.Y(201)); ctx.lineTo(b.X(599), b.Y(219)); ctx.stroke(); b.label("DM1", 615, 192, 0, 12);
        ctx.strokeStyle = "#86efac"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.X(690), b.Y(210), 16 * b.sx, 0, 2 * Math.PI); ctx.stroke(); b.label("objective", 690, 238, -4, 12); b.label("sample on the piezo stage (above)", 700, 186, 0, 10);
        // detection: back through DM1, F2, a lens, the multimode fibre (the pinhole), the APDs
        b.beam([[575, 210], [400, 210]], "#fbbf24", 2, [6, 4]);
        b.plate(500, 210, "#2dd4bf", "F2"); b.label("F2", 500, 232, -4, 12);
        b.lens(440, 210, "", true, 10); b.label("lens", 440, 232, -4, 10);
        const fibTo = S.det === 1 ? P.apd1 : P.apd2;
        ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 2; ctx.beginPath(); const fx0 = 395, fy0 = 210, [fx1, fy1] = S.det === 1 ? [320, 210] : [390, 128];
        for (let k = 0; k <= 40; k++) { const t = k / 40, x = fx0 + (fx1 - fx0) * t + (S.det === 1 ? 0 : 6 * Math.sin(t * 12)), y = fy0 + (fy1 - fy0) * t + (S.det === 1 ? 5 * Math.sin(t * 12) : 0); k ? ctx.lineTo(b.X(x), b.Y(y)) : ctx.moveTo(b.X(x), b.Y(y)); } ctx.stroke();
        b.box(300, 210, 36, 26, "APD 1", "APD 1"); b.label("APD 1 · 420 nm pinhole", 300, 238, -4, 11);
        b.box(390, 110, 36, 26, "APD 2", "APD 2"); b.label("APD 2 · 2.5 µm pinhole", 390, 82, 0, 11);
        b.box(790, 360, 90, 30, "FPGA", "FPGA + PC"); b.label("FPGA", 790, 384, -4, 11);
        ctx.strokeStyle = "rgba(148,163,184,0.5)"; ctx.setLineDash([2, 4]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(b.X(745), b.Y(360)); ctx.lineTo(b.X(520), b.Y(395)); ctx.moveTo(b.X(745), b.Y(352)); ctx.lineTo(b.X(215), b.Y(395)); ctx.moveTo(b.X(745), b.Y(345)); ctx.lineTo(b.X(fibTo[0]), b.Y(fibTo[1] + 14)); ctx.stroke(); ctx.setLineDash([]);
        b.rings(lit, { "642 nm laser": [60, 380, 40], EOM: [215, 380, 26], "λ/2 + GT": [285, 380, 26], VVP: [350, 380, 22], "λ/4": [410, 380, 22], EODs: [495, 380, 40], "tip/tilt mirror": [590, 380, 20], DM1: [590, 210, 20], objective: [690, 210, 24], sample: [690, 210, 30], F2: [500, 210, 20], "APD 1": [300, 210, 28], "APD 2": [390, 110, 28], FPGA: [790, 360, 50] });
        b.foot("top view, schematic; parts from Balzarotti et al. 2017, fig. S13 (the lock lasers and cameras are left out)");
        const role = (t, x, y) => { ctx.fillStyle = "#94a3b8"; ctx.font = "11px -apple-system, sans-serif"; ctx.textAlign = "center"; ctx.fillText(t, b.X(x), b.Y(y)); };
        role("fast power switch", 215, 352); role("clean linear polarization", 285, 340); role("phase 0 → 2π: the doughnut", 350, 352); role("circular polarization", 410, 340);
        role("move the zero in µs", 495, 352); role("laser in, fluorescence out", 590, 160); role("keeps the dye's light", 500, 185); role("fibre core = pinhole", 395, 232); role("counts single photons", 300, 185); role("sets positions, reads counts", 790, 330);
        // the formula of this step, with lines to the parts
        const Q = (x, y) => [b.X(x), b.Y(y)], at = { vvp: Q(350, 380), qwp: Q(410, 380), obj: Q(690, 210), apd: Q(...(S.det === 1 ? P.apd1 : P.apd2)), eod: Q(495, 380), smp: Q(690, 224), eom: Q(215, 380), las: Q(60, 380) };
        const FORM = [
          { title: "STEP 1 · the vortex phase plate makes the doughnut", lines: [{ tpl: "{ph} = ℓ · φ,  ℓ = 1   →   " + (S.vvp ? "a dark centre (doughnut)" : "no plate: a bright spot"), syms: { ph: { t: "phase", c: COL.VVP, to: at.vvp } } }], point: [350, 380, "click the VVP: put it in"] },
          { title: "STEP 2 · the right circular hand", lines: [{ tpl: "{Ez} ∝ e^(i(ℓ+σ)φ): dark on the axis only if ℓ + σ ≠ 0", syms: { Ez: { t: "E", sub: "z", c: COL["λ/4"], to: at.qwp } } }, { tpl: "{z} = " + fmt(o.zeroPct, 2) + " % of the crest at NA " + fmt(S.NA, 2), syms: { z: { t: "I(0)", c: COL.objective, to: at.obj } } }], point: [410, 380, "click the λ/4: turn it"] },
          { title: "STEP 3 · the pinhole sets the background", lines: [{ tpl: "{s} ∝ η(d) / d²,  d = " + (S.det === 1 ? "420 nm" : "2.5 µm") + "  →  SBR = " + fmt(o.sbr0, 2), syms: { s: { t: "SBR", c: COL["APD 1"], to: at.apd } } }, { tpl: "d / AU = " + fmt(o.d / o.au, 2) + "  (AU = 1.22 λ/NA = " + fmt(o.au, 0) + " nm)", syms: {} }], point: [S.det === 1 ? 300 : 390, S.det === 1 ? 210 : 110, "choose the detector (click APD 1)"] },
          { title: "STEP 4 · the pattern size L", lines: [{ tpl: "{L} = " + S.L + " nm  →  σ = " + fmt(o.crb0, 2) + " nm  (best " + fmt(o.best[1], 2) + " nm at L = " + o.best[0] + ")", syms: { L: { t: "L", c: COL.EODs, to: at.eod } } }, { tpl: "background-free: σ ≈ L / (2√(2N)) (eq. S26)", syms: {} }], point: [495, 380, "click the EODs: change L"] },
          { title: "STEP 5 · localize with N photons", lines: [{ tpl: "{N} = " + S.N + " photons,  bound σ = " + fmt(o.crb, 2) + " nm" + (sim ? ",  measured " + fmt(sim.sd, 2) + " nm" : ""), syms: { N: { t: "N", c: COL["APD 1"], to: at.apd } } }, { tpl: "molecule at {r} = (" + S.mx + ", " + S.my + ") nm", syms: { r: { t: "r", sub: "m", c: COL.sample, to: at.smp } } }], point: [690, 216, "press “localize” below; move the sample"] }];
        const F = FORM[st.step]; OL.ov.draw(ctx, b.X(895), b.Y(30), F.lines, { title: F.title, size: 14, anchor: "br" });
        if (!demoOn) OL.ov.pointer(ctx, b.X(F.point[0]) - 6, b.Y(F.point[1]) - 6, F.point[2]);
      }
      // ------------------------------------------------------------ the pictures
      const HOT = "#fb923c";
      function drawViews() {
        const o = cur, B = o.B;
        // 1 the pupil: the plate's phase and the polarization
        { const c = pupCv.getContext("2d"), W = 300, R = 120, cx = 150, cy = 150; c.clearRect(0, 0, W, W); c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, W);
          if (S.vvp) { const im = c.createImageData(W, W); for (let i = 0; i < W; i++) for (let j = 0; j < W; j++) { const x = j - cx, y = cy - i, r = Math.hypot(x, y); const p = 4 * (i * W + j); if (r > R) { im.data[p + 3] = 0; continue; } const a = (Math.atan2(y, x) + 2 * Math.PI) % (2 * Math.PI), col = hsl(a / (2 * Math.PI)); im.data[p] = col[0]; im.data[p + 1] = col[1]; im.data[p + 2] = col[2]; im.data[p + 3] = 150; } const tmp = document.createElement("canvas"); tmp.width = tmp.height = W; tmp.getContext("2d").putImageData(im, 0, 0); c.drawImage(tmp, 0, 0); }
          else { c.fillStyle = "rgba(248,113,113,0.25)"; c.beginPath(); c.arc(cx, cy, R, 0, 2 * Math.PI); c.fill(); }
          c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.5; c.beginPath(); c.arc(cx, cy, R, 0, 2 * Math.PI); c.stroke();
          // the polarization ellipse traced over one period, with an arrow for the turning direction
          const j = OL_jones(S.qwp), sc = 70; c.strokeStyle = "#ffffff"; c.lineWidth = 2.5; c.beginPath();
          for (let k = 0; k <= 64; k++) { const t = 2 * Math.PI * k / 64, x = j[0] * Math.cos(t) + j[1] * Math.sin(t), y = j[2] * Math.cos(t) + j[3] * Math.sin(t); k ? c.lineTo(cx + sc * x * 1.41, cy - sc * y * 1.41) : c.moveTo(cx + sc * x * 1.41, cy - sc * y * 1.41); } c.stroke();
          const t1 = 0.35, ax = j[0] * Math.cos(t1) + j[1] * Math.sin(t1), ay = j[2] * Math.cos(t1) + j[3] * Math.sin(t1), t0 = 0.2, bx = j[0] * Math.cos(t0) + j[1] * Math.sin(t0), by = j[2] * Math.cos(t0) + j[3] * Math.sin(t0);
          if (Math.hypot(ax - bx, ay - by) > 1e-3) { const X1 = cx + sc * ax * 1.41, Y1 = cy - sc * ay * 1.41, ang = Math.atan2(-(ay - by), ax - bx); c.fillStyle = "#fff"; c.beginPath(); c.moveTo(X1 + 9 * Math.cos(ang), Y1 + 9 * Math.sin(ang)); c.lineTo(X1 + 7 * Math.cos(ang + 2.4), Y1 + 7 * Math.sin(ang + 2.4)); c.lineTo(X1 + 7 * Math.cos(ang - 2.4), Y1 + 7 * Math.sin(ang - 2.4)); c.fill(); }
          c.fillStyle = "#e2e8f0"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("objective pupil: colour = phase of the plate", 6, 14);
          const polTxt = Math.abs(S.qwp) === 45 ? "circular" : S.qwp === 0 ? "linear" : "elliptical";
          OL.ov.draw(c, 6, W - 6, [{ tpl: "{ph} = ℓφ (" + (S.vvp ? "plate in" : "no plate") + "),  {pol}: " + polTxt, syms: { ph: { t: "phase", c: "#f783ac", to: S.vvp ? [cx + R * 0.7, cy - R * 0.7] : undefined }, pol: { t: "λ/4 at " + S.qwp + "°", c: "#d0bfff", to: [cx + sc * j[0] * 1.41, cy - sc * j[2] * 1.41] } } }], { anchor: "bl", size: 12 }); }
        // 2 the focus in the sample plane, ±600 nm, and a profile
        { const n = B.nd; let mx = 0; for (const v of B.disp) mx = Math.max(mx, v);
          OL.ui.imgToCanvas(focCv, Array.from(B.disp, v => v / mx), n, v => PH.magma(Math.min(1, v)));
          const c = focCv.getContext("2d"), s = 300 / 1200, cx = 150;
          c.fillStyle = "#fff"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("the focus, 1.2 × 1.2 µm (vectorial calculation)", 6, 14); c.fillRect(220, 285, 200 * s, 3); c.fillText("200 nm", 222, 280);
          OL.ov.draw(c, 6, 268, [{ tpl: "{z} = " + fmt(o.zeroPct, 2) + " %,  {c}: r = " + B.ringR + " nm", syms: { z: { t: "I(0)/I_crest", c: "#5eead4", to: [cx, cx] }, c: { t: "crest", c: "#fde68a", to: [cx + B.ringR * s, cx] } } }], { anchor: "bl", size: 12 }); }
        { const c = proCv.getContext("2d"), W = 320, H = 300, l = 40, bb = H - 34, t = 70, r = W - 10, n = B.nd, cd = (n - 1) / 2; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); K.axes(c, W, H, l, bb, t, r, "x across the focus (nm)", "intensity (crest = 1)");
          const X = x => l + (r - l) * (x + 600) / 1200, Y = v => bb - (bb - t) * Math.min(1.05, v) / 1.05;
          const line = (arr, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let j = 0; j < n; j++) { const x = X(B.xd[j]), y = Y(arr[cd * n + j]); j ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); };
          line(B.disp, "#e0457b", 2); line(B.zshare, "#7048e8", 1.5);
          c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (const x of [-600, -300, 0, 300, 600]) c.fillText(String(x), X(x), bb + 12); c.textAlign = "right"; for (const v of [0, 0.5, 1]) c.fillText(String(v), l - 4, Y(v) + 4);
          c.textAlign = "left"; c.fillStyle = "#e0457b"; c.fillText("total", r - 90, t + 12); c.fillStyle = "#7048e8"; c.fillText("part along the axis, |E_z|²", r - 160, t + 26);
          OL.ov.draw(c, 6, 4, [{ tpl: "{Ez} ∝ e^(i(ℓ+σ)φ):  ℓ + σ = " + (S.vvp ? (Math.abs(S.qwp) === 45 ? (S.qwp < 0 ? "2 → dark centre" : "0 → bright z-part") : "0 and 2 mixed") : "σ (no plate)"), syms: { Ez: { t: "E", sub: "z", c: "#7048e8", to: [X(0), Y(B.zshare[cd * n + cd])] } } }], { title: "why the hand of the circular polarization matters", size: 12, dark: false }); }
        // 3 the pinhole in the sample plane
        { const c = pinCv.getContext("2d"), W = 320, cx = 160, cy = 165, s = 280 / 3000; c.clearRect(0, 0, W, W); c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, W);
          const im = c.createImageData(W, W); for (let i = 0; i < W; i++) for (let j = 0; j < W; j++) { const x = (j - cx) / s, y = (i - cy) / s, v = Math.exp(-(x * x + y * y) / (2 * o.sigDet ** 2)), col = PH.magma(Math.min(1, 0.12 + 0.88 * v)); const p = 4 * (i * W + j); im.data[p] = col[0]; im.data[p + 1] = col[1]; im.data[p + 2] = col[2]; im.data[p + 3] = 255; } c.putImageData(im, 0, 0);
          const ring = (d, col, w, dash) => { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); c.arc(cx, cy, d / 2 * s, 0, 2 * Math.PI); c.stroke(); c.setLineDash([]); };
          ring(o.au, "#94a3b8", 1, [3, 3]); ring(M.D1, S.det === 1 ? "#fde047" : "#a3a3a3", S.det === 1 ? 3 : 1.5); ring(M.D2, S.det === 2 ? "#fde047" : "#a3a3a3", S.det === 2 ? 3 : 1.5);
          c.fillStyle = "#e2e8f0"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("sample plane, 3 × 3 µm: the molecule's light and an even background", 6, 14);
          OL.ov.draw(c, W - 6, 26, [{ tpl: "{d1} = 420 nm = " + fmt(M.D1 / o.au, 2) + " AU", syms: { d1: { t: "APD 1", c: "#fde047", to: [cx + M.D1 / 2 * s * 0.71, cy - M.D1 / 2 * s * 0.71] } } }, { tpl: "{d2} = 2.5 µm = " + fmt(M.D2 / o.au, 1) + " AU", syms: { d2: { t: "APD 2", c: "#fde047", to: [cx - M.D2 / 2 * s * 0.71, cy + M.D2 / 2 * s * 0.71] } } }, { tpl: "SBR = " + fmt(o.sbr0, 2) + " (at L = 100 nm)", syms: {} }], { anchor: "tr", size: 12 }); }
        // 4 the four exposures, the precision map and the localizations
        { const c = expCv.getContext("2d"), W = 360, half = 0.8 * Math.max(S.L, 40), s = W / (2 * half), cx = W / 2, cy = W / 2, X = x => cx + x * s, Y = y => cy - y * s;
          c.clearRect(0, 0, W, W);
          // precision across the field of view (the bound for N photons), as a background map
          const g = 36, cell = W / g, vals = []; for (let i = 0; i < g; i++) for (let j = 0; j < g; j++) { const x = (j + 0.5) * cell / s - half, y = half - (i + 0.5) * cell / s; vals.push(M.crb(o.mod, x, y, S.N)); }
          for (let i = 0; i < g; i++) for (let j = 0; j < g; j++) { const v = vals[i * g + j], q = Math.max(0, Math.min(1, 1 - Math.log(v / 0.5) / Math.log(40))), col = PH.magma(0.08 + 0.8 * q); c.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`; c.fillRect(j * cell, i * cell, cell + 0.5, cell + 0.5); }
          c.strokeStyle = "rgba(255,255,255,0.6)"; c.setLineDash([4, 4]); c.beginPath(); c.arc(cx, cy, S.L / 2 * s, 0, 2 * Math.PI); c.stroke(); c.setLineDash([]);
          o.mod.pos.forEach(([px, py], i) => { c.strokeStyle = "#5eead4"; c.lineWidth = 2; c.beginPath(); c.arc(X(px), Y(py), 6, 0, 2 * Math.PI); c.stroke(); c.fillStyle = "#5eead4"; c.font = "bold 11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(String(i), X(px) + (i ? 12 * Math.cos(2 * Math.PI * i / 3) : 0), Y(py) - (i ? 12 * Math.sin(2 * Math.PI * i / 3) : 10) + 4); });
          if (sim && simKey === key()) { c.fillStyle = "rgba(255,255,255,0.75)"; for (const e of sim.est) c.fillRect(X(e[0]) - 1, Y(e[1]) - 1, 2, 2); }
          c.fillStyle = "#fb7185"; c.beginPath(); c.arc(X(S.mx), Y(S.my), 5, 0, 2 * Math.PI); c.fill();
          c.fillStyle = "#fff"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(`field ±${fmt(half, 0)} nm; bright = precise (bound for ${S.N} photons)`, 6, 14);
          OL.ov.draw(c, 6, W - 6, [{ tpl: "{L} = " + S.L + " nm,  zeros at {ri}", syms: { L: { t: "L", c: "#ffffff", to: [X(S.L / 2 * Math.cos(-0.6)), Y(S.L / 2 * Math.sin(-0.6))] }, ri: { t: "r", sub: "i", c: "#5eead4", to: [X(o.mod.pos[1][0]), Y(o.mod.pos[1][1])] } } }, { tpl: "molecule {rm},  σ = " + fmt(o.crb, 2) + " nm" + (sim && simKey === key() ? ", measured " + fmt(sim.sd, 2) : ""), syms: { rm: { t: "r", sub: "m", c: "#fb7185", to: [X(S.mx), Y(S.my)] } } }], { anchor: "bl", size: 12 }); }
        { const c = barCv.getContext("2d"), W = 220, H = 360, l = 30, bb = H - 120, t = 40; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
          const m = Math.max(...o.counts) * 1.15, bw = 30;
          o.counts.forEach((v, i) => { const x = l + 10 + i * (bw + 12), hh = (bb - t) * v / m; c.fillStyle = "#14b8a6"; c.fillRect(x, bb - hh, bw, hh); c.fillStyle = "#1d2430"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("n" + "₀₁₂₃"[i], x + bw / 2, bb + 14); c.fillText(fmt(v, 0), x + bw / 2, bb - hh - 4); });
          c.strokeStyle = "#cbd5e1"; c.beginPath(); c.moveTo(l, t); c.lineTo(l, bb); c.lineTo(W - 6, bb); c.stroke(); c.fillStyle = "#5d6675"; c.textAlign = "left"; c.fillText("expected photons per exposure", 6, 14);
          OL.ov.draw(c, 6, H - 6, [{ tpl: "{p} = (C·I(r_m − r_i) + b) / Σ", syms: { p: { t: "p", sub: "i", c: "#0f766e", to: [l + 10 + bw / 2, bb - (bb - t) * o.counts[0] / m - 16] } } }, { tpl: "n_i ≈ N·p_i,  SBR here " + fmt(o.sbr, 1), syms: {} }], { anchor: "bl", size: 11, dark: false, title: "eq. (S27)" }); }
        // 5 precision against L
        { const c = curCv.getContext("2d"), W = 440, H = 300, l = 44, bb = H - 32, t = 70, r = W - 10; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); K.axes(c, W, H, l, bb, t, r, "pattern diameter L (nm)", "precision σ (nm)");
          const ymax = Math.max(4, Math.min(20, 2.2 * o.best[1] * 3)), X = L => l + (r - l) * (L - 10) / 290, Y = v => bb - (bb - t) * Math.min(1, v / ymax);
          const pl = (pts, col, w, dash) => { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); pts.forEach(([L, v], i) => i ? c.lineTo(X(L), Y(v)) : c.moveTo(X(L), Y(v))); c.stroke(); c.setLineDash([]); };
          pl(LS.filter(L => L < 0.9 * o.fwhmEq / Math.sqrt(Math.LN2)).map(L => [L, o.s26(L)]), "#0f9d8a", 1.5, [5, 4]); pl(o.other, "#a3a3a3", 1.5, [2, 3]); pl(o.curve, "#1d4ed8", 2.5);
          c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (const L of [10, 50, 100, 150, 200, 250, 300]) c.fillText(String(L), X(L), bb + 12); c.textAlign = "right"; for (const v of [0, ymax / 2, ymax]) c.fillText(fmt(v, 1), l - 4, Y(v) + 4);
          const yL = M.crb(o.mod, 0, 0, S.N); c.fillStyle = "#16a34a"; c.beginPath(); c.arc(X(o.best[0]), Y(o.best[1]), 4, 0, 2 * Math.PI); c.fill(); c.fillStyle = "#e0457b"; c.beginPath(); c.arc(X(S.L), Y(yL), 6, 0, 2 * Math.PI); c.fill();
          c.textAlign = "left"; c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#1d4ed8"; c.fillText(`APD ${S.det} (yours)`, r - 120, bb - 40); c.fillStyle = "#737373"; c.fillText(`APD ${3 - S.det}`, r - 120, bb - 26); c.fillStyle = "#0f9d8a"; c.fillText("no background (eq. S26)", r - 140, bb - 12);
          const iLo = o.curve.findIndex(([L]) => L >= 15);
          OL.ov.draw(c, 6, 4, [{ tpl: "{s}: from the Fisher information, eq. (S24)", syms: { s: { t: "σ", c: "#e0457b", to: [X(S.L), Y(yL)] } } }, { tpl: "{bg}: too little signal near the zeros", syms: { bg: { t: "background", c: "#1d4ed8", to: [X(o.curve[iLo][0]), Y(o.curve[iLo][1])] } } }], { title: `N = ${S.N} photons, molecule at the centre`, size: 12, dark: false }); }
      }
      const hsl = q => { const a = q * 6, f = a - Math.floor(a), v = [[1, f, 0], [1 - f, 1, 0], [0, 1, f], [0, 1 - f, 1], [f, 0, 1], [1, 0, 1 - f]][Math.floor(a) % 6]; return v.map(u => Math.round(70 + 170 * u)); };
      const OL_jones = deg => VF.jones(deg);
      // ------------------------------------------------------------ steps
      const steps = [
        { title: "Step 1: make the doughnut with the vortex phase plate", guide: { what: "The VVP 1a is a glass plate whose thickness grows with the angle around its centre, so the beam's phase grows from 0 to 2π once around the axis.", why: "Light from opposite sides of the pupil then arrives at the focus with opposite phase and cancels in the middle: the focus becomes a ring with a dark centre (Balzarotti et al.: “shaped by a vortex phase mask forming a doughnut”).", doit: "Click the <b>VVP</b> on the table and put it in the beam.", see: "Picture 1 shows the colour wheel of the phase; picture 2 turns from a bright spot into a ring." }, text: ["Put the vortex phase plate into the beam."], ok: () => S.vvp },
        { title: "Step 2: circular polarization of the right hand", guide: { what: "The quarter-wave plate turns the linear polarization into circular, left- or right-handed depending on its angle.", why: "At NA 1.40 the light reaches the focus at steep angles, so part of its field points along the axis (E<sub>z</sub>). That part turns as e<sup>i(ℓ+σ)φ</sup>: with ℓ + σ = 0 it does not cancel and fills the centre; only the matching hand keeps the centre dark. The paper reached a minimum below 0.2 % of the crest.", doit: "Click the <b>λ/4</b> and try +45°, 0° and −45°; keep the angle that makes the centre darkest. Then lower the NA with the objective's iris and watch the wrong hand matter less.", see: "Picture 2: the centre goes dark (I(0) ≈ 0.2 % of the crest, the measured floor); the purple E<sub>z</sub> curve vanishes in the middle." }, text: ["Turn the quarter-wave plate until the doughnut's centre is dark."], ok: o => S.vvp && o.zeroPct < 0.5 },
        { title: "Step 3: the pinhole: APD 1 or APD 2", guide: { what: "A multimode fibre in front of each APD acts as the confocal pinhole: 420 nm (APD 1) or 2.5 µm (APD 2), measured in the sample.", why: "The molecule's light fits through the small pinhole almost completely, but an even background passes in proportion to the pinhole's area: (2500/420)² ≈ 35 times more through the large one. In MINFLUX the molecule sits near a zero, so its signal is small and the background matters a lot.", doit: "Click <b>APD 1</b> (or choose it in the parts menu), answer the question in the card “How much background passes”, and compare the two SBR values.", see: "Picture 3: the yellow ring shrinks to 420 nm, just inside the Airy unit; SBR rises from 0.44 to 13.6 (the value in the paper's fig. 3)." }, text: ["Choose APD 1 with the 420 nm pinhole."], ok: () => S.det === 1 },
        { title: "Step 4: the pattern size L", guide: { what: "The EODs put the doughnut's zero at four places: the centre and three corners of a triangle on a circle of diameter L (eq. S23).", why: "Near a zero the intensity grows as r², so a smaller L makes the photon counts change faster with the molecule's position: the bound shrinks about as L/(2√(2N)) (eq. S26). But a smaller L also leaves less signal near the zeros, and below some L the background wins (“introduces a limit to the usable beam separation parameter”).", doit: "Click the <b>EODs</b> and lower L from 300 nm; find the L with the best precision for N = 500 photons (picture 5).", see: "Picture 5: your pink point reaches the bottom of the blue curve (green point); with APD 2 the grey curve has its bottom at a much larger L." }, text: ["Find the best pattern size L."], ok: o => o.crb0 <= 1.1 * o.best[1] },
        { title: "Step 5: localize the molecule", guide: { what: "With the four exposures the molecule gives photon counts n₀…n₃; the most likely position is where the model's shares p<sub>i</sub> best match them (maximum likelihood).", why: "Repeating it 300 times shows the real spread; it should match the bound (the paper: the MLE's “precision was found to converge to the CRB” for N ≳ 100). The bound is best in the centre and worse towards the edge of the circle.", doit: "Set L = 100 nm and N = 500 (the paper's conditions), press <b>localize the molecule 300 times</b>, then move the <b>sample</b> towards the dashed circle and localize again.", see: "Picture 4: the cloud of white dots around the pink molecule has σ ≈ 2 nm in the centre (the paper measured 2 nm) and spreads out at the edge." }, text: ["Localize the molecule with 500 photons."], ok: () => sim && simKey === key() && S.N >= 500 && sim.sd <= 2.2 && Math.abs(sim.sd / cur.crb - 1) < 0.25 },
      ];
      const g = OL.formulas.chips(steps, st, k => { st.step = k; update(); });
      const GROUPS = { dough: ["vvp", "zero"], pin: ["au", "sbr"], pos: ["pos", "share", "mle"], prec: ["crb", "s26", "cam"] };
      const fb = OL.formulas.boards({ colors: COL, onLight: s => { lit = s; drawTable(); }, onPick: n => { if (knobDefs[n]) { selName = n; update(); } }, onChange: () => update() }, GROUPS);
      OL.vizHover = s => { vz = s; if (cur) drawViews(); };
      OL.cleanup.push(() => { OL.vizHover = null; });
      function cards(o) {
        return [
          { id: "vvp", steps: [0], title: "The phase the vortex plate adds", lhs: "ph", rhs: "{l} · {phi}", terms: { ph: { sym: "phase" }, l: { sym: "ℓ", val: "1", part: "VVP", how: "the plate's topological charge: one full 2π turn once around the axis (VVP 1a)" }, phi: { sym: "φ", val: "0 … 2π", how: "the angle around the beam's axis" } },
            result: S.vvp ? "in the beam: the focus is a ring with a dark centre" : "<span class='noc'>out of the beam: the focus is a bright spot</span>",
            quotes: [{ src: "balzarotti2017.txt", text: "VVP: VVP 1a (RPC Photonics, Rochester, NY, USA)", cite: BAS }, { src: "balzarotti2017.txt", text: "is shaped by a vortex phase mask forming a doughnut intensity", cite: BAM + ", fig. 2 legend" }] },
          { id: "zero", steps: [1], title: "How dark the centre is", lead: "The light that reaches the focus at an angle θ has a part along the axis, E<sub>z</sub> ∝ sin θ, which turns around the axis as e<sup>i(ℓ+σ)φ</sup>; σ = ±1 is the hand of the circular polarization.",
            lhs: "z", rhs: "|E<sub>z</sub>(0)|² ≠ 0 only if {l} + {s} = 0", terms: { z: { sym: "I(0)" }, l: { sym: "ℓ", val: S.vvp ? "1" : "0", part: "VVP", how: "the plate's charge" }, s: { sym: "σ", val: Math.abs(S.qwp) === 45 ? (S.qwp < 0 ? "+1" : "−1") : "a mix (not circular)", part: "λ/4", how: `the quarter-wave plate at ${S.qwp}° to the linear polarization` } },
            result: `${fmt(o.zeroPct, 2)} % of the crest${S.vvp && o.zeroPct < 0.5 ? " <span class='okc'>✓ dark: only the 0.2 % floor is left</span>" : ""}`,
            sim: { what: "the vectorial focus calculation (NA " + fmt(S.NA, 2) + ", 642 nm) gives in the centre", val: `${fmt(o.zeroPct, 2)} % of the crest; ring radius ${o.B.ringR} nm`, agree: null, why: "The 0.2 % floor is added on purpose: it is the paper's measured upper limit for the minimum. A perfect calculation with the right hand gives 10⁻⁷." },
            deriv: ["Why the hand matters", ["A circular polarization of hand σ carries the angle factor e<sup>iσφ</sup> in its axial part, and the plate adds e<sup>iℓφ</sup>.", "On the axis all angles φ meet; a part that turns as e<sup>imφ</sup> adds up to zero there unless m = 0.", "The transverse parts turn as e<sup>iℓφ</sup> (m = 1) and vanish; the axial part turns as e<sup>i(ℓ+σ)φ</sup>, so σ = −ℓ leaves a bright spot.", "E<sub>z</sub> grows with sin θ: at NA 0.3 the wrong hand fills the centre to about 8 %, at NA 1.40 to about 88 % (this calculation)."]],
            quotes: [{ src: "balzarotti2017.txt", text: "The beams are focused to a Gaussian or doughnut-shaped excitation spot with circular polarization.", cite: BA }, { src: "balzarotti2017.txt", text: "experiments, the doughnut minimum amounted to < 0.2 % of the doughnut crest (fig. S7).", cite: BAM }] },
          { id: "au", viz: "pin", steps: [2], title: "The pinhole in Airy units", lhs: "d", rhs: "{d0} / (1.22 · {le} / {NA})", terms: { d: { sym: "d / AU" }, d0: { sym: "d", val: S.det === 1 ? "420 nm" : "2.5 µm", part: S.det === 1 ? "APD 1" : "APD 2", how: "the effective pinhole diameter in the sample, from the paper" }, le: { sym: "λ<sub>em</sub>", val: "700 nm", part: "F2", how: "the centre of the ET700/75m band" }, NA: { sym: "NA", val: fmt(S.NA, 2), part: "objective", how: "HCX PL APO 100×/1.40-0.70 oil, with its iris" } },
            result: `${fmt(o.d / o.au, 2)} AU`,
            quotes: [{ src: "balzarotti2017.txt", text: "The APDs are coupled to multimode fibers which act as detection pinhole for spatial filtering.", cite: BA }, { src: "balzarotti2017.txt", text: "The effective pinhole diameter for APD 1 and APD 2 are 420 nm and 2.5 µm, respectively.", cite: BA }] },
          { id: "sbr", viz: "pin", steps: [2], title: "How much background passes", lead: "Model: the signal-to-background ratio is 13.6 with APD 1 at NA 1.40 (the paper's fig. 3, L = 100 nm); other pinholes scale it by the share η of the molecule's light inside the pinhole over the pinhole's area (an even background: an assumption).",
            lhs: "SBR", rhs: "13.6 · ({eta} / η(420)) · (420 / {d})²", terms: { SBR: { sym: "SBR" }, eta: { sym: "η(d)", val: fmt(M.eta(o.d, S.NA), 3), how: "share of a Gaussian spot (σ = 0.21 λ<sub>em</sub>/NA) inside the pinhole" }, d: { sym: "d", val: `${o.d} nm`, part: S.det === 1 ? "APD 1" : "APD 2", how: "pinhole diameter in the sample" } },
            result: `${fmt(o.sbr0, 2)}`, ask: { label: "how many times more background passes the 2.5 µm pinhole than the 420 nm one?", answer: (2500 / 420) ** 2, unit: "×", tol: 0.03 },
            quotes: [{ src: "balzarotti2017.txt", text: "The signal-to-background ratio (𝑆𝐵𝑅) was 13.6 at the central pixel.", cite: BAM + ", fig. 3 legend" }, { src: "balzarotti2017.txt", text: "APD 1 is used for imaging whereas APD 2 is used for tracking applications.", cite: BA }] },
          { id: "pos", viz: "pos", steps: [3], title: "Where the EODs put the zeros", lhs: "r", rhs: "({L}/2) · (cos(2πi/3), sin(2πi/3)),  i = 1, 2, 3;  r₀ = 0", terms: { r: { sym: "r<sub>i</sub>" }, L: { sym: "L", val: `${S.L} nm`, part: "EODs", how: "the pattern diameter, set by the EOD voltages" } },
            result: `outer zeros ${fmt(S.L / 2, 0)} nm from the centre`, ask: { label: `how far from the centre is each outer zero for L = ${S.L} nm (nm)?`, answer: S.L / 2, unit: "nm", tol: 0.01 },
            quotes: [{ src: "balzarotti2017.txt", text: "preferably arranged as an equilateral triangle (fig. 2B)", cite: BAM }, { src: "balzarotti2017.txt", text: "allowed us to set the doughnut zero within < 5 µs and with ≪ 1 nm precision to arbitrary coordinates", cite: BAM }, { src: "balzarotti2017.txt", text: "EODx and EODy: M-311-A (Conoptics Inc., Danbury, CT, USA)", cite: BAS }] },
          { id: "share", viz: "pos", steps: [3, 4], title: "The share of photons in each exposure (eq. S27)", lhs: "p", rhs: "({C} · I(r<sub>m</sub> − r<sub>i</sub>) + {b}) / Σ<sub>j</sub> (C · I(r<sub>m</sub> − r<sub>j</sub>) + b)", terms: { p: { sym: "p<sub>i</sub>" }, C: { sym: "C", val: fmt(o.mod.C, 1), how: "the molecule's brightness, set by the SBR" }, b: { sym: "b", val: "1", how: "background per exposure (the unit)" } },
            result: `p = (${o.counts.map(v => fmt(v / S.N, 3)).join(", ")})`, quotes: [{ src: "balzarotti2017.txt", text: "We assume that all relevant background contributions follow Poissonian statistics", cite: BAM + ", supplement 2.2" }] },
          { id: "mle", viz: "pos", steps: [4], title: "The most likely position", lhs: "rm", rhs: "the r where {p}(r) best explains {n}", terms: { rm: { sym: "r̂<sub>m</sub>" }, p: { sym: "p<sub>i</sub>", card: "share", how: "the model's shares" }, n: { sym: "n<sub>i</sub>", val: o.counts.map(v => fmt(v, 0)).join(", "), part: "APD 1", how: "photon counts (expected values shown)" } },
            result: sim && simKey === key() ? `300 localizations: σ = ${fmt(sim.sd, 2)} nm, bias ${fmt(sim.bias, 2)} nm` : "press “localize the molecule 300 times”",
            sim: sim && simKey === key() ? { what: "the spread of 300 maximum-likelihood localizations", val: `${fmt(sim.sd, 2)} nm`, agree: Math.abs(sim.sd / o.crb - 1) < 0.15, diff: `bound ${fmt(o.crb, 2)} nm`, why: "Each run draws N photons over the four exposures with the shares p<sub>i</sub> and finds the most likely position on a grid." } : null,
            quotes: [{ src: "balzarotti2017.txt", text: "its precision was found to converge to the CRB", cite: BAM }] },
          { id: "crb", viz: "prec", steps: [3, 4], title: "The best possible precision (Cramér-Rao bound, eq. S24)", lead: "The Fisher information F = N Σ<sub>i</sub> ∇p<sub>i</sub> ∇p<sub>i</sub>ᵀ / p<sub>i</sub> says how fast the shares change with the position; σ is the mean of the two variances of F⁻¹.",
            lhs: "s", rhs: "√( (F⁻¹<sub>xx</sub> + F⁻¹<sub>yy</sub>) / 2 ),  F ∝ {N}", terms: { s: { sym: "σ" }, N: { sym: "N", val: String(S.N), part: "EOM", how: "photons per localization (set by the laser power and the time)" } },
            result: `${fmt(o.crb, 2)} nm here, ${fmt(o.crb0, 2)} nm in the centre`,
            sim: { what: "scanning L from 10 to 300 nm, the bound is smallest at", val: `L = ${o.best[0]} nm (${fmt(o.best[1], 2)} nm)`, agree: null, why: "Smaller L sharpens the zeros' information; the background sets the limit." },
            quotes: [{ src: "balzarotti2017.txt", text: "introduces a limit to the usable beam separation parameter", cite: BAM + ", supplement 2.2" }, { src: "balzarotti2017.txt", text: "At the center of an 𝐿 = 100 nm field of view, 𝑁 = 500 photons were sufficient for obtaining 2 nm precision", cite: BAM }] },
          { id: "s26", viz: "prec", steps: [3], title: "Without background (eq. S26)", lead: "For the paper's doughnut model (eq. S16) the bound at the centre is σ = L/(2√(2N)) / (1 − L² ln2 / fwhm²); for L much smaller than the beam it grows linearly with L. This page's test reproduces it exactly; a hair away from the centre the central exposure adds information and the bound is about 11 % lower.",
            lhs: "s", rhs: "{L} / (2√(2 · {N})) / (1 − L² ln2 / {f}²)", terms: { s: { sym: "σ<sub>0</sub>" }, L: { sym: "L", val: `${S.L} nm`, part: "EODs", how: "pattern diameter" }, N: { sym: "N", val: String(S.N), part: "EOM", how: "photons" }, f: { sym: "fwhm", val: `${fmt(o.fwhmEq, 0)} nm`, how: "the eq. S16 doughnut with the same ring radius as the calculated one (an approximation)" } },
            result: S.L < 0.9 * o.fwhmEq / Math.sqrt(Math.LN2) ? `${fmt(o.s26(S.L), 2)} nm` : "L is too large for this formula",
            quotes: [{ src: "balzarotti2017.txt", text: "the CRB scales linearly with the beam separation", cite: BAM + ", supplement 2.2" }] },
          { id: "cam", viz: "prec", steps: [4], title: "The same photons on an ideal camera", lhs: "s", rhs: "{sp} / √{N}", terms: { s: { sym: "σ<sub>cam</sub>" }, sp: { sym: "σ<sub>PSF</sub>", val: `${fmt(o.sigDet, 0)} nm`, how: "0.21 λ<sub>em</sub>/NA" }, N: { sym: "N", val: String(S.N), part: "EOM", how: "photons" } },
            result: `${fmt(o.cam, 2)} nm: MINFLUX is ${fmt(o.cam / o.crb0, 1)}× better here`,
            quotes: [{ src: "balzarotti2017.txt", text: "Generally, the precision obtained with MINFLUX is higher than that achievable by a camera (fig. 3D-E).", cite: BAM }] },
        ];
      }
      // ------------------------------------------------------------ demonstration
      function demo() {
        const saved = JSON.stringify(S), savedStep = st.step; demoOn = true;
        Object.assign(S, { vvp: false, qwp: 45, NA: 1.4, det: 2, L: 300, N: 500, mx: 0, my: 0 });
        const seg = (dur, caption, at) => ({ dur, caption, at });
        const segs = [
          seg(3500, "<b>No plate: a bright spot.</b> A molecule in the middle gives the most photons; the position is read from the shape of the spot, as on a camera.", () => { S.vvp = false; }),
          seg(3500, "<b>The vortex plate in, but the wrong circular hand:</b> at NA 1.40 the axial part of the field fills the centre (88 % of the crest).", () => { S.vvp = true; S.qwp = 45; }),
          seg(3500, "<b>The right hand (λ/4 at −45°):</b> the axial part also cancels, the centre is dark down to the 0.2 % floor.", () => { S.qwp = -45; }),
          seg(3500, "<b>APD 1, the 420 nm pinhole:</b> 35× less background than the 2.5 µm one; SBR 13.6.", () => { S.det = 1; }),
          seg(6000, "<b>Shrinking L from 300 to 30 nm:</b> the zeros come closer to the molecule and the bound drops, until the background stops it.", u => { S.L = LS.reduce((a, L) => Math.abs(L - (300 - 270 * u)) < Math.abs(a - (300 - 270 * u)) ? L : a, 300); })];
        OL.formulas.demo(segs, { title: "from a bright spot to 1 nm", host: main.querySelectorAll(".fpanel")[1], onTick: () => update(true),
          onEnd: keep => { demoOn = false; if (!keep) { Object.assign(S, JSON.parse(saved)); st.step = savedStep; } syncSelects(); update(); } });
      }
      // ------------------------------------------------------------ page
      const SEL = {}, ctl = (label, opts, v, f, k) => { const e = sel(opts, v, x => { f(x); update(); }); SEL[k] = e; return h("label", {}, label, e); };
      const syncSelects = () => { SEL.vvp.value = S.vvp ? "1" : "0"; SEL.qwp.value = String(S.qwp); SEL.NA.value = String(S.NA); SEL.det.value = String(S.det); SEL.L.value = String(S.L); SEL.N.value = String(S.N); };
      const PN = OL.formulas.panel;
      const partsList = h("table", { class: "plist" }, h("tr", {}, h("th", {}, "part"), h("th", {}, "maker and number (fig. S13)"), h("th", {}, "what it does here")),
        ...[["Laser 1", "VFL-P-1500-642, MPB Communications", "642 nm excitation"], ["EOM", "LM 0202 P 5W + LIV 20, Qioptiq", "switches and sets the power in µs"], ["GT, λ/2", "Glan-Thompson prism and half-wave plate, B. Halle", "a clean linear polarization"], ["VVP", "VVP 1a, RPC Photonics", "the vortex phase: the doughnut"], ["λ/4", "quarter-wave plate, B. Halle", "the circular polarization"], ["EOD x, y", "M-311-A, Conoptics (amplifiers PZD700A, WMA-300)", "moves the zero to the four positions"], ["tip/tilt", "PSH-10/2 + EVD300, piezosystem jena", "the large moves (about 20 × 20 µm)"], ["DM1", "Z488/633RDC, Chroma", "reflects the laser, passes the fluorescence"], ["objective", "HCX PL APO 100x/1.40-0.70 Oil CS, Leica", "focuses the doughnut, collects the light"], ["piezo stage", "P-733.3-DD + E725, PI", "holds and moves the sample"], ["F2", "ET700/75m + ZET642NF, Chroma", "keeps the dye's light, blocks the laser"], ["MM fibre", "M31L01, Thorlabs", "its core is the pinhole"], ["APD 1, 2", "SPCM-AQRH-13-FC, Excelitas", "count single photons"], ["FPGA", "NI PCIe-7852R, National Instruments", "places the zeros, reads the counts, estimates"]].map(r => h("tr", {}, ...r.map(x => h("td", {}, x)))));
      main.append(h("h1", {}, "On the table 7: MINFLUX"),
        h("p", {}, "The MINFLUX microscope of Balzarotti et al. (2017), with the parts of their fig. S13. A doughnut-shaped spot with a dark centre is placed at four positions around one molecule; the fewer photons the molecule gives at a position, the closer it is to that zero. Click a part on the table to get its knobs."),
        h("div", { class: "tblbar" }, g, h("button", { class: "btn demo", onclick: () => demo() }, "▶ from a bright spot to 1 nm")),
        cv, knobs, stepBox,
        h("details", { class: "part", open: "" }, h("summary", {}, "Parts and settings: choose them here"), h("div", { class: "partsgrid" },
          ctl("vortex phase plate", [[0, "out"], [1, "in"]], 0, v => { S.vvp = v === "1"; }, "vvp"),
          ctl("λ/4 angle", QW, S.qwp, v => { S.qwp = +v; }, "qwp"),
          ctl("objective iris (NA)", [1.4, 1.3, 1.2, 1.1, 1.0, 0.9, 0.8, 0.7].map(v => [v, v.toFixed(2)]), S.NA, v => { S.NA = +v; }, "NA"),
          ctl("detector", [[1, "APD 1 (420 nm pinhole)"], [2, "APD 2 (2.5 µm pinhole)"]], S.det, v => { S.det = +v; }, "det"),
          ctl("pattern diameter L", LS.map(L => [L, L + " nm"]), S.L, v => { S.L = +v; }, "L"),
          ctl("photons per localization N", [100, 200, 500, 1000, 2000].map(v => [v, String(v)]), S.N, v => { S.N = +v; }, "N")),
          h("h4", {}, "The parts list, from the paper"), partsList),
        PN("1 · The doughnut: phase and polarization", "Left: the objective's pupil with the plate's phase (colours) and the polarization (white). Middle: the calculated focus. Right: a cut through it, total and axial part.", [h("div", { class: "row" }, pupCv, focCv), proCv], fb.el("dough")),
        PN("2 · The pinhole", "The molecule's light in the sample plane and the two pinholes, with the Airy unit dashed.", [pinCv], fb.el("pin")),
        PN("3 · Four exposures around the molecule", "The four zeros (teal), the molecule (pink), the precision across the field (bright = precise) and the expected photon counts.", [h("div", { class: "row" }, expCv, barCv), simBtn], fb.el("pos")),
        PN("4 · Precision against the pattern size", "The bound for your detector (blue), the other detector (grey) and without background (teal).", [curCv], fb.el("prec")));
      const knobDefs = {
        VVP: [[() => `vortex phase plate: ${S.vvp ? "in" : "out"}`, [["put in", () => { S.vvp = true; }], ["take out", () => { S.vvp = false; }]]]],
        "λ/4": [[() => `quarter-wave plate at ${S.qwp}°`, [["−45°", () => { S.qwp = -45; }], ["−22.5°", () => { S.qwp = -22.5; }], ["0°", () => { S.qwp = 0; }], ["+22.5°", () => { S.qwp = 22.5; }], ["+45°", () => { S.qwp = 45; }]]]],
        objective: [[() => `iris: NA ${fmt(S.NA, 2)}`, [["−0.1", () => { S.NA = Math.max(0.7, +(S.NA - 0.1).toFixed(2)); }], ["+0.1", () => { S.NA = Math.min(1.4, +(S.NA + 0.1).toFixed(2)); }]]]],
        "APD 1": [[() => `detector: APD ${S.det}`, [["use APD 1", () => { S.det = 1; }], ["use APD 2", () => { S.det = 2; }]]]],
        "APD 2": [[() => `detector: APD ${S.det}`, [["use APD 1", () => { S.det = 1; }], ["use APD 2", () => { S.det = 2; }]]]],
        EODs: [[() => `pattern diameter L = ${S.L} nm`, [["smaller", () => { const i = LS.indexOf(S.L); S.L = LS[Math.max(0, i - 1)]; }], ["larger", () => { const i = LS.indexOf(S.L); S.L = LS[Math.min(LS.length - 1, i + 1)]; }]]]],
        sample: [[() => `molecule at (${S.mx}, ${S.my}) nm`, [["x −10", () => { S.mx -= 10; }], ["x +10", () => { S.mx += 10; }], ["y −10", () => { S.my -= 10; }], ["y +10", () => { S.my += 10; }], ["centre", () => { S.mx = 0; S.my = 0; }]]]],
        EOM: [[() => `photons per localization N = ${S.N}`, [["fewer", () => { S.N = Math.max(100, S.N / 2 === 250 ? 200 : S.N === 200 ? 100 : S.N / 2); }], ["more", () => { S.N = Math.min(2000, S.N === 100 ? 200 : S.N === 200 ? 500 : S.N * 2); }]]]] };
      K.hits(cv, 900, () => [["642 nm laser", 60, 380], ["EOM", 215, 380], ["λ/2 + GT", 285, 380], ["VVP", 350, 380], ["λ/4", 410, 380], ["EODs", 495, 380], ["tip/tilt mirror", 590, 380], ["DM1", 590, 210], ["objective", 690, 210], ["sample", 700, 186], ["F2", 500, 210], ["APD 1", 300, 210], ["APD 2", 390, 110], ["FPGA", 790, 360]], fb, () => selName, n => { selName = n; update(); }, Object.keys(knobDefs));
      expCv.addEventListener("mousedown", e => { const r = expCv.getBoundingClientRect(), half = 0.8 * Math.max(S.L, 40), s = 360 / (2 * half); const x = ((e.clientX - r.left) * 360 / r.width - 180) / s, y = (180 - (e.clientY - r.top) * 360 / r.height) / s; S.mx = Math.round(x); S.my = Math.round(y); update(); });
      function update(light) {
        S.mx = Math.max(-S.L, Math.min(S.L, S.mx)); S.my = Math.max(-S.L, Math.min(S.L, S.my));
        const o = physics(); cur = o;
        if (!demoOn && steps[st.step].ok(o)) st.done[st.step] = true;
        drawTable(); drawViews();
        if (light) return;
        K.knobBar(knobs, knobDefs, selName, update); K.stepCard(stepBox, steps, st, update); g.update(); syncSelects();
        fb.select(selName); fb.render(cards(o));
      }
      update(); let pulseT = 0; const pulse = () => { if (cur) drawTable(); pulseT = setTimeout(pulse, 160); }; pulse(); OL.cleanup.push(() => clearTimeout(pulseT));
      OL.test = { S, st, steps, update, physics, demo, runSim, get sim() { return sim; }, get cur() { return cur; } };
    } });
})();
