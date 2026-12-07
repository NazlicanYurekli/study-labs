// Glycobiology Lab, module G9: cancer glycosylation - which glycans tumour cells change, the oncogenic programs behind each change,
// how lectins read them, and why the changes are selected (Essentials ch. 9, 15, 47, 48; links to G4, G5, G6, G8).
// Model: oncogenic programs multiply enzyme levels (the directions are from ch. 47; the factors are model values). N-glycans: at the
// core, MGAT3 (bisecting GlcNAc), MGAT4 (β1-4 branch) and MGAT5 (β1-6 branch) act at rates r3, r4, r5 during one Golgi passage; a
// bisected glycan is not branched further (a model assumption); the fractions follow exactly from the waiting times. Antenna ends:
// α2-6 Sia, α2-3 Sia or nothing, in proportion to ST6GAL1 : ST3GAL : 1; an α2-3-sialylated end becomes sialyl Lewis x/a with
// probability f/(f + 1) (f = α1-3/4 fucosyltransferases). O-glycans: the exact race of module G4. Hypoxia: oxygen from a vessel with
// zero-order consumption, C(x) = C0(1 − x/L)², L = √(2·D·C0/Q); HIF-1α activity 1/(1 + (C/C50)²). Clones: growth minus killing,
// fractions x_i(t) ∝ x_i0·e^(r_i t). All numbers except the directions from the sources are model values.
const CG = (() => {
  const BASE = { MGAT3: 0.15, MGAT4: 0.5, MGAT5: 0.4, FUT8: 1, ST6GAL1: 1, ST3GAL: 1, FUTLE: 0.3, C1GALT1: 1, ST6GALNAC1: 0.05, B3GNT6: 0.1, GCNT1: 0.6, ST3GAL1: 0.6, GCNT3: 0.5, SIALIN: 1 };
  const PROGRAMS = [
    ["ras", "oncogenic Ras, Src or Ets-1", { MGAT5: 3, ST6GAL1: 2 }],
    ["amp", "ST6GAL1 gene amplified", { ST6GAL1: 3 }],
    ["emt", "EMT (SNAIL, ZEB)", { ST6GAL1: 2, MGAT5: 2, MGAT3: 0.3, FUTLE: 2 }],
    ["epi", "MGAT3 silenced (DNA methylation)", { MGAT3: 0.2 }],
    ["fut8", "FUT8 up", { FUT8: 4 }],
    ["cosmc", "COSMC mutated (X-linked)", { C1GALT1: 0 }],
    ["st6n", "ST6GALNAC1 overexpressed", { ST6GALNAC1: 20 }],
    ["neuro", "neuroectodermal origin (melanoma, neuroblastoma)", {}]];
  function levels(P) {
    const L = { ...BASE };
    for (const [k, , fx] of PROGRAMS) if (P.on && P.on[k]) for (const [e, f] of Object.entries(fx)) L[e] *= f;
    const hh = P.hyp || 0; L.FUTLE *= 1 + 4 * hh; L.ST3GAL *= 1 + hh; L.SIALIN *= 1 + 3 * hh;
    if (P.noise) for (const e of Object.keys(L)) L[e] *= P.noise[e] || 1;
    return L;
  }
  // N-glycan core: bisecting (r3) stops branching; branching by MGAT4 (r4) and MGAT5 (r5) is independent before that; one passage, T = 1
  function nglycan(L, T = 1) {
    const r3 = L.MGAT3, r4 = L.MGAT4, r5 = L.MGAT5, eT = Math.exp(-r3 * T);
    const I = a => r3 > 0 ? r3 / (r3 + a) * (1 - Math.exp(-(r3 + a) * T)) : 0, J = a => eT * Math.exp(-a * T);
    const part = F => { const n = F(r4 + r5), o4 = F(r5) - n, o5 = F(r4) - n, b = F(0) - F(r4) - F(r5) + n; return { two: n, three: o4 + o5, four: b, only4: o4, only5: o5 }; };
    const B = part(I), U = part(J);
    const dist = { "2": U.two, "3": U.three, "4": U.four, "2b": B.two, "3b": B.three, "4b": B.four };
    return { pBis: 1 - eT, p5: B.only5 + B.four + U.only5 + U.four, p4: B.only4 + B.four + U.only4 + U.four, dist, ant: 2 * (U.two + B.two) + 3 * (U.three + B.three) + 4 * (U.four + B.four), fuc: L.FUT8 / (L.FUT8 + 0.5) };
  }
  function caps(L) { const a6 = L.ST6GAL1, a3 = L.ST3GAL, z = a6 + a3 + 1, f = L.FUTLE; return { p6: a6 / z, p3: a3 / z, p0: 1 / z, sle: a3 / z * f / (f + 1) }; }
  // the race of module G4, solved exactly: the first enzyme to act wins; none acts within tau with probability e^(−K tau)
  function oglycan(L, tau = 3) {
    const c1 = L.C1GALT1, s = L.ST6GALNAC1, b = L.B3GNT6, K1 = c1 + s + b, e1 = Math.exp(-K1 * tau), w = (1 - e1) / K1;
    const K2 = L.GCNT1 + L.ST3GAL1, e2 = Math.exp(-K2 * tau), w2 = (1 - e2) / K2, e3 = Math.exp(-L.GCNT3 * tau), T0 = c1 * w, C3 = b * w;
    return { "Tn": e1, "sialyl-Tn": s * w, "core 1 (T)": T0 * e2, "sialyl-T": T0 * L.ST3GAL1 * w2, "core 2": T0 * L.GCNT1 * w2, "core 3": C3 * e3, "core 4": C3 * (1 - e3) };
  }
  const READ = [["lpha", "L-PHA: the β1-6 branch"], ["epha", "E-PHA: the bisecting GlcNAc"], ["cfuc", "core fucose (FUT8)"], ["sna", "SNA: α2-6 sialic acid"], ["mal", "MAL: α2-3 sialic acid"],
    ["sle", "sialyl Lewis x and a"], ["gal", "galectin binding (free LacNAc)"], ["vva", "VVA: the Tn antigen"], ["stn", "anti-sialyl-Tn"], ["sig", "Siglec ligands (all sialic acid)"], ["gc", "Neu5Gc"], ["gd2", "GD2 ganglioside"]];
  function panel(P) {
    const L = levels(P), N = nglycan(L), C = caps(L), O = oglycan(L), d = P.diet == null ? 0.5 : P.diet;
    const sia = N.ant * (C.p6 + C.p3) + 4 * (O["sialyl-Tn"] + O["sialyl-T"]);   /* the 4 weighs the many O-glycans of a mucin (model value) */
    return { lpha: N.p5, epha: N.pBis, cfuc: N.fuc, sna: N.ant * C.p6, mal: N.ant * C.p3, sle: N.ant * C.sle, gal: N.ant * (1 - C.p6) * (1 - 0.5 * N.pBis), vva: O["Tn"], stn: O["sialyl-Tn"], sig: sia, gc: sia * 0.01 * d * L.SIALIN, gd2: P.on && P.on.neuro ? 1 : 0.05 };
  }
  const NORMAL = panel({ on: {}, hyp: 0, diet: 0.5 });
  const rel = P => { const p = panel(P); return Object.fromEntries(READ.map(([k]) => [k, p[k] / NORMAL[k]])); };
  // oxygen from a vessel with zero-order consumption (D µm²/s, C0 µM, Q µM/s) and the HIF-1α switch
  const O2 = { D: 2000, C0: 50, Q: 10, C50: 5 };
  const o2len = (P = O2) => Math.sqrt(2 * P.D * P.C0 / P.Q);
  const o2 = (x, P = O2) => { const Ln = o2len(P); return x >= Ln ? 0 : P.C0 * (1 - x / Ln) ** 2; };
  const hif = (c, P = O2) => 1 / (1 + (c / P.C50) ** 2);
  // clones of one tumour: growth follows the number of antennae (LacNAc ends feed the galectin lattice, which prolongs growth factor
  // signalling), killing follows sialic acid (ligands for inhibitory Siglecs). Both directions are from ch. 47; the rates are model values.
  const SEL = { g0: 0.3, lat: 0.5, kill: 0.7, nH: 6 };
  const CLONES = [["parental", null], ["hypersialylated", { ST6GAL1: 3, ST3GAL: 3, ST6GALNAC1: 6 }], ["more branched", { MGAT5: 3, MGAT4: 2 }]];
  function cloneRates(P, opt, K = SEL) {
    const anten = Pp => nglycan(levels(Pp)).ant, base = { ant: anten(P), sig: panel(P).sig };
    return CLONES.map(([name, noise]) => {
      const c = noise ? { ant: anten({ ...P, noise }), sig: panel({ ...P, noise }).sig } : base;
      const g = K.g0 * (1 + (opt.lattice ? K.lat * Math.log2(c.ant / base.ant) : 0));
      const k = opt.immune ? K.kill / (1 + Math.pow(c.sig / base.sig, K.nH)) : 0;
      return { name, ant: c.ant / base.ant, sia: c.sig / base.sig, g, k, r: g - k };
    });
  }
  const fractions = (x0, r, t) => { const w = x0.map((x, i) => x * Math.exp(r[i] * t)), s = w.reduce((a, b) => a + b, 0); return w.map(v => v / s); };
  return { BASE, PROGRAMS, levels, nglycan, caps, oglycan, READ, panel, NORMAL, rel, O2, o2len, o2, hif, SEL, CLONES, cloneRates, fractions };
})();
if (typeof module !== "undefined") module.exports = CG;

