// Immunology Lab, Theory I12-I15: the cell biology behind the four classical "failure" chapters.
// Her scope rule: cell biology of immune cells, not medical information. So these pages ask which cellular
// step is broken and what follows from it, with the figure doing the explaining and the text kept short.
if (typeof OL !== "undefined") (() => {
  const OX = "openstax_microbiology.txt";

  // ---------------------------------------------------------------- I12
  OL.theory({ id: "ti12", refs: ["openstax_microbiology.txt"], title: "I12 · Reading a broken pathway",
    sub: "one missing step, and exactly which functions fail",
    blurb: "Defence is a chain of cellular steps. Knock one out and precisely the functions that needed it stop working — so a pattern of what works and what does not points back at the step. Break the chain yourself and read it backwards.",
    refs: [OX],
    lead: ["Every defence you have met is a chain: a cell arrives, does something, and hands the result to the next cell.",
      "Break one link and the failures are not random — they are exactly the outcomes downstream of it, which is what makes the pattern readable."],
    source: "Source: OpenStax Microbiology, quoted word for word; the pathway logic is tested in Builders/tests/test_tissue.js.",
    sections: [
      { h: "The chain, and what each link is for",
        walk: { title: "One infection, eight steps", w: 900, h: 300, auto: true,
          lead: "Watch it run once. Each step hands something to the next.",
          steps: [
            { t: "A phagocyte reaches the site and engulfs the bacterium.", dur: 2,
              draw: (c, W, H, u) => drawChain(c, W, H, 0, u) },
            { t: "The respiratory burst kills what was engulfed. Engulfing without killing is not enough.", dur: 2,
              draw: (c, W, H, u) => drawChain(c, W, H, 1, u) },
            { t: "Peptides from the digested bacterium are loaded onto MHC class II and shown at the surface.", dur: 2,
              draw: (c, W, H, u) => drawChain(c, W, H, 2, u) },
            { t: "A helper T cell reads that complex and is activated — the step I7 was about.", dur: 2,
              draw: (c, W, H, u) => drawChain(c, W, H, 3, u) },
            { t: "It licenses a B cell, which class-switches and matures its affinity in the germinal centre (I10).", dur: 2.4,
              draw: (c, W, H, u) => drawChain(c, W, H, 5, u) },
            { t: "High-affinity IgG is secreted, fixes complement, and the target is opsonised (I2, I4).", dur: 2.4,
              draw: (c, W, H, u) => drawChain(c, W, H, 7, u) }] },
        quotes: [{ src: "openstax_microbiology.txt", text: "Primary Immunodeficiency Primary immunodeficiencies, which number more than 250, are caused by inherited defects of either nonspecific innate or specific adaptive immune defenses.", cite: "OpenStax Microbiology ch. 19" },
          { src: "openstax_microbiology.txt", text: "Some primary immunodeficiencies are due to a defect of a single cellular or humoral component of the immune system; others may result from defects of more than one component.", cite: "OpenStax Microbiology ch. 19" }] },

      { h: "Break a link and read the pattern",
        p: ["Switch a step off and watch which outcomes go red. Then try to work backwards: given only the pattern, which step would you blame?"],
        demo: { title: "Knock out one step", lead: "Click a step to switch it off. The outcomes on the right update, and the lab tells you which steps would produce that same pattern.",
          h: 380, w: 920,
          state: { ko: [] },
          controls: (S, redraw) => TIS.PATH.steps.map(st => {
            const b = OL.h("button", { class: "btn", onclick: () => { const i = S.ko.indexOf(st.k); i < 0 ? S.ko.push(st.k) : S.ko.splice(i, 1); redraw(); } }, st.k);
            b.sync = X => { const off = X.ko.includes(st.k); b.style.background = off ? "#b91c1c" : ""; b.style.color = off ? "#fff" : ""; };
            return b;
          }).concat([OL.h("button", { class: "btn", onclick: () => { S.ko = []; redraw(); } }, "↺ nothing broken")]),
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const bx = 30, by = 42;
            c.fillStyle = "#0f172a"; c.font = "bold 12.5px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("the chain", bx, by - 16);
            TIS.PATH.steps.forEach((st, i) => {
              const y = by + i * 38, on = TIS.PATH.works(st.k, S.ko), ko = S.ko.includes(st.k);
              c.fillStyle = ko ? "#fef2f2" : on ? "#f0fdf4" : "#f8fafc";
              c.fillRect(bx, y, 430, 32);
              c.strokeStyle = ko ? "#b91c1c" : on ? "#86efac" : "#e2e8f0"; c.lineWidth = ko ? 2 : 1; c.strokeRect(bx, y, 430, 32);
              c.fillStyle = ko ? "#b91c1c" : on ? "#15803d" : "#94a3b8"; c.font = "bold 13px -apple-system, sans-serif";
              c.fillText(ko ? "✗" : on ? "✓" : "·", bx + 10, y + 21);
              c.fillStyle = ko ? "#991b1b" : on ? "#334155" : "#94a3b8"; c.font = "11.5px -apple-system, sans-serif";
              c.fillText(st.t, bx + 30, y + 21, 395);
              if (i < TIS.PATH.steps.length - 1) { c.strokeStyle = on ? "#86efac" : "#e2e8f0"; c.lineWidth = 2;
                c.beginPath(); c.moveTo(bx + 16, y + 32); c.lineTo(bx + 16, y + 38); c.stroke(); }
            });
            const qx = 500;
            c.fillStyle = "#0f172a"; c.font = "bold 12.5px -apple-system, sans-serif"; c.fillText("what you would observe", qx, by - 16);
            TIS.PATH.outcomes.forEach((o, i) => {
              const y = by + i * 38, ok = TIS.PATH.outcome(o.k, S.ko);
              c.fillStyle = ok ? "#f0fdf4" : "#fef2f2"; c.fillRect(qx, y, 380, 32);
              c.strokeStyle = ok ? "#86efac" : "#fca5a5"; c.lineWidth = 1.4; c.strokeRect(qx, y, 380, 32);
              c.fillStyle = ok ? "#15803d" : "#b91c1c"; c.font = "bold 13px -apple-system, sans-serif";
              c.fillText(ok ? "✓" : "✗", qx + 10, y + 21);
              c.fillStyle = ok ? "#334155" : "#991b1b"; c.font = "11.5px -apple-system, sans-serif";
              c.fillText(o.t, qx + 30, y + 21, 345);
            });
          },
          readout: S => {
            if (!S.ko.length) return "Nothing is broken, so every outcome works. Switch a step off and watch which ones go.";
            const prof = TIS.PATH.profile(S.ko), failed = prof.filter(([, v]) => !v).map(([k]) => k);
            const expl = TIS.PATH.explains(prof);
            return "Failing: <b>" + (failed.length ? failed.join(", ") : "nothing") + "</b>. " +
              (expl.length === 1 ? "That pattern is produced by exactly one single knockout: <b>" + expl[0] + "</b> — so from the pattern alone you could name the step."
                : expl.length > 1 ? "That pattern is produced by any of <b>" + expl.join(", ") + "</b>, so the observation alone cannot distinguish them — you would need another assay that separates those steps."
                  : "No single knockout gives that pattern, so more than one thing is broken.");
          },
          note: "A chain, not the whole immune system: each step depends only on the ones above it. The logic is the point — a phenotype is a set of failed outcomes, and the set points back at the step." } },

      { h: "Reading it backwards is the actual skill",
        p: ["Switch off <b>burst</b> and switch off <b>phagocyte</b>, and compare: both stop bacteria being killed, but only one also stops pus forming.",
          "That difference is the whole method — find an outcome that separates two candidate steps, then go and measure it."],
        box: { h: "The cell experiment", p: ["In the laboratory you would not diagnose anyone. You would knock out the candidate gene in a cell line or a mouse, reconstitute one step at a time, and ask which function comes back.",
          "That is exactly what the demo does: a knockout, a readout, and a question about which step the readout implicates."] } }
    ],
    numbers: [{ q: "In the chain above, how many of the six outcomes fail if the first step (the phagocyte) is lost?", answer: 6, unit: "outcomes", tol: 0.01, how: "All six, because every later step depends on it. A break at the top of a chain is indistinguishable from a break in everything — which is why early steps are hard to localise from a phenotype alone." },
      { q: "And how many fail if only the respiratory burst is lost?", answer: 1, unit: "outcome", tol: 0.01, how: "Just one: engulfed bacteria are not killed. Pus still forms, antibody is still made. A narrow failure points to a late or branch step." }],
    cases: [{ title: "two knockouts, one phenotype", story: "Two cell lines both fail to kill engulfed bacteria. In one, pus still forms at infected sites; in the other it does not.",
      q: "Which step is broken in each, and what does the comparison show about reading phenotypes?",
      a: "The first has lost the respiratory burst: the phagocyte still arrives and engulfs, so pus forms, but what it engulfs survives. The second has lost the phagocyte step itself, so nothing arrives and nothing accumulates. The comparison shows the method: two different breaks share one failed outcome, and it is the outcome they <i>do not</i> share that separates them. When you design an assay, the useful readout is the one that differs between your candidates, not the one that is most obviously broken.", cite: "OpenStax Microbiology ch. 19; the pathway logic is tested in Builders/tests/test_tissue.js." }],
    words: [["Why does a break early in a chain tell you less than a break late in it?", "Because everything downstream fails together, so the phenotype is the same whatever early step went. A late or branch step fails only the outcomes that needed it, and that narrow pattern identifies it."]],
    next: "Next: <b>I13</b>, a cell that fires only in a window of concentration."
  });

  // the chain drawing used by the walk-through above
  function drawChain(c, W, H, upto, u) {
    const items = TIS.PATH.steps;
    const bx = 40, bw = (W - 80) / items.length;
    items.forEach((st, i) => {
      const x = bx + i * bw, on = i < upto || (i === upto);
      const fill = i < upto ? "#dcfce7" : i === upto ? "#bfdbfe" : "#f1f5f9";
      c.fillStyle = fill; c.strokeStyle = i === upto ? "#1d4ed8" : "#cbd5e1"; c.lineWidth = i === upto ? 2.2 : 1;
      c.beginPath(); if (c.roundRect) c.roundRect(x + 3, 60, bw - 10, 110, 8); else c.rect(x + 3, 60, bw - 10, 110);
      c.fill(); c.stroke();
      c.fillStyle = i <= upto ? "#0f172a" : "#94a3b8"; c.font = "bold 11px -apple-system, sans-serif"; c.textAlign = "center";
      c.fillText(String(i + 1), x + bw / 2 - 2, 80);
      c.font = "10px -apple-system, sans-serif";
      const words = st.t.split(" "); let line = "", y = 98;
      for (const w of words) { if (c.measureText(line + w).width > bw - 20) { c.fillText(line, x + bw / 2 - 2, y); y += 13; line = ""; } line += w + " "; }
      c.fillText(line, x + bw / 2 - 2, y);
      if (i < items.length - 1) { c.strokeStyle = i < upto ? "#15803d" : "#e2e8f0"; c.lineWidth = 2.4;
        c.beginPath(); c.moveTo(x + bw - 6, 115); c.lineTo(x + bw + 2, 115); c.stroke(); }
    });
    // a travelling marker so it is clear something is being handed on
    const x = bx + (upto + Math.min(1, u)) * bw;
    c.fillStyle = "#1d4ed8"; c.beginPath(); c.arc(Math.min(W - 44, x), 190, 6, 0, 2 * Math.PI); c.fill();
    c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center";
    c.fillText("each step hands its result to the next", W / 2, 218);
  }

  // ---------------------------------------------------------------- I13
  OL.theory({ id: "ti13", refs: ["openstax_microbiology.txt"], title: "I13 · The mast cell and cross-linking",
    sub: "a cell that fires in a window, not above a threshold",
    blurb: "A mast cell does not respond to allergen; it responds to allergen that bridges two of its receptors. That one requirement makes the dose-response a bell, and the same arithmetic you met for bispecific engagers in I20.",
    refs: [OX],
    lead: ["A mast cell carries up to half a million IgE molecules, each held by its Fc tail on a high-affinity receptor.",
      "Nothing happens when allergen binds. Something happens when one allergen molecule bridges <i>two</i> IgE molecules, pulling two receptors together — cross-linking."],
    source: "Source: OpenStax Microbiology, quoted word for word; the cross-linking model is tested in Builders/tests/test_tissue.js.",
    sections: [
      { h: "What has to happen on the surface",
        walk: { title: "Why one binding event is not enough", w: 900, h: 300, auto: true,
          lead: "Three stages. Only the third makes anything happen.",
          steps: [
            { t: "IgE made in a first exposure is captured by Fc receptors on the mast cell, tail-first. The cell is now loaded, and nothing has happened.", dur: 2.6,
              draw: (c, W, H, u) => drawMast(c, W, H, 0, u) },
            { t: "Allergen arrives and binds one IgE. Still nothing: a single engaged receptor sends no signal.", dur: 2.6,
              draw: (c, W, H, u) => drawMast(c, W, H, 1, u) },
            { t: "One allergen molecule bridges two IgE molecules. The receptors are pulled together, and that is the signal — degranulation.", dur: 3,
              draw: (c, W, H, u) => drawMast(c, W, H, 2, u) }] },
        quotes: [{ src: "openstax_microbiology.txt", text: "The fragment crystallizable (Fc) regions of the IgE antibodies bind to specific receptors on the surface of mast cells throughout the body.", cite: "OpenStax Microbiology ch. 19" },
          { src: "openstax_microbiology.txt", text: "It is estimated that each mast cell can bind up to 500,000 IgE molecules, with each IgE molecule having two allergen-specific fragment antigen-binding (Fab) sites available for binding allergen on subsequent exposures.", cite: "OpenStax Microbiology ch. 19" },
          { src: "openstax_microbiology.txt", text: "On subsequent exposure, allergens bind to multiple IgE molecules on mast cells, cross-linking the IgE molecules.", cite: "OpenStax Microbiology ch. 19" }] },

      { h: "So the dose-response is a bell",
        p: ["A bridge needs one IgE occupied <i>and</i> a neighbour still free. Flood the cell with allergen and every IgE gets its own molecule, so nothing bridges.",
          "Sweep the concentration and find the window."],
        demo: { title: "Sweep the allergen concentration", lead: "The cell fires only where enough receptors are cross-linked. Add a monovalent hapten and watch it block without firing.",
          h: 340, w: 900,
          state: { A: 5, K: 5, blocker: 0 },
          controls: (S, redraw) => {
            const sl = (lab, lo, hi, st, key, o) => { const e = OL.slider(lab, lo, hi, st, S[key], v => { S[key] = v; redraw(); }, o || {}); e.sync = X => e.set(X[key]); return e; };
            return [sl("allergen concentration (nM)", 0.01, 1000, 0.01, "A", { log: true }),
              sl("affinity K (nM)", 0.5, 50, 0.5, "K"),
              sl("monovalent hapten (nM)", 0, 200, 1, "blocker"),
              OL.h("button", { class: "btn", onclick: () => { S.A = S.K; S.blocker = 0; redraw(); } }, "↺ to the optimum"),
              OL.h("button", { class: "btn", onclick: () => { S.A = 500; S.blocker = 0; redraw(); } }, "↺ far too much allergen")];
          },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const px = 60, pw = W - px - 250, py = 36, ph = 200;
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(px, py, pw, ph);
            const lo = Math.log10(0.01), hi = Math.log10(1000);
            const X = a => px + (Math.log10(a) - lo) / (hi - lo) * pw, Y = v => py + ph - v / 0.3 * ph;
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "center";
            for (const a of [0.01, 0.1, 1, 10, 100, 1000]) { c.fillText(String(a), X(a), py + ph + 15);
              c.strokeStyle = "#f8fafc"; c.beginPath(); c.moveTo(X(a), py); c.lineTo(X(a), py + ph); c.stroke(); }
            c.fillText("allergen concentration (nM, log scale)", px + pw / 2, py + ph + 31);
            // the firing threshold
            c.setLineDash([4, 3]); c.strokeStyle = "#b45309";
            c.beginPath(); c.moveTo(px, Y(TIS.MAST.thresh)); c.lineTo(px + pw, Y(TIS.MAST.thresh)); c.stroke(); c.setLineDash([]);
            c.fillStyle = "#b45309"; c.textAlign = "left"; c.fillText("enough cross-links to fire", px + 4, Y(TIS.MAST.thresh) - 5);
            // the curve, with and without the blocker
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1.6; c.beginPath();
            for (let q = lo; q <= hi; q += 0.01) { const a = Math.pow(10, q), y = Y(TIS.MAST.crossLinks(a, S.K)); q === lo ? c.moveTo(X(a), y) : c.lineTo(X(a), y); }
            c.stroke();
            c.strokeStyle = "#b91c1c"; c.lineWidth = 2.6; c.beginPath();
            for (let q = lo; q <= hi; q += 0.01) { const a = Math.pow(10, q), y = Y(TIS.MAST.withBlocker(a, S.blocker, S.K)); q === lo ? c.moveTo(X(a), y) : c.lineTo(X(a), y); }
            c.stroke();
            const cur = TIS.MAST.withBlocker(S.A, S.blocker, S.K);
            c.strokeStyle = "#0f172a"; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(X(S.A), py); c.lineTo(X(S.A), py + ph); c.stroke(); c.setLineDash([]);
            c.fillStyle = cur >= TIS.MAST.thresh ? "#b91c1c" : "#64748b"; c.beginPath(); c.arc(X(S.A), Y(cur), 6, 0, 2 * Math.PI); c.fill();
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "left";
            if (S.blocker > 0) c.fillText("grey: no hapten", px + 6, py + 14);
            // the cell
            const qx = px + pw + 14;
            c.fillStyle = "#0f172a"; c.font = "bold 12.5px -apple-system, sans-serif"; c.fillText("the mast cell", qx, py + 10);
            c.font = "11.5px -apple-system, sans-serif"; c.fillStyle = "#334155";
            c.fillText("cross-linked: " + (cur * 100).toFixed(1) + " %", qx, py + 34);
            c.fillText("best possible: 25 %", qx, py + 52);
            c.fillStyle = cur >= TIS.MAST.thresh ? "#b91c1c" : "#15803d"; c.font = "bold 15px -apple-system, sans-serif";
            c.fillText(cur >= TIS.MAST.thresh ? "it fires" : "quiet", qx, py + 80);
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif";
            c.fillText(S.A > S.K * 20 ? "too much allergen: every IgE" : S.A < S.K / 20 ? "too little: almost nothing" : "in the window",
              qx, py + 104, 220);
            if (S.A > S.K * 20) c.fillText("has its own, so none bridge", qx, py + 118);
            // a small picture of the surface at this concentration
            const sy = py + 150;
            const n = 7, occ = S.A / (S.K + S.A + S.blocker);
            for (let i = 0; i < n; i++) {
              const x = qx + i * 28;
              c.strokeStyle = "#1d4ed8"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, sy + 30); c.lineTo(x, sy + 10); c.stroke();
              c.fillStyle = "#1d4ed8"; c.beginPath(); c.arc(x, sy + 8, 4, 0, 2 * Math.PI); c.fill();
            }
            c.fillStyle = "#a16207"; c.fillRect(qx - 6, sy + 30, n * 28, 6);
            const pairs = Math.round(TIS.MAST.withBlocker(S.A, S.blocker, S.K) / 0.25 * 3);
            for (let i = 0; i < pairs && i * 2 + 1 < n; i++) {
              const x1 = qx + i * 2 * 28, x2 = x1 + 28;
              c.strokeStyle = "#b91c1c"; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x1, sy + 6); c.lineTo(x2, sy + 6); c.stroke();
            }
            if (S.A > S.K * 20) for (let i = 0; i < n; i++) { const x = qx + i * 28;
              c.fillStyle = "#94a3b8"; c.beginPath(); c.arc(x, sy - 6, 3.4, 0, 2 * Math.PI); c.fill(); }
            c.fillStyle = "#64748b"; c.font = "10px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("red bridges = cross-links", qx, sy + 54);
            OL.ov.draw(c, px, H - 6, [{ tpl: "cross-links ∝ [A/(K+A)] · [K/(K+A)]", syms: {} },
              { tpl: "peak at A = K, never above ¼", syms: {} }], { size: 12.5, title: "the same arithmetic as I20", anchor: "bl", dark: true });
          },
          readout: S => {
            const cur = TIS.MAST.withBlocker(S.A, S.blocker, S.K);
            return "At " + S.A.toFixed(2) + " nM, <b>" + (cur * 100).toFixed(1) + " %</b> of receptors are cross-linked, so the cell " +
              (cur >= TIS.MAST.thresh ? "<b>fires</b>" : "stays quiet") + ". " +
              (S.blocker > 0 ? "The monovalent hapten occupies IgE without bridging it, which is why it blocks rather than triggers."
                : "The peak is at A = K and never exceeds 25 % — exactly the hook arithmetic of the bispecific engager in I20.");
          },
          note: "Bivalent allergen, equal sites. Real allergens carry several epitopes and the curve is wider, but the bell and the reason for it are the same." } },

      { h: "Why this is worth knowing as cell biology",
        p: ["Two things fall straight out of the picture, and neither needs any clinical knowledge.",
          "A monovalent version of the allergen — one epitope, nothing to bridge with — occupies the IgE and <b>blocks</b> rather than fires. And a cell flooded with allergen is quieter than one given a moderate amount."],
        quotes: [{ src: "openstax_microbiology.txt", text: "• Type I hypersensitivity reactions involve immunoglobulin E (IgE) antibody against soluble antigen, triggering mast cell degranulation.", cite: "OpenStax Microbiology ch. 19" }],
        box: { h: "The same shape, three times", p: ["Cross-linking here, the bispecific engager in <b>I20</b>, and multivalent lectin binding in Glycobiology <b>C1</b> are the same mathematics: an interaction that needs two things at once is bell-shaped in the thing that supplies them.",
          "When you see a dose-response that falls at high dose, bridging is the first explanation to test."] } }
    ],
    numbers: [{ q: "For a bivalent allergen with K = 5 nM, at what concentration is cross-linking maximal?", answer: 5, unit: "nM", tol: 0.1, how: "At A = K exactly. Below it few receptors are occupied; above it, few neighbours are free." },
      { q: "What is the largest fraction of receptors that can ever be cross-linked?", answer: 25, unit: "%", tol: 0.5, how: "A quarter. At A = K half the receptors are occupied and half of their neighbours are free, so a quarter of the pairs bridge — no concentration does better." },
      { q: "A mast cell carries 500,000 IgE. At the optimum, how many are in cross-linked pairs?", answer: 125000, unit: "IgE", tol: 1000, how: "25 % of 500,000 = 125,000. More than enough: the firing threshold is a few per cent." }],
    cases: [{ title: "an allergen that stopped working", story: "A purified allergen triggers degranulation in a cell assay at 5 nM. A colleague prepares a fragment carrying a single epitope and finds it never triggers, at any concentration, and that adding it to the intact allergen reduces the response.",
      q: "Explain both observations from the cross-linking picture.",
      a: "The fragment is monovalent: it has one epitope, so it can bind an IgE but has nothing left to bridge with a second one. Since the signal requires two receptors to be pulled together, a monovalent ligand cannot trigger at any concentration — occupancy is not the signal, proximity is. And because it competes for the same IgE sites, it reduces the number available to the intact bivalent allergen, so it acts as a blocker. The same logic predicts something you can test: the intact allergen should itself lose activity at very high concentration, because each IgE then gets its own molecule and bridges become rare.", cite: "OpenStax Microbiology ch. 19; the model is tested in Builders/tests/test_tissue.js." }],
    words: [["Why does occupancy of a receptor not equal a signal here?", "Because the receptor is not an on/off switch for ligand binding — the signal comes from two receptors being brought close enough for their kinases to act on each other. A ligand that binds one receptor and nothing else leaves it isolated, so nothing happens however many are occupied."]],
    next: "Next: <b>I14</b>, two filters that are supposed to remove the cells that would attack you."
  });

  function drawMast(c, W, H, stage, u) {
    const mem = 220, x0 = 150, n = 6, sp = 70;
    c.fillStyle = "#fde68a"; c.fillRect(60, mem, W - 200, 16);
    c.strokeStyle = "#a16207"; c.lineWidth = 2; c.beginPath(); c.moveTo(60, mem); c.lineTo(W - 140, mem); c.stroke();
    c.fillStyle = "#92400e"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left";
    c.fillText("mast-cell membrane", 64, mem + 32);
    for (let i = 0; i < n; i++) {
      const x = x0 + i * sp;
      // the Fc receptor
      c.fillStyle = "#7c3aed"; c.fillRect(x - 7, mem - 14, 14, 18);
      // IgE, a Y standing on the receptor
      c.strokeStyle = "#1d4ed8"; c.lineWidth = 3; c.lineCap = "round";
      c.beginPath(); c.moveTo(x, mem - 14); c.lineTo(x, mem - 52); c.stroke();
      c.beginPath(); c.moveTo(x, mem - 52); c.lineTo(x - 15, mem - 76); c.moveTo(x, mem - 52); c.lineTo(x + 15, mem - 76); c.stroke();
    }
    c.fillStyle = "#7c3aed"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center";
    c.fillText("FcεRI", x0 - 46, mem - 2);
    c.fillStyle = "#1d4ed8"; c.fillText("IgE", x0 - 46, mem - 50);
    if (stage >= 1) {
      // one allergen on one arm
      const x = x0 + sp;
      c.fillStyle = "#15803d"; c.beginPath(); c.arc(x + 15, mem - 82 - (stage === 1 ? (1 - u) * 40 : 0), 9, 0, 2 * Math.PI); c.fill();
      c.fillStyle = "#15803d"; c.font = "11px -apple-system, sans-serif"; c.fillText("allergen", x + 15, mem - 100);
    }
    if (stage >= 2) {
      // a bridge between two neighbouring IgE
      const a = x0 + 3 * sp, b = a + sp;
      const t = Math.min(1, u * 1.6);
      c.fillStyle = "#15803d"; c.beginPath(); c.arc((a + b) / 2, mem - 84, 10, 0, 2 * Math.PI); c.fill();
      c.strokeStyle = "#15803d"; c.lineWidth = 3;
      c.beginPath(); c.moveTo((a + b) / 2 - 10, mem - 84); c.lineTo(a + 15 * (1 - t * 0.3), mem - 76); c.stroke();
      c.beginPath(); c.moveTo((a + b) / 2 + 10, mem - 84); c.lineTo(b - 15 * (1 - t * 0.3), mem - 76); c.stroke();
      c.fillStyle = "#b91c1c"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center";
      c.fillText("cross-linked — the signal", (a + b) / 2, mem - 108);
      // granules released
      for (let k = 0; k < 7; k++) { const ang = -2.6 + k * 0.4;
        const r = 30 + t * 50;
        c.fillStyle = `rgba(185,28,28,${0.8 * t})`;
        c.beginPath(); c.arc((a + b) / 2 + Math.cos(ang) * r, mem + 30 + Math.sin(ang) * r * 0.5, 4, 0, 2 * Math.PI); c.fill(); }
    }
  }

  // ---------------------------------------------------------------- I14
  OL.theory({ id: "ti14", refs: ["openstax_microbiology.txt"], title: "I14 · Two filters on self-reactivity",
    sub: "central tolerance, then peripheral tolerance, and what the product lets through",
    blurb: "Self-reactive cells are removed twice: once in the thymus, once outside it. Set the strength of each filter and see how many get through — and why weakening the first one matters more than it looks.",
    refs: [OX],
    lead: ["<b>I8</b> showed the first filter: thymocytes that react too strongly to self peptide-MHC are killed, which is central tolerance.",
      "It is not perfect, so there is a second one outside the thymus, and what reaches a tissue is the product of the two."],
    source: "Source: OpenStax Microbiology, quoted word for word.",
    sections: [
      { h: "Two filters in series",
        demo: { title: "Set both filters and watch what gets through", lead: "A million self-reactive cells enter the thymus. Drag either filter and follow the survivors.",
          h: 340, w: 900,
          state: { central: 0.98, treg: 0.9 },
          controls: (S, redraw) => {
            const sl = (lab, lo, hi, st, key) => { const e = OL.slider(lab, lo, hi, st, S[key], v => { S[key] = v; redraw(); }); e.sync = X => e.set(X[key]); return e; };
            return [sl("central tolerance: removed in the thymus", 0.5, 0.999, 0.001, "central"),
              sl("peripheral tolerance: held by regulatory T cells", 0, 0.999, 0.001, "treg"),
              OL.h("button", { class: "btn", onclick: () => { S.central = 0.98; S.treg = 0.9; redraw(); } }, "↺ the usual numbers"),
              OL.h("button", { class: "btn", onclick: () => { S.treg = 0; redraw(); } }, "↺ no regulatory T cells"),
              OL.h("button", { class: "btn", onclick: () => { S.central = 0.9; redraw(); } }, "↺ a leaky thymus")];
          },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const N = 1e6, afterC = N * (1 - S.central), acting = TIS.TOL.acting(N, S.central, S.treg);
            const boxes = [["self-reactive thymocytes made", N, "#cbd5e1"],
              ["escape the thymus", afterC, "#fbbf24"],
              ["escape the regulatory T cells too", acting, "#b91c1c"]];
            const bx = 50, by = 70, bw = 220;
            boxes.forEach(([lab, v, col], i) => {
              const x = bx + i * (bw + 70);
              c.fillStyle = col === "#cbd5e1" ? "#f1f5f9" : col === "#fbbf24" ? "#fffbeb" : "#fef2f2";
              c.strokeStyle = col; c.lineWidth = 2;
              c.beginPath(); if (c.roundRect) c.roundRect(x, by, bw, 120, 10); else c.rect(x, by, bw, 120);
              c.fill(); c.stroke();
              c.fillStyle = "#334155"; c.font = "11.5px -apple-system, sans-serif"; c.textAlign = "center";
              const words = lab.split(" "); let line = "", yy = by + 24;
              for (const w of words) { if (c.measureText(line + w).width > bw - 24) { c.fillText(line, x + bw / 2, yy); yy += 15; line = ""; } line += w + " "; }
              c.fillText(line, x + bw / 2, yy);
              c.fillStyle = col === "#cbd5e1" ? "#334155" : col; c.font = "bold 22px -apple-system, sans-serif";
              c.fillText(v >= 1000 ? Math.round(v).toLocaleString("en") : v.toFixed(v < 10 ? 1 : 0), x + bw / 2, by + 96);
              if (i < 2) {
                const frac = i === 0 ? S.central : S.treg;
                c.strokeStyle = "#94a3b8"; c.lineWidth = 2;
                c.beginPath(); c.moveTo(x + bw + 6, by + 60); c.lineTo(x + bw + 58, by + 60); c.stroke();
                c.beginPath(); c.moveTo(x + bw + 58, by + 60); c.lineTo(x + bw + 50, by + 55); c.lineTo(x + bw + 50, by + 65); c.closePath();
                c.fillStyle = "#94a3b8"; c.fill();
                c.fillStyle = "#15803d"; c.font = "bold 11px -apple-system, sans-serif";
                c.fillText("−" + (frac * 100).toFixed(1) + " %", x + bw + 32, by + 50);
              }
            });
            // the cells, drawn
            const sy = 230;
            c.fillStyle = "#334155"; c.font = "11.5px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("out of every thousand self-reactive cells made, this many end up acting:", 50, sy);
            const per1000 = TIS.TOL.unchecked(S.central, S.treg) * 1000;
            for (let i = 0; i < 100; i++) {
              const x = 50 + (i % 50) * 14, y = sy + 18 + Math.floor(i / 50) * 16;
              const hot = i < Math.round(per1000 / 10);
              c.fillStyle = hot ? "#b91c1c" : "#e2e8f0";
              c.beginPath(); c.arc(x, y, 5, 0, 2 * Math.PI); c.fill();
            }
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif";
            c.fillText("each dot is ten cells of a thousand · red = reaches the tissue unchecked", 50, sy + 62);
            OL.ov.draw(c, W - 24, 24, [{ tpl: "through = (1 − central) × (1 − peripheral)", syms: {} }],
              { size: 13, title: "two filters multiply", anchor: "tr", dark: true });
          },
          readout: S => {
            const u = TIS.TOL.unchecked(S.central, S.treg);
            const base = TIS.TOL.unchecked(0.98, 0.9);
            return "Of every million self-reactive cells made, <b>" + Math.round(TIS.TOL.acting(1e6, S.central, S.treg)).toLocaleString("en") +
              "</b> reach a tissue unchecked — " + (u / base).toFixed(1) + "× the usual number. Because the filters multiply, a small change in the first one moves the answer as much as a large change in the second.";
          },
          note: "Two independent filters, so the fractions multiply. The numbers are illustrative; the structure — two filters in series, and what that does to the arithmetic — is the point." },
        quotes: [{ src: "openstax_microbiology.txt", text: "This final step is sometimes referred to as central tolerance because it prevents self-reacting T cells from reaching the bloodstream and potentially causing autoimmune disease, which occurs when the immune system attacks healthy “self” cells.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "Despite central tolerance, some self-reactive T cells generally escape the thymus and enter the peripheral bloodstream.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "Therefore, a second line of defense called peripheral tolerance is needed to protect against autoimmune disease.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "Peripheral tolerance involves mechanisms of anergy and inhibition of self-reactive T cells by regulatory T cells.", cite: "OpenStax Microbiology ch. 18" }] },

      { h: "Why the first filter matters more",
        p: ["Drop central tolerance from 98 % to 90 % and five times as many cells get through. Drop regulatory control from 90 % to 80 % and only twice as many do.",
          "The reason is arithmetic, not biology: what matters is the fraction that <i>gets through</i>, and halving 2 % to 1 % is a bigger relative change than halving 10 % to 5 %."],
        quotes: [{ src: "openstax_microbiology.txt", text: "Autoimmune diseases result from a breakdown in immunological tolerance.", cite: "OpenStax Microbiology ch. 19" }],
        box: { h: "The connection to I8", p: ["<b>I8</b> set the two affinity thresholds that define central tolerance and found about 2 % of thymocytes released. This page takes that 2 % and asks what happens to it next.",
          "The two pages are the same filter seen from either side: I8 from inside the thymus, I14 from the tissue."] } }
    ],
    numbers: [{ q: "98 % central tolerance and 90 % peripheral. What fraction of self-reactive cells ends up acting?", answer: 0.2, unit: "%", tol: 0.01, how: "0.02 × 0.10 = 0.002 = 0.2 %. Two in a thousand, from two filters that each look very good on their own." },
      { q: "Central tolerance falls from 98 % to 90 %. By what factor does the number acting rise?", answer: 5, unit: "×", tol: 0.1, how: "The escaping fraction goes from 2 % to 10 %, so fivefold. The filter's quality is measured by what it lets through, not by what it removes." }],
    cases: [{ title: "a knockout with no regulatory T cells", story: "A mouse line cannot make regulatory T cells. Self-reactive cells leave its thymus at the normal rate, and the animals develop widespread autoimmunity very early.",
      q: "Which filter is intact, which is gone, and what would you predict for a line with a leaky thymus but normal regulatory T cells?",
      a: "Central tolerance is intact — the escape rate from the thymus is normal — and peripheral tolerance is gone, so everything that escapes acts: fifty times the usual number in this model. For a leaky thymus with normal regulatory cells, the prediction is milder and later: more cells escape, but 90 % of them are still held, so the number acting rises in proportion to the leak rather than by the full factor. The difference in timing and severity between those two is a direct readout of where in the series the filter failed.", cite: "OpenStax Microbiology ch. 18 and 19; the arithmetic is tested in Builders/tests/test_tissue.js." }],
    words: [["Why do the two tolerance filters multiply rather than add?", "Because they act in series on the same cells: the second only ever sees what the first let through. So the fraction reaching the tissue is the product of the two escape fractions, which is why improving a good filter further has a larger effect than it looks."]],
    next: "Next: <b>I15</b>, the one situation where an enormous fraction of your T cells responds at once."
  });

  // ---------------------------------------------------------------- I15
  OL.theory({ id: "ti15", title: "I15 · Recognising non-self MHC",
    sub: "why a graft provokes a thousand times more T cells than any infection",
    blurb: "A single peptide engages about one T cell in a million. A foreign MHC molecule engages one in twenty. One figure explains the whole difference, and it is a counting argument.",
    refs: [OX],
    lead: ["<b>I6</b> and <b>I7</b> built the normal rule: a T cell reads a peptide sitting in a self MHC groove, and only a few of them recognise any given peptide.",
      "Foreign MHC breaks that rule, because the thing being recognised is now the groove itself — and every peptide it carries makes a different surface."],
    source: "Source: OpenStax Microbiology, quoted word for word; the precursor-frequency comparison is tested in Builders/tests/test_tissue.js.",
    sections: [
      { h: "Two ways of seeing the same foreign cell",
        walk: { title: "Direct and indirect recognition", w: 900, h: 310, auto: true,
          lead: "The same graft cell, two routes, two completely different numbers of responding T cells.",
          steps: [
            { t: "The normal case: your own antigen-presenting cell shows a foreign peptide in your own MHC. About one T cell in a million can read it.", dur: 3,
              draw: (c, W, H, u) => drawAllo(c, W, H, 0, u) },
            { t: "Direct recognition: the graft's own cell presents, and the MHC molecule itself is foreign. Many TCRs cross-react with that unfamiliar surface — roughly one in twenty.", dur: 3.4,
              draw: (c, W, H, u) => drawAllo(c, W, H, 1, u) },
            { t: "Indirect recognition: your cell takes up the foreign MHC, digests it, and shows pieces of it as ordinary peptide. That is back to one in a million.", dur: 3.4,
              draw: (c, W, H, u) => drawAllo(c, W, H, 2, u) }] } },

      { h: "The counting argument",
        p: ["Put the two numbers side by side and the whole phenomenon is visible at once."],
        demo: { title: "How many of your T cells respond?", lead: "A hundred million T cells. Switch between a normal antigen and an allogeneic MHC.",
          h: 330, w: 900,
          state: { allo: false, n: 1e8 },
          controls: (S, redraw) => {
            const b1 = OL.h("button", { class: "btn", onclick: () => { S.allo = false; redraw(); } }, "one foreign peptide on self MHC");
            b1.sync = X => { b1.style.background = X.allo ? "" : "#1d4ed8"; b1.style.color = X.allo ? "" : "#fff"; };
            const b2 = OL.h("button", { class: "btn", onclick: () => { S.allo = true; redraw(); } }, "an allogeneic MHC, seen directly");
            b2.sync = X => { b2.style.background = X.allo ? "#b91c1c" : ""; b2.style.color = X.allo ? "#fff" : ""; };
            return [b1, b2];
          },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const resp = TIS.ALLO.responders(S.n, S.allo), frac = resp / S.n;
            // a grid of 10000 dots, each one ten thousand T cells
            const cols = 100, rows = 100, x0 = 60, y0 = 40, sp = 2.2;
            const lit = Math.max(1, Math.round(frac * cols * rows));
            for (let i = 0; i < cols * rows; i++) {
              const x = x0 + (i % cols) * sp, y = y0 + Math.floor(i / cols) * sp;
              c.fillStyle = i < lit ? (S.allo ? "#b91c1c" : "#1d4ed8") : "#eef2f7";
              c.fillRect(x, y, 1.7, 1.7);
            }
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(x0 - 3, y0 - 3, cols * sp + 4, rows * sp + 4);
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("100 million T cells · each dot is 10,000 of them", x0 - 3, y0 + rows * sp + 20);
            const qx = x0 + cols * sp + 50;
            c.fillStyle = "#0f172a"; c.font = "bold 13px -apple-system, sans-serif"; c.fillText(S.allo ? "an allogeneic MHC" : "one foreign peptide", qx, y0 + 14);
            c.fillStyle = S.allo ? "#b91c1c" : "#1d4ed8"; c.font = "bold 26px -apple-system, sans-serif";
            c.fillText(resp >= 1e6 ? (resp / 1e6).toFixed(1) + " million" : Math.round(resp).toLocaleString("en"), qx, y0 + 50);
            c.fillStyle = "#334155"; c.font = "12px -apple-system, sans-serif";
            c.fillText("T cells respond", qx, y0 + 72);
            c.fillStyle = "#64748b"; c.font = "11.5px -apple-system, sans-serif";
            c.fillText("that is " + (frac * 100).toPrecision(2) + " % of the repertoire", qx, y0 + 96);
            c.fillText("or about 1 in " + Math.round(1 / frac).toLocaleString("en"), qx, y0 + 114);
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif";
            c.fillText("the ratio between the two", qx, y0 + 152);
            c.fillStyle = "#b91c1c"; c.font = "bold 20px -apple-system, sans-serif";
            c.fillText(TIS.ALLO.ratio().toExponential(1) + " ×", qx, y0 + 180);
            c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif";
            c.fillText("no infection engages", qx, y0 + 206);
            c.fillText("anything like this many", qx, y0 + 222);
            c.fillText("T cells at once", qx, y0 + 238);
            OL.ov.draw(c, x0 - 3, H - 6, [{ tpl: "responders = N × precursor frequency", syms: {} }],
              { size: 13, title: "a counting argument", anchor: "bl", dark: true });
          },
          readout: S => S.allo
            ? "About <b>5 %</b> of the whole T-cell repertoire responds directly to one allogeneic MHC — five million cells out of a hundred million. The reason is that the foreign groove is an unfamiliar surface that many different TCRs happen to fit, and it carries thousands of different peptides, each making a slightly different one."
            : "About <b>one in a million</b> T cells recognises any one peptide on self MHC — a hundred cells out of a hundred million. That is the normal scale, and it is why a primary response needs the ten days of I11 to expand.",
          note: "Round numbers from the standard range: 10⁻⁵ to 10⁻⁶ for a peptide, 1 to 10 % for direct allorecognition. The point is the ratio, not the third digit." } },

      { h: "What this is really about",
        p: ["Nothing about this is specific to transplantation. It is a statement about how the T-cell repertoire is built.",
          "Every T cell was selected in <b>I8</b> to bind <i>self</i> MHC weakly. A foreign MHC is a surface none of them was selected against, so cross-reaction is common rather than rare — and that is why alloreactivity is the strongest T-cell response there is."],
        box: { h: "Where the two routes lead", p: ["Direct recognition is huge and early, and it fades as the graft's own presenting cells are lost. Indirect recognition is at normal precursor frequency, and it persists as long as foreign material is being taken up and processed.",
          "So the shape of the response over time is a direct consequence of the two numbers on this page."] } }
    ],
    numbers: [{ q: "A hundred million T cells, precursor frequency 10⁻⁶. How many recognise one given peptide?", answer: 100, unit: "T cells", tol: 1, how: "10⁸ × 10⁻⁶ = 100. A hundred cells have to find the antigen, divide, and become an army — which is the ten-day lag of I11." },
      { q: "The same repertoire against an allogeneic MHC at 5 %. How many respond?", answer: 5000000, unit: "T cells", tol: 10000, how: "10⁸ × 0.05 = 5 million, fifty thousand times more. No infection engages anything like this fraction at once." }],
    cases: [{ title: "a response that fades and a response that does not", story: "In a graft experiment, the number of responding T cells is enormous in the first two weeks and then falls sharply, while a smaller response continues for months.",
      q: "Assign each phase to a route, and say what measurement would confirm it.",
      a: "The early, enormous phase is direct recognition: the graft arrived with its own antigen-presenting cells, and about 5 % of the repertoire can read their foreign MHC. It falls as those donor cells are lost, because nothing else presents foreign MHC directly. The smaller, persistent phase is indirect: host cells take up graft material, process it and present peptides of the foreign MHC on self MHC, at ordinary precursor frequency, and that continues as long as material is available. The measurement that separates them is which MHC the responding T cells are restricted to — donor or host — which you test by presenting the same antigen on each.", cite: "The two frequencies are tested in Builders/tests/test_tissue.js." }],
    words: [["Why does a foreign MHC engage so many more T cells than a foreign peptide?", "Because every T cell was positively selected to fit self MHC weakly, so none was ever tested against a different MHC. A foreign groove is an unfamiliar surface that many TCRs happen to fit well, and it presents thousands of different peptides, each making a slightly different composite — so cross-reaction is common instead of rare."]],
    next: "That completes the cell-biology part. The tissue settings follow in <b>I16</b> to <b>I20</b>."
  });

  function drawAllo(c, W, H, mode, u) {
    const y = 180;
    const cell = (x, lab, col, foreign) => {
      c.fillStyle = col; c.strokeStyle = "#64748b"; c.lineWidth = 1.5;
      c.beginPath(); c.ellipse(x, y, 60, 42, 0, 0, 2 * Math.PI); c.fill(); c.stroke();
      c.fillStyle = "#0f172a"; c.font = "bold 11px -apple-system, sans-serif"; c.textAlign = "center";
      c.fillText(lab, x, y + 4);
      // the MHC groove on top
      c.fillStyle = foreign ? "#b91c1c" : "#1d4ed8";
      c.fillRect(x - 16, y - 54, 32, 14);
      c.fillStyle = "#f59e0b"; c.fillRect(x - 11, y - 58, 22, 5);
      c.fillStyle = foreign ? "#b91c1c" : "#1d4ed8"; c.font = "10px -apple-system, sans-serif";
      c.fillText(foreign ? "foreign MHC" : "self MHC", x, y - 64);
    };
    const tcell = (x, n, col) => {
      c.fillStyle = "#e0e7ff"; c.strokeStyle = col; c.lineWidth = 2;
      c.beginPath(); c.arc(x, 70, 30, 0, 2 * Math.PI); c.fill(); c.stroke();
      c.fillStyle = col; c.font = "bold 11px -apple-system, sans-serif"; c.textAlign = "center";
      c.fillText("T cell", x, 74);
      c.fillStyle = "#334155"; c.font = "11px -apple-system, sans-serif";
      c.fillText(n, x, 28);
    };
    if (mode === 0) {
      cell(260, "your own presenting cell", "#dbeafe", false);
      tcell(260, "1 in 1,000,000 can read it", "#1d4ed8");
      c.strokeStyle = "#1d4ed8"; c.lineWidth = 2; c.setLineDash([4, 3]);
      c.beginPath(); c.moveTo(260, 100); c.lineTo(260, y - 60); c.stroke(); c.setLineDash([]);
      c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left";
      c.fillText("a foreign peptide (orange) in your own groove", 360, y - 20);
      c.fillText("the groove is familiar; only the peptide is new", 360, y);
    } else if (mode === 1) {
      cell(260, "the graft's own cell", "#fee2e2", true);
      tcell(260, "about 1 in 20 respond", "#b91c1c");
      c.strokeStyle = "#b91c1c"; c.lineWidth = 3; c.setLineDash([4, 3]);
      c.beginPath(); c.moveTo(260, 100); c.lineTo(260, y - 60); c.stroke(); c.setLineDash([]);
      for (let k = 0; k < Math.round(u * 6); k++) {
        c.fillStyle = "rgba(185,28,28,0.5)";
        c.beginPath(); c.arc(260 + (k - 2.5) * 46, 70, 22, 0, 2 * Math.PI); c.fill();
      }
      c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left";
      c.fillText("the groove itself is unfamiliar, and it carries", 380, y - 20);
      c.fillText("thousands of peptides — thousands of new surfaces", 380, y);
    } else {
      cell(200, "the graft cell", "#fee2e2", true);
      cell(520, "your own presenting cell", "#dbeafe", false);
      c.strokeStyle = "#94a3b8"; c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(265, y - 20); c.lineTo(455, y - 20); c.stroke();
      c.beginPath(); c.moveTo(455, y - 20); c.lineTo(445, y - 25); c.lineTo(445, y - 15); c.closePath(); c.fillStyle = "#94a3b8"; c.fill();
      c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center";
      c.fillText("taken up and digested", 360, y - 28);
      tcell(520, "1 in 1,000,000 again", "#1d4ed8");
      c.strokeStyle = "#1d4ed8"; c.lineWidth = 2; c.setLineDash([4, 3]);
      c.beginPath(); c.moveTo(520, 100); c.lineTo(520, y - 60); c.stroke(); c.setLineDash([]);
      c.fillStyle = "#64748b"; c.textAlign = "left"; c.font = "11px -apple-system, sans-serif";
      c.fillText("foreign MHC is now just another peptide", 610, y + 30);
    }
  }
})();
