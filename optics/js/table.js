// Optics Lab: "on the table" - a top view of a breadboard with real parts, alignment knobs and step-by-step tasks.
// Build T1: the Lab 2 beam expander with spatial filter, from the laser to the camera.
(() => {
  const h = OL.h, { sel, goals, fmt } = OL.ui;
  const add = def => { const i = OL.pages.findIndex(p => p.id === "free"); OL.pages.splice(i < 0 ? OL.pages.length : i, 0, def); };
  const D2R = Math.PI / 180;

  // ---------------------------------------------------------------- ray + Gaussian beam through the table parts
  // parts: laser {x,y,ang}; mirror {x,y,psi (normal, deg), tilt}; lens {x, row, dy, f}; pinhole {x, row, dy, d}; iris {x, row};
  // shear {x}; camera {x}. Lenses, pinholes and irises stand across the row y = row (beam travelling in +x after M2).
  function trace(T) {
    const lam = T.lamNm * 1e-6, seg = [], hits = {};
    let p = [T.laser.x, T.laser.y], ang = T.laser.ang * D2R, d = [Math.cos(ang), Math.sin(ang)];
    let q = PH.C(0, Math.PI * T.w0 * T.w0 / lam), lost = null, path = 0, Tpass = 1;
    const inv = a => { const n = a.re * a.re + a.im * a.im; return PH.C(a.re / n, -a.im / n); };
    const wOf = qq => Math.sqrt(-lam / (Math.PI * inv(qq).im)), rOf = qq => { const r = inv(qq).re; return Math.abs(r) < 1e-15 ? Infinity : 1 / r; };
    const go = s => { q = PH.C(q.re + s, q.im); path += s; };
    for (const m of [T.M1, T.M2]) {                     // the two steering mirrors
      const psi = (m.psi + m.tilt) * D2R, n = [Math.cos(psi), Math.sin(psi)], t = [-n[1], n[0]];
      const det = d[0] * (-t[1]) - d[1] * (-t[0]);
      const rx = m.x - p[0], ry = m.y - p[1];
      const s = (rx * (-t[1]) - ry * (-t[0])) / det, u = (d[0] * ry - d[1] * rx) / det;
      if (!(s > 0) || Math.abs(u) > 12.7) { lost = `the beam misses ${m.name}`; seg.push([p, [p[0] + d[0] * 300, p[1] + d[1] * 300]]); return { seg, hits, lost }; }
      const hp = [p[0] + s * d[0], p[1] + s * d[1]]; seg.push([p, hp]); go(s);
      hits[m.name] = { u, path };
      const dn = d[0] * n[0] + d[1] * n[1]; d = [d[0] - 2 * dn * n[0], d[1] - 2 * dn * n[1]]; p = hp;
    }
    // after M2: walk along the row in +x through the parts sorted by x
    const parts = [...T.parts].filter(c => !c.off).sort((a, b) => a.x - b.x);
    if (d[0] <= 0.2) { lost = "the beam leaves M2 away from the row"; seg.push([p, [p[0] + d[0] * 300, p[1] + d[1] * 300]]); return { seg, hits, lost }; }
    for (const c of parts) {
      if (c.x <= p[0]) continue;
      const s = (c.x - p[0]) / d[0], hp = [c.x, p[1] + s * d[1]];
      seg.push([p, hp]); go(s); p = hp;
      const off = p[1] - (c.row + (c.dy || 0)), w = wOf(q), R = rOf(q);
      const rec = { off, w, R, path, q };
      if (c.type === "lens") {
        if (Math.abs(off) > 12.7) { lost = `the beam misses ${c.name}`; hits[c.name] = rec; break; }
        const u = Math.atan2(d[1], d[0]) - off / c.f; d = [Math.cos(u), Math.sin(u)];
        const iq = inv(q); q = inv(PH.C(iq.re - 1 / c.f, iq.im)); rec.qOut = q;
      } else if (c.type === "pinhole") {
        rec.T = pinholePass(c.d / 2, w, off); Tpass *= rec.T;
        const lostShare = 1 - rec.T;
        if (lostShare > 0.001) { const a = c.d / 2, wEff = w * (1 - lostShare) + 0.52 * a * lostShare, iq = inv(q); q = inv(PH.C(iq.re, -lam / (Math.PI * wEff * wEff))); }
      }
      hits[c.name] = rec;
    }
    const end = T.parts.find(c => c.type === "camera");
    if (!lost && end && p[0] < end.x) { const s = (end.x - p[0]) / d[0]; seg.push([p, [end.x, p[1] + s * d[1]]]); }
    return { seg, hits, lost, T: Tpass, dirOut: d };
  }
  // share of a Gaussian beam (1/e² radius w) that passes a round hole of radius a, centred off by "off" (numerical)
  function pinholePass(a, w, off) {
    const nr = 200, nt = 64; let s = 0;      // equal-area rings (midpoint in r²) and equal angles
    for (let i = 0; i < nr; i++) for (let j = 0; j < nt; j++) {
      const r = a * Math.sqrt((i + 0.5) / nr), th = 2 * Math.PI * (j + 0.5) / nt, x = r * Math.cos(th) - off, y = r * Math.sin(th);
      s += Math.exp(-2 * (x * x + y * y) / (w * w));
    }
    return Math.min(1, s * (Math.PI * a * a / (nr * nt)) * 2 / (Math.PI * w * w));
  }

  // ---------------------------------------------------------------- the table view
  function drawTable(cv, T, res, selName, lit = new Set(), colors = {}) {
    const ctx = cv.getContext("2d"), W = cv.width, H = cv.height, sx = W / T.width, X = x => x * sx, Y = y => H - y * sx;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = "#2f3640"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#4a5361";
    for (let x = 12.5; x < T.width; x += 25) for (let y = 12.5; y < T.height; y += 25) { ctx.beginPath(); ctx.arc(X(x), Y(y), 1.6, 0, 2 * Math.PI); ctx.fill(); }
    // the hole row the beam should follow
    ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(X(T.M2.x), Y(T.row)); ctx.lineTo(X(T.width), Y(T.row)); ctx.stroke(); ctx.setLineDash([]);
    // beam
    const col = T.lamNm < 500 ? "#38bdf8" : T.lamNm < 560 ? "#4ade80" : T.lamNm < 600 ? "#facc15" : "#f87171";
    ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.shadowColor = col; ctx.shadowBlur = 8;
    for (const [a, b] of res.seg) { ctx.beginPath(); ctx.moveTo(X(a[0]), Y(a[1])); ctx.lineTo(X(b[0]), Y(b[1])); ctx.stroke(); }
    ctx.shadowBlur = 0;
    const label = (name, x, y, dy = -16) => {
      ctx.fillStyle = name === selName ? "#fbbf24" : "#e5e7eb"; ctx.font = (name === selName ? "bold " : "") + "15px -apple-system, sans-serif"; ctx.textAlign = "center"; ctx.fillText(name, X(x), Y(y) + dy);
      if (colors[name]) { const w = ctx.measureText(name).width; ctx.fillStyle = colors[name]; ctx.beginPath(); ctx.arc(X(x) - w / 2 - 9, Y(y) + dy - 5, 5, 0, 2 * Math.PI); ctx.fill(); }
    };
    // laser
    ctx.fillStyle = "#111827"; ctx.strokeStyle = "#9ca3af"; ctx.lineWidth = 1; ctx.fillRect(X(T.laser.x - 70), Y(T.laser.y + 14), 70 * sx, 28 * sx); ctx.strokeRect(X(T.laser.x - 70), Y(T.laser.y + 14), 70 * sx, 28 * sx);
    label("laser", T.laser.x - 35, T.laser.y, 4);
    // mirrors (in kinematic mounts)
    for (const m of [T.M1, T.M2]) {
      const psi = (m.psi + m.tilt) * D2R, t = [-Math.sin(psi), Math.cos(psi)], n = [Math.cos(psi), Math.sin(psi)];
      ctx.strokeStyle = m.name === selName ? "#fbbf24" : "#cbd5e1"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(X(m.x - t[0] * 12.7), Y(m.y - t[1] * 12.7)); ctx.lineTo(X(m.x + t[0] * 12.7), Y(m.y + t[1] * 12.7)); ctx.stroke();
      ctx.fillStyle = "#64748b"; ctx.beginPath(); ctx.arc(X(m.x - n[0] * 9), Y(m.y - n[1] * 9), 5, 0, 2 * Math.PI); ctx.fill();   // the mount behind
      label(m.name, m.x - 34, m.y, 4);
    }
    // parts across the row
    for (const c of T.parts) {
      if (c.off) continue;
      const x = X(c.x), yc = Y(c.row + (c.dy || 0)), sel = c.name === selName;
      ctx.strokeStyle = sel ? "#fbbf24" : "#cbd5e1"; ctx.fillStyle = sel ? "#fbbf24" : "#cbd5e1"; ctx.lineWidth = 2;
      if (c.type === "lens") { ctx.fillStyle = "rgba(147,197,253,0.6)"; ctx.beginPath(); ctx.ellipse(x, yc, 4, 12.7 * sx, 0, 0, 2 * Math.PI); ctx.fill(); ctx.stroke(); }
      else if (c.type === "iris") { ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, yc - 14 * sx); ctx.lineTo(x, yc - 1.5); ctx.moveTo(x, yc + 1.5); ctx.lineTo(x, yc + 14 * sx); ctx.stroke(); }
      else if (c.type === "pinhole") { ctx.fillRect(x - 3, yc - 18 * sx, 6, 16 * sx); ctx.fillRect(x - 3, yc + 2 * sx, 6, 16 * sx); ctx.strokeRect(x - 10, yc - 22 * sx, 20, 44 * sx); }
      else if (c.type === "shear") { ctx.fillStyle = "rgba(167,139,250,0.55)"; ctx.fillRect(x - 6, yc - 14 * sx, 12, 28 * sx); }
      else if (c.type === "camera") { ctx.fillStyle = "#111827"; ctx.fillRect(x, yc - 18 * sx, 30 * sx, 36 * sx); ctx.strokeRect(x, yc - 18 * sx, 30 * sx, 36 * sx); }
      label(c.name, c.x + (c.type === "camera" ? 15 : 0), c.row, c.labelBelow ? 30 : -22);
    }
    // the parts a formula symbol comes from: a glowing ring in the part's colour (dashed if the part is not placed yet)
    const pos = name => {
      if (name === "laser") return [T.laser.x - 35, T.laser.y, false, 46];
      const m = [T.M1, T.M2].find(q => q.name === name); if (m) return [m.x, m.y, false, 24];
      const c = T.parts.find(q => q.name === name); if (c) return [c.x + (c.type === "camera" ? 15 : 0), c.row + (c.dy || 0), !!c.off, 26];
      return null;
    };
    for (const name of lit) {
      const p = pos(name); if (!p) continue;
      const col = colors[name] || "#fbbf24";
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.shadowColor = col; ctx.shadowBlur = 14; if (p[2]) ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), p[3], 0, 2 * Math.PI); ctx.stroke();
      if (p[2]) { ctx.shadowBlur = 0; ctx.fillStyle = col; ctx.font = "bold 14px -apple-system, sans-serif"; ctx.textAlign = "center"; ctx.fillText(name + ": not placed yet", X(p[0]), Y(p[1]) + p[3] + 14); }
      ctx.restore();
    }
    if (res.lost) { ctx.fillStyle = "#fca5a5"; ctx.font = "bold 16px -apple-system, sans-serif"; ctx.textAlign = "left"; ctx.fillText("✗ " + res.lost, 14, 24); }
    ctx.fillStyle = "#9ca3af"; ctx.font = "13px -apple-system, sans-serif"; ctx.textAlign = "right"; ctx.fillText(`breadboard ${T.width} × ${T.height} mm, holes every 25 mm (top view)`, W - 10, H - 8);
  }
  // a target view: the beam spot on an iris / pinhole, zoomed
  function drawTarget(cv, off, wMm, spanMm, title, apertureMm, overlay) {
    const c = cv.getContext("2d"), S = cv.width, sc = S / (2 * spanMm), cx = S / 2;
    c.clearRect(0, 0, S, S); c.fillStyle = "#1f2937"; c.fillRect(0, 0, S, S);
    if (apertureMm) { c.fillStyle = "#0b1220"; c.beginPath(); c.arc(cx, cx, apertureMm / 2 * sc, 0, 2 * Math.PI); c.fill(); }
    c.strokeStyle = "#475569"; c.beginPath(); c.moveTo(cx, 0); c.lineTo(cx, S); c.moveTo(0, cx); c.lineTo(S, cx); c.stroke();
    if (isFinite(off)) {
      const g = c.createRadialGradient(cx + off * sc, cx, 0, cx + off * sc, cx, Math.max(2, wMm * sc));
      g.addColorStop(0, "rgba(74,222,128,0.95)"); g.addColorStop(1, "rgba(74,222,128,0)"); c.fillStyle = g;
      c.beginPath(); c.arc(cx + off * sc, cx, Math.max(2, wMm * sc), 0, 2 * Math.PI); c.fill();
    }
    c.fillStyle = "#e5e7eb"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(title, cx, 13);
    c.fillText(isFinite(off) ? `off by ${fmt(off * (spanMm < 0.2 ? 1000 : 1), spanMm < 0.2 ? 1 : 2)} ${spanMm < 0.2 ? "µm" : "mm"}` : "no beam", cx, S - 6);
    if (overlay) overlay(c, sc, cx);
  }

  // ================================================================ build T1
  add({ id: "t1", title: "On the table 1: Lab 2 beam expander", sub: "align it yourself: mirrors, lenses, pinhole, camera",
    blurb: "Your Lab 2 practical as a real table: walk the beam onto the hole row with two mirrors, put in and centre both lenses, find the focus with the pinhole on its stage, check collimation and measure the beam.",
    build: (main, side) => {
      const T = { width: 900, height: 450, lamNm: 532, w0: 1.0, row: 300,
        laser: { x: 90, y: 400, ang: 0.35 },
        M1: { name: "M1", x: 200, y: 400, psi: 45, tilt: -0.6 }, M2: { name: "M2", x: 200, y: 300, psi: 45, tilt: 0.5 },
        parts: [
          { name: "iris 1", type: "iris", x: 290, row: 300 },
          { name: "L1", type: "lens", x: 380, row: 300, dy: 0.35, f: 50, off: true },
          { name: "pinhole", type: "pinhole", x: 425, row: 300, dy: 0.012, d: 0.03, off: true, labelBelow: true },
          { name: "L2", type: "lens", x: 536, row: 300, dy: -0.25, f: 100, off: true },
          { name: "shear plate", type: "shear", x: 640, row: 300, off: true, labelBelow: true },
          { name: "iris 2", type: "iris", x: 780, row: 300 },
          { name: "camera", type: "camera", x: 840, row: 300 }] };
      const P = n => T.parts.find(c => c.name === n);
      const COL = { laser: "#e0457b", M1: "#9b6bdf", M2: "#6f6fe0", "iris 1": "#7a9e1f", "iris 2": "#2e9d5b", L1: "#1f8fd6", L2: "#0f9d8a", pinhole: "#e07a12", "shear plate": "#b64ad6", camera: "#b38f00" };
      const cv = h("canvas", { width: "1000", height: "500", class: "bench" });
      const i1 = h("canvas", { width: "200", height: "200" }), i2 = h("canvas", { width: "200", height: "200" }), ph = h("canvas", { width: "300", height: "300" }), shv = h("canvas", { width: "300", height: "300" }), camv = h("canvas", { width: "220", height: "150", style: "width:330px" });
      const knobs = h("div", { class: "posbox" });
      const stepBox = h("div", { class: "card-step" });
      const steps = [
        { title: "Step 1: walk the beam onto the hole row", guide: { what: "The laser never points exactly along the holes; two mirrors in a z-shape (M1, M2) steer the beam onto the row that the two irises mark.", why: "Together the two mirrors set both the position and the angle of the beam. A mirror turned by δ turns the beam by 2δ, so the spot moves 2δ·D at a distance D: M2 moves the far iris a lot and the near one a little.", doit: "Click <b>M1</b> and turn it until the spot is centred on iris 1 (picture 1, left), then click <b>M2</b> and centre the spot on iris 2 (right). Repeat a few rounds.", see: "Each round the error on iris 1 shrinks to g = 0.555 of the round before (the demonstration “walking the beam” shows it); the step ticks when both spots are within 0.25 mm." },
          text: ["The laser never points exactly along the holes, so two mirrors in a z-shape steer it: together they set both the position and the angle of the beam.",
                 "Turn M1 until the spot sits in the middle of iris 1, then turn M2 until it sits in the middle of iris 2, and repeat: each round brings both closer.",
                 "Why it converges: turning M2 by δ moves the spot at a distance D by 2δ·D, so M2 changes the far spot much more than the near one, while M1 mostly shifts the beam sideways at M2."],
          ok: () => !res.lost && Math.abs(res.hits["iris 1"]?.off) <= 0.25 && Math.abs(res.hits["iris 2"]?.off) <= 0.25,
          show: [] },
        { title: "Step 2: put L1 in and centre it", guide: { what: "L1 (f = 50 mm) goes into the beam; if its centre is not on the beam, it bends the beam.", why: "A ray at height h above the lens centre leaves at the angle h/f: 0.1 mm off a 50 mm lens tilts the beam by 2 mrad, which moves the spot on iris 2, 400 mm away, by 0.8 mm.", doit: "Click <b>L1</b> and move it sideways until the spot on iris 2 is back in the middle.", see: "The formula on the table shows h going to 0; picture 1 (right) shows the spot centred again." },
          text: ["A lens that sits off the beam bends it: a ray at height h from the lens centre leaves at the angle −h / f.",
                 "With f = 50 mm, 0.1 mm off-centre tilts the beam by 2 mrad, which moves the spot on iris 2, 400 mm away, by 0.8 mm.",
                 "Move L1 sideways until the spot on iris 2 is back in the middle; in the lab you also watch the back reflection on iris 1."],
          ok: () => !res.lost && Math.abs(res.hits["L1"]?.off) <= 0.1 && Math.abs(res.hits["iris 2"]?.off) <= 0.8,
          show: ["L1"] },
        { title: "Step 3: put L2 in at f₁ + f₂ and collimate", guide: { what: "L2 (f = 100 mm) completes a telescope with L1: the beam becomes f₂/f₁ = 2 times wider.", why: "The beam leaves parallel only when L1 and L2 stand f₁ + f₂ = 150 mm apart; otherwise its wavefront is curved (radius R) and the shear-plate fringes tilt by tan φ = s/(βR).", doit: "Click <b>L2</b>, centre it sideways like L1, then move it along the rail until it stands 150 mm after L1.", see: "Picture 3: the fringes run parallel to the red line; the formula on the table shows “now 150.0 mm”." },
          text: ["The two lenses form a Keplerian telescope: the beam leaves parallel only when the lenses are f₁ + f₂ = 150 mm apart, and it is then f₂ / f₁ = 2 times wider.",
                 "Centre L2 like L1, then move it along the rail until the shear-plate fringes run parallel to the red line.",
                 "The handout mounts the f = 100 mm lens in a lens tube to leave room for the pinhole stage between the lenses."],
          ok: () => !res.lost && Math.abs(res.hits["L2"]?.off) <= 0.1 && Math.abs(P("L2").x - P("L1").x - 150) <= 0.5 && Math.abs(res.hits["iris 2"]?.off) <= 0.8,
          show: ["L1", "L2", "shear plate"] },
        { title: "Step 4: the pinhole in the focus", guide: { what: "L1 focuses the beam to a tiny spot of radius w₀′ = λf₁/(πw), about 8.5 µm; the pinhole on its micrometre stage must sit in it.", why: "The pinhole lets the clean Gaussian through and blocks the dust, which lands farther out in the focal plane. It passes T = 1 − exp(−2a²/w₀′²) when centred; off-centre or off-focus it passes less.", doit: "Choose the 30 µm pinhole (parts menu), click the <b>pinhole stage</b>, move it along the beam to the focus, then sideways in 1 µm steps to the highest T.", see: "Picture 2: the green focus sits in the hole and T reaches about 99.8%; the formula on the table shows T." },
          text: ["The focus of L1 has a radius of only λf / (πw), a few micrometres, so the pinhole sits on a stage with micrometre screws.",
                 "Move the stage along the beam to the focus first (watch the power), then sideways in fine steps until the power is highest.",
                 "The handout's tip: to find the pinhole, shine light from its back side. Choose the pinhole that passes at least 90% and still blocks the dust (see the formulas beside the pinhole picture)."],
          ok: () => !res.lost && (res.hits["pinhole"]?.T || 0) >= 0.9 && P("pinhole").d / 2 <= 2.5 * focusW(),
          show: ["L1", "pinhole", "L2", "shear plate"] },
        { title: "Step 5: measure the expanded beam", guide: { what: "The camera looks at the expanded beam through a 75 mm / 25 mm beam compressor, which makes it 3 times smaller.", why: "You read the beam diameter N in camera pixels between the two points where the profile crosses the dashed 1/e² line, then D = N · 3.45 µm · 75/25.", doit: "Read N on the camera profile (picture 4; the ticks are 100 pixels apart), work out D in mm and type it in.", see: "If your D agrees with 2 × w × f₂/f₁ within 10%, the step ticks." },
          text: ["The handout measures the beam with the Thorlabs camera (3.45 µm pixels) through a beam compressor, a lens tube with 25 mm and 75 mm lenses, which makes the beam 3 times smaller.",
                 "Read the 1/e² diameter from the profile (in pixels), convert it to mm and multiply by 3; type it below."],
          ok: () => st.measured > 0 && Math.abs(st.measured - 2 * outW()) / (2 * outW()) <= 0.1,
          show: ["L1", "pinhole", "L2", "shear plate"] },
      ];
      const st = { step: 0, measured: 0 };
      let res = trace(T), selName = "M1";
      const g = OL.formulas.chips(steps, st, k => { st.step = k; update(); });
      let lit = new Set(), vz = new Set(), demoOn = false;
      const GROUPS = { walk: ["walk1", "walk2", "lens"], focus: ["beam", "focus", "zr", "pinhole", "optimal"], coll: ["dist", "shear", "expand"], cam: ["camera"] };
      const fb = OL.formulas.boards({ colors: COL,
        onLight: s => { lit = s; drawAll(); },
        onPick: n => { if ([T.M1.name, T.M2.name].includes(n) || (P(n) && !P(n).off && ["lens", "pinhole"].includes(P(n).type))) { selName = n; update(); } },
        onChange: () => update() }, GROUPS);
      OL.vizHover = set => { vz = set; drawViews(); };
      OL.cleanup.push(() => { OL.vizHover = null; });
      const PN = OL.formulas.panel, dbtn = (t, f) => h("button", { class: "btn demo", onclick: f }, "▶ " + t);
      main.append(h("h1", {}, "On the table 1: Lab 2 beam expander"),
        h("p", {}, "The handout (page 1) builds this with mirrors in a z-shape, an LB1471-A and an AC-254-100-A lens, and pinholes of 100, 30 and 10 µm on a translation stage. Click a part on the table, then turn its knobs; below the table every picture has its formulas beside it."),
        h("div", { class: "tblbar" }, g, h("div", { class: "controls" }, dbtn("walking the beam", () => demoWalk()), dbtn("collimating with L2", () => demoCollimate()), dbtn("the pinhole through the focus", () => demoPinhole()))),
        cv, knobs, stepBox,
        h("details", { class: "part", open: "" }, h("summary", {}, "Laser and pinhole: choose them here"), h("div", { class: "partsgrid" },
          h("label", {}, "laser", sel([[488, "488 nm"], [532, "532 nm"], [640, "640 nm"]], 532, v => { T.lamNm = +v; update(); })),
          h("label", {}, "beam radius (1/e²)", sel([[0.5, "0.5 mm"], [1.0, "1.0 mm"]], 1.0, v => { T.w0 = +v; update(); })),
          h("label", {}, "pinhole", sel([[0.01, "10 µm"], [0.03, "30 µm"], [0.1, "100 µm"]], 0.03, v => { P("pinhole").d = +v; update(); }))), h("details", { class: "part" }, h("summary", {}, "Parts list"), partsList())),
        PN("1 · Walking the beam", "The spot on the two irises; hover an underlined symbol and its place in the picture lights up.", [h("div", { class: "row" }, i1, i2)], fb.el("walk")),
        PN("2 · The focus and the pinhole", "The pinhole on its stage, ±60 µm around the axis: the green spot is the laser focus.", [ph], fb.el("focus")),
        PN("3 · Collimation", "The shear plate: fringes parallel to the red line mean a parallel beam.", [shv], fb.el("coll")),
        PN("4 · Measuring the beam on the camera", "The profile across the beam after the 3× beam compressor.", [camv], fb.el("cam")));
      function focusW() { const lam = T.lamNm * 1e-6; return lam * P("L1").f / (Math.PI * T.w0); }
      function outW() { return T.w0 * P("L2").f / P("L1").f; }
      function partsList() {
        const rows = [["laser", "TEM00, collimated, beam radius 0.5-1 mm (measure it)", "your lab laser"],
          ["2 mirrors", "Ø1\" in kinematic mounts, dielectric or metal coating for the laser line", "z-shape steering"],
          ["2 irises", "on posts at beam height, along one hole row", "alignment targets"],
          ["L1", "bi-convex, f = 50 mm, Ø1\", AR 350-700 nm", "LB1471-A (handout)"],
          ["L2", "achromat, f = 100 mm, Ø1\", in a lens tube", "AC-254-100-A (handout)"],
          ["pinholes", "100, 30 and 10 µm", "handout"],
          ["translation stage", "XYZ with micrometre screws, for the pinhole", "handout"],
          ["shear plate", "wedged plate to check collimation", "handout, question 6"],
          ["camera", "Thorlabs camera, 3.45 µm pixels, with a 25 mm / 75 mm beam compressor", "handout, step 3"],
          ["posts, holders, clamps", "all at the same beam height", "table hardware"]];
        return h("div", { html: `<table class="tbl small">${rows.map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td class="note">${r[2]}</td></tr>`).join("")}</table>
          <div class="note">LB1471-A: listed as a 1-inch bi-convex lens, f = 50.0 mm, coating 350-700 nm (3DOptix catalogue entry of the Thorlabs part); check it on Thorlabs' own page.</div>` });
      }
      function knobPanel() {
        knobs.innerHTML = "";
        const btn = (txt, fn) => h("button", { class: "btn", onclick: () => { fn(); update(); } }, txt);
        const m = [T.M1, T.M2].find(x => x.name === selName), c = P(selName);
        if (m) knobs.append(h("span", {}, `${m.name}: horizontal tilt ${fmt(m.tilt, 2)}°  `), btn("◀◀", () => m.tilt -= 0.1), btn("◀", () => m.tilt -= 0.01), btn("▶", () => m.tilt += 0.01), btn("▶▶", () => m.tilt += 0.1),
          h("span", { class: "note" }, "  (a kinematic mount also has a vertical knob for the beam height: the same idea in the other direction)"));
        else if (c && c.type === "lens") knobs.append(h("span", {}, `${c.name}: sideways ${fmt(c.dy, 2)} mm  `), btn("◀", () => c.dy -= 0.05), btn("▶", () => c.dy += 0.05),
          h("span", {}, `   along the rail ${fmt(c.x, 1)} mm  `), btn("−5", () => c.x -= 5), btn("−0.5", () => c.x -= 0.5), btn("−0.1", () => c.x -= 0.1), btn("+0.1", () => c.x += 0.1), btn("+0.5", () => c.x += 0.5), btn("+5", () => c.x += 5));
        else if (c && c.type === "pinhole") knobs.append(h("span", {}, `pinhole stage: along ${fmt(c.x, 2)} mm `), btn("−0.5", () => c.x -= 0.5), btn("−0.05", () => c.x -= 0.05), btn("+0.05", () => c.x += 0.05), btn("+0.5", () => c.x += 0.5),
          h("span", {}, `   sideways ${fmt(c.dy * 1000, 0)} µm `), btn("−10", () => c.dy -= 0.01), btn("−1", () => c.dy -= 0.001), btn("+1", () => c.dy += 0.001), btn("+10", () => c.dy += 0.01));
        else knobs.append(h("span", { class: "note" }, "Click a mirror, a lens or the pinhole stage on the table to get its knobs."));
      }
      cv.addEventListener("mousemove", e => {
        const r = cv.getBoundingClientRect(), sx = cv.width / T.width, x = (e.clientX - r.left) * cv.width / r.width / sx, y = (cv.height - (e.clientY - r.top) * cv.height / r.height) / sx;
        const all = [{ name: "laser", x: T.laser.x - 35, y: T.laser.y }, T.M1, T.M2, ...T.parts.filter(c => !c.off).map(c => ({ name: c.name, x: c.x, y: c.row }))];
        const near = all.map(c => ({ n: c.name, d: Math.hypot(c.x - x, (c.y ?? c.row) - y) })).sort((a, b) => a.d - b.d)[0];
        fb.select(near && near.d < 30 ? near.n : selName);
      });
      cv.addEventListener("mouseleave", () => fb.select(selName));
      cv.addEventListener("mousedown", e => {
        const r = cv.getBoundingClientRect(), sx = cv.width / T.width, x = (e.clientX - r.left) * cv.width / r.width / sx, y = (cv.height - (e.clientY - r.top) * cv.height / r.height) / sx;
        const cands = [T.M1, T.M2, ...T.parts.filter(c => !c.off && ["lens", "pinhole"].includes(c.type))].map(c => ({ c, d: Math.hypot((c.x) - x, (c.y ?? c.row) - y) }));
        cands.sort((a, b) => a.d - b.d); if (cands[0] && cands[0].d < 30) selName = cands[0].c.name; update();
      });
      // ---------------------------------------------------------------- the formula cards of this table
      function cardsT1() {
        const lam = T.lamNm, lamMm = lam * 1e-6, L1 = P("L1"), L2 = P("L2"), ph = P("pinhole"), i1 = P("iris 1"), i2 = P("iris 2"), H = res.hits;
        const dM12 = T.M1.y - T.M2.y, dM2i1 = i1.x - T.M2.x, dM2i2 = i2.x - T.M2.x;          // paths along the beam (mm)
        const click = 0.01 * D2R;                                                         // one fine click, rad
        const g = (dM2i1 * (dM12 + dM2i2)) / ((dM12 + dM2i1) * dM2i2);
        const zRl = Math.PI * T.w0 * T.w0 / lamMm;                                        // the laser's Rayleigh length
        const zL1 = H.L1 ? H.L1.path : (H.M2 ? H.M2.path : 210) + (L1.x - T.M2.x);
        const wL1 = T.w0 * Math.sqrt(1 + (zL1 / zRl) ** 2);
        const w0p = lamMm * L1.f / (Math.PI * wL1), zRp = Math.PI * w0p * w0p / lamMm;
        const ex = H.L1 && H.L1.qOut ? PH.waistAfter(H.L1.qOut, lamMm) : null;
        const focusX = ex ? L1.x + ex.dz : L1.x + L1.f;
        const hL1 = H.L1 ? Math.abs(H.L1.off) : Math.abs(L1.dy), alpha = hL1 / L1.f, dL1i2 = i2.x - L1.x;
        const wp = H.pinhole ? H.pinhole.w : w0p, a = ph.d / 2, Tc = 1 - Math.exp(-2 * a * a / (wp * wp));
        const dpin = 1.3 * lamMm * L1.f / wL1;
        const best = [0.01, 0.03, 0.1].reduce((b, d) => Math.abs(d - dpin) < Math.abs(b - dpin) ? d : b);
        const sep = L2.x - L1.x, delta = sep - (L1.f + L2.f), Dout = 2 * (L2.f / L1.f) * wL1;
        const sh = H["shear plate"], R = sh ? sh.R : NaN, s = 2, beta = 0.3e-3, tanPhi = sh ? (isFinite(R) ? s / (beta * R) : 0) : NaN;
        const cam = H.camera, Npx = cam ? 2 * cam.w / 3 / 0.00345 : NaN;
        const um = v => fmt(v * 1000, v * 1000 < 10 ? 2 : 1) + " µm";
        let clickSim = NaN; if (H["iris 2"]) { T.M2.tilt += 0.01; const r2 = trace(T); T.M2.tilt -= 0.01; if (r2.hits["iris 2"]) clickSim = Math.abs(r2.hits["iris 2"].off - H["iris 2"].off); }
        const pctd = (a, b) => fmt(100 * Math.abs(a - b) / Math.abs(b), 2) + "% apart";
        const b1 = (OL.derivations && OL.derivations.b1) || [], dv = t => b1.find(d => d[0].startsWith(t));
        const lamT = { sym: "λ", val: `${lam} nm`, part: "laser", how: "the laser line (side panel)" };
        const f1T = { sym: "f₁", val: `${L1.f} mm`, part: "L1", how: "L1 = LB1471-A, f = 50 mm (handout p. 1)" };
        const f2T = { sym: "f₂", val: `${L2.f} mm`, part: "L2", how: "L2 = AC-254-100-A, f = 100 mm (handout p. 1)" };
        const lensQuote = { src: "handout_p1.txt", text: "Use an LB1471-A and an AC-254-100-A lens.", cite: "Lab 2 handout, p. 1" };
        const cards = [
          { id: "walk1", viz: "dx", steps: [0], title: "One click on a mirror moves the spot",
            lhs: "dx", rhs: "2 · {d} · {D}",
            terms: { dx: { sym: "Δx" }, d: { sym: "δ", val: "0.01° = 0.175 mrad", part: "M2", how: "one fine click (▶) on M2's tilt knob" },
              D: { sym: "D", val: `${dM2i2} mm`, part: ["M2", "iris 2"], how: "the path from M2 to iris 2, from where they stand on the table" } },
            result: `${fmt(2 * click * dM2i2, 2)} mm on iris 2`,
            sim: isFinite(clickSim) ? (L1.off && L2.off ? { what: "tracing the beam with M2 turned by one click moves the spot on iris 2 by", val: `${fmt(clickSim, 3)} mm`, agree: Math.abs(clickSim - 2 * click * dM2i2) / (2 * click * dM2i2) < 0.02, diff: pctd(clickSim, 2 * click * dM2i2), why: "A small difference comes from the beam not yet running exactly along the row, which makes its path to iris 2 slightly longer." }
              : { what: "tracing the beam with M2 turned by one click moves the spot on iris 2 by", val: `${fmt(clickSim, 3)} mm`, agree: null, why: `Not 2δ·D any more: L1${L2.off ? "" : " and L2"} now stand between M2 and iris 2 and bend the tilted beam (a telescope divides the angle by f₂/f₁ = ${fmt(L2.f / L1.f, 0)}). This formula is for step 1, before the lenses go in.` }) : null,
            note: `The same click moves the spot on iris 1, only ${dM2i1} mm after M2, by ${fmt(2 * click * dM2i1, 3)} mm. Now the spot is off by ${H["iris 1"] ? fmt(H["iris 1"].off, 2) : "–"} mm on iris 1 and ${H["iris 2"] ? fmt(H["iris 2"].off, 2) : "–"} mm on iris 2.`,
            deriv: ["Why a mirror turned by δ turns the beam by 2δ", [
              "The law of reflection keeps the angle between the beam and the mirror's normal the same on both sides.",
              "Turning the mirror by δ turns its normal by δ, so the angle of incidence and the angle of reflection each grow by δ.",
              "The reflected beam therefore turns by δ + δ = 2δ.",
              "At a distance D, a beam turned by the small angle 2δ (in radians) has moved sideways by D·tan 2δ ≈ 2δ·D.",
              `For one fine click on M2, 2 × 0.175 mrad × ${dM2i2} mm = ${fmt(2 * click * dM2i2, 2)} mm on iris 2, a fifth of the 1 mm iris opening.`]] },
          { id: "walk2", steps: [0], title: "Why walking the beam converges",
            lead: "D<sub>mi</sub> is the path from mirror m to iris i; g is the share of the error left after one round (M1 centres iris 1, then M2 centres iris 2).",
            lhs: "g", rhs: "({D21} · {D12}) / ({D11} · {D22})",
            terms: { g: { sym: "g" },
              D21: { sym: "D₂₁", val: `${dM2i1} mm`, part: ["M2", "iris 1"], how: "M2 → iris 1" },
              D12: { sym: "D₁₂", val: `${dM12 + dM2i2} mm`, part: ["M1", "M2", "iris 2"], how: "M1 → M2 → iris 2" },
              D11: { sym: "D₁₁", val: `${dM12 + dM2i1} mm`, part: ["M1", "M2", "iris 1"], how: "M1 → M2 → iris 1" },
              D22: { sym: "D₂₂", val: `${dM2i2} mm`, part: ["M2", "iris 2"], how: "M2 → iris 2" } },
            result: `${fmt(g, 3)}: each round leaves ${fmt(100 * g, 0)}% of the error`,
            note: `After 5 rounds ${fmt(100 * g ** 5, 1)}% of the first error is left. Done the other way round (M1 for iris 2, M2 for iris 1) every round multiplies the error by 1/g = ${fmt(1 / g, 2)}: it grows and the walk never ends.`,
            deriv: ["Why the order M1 → iris 1, M2 → iris 2 works", [
              "A tilt error a on M1 and b on M2 put the spot on iris i at x<sub>i</sub> = 2a·D<sub>1i</sub> + 2b·D<sub>2i</sub> (each mirror turns the beam by twice its tilt).",
              "Centring iris 1 with M1 makes x₁ = 0, so a = −b·D₂₁/D₁₁.",
              "Centring iris 2 with M2 then makes x₂ = 0, so the new M2 error is b′ = −a·D₁₂/D₂₂ = b·(D₂₁·D₁₂)/(D₁₁·D₂₂).",
              "Every round therefore multiplies the error by g = (D₂₁·D₁₂)/(D₁₁·D₂₂), and the walk converges when g < 1.",
              `g is small when M2 stands close to iris 1 and iris 2 stands far away: here g = (${dM2i1} × ${dM12 + dM2i2}) / (${dM12 + dM2i1} × ${dM2i2}) = ${fmt(g, 3)}.`]] },
          { id: "lens", steps: [1], title: "An off-centre lens tilts the beam",
            lhs: "al", rhs: "{hh} / {f1}",
            terms: { al: { sym: "α" }, hh: { sym: "h", val: `${fmt(hL1, 2)} mm`, part: "L1", how: "how far the beam passes from L1's centre: set it with L1's sideways knob" }, f1: f1T },
            result: `${fmt(alpha * 1000, 2)} mrad`,
            note: L1.off ? "L1 goes in at step 2." : `At iris 2, ${fmt(dL1i2, 0)} mm after L1, the spot moves by α·D = ${fmt(alpha * dL1i2, 2)} mm; centre L1 to |h| ≤ 0.1 mm.`,
            deriv: ["Why a ray at height h leaves at the angle h/f", [
              "A thin lens sends every ray that arrives parallel to its axis through its focal point, a distance f behind it.",
              "A ray at the height h must therefore come down by h over the distance f, so it leaves at the angle tan α = h/f.",
              "For small angles α ≈ h/f in radians: 0.1 mm off a 50 mm lens gives 2 mrad.",
              "The whole beam is a bundle of such rays around the height h, so the whole beam tilts by h/f."]],
            quotes: [lensQuote] },
          { id: "dist", steps: [2], title: "The lens distance for a parallel beam",
            lhs: "Ld", rhs: "{f1} + {f2}", terms: { Ld: { sym: "L" }, f1: f1T, f2: f2T },
            result: `${L1.f + L2.f} mm`,
            note: `Now L1 and L2 stand ${fmt(sep, 1)} mm apart, Δ = ${fmt(delta, 1)} mm ${Math.abs(delta) <= 0.5 ? "<span class='okc'>✓</span>" : "(move L2 along the rail)"}.`,
            deriv: dv("Why the telescope collimates"), quotes: [lensQuote] },
          { id: "shear", viz: "phi", steps: [2], title: "The shear plate shows the collimation",
            lead: "φ is the angle between the fringes and the red reference line.",
            lhs: "tp", rhs: "{s} / ({b} · {R})",
            terms: { tp: { sym: "tan φ" }, s: { sym: "s", val: "2 mm", part: "shear plate", how: "how far the plate's two surfaces shift the two copies apart (in this simulation)" },
              b: { sym: "β", val: "0.3 mrad", part: "shear plate", how: "how much the plate's wedge tilts the two copies against each other (in this simulation)" },
              R: { sym: "R", val: sh ? (isFinite(R) ? fmt(R / 1000, 1) + " m" : "∞") : "–", part: "L2", card: "dist", how: "the wavefront radius at the plate, from the beam calculation: it is set by how far L2 stands from f₁ + f₂" } },
            result: sh ? `${fmt(tanPhi, 3)}, so φ = ${fmt(Math.atan(tanPhi) / D2R, 1)}°` : "the plate goes in at step 3",
            note: "Parallel fringes (φ = 0) need R = ∞, and R = ∞ needs the lens distance f₁ + f₂.",
            deriv: ["Why the fringes tilt by tan φ = s/(βR)", [
              "The plate's front and back surfaces reflect two copies of the beam, shifted sideways by s against each other.",
              "A wavefront with the radius R has the phase k·x²/(2R), so the two copies differ by k[(x + s)² − x²]/(2R) ≈ k·s·x/R.",
              "The wedge between the two surfaces tilts the copies against each other by a small angle β, which adds the phase k·β·y.",
              "Fringes run along lines of equal phase, s·x/R + β·y = constant, so they tilt from the x axis by φ with tan φ = s/(β·R).",
              "A collimated beam has R = ∞, so φ = 0: the fringes run parallel to the reference line."]] },
          { id: "expand", steps: [2, 4], title: "The expanded beam",
            lhs: "Do", rhs: "2 · ({f2} / {f1}) · {w}",
            terms: { Do: { sym: "2w<sub>out</sub>" }, f2: f2T, f1: f1T, w: { sym: "w<sub>L1</sub>", val: `${fmt(wL1, 3)} mm`, card: "beam", how: "the beam radius arriving at L1" } },
            result: `${fmt(Dout, 2)} mm`,
            ask: { label: "predict the beam diameter after the expander (in mm); you measure it on the camera in step 5", answer: Dout, unit: "mm", tol: 0.03 },
            deriv: ["Why the beam grows by f₂/f₁", [
              "Between the lenses the beam narrows to the focus and opens again, like two cones that share their tip in the common focal point.",
              "The cone from L1 has the radius w at the distance f₁ from the tip, so its half-angle is w/f₁.",
              "The cone towards L2 opens at the same angle over the distance f₂, so at L2 its radius is w·f₂/f₁.",
              `L2 makes the beam parallel at that size: with f₂/f₁ = ${L2.f}/${L1.f} the beam becomes ${fmt(L2.f / L1.f, 1)} times wider.`]] },
          { id: "beam", steps: [3], title: "The beam spreads on its way to L1",
            lhs: "wL", rhs: "{w0} · √(1 + ({z} · {lam} / (π · {w0}²))²)",
            terms: { wL: { sym: "w<sub>L1</sub>" }, w0: { sym: "w₀", val: `${fmt(T.w0, 2)} mm`, part: "laser", how: "the laser's beam radius at 1/e² (side panel)" },
              z: { sym: "z", val: `${fmt(zL1, 0)} mm`, part: ["laser", "M1", "M2", "L1"], how: "the path from the laser over M1 and M2 to L1, from the part positions" }, lam: lamT },
            result: `${fmt(wL1, 4)} mm`,
            sim: H.L1 ? { what: "the beam calculation (q through every part) at L1", val: `${fmt(H.L1.w, 4)} mm`, agree: Math.abs(H.L1.w - wL1) / wL1 < 1e-4, diff: "" } : null,
            note: `The beam grows by only ${fmt((wL1 / T.w0 - 1) * 100, 2)}%, because its Rayleigh length z<sub>R</sub> = πw₀²/λ = ${fmt(zRl / 1000, 2)} m is much longer than the ${fmt(zL1, 0)} mm path.`,
            deriv: ["Why a Gaussian beam spreads as √(1 + (z/z<sub>R</sub>)²)", [
              "A Gaussian beam is described by one complex number q, with 1/q = 1/R − iλ/(πw²): R is the radius of the wavefront and w the beam radius.",
              "At the waist the wavefront is flat, R = ∞, so q₀ = i·z<sub>R</sub> with z<sub>R</sub> = πw₀²/λ.",
              "Travelling the distance z adds z to q, so q = z + i·z<sub>R</sub>.",
              "Then 1/q = (z − i·z<sub>R</sub>)/(z² + z<sub>R</sub>²), and its imaginary part −z<sub>R</sub>/(z² + z<sub>R</sub>²) must equal −λ/(πw²).",
              "Solving for w gives w² = λ(z² + z<sub>R</sub>²)/(π·z<sub>R</sub>) = w₀²·(1 + (z/z<sub>R</sub>)²)."]] },
          { id: "focus", viz: "w0p", steps: [3], title: "The focus at the pinhole",
            lhs: "wf", rhs: "{lam} · {f1} / (π · {w})",
            terms: { wf: { sym: "w₀′" }, lam: lamT, f1: f1T, w: { sym: "w<sub>L1</sub>", val: `${fmt(wL1, 3)} mm`, card: "beam", how: "the beam radius arriving at L1" } },
            result: um(w0p),
            sim: ex ? { what: "the beam calculation's focus radius", val: um(ex.w0), agree: Math.abs(ex.w0 - w0p) / w0p < 0.01, diff: pctd(ex.w0, w0p), why: `It lies ${fmt(ex.dz, 2)} mm after L1; the formula is exact only for a lens much shorter than the beam's Rayleigh length.` } : null,
            note: ex ? "" : "L1 goes in at step 2.",
            deriv: dv("Why the focus radius") },
          { id: "zr", steps: [3], title: "How long the focus is",
            lhs: "zr", rhs: "π · {w}² / {lam}",
            terms: { zr: { sym: "z<sub>R</sub>′" }, w: { sym: "w₀′", val: um(w0p), card: "focus", viz: "w0p", how: "the focus radius" }, lam: lamT },
            result: `${fmt(zRp, 3)} mm`,
            note: ph.off ? "Within ±z<sub>R</sub>′ of the focus the beam is at most √2 wider than w₀′." : `Within ±z<sub>R</sub>′ of the focus the beam is at most √2 wider than w₀′. Your pinhole stage stands ${fmt(ph.x - focusX, 2)} mm from the focus.`,
            deriv: ["Why the beam is √2 wider at z<sub>R</sub>′", [
              "Behind the focus the beam spreads as w(z) = w₀′·√(1 + (z/z<sub>R</sub>′)²).",
              "At z = z<sub>R</sub>′ the root is √2, so z<sub>R</sub>′ = πw₀′²/λ is the distance over which the focus stays narrow.",
              `With w₀′ = ${um(w0p)} and λ = ${lam} nm this is ${fmt(zRp, 2)} mm, so the stage must be placed along the beam to a fraction of a millimetre.`]] },
          { id: "pinhole", steps: [3], title: "How much light the pinhole passes",
            lhs: "Tp", rhs: "1 − exp(−2 · {a}² / {wp}²)",
            terms: { Tp: { sym: "T" }, a: { sym: "a", val: um(a), part: "pinhole", viz: "a", how: `half of the ${fmt(ph.d * 1000, 0)} µm pinhole you chose (side panel)` },
              wp: { sym: "w<sub>p</sub>", val: um(wp), part: "pinhole", card: "focus", viz: "wp", how: "the beam radius where the pinhole stage stands along the beam; it equals w₀′ in the focus" } },
            result: `${fmt(100 * Tc, 1)}% with the hole centred`,
            sim: H.pinhole ? { what: "the numerical integral over the hole as it stands", val: `${fmt(100 * H.pinhole.T, 2)}%`, agree: Math.abs(H.pinhole.off) < 0.0005 ? Math.abs(H.pinhole.T - Tc) < 0.002 : null, diff: "", why: Math.abs(H.pinhole.off) < 0.0005 ? "" : `They differ because your hole is off by r₀ = ${fmt(H.pinhole.off * 1000, 1)} µm; the formula assumes a centred hole. Centre it and both agree.` } : null,
            note: H.pinhole ? "The simulation integrates T = 2/(πw<sub>p</sub>²) ∫<sub>hole</sub> exp(−2|r − r₀|²/w<sub>p</sub>²) dA, with r₀ set by the stage's sideways knob." : "The pinhole goes in at step 4.",
            deriv: dv("Why a centred pinhole") },
          { id: "optimal", viz: "dpin", steps: [3], title: "The best pinhole for your setup (handout question 7)",
            lead: "Thorlabs' rule: a pinhole about 1.3 times the diameter D = λf/r that holds 99% of the focus.",
            lhs: "dp", rhs: "1.3 · {lam} · {f1} / {r}",
            terms: { dp: { sym: "d<sub>pin</sub>" }, lam: lamT, f1: f1T, r: { sym: "r", val: `${fmt(wL1, 3)} mm`, card: "beam", how: "the beam's 1/e² radius arriving at L1 (Thorlabs calls it r)" } },
            result: um(dpin),
            ask: { label: "work out the best pinhole diameter for your laser and L1 (in µm)", answer: dpin * 1000, unit: "µm", tol: 0.05 },
            note: `Of your pinholes (10, 30 and 100 µm) the nearest is ${fmt(best * 1000, 0)} µm; centred in the focus it passes ${fmt(100 * (1 - Math.exp(-2 * (best / 2) ** 2 / (w0p * w0p))), 1)}%.`,
            deriv: ["Where Thorlabs' rule comes from", [
              "Thorlabs' page gives the diameter D of the focus at its 99% contour as an equation printed as an image.",
              "Its worked example fixes the equation: λ = 650 nm, f = 13.86 mm and r = 0.6 mm give a 19.5 µm pinhole, so D = 19.5 µm / 1.3 = 15.0 µm, which is λf/r.",
              "The physics agrees: the focus w₀′ = λf/(πr) holds 99% of its power inside the radius a with 1 − exp(−2a²/w₀′²) = 0.99, so a = 1.52·w₀′ and the diameter is 3.03·w₀′ = 0.97·λf/r.",
              "A pinhole of 1.3·D is about 4.1·w₀′ wide: it passes 99.98% of the clean beam and blocks the dust, which lands farther out in the focal plane."]],
            quotes: [{ src: "thorlabs_spatial_filter.txt", text: "The pinhole should be chosen so that it is approximately 30% larger than D.", cite: "Thorlabs, Spatial Filter System tutorial" },
              { src: "handout_p2.txt", text: "Calculate the optimal pinhole size for your setup.", cite: "Lab 2 handout, p. 2" }] },
          { id: "camera", steps: [4], title: "From camera pixels to the beam diameter",
            lhs: "Dm", rhs: "{N} · {p} · {fb} / {fa}",
            terms: { Dm: { sym: "D" }, N: { sym: "N", viz: "N", val: st.done[4] && cam ? `${fmt(Npx, 0)} px` : "what you read", part: "camera", how: "the width in pixels between the two points where the profile crosses the dashed 1/e² line" },
              p: { sym: "p", val: "3.45 µm", part: "camera", how: "the pixel size of the Thorlabs camera (handout p. 2)" },
              fb: { sym: "f<sub>b</sub>", val: "75 mm", part: "camera", how: "the first lens of the beam compressor in front of the camera" },
              fa: { sym: "f<sub>a</sub>", val: "25 mm", part: "camera", how: "the second lens of the compressor: the beam leaves f<sub>b</sub>/f<sub>a</sub> = 3 times smaller" } },
            result: st.done[4] && cam ? `${fmt(Npx * 0.00345 * 3, 2)} mm` : "your measurement (step 5)",
            quotes: [{ src: "handout_p2.txt", text: "use a beam compressor - lens tube with 25 mm and 75 mm lenses arranged confocally", cite: "Lab 2 handout, p. 2" },
              { src: "handout_p2.txt", text: "pixel size of the Thorlabs camera is 3.45 µm", cite: "Lab 2 handout, p. 2" }] },
        ];
        for (const c of cards) c.now = c.steps.includes(st.step);
        return [...cards.filter(c => c.now), ...cards.filter(c => !c.now)];
      }
      // ---------------------------------------------------------------- demonstrations
      const snap = () => JSON.stringify({ t1: T.M1.tilt, t2: T.M2.tilt, parts: T.parts.map(c => ({ x: c.x, dy: c.dy, d: c.d })), step: st.step });
      const restore = j => { const o = JSON.parse(j); T.M1.tilt = o.t1; T.M2.tilt = o.t2; o.parts.forEach((q, i) => Object.assign(T.parts[i], q)); st.step = o.step; };
      const setStepParts = k => { const vis = new Set(steps[k].show); for (const c of T.parts) if (["L1", "L2", "pinhole", "shear plate"].includes(c.name)) c.off = !vis.has(c.name); };
      function solveTilt(m, iris) {                         // turn one mirror until the spot is centred on one iris (secant steps)
        for (let k = 0; k < 30; k++) {
          const r0 = trace(T); if (!r0.hits[iris]) return; const x0 = r0.hits[iris].off; if (Math.abs(x0) < 1e-9) return;
          m.tilt += 1e-4; const r1 = trace(T); m.tilt -= 1e-4; if (!r1.hits[iris]) return;
          const sl = (r1.hits[iris].off - x0) / 1e-4; if (!sl) return; m.tilt -= x0 / sl;
        }
      }
      function alignFor(k) {                                // a well-aligned table for step k: mirrors walked, lenses centred
        setStepParts(0); for (let r = 0; r < 14; r++) { solveTilt(T.M1, "iris 1"); solveTilt(T.M2, "iris 2"); }
        setStepParts(k);
        for (const n of ["L1", "L2"]) if (!P(n).off) { for (let r = 0; r < 3; r++) { const hh = trace(T).hits[n]; if (hh) P(n).dy += hh.off; } }
        st.step = k;
      }
      const ez = u => u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2, seg = (dur, caption, at) => ({ dur, caption, at });
      function play(title, segs, saved, host) {
        demoOn = true;
        OL.formulas.demo(segs, { title, host, onTick: () => update(), onEnd: keep => { demoOn = false; if (!keep) restore(saved); update(); } });
      }
      function demoWalk() {
        const saved = snap(); setStepParts(0); st.step = 0; T.M1.tilt = -0.6; T.M2.tilt = 0.5;
        const start = [T.M1.tilt, T.M2.tilt], plan = [], g = (90 * 680) / (190 * 580);
        let e0 = Math.abs(trace(T).hits["iris 1"].off);
        for (let k = 0; k < 4; k++) {
          const a1 = T.M1.tilt; solveTilt(T.M1, "iris 1"); const b1 = T.M1.tilt;
          const a2 = T.M2.tilt; solveTilt(T.M2, "iris 2"); const b2 = T.M2.tilt;
          plan.push({ a1, b1, a2, b2, e: Math.abs(trace(T).hits["iris 1"].off) });
        }
        T.M1.tilt = start[0]; T.M2.tilt = start[1];
        const segs = [seg(3000, `<b>The laser is off the hole row:</b> the spot misses the middle of iris 1 by ${fmt(e0, 2)} mm and iris 2 by much more.`, () => {})];
        plan.forEach((q, k) => {
          segs.push(seg(2200, `<b>Round ${k + 1}:</b> turn M1 until the spot sits in the middle of iris 1…`, u => { T.M1.tilt = q.a1 + (q.b1 - q.a1) * ez(u); }));
          segs.push(seg(2600, `…then turn M2 until it sits in the middle of iris 2. That moves the spot on iris 1 again, to <b>${fmt(q.e, 3)} mm</b>${k ? `: ${fmt(100 * q.e / plan[k - 1].e, 1)}% of the round before, the factor g = ${fmt(g, 3)} from the card` : ""}.`, u => { T.M2.tilt = q.a2 + (q.b2 - q.a2) * ez(u); }));
        });
        segs.push(seg(4500, `<b>From round 1 to round 4</b> the error on iris 1 fell from ${fmt(plan[0].e, 3)} to ${fmt(plan[3].e, 4)} mm, ${fmt(100 * plan[3].e / plan[0].e, 1)}% = g³ = ${fmt(100 * g ** 3, 1)}%: every round multiplies it by g. (Round 1 starts from the raw misalignment, so g counts from there on.)`, () => {}));
        play("walking the beam", segs, saved, main.querySelectorAll(".fpanel")[0]);
      }
      function demoCollimate() {
        const saved = snap(); alignFor(2);
        const base = P("L1").x + P("L1").f + P("L2").f;
        const segs = [
          seg(3500, "<b>L2 stands 5 mm too close to L1:</b> the beam leaves L2 diverging, its wavefront radius R is short, and the fringes are tilted against the red line.", () => { P("L2").x = base - 5; }),
          seg(7000, "<b>Moving L2 back along the rail:</b> R grows and the fringes turn towards the red line, because tan φ = s/(β·R).", u => { P("L2").x = base - 5 + 5 * ez(u); }),
          seg(4000, `<b>At f₁ + f₂ = ${P("L1").f + P("L2").f} mm</b> R is huge and the fringes run parallel to the red line: the beam leaves collimated.`, () => { P("L2").x = base; }),
          seg(5500, "<b>Farther back</b> the beam converges, R changes sign and the fringes tilt the other way.", u => { P("L2").x = base + 5 * ez(u); }),
          seg(3500, "Back to f₁ + f₂: this is the position step 3 asks for.", u => { P("L2").x = base + 5 - 5 * ez(u); })];
        play("collimating with L2", segs, saved, main.querySelectorAll(".fpanel")[2]);
      }
      function demoPinhole() {
        const saved = snap(); alignFor(3);
        const L1 = P("L1"), ph = P("pinhole"), ex = PH.waistAfter(trace(T).hits.L1.qOut, T.lamNm * 1e-6), fx = L1.x + ex.dz;
        ph.x = fx; for (let r = 0; r < 3; r++) { const hh = trace(T).hits.pinhole; if (hh) ph.dy += hh.off; }
        const dy0 = ph.dy, zR = Math.PI * ex.w0 ** 2 / (T.lamNm * 1e-6);
        const segs = [
          seg(3000, `<b>The pinhole stands 1.5 mm before the focus:</b> the beam there is ${fmt(ex.w0 * Math.sqrt(1 + (1.5 / zR) ** 2) * 1000, 0)} µm wide, so the ${fmt(ph.d * 1000, 0)} µm hole passes only a little.`, () => { ph.x = fx - 1.5; }),
          seg(7500, "<b>Moving the stage along the beam:</b> the beam radius at the hole, w<sub>p</sub> = w₀′√(1 + (z/z<sub>R</sub>′)²), shrinks towards w₀′, and the share that passes, T = 1 − exp(−2a²/w<sub>p</sub>²), rises.", u => { ph.x = fx - 1.5 + 1.5 * ez(u); }),
          seg(4000, `<b>In the focus</b> w<sub>p</sub> = w₀′ = ${fmt(ex.w0 * 1000, 1)} µm and T is highest.`, () => { ph.x = fx; }),
          seg(6000, "<b>Sideways,</b> a few micrometres are enough for the hole to slide off the focus and T drops: that is why the stage has micrometre screws.", u => { ph.dy = dy0 + 0.02 * Math.sin(2 * Math.PI * u); })];
        play("the pinhole through the focus", segs, saved, main.querySelectorAll(".fpanel")[1]);
      }
      // the table, with the formula of this step drawn on it and lines from each symbol to its part
      function drawAll() {
        drawTable(cv, T, res, selName, lit, COL);
        const ctx = cv.getContext("2d"), sx = cv.width / T.width, X = x => x * sx, Y = y => cv.height - y * sx, Q = (x, y) => [X(x), Y(y)];
        const role = (t, x, y) => { ctx.fillStyle = "#94a3b8"; ctx.font = "11px -apple-system, sans-serif"; ctx.textAlign = "center"; ctx.fillText(t, X(x), Y(y)); };
        role("steer the beam onto the hole row", 200, 352); role("targets on the hole row", 535, 268);
        const L1 = P("L1"), L2 = P("L2"), ph = P("pinhole"), at = { laser: Q(T.laser.x - 35, T.laser.y), M2: Q(T.M2.x, T.M2.y), i2: Q(P("iris 2").x, 300), L1: Q(L1.x, 300 + L1.dy), L2: Q(L2.x, 300 + L2.dy), ph: Q(ph.x, 300), sh: Q(P("shear plate").x, 300), cam: Q(855, 300) };
        const H = res.hits, lam = T.lamNm * 1e-6, wf = lam * L1.f / (Math.PI * T.w0), Tc = H.pinhole ? H.pinhole.T : NaN;
        const FORM = [
          { title: "STEP 1 · one click on a mirror", lines: [{ tpl: "{dx} = 2 · {d} · {D} = 2 × 0.175 mrad × " + (P("iris 2").x - T.M2.x) + " mm = " + fmt(2 * 0.01 * D2R * (P("iris 2").x - T.M2.x), 2) + " mm", syms: { dx: { t: "Δx", c: COL["iris 2"], to: at.i2 }, d: { t: "δ", c: COL.M2, to: at.M2 }, D: { t: "D", c: COL["iris 2"] } } },
            { tpl: "each round M1 → iris 1, M2 → iris 2 leaves g = 0.555 of the error", syms: {} }], point: [T.M1.x, T.M1.y, "turn M1, then M2"] },
          { title: "STEP 2 · an off-centre lens tilts the beam", lines: [{ tpl: "{al} = {hh} / {f1} = " + fmt(H.L1 ? Math.abs(H.L1.off) : Math.abs(L1.dy), 2) + " mm / " + L1.f + " mm", syms: { al: { t: "α" }, hh: { t: "h", c: COL.L1, to: at.L1 }, f1: { t: "f₁", c: COL.L1 } } }], point: [L1.x, 300, "move L1 sideways"] },
          { title: "STEP 3 · a parallel beam after the telescope", lines: [{ tpl: "{L} = {f1} + {f2} = " + (L1.f + L2.f) + " mm   (now " + fmt(L2.x - L1.x, 1) + " mm)", syms: { L: { t: "L" }, f1: { t: "f₁", c: COL.L1, to: at.L1 }, f2: { t: "f₂", c: COL.L2, to: at.L2 } } },
            { tpl: "{tp} = s / (β · R):  fringes parallel when R = ∞", syms: { tp: { t: "tan φ", c: COL["shear plate"], to: at.sh } } }], point: [L2.x, 300, "move L2 along the rail"] },
          { title: "STEP 4 · the focus and the pinhole", lines: [{ tpl: "{w0} = {lam} · {f1} / (π · {w}) = " + fmt(wf * 1000, 2) + " µm", syms: { w0: { t: "w₀′" }, lam: { t: "λ", c: COL.laser, to: at.laser }, f1: { t: "f₁", c: COL.L1, to: at.L1 }, w: { t: "w", c: COL.laser } } },
            { tpl: "{T} = 1 − exp(−2 {a}² / w₀′²) = " + (isFinite(Tc) ? fmt(100 * Tc, 1) + " %" : "–"), syms: { T: { t: "T" }, a: { t: "a", c: COL.pinhole, to: at.ph } } }], point: [ph.x, 300, "move the pinhole stage"] },
          { title: "STEP 5 · from camera pixels to millimetres", lines: [{ tpl: "{D} = {N} · {p} · {fb} / {fa}", syms: { D: { t: "D" }, N: { t: "N", c: COL.camera, to: at.cam }, p: { t: "3.45 µm", c: COL.camera }, fb: { t: "75", c: COL.camera }, fa: { t: "25", c: COL.camera } } }], point: [845, 300, "read N on the profile"] }];
        const F = FORM[st.step];
        OL.ov.draw(ctx, 14, cv.height - 30, F.lines, { title: F.title, size: 15, anchor: "bl" });
        if (!demoOn) OL.ov.pointer(ctx, X(F.point[0]) - 6, Y(F.point[1]) - 6, F.point[2]);
      }
      let pulseT1 = 0; const pulse1 = () => { drawAll(); pulseT1 = setTimeout(pulse1, 160); }; OL.cleanup.push(() => clearTimeout(pulseT1));
      const HOT = "#fb923c";
      function drawViews() {
        const a = res.hits["iris 1"], b = res.hits["iris 2"], p = res.hits["pinhole"];
        drawTarget(i1, a ? a.off : NaN, a ? a.w : 1, 3, "iris 1 (±3 mm)", 1.0);
        drawTarget(i2, b ? b.off : NaN, b ? Math.min(b.w, 3) : 1, 3, "iris 2 (±3 mm)", 1.0, (c, sc, cx) => {
          if (!vz.has("dx") || !b) return;                   // one fine click on M2 moves the spot by 2δ·D
          const dx = 2 * 0.01 * D2R * (P("iris 2").x - T.M2.x), x0 = cx + b.off * sc, L = Math.max(14, dx * sc);
          c.save(); c.strokeStyle = HOT; c.fillStyle = HOT; c.lineWidth = 3; c.shadowColor = HOT; c.shadowBlur = 8; c.beginPath(); c.moveTo(x0, cx - 26); c.lineTo(x0 + L, cx - 26); c.stroke();
          c.beginPath(); c.moveTo(x0 + L + 6, cx - 26); c.lineTo(x0 + L, cx - 30); c.lineTo(x0 + L, cx - 22); c.fill(); c.font = "bold 11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(`one click: ${fmt(dx, 2)} mm`, cx, cx - 34); c.restore();
        });
        drawTarget(ph, p ? p.off : NaN, p ? p.w : 0.01, 0.06, `pinhole ±60 µm · ${p ? fmt(100 * p.T, 1) + "%" : "not in"}`, P("pinhole").d, (c, sc, cx) => {
          const ring = (x, r, col, dash, label, ly) => { c.save(); c.strokeStyle = col; c.lineWidth = 2.5; c.shadowColor = col; c.shadowBlur = 8; if (dash) c.setLineDash([4, 3]); c.beginPath(); c.arc(x, cx, Math.max(2, r * sc), 0, 2 * Math.PI); c.stroke(); c.restore(); if (label) { c.fillStyle = col; c.font = "bold 11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(label, cx, ly); } };
          if (vz.has("a")) ring(cx, P("pinhole").d / 2, HOT, false, `a = ${fmt(P("pinhole").d * 500, 0)} µm`, 26);
          if (vz.has("wp") && p) ring(cx + p.off * sc, p.w, "#facc15", true, `w_p = ${fmt(p.w * 1000, 1)} µm`, 40);
          if (vz.has("w0p")) { const wf = (T.lamNm * 1e-6) * P("L1").f / (Math.PI * T.w0); ring(cx, wf, "#38bdf8", true, `w₀′ = ${fmt(wf * 1000, 1)} µm`, 54); }
          const ao = fb.list.focus.asked.optimal;
          if (vz.has("dpin") && ao && ao.shown) { const dp = 1.3 * (T.lamNm * 1e-6) * P("L1").f / T.w0; ring(cx, dp / 2, "#f472b6", true, `d_pin = ${fmt(dp * 1000, 1)} µm`, 68); }
        });
        // shear plate fringes and the camera profile
        const sh = res.hits["shear plate"], sc = shv.getContext("2d"), n = shv.width, im = sc.createImageData(n, n), k = 2 * Math.PI / (T.lamNm * 1e-6);
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
          const X = (x - n / 2) / n * 6, Y = (y - n / 2) / n * 6, R = sh ? sh.R : Infinity;
          const v = !sh || Math.hypot(X, Y) > 2.8 ? 40 : Math.round(127 + 127 * Math.cos((isFinite(R) ? k * 2 * X / R : 0) + k * 2 * 150e-6 * Y)), i = 4 * (y * n + x);
          im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255;
        }
        sc.putImageData(im, 0, 0); sc.strokeStyle = "#ef4444"; sc.beginPath(); sc.moveTo(0, n / 2); sc.lineTo(n, n / 2); sc.stroke();
        sc.fillStyle = "#e5e7eb"; sc.font = "13px -apple-system, sans-serif"; sc.fillText(sh ? "shear plate" : "shear plate (step 3)", 8, 18);
        if (vz.has("phi") && sh) {                            // the fringe direction against the red line
          const slope = isFinite(sh.R) ? -(2 / 3e-4) / sh.R : 0, ang = Math.atan(slope), L = 120;
          sc.save(); sc.strokeStyle = HOT; sc.lineWidth = 3; sc.shadowColor = HOT; sc.shadowBlur = 8; sc.beginPath(); sc.moveTo(n / 2 - L * Math.cos(ang), n / 2 - L * Math.sin(ang)); sc.lineTo(n / 2 + L * Math.cos(ang), n / 2 + L * Math.sin(ang)); sc.stroke();
          sc.beginPath(); sc.arc(n / 2, n / 2, 50, Math.min(0, ang), Math.max(0, ang)); sc.stroke(); sc.restore();
          sc.fillStyle = HOT; sc.font = "bold 14px -apple-system, sans-serif"; sc.fillText(`φ = ${fmt(Math.abs(ang) / D2R, 1)}°`, n / 2 + 56, n / 2 + (ang > 0 ? 24 : -14));
        }
        const cam = res.hits["camera"], cc = camv.getContext("2d"); cc.clearRect(0, 0, 220, 150); cc.fillStyle = "#111827"; cc.fillRect(0, 0, 220, 150);
        if (cam) {
          const wCam = cam.w / 3, pxSz = 0.00345, wPx = wCam / pxSz;     // through the 3x compressor, in camera pixels
          cc.strokeStyle = "#4ade80"; cc.beginPath();
          for (let i = 0; i <= 200; i++) { const xp = (i - 100) * Math.max(4, wPx * 2.2) / 100, I = Math.exp(-2 * xp * xp / (wPx * wPx)); const X = 10 + i, Y = 130 - I * 105; i ? cc.lineTo(X, Y) : cc.moveTo(X, Y); }
          cc.stroke(); cc.strokeStyle = "#fbbf24"; cc.setLineDash([3, 3]); const e2 = 130 - Math.exp(-2) * 105; cc.beginPath(); cc.moveTo(10, e2); cc.lineTo(210, e2); cc.stroke(); cc.setLineDash([]);
          const scalePx = Math.max(4, wPx * 2.2) / 100;
          cc.fillStyle = "#e5e7eb"; cc.font = "11px -apple-system, sans-serif"; cc.fillText("camera profile; dashed = 1/e²", 6, 13);
          // ticks every 100 camera pixels from the middle, so you can read where the profile crosses the dashed line
          for (let k = -10; k <= 10; k++) { const X = 110 + k * 100 / scalePx; if (X < 10 || X > 210) continue; cc.fillStyle = "#9ca3af"; cc.fillRect(X, 130, 1, 5); if (k % 2 === 0 || 100 / scalePx > 30) cc.fillText(String(k * 100), X - 8, 145); }
          if (vz.has("N")) {                                  // the width N you read: between the two crossings of the dashed line
            const xa = 110 - wPx / scalePx, xb = 110 + wPx / scalePx;
            cc.save(); cc.strokeStyle = HOT; cc.fillStyle = HOT; cc.lineWidth = 2.5; cc.shadowColor = HOT; cc.shadowBlur = 8; cc.beginPath(); cc.moveTo(xa, e2 - 10); cc.lineTo(xa, e2 + 6); cc.moveTo(xb, e2 - 10); cc.lineTo(xb, e2 + 6); cc.moveTo(xa, e2 - 4); cc.lineTo(xb, e2 - 4); cc.stroke(); cc.restore();
            cc.fillStyle = HOT; cc.font = "bold 11px -apple-system, sans-serif"; cc.textAlign = "center"; cc.fillText(st.done[4] ? `N = ${fmt(2 * wPx, 0)} px` : "N: read this width", 110, e2 - 14); cc.textAlign = "left";
          }
        }
      }
      function update() {
        const vis = new Set(steps[st.step].show); for (const c of T.parts) if (["L1", "L2", "pinhole", "shear plate"].includes(c.name)) c.off = !vis.has(c.name);
        res = trace(T);
        st.done = st.done || steps.map(() => false);
        if (!demoOn && steps[st.step].ok()) st.done[st.step] = true;
        drawAll();
        drawViews();
        knobPanel();
        // the step card
        const s = steps[st.step];
        stepBox.innerHTML = "";
        stepBox.append(h("h3", {}, s.title), ...(s.guide ? [["What happens", s.guide.what], ["Why", s.guide.why], ["Do this", s.guide.doit], ["You will see", s.guide.see]].map(([k, v]) => h("div", { class: "guide-row" }, h("div", { class: "guide-k" }, k), h("div", { class: "guide-v", html: v }))) : s.text.map(t => h("p", {}, t))));
        if (st.step === 4) { const inp = h("input", { type: "number", step: "0.01", style: "width:90px", value: st.measured || "" }); inp.addEventListener("change", () => { st.measured = parseFloat(inp.value) || 0; update(); }); stepBox.append(h("div", { class: "controls" }, h("span", {}, "your beam diameter (1/e², mm): "), inp)); }
        stepBox.append(h("div", { class: "controls" },
          h("button", { class: "btn", onclick: () => { if (st.step > 0) { st.step--; update(); } } }, "◀ previous step"),
          h("span", { class: st.done[st.step] ? "okc" : "noc" }, st.done[st.step] ? "✓ done" : "not yet"),
          h("button", { class: "btn", onclick: () => { if (st.step < steps.length - 1) { st.step++; update(); } } }, "next step ▶")));
        g.update();
        fb.select(selName); fb.render(cardsT1());
      }
      update(); pulse1();
      OL.test = { T, P, get res() { return res; }, get lit() { return lit; }, get vz() { return vz; }, demoWalk, demoCollimate, demoPinhole, st, steps, update, fb, cards: () => cardsT1(), select: n => { selName = n; } };
    } });
})();
