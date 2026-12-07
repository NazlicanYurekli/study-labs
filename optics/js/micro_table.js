// Optics Lab: "On the table 4" - the transmitted-light infinity microscope of the Lab 2 handout (pages 4-5): LED, test grid
// R1L3S3P, an LB1901-A (f = 75 mm) as objective on a translation stage, an LB1437-A (f = 150 mm) as tube lens, the Thorlabs
// camera (3.45 µm pixels); then real 4× and 10× objectives. Views: rays through the microscope and the camera image.
(() => {
  const h = OL.h, { sel, fmt } = OL.ui, K = OL.tablekit;
  const add = def => { const i = OL.pages.findIndex(p => p.id === "free"); OL.pages.splice(i < 0 ? OL.pages.length : i, 0, def); };
  const erf = x => { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-x * x); return x >= 0 ? y : -y; };
  const Phi = x => 0.5 * (1 + erf(x / Math.SQRT2));
  // 2×2 ray matrices
  const mul = (A, B) => [A[0] * B[0] + A[1] * B[2], A[0] * B[1] + A[1] * B[3], A[2] * B[0] + A[3] * B[2], A[2] * B[1] + A[3] * B[3]];
  const P = d => [1, d, 0, 1], L = f => [1, 0, -1 / f, 1];
  const OBJS = {
    lens: { name: "LB1901-A single lens, f = 75 mm (the handout)", f: 75, NA: 12.7 / 75, single: true },
    o4a: { name: "4× objective made for a 180 mm tube lens", M: 4, ref: 180 }, o4b: { name: "4× objective made for a 200 mm tube lens", M: 4, ref: 200 },
    o10a: { name: "10× objective made for a 180 mm tube lens", M: 10, ref: 180 }, o10b: { name: "10× objective made for a 200 mm tube lens", M: 10, ref: 200 } };
  const COL = { LED: "#e0457b", "test grid": "#7a9e1f", objective: "#2e9d5b", "tube lens": "#1f8fd6", camera: "#b38f00" };
  const XG = 80, ROW = 200, PIX = 3.45;

  add({ id: "t4", title: "On the table 4: the infinity microscope", sub: "Lab 2: objective, tube lens, camera, magnification",
    blurb: "The handout's transmitted-light microscope: an LB1901-A as objective, an LB1437-A as tube lens and the Thorlabs camera. Focus, place the camera, measure the magnification, then work out what real 4× and 10× objectives do with this tube lens.",
    build: (main) => {
      const S = { obj: "lens", dObj: 6, xT: 420, xC: 590, pitch: 100, lamLed: 530, NAin: { o4a: "", o4b: "", o10a: "", o10b: "" }, Mmeas: "" };
      const st = { step: 0, done: [false, false, false, false, false] };
      let selName = "objective", lit = new Set(), vz = new Set(), demoOn = false;
      const fObj = () => { const o = OBJS[S.obj]; return o.single ? o.f : o.ref / o.M; };
      const NAobj = () => { const o = OBJS[S.obj]; return o.single ? o.NA : parseFloat(S.NAin[S.obj]) || null; };
      const xObj = () => XG + fObj() + S.dObj;
      // the optics: where the sharp image lies and how large
      function optics() {
        const fo = fObj(), ft = 150, so = xObj() - XG;
        const M1 = mul(P(S.xT - xObj()), mul(L(fo), P(so)));             // object plane → just before the tube lens
        const M2 = mul(L(ft), M1);                                         // just after the tube lens
        const d = -M2[1] / M2[3], img = S.xT + d;                          // B = 0 at the image
        const Mimg = mul(P(d), M2)[0];                                     // magnification (A element)
        const vo = Math.abs(S.dObj) < 1e-9 ? Infinity : 1 / (1 / fo - 1 / so);   // image of the objective alone
        const NA = NAobj(), NAi = NA ? NA / Math.abs(Mimg) : 0.01, blur = Math.abs(S.xC - img) * 2 * NAi;   // geometric blur diameter on the camera (mm)
        return { fo, ft, so, img, M: Mimg, vo, NA, blur, defocus: S.xC - img };
      }
      let cur = null;
      // ------------------------------------------------------------ views
      const cv = h("canvas", { width: "1000", height: "320", class: "bench" }), knobs = h("div", { class: "posbox" }), stepBox = h("div", { class: "card-step" });
      const rayCv = h("canvas", { width: "640", height: "240" }), camCv = h("canvas", { width: "320", height: "320" }), profCv = h("canvas", { width: "320", height: "170" }), camNote = h("div", { class: "note", style: "max-width:320px" });
      function drawTable() {
        const b = K.board(cv, 900, 360, COL, selName), o = cur; b.clear(300);
        const xo = xObj();
        b.beam([[60, ROW], [XG, ROW]], "#fde68a", 10); b.beam([[XG, ROW], [xo, ROW]], "#fde68a", 4); b.beam([[xo, ROW], [S.xT, ROW]], "#fde68a", 6); b.beam([[S.xT, ROW], [S.xC, ROW]], "#fde68a", 3);
        b.box(35, ROW, 40, 36, "LED", "LED"); b.label("LED", 35, ROW + 22, -6);
        b.plate(XG, ROW, "#a3e635", "test grid"); b.label("test grid", XG, ROW - 30, 22);
        b.ctx.fillStyle = "rgba(224,122,18,0.15)"; b.ctx.fillRect(b.X(xo - 25), b.Y(ROW + 30), 50 * b.sx, 60 * b.sx);
        b.lens(xo, ROW, "objective", true, OBJS[S.obj].single ? 12.7 : 9); b.label("objective", xo, ROW + 32, -6); b.label(`on its stage, ${fmt(fObj() + S.dObj, 1)} mm from the grid`, xo, ROW + 50, -6, 11);
        b.lens(S.xT, ROW, "tube lens"); b.label("tube lens", S.xT, ROW + 32, -6);
        b.box(S.xC + 14, ROW, 28, 34, "camera", ""); b.label("camera", S.xC + 14, ROW + 30, -6);
        if (o) { b.ctx.strokeStyle = "rgba(250,204,21,0.8)"; b.ctx.setLineDash([4, 4]); b.ctx.beginPath(); b.ctx.moveTo(b.X(o.img), b.Y(ROW + 26)); b.ctx.lineTo(b.X(o.img), b.Y(ROW - 26)); b.ctx.stroke(); b.ctx.setLineDash([]); b.label("sharp image", o.img, ROW - 40, 0, 11); }
        b.rings(lit, { LED: [35, ROW, 30], "test grid": [XG, ROW, 22], objective: [xo, ROW, 24], "tube lens": [S.xT, ROW, 24], camera: [S.xC + 14, ROW, 26] });
        b.foot("top view; distances to scale along the beam (mm)");
        { const Q = (x, y) => [b.X(x), b.Y(y)], xo = xObj(), at = { led: Q(35, ROW), grid: Q(XG, ROW), obj: Q(xo, ROW), tl: Q(S.xT, ROW), cam: Q(S.xC + 14, ROW) }, fo = fObj();
          const FORM = [
            { title: "STEP 1 · the grid in the objective's focal plane", lines: [{ tpl: "{v} = 1 / (1/{f} − 1/{s}) = " + (isFinite(o.vo) ? fmt(o.vo, 0) + " mm" : "∞ (parallel light)"), syms: { v: { t: "v" }, f: { t: "f", sub: "obj", c: COL.objective, to: at.obj }, s: { t: "s", c: COL["test grid"], to: at.grid } } }], point: [xo, ROW, "move the objective stage"] },
            { title: "STEP 2 · the camera in the tube lens's focal plane", lines: [{ tpl: "{xc} = {xt} + {ft} = " + fmt(S.xT + 150, 0) + " mm  (camera at " + fmt(S.xC, 0) + ")", syms: { xc: { t: "x", sub: "cam", c: COL.camera, to: at.cam }, xt: { t: "x", sub: "TL", c: COL["tube lens"], to: at.tl }, ft: { t: "150 mm", c: COL["tube lens"] } } }], point: [S.xC + 14, ROW, "move the camera"] },
            { title: "STEP 3 · the magnification", lines: [{ tpl: "{M} = {ft} / {fo} = 150 / " + fmt(fo, 1) + " = " + fmt(150 / fo, 2), syms: { M: { t: "M" }, ft: { t: "f", sub: "TL", c: COL["tube lens"], to: at.tl }, fo: { t: "f", sub: "obj", c: COL.objective, to: at.obj } } },
              { tpl: "{N} = M · {P} / {p}  (pixels per grid period)", syms: { N: { t: "N" }, P: { t: "P", c: COL["test grid"], to: at.grid }, p: { t: "3.45 µm", c: COL.camera, to: at.cam } } }], point: [S.xC + 14, ROW, "read one period on the image"] },
            { title: "STEP 4 · a real objective", lines: [{ tpl: "{fe} = {fr} / {Mn} = " + fmt(fo, 1) + " mm", syms: { fe: { t: "f", sub: "eff" }, fr: { t: "f", sub: "ref", c: COL.objective, to: at.obj }, Mn: { t: "M", sub: "nominal", c: COL.objective } } }], point: [xo, ROW, "choose a 4× or 10×, refocus"] },
            { title: "STEP 5 · resolution against pixels", lines: [{ tpl: "{r} = 0.61 · {lam} / {NA};   {ps} = {p} / M", syms: { r: { t: "r" }, lam: { t: "λ", c: COL.LED, to: at.led }, NA: { t: "NA", c: COL.objective, to: at.obj }, ps: { t: "p", sub: "s" }, p: { t: "p", c: COL.camera, to: at.cam } } }], point: [xo, ROW, "type the NA from the barrel"] }];
          const F = FORM[st.step]; OL.ov.draw(b.ctx, 14, b.cvH - 40, F.lines, { title: F.title, size: 15, anchor: "bl" }); if (!demoOn) OL.ov.pointer(b.ctx, b.X(F.point[0]) - 4, b.Y(F.point[1]) + 8, F.point[2], { below: true });
          const role = (t, x, y) => { b.ctx.fillStyle = "#94a3b8"; b.ctx.font = "11px -apple-system, sans-serif"; b.ctx.textAlign = "center"; b.ctx.fillText(t, b.X(x), b.Y(y == null ? ROW - 85 : y)); };
          role("lights the grid", 35, ROW + 42); role("the object", XG); role("makes the light parallel", xo); role("makes the image", S.xT); role("records it", S.xC + 14); }
      }
      function drawRays() {
        const o = cur, c = rayCv.getContext("2d"), W = 640, H = 240, x0 = 50, x1 = Math.max(S.xC, o.img) + 30, X = x => 20 + (x - x0) / (x1 - x0) * (W - 40), ay = H / 2, ys = Math.min(60, 95 / Math.max(1, Math.abs(o.M)));   // heights scaled so the image fits
        c.clearRect(0, 0, W, H); c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
        c.strokeStyle = "#334155"; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(0, ay); c.lineTo(W, ay); c.stroke(); c.setLineDash([]);
        const xo = xObj(), lensY = OBJS[S.obj].single ? 12.7 : 9, HOT = "#fb923c";
        const lensDraw = (x, name) => { c.strokeStyle = "#93c5fd"; c.lineWidth = 2; c.beginPath(); c.moveTo(X(x), ay - 100); c.lineTo(X(x), ay + 100); c.stroke(); c.fillStyle = "#93c5fd"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(name, X(x), 12); };
        lensDraw(xo, `objective f = ${fmt(o.fo, 1)} mm`); lensDraw(S.xT, "tube lens f = 150 mm");
        if (vz.has("fobj")) { c.fillStyle = HOT; for (const x of [xo - o.fo, xo + o.fo]) { c.beginPath(); c.arc(X(x), ay, 5, 0, 2 * Math.PI); c.fill(); } c.font = "bold 11px -apple-system, sans-serif"; c.fillText("focal points of the objective", X(xo), H - 8); }
        // the object: an arrow 1 mm tall at the grid
        const y0 = 1.0; c.strokeStyle = "#a3e635"; c.lineWidth = 3; c.beginPath(); c.moveTo(X(XG), ay); c.lineTo(X(XG), ay - y0 * ys); c.stroke();
        // three rays from the arrow's tip, traced with the ray matrices (angles chosen to stay inside the objective)
        const NAr = Math.min(0.9 * (lensY) / (xo - XG), 0.2);
        for (const [k, a0] of [[0, -y0 / (xo - XG)], [1, 0], [2, NAr * 0.6 - y0 / (xo - XG)]]) {
          let y = y0, a = a0, x = XG; const pts = [[x, y]];
          const go = d => { y += a * d; x += d; pts.push([x, y]); };
          go(xo - XG); a -= y / o.fo; go(S.xT - xo); a -= y / o.ft; go(Math.max(S.xC, o.img) + 20 - S.xT);
          const par = vz.has("parallel"); c.strokeStyle = k === 1 ? "#fde68a" : k === 0 ? "#f472b6" : "#38bdf8"; c.lineWidth = 1.6;
          c.beginPath(); pts.forEach(([px, py], i) => i ? c.lineTo(X(px), ay - py * ys) : c.moveTo(X(px), ay - py * ys)); c.stroke();
          if (par) { c.strokeStyle = HOT; c.lineWidth = 3; c.beginPath(); c.moveTo(X(pts[1][0]), ay - pts[1][1] * ys); c.lineTo(X(pts[2][0]), ay - pts[2][1] * ys); c.stroke(); }
        }
        // the image arrow and the camera
        const on = vz.has("M"); c.strokeStyle = on ? HOT : "#facc15"; c.lineWidth = on ? 4 : 2.5; c.beginPath(); c.moveTo(X(o.img), ay); c.lineTo(X(o.img), ay - o.M * y0 * ys); c.stroke();
        c.fillStyle = on ? HOT : "#facc15"; c.font = (on ? "bold " : "") + "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(`image ×${fmt(o.M, 2)}`, X(o.img), ay - o.M * y0 * ys + (o.M < 0 ? 14 : -6));
        c.strokeStyle = vz.has("camera") ? HOT : "#cbd5e1"; c.lineWidth = vz.has("camera") ? 4 : 2; c.beginPath(); c.moveTo(X(S.xC), ay - 110); c.lineTo(X(S.xC), ay + 110); c.stroke(); c.fillStyle = "#cbd5e1"; c.font = "11px -apple-system, sans-serif"; c.fillText("camera", X(S.xC), H - 20);
        c.fillStyle = "#94a3b8"; c.textAlign = "left"; c.fillText(`rays from the tip of a 1 mm arrow on the grid (heights × ${fmt(ys, 0)})`, 10, H - 6);
        // the formulas of this picture, with lines to where their numbers are
        { const par = Math.abs(S.dObj) <= 0.2, s = xo - XG;
          OL.ov.draw(c, 8, H - 22, [
            { tpl: "{M} = −{ft} / {fo} = " + fmt(-150 / o.fo, 2) + "   (rays traced to the camera: ×" + fmt(o.M, 2) + ")", syms: { M: { t: "M", c: "#facc15", to: [X(o.img), ay - o.M * y0 * ys] }, ft: { t: "f", sub: "TL", c: "#93c5fd", to: [X(S.xT), ay - 92] }, fo: { t: "f", sub: "obj", c: "#4ade80", to: [X(xo), ay + 92] } } },
            { tpl: "{s} = " + fmt(s, 1) + " mm " + (par ? "= {f2}: the rays run parallel between the lenses" : "≠ {f2} = " + fmt(o.fo, 1) + " mm: not parallel"), syms: { s: { t: "s", c: "#a3e635", to: [X(XG), ay] }, f2: { t: "f", sub: "obj", c: "#4ade80" } } }],
            { anchor: "bl", size: 12 }); }
      }
      let contrast = 0;
      function drawCamera() {
        const o = cur, aM = Math.abs(o.M), ps = PIX / aM;                                    // µm in the sample per camera pixel
        const N = Math.max(64, Math.min(320, Math.ceil(3.2 * S.pitch * aM / PIX)));            // camera pixels across the crop
        const lam = S.lamLed / 1000, NA = o.NA || 0.05, sPsf = 0.21 * lam / NA;               // µm in the sample (Gaussian close to the Airy spot)
        const sDef = o.blur * 1000 / 4 / aM, sig = Math.sqrt(sPsf * sPsf + sDef * sDef);      // defocus blur back in the sample (µm)
        const w = S.pitch / 8, P = S.pitch;
        const prof1 = x => { let t = 1; for (let k = Math.floor((x - 4 * sig - w) / P) - 1; k <= Math.ceil((x + 4 * sig + w) / P) + 1; k++) { const c0 = k * P; t -= sig < 1e-6 ? (Math.abs(x - c0) < w / 2 ? 1 : 0) : Phi((x - c0 + w / 2) / sig) - Phi((x - c0 - w / 2) / sig); } return Math.max(0, t); };
        const vals = new Float64Array(N), img = new Float64Array(N * N);
        for (let i = 0; i < N; i++) vals[i] = prof1((i + 0.5 - N / 2) * ps + P / 2);
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) img[i * N + j] = vals[i] * vals[j];
        OL.ui.imgToCanvas(camCv, img, N, v => { const g = Math.round(30 + 210 * v); return [g, g, Math.round(g * 0.9)]; });
        const c = camCv.getContext("2d"), sc = 320 / N;
        c.fillStyle = "#fbbf24"; for (let k = 0; k <= N; k += 50) c.fillRect(k * sc, 0, 1, 6);
        c.font = "11px -apple-system, sans-serif"; c.fillText("ticks every 50 camera pixels", 6, 316);
        { const per = P / ps * sc, xa = Math.max(4, 160 - per / 2), xb = Math.min(316, 160 + per / 2), yb = 34;   // one grid period, between two dark lines
          c.strokeStyle = "#9a3412"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(xa, yb - 6); c.lineTo(xa, yb + 6); c.moveTo(xa, yb); c.lineTo(xb, yb); c.moveTo(xb, yb - 6); c.lineTo(xb, yb + 6); c.stroke(); c.fillStyle = "#9a3412"; c.font = "bold 11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("one grid period", (xa + xb) / 2, yb - 9);
          OL.ov.draw(c, 6, 300, [{ tpl: "{N} = |M| · {P} / {p} = " + fmt(aM, 2) + " · " + S.pitch + " / 3.45 = " + fmt(aM * P / PIX, 1) + " pixels", syms: { N: { t: "N", c: "#fbbf24", to: [(xa + xb) / 2, yb + 2] }, P: { t: "P", c: "#a3e635" }, p: { t: "p", c: "#facc15" } } }], { anchor: "bl", size: 12 }); }
        if (vz.has("ps")) { c.strokeStyle = "#fb923c"; c.lineWidth = 2; for (let k = 0; k < 6; k++) { c.strokeRect(160 + k * sc, 160, sc, sc); } c.fillStyle = "#fb923c"; c.font = "bold 11px -apple-system, sans-serif"; c.fillText(`1 pixel = ${fmt(ps, 2)} µm in the sample`, 120, 150); }
        // a profile across the crop, and the contrast of the grid lines
        const pc = profCv.getContext("2d"); pc.clearRect(0, 0, 320, 170); pc.fillStyle = "#fff"; pc.fillRect(0, 0, 320, 170);
        pc.strokeStyle = "#1d4ed8"; pc.lineWidth = 1.5; pc.beginPath(); for (let i = 0; i < N; i++) { const x = (i + 0.5) * sc, y = 160 - vals[i] * 95; i ? pc.lineTo(x, y) : pc.moveTo(x, y); } pc.stroke();
        const mx = Math.max(...vals), mn = Math.min(...vals); contrast = (mx - mn) / (mx + mn);
        { let imx = 0, imn = 0; for (let i = 0; i < N; i++) { if (vals[i] > vals[imx]) imx = i; if (vals[i] < vals[imn]) imn = i; }
          OL.ov.draw(pc, 6, 4, [{ tpl: "{C} = ({a} − {b}) / ({a2} + {b2}) = " + fmt(100 * contrast, 0) + " %", syms: { C: { t: "C" }, a2: { t: "I", sub: "max", c: "#1d4ed8" }, b2: { t: "I", sub: "min", c: "#c2410c" }, a: { t: "I", sub: "max", c: "#1d4ed8", to: [(imx + 0.5) * sc, 160 - vals[imx] * 95] }, b: { t: "I", sub: "min", c: "#c2410c", to: [(imn + 0.5) * sc, 160 - vals[imn] * 95] } } }], { title: "one row across the image (height = brightness)", size: 12, dark: false }); }
        camNote.innerHTML = `The ${S.pitch} µm grid at magnification ${fmt(aM, 2)}: one pixel covers ${fmt(ps, 2)} µm of the grid${Math.abs(o.defocus) > 0.5 ? `; the camera stands ${fmt(o.defocus, 1)} mm from the sharp image, so it is blurred` : ""}. The grid lines are drawn ${fmt(w, 1)} µm wide (an assumption; see the target's data sheet).`;
      }

      // ------------------------------------------------------------ steps and cards
      const steps = [
        { title: "Step 1: focus the objective on the grid", guide: { what: "The LB1901-A plays the objective: it collects the light from each point of the grid.", why: "Only when the grid sits exactly f = 75 mm in front of it does the light of each grid point leave as a parallel bundle (v = ∞): the infinity space where filters can go without changing anything.", doit: "Click the <b>objective</b> and move its stage in 0.1 mm steps until it stands 75 mm from the grid.", see: "In picture 1 the rays between the two lenses run parallel; the formula on the table shows v = ∞." }, text: [
            "An infinity-corrected objective makes the light from a point of the grid parallel only when the grid sits exactly in its front focal plane.",
            "Move the objective's translation stage along the beam until the rays between the two lenses run parallel (the ray picture) and the objective stands f = 75 mm from the grid."],
          ok: o => Math.abs(S.dObj) <= 0.2 },
        { title: "Step 2: place the tube lens and the camera", guide: { what: "The tube lens collects each parallel bundle into one image point, in its own focal plane.", why: "Because the light between the lenses is parallel, the tube lens may stand anywhere (“It does not matter.”); the camera must stand f<sub>TL</sub> = 150 mm behind it.", doit: "Click the <b>camera</b> and move it until it stands 150 mm behind the tube lens (the dashed line “sharp image”).", see: "Picture 2 becomes sharp; the formula on the table shows x<sub>cam</sub> = x<sub>TL</sub> + 150 mm." }, text: [
            "The handout asks where the tube lens must go and answers: “It does not matter.”, because the light after the objective is parallel.",
            "The camera must sit in the focal plane of the tube lens: move it until the image is sharp (the dashed line on the table shows where the sharp image lies)."],
          ok: o => Math.abs(S.dObj) <= 0.2 && Math.abs(o.defocus) <= 0.5 },
        { title: "Step 3: measure the magnification", guide: { what: "The image of the grid on the camera is M = f<sub>TL</sub>/f<sub>obj</sub> times larger than the grid.", why: "With 3.45 µm pixels one period of the 100 µm grid covers N = M·100/3.45 pixels: measuring N gives M.", doit: "Choose the 100 µm grid, predict M in the card, then count the pixels of one period in picture 2 (ticks every 50 pixels) and type your M.", see: "Your measured M agrees with 150/75 = 2 within 5%." }, text: [
            "Choose the 100 µm grid, count the camera pixels for one period (the ticks are 50 pixels apart) and turn it into the magnification with the pixel size, 3.45 µm.",
            "Type your measured magnification below; the card “The magnification” first asks for your prediction from the focal lengths."],
          ok: o => parseFloat(S.Mmeas) > 0 && Math.abs(parseFloat(S.Mmeas) - Math.abs(o.M)) / Math.abs(o.M) <= 0.05 },
        { title: "Step 4: a real objective", guide: { what: "A real objective is a lens system; it carries its magnification and the tube lens it was made for, not its focal length.", why: "Its effective focal length is f<sub>eff</sub> = f<sub>ref</sub>/M (handout question 7); with your 150 mm tube lens the magnification becomes 150/f<sub>eff</sub>, not the number written on it.", doit: "Choose a 4× or 10× objective, predict f<sub>eff</sub> in the card, then refocus the stage and the camera.", see: "Picture 1 shows the larger image; the formula on the table shows f<sub>eff</sub>." }, text: [
            "A real objective is a whole lens system, so its focal length is not printed on it: its magnification is, together with the tube lens it was made for.",
            "Choose a 4× or 10× objective, focus it again (step 1) and sharpen the image; the card “The effective focal length” asks for its focal length first (handout question 7)."],
          ok: o => !OBJS[S.obj].single && Math.abs(S.dObj) <= 0.1 && Math.abs(o.defocus) <= 0.5 },
        { title: "Step 5: resolution and pixels", guide: { what: "The objective resolves details down to r = 0.61 λ/NA; the camera samples them with pixels of p/M in the sample.", why: "Nyquist: a pixel must be at most half the resolution, or fine details are lost or turn into false patterns.", doit: "Type the NA printed on the barrel, choose the 10 µm grid and compare p/M with r/2 in the cards.", see: "The Nyquist card turns green for an objective whose pixels are small enough; the 10 µm grid keeps its contrast." }, text: [
            "Type the NA printed on the objective's barrel, choose the 10 µm grid and compare the resolution with the size of a pixel in the sample.",
            "A pixel must be at most half the resolution (Nyquist): check which of your objectives fulfils it with this camera and tube lens."],
          ok: o => !OBJS[S.obj].single && o.NA && PIX / Math.abs(o.M) <= 0.61 * S.lamLed / 1000 / o.NA / 2 },
      ];
      const g = OL.formulas.chips(steps, st, k => { st.step = k; update(); });
      const GROUPS = { rays: ["focus", "mag", "cam", "feff"], img: ["period", "res", "nyq"] };
      const fb = OL.formulas.boards({ colors: COL, onLight: s => { lit = s; drawTable(); }, onPick: n => { if (["objective", "tube lens", "camera"].includes(n)) { selName = n; update(); } }, onChange: () => update() }, GROUPS);
      OL.vizHover = s => { vz = s; if (cur) { drawRays(); drawCamera(); } };
      OL.cleanup.push(() => { OL.vizHover = null; });
      const HO = "Lab 2 handout, p. 4";
      function cards(o) {
        const fo = fObj(), objO = OBJS[S.obj], foT = { sym: "f<sub>obj</sub>", val: `${fmt(fo, 2)} mm`, part: "objective", how: objO.single ? "LB1901-A, f = 75 mm (handout p. 4)" : `${objO.ref} mm / ${objO.M} (card “The effective focal length”)`, viz: "fobj" };
        const pPred = Math.abs(o.M) * S.pitch / PIX, sr = 0.61 * S.lamLed / 1000 / (o.NA || NaN), psz = PIX / Math.abs(o.M);
        return [
          { id: "focus", viz: "parallel", steps: [0, 3], title: "Where the objective puts the grid's image", lead: "s is the distance from the grid to the objective; v is where the objective alone would form the image.",
            lhs: "v", rhs: "1 / (1/{f} − 1/{s})", terms: { v: { sym: "v" }, f: foT, s: { sym: "s", val: `${fmt(o.so, 2)} mm`, part: ["objective", "test grid"], how: "the objective's stage position" } },
            result: isFinite(o.vo) ? `${fmt(o.vo, 0)} mm${Math.abs(o.vo) > 5000 ? " (nearly parallel)" : ""}` : "∞: the light leaves parallel",
            note: "v = ∞ when s = f: the rays from one grid point leave the objective parallel, the “infinity space” where filters and beam splitters can go.",
            deriv: ["The thin-lens equation", ["A lens images a point at the distance s to the distance v with 1/s + 1/v = 1/f.", "At s = f, 1/v = 0: the image lies at infinity, so the rays leave parallel.", "Every 1 mm off focus moves the image a long way: with f = 75 mm and s = 76 mm, v = 5.7 m."]] },
          { id: "mag", viz: "M", steps: [1, 2], title: "The magnification", lhs: "M", rhs: "{ft} / {fo}", terms: { M: { sym: "M" }, ft: { sym: "f<sub>TL</sub>", val: "150 mm", part: "tube lens", how: "LB1437-A (handout p. 4)" }, fo: foT },
            result: `${fmt(150 / fo, 2)}`, ask: { label: "predict the magnification from the two focal lengths", answer: 150 / fo, unit: "×", tol: 0.02 },
            sim: { what: "the ray calculation: image size / object size at the sharp image", val: `${fmt(Math.abs(o.M), 3)}`, agree: Math.abs(S.dObj) <= 0.2 ? Math.abs(Math.abs(o.M) - 150 / fo) / (150 / fo) < 0.01 : null, why: Math.abs(S.dObj) > 0.2 ? "The objective is not focused: then the magnification depends on where the tube lens stands." : "" },
            note: "Move the tube lens while the objective is focused: the magnification stays the same, because the light between the lenses is parallel.",
            deriv: ["Why M = f<sub>TL</sub>/f<sub>obj</sub>", ["A grid point at the height y leaves the focused objective as a parallel bundle tilted by y/f<sub>obj</sub>.", "The tube lens focuses that bundle in its focal plane at the height f<sub>TL</sub>·y/f<sub>obj</sub>.", "So the image is f<sub>TL</sub>/f<sub>obj</sub> times larger, wherever the tube lens stands in the parallel light: 150/75 = 2 here."]],
            quotes: [{ src: "handout_p4.txt", text: "It does not matter. Since the objective is used as an infinity-corrected one, light after the objective is parallel.", cite: HO }] },
          { id: "cam", viz: "camera", steps: [1], title: "Where the camera goes", lhs: "xc", rhs: "{xt} + {ft}", terms: { xc: { sym: "x<sub>cam</sub>" }, xt: { sym: "x<sub>TL</sub>", val: `${fmt(S.xT, 1)} mm`, part: "tube lens", how: "where the tube lens stands" }, ft: { sym: "f<sub>TL</sub>", val: "150 mm", part: "tube lens", how: "LB1437-A" } },
            result: `${fmt(S.xT + 150, 1)} mm (the camera stands at ${fmt(S.xC, 1)} mm)`,
            sim: { what: "the ray calculation puts the sharp image at", val: `${fmt(o.img, 1)} mm`, agree: Math.abs(S.dObj) <= 0.2 ? Math.abs(o.img - S.xT - 150) < 0.2 : null, why: Math.abs(S.dObj) > 0.2 ? "With the objective off focus the image moves away from the tube lens's focal plane." : "" },
            quotes: [{ src: "handout_p4.txt", text: "Where do you have to mount it? In the focal plane of the tube lens.", cite: HO }] },
          { id: "feff", steps: [3], title: "The effective focal length of a real objective", lhs: "fe", rhs: "{fr} / {Mn}", terms: { fe: { sym: "f<sub>eff</sub>" }, fr: { sym: "f<sub>ref</sub>", val: objO.single ? "–" : `${objO.ref} mm`, part: "objective", how: "the tube lens the maker designed it for (handout Table 1)" }, Mn: { sym: "M<sub>nominal</sub>", val: objO.single ? "–" : `${objO.M}`, part: "objective", how: "written on the barrel" } },
            result: objO.single ? "– (choose a 4× or 10× objective)" : `${fmt(fo, 1)} mm, so with the 150 mm tube lens the magnification is ${fmt(150 / fo, 2)}, not ${objO.M}`,
            ask: objO.single ? undefined : { label: "work out the objective's effective focal length (mm)", answer: fo, unit: "mm", tol: 0.02 },
            quotes: [{ src: "handout_p5.txt", text: "Calculate the effective focal length of both microscope objectives.", cite: "Lab 2 handout, p. 5" }] },
          { id: "period", steps: [2], title: "One grid period on the camera", lhs: "Np", rhs: "{M} · {P} / {p}", terms: { Np: { sym: "N" }, M: { sym: "M", val: fmt(Math.abs(o.M), 3), card: "mag", how: "the magnification" }, P: { sym: "P", val: `${S.pitch} µm`, part: "test grid", how: "the grid you chose (R1L3S3P)" }, p: { sym: "p", val: "3.45 µm", part: "camera", how: "the Thorlabs camera's pixel (handout p. 4)", viz: "ps" } },
            result: `${fmt(pPred, 1)} pixels`, ask: { label: "read one period in pixels from the image (ticks every 50 pixels)", answer: pPred, unit: "px", tol: 0.06 },
            quotes: [{ src: "handout_p4.txt", text: "The pixel size of the camera is 3.45 µm.", cite: HO }] },
          { id: "res", steps: [4], title: "The resolution", lhs: "r", rhs: "0.61 · {lam} / {NA}", terms: { r: { sym: "r" }, lam: { sym: "λ", val: `${S.lamLed} nm`, part: "LED", how: "the LED's colour (side menu; check its data sheet)" }, NA: { sym: "NA", val: o.NA ? fmt(o.NA, 3) : "? (barrel)", part: "objective", how: objO.single ? "a Ø1\" lens at f = 75 mm: about 12.7/75" : "type it in from the barrel" } },
            result: o.NA ? `${fmt(sr, 2)} µm` : "– (type the NA printed on the barrel)",
            sim: o.NA ? { what: `the ${S.pitch} µm grid lines keep a contrast of`, val: `${fmt(100 * contrast, 0)}%`, agree: null, why: "Lines much farther apart than r keep their contrast; at a spacing near r it fades." } : null },
          { id: "nyq", viz: "ps", steps: [4], title: "Pixels small enough? (Nyquist)", lhs: "ps", rhs: "{p} / {M}", terms: { ps: { sym: "p<sub>s</sub>" }, p: { sym: "p", val: "3.45 µm", part: "camera", how: "camera pixel", viz: "ps" }, M: { sym: "M", val: fmt(Math.abs(o.M), 2), card: "mag", how: "the magnification" } },
            result: `${fmt(psz, 2)} µm in the sample${o.NA ? (psz <= sr / 2 ? " <span class='okc'>✓ at most r/2</span>" : ` <span class='noc'>more than r/2 = ${fmt(sr / 2, 2)} µm: undersampled</span>`) : ""}` },
        ];
      }

      // ------------------------------------------------------------ demonstrations
      function demo(kind) {
        const saved = JSON.stringify(S), savedStep = st.step; demoOn = true;
        const seg = (dur, caption, at) => ({ dur, caption, at }), ez = u => u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        S.obj = "lens"; S.pitch = 100; S.dObj = 0; S.xC = S.xT + 150;
        const segs = kind === "focus" ? [
          seg(3500, "<b>The objective stands 5 mm too far from the grid:</b> the rays from one grid point still converge after it, so the light between the lenses is not parallel and the image lands elsewhere.", () => { S.dObj = 5; }),
          seg(6000, "<b>Moving the stage towards the grid:</b> the rays between the lenses straighten out; v, where the objective alone images the grid, runs off to infinity.", u => { S.dObj = 5 - 5 * ez(u); }),
          seg(4000, "<b>At s = f = 75 mm</b> the rays run parallel: the infinity space. The tube lens now makes the image in its focal plane, and the camera there sees it sharp.", () => { S.dObj = 0; }),
          seg(4500, "<b>Too close</b> (s < f), the rays diverge after the objective and the image is virtual: the camera sees a blur again.", u => { S.dObj = -4 * ez(u); }),
          seg(3000, "Back to focus.", u => { S.dObj = -4 + 4 * ez(u); })]
        : [seg(3500, "<b>The objective is focused,</b> so the light from each grid point is parallel between the lenses.", () => { S.xT = 300; S.xC = 450; }),
           seg(8000, "<b>Now the tube lens and the camera move together along the parallel light:</b> the image stays sharp and just as large. “It does not matter” where the tube lens stands, as the handout says.", u => { S.xT = 300 + 300 * ez(u); S.xC = S.xT + 150; }),
           seg(4000, "<b>Watch the magnification card:</b> M = f<sub>TL</sub>/f<sub>obj</sub> = 2 the whole time. Off focus this would no longer be true.", () => {})];
        OL.formulas.demo(segs, { title: kind === "focus" ? "focusing the objective" : "the tube lens can stand anywhere", host: main.querySelector(".fpanel"), onTick: () => update(true),
          onEnd: keep => { demoOn = false; if (!keep) { Object.assign(S, JSON.parse(saved)); st.step = savedStep; } syncSelects(); update(); } });
      }

      // ------------------------------------------------------------ page
      const SEL = {}, ctl = (label, opts, v, f, key) => { const e = sel(opts, v, x => { f(x); update(); }); SEL[key] = e; return h("label", {}, label, e); };
      const syncSelects = () => { SEL.obj.value = S.obj; SEL.pitch.value = String(S.pitch); SEL.led.value = String(S.lamLed); };
      const naIn = h("input", { type: "number", step: "0.01", style: "width:80px", placeholder: "NA" }), mIn = h("input", { type: "number", step: "0.01", style: "width:80px" });
      naIn.addEventListener("change", () => { if (!OBJS[S.obj].single) S.NAin[S.obj] = naIn.value; update(); });
      mIn.addEventListener("change", () => { S.Mmeas = mIn.value; update(); });
      const PN = OL.formulas.panel;
      main.append(h("h1", {}, "On the table 4: the infinity microscope"),
        h("p", {}, "The transmitted-light microscope of your Lab 2 handout (pages 4-5): an LED behind the test grid, an LB1901-A as the objective on a translation stage, an LB1437-A as the tube lens and the Thorlabs camera. Click the objective, the tube lens or the camera to get their knobs."),
        h("div", { class: "tblbar" }, g, h("div", { class: "controls" }, h("button", { class: "btn demo", onclick: () => demo("focus") }, "▶ focusing the objective"), h("button", { class: "btn demo", onclick: () => demo("tube") }, "▶ the tube lens can stand anywhere"))),
        cv, knobs, stepBox,
        h("details", { class: "part", open: "" }, h("summary", {}, "Parts: choose them here"), h("div", { class: "partsgrid" },
          ctl("objective", Object.entries(OBJS).map(([k, o]) => [k, o.name]), S.obj, v => { S.obj = v; naIn.value = S.NAin[v] || ""; }, "obj"),
          ctl("test grid (R1L3S3P)", [[500, "500 µm"], [100, "100 µm"], [50, "50 µm"], [10, "10 µm"]], S.pitch, v => { S.pitch = +v; }, "pitch"),
          ctl("LED colour (check its data sheet)", [[470, "blue, about 470 nm"], [530, "green, about 530 nm"], [630, "red, about 630 nm"]], S.lamLed, v => { S.lamLed = +v; }, "led"),
          h("label", {}, "NA from the objective's barrel", naIn), h("label", {}, "your measured magnification", mIn))),
        PN("1 · Rays through the microscope", "Side view: three rays from the tip of an arrow on the grid. Between the lenses they run parallel only when the objective is focused.", [rayCv], fb.el("rays")),
        PN("2 · The camera image", "What the camera records: the grid, magnified, blurred by the objective's resolution (and by defocus), sampled by the 3.45 µm pixels.", [camCv, profCv, camNote], fb.el("img")));
      const knobDefs = {
        objective: [[() => `objective stage: ${fmt(fObj() + S.dObj, 2)} mm from the grid`, [["−1", () => S.dObj -= 1], ["−0.1", () => S.dObj -= 0.1], ["−0.02", () => S.dObj -= 0.02], ["+0.02", () => S.dObj += 0.02], ["+0.1", () => S.dObj += 0.1], ["+1", () => S.dObj += 1]]]],
        "tube lens": [[() => `tube lens at ${fmt(S.xT, 0)} mm`, [["−50", () => S.xT -= 50], ["−10", () => S.xT -= 10], ["+10", () => S.xT += 10], ["+50", () => S.xT += 50]]]],
        camera: [[() => `camera at ${fmt(S.xC, 1)} mm`, [["−10", () => S.xC -= 10], ["−1", () => S.xC -= 1], ["−0.1", () => S.xC -= 0.1], ["+0.1", () => S.xC += 0.1], ["+1", () => S.xC += 1], ["+10", () => S.xC += 10]]]] };
      K.hits(cv, 900, () => [["LED", 35, ROW], ["test grid", XG, ROW], ["objective", xObj(), ROW], ["tube lens", S.xT, ROW], ["camera", S.xC + 14, ROW]], fb, () => selName, n => { selName = n; update(); }, ["objective", "tube lens", "camera"]);
      function update(light) {
        S.xT = Math.max(xObj() + 30, Math.min(700, S.xT)); S.xC = Math.max(S.xT + 20, Math.min(880, S.xC)); S.dObj = Math.max(-20, Math.min(20, S.dObj));
        const o = optics(); cur = o;
        if (!demoOn && steps[st.step].ok(o)) st.done[st.step] = true;
        drawTable(); drawRays(); drawCamera();
        if (light) return;
        K.knobBar(knobs, knobDefs, selName, update); K.stepCard(stepBox, steps, st, update); g.update();
        fb.select(selName); fb.render(cards(o));
      }
      update(); let pulseT = 0; const pulse = () => { if (cur) drawTable(); pulseT = setTimeout(pulse, 160); }; pulse(); OL.cleanup.push(() => clearTimeout(pulseT));
      OL.test = { S, st, steps, update, optics, demo, get contrast() { return contrast; } };
    } });
})();