if (typeof OL !== "undefined") (() => {
  const h = OL.h, { sel, fmt } = OL.ui, K = OL.tablekit;
  OL.page({ id: "g9", refs: ["essentials4/ch47.txt", "essentials4/ch09.txt", "essentials4/ch48.txt", "essentials4/ch15.txt"], title: "G9 · Cancer glycosylation", sub: "what tumour cells change, why, and how lectins see it",
    blurb: "Switch on the oncogenic programs of a tumour cell (Ras, EMT, hypoxia, COSMC loss and more) and watch its N- and O-glycans change next to a normal cell. Read the cell with a lectin panel, run a biopsy through a flow cytometer, solve mystery tumours, and see why some glycan changes win.",
    build: main => {
      const S = { on: {}, hyp: 0, diet: 0.5, x: 60, seen: new Set(), solved: new Set(), mystery: 0, game: false, ch: ["lpha", "sna", "vva"], noiseSd: 0.35, mix: { normal: 0.4, yours: 0.3, core: 0.2, cosmc: 0.1 }, immune: true, lattice: true };
      const st = { step: 0, done: [false, false, false, false, false, false, false] };
      const tissueCv = h("canvas", { width: "980", height: "170", style: "cursor:ew-resize" }), cellCv = h("canvas", { width: "980", height: "372" }), panelCv = h("canvas", { width: "980", height: "396" });
      const cytoCv = h("canvas", { width: "980", height: "364" }), selCv = h("canvas", { width: "980", height: "280" });
      const stepBox = h("div", { class: "card-step" }), progRow = h("div", { class: "controls" }), gameMsg = h("span", { class: "note" }), cytoMsg = h("span", { class: "note" }, "no cells measured yet"), selMsg = h("span", { class: "note" });
      const P = () => ({ on: S.on, hyp: S.hyp, diet: S.diet });
      const MYST = [{ name: "mystery tumour A", on: { ras: true }, hyp: 0.2 }, { name: "mystery tumour B", on: { cosmc: true }, hyp: 0 }, { name: "mystery tumour C", on: { emt: true, ras: true }, hyp: 0.5 },
        { name: "mystery tumour D", on: { amp: true, fut8: true }, hyp: 0 }, { name: "mystery tumour E", on: { neuro: true, st6n: true }, hyp: 0.8 }];
      // ------------------------------------------------------------ picture 1: a strip of tumour tissue (drag the cell) and two cells
      function drawTissue() {
        const c = tissueCv.getContext("2d"), W = 980, H = 170, X = x => 70 + x * 2.6, Ln = CG.o2len(); c.clearRect(0, 0, W, H);
        for (let x = 0; x <= 330; x += 2) { const v = CG.o2(x) / CG.O2.C0; c.fillStyle = `rgb(${255 - 40 * v},${200 + 50 * v},${200 + 40 * v})`; c.fillRect(X(x), 20, 2 * 2.6 + 1, 110); }
        c.fillStyle = "#dc2626"; c.fillRect(20, 20, 48, 110); c.fillStyle = "#fff"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("vessel", 44, 80);
        for (let k = 0; k < 60; k++) { const x = 8 + (k * 53) % 320, y = 28 + (k * 37) % 96; c.strokeStyle = "rgba(100,116,139,0.4)"; c.beginPath(); c.arc(X(x), y, 6, 0, 2 * Math.PI); c.stroke(); }
        c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.beginPath(); for (let x = 0; x <= 330; x += 2) { const y = 125 - 95 * CG.o2(x) / CG.O2.C0; x ? c.lineTo(X(x), y) : c.moveTo(X(x), y); } c.stroke();
        c.strokeStyle = "#7c3aed"; c.setLineDash([5, 4]); c.beginPath(); for (let x = 0; x <= 330; x += 2) { const y = 125 - 95 * CG.hif(CG.o2(x)); x ? c.lineTo(X(x), y) : c.moveTo(X(x), y); } c.stroke(); c.setLineDash([]);
        const px = X(S.x), py = 75, pulse = 0.5 + 0.5 * Math.sin(performance.now() / 250);
        c.fillStyle = "#fde68a"; c.strokeStyle = "#b45309"; c.lineWidth = 2.5; c.beginPath(); c.arc(px, py, 11 + 2 * pulse, 0, 2 * Math.PI); c.fill(); c.stroke();
        c.fillStyle = "#334155"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("O₂ (black)", W - 200, 36); c.fillStyle = "#7c3aed"; c.fillText("HIF-1α activity (dashes)", W - 200, 50);
        c.fillStyle = "#64748b"; c.textAlign = "center"; for (let x = 0; x <= 300; x += 50) c.fillText(x + " µm", X(x), 145);
        OL.ov.draw(c, W - 8, H - 4, [{ tpl: "{C} = C₀(1 − x/{L})² = " + fmt(CG.o2(S.x), 1) + " µM at x = " + fmt(S.x, 0) + " µm,  {L} = √(2DC₀/Q) = " + fmt(Ln, 0) + " µm", syms: { C: { t: "C", c: "#0f172a", to: [px, 125 - 95 * CG.o2(S.x) / CG.O2.C0] }, L: { t: "L", c: "#dc2626", to: [X(Ln), 125] } } }], { anchor: "br", size: 12, dark: false });
        if (!st.done[2]) OL.ov.pointer(c, px, py - 12, "drag the cell");
      }
      let tDrag = false;
      const tX = e => { const r = tissueCv.getBoundingClientRect(); return Math.max(0, Math.min(330, ((e.clientX - r.left) * 980 / r.width - 70) / 2.6)); };
      tissueCv.addEventListener("mousedown", e => { tDrag = true; S.x = tX(e); S.hyp = CG.hif(CG.o2(S.x)); hypSl.set(S.hyp); update(); });
      // SNFG drawings of sampled glycans
      const rngOf = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      function nTree(g) {
        const n = { 1: ["GlcNAc", [0, 0], null, ""], 2: ["GlcNAc", [0, 1], 1, "β4"], 3: ["Man", [0, 2], 2, "β4"], 4: ["Man", [-1.2, 3], 3, "α3"], 5: ["Man", [1.2, 3], 3, "α6"] };
        if (g.fuc) n.F = ["Fuc", [0.9, 0.3], 1, "α6"];
        if (g.bis) n.B = ["GlcNAc", [0, 3], 3, "β4"];
        const arms = [["a1", -1.75, 4, "β2"], ...(g.b4 ? [["a4", -0.65, 4, "β4"]] : []), ["a2", 0.65, 4, "β2"], ...(g.b5 ? [["a5", 1.75, 4, "β6"]] : [])];
        arms.forEach(([id, x, , l], i) => { n[id] = ["GlcNAc", [x, 4], id === "a1" || id === "a4" ? 4 : 5, l]; n[id + "g"] = ["Gal", [x, 5], id, "β4"]; const cap = g.caps[i % g.caps.length];
          if (cap === "6") n[id + "s"] = ["Neu5Ac", [x, 6], id + "g", "α6"]; else if (cap === "3" || cap === "x") n[id + "s"] = ["Neu5Ac", [x, 6], id + "g", "α3"]; if (cap === "x") n[id + "f"] = ["Fuc", [x + 0.42, 4.45], id, "α3"]; });
        return n;
      }
      function sampleN(Pp, rnd) {
        const L = CG.levels(Pp), N = CG.nglycan(L), C = CG.caps(L), u = rnd(); let acc = 0, key = "2";
        for (const [k, v] of Object.entries(N.dist)) { acc += v; if (u <= acc) { key = k; break; } }
        const nArm = +key[0], bis = key.length > 1, b4 = nArm === 4 || (nArm === 3 && rnd() < N.p4 / Math.max(1e-9, N.p4 + N.p5)), b5 = nArm === 4 || (nArm === 3 && !b4);
        const caps = Array.from({ length: nArm }, () => { const v = rnd(); if (v < C.p6) return "6"; if (v < C.p6 + C.p3) return rnd() < C.sle / Math.max(1e-9, C.p3) ? "x" : "3"; return "0"; });
        return { bis, b4, b5, fuc: rnd() < N.fuc, caps };
      }
      function sampleO(Pp, rnd) { const O = CG.oglycan(CG.levels(Pp)), u = rnd(); let acc = 0; for (const [k, v] of Object.entries(O)) { acc += v; if (u <= acc) return k; } return "core 2"; }
      function drawCell(c, x0, w, title, Pp, seed) {
        const rnd = rngOf(seed), yM = 300;
        c.fillStyle = "#fefce8"; c.fillRect(x0, yM, w, 34); c.strokeStyle = "#a16207"; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, yM); c.lineTo(x0 + w, yM); c.stroke();
        c.fillStyle = "#0f172a"; c.font = "bold 13px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(title, x0 + 6, 18);
        for (let i = 0; i < 4; i++) { const gx = x0 + 52 + i * 92; c.strokeStyle = "#64748b"; c.lineWidth = 3; c.beginPath(); c.moveTo(gx, yM); c.lineTo(gx, yM - 56); c.stroke(); SNFG.tree(c, nTree(sampleN(Pp, rnd)), gx, yM - 62, 15, 10, { labels: false }); }
        const mx = x0 + w - 70; c.strokeStyle = "#94a3b8"; c.lineWidth = 5; c.beginPath(); c.moveTo(mx, yM); c.lineTo(mx, yM - 250); c.stroke();
        for (let k = 0; k < 7; k++) { const t = sampleO(Pp, rnd), yy = yM - 30 - k * 33, side = k % 2 ? 1 : -1; c.strokeStyle = "#94a3b8"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(mx, yy); c.lineTo(mx + side * 12, yy); c.stroke(); SNFG.tree(c, OG.TREES[t], mx + side * 22, yy + 4, 12, 9, { labels: false }); }
        c.fillStyle = "#64748b"; c.font = "10px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("mucin", mx, yM + 14); c.fillText("N-glycoproteins (four sampled N-glycans)", x0 + 190, yM + 14);
      }
      function drawCells() {
        const c = cellCv.getContext("2d"); c.clearRect(0, 0, 980, 372); c.fillStyle = "#fff"; c.fillRect(0, 0, 980, 372);
        const seed = 7 + Object.keys(S.on).filter(k => S.on[k]).join("").length * 13 + Math.round(S.hyp * 20);
        drawCell(c, 6, 480, "normal epithelial cell", { on: {}, hyp: 0, diet: S.diet }, 11);
        drawCell(c, 494, 480, "tumour cell: " + (Object.keys(S.on).filter(k => S.on[k]).length ? CG.PROGRAMS.filter(([k]) => S.on[k]).map(p => p[1].split(" (")[0]).join(", ") : "no program yet") + (S.hyp > 0.05 ? " · hypoxia " + fmt(S.hyp, 2) : ""), P(), seed);
        c.strokeStyle = "#e2e8f0"; c.beginPath(); c.moveTo(490, 8); c.lineTo(490, 332); c.stroke();
        c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; ["GlcNAc", "Man", "Gal", "Neu5Ac", "Fuc", "GalNAc"].forEach((r, i) => { const x = 180 + i * 110; SNFG.symbol(c, x, 360, r, 11); c.fillStyle = "#334155"; c.fillText(r, x + 10, 364); });
      }
      // ------------------------------------------------------------ picture 2: the lectin and antibody panel
      function drawPanel() {
        const c = panelCv.getContext("2d"), W = 980, H = 396, l = 250, r = W - 70, t = 30; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        const now = CG.rel(P()), tgt = S.game ? CG.rel(MYST[S.mystery]) : null, X = v => l + (r - l) * (Math.log10(Math.max(0.05, Math.min(20, v))) + Math.log10(20)) / (2 * Math.log10(20)), rowH = 26;
        c.strokeStyle = "#cbd5e1"; c.beginPath(); c.moveTo(X(1), t - 8); c.lineTo(X(1), t + rowH * CG.READ.length); c.stroke();
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (const v of [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20]) c.fillText(v + "×", X(v), t + rowH * CG.READ.length + 16);
        c.fillText("signal relative to a normal epithelial cell (log scale)", (l + r) / 2, t + rowH * CG.READ.length + 36);
        CG.READ.forEach(([k, name], i) => { const y = t + i * rowH, v = now[k];
          c.fillStyle = "#0f172a"; c.textAlign = "right"; c.font = "12px -apple-system, sans-serif"; c.fillText(name, l - 10, y + 15);
          c.fillStyle = v >= 1 ? "#0f766e" : "#b45309"; c.fillRect(Math.min(X(1), X(v)), y + 4, Math.abs(X(v) - X(1)), 14);
          c.fillStyle = "#0f172a"; c.textAlign = "left"; c.fillText(fmt(v, v < 10 ? 2 : 1) + "×", Math.max(X(1), X(v)) + 6, y + 15);
          if (tgt) { const tx = X(tgt[k]), ok = Math.abs(Math.log(v / tgt[k])) < Math.log(1.25); c.strokeStyle = ok ? "#16a34a" : "#dc2626"; c.lineWidth = 3; c.beginPath(); c.moveTo(tx, y + 1); c.lineTo(tx, y + 21); c.stroke(); } });
        if (tgt) { c.fillStyle = "#dc2626"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("| " + MYST[S.mystery].name + ": its measured signals (green when yours is within 25 %)", l, 18); }
      }
      // ------------------------------------------------------------ picture 3: a flow cytometer
      const POPS = { normal: ["normal epithelium", "#64748b", () => ({ on: {}, hyp: 0, diet: S.diet })], yours: ["your tumour cell", "#0f766e", () => P()], core: ["hypoxic tumour core", "#7c3aed", () => ({ on: { ras: true }, hyp: 0.9, diet: S.diet })], cosmc: ["COSMC-null subclone", "#ea580c", () => ({ on: { ras: true, cosmc: true }, hyp: 0.4, diet: S.diet })] };
      const cyto = { on: false, cells: [], flying: [], hist: {}, n: 0, target: 2000, last: 0, rnd: Math.random };
      const zg = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
      function measureOne() {
        const keys = Object.keys(S.mix), tot = keys.reduce((a, k) => a + S.mix[k], 0); let u = Math.random() * tot, pop = keys[0]; for (const k of keys) { u -= S.mix[k]; if (u <= 0) { pop = k; break; } }
        const noise = Object.fromEntries(Object.keys(CG.BASE).map(e => [e, Math.exp(S.noiseSd * zg())])), base = POPS[pop][2](), p = CG.panel({ ...base, noise });
        const vals = Object.fromEntries(CG.READ.map(([k]) => [k, Math.log10(Math.max(1e-3, p[k] / CG.NORMAL[k] * Math.exp(0.15 * zg())))]));
        return { pop, vals };
      }
      function cytoTick(now) {
        if (cyto.on && now - cyto.last > 25) { cyto.last = now; for (let i = 0; i < 6 && cyto.n < cyto.target; i++) { const m = measureOne(); cyto.cells.push(m); cyto.flying.push({ m, y: 300, t0: now }); cyto.n++; } if (cyto.n >= cyto.target) { cyto.on = false; cytoMsg.textContent = cyto.n + " cells measured"; update(); } else cytoMsg.textContent = cyto.n + " cells measured…"; }
        cyto.flying = cyto.flying.filter(f => now - f.t0 < 900);
      }
      function drawCyto(now) {
        const c = cytoCv.getContext("2d"), W = 980, H = 364; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        c.fillStyle = "#e0f2fe"; c.fillRect(40, 20, 50, 280); c.strokeStyle = "#0369a1"; c.strokeRect(40, 20, 50, 280);
        c.strokeStyle = "rgba(34,197,94,0.9)"; c.lineWidth = 3; c.beginPath(); c.moveTo(10, 120); c.lineTo(120, 120); c.stroke(); c.fillStyle = "#15803d"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("laser", 96, 112);
        for (const f of cyto.flying) { const u = (now - f.t0) / 900, y = 300 - 280 * u, col = POPS[f.m.pop][1]; c.fillStyle = Math.abs(y - 120) < 10 ? "#fef08a" : col; c.beginPath(); c.arc(65 + 10 * Math.sin(f.t0), y, 5, 0, 2 * Math.PI); c.fill(); }
        S.ch.forEach((k, j) => {
          const l = 150 + j * 275, r = l + 250, t = 30, b = H - 84, nb = 40, lo = -1.5, hi = 1.5, bins = Object.fromEntries(Object.keys(POPS).map(p => [p, new Array(nb).fill(0)]));
          for (const cl of cyto.cells) { const i = Math.floor((cl.vals[k] - lo) / (hi - lo) * nb); if (i >= 0 && i < nb) bins[cl.pop][i]++; }
          const mx = Math.max(5, ...Object.values(bins).flat());
          c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.beginPath(); c.moveTo(l, t); c.lineTo(l, b); c.lineTo(r, b); c.stroke();
          for (const [p, arr] of Object.entries(bins)) { c.strokeStyle = POPS[p][1]; c.lineWidth = 2; c.beginPath(); arr.forEach((v, i) => { const x = l + (r - l) * (i + 0.5) / nb, y = b - (b - t) * v / mx; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); }
          c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(CG.READ.find(x => x[0] === k)[1], (l + r) / 2, 18);
          c.font = "10px -apple-system, sans-serif"; c.fillStyle = "#5d6675"; for (const v of [-1, 0, 1]) c.fillText(v === 0 ? "1×" : v < 0 ? "0.1×" : "10×", l + (r - l) * (v - lo) / (hi - lo), b + 12); c.fillText("fluorescence relative to normal (log)", (l + r) / 2, b + 26);
        });
        c.textAlign = "left"; c.font = "12px -apple-system, sans-serif"; Object.entries(POPS).forEach(([k, [name, col]], i) => { c.fillStyle = col; c.fillText("● " + name + ", " + fmt(100 * S.mix[k] / Object.values(S.mix).reduce((a, b) => a + b, 0), 0) + " % of the biopsy", 150 + (i % 2) * 420, H - 26 + Math.floor(i / 2) * 16); });
      }
      // ------------------------------------------------------------ picture 4: selection of glycan variants
      const selRun = { on: false, t: 0, series: [], last: 0, done: [] };
      function selStep(dt) { const R = CG.cloneRates(P(), { immune: S.immune, lattice: S.lattice }); selRun.t += dt; const fr = CG.fractions([0.98, 0.01, 0.01], R.map(x => x.r), selRun.t); selRun.series.push([selRun.t, ...fr]); if (selRun.t >= 60) { selRun.on = false; selRun.done.push({ immune: S.immune, lattice: S.lattice }); selMsg.textContent = "after 60 days: " + R.map((x, i) => x.name + " " + fmt(100 * fr[i], 0) + " %").join(", "); update(); } }
      function drawSel() {
        const c = selCv.getContext("2d"), W = 980, H = 280, l = 60, r = W - 300, t = 20, b = H - 34; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, b, t, r, "days", "share of the tumour");
        const X = d => l + (r - l) * d / 60, Y = v => b - (b - t) * v, cols = ["#94a3b8", "#7c3aed", "#0f766e"];
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (let d = 0; d <= 60; d += 10) c.fillText(String(d), X(d), b + 13); c.textAlign = "right"; for (const v of [0, 0.5, 1]) c.fillText(fmt(100 * v, 0) + " %", l - 4, Y(v) + 4);
        if (selRun.series.length > 1) for (let k = 2; k >= 0; k--) { c.fillStyle = cols[k]; c.beginPath(); c.moveTo(X(selRun.series[0][0]), Y(0)); for (const p of selRun.series) { let cum = 0; for (let j = 0; j <= k; j++) cum += p[1 + j]; c.lineTo(X(p[0]), Y(cum)); } c.lineTo(X(selRun.series[selRun.series.length - 1][0]), Y(0)); c.closePath(); c.fill(); }
        const R = CG.cloneRates(P(), { immune: S.immune, lattice: S.lattice });
        c.textAlign = "left"; c.font = "12px -apple-system, sans-serif"; R.forEach((x, i) => { c.fillStyle = cols[i]; c.fillRect(r + 16, t + 10 + i * 56, 12, 12); c.fillStyle = "#0f172a"; c.fillText(x.name, r + 34, t + 21 + i * 56); c.fillStyle = "#475569"; c.font = "11px -apple-system, sans-serif"; c.fillText("antennae " + fmt(x.ant, 2) + "×, sialic acid " + fmt(x.sia, 2) + "×", r + 34, t + 36 + i * 56); c.fillText("grows " + fmt(x.g, 3) + " − killed " + fmt(x.k, 3) + " = " + fmt(x.r, 3) + "/day", r + 34, t + 50 + i * 56); c.font = "12px -apple-system, sans-serif"; });
        if (!selRun.series.length) { c.fillStyle = "#94a3b8"; c.textAlign = "center"; c.fillText("press “run 60 days”: 98 % parental cells, 1 % of each variant", (l + r) / 2, (t + b) / 2); }
      }
      // ------------------------------------------------------------ steps, cards, controls
      const on = k => !!S.on[k];
      const steps = [
        { title: "Step 1: a normal cell and its glycans", guide: { what: "Picture 1 draws four sampled N-glycans and a mucin of a normal epithelial cell next to a tumour cell that has no program yet.", why: "Tumour glycans are not random: “a very limited subset of changes are correlated with malignant transformation and tumor progression” (Essentials ch. 47).", doit: "Compare the two cells, then look at the panel in picture 2: every bar is 1× for now.", see: "Mostly bi- and some tri-antennary N-glycans with mixed sialic acids; mucin O-glycans mostly core 2 and sialyl-T." }, ok: () => true },
        { title: "Step 2: switch on oncogenic Ras", guide: { what: "Oncogenic Ras, Src or Ets-1 raise MGAT5 and ST6GAL1 transcription (ch. 47).", why: "More MGAT5 means more β1-6 branches (read by L-PHA), larger glycans with more LacNAc ends, and more α2-6 sialic acid (read by SNA).", doit: "Click “oncogenic Ras” and predict which bars move before you look.", see: "Tetra-antennary glycans in picture 1; L-PHA and SNA up in picture 2." }, ok: () => on("ras") },
        { title: "Step 3: move the cell away from its vessel", guide: { what: "Oxygen from the vessel is used up within L = √(2DC₀/Q); further away the cell is hypoxic and HIF-1α turns on.", why: "HIF-1α induces glycosylation genes, enhancing sialyl Lewis x and a, and up-regulates the sialin transporter that brings dietary Neu5Gc in (ch. 47).", doit: "Drag the yellow cell in the tissue strip from the vessel into the tumour.", see: "Beyond about 140 µm the HIF-1α curve rises; sialyl Lewis bars and Neu5Gc climb." }, ok: () => S.hyp >= 0.6 },
        { title: "Step 4: lose COSMC", guide: { what: "C1GALT1 needs its chaperone COSMC, whose gene sits on the X chromosome.", why: "A single mutation can remove it, and then O-glycans stop at Tn or sialyl-Tn (ch. 47; module G4 shows the race).", doit: "Click “COSMC mutated”.", see: "The mucin in picture 1 carries bare GalNAc and sialyl-Tn; VVA and anti-sialyl-Tn rise many-fold." }, ok: () => on("cosmc") },
        { title: "Step 5: run a biopsy through the flow cytometer", guide: { what: "A biopsy mixes normal epithelium, your tumour cell, a hypoxic core and a COSMC-null subclone; every cell also varies a little in its enzymes.", why: "Lectin flow cytometry measures each cell's signal, so mixed populations show up as separate peaks.", doit: "Choose three channels, set the mixture, and press “run 2000 cells”.", see: "Peaks that separate the populations in one channel and overlap in another." }, ok: () => cyto.n >= 1000 },
        { title: "Step 6: solve two mystery tumours", guide: { what: "Each mystery tumour was made by a hidden set of programs; its measured signals are the marks on the panel.", why: "Reading a lectin profile backwards into the biology is what the panel is for (ch. 48 names what each lectin reads).", doit: "Press “a mystery tumour”, then switch programs and drag the cell until every mark turns green.", see: "A match when all twelve signals are within 25 %." }, ok: () => S.solved.size >= 2 },
        { title: "Step 7: why the changes are selected", guide: { what: "One tumour holds two rare variants: one with more sialyltransferase (more Siglec ligands, 1 %) and one with more MGAT4 and MGAT5 (more antennae, 1 %).", why: "“Given that cancer is a ‘microevolutionary’ process in which only the fittest cells survive, and that tumors are under immune surveillance pressure, it is likely that these specific glycan changes are selected” (ch. 47).", doit: "Run 60 days with immune pressure on, then switch it off and run again.", see: "Under immune pressure the hypersialylated variant takes over (its Siglec brake); without it the branched variant grows fastest." }, ok: () => selRun.done.some(d => d.immune) && selRun.done.some(d => !d.immune) },
      ];
      const chips = OL.formulas.chips(steps, st, k => { st.step = k; update(); });
      const fb = OL.formulas.boards({ colors: {}, onLight: () => {}, onPick: () => {}, onChange: () => update() }, { tissue: ["nonrandom", "o2", "programs"], panel: ["branch", "caps", "otrunc", "lectins", "neu5gc"], cyto: ["cyto"], sel: ["select", "consequences"] });
      function cards() {
        const L = CG.levels(P()), N = CG.nglycan(L), C = CG.caps(L), O = CG.oglycan(L), R = CG.cloneRates(P(), { immune: S.immune, lattice: S.lattice }), Ln = CG.o2len();
        return [
          { id: "nonrandom", steps: [0, 6], title: "The changes are not random", lhs: "chg", rhs: "too much, too little, truncated, rarely new", terms: { chg: { sym: "tumour glycans" } }, result: "a small, repeated set of changes",
            quotes: [{ src: "essentials4/ch47.txt", text: "Glycan changes in malignant cells take a variety of forms: loss of expression or excessive expression of certain glycans, increased expression of incomplete or truncated glycans, and, less commonly, the appearance of novel glycans.", cite: "Essentials ch. 47" }, { src: "essentials4/ch47.txt", text: "However, this is not simply the random consequence of disordered biosynthesis in tumor cells.", cite: "Essentials ch. 47" }] },
          { id: "o2", steps: [2], title: "How far oxygen reaches from a vessel", lhs: "L", rhs: "√(2 {D} {C0} / {Q})", terms: { L: { sym: "L" }, D: { sym: "D", val: CG.O2.D + " µm²/s", how: "diffusion coefficient of O₂ in tissue (model value)" }, C0: { sym: "C<sub>0</sub>", val: CG.O2.C0 + " µM", how: "O₂ at the vessel wall (model value)" }, Q: { sym: "Q", val: CG.O2.Q + " µM/s", how: "O₂ use by the cells, the same everywhere while there is O₂ (model value)" } }, result: fmt(Ln, 0) + " µm; the cell at " + fmt(S.x, 0) + " µm sees " + fmt(CG.o2(S.x), 1) + " µM, HIF-1α " + fmt(CG.hif(CG.o2(S.x)), 2),
            ask: { label: "With D = 2000 µm²/s, C₀ = 50 µM and Q = 10 µM/s, how far does oxygen reach (L, in µm)?", answer: Math.sqrt(2 * 2000 * 50 / 10), unit: "µm", tol: 0.02 },
            deriv: ["Diffusion against steady use", ["At steady state the oxygen that diffuses in is used up: D·d²C/dx² = Q wherever C > 0.", "Integrating twice with C(0) = C₀ and, at the far edge L, C = 0 and no flux (dC/dx = 0) gives C(x) = (Q/2D)(L − x)².", "At x = 0 this must equal C₀, so L = √(2DC₀/Q), and C(x) = C₀(1 − x/L)².", "Quadrupling the use Q halves the reach; beyond L the cells have no oxygen and turn on HIF-1α (the tests check this against a numerical solution)."]] },
          { id: "programs", steps: [1, 2, 3], title: "Oncogenic programs behind the changes", lhs: "prog", rhs: "oncogenes, hypoxia, EMT, mutation, silencing → enzyme levels", terms: { prog: { sym: "programs" } }, result: "MGAT5 " + fmt(L.MGAT5 / CG.BASE.MGAT5, 1) + "×, MGAT3 " + fmt(L.MGAT3 / CG.BASE.MGAT3, 2) + "×, ST6GAL1 " + fmt(L.ST6GAL1, 1) + "×, α1-3/4 FUT " + fmt(L.FUTLE / CG.BASE.FUTLE, 1) + "×, C1GALT1 " + fmt(L.C1GALT1, 1) + "× (the factors are model values)",
            quotes: [{ src: "essentials4/ch47.txt", text: "Increased transcription of the MGAT5 gene is induced by various oncogenic transcription factors, as well as viral- and chemical-induced carcinogenesis.", cite: "Essentials ch. 47" }, { src: "essentials4/ch47.txt", text: "ST6GAL1 is likewise up-regulated by oncogenic ras isoforms, as well as through gene amplification.", cite: "Essentials ch. 47" }, { src: "essentials4/ch47.txt", text: "HIF-1α induces transcription of several glycosylation genes, leading to altered tumor glycans, including enhanced SLex and SLea expression.", cite: "Essentials ch. 47" }, { src: "essentials4/ch47.txt", text: "Cancer cells with a mesenchymal phenotype up-regulate ST6GAL1 and MGAT5, while down-regulating MGAT3.", cite: "Essentials ch. 47, EMT" }, { src: "essentials4/ch47.txt", text: "Down-regulation of glycosylation genes by DNA methylation or histone deacetylation/trimethylation may silence glycosylation genes that appear to suppress tumor progression in some types of cancers, like MGAT3 or ST6GAL1.", cite: "Essentials ch. 47" }, { src: "essentials4/ch47.txt", text: "Increased FUT8, which transfers the core α1-6Fuc to N-glycans, also enhances tumor progression.", cite: "Essentials ch. 47" }] },
          { id: "branch", steps: [1], title: "Branching against bisecting at the core", lhs: "pb", rhs: "1 − e<sup>−{r3}</sup>", terms: { pb: { sym: "P(bisected)" }, r3: { sym: "r<sub>3</sub>", val: fmt(L.MGAT3, 3), how: "MGAT3 activity per Golgi passage (model value); while it has not acted, MGAT4 (r<sub>4</sub> = " + fmt(L.MGAT4, 2) + ") and MGAT5 (r<sub>5</sub> = " + fmt(L.MGAT5, 2) + ") can add branches" } }, result: fmt(100 * N.pBis, 1) + " % bisected; β1-6 branch on " + fmt(100 * N.p5, 1) + " %; mean " + fmt(N.ant, 2) + " antennae",
            ask: { label: "If MGAT3 acts at r₃ = 0.5 per passage, what fraction of N-glycans ends up bisected (in %)?", answer: 100 * (1 - Math.exp(-0.5)), unit: "%", tol: 0.02 },
            deriv: ["Waiting times decide", ["Each enzyme acts after a random waiting time with rate r; the chance that MGAT3 has acted within one passage is 1 − e<sup>−r<sub>3</sub></sup>.", "Here a bisected glycan is not branched further (a model assumption); before that, MGAT4 and MGAT5 add their branches independently.", "Averaging e<sup>−a·w</sup> over the branching window w = min(t<sub>MGAT3</sub>, 1) gives every fraction exactly: r<sub>3</sub>/(r<sub>3</sub> + a)·(1 − e<sup>−(r<sub>3</sub>+a)</sup>) for the bisected part plus e<sup>−r<sub>3</sub></sup>·e<sup>−a</sup> for the rest."]],
            quotes: [{ src: "essentials4/ch09.txt", text: "This substrate may accept the bisecting GlcNAc from MGAT3, or a Fuc from FUT8, or a GlcNAc from the branching enzymes MGAT4A, MGAT4B, MGAT5, or MGAT5B in mammals.", cite: "Essentials ch. 9" }, { src: "essentials4/ch09.txt", text: "Additional branches can be initiated at C-4 of the core α1-3Man by GlcNAc-TIV (MGAT4A, MGAT4B, MGAT4C) and at C-6 of the core α1-6Man by GlcNAc-TV (MGAT5) to yield tri- and tetra-antennary N-glycans", cite: "Essentials ch. 9" }, { src: "essentials4/ch47.txt", text: "However, in this case, tumor progression is suppressed by the presence of N-glycans with the bisecting GlcNAc.", cite: "Essentials ch. 47, MGAT3" }, { src: "essentials4/ch47.txt", text: "Thus, the effects of MGAT3 on cancer progression depend on tissue context.", cite: "Essentials ch. 47" }] },
          { id: "caps", steps: [1, 2], title: "How each antenna ends", lhs: "p6", rhs: "{a6} / ({a6} + {a3} + 1)", terms: { p6: { sym: "p<sub>α2-6</sub>" }, a6: { sym: "ST6GAL1", val: fmt(L.ST6GAL1, 2), how: "relative activity" }, a3: { sym: "ST3GAL", val: fmt(L.ST3GAL, 2), how: "relative activity; an α2-3 end becomes sialyl Lewis x/a with probability f/(f + 1), f = α1-3/4 FUT = " + fmt(L.FUTLE, 2) } }, result: "α2-6 " + fmt(100 * C.p6, 0) + " %, α2-3 " + fmt(100 * C.p3, 0) + " % (of which sialyl Lewis " + fmt(100 * C.sle / C.p3, 0) + " %), uncapped " + fmt(100 * C.p0, 0) + " %",
            quotes: [{ src: "essentials4/ch47.txt", text: "Increased α2-6Sia on N-glycans, due to ST6GAL1 up-regulation in cancer cells, enhances integrin-mediated cell motility and protects cells against apoptosis induced by galectins, death receptor ligands, and chemotherapeutic drugs.", cite: "Essentials ch. 47" }, { src: "essentials4/ch47.txt", text: "Possible mechanisms by which increased N-glycan branching and extension enhances progression include lattice formation via galectin binding to poly-N-acetyllactosamines (LacNAc) leading to prolonged growth factor signaling, and the generation of sialyl-Lewis x (SLex) tetrasaccharides recognized by selectins because of increased outer-chain sialylation and fucosylation", cite: "Essentials ch. 47" }] },
          { id: "otrunc", steps: [3], title: "Truncated O-glycans", lhs: "tn", rhs: "e<sup>−({c1} + {s6} + {b3}) τ</sup>", terms: { tn: { sym: "Tn" }, c1: { sym: "C1GALT1", val: fmt(L.C1GALT1, 2), how: "needs COSMC (module G4)" }, s6: { sym: "ST6GALNAC1", val: fmt(L.ST6GALNAC1, 2), how: "makes sialyl-Tn, which is not extended" }, b3: { sym: "B3GNT6", val: fmt(L.B3GNT6, 2), how: "makes core 3" } }, result: "Tn " + fmt(100 * O["Tn"], 1) + " %, sialyl-Tn " + fmt(100 * O["sialyl-Tn"], 1) + " % of mucin sites (τ = 3)",
            ask: { label: "COSMC is lost (C1GALT1 = 0), ST6GALNAC1 = 0.05, B3GNT6 = 0.1, τ = 3: what share of sites stays bare Tn (in %)?", answer: 100 * Math.exp(-0.45), unit: "%", tol: 0.02 },
            quotes: [{ src: "essentials4/ch47.txt", text: "The appearance of excessive Tn and STn on tumor cells correlates in some instances with silencing of the COSMC gene (C1GALT1C1).", cite: "Essentials ch. 47" }, { src: "essentials4/ch47.txt", text: "The gene for C1GALT1C1 is on the X chromosome, thus a single mutation may be sufficient to eliminate expression.", cite: "Essentials ch. 47" }, { src: "essentials4/ch47.txt", text: "In other instances, STn accumulation results from overexpression of the sialyltransferase ST6GALNAC1", cite: "Essentials ch. 47" }] },
          { id: "lectins", steps: [1, 4, 5], title: "What each probe reads", lhs: "rd", rhs: "L-PHA: β1-6 branch · E-PHA: bisected · SNA: α2-6 · MAL: α2-3 · VVA: Tn · CA19-9: sialyl Lewis a", terms: { rd: { sym: "probes" } }, result: "L-PHA " + fmt(CG.rel(P()).lpha, 2) + "×, SNA " + fmt(CG.rel(P()).sna, 2) + "×, VVA " + fmt(CG.rel(P()).vva, 1) + "× normal",
            quotes: [{ src: "essentials4/ch48.txt", text: "L-PHA binds to certain branched, complex-type N-glycans containing the pentasaccharide sequence Galβ1-4GlcNAcβ1-2(Galβ1-4GlcNAcβ1-6)Manα1-R (the so-called “2-6-branch”)", cite: "Essentials ch. 48" }, { src: "essentials4/ch48.txt", text: "Similar studies show E-PHA binds bisected complex-type N-glycans containing the GlcNAcβ1-4Man-R in the core, and such structures are produced by MGAT3, and E-PHA-binding glycans are also elevated in some tumor cells.", cite: "Essentials ch. 48" }, { src: "essentials4/ch48.txt", text: "their products have been measured with MAL (which binds to the α2-3-sialylated product) or SNA (which binds to the α2-6-sialylated product).", cite: "Essentials ch. 48" }, { src: "essentials4/ch48.txt", text: "If glycopeptides are prepared from such cells, all glycopeptides that contain an O-glycan with the Tn antigen can be affinity purified using immobilized Vicia villosa agglutinin (VVA).", cite: "Essentials ch. 48" }, { src: "essentials4/ch47.txt", text: "A classical serological assay for CA19-9, which detects SLea, is used to monitor tumor burden, clinical response to therapy, and disease relapse in patients with gastric, colorectal, and pancreatic cancers.", cite: "Essentials ch. 47" }] },
          { id: "neu5gc", steps: [2], title: "A sialic acid humans cannot make", lhs: "gc", rhs: "Neu5Gc from food, pulled in by sialin (more under hypoxia)", terms: { gc: { sym: "Neu5Gc" } }, result: fmt(CG.rel(P()).gc, 1) + "× normal (diet slider " + fmt(S.diet, 2) + ")",
            quotes: [{ src: "essentials4/ch15.txt", text: "However, it is not synthesized by humans, because of a fixed single-exon deletion mutation in the CMAH gene encoding a hydroxylase that converts CMP-Neu5Ac to CMP-Neu5Gc.", cite: "Essentials ch. 15" }, { src: "essentials4/ch47.txt", text: "This Sia differs from the common human Sia, Neu5Ac, by addition of a single oxygen atom", cite: "Essentials ch. 47" }, { src: "essentials4/ch47.txt", text: "Tumor hypoxia may also affect the incorporation of diet-derived nonhuman Neu5Gc in human tumor cells by up-regulating transcription of the lysosomal sialin Sia transporter.", cite: "Essentials ch. 47" }] },
          { id: "cyto", steps: [4], title: "Reading single cells", lhs: "f", rhs: "signal × e<sup>σz</sup> per enzyme and cell", terms: { f: { sym: "fluorescence" } }, result: cyto.n + " cells measured; enzyme spread σ = " + fmt(S.noiseSd, 2) + " (model value)",
            quotes: [{ src: "essentials4/ch47.txt", text: "Several types of tumors (particularly melanoma and neuroblastoma) are characterized by the synthesis of very high levels of gangliosides (Chapter 11).", cite: "Essentials ch. 47, the GD2 channel" }] },
          { id: "select", steps: [6], title: "Selection: growth minus killing", lhs: "r", rhs: "{g} (1 + {lat} log₂(antennae)) − {kill} / (1 + sialic acid<sup>{n}</sup>)", terms: { r: { sym: "r<sub>i</sub>" }, g: { sym: "g<sub>0</sub>", val: CG.SEL.g0 + "/day", how: "growth of the parental clone (model value)" }, lat: { sym: "λ", val: String(CG.SEL.lat), how: "how much the galectin lattice speeds growth: more antennae carry more LacNAc ends (model value)" }, kill: { sym: "k<sub>0</sub>", val: CG.SEL.kill + "/day", how: "killing by NK and T cells when the Siglec brake is as strong as in the parental clone, × 2 (model value)" }, n: { sym: "n", val: String(CG.SEL.nH), how: "how sharply sialic acid tightens the Siglec brake (model value)" } }, result: R.map(x => x.name + ": antennae " + fmt(x.ant, 2) + "×, sialic acid " + fmt(x.sia, 2) + "×, r = " + fmt(x.r, 3) + "/day").join(" · "),
            ask: { label: "A variant grows 0.1 per day faster than the rest and starts at 1 %. After how many days is it half of the tumour?", answer: Math.log(99) / 0.1, unit: "days", tol: 0.02 },
            quotes: [{ src: "essentials4/ch47.txt", text: "Given that cancer is a “microevolutionary” process in which only the fittest cells survive, and that tumors are under immune surveillance pressure, it is likely that these specific glycan changes are selected for during tumor progression.", cite: "Essentials ch. 47" }] },
          { id: "consequences", steps: [6], title: "Why these changes help a tumour", lhs: "fn", rhs: "lattice → longer growth factor signalling · sialic acids → Siglec brakes on immune cells · sialyl Lewis → selectins (G8)", terms: { fn: { sym: "functions" } }, result: "links: G5 galectins, G6 Siglecs, G8 selectins",
            quotes: [{ src: "essentials4/ch47.txt", text: "As well, tumor cell Sias play a prominent role in suppressing antitumor immunity through engagement of inhibitory Siglecs (Chapter 35), which are Sia-recognizing receptors expressed primarily on immune cells.", cite: "Essentials ch. 47" }, { src: "essentials4/ch47.txt", text: "In contrast, increased MGAT3, which catalyzes transfer of the bisecting GlcNAc to N-glycans, may suppress tumor progression, in part by inhibiting galectin binding.", cite: "Essentials ch. 47" }] },
        ];
      }
      const PN = OL.formulas.panel;
      const hypSl = OL.slider("hypoxia (HIF-1α activity)", 0, 1, 0.01, S.hyp, v => { S.hyp = v; update(); }, { fmt: v => v.toFixed(2) });
      function renderProgs() {
        progRow.innerHTML = "";
        for (const [k, name] of CG.PROGRAMS) progRow.append(h("button", { class: "btn", style: S.on[k] ? "background:#ccfbf1;border-color:#0f766e;color:#134e4a;font-weight:600" : "", onclick: () => { S.on[k] = !S.on[k]; S.seen.add(k); update(); } }, (S.on[k] ? "✓ " : "") + name));
      }
      const chSel = i => sel(CG.READ.map(([k, n]) => [k, n]), S.ch[i], v => { S.ch[i] = v; });
      main.append(h("h1", {}, "G9 · Cancer glycosylation: what a tumour cell changes, and why"),
        h("p", {}, "A tumour cell does not scramble its glycans at random: the same few changes appear again and again, because oncogenic programs set its glycosylation enzymes."),
        h("p", {}, "Essentials of Glycobiology chapter 47 lists them: more β1-6 branching by MGAT5, more α2-6 sialic acid by ST6GAL1, sialyl Lewis antigens under hypoxia, truncated O-glycans when COSMC is lost, and less bisecting GlcNAc when MGAT3 is silenced."),
        h("p", {}, "For example, tripling MGAT5 here raises the share of N-glycans with a β1-6 branch from " + fmt(100 * CG.nglycan(CG.levels({ on: {} })).p5, 0) + " % to " + fmt(100 * CG.nglycan(CG.levels({ on: {}, noise: { MGAT5: 3 } })).p5, 0) + " %, which a lectin such as L-PHA reads directly."),
        h("p", { class: "note" }, "Sources: Essentials chapters 9, 15, 47 and 48 (full citations under the page). The directions of all changes come from these chapters; the enzyme factors, rates, oxygen numbers and clone rates are model values."),
        h("div", { class: "tblbar" }, chips), stepBox,
        h("div", { class: "card" }, h("h3", {}, "Oncogenic programs of your tumour cell (click to switch)"), progRow, h("div", { class: "partsgrid" }, hypSl, OL.slider("red meat in the diet (Neu5Gc supply)", 0, 1, 0.05, S.diet, v => { S.diet = v; update(); }, { fmt: v => v.toFixed(2) }), h("div", { class: "controls" }, h("button", { class: "btn", onclick: () => { S.on = {}; S.hyp = 0; S.x = 60; hypSl.set(0); update(); } }, "back to a normal program")))),
        PN("1 · A tumour cell in its tissue, next to a normal cell", "Top: oxygen falls with distance from the vessel; drag the yellow cell to change its hypoxia. Bottom: four sampled N-glycans and a mucin of each cell, drawn in SNFG (a new sample whenever the program changes).", [tissueCv, cellCv], fb.el("tissue"), { stack: true }),
        PN("2 · The lectin and antibody panel", "Every bar is the tumour cell's signal relative to the normal cell. In the game, the marks show a mystery tumour's measured signals.",
          [h("div", { class: "controls" }, h("button", { class: "btn expbtn", onclick: () => { S.game = true; S.mystery = (S.mystery + (S.game ? 1 : 0)) % MYST.length; gameMsg.textContent = "Match " + MYST[S.mystery].name + ": switch programs and drag the cell until every mark is green."; update(); } }, "▶ a mystery tumour"), h("button", { class: "btn", onclick: () => { S.game = false; gameMsg.textContent = ""; update(); } }, "leave the game"), gameMsg), panelCv], fb.el("panel"), { stack: true }),
        PN("3 · Experiment: a biopsy in the flow cytometer", "Cells stream past the laser one by one; each adds its fluorescence to the histograms. Choose the channels and the mixture of the biopsy.",
          [h("div", { class: "controls" }, h("label", {}, "channel 1 ", chSel(0)), h("label", {}, "channel 2 ", chSel(1)), h("label", {}, "channel 3 ", chSel(2))),
            h("div", { class: "partsgrid" }, ...Object.entries(POPS).map(([k, [name]]) => OL.slider(name, 0, 1, 0.05, S.mix[k], v => { S.mix[k] = v; }, { fmt: v => v.toFixed(2) })), OL.slider("cell-to-cell enzyme spread σ", 0.05, 0.8, 0.05, S.noiseSd, v => { S.noiseSd = v; }, { fmt: v => v.toFixed(2) })),
            h("div", { class: "controls" }, h("button", { class: "btn expbtn", onclick: () => { cyto.cells = []; cyto.flying = []; cyto.n = 0; cyto.on = true; } }, "▶ run 2000 cells"), cytoMsg), cytoCv], fb.el("cyto"), { stack: true }),
        PN("4 · Experiment: which glycan variant wins", "98 % parental cells and 1 % of each variant. Growth follows the number of antennae (the galectin lattice), killing follows sialic acid (the Siglec brake), so the shares change over 60 days.",
          [h("div", { class: "controls" }, h("label", {}, "immune pressure ", sel([[1, "on (NK and T cells kill)"], [0, "off"]], 1, v => { S.immune = v === "1"; update(); })), h("label", {}, "more antennae speed growth (galectin lattice) ", sel([[1, "yes"], [0, "no"]], 1, v => { S.lattice = v === "1"; update(); })), h("button", { class: "btn expbtn", onclick: () => { selRun.on = true; selRun.t = 0; selRun.series = []; } }, "▶ run 60 days"), selMsg), selCv], fb.el("sel"), { stack: true }),
        OL.caseBox("a tumour cell with silenced MGAT3 and high MGAT5", "An epithelial tumour cell turns on EMT: MGAT5 and ST6GAL1 go up and MGAT3 goes down.", "Switch on EMT. What happens to E-PHA, L-PHA and galectin binding, and why could the cell keep its growth factor receptors at the surface longer?",
          "E-PHA (bisected glycans) falls, L-PHA (β1-6 branches) rises, and the glycans carry more LacNAc ends. More LacNAc favours the galectin lattice, which ch. 47 links to prolonged growth factor signalling; the extra α2-6 sialic acid caps some ends, so the net galectin signal depends on the balance (read it in picture 2).", "Essentials ch. 47 (cards “Oncogenic programs” and “Why these changes help a tumour”)."),
        OL.yourWords([["Why are tumour glycan changes called nonrandom, and what selects them?", "Only a small, repeated set of changes appears (branching, sialylation, sialyl Lewis antigens, truncated O-glycans), because oncogenic programs drive specific enzymes; and because the tumour evolves under immune pressure, variants whose glycans help them grow or escape (for example more Siglec ligands) take over."],
          ["How does hypoxia change a tumour cell's glycans?", "Far from vessels the cells use up the oxygen, HIF-1α turns on, and it induces glycosylation genes: more sialyl Lewis x and a, and more sialin, which brings dietary Neu5Gc into the cell."],
          ["Which probe would you use to see each change?", "L-PHA for β1-6 branches (MGAT5), E-PHA for bisecting GlcNAc (MGAT3), SNA for α2-6 and MAL for α2-3 sialic acid, VVA for Tn, an anti-sialyl-Tn antibody for sialyl-Tn, and CA19-9 for sialyl Lewis a."]]));
      function checkGame() { if (!S.game) return; const a = CG.rel(P()), b = CG.rel(MYST[S.mystery]); if (CG.READ.every(([k]) => Math.abs(Math.log(a[k] / b[k])) < Math.log(1.25))) { if (!S.solved.has(S.mystery)) { S.solved.add(S.mystery); gameMsg.textContent = "✓ solved " + MYST[S.mystery].name + " (" + S.solved.size + " solved); press for the next one."; } } }
      function update() {
        checkGame();
        for (let k = 0; k < steps.length; k++) if (!st.done[k] && steps[k].ok()) st.done[k] = true;
        K.stepCard(stepBox, steps, st, update); chips.update(); fb.render(cards()); renderProgs();
        drawCells(); drawPanel(); drawSel();
      }
      const onMove = e => { if (tDrag) { S.x = tX(e); S.hyp = CG.hif(CG.o2(S.x)); hypSl.set(S.hyp); scheduleUpdate(); } };
      const onUp = () => { tDrag = false; };
      let pend = false; const scheduleUpdate = () => { if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; update(); }); } };
      window.addEventListener("mousemove", onMove); window.addEventListener("mouseup", onUp);
      let anim = 0, last = performance.now(), chk = 0;
      const tick = now => {
        const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
        cytoTick(now);
        if (selRun.on) { for (let i = 0; i < 3 && selRun.on; i++) selStep(dt * 4); drawSel(); }   /* 12 simulated days per second of real time */
        drawTissue(); drawCyto(now);
        if (now - chk > 500) { chk = now; let ch = false; for (let k = 0; k < steps.length; k++) if (!st.done[k] && steps[k].ok()) { st.done[k] = true; ch = true; } if (ch) { K.stepCard(stepBox, steps, st, update); chips.update(); } }
        anim = requestAnimationFrame(tick);
      };
      update(); anim = requestAnimationFrame(tick);
      OL.cleanup.push(() => { cancelAnimationFrame(anim); window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp); });
      OL.test = { S, st, steps, update, cyto, selRun, MYST, cards, get fb() { return fb; } };
    } });
})();
