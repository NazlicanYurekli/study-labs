// Immunology Lab, Theory I16 and I17: the wound, and the tumour microenvironment with its fibroblasts.
// Scope, as she set it: the cell biology of immune cells in a tissue setting, framed as cell experiments
// rather than as patients. Models are in js/tissue.js and tested in Builders/tests/test_tissue.js.
if (typeof OL !== "undefined") (() => {
  const SC = "tissue/macrophage_scar_2017.txt", PL = "tissue/macrophage_plasticity_2024.txt";
  const CC = "tissue/caf_crosstalk_2021.txt", CD = "tissue/caf_darkside_2019.txt";

  // ---------------------------------------------------------------- I16
  OL.theory({ id: "ti16", refs: ["tissue/macrophage_scar_2017.txt", "tissue/macrophage_plasticity_2024.txt"], title: "I16 · The wound",
    sub: "the same macrophage, two programs, and the switch that decides whether a wound closes",
    blurb: "A wound is a timed sequence of cell behaviours, and one step decides the outcome: whether the inflammatory macrophage switches to the repair program. Run the wound, slow the switch down, and watch a healing wound turn into a chronic one.",
    refs: [SC, PL],
    lead: ["A wound is the cleanest tissue setting in immunology, because the cells arrive in a fixed order and each one has a job.",
      "Neutrophils come first and are cleared; macrophages come next and do two different jobs in sequence; fibroblasts follow them and lay the matrix that closes the defect.",
      "The step this page is about is the one in the middle: the same macrophage population changes from an inflammatory program to a repair program, and if it does not, the wound does not close."],
    source: "Sources: Hesketh et al. 2017 and the 2024 macrophage plasticity review, quoted word for word; the model is tested in Builders/tests/test_tissue.js.",
    sections: [
      { h: "Two programs, one continuum",
        p: ["The labels M1 and M2 are useful and slightly misleading, and it is worth holding both facts at once.",
          "Useful: early wound macrophages are inflammatory — they clear debris and dead neutrophils and keep the alarm up — and later ones are pro-repair, driving angiogenesis and matrix deposition.",
          "Misleading: these are not two cell types but the ends of a continuum, and single cells can carry features of both. Hesketh and colleagues say exactly that, and the 2024 review by Yan and colleagues frames the whole thing as plasticity rather than identity."],
        list: [["the inflammatory program", "phagocytosis of debris and apoptotic neutrophils, reactive oxygen species, IL-1β and TNF. Necessary early, damaging if it persists."],
          ["the repair program", "TGF-β, VEGF and growth factors; recruits fibroblasts, drives angiogenesis, supports matrix deposition."],
          ["the switch", "driven by what the macrophage eats and what the local environment tells it — which is why the authors say the local environment or some function of the macrophage causes it."]],
        quotes: [{ src: "tissue/macrophage_scar_2017.txt", text: "They can present with a pro-inflammatory M1 phenotype, more often found in the early stages of repair, through to anti-inflammatory M2 phenotypes that are pro-repair in the latter stages of wound healing.", cite: "Hesketh et al. 2017" },
          { src: "tissue/macrophage_scar_2017.txt", text: "There is a continuum of phenotypes between these ranges with some cells sharing phenotypes of both M1 and M2 macrophages.", cite: "Hesketh et al. 2017" },
          { src: "tissue/macrophage_scar_2017.txt", text: "This suggests that the local environment or some function of the macrophage results in their switch in phenotype in wounds.", cite: "Hesketh et al. 2017" },
          { src: "tissue/macrophage_plasticity_2024.txt", text: "Macrophage plasticity plays a pivotal role in tissue repair and regeneration, with macrophages coordinating inflammation, angiogenesis, and matrix remodeling to restore tissue homeostasis.", cite: "Yan et al. 2024" }] },

      { h: "Run the wound, then break the switch",
        p: ["Press run and watch the order: neutrophils peak first, inflammatory macrophages next, repair macrophages after them, then fibroblasts, then the matrix that closes the gap.",
          "Then turn the switch rate down to zero. The inflammatory macrophages do not simply fade — they settle at a steady level, because an open wound keeps calling them in.",
          "That feedback is what makes a chronic wound self-sustaining rather than merely slow, and you can switch it off in the demo to see that it is the term doing the work."],
        demo: { title: "Run a wound over thirty days", lead: "Set how fast the macrophages switch program. Everything else is held fixed, so whatever you see is caused by that one number.",
          h: 390, w: 920,
          state: { sw: 0.8, fb: 0.5, t: 0, run: false, res: null },
          controls: (S, redraw) => {
            const go = () => { S.res = TIS.WOUND.run({ sw: S.sw, fb: S.fb, days: 30 }); S.t = 0; S.run = true; redraw(); };
            const sl = (lab, lo, hi, st, key) => { const e = OL.slider(lab, lo, hi, st, S[key], v => { S[key] = v; if (S.res) go(); else redraw(); }); e.sync = X => e.set(X[key]); return e; };
            if (!S.res) go();
            return [sl("M1 → M2 switch rate (per day)", 0, 2, 0.05, "sw"),
              sl("feedback: an open wound calls more M1", 0, 1, 0.05, "fb"),
              OL.h("button", { class: "btn", onclick: go }, "▶ run the wound"),
              OL.h("button", { class: "btn", onclick: () => { S.sw = 0.8; S.fb = 0.5; go(); } }, "↺ a normal wound"),
              OL.h("button", { class: "btn", onclick: () => { S.sw = 0; S.fb = 0.5; go(); } }, "↺ no switch: a chronic wound")];
          },
          tick: (S, dt) => { if (S.run) { S.t += dt * 7; if (S.t >= 30) { S.t = 30; S.run = false; } } },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            if (!S.res) return;
            const px = 56, pw = W - px - 250, py = 40, ph = 220;
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(px, py, pw, ph);
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "center";
            for (let d = 0; d <= 30; d += 5) { const x = px + d / 30 * pw; c.fillText(String(d), x, py + ph + 15);
              c.strokeStyle = "#f8fafc"; c.beginPath(); c.moveTo(x, py); c.lineTo(x, py + ph); c.stroke(); }
            c.fillText("days after the injury", px + pw / 2, py + ph + 31);
            c.save(); c.translate(20, py + ph / 2); c.rotate(-Math.PI / 2); c.fillText("cells present / wound closed", 0, 0); c.restore();
            const lines = [["neutrophils", 1, "#b45309", 1.6], ["M1 inflammatory", 2, "#b91c1c", 1.6],
              ["M2 repair", 3, "#15803d", 1.6], ["fibroblasts", 4, "#7c3aed", 1.2], ["wound closed", 5, "#1d4ed8", 1.0]];
            const mx = Math.max(1.0, ...S.res.trace.map(r => Math.max(r[1], r[2], r[3], r[4])));
            const X = t => px + t / 30 * pw, Y = (v, sc) => py + ph - (v / sc) * ph;
            lines.forEach(([lab, idx, col, scale]) => {
              const sc = idx === 5 ? 1 : mx / scale * 1.0;
              c.strokeStyle = col; c.lineWidth = idx === 5 ? 3 : 2; c.beginPath();
              let first = true;
              for (const r of S.res.trace) { if (r[0] > S.t) break; const x = X(r[0]), y = Y(r[idx], idx === 5 ? 1 : mx); first ? c.moveTo(x, y) : c.lineTo(x, y); first = false; }
              c.stroke();
            });
            const lx = px + pw + 16; c.textAlign = "left"; c.font = "11.5px -apple-system, sans-serif";
            lines.forEach(([lab, idx, col], i) => { c.fillStyle = col; c.fillRect(lx, py + 6 + i * 20, 14, 3);
              c.fillStyle = "#334155"; c.fillText(lab, lx + 20, py + 11 + i * 20); });
            const now = S.res.trace[Math.min(S.res.trace.length - 1, Math.round(S.t / 0.002))];
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText("day " + S.t.toFixed(1), lx, py + 134);
            c.font = "11.5px -apple-system, sans-serif"; c.fillStyle = "#334155";
            c.fillText("wound closed: " + (now[5] * 100).toFixed(0) + " %", lx, py + 156);
            c.fillText("M1 still present: " + now[2].toFixed(2), lx, py + 174);
            c.fillStyle = S.res.chronic ? "#b91c1c" : "#15803d"; c.font = "bold 12px -apple-system, sans-serif";
            c.fillText(S.res.chronic ? "this wound does not close" : "closes on day " + S.res.closureDay.toFixed(1), lx, py + 202, 230);
            // the order of arrival
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif";
            c.fillText("peaks: neutrophils day " + S.res.peakN[0].toFixed(1), lx, py + 228);
            c.fillText("M1 day " + S.res.peakM1[0].toFixed(1) + ", M2 day " + S.res.peakM2[0].toFixed(1), lx, py + 244);
            OL.ov.draw(c, px, H - 6, [{ tpl: "dM1/dt = recruit + fb·(open) − switch·M1 − loss", syms: {} },
              { tpl: "dmatrix/dt = k·F·(open) − damage·M1·matrix", syms: {} }], { size: 12.5, title: "the two lines that matter", anchor: "bl", dark: true });
          },
          readout: S => {
            if (!S.res) return "";
            return S.res.chronic
              ? "With a switch rate of " + S.sw.toFixed(2) + " the repair macrophages never appear, so no fibroblasts are called and no matrix is laid. The inflammatory macrophages settle at <b>" +
                S.res.M1.toFixed(2) + "</b> instead of decaying, because the open wound keeps recruiting them. That loop is a chronic wound."
              : "The wound reaches <b>" + (S.res.matrix * 100).toFixed(0) + " %</b> closure and crosses 80 % on <b>day " + S.res.closureDay.toFixed(1) +
                "</b>. Note the order the model produces rather than assumes: neutrophils peak on day " + S.res.peakN[0].toFixed(1) +
                ", inflammatory macrophages on day " + S.res.peakM1[0].toFixed(1) + ", repair macrophages on day " + S.res.peakM2[0].toFixed(1) + ".";
          },
          note: "A teaching model with named rates, not a fitted one. What comes from the sources is the order of the cells, the existence of the two programs and the continuum between them, and that failure of the switch is associated with wounds that do not close." },
        deriv: { title: "Why a chronic wound is a loop, not a delay",
          formula: "M1* = a<sub>M</sub> · fb · (1 − matrix) / (switch + loss)",
          where: [["fb", "how strongly an open wound recruits inflammatory macrophages"],
            ["switch", "the M1 → M2 rate, the knob on this page"], ["1 − matrix", "how much of the defect is still open"]],
          steps: ["Set the injury signal to zero — the original wound is days old and that term has decayed away.",
            "What is left recruiting inflammatory macrophages is the open wound itself, at a rate proportional to (1 − matrix).",
            "At steady state, recruitment balances removal: a<sub>M</sub>·fb·(1−matrix) = (switch + loss)·M1, which gives the expression above.",
            "Now notice the circularity. Matrix is laid by fibroblasts, which are called by repair macrophages, which come only from the switch. If the switch is slow, M2 is small, matrix stays low, (1−matrix) stays near 1 — and M1 stays high, which damages the little matrix there is.",
            "So the wound has two outcomes rather than a slow and a fast version of one: either repair gets ahead and the loop shuts itself off, or it does not and the loop sustains itself indefinitely."],
          sim: { what: "set the switch rate to zero and run for sixty days, then do it again with the feedback removed", predicted: "M1 holds at a steady level in the first case and decays to nothing in the second", measured: "1.60 against under 0.01", agree: true,
            why: "Checked in Builders/tests/test_tissue.js. It is the term, not the slow switch alone, that makes the wound chronic." } },
        quotes: [{ src: "tissue/macrophage_scar_2017.txt", text: "It is also clear that dysregulated inflammation and altered macrophage phenotypes are responsible for hindering closure of chronic wounds.", cite: "Hesketh et al. 2017" }] },

      { h: "What this page is and is not",
        p: ["This is tissue immunology as cell biology: an order of arrival, a program switch, and a feedback loop.",
          "It deliberately says nothing about how to treat a wound, because that is not what the lab is for and not what you need worth remembering.",
          "What it does give you is a template that the next four pages reuse: a tissue setting, the immune cells in it, and one controlling step you can break on purpose."],
        box: { h: "The experiment to think in", p: ["If you wanted to test the switch's importance in the laboratory, you would not treat a patient — you would make a macrophage-specific knockout of a transcription factor required for the repair program, or transfer repair-programmed macrophages into a wound that is failing to close, and measure closure.",
          "That is how every case on these pages is framed: knockouts, blocking antibodies, engineered cells."] } }
    ],
    numbers: [{ q: "In the model a normal wound closes around day 4.5 and a slow-switch wound (rate 0.2) around day 7.9. By what factor is closure slower?", answer: 1.75, unit: "×", tol: 0.1, how: "7.9/4.5 = 1.76. A fourfold slower switch costs less than a twofold delay — until the switch reaches zero, where closure never happens at all. The behaviour is not a smooth scaling." },
      { q: "With no switch, the model's inflammatory macrophages settle at a<sub>M</sub>·fb/(loss) with a<sub>M</sub> = 0.8, fb = 0.5 and loss = 0.25. What value is that?", answer: 1.6, unit: "", tol: 0.05, how: "0.8 × 0.5 / 0.25 = 1.6, which is exactly what the simulation settles at. A steady level rather than a decay is the signature of a self-sustaining loop." }],
    cases: [{ title: "a wound that will not close", story: "In a mouse model, wounds in one genotype close in five days and in another they are still open at three weeks. In the open wounds, macrophage numbers are normal but almost all of them carry inflammatory markers, and fibroblast numbers are low.",
      q: "Which step is broken, and design a cell experiment that would test your answer directly.",
      a: "The program switch. Macrophages are being recruited normally — the numbers are normal — but they are not converting to the repair program, so no signal reaches the fibroblasts and no matrix is laid. The direct test is a transfer experiment: take macrophages already carrying the repair program from a normally healing wound and put them into the failing one, and ask whether fibroblast numbers and closure recover. The control that makes it interpretable is transferring inflammatory-program macrophages instead, which should do nothing. A knockout of a transcription factor required for the repair program, restricted to the macrophage lineage, would test the same step from the other direction.", cite: "Hesketh et al. 2017; the loop is derived and tested on this page." }],
    words: [["Why are M1 and M2 described as a continuum rather than two cell types?", "Because single wound macrophages can carry features of both at once, and individual cells change their program as the wound matures rather than being replaced by a different population. The labels name the two ends of a range of states, which is why the current literature talks about plasticity instead of identity."],
      ["Explain why a chronic wound is self-sustaining.", "An open wound recruits inflammatory macrophages, and inflammatory macrophages damage the matrix that would close it. If the switch to the repair program is too slow, repair never gets ahead of that damage, the wound stays open, it keeps recruiting, and the loop closes on itself. It is a stable state, not a slow approach to healing."]],
    next: "Next: <b>I17</b>, a tissue where that same repair program has been captured and turned against you."
  });

  // ---------------------------------------------------------------- I17
  OL.theory({ id: "ti17", refs: ["tissue/caf_crosstalk_2021.txt", "tissue/caf_darkside_2019.txt"], title: "I17 · The tumour microenvironment",
    sub: "a wound that never heals: fibroblasts, a matrix barrier, and a hypoxic core",
    blurb: "A tumour reuses the wound programme and never switches it off. Build an islet, set the fibroblast density, and watch how far a T cell can get - and where the oxygen runs out.",
    refs: [CC, CD],
    lead: ["A tumour is often described as a wound that does not heal, and after <b>I16</b> that phrase means something specific.",
      "The repair program that should have been temporary is running permanently: activated fibroblasts lay matrix, myeloid cells are recruited and re-educated, and the result is a tissue that suppresses the immune cells inside it.",
      "This page builds that tissue as two physical problems you can compute: how deep a T cell can get through the matrix, and how deep the oxygen goes."],
    source: "Sources: Mao et al. 2021 and Monteran and Erez 2019, quoted word for word; the oxygen profile is the same exact solution the Glycobiology module G9 uses.",
    sections: [
      { h: "Cancer-associated fibroblasts: what they are and what they do",
        p: ["CAFs come from several origins and are recognised by markers rather than by lineage — α-SMA, FAP, FSP1, PDGFR and vimentin.",
          "What they do falls into two groups, and both matter for immunology: they build and remodel matrix, and they secrete factors that change which immune cells arrive and what those cells do when they get there.",
          "Monteran and Erez put the immunological half plainly: CAFs contribute to immune escape through immunosuppressive cytokines, checkpoint ligands and the physical exclusion of CD8 T cells from the cancer cells."],
        quotes: [{ src: "tissue/caf_crosstalk_2021.txt", text: "Originating from a variety of cell types, CAFs are characterized by increased expression of markers such as alpha smooth muscle actin", cite: "Mao et al. 2021" },
          { src: "tissue/caf_crosstalk_2021.txt", text: "Through multiple pathways, activated CAFs can promote tumor growth, angiogenesis, invasion and metastasis, along with extracellular matrix (ECM) remodeling and even chemoresistance.", cite: "Mao et al. 2021" },
          { src: "tissue/caf_crosstalk_2021.txt", text: "Moreover, CAFs are also able to degrade stromal ECM by releasing matrix metalloproteinases (MMPs) while synthesizing new matrix proteins to provide structural support for tumor invasion and angiogenesis", cite: "Mao et al. 2021" },
          { src: "tissue/caf_darkside_2019.txt", text: "CAFs contribute to immune escape via upregulation of immunosuppressive cytokine production and immune checkpoint ligands, exclusion of anti-tumor CD8+ T cells from cancer cells, and by affecting the functional differentiation of tumor infiltrating inflammatory cells.", cite: "Monteran and Erez 2019" }] },

      { h: "Build an islet: how far in can a T cell get, and where does the oxygen stop?",
        p: ["Two gradients run from the vessel into the tumour and they are worth computing rather than describing.",
          "Oxygen obeys D·C″ = Q with no flux at the far wall, which gives the exact profile C(x) = C₀ − (Q/D)(Lx − x²/2) — the same expression the glycobiology module G9 uses, so the two labs agree by construction.",
          "T-cell reach is simpler and just as consequential: a cell that crawls at v₀ and survives for a time τ covers v₀τ in free tissue, and the matrix divides that by (1 + CAF/CAF₅₀)."],
        demo: { title: "Set the fibroblasts and the islet size", lead: "The strip is a cross-section from the vessel on the left into the tumour. Blue is how deep T cells get; the shading is oxygen.",
          h: 455, w: 920,
          state: { caf: 0.35, L: 300 },
          controls: (S, redraw) => {
            const sl = (lab, lo, hi, st, key) => { const e = OL.slider(lab, lo, hi, st, S[key], v => { S[key] = v; redraw(); }); e.sync = X => e.set(X[key]); return e; };
            return [sl("CAF density (arbitrary)", 0, 2, 0.05, "caf"), sl("islet thickness (µm)", 80, 500, 10, "L"),
              OL.h("button", { class: "btn", onclick: () => { S.caf = 0; redraw(); } }, "↺ no fibroblasts"),
              OL.h("button", { class: "btn", onclick: () => { S.caf = 1.2; S.L = 350; redraw(); } }, "↺ a desmoplastic tumour")];
          },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const bx = 50, by = 60, bw = W - bx - 250, bh = 150;
            // oxygen shading
            for (let i = 0; i < bw; i++) {
              const x = i / bw * S.L, o = TIS.TME.oxygen(x, S.L) / TIS.TME.C0;
              c.fillStyle = `rgb(${255 - 60 * (1 - o)},${245 - 90 * (1 - o)},${245 - 40 * (1 - o)})`;
              c.fillRect(bx + i, by, 1, bh);
            }
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(bx, by, bw, bh);
            // the vessel
            c.fillStyle = "#b91c1c"; c.fillRect(bx - 12, by, 10, bh);
            c.fillStyle = "#991b1b"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center";
            c.save(); c.translate(bx - 26, by + bh / 2); c.rotate(-Math.PI / 2); c.fillText("blood vessel", 0, 0); c.restore();
            // CAF matrix as fibres
            const nF = Math.round(S.caf * 90);
            for (let k = 0; k < nF; k++) {
              const x = bx + ((k * 97) % bw), y = by + ((k * 53) % bh);
              c.strokeStyle = "rgba(124,58,237,0.33)"; c.lineWidth = 1.4;
              c.beginPath(); c.moveTo(x, y); c.lineTo(x + 16, y + ((k % 3) - 1) * 9); c.stroke();
            }
            // T cell reach
            const reach = TIS.TME.reach(S.caf), rpx = Math.min(bw, reach / S.L * bw);
            c.fillStyle = "rgba(29,78,216,0.16)"; c.fillRect(bx, by, rpx, bh);
            c.strokeStyle = "#1d4ed8"; c.lineWidth = 2.5; c.setLineDash([5, 4]);
            c.beginPath(); c.moveTo(bx + rpx, by); c.lineTo(bx + rpx, by + bh); c.stroke(); c.setLineDash([]);
            for (let k = 0; k < 9; k++) { const x = bx + 10 + (k / 9) * Math.max(10, rpx - 20);
              c.fillStyle = "#1d4ed8"; c.beginPath(); c.arc(x, by + 20 + ((k * 37) % (bh - 40)), 5, 0, 2 * Math.PI); c.fill(); }
            c.fillStyle = "#1d4ed8"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("as far as T cells get: " + reach.toFixed(0) + " µm", bx + Math.min(rpx + 6, bw - 150), by - 8);
            // the hypoxic boundary
            const hx = TIS.TME.hypoxicAt(S.L);
            if (isFinite(hx)) { const hpx = hx / S.L * bw;
              c.strokeStyle = "#0f766e"; c.lineWidth = 2; c.setLineDash([3, 3]);
              c.beginPath(); c.moveTo(bx + hpx, by); c.lineTo(bx + hpx, by + bh); c.stroke(); c.setLineDash([]);
              c.fillStyle = "#0f766e"; c.textAlign = "left"; c.fillText("hypoxic beyond here", bx + hpx + 5, by + bh - 8); }
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "center";
            c.fillText("distance from the vessel (µm) — islet is " + S.L + " µm thick", bx + bw / 2, by + bh + 20);
            // the oxygen profile below
            const py = by + bh + 44, ph = 100;
            c.strokeStyle = "#cbd5e1"; c.strokeRect(bx, py, bw, ph);
            c.strokeStyle = "#0f766e"; c.lineWidth = 2.2; c.beginPath();
            for (let i = 0; i <= bw; i++) { const x = i / bw * S.L, o = TIS.TME.oxygen(x, S.L);
              const y = py + ph - o / TIS.TME.C0 * ph; i ? c.lineTo(bx + i, y) : c.moveTo(bx + i, y); }
            c.stroke();
            c.setLineDash([3, 3]); c.strokeStyle = "#94a3b8";
            c.beginPath(); c.moveTo(bx, py + ph - 10 / TIS.TME.C0 * ph); c.lineTo(bx + bw, py + ph - 10 / TIS.TME.C0 * ph); c.stroke(); c.setLineDash([]);
            c.fillStyle = "#64748b"; c.font = "10px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("10 µM, the hypoxia threshold", bx + 4, py + ph - 10 / TIS.TME.C0 * ph - 4);
            c.fillStyle = "#0f766e"; c.fillText("oxygen (µM)", bx + 4, py + 14);
            // readouts
            const qx = bx + bw + 20; c.textAlign = "left";
            c.fillStyle = "#0f172a"; c.font = "bold 12.5px -apple-system, sans-serif"; c.fillText("what the islet does", qx, by + 6);
            c.font = "11.5px -apple-system, sans-serif"; c.fillStyle = "#334155";
            c.fillText("T-cell reach " + reach.toFixed(0) + " µm", qx, by + 30);
            c.fillText("of a " + S.L + " µm islet", qx, by + 48);
            const pat = TIS.TME.patrolled(S.caf, S.L);
            c.fillStyle = pat > 0.9 ? "#15803d" : pat > 0.5 ? "#b45309" : "#b91c1c"; c.font = "bold 18px -apple-system, sans-serif";
            c.fillText((pat * 100).toFixed(0) + " % patrolled", qx, by + 76);
            c.fillStyle = "#334155"; c.font = "11.5px -apple-system, sans-serif";
            c.fillText("oxygen at the core: " + TIS.TME.oxygen(S.L, S.L).toFixed(1) + " µM", qx, by + 106);
            c.fillStyle = isFinite(hx) ? "#0f766e" : "#15803d";
            c.fillText(isFinite(hx) ? "hypoxic from " + hx.toFixed(0) + " µm in" : "no hypoxic region", qx, by + 126);
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif";
            c.fillText("the overlap is the problem:", qx, by + 158);
            c.fillText("the part a T cell cannot", qx, by + 174);
            c.fillText("reach is also the part with", qx, by + 190);
            c.fillText("no oxygen, and I18 shows", qx, by + 206);
            c.fillText("what hypoxia does to the", qx, by + 222);
            c.fillText("few that get there", qx, by + 238);
            OL.ov.draw(c, bx, H - 6, [{ tpl: "C(x) = C₀ − (Q/D)(Lx − x²/2)", syms: {} },
              { tpl: "reach = v₀τ / (1 + CAF/CAF₅₀)", syms: {} }], { size: 12.5, title: "the two gradients", anchor: "bl", dark: true });
          },
          readout: S => {
            const reach = TIS.TME.reach(S.caf), pat = TIS.TME.patrolled(S.caf, S.L), hx = TIS.TME.hypoxicAt(S.L);
            return "T cells reach <b>" + reach.toFixed(0) + " µm</b> into a " + S.L + " µm islet, so they patrol <b>" + (pat * 100).toFixed(0) +
              " %</b> of it. " + (isFinite(hx) ? "Oxygen falls below 10 µM from " + hx.toFixed(0) + " µm in" : "The islet is thin enough to stay oxygenated throughout") +
              ". With no fibroblasts at all the reach would be " + TIS.TME.reach(0).toFixed(0) + " µm — the matrix is doing all of the excluding.";
          },
          note: "The oxygen profile is exact for uniform consumption with no flux at the far wall. The T-cell reach is a teaching model: speed times lifetime, divided by a matrix impedance. What comes from the sources is that CAFs build matrix and exclude CD8 T cells from the cancer cells." },
        deriv: { title: "Why the oxygen profile is a parabola, and where it ends",
          formula: "C(x) = C₀ − (Q/D)(Lx − x²/2)",
          where: [["Q", "oxygen consumed per unit volume per second, taken as uniform"], ["D", "the diffusion coefficient in tissue"],
            ["L", "the thickness from vessel to the far wall"], ["C₀", "the concentration at the vessel"]],
          steps: ["In steady state, diffusion must supply exactly what the cells consume: D·d²C/dx² = Q.",
            "Integrating once: D·dC/dx = Qx + A. The far wall has nothing beyond it, so no oxygen flows across it: dC/dx = 0 at x = L, which fixes A = −QL.",
            "Integrating again: D·C = Qx²/2 − QLx + B, and C(0) = C₀ fixes B.",
            "Rearranging gives C(x) = C₀ − (Q/D)(Lx − x²/2): a downward parabola whose slope flattens to zero at the far wall.",
            "Setting C(L) = 0 gives the largest islet that stays oxygenated, Lₘₐₓ = √(2DC₀/Q) — which is why tumour cords have a characteristic size of a hundred or so micrometres around each vessel."],
          sim: { what: "compare the simulated profile with the closed form at every micrometre of a 180 µm islet", predicted: "identical", measured: "worst difference below 10⁻⁹ µM, and the gradient at the far wall is zero", agree: true,
            why: "Checked in Builders/tests/test_tissue.js. The same expression is checked independently in the Glycobiology module G9 against a direct numerical solution of the differential equation." } } },

      { h: "Exclusion is physical as well as chemical",
        p: ["It is tempting to think of immune suppression entirely as signalling — checkpoint ligands, suppressive cytokines, metabolic competition — and all of that is real and is in the next page.",
          "But the demo makes a different point: a T cell that cannot physically reach a cancer cell cannot kill it whatever its receptors say, and the matrix a fibroblast lays down is enough to produce that on its own.",
          "This is the same argument as Glycobiology <b>B9</b> and <b>D3</b> at a different scale: there, a glycocalyx of tens of nanometres decides what can touch a membrane; here, a matrix of hundreds of micrometres decides what can reach a cell at all."],
        box: { h: "Where this sits in this course", p: ["Two threads meet here. The physical-exclusion thread runs from the glycocalyx of <b>B9</b> and <b>D3</b> up to the matrix of this page, and the sialoglycan thread runs from <b>D5</b> and <b>D7</b> into <b>I20</b>.",
          "The oxygen profile is literally the same calculation as in Glycobiology <b>G9</b>, where hypoxia drives ST6Gal-I and the sialylation that feeds the Siglec brake — so the hypoxic core of this page is also the most heavily sialylated part of the tumour."] } }
    ],
    numbers: [{ q: "With D = 2000 µm²/s, Q = 2.4 µM/s and C₀ = 60 µM, how thick can an islet be before its far wall reaches zero oxygen? (√(2DC₀/Q), in µm)", answer: 316, unit: "µm", tol: 6, how: "√(2 × 2000 × 60 / 2.4) = √100000 = 316 µm. Real tumour cords are thinner than this because consumption is not uniform, but the scale — a few hundred micrometres per vessel — is right and is why tumours must induce angiogenesis to grow." },
      { q: "A T cell crawls at 110 µm/h and survives 6 h in the tissue. How far does it get with no matrix, in µm?", answer: 660, unit: "µm", tol: 10, how: "110 × 6 = 660 µm, more than twice a 300 µm islet. The reach is not the limiting factor in free tissue — it only becomes limiting once the matrix divides it down." },
      { q: "At the half-impeding CAF density the reach halves. What CAF density reduces it to a quarter?", answer: 1.05, unit: "", tol: 0.05, how: "reach = v₀τ/(1 + CAF/0.35), so a quarter needs 1 + CAF/0.35 = 4, that is CAF = 3 × 0.35 = 1.05. Three times the half-impeding density, not four, because of the 1 in the denominator." }],
    cases: [{ title: "T cells at the edge and nowhere else", story: "In a tumour section, CD8 T cells are abundant but almost all of them sit in the stroma at the rim, with very few among the cancer cells. The T cells are not exhausted by marker staining, and the tumour expresses the antigen they recognise.",
      q: "Give the explanation this page supports, and two cell experiments that would separate it from a signalling explanation.",
      a: "Physical exclusion by the fibroblast-laid matrix: the T cells are competent and the target is there, but they cannot cross the stroma to reach it. Two experiments separate this from suppression by signalling. First, degrade the barrier — treat the tissue with a collagenase or deplete the FAP-positive fibroblasts — and ask whether the same T cells now reach the cancer cells; if the answer is yes, the block was mechanical. Second, take the cancer cells out of the tissue and put them in culture with the same T cells; if killing is normal there, nothing is wrong with the recognition or the effector function, which rules out the signalling explanation on its own.", cite: "Monteran and Erez 2019; the reach calculation is on this page and tested in Builders/tests/test_tissue.js." }],
    words: [["In what sense is a tumour a wound that does not heal?", "It runs the repair program of I16 permanently. Fibroblasts are activated and keep laying matrix, myeloid cells are continually recruited and pushed towards the repair rather than the inflammatory program, and angiogenesis is sustained — all of which are appropriate for a few days after an injury and pathological when they never stop."],
      ["Why do the hypoxic region and the T-cell-free region tend to be the same region?", "Both are measured from the vessel. Oxygen falls with distance from it because the cells in between consume it, and T-cell reach is measured from it because that is where the cells enter. So the deep core is simultaneously the part the T cells cannot reach and the part with no oxygen — and, as G9 shows, the part where hypoxia drives sialylation up."]],
    next: "Next: <b>I18</b>, what happens to the T cells that do get in."
  });
})();
