// Glycobiology Lab, module G10: putting a handle on a glycan - metabolic labeling with Ac4ManNAz, copper-free click chemistry with a
// DBCO-DNA strand, and what DNA-PAINT then counts (following the protocol of the glycan atlassing paper, Nat Nanotechnol 2026).
// Sources: Essentials ch. 50; Gilormini et al. 2018; Gordon et al. 2012 (measured cyclooctyne rate constants); Möckl et al. 2019;
// Jungmann et al. 2016 (k_on = 1.78 × 10⁶ M⁻¹s⁻¹ on cell surfaces); Joseph, Yurekli et al. 2026 (50 µM Ac4ManNAz 72 h, 50 µM DBCO 2 h).
// Model, three steps that multiply:
//   1. metabolic: the azido sugar competes with natural ManNAc for the CMP-sialic acid pool, φ = u/(u + K) with u = dose × esterase
//      activity; the surface follows its own turnover, F(t) = φ(1 − e^(−t/τ)). K and τ are model values.
//   2. click: the DBCO reagent is in vast excess over the surface azides, so the reaction is pseudo-first-order and the clicked
//      share is 1 − e^(−k c t) with k measured for each cyclooctyne (Gordon et al. 2012).
//   3. detection: each clicked site carries one docking strand; imager strands bind at ξ = k_on·c, so blinks per site in time T are
//      Poisson with mean ξT, and qPAINT divides the counted blinks by ξT. Sites closer than the localization precision merge.
// Consequence for your analysis: labeling only a fraction f of sites lowers the measured density to fρ, so the mean nearest-neighbour
// distance grows as 1/(2√(fρ)) = NND_true/√f (module G7 has the same formula).
const LAB = (() => {
  const ALKYNES = {
    oct: { name: "cyclooctyne (Oct)", short: "Oct", k: 2.4e-3, col: "#94a3b8" },
    mofo: { name: "monofluorinated cyclooctyne (MOFO)", short: "MOFO", k: 4.3e-3, col: "#60a5fa" },
    difo: { name: "difluorinated cyclooctyne (DIFO)", short: "DIFO", k: 7.6e-2, col: "#0891b2" },
    dbco: { name: "dibenzocyclooctyne (DBCO-type, oxime-substituted)", short: "DBCO", k: 6.3e-2, col: "#7c3aed" },
    barac: { name: "biarylazacyclooctynone (BARAC)", short: "BARAC", k: 9e-1, col: "#b45309" } };
  const DEF = { K: 30, est: 1, tau: 20, kon: 1.78e6, prec: 12 };
  /* your docking strands carry several copies of the binding sequence (R6 is 5 × R6), and each copy is visited independently */
  const PROTOCOL = { dose: 50, hours: 72, dbco: 50, clickH: 2, imager: 0.25, acq: 33.3, reps: 5 };
  const phi = (dose, P = DEF) => { const u = dose * P.est; return u / (u + P.K); };
  const surfaceAzide = (dose, hours, P = DEF) => phi(dose, P) * (1 - Math.exp(-hours / P.tau));
  const clicked = (k, cUM, hours) => 1 - Math.exp(-k * cUM * 1e-6 * hours * 3600);
  const kOf = S => S.k != null ? S.k : ALKYNES[S.alkyne].k;
  function budget(S, P = DEF) {
    const az = surfaceAzide(S.dose, S.hours, P), cl = clicked(kOf(S), S.dbco, S.clickH);
    return { azide: az, click: cl, label: az * cl };
  }
  const influx = (cNM, P = DEF, reps = 1) => reps * P.kon * cNM * 1e-9;
  const blinkMean = (cNM, acqMin, P = DEF, reps = 1) => influx(cNM, P, reps) * acqMin * 60;
  const nnd = rho => 1 / (2 * Math.sqrt(rho));
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let z = Math.imul(seed ^ seed >>> 15, 1 | seed); z = z + Math.imul(z ^ z >>> 7, 61 | z) ^ z; return ((z ^ z >>> 14) >>> 0) / 4294967296; };
  const poisson = (lam, rnd) => { if (lam > 30) { let x; do { x = Math.round(lam + Math.sqrt(lam) * Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())); } while (x < 0); return x; } const L = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= rnd(); } while (p > L); return k - 1; };
  // a patch of membrane: true sites at random (complete spatial randomness), a share f of them labeled
  function patch(W, H, rho, f, rnd) {
    const n = Math.max(1, Math.round(rho * W * H)), all = [], lab = [];
    for (let i = 0; i < n; i++) { const p = [rnd() * W, rnd() * H]; all.push(p); if (rnd() < f) lab.push(p); }
    return { all, lab };
  }
  // mean nearest-neighbour distance. With a box (W, H) the distances wrap around, which removes the edge bias that
  // would otherwise make every measured distance too large in a finite window.
  function meanNND(pts, W, H) {
    if (pts.length < 2) return NaN;
    const wrap = (d, L) => (W && H ? (d > L / 2 ? L - d : d) : d);
    let s = 0;
    for (let i = 0; i < pts.length; i++) { let best = Infinity;
      for (let j = 0; j < pts.length; j++) { if (i === j) continue;
        const dx = wrap(Math.abs(pts[i][0] - pts[j][0]), W), dy = wrap(Math.abs(pts[i][1] - pts[j][1]), H), d = dx * dx + dy * dy;
        if (d < best) best = d; }
      s += Math.sqrt(best); }
    return s / pts.length;
  }
  // labeling each site independently thins a random pattern to another random pattern, so the labeled sites can be drawn
  // directly at density f·ρ: n points in a box chosen to hold about `want` of them.
  function nndPoisson(rhoLab, want, rnd) {
    const n = Math.max(2, Math.round(want)), W = Math.sqrt(n / rhoLab), pts = [];
    for (let i = 0; i < n; i++) pts.push([rnd() * W, rnd() * W]);
    return { pts, W, nnd: meanNND(pts, W, W) };
  }
  // sites closer than the localization precision are counted as one cluster (single-linkage, grid-accelerated)
  function cluster(pts, r) {
    const parent = pts.map((_, i) => i), find = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const grid = new Map(), key = (a, b) => a + "," + b;
    pts.forEach((p, i) => { const k = key(Math.floor(p[0] / r), Math.floor(p[1] / r)); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); });
    pts.forEach((p, i) => { const gx = Math.floor(p[0] / r), gy = Math.floor(p[1] / r);
      for (let a = gx - 1; a <= gx + 1; a++) for (let b = gy - 1; b <= gy + 1; b++) { const L2 = grid.get(key(a, b)); if (!L2) continue;
        for (const j of L2) { if (j <= i) continue; if ((p[0] - pts[j][0]) ** 2 + (p[1] - pts[j][1]) ** 2 <= r * r) { const ri = find(i), rj = find(j); if (ri !== rj) parent[rj] = ri; } } } });
    const seen = new Set(); pts.forEach((_, i) => seen.add(find(i))); return seen.size;
  }
  return { ALKYNES, DEF, PROTOCOL, phi, surfaceAzide, clicked, kOf, budget, influx, blinkMean, nnd, rng, poisson, patch, meanNND, nndPoisson, cluster };
})();
if (typeof module !== "undefined") module.exports = LAB;

