// Immunology Lab, module I8: thymic selection (OpenStax Microbiology 18.3).
// Model: each thymocyte (1) makes a functional TCR with probability p_f; (2) is positively selected if the strength a of its
// TCR's interaction with self-MHC exceeds θ1, otherwise it dies by neglect; (3) is deleted if a exceeds θ2 (self-reactive), but
// only with probability q, because not every self-antigen is shown in the thymus; those just below θ2 (a band of width w) may
// become regulatory T cells. a is log-normal: ln a ~ N(0, σ). All numbers are assumptions; the text gives the steps and the 98 %.
const TH = (() => {
  const Phi = z => 0.5 * (1 + erf(z / Math.SQRT2));
  function erf(x) { const s = Math.sign(x); x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return s * y; }
  // the expected shares (exact for the model)
  function shares(P) {
    const F = a => Phi(Math.log(a) / P.sigma), pPos = 1 - F(P.t1), pHigh = 1 - F(Math.max(P.t1, P.t2)), pTreg = Math.max(0, F(P.t2) - F(Math.max(P.t1, P.t2 * (1 - P.w))));
    const nonfunc = 1 - P.pf, neglect = P.pf * F(P.t1), deleted = P.pf * pHigh * P.q, escape = P.pf * pHigh * (1 - P.q);
    const treg = P.pf * pTreg, conv = P.pf * (pPos - pHigh) - treg;
    return { nonfunc, neglect, deleted, escape, treg, conv, exit: conv + treg + escape };
  }
  // a stochastic run of n thymocytes, for the animation and the check
  function run(P, n, seed = 5) {
    let r = seed >>> 0; const u = () => { r = (r * 1664525 + 1013904223) >>> 0; return (r + 0.5) / 4294967296; };
    const gauss = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
    const cells = [];
    for (let i = 0; i < n; i++) {
      const a = Math.exp(P.sigma * gauss()); let fate;
      if (u() > P.pf) fate = "nonfunctional"; else if (a < P.t1) fate = "neglect"; else if (a >= P.t2) fate = u() < P.q ? "deleted" : "escaped"; else if (a >= P.t2 * (1 - P.w)) fate = "Treg"; else fate = "conventional";
      cells.push({ a, fate, x: Math.random(), y: Math.random(), t: Math.random() });
    }
    return cells;
  }
  return { shares, run, Phi };
})();
if (typeof module !== "undefined") module.exports = TH;

