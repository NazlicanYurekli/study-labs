// Glycobiology Lab, module G7: immune-cell glycosylation on two time scales.
// Days (De Bousser et al. 2020): after activation a T cell lowers ST6GAL1 (fewer α2-6 sialic acids, more open LacNAc for
// galectin-1 on CD45), starts making core 2 O-glycans (naive T cells cannot, so they cannot bind P- and E-selectin), and raises
// CCR7 sialylation. The size and timing of each change in the model are assumptions; the directions are from the source.
// Minutes (the glycan atlassing paper (Nat Nanotechnol 2026)): without new synthesis, activation redistributes glycoconjugates into nanoclusters, which
// the nearest-neighbour distances (NND) of localizations reveal. For a random (Poisson) pattern of density ρ in 2D the NND follows
// P(r) = 2πρ r e^(−πρr²), mean 1/(2√ρ).
const IG = (() => {
  const ramp = d => 1 - Math.exp(-d / 1.5);                      // fraction of the change reached after d days (an assumption)
  function state(day, mgat5 = 1) {
    const x = ramp(day);
    const st6 = 1 - 0.6 * x, core2 = x, ccr7sia = 0.2 + 0.6 * x;
    // only SNA follows the source directly (fewer α2-6 sialic acids); WGA also binds sialic acid, so it falls a little (an assumption);
    // PHA-L follows MGAT5; AAL, PSA and the metabolic label are held constant (no change named in the source)
    return { st6, core2, ccr7sia, open: 1 - st6, lectins: { SNA: st6, WGA: 0.7 + 0.3 * st6, "PHA-L": mgat5, AAL: 1, PSA: 1, "MOE (ManNAz)": 1 }, selectin: core2 };
  }
  // localizations on a 1 µm × 1 µm patch: n points, a fraction clustered into nanoclusters of radius rc (nm)
  function pattern(n, fc, rc, seed = 2) {
    let r = seed >>> 0; const u = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; };
    const pts = [], nC = Math.round(n * fc), centres = Array.from({ length: Math.max(1, Math.round(nC / 12)) }, () => [u() * 1000, u() * 1000]);
    for (let i = 0; i < n - nC; i++) pts.push([u() * 1000, u() * 1000, 0]);
    for (let i = 0; i < nC; i++) { const [cx, cy] = centres[i % centres.length], a = u() * 2 * Math.PI, rr = rc * Math.sqrt(u()); pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a), 1]); }
    return pts;
  }
  function nnd(pts) { return pts.map((p, i) => { let m = Infinity; for (let j = 0; j < pts.length; j++) if (j !== i) { const d = (p[0] - pts[j][0]) ** 2 + (p[1] - pts[j][1]) ** 2; if (d < m) m = d; } return Math.sqrt(m); }); }
  const csr = (r, rho) => 2 * Math.PI * rho * r * Math.exp(-Math.PI * rho * r * r);
  return { state, pattern, nnd, csr, ramp };
})();
if (typeof module !== "undefined") module.exports = IG;

