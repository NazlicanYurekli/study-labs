// Immunology Lab, module I7: how a T cell reads its antigen - kinetic proofreading (McKeithan 1995) and kinetic
// segregation of CD45 at close contacts (Chang et al. 2016; Jung et al. 2021).
// Proofreading: a bound TCR must pass N modification steps (rate k_p each) before it signals; the ligand leaves with k_off.
//   P(signal per binding) = (k_p / (k_p + k_off))^N, so the discrimination between two ligands grows as the N-th power.
// Segregation: in a close contact the membranes are held at the TCR-pMHC span g. A molecule of height h > g pays an energy
//   ∝ (h − g); its density inside the contact falls as exp(−κ (h − g)/g) (κ an assumption). TCR phosphorylation by Lck balances
//   dephosphorylation by CD45: φ = k_L / (k_L + k_C · n_CD45,inside).
const TCRM = (() => {
  const pSignal = (kp, koff, N) => Math.pow(kp / (kp + koff), N);
  function simulate(kp, koff, N, events, seed = 4) {          // Monte Carlo of binding events: does the receptor finish N steps?
    let r = seed >>> 0; const u = () => { r = (r * 1664525 + 1013904223) >>> 0; return (r + 0.5) / 4294967296; };
    let hits = 0; for (let e = 0; e < events; e++) { let k = 0; while (k < N) { if (u() < kp / (kp + koff)) k++; else break; } if (k === N) hits++; } return hits / events;
  }
  const inside = (h, g, kappa) => h <= g ? 1 : Math.exp(-kappa * (h - g) / g);
  const phos = (kL, kC, nIn) => kL / (kL + kC * nIn);
  return { pSignal, simulate, inside, phos };
})();
if (typeof module !== "undefined") module.exports = TCRM;

