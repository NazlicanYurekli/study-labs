// Immunology Lab, Theory I7 (reading the antigen: proofreading and segregation), I8 (thymic selection) and
// I9 (effector functions: what an activated T cell and an NK cell actually do).
// Sources: OpenStax Microbiology ch. 18; Chang et al. 2016; McKeithan 1995; Rosenstock and Kaufmann 2021.
(() => {
  let W0 = 920;
  const OX = "openstax_microbiology.txt", CH = "chang2016.txt", MK = "mckeithan1995.txt", RK = "rosenstock2021.txt";

  // ---------------------------------------------------------------- I7
  OL.theory({ id: "ti7", refs: ["mckeithan1995.txt", "chang2016.txt"], title: "I7 · Reading the antigen", sub: "how a few right complexes are told apart from thousands of wrong ones",
    blurb: "The hardest discrimination problem in the body, and the two ideas that solve it: a chain of steps that only a long-lived bond completes, and a contact so thin that the phosphatase is pushed out.",
    refs: [OX, CH, MK],
    lead: ["A T cell has to respond to perhaps ten correct peptide-MHC complexes sitting among a hundred thousand wrong ones, and the only thing that differs is how long its receptor stays bound.",
      "Binding energy alone cannot do it: a difference of a few fold in dwell time has to become a difference of hundreds of fold in response, so the cell needs a mechanism that amplifies small differences in lifetime.",
      "Two mechanisms do it together — kinetic proofreading, which makes signalling require a chain of slow steps completed without letting go, and kinetic segregation, which keeps the phosphatase out of the contact long enough for those steps to happen (Chang et al. 2016)."],
    source: "Sources: OpenStax Microbiology ch. 18; Chang et al. 2016; McKeithan 1995. Full citations under the page.",
    sections: [
      { h: "Proofreading: make signalling need time, not just binding",
        p: ["Suppose that after binding, the complex must pass through N modification steps before it can signal, and that letting go at any point throws all the progress away.",
          "Then the chance of completing the chain is the probability of surviving each step, multiplied together: (k_p/(k_p + k_off))^N.",
          "Because the dwell time enters N times, a bond that lasts twice as long is not twice as likely to signal but 2^N times — which is how a modest difference in binding becomes a sharp yes or no."],
        demo: { title: "Turn a small difference in dwell time into a decision", lead: "Set how many proofreading steps the receptor needs and compare two peptides whose only difference is how long they stay bound. Watch the ratio of their responses.",
          h: 300, state: { N: 3, kp: 1, off1: 0.2, off2: 0.6 },
          controls: (S, redraw) => [
            OL.slider("proofreading steps N", 0, 8, 1, S.N, v => { S.N = v; redraw(); }),
            OL.slider("step rate k_p (per s)", 0.1, 5, 0.1, S.kp, v => { S.kp = v; redraw(); }, { fmt: v => v.toFixed(1) }),
            OL.slider("agonist off-rate (per s)", 0.05, 2, 0.05, S.off1, v => { S.off1 = v; redraw(); }, { fmt: v => v.toFixed(2) }),
            OL.slider("decoy off-rate (per s)", 0.05, 4, 0.05, S.off2, v => { S.off2 = v; redraw(); }, { fmt: v => v.toFixed(2) })],
          draw: (c, W, H, S) => {
            const p = off => Math.pow(S.kp / (S.kp + off), S.N);
            const p1 = p(S.off1), p2 = p(S.off2), ratio = p1 / Math.max(1e-12, p2), dwellRatio = (1 / S.off1) / (1 / S.off2);
            const bar = (y, lab, v, col, dwell) => {
              c.fillStyle = "#334155"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(lab, 30, y + 14);
              c.fillStyle = "#e2e8f0"; c.fillRect(230, y, 420, 22); c.fillStyle = col; c.fillRect(230, y, 420 * v, 22);
              c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText((100 * v).toFixed(v < 0.01 ? 3 : 1) + " %", 662, y + 16);
              c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.fillText("stays bound " + dwell.toFixed(1) + " s", 740, y + 16); };
            c.fillStyle = "#0f172a"; c.font = "bold 13px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("chance that a bound complex completes all " + S.N + " steps", 30, 36);
            bar(60, "the right peptide", p1, "#15803d", 1 / S.off1);
            bar(100, "a decoy that binds briefly", p2, "#b91c1c", 1 / S.off2);
            for (let i = 0; i < Math.max(1, S.N); i++) { const x = 60 + i * 90, ok = S.N > 0;
              c.fillStyle = ok ? "#dbeafe" : "#f1f5f9"; c.strokeStyle = "#1d4ed8"; c.lineWidth = 1.5;
              c.beginPath(); if (c.roundRect) c.roundRect(x, 170, 70, 36, 8); else c.rect(x, 170, 70, 36); c.fill(); c.stroke();
              c.fillStyle = "#1e3a8a"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("step " + (i + 1), x + 35, 192);
              if (i < S.N - 1) { c.strokeStyle = "#64748b"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 72, 188); c.lineTo(x + 86, 188); c.stroke(); } }
            if (S.N === 0) { c.fillStyle = "#b91c1c"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("with no steps, binding alone signals: no discrimination at all", 150, 192); }
            c.fillStyle = "#0f172a"; c.font = "bold 15px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("dwell time differs " + dwellRatio.toFixed(1) + "× → response differs " + (ratio > 1000 ? ">1000" : ratio.toFixed(1)) + "×", 30, 248);
            c.fillStyle = "#475569"; c.font = "12px -apple-system, sans-serif";
            c.fillText("each extra step multiplies the discrimination again, but also throws away real signal: notice the agonist's own bar falling.", 30, 272);
          },
          note: "Raise N and the discrimination sharpens — but the right peptide's own response falls too. That trade-off between sharpness and sensitivity is why N is small in real cells." },
        quotes: [{ src: "mckeithan1995.txt", text: "The requirement for these modifications introduces a temporal lag between ligand binding and receptor signaling.", cite: "McKeithan 1995" },
          { src: "mckeithan1995.txt", text: "A model for the T-cell receptor is proposed in which this feature greatly enhances the receptor’s ability to discriminate between a foreign antigen and self-antigens with only moderately lower affinity.", cite: "McKeithan 1995" },
          { src: "mckeithan1995.txt", text: "The proposed scheme is a form of kinetic proofreading, known to be essential for the fidelity of protein and DNA synthesis.", cite: "McKeithan 1995" }] },
      { h: "Segregation: keep the eraser out of the contact",
        p: ["Proofreading only works if the modifications survive long enough to accumulate, and in a resting T cell they do not: CD45 is abundant and its phosphatase activity far exceeds the kinases.",
          "The way out is geometric. A TCR bound to peptide-MHC holds the membranes about 14 nm apart, and CD45's rigid extracellular region is about 22 nm, so wherever the receptor is engaged the phosphatase cannot fit.",
          "Chang et al. showed that the exclusion alone is enough to start signalling, even with no TCR ligand present at all — which is why this is treated as a mechanism in its own right rather than a detail of the first one."],
        quotes: [{ src: "chang2016.txt", text: "Using structural and biophysical analysis we show that the extracellular region of CD45 is rigid and extends beyond the distance spanned by TCR-ligand complexes, implying that sites of TCR-ligand engagement would sterically exclude CD45.", cite: "Chang et al. 2016" },
          { src: "chang2016.txt", text: "Owing to its abundance (>100,000 molecules/cell and >3 molecules/TCR) and its high specific activity (10-1000 fold higher than that of kinases) CD45 likely constrains tyrosine phosphorylation in resting cells.", cite: "Chang et al. 2016" },
          { src: "chang2016.txt", text: "We also show that the formation of new structures characterized by spontaneous sub-micron scale CD45 and kinase segregation, called ‘close-contacts’, initiates signaling even when TCR ligands are absent.", cite: "Chang et al. 2016" }],
        box: { h: "Why this matters", p: ["Both mechanisms are about molecular size and dwell time at a membrane contact, which is exactly what your glycocalyx measurements are about: see Glycobiology <b>B9</b> for the heights and <b>G3</b> for the glycans on CD45 and the TCR chains themselves.",
          "Module <b>I7</b> simulates both, including dragging CD45's height to break the mechanism."] } },
    ],
    numbers: [{ q: "With k_p = 1/s and N = 3 steps, compare an agonist with off-rate 0.2/s against a decoy with 0.6/s. By what factor do their completion probabilities differ?", answer: Math.pow(1 / 1.2, 3) / Math.pow(1 / 1.6, 3), unit: "×", tol: 0.03, how: "(1/1.2)³ / (1/1.6)³ = (1.6/1.2)³ = 2.37. A threefold difference in dwell time becomes a 2.4-fold difference here; raise N and it sharpens quickly." }],
    words: [["Why can binding strength alone not explain how a T cell discriminates?", "Because the difference between an agonist and a decoy is only a few fold in dwell time, while the difference in response is hundreds of fold. A mechanism is needed that raises small differences to a power: proofreading does it by requiring N steps that are all lost if the receptor lets go."],
      ["State the kinetic segregation idea in two sentences.", "A TCR bound to peptide-MHC holds the two membranes about 14 nm apart, while CD45's rigid ectodomain is about 22 nm, so the phosphatase is sterically excluded from the engaged contact. With the eraser gone, kinase activity can accumulate, and Chang et al. showed the exclusion alone can start signalling even without a TCR ligand."]],
    next: "Next: <b>I8</b>, how a receptor built at random is tested before the cell is allowed to use it."
  });

  // ---------------------------------------------------------------- I8
  OL.theory({ id: "ti8", refs: ["openstax_microbiology.txt"], title: "I8 · Thymic selection", sub: "three tests, two windows, and why almost everything is thrown away",
    blurb: "A receptor built at random has to be useful and harmless, and those two requirements pull in opposite directions. The thymus sets two thresholds and discards everything outside them.",
    refs: [OX],
    lead: ["Module I5 built a receptor by cutting and joining segments at random, which means the thymus now has a quality problem and a safety problem at once.",
      "A receptor that binds nothing is useless, because a T cell can only see antigen presented on the body's own MHC; a receptor that binds the body's own peptides too well is dangerous.",
      "So the thymus applies two thresholds to the same measurement — how strongly the new receptor reacts to self peptide-MHC — and only cells that fall between them are released, which is about 2 % of what is made (OpenStax Microbiology chapter 18)."],
    source: "Source: OpenStax Microbiology, chapter 18. Full citation under the page.",
    sections: [
      { h: "Three steps, one measurement",
        p: ["The textbook divides thymic selection into three steps, and all three are judgements about the same thing: how the new receptor behaves against self peptides on self MHC.",
          "First, the receptor has to exist and work at all; cells with defective receptors are removed. Second comes positive selection, which keeps cells that interact appropriately with MHC. Third comes negative selection, which removes those that react to self-antigens — central tolerance."],
        list: [["Step 1, in the cortex", "build a functional TCR; defective ones are removed by apoptosis"],
          ["Step 2, in the cortex", "positive selection: keep those that interact appropriately with MHC"],
          ["Step 3, cortex and medulla", "negative selection: remove those reacting to self-antigens — central tolerance"]],
        quotes: [{ src: "openstax_microbiology.txt", text: "The maturation of thymocytes within the thymus can be divided into three critical steps of positive and negative selection, collectively referred to as thymic selection.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "The first step of thymic selection occurs in the cortex of the thymus and involves the development of a functional T-cell receptor (TCR) that is required for activation by APCs.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "The second step of thymic selection also occurs in the cortex and involves the positive selection of thymocytes that will interact appropriately with MHC molecules.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "The third and final step of thymic selection occurs in both the cortex and medulla and involves negative selection to remove self-reacting thymocytes, those that react to self-antigens, by apoptosis.", cite: "OpenStax Microbiology ch. 18" }] },
      { h: "Two thresholds on one axis",
        p: ["Picture every new thymocyte as a point on a single axis of self-reactivity, and the whole process becomes one picture.",
          "Below the lower threshold the cell is ignored and dies by neglect; above the upper one it is actively killed; only the narrow band between survives.",
          "The width of that band is the whole design problem: widen it and you release self-reactive cells, narrow it and you throw away useful repertoire and leave holes a pathogen can exploit."],
        demo: { title: "Move the two thresholds and see what you release",
          lead: "Each dot is a new thymocyte, placed by how strongly its receptor reacts to self. Drag the thresholds and watch how many survive — and what kind of cells you let out.",
          h: 310, state: { lo: 1.9, hi: 2.2, drag: null, seed: 7 },
          controls: (S, redraw) => [
            OL.slider("lower threshold (positive selection)", 0.1, 3, 0.05, S.lo, v => { S.lo = Math.min(v, S.hi - 0.1); redraw(); }, { fmt: v => v.toFixed(2) }),
            OL.slider("upper threshold (negative selection)", 0.3, 4, 0.05, S.hi, v => { S.hi = Math.max(v, S.lo + 0.1); redraw(); }, { fmt: v => v.toFixed(2) }),
            OL.h("button", { class: "btn", onclick: () => { S.lo = 1.9; S.hi = 2.2; redraw(); } }, "↺ back to about 2 % surviving")],
          on: { down: (x, y, S) => { const X = v => 60 + (W0 - 120) * Math.log10(v / 0.05) / Math.log10(80);
              S.drag = Math.abs(x - X(S.lo)) < Math.abs(x - X(S.hi)) ? "lo" : "hi"; return true; },
            move: (x, y, S) => { const v = 0.05 * Math.pow(80, (x - 60) / (W0 - 120));
              if (S.drag === "lo") S.lo = Math.max(0.1, Math.min(S.hi - 0.1, v)); else S.hi = Math.max(S.lo + 0.1, Math.min(4, v)); },
            up: S => { S.drag = null; } },
          draw: (c, W, H, S) => {
            W0 = W;
            const X = v => 60 + (W - 120) * Math.log10(Math.max(0.05, v) / 0.05) / Math.log10(80);
            let seed = S.seed, rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
            const n = 600, pts = [];
            for (let i = 0; i < n; i++) { const u = rnd(), g = Math.sqrt(-2 * Math.log(1 - u)) * Math.cos(2 * Math.PI * rnd());
              pts.push(Math.exp(Math.log(0.6) + 1.15 * g)); }
            const base = 210;
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(50, base); c.lineTo(W - 50, base); c.stroke();
            c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center";
            for (const v of [0.1, 0.5, 1, 2, 4]) c.fillText(String(v), X(v), base + 18);
            c.fillText("how strongly the new receptor reacts to self peptide-MHC", W / 2, base + 40);
            let died = 0, kept = 0, killed = 0;
            pts.forEach((v, i) => { const x = X(v), y = base - 8 - ((i * 29) % 150);
              const cls = v < S.lo ? 0 : v > S.hi ? 2 : 1;
              if (cls === 0) died++; else if (cls === 1) kept++; else killed++;
              c.fillStyle = cls === 1 ? "rgba(21,128,61,0.85)" : cls === 0 ? "rgba(148,163,184,0.5)" : "rgba(185,28,28,0.6)";
              c.beginPath(); c.arc(x, y, 2.6, 0, 2 * Math.PI); c.fill(); });
            const close = Math.abs(X(S.hi) - X(S.lo)) < 150;
            [[S.lo, "#15803d", "positive selection", 42], [S.hi, "#b91c1c", "negative selection", close ? 26 : 42]].forEach(([v, col, lab, ly]) => {
              c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(X(v), ly + 8); c.lineTo(X(v), base); c.stroke();
              c.fillStyle = col; c.font = "bold 11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(lab, X(v), ly);
              c.beginPath(); c.arc(X(v), base, 6, 0, 2 * Math.PI); c.fill(); });
            const pct = v => (100 * v / n).toFixed(1) + " %";
            c.textAlign = "left"; c.font = "12px -apple-system, sans-serif";
            c.fillStyle = "#64748b"; c.fillText("ignored, die by neglect: " + pct(died), 60, 258);
            c.fillStyle = "#15803d"; c.fillText("released: " + pct(kept), 340, 258);
            c.fillStyle = "#b91c1c"; c.fillText("killed as self-reactive: " + pct(killed), 520, 258);
            const risky = pts.filter(v => v > S.hi * 0.8 && v <= S.hi).length;
            c.fillStyle = "#0f172a"; c.font = "12px -apple-system, sans-serif";
            c.fillText(kept / n > 0.06 ? "A wide window releases a lot — including cells close to the self-reactive edge (" + pct(risky) + " of all cells sit just below your upper threshold)."
              : kept / n < 0.012 ? "An even narrower window is safer still, but you are now discarding nearly the whole repertoire and leaving holes a pathogen can use."
                : "About the real proportion: roughly 2 % released, a narrow band with almost everything discarded.", 60, 284);
          },
          note: "No setting is free of risk. Some self-reactive cells always escape, which is why tolerance continues outside the thymus — regulatory T cells and other peripheral mechanisms." },
        quotes: [{ src: "openstax_microbiology.txt", text: "This final step is sometimes referred to as central tolerance because it prevents self-reacting T cells from reaching the bloodstream and potentially causing autoimmune disease", cite: "OpenStax Microbiology ch. 18" }],
        box: { h: "Where this is simulated", p: ["Module <b>I8</b> runs the same selection with log-normal reactivity windows, lets you drag the thresholds directly on a histogram, and shows who escapes and how regulatory T cells are generated."] } },
    ],
    numbers: [{ q: "If 50 million thymocytes are produced per day and 2 % survive selection, how many mature T cells leave per day? (in millions)", answer: 1, unit: "million", tol: 0.02, how: "0.02 × 50 = 1 million. Testing every randomly built receptor costs almost the entire production." }],
    words: [["Why does the thymus need two thresholds rather than one?", "Because the same measurement, reactivity to self peptide-MHC, has to exclude two different failures: too little means the receptor cannot see antigen on self MHC at all and the cell dies by neglect; too much means it would attack the body and the cell is killed. Only the band between is useful and safe."],
      ["What is the cost of a narrow selection window?", "Safety at the price of repertoire: narrowing it discards more useful receptors and leaves gaps that a pathogen can exploit. Widening it releases cells that sit close to self-reactivity, which is why tolerance has to continue outside the thymus."]],
    next: "Next: <b>I9</b>, what the cells that survive all of this actually do."
  });

  // ---------------------------------------------------------------- I9
  OL.theory({ id: "ti9", refs: ["openstax_microbiology.txt", "rosenstock2021.txt"], title: "I9 · What the effectors do", sub: "help, kill, and the cell that kills without a receptor",
    blurb: "The three jobs that follow activation: CD4 cells that organise, CD8 cells that kill what shows them the wrong peptide, and NK cells that kill what shows them nothing at all.",
    refs: [OX, RK],
    lead: ["Activation is not an end in itself; what matters is the three kinds of work that follow it, and they divide along the class of MHC a cell reads.",
      "CD4 helper cells read MHC class II on antigen-presenting cells and orchestrate: they license B cells, activate macrophages and shape which kind of response is made.",
      "CD8 cytotoxic cells read MHC class I on any nucleated cell and kill the ones showing the wrong peptide — and NK cells, with no rearranged receptor at all, kill cells that show too little class I, which closes the loophole the first two leave open (OpenStax Microbiology chapter 18)."],
    source: "Sources: OpenStax Microbiology ch. 18; Rosenstock and Kaufmann 2021. Full citations under the page.",
    sections: [
      { h: "CD4 and CD8: the division of labour",
        p: ["Which co-receptor a T cell carries decides which class of MHC it can read, and therefore what kind of cell it can respond to.",
          "CD4 cells see class II, which only antigen-presenting cells carry, so they can only be started by a professional presenter; CD8 cells see class I, which every nucleated cell carries, so they can inspect any cell in the body.",
          "Activation itself takes three things at the contact: the receptor recognising its peptide-MHC, co-stimulation, and cytokines — a deliberately demanding set of requirements, because the consequences of a mistaken T-cell response are severe."],
        quotes: [{ src: "openstax_microbiology.txt", text: "Helper T cells and regulatory T cells are characterized by the expression of CD4 on their surface, whereas cytotoxic T cells are characterized by the expression of CD8.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "In the third step, the APC and T cell secrete cytokines that activate the helper T cell.", cite: "OpenStax Microbiology ch. 18" }] },
      { h: "Killing, in two steps",
        p: ["A cytotoxic cell does not break its target open; it instructs it to die, which keeps the contents contained.",
          "Perforin makes pores in the target membrane and granzymes pass through them into the cytoplasm, where they set off the protease cascade that ends in apoptosis.",
          "NK cells use the same machinery, which is why module I9's killing assay applies to both; what differs is how the decision to fire is made."],
        quotes: [{ src: "openstax_microbiology.txt", text: "This mechanism relies on two toxins released from granules in the cytoplasm of the NK cell: perforin, a protein that creates pores in the target cell, and granzymes, proteases that enter through the pores into the target cell’s cytoplasm, where they trigger a cascade of protein activation that leads to apoptosis.", cite: "OpenStax Microbiology ch. 18" }] },
      { h: "The NK decision: a sum, not a recognition",
        p: ["An NK cell has no rearranged receptor and no single ligand it is looking for; it adds up activating and inhibitory signals from the surface in front of it and fires if the balance tips.",
          "Class I is the main inhibitory input, so a cell that hides its class I to escape CD8 cells makes itself an NK target instead — the missing-self idea.",
          "Sialic acids are a second inhibitory input, read through Siglecs, which is where your own field enters: a tumour that cannot hide behind class I can still hide behind sugar."],
        demo: { title: "Balance the NK cell's inputs", lead: "Set what the target cell displays and watch the balance. Then try the escape routes: lose class I, or pile on sialic acid.",
          h: 300, state: { act: 0.3, hla: 1, sia: 0.5, sig: 1 },
          controls: (S, redraw) => [
            OL.slider("activating ligands (stress)", 0, 1.5, 0.05, S.act, v => { S.act = v; redraw(); }, { fmt: v => v.toFixed(2) }),
            OL.slider("MHC class I on the target", 0, 1.5, 0.05, S.hla, v => { S.hla = v; redraw(); }, { fmt: v => v.toFixed(2) }),
            OL.slider("sialic acid on the target", 0, 2, 0.05, S.sia, v => { S.sia = v; redraw(); }, { fmt: v => v.toFixed(2) }),
            OL.h("button", { class: "btn", onclick: () => { S.act = 0.3; S.hla = 1; S.sia = 0.5; redraw(); } }, "a healthy cell"),
            OL.h("button", { class: "btn", onclick: () => { S.act = 1; S.hla = 0.1; S.sia = 0.5; redraw(); } }, "hides class I"),
            OL.h("button", { class: "btn", onclick: () => { S.act = 1; S.hla = 0.1; S.sia = 1.8; redraw(); } }, "hides class I + hypersialylated")],
          draw: (c, W, H, S) => {
            const wH = 1, wS = 0.8, theta = 0.3;
            const net = S.act - wH * S.hla - wS * S.sig * S.sia, kills = net > theta;
            const bar = (x, lab, v, col, sign) => {
              c.fillStyle = "#334155"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(lab, x, 236);
              const hh = Math.min(110, Math.abs(v) * 80);
              c.fillStyle = col; if (sign > 0) c.fillRect(x - 28, 160 - hh, 56, hh); else c.fillRect(x - 28, 160, 56, hh);
              c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif";
              c.fillText((sign > 0 ? "+" : "−") + Math.abs(v).toFixed(2), x, sign > 0 ? 154 - hh : 174 + hh); };
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(40, 160); c.lineTo(520, 160); c.stroke();
            bar(110, "activating", S.act, "#15803d", 1);
            bar(250, "class I", wH * S.hla, "#dc2626", -1);
            bar(390, "sialic acid", wS * S.sig * S.sia, "#7c3aed", -1);
            c.strokeStyle = "#0f172a"; c.setLineDash([4, 4]); c.lineWidth = 1.6;
            const ty = 160 - theta * 80; c.beginPath(); c.moveTo(40, ty); c.lineTo(520, ty); c.stroke(); c.setLineDash([]);
            c.fillStyle = "#0f172a"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("threshold", 44, ty - 5);
            const ny = 160 - Math.max(-110, Math.min(110, net * 80));
            c.fillStyle = kills ? "#15803d" : "#64748b"; c.beginPath(); c.arc(480, ny, 9, 0, 2 * Math.PI); c.fill();
            c.fillStyle = "#0f172a"; c.font = "bold 16px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("net signal " + net.toFixed(2) + " → " + (kills ? "kills" : "spares"), 570, 100);
            c.fillStyle = "#475569"; c.font = "12px -apple-system, sans-serif";
            const msg = kills && S.hla < 0.3 ? ["Missing self: the target has hidden its class I to escape", "CD8 T cells, and by doing so has removed the NK cell's", "main brake. This is the loophole NK cells exist to close."]
              : !kills && S.sia > 1.2 ? ["Escaped through sugar: class I is gone, but heavy", "sialylation engages inhibitory Siglecs and holds the", "brake on anyway. This is a glyco-immune checkpoint,", "and it is what sialidase therapies aim to remove."]
                : !kills ? ["Spared: the inhibitory inputs outweigh the activating", "ones, which is the normal state for a healthy cell."]
                  : ["Killed: enough stress ligands and too little inhibition."];
            msg.forEach((t, i) => c.fillText(t, 570, 130 + i * 19));
            c.strokeStyle = "#e2e8f0"; c.beginPath(); c.moveTo(548, 60); c.lineTo(548, 250); c.stroke();
          },
          note: "Try the third button: a tumour that has lost class I is killed, until you raise its sialic acid — then it is spared again, with no change to class I at all." },
        quotes: [{ src: "rosenstock2021.txt", text: "Siglec-7 (also termed CD328 or p75/AIRM1) is a type-1 membrane protein that is expressed on a vast majority of NK cells and a small number of CD8+ T cells and is also present at lower levels on granulocytes and monocytes.", cite: "Rosenstock and Kaufmann 2021" },
          { src: "rosenstock2021.txt", text: "Furthermore, Siglec-7 has an ITIM and an ITIM-like motif in the cytoplasmic domain", cite: "Rosenstock and Kaufmann 2021" }],
        box: { h: "Where this is simulated", p: ["Module <b>I9</b> runs the decision against four target cells and a four-hour killing assay you can watch, including the rescue by removing sialic acid.",
          "The sugar side is Glycobiology <b>G6</b> (Siglecs) and <b>G9</b> (why tumours hypersialylate)."] } },
    ],
    numbers: [{ q: "With weights 1 for class I and 0.8 for sialic acid and a threshold of 0.3, a target has activating 1.0, class I 0.1 and sialic acid 0.5. What is the net signal, and does the NK cell kill?", answer: 1.0 - 0.1 - 0.4, unit: "", tol: 0.03, how: "1.0 − 1×0.1 − 0.8×0.5 = 0.5, which is above the 0.3 threshold, so it kills. Raise the sialic acid to 1.0 and the net falls to 0.1 and it spares." }],
    words: [["Why can a tumour not simply hide from the immune system by losing MHC class I?", "Because class I is the main inhibitory input to NK cells. Losing it escapes CD8 T cells but removes the NK brake, so the cell becomes an NK target instead — the missing-self principle. To escape both it needs a second brake, such as heavy sialylation engaging inhibitory Siglecs."],
      ["How does a cytotoxic cell kill, and why that way?", "Perforin makes pores in the target membrane and granzymes enter through them to trigger apoptosis. Instructing the target to die in a controlled way keeps its contents contained, rather than spilling them into the tissue."]],
    next: "That completes Parts 1 to 3 of the immunology syllabus. Part 4 continues with the antibody response and memory."
  });
})();
