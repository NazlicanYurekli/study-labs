// Optics Lab: Fundamentals 1 - the Fourier transform, the idea behind it. A picture is a sum of stripes; every point of
// the Fourier plane is one stripe (its distance from the centre = how fine, its direction = which way the stripes run,
// its brightness = how much of it); a lens sorts the stripes because each stripe sends light off at its own angle.
(() => {
  const h = OL.h, { sel, fmt } = OL.ui;
  const N = 128;
  // ---------------------------------------------------------------- pictures to take apart
  function picture(kind) {
    const a = new Float64Array(N * N);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const x = j - N / 2, y = i - N / 2, r = Math.hypot(x, y); let v = 0;
      if (kind === "cell") { v = r < 40 ? 0.3 + 0.7 * Math.exp(-(((40 - r) / 4) ** 2)) : 0; for (const [cx, cy] of [[-12, -8], [10, 14], [6, -18], [-18, 16], [20, -4]]) v += 0.9 * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / 8); }
      else if (kind === "grid") v = (Math.abs(((x % 16) + 16) % 16 - 8) > 6.5 || Math.abs(((y % 16) + 16) % 16 - 8) > 6.5) ? 0 : 1;
      else if (kind === "stripes") v = 0.5 + 0.5 * Math.cos(2 * Math.PI * (x * 6 / N + y * 3 / N)) * 0.6 + 0.2 * Math.cos(2 * Math.PI * (x * 15 / N));
      else if (kind === "letter") { const inF = (x > -24 && x < -12 && y > -32 && y < 32) || (x >= -12 && x < 24 && y > -32 && y < -20) || (x >= -12 && x < 14 && y > -6 && y < 6); v = inF ? 1 : 0; }
      a[i * N + j] = v;
    }
    return a;
  }
  // the Fourier coefficients, sorted by strength (each pair k, −k counted once)
  function decompose(img) {
    const re = Float64Array.from(img), im = new Float64Array(N * N); PH.fft2(re, im, N);
    const list = [], seen = new Set();
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const u = PH.fidx(j, N), v = PH.fidx(i, N), md = q => ((q % N) + N) % N, key = md(u) + "," + md(v), mk = md(-u) + "," + md(-v);   // indices taken modulo N, so the edge pairs match
      if (seen.has(mk)) continue; seen.add(key);
      const p = i * N + j, amp = Math.hypot(re[p], im[p]); if (amp < 1e-9) continue;
      const self = (u === 0 && v === 0) || ((2 * u) % N === 0 && (2 * v) % N === 0);
      list.push({ u, v, amp, ph: Math.atan2(im[p], re[p]), w: self ? 1 : 2 });
    }
    list.sort((a, b) => b.amp * b.w - a.amp * a.w);
    return { list, re, im };
  }
  const addStripe = (rec, s) => { for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) rec[i * N + j] += s.w * s.amp / (N * N) * Math.cos(2 * Math.PI * (s.u * j + s.v * i) / N + s.ph); };
  function show(cv, arr, cmap = "gray", lo, hi) {
    let mn = lo ?? Infinity, mx = hi ?? -Infinity; if (lo === undefined) for (const v of arr) { if (v < mn) mn = v; if (v > mx) mx = v; }
    OL.ui.imgToCanvas(cv, arr.map(v => (v - mn) / Math.max(1e-12, mx - mn)), N, cmap === "magma" ? PH.magma : v => { const g = Math.round(255 * Math.max(0, Math.min(1, v))); return [g * 0.55, g, g * 0.85]; });
  }

  OL.pages.splice(1, 0, { id: "f1", title: "Fundamentals 1: the Fourier transform", sub: "a picture is a sum of stripes; a lens sorts them",
    blurb: "The idea behind the Fourier transform, step by step: build a picture from stripes, see what one point of the Fourier plane means, and watch why a lens puts the stripes into its focal plane.",
    build: (main) => {
      let kind = "cell", D = decompose(picture(kind)), rec = new Float64Array(N * N), nAdded = 0, playing = null, pick = { u: 6, v: 3 }, mask = 0, maskMode = "none";
      const imgCv = h("canvas", { width: "256", height: "256" }), fpCv = h("canvas", { width: "256", height: "256" }), recCv = h("canvas", { width: "256", height: "256" }), oneCv = h("canvas", { width: "256", height: "256" });
      const pickCv = h("canvas", { width: "256", height: "256" }), pickFp = h("canvas", { width: "256", height: "256", class: "draw" });
      const lensCv = h("canvas", { width: "900", height: "330" }), snipFp = h("canvas", { width: "256", height: "256", class: "draw" }), snipImg = h("canvas", { width: "256", height: "256" });
      const count = h("span", { class: "mono" }), slider = h("input", { type: "range", min: "1", max: "400", value: "1", style: "width:260px" });
      // ------------------------------------------------------------ A: building a picture from stripes
      function fpView(cv, marks) {
        const vals = new Float64Array(N * N); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const si = (i + N / 2) % N, sj = (j + N / 2) % N, p = si * N + sj; vals[i * N + j] = Math.log10(1 + Math.hypot(D.re[p], D.im[p])); }
        show(cv, vals, "magma");
        const c = cv.getContext("2d"), sc = cv.width / N;
        c.strokeStyle = "rgba(255,255,255,0.25)"; c.beginPath(); c.moveTo(cv.width / 2, 0); c.lineTo(cv.width / 2, cv.height); c.moveTo(0, cv.height / 2); c.lineTo(cv.width, cv.height / 2); c.stroke();
        for (const m of marks || []) { c.strokeStyle = m.col; c.lineWidth = 2; for (const sgn of [1, -1]) { c.beginPath(); c.arc((N / 2 + sgn * m.u + 0.5) * sc, (N / 2 + sgn * m.v + 0.5) * sc, 6, 0, 2 * Math.PI); c.stroke(); } }
        return c;
      }
      function drawA() {
        show(imgCv, picture(kind));
        const last = D.list[nAdded - 1];
        const c = fpView(fpCv, last ? [{ u: last.u, v: last.v, col: "#fde68a" }] : []);
        show(recCv, rec);
        const one = new Float64Array(N * N); if (last) addStripe(one, last); show(oneCv, one);
        count.textContent = ` ${nAdded} of ${D.list.length} stripes`;
        // the formula on the picture: each symbol points to where it is
        if (last) {
          const sc = 256 / N, px = (N / 2 + last.u + 0.5) * sc, py = (N / 2 + last.v + 0.5) * sc, per = 1 / Math.hypot(last.u / N, last.v / N);
          OL.ov.draw(fpCv.getContext("2d"), 4, 252, [{ tpl: "{pt} = one stripe: {k}", syms: { pt: { t: "this point", c: "#fde68a", to: [px, py] }, k: { t: "(u, v) = (" + last.u + ", " + last.v + ")", c: "#fde68a" } } },
            { tpl: "period " + (isFinite(per) ? fmt(per, 1) + " px" : "∞ (the even background)"), syms: {} }], { anchor: "bl", size: 12 });
          OL.ov.draw(oneCv.getContext("2d"), 4, 252, [{ tpl: "{A} · cos(2π(u·x + v·y)/N + {ph})", syms: { A: { t: "A", c: "#5eead4" }, ph: { t: "φ", c: "#f9a8d4" } } }, { tpl: "A = " + fmt(last.w * last.amp / (N * N), 3) + ",  φ = " + fmt(last.ph, 2), syms: {} }], { anchor: "bl", size: 12 });
        }
      }
      function addUpTo(n) { n = Math.max(0, Math.min(D.list.length, n)); if (n < nAdded) { rec = new Float64Array(N * N); nAdded = 0; } while (nAdded < n) addStripe(rec, D.list[nAdded++]); slider.value = String(Math.max(1, nAdded)); drawA(); }
      function play() {
        if (playing) { clearInterval(playing); playing = null; playBtn.textContent = "▶ build it stripe by stripe"; return; }
        if (nAdded >= Math.min(400, D.list.length)) addUpTo(0);
        playBtn.textContent = "❚❚ pause";
        playing = setInterval(() => { const step = nAdded < 20 ? 1 : nAdded < 80 ? 3 : 10; if (nAdded >= Math.min(400, D.list.length)) { play(); return; } addUpTo(nAdded + step); }, nAdded < 20 ? 600 : 120);
      }
      const playBtn = h("button", { class: "btn demo", onclick: () => play() }, "▶ build it stripe by stripe");
      slider.addEventListener("input", () => addUpTo(+slider.value));
      OL.cleanup.push(() => { if (playing) clearInterval(playing); });
      // ------------------------------------------------------------ B: one point = one stripe
      function drawB() {
        const one = new Float64Array(N * N); addStripe(one, { u: pick.u, v: pick.v, amp: N * N / 2, ph: 0, w: 1 }); show(pickCv, one);
        const c = pickFp.getContext("2d"), W = 256, sc = W / N; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, W);
        c.strokeStyle = "rgba(255,255,255,0.25)"; c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, W); c.moveTo(0, W / 2); c.lineTo(W, W / 2); c.stroke();
        for (let r = 8; r < 64; r += 8) { c.strokeStyle = "rgba(94,234,212,0.12)"; c.beginPath(); c.arc(W / 2, W / 2, r * sc, 0, 2 * Math.PI); c.stroke(); }
        const px = (N / 2 + pick.u + 0.5) * sc, py = (N / 2 + pick.v + 0.5) * sc, qx = (N / 2 - pick.u + 0.5) * sc, qy = (N / 2 - pick.v + 0.5) * sc;
        c.strokeStyle = "#fde68a"; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(W / 2, W / 2); c.lineTo(px, py); c.stroke(); c.setLineDash([]);
        c.fillStyle = "#fde68a"; for (const [x, y] of [[px, py], [qx, qy]]) { c.beginPath(); c.arc(x, y, 6, 0, 2 * Math.PI); c.fill(); }
        c.fillStyle = "#94a3b8"; c.font = "11px -apple-system, sans-serif"; c.fillText("click anywhere: the centre = no stripes (the even part)", 6, 14);
        const k = Math.hypot(pick.u, pick.v), per = k ? N / k : Infinity;
        OL.ov.draw(c, 4, 252, [{ tpl: "{r} = how fine: period = N / r = " + (k ? fmt(per, 1) + " px" : "∞"), syms: { r: { t: "r", c: "#fde68a", to: [(W / 2 + px) / 2, (W / 2 + py) / 2] } } }, { tpl: "the direction of the line = the direction the waves travel", syms: {} }], { anchor: "bl", size: 11 });
        const pc = pickCv.getContext("2d"); pc.fillStyle = "#0b1020cc"; pc.fillRect(0, 0, 256, 18); pc.fillStyle = "#fde68a"; pc.font = "11px -apple-system, sans-serif"; pc.fillText(k ? `the stripe of this point: one period every ${fmt(per, 1)} px` : "the centre: an even brightness, no stripes", 6, 13);
      }
      pickFp.addEventListener("mousedown", e => { const r = pickFp.getBoundingClientRect(), sc = 256 / N; pick = { u: Math.round(((e.clientX - r.left) * 256 / r.width) / sc - N / 2 - 0.5), v: Math.round(((e.clientY - r.top) * 256 / r.height) / sc - N / 2 - 0.5) }; drawB(); });
      // ------------------------------------------------------------ C: why a lens sorts the stripes (animated side view)
      const L = { P: 4, lam: 0.53, f: 150 };      // grating period (µm), wavelength (µm), focal length (mm)
      let ph = 0, raf = 0;
      function drawC() {
        const c = lensCv.getContext("2d"), W = 900, H = 330, ay = H / 2, xg = 120, xl = 420, xf = 760; c.clearRect(0, 0, W, H); c.fillStyle = "#050a14"; c.fillRect(0, 0, W, H);
        const s1 = L.lam / L.P, th = Math.asin(Math.min(0.95, s1)), xspot = L.f * Math.tan(th);   // mm in the focal plane
        const vis = Math.min(1, 0.9 / Math.max(0.2, xspot)) * 70;   // px per mm for the focal-plane spread, so the spots fit
        // the incoming plane wave: moving crests
        c.strokeStyle = "rgba(94,234,212,0.6)"; c.lineWidth = 1.5; for (let x = 20 + (ph % 20); x < xg; x += 20) { c.beginPath(); c.moveTo(x, ay - 90); c.lineTo(x, ay + 90); c.stroke(); }
        // the grating
        c.fillStyle = "#cbd5e1"; for (let y = ay - 100; y < ay + 100; y += 10) c.fillRect(xg - 3, y, 6, 5);
        // three diffracted beams (orders −1, 0, +1): parallel bundles at the angles, drawn with moving crests, bent by the lens to one point each
        const cols = { "-1": "#f472b6", "0": "#5eead4", "1": "#fde68a" }, thVis = Math.atan(xspot * vis / (xf - xl));
        for (const m of [-1, 0, 1]) {
          const a = m * thVis, col = cols[m];
          for (let k = -2; k <= 2; k++) {                               // five rays of each bundle
            const y0 = ay + k * 22, yl = y0 + Math.tan(a) * (xl - xg), yf = ay + m * xspot * vis;
            c.strokeStyle = col; c.globalAlpha = 0.55; c.lineWidth = 1.2; c.beginPath(); c.moveTo(xg, y0); c.lineTo(xl, yl); c.lineTo(xf, yf); c.stroke(); c.globalAlpha = 1;
          }
          // crests across the bundle, at right angles to the light, moving with it
          for (let d = (ph % 24); d < (xl - xg) / Math.cos(a); d += 24) { const x = xg + d * Math.cos(a), y = ay + d * Math.sin(a); c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 50 * Math.sin(a), y - 50 * Math.cos(a)); c.lineTo(x - 50 * Math.sin(a), y + 50 * Math.cos(a)); c.stroke(); }
          c.fillStyle = col; c.beginPath(); c.arc(xf, ay + m * xspot * vis, 6, 0, 2 * Math.PI); c.fill();
          c.font = "12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(m === 0 ? "order 0: straight on" : `order ${m > 0 ? "+" : "−"}1`, xf + 12, ay + m * xspot * vis + 4);
        }
        // the lens and the focal plane
        c.strokeStyle = "#93c5fd"; c.lineWidth = 3; c.beginPath(); c.ellipse(xl, ay, 8, 130, 0, 0, 2 * Math.PI); c.stroke();
        c.strokeStyle = "#e2e8f0"; c.setLineDash([5, 4]); c.lineWidth = 1; c.beginPath(); c.moveTo(xf, 20); c.lineTo(xf, H - 20); c.stroke(); c.setLineDash([]);
        c.fillStyle = "#94a3b8"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("grating (stripes)", xg, H - 10); c.fillText("lens", xl, H - 10); c.fillText("focal plane = Fourier plane", xf, H - 10); c.fillText("plane wave", 50, H - 26);
        // the formulas on the picture
        OL.ov.draw(c, 470, 14, [{ tpl: "{s} = {lam} / {P} = " + fmt(s1, 3) + "   (θ = " + fmt(th * 180 / Math.PI, 2) + "°)", syms: { s: { t: "sin θ", c: "#fde68a", to: [xg + 120, ay + Math.tan(thVis) * 120] }, lam: { t: "λ", c: "#5eead4", to: [70, ay - 70] }, P: { t: "P", c: "#cbd5e1", to: [xg, ay - 60] } } },
          { tpl: "{x} = {f} · tan θ = " + fmt(xspot, 2) + " mm", syms: { x: { t: "x", c: "#fde68a", to: [xf, ay + xspot * vis] }, f: { t: "f", c: "#93c5fd", to: [xl, ay - 120] } } }], { size: 14 });
      }
      function loop() { ph += 0.7; drawC(); raf = requestAnimationFrame(loop); }
      raf = requestAnimationFrame(loop); OL.cleanup.push(() => cancelAnimationFrame(raf));
      // ------------------------------------------------------------ D: snipping = taking stripes away
      function drawD() {
        const re = Float64Array.from(D.re), im = Float64Array.from(D.im);
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const r = Math.hypot(PH.fidx(j, N), PH.fidx(i, N)), p = i * N + j; const keep = maskMode === "low" ? r <= mask : maskMode === "high" ? r >= mask : true; if (!keep) { re[p] = 0; im[p] = 0; } }
        const r2 = Float64Array.from(re), i2 = Float64Array.from(im); PH.fft2(r2, i2, N, true); show(snipImg, r2);
        const c = fpView(snipFp, []), sc = 256 / N;
        if (maskMode !== "none") { c.strokeStyle = "#fbbf24"; c.lineWidth = 2; c.beginPath(); c.arc(128, 128, mask * sc, 0, 2 * Math.PI); c.stroke(); c.fillStyle = "rgba(0,0,0,0.55)"; c.beginPath(); if (maskMode === "low") { c.rect(0, 0, 256, 256); c.arc(128, 128, mask * sc, 0, 2 * Math.PI, true); } else c.arc(128, 128, mask * sc, 0, 2 * Math.PI); c.fill("evenodd"); }
        c.fillStyle = "#e2e8f0"; c.font = "11px -apple-system, sans-serif"; c.fillText(maskMode === "low" ? "only the stripes inside pass (fine ones blocked)" : maskMode === "high" ? "the stripes inside are blocked (coarse ones gone)" : "choose an iris or a stop below", 6, 14);
      }
      const maskSlider = h("input", { type: "range", min: "1", max: "60", value: "10", style: "width:200px" });
      maskSlider.addEventListener("input", () => { mask = +maskSlider.value; drawD(); });
      // ------------------------------------------------------------ page
      const P1 = (t) => h("p", { html: t });
      main.append(h("h1", {}, "Fundamentals 1: the Fourier transform"),
        P1("The Fourier transform says one thing: every picture can be built by adding stripes, and it tells you which stripes, how strong each one is and where its crests lie."),
        P1("The “Fourier plane” is that recipe drawn as a picture: every point in it stands for one stripe pattern, and its brightness says how much of that stripe the picture contains."),
        P1("A lens makes this recipe with light, because a stripe pattern sends light off at its own angle, and the lens collects every angle into its own point of its focal plane."),
        h("h2", {}, "1 · A picture is a sum of stripes"),
        P1("Left: the picture. Second: its Fourier plane (log scale, the centre is the even background). Third: the picture rebuilt from the strongest stripes so far. Right: the stripe that was just added."),
        h("div", { class: "controls" }, h("label", {}, "picture", sel([["cell", "a cell with a ring and spots"], ["grid", "a grid (like the test target)"], ["letter", "the letter F"], ["stripes", "two stripe patterns"]], kind, v => { kind = v; D = decompose(picture(kind)); addUpTo(0); addUpTo(1); drawD(); })), playBtn, h("label", {}, "stripes added", slider), count),
        h("div", { class: "row-flex" }, ...[[imgCv, "the picture"], [fpCv, "its Fourier plane (the recipe)"], [recCv, "rebuilt from the stripes so far"], [oneCv, "the stripe just added"]].map(([c, t]) => h("div", {}, h("div", { class: "vt" }, t), c))),
        P1("Watch the order: the first stripes are coarse and strong (near the centre of the Fourier plane) and give the rough shape; the fine stripes far from the centre come last and give the sharp edges and small spots."),
        h("h2", {}, "2 · One point of the Fourier plane = one stripe"),
        P1("Click anywhere in the plane on the left: the distance from the centre says how fine the stripes are (far = fine), and the direction from the centre says which way the waves run (the crests are at right angles to it). Every stripe has two points, mirrored through the centre, because a cosine is the sum of two waves running opposite ways."),
        h("div", { class: "row-flex" }, h("div", {}, h("div", { class: "vt" }, "the Fourier plane: click a point"), pickFp), h("div", {}, h("div", { class: "vt" }, "the stripe it stands for"), pickCv)),
        h("h2", {}, "3 · Why a lens puts the stripes into its focal plane"),
        P1("Light passing a stripe pattern (a grating) of period P leaves in a few directions only: straight on, and tilted by sin θ = λ/P to each side. Finer stripes (smaller P) bend the light more."),
        P1("A lens sends every set of parallel rays to one point of its focal plane, x = f·tan θ: straight-on light to the centre, tilted light off to the side. So each stripe of the object lands on its own spot, and the focal plane shows the object's stripe recipe: its Fourier transform."),
        h("div", { class: "controls" }, h("label", {}, "grating period P", sel([[10, "10 µm"], [4, "4 µm"], [2, "2 µm"], [1, "1 µm"]], 4, v => { L.P = +v; })), h("label", {}, "wavelength λ", sel([[0.45, "450 nm"], [0.53, "530 nm"], [0.65, "650 nm"]], 0.53, v => { L.lam = +v; }))),
        lensCv,
        P1("Try it: make the grating finer and the side spots move out; make the light redder and they move out too. That is x = λf/P, the formula you meet again on table 5, where the grid's spots sit exactly there."),
        h("h2", {}, "4 · Snipping = taking stripes away"),
        P1("Block part of the Fourier plane and you remove those stripes from the picture: an iris keeps the coarse stripes and removes the fine ones (the picture gets blurry), a central stop removes the coarse ones and leaves only edges. A microscope's limited aperture is exactly such an iris: that is why it can't show details finer than about λ/(2NA)."),
        h("div", { class: "controls" }, h("label", {}, "in the Fourier plane", sel([["none", "nothing"], ["low", "an iris (keeps the centre)"], ["high", "a stop (blocks the centre)"]], "none", v => { maskMode = v; drawD(); })), h("label", {}, "radius", maskSlider)),
        h("div", { class: "row-flex" }, h("div", {}, h("div", { class: "vt" }, "the Fourier plane with the iris or stop"), snipFp), h("div", {}, h("div", { class: "vt" }, "the picture that is left"), snipImg)),
        h("p", { class: "note" }, "Next fundamentals: waves and interference, diffraction and the Airy spot, how a lens makes an image, resolution and NA, polarization, fluorescence."));
      mask = 10; addUpTo(1); drawB(); drawD();
      OL.test = { get nAdded() { return nAdded; }, addUpTo, get D() { return D; }, L, get rec() { return rec; }, picture: () => picture(kind) };
    } });
})();