if (typeof OL !== "undefined") (() => {
  const h = OL.h, { sel, fmt } = OL.ui, K = OL.tablekit, DB = "papers/debousser2020.txt", GA = "papers/glycan_atlassing_2026.txt";
  const LCOL = { SNA: "#7c3aed", WGA: "#0072BC", "PHA-L": "#00A651", AAL: "#ED1C24", PSA: "#F47920", "MOE (ManNAz)": "#A54399" };
  OL.page({ id: "g7", refs: ["papers/debousser2020.txt", "papers/glycan_atlassing_2026.txt"], title: "G7 · Immune-cell glycosylation", sub: "what activation changes over days and over minutes, read with a lectin panel",
    blurb: "Activate a T cell and follow its glycans for a week: fewer α2-6 sialic acids, new core 2 O-glycans that let it enter inflamed tissue, more galectin-1 binding. Then zoom to minutes, as in the glycan atlassing paper (Nat Nanotechnol 2026): no new sugars, but nanoclusters that nearest-neighbour distances reveal.",
    build: main => {
      const S = { day: 0, mgat5: 1, fc: 0, rc: 40, n: 350 };
      const st = { step: 0, done: [false, false, false, false] };
      const cellCv = h("canvas", { width: "560", height: "400" }), lecCv = h("canvas", { width: "400", height: "400" }), mapCv = h("canvas", { width: "420", height: "420" }), nndCv = h("canvas", { width: "540", height: "420" });
      const stepBox = h("div", { class: "card-step" });
      let s = null, pts = [], dists = [], anim = 0;
      function compute() { s = IG.state(S.day, S.mgat5); pts = IG.pattern(S.n, S.fc, S.rc, 2); dists = IG.nnd(pts); }
      function drawCell(now) {
        const c = cellCv.getContext("2d"), W = 560, H = 400; c.clearRect(0, 0, W, H); c.fillStyle = "#fbfaf6"; c.fillRect(0, 0, W, H);
        const cx = 280, cy = 260, R = 150; c.fillStyle = "#dbeafe"; c.beginPath(); c.arc(cx, cy, R, Math.PI, 2 * Math.PI); c.fill(); c.strokeStyle = "#2563eb"; c.lineWidth = 3; c.stroke();
        c.fillStyle = "#1e3a8a"; c.font = "bold 13px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(S.day === 0 ? "naive T cell" : `T cell, day ${S.day} after activation`, cx, cy + 30);
        // four molecules on the surface: CD45 (N-glycans), CD43 (O-glycans), CCR7 (sialylated), TCR
        const mol = [["CD45", -0.75], ["CD43", -0.3], ["CCR7", 0.15], ["TCR", 0.6]];
        for (const [name, a0] of mol) {
          const a = Math.PI * (1.5 + a0 * 0.55), x = cx + R * Math.cos(a), y = cy + R * Math.sin(a), ux = Math.cos(a), uy = Math.sin(a);
          c.strokeStyle = "#475569"; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + ux * 46, y + uy * 46); c.stroke();
          c.fillStyle = "#334155"; c.font = "bold 11px -apple-system, sans-serif"; c.fillText(name, x + ux * 60, y + uy * 60 + 4);
          const gx = x + ux * 34, gy = y + uy * 34, px = -uy, py = ux;
          if (name === "CD45") { // an N-glycan antenna with Gal, capped by α2-6 Sia with probability st6; galectin-1 on open ones
            for (let k = -1; k <= 1; k += 2) { const bx = gx + px * k * 14, by = gy + py * k * 14; SNFG.symbol(c, bx, by, "GlcNAc", 9); SNFG.symbol(c, bx + ux * 12, by + uy * 12, "Gal", 9); const capped = k < 0 ? s.st6 > 0.5 : s.st6 > 0.85; if (capped) SNFG.symbol(c, bx + ux * 24, by + uy * 24, "Neu5Ac", 10); else { c.strokeStyle = "#7c3aed"; c.lineWidth = 3; c.beginPath(); c.arc(bx + ux * 24, by + uy * 24, 7, 0, 2 * Math.PI); c.stroke(); } }
          } else if (name === "CD43") { // O-glycans: core 1 (sialylated) or core 2
            for (let k = -1; k <= 1; k++) { const bx = gx + px * k * 14, by = gy + py * k * 14, c2 = (k + 1) / 2 < s.core2 - 0.15; SNFG.symbol(c, bx, by, "GalNAc", 9); SNFG.symbol(c, bx + ux * 12 - px * 6, by + uy * 12 - py * 6, "Gal", 8); if (c2) SNFG.symbol(c, bx + ux * 12 + px * 6, by + uy * 12 + py * 6, "GlcNAc", 8); else SNFG.symbol(c, bx + ux * 22 - px * 6, by + uy * 22 - py * 6, "Neu5Ac", 9); }
          } else if (name === "CCR7") { const nS = Math.round(1 + 3 * s.ccr7sia); for (let k = 0; k < nS; k++) SNFG.symbol(c, gx + px * (k - 1.5) * 11, gy + py * (k - 1.5) * 11, "Neu5Ac", 9); }
          else { SNFG.symbol(c, gx, gy, "GlcNAc", 9); SNFG.symbol(c, gx + ux * 11, gy + uy * 11, "Man", 9); }
        }
        // where the cell can go
        c.fillStyle = s.selectin > 0.5 ? "#16a34a" : "#94a3b8"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(s.selectin > 0.5 ? "can roll on P- and E-selectin: enters inflamed tissue" : "no P/E-selectin ligands: stays in blood and lymphoid organs", 10, 20);
        OL.ov.draw(c, W - 8, H - 8, [{ tpl: "{g}: " + fmt(100 * s.open, 0) + " % of CD45 LacNAc not capped by α2-6 Sia", syms: { g: { t: "galectin-1 sites", c: "#7c3aed", to: [cx + R * Math.cos(Math.PI * (1.5 - 0.41)), cy + R * Math.sin(Math.PI * (1.5 - 0.41))] } } }], { anchor: "br", size: 12, dark: false });
      }
      function drawLectins() {
        const c = lecCv.getContext("2d"), W = 400, H = 400, l = 40, bb = H - 50, t = 50; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, bb, t, W - 10, "", "signal (relative to the naive cell)");
        const base = IG.state(0, 1).lectins, names = Object.keys(s.lectins);
        names.forEach((nm, i) => { const v = s.lectins[nm] / base[nm], x = l + 12 + i * 58, hh = (bb - t) * Math.min(2, v) / 2; c.fillStyle = LCOL[nm]; c.fillRect(x, bb - hh, 40, hh); c.fillStyle = "#111827"; c.font = "bold 11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(fmt(v, 2), x + 20, bb - hh - 5); c.font = "10px -apple-system, sans-serif"; c.save(); c.translate(x + 20, bb + 8); c.rotate(-0.5); c.textAlign = "right"; c.fillText(nm, 0, 6); c.restore(); });
        c.strokeStyle = "#94a3b8"; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(l, bb - (bb - t) / 2); c.lineTo(W - 10, bb - (bb - t) / 2); c.stroke(); c.setLineDash([]);
        c.fillStyle = "#111827"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("the lectin panel and metabolic labelling", 8, 18); c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#64748b"; c.fillText("dashed: the naive cell (1.0); only SNA follows the source directly", 8, 34);
      }
      function drawMap() {
        const c = mapCv.getContext("2d"), W = 420, H = 420, sc = 400 / 1000; c.clearRect(0, 0, W, H); c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
        for (const [x, y, cl] of pts) { c.fillStyle = cl ? "#fbbf24" : "#93c5fd"; c.beginPath(); c.arc(10 + x * sc, 10 + y * sc, 2.2, 0, 2 * Math.PI); c.fill(); }
        c.fillStyle = "#fff"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(`${S.n} localizations of one glycan class on 1 × 1 µm${S.fc ? ", " + fmt(100 * S.fc, 0) + " % clustered" : ", random"}`, 12, H - 10); c.fillRect(W - 110, H - 22, 100 * sc, 3); c.fillText("100 nm", W - 110, H - 28);
      }
      function drawNND() {
        const c = nndCv.getContext("2d"), W = 540, H = 420, l = 50, bb = H - 36, t = 70, r = W - 10; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, bb, t, r, "distance to the nearest neighbour (nm)", "share of localizations per nm");
        const rmax = 120, bins = 40, bw = rmax / bins, hist = new Array(bins).fill(0); for (const d of dists) { const k = Math.floor(d / bw); if (k < bins) hist[k]++; }
        const rho = S.n / 1e6, dens = hist.map(v => v / dists.length / bw), ymax = Math.max(...dens, IG.csr(1 / Math.sqrt(2 * Math.PI * rho), rho)) * 1.15;
        const X = x => l + (r - l) * x / rmax, Y = v => bb - (bb - t) * v / ymax;
        dens.forEach((v, k) => { c.fillStyle = "#60a5fa"; c.fillRect(X(k * bw) + 1, Y(v), (r - l) / bins - 2, bb - Y(v)); });
        c.strokeStyle = "#111827"; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 120; i++) { const x = rmax * i / 120, v = IG.csr(x, rho); i ? c.lineTo(X(x), Y(v)) : c.moveTo(X(x), Y(v)); } c.stroke();
        const meanM = dists.reduce((a, b) => a + b, 0) / dists.length, meanR = 1 / (2 * Math.sqrt(rho));
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (const x of [0, 30, 60, 90, 120]) c.fillText(String(x), X(x), bb + 12);
        OL.ov.draw(c, 6, 4, [{ tpl: "{P} = 2πρ r e^(−πρr²)  (random pattern)", syms: { P: { t: "P(r)", c: "#111827", to: [X(meanR * 0.9), Y(IG.csr(meanR * 0.9, rho))] } } }, { tpl: "mean NND: measured " + fmt(meanM, 1) + " nm, random " + fmt(meanR, 1) + " nm", syms: {} }], { title: "nearest-neighbour distances: clustering shifts them to short distances", size: 12, dark: false });
      }
      const drawAll = () => { drawCell(performance.now()); drawLectins(); drawMap(); drawNND(); };
      const steps = [
        { title: "Step 1: the naive T cell", guide: { what: "A naive T cell circulates between blood and lymphoid organs.", why: "De Bousser et al.: naive T cells “cannot synthesize core 2 O-glycans or bind to P (CD62P)- and E-Selectin (CD62E)”, which keeps them out of non-lymphoid tissues; their CD45 N-glycans carry α2-6 sialic acid.", doit: "Look at the four molecules in picture 1 at day 0.", see: "CD43 with sialylated core 1, CD45 capped by α2-6 sialic acid, no selectin ligands." }, ok: () => S.day === 0 },
        { title: "Step 2: activate it and follow a week", guide: { what: "After activation the cell changes which enzymes it expresses.", why: "Lower ST6GAL1 means fewer α2-6 caps (SNA drops) and more open LacNAc for galectin-1 on CD45; core 2 O-glycans appear and bring selectin ligands; CCR7 becomes more sialylated.", doit: "Move the day to 3 and then 7; watch picture 1 and the lectin panel.", see: "SNA falls, the selectin message turns green, purple galectin-1 arcs appear on CD45." }, ok: () => S.day >= 7 },
        { title: "Step 3: the minutes after activation", guide: { what: "The glycan atlassing paper (Nat Nanotechnol 2026) read the activation state of NK cells, CD4+ T cells and neutrophils within minutes.", why: "In minutes there is no time for new glycans: the change is a redistribution of existing glycoconjugates into nanoscale patterns, which spatial statistics reveal.", doit: "Raise the clustered share to 0.5 and compare the nearest-neighbour histogram with the random curve.", see: "The histogram piles up at short distances; the mean NND falls below the random value." }, ok: () => S.fc >= 0.5 },
        { title: "Step 4: check the statistic against theory", guide: { what: "For a completely random pattern the nearest-neighbour distances follow P(r) = 2πρr e<sup>−πρr²</sup>, with mean 1/(2√ρ).", why: "This is the reference against which clustering is judged; it depends only on the density ρ.", doit: "Set the clustered share to 0 and answer the card.", see: "The histogram follows the black curve; the measured mean matches 1/(2√ρ)." }, ok: () => S.fc === 0 && fb.list.ig.asked.nnd && fb.list.ig.asked.nnd.shown },
      ];
      const g = OL.formulas.chips(steps, st, k => { st.step = k; update(); });
      const fb = OL.formulas.boards({ colors: {}, onLight: () => {}, onPick: () => {}, onChange: () => update() }, { ig: ["naive", "act", "fast", "nnd"] });
      function cards() {
        const rho = S.n / 1e6, meanM = dists.reduce((a, b) => a + b, 0) / dists.length;
        return [
          { id: "naive", steps: [0, 1], title: "Naive against activated", lhs: "c", rhs: "core 2 O-glycans → P- and E-selectin ligands → tissue entry", terms: { c: { sym: "homing" } }, result: s.selectin > 0.5 ? "selectin ligands present" : "no selectin ligands",
            quotes: [{ src: "papers/debousser2020.txt", text: "Naive T cells cannot synthesize core 2 O-glycans or bind to P (CD62P)- and E-Selectin (CD62E), which essentially excludes them from entering non-lymphoid tissues.", cite: "De Bousser et al. 2020" }] },
          { id: "act", steps: [1], title: "Sialylation after activation", lhs: "s", rhs: "ST6GAL1 ↓ → α2-6 caps ↓ → galectin-1 on CD45 ↑; CCR7 sialylation ↑", terms: { s: { sym: "sialylation" } }, result: `ST6GAL1 at ${fmt(100 * s.st6, 0)} % of the naive level (model)`,
            quotes: [{ src: "papers/debousser2020.txt", text: "The expression of ST6GalI transferase has been proposed to modulate binding of Galectin-1 to CD45 on T cells; α-2,6-sialylation of CD45 glycans caps the terminal Gal-β-1,4-GlcNAc-binding sites used as a ligand by Galectin-1, implying that reduced ST6GalI expression in activated T cells could lead to increased binding of Galectin-1, resulting in cell death.", cite: "De Bousser et al. 2020" }, { src: "papers/debousser2020.txt", text: "Sialylation provides steric hindrance for ligand binding, diminishing receptor potency and decreasing signaling ability; reflected by low CCR7 sialylation on recirculating T cells and high CCR7 sialylation on activated T cells", cite: "De Bousser et al. 2020" }] },
          { id: "fast", steps: [2], title: "Minutes: patterns, not new sugars", lhs: "f", rhs: "redistribution into nanoclusters, read by spatial statistics", terms: { f: { sym: "fast change" } }, result: `${fmt(100 * S.fc, 0)} % clustered in this patch`,
            quotes: [{ src: "papers/glycan_atlassing_2026.txt", text: "Glycan atlassing enables the precise identification of the activation state of NK cells, CD4+ T cells and neutrophils within the short time frame of immune cell activation (for example, 5 min in case of NK cells) used in this study.", cite: "the glycan atlassing paper (Nat Nanotechnol 2026)" }, { src: "papers/glycan_atlassing_2026.txt", text: "Rapid activation signals can induce the lateral redistribution or clustering of specific glycoconjugates, driven by protein–protein interactions, lipid microdomain dynamics or cytoskeletal rearrangements, altering nanoscale patterns", cite: "the glycan atlassing paper (Nat Nanotechnol 2026)" }] },
          { id: "nnd", steps: [3], title: "The random reference", lhs: "m", rhs: "1 / (2 √{rho})", terms: { m: { sym: "mean NND" }, rho: { sym: "ρ", val: `${S.n} per µm²`, how: "localizations per area" } }, result: fmt(1 / (2 * Math.sqrt(rho)), 1) + " nm",
            sim: { what: "the simulated patch gives", val: fmt(meanM, 1) + " nm", agree: S.fc === 0 ? Math.abs(meanM / (1 / (2 * Math.sqrt(rho))) - 1) < 0.08 : null, why: S.fc === 0 ? "a random pattern; small differences come from the patch edges and the finite number of points" : "clustered points sit closer than random" },
            ask: { label: "for 350 localizations per µm² placed at random, what is the mean nearest-neighbour distance? (in nm)", answer: 1000 / (2 * Math.sqrt(350)), unit: "nm", tol: 0.02 } },
        ];
      }
      const ctl = (label, opts, v, f) => h("label", {}, label, sel(opts, v, x => { f(x); update(); }));
      let daySl = null; const play = { on: false, t0: 0 };
      const PN = OL.formulas.panel;
      main.append(h("h1", {}, "G7 · Immune-cell glycosylation"), h("p", {}, "An immune cell changes its glycocalyx in two ways: slowly, by changing which enzymes it makes, and quickly, by moving the glycans it already has."),
        h("p", {}, "Sources: De Bousser et al. 2020 (human T-cell glycosylation) and the glycan atlassing paper (Nat Nanotechnol 2026); the lectin specificities are those named there. Sizes and timing of the changes are model values; the directions are from the sources."),
        h("div", { class: "tblbar" }, g), stepBox,
        h("div", { class: "card" }, h("div", { class: "partsgrid" },
          (daySl = OL.slider("days after activation", 0, 7, 0.1, S.day, v => { S.day = v; update(); }, { fmt: v => v.toFixed(1) + " d" })),
          ctl("MGAT5 activity (for PHA-L)", [[1, "normal"], [0, "knocked out"]], 1, v => { S.mgat5 = +v; }),
          OL.slider("clustered share (minutes)", 0, 0.8, 0.05, S.fc, v => { S.fc = v; update(); }, { fmt: v => fmt(100 * v, 0) + " %" }),
          OL.slider("nanocluster radius", 15, 100, 5, S.rc, v => { S.rc = v; update(); }, { fmt: v => v + " nm" })), h("div", { class: "controls" }, h("button", { class: "btn expbtn", onclick: () => { play.on = true; play.t0 = performance.now(); } }, "▶ play the week after activation"), h("span", { class: "note" }, "  one day per second"))),
        PN("1 · Days: the T cell and the lectin panel", "Left: four surface molecules with their glycans in SNFG. Right: what the lectins and metabolic labelling would report, relative to the naive cell.", [h("div", { class: "row" }, cellCv, lecCv)], h("div", {}, fb.el("ig"))),
        PN("2 · Minutes: nanoscale patterns", "Left: localizations of one glycan class (yellow: in nanoclusters). Right: their nearest-neighbour distances against the random reference.", [h("div", { class: "row" }, mapCv, nndCv)], h("div")),
        OL.caseBox("a T cell in an inflamed joint", "T cells isolated from the synovial fluid of a rheumatoid arthritis patient bind P-selectin, whereas naive T cells from the same patient's blood do not.", "Using picture 1, which glycan change explains the difference, and why does it matter for the joint?",
          "The synovial T cells are activated (effector) cells that make core 2 O-glycans, which carry the selectin ligands; naive T cells cannot make core 2 and cannot bind P- or E-selectin. Selectin binding lets the activated cells roll on and enter inflamed tissue such as the joint.", "De Bousser et al. 2020 (the quote in the cards)."),
        OL.yourWords([["The atlassing paper detected NK-cell activation after 5 minutes. Why can that not be a change in glycan synthesis, and what was it instead?", "Building new glycans takes enzyme expression and Golgi transit, far longer than minutes; NK cells act without de novo glycan or protein synthesis. The change was a lateral redistribution of existing glycoconjugates into nanoscale patterns, which the spatial statistics of DNA-PAINT localizations detect."]]));
      function update() { compute(); if (steps[st.step].ok()) st.done[st.step] = true; K.stepCard(stepBox, steps, st, update); g.update(); fb.render(cards()); drawAll(); }
      const tick = now => { if (play.on) { S.day = Math.min(7, (now - play.t0) / 1000); s = IG.state(S.day, S.mgat5); if (daySl) daySl.set(S.day); drawLectins(); if (S.day >= 7) { play.on = false; update(); } } drawCell(now); anim = requestAnimationFrame(tick); };
      update(); anim = requestAnimationFrame(tick); OL.cleanup.push(() => cancelAnimationFrame(anim));
      OL.test = { S, st, steps, update, get s() { return s; }, get dists() { return dists; } };
    } });
})();