if (typeof OL !== "undefined") (() => {
  const h = OL.h, { sel, fmt } = OL.ui, K = OL.tablekit, G = "chang2016.txt";
  OL.page({ id: "i7", refs: ["mckeithan1995.txt", "chang2016.txt", "jung2021.txt"], title: "I7 · How a T cell reads its antigen", sub: "kinetic proofreading and kinetic segregation (CD45 out of the contact)",
    blurb: "A T cell tells a foreign peptide from a self peptide that binds only a little more weakly. Race the phosphorylation steps against unbinding (kinetic proofreading), then watch tall, glycosylated CD45 get pushed out of a close contact (kinetic segregation) and change its height yourself.",
    build: main => {
      const S = { kp: 1, koffF: 0.1, koffS: 0.5, N: 4, hCD45: 1.6, kappa: 3, kL: 1, kC: 2, playing: true };
      const st = { step: 0, done: [false, false, false, false] };
      const raceCv = h("canvas", { width: "980", height: "260" }), curveCv = h("canvas", { width: "560", height: "330" }), barCv = h("canvas", { width: "400", height: "330" }), topCv = h("canvas", { width: "560", height: "360" }), sideCv = h("canvas", { width: "400", height: "360" });
      const stepBox = h("div", { class: "card-step" });
      let o = null, anim = 0, mols = [], tLast = 0;
      // race animation state: two receptors, one with the foreign ligand, one with the self ligand
      const R = [{ lig: "foreign", bound: false, k: 0, sig: 0, tries: 0, flash: 0 }, { lig: "self", bound: false, k: 0, sig: 0, tries: 0, flash: 0 }];
      function physics() {
        const pF = TCRM.pSignal(S.kp, S.koffF, S.N), pS = TCRM.pSignal(S.kp, S.koffS, S.N);
        const inCD45 = TCRM.inside(S.hCD45, 1, S.kappa), phi = TCRM.phos(S.kL, S.kC, inCD45), phiOut = TCRM.phos(S.kL, S.kC, 1);
        return { pF, pS, ratio: pF / pS, affRatio: S.koffS / S.koffF, simF: TCRM.simulate(S.kp, S.koffF, S.N, 4000), simS: TCRM.simulate(S.kp, S.koffS, S.N, 4000, 7), inCD45, phi, phiOut };
      }
      function initMols() { mols = []; for (let i = 0; i < 160; i++) { const type = i < 50 ? "TCR" : i < 110 ? "CD45" : "Lck"; mols.push({ type, x: Math.random() * 560, y: Math.random() * 360 }); } }
      // ------------------------------------------------ part A: the race and the curve
      function stepRace(dt) {
        for (const rc of R) {
          const koff = rc.lig === "foreign" ? S.koffF : S.koffS, rate = 1.2;
          if (rc.flash > 0) rc.flash -= dt;
          if (!rc.bound) { if (Math.random() < 1 - Math.exp(-rate * dt)) { rc.bound = true; rc.k = 0; rc.tries++; } continue; }
          if (Math.random() < 1 - Math.exp(-koff * dt * 2)) { rc.bound = false; rc.k = 0; continue; }
          if (rc.k < S.N && Math.random() < 1 - Math.exp(-S.kp * dt * 2)) { rc.k++; if (rc.k === S.N) { rc.sig++; rc.flash = 0.6; } }
        }
      }
      function drawRace() {
        const c = raceCv.getContext("2d"), W = 980, H = 260; c.clearRect(0, 0, W, H); c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
        R.forEach((rc, i) => {
          const x0 = 60 + i * 470, mid = x0 + 180;
          c.fillStyle = "#fde68a"; c.fillRect(x0, 40, 360, 14); c.fillStyle = "#334155"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("antigen-presenting cell", x0, 34);
          c.fillStyle = "#bfdbfe"; c.fillRect(x0, 170, 360, 14); c.fillText("T cell", x0, 200);
          // pMHC
          c.fillStyle = rc.lig === "foreign" ? "#dc2626" : "#94a3b8"; c.fillRect(mid - 10, 54, 20, 34); c.fillStyle = "#111"; c.font = "bold 11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(rc.lig === "foreign" ? "foreign pMHC" : "self pMHC", mid, 104 - 0);
          // TCR, raised when bound
          const top = rc.bound ? 92 : 126; c.fillStyle = "#2563eb"; c.fillRect(mid - 9, top, 18, 170 - top);
          // ITAM steps under the membrane
          for (let k = 0; k < S.N; k++) { c.fillStyle = k < rc.k ? "#16a34a" : "#e5e7eb"; c.strokeStyle = "#334155"; c.beginPath(); c.arc(mid - (S.N - 1) * 11 + k * 22, 220, 8, 0, 2 * Math.PI); c.fill(); c.stroke(); }
          c.fillStyle = "#334155"; c.font = "11px -apple-system, sans-serif"; c.fillText(`steps done ${rc.k} of ${S.N}`, mid, 244);
          if (rc.flash > 0) { c.fillStyle = "rgba(22,163,74," + rc.flash + ")"; c.font = "bold 18px -apple-system, sans-serif"; c.fillText("SIGNAL", mid + 120, 140); }
          c.fillStyle = "#111827"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(`bindings ${rc.tries}, signals ${rc.sig}`, x0 + 230, 120);
          c.font = "11px -apple-system, sans-serif"; c.fillText(`k_off = ${rc.lig === "foreign" ? S.koffF : S.koffS} /s`, x0 + 230, 136);
        });
      }
      function drawCurve() {
        const c = curveCv.getContext("2d"), W = 560, H = 330, l = 50, r = W - 12, t = 70, bb = H - 36; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, bb, t, r, "ligand off-rate k_off (per second, log scale)", "P(signal per binding)");
        const lo = Math.log10(0.01), hi = Math.log10(10), X = k => l + (r - l) * (Math.log10(k) - lo) / (hi - lo), Y = p => bb - (bb - t) * p;
        for (const N of [0, 1, 2, 4, 8]) { c.strokeStyle = N === S.N ? "#7c3aed" : "#cbd5e1"; c.lineWidth = N === S.N ? 3 : 1.5; c.beginPath(); for (let i = 0; i <= 120; i++) { const k = Math.pow(10, lo + (hi - lo) * i / 120), p = TCRM.pSignal(S.kp, k, N); i ? c.lineTo(X(k), Y(p)) : c.moveTo(X(k), Y(p)); } c.stroke(); c.fillStyle = N === S.N ? "#7c3aed" : "#94a3b8"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("N = " + N, X(Math.pow(10, lo + (hi - lo) * 0.15)), Y(TCRM.pSignal(S.kp, Math.pow(10, lo + (hi - lo) * 0.15), N)) - 4); }
        c.fillStyle = "#dc2626"; c.beginPath(); c.arc(X(S.koffF), Y(o.pF), 6, 0, 2 * Math.PI); c.fill(); c.fillStyle = "#64748b"; c.beginPath(); c.arc(X(S.koffS), Y(o.pS), 6, 0, 2 * Math.PI); c.fill();
        c.fillStyle = "#5d6675"; c.textAlign = "center"; for (const k of [0.01, 0.1, 1, 10]) c.fillText(String(k), X(k), bb + 12); c.textAlign = "right"; for (const p of [0, 0.5, 1]) c.fillText(String(p), l - 4, Y(p) + 4);
        OL.ov.draw(c, 6, 4, [{ tpl: "{P} = (k_p / (k_p + k_off))^N", syms: { P: { t: "P", c: "#7c3aed", to: [X(S.koffF), Y(o.pF)] } } }, { tpl: "foreign / self = " + fmt(o.ratio, 1) + "× for a " + fmt(o.affRatio, 0) + "× difference in k_off", syms: {} }], { title: "a time lag turns small differences into large ones", size: 12, dark: false });
      }
      function drawBars() {
        const c = barCv.getContext("2d"), W = 400, H = 330, l = 50, bb = H - 40, t = 60; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, bb, t, W - 10, "", "P(signal per binding)");
        [["foreign", o.pF, o.simF, "#dc2626"], ["self", o.pS, o.simS, "#64748b"]].forEach(([lab, p, sim, col], i) => { const x = l + 40 + i * 150, hh = (bb - t) * p; c.fillStyle = col; c.fillRect(x, bb - hh, 70, hh); c.strokeStyle = "#111"; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(x - 6, bb - (bb - t) * sim); c.lineTo(x + 76, bb - (bb - t) * sim); c.stroke(); c.setLineDash([]); c.fillStyle = "#111827"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(fmt(p, 3), x + 35, bb - hh - 6); c.font = "11px -apple-system, sans-serif"; c.fillText(lab, x + 35, bb + 14); });
        c.fillStyle = "#475569"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("dashed: 4000 simulated bindings", l, t - 8);
      }
      // ------------------------------------------------ part B: the close contact
      function stepMols(dt) {
        const cx = 280, cy = 180, R0 = 110;
        for (const m of mols) {
          m.x += (Math.random() - 0.5) * 6; m.y += (Math.random() - 0.5) * 6; m.x = Math.max(4, Math.min(556, m.x)); m.y = Math.max(4, Math.min(356, m.y));
          const d = Math.hypot(m.x - cx, m.y - cy);
          if (m.type === "CD45" && d < R0 && Math.random() > TCRM.inside(S.hCD45, 1, S.kappa)) { const a = Math.atan2(m.y - cy, m.x - cx); m.x = cx + (R0 + 4) * Math.cos(a); m.y = cy + (R0 + 4) * Math.sin(a); }
          if (m.type === "TCR" && d > R0 && Math.random() < 0.02) { m.x += (cx - m.x) * 0.1; m.y += (cy - m.y) * 0.1; }            // TCRs bound to pMHC gather in the contact
        }
      }
      function drawTop() {
        const c = topCv.getContext("2d"), W = 560, H = 360, cx = 280, cy = 180, R0 = 110; c.clearRect(0, 0, W, H); c.fillStyle = "#eef2ff"; c.fillRect(0, 0, W, H);
        c.fillStyle = "rgba(251,191,36,0.18)"; c.beginPath(); c.arc(cx, cy, R0, 0, 2 * Math.PI); c.fill(); c.strokeStyle = "#f59e0b"; c.setLineDash([5, 4]); c.stroke(); c.setLineDash([]);
        const col = { TCR: "#2563eb", CD45: "#dc2626", Lck: "#16a34a" };
        let nIn = 0, nAll = 0;
        for (const m of mols) { c.fillStyle = col[m.type]; c.beginPath(); c.arc(m.x, m.y, m.type === "CD45" ? 4.5 : 3.5, 0, 2 * Math.PI); c.fill(); if (m.type === "CD45") { nAll++; if (Math.hypot(m.x - cx, m.y - cy) < R0) nIn++; } }
        c.fillStyle = "#111827"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("close contact seen from above (yellow): TCR blue, CD45 red, Lck green", 8, 18);
        const area = Math.PI * R0 * R0 / (W * H), meas = nAll ? (nIn / nAll) / area : 0;
        OL.ov.draw(c, W - 8, H - 8, [{ tpl: "{n} = e^(−κ (h − g)/g) = " + fmt(o.inCD45, 2), syms: { n: { t: "CD45 inside / outside", c: "#dc2626", to: [cx, cy] } } }, { tpl: "counted now: " + fmt(meas, 2) + " (density ratio)", syms: {} }], { anchor: "br", size: 12, dark: false });
      }
      function drawSide() {
        const c = sideCv.getContext("2d"), W = 400, H = 360; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        const g = 90, base = 300, top = base - g;
        c.fillStyle = "#fde68a"; c.fillRect(0, top - 20, W, 20); c.fillStyle = "#bfdbfe"; c.fillRect(0, base, W, 20); c.fillStyle = "#334155"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("antigen-presenting cell", 8, top - 26); c.fillText("T cell", 8, base + 34);
        // TCR-pMHC spanning the gap, CD45 taller (bends the membrane away outside the contact)
        c.fillStyle = "#2563eb"; c.fillRect(120, top, 14, g); c.fillStyle = "#dc2626"; c.fillRect(120, top, 14, 0);
        c.fillStyle = "#94a3b8"; c.fillRect(120, top - 0, 14, 0);
        c.fillStyle = "#dc2626"; const hC = g * S.hCD45; c.fillRect(300, base - hC, 16, hC);
        c.strokeStyle = "#111"; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(0, top); c.lineTo(W, top); c.stroke(); c.setLineDash([]);
        c.fillStyle = "#111827"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("TCR–pMHC", 127, base + 14); c.fillText("CD45", 308, base + 14);
        OL.ov.draw(c, 6, 4, [{ tpl: "{h} = " + fmt(S.hCD45, 1) + " × the TCR–pMHC span {g}", syms: { h: { t: "h", c: "#dc2626", to: [308, base - hC] }, g: { t: "g", c: "#2563eb", to: [127, top] } } }, { tpl: "φ = k_L / (k_L + k_C · n_in) = " + fmt(o.phi, 2) + " (outside the contact " + fmt(o.phiOut, 2) + ")", syms: {} }], { title: "side view: who fits into the gap", size: 12, dark: false });
      }
      const drawAll = () => { drawRace(); drawCurve(); drawBars(); drawTop(); drawSide(); };
      const steps = [
        { title: "Step 1: watch the race", guide: { what: "A TCR binds a pMHC, then has to pass several modification steps (tyrosine phosphorylations) before it signals.", why: "McKeithan's idea: the steps take time, so a ligand that leaves early never completes them; this is kinetic proofreading.", doit: "Watch both receptors in picture 1 for a while and compare the counts.", see: "The foreign ligand (slower k_off) signals far more often per binding." }, ok: () => R[0].sig + R[1].sig >= 3 },
        { title: "Step 2: more steps, sharper discrimination", guide: { what: "P(signal) = (k_p/(k_p + k_off))<sup>N</sup>.", why: "Each step multiplies the difference between the two ligands, so the discrimination grows as the N-th power of a small ratio.", doit: "Set N = 0, 4 and 8 and read foreign/self in picture 2; answer the card.", see: "With N = 0 the two ligands barely differ; with N = 8 the foreign one wins by orders of magnitude." }, ok: () => S.N >= 8 && fb.list.kp.asked.disc && fb.list.kp.asked.disc.shown },
        { title: "Step 3: CD45 is pushed out of the close contact", guide: { what: "Where TCRs bind pMHC, the two membranes come as close as the TCR–pMHC complex is long.", why: "Chang et al. 2016: the extracellular region of CD45 is rigid and longer than the TCR–ligand complex, so it is sterically excluded; without the phosphatase, Lck's phosphorylation of the TCR wins (the kinetic-segregation model).", doit: "Watch picture 3: red CD45 dots leave the yellow contact.", see: "The contact empties of CD45; φ inside is much higher than outside." }, ok: () => o.inCD45 < 0.3 },
        { title: "Step 4: change CD45's height (its glycosylation)", guide: { what: "CD45's extracellular part is heavily glycosylated; how tall it stands sets how strongly it is excluded.", why: "This links glycosylation to signalling, the question of how glycan height gates signalling.", doit: "Lower CD45's height towards the TCR–pMHC span (1.0×) and watch φ inside the contact.", see: "At 1.0× CD45 stays in the contact and the TCR's phosphorylation drops to the outside value." }, ok: () => S.hCD45 <= 1.1 },
      ];
      const g = OL.formulas.chips(steps, st, k => { st.step = k; update(); });
      const fb = OL.formulas.boards({ colors: {}, onLight: () => {}, onPick: () => {}, onChange: () => update() }, { kp: ["proof", "disc"], ks: ["seg", "phi"] });
      function cards() {
        return [
          { id: "proof", steps: [0, 1], title: "Kinetic proofreading", lhs: "P", rhs: "({kp} / ({kp} + {koff}))<sup>{N}</sup>", terms: { P: { sym: "P(signal)" }, kp: { sym: "k<sub>p</sub>", val: S.kp + " /s", how: "rate of each modification step (an assumption)" }, koff: { sym: "k<sub>off</sub>", val: `${S.koffF} (foreign), ${S.koffS} (self) /s`, how: "how fast the ligand leaves (assumptions)" }, N: { sym: "N", val: String(S.N), how: "number of steps" } },
            result: `foreign ${fmt(o.pF, 3)}, self ${fmt(o.pS, 3)}`, sim: { what: "4000 simulated bindings give", val: `${fmt(o.simF, 3)} and ${fmt(o.simS, 3)}`, agree: Math.abs(o.simF - o.pF) < 0.03 && Math.abs(o.simS - o.pS) < 0.03 },
            quotes: [{ src: "mckeithan1995.txt", text: "The requirement for these modifications introduces a temporal lag between ligand binding and receptor signaling.", cite: "McKeithan 1995" }, { src: "mckeithan1995.txt", text: "A model for the T-cell receptor is proposed in which this feature greatly enhances the receptor's ability to discriminate between a foreign antigen and self-antigens with only moderately lower affinity.", cite: "McKeithan 1995" }] },
          { id: "disc", steps: [1], title: "How much better than affinity alone", lhs: "D", rhs: "P<sub>foreign</sub> / P<sub>self</sub> = (({kp} + {ks}) / ({kp} + {kf}))<sup>{N}</sup>", terms: { D: { sym: "discrimination" }, kp: { sym: "k<sub>p</sub>", val: String(S.kp) }, ks: { sym: "k<sub>off,self</sub>", val: String(S.koffS) }, kf: { sym: "k<sub>off,foreign</sub>", val: String(S.koffF) }, N: { sym: "N", val: String(S.N) } }, result: fmt(o.ratio, 1) + "×",
            ask: { label: "with k_p = 1, k_off = 0.1 (foreign) and 0.5 (self), how many times more often does the foreign ligand signal per binding when N = 4?", answer: Math.pow(1.5 / 1.1, 4), unit: "×", tol: 0.02 } },
          { id: "seg", steps: [2, 3], title: "Kinetic segregation", lhs: "n", rhs: "e<sup>−{ka}({h} − g)/g</sup> for h > g", terms: { n: { sym: "CD45 inside / outside" }, ka: { sym: "κ", val: String(S.kappa), how: "stiffness of the exclusion (an assumption)" }, h: { sym: "h", val: fmt(S.hCD45, 1) + " g", how: "CD45's height, set by its rigid, glycosylated extracellular region" } }, result: fmt(o.inCD45, 2),
            quotes: [{ src: "chang2016.txt", text: "Using structural and biophysical analysis we show that the extracellular region of CD45 is rigid and extends beyond the distance spanned by TCR-ligand complexes, implying that sites of TCR-ligand engagement would sterically exclude CD45.", cite: "Chang et al. 2016" }, { src: "chang2016.txt", text: "The kinetic-segregation (KS) model, was proposed to explain how similar changes in kinase and/or phosphatase activity might be invoked.", cite: "Chang et al. 2016" }, { src: "jung2021.txt", text: "CD45 pre-exclusion from the tips of T cell microvilli prior to antigen recognition", cite: "Jung et al. 2021, title" }] },
          { id: "phi", steps: [2, 3], title: "The balance of kinase and phosphatase", lhs: "phi", rhs: "{kL} / ({kL} + {kC} · n<sub>in</sub>)", terms: { phi: { sym: "φ" }, kL: { sym: "k<sub>Lck</sub>", val: String(S.kL), how: "phosphorylation by Lck (an assumption)" }, kC: { sym: "k<sub>CD45</sub>", val: String(S.kC), how: "dephosphorylation by CD45 (an assumption)" } }, result: `${fmt(o.phi, 2)} inside, ${fmt(o.phiOut, 2)} outside` },
        ];
      }
      const ctl = (label, opts, v, f) => h("label", {}, label, sel(opts, v, x => { f(x); update(); }));
      let hSl = null, dragH = false;
      const sideY = e => { const r = sideCv.getBoundingClientRect(); return [(e.clientX - r.left) * 400 / r.width, (e.clientY - r.top) * 360 / r.height]; };
      sideCv.addEventListener("mousedown", e => { const [x] = sideY(e); if (x > 280 && x < 340) dragH = true; });
      window.addEventListener("mousemove", e => { if (!dragH) return; const [, y] = sideY(e); S.hCD45 = Math.max(1, Math.min(2.2, +((300 - y) / 90).toFixed(2))); if (hSl) hSl.set(S.hCD45); update(); });
      window.addEventListener("mouseup", () => { dragH = false; });
      sideCv.style.cursor = "ns-resize";
      const PN = OL.formulas.panel;
      main.append(h("h1", {}, "I7 · How a T cell reads its antigen"), h("p", {}, "Two ideas explain how a T cell can react to a few foreign peptides among thousands of self peptides: a time lag in signalling (kinetic proofreading) and the exclusion of the phosphatase CD45 from close contacts (kinetic segregation)."),
        h("p", {}, "Sources: McKeithan 1995 (PNAS), Chang et al. 2016 (Nat Immunol) and Jung et al. 2021 (Nat Commun), all from the reading list or downloaded in full; depth in Janeway chapter 6. Rates and sizes are model values."),
        h("div", { class: "tblbar" }, g), stepBox,
        h("div", { class: "card" }, h("div", { class: "partsgrid" },
          OL.slider("steps before signalling N", 0, 8, 1, S.N, v => { S.N = v; update(); }, { fmt: v => String(v) }),
          OL.slider("k_off foreign (/s)", 0.01, 0.3, 0, S.koffF, v => { S.koffF = v; update(); }, { log: true, fmt: v => v.toFixed(3) }),
          OL.slider("k_off self (/s)", 0.1, 3, 0, S.koffS, v => { S.koffS = v; update(); }, { log: true, fmt: v => v.toFixed(2) }),
          (hSl = OL.slider("CD45 height (× TCR–pMHC span)", 1, 2.2, 0.02, S.hCD45, v => { S.hCD45 = v; update(); }, { fmt: v => v.toFixed(2) + "×" })),
          OL.slider("stiffness of exclusion κ", 1, 6, 0.1, S.kappa, v => { S.kappa = v; update(); }, { fmt: v => v.toFixed(1) })), h("p", { class: "note" }, "Tip: drag the top of the red CD45 in the side view up or down.")),
        PN("1 · Kinetic proofreading", "Top: two receptors racing their steps against unbinding. Bottom: the probability of signalling per binding for N steps, and the two ligands.", [raceCv, h("div", { class: "row" }, curveCv, barCv)], fb.el("kp")),
        PN("2 · Kinetic segregation at a close contact", "Left: the contact from above, molecules diffusing; right: the side view with CD45's height.", [h("div", { class: "row" }, topCv, sideCv)], fb.el("ks")),
        OL.caseBox("a T cell with a shorter CD45", "An engineered T cell expresses CD45 with a much shorter extracellular region, about as long as the TCR–pMHC complex.", "Using picture 3, what happens to the TCR's phosphorylation at contacts, and why?",
          "The short CD45 is no longer excluded from close contacts (h ≈ g), so the phosphatase stays next to the TCR and opposes Lck: φ in the contact falls towards its value outside, and triggering is weaker. This is the logic of the kinetic-segregation model.", "Chang et al. 2016 (the quotes in the cards)."),
        OL.yourWords([["Explain kinetic proofreading to a physicist in three sentences.", "Signalling needs N sequential steps after binding, each taking time 1/k_p; the ligand may leave at rate k_off before they finish. The chance to finish is (k_p/(k_p + k_off))^N, a power of a number below one. A small difference in k_off becomes a large difference in signalling, at the price of slower and less sensitive responses."]]));
      function update() { o = physics(); if (steps[st.step].ok()) st.done[st.step] = true; K.stepCard(stepBox, steps, st, update); g.update(); fb.render(cards()); drawAll(); }
      const tick = now => { const dt = Math.min(0.1, (now - (tLast || now)) / 1000); tLast = now; stepRace(dt); stepMols(dt); drawRace(); drawTop(); if (steps[st.step].ok() && !st.done[st.step]) { st.done[st.step] = true; g.update(); K.stepCard(stepBox, steps, st, update); } anim = requestAnimationFrame(tick); };
      initMols(); update(); anim = requestAnimationFrame(tick); OL.cleanup.push(() => cancelAnimationFrame(anim));
      OL.test = { S, st, steps, update, get o() { return o; } };
    } });
})();
