// Optics Lab: "On the table 5" - the lens as a Fourier transformer and snipping in the Fourier plane, from the Lab 2 handout
// (pages 7-9): the expanded laser lights the test grid R1L3S3P, two LB1437-A lenses (f = 150 mm) image it onto the camera,
// and an iris or a beam stop in the Fourier plane removes diffraction orders. Coherent imaging computed with FFTs; a lens
// out of place gives the defocus that the whole system's ray matrix predicts (Fresnel propagation by B/A).
(() => {
  const h = OL.h, { sel, fmt } = OL.ui, K = OL.tablekit;
  const add = def => { const i = OL.pages.findIndex(p => p.id === "free"); OL.pages.splice(i < 0 ? OL.pages.length : i, 0, def); };
  const mul = (A, B) => [A[0] * B[0] + A[1] * B[2], A[0] * B[1] + A[1] * B[3], A[2] * B[0] + A[3] * B[2], A[2] * B[1] + A[3] * B[3]];
  const P = d => [1, d, 0, 1], Lm = f => [1, 0, -1 / f, 1];
  const COL = { laser: "#e0457b", "test grid": "#7a9e1f", "lens 1": "#1f8fd6", "Fourier plane": "#e07a12", "lens 2": "#0f9d8a", camera: "#b38f00" };
  const XG = 100, ROW = 200, F = 150, N = 256, LAM = 532;

  add({ id: "t5", title: "On the table 5: the 4f Fourier filter", sub: "Lab 2: the lens as Fourier transformer, snipping orders",
    blurb: "The handout's 4f setup: two f = 150 mm lenses image the test grid, and between them the light forms the grid's Fourier transform. Measure the diffraction orders, then cut them with an iris or a beam stop and watch the image change.",
    build: (main) => {
      const S = { x1: 262, x2: 560, xc: 690, pitch: 100, stop: "none", r: 1.2 };
      const st = { step: 0, done: [false, false, false, false, false] };
      let selName = "lens 1", lit = new Set(), vz = new Set(), demoOn = false;
      const lam = LAM * 1e-6;
      function optics() {
        const s1 = S.x1 - XG, M1 = mul(P(S.x2 - S.x1), mul(Lm(F), P(s1))), M2 = mul(Lm(F), M1);
        const d = -M2[1] / M2[3], img = S.x2 + d, Mc = mul(P(S.xc - S.x2), M2);            // object → camera
        const A = Mc[0], B = Mc[1], fpX = S.x1 + F;
        // the laser (collimated, radius 2.5 mm) after both lenses: is it still parallel?
        let q = PH.C(0, Math.PI * 2.5 * 2.5 / lam); q = PH.C(q.re + 300, q.im);
        const lens = (qq, f) => { const d0 = qq.re * qq.re + qq.im * qq.im, iq = PH.C(qq.re / d0, -qq.im / d0); const d1 = iq.re * iq.re + (iq.im) ** 2; const i2 = PH.C(iq.re - 1 / f, iq.im); const d2 = i2.re * i2.re + i2.im * i2.im; return PH.C(i2.re / d2, -i2.im / d2); };
        q = lens(q, F); q = PH.C(q.re + (S.x2 - S.x1), q.im); q = lens(q, F); const Rout = PH.rOf(q);
        return { A, B, img, fpX, Rout, zEq: Math.abs(A) > 1e-9 ? B / A : 1e9, Mimg: mul(P(d), M2)[0] };
      }
      // ------------------------------------------------------------ the coherent imaging
      let fields = null;
      function compute(o) {
        const Pp = S.pitch / 1000, Lf = 32 * Pp, dx = Lf / N, w = Pp / 8, wIll = 2.5;          // mm
        const re = new Float64Array(N * N), im = new Float64Array(N * N), obj = new Float64Array(N * N);
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
          const x = (j - N / 2) * dx, y = (i - N / 2) * dx, tx = Math.abs(((x % Pp) + Pp) % Pp - Pp / 2) > Pp / 2 - w / 2 ? 0 : 1, ty = Math.abs(((y % Pp) + Pp) % Pp - Pp / 2) > Pp / 2 - w / 2 ? 0 : 1;
          const a = tx * ty * Math.exp(-(x * x + y * y) / (wIll * wIll)); re[i * N + j] = a; obj[i * N + j] = a * a;
        }
        PH.fft2(re, im, N);
        const fp = new Float64Array(N * N), nuStep = 1 / Lf;                                    // spatial frequency step (1/mm)
        let peak0 = 0;
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
          const fx = PH.fidx(j, N) * nuStep, fy = PH.fidx(i, N) * nuStep, xf = lam * F * fx, yf = lam * F * fy, rf = Math.hypot(xf, yf), p = i * N + j;
          fp[p] = re[p] * re[p] + im[p] * im[p]; if (p === 0) peak0 = fp[p];
          const keep = S.stop === "iris" ? rf <= S.r : S.stop === "block" ? rf >= S.r : true;
          if (!keep) { re[p] = 0; im[p] = 0; continue; }
          const ph = -Math.PI * lam * o.zEq * (fx * fx + fy * fy);                              // defocus by B/A (Fresnel)
          const c = Math.cos(ph), s = Math.sin(ph), r0 = re[p], i0 = im[p]; re[p] = r0 * c - i0 * s; im[p] = r0 * s + i0 * c;
        }
        PH.fft2(re, im, N, true);
        const img = new Float64Array(N * N); for (let p = 0; p < N * N; p++) img[p] = re[p] * re[p] + im[p] * im[p];
        // the first diffraction order: the strongest peak along the x axis away from zero
        let j0 = 1; while (j0 < N / 2 && fp[j0] > 0.01 * fp[0]) j0++;          // step past the central (0th-order) spot
        let best = 0, bi = j0; for (let j = j0; j < N / 2; j++) if (fp[j] > best) { best = fp[j]; bi = j; }
        const xf1 = lam * F * bi * nuStep;
        // contrast of the image along the central row (centre region)
        const row = Math.floor(N / 2) + Math.round(N / 64), seg = []; for (let j = N / 2 - 40; j < N / 2 + 40; j++) seg.push(img[row * N + j]);
        const mx = Math.max(...seg), mn = Math.min(...seg);
        fields = { obj, fp, img, Lf, dx, nuStep, xf1, contrast: mx + mn > 0 ? (mx - mn) / (mx + mn) : 0, orders: Math.floor(S.r / (lam * F / Pp) + 1e-9), xfMax: lam * F * (N / 2) * nuStep, peak0 };
      }
      const cv = h("canvas", { width: "1000", height: "320", class: "bench" }), knobs = h("div", { class: "posbox" }), stepBox = h("div", { class: "card-step" });
      const fpCv = h("canvas", { width: "300", height: "300" }), objCv = h("canvas", { width: "220", height: "220" }), imgCv = h("canvas", { width: "220", height: "220" }), profCv = h("canvas", { width: "460", height: "170" });
      let cur = null;
      function drawTable() {
        const b = K.board(cv, 900, 360, COL, selName); b.clear(300);
        const o = cur, col = "#4ade80";
        b.beam([[60, ROW], [S.xc, ROW]], col, 8);
        b.box(40, ROW, 40, 30, "laser", "laser"); b.label("laser", 40, ROW + 26, -6);
        b.plate(XG, ROW, "#a3e635", "test grid"); b.label("test grid", XG, ROW - 32, 22);
        b.lens(S.x1, ROW, "lens 1"); b.label("lens 1", S.x1, ROW + 32, -6);
        if (S.stop !== "none") b.stop(o.fpX, ROW, S.stop === "iris" ? Math.min(13, 2 + S.r * 3) : 0, "Fourier plane"); else { b.ctx.strokeStyle = "rgba(224,122,18,0.7)"; b.ctx.setLineDash([4, 4]); b.ctx.beginPath(); b.ctx.moveTo(b.X(o.fpX), b.Y(ROW + 24)); b.ctx.lineTo(b.X(o.fpX), b.Y(ROW - 24)); b.ctx.stroke(); b.ctx.setLineDash([]); }
        if (S.stop === "block") { b.ctx.fillStyle = "#cbd5e1"; b.ctx.fillRect(b.X(o.fpX) - 3, b.Y(ROW) - Math.max(2, S.r * 3), 6, Math.max(4, S.r * 6)); }
        b.label("Fourier plane", o.fpX, ROW - 32, 22);
        b.lens(S.x2, ROW, "lens 2"); b.label("lens 2", S.x2, ROW + 32, -6);
        b.box(S.xc + 14, ROW, 28, 34, "camera", ""); b.label("camera", S.xc + 14, ROW + 30, -6);
        b.ctx.strokeStyle = "rgba(250,204,21,0.8)"; b.ctx.setLineDash([4, 4]); b.ctx.beginPath(); b.ctx.moveTo(b.X(o.img), b.Y(ROW + 26)); b.ctx.lineTo(b.X(o.img), b.Y(ROW - 26)); b.ctx.stroke(); b.ctx.setLineDash([]); b.label("sharp image", o.img, ROW - 46, 0, 11);
        b.rings(lit, { laser: [40, ROW, 30], "test grid": [XG, ROW, 22], "lens 1": [S.x1, ROW, 24], "Fourier plane": [o.fpX, ROW, 22], "lens 2": [S.x2, ROW, 24], camera: [S.xc + 14, ROW, 26] });
        b.foot("top view; the laser is already expanded and aligned (On the table 1); distances in mm, to scale");
        { const Q = (x, y) => [b.X(x), b.Y(y)], at = { laser: Q(40, ROW), grid: Q(XG, ROW), l1: Q(S.x1, ROW), fp: Q(o.fpX, ROW), l2: Q(S.x2, ROW), cam: Q(S.xc + 14, ROW) }, x1 = lam * F / (S.pitch / 1000);
          const FORM = [
            { title: "STEP 1 · lens 1 one focal length from the grid", lines: [{ tpl: "{s} = {f} = 150 mm   (now " + fmt(S.x1 - XG, 1) + " mm)", syms: { s: { t: "s", c: COL["test grid"], to: at.grid }, f: { t: "f₁", c: COL["lens 1"], to: at.l1 } } }], point: [S.x1, ROW, "move lens 1"] },
            { title: "STEP 2 · the 4f distances", lines: [{ tpl: "{d} = {f1} + {f2} = 300 mm   (now " + fmt(S.x2 - S.x1, 1) + " mm)", syms: { d: { t: "d" }, f1: { t: "f₁", c: COL["lens 1"], to: at.l1 }, f2: { t: "f₂", c: COL["lens 2"], to: at.l2 } } }, { tpl: "camera {f2} behind lens 2", syms: { f2: { t: "f₂ = 150 mm", c: COL.camera, to: at.cam } } }], point: [S.x2, ROW, "move lens 2, then the camera"] },
            { title: "STEP 3 · the spots in the Fourier plane", lines: [{ tpl: "{x1} = {lam} · {f} / {P} = " + fmt(x1, 3) + " mm", syms: { x1: { t: "x₁", c: COL["Fourier plane"], to: at.fp }, lam: { t: "λ", c: COL.laser, to: at.laser }, f: { t: "f₁", c: COL["lens 1"], to: at.l1 }, P: { t: "P", c: COL["test grid"], to: at.grid } } }], point: [o.fpX, ROW, "look at picture 1"] },
            { title: "STEP 4 · the iris lets through orders up to", lines: [S.stop === "iris" ? { tpl: "{Pm} = {lam} · {f} / {r} = " + fmt(lam * F / S.r * 1000, 1) + " µm", syms: { Pm: { t: "P", sub: "min" }, lam: { t: "λ", c: COL.laser, to: at.laser }, f: { t: "f₁", c: COL["lens 1"], to: at.l1 }, r: { t: "r = " + fmt(S.r, 2) + " mm", c: COL["Fourier plane"], to: at.fp } } } : { tpl: "no iris yet in the {fp}: choose it in the parts menu", syms: { fp: { t: "Fourier plane", c: COL["Fourier plane"], to: at.fp } } }], point: [o.fpX, ROW, "close the iris"] },
            { title: "STEP 5 · a stop on the 0th order", lines: [S.stop === "block" ? { tpl: "{r} " + (S.r < x1 ? "<" : "≥") + " x₁ = " + fmt(x1, 2) + " mm: " + (S.r < x1 ? "only the 0th order is blocked" : "the first orders are blocked too"), syms: { r: { t: "r = " + fmt(S.r, 2) + " mm", c: COL["Fourier plane"], to: at.fp } } } : { tpl: "no central stop yet in the {fp}: choose it in the parts menu", syms: { fp: { t: "Fourier plane", c: COL["Fourier plane"], to: at.fp } } }], point: [o.fpX, ROW, "a small central stop"] }];
          const Fm = FORM[st.step]; OL.ov.draw(b.ctx, 14, b.cvH - 40, Fm.lines, { title: Fm.title, size: 15, anchor: "bl" }); if (!demoOn) OL.ov.pointer(b.ctx, b.X(Fm.point[0]) - 6, b.Y(Fm.point[1]) - 6, Fm.point[2]);
          const role = (t, x) => { b.ctx.fillStyle = "#94a3b8"; b.ctx.font = "11px -apple-system, sans-serif"; b.ctx.textAlign = "center"; b.ctx.fillText(t, b.X(x), b.Y(ROW - 70)); };
          role("lights the grid", 40); role("the object", XG); role("makes the Fourier transform", S.x1); role("spots = stripes of the grid", o.fpX); role("transforms back", S.x2); role("the image", S.xc + 14); }
      }
      function drawViews() {
        if (!fields) return;
        const f = fields, HOT = "#fb923c";
        // the Fourier plane, log scale, in mm
        { const m = Math.max(...f.fp), vals = new Float64Array(N * N);
          for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const si = (i + N / 2) % N, sj = (j + N / 2) % N; vals[i * N + j] = Math.log10(1 + 1e4 * f.fp[si * N + sj] / m) / 4; }
          OL.ui.imgToCanvas(fpCv, vals, N, v => PH.magma(v));
          const c = fpCv.getContext("2d"), sc = 300 / (2 * f.xfMax), px = 300 / N;
          for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const v = vals[i * N + j]; if (v < 0.3) continue; const col = PH.magma(Math.min(1, v + 0.15)); c.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`; c.beginPath(); c.arc((j + 0.5) * px, (i + 0.5) * px, 1.5 + 2.5 * v, 0, 2 * Math.PI); c.fill(); }   // spots drawn as dots so they show
          if (S.stop !== "none") { c.strokeStyle = vz.has("iris") ? HOT : "#e2e8f0"; c.lineWidth = vz.has("iris") ? 3 : 1.5; c.beginPath(); c.arc(150, 150, S.r * sc, 0, 2 * Math.PI); c.stroke(); }
          if (vz.has("x1")) { c.strokeStyle = HOT; c.lineWidth = 3; c.beginPath(); c.moveTo(150, 140); c.lineTo(150 + f.xf1 * sc, 140); c.stroke(); c.fillStyle = HOT; c.font = "bold 12px -apple-system, sans-serif"; c.fillText(`x₁ = ${fmt(f.xf1, 3)} mm`, 150, 130); }
          c.fillStyle = "#e2e8f0"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(`Fourier plane, ±${fmt(f.xfMax, 1)} mm (log scale)`, 6, 14);
          // x1 drawn as a bracket from the centre to the first spot, and the formula with lines to it
          const xs1 = 150 + f.xf1 * sc; c.strokeStyle = "#5eead4"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(150, 164); c.lineTo(xs1, 164); c.moveTo(150, 159); c.lineTo(150, 169); c.moveTo(xs1, 159); c.lineTo(xs1, 169); c.stroke();
          const L = [{ tpl: "{x1} = λ · f / P = 532 nm · 150 mm / " + S.pitch + " µm = " + fmt(f.xf1, 3) + " mm", syms: { x1: { t: "x₁", c: "#5eead4", to: [(150 + xs1) / 2, 166] } } }];
          if (S.stop !== "none") { const q = S.r * sc * Math.SQRT1_2; L.push({ tpl: "{r} = " + fmt(S.r, 2) + " mm" + (S.stop === "iris" ? ": orders up to ±" + f.orders + " pass" : (S.r < f.xf1 ? ": only the 0th order is blocked" : ": the first orders are blocked too")), syms: { r: { t: "r", c: "#fb923c", to: [150 + q, 150 + q] } } }); }
          OL.ov.draw(c, 6, 294, L, { anchor: "bl", size: 12 }); }
        const show = (cvx, arr, title) => { const m = Math.max(...arr) || 1; OL.ui.imgToCanvas(cvx, arr.map(v => v / m), N, v => { const g = Math.round(255 * Math.min(1, v)); return [g, g, g]; }); const c = cvx.getContext("2d"); c.fillStyle = "#facc15"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(title, 6, 14); };
        show(objCv, f.obj, `grid (${S.pitch} µm), lit by the laser`); show(imgCv, f.img, "image on the camera (turned round)");
        const c = profCv.getContext("2d"), W = 460, H = 170; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        const row = Math.floor(N / 2) + Math.round(N / 64), plot = (arr, col) => { const m = Math.max(...arr) || 1; c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); for (let j = 0; j < N; j++) { const x = 10 + j * (W - 20) / N, y = H - 12 - (arr[row * N + j] / m) * (H - 72); j ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); };
        plot(f.obj, "#94a3b8"); plot(f.img, "#1d4ed8");
        { const mi = Math.max(...Array.from({ length: N }, (_, j) => f.img[row * N + j])) || 1, j0 = N / 2 - 40, j1 = N / 2 + 39; let jx = j0, jn = j0; for (let j = j0; j <= j1; j++) { const v = f.img[row * N + j]; if (v > f.img[row * N + jx]) jx = j; if (v < f.img[row * N + jn]) jn = j; }
          c.fillStyle = "rgba(29,78,216,0.07)"; c.fillRect(10 + j0 * (W - 20) / N, 50, (j1 - j0 + 1) * (W - 20) / N, H - 62); c.fillStyle = "#64748b"; c.font = "10px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("contrast measured in this band", 10 + (j0 + j1) / 2 * (W - 20) / N, H - 2);
          const pt = j => [10 + j * (W - 20) / N, H - 12 - (f.img[row * N + j] / mi) * (H - 72)];
          OL.ov.draw(c, 6, 4, [{ tpl: "{C} = ({a} − {b}) / ({a2} + {b2}) = " + fmt(100 * f.contrast, 0) + " %", syms: { C: { t: "C" }, a2: { t: "I", sub: "max", c: "#1d4ed8" }, b2: { t: "I", sub: "min", c: "#c2410c" }, a: { t: "I", sub: "max", c: "#1d4ed8", to: pt(jx) }, b: { t: "I", sub: "min", c: "#c2410c", to: pt(jn) } } }], { title: "one row across the grid (grey) and the image (blue); height = brightness", size: 12, dark: false }); }
      }
      // ------------------------------------------------------------ steps and cards
      const steps = [
        { title: "Step 1: lens 1 exactly f away from the grid", guide: { what: "The laser lights the grid; lens 1 collects the light that the grid diffracts.", why: "With the grid exactly f = 150 mm in front of lens 1, its back focal plane holds the exact Fourier transform of the grid (Fundamentals 1 explains why: each stripe of the grid goes to its own spot).", doit: "Click <b>lens 1</b> and move it until it stands 150 mm from the grid.", see: "The formula on the table shows s = 150 mm." }, text: [
            "The handout asks you to place the first lens 150 mm from the grid holder and asks why exactly.",
            "With the grid in the lens's front focal plane, the back focal plane holds the exact Fourier transform of the grid; move lens 1 until it stands 150 mm from the grid."],
          ok: o => Math.abs(S.x1 - XG - F) <= 1 },
        { title: "Step 2: lens 2 and the camera", guide: { what: "Lens 2 turns the Fourier transform back into an image of the grid.", why: "At d = f₁ + f₂ = 300 mm the two lenses form a 4f system: the image is the same size, upside down, and the laser stays parallel.", doit: "Click <b>lens 2</b>, set it 300 mm after lens 1, then click the <b>camera</b> and set it 150 mm behind lens 2.", see: "Picture 2 shows a sharp image of the grid; the cards turn green." }, text: [
            "Lens 2 at f + f = 300 mm from lens 1 makes the 4f system: it images the grid onto the camera 150 mm behind it, turned round and the same size.",
            "The same distance keeps the laser parallel after lens 2, so imaging and collimating do not fight: set lens 2 and the camera until the image is sharp."],
          ok: o => Math.abs(S.x1 - XG - F) <= 1 && Math.abs(S.x2 - S.x1 - 2 * F) <= 1 && Math.abs(S.xc - o.img) <= 1 },
        { title: "Step 3: the diffraction orders in the Fourier plane", guide: { what: "In the Fourier plane the grid's light forms a pattern of spots, one per diffraction order (one per stripe of the grid).", why: "The first spot lies at x₁ = λf/P: the finer the grid (smaller P), the farther out.", doit: "Predict x₁ in the card “The spots in the Fourier plane”, then switch between the 500, 100, 50 and 10 µm grids.", see: "Picture 1: the spots move apart for finer grids, exactly at λf/P." }, text: [
            "Behind lens 1 the grid's light forms a pattern of spots in the Fourier plane: each spot is one diffraction order, one spatial frequency of the grid.",
            "Predict how far the first spot lies from the centre for your grid (card “The spots in the Fourier plane”), then compare grids: the finer the grid, the farther apart the spots."],
          ok: () => fb.list.fp.asked.spacing && fb.list.fp.asked.spacing.shown },
        { title: "Step 4: snip with an iris (low-pass)", guide: { what: "An iris in the Fourier plane passes only the spots near the centre.", why: "Removing the outer spots removes the fine stripes: the image keeps only details coarser than P<sub>min</sub> = λf/r.", doit: "Choose the iris (parts menu), click the <b>Fourier plane</b> and set the radius so that only the 0th and first orders pass (about 1.2 mm for the 100 µm grid).", see: "Picture 2: the sharp lines turn into a soft wave." }, text: [
            "An iris in the Fourier plane lets only the spots near the centre through: the coarse structure stays, the fine one goes.",
            "Choose the iris and set its radius so that the 0th and the first orders pass but the second does not: the grid's sharp lines become a soft wave."],
          ok: () => S.stop === "iris" && fields && fields.orders === 1 },
        { title: "Step 5: block the centre (high-pass)", guide: { what: "A small stop on the centre removes only the 0th order, the even background.", why: "Without the background only the edges of the lines are left (dark-field imaging).", doit: "Choose the central stop and set its radius below x₁.", see: "Picture 2: the lines turn into bright edges on a dark ground." }, text: [
            "A small beam stop on the centre removes the 0th order, the even background: only the edges of the lines are left.",
            "Choose the beam stop and make it just large enough to block the central spot but not the first orders."],
          ok: () => S.stop === "block" && fields && S.r < fields.xf1 * 0.9 && S.r > 0.05 },
      ];
      const g = OL.formulas.chips(steps, st, k => { st.step = k; update(); });
      const GROUPS = { fp: ["exact", "spacing", "cutoff"], img: ["four", "afocal", "mag4"] };
      const fb = OL.formulas.boards({ colors: COL, onLight: s => { lit = s; drawTable(); }, onPick: n => { if (["lens 1", "lens 2", "camera", "Fourier plane"].includes(n)) { selName = n; update(); } }, onChange: () => update() }, GROUPS);
      OL.vizHover = s => { vz = s; drawViews(); };
      OL.cleanup.push(() => { OL.vizHover = null; });
      const HP = "Lab 2 handout, p. 7", f1T = { sym: "f₁", val: "150 mm", part: "lens 1", how: "LB1437-A (handout p. 7)" }, f2T = { sym: "f₂", val: "150 mm", part: "lens 2", how: "LB1437-A (handout p. 7)" }, lamT = { sym: "λ", val: `${LAM} nm`, part: "laser", how: "the laser" };
      function cards(o) {
        const f = fields, Pp = S.pitch / 1000, x1 = lam * F / Pp;
        return [
          { id: "exact", steps: [0], title: "Why lens 1 stands f from the grid", lhs: "s", rhs: "{f}", terms: { s: { sym: "s" }, f: f1T }, result: `150 mm (now ${fmt(S.x1 - XG, 1)} mm)`,
            note: "Off this distance the Fourier plane still shows the same spots (the intensity does not change), but their phases get a curvature: the transform is no longer exact.",
            deriv: ["Why the front focal plane gives the exact Fourier transform", ["A thin lens multiplies the field by exp(−iπr²/(λf)).", "Light from the front focal plane travelling f to the lens, through it and f on to the back focal plane meets two Fresnel propagations and this lens phase.", "Their quadratic phases cancel exactly when both distances are f, and what is left is U(x′) ∝ ∫ U(x) exp(−2πi x x′/(λf)) dx: the Fourier transform at the spatial frequency x′/(λf)."]],
            quotes: [{ src: "handout_p7.txt", text: "Place the first lens 150 mm away from the test grid holder (why exactly?).", cite: HP }] },
          { id: "spacing", viz: "x1", steps: [2], title: "The spots in the Fourier plane", lhs: "x1", rhs: "{lam} · {f} / {P}", terms: { x1: { sym: "x₁" }, lam: lamT, f: f1T, P: { sym: "P", val: `${S.pitch} µm`, part: "test grid", how: "the grid's period (R1L3S3P)" } },
            result: `${fmt(x1, 3)} mm`, ask: { label: "predict the distance from the centre to the first spot (in mm)", answer: x1, unit: "mm", tol: 0.03 },
            sim: f ? { what: "the FFT of the grid puts the first spot at", val: `${fmt(f.xf1, 3)} mm`, agree: Math.abs(f.xf1 - x1) / x1 < 0.02, diff: "" } : null,
            deriv: ["Why x = λf/P", ["A grid of period P diffracts the light into orders at the angles sin θ<sub>m</sub> = mλ/P.", "The lens turns every angle into a place in its back focal plane: x = f·tan θ ≈ fθ.", "So the first order lands at x₁ = λf/P: 532 nm × 150 mm / 100 µm = 0.80 mm."]],
            quotes: [{ src: "handout_p7.txt", text: "Measure the grid sizes of the recorded images and the distance of the recorded Fourier transforms.", cite: HP }] },
          { id: "cutoff", viz: "iris", steps: [3, 4], title: "What the iris lets through", lhs: "Pm", rhs: "{lam} · {f} / {r}", terms: { Pm: { sym: "P<sub>min</sub>" }, lam: lamT, f: f1T, r: { sym: "r", val: `${fmt(S.r, 2)} mm`, part: "Fourier plane", how: "the radius of the iris (or beam stop) in the Fourier plane" } },
            result: `${fmt(lam * F / S.r * 1000, 1)} µm: ${S.stop === "iris" ? `finer structures than this are cut; for your grid the orders up to ±${f ? f.orders : "–"} pass` : S.stop === "block" ? "the stop removes the frequencies below this" : "no iris or stop in place"}`,
            sim: f && S.stop !== "none" ? { what: "the image's line contrast", val: `${fmt(100 * f.contrast, 0)}%`, agree: null, why: S.stop === "iris" && f.orders === 0 ? "Only the 0th order passes: no structure is left, the image is even." : "" } : null,
            quotes: [{ src: "handout_p9.txt", text: "What happens to the image when you insert circular beam stops of different sizes in the Fourier plane?", cite: "Lab 2 handout, p. 9" }] },
          { id: "four", steps: [1], title: "The 4f distances", lhs: "d", rhs: "{f1} + {f2}", terms: { d: { sym: "d" }, f1: f1T, f2: f2T }, result: `300 mm (now ${fmt(S.x2 - S.x1, 1)} mm); the camera ${fmt(F, 0)} mm behind lens 2`,
            sim: { what: "the ray calculation puts the sharp image at", val: `${fmt(o.img, 1)} mm (camera at ${fmt(S.xc, 1)} mm)`, agree: Math.abs(S.x1 - XG - F) <= 1 && Math.abs(S.x2 - S.x1 - 2 * F) <= 1 ? Math.abs(o.img - (S.x2 + F)) < 1 : null, why: "Off the 4f distances the image still forms, but elsewhere and with another size." },
            note: Math.abs(S.xc - o.img) > 1 ? `The camera is ${fmt(S.xc - o.img, 1)} mm from the sharp image: with laser light the defocus shows as fringes, not just blur.` : "",
            quotes: [{ src: "handout_p7.txt", text: "What is the distance between the two lenses to image the test grid?", cite: HP }] },
          { id: "afocal", steps: [1], title: "The laser stays parallel", lhs: "R", rhs: "∞ when {d} = {f1} + {f2}", terms: { R: { sym: "R" }, d: { sym: "d", val: `${fmt(S.x2 - S.x1, 1)} mm`, part: ["lens 1", "lens 2"], how: "the distance between the lenses" }, f1: f1T, f2: f2T },
            result: "",
            sim: { what: "the Gaussian beam calculation: the laser's wavefront radius after lens 2", val: isFinite(o.Rout) && Math.abs(o.Rout) < 1e6 ? `${fmt(o.Rout / 1000, 2)} m` : "∞", agree: Math.abs(S.x2 - S.x1 - 2 * F) <= 1 ? Math.abs(o.Rout) > 5e4 : null },
            quotes: [{ src: "handout_p7.txt", text: "Do you have to change the distance between the two lenses for that purpose?", cite: HP }] },
          { id: "mag4", steps: [1], title: "Size and orientation of the image", lhs: "M", rhs: "−{f2} / {f1}", terms: { M: { sym: "M" }, f2: f2T, f1: f1T }, result: "−1: the same size, turned round",
            sim: { what: "the ray calculation (A element at the sharp image)", val: fmt(o.Mimg, 3), agree: Math.abs(S.x1 - XG - F) <= 1 && Math.abs(S.x2 - S.x1 - 2 * F) <= 1 ? Math.abs(o.Mimg + 1) < 0.01 : null } },
        ];
      }
      // ------------------------------------------------------------ demonstration
      function demo() {
        const saved = JSON.stringify(S), savedStep = st.step; demoOn = true;
        Object.assign(S, { x1: XG + F, x2: XG + 3 * F, xc: XG + 4 * F, pitch: 100, stop: "iris", r: 4.5 });
        const seg = (dur, caption, at) => ({ dur, caption, at }), x1 = lam * F / 0.1;
        const segs = [
          seg(3500, `<b>A wide iris in the Fourier plane:</b> all the spots up to the ±5th order pass, and the image shows the grid's sharp lines.`, () => { S.r = 4.5; }),
          seg(7000, "<b>Closing the iris</b> takes away the outer spots, the high spatial frequencies: the lines get softer and wider.", u => { S.r = 4.5 - (4.5 - 1.2) * u; }),
          seg(4000, `<b>Only the 0th and first orders</b> pass now (r between x₁ = ${fmt(x1, 2)} and 2x₁ mm): the grid becomes a soft wave, one spatial frequency.`, () => { S.r = 1.2; }),
          seg(4500, "<b>Closed to the 0th order alone,</b> the structure is gone: an even field. The information about the grid lived in the spots.", u => { S.r = 1.2 - 0.9 * u; }),
          seg(5000, "<b>A beam stop on the centre instead</b> takes away only the 0th order: the even background is gone and the edges light up (dark field).", u => { S.stop = "block"; S.r = 0.3; })];
        OL.formulas.demo(segs, { title: "snipping in the Fourier plane", host: main.querySelector(".fpanel"), onTick: () => update(true),
          onEnd: keep => { demoOn = false; if (!keep) { Object.assign(S, JSON.parse(saved)); st.step = savedStep; } syncSelects(); update(); } });
      }
      // ------------------------------------------------------------ page
      const SEL = {}, ctl = (label, opts, v, f, key) => { const e = sel(opts, v, x => { f(x); update(); }); SEL[key] = e; return h("label", {}, label, e); };
      const syncSelects = () => { SEL.pitch.value = String(S.pitch); SEL.stop.value = S.stop; };
      const PN = OL.formulas.panel;
      main.append(h("h1", {}, "On the table 5: the 4f Fourier filter"),
        h("p", {}, "The handout's experiment (pages 7-9): the expanded laser lights the test grid, two f = 150 mm lenses (LB1437-A) image it onto the camera, and between them, in the Fourier plane, every diffraction order of the grid has its own spot. Click a lens, the camera or the Fourier plane to get their knobs."),
        h("div", { class: "tblbar" }, g, h("button", { class: "btn demo", onclick: () => demo() }, "▶ snipping in the Fourier plane")),
        cv, knobs, stepBox,
        h("details", { class: "part", open: "" }, h("summary", {}, "Parts: choose them here"), h("div", { class: "partsgrid" },
          ctl("test grid (R1L3S3P)", [[500, "500 µm"], [100, "100 µm"], [50, "50 µm"], [10, "10 µm"]], S.pitch, v => { S.pitch = +v; }, "pitch"),
          ctl("in the Fourier plane", [["none", "nothing"], ["iris", "an iris (low-pass)"], ["block", "a central beam stop (high-pass)"]], S.stop, v => { S.stop = v; }, "stop"))),
        PN("1 · The Fourier plane", "The light just behind lens 1, one focal length on: every spot is a diffraction order of the grid (log scale).", [fpCv], fb.el("fp")),
        PN("2 · The image", "The grid as the laser lights it, and its image on the camera after the Fourier plane.", [h("div", { class: "row" }, objCv, imgCv), profCv], fb.el("img")));
      const knobDefs = {
        "lens 1": [[() => `lens 1: ${fmt(S.x1 - XG, 1)} mm from the grid`, [["−10", () => S.x1 -= 10], ["−1", () => S.x1 -= 1], ["−0.2", () => S.x1 -= 0.2], ["+0.2", () => S.x1 += 0.2], ["+1", () => S.x1 += 1], ["+10", () => S.x1 += 10]]]],
        "lens 2": [[() => `lens 2: ${fmt(S.x2 - S.x1, 1)} mm after lens 1`, [["−10", () => S.x2 -= 10], ["−1", () => S.x2 -= 1], ["−0.2", () => S.x2 -= 0.2], ["+0.2", () => S.x2 += 0.2], ["+1", () => S.x2 += 1], ["+10", () => S.x2 += 10]]]],
        camera: [[() => `camera: ${fmt(S.xc - S.x2, 1)} mm after lens 2`, [["−10", () => S.xc -= 10], ["−1", () => S.xc -= 1], ["−0.2", () => S.xc -= 0.2], ["+0.2", () => S.xc += 0.2], ["+1", () => S.xc += 1], ["+10", () => S.xc += 10]]]],
        "Fourier plane": [[() => `${S.stop === "none" ? "choose an iris or a stop below; " : ""}radius ${fmt(S.r, 2)} mm`, [["−0.5", () => S.r = Math.max(0.05, S.r - 0.5)], ["−0.1", () => S.r = Math.max(0.05, S.r - 0.1)], ["−0.02", () => S.r = Math.max(0.02, S.r - 0.02)], ["+0.02", () => S.r += 0.02], ["+0.1", () => S.r += 0.1], ["+0.5", () => S.r += 0.5]]]] };
      K.hits(cv, 900, () => [["laser", 40, ROW], ["test grid", XG, ROW], ["lens 1", S.x1, ROW], ["Fourier plane", cur ? cur.fpX : S.x1 + F, ROW], ["lens 2", S.x2, ROW], ["camera", S.xc + 14, ROW]], fb, () => selName, n => { selName = n; update(); }, ["lens 1", "lens 2", "camera", "Fourier plane"]);
      function update(light) {
        S.x1 = Math.max(XG + 40, Math.min(400, S.x1)); S.x2 = Math.max(S.x1 + 160, Math.min(780, S.x2)); S.xc = Math.max(S.x2 + 30, Math.min(880, S.xc));
        const o = optics(); cur = o; compute(o);
        if (!demoOn && steps[st.step].ok(o)) st.done[st.step] = true;
        drawTable(); drawViews();
        if (light) return;
        K.knobBar(knobs, knobDefs, selName, update); K.stepCard(stepBox, steps, st, update); g.update();
        fb.select(selName); fb.render(cards(o));
      }
      update(); let pulseT = 0; const pulse = () => { if (cur) drawTable(); pulseT = setTimeout(pulse, 160); }; pulse(); OL.cleanup.push(() => clearTimeout(pulseT));
      OL.test = { S, st, steps, update, optics, demo, get fields() { return fields; } };
    } });
})();