if (typeof OL !== "undefined") (() => {
  const h = OL.h, { sel, fmt } = OL.ui, K = OL.tablekit;
  const E50 = "essentials4/ch50.txt", GA = "papers/glycan_atlassing_2026.txt", GO = "labeling/gordon2012.txt", GI = "labeling/gilormini2018.txt", MO = "labeling/mockl2019.txt", JU = "labeling/jungmann2016.txt";
  OL.page({ id: "g10", refs: ["essentials4/ch50.txt", "labeling/gilormini2018.txt", "papers/glycan_atlassing_2026.txt", "labeling/mockl2019.txt", "labeling/gordon2012.txt", "labeling/jungmann2016.txt"], title: "G10 · Labeling a glycan", sub: "Ac4ManNAz, copper-free click, and what DNA-PAINT counts",
    blurb: "Follow your own protocol molecule by molecule: the azido sugar into the cell, onto a sialic acid and to the surface; the DBCO-DNA strand clicked onto it; the imager strands blinking. Then see what the three steps leave you: how many of the real sialic acids you can count, and what that does to the nearest-neighbour distances you measure.",
    build: main => {
      const P = { ...LAB.DEF }, S = { ...LAB.PROTOCOL, alkyne: "dbco", k: LAB.ALKYNES.dbco.k, rho: 2000, seen: new Set(), zoom: false, showAll: true };
      const st = { step: 0, done: [false, false, false, false, false, false] };
      const routeCv = h("canvas", { width: "980", height: "300" }), kinCv = h("canvas", { width: "560", height: "300", style: "cursor:ew-resize" });
      const mechCv = h("canvas", { width: "980", height: "330" }), clickCv = h("canvas", { width: "560", height: "300", style: "cursor:ew-resize" }), budgetCv = h("canvas", { width: "400", height: "300" });
      const patchCv = h("canvas", { width: "600", height: "420", style: "cursor:crosshair" }), countCv = h("canvas", { width: "370", height: "420" });
      const nndCv = h("canvas", { width: "980", height: "330" });
      const stepBox = h("div", { class: "card-step" }), expMsg = h("span", { class: "note" }, "not run yet"), nndMsg = h("span", { class: "note" }, "no titration yet");
      // ------------------------------------------------------------ picture 1: the route from the medium to the surface
      const STAGES = [["medium", "Ac₄ManNAz"], ["cytosol", "ManNAz"], ["pathway", "CMP-SiaNAz"], ["Golgi", "on the glycan"], ["surface", "azide displayed"]];
      function drawRoute(now) {
        const c = routeCv.getContext("2d"), W = 980, H = 300; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        c.fillStyle = "#eff6ff"; c.fillRect(0, 0, W, 64); c.fillStyle = "#1e3a8a"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("culture medium: " + fmt(S.dose, 0) + " µM Ac₄ManNAz, " + fmt(S.hours, 0) + " h", 12, 20);
        c.fillStyle = "#fef9c3"; c.fillRect(0, 64, W, 8);
        c.fillStyle = "#fafaf9"; c.fillRect(0, 72, W, H - 72);
        c.fillStyle = "#fde68a"; c.beginPath(); c.ellipse(560, 196, 150, 54, -0.12, 0, 2 * Math.PI); c.fill(); c.fillStyle = "#92400e"; c.textAlign = "center"; c.fillText("Golgi: sialyltransferases", 560, 258);
        c.fillStyle = "#e0e7ff"; c.beginPath(); c.ellipse(300, 196, 104, 48, 0, 0, 2 * Math.PI); c.fill(); c.fillStyle = "#3730a3"; c.fillText("sialic acid pathway → CMP-SiaNAz", 300, 258);
        const F = LAB.surfaceAzide(S.dose, S.hours, P), ph = LAB.phi(S.dose, P);
        const Lf = CD.frame(c, 0, 0, 15);
        CD.pyranose(Lf, 110, 34, { c1: "OAc", c2: "NHAc′", c3: "OAc", c4: "AcO", c5: "AcOCH₂", c2col: "#1d4ed8" }, { col: "#1e3a8a" });
        c.fillStyle = "#1e3a8a"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("Ac₄ManNAz (the acetyls get it through the membrane)", 110, 58);
        const esterCol = P.est > 0.5 ? "#15803d" : "#b91c1c";
        c.strokeStyle = esterCol; c.fillStyle = esterCol; c.lineWidth = 2; c.beginPath(); c.moveTo(150, 90); c.lineTo(210, 90); c.stroke(); c.beginPath(); c.moveTo(216, 90); c.lineTo(206, 86); c.lineTo(206, 94); c.closePath(); c.fill();
        c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("esterases", 180, 82); c.fillText(fmt(100 * P.est, 0) + " %", 180, 104);
        const Lf2 = CD.frame(c, 0, 0, 14);
        CD.pyranose(Lf2, 120, 150, { c1: "OH", c2: "NHAc′", c3: "OH", c4: "HO", c5: "HOCH₂", c2col: "#1d4ed8" }, { col: "#334155" });
        c.fillStyle = "#334155"; c.fillText("ManNAz", 120, 190);
        for (let i = 0; i < 5; i++) { const t = ((now / 2600 + i / 5) % 1), x = 120 + t * 160, y = 150 + 28 * Math.sin(t * 6); c.fillStyle = "rgba(29,78,216," + (0.25 + 0.5 * Math.sin(Math.PI * t)) + ")"; c.beginPath(); c.arc(x, y, 4, 0, 2 * Math.PI); c.fill(); }
        c.fillStyle = "#334155"; c.textAlign = "center"; c.font = "11px -apple-system, sans-serif";
        c.fillText("competes with natural ManNAc:", 300, 180); c.fillText("φ = dose/(dose + K) = " + fmt(100 * ph, 0) + " % of the CMP pool", 300, 196);
        for (let i = 0; i < 6; i++) { const t = ((now / 2200 + i / 6) % 1), x = 420 + t * 150, y = 196 - 10 * Math.sin(t * 3.1); const az = i / 6 < ph; c.fillStyle = az ? "#1d4ed8" : "#cbd5e1"; c.beginPath(); c.moveTo(x, y - 5); c.lineTo(x + 5, y); c.lineTo(x, y + 5); c.lineTo(x - 5, y); c.closePath(); c.fill(); }
        const mem = 118; c.fillStyle = "#fef3c7"; c.fillRect(620, mem - 10, W - 630, 20); c.strokeStyle = "#a16207"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(620, mem - 10); c.lineTo(W - 10, mem - 10); c.stroke();
        c.fillStyle = "#92400e"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("cell surface", 626, mem + 24);
        const nG = 11; for (let i = 0; i < nG; i++) { const x = 650 + i * 29, isAz = i / nG < F;
          c.strokeStyle = "#64748b"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, mem - 10); c.lineTo(x, mem - 34); c.stroke();
          SNFG.symbol(c, x, mem - 42, "Gal", 9, { lw: 0.7 }); SNFG.symbol(c, x, mem - 56, "Neu5Ac", 10, { lw: 0.8, fill: isAz ? "#1d4ed8" : undefined });
          if (isAz) { c.strokeStyle = "#1d4ed8"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x + 6, mem - 62); c.lineTo(x + 14, mem - 70); c.stroke(); c.fillStyle = "#1d4ed8"; c.font = "9px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("N₃", x + 15, mem - 70); } }
        OL.ov.draw(c, W - 10, H - 8, [
          { tpl: "{F} = {phi} (1 − e^(−t/{tau})) = " + fmt(100 * F, 1) + " % of surface sialic acids carry an azide", syms: { F: { t: "F", c: "#1d4ed8", to: [650, mem - 56] }, phi: { t: "φ", c: "#3730a3", to: [300, 196] }, tau: { t: "τ", c: "#92400e" } } },
          { tpl: "φ = " + fmt(100 * ph, 0) + " %, τ = " + fmt(P.tau, 0) + " h (model values), t = " + fmt(S.hours, 0) + " h", syms: {} }], { anchor: "br", size: 12, dark: false });
      }
      // the time course beside it: drag to set the incubation time
      function drawKin() {
        const c = kinCv.getContext("2d"), W = 560, H = 300, l = 54, r = W - 14, t = 24, b = H - 36; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, b, t, r, "hours in Ac₄ManNAz", "surface sialic acids with an azide");
        const X = hh => l + (r - l) * hh / 120, Y = v => b - (b - t) * v;
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (let hh = 0; hh <= 120; hh += 24) c.fillText(String(hh), X(hh), b + 13); c.textAlign = "right"; for (const v of [0, 0.25, 0.5, 0.75, 1]) c.fillText(fmt(100 * v, 0) + " %", l - 4, Y(v) + 4);
        for (const [d, col, wd] of [[10, "#bfdbfe", 2], [50, "#1d4ed8", 3], [200, "#1e3a8a", 2]]) { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); for (let i = 0; i <= 120; i++) { const hh = i, y = Y(LAB.surfaceAzide(d, hh, P)); i ? c.lineTo(X(hh), y) : c.moveTo(X(hh), y); } c.stroke();
          c.fillStyle = col; c.textAlign = "left"; c.fillText(d + " µM", X(122) - 44, Y(LAB.surfaceAzide(d, 118, P)) - 6); }
        const F = LAB.surfaceAzide(S.dose, S.hours, P);
        c.strokeStyle = "#0f172a"; c.setLineDash([4, 3]); c.lineWidth = 1.4; c.beginPath(); c.moveTo(X(S.hours), t); c.lineTo(X(S.hours), b); c.stroke(); c.setLineDash([]);
        c.fillStyle = "#0f172a"; c.beginPath(); c.arc(X(S.hours), Y(F), 6, 0, 2 * Math.PI); c.fill();
        c.textAlign = "center"; c.font = "12px -apple-system, sans-serif"; c.fillText("your dose " + fmt(S.dose, 0) + " µM, " + fmt(S.hours, 0) + " h → " + fmt(100 * F, 1) + " %", (l + r) / 2, t - 8);
        c.strokeStyle = "#16a34a"; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(X(72), t); c.lineTo(X(72), b); c.stroke(); c.setLineDash([]); c.fillStyle = "#16a34a"; c.textAlign = "left"; c.fillText("the published protocol: 72 h", X(72) + 5, t + 12);
      }
      let kinDrag = false;
      const kinH = e => { const r = kinCv.getBoundingClientRect(), x = (e.clientX - r.left) * 560 / r.width; return Math.max(0, Math.min(120, (x - 54) / (560 - 68) * 120)); };
      kinCv.addEventListener("mousedown", e => { kinDrag = true; S.hours = Math.round(kinH(e)); hoursSl.set(S.hours); update(); });
      // ------------------------------------------------------------ picture 2: the click reaction, drawn as chemistry
      function drawMech() {
        const c = mechCv.getContext("2d"), W = 980, H = 330; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        const F = CD.frame(c, 0, 0, 20), A = LAB.ALKYNES[S.alkyne];
        c.fillStyle = "#0f172a"; c.font = "bold 13px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("strain-promoted azide–alkyne cycloaddition (SPAAC): no copper needed", 14, 22);
        const sia = CD.pyranose(F, 112, 120, { c1: "", c2: "", c3: "OH", c4: "HO", c5: "" }, { col: "#334155" });
        c.fillStyle = "#334155"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("sialic acid on the glycan", 112, 190);
        const nAnchor = [148, 92]; c.fillStyle = "#1d4ed8"; F.label(nAnchor, "N", { col: "#1d4ed8", size: 15 }); F.label([nAnchor[0] + 11, nAnchor[1] + 5], "H", { col: "#1d4ed8", size: 11, clear: false });
        const co = [nAnchor[0] + 22, nAnchor[1] - 12]; F.bond(nAnchor, co, { col: "#1d4ed8", trimA: 8 }); const ox = [co[0], co[1] - 18]; F.bond(co, ox, { col: "#1d4ed8", order: 2, trimB: 6 }); F.label(ox, "O", { col: "#1d4ed8", size: 13 });
        const ch2 = [co[0] + 20, co[1] + 12]; F.bond(co, ch2, { col: "#1d4ed8" });
        const az = CD.azide(F, ch2, { col: "#1d4ed8", dir: [0.86, -0.5] });
        c.fillStyle = "#1d4ed8"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("the azide, carried in on the N-acyl group", 150, 48);
        const dc = CD.dbco(F, 470, 150, { col: A.col });
        c.fillStyle = A.col; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(A.short, 470, 232); c.font = "11px -apple-system, sans-serif"; c.fillText("strained triple bond", 470, 248);
        c.strokeStyle = A.col; c.lineWidth = 2; c.beginPath(); c.moveTo(470, 196); c.lineTo(470, 300); c.stroke();
        c.fillStyle = A.col; c.textAlign = "center"; c.fillText("DNA docking strand R6", 470, 316);
        F.arrow(az.n3, dc.triple[0], { col: "#b45309", h: 0.75 }); F.arrow(dc.triple[1], [az.n1[0] + 6, az.n1[1] - 4], { col: "#b45309", h: -0.75 });
        F.react([640, 150], [730, 150], "k = " + LAB.kOf(S).toExponential(1).replace("e-", " × 10⁻") + " M⁻¹s⁻¹", "no Cu, 37 °C");
        const tri = CD.triazole(F, 810, 132, { col: "#15803d" });
        c.strokeStyle = "#15803d"; c.lineWidth = 2; c.beginPath(); c.moveTo(tri[2][0], tri[2][1]); c.lineTo(tri[2][0] + 26, tri[2][1] + 18); c.stroke();
        c.strokeStyle = "#334155"; c.beginPath(); c.moveTo(tri[0][0], tri[0][1]); c.lineTo(tri[0][0] - 24, tri[0][1] - 14); c.stroke();
        c.fillStyle = "#15803d"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("stable triazole: glycan ── DNA", 820, 210);
        c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("Curved arrows: the two new bonds of the [3+2] cycloaddition. The strain in the eight-membered ring is what makes it go without copper.", 14, H - 10);
      }
      // the clicked fraction against time, for every cyclooctyne with a measured rate constant
      function drawClick() {
        const c = clickCv.getContext("2d"), W = 560, H = 300, l = 54, r = W - 14, t = 24, b = H - 36; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, b, t, r, "hours of click reaction", "azides that reacted");
        const X = hh => l + (r - l) * hh / 12, Y = v => b - (b - t) * v;
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (let hh = 0; hh <= 12; hh += 2) c.fillText(String(hh), X(hh), b + 13); c.textAlign = "right"; for (const v of [0, 0.25, 0.5, 0.75, 1]) c.fillText(fmt(100 * v, 0) + " %", l - 4, Y(v) + 4);
        for (const [k, A] of Object.entries(LAB.ALKYNES)) { const me = k === S.alkyne; c.strokeStyle = A.col; c.globalAlpha = me ? 1 : 0.4; c.lineWidth = me ? 3 : 1.5; c.beginPath();
          const kk = me ? LAB.kOf(S) : A.k;
          for (let i = 0; i <= 120; i++) { const hh = 12 * i / 120, y = Y(LAB.clicked(kk, S.dbco, hh)); i ? c.lineTo(X(hh), y) : c.moveTo(X(hh), y); } c.stroke(); c.globalAlpha = 1;
          c.fillStyle = A.col; c.textAlign = "left"; c.font = (me ? "bold " : "") + "11px -apple-system, sans-serif"; c.fillText(A.short, l + 8, Y(LAB.clicked(kk, S.dbco, 11.5)) - 4); }
        const pc = LAB.clicked(LAB.kOf(S), S.dbco, S.clickH);
        c.strokeStyle = "#0f172a"; c.setLineDash([4, 3]); c.lineWidth = 1.4; c.beginPath(); c.moveTo(X(S.clickH), t); c.lineTo(X(S.clickH), b); c.stroke(); c.setLineDash([]);
        c.fillStyle = "#0f172a"; c.beginPath(); c.arc(X(S.clickH), Y(pc), 6, 0, 2 * Math.PI); c.fill();
        c.textAlign = "center"; c.font = "12px -apple-system, sans-serif"; c.fillText(fmt(S.dbco, 0) + " µM, " + fmt(S.clickH, 1) + " h → " + fmt(100 * pc, 1) + " % of the azides", (l + r) / 2, t - 8);
      }
      let clickDrag = false;
      const clickH2 = e => { const r = clickCv.getBoundingClientRect(), x = (e.clientX - r.left) * 560 / r.width; return Math.max(0.05, Math.min(12, (x - 54) / (560 - 68) * 12)); };
      clickCv.addEventListener("mousedown", e => { clickDrag = true; S.clickH = +kinRound(clickH2(e)); clickSl.set(S.clickH); update(); });
      const kinRound = v => v.toFixed(2);
      // the budget: three steps that multiply
      function drawBudget() {
        const c = budgetCv.getContext("2d"), W = 400, H = 300; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        const B = LAB.budget(S, P), rows = [["sialic acids on the surface", 1, "#0f172a"], ["… carrying an azide", B.azide, "#1d4ed8"], ["… and clicked to a strand", B.label, "#15803d"]];
        c.font = "bold 12px -apple-system, sans-serif"; c.fillStyle = "#0f172a"; c.textAlign = "left"; c.fillText("What is left after each step", 12, 22);
        rows.forEach(([name, v, col], i) => { const y = 48 + i * 62;
          c.font = "12px -apple-system, sans-serif"; c.fillStyle = "#334155"; c.fillText(name, 12, y);
          c.fillStyle = "#e2e8f0"; c.fillRect(12, y + 8, 300, 20); c.fillStyle = col; c.fillRect(12, y + 8, 300 * v, 20);
          c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText(fmt(100 * v, v < 0.1 ? 2 : 1) + " %", 320, y + 23); });
        c.fillStyle = "#475569"; c.font = "11px -apple-system, sans-serif";
        c.fillText("one in " + fmt(1 / Math.max(1e-9, B.label), 0) + " sialic acids ends up with a docking strand", 12, H - 34);
        c.fillText("so a measured density is " + fmt(100 * B.label, 1) + " % of the real one", 12, H - 16);
      }
      // ------------------------------------------------------------ picture 3: the patch, the blinking, the count
      const PW = 600, PH = 420, FIELD = 1000;
      const exp = { on: false, t: 0, pts: null, blinks: null, events: 0, rnd: null, flashes: [] };
      function newPatch() {
        const B = LAB.budget(S, P), rnd = LAB.rng(1234 + Math.round(S.dose) + Math.round(S.hours) + Math.round(100 * S.clickH));
        const pr = LAB.patch(FIELD, FIELD * PH / PW, S.rho / 1e6, B.label, rnd);
        exp.pts = pr; exp.blinks = pr.lab.map(() => 0); exp.events = 0; exp.t = 0; exp.flashes = []; exp.rnd = LAB.rng(99 + pr.lab.length);
        return pr;
      }
      function expTick(dtMin) {
        if (!exp.on || !exp.pts) return;
        const xi = LAB.influx(S.imager, P, S.reps), lam = xi * dtMin * 60;
        for (let i = 0; i < exp.blinks.length; i++) { const n = LAB.poisson(lam, exp.rnd); if (n) { exp.blinks[i] += n; exp.events += n; for (let k = 0; k < Math.min(n, 2); k++) exp.flashes.push({ i, t: 0 }); } }
        exp.t += dtMin;
        if (exp.t >= S.acq) { exp.on = false; expMsg.textContent = "finished: " + exp.events + " blinks from " + exp.blinks.length + " strands in " + fmt(S.acq, 0) + " min"; update(); }
      }
      function drawPatch(now) {
        const c = patchCv.getContext("2d"); c.clearRect(0, 0, PW, PH); c.fillStyle = "#0b1020"; c.fillRect(0, 0, PW, PH);
        if (!exp.pts) return; const sc = PW / FIELD, X = p => p[0] * sc, Y = p => p[1] * sc;
        if (S.showAll) { const step = Math.max(1, Math.ceil(exp.pts.all.length / 2500)); c.fillStyle = "rgba(148,163,184,0.45)";
          for (let i = 0; i < exp.pts.all.length; i += step) { const p = exp.pts.all[i]; c.beginPath(); c.arc(X(p), Y(p), 1.7, 0, 2 * Math.PI); c.fill(); } }
        for (const p of exp.pts.lab) { c.fillStyle = "rgba(34,197,94,0.75)"; c.beginPath(); c.arc(X(p), Y(p), 3, 0, 2 * Math.PI); c.fill(); }
        exp.flashes = exp.flashes.filter(f => now - (f.t0 || (f.t0 = now)) < 420);
        for (const f of exp.flashes) { const p = exp.pts.lab[f.i]; if (!p) continue; const u = (now - f.t0) / 420, r = 7 + 10 * u; c.strokeStyle = `rgba(250,204,21,${1 - u})`; c.lineWidth = 2; c.beginPath(); c.arc(X(p), Y(p), r, 0, 2 * Math.PI); c.stroke();
          c.fillStyle = `rgba(254,240,138,${0.9 * (1 - u)})`; c.beginPath(); c.arc(X(p), Y(p), 4, 0, 2 * Math.PI); c.fill(); }
        c.fillStyle = "#e2e8f0"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "left";
        const shown = Math.min(exp.pts.all.length, 2500);
        c.fillText("1 µm × " + fmt(FIELD * PH / PW / 1000, 2) + " µm patch · grey: sialic acids (" + (shown < exp.pts.all.length ? "a sample of " + exp.pts.all.length : String(exp.pts.all.length)) + ") · green: carries a docking strand (" + exp.pts.lab.length + ")", 10, PH - 26);
        c.fillText("t = " + fmt(exp.t, 1) + " min · blinks " + exp.events, 10, PH - 10);
        c.strokeStyle = "#e2e8f0"; c.lineWidth = 2; c.beginPath(); c.moveTo(PW - 130, 24); c.lineTo(PW - 130 + 200 * sc, 24); c.stroke(); c.textAlign = "center"; c.fillText("200 nm", PW - 130 + 100 * sc, 18);
      }
      function drawCount() {
        const c = countCv.getContext("2d"), W = 370, H = 420; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        if (!exp.pts) { c.fillStyle = "#94a3b8"; c.font = "13px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("press “image this patch”", W / 2, H / 2); return; }
        const xi = LAB.influx(S.imager, P, S.reps), T = Math.max(1e-6, exp.t) * 60, est = exp.events / (xi * T);
        const trueN = exp.pts.all.length, lab = exp.pts.lab.length, res = LAB.cluster(exp.pts.lab, P.prec);
        const rows = [["sialic acids really there", trueN, "#64748b"], ["with a docking strand", lab, "#16a34a"], ["separable at " + P.prec + " nm", res, "#0891b2"], ["qPAINT estimate", isFinite(est) ? Math.round(est) : 0, "#b45309"]];
        const mx = Math.max(1, trueN);
        c.font = "bold 12px -apple-system, sans-serif"; c.fillStyle = "#0f172a"; c.textAlign = "left"; c.fillText("Counting the same patch", 12, 22);
        rows.forEach(([n, v, col], i) => { const y = 44 + i * 54; c.font = "12px -apple-system, sans-serif"; c.fillStyle = "#334155"; c.fillText(n, 12, y);
          c.fillStyle = "#e2e8f0"; c.fillRect(12, y + 8, 250, 18); c.fillStyle = col; c.fillRect(12, y + 8, 250 * Math.min(1, v / mx), 18);
          c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText(String(v), 270, y + 22); });
        const xiT = xi * T, cv = xiT > 0 && lab > 0 ? 1 / Math.sqrt(xiT * lab) : NaN;
        OL.ov.draw(c, 10, 262, [
          { tpl: "{xi} = k_on·c = 1.78×10⁶ × " + fmt(S.imager, 3) + " nM = " + fmt(xi, 3) + " s⁻¹", syms: { xi: { t: "ξ", c: "#b45309" } } },
          { tpl: "blinks per strand in " + fmt(exp.t, 1) + " min = ξT = " + fmt(xiT, 1), syms: {} },
          { tpl: "counting spread ≈ 1/√(ξT·N) = " + (isFinite(cv) ? fmt(100 * cv, 1) + " %" : "–"), syms: {} }], { size: 11.5, dark: false, title: "qPAINT" });
      }
      // ------------------------------------------------------------ picture 4: what incomplete labeling does to nearest-neighbour distances
      const tit = { on: false, i: 0, pts: [], last: 0 };
      const FRACS = [1, 0.7, 0.5, 0.35, 0.25, 0.15, 0.1, 0.07, 0.05, 0.03, 0.02, 0.01];
      function titStep() {
        const f = FRACS[tit.i], rnd = LAB.rng(777 + tit.i * 31), rho = S.rho / 1e6;
        let s = 0, n = 0;
        for (let rep = 0; rep < 3; rep++) { const d = LAB.nndPoisson(rho * f, 500, rnd).nnd; if (isFinite(d)) { s += d; n++; } }
        tit.pts.push({ f, nnd: s / Math.max(1, n) }); tit.i++;
        nndMsg.textContent = "measured " + tit.i + " of " + FRACS.length + " labeling fractions";
        if (tit.i >= FRACS.length) { tit.on = false; nndMsg.textContent = "titration finished: " + FRACS.length + " labeling fractions, 3 patches each"; update(); }
      }
      function drawNND() {
        const c = nndCv.getContext("2d"), W = 980, H = 330, l = 70, r = W - 300, t = 24, b = H - 42; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, b, t, r, "share of sites labeled (log)", "mean nearest-neighbour distance (nm)");
        const rho = S.rho / 1e6, trueN = LAB.nnd(rho), X = f => l + (r - l) * (Math.log10(f) + 2) / 2, Y = d => b - (b - t) * Math.min(1, d / (trueN * 11));
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (const f of [0.01, 0.03, 0.1, 0.3, 1]) c.fillText(100 * f + " %", X(f), b + 14);
        c.textAlign = "right"; for (const d of [0, trueN * 2, trueN * 4, trueN * 6, trueN * 8, trueN * 10]) c.fillText(fmt(d, 0), l - 4, Y(d) + 4);
        c.strokeStyle = "#b45309"; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i <= 120; i++) { const f = Math.pow(10, -2 + 2 * i / 120), y = Y(trueN / Math.sqrt(f)); i ? c.lineTo(X(f), y) : c.moveTo(X(f), y); } c.stroke();
        c.strokeStyle = "#94a3b8"; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(l, Y(trueN)); c.lineTo(r, Y(trueN)); c.stroke(); c.setLineDash([]);
        c.fillStyle = "#64748b"; c.textAlign = "left"; c.fillText("the real nearest-neighbour distance, " + fmt(trueN, 1) + " nm", l + 6, Y(trueN) - 6);
        for (const p of tit.pts) { c.fillStyle = "#1d4ed8"; c.beginPath(); c.arc(X(p.f), Y(p.nnd), 5, 0, 2 * Math.PI); c.fill(); }
        const B = LAB.budget(S, P);
        if (B.label > 0.005) { c.strokeStyle = "#15803d"; c.lineWidth = 2; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(X(B.label), t); c.lineTo(X(B.label), b); c.stroke(); c.setLineDash([]);
          c.fillStyle = "#15803d"; c.textAlign = "center"; c.fillText("your protocol: " + fmt(100 * B.label, 1) + " %", X(B.label), t + 12); }
        c.textAlign = "left"; c.font = "12px -apple-system, sans-serif"; c.fillStyle = "#b45309"; c.fillText("theory: NND/√f", r + 20, t + 16); c.fillStyle = "#1d4ed8"; c.fillText("simulated patches", r + 20, t + 34);
        c.fillStyle = "#334155"; c.font = "11px -apple-system, sans-serif";
        const lines = ["At density ρ the mean nearest-neighbour", "distance of a random pattern is 1/(2√ρ)", "(module G7). Labeling only a share f leaves", "density fρ, so every distance you measure", "is stretched by 1/√f.", "", "At " + fmt(100 * B.label, 1) + " % labeling the measured", "distance is " + fmt(1 / Math.sqrt(Math.max(1e-6, B.label)), 1) + "× the real one."];
        lines.forEach((t2, i) => c.fillText(t2, r + 20, t + 62 + i * 16));
      }
      // ------------------------------------------------------------ steps, cards, controls
      const steps = [
        { title: "Step 1: get the azide onto the sugar", guide: { what: "Ac₄ManNAz is given to the cells; its four acetyl groups let it cross the membrane, esterases take them off, and the sialic acid pathway builds the azido sugar into surface sialic acids.", why: "“the azido monosaccharide N-azidoacetylmannosamine (ManNAz) is converted by cells to N-azidoacetyl Sia (SiaNAz), which is incorporated into sialylated glycans in place of a natural Sia” (Essentials ch. 50).", doit: "Watch picture 1, then drag along the curve beside it to set the incubation time.", see: "The surface fills up over about three turnover times; at 72 h it is nearly at its plateau." }, ok: () => S.hours >= 40 },
        { title: "Step 2: why 72 hours and not 2", guide: { what: "The plateau is set by the dose (competition with natural ManNAc), the climb by how fast the surface glycans turn over.", why: "No matter how much azido sugar you give, the surface can only change as fast as its glycans are replaced.", doit: "Set the dose to 200 µM and ask: does it get there faster? Then shorten the turnover time τ and look again.", see: "A higher dose raises the plateau but not the speed; only a shorter τ makes it fast." }, ok: () => S.seen.has("dose200") && S.seen.has("tau") },
        { title: "Step 3: the click reaction", guide: { what: "A DBCO-DNA strand reacts with the azide: a strained alkyne and an azide make a triazole, with no copper catalyst.", why: "The atlassing paper: “The strain-promoted azide–alkyne cycloaddition reaction proceeds rapidly under physiological conditions… without the need for potentially cytotoxic copper catalysis.” How far it goes is k·c·t.", doit: "Read the mechanism in picture 2, then drag the time in the plot beside it; switch the cyclooctyne.", see: "Oct barely reacts; BARAC, the fastest reported cyclooctyne, goes much further in the same two hours." }, ok: () => S.seen.has("alkyne:barac") && S.seen.has("alkyne:oct") },
        { title: "Step 4: multiply the three steps", guide: { what: "The budget panel multiplies: sialic acids → carrying an azide → clicked to a strand.", why: "Each step keeps only a share, and the product is the fraction of real sialic acids you can ever see.", doit: "Put your own protocol back (50 µM, 72 h, 50 µM DBCO, 2 h) and read the bottom line.", see: "A number far below 100 %: one docking strand per many sialic acids." }, ok: () => Math.abs(S.dose - 50) < 1 && Math.abs(S.hours - 72) < 1 && Math.abs(S.clickH - 2) < 0.2 && S.seen.has("budget") },
        { title: "Step 5: image the patch", guide: { what: "Picture 3 lays the labeled sites on a 1 µm patch and lets the imager strands blink: ξ = k_on·c with k_on = 1.78 × 10⁶ M⁻¹s⁻¹ measured on cell surfaces (Jungmann et al. 2016).", why: "qPAINT turns blinks into a number of docking strands; that number is not the number of glycans.", doit: "Press “image this patch” and watch the counts fill in.", see: "The qPAINT estimate matches the docking strands, not the sialic acids; two strands closer than the precision merge." }, ok: () => exp.pts && exp.t >= 2 },
        { title: "Step 6: what it does to your distances", guide: { what: "Picture 4 measures the mean nearest-neighbour distance of the labeled sites at twelve labeling fractions.", why: "The real pattern has 1/(2√ρ); labeling a share f leaves density fρ, so the distances you measure are stretched by 1/√f.", doit: "Press “run the titration” and compare the points with the curve.", see: "The points sit on NND/√f: at 10 % labeling every distance looks about three times too large." }, ok: () => tit.pts.length >= FRACS.length },
      ];
      const chips = OL.formulas.chips(steps, st, k => { st.step = k; update(); });
      const fb = OL.formulas.boards({ colors: {}, onLight: () => {}, onPick: () => {}, onChange: () => update() }, { route: ["moe", "plateau", "turnover"], click: ["spaac", "rate", "budget"], paint: ["xi", "count"], nnd: ["stretch", "caveat"] });
      function cards() {
        const B = LAB.budget(S, P), A = LAB.ALKYNES[S.alkyne], xi = LAB.influx(S.imager, P, S.reps), rho = S.rho / 1e6;
        return [
          { id: "moe", steps: [0], title: "Metabolic oligosaccharide engineering", lhs: "moe", rhs: "Ac₄ManNAz → (esterases) ManNAz → CMP-SiaNAz → sialic acid on the surface", terms: { moe: { sym: "the route" } }, result: fmt(100 * B.azide, 1) + " % of surface sialic acids carry an azide",
            quotes: [{ src: "essentials4/ch50.txt", text: "For example, the azido monosaccharide N-azidoacetylmannosamine (ManNAz) is converted by cells to N-azidoacetyl Sia (SiaNAz), which is incorporated into sialylated glycans in place of a natural Sia.", cite: "Essentials ch. 50" }, { src: "essentials4/ch50.txt", text: "The azido group can then be selectively reacted with phosphine or alkyne reagents (Chapter 53) that introduce a fluorescent dye or an affinity probe such as biotin, thereby enabling detection of Sia in cells.", cite: "Essentials ch. 50" }, { src: "labeling/gilormini2018.txt", text: "a strategy which consists in the use of modified sugar analogs which are taken up into the cells, metabolized, incorporated into glycoconjugates, and finally detected in a specific manner", cite: "Gilormini et al. 2018" }, { src: "labeling/gilormini2018.txt", text: "Intracellular ManNAc can then enter the sialic acid biosynthetic pathway for the production of CMP-sialic acid.", cite: "Gilormini et al. 2018" }, { src: "papers/glycan_atlassing_2026.txt", text: "Simultaneously, metabolic oligosaccharide engineering was applied by incorporating N-azidoacetylmannosamine (Ac4ManNAz) into cell-surface sialic acid residues.", cite: "the glycan atlassing paper (Nat Nanotechnol 2026)" }] },
          { id: "plateau", steps: [0, 1], title: "How high it can go: competition", lhs: "phi", rhs: "{u} / ({u} + {K})", terms: { phi: { sym: "φ" }, u: { sym: "dose × esterase", val: fmt(S.dose * P.est, 1) + " µM", how: "the azido sugar that actually gets in" }, K: { sym: "K", val: P.K + " µM", how: "where the natural pool wins half the time (a model value)" } }, result: fmt(100 * LAB.phi(S.dose, P), 1) + " % of the CMP-sialic acid pool",
            ask: { label: "With K = 30 µM and full esterase activity, what share of the pool is azido at a dose of 50 µM (in %)?", answer: 100 * 50 / 80, unit: "%", tol: 0.02 } },
          { id: "turnover", steps: [1], title: "How fast it gets there: turnover", lhs: "F", rhs: "{phi} (1 − e<sup>−t/{tau}</sup>)", terms: { F: { sym: "F(t)" }, phi: { sym: "φ", val: fmt(LAB.phi(S.dose, P), 3), card: "plateau" }, tau: { sym: "τ", val: P.tau + " h", how: "time constant of surface glycan turnover (a model value)" } }, result: fmt(100 * B.azide, 1) + " % after " + fmt(S.hours, 0) + " h",
            ask: { label: "With τ = 20 h, how many hours until the surface is at 95 % of its plateau?", answer: 20 * Math.log(20), unit: "h", tol: 0.03 },
            deriv: ["Why the dose does not make it faster", ["Old glycans leave at a rate 1/τ and new ones arrive carrying the current pool mix φ: dF/dt = (φ − F)/τ.", "The solution F(t) = φ(1 − e<sup>−t/τ</sup>) climbs with the time constant τ whatever φ is.", "So the dose sets the height and the turnover sets the speed, which is why protocols incubate for days: 72 h is 3.6 τ at τ = 20 h, giving 97 % of the plateau."]],
            quotes: [{ src: "papers/glycan_atlassing_2026.txt", text: "the cell culture medium is supplemented with 50 µM of Ac4ManNAz and incubated for 72 h", cite: "the glycan atlassing paper (Nat Nanotechnol 2026), Methods" }] },
          { id: "spaac", steps: [2], title: "The copper-free click reaction", lhs: "spaac", rhs: "azide + strained alkyne → 1,2,3-triazole", terms: { spaac: { sym: "SPAAC" } }, result: "with " + A.short + ": " + fmt(100 * B.click, 2) + " % of the azides in " + fmt(S.clickH, 1) + " h",
            quotes: [{ src: "papers/glycan_atlassing_2026.txt", text: "The metabolically labelled sialic acids were conjugated with DNA-barcoded dibenzocyclooctyne (DBCO) via copper-free click chemistry.", cite: "the glycan atlassing paper (Nat Nanotechnol 2026)" }, { src: "papers/glycan_atlassing_2026.txt", text: "The strain-promoted azide–alkyne cycloaddition reaction proceeds rapidly under physiological conditions, forming stable triazole linkages between the azido-modified glycans and DBCO without the need for potentially cytotoxic copper catalysis", cite: "the glycan atlassing paper (Nat Nanotechnol 2026)" }, { src: "papers/glycan_atlassing_2026.txt", text: "refreshed with standard growth medium supplemented containing 50 µM of DBCO conjugated to docking strand R6 for 2 h in the incubator to facilitate the click reaction", cite: "the glycan atlassing paper (Nat Nanotechnol 2026), Methods" }, { src: "labeling/mockl2019.txt", text: "We combine metabolic labeling, bioorthogonal chemistry, and super-resolution localization microscopy to image two constituents of cell-surface glycans, N-acetylgalactosamine (GalNAc) and sialic acid, with 10-20 nm precision in 2D and 3D.", cite: "Möckl et al. 2019" }] },
          { id: "rate", steps: [2, 3], title: "How far the click goes", lhs: "pc", rhs: "1 − e<sup>−{k}{c}{t}</sup>", terms: { pc: { sym: "clicked share" }, k: { sym: "k", val: LAB.kOf(S).toExponential(1) + " M⁻¹s⁻¹", how: Math.abs(LAB.kOf(S) - A.k) < 1e-9 ? "measured second-order rate constant of " + A.short + " with an azide (Gordon et al. 2012); reagents of the same class differ, so you can set it" : "your own value; " + A.short + " itself was measured at " + A.k.toExponential(1) + " M⁻¹s⁻¹ (Gordon et al. 2012)" }, c: { sym: "c", val: fmt(S.dbco, 0) + " µM", how: "DBCO-DNA in the medium, in vast excess over the surface azides, so the reaction is pseudo-first-order" }, t: { sym: "t", val: fmt(S.clickH, 2) + " h", how: "time in the incubator" } }, result: fmt(100 * B.click, 2) + " %",
            ask: { label: "Rate 6.3 × 10⁻² M⁻¹s⁻¹, 50 µM reagent, 2 h: what share of azides has reacted (in %)?", answer: 100 * (1 - Math.exp(-6.3e-2 * 50e-6 * 7200)), unit: "%", tol: 0.05 },
            deriv: ["Why it is pseudo-first-order", ["The true law is second order: d[azide]/dt = −k[azide][DBCO].", "The surface azides are a vanishing amount next to 50 µM of reagent, so [DBCO] stays constant and the law collapses to d[azide]/dt = −(kc)[azide].", "Then the share that has reacted after time t is 1 − e<sup>−kct</sup>; doubling the concentration does the same as doubling the time."]],
            quotes: [{ src: "labeling/gordon2012.txt", text: "Cyclooctyne 1 (also called “Oct”, Figure 1b), the first cyclooctyne developed specifically as a bioorthogonal reagent, displays a second-order rate constant of 2.4 × 10–3 M–1 s–1 for the reaction with benzyl azide.", cite: "Gordon et al. 2012" }, { src: "labeling/gordon2012.txt", text: "Monofluorinated cyclooctyne (MOFO, 2) displays a second-order rate constant of 4.3 × 10–3 M–1 s–1, whereas difluorinated cyclooctyne (DIFO, 3) reacts with a rate constant of 7.6 × 10–2 M–1 s–1", cite: "Gordon et al. 2012" }, { src: "labeling/gordon2012.txt", text: "we focused on biarylazacyclooctynone (BARAC) because it reacts with azides faster than any other reported cyclooctyne", cite: "Gordon et al. 2012" }, { src: "labeling/gordon2012.txt", text: "Accordingly, BARAC exhibits a second-order rate constant that is an order of magnitude greater than that of compound 24", cite: "Gordon et al. 2012, k = 9 × 10⁻¹ against 6.3 × 10⁻² M⁻¹s⁻¹ for the dibenzocyclooctyne" }] },
          { id: "budget", steps: [3], title: "The three steps multiply", lhs: "f", rhs: "{az} × {cl}", terms: { f: { sym: "f" }, az: { sym: "azide share", val: fmt(B.azide, 3), card: "turnover" }, cl: { sym: "clicked share", val: fmt(B.click, 4), card: "rate" } }, result: fmt(100 * B.label, 2) + " % of sialic acids carry a docking strand (1 in " + fmt(1 / Math.max(1e-9, B.label), 0) + ")",
            note: "This is why a DNA-PAINT map of glycans is a map of labels. It does not stop you comparing cells with the same protocol, but it does stop you reading an absolute glycan density off the image." },
          { id: "xi", steps: [4], title: "How often one strand blinks", lhs: "xi", rhs: "{m} × {kon} × {ci}", terms: { xi: { sym: "ξ" }, kon: { sym: "k<sub>on</sub>", val: "1.78 × 10⁶ M⁻¹s⁻¹", how: "measured on cell surfaces by Jungmann et al. 2016" }, ci: { sym: "c<sub>i</sub>", val: fmt(S.imager, 3) + " nM", how: "imager strand concentration; the atlassing paper used 0.075 to 0.5 nM" }, m: { sym: "m", val: String(S.reps), how: "copies of the binding sequence on one docking strand; the R6 strand carries 5" } }, result: fmt(xi, 3) + " binding events per second per strand (one every " + fmt(1 / xi, 0) + " s)",
            ask: { label: "k_on = 1.78 × 10⁶ M⁻¹s⁻¹ and 0.25 nM imager: how many seconds between blinks on one docking strand?", answer: 1 / (1.78e6 * 0.25e-9), unit: "s", tol: 0.03 },
            quotes: [{ src: "labeling/jungmann2016.txt", text: "τ b is linked to k off via: τ b = k off −1 and τ d is linked to the influx rate of imager strands ξ = k on · c i by τ d = (k on · c i ) −1 = ξ −1 , where c i is the imager strand concentration.", cite: "Jungmann et al. 2016" }, { src: "labeling/jungmann2016.txt", text: "resulting in an association rate of k on =1.78 · 10 6 (Ms) −1 under these imaging conditions", cite: "Jungmann et al. 2016" }, { src: "papers/glycan_atlassing_2026.txt", text: "the optimal imager concentration to achieve sparse blinking ranged from 0.075 to 0.5 nM", cite: "the glycan atlassing paper (Nat Nanotechnol 2026), Methods" }] },
          { id: "count", steps: [4], title: "What qPAINT counts", lhs: "N", rhs: "blinks / (ξ T)", terms: { N: { sym: "N̂" } }, result: exp.pts ? "docking strands " + exp.pts.lab.length + ", qPAINT estimate " + (exp.t > 0 ? Math.round(exp.events / (xi * exp.t * 60)) : 0) + ", sialic acids really there " + exp.pts.all.length : "image a patch first",
            sim: exp.pts && exp.t > 1 ? { what: "the qPAINT estimate against the strands that are there", val: Math.round(exp.events / (xi * exp.t * 60)) + " vs " + exp.pts.lab.length, agree: Math.abs(exp.events / (xi * exp.t * 60) - exp.pts.lab.length) < 0.25 * exp.pts.lab.length + 2, why: "blinks are Poisson, so the estimate scatters by about 1/√(ξT·N)" } : undefined,
            quotes: [{ src: "papers/glycan_atlassing_2026.txt", text: "clustering is performed to group multiple localizations arising from the repeated interaction between imager strands and a single docking strand", cite: "the glycan atlassing paper (Nat Nanotechnol 2026)" }] },
          { id: "stretch", steps: [5], title: "Incomplete labeling stretches every distance", lhs: "d", rhs: "1 / (2√({f}{rho})) = NND<sub>true</sub> / √{f}", terms: { d: { sym: "measured NND" }, f: { sym: "f", val: fmt(B.label, 4), card: "budget" }, rho: { sym: "ρ", val: fmt(S.rho, 0) + " /µm²", how: "true density of sialic acids in the patch (you set it)" } }, result: "true " + fmt(LAB.nnd(rho), 1) + " nm → measured " + fmt(LAB.nnd(rho * Math.max(1e-9, B.label)), 1) + " nm (" + fmt(1 / Math.sqrt(Math.max(1e-9, B.label)), 1) + "× too large)",
            ask: { label: "You label 25 % of the sites. By what factor is the mean nearest-neighbour distance you measure too large?", answer: 2, unit: "×", tol: 0.02 },
            deriv: ["Where the square root comes from", ["For a random (Poisson) pattern of density ρ the mean nearest-neighbour distance is 1/(2√ρ) — the formula you tested in module G7.", "Labeling each site independently with probability f thins a Poisson pattern to another Poisson pattern of density fρ.", "So the measured mean is 1/(2√(fρ)) = NND<sub>true</sub>/√f: at 25 % labeling, twice too large; at 1 %, ten times.", "This is why your nearest-neighbour comparisons must keep the labeling protocol identical between conditions."]] },
          { id: "caveat", steps: [5], title: "What this does not tell you", lhs: "cav", rhs: "a label map, read with care", terms: { cav: { sym: "caveats" } }, result: "same protocol between conditions; no absolute densities",
            quotes: [{ src: "essentials4/ch50.txt", text: "However, such chemical modifications may change the biosynthesis and/or biology of glycans, creating some uncertainty about the observed results", cite: "Essentials ch. 50" }, { src: "papers/glycan_atlassing_2026.txt", text: "in the absence of azido groups, the unspecific", cite: "the glycan atlassing paper (Nat Nanotechnol 2026), on the background of DBCO-DNA" }, { src: "labeling/mockl2019.txt", text: "Note that by diffraction-limited confocal imaging, lipid-azide-derived labeling is indistinguishable in its membrane-localized pattern from GalNAz or Sia labeling.", cite: "Möckl et al. 2019, why a control matters" }] },
        ];
      }
      const PN = OL.formulas.panel;
      const doseSl = OL.slider("Ac₄ManNAz dose (µM)", 1, 400, 0, S.dose, v => { S.dose = v; if (v >= 180) S.seen.add("dose200"); update(); }, { log: true, fmt: v => v.toFixed(0) });
      const hoursSl = OL.slider("incubation (h)", 0, 120, 1, S.hours, v => { S.hours = v; update(); });
      const estSl = OL.slider("esterase activity", 0, 1, 0.05, P.est, v => { P.est = v; update(); }, { fmt: v => v.toFixed(2) });
      const tauSl = OL.slider("glycan turnover τ (h)", 2, 60, 1, P.tau, v => { P.tau = v; S.seen.add("tau"); update(); });
      const dbcoSl = OL.slider("DBCO-DNA (µM)", 1, 500, 0, S.dbco, v => { S.dbco = v; update(); }, { log: true, fmt: v => v.toFixed(0) });
      const clickSl = OL.slider("click time (h)", 0.05, 12, 0.05, S.clickH, v => { S.clickH = v; update(); }, { fmt: v => v.toFixed(2) });
      const imgSl = OL.slider("imager strand (nM)", 0.02, 2, 0, S.imager, v => { S.imager = v; update(); }, { log: true, fmt: v => v.toFixed(3) });
      const acqSl = OL.slider("acquisition (min)", 1, 60, 0.1, S.acq, v => { S.acq = v; update(); }, { fmt: v => v.toFixed(1) });
      const repSl = OL.slider("binding sequences per docking strand", 1, 10, 1, S.reps, v => { S.reps = v; update(); });
      const rhoSl = OL.slider("real sialic acid density (per µm²)", 100, 20000, 0, S.rho, v => { S.rho = v; update(); }, { log: true, fmt: v => v.toFixed(0) });
      const kSl = OL.slider("rate constant k (M⁻¹s⁻¹)", 1e-3, 2, 0, S.k, v => { S.k = v; update(); }, { log: true, fmt: v => v.toExponential(1) });
      main.append(h("h1", {}, "G10 · Putting a handle on a glycan, and what is left of it"),
        h("p", {}, "To see a glycan in a microscope you must first give it something to hold: a sugar that carries an azide, and then a strand of DNA clicked onto that azide."),
        h("p", {}, "This is your own protocol: 50 µM Ac₄ManNAz for 72 h, then 50 µM DBCO-DNA for 2 h, then DNA-PAINT (Joseph, Yurekli et al. 2026)."),
        h("p", {}, "Each step keeps only a share of the sites, and the shares multiply, so the map you get is a map of docking strands and not of sialic acids: with the published rate constant for a dibenzocyclooctyne, 50 µM for 2 h reacts with " + fmt(100 * LAB.clicked(LAB.ALKYNES.dbco.k, 50, 2), 1) + " % of the azides."),
        h("p", { class: "note" }, "Sources: Essentials ch. 50; Gilormini et al. 2018; Gordon et al. 2012 (the rate constants); Möckl et al. 2019; Jungmann et al. 2016 (k_on); the glycan atlassing paper (Nat Nanotechnol 2026) (the protocol). Full citations under the page. The competition constant K, the turnover time τ and the localization precision are model values."),
        h("div", { class: "tblbar" }, chips), stepBox,
        h("div", { class: "card" }, h("div", { class: "partsgrid" }, doseSl, hoursSl, estSl, tauSl, dbcoSl, clickSl,
          h("label", {}, "cyclooctyne ", sel(Object.entries(LAB.ALKYNES).map(([k, A]) => [k, A.name + " · k = " + A.k.toExponential(1) + " M⁻¹s⁻¹"]), S.alkyne, v => { S.alkyne = v; S.k = LAB.ALKYNES[v].k; kSl.set(S.k); S.seen.add("alkyne:" + v); update(); })), kSl,
          imgSl, acqSl, repSl, rhoSl,
          h("div", { class: "controls" }, h("button", { class: "btn", onclick: () => { Object.assign(S, LAB.PROTOCOL); S.alkyne = "dbco"; S.k = LAB.ALKYNES.dbco.k; kSl.set(S.k); P.est = 1; P.tau = 20; S.seen.add("budget"); doseSl.set(S.dose); hoursSl.set(S.hours); dbcoSl.set(S.dbco); clickSl.set(S.clickH); estSl.set(1); tauSl.set(20); imgSl.set(S.imager); acqSl.set(S.acq); repSl.set(S.reps); update(); } }, "↺ the published protocol")))),
        PN("1 · From the medium to the surface", "The azido sugar crosses the membrane as its acetylated form, is freed by esterases, competes with natural ManNAc for the sialic acid pool and arrives on the surface as fast as the glycans there turn over. Drag along the curve to set the time.", [routeCv, h("div", { class: "row" }, kinCv, budgetCv)], fb.el("route"), { stack: true }),
        PN("2 · The click reaction, atom by atom", "The azide (blue) sits on the N-acyl group of the sialic acid; the strained alkyne (coloured) is carried by the DNA strand. The curved arrows are the two new bonds. Drag in the plot to set the reaction time.", [mechCv, h("div", { class: "row" }, clickCv)], fb.el("click"), { stack: true }),
        PN("3 · Experiment: image the patch", "A 1 µm patch of membrane: grey dots are all the sialic acids, green ones carry a docking strand. Imager strands arrive at ξ = k_on·c and each binding flashes.",
          [h("div", { class: "controls" }, h("button", { class: "btn expbtn", onclick: () => { newPatch(); exp.on = true; expMsg.textContent = "imaging…"; update(); } }, "▶ image this patch"), h("label", {}, h("input", { type: "checkbox", checked: "", onchange: e => { S.showAll = e.target.checked; } }), " show the sialic acids you cannot see"), expMsg),
            h("div", { class: "row" }, patchCv, countCv)], fb.el("paint"), { stack: true }),
        PN("4 · Experiment: what it does to your nearest-neighbour distances", "Twelve labeling fractions, three patches each, mean nearest-neighbour distance measured from the labeled sites only.",
          [h("div", { class: "controls" }, h("button", { class: "btn expbtn", onclick: () => { tit.pts = []; tit.i = 0; tit.on = true; nndMsg.textContent = "measuring…"; } }, "▶ run the titration"), h("button", { class: "btn", onclick: () => { tit.pts = []; tit.i = 0; nndMsg.textContent = "cleared"; drawNND(); } }, "clear"), nndMsg), nndCv], fb.el("nnd"), { stack: true }),
        OL.caseBox("a reviewer asks for the labeling efficiency", "A reviewer writes: “The authors claim to map sialic acids, but how many of them are actually labeled?”", "Using the three steps in this module, how would you answer, and what would you claim and not claim?",
          "Give the chain: the metabolic step reaches φ(1 − e^(−t/τ)) of surface sialic acids, the click step 1 − e^(−kct) of those, and the product is the share that carries a docking strand. With published cyclooctyne rate constants the click step is the small one, so only a minority of sialic acids carry a strand. Therefore: claim relative comparisons between conditions labeled with the same protocol, and spatial patterns of labeled sites; do not claim absolute glycan densities, and state that nearest-neighbour distances are stretched by 1/√f.", "Gordon et al. 2012 for k; the atlassing paper's Methods for c and t; module G7 for the nearest-neighbour formula."),
        OL.caseBox("choosing a faster cyclooctyne", "You could swap the dibenzocyclooctyne for BARAC, which reacts with azides faster than any other reported cyclooctyne.", "Switch the cyclooctyne to BARAC and keep 50 µM for 2 h. How much more do you label, and what would you check before believing it?",
          "The clicked share rises from a few per cent to tens of per cent, because k goes from 6.3 × 10⁻² to 9 × 10⁻¹ M⁻¹s⁻¹ and the share is 1 − e^(−kct). Before believing it: a faster reagent also reacts faster with anything else, so check the no-azide control (the atlassing paper notes that unspecific binding of DBCO-DNA is minimal — that control has to be repeated for a new reagent), and check that the bulkier reagent still reaches into the glycocalyx.", "Gordon et al. 2012; the glycan atlassing paper (Nat Nanotechnol 2026)."),
        OL.yourWords([["Why does a bigger dose of Ac₄ManNAz not make the labeling faster?", "The dose only sets how much of the CMP-sialic acid pool is azido (the plateau φ). The surface changes as its glycans are replaced, with time constant τ, so F(t) = φ(1 − e^(−t/τ)): the dose raises the ceiling, the turnover sets the speed."],
          ["Write the formula for how far the click reaction goes, and say why it is first order.", "1 − e^(−kct). The DBCO reagent at 50 µM is in vast excess over the few surface azides, so its concentration does not change and the second-order law k[azide][DBCO] becomes pseudo-first-order with rate kc."],
          ["A colleague reports an absolute density of sialic acids from a DNA-PAINT image. What do you say?", "DNA-PAINT counts docking strands, not sialic acids. The share of sialic acids that carries one is the product of the metabolic and click efficiencies, which is well below 1, so the image gives a lower bound; and because thinning a random pattern stretches nearest-neighbour distances by 1/√f, distances must be compared only between identically labeled samples."]]));
      function update() {
        if (Math.abs(S.dose - 50) < 1 && Math.abs(S.hours - 72) < 1) S.seen.add("budget");
        for (let k = 0; k < steps.length; k++) if (!st.done[k] && steps[k].ok()) st.done[k] = true;
        K.stepCard(stepBox, steps, st, update); chips.update(); fb.render(cards());
        drawKin(); drawMech(); drawClick(); drawBudget(); drawCount(); drawNND();
      }
      const onMove = e => { if (kinDrag) { S.hours = Math.round(kinH(e)); hoursSl.set(S.hours); sched(); } if (clickDrag) { S.clickH = +clickH2(e).toFixed(2); clickSl.set(S.clickH); sched(); } };
      const onUp = () => { kinDrag = false; clickDrag = false; };
      let pend = false; const sched = () => { if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; update(); }); } };
      window.addEventListener("mousemove", onMove); window.addEventListener("mouseup", onUp);
      let anim = 0, last = performance.now(), chk = 0;
      const tick = now => {
        const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
        if (exp.on) { expTick(dt * 2); drawCount(); }
        if (tit.on && now - tit.last > 120) { tit.last = now; titStep(); drawNND(); }
        drawRoute(now); drawPatch(now);
        if (now - chk > 500) { chk = now; let ch = false; for (let k = 0; k < steps.length; k++) if (!st.done[k] && steps[k].ok()) { st.done[k] = true; ch = true; } if (ch) { K.stepCard(stepBox, steps, st, update); chips.update(); } }
        anim = requestAnimationFrame(tick);
      };
      update(); anim = requestAnimationFrame(tick);
      OL.cleanup.push(() => { cancelAnimationFrame(anim); window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp); });
      OL.test = { S, P, st, steps, update, exp, tit, newPatch, cards, get fb() { return fb; } };
    } });
})();
