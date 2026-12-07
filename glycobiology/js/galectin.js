// Glycobiology Lab, module G5: galectins and the galectin lattice (Essentials ch. 36; Pereira et al. 2018; De Bousser et al. 2020).
// Model: glycoproteins on a membrane patch carry f free LacNAc sites each (more branches from MGAT5 and longer poly-LacNAc give
// more; α2-6 sialic acid from ST6GAL1 caps sites). A site is occupied by a galectin with θ = c / (c + K (1 + [lactose]/K_lac));
// an occupied site bridges to a neighbouring glycoprotein with probability b. Glycoproteins joined by bridges form clusters; a
// cluster spanning the patch is the lattice. Mean-field theory (Flory-Stockmayer) puts the gel point at p = θ·b = 1/(f − 1).
// Concentrations, K values and b are assumptions; the galectin types, ligands and lattice come from the sources.
const GL = (() => {
  function sites(P) { const branches = P.mgat5 ? 4 : 2, rep = 1 + P.polyLac; return Math.max(0, Math.round(branches * rep * (1 - P.cap))); }
  const theta = P => P.c / (P.c + P.K * (1 + P.lac / P.Klac));
  // union-find
  function clusters(n, edges) { const p = Array.from({ length: n }, (_, i) => i), f = x => p[x] === x ? x : (p[x] = f(p[x])); for (const [a, b] of edges) { const ra = f(a), rb = f(b); if (ra !== rb) p[ra] = rb; } const size = new Map(); for (let i = 0; i < n; i++) { const r = f(i); size.set(r, (size.get(r) || 0) + 1); } return { root: i => f(i), sizes: [...size.values()].sort((a, b) => b - a) }; }
  const rng = seed => { let r = seed >>> 0; return () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; }; };
  const shuffle = (a, u) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // spatial version for the picture: every site is occupied and ready to bridge with probability p = θ·b; each such site is
  // paired with a random free ready site of another glycoprotein within reach (close to the mean-field picture)
  function spatial(P, pts, seed = 11) {
    const u = rng(seed), f = sites(P), th = theta(P), p = th * P.b, R = [];
    pts.forEach((_, i) => { for (let s = 0; s < f; s++) if (u() < p) R.push(i); });
    shuffle(R, u); const used = new Array(R.length).fill(false), edges = [];
    for (let a = 0; a < R.length; a++) { if (used[a]) continue; const cand = [];
      for (let b = a + 1; b < R.length; b++) { if (used[b] || R[b] === R[a]) continue; const A = pts[R[a]], B = pts[R[b]]; if ((A.x - B.x) ** 2 + (A.y - B.y) ** 2 < 160 * 160) cand.push(b); }
      if (cand.length) { const best = cand[Math.floor(u() * cand.length)]; used[a] = used[best] = true; edges.push([R[a], R[best]]); } }
    const C = clusters(pts.length, edges), cnt = new Map(); for (let i = 0; i < pts.length; i++) { const r = C.root(i); cnt.set(r, (cnt.get(r) || 0) + 1); }
    let bigRoot = 0, bigN = 0; for (const [r, n] of cnt) if (n > bigN) { bigN = n; bigRoot = r; }
    const inBig = pts.map((_, i) => bigN > 2 && C.root(i) === bigRoot);
    return { edges, C, f, th, p, largest: bigN / pts.length, inBig };
  }
  // mean-field version (Flory-Stockmayer): sites ready with probability p are paired at random over all units
  function meanField(f, p, n = 4000, seed = 3) {
    const u = rng(seed), R = []; for (let i = 0; i < n; i++) for (let s = 0; s < f; s++) if (u() < p) R.push(i);
    shuffle(R, u); const edges = []; for (let k = 0; k + 1 < R.length; k += 2) if (R[k] !== R[k + 1]) edges.push([R[k], R[k + 1]]);
    return clusters(n, edges).sizes[0] / n;
  }
  const gelPoint = f => f > 1 ? 1 / (f - 1) : Infinity;
  return { sites, theta, spatial, meanField, gelPoint, clusters };
})();
if (typeof module !== "undefined") module.exports = GL;