if (typeof OL !== "undefined") (() => {
  const h = OL.h, { sel, fmt } = OL.ui, K = OL.tablekit, OX = "openstax_microbiology.txt", OS = "OpenStax Microbiology, 18.3";
  const FC = { nonfunctional: "#94a3b8", neglect: "#cbd5e1", deleted: "#dc2626", escaped: "#f97316", Treg: "#7c3aed", conventional: "#16a34a" };
  OL.page({ id: "i8", refs: ["openstax_microbiology.txt"], title: "I8 · Thymic selection", sub: "why 98 % of thymocytes die, and who escapes",
    blurb: "Thousands of thymocytes test their new receptors on self-MHC: too weak and they die by neglect, too strong and they are deleted. Set the two thresholds yourself, hit the 2 % that leave the thymus, and watch self-reactive cells slip through to the periphery.",
    build: main => {
      const S = { pf: 0.5, sigma: 1, t1: 0.6, t2: 4, q: 0.95, w: 0.25 };
      const st = { step: 0, done: [false, false, false, false] };
      const thyCv = h("canvas", { width: "560", height: "420" }), histCv = h("canvas", { width: "560", height: "420" }), funCv = h("canvas", { width: "980", height: "220" });
      const stepBox = h("div", { class: "card-step" });
      let sh = null, cells = [], anim = 0, T = 0;
      const compute = () => { sh = TH.shares(S); cells = TH.run(S, 600, 5); };
      function drawThymus(now) {
        const c = thyCv.getContext("2d"), W = 560, H = 420, cx = 280, cy = 215; c.clearRect(0, 0, W, H); c.fillStyle = "#fffaf3"; c.fillRect(0, 0, W, H);
        c.fillStyle = "#fde2c4"; c.beginPath(); c.ellipse(cx, cy, 230, 175, 0, 0, 2 * Math.PI); c.fill(); c.fillStyle = "#fef3e2"; c.beginPath(); c.ellipse(cx, cy, 110, 80, 0, 0, 2 * Math.PI); c.fill();
        c.fillStyle = "#9a3412"; c.font = "bold 13px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("cortex: functional TCR, positive selection", cx, 58); c.fillText("medulla", cx, cy + 4);
        // each cell moves from the outer cortex inward; its fate shows on arrival at its step
        T = (now / 9000) % 1;
        for (const cl of cells) {
          const ph = (cl.t + T) % 1, ang = cl.x * 2 * Math.PI, r0 = 1 - ph * 0.85, x = cx + 220 * r0 * Math.cos(ang), y = cy + 165 * r0 * Math.sin(ang);
          const decided = cl.fate === "nonfunctional" ? ph > 0.2 : cl.fate === "neglect" ? ph > 0.45 : cl.fate === "deleted" || cl.fate === "escaped" ? ph > 0.8 : ph > 0.85;
          if (decided && ["nonfunctional", "neglect", "deleted"].includes(cl.fate)) { if (ph > 0.95) continue; c.globalAlpha = 0.35; }
          c.fillStyle = decided ? FC[cl.fate] : "#2563eb"; c.beginPath(); c.arc(x, y, 3.2, 0, 2 * Math.PI); c.fill(); c.globalAlpha = 1;
          if (decided && cl.fate === "deleted") { c.strokeStyle = "#dc2626"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 3, y - 3); c.lineTo(x + 3, y + 3); c.moveTo(x + 3, y - 3); c.lineTo(x - 3, y + 3); c.stroke(); }
        }
        c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; [["#2563eb", "testing"], [FC.neglect, "died by neglect"], [FC.deleted, "deleted (self-reactive)"], [FC.conventional, "leaves: conventional T cell"], [FC.Treg, "leaves: regulatory T cell"], [FC.escaped, "escapes: self-reactive"]].forEach(([col, t], i) => { c.fillStyle = col; c.beginPath(); c.arc(16, 380 - i * 16 + 30, 5, 0, 2 * Math.PI); c.fill(); c.fillStyle = "#334155"; c.fillText(t, 26, 384 - i * 16 + 30); });
        OL.ov.draw(c, W - 8, H - 8, [{ tpl: "{e} = " + fmt(100 * sh.exit, 1) + " %  (the book: about 2 %)", syms: { e: { t: "leave the thymus", c: "#16a34a", to: [cx, cy] } } }], { anchor: "br", size: 12, dark: false });
      }
      function drawHist() {
        const c = histCv.getContext("2d"), W = 560, H = 420, l = 50, r = W - 12, t = 90, bb = H - 40; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, bb, t, r, "strength of the TCR's interaction with self-MHC (log scale)", "thymocytes");
        const lo = Math.log(0.02), hi = Math.log(50), X = a => l + (r - l) * (Math.log(a) - lo) / (hi - lo);
        const pdf = la => Math.exp(-la * la / (2 * S.sigma * S.sigma)), ymax = 1;
        // shaded regions
        const band = (a1, a2, col) => { c.fillStyle = col; c.fillRect(X(Math.max(0.02, a1)), t, X(Math.min(50, a2)) - X(Math.max(0.02, a1)), bb - t); };
        band(0.02, S.t1, "rgba(203,213,225,0.45)"); band(S.t1, S.t2 * (1 - S.w), "rgba(22,163,74,0.15)"); band(Math.max(S.t1, S.t2 * (1 - S.w)), S.t2, "rgba(124,58,237,0.18)"); band(S.t2, 50, "rgba(220,38,38,0.15)");
        c.strokeStyle = "#1d4ed8"; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i <= 200; i++) { const la = lo + (hi - lo) * i / 200, y = bb - (bb - t) * pdf(la) / ymax * 0.92; i ? c.lineTo(l + (r - l) * i / 200, y) : c.moveTo(l, y); } c.stroke();
        for (const [a, lab] of [[S.t1, "θ₁"], [S.t2, "θ₂"]]) { c.strokeStyle = "#111827"; c.lineWidth = 2; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(X(a), t - 6); c.lineTo(X(a), bb); c.stroke(); c.setLineDash([]); c.fillStyle = "#111827"; c.font = "bold 13px Georgia, serif"; c.textAlign = "center"; c.fillText(lab, X(a), t - 10); }
        c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#475569"; c.textAlign = "center"; c.fillText("neglect", (l + X(S.t1)) / 2, bb - 8); c.fillStyle = "#15803d"; c.fillText("selected", (X(S.t1) + X(S.t2 * (1 - S.w))) / 2, bb - 8); c.fillStyle = "#6d28d9"; c.fillText("Treg", (X(Math.max(S.t1, S.t2 * (1 - S.w))) + X(S.t2)) / 2, bb - 22); c.fillStyle = "#b91c1c"; c.fillText("deleted", (X(S.t2) + r) / 2, bb - 8);
        c.fillStyle = "#5d6675"; for (const a of [0.1, 1, 10]) c.fillText(String(a), X(a), bb + 12);
        OL.ov.draw(c, 6, 4, [{ tpl: "leave = p_f · ∫ from {t1} to {t2} of p(a) da + escapers", syms: { t1: { t: "θ₁", c: "#111827", to: [X(S.t1), t + 20] }, t2: { t: "θ₂", c: "#111827", to: [X(S.t2), t + 20] } } }, { tpl: "selected window " + fmt(100 * (sh.conv + sh.treg) / Math.max(1e-9, S.pf), 1) + " % of functional cells; escapers " + fmt(100 * sh.escape, 2) + " %", syms: {} }], { title: "positive selection below, negative selection above", size: 12, dark: false });
      }
      function drawFunnel() {
        const c = funCv.getContext("2d"), W = 980, H = 220; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        const stages = [["enter the cortex", 1], ["functional TCR (step 1)", S.pf], ["positively selected (step 2)", S.pf - sh.neglect], ["after negative selection (step 3)", sh.exit], ["of which self-reactive escapers", sh.escape]];
        stages.forEach(([lab, v], i) => { const x = 20 + i * 192, hh = 150 * Math.sqrt(Math.max(0, v)); c.fillStyle = i === 4 ? "#f97316" : i === 3 ? "#16a34a" : "#93c5fd"; c.fillRect(x, 175 - hh, 170, hh); c.fillStyle = "#111827"; c.font = "bold 13px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(fmt(100 * v, v < 0.1 ? 2 : 1) + " %", x + 85, 170 - hh); c.font = "11px -apple-system, sans-serif"; c.fillText(lab, x + 85, 195); });
        c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("bar heights ∝ √share, so the small numbers stay visible", 10, H - 6);
      }
      const drawAll = () => { drawThymus(performance.now()); drawHist(); drawFunnel(); };
      const ok2 = () => sh.exit >= 0.015 && sh.exit <= 0.025;
      const steps = [
        { title: "Step 1: watch the three steps", guide: { what: "New thymocytes enter the cortex and test their T-cell receptor.", why: "OpenStax lists three steps: a functional TCR (defective ones die), positive selection on MHC (cells that do not interact appropriately die by neglect), and negative selection of self-reacting cells.", doit: "Watch picture 1 for a few seconds and read the funnel below it.", see: "Most cells fade (neglect) long before the medulla; a few are deleted with a red cross; very few leave." }, ok: () => true },
        { title: "Step 2: set the thresholds so that 2 % leave", guide: { what: "θ₁ is the weakest interaction that still gives a positive signal; θ₂ the strongest that is still tolerated.", why: "The book says the three steps “eliminate 98% of thymocytes”: your two thresholds and the share of functional receptors must give about 2 % leaving.", doit: "Change θ₁, θ₂ (and the share of functional TCRs) until the exit share sits between 1.5 and 2.5 %.", see: "The green number in picture 1 lands near 2 %." }, ok: ok2 },
        { title: "Step 3: the price of a strict thymus", guide: { what: "Negative selection is not perfect: not every self-antigen is shown in the thymus.", why: "Lowering θ₂ deletes more self-reactive cells but also many useful ones; the book: “some self-reactive T cells generally escape the thymus”, so peripheral tolerance is needed.", doit: "Lower the completeness of self-antigen display (q) to 0.8 and watch the orange escapers; then answer the card.", see: "More orange escapers in the funnel." }, ok: () => S.q <= 0.8 && fb.list.th.asked.esc && fb.list.th.asked.esc.shown },
        { title: "Step 4: where regulatory T cells come from", guide: { what: "Cells just below θ₂ react to self but not enough to be deleted.", why: "OpenStax: regulatory T cells “may receive a unique signal that is below the threshold required to target them for negative selection”. In the model they are the purple band.", doit: "Widen the Treg band and see how the exit splits into conventional and regulatory cells.", see: "The purple band grows; the Treg card shows the share." }, ok: () => S.w >= 0.4 },
      ];
      const g = OL.formulas.chips(steps, st, k => { st.step = k; update(); });
      const fb = OL.formulas.boards({ colors: {}, onLight: () => {}, onPick: () => {}, onChange: () => update() }, { th: ["exit", "esc", "treg"] });
      function cards() {
        return [
          { id: "exit", steps: [1], title: "Who leaves the thymus", lhs: "e", rhs: "{pf} · (P(a > {t1}) − P(a > {t2})) + escapers", terms: { e: { sym: "exit share" }, pf: { sym: "p<sub>f</sub>", val: fmt(S.pf, 2), how: "share with a functional TCR (an assumption)" }, t1: { sym: "θ₁", val: fmt(S.t1, 2), how: "positive-selection threshold" }, t2: { sym: "θ₂", val: fmt(S.t2, 2), how: "negative-selection threshold" } }, result: fmt(100 * sh.exit, 2) + " %",
            sim: { what: "600 simulated thymocytes leave at", val: fmt(100 * cells.filter(x => ["conventional", "Treg", "escaped"].includes(x.fate)).length / cells.length, 1) + " %", agree: null, why: "a finite sample scatters around the exact share" },
            quotes: [{ src: "openstax_microbiology.txt", text: "It has been estimated that the three steps of thymic selection eliminate 98% of thymocytes.", cite: OS }, { src: "openstax_microbiology.txt", text: "The second step of thymic selection also occurs in the cortex and involves the positive selection of thymocytes that will interact appropriately with MHC molecules.", cite: OS }] },
          { id: "esc", steps: [2], title: "Self-reactive escapers", lhs: "x", rhs: "{pf} · P(a > {t2}) · (1 − {q})", terms: { x: { sym: "escapers" }, pf: { sym: "p<sub>f</sub>", val: fmt(S.pf, 2) }, t2: { sym: "θ₂", val: fmt(S.t2, 2) }, q: { sym: "q", val: fmt(S.q, 2), how: "share of self-antigens shown in the thymus (an assumption)" } }, result: fmt(100 * sh.escape, 3) + " % of all thymocytes",
            ask: { label: "with p_f = 0.5, P(a > θ₂) = 0.08 and q = 0.8, what share of all thymocytes escapes as self-reactive cells? (in %)", answer: 0.8, unit: "%", tol: 0.02 },
            quotes: [{ src: "openstax_microbiology.txt", text: "Despite central tolerance, some self-reactive T cells generally escape the thymus and enter the peripheral bloodstream.", cite: OS }] },
          { id: "treg", steps: [3], title: "Regulatory T cells", lhs: "r", rhs: "cells with {t2}(1 − {w}) < a < {t2}", terms: { r: { sym: "Treg share" }, t2: { sym: "θ₂", val: fmt(S.t2, 2) }, w: { sym: "w", val: fmt(S.w, 2), how: "width of the band below θ₂ (an assumption)" } }, result: fmt(100 * sh.treg, 2) + " % of all thymocytes",
            quotes: [{ src: "openstax_microbiology.txt", text: "Regulatory T cells may receive a unique signal that is below the threshold required to target them for negative selection and apoptosis.", cite: OS }] },
        ];
      }
      const ctl = (label, opts, v, f) => h("label", {}, label, sel(opts, v, x => { f(x); update(); }));
      let t1Sl = null, t2Sl = null, drag = null;
      const HX = { l: 50, r: 548, lo: Math.log(0.02), hi: Math.log(50) }, aAt = x => Math.exp(HX.lo + (x - HX.l) / (HX.r - HX.l) * (HX.hi - HX.lo)), xAt = a => HX.l + (HX.r - HX.l) * (Math.log(a) - HX.lo) / (HX.hi - HX.lo);
      const hxy = e => { const r = histCv.getBoundingClientRect(); return (e.clientX - r.left) * 560 / r.width; };
      histCv.addEventListener("mousedown", e => { const x = hxy(e), d1 = Math.abs(x - xAt(S.t1)), d2 = Math.abs(x - xAt(S.t2)); if (Math.min(d1, d2) < 16) drag = d1 < d2 ? "t1" : "t2"; });
      window.addEventListener("mousemove", e => { if (!drag) return; const a = aAt(Math.max(HX.l, Math.min(HX.r, hxy(e)))); if (drag === "t1") { S.t1 = Math.max(0.1, Math.min(a, S.t2 * 0.95)); t1Sl && t1Sl.set(S.t1); } else { S.t2 = Math.min(20, Math.max(a, S.t1 * 1.05)); t2Sl && t2Sl.set(S.t2); } update(); });
      window.addEventListener("mouseup", () => { drag = null; });
      histCv.style.cursor = "ew-resize";
      const PN = OL.formulas.panel;
      main.append(h("h1", {}, "I8 · Thymic selection"), h("p", {}, "Every T cell in your samples passed this test: the thymus keeps only thymocytes whose receptor sees self-MHC, but not too strongly."),
        h("p", {}, "The steps and the 98 % come from OpenStax Microbiology 18.3; depth in Janeway chapter 7 (sections 7-20 to 7-27). The distribution and thresholds are a model with assumed numbers."),
        h("div", { class: "tblbar" }, g), stepBox,
        h("div", { class: "card" }, h("div", { class: "partsgrid" },
          (t1Sl = OL.slider("θ₁ (positive selection)", 0.1, 5, 0, S.t1, v => { S.t1 = Math.min(v, S.t2 * 0.95); update(); }, { log: true, fmt: v => v.toFixed(2) })),
          (t2Sl = OL.slider("θ₂ (negative selection)", 1, 20, 0, S.t2, v => { S.t2 = Math.max(v, S.t1 * 1.05); update(); }, { log: true, fmt: v => v.toFixed(2) })),
          OL.slider("functional TCR share p_f", 0.05, 1, 0.01, S.pf, v => { S.pf = v; update(); }, { fmt: v => v.toFixed(2) }),
          OL.slider("self-antigens shown q", 0.5, 1, 0.01, S.q, v => { S.q = v; update(); }, { fmt: v => v.toFixed(2) }),
          OL.slider("Treg band width w", 0, 0.8, 0.01, S.w, v => { S.w = v; update(); }, { fmt: v => v.toFixed(2) })), h("p", { class: "note" }, "Tip: drag the dashed θ₁ and θ₂ lines in the histogram.")),
        PN("1 · The thymus and the selection window", "Left: thymocytes moving from the cortex to the medulla, coloured by fate. Right: the distribution of interaction strengths with the two thresholds.", [h("div", { class: "row" }, thyCv, histCv), funCv], fb.el("th")),
        OL.caseBox("a self-reactive T cell in the blood", "A patient's blood contains T cells that react to a protein made only in the pancreas.", "Using the model, how could such cells have left the thymus, and what keeps them in check in most people?",
          "Their self-antigen was not shown in the thymus (q < 1), so negative selection missed them; in the periphery anergy (no co-stimulation) and regulatory T cells normally keep them silent (peripheral tolerance).", "OpenStax Microbiology 18.3 (escape and peripheral tolerance)."),
        OL.yourWords([["Why can't the thymus simply set θ₂ very low to remove every self-reactive cell?", "Positive selection needs some interaction with self-MHC, so useful T cells are themselves weakly self-reactive; a very low θ₂ would delete them too and leave too few T cells. The window between θ₁ and θ₂ balances a usable repertoire against autoimmunity, and peripheral tolerance handles the rest."]]));
      function update() { compute(); if (steps[st.step].ok()) st.done[st.step] = true; K.stepCard(stepBox, steps, st, update); g.update(); fb.render(cards()); drawAll(); }
      const tick = now => { drawThymus(now); anim = requestAnimationFrame(tick); };
      update(); anim = requestAnimationFrame(tick); OL.cleanup.push(() => cancelAnimationFrame(anim));
      OL.test = { S, st, steps, update, get sh() { return sh; } };
    } });
})();
