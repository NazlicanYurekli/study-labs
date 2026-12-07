// Optics Lab: the home page, builds 1-4 and the free bench.
const OL = { pages: [], current: null, cleanup: [] };
(() => {
  const h = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === "class") e.className = v; else if (k === "html") e.innerHTML = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
    }
    for (const kid of kids.flat()) if (kid !== null && kid !== undefined) e.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    return e;
  };
  OL.h = h;
  const fmt = (v, d = 2) => (isFinite(v) ? Number(v).toFixed(d) : "∞");
  const sel = (opts, value, onchange) => { const s = h("select", { onchange: e => onchange(e.target.value) }, ...opts.map(([v, t]) => h("option", { value: String(v) }, t))); s.value = String(value); return s; };
  function goals(list) {     // [{text, ok: () => bool}]
    const ul = h("ul", { class: "goals" });
    const items = list.map(g => { const li = h("li", {}, h("span", { class: "mark" }, "○"), h("span", {}, g.text)); ul.append(li); return [g, li]; });
    ul.update = () => { let n = 0; for (const [g, li] of items) { const ok = !!g.ok(); li.classList.toggle("ok", ok); li.querySelector(".mark").textContent = ok ? "✓" : "○"; n += ok; } ul.dataset.done = n + "/" + items.length; };
    return ul;
  }
  function imgToCanvas(cv, vals, n, colour) {     // vals in 0..1, n x n
    const ctx = cv.getContext("2d"), im = ctx.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const c = colour(vals[i]); im.data[4 * i] = c[0]; im.data[4 * i + 1] = c[1]; im.data[4 * i + 2] = c[2]; im.data[4 * i + 3] = 255; }
    const tmp = document.createElement("canvas"); tmp.width = n; tmp.height = n; tmp.getContext("2d").putImageData(im, 0, 0);
    ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(tmp, 0, 0, cv.width, cv.height);
  }
  const gray = v => { const g = Math.round(Math.max(0, Math.min(1, v)) * 255); return [g, g, g]; };
  function page(def) { OL.pages.push(def); }
  OL.ui = { sel, goals, imgToCanvas, gray, fmt };

  // ================================================================ home
  page({ id: "home", title: "Start here", sub: "how the lab works", build: main => {
    if (OL.lab === "imaging") {
      main.append(h("h1", {}, "Imaging Lab"),
        h("p", {}, "Microscopes and super-resolution, from the fluorescence of one dye to a molecule localized to a nanometre: TIRF, STORM, DNA-PAINT, MINFLUX, MIET and GIET, traction force microscopy and lattice light-sheet, each as a build to play with and as a real setup on the optical table."),
        h("p", {}, "The light, lenses and Fourier optics underneath are in the Optics Lab; the analysis code is in the Coding Lab. Some topics appear in both labs on purpose, from each side."));
      const g2 = h("div", { class: "cards" });
      for (const p of OL.pages.filter(p => p.id !== "home")) g2.append(h("div", { class: "pcard", onclick: () => OL.show(p.id) }, h("h3", {}, p.title), h("p", {}, p.blurb || p.sub)));
      main.append(g2); return;
    }
    main.append(h("h1", {}, "Optics Lab"),
      h("p", {}, "Every build is a small optical setup that you put together yourself: you drag the parts on the rail, choose lenses, pinholes, objectives and cameras, and the light changes as you move them."),
      h("p", {}, "Each build has goals on the right that tick themselves when your setup does what it should, and a math panel that shows the formulas with your current numbers."),
      h("p", {}, "Builds 1 and 2 follow your Lab 2 practical and build 3 is the microscope you use; the free bench lets you build anything from lenses, pinholes and irises. The microscopes and super-resolution methods are in the Imaging Lab."));
    const grid = h("div", { class: "cards" });
    for (const p of OL.pages.filter(p => p.id !== "home")) grid.append(h("div", { class: "pcard", onclick: () => OL.show(p.id) }, h("h3", {}, p.title), h("p", {}, p.blurb || p.sub)));
    main.append(grid, h("p", { class: "note" }, "Tip: click a part to select it, then use the arrow keys for 0.1 mm steps (with Shift for 1 mm)."));
  } });

  // ================================================================ build 1: beam expander and pinhole
  page({ id: "b1", title: "Build 1: Beam expander and pinhole", sub: "Lab 2: expand and clean the laser beam",
    blurb: "Two lenses make the beam twice as wide; a pinhole in the shared focus removes the dust pattern. Find the right distances and the right pinhole.",
    build: (main, side) => {
      const st = { lamNm: 532, w0: 0.5 };
      const L1 = { id: "L1", type: "lens", label: "L1", f: 50, z: 60 }, L2 = { id: "L2", type: "lens", label: "L2", f: 100, z: 185 };
      const P = { id: "P", type: "pinhole", label: "pinhole", d: 0.1, z: 100 };
      const comps = [{ id: "laser", type: "laser", label: "laser", z: 0, fixed: true }, L1, P, L2, { id: "screen", type: "screen", label: "screen", z: 395, fixed: true }];
      const cv = h("canvas", { width: "1000", height: "330", class: "bench" });
      const zoom = h("canvas", { width: "330", height: "200" }), before = h("canvas", { width: "170", height: "170" }), after = h("canvas", { width: "170", height: "170" }), shear = h("canvas", { width: "170", height: "170" });
      const tInfo = h("div", { class: "note" }), zInfo = h("div", { class: "note" });
      const posBox = h("div", { class: "posbox" });
      main.append(h("h1", {}, "Build 1: Beam expander and pinhole"),
        h("p", {}, "Your Lab 2 handout (page 1) builds this from an LB1471-A and an AC-254-100-A lens with a pinhole in between: here you place the parts yourself."),
        cv, posBox,
        h("div", { class: "views" },
          h("div", {}, h("div", { class: "vt" }, "The focus between the lenses (µm)"), zoom, zInfo),
          h("div", {}, h("div", { class: "vt" }, "Beam before the pinhole"), before),
          h("div", {}, h("div", { class: "vt" }, "Beam on the screen"), after, tInfo),
          h("div", {}, h("div", { class: "vt" }, "Shear plate at the screen"), shear, h("div", { class: "note" }, "fringes parallel to the red line = collimated"))));
      const rail = new Rail(cv, { zMax: 400, comps, lamNm: st.lamNm, w0: st.w0, onChange: dragging => update(dragging) });
      OL.cleanup.push(() => rail.stop());
      const g = goals([
        { text: "The beam is expanded: the shorter lens first", ok: () => L1.z < L2.z ? L1.f < L2.f : L2.f < L1.f },
        { text: "The beam leaves collimated (shear-plate fringes straight)", ok: () => Math.abs(outDiv()) < 0.05 },
        { text: "The beam is twice as wide after the expander", ok: () => Math.abs(rail.res.samples[rail.res.samples.length - 1].w / st.w0 - 2) < 0.1 && Math.abs(outDiv()) < 0.05 },
        { text: "The pinhole sits in the focus", ok: () => Math.abs(P.z - focus().z) <= focus().zR },
        { text: "The pinhole passes at least 90% and blocks the dust", ok: () => pinT() >= 0.9 && P.d / 2 <= 2.5 * focus().w0 && Math.abs(P.z - focus().z) <= focus().zR },
      ]);
      const math = h("div", { class: "math" });
      side.append(h("h3", {}, "Goals"), g,
        h("h3", {}, "Parts"),
        h("div", { class: "controls col" },
          h("label", {}, "laser", sel([[405, "405 nm"], [488, "488 nm"], [532, "532 nm"], [561, "561 nm"], [640, "640 nm"]], 532, v => { st.lamNm = +v; rail.lamNm = +v; rail.compute(); update(); })),
          h("label", {}, "beam radius (1/e²)", sel([[0.3, "0.3 mm"], [0.5, "0.5 mm"], [0.8, "0.8 mm"], [1, "1.0 mm"]], 0.5, v => { st.w0 = +v; rail.w0 = +v; rail.compute(); update(); profileInit(); })),
          h("label", {}, "L1 focal length", sel([[25, "25 mm"], [50, "50 mm"], [75, "75 mm"], [100, "100 mm"]], 50, v => { L1.f = +v; rail.compute(); update(); })),
          h("label", {}, "L2 focal length", sel([[50, "50 mm"], [75, "75 mm"], [100, "100 mm"], [150, "150 mm"], [200, "200 mm"]], 100, v => { L2.f = +v; rail.compute(); update(); })),
          h("label", {}, "pinhole", sel([[0.01, "10 µm"], [0.02, "20 µm"], [0.03, "30 µm"], [0.05, "50 µm"], [0.1, "100 µm"]], 0.1, v => { P.d = +v; rail.compute(); update(); }))),
        h("h3", {}, "The math, with your numbers"), math);
      // the focus made by the first lens (the lens nearer the laser)
      function first() { return L1.z < L2.z ? L1 : L2; }
      function focus() {
        const f = first(), rec = rail.res.info.get(f); const wa = PH.waistAfter(rec.qOut, rail.lam);
        const zR = Math.PI * wa.w0 * wa.w0 / rail.lam;
        return { z: f.z + wa.dz, w0: wa.w0, zR };
      }
      function pinT() { const rec = rail.res.info.get(P); return rec ? rec.T : 0; }
      function outDiv() {   // mrad: divergence of the beam leaving the last lens, from the wavefront curvature at the screen
        const s = rail.res.samples, a = s[s.length - 1], b = s[s.length - 41];
        return (a.w - b.w) / (a.z - b.z) * 1000;
      }
      // the beam profiles: a beam with dust, filtered by the pinhole in the focal plane of the first lens
      let base = null;
      function profileInit() {
        const n = 128, rnd = PH.seeded(7), w = st.w0, L = 4.8 * w, dx = L / n;
        const nr = new Float64Array(n * n), ni = new Float64Array(n * n);
        for (let i = 0; i < n * n; i++) nr[i] = rnd() - 0.5;
        PH.fft2(nr, ni, n);
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const fx = PH.fidx(x, n), fy = PH.fidx(y, n); if (Math.hypot(fx, fy) < 6) { nr[y * n + x] = 0; ni[y * n + x] = 0; } }
        PH.fft2(nr, ni, n, true);
        let sd = 0; for (let i = 0; i < n * n; i++) sd += nr[i] * nr[i]; sd = Math.sqrt(sd / (n * n));
        const re = new Float64Array(n * n), im = new Float64Array(n * n), inten = new Float64Array(n * n);
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
          const X = (x - n / 2) * dx, Y = (y - n / 2) * dx, i = y * n + x;
          re[i] = Math.exp(-(X * X + Y * Y) / (w * w)) * (1 + 0.35 * nr[i] / sd); inten[i] = re[i] * re[i];
        }
        const mx = Math.max(...inten); imgToCanvas(before, inten.map(v => v / mx), n, v => PH.magma(v));
        PH.fft2(re, im, n);
        base = { n, dx, re, im, mx };
      }
      function profileAfter() {
        const { n, dx, re, im } = base, fc = focus(), lam = rail.lam, f1 = first().f;
        const wp = PH.wOf(rail.res.info.get(P).qIn, lam);
        const aEff = (P.d / 2) * (fc.w0 / wp);                 // out of focus, the pinhole cuts more of the beam's spectrum
        const r2 = new Float64Array(n * n), i2 = new Float64Array(n * n);
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
          const nu = Math.hypot(PH.fidx(x, n), PH.fidx(y, n)) / (n * dx), xf = lam * f1 * nu, i = y * n + x;
          if (xf <= aEff) { r2[i] = re[i]; i2[i] = im[i]; }
        }
        PH.fft2(r2, i2, n, true);
        const inten = new Float64Array(n * n); for (let i = 0; i < n * n; i++) inten[i] = r2[i] * r2[i] + i2[i] * i2[i];
        const mx = Math.max(...inten) || 1; imgToCanvas(after, inten.map(v => v / mx), n, v => PH.magma(v));
      }
      function drawZoom() {
        const ctx = zoom.getContext("2d"), W = zoom.width, H = zoom.height, fc = focus(), lam = rail.lam;
        const rec = rail.res.info.get(first());
        const span = Math.max(4 * fc.zR, 2 * Math.abs(P.z - fc.z) + 2 * fc.zR), z0 = (fc.z + P.z) / 2 - span / 2;
        const wAt = z => PH.wOf(PH.C(rec.qOut.re + (z - first().z), rec.qOut.im), lam);
        const wmax = Math.max(wAt(z0), wAt(z0 + span), P.d / 2) * 1.15, ay = H / 2, vs = (H / 2 - 8) / wmax;
        const X = z => (z - z0) / span * W;
        ctx.clearRect(0, 0, W, H); ctx.fillStyle = "#fbfcfd"; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = rail.colour + "40"; ctx.strokeStyle = rail.colour; ctx.beginPath();
        for (let k = 0; k <= 100; k++) { const z = z0 + span * k / 100; const y = ay - wAt(z) * vs; k ? ctx.lineTo(X(z), y) : ctx.moveTo(X(z), y); }
        for (let k = 100; k >= 0; k--) { const z = z0 + span * k / 100; ctx.lineTo(X(z), ay + wAt(z) * vs); }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#39424e"; const xp = X(P.z), g = P.d / 2 * vs;
        ctx.fillRect(xp - 3, 0, 6, ay - g); ctx.fillRect(xp - 3, ay + g, 6, H - ay - g);
        ctx.strokeStyle = "#2b4a6f"; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X(fc.z), 0); ctx.lineTo(X(fc.z), H); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = "#2b4a6f"; ctx.font = "11px -apple-system, sans-serif"; ctx.fillText("focus", X(fc.z) + 4, 12);
        zoom.onmousedown = e => {
          const move = ev => { const r = zoom.getBoundingClientRect(); const z = z0 + (ev.clientX - r.left) / r.width * span; P.z = Math.round(z * 1000) / 1000; rail.compute(); update(true); };
          move(e); const up = () => { window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); update(); };
          window.addEventListener("mousemove", move); window.addEventListener("mouseup", up);
        };
        zInfo.textContent = `focus radius ${fmt(fc.w0 * 1000, 1)} µm; pinhole ${fmt((P.z - fc.z) * 1000, 0)} µm from the focus (drag the pinhole here for fine steps)`;
      }
      function drawShear() {
        const ctx = shear.getContext("2d"), n = 170, im = ctx.createImageData(n, n), s = rail.res.samples[rail.res.samples.length - 1];
        const k = 2 * Math.PI / rail.lam, R = s.R, shearMm = 2, wedge = 150e-6;
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
          const X = (x - n / 2) / n * 6, Y = (y - n / 2) / n * 6;
          const dphi = (isFinite(R) ? k * shearMm * X / R : 0) + k * 2 * wedge * Y;
          const v = Math.hypot(X, Y) > 2.8 ? 255 : Math.round(127 + 127 * Math.cos(dphi)), i = 4 * (y * n + x);
          im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255;
        }
        ctx.putImageData(im, 0, 0); ctx.strokeStyle = "#c8413b"; ctx.beginPath(); ctx.moveTo(0, n / 2); ctx.lineTo(n, n / 2); ctx.stroke();
      }
      function update(dragging) {
        const fc = focus(), T = pinT(), ff = first(), sec = ff === L1 ? L2 : L1;
        g.update();
        if (!dragging || true) { drawZoom(); drawShear(); }
        if (!dragging) profileAfter();
        tInfo.textContent = `the pinhole passes ${fmt(T * 100, 1)}% of the beam`;
        const selc = rail.selected;
        posBox.innerHTML = "";
        if (selc && !selc.fixed) {
          const inp = h("input", { type: "number", step: "0.1", value: selc.z.toFixed(1), style: "width:90px" });
          inp.addEventListener("change", () => rail.moveTo(selc, parseFloat(inp.value)));
          posBox.append(h("span", {}, `${selc.label} at `), inp, h("span", {}, " mm "),
            h("button", { class: "btn", onclick: () => rail.moveTo(selc, selc.z - 0.1) }, "−0.1"), h("button", { class: "btn", onclick: () => rail.moveTo(selc, selc.z + 0.1) }, "+0.1"),
            h("span", { class: "note" }, "  or drag it, or use the arrow keys"));
        } else posBox.append(h("span", { class: "note" }, "Click a lens or the pinhole to select it, then drag it along the rail."));
        math.innerHTML = `
          <div class="eq">focus radius &nbsp; w₀′ = λ f / (π w) = ${rail.lamNm} nm × ${ff.f} mm / (π × ${st.w0} mm) = <b>${fmt(fc.w0 * 1000, 1)} µm</b></div>
          <div class="eq">depth of the focus &nbsp; z<sub>R</sub> = π w₀′² / λ = <b>${fmt(fc.zR, 2)} mm</b> (the pinhole must sit within this distance of the focus)</div>
          <div class="eq">the pinhole passes &nbsp; T = 1 − exp(−2a²/w²) = <b>${fmt(T * 100, 1)}%</b> (a = ${fmt(P.d * 500, 0)} µm, w at the pinhole = ${fmt(PH.wOf(rail.res.info.get(P).qIn, rail.lam) * 1000, 1)} µm)</div>
          <div class="eq">the right pinhole in this lab: at least 90% passes (a ≥ 1.07 w₀′) and the dust is blocked (a ≤ 2.5 w₀′): diameter <b>${fmt(2.14 * fc.w0 * 1000, 0)} – ${fmt(5 * fc.w0 * 1000, 0)} µm</b></div>
          <div class="eq">collimated when the lenses are f₁ + f₂ = <b>${ff.f + sec.f} mm</b> apart (now ${fmt(Math.abs(L2.z - L1.z), 1)} mm)</div>
          <div class="eq">magnification &nbsp; M = f₂ / f₁ = <b>${fmt(sec.f / ff.f, 2)}</b></div>
          <div class="note">After a pinhole that cuts the beam, the beam is drawn as a Gaussian with the divergence of the cut beam, an approximation.</div>`;
      }
      profileInit(); update();
      OL.test = { L1, L2, P, rail, goals: g, focus, update };
    } });

  // ================================================================ build 2: 4f Fourier filter
  page({ id: "b2", title: "Build 2: The 4f Fourier filter", sub: "Lab 2: snipping in the Fourier plane",
    blurb: "Two f = 150 mm lenses image a test object; in the Fourier plane between them you block or pass spatial frequencies with an iris, a beam stop, slits or a brush.",
    build: (main, side) => {
      const n = 256, dxMm = 0.01, lamMm = 532e-6, f = 150, du = lamMm * f / (n * dxMm);    // mm per Fourier pixel
      const st = { obj: "grid", tool: "iris", r: 0.6, brush: 4, mask: new Uint8Array(n * n).fill(1) };
      const cvObj = h("canvas", { width: "256", height: "256", class: "sq" }), cvF = h("canvas", { width: "256", height: "256", class: "draw sq" }), cvImg = h("canvas", { width: "256", height: "256", class: "sq" });
      const schematic = h("canvas", { width: "1000", height: "120" });
      main.append(h("h1", {}, "Build 2: The 4f Fourier filter"),
        h("p", {}, "The handout (page 7) images a test grid with two f = 150 mm lenses (LB1437-A); the first lens puts the Fourier transform of the object into the plane between them."),
        schematic,
        h("div", { class: "views" }, h("div", {}, h("div", { class: "vt" }, "object"), cvObj), h("div", {}, h("div", { class: "vt" }, "Fourier plane: draw here (log scale)"), cvF), h("div", {}, h("div", { class: "vt" }, "image on the camera"), cvImg)),
        h("p", { class: "note" }, `Object pixels 10 µm, 532 nm light, f = 150 mm: one pixel of the Fourier plane is ${fmt(du * 1000, 1)} µm.`));
      const rSl = h("input", { type: "range", min: "0.03", max: "4", step: "0.01", value: String(st.r) });
      const rTxt = h("span", { class: "mono" });
      const g = goals([
        { text: "Test grid: remove the vertical stripes and keep the horizontal ones", ok: () => st.obj === "grid" && !pass(16, 0) && !pass(-16, 0) && pass(0, 5) && pass(0, -5) && pass(0, 0) },
        { text: "Test grid: make an edge picture by blocking only the zero order", ok: () => st.obj === "grid" && !pass(0, 0) && pass(16, 0) && pass(0, 5) },
        { text: "Test grid: close the iris until the fine stripes vanish and the coarse stripes stay", ok: () => st.obj === "grid" && st.tool === "iris" && st.r > 5.4 * du && st.r < 16 * du },
      ]);
      const math = h("div", { class: "math" });
      const tools = [["iris", "iris (pass the middle)"], ["stop", "beam stop (block the middle)"], ["slitH", "horizontal slit"], ["slitV", "vertical slit"], ["block", "brush: block"], ["pass", "brush: pass"]];
      side.append(h("h3", {}, "Goals"), g, h("h3", {}, "Object and filter"),
        h("div", { class: "controls col" },
          h("label", {}, "object", sel([["grid", "test grid"], ["letters", "letters"], ["grating", "grating (320 µm)"], ["tcell", "your T cell (actin)"]], st.obj, v => { st.obj = v; loadObject(); })),
          h("label", {}, "tool", sel(tools, st.tool, v => { st.tool = v; applyTool(); })),
          h("label", {}, "radius / width", rSl, rTxt),
          h("button", { class: "btn", onclick: () => { st.mask.fill(1); st.tool = "pass"; render(); } }, "Open everything")),
        h("h3", {}, "The math, with your numbers"), math);
      rSl.addEventListener("input", () => { st.r = +rSl.value; applyTool(); });
      let F = null, objVals = null;
      function pass(fx, fy) { const x = (fx + n / 2 + n) % n, y = (fy + n / 2 + n) % n; return st.mask[y * n + x] === 1; }   // mask is centered
      function makeObject(kind) {
        const v = new Float64Array(n * n);
        if (kind === "grid") {
          for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) v[y * n + x] = x < n / 2 ? ((Math.floor(x / 8) % 2) ? 0 : 1) : ((Math.floor(y / 24) % 2) ? 0 : 1);
          for (let y = 100; y < 156; y++) for (let x = 100; x < 156; x++) v[y * n + x] = 1;
        } else if (kind === "grating") {
          for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) v[y * n + x] = (Math.floor(x / 16) % 2) ? 0 : 1;
        } else {
          const c = document.createElement("canvas"); c.width = n; c.height = n; const ctx = c.getContext("2d");
          ctx.fillStyle = "#000"; ctx.fillRect(0, 0, n, n);
          if (kind === "letters") { ctx.fillStyle = "#fff"; ctx.font = "bold 64px sans-serif"; ctx.textAlign = "center"; ctx.fillText("TEST", n / 2, 110); ctx.font = "bold 28px sans-serif"; ctx.fillText("Fourier optics", n / 2, 170); for (let x = 30; x < 226; x += 6) ctx.fillRect(x, 200, 3, 30); }
          else if (OL.tcell) ctx.drawImage(OL.tcell, 0, 0, n, n);
          const d = ctx.getImageData(0, 0, n, n).data; for (let i = 0; i < n * n; i++) v[i] = d[4 * i] / 255;
        }
        return v;
      }
      function loadObject() {
        if (st.obj === "tcell" && !OL.tcell) { const im = new Image(); im.onload = () => { OL.tcell = im; loadObject(); }; im.src = "img/tcell_actin.png"; return; }
        objVals = makeObject(st.obj);
        imgToCanvas(cvObj, objVals, n, gray);
        const re = Float64Array.from(objVals), im = new Float64Array(n * n);
        PH.fft2(re, im, n); F = { re, im };
        render();
      }
      function applyTool() {
        const rpx = st.r / du;
        if (["iris", "stop", "slitH", "slitV"].includes(st.tool)) {
          for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
            const X = x - n / 2, Y = y - n / 2, d = Math.hypot(X, Y);
            st.mask[y * n + x] = st.tool === "iris" ? +(d <= rpx) : st.tool === "stop" ? +(d > rpx) : st.tool === "slitH" ? +(Math.abs(Y) <= rpx) : +(Math.abs(X) <= rpx);
          }
        }
        render();
      }
      function render() {
        if (!F) return;
        // Fourier plane picture: log |F|^2, blocked pixels dimmed red
        const lg = new Float64Array(n * n); let mx = 0;
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
          const sx = (x + n / 2) % n, sy = (y + n / 2) % n, i = sy * n + sx;
          const v = Math.log(1 + F.re[i] * F.re[i] + F.im[i] * F.im[i]); lg[y * n + x] = v; if (v > mx) mx = v;
        }
        const ctx = cvF.getContext("2d"), im = ctx.createImageData(n, n);
        for (let i = 0; i < n * n; i++) { const c = PH.magma(lg[i] / mx), on = st.mask[i]; im.data[4 * i] = on ? c[0] : 90 + c[0] * 0.2; im.data[4 * i + 1] = on ? c[1] : 20; im.data[4 * i + 2] = on ? c[2] : 20; im.data[4 * i + 3] = 255; }
        ctx.putImageData(im, 0, 0);
        // image: inverse transform of F times the mask (mask is centered, F is not)
        const re = new Float64Array(n * n), imv = new Float64Array(n * n);
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const sx = (x + n / 2) % n, sy = (y + n / 2) % n, i = y * n + x; if (st.mask[sy * n + sx]) { re[i] = F.re[i]; imv[i] = F.im[i]; } }
        PH.fft2(re, imv, n, true);
        const out = new Float64Array(n * n); let m2 = 0; for (let i = 0; i < n * n; i++) { out[i] = re[i] * re[i] + imv[i] * imv[i]; if (out[i] > m2) m2 = out[i]; }
        imgToCanvas(cvImg, out.map(v => v / (m2 || 1)), n, gray);
        rTxt.textContent = `${fmt(st.r, 2)} mm`;
        g.update();
        const lmin = lamMm * f / st.r * 1000;
        math.innerHTML = `
          <div class="eq">order m of a grating with period Λ lands at &nbsp; x<sub>m</sub> = m λ f / Λ</div>
          <div class="eq">fine stripes (Λ = 160 µm): x₁ = ${fmt(lamMm * f / 0.16, 2)} mm; coarse stripes (Λ = 480 µm): x₁ = ${fmt(lamMm * f / 0.48, 2)} mm</div>
          <div class="eq">an iris of radius r = ${fmt(st.r, 2)} mm passes periods down to &nbsp; Λ<sub>min</sub> = λ f / r = <b>${fmt(lmin, 0)} µm</b></div>
          <div class="eq">Abbe: an image needs the zero order and at least one first order; NA ≈ r / f = ${fmt(st.r / f, 4)}</div>`;
      }
      // brush painting
      let painting = false;
      const paint = e => {
        if (!["block", "pass"].includes(st.tool)) return;
        const r = cvF.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * n), y = Math.floor((e.clientY - r.top) / r.height * n), b = st.brush;
        for (let j = -b; j <= b; j++) for (let i = -b; i <= b; i++) if (i * i + j * j <= b * b) {
          // paint the point and its mirror image, because a real object has a symmetric Fourier plane
          for (const [px, py] of [[x + i, y + j], [n - (x + i), n - (y + j)]]) if (px >= 0 && py >= 0 && px < n && py < n) st.mask[py * n + px] = st.tool === "pass" ? 1 : 0;
        }
        render();
      };
      cvF.addEventListener("mousedown", e => { painting = true; paint(e); });
      cvF.addEventListener("mousemove", e => { if (painting) paint(e); });
      window.addEventListener("mouseup", () => { painting = false; });
      // schematic of the 4f setup
      (() => {
        const ctx = schematic.getContext("2d"), W = 1000, ay = 60; ctx.fillStyle = "#fbfcfd"; ctx.fillRect(0, 0, W, 120);
        const xs = [80, 300, 520, 740, 960], names = ["object", "lens 1", "Fourier plane", "lens 2", "camera"];
        ctx.strokeStyle = "#d5dbe3"; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(40, ay); ctx.lineTo(980, ay); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = "#2fb344"; ctx.lineWidth = 1.2;
        for (const yo of [-26, 0, 26]) { ctx.beginPath(); ctx.moveTo(xs[0], ay + yo); ctx.lineTo(xs[1], ay + yo); ctx.lineTo(xs[2], ay); ctx.lineTo(xs[3], ay - yo); ctx.lineTo(xs[4], ay - yo); ctx.stroke(); }
        ctx.lineWidth = 1.6; ctx.strokeStyle = "#2b4a6f"; ctx.fillStyle = "rgba(160,200,235,0.55)";
        for (const x of [xs[1], xs[3]]) { ctx.beginPath(); ctx.moveTo(x, ay - 44); ctx.quadraticCurveTo(x + 12, ay, x, ay + 44); ctx.quadraticCurveTo(x - 12, ay, x, ay - 44); ctx.fill(); ctx.stroke(); }
        ctx.fillStyle = "#39424e"; ctx.fillRect(xs[2] - 2, ay - 44, 4, 30); ctx.fillRect(xs[2] - 2, ay + 14, 4, 30);
        ctx.fillStyle = "#2b4a6f"; ctx.font = "12px -apple-system, sans-serif"; ctx.textAlign = "center";
        names.forEach((t, i) => ctx.fillText(t, xs[i], 112));
        ctx.fillStyle = "#5d6675"; for (let i = 0; i < 4; i++) ctx.fillText("f = 150 mm", (xs[i] + xs[i + 1]) / 2, 16);
      })();
      loadObject(); applyTool();
      OL.test = { st, pass, goals: g, du, applyTool, render };
    } });

  // ================================================================ build 3: infinity microscope
  page({ id: "b3", title: "Build 3: The infinity microscope", sub: "objective, tube lens, camera, Nyquist",
    blurb: "Choose an objective, a tube lens, a camera and an extra magnifier: the lab works out the magnification, the pixel size in the sample, the resolution and whether the camera samples finely enough.",
    build: (main, side) => {
      const OBJ = [["n100", "100× / 1.49 oil (Nikon type, for 200 mm)", 100, 1.49, 200, 1.515], ["o60", "60× / 1.42 oil (Olympus type, for 180 mm)", 60, 1.42, 180, 1.515],
        ["z63", "63× / 1.40 oil (Zeiss type, for 164.5 mm)", 63, 1.40, 164.5, 1.515], ["n40", "40× / 1.10 water (for 200 mm)", 40, 1.10, 200, 1.33],
        ["n20", "20× / 0.75 air (for 200 mm)", 20, 0.75, 200, 1.0], ["lab2", "Lab 2 lens, f = 75 mm (with the 150 mm tube lens: 2×)", 2, 0.17, 150, 1.0]];
      const TUBE = [[164.5, "Zeiss 164.5 mm"], [180, "Olympus 180 mm"], [200, "Nikon / Leica 200 mm"], [150, "Lab 2 lens, f = 150 mm"]];
      const CAM = [["scmos", "sCMOS, 6.5 µm pixels, 2048 × 2048", 6.5, 2048], ["emccd", "EMCCD, 16 µm pixels, 512 × 512", 16, 512], ["thor", "Lab 2 Thorlabs camera, 3.45 µm pixels", 3.45, 0]];
      const st = { obj: "n40", tube: 200, cam: "scmos", extra: 1, lam: 520, L: 120 };
      const cv = h("canvas", { width: "1000", height: "300" }), psf = h("canvas", { width: "220", height: "220" }), camv = h("canvas", { width: "220", height: "220" });
      const Lsl = h("input", { type: "range", min: "40", max: "250", value: String(st.L) });
      main.append(h("h1", {}, "Build 3: The infinity microscope"),
        h("p", {}, "The objective turns every point of the sample into a parallel beam, the tube lens focuses these beams onto the camera, and the magnification is f(tube) / f(objective)."),
        cv, h("div", { class: "controls" }, h("label", {}, "distance objective → tube lens", Lsl), h("span", { class: "note" }, "drawn not to scale; the beams between the lenses are parallel")),
        h("div", { class: "views" }, h("div", {}, h("div", { class: "vt" }, "Airy disk in the sample, with the camera's pixel grid"), psf),
          h("div", {}, h("div", { class: "vt" }, "what the camera records"), camv)));
      const g = goals([
        { text: "100× / 1.49 Nikon objective at exactly 100×", ok: () => st.obj === "n100" && Math.abs(calc().M - 100) < 0.5 },
        { text: "40× / 1.10 water objective with the sCMOS sampling at Nyquist for 520 nm", ok: () => st.obj === "n40" && st.cam === "scmos" && st.lam === 520 && calc().nyq },
        { text: "Nyquist at 520 nm with a field of view wider than 100 µm", ok: () => st.lam === 520 && calc().nyq && calc().fov > 100 },
      ]);
      const readout = h("div", { class: "math" });
      Lsl.addEventListener("input", () => { st.L = +Lsl.value; draw(); });
      side.append(h("h3", {}, "Goals"), g, h("h3", {}, "Parts"),
        h("div", { class: "controls col" },
          h("label", {}, "objective", sel(OBJ.map(o => [o[0], o[1]]), st.obj, v => { st.obj = v; draw(); })),
          h("label", {}, "tube lens", sel(TUBE, st.tube, v => { st.tube = +v; draw(); })),
          h("label", {}, "extra magnifier", sel([[1, "none"], [1.5, "1.5×"], [2, "2×"]], 1, v => { st.extra = +v; draw(); })),
          h("label", {}, "camera", sel(CAM.map(c => [c[0], c[1]]), st.cam, v => { st.cam = v; draw(); })),
          h("label", {}, "emission", sel([[460, "460 nm"], [520, "520 nm"], [580, "580 nm"], [670, "670 nm"]], 520, v => { st.lam = +v; draw(); }))),
        h("h3", {}, "The numbers"), readout);
      function calc() {
        const o = OBJ.find(x => x[0] === st.obj), c = CAM.find(x => x[0] === st.cam);
        const fObj = o[4] / o[2], M = st.tube / fObj * st.extra, px = c[2] * 1000 / M, d = 0.61 * st.lam / o[3];
        return { o, c, fObj, M, px, d, nyq: px <= d / 2, fov: c[3] ? c[3] * c[2] / M : 0 };
      }
      function draw() {
        const k = calc(), ctx = cv.getContext("2d"), W = cv.width, H = cv.height, ay = 150;
        ctx.clearRect(0, 0, W, H); ctx.fillStyle = "#fbfcfd"; ctx.fillRect(0, 0, W, H);
        const xs = 70, xo = 190, xt = xo + 120 + st.L * 2, xc = Math.min(W - 40, xt + 260);
        ctx.strokeStyle = "#d5dbe3"; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(30, ay); ctx.lineTo(W - 20, ay); ctx.stroke(); ctx.setLineDash([]);
        const col = st.lam < 500 ? "#00a6d6" : st.lam < 560 ? "#2fb344" : st.lam < 620 ? "#d4a000" : "#e03131";
        const bundles = [[0, col], [-28, col + "aa"]];
        for (const [y0, cc] of bundles) {
          ctx.strokeStyle = cc; ctx.lineWidth = 1.3;
          const tilt = -y0 / 600;      // a fixed angle of the parallel bundle in the infinity space
          for (const dy of [-40, 0, 40]) {
            const yObj = ay + dy, yTube = yObj + tilt * (xt - xo), yCam = ay - y0 * 1.6;
            ctx.beginPath(); ctx.moveTo(xs, ay + y0); ctx.lineTo(xo, yObj);
            if (Math.abs(yTube - ay) > 58) {           // misses the tube lens: this light is lost (vignetting)
              const xHit = xo + (Math.sign(yTube - ay) * 58 + ay - yObj) / (tilt || 1e-9);
              ctx.lineTo(Math.min(xt, xHit), Math.min(xt, xHit) === xt ? yTube : ay + Math.sign(yTube - ay) * 58); ctx.stroke();
              ctx.save(); ctx.strokeStyle = "#b7bec8"; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(Math.min(xt, xHit), ay + Math.sign(yTube - ay) * 58); ctx.lineTo(xt, yTube); ctx.stroke(); ctx.restore();
              continue;
            }
            ctx.lineTo(xt, yTube); ctx.lineTo(xc, yCam); ctx.stroke();
          }
        }
        // sample, objective (box with a lens), tube lens, camera
        ctx.fillStyle = "#e9eef5"; ctx.fillRect(xs - 6, ay - 70, 12, 140); ctx.fillStyle = "#2b4a6f"; ctx.font = "12px -apple-system, sans-serif"; ctx.textAlign = "center";
        ctx.fillText("sample", xs, ay + 92);
        ctx.fillStyle = "#cfd8e3"; ctx.fillRect(xo - 34, ay - 62, 44, 124); ctx.strokeStyle = "#2b4a6f"; ctx.strokeRect(xo - 34, ay - 62, 44, 124);
        ctx.fillStyle = "#2b4a6f"; ctx.fillText("objective", xo - 12, ay + 92); ctx.fillText(`f = ${fmt(k.fObj, 2)} mm`, xo - 12, ay - 74);
        ctx.fillStyle = "rgba(160,200,235,0.55)"; ctx.beginPath(); ctx.moveTo(xt, ay - 60); ctx.quadraticCurveTo(xt + 14, ay, xt, ay + 60); ctx.quadraticCurveTo(xt - 14, ay, xt, ay - 60); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#2b4a6f"; ctx.fillText("tube lens", xt, ay + 92); ctx.fillText(`f = ${st.tube} mm`, xt, ay - 74);
        ctx.fillStyle = "#6b7684"; ctx.fillRect(xc - 4, ay - 70, 8, 140); ctx.fillStyle = "#2b4a6f"; ctx.fillText("camera", xc, ay + 92);
        ctx.fillStyle = "#5d6675"; ctx.fillText("parallel beams (infinity space)", (xo + xt) / 2, ay - 82);
        // the Airy disk with the pixel grid, and the camera's version
        const span = 3 * k.d, n = 220, vals = new Float64Array(n * n);
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = (x - n / 2) / n * 2 * span, Y = (y - n / 2) / n * 2 * span; vals[y * n + x] = PH.airy(Math.hypot(X, Y), st.lam, k.o[3]); }
        imgToCanvas(psf, vals, n, PH.magma);
        const pc = psf.getContext("2d"), pxpx = k.px / (2 * span) * n; pc.strokeStyle = "rgba(255,255,255,0.55)"; pc.lineWidth = 1;
        if (pxpx > 3) for (let p = n / 2 % pxpx; p < n; p += pxpx) { pc.beginPath(); pc.moveTo(p, 0); pc.lineTo(p, n); pc.stroke(); pc.beginPath(); pc.moveTo(0, p); pc.lineTo(n, p); pc.stroke(); }
        const cam = new Float64Array(n * n), m = Math.max(1, Math.round(pxpx));
        for (let y = 0; y < n; y += m) for (let x = 0; x < n; x += m) {
          let s = 0, c = 0; for (let j = y; j < Math.min(n, y + m); j++) for (let i = x; i < Math.min(n, x + m); i++) { s += vals[j * n + i]; c++; }
          for (let j = y; j < Math.min(n, y + m); j++) for (let i = x; i < Math.min(n, x + m); i++) cam[j * n + i] = s / c;
        }
        const cm = Math.max(...cam); imgToCanvas(camv, cam.map(v => v / cm), n, PH.magma);
        readout.innerHTML = `
          <div class="eq">objective focal length &nbsp; f = ${k.o[4]} mm / ${k.o[2]} = <b>${fmt(k.fObj, 3)} mm</b></div>
          <div class="eq">magnification &nbsp; M = ${st.tube} / ${fmt(k.fObj, 3)}${st.extra !== 1 ? " × " + st.extra : ""} = <b>${fmt(k.M, 1)}×</b>${Math.abs(st.tube - k.o[4]) > 0.1 ? ' <span class="warn">(tube lens differs from the one the objective is made for)</span>' : ""}</div>
          <div class="eq">pixel in the sample &nbsp; ${k.c[2]} µm / ${fmt(k.M, 1)} = <b>${fmt(k.px, 0)} nm</b></div>
          <div class="eq">resolution (Rayleigh) &nbsp; d = 0.61 λ / NA = 0.61 × ${st.lam} / ${k.o[3]} = <b>${fmt(k.d, 0)} nm</b></div>
          <div class="eq">Nyquist: pixel ≤ d / 2 = ${fmt(k.d / 2, 0)} nm &nbsp; ${k.nyq ? '<b class="okc">✓ sampled finely enough</b>' : '<b class="noc">✗ pixels too large</b>'}</div>
          <div class="eq">field of view &nbsp; ${k.fov ? `<b>${fmt(k.fov, 0)} µm</b> wide` : "chip size not known for this camera"}</div>
          <div class="note">Moving the tube lens changes neither the sharpness nor the magnification; a long distance only lets light from the edge of the field miss the tube lens (grey dashed rays: vignetting).</div>`;
        g.update();
      }
      draw();
      OL.test = { st, calc, goals: g, draw };
    } });

  // ================================================================ build 4: TIRF
  page({ id: "b4", title: "Build 4: TIRF", sub: "the laser in the back focal plane, the evanescent wave",
    blurb: "Move the laser focus outward in the objective's back focal plane: the beam tilts, reflects totally beyond the critical angle, and only the molecules within about 100 nm of the glass light up.",
    build: (main, side) => {
      const st = { lam: 488, n1: 1.518, n2: 1.33, NA: 1.49, f: 2.0, rho: 1.0 };
      const bfp = h("canvas", { width: "300", height: "300", class: "draw" }), ifc = h("canvas", { width: "640", height: "300" });
      main.append(h("h1", {}, "Build 4: TIRF"),
        h("p", {}, "Axelrod (1981) wrote: \"The technique utilizes the evanescent wave of a totally internally reflecting laser beam to excite only those fluorescent molecules within one light wavelength or less of the substrate surface.\""),
        h("div", { class: "views" }, h("div", {}, h("div", { class: "vt" }, "back focal plane: drag the laser spot"), bfp), h("div", {}, h("div", { class: "vt" }, "cover glass and sample (heights in nm, not to scale sideways)"), ifc)));
      const g = goals([
        { text: "Reach total internal reflection", ok: () => k().tir },
        { text: "At 488 nm, make the evanescent field thinner than 100 nm", ok: () => k().tir && st.lam === 488 && k().d < 100 },
        { text: "TIRF into a cell (n = 1.38) with an NA 1.45 objective", ok: () => k().tir && st.n2 === 1.38 && st.NA === 1.45 },
      ]);
      const math = h("div", { class: "math" });
      side.append(h("h3", {}, "Goals"), g, h("h3", {}, "Parts"),
        h("div", { class: "controls col" },
          h("label", {}, "laser", sel([[405, "405 nm"], [488, "488 nm"], [561, "561 nm"], [640, "640 nm"]], 488, v => { st.lam = +v; })),
          h("label", {}, "sample", sel([[1.33, "water (n = 1.33)"], [1.38, "a cell (n about 1.38)"]], 1.33, v => { st.n2 = +v; })),
          h("label", {}, "objective NA", sel([[1.45, "1.45"], [1.49, "1.49"]], 1.49, v => { st.NA = +v; st.rho = Math.min(st.rho, st.f * st.NA); })),
          h("label", {}, "objective", sel([[2.0, "100× (f = 2 mm, 200 mm tube lens)"], [3.0, "60× (f = 3 mm, 180 mm tube lens)"]], 2.0, v => { const r = st.rho / st.f; st.f = +v; st.rho = r * st.f; }))),
        h("h3", {}, "The math, with your numbers"), math);
      function k() {
        const s = Math.min(1, st.rho / (st.f * st.n1)), th = Math.asin(s) * 180 / Math.PI, thc = Math.asin(st.n2 / st.n1) * 180 / Math.PI;
        const tir = st.n1 * s > st.n2, d = PH.depth(st.lam, th, st.n1, st.n2);
        return { th, thc, tir, d, rhoC: st.f * st.n2, rhoMax: st.f * st.NA };
      }
      const rnd = PH.seeded(3), mols = Array.from({ length: 46 }, () => ({ x: 20 + rnd() * 600, z: rnd() * 900, ph: rnd() * 6.28 }));
      let drag = false, t = 0, raf;
      const R = 125, cx = 150, cy = 150;
      function setRho(e) { const r = bfp.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * 300 - cx; st.rho = Math.max(0, Math.min(st.f * st.NA, x / R * st.f * st.NA)); }
      bfp.addEventListener("mousedown", e => { drag = true; setRho(e); });
      window.addEventListener("mousemove", e => { if (drag) setRho(e); });
      window.addEventListener("mouseup", () => { drag = false; });
      function frame() {
        t += 1; const K = k();
        // back focal plane
        const b = bfp.getContext("2d"); b.clearRect(0, 0, 300, 300); b.fillStyle = "#fbfcfd"; b.fillRect(0, 0, 300, 300);
        const sc = R / (st.f * st.NA);
        b.fillStyle = "#eef3f9"; b.beginPath(); b.arc(cx, cy, R, 0, 2 * Math.PI); b.fill(); b.strokeStyle = "#2b4a6f"; b.stroke();
        b.fillStyle = "rgba(47,127,193,0.18)"; b.beginPath(); b.arc(cx, cy, R, 0, 2 * Math.PI); b.arc(cx, cy, K.rhoC * sc, 0, 2 * Math.PI, true); b.fill();
        b.setLineDash([4, 3]); b.beginPath(); b.arc(cx, cy, K.rhoC * sc, 0, 2 * Math.PI); b.stroke(); b.setLineDash([]);
        const lc = st.lam < 450 ? "#8b2be2" : st.lam < 500 ? "#00a6d6" : st.lam < 600 ? "#a5c400" : "#e03131";
        b.fillStyle = lc; b.beginPath(); b.arc(cx + st.rho * sc, cy, 7, 0, 2 * Math.PI); b.fill();
        b.fillStyle = "#2b4a6f"; b.font = "11px -apple-system, sans-serif"; b.textAlign = "center";
        b.fillText("edge of the pupil: ρ = f·NA", cx, cy - R - 8); b.fillText("TIRF ring (blue)", cx, cy + R + 16);
        b.fillText(`ρ = ${fmt(st.rho, 2)} mm`, cx + st.rho * sc, cy + 22);
        // interface side view
        const c = ifc.getContext("2d"), W = 640, Hh = 300, iy = 190, zs = 150 / 900;      // 900 nm over 150 px
        c.clearRect(0, 0, W, Hh); c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, iy); c.fillStyle = "#dfeaf6"; c.fillRect(0, iy, W, Hh - iy);
        c.fillStyle = "#2b4a6f"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "left";
        c.fillText(`cover glass, n₁ = ${st.n1}`, 10, Hh - 10); c.fillText(st.n2 === 1.33 ? "water, n₂ = 1.33" : "cell, n₂ ≈ 1.38", 10, 18);
        if (K.tir) {           // evanescent glow
          const grd = c.createLinearGradient(0, iy, 0, iy - 900 * zs);
          for (let z = 0; z <= 900; z += 50) grd.addColorStop(z / 900, `rgba(255,190,60,${0.55 * Math.exp(-z / K.d)})`);
          c.fillStyle = grd; c.fillRect(0, iy - 900 * zs, W, 900 * zs);
        } else { c.fillStyle = "rgba(255,190,60,0.16)"; c.fillRect(0, 0, W, iy); }
        // beams
        const th = K.th * Math.PI / 180, x0 = 320, L = 170;
        c.strokeStyle = lc; c.lineWidth = 3; c.beginPath(); c.moveTo(x0 - L * Math.sin(th), iy + L * Math.cos(th)); c.lineTo(x0, iy); c.stroke();
        c.lineWidth = K.tir ? 3 : 1.2; c.beginPath(); c.moveTo(x0, iy); c.lineTo(x0 + L * Math.sin(th), iy + L * Math.cos(th)); c.stroke();
        if (!K.tir) { const t2 = Math.asin(Math.min(1, st.n1 * Math.sin(th) / st.n2)); c.lineWidth = 2.4; c.beginPath(); c.moveTo(x0, iy); c.lineTo(x0 + 230 * Math.sin(t2), iy - 230 * Math.cos(t2)); c.stroke(); }
        // molecules
        let lit = 0, high = 0;
        for (const m of mols) {
          const ex = K.tir ? Math.exp(-m.z / K.d) : 1, blink = 0.55 + 0.45 * Math.sin(t / 9 + m.ph * 3);
          const a = Math.max(0.07, ex * blink), y = iy - m.z * zs;
          c.fillStyle = `rgba(232,135,30,${a})`; c.beginPath(); c.arc(m.x, y, 4.5, 0, 2 * Math.PI); c.fill();
          if (m.z > 200) { high++; if (ex > 0.1) lit++; }
        }
        c.strokeStyle = "#5d6675"; c.lineWidth = 1; c.textAlign = "right"; c.fillStyle = "#5d6675";
        for (const z of [0, 200, 400, 600, 800]) { const y = iy - z * zs; c.beginPath(); c.moveTo(W - 8, y); c.lineTo(W - 2, y); c.stroke(); c.fillText(z + " nm", W - 10, y + 4); }
        c.textAlign = "center"; c.fillStyle = "#2b4a6f";
        c.fillText(K.tir ? `TIRF: total internal reflection, the field decays over d = ${fmt(K.d, 0)} nm` : (K.th > 0.5 ? "inclined beam: it enters the sample" : "straight up (epi-illumination): the whole sample is lit"), W / 2, iy + 22);
        math.innerHTML = `
          <div class="eq">angle in the glass (Abbe sine condition) &nbsp; ρ = f n₁ sin θ &nbsp; → &nbsp; θ = <b>${fmt(K.th, 1)}°</b></div>
          <div class="eq">critical angle &nbsp; θ<sub>c</sub> = arcsin(n₂ / n₁) = <b>${fmt(K.thc, 1)}°</b> (ρ<sub>c</sub> = f n₂ = ${fmt(K.rhoC, 2)} mm)</div>
          <div class="eq">largest angle of this objective &nbsp; NA = n₁ sin θ<sub>max</sub> → ρ<sub>max</sub> = f · NA = ${fmt(K.rhoMax, 2)} mm</div>
          <div class="eq">depth &nbsp; d = λ / (4π √(n₁² sin²θ − n₂²)) = <b>${K.tir ? fmt(K.d, 0) + " nm" : "no evanescent wave"}</b></div>
          <div class="eq">molecules above 200 nm that still light up (over 10%): <b>${lit} of ${high}</b></div>
          <div class="note">Axelrod D. J Cell Biol 1981;89:141-145 (PMID 7014571)</div>`;
        g.update();
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
      OL.cleanup.push(() => cancelAnimationFrame(raf));
      OL.test = { st, k, goals: g };
    } });

  // ================================================================ free bench
  page({ id: "free", title: "Free bench", sub: "build anything with lenses, pinholes and irises",
    blurb: "An empty rail with a laser: add lenses, pinholes, irises and a screen, move them, change their values and read the beam at every part.",
    build: (main, side) => {
      const st = { lamNm: 532, w0: 0.5, next: 1 };
      const comps = [{ id: "laser", type: "laser", label: "laser", z: 0, fixed: true }, { id: "screen", type: "screen", label: "screen", z: 590, fixed: true }];
      const cv = h("canvas", { width: "1000", height: "330", class: "bench" });
      const props = h("div", { class: "posbox" }), table = h("div", { class: "math" });
      main.append(h("h1", {}, "Free bench"), h("p", {}, "Add parts from the right, drag them along the rail, and click a part to change it or take it away."), cv, props, h("h3", {}, "The beam at every part"), table);
      const rail = new Rail(cv, { zMax: 600, comps, lamNm: st.lamNm, w0: st.w0, onChange: () => update() });
      OL.cleanup.push(() => rail.stop());
      const add = (type, extra) => { const c = { id: type + st.next, type, label: (type === "lens" ? "L" : type === "pinhole" ? "P" : "I") + st.next++, z: 100 + (st.next * 37) % 400, ...extra }; comps.splice(comps.length - 1, 0, c); rail.selected = c; rail.compute(); update(); };
      side.append(h("h3", {}, "Laser"),
        h("div", { class: "controls col" },
          h("label", {}, "wavelength", sel([[405, "405 nm"], [488, "488 nm"], [532, "532 nm"], [561, "561 nm"], [640, "640 nm"]], 532, v => { rail.lamNm = +v; rail.compute(); update(); })),
          h("label", {}, "beam radius (1/e²)", sel([[0.3, "0.3 mm"], [0.5, "0.5 mm"], [1, "1.0 mm"], [2, "2.0 mm"]], 0.5, v => { rail.w0 = +v; rail.compute(); update(); }))),
        h("h3", {}, "Add a part"),
        h("div", { class: "controls col" },
          h("button", { class: "btn", onclick: () => add("lens", { f: 100 }) }, "+ lens (f = 100 mm)"),
          h("button", { class: "btn", onclick: () => add("lens", { f: -50 }) }, "+ diverging lens (f = −50 mm)"),
          h("button", { class: "btn", onclick: () => add("pinhole", { d: 0.03 }) }, "+ pinhole (30 µm)"),
          h("button", { class: "btn", onclick: () => add("iris", { d: 1.0 }) }, "+ iris (1 mm)")),
        h("p", { class: "note" }, "Ideas: a Galilean expander (−50 mm and 100 mm lenses), a 4f relay, an iris that cuts the beam, a lens that focuses on the screen."));
      function update() {
        const s = rail.selected; props.innerHTML = "";
        if (s && !s.fixed) {
          const inp = h("input", { type: "number", step: s.type === "lens" ? "5" : s.type === "pinhole" ? "1" : "0.1", value: s.type === "lens" ? s.f : s.type === "pinhole" ? Math.round(s.d * 1000) : s.d, style: "width:90px" });
          inp.addEventListener("change", () => { const v = parseFloat(inp.value); if (!isFinite(v) || v === 0) return; if (s.type === "lens") s.f = v; else if (s.type === "pinhole") s.d = Math.abs(v) / 1000; else s.d = Math.abs(v); rail.compute(); update(); });
          props.append(h("span", {}, `${s.label}: `), h("span", {}, s.type === "lens" ? "focal length (mm) " : s.type === "pinhole" ? "diameter (µm) " : "diameter (mm) "), inp,
            h("span", {}, `  at ${s.z.toFixed(1)} mm  `), h("button", { class: "btn", onclick: () => { comps.splice(comps.indexOf(s), 1); rail.selected = null; rail.compute(); update(); } }, "remove"));
        } else props.append(h("span", { class: "note" }, "Click a part to change it."));
        const rows = comps.filter(c => rail.res.info.has(c)).sort((a, b) => a.z - b.z).map(c => {
          const r = rail.res.info.get(c), wa = PH.waistAfter(r.qOut, rail.lam);
          return `<tr><td>${c.label}</td><td>${c.z.toFixed(1)}</td><td>${fmt(r.wIn * 1000, 0)}</td><td>${fmt(r.T * 100, 1)}%</td><td>${wa.dz > 0 ? fmt(wa.dz, 1) + " mm after it, radius " + fmt(wa.w0 * 1000, 1) + " µm" : "no focus after it"}</td></tr>`;
        });
        const end = rail.res.samples[rail.res.samples.length - 1];
        table.innerHTML = `<table class="tbl"><tr><th>part</th><th>at (mm)</th><th>beam radius there (µm)</th><th>passes</th><th>next focus</th></tr>${rows.join("") || '<tr><td colspan="5">no parts yet</td></tr>'}</table>
          <div class="eq">on the screen: beam radius <b>${fmt(end.w * 1000, 0)} µm</b>, wavefront radius ${isFinite(end.R) && Math.abs(end.R) < 1e6 ? fmt(end.R / 1000, 2) + " m" : "very large (collimated)"}, total light passed <b>${fmt(rail.res.T * 100, 1)}%</b></div>`;
      }
      update();
      OL.test = { rail, comps, add };
    } });
})();