if (typeof OL !== "undefined") (() => {
  const h = OL.h, { sel, fmt } = OL.ui, K = OL.tablekit, E36 = "essentials4/ch36.txt", PE = "papers/pereira2018.txt", DB = "papers/debousser2020.txt";
  OL.page({ id: "g5", refs: ["essentials4/ch36.txt", "papers/pereira2018.txt", "papers/debousser2020.txt"], title: "G5 · Galectins and the lattice", sub: "branched glycans, galectin cross-links, and a brake on T-cell activation",
    blurb: "Galectins grab LacNAc on branched N-glycans and cross-link glycoproteins into a lattice that holds receptors in place. Raise MGAT5 branching, cap sites with α2-6 sialic acid, add galectin or lactose, and watch the lattice form and dissolve at a predictable gel point.",
    build: main => {
      const S = { mgat5: true, polyLac: 0, cap: 0.2, c: 10, K: 1, lac: 0, Klac: 1, b: 0.8 };
      const st = { step: 0, done: [false, false, false, false] };
      const memCv = h("canvas", { width: "600", height: "420" }), glyCv = h("canvas", { width: "360", height: "420" }), curCv = h("canvas", { width: "980", height: "300" }), washCv = h("canvas", { width: "980", height: "240" });
      const wash = { on: false, t0: 0, series: [] };
      const stepBox = h("div", { class: "card-step" });
      let pts = [], o = null, anim = 0, tPrev = 0;
      const initPts = () => { let r = 7; const u = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; }; pts = Array.from({ length: 140 }, (_, i) => ({ x: 20 + u() * 560, y: 20 + u() * 380, tcr: i % 7 === 0 })); };
      const compute = () => { o = GL.spatial(S, pts); };
      function drawMem() {
        const c = memCv.getContext("2d"), W = 600, H = 420; c.clearRect(0, 0, W, H); c.fillStyle = "#f5f3ff"; c.fillRect(0, 0, W, H);
        const inBig = i => o.inBig[i];
        c.lineWidth = 1.6; for (const [a, b] of o.edges) { c.strokeStyle = inBig(a) ? "rgba(124,58,237,0.75)" : "rgba(124,58,237,0.3)"; c.beginPath(); c.moveTo(pts[a].x, pts[a].y); c.lineTo(pts[b].x, pts[b].y); c.stroke(); }
        pts.forEach((p, i) => { c.fillStyle = p.tcr ? "#2563eb" : inBig(i) ? "#7c3aed" : "#a78bfa"; c.beginPath(); c.arc(p.x, p.y, p.tcr ? 6 : 4.5, 0, 2 * Math.PI); c.fill(); if (p.tcr) { c.strokeStyle = "#1e3a8a"; c.lineWidth = 1.5; c.stroke(); } });
        c.fillStyle = "#111827"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("T-cell membrane from above: glycoproteins (purple), TCRs (blue), galectin cross-links (lines)", 8, 16);
        const tcrLocked = pts.filter((p, i) => p.tcr && inBig(i)).length / pts.filter(p => p.tcr).length;
        const iT = pts.findIndex(p => p.tcr);
        OL.ov.draw(c, W - 8, H - 8, [{ tpl: "{L} = " + fmt(100 * o.largest, 0) + " % of glycoproteins in one cluster", syms: { L: { t: "lattice", c: "#7c3aed", to: (() => { const k = o.inBig.indexOf(true); return k >= 0 ? [pts[k].x, pts[k].y] : undefined; })() } } }, { tpl: "{T} held in the lattice: " + fmt(100 * tcrLocked, 0) + " %", syms: { T: { t: "TCRs", c: "#2563eb", to: iT >= 0 ? [pts[iT].x, pts[iT].y] : undefined } } }], { anchor: "br", size: 12, dark: false });
        o.tcrLocked = tcrLocked;
      }
      function drawGlycan() {
        const c = glyCv.getContext("2d"), W = 360, H = 420; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        // one N-glycan with its antennae; capped antennae get an α2-6 Neu5Ac; free LacNAc gets a galectin "hand"
        const ant = S.mgat5 ? 4 : 2, xs = ant === 4 ? [-2.2, -0.8, 0.8, 2.2] : [-1, 1], N = { 1: ["GlcNAc", [0, 0], null, ""], 2: ["GlcNAc", [0, 1], 1, "β4"], 3: ["Man", [0, 2], 2, "β4"], 4: ["Man", [-1, 3], 3, "α3"], 5: ["Man", [1, 3], 3, "α6"] };
        const capped = Math.round(ant * S.cap); let id = 10; const free = [];
        xs.forEach((x, i) => { const par = x < 0 ? 4 : 5; N[id] = ["GlcNAc", [x, 4], par, "β"]; N[id + 1] = ["Gal", [x, 5], id, "β4"]; let top = id + 1, y = 5;
          for (let k = 0; k < S.polyLac; k++) { N[id + 2 + 2 * k] = ["GlcNAc", [x, y + 1], top, "β3"]; N[id + 3 + 2 * k] = ["Gal", [x, y + 2], id + 2 + 2 * k, "β4"]; top = id + 3 + 2 * k; y += 2; }
          if (i < capped) N["s" + i] = ["Neu5Ac", [x, y + 1], top, "α6"]; else free.push([x, y]); id += 20; });
        const P = SNFG.tree(c, N, 180, 380, 28, 15, { fs: 9 });
        free.forEach(([x, y]) => { const px = 180 + x * 28, py = 380 - y * 28; c.strokeStyle = "#7c3aed"; c.lineWidth = 3; c.beginPath(); c.arc(px, py - 16, 9, Math.PI * 0.15, Math.PI * 0.85, true); c.stroke(); });
        c.fillStyle = "#111827"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(`one N-glycan: ${ant} antennae, ${free.length} free LacNAc for galectins`, 8, 16);
        c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#7c3aed"; c.fillText("purple arcs: galectin binding to free LacNAc", 8, 32); c.fillStyle = "#A54399"; c.fillText("purple diamonds: α2-6 sialic acid caps the site", 8, 46);
      }
      function drawCurve() {
        const c = curCv.getContext("2d"), W = 980, H = 300, l = 54, r = W - 12, t = 70, bb = H - 34; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, bb, t, r, "bond probability p = θ · b", "largest cluster (share of glycoproteins)");
        const X = p => l + (r - l) * p, Y = v => bb - (bb - t) * v;
        for (const f of [2, 3, 4, 6, 8]) { const on = f === o.f; c.strokeStyle = on ? "#7c3aed" : "#d4d4d8"; c.lineWidth = on ? 3 : 1.5; c.beginPath(); for (let i = 0; i <= 50; i++) { const p = i / 50, v = GL.meanField(f, p, 1500, 3 + i); i ? c.lineTo(X(p), Y(v)) : c.moveTo(X(p), Y(v)); } c.stroke();
          const pc = GL.gelPoint(f); if (pc <= 1) { c.strokeStyle = on ? "#7c3aed" : "#e5e7eb"; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(X(pc), t); c.lineTo(X(pc), bb); c.stroke(); c.setLineDash([]); c.fillStyle = on ? "#7c3aed" : "#a1a1aa"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("f=" + f, X(pc), t - 4); } }
        c.fillStyle = "#e11d48"; c.beginPath(); c.arc(X(Math.min(1, o.p)), Y(GL.meanField(o.f, Math.min(1, o.p), 1500, 99)), 6, 0, 2 * Math.PI); c.fill();
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (const p of [0, 0.25, 0.5, 0.75, 1]) c.fillText(String(p), X(p), bb + 12); c.textAlign = "right"; for (const v of [0, 0.5, 1]) c.fillText(String(v), l - 4, Y(v) + 4);
        OL.ov.draw(c, W - 8, t + 6, [{ tpl: "{pc} = 1 / (f − 1) = " + (o.f > 1 ? fmt(GL.gelPoint(o.f), 2) : "∞") + " for f = " + o.f + " sites", syms: { pc: { t: "gel point", c: "#7c3aed", to: o.f > 1 && GL.gelPoint(o.f) <= 1 ? [X(GL.gelPoint(o.f)), bb - 30] : undefined } } }, { tpl: "you: p = θ·b = " + fmt(o.p, 2) + " → " + (o.p > GL.gelPoint(o.f) ? "a lattice forms" : "no lattice"), syms: {} }], { anchor: "tr", size: 12, dark: false, title: "Flory–Stockmayer: when does a network form?" });
      }
      const drawAll = () => { drawMem(); drawGlycan(); drawCurve(); };
      const steps = [
        { title: "Step 1: a lattice on a normal T cell", guide: { what: "Galectins are lectins that bind LacNAc (Galβ1-4GlcNAc); galectin-1 forms dimers, galectin-3 oligomers.", why: "With two binding sites, a galectin bridges two glycoproteins; many bridges make a network, the galectin lattice, that holds receptors in place.", doit: "Look at picture 1: purple lines are cross-links, blue dots are TCRs; read how many TCRs are held.", see: "Most glycoproteins and TCRs in one connected lattice." }, ok: () => o.largest > 0.5 },
        { title: "Step 2: take MGAT5 away", guide: { what: "MGAT5 adds the β1-6 branch: tri- and tetra-antennary N-glycans carry more LacNAc than biantennary ones.", why: "Fewer sites per glycoprotein (f) push the gel point 1/(f − 1) up: the same galectin dose no longer makes a lattice. Pereira et al.: Mgat5 deficiency “markedly increases TCR clustering and signaling at the immune synapse”.", doit: "Switch MGAT5 off and compare the lattice and the curve.", see: "The lattice falls apart; TCRs are free to move and cluster." }, ok: () => !S.mgat5 && o.largest < 0.3 },
        { title: "Step 3: cap the LacNAc with α2-6 sialic acid", guide: { what: "ST6GAL1 adds α2-6 sialic acid to the terminal Gal.", why: "De Bousser et al.: α2-6 sialylation of CD45 “caps the terminal Gal-β-1,4-GlcNAc-binding sites used as a ligand by Galectin-1”; activated T cells reduce ST6GAL1, so more sites open up.", doit: "With MGAT5 on, raise the capped share to 0.8, then lower it to 0.", see: "Heavy capping removes the lattice; no capping makes it denser." }, ok: () => S.mgat5 && S.cap >= 0.8 && o.largest < 0.4 },
        { title: "Step 4: dissolve it with lactose", guide: { what: "Lactose (Galβ1-4Glc) is a small β-galactoside that competes for the galectin binding site.", why: "Single small sugars bind galectins weakly (Kd high µM to low mM), but at high enough concentration they take the sites and the lattice falls apart, the classic control in galectin experiments.", doit: "Back to the normal cell; add lactose step by step and answer the card.", see: "The lattice dissolves gradually; θ in the card drops." }, ok: () => S.lac >= 10 && o.largest < 0.3 && fb.list.gal.asked.theta && fb.list.gal.asked.theta.shown },
      ];
      const g = OL.formulas.chips(steps, st, k => { st.step = k; update(); });
      const fb = OL.formulas.boards({ colors: {}, onLight: () => {}, onPick: () => {}, onChange: () => update() }, { gal: ["types", "theta", "gel", "tcell"] });
      function cards() {
        return [
          { id: "types", steps: [0], title: "The galectins", lhs: "g", rhs: "proto-type (dimers) · chimera-type (galectin-3, oligomers) · tandem-repeat", terms: { g: { sym: "galectins" } }, result: "all bind β-galactosides such as LacNAc",
            quotes: [{ src: "essentials4/ch36.txt", text: "Based on their CRD number and organization, galectins have been classified into three major groups: proto-type galectins (galectin-1, -2, -7, -10, -11, -13, -14, and -15), which contain a single CRD and may associate as homodimers;", cite: "Essentials ch. 36" }, { src: "essentials4/ch36.txt", text: "The N-glycan is bridged between two galectin-1 dimers, thus effectively creating a crystal latticework.", cite: "Essentials ch. 36" }] },
          { id: "theta", steps: [3], title: "How many sites carry a galectin", lhs: "th", rhs: "{c} / ({c} + {K} (1 + {lac} / {Kl}))", terms: { th: { sym: "θ" }, c: { sym: "c", val: fmt(S.c, 1), how: "galectin concentration (relative, an assumption)" }, K: { sym: "K", val: fmt(S.K, 1), how: "dissociation constant for glycoprotein LacNAc (relative)" }, lac: { sym: "[lactose]", val: String(S.lac), how: "competitor" }, Kl: { sym: "K<sub>lac</sub>", val: String(S.Klac), how: "lactose's dissociation constant (relative)" } }, result: fmt(o.th, 3),
            ask: { label: "with c = 10, K = 1, K_lac = 1 and lactose = 10 (all relative), what share of sites carries a galectin?", answer: 10 / 21, unit: "", tol: 0.02 },
            quotes: [{ src: "essentials4/ch36.txt", text: "Although most galectins bind weakly to simple β-galactosides, such as disaccharides or trisaccharides (Kd in the high micromolar to low millimolar range), they typically bind much stronger to natural glycoconjugate ligands (apparent Kd in the submicromolar range).", cite: "Essentials ch. 36" }] },
          { id: "gel", steps: [1, 2], title: "When a lattice forms (the gel point)", lead: "In mean-field theory (Flory and Stockmayer), units with f binding sites, each bonded with probability p, form a connected network once p exceeds 1/(f − 1).", lhs: "pc", rhs: "1 / ({f} − 1)", terms: { pc: { sym: "p<sub>c</sub>" }, f: { sym: "f", val: String(o.f), how: `free LacNAc sites per glycoprotein (${S.mgat5 ? "tetra" : "bi"}-antennary, ${S.polyLac} extra LacNAc repeats, ${fmt(100 * S.cap, 0)} % capped)` } }, result: o.f > 1 ? fmt(GL.gelPoint(o.f), 2) + (o.p > GL.gelPoint(o.f) ? ` < your p = ${fmt(o.p, 2)}: lattice` : ` > your p = ${fmt(o.p, 2)}: no lattice`) : "f ≤ 1: no network possible",
            sim: { what: "1500 units in the mean-field simulation, largest cluster at your p", val: fmt(100 * GL.meanField(o.f, Math.min(1, o.p), 1500, 99), 0) + " %", agree: null, why: "below the gel point the largest cluster stays tiny; above it, it takes a finite share of all units" } },
          { id: "tcell", steps: [1, 2], title: "The lattice as a brake on T cells", lhs: "x", rhs: "TCRs held in the lattice", terms: { x: { sym: "held" } }, result: fmt(100 * (o.tcrLocked || 0), 0) + " % of TCRs",
            quotes: [{ src: "papers/pereira2018.txt", text: "Galectin-3 is a key mediator of this complex, by establishing a molecular lattice through binding to polylactosamine structures in branched N-glycans.", cite: "Pereira et al. 2018" }, { src: "papers/debousser2020.txt", text: "The expression of ST6GalI transferase has been proposed to modulate binding of Galectin-1 to CD45 on T cells; α-2,6-sialylation of CD45 glycans caps the terminal Gal-β-1,4-GlcNAc-binding sites used as a ligand by Galectin-1, implying that reduced ST6GalI expression in activated T cells could lead to increased binding of Galectin-1, resulting in cell death.", cite: "De Bousser et al. 2020" }] },
        ];
      }
      const ctl = (label, opts, v, f) => h("label", {}, label, sel(opts, v, x => { f(x); update(); }));
      let lacSl = null;
      const PN = OL.formulas.panel;
      main.append(h("h1", {}, "G5 · Galectins and the lattice"), h("p", {}, "Galectins turn branched N-glycans into a network on the cell surface; on T cells that network decides how freely the TCR can move and cluster."),
        h("p", {}, "Sources: Essentials of Glycobiology chapter 36, Pereira et al. 2018 and De Bousser et al. 2020 (the reading list, read in full); the concentrations and bridging probability are model values."),
        h("div", { class: "tblbar" }, g), stepBox,
        h("div", { class: "card" }, h("div", { class: "partsgrid" },
          ctl("MGAT5 (β1-6 branch)", [[1, "on: tetra-antennary"], [0, "off: biantennary"]], 1, v => { S.mgat5 = v === "1"; }),
          OL.slider("poly-LacNAc repeats", 0, 2, 1, S.polyLac, v => { S.polyLac = v; update(); }, { fmt: v => String(v) }),
          OL.slider("share capped by α2-6 Sia (ST6GAL1)", 0, 1, 0.05, S.cap, v => { S.cap = v; update(); }, { fmt: v => v.toFixed(2) }),
          OL.slider("galectin concentration", 0.1, 30, 0, S.c, v => { S.c = v; update(); }, { log: true, fmt: v => v.toFixed(1) }),
          (lacSl = OL.slider("lactose", 0, 100, 1, S.lac, v => { S.lac = v; update(); }, { fmt: v => v.toFixed(0) })))),
        PN("1 · The membrane and one glycan", "Left: glycoproteins and TCRs on the T-cell surface with galectin cross-links. Right: one N-glycan with its free and capped LacNAc.", [h("div", { class: "row" }, memCv, glyCv)], fb.el("gal")),
        PN("2 · The gel point", "The largest cluster against the bond probability, for different numbers of free sites per glycoprotein (mean-field simulation); your setting in pink.", [curCv], h("div")),
        PN("3 · Experiment: wash in lactose", "Lactose flows over the cell and rises to 30 (relative) over 10 seconds; watch the lattice fall apart near its gel point and the curve build up as it happens.", [h("div", { class: "controls" }, h("button", { class: "btn expbtn", onclick: () => { S.lac = 0; wash.on = true; wash.t0 = performance.now(); wash.series = []; } }, "▶ wash in lactose"), h("span", { class: "note" }, "  (the lactose slider follows; set it back to 0 to start again)")), washCv], h("div")),
        OL.caseBox("an autoimmune mouse", "Mice lacking Mgat5 develop autoimmune disease.", "Using the lattice model, explain how losing one Golgi enzyme can make T cells more autoreactive.",
          "Without MGAT5 there are no β1-6 branches, so each glycoprotein carries fewer LacNAc sites; the galectin lattice no longer forms (the gel point rises above the available bond probability). TCRs are then free to cluster at the synapse, signalling is stronger and the activation threshold lower, so weak self-antigens can activate T cells.", "Pereira et al. 2018 (the quote in the cards)."),
        OL.yourWords([["Why does the number of LacNAc sites per glycoprotein matter more than the galectin concentration alone?", "A network forms only above the gel point 1/(f − 1): with few sites per glycoprotein (f) the threshold is high and even much galectin cannot connect everything, while with many sites a small bond probability suffices. Branching (MGAT5), poly-LacNAc and sialic-acid capping all change f."]]));
      function update() { compute(); if (steps[st.step].ok()) st.done[st.step] = true; K.stepCard(stepBox, steps, st, update); g.update(); drawAll(); drawWash(); fb.render(cards()); }
      function drawWash() {
        const c = washCv.getContext("2d"), W = 980, H = 240, l = 54, r = W - 12, t = 30, bb = H - 34; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, bb, t, r, "time after lactose arrives (s)", "largest cluster");
        const X = s => l + (r - l) * s / 10, Y = v => bb - (bb - t) * v, YL = v => bb - (bb - t) * v / 30;
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (let s = 0; s <= 10; s += 2) c.fillText(String(s), X(s), bb + 12); c.textAlign = "right"; for (const v of [0, 0.5, 1]) c.fillText(String(v), l - 4, Y(v) + 4);
        if (wash.series.length > 1) { c.strokeStyle = "#f59e0b"; c.lineWidth = 2; c.setLineDash([4, 3]); c.beginPath(); wash.series.forEach(([s, , lac], i) => i ? c.lineTo(X(s), YL(lac)) : c.moveTo(X(s), YL(lac))); c.stroke(); c.setLineDash([]);
          c.strokeStyle = "#7c3aed"; c.lineWidth = 3; c.beginPath(); wash.series.forEach(([s, v], i) => i ? c.lineTo(X(s), Y(v)) : c.moveTo(X(s), Y(v))); c.stroke(); }
        c.textAlign = "left"; c.fillStyle = "#7c3aed"; c.fillText("lattice (largest cluster)", r - 200, t + 12); c.fillStyle = "#b45309"; c.fillText("lactose (dashed, 0-30)", r - 200, t + 26);
        if (!wash.series.length) { c.fillStyle = "#94a3b8"; c.font = "13px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("press “wash in lactose”", W / 2, H / 2); }
        else { const sm = wash.series.map((x, i, A) => { const w = A.slice(Math.max(0, i - 6), i + 1); return [x[0], w.reduce((q, y) => q + y[1], 0) / w.length, x[2]]; }), start = sm[Math.min(6, sm.length - 1)][1], half = sm.find((x, i) => i > 6 && x[1] < 0.5 * start); if (half) OL.ov.draw(c, 6, 4, [{ tpl: "{h}: the lattice fell to half at t = " + fmt(half[0], 1) + " s, lactose " + fmt(half[2], 1), syms: { h: { t: "half-way", c: "#7c3aed", to: [X(half[0]), Y(half[1])] } } }], { size: 12, dark: false }); }
      }
      const tick = now => {
        if (wash.on) { const s = (now - wash.t0) / 1000; S.lac = 30 * Math.min(1, (s / 10) ** 2); /* lactose rises gradually: a quadratic ramp over 10 s */ compute(); const avg = (o.largest + GL.spatial(S, pts, 23).largest + GL.spatial(S, pts, 37).largest) / 3; wash.series.push([s, avg, S.lac]); if (lacSl) lacSl.set(S.lac); drawWash(); drawMem(); drawGlycan(); if (s >= 10) { wash.on = false; update(); } }
        if (now - tPrev > 120) { tPrev = now; pts.forEach((p, i) => { const s = o.inBig[i] ? 0.6 : 3; p.x = Math.max(10, Math.min(590, p.x + (Math.random() - 0.5) * s)); p.y = Math.max(24, Math.min(410, p.y + (Math.random() - 0.5) * s)); }); drawMem(); } anim = requestAnimationFrame(tick); };
      initPts(); update(); anim = requestAnimationFrame(tick); OL.cleanup.push(() => cancelAnimationFrame(anim));
      OL.test = { S, st, steps, update, get o() { return o; } };
    } });
})();
