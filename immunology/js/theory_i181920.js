// Immunology Lab, Theory I18-I20: exhaustion inside a tumour, the CAR as a built object, and the rest of
// the immunotherapy toolbox. Models in js/tissue.js, tested in Builders/tests/test_tissue.js.
if (typeof OL !== "undefined") (() => {
  const EX = "tissue/exhaustion_tme_2015.txt", HY = "tissue/hypoxia_exhaustion_2021.txt", TOX = "tissue/tox_exhaustion_2019.txt";
  const CDS = "tissue/car_design_2020.txt", CTO = "tissue/car_tonic_4_1bb_2015.txt", CRB = "tissue/car_roadblocks_2020.txt";
  const CKR = "tissue/checkpoint_resistance_2018.txt";

  // ---------------------------------------------------------------- I18
  OL.theory({ id: "ti18", refs: ["tissue/exhaustion_tme_2015.txt", "tissue/hypoxia_exhaustion_2021.txt", "tissue/tox_exhaustion_2019.txt"], title: "I18 · T cells inside tumours",
    sub: "exhaustion is a differentiation state, not a death - and that is why timing decides everything",
    blurb: "A T cell under chronic antigen does not simply stop working; it walks down a one-way path. Run that path, see where the killing actually comes from, and find out why checkpoint blockade works early and not late.",
    refs: [EX, HY, TOX],
    lead: ["Exhaustion was first described in chronic viral infection and then found in tumours, and the word is a little misleading: nothing is tired.",
      "What happens is a differentiation programme. Under persistent antigen a CD8 T cell moves through defined states, gaining inhibitory receptors and losing cytokine production and killing, and the last state is stable and self-maintaining.",
      "That it is a <i>path</i> rather than a level is the single most important thing on this page, because it means the question is not how exhausted a cell is but how far along it has gone — and whether anything is left behind it."],
    source: "Sources: Jiang et al. 2015 and Bannoud et al. 2021, quoted word for word; the chain is solved exactly and the solution is checked in Builders/tests/test_tissue.js.",
    sections: [
      { h: "What exhaustion actually is",
        p: ["The definition is operational and worth memorising: a hyporesponsive state under chronic antigen, with raised inhibitory receptors, reduced effector cytokines and impaired cytotoxicity.",
          "PD-1 is the best known of those receptors and the one blockade targets, and a cell with high PD-1 has lost the ability to kill.",
          "The history matters too, because it is where the model organisms come from: exhausted T cells were first identified in chronic LCMV infection, and the tumour version was recognised afterwards as the same programme."],
        quotes: [{ src: "tissue/exhaustion_tme_2015.txt", text: "Facts T-cell exhaustion is a hyporesponsive state of T cells in chronic environment, with increased inhibitory receptors, decreased effector cytokines and impaired cytotoxicity.", cite: "Jiang et al. 2015" },
          { src: "tissue/exhaustion_tme_2015.txt", text: "The exhausted T cells in the tumor microenvironment show overexpressed inhibitory receptors, decreased effector cytokine production and cytolytic activity, leading to the failure of cancer elimination.", cite: "Jiang et al. 2015" },
          { src: "tissue/exhaustion_tme_2015.txt", text: "PD-1 is the major inhibitory receptor regulating T-cell exhaustion, T cells with high PD-1 expression lose the ability to eliminate cancer.", cite: "Jiang et al. 2015" },
          { src: "tissue/exhaustion_tme_2015.txt", text: "Exhausted T cells were primarily identified in a chronic lymphocytic choriomeningitis virus (LCMV) infection model.", cite: "Jiang et al. 2015" }] },

      { h: "Walk the path, and see where the killing is",
        p: ["Model it as three states along one direction: a progenitor pool that can still renew itself and respond to blockade, an intermediate state that does most of the actual killing, and a terminal state that is stable and does very little.",
          "Run it and watch the killing curve: it rises and then falls, and its peak is partway along. That is not an assumption of the model — it falls out of the intermediate state being both transient and the most cytotoxic.",
          "Then add hypoxia, which from <b>I17</b> is exactly what a T cell meets in the deep part of a tumour, and watch the terminal fraction rise."],
        demo: { title: "Chronic antigen, three states, and one intervention", lead: "Press run. Then give blockade on different days and see how much is left to rescue.",
          h: 390, w: 920,
          state: { antigen: 1, hypoxia: 0, t: 0, run: false, res: null, blockDay: null },
          controls: (S, redraw) => {
            const go = () => { S.res = TIS.EXH.run({ antigen: S.antigen, hypoxia: S.hypoxia, days: 30 }); S.t = 0; S.run = true; redraw(); };
            const sl = (lab, lo, hi, st, key) => { const e = OL.slider(lab, lo, hi, st, S[key], v => { S[key] = v; if (S.res) go(); else redraw(); }); e.sync = X => e.set(X[key]); return e; };
            if (!S.res) go();
            const hy = OL.h("button", { class: "btn", onclick: () => { S.hypoxia = S.hypoxia ? 0 : 1; go(); } }, "hypoxic core");
            hy.sync = X => { hy.style.background = X.hypoxia ? "#0f766e" : ""; hy.style.color = X.hypoxia ? "#fff" : ""; };
            return [sl("how much antigen (chronic)", 0.2, 2, 0.05, "antigen"), hy,
              OL.h("button", { class: "btn", onclick: go }, "▶ run 30 days"),
              OL.h("button", { class: "btn", onclick: () => { S.blockDay = 3; redraw(); } }, "blockade on day 3"),
              OL.h("button", { class: "btn", onclick: () => { S.blockDay = 10; redraw(); } }, "blockade on day 10"),
              OL.h("button", { class: "btn", onclick: () => { S.blockDay = 25; redraw(); } }, "blockade on day 25"),
              OL.h("button", { class: "btn", onclick: () => { S.blockDay = null; redraw(); } }, "↺ no blockade")];
          },
          tick: (S, dt) => { if (S.run) { S.t += dt * 7; if (S.t >= 30) { S.t = 30; S.run = false; } } },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            if (!S.res) return;
            const px = 56, pw = W - px - 250, py = 40, ph = 200;
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(px, py, pw, ph);
            const X = t => px + t / 30 * pw, Y = v => py + ph - v * ph;
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "center";
            for (let d = 0; d <= 30; d += 5) c.fillText(String(d), X(d), py + ph + 15);
            c.fillText("days of chronic antigen", px + pw / 2, py + ph + 31);
            c.textAlign = "right"; for (const f of [0, 0.5, 1]) c.fillText(f.toFixed(1), px - 6, Y(f) + 4);
            const lines = [["progenitor (TCF1+)", 1, "#1d4ed8"], ["intermediate", 2, "#15803d"], ["terminal (TOX-high)", 3, "#b91c1c"]];
            lines.forEach(([lab, idx, col]) => {
              c.strokeStyle = col; c.lineWidth = 2.4; c.beginPath();
              let first = true;
              for (const r of S.res.trace) { if (r[0] > S.t) break; const x = X(r[0]), y = Y(r[idx]); first ? c.moveTo(x, y) : c.lineTo(x, y); first = false; }
              c.stroke();
            });
            // the killing curve, on its own scale
            const kmax = Math.max(...S.res.trace.map(r => r[4]));
            c.strokeStyle = "#b45309"; c.lineWidth = 2.6; c.setLineDash([5, 3]); c.beginPath();
            let first = true;
            for (const r of S.res.trace) { if (r[0] > S.t) break; const x = X(r[0]), y = Y(r[4] / kmax); first ? c.moveTo(x, y) : c.lineTo(x, y); first = false; }
            c.stroke(); c.setLineDash([]);
            if (S.blockDay !== null) {
              c.strokeStyle = "#7c3aed"; c.lineWidth = 1.8; c.setLineDash([3, 3]);
              c.beginPath(); c.moveTo(X(S.blockDay), py); c.lineTo(X(S.blockDay), py + ph); c.stroke(); c.setLineDash([]);
              c.fillStyle = "#7c3aed"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "left";
              c.fillText("blockade", X(S.blockDay) + 4, py + 13);
            }
            const lx = px + pw + 16; c.textAlign = "left"; c.font = "11.5px -apple-system, sans-serif";
            lines.concat([["killing (own scale)", 4, "#b45309"]]).forEach(([lab, idx, col], i) => {
              c.fillStyle = col; c.fillRect(lx, py + 6 + i * 20, 14, 3);
              c.fillStyle = "#334155"; c.fillText(lab, lx + 20, py + 11 + i * 20); });
            const now = S.res.trace[Math.min(S.res.trace.length - 1, Math.round(S.t / 0.002))];
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText("day " + S.t.toFixed(1), lx, py + 110);
            c.font = "11.5px -apple-system, sans-serif"; c.fillStyle = "#1d4ed8";
            c.fillText("progenitor " + (now[1] * 100).toFixed(1) + " %", lx, py + 132);
            c.fillStyle = "#15803d"; c.fillText("intermediate " + (now[2] * 100).toFixed(1) + " %", lx, py + 150);
            c.fillStyle = "#b91c1c"; c.fillText("terminal " + (now[3] * 100).toFixed(1) + " %", lx, py + 168);
            if (S.blockDay !== null) {
              const st = TIS.EXH.exact(S.blockDay, { antigen: S.antigen, hypoxia: S.hypoxia });
              const b = TIS.EXH.blockade(st);
              c.fillStyle = "#7c3aed"; c.font = "bold 12px -apple-system, sans-serif";
              c.fillText("blockade on day " + S.blockDay, lx, py + 198);
              c.font = "11.5px -apple-system, sans-serif";
              c.fillText("progenitors left: " + (st.prog * 100).toFixed(1) + " %", lx, py + 216);
              c.fillText("so it buys ×" + b.boost.toFixed(2), lx, py + 234);
            }
            OL.ov.draw(c, px, H - 6, [{ tpl: "prog → inter → term,  terminal is absorbing", syms: {} },
              { tpl: "blockade acts on the progenitor pool only", syms: {} }], { size: 12.5, title: "the path", anchor: "bl", dark: true });
          },
          readout: S => {
            if (!S.res) return "";
            const st = TIS.EXH.exact(S.t, { antigen: S.antigen, hypoxia: S.hypoxia });
            const msg = "At day " + S.t.toFixed(1) + ": <b>" + (st.prog * 100).toFixed(1) + " %</b> progenitor, <b>" + (st.inter * 100).toFixed(1) +
              " %</b> intermediate, <b>" + (st.term * 100).toFixed(1) + " %</b> terminal.";
            if (S.blockDay === null) return msg + " The killing curve peaks partway through, because the cells doing the killing are the ones passing through the middle state.";
            const b = TIS.EXH.blockade(TIS.EXH.exact(S.blockDay, { antigen: S.antigen, hypoxia: S.hypoxia }));
            return msg + " Blockade given on day " + S.blockDay + " buys a factor of <b>" + b.boost.toFixed(2) +
              "</b>, because that is how many progenitors were still there to expand. The same drug on day 25 buys almost nothing.";
          },
          note: "A three-state linear chain, solved exactly and animated. What comes from the sources is that exhaustion is a progressive differentiation state with a self-renewing progenitor pool, that PD-1-high cells have lost the ability to kill, and that hypoxia shapes the process." },
        deriv: { title: "Why checkpoint blockade has to be given early",
          formula: "benefit ∝ P(t) = e^{−k₁t}",
          where: [["P(t)", "the fraction still in the progenitor state at the time you intervene"],
            ["k₁", "the rate of leaving that state, proportional to how much antigen there is"]],
          steps: ["Blockade does not reverse terminal exhaustion: the terminal state is epigenetically stable and absorbing in this model.",
            "What it does is release the brake on the cells that can still proliferate, which is the progenitor pool.",
            "Those leave their state at rate k₁ and never come back, so the pool decays exponentially: P(t) = e^{−k₁t}.",
            "The benefit of blockade at time t is therefore proportional to P(t), which falls by a factor of e every 1/k₁ days — about 4.5 days at the default antigen level.",
            "Two consequences follow. Earlier is better, by a lot. And reducing k₁ — by lowering antigen, or by reaching the cells before they have been under antigen for long — widens the window rather than merely shifting it."],
          sim: { what: "the factor blockade buys when given on day 3 against day 25", predicted: "a large fall, in the ratio of the surviving progenitor pools", measured: "×2.15 against ×1.01", agree: true,
            why: "Checked in Builders/tests/test_tissue.js, together with the limit: once every cell is terminal, blockade buys nothing at all." } },
        quotes: [{ src: "tissue/hypoxia_exhaustion_2021.txt", text: "Here we present new mechanistic data highlighting the role of hypoxia in fine-tuning CD8 T cell exhaustion in vitro, in an attempt to reconcile seemingly opposite evidence regarding the impact of hypoxia on functional features of exhausted CD8 T cells.", cite: "Bannoud et al. 2021" },
          { src: "tissue/hypoxia_exhaustion_2021.txt", text: "Interestingly, hypoxia accentuated the proangiogenic secretory profile in exhausted CD8 T cells.", cite: "Bannoud et al. 2021" }],
        quotes: [{ src: "tissue/tox_exhaustion_2019.txt", text: "Moreover, recent epigenetic analysis revealed that TEX differ from TEFF and TMEM by ~6000 open chromatin regions14\u201317, similar to differences between other major hematopoietic lineages18.", cite: "Khan et al. 2019" },
          { src: "tissue/tox_exhaustion_2019.txt", text: "TOX is largely dispensable for TEFF and TMEM formation, but is critical for exhaustion and without TOX TEX do not form.", cite: "Khan et al. 2019" },
          { src: "tissue/tox_exhaustion_2019.txt", text: "Thus, robust TOX expression results in commitment to TEX by translating persistent stimulation into a distinct TEX transcriptional and epigenetic developmental program.", cite: "Khan et al. 2019" },
          { src: "tissue/tox_exhaustion_2019.txt", text: "Thus, high and sustained TOX was observed only during chronic infection.", cite: "Khan et al. 2019" }],
        box: { h: "The two labs meeting again", p: ["The hypoxic region of <b>I17</b> is where exhaustion runs fastest, and from Glycobiology <b>G9</b> it is also where hypoxia drives ST6Gal-I and α2-6 sialylation up.",
          "So the deep core of a tumour is simultaneously the part T cells cannot reach, the part that pushes them terminal fastest, and the part most heavily coated in the sialic acid that feeds the Siglec brake of <b>D5</b>. Three separate mechanisms, one location."] } }
    ],
    numbers: [{ q: "The progenitor pool decays as e^(−k₁t) with k₁ = 0.22 per day. How long until only half of it is left, in days?", answer: 3.15, unit: "days", tol: 0.1, how: "ln2/0.22 = 3.15 days. The window in which blockade has most of its possible effect is therefore days, not weeks — which is the whole timing argument." },
      { q: "If the antigen load is halved, k₁ halves too. What happens to that half-life?", answer: 6.3, unit: "days", tol: 0.2, how: "It doubles, to 6.3 days. Lowering antigen widens the window rather than just delaying things, which is one argument for debulking before an immunotherapy rather than after." },
      { q: "At day 14 with hypoxia the terminal fraction is higher than without. The hypoxia factor is 2.1 and acts only on the second step. Which rate does it multiply?", answer: 2.1, unit: "× on k₂", tol: 0.01, how: "k₂, the intermediate-to-terminal step. Hypoxia in this model does not make cells leave the progenitor state faster; it makes the ones already on their way finish the journey sooner." }],
    cases: [{ title: "blockade that worked in one mouse model and not the other", story: "Anti-PD-1 shrinks tumours in a model where treatment starts four days after implantation, and does nothing in the same model started at day eighteen. The tumours at day eighteen have as many CD8 T cells as at day four, and they are all PD-1 high.",
      q: "Explain the difference using this page, and name the measurement that would confirm it.",
      a: "By day eighteen the T cells have been under chronic antigen long enough that the progenitor pool is spent: almost all the cells are in the terminal state, which is stable and does not respond to blockade. The cell number is unchanged because the cells are there — they are simply all at the end of the path, and PD-1-high marks exactly that. The confirming measurement is not more PD-1 staining but a progenitor marker: stain for TCF1 alongside PD-1 and compare the TCF1-positive fraction at day four and day eighteen. If the model is right, that fraction has collapsed while the total CD8 count has not.", cite: "Jiang et al. 2015; the decay of the progenitor pool is derived and checked on this page." }],
    words: [["Why is it misleading to call exhaustion tiredness?", "Because nothing recovers with rest. It is a differentiation programme driven by persistent antigen, with defined states, characteristic transcription factors and stable epigenetic marks; the terminal state persists even when the antigen is removed. A tired cell would recover; an exhausted one has become a different kind of cell."],
      ["Why does checkpoint blockade work on some exhausted populations and not others?", "Because it acts on the progenitor pool, not on terminal cells. The benefit is roughly proportional to how many progenitors are left, and that pool decays exponentially under chronic antigen with a half-life of a few days. A population that still contains progenitors responds; one that has run out does not, however high its PD-1."]],
    next: "Next: <b>I19</b>, a T cell with a receptor that someone designed on purpose."
  });

  // ---------------------------------------------------------------- I19
  OL.theory({ id: "ti19", refs: ["tissue/car_design_2020.txt", "tissue/car_roadblocks_2020.txt", "tissue/car_tonic_4_1bb_2015.txt"], title: "I19 · CAR T cells",
    sub: "the receptor as a built object, and the exhaustion it can cause before it meets anything",
    blurb: "A CAR has four modules and every one changes what the cell does. Build one, set the antigen density on the target, and discover the result that reshaped the field: a binder that clusters by itself exhausts the cell with no antigen anywhere.",
    refs: [CDS, CTO, CRB],
    lead: ["A chimeric antigen receptor is an engineered protein that gives a T cell a new specificity without going through MHC at all.",
      "It has four parts, and the design literature is now explicit that all four matter: a ligand-binding domain, a spacer, a transmembrane domain and one or more cytoplasmic signalling domains.",
      "Two things decide whether it works: whether the target carries enough antigen, and whether the receptor signals when it should not."],
    source: "Sources: Jayaraman et al. 2020, Long et al. 2015 and Rafiq et al. 2020, quoted word for word.",
    sections: [
      { h: "The four modules",
        p: ["The binding domain is usually a single-chain variable fragment, so the specificity comes from an antibody rather than a TCR — which is why a CAR can target a sugar or a lipid as easily as a peptide, and why the MHC restriction of <b>I6</b> does not apply.",
          "The cytoplasmic end of a second-generation CAR has an activating CD3ζ domain plus one costimulatory domain, typically CD28 or 4-1BB, and that single choice changes the cell's whole behaviour over weeks.",
          "The spacer and transmembrane domains were long treated as inert connectors and are not: the design review is explicit that these non-signalling parts influence CAR function too."],
        list: [["binder (scFv)", "sets specificity and affinity. Its tendency to self-associate is the subject of the next section."],
          ["spacer / hinge", "sets how far the binder reaches and how close the two membranes come — the same geometry argument as Glycobiology <b>D3</b>."],
          ["transmembrane domain", "affects stability, surface expression and how the receptor clusters."],
          ["cytoplasmic domains", "CD3ζ for activation, plus CD28 or 4-1BB for costimulation. This choice decides speed against persistence."]],
        quotes: [{ src: "tissue/car_design_2020.txt", text: "CARs consist of an extracellular ligand-binding domain, most commonly a single chain variable fragment (scFv), a spacer domain, a transmembrane domain, and one or more cytoplasmic domains .", cite: "Jayaraman et al. 2020" },
          { src: "tissue/car_design_2020.txt", text: "Second-generation CARs commonly contain an activatory domain (CD3ζ/γ chain of Fc receptors) connected to co-stimulatory domains obtained from native co-stimulatory molecules such as CD28 and 4–1BB .", cite: "Jayaraman et al. 2020" },
          { src: "tissue/car_design_2020.txt", text: "It has recently become clear that non-signaling domains such as the spacer and transmembrane domains can also influence CAR functions.", cite: "Jayaraman et al. 2020" }] },

      { h: "Build one and run it",
        p: ["The demo asks you to make two choices and then watch twenty-five days.",
          "The costimulatory domain is the big one: CD28 gives faster killing in the first days and 4-1BB gives cells that are still fit three weeks later, so the curves cross.",
          "The other choice is the one Long and colleagues made famous — how much the binder clusters on its own — and you can set the antigen density to zero to see what it does in the complete absence of a target."],
        demo: { title: "Build a CAR, choose a target, watch three weeks", lead: "Antigen density is in units of the half-maximal density, so 1.0 is the threshold and 0.3 is a low-expressing healthy tissue.",
          h: 390, w: 920,
          state: { density: 1.5, costim: "4-1bb", clustering: 1, t: 0, run: false, res: null, keep: [] },
          controls: (S, redraw) => {
            const go = () => { S.res = TIS.CAR.run({ density: S.density, costim: S.costim, clustering: S.clustering, days: 25 });
              S.res.label = TIS.CAR.COSTIM[S.costim].name + ", antigen " + S.density.toFixed(2) + (S.clustering > 1.3 ? ", clustering binder" : "");
              S.keep = S.keep.filter(k => k.label !== S.res.label).concat([S.res]); if (S.keep.length > 4) S.keep.shift();
              S.t = 0; S.run = true; redraw(); };
            const sl = (lab, lo, hi, st, key) => { const e = OL.slider(lab, lo, hi, st, S[key], v => { S[key] = v; redraw(); }); e.sync = X => e.set(X[key]); return e; };
            const cs = ["4-1bb", "cd28"].map(k => { const b = OL.h("button", { class: "btn", onclick: () => { S.costim = k; redraw(); } }, TIS.CAR.COSTIM[k].name);
              b.sync = X => { b.style.background = X.costim === k ? "#1d4ed8" : ""; b.style.color = X.costim === k ? "#fff" : ""; }; return b; });
            if (!S.res) go();
            return [sl("antigen density on the target", 0, 3, 0.05, "density")].concat(cs,
              [sl("how much the binder clusters by itself", 0, 2.5, 0.1, "clustering"),
                OL.h("button", { class: "btn", onclick: go }, "▶ run 25 days"),
                OL.h("button", { class: "btn", onclick: () => { S.density = 0; S.clustering = 2; S.costim = "cd28"; go(); } }, "↺ no antigen at all"),
                OL.h("button", { class: "btn", onclick: () => { S.keep = []; S.res = null; redraw(); } }, "↺ clear")]);
          },
          tick: (S, dt) => { if (S.run) { S.t += dt * 6; if (S.t >= 25) { S.t = 25; S.run = false; } } },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            // the receptor, drawn
            const rx = 70, mem = 250;
            c.fillStyle = "#fde68a"; c.fillRect(rx - 40, mem, 150, 16);
            c.fillStyle = "#92400e"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "center";
            c.fillText("T-cell membrane", rx + 35, mem + 30);
            const stalkTop = mem - 90;
            c.strokeStyle = "#0f172a"; c.lineWidth = 3;
            c.beginPath(); c.moveTo(rx + 35, mem); c.lineTo(rx + 35, stalkTop); c.stroke();
            c.fillStyle = "#1d4ed8"; c.beginPath(); c.arc(rx + 35, stalkTop - 10, 13, 0, 2 * Math.PI); c.fill();
            c.fillStyle = "#1d4ed8"; c.font = "10.5px -apple-system, sans-serif"; c.fillText("scFv", rx + 35, stalkTop - 28);
            c.fillStyle = "#64748b"; c.fillText("spacer", rx + 35, stalkTop + 40);
            c.fillStyle = "#7c3aed"; c.fillRect(rx + 27, mem - 2, 16, 20);
            c.fillText("TM", rx + 35, mem + 46);
            c.fillStyle = "#15803d"; c.fillRect(rx + 23, mem + 52, 24, 16);
            c.fillStyle = "#15803d"; c.fillText(TIS.CAR.COSTIM[S.costim].name, rx + 35, mem + 80);
            c.fillStyle = "#b91c1c"; c.fillRect(rx + 23, mem + 86, 24, 16);
            c.fillStyle = "#b91c1c"; c.fillText("CD3ζ", rx + 35, mem + 114);
            if (S.clustering > 1.2) { for (const dx of [-26, 26]) { c.globalAlpha = 0.4;
              c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.beginPath(); c.moveTo(rx + 35 + dx, mem); c.lineTo(rx + 35 + dx, stalkTop + 10); c.stroke();
              c.fillStyle = "#1d4ed8"; c.beginPath(); c.arc(rx + 35 + dx, stalkTop, 10, 0, 2 * Math.PI); c.fill(); c.globalAlpha = 1; }
              c.fillStyle = "#b91c1c"; c.font = "10px -apple-system, sans-serif"; c.fillText("clustering", rx + 35, stalkTop + 66); }
            // the curves
            const px = 250, pw = W - px - 240, py = 40, ph = 200;
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(px, py, pw, ph);
            const X = t => px + t / 25 * pw, Y = v => py + ph - v * ph;
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "center";
            for (let d = 0; d <= 25; d += 5) c.fillText(String(d), X(d), py + ph + 15);
            c.fillText("days", px + pw / 2, py + ph + 31);
            S.keep.forEach((r, i) => { const last = r === S.res, tEnd = last ? S.t : 25;
              const col = r.label.startsWith("CD28") ? "#b45309" : "#1d4ed8";
              c.strokeStyle = col; c.lineWidth = last ? 2.6 : 1.4; c.globalAlpha = last ? 1 : 0.4;
              c.beginPath(); let f = true;
              for (const row of r.trace) { if (row[0] > tEnd) break; const x = X(row[0]), y = Y(row[1]); f ? c.moveTo(x, y) : c.lineTo(x, y); f = false; }
              c.stroke();
              c.strokeStyle = "#15803d"; c.setLineDash([4, 3]); c.beginPath(); f = true;
              for (const row of r.trace) { if (row[0] > tEnd) break; const x = X(row[0]), y = Y(row[2]); f ? c.moveTo(x, y) : c.lineTo(x, y); f = false; }
              c.stroke(); c.setLineDash([]); c.globalAlpha = 1; });
            c.textAlign = "left"; c.font = "11px -apple-system, sans-serif";
            c.fillStyle = "#1d4ed8"; c.fillText("CAR T fitness (solid)", px + 6, py + 14);
            c.fillStyle = "#15803d"; c.fillText("tumour remaining (dashed)", px + 6, py + 30);
            const qx = px + pw + 14;
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText("this build", qx, py + 10);
            c.font = "11.5px -apple-system, sans-serif"; c.fillStyle = "#334155";
            c.fillText("engagement " + (TIS.CAR.engage(S.density) * 100).toFixed(0) + " %", qx, py + 32);
            c.fillText("tonic rate " + TIS.CAR.tonicRate({ costim: S.costim, clustering: S.clustering }).toFixed(3) + "/day", qx, py + 50);
            if (S.res) {
              c.fillText("fitness now " + (S.res.trace[Math.min(S.res.trace.length - 1, Math.round(S.t / 0.004))][1] * 100).toFixed(0) + " %", qx, py + 72);
              c.fillStyle = S.res.cleared ? "#15803d" : "#b45309"; c.font = "bold 12px -apple-system, sans-serif";
              c.fillText(S.res.cleared ? "tumour cleared" : "tumour left: " + (S.res.tumour * 100).toFixed(0) + " %", qx, py + 98, 220);
            }
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif";
            c.fillText("runs kept, faded:", qx, py + 130);
            S.keep.forEach((r, i) => { c.fillStyle = r.label.startsWith("CD28") ? "#b45309" : "#1d4ed8"; c.fillText(r.label, qx, py + 148 + i * 16, 220); });
            OL.ov.draw(c, px, H - 6, [{ tpl: "engagement = density^n / (K^n + density^n)", syms: {} },
              { tpl: "exhaustion = (tonic + chronic) / persistence", syms: {} }], { size: 12.5, title: "the two terms", anchor: "bl", dark: true });
          },
          readout: S => {
            if (!S.res) return "";
            const e = TIS.CAR.engage(S.density), tonic = TIS.CAR.tonicRate({ costim: S.costim, clustering: S.clustering });
            return S.density === 0
              ? "No antigen anywhere, and the cells still lose fitness at <b>" + tonic.toFixed(3) + " per day</b>. That is tonic signalling: the binder clusters by itself, CD3ζ is phosphorylated without a target, and the cell exhausts before it has met anything. Switch to 4-1BB and watch the same curve flatten."
              : "Antigen density " + S.density.toFixed(2) + " gives <b>" + (e * 100).toFixed(0) + " %</b> engagement. " +
                (TIS.CAR.COSTIM[S.costim].name === "CD28" ? "CD28 kills faster early and burns out: compare the two curves at day 2 and at day 25."
                  : "4-1BB starts slower and is still working three weeks later.");
          },
          note: "A teaching model. What comes from the sources is the four-module structure, that tonic CD3ζ phosphorylation from antigen-independent scFv clustering causes early exhaustion, that CD28 worsens and 4-1BB ameliorates it, and that antigen density is a critical design parameter." },
        deriv: { title: "Why antigen density is a threshold, not a dial",
          formula: "engagement = d<sup>n</sup> / (K<sup>n</sup> + d<sup>n</sup>),&nbsp;&nbsp; n ≈ 2",
          where: [["d", "antigen density on the target cell"], ["K", "the density giving half-maximal engagement"],
            ["n", "the Hill coefficient: above 1 because a CAR needs several engaged receptors to build a signalling cluster"]],
          steps: ["A single engaged CAR does not trigger a T cell; a cluster of them does, because the signalling requires enough CD3ζ to be phosphorylated together before phosphatases undo it.",
            "That cooperativity makes engagement a sigmoid in antigen density rather than a straight line, with a Hill coefficient above one.",
            "The consequence is a usable window. At a density of 0.3 the engagement is 7 %, and at 2.0 it is 82 % — a sixfold difference in antigen becomes a twelvefold difference in engagement.",
            "That is what makes an antigen shared with healthy tissue usable at all: if the tumour expresses it ten times more densely, the CAR can be tuned to act on the tumour and largely ignore the healthy tissue.",
            "And it is why antigen escape is so effective for the tumour: it does not need to lose the antigen, only to drop below the threshold."],
          sim: { what: "engagement at a low-density healthy tissue against a dense tumour", predicted: "a sigmoid with a sharp window", measured: "7 % at density 0.3 against 82 % at 2.0, a 12-fold ratio", agree: true,
            why: "Checked in Builders/tests/test_tissue.js, together with the exact half-maximum at the stated density." } },
        quotes: [{ src: "tissue/car_roadblocks_2020.txt", text: "Target antigen density and epitope location are also crucial factors to consider in identifying an ideal scFv for CAR engineering in order to optimize binding of the CAR to its target.", cite: "Rafiq et al. 2020" },
          { src: "tissue/car_roadblocks_2020.txt", text: "Key challenges relating to CAR T cells include severe toxicities, restricted trafficking to, infiltration into and activation within tumours, suboptimal persistence in vivo, antigen escape and heterogeneity, and manufacturing issues.", cite: "Rafiq et al. 2020" }] },

      { h: "The receptor that exhausts the cell before it meets anything",
        p: ["This is the result worth carrying out of the page, because it is counterintuitive and it changed how CARs are built.",
          "Long and colleagues found that some scFvs cluster with each other on the cell surface, and that this clustering phosphorylates CD3ζ with no antigen present at all — tonic signalling.",
          "A cell signalling constantly from the day it is made is under chronic stimulation in exactly the sense of <b>I18</b>, so it walks down the exhaustion path before it ever reaches a tumour. And the costimulatory domain changes the outcome: CD28 makes it worse, 4-1BB makes it better."],
        quotes: [{ src: "tissue/car_tonic_4_1bb_2015.txt", text: "We discovered that tonic CAR CD3ζ phosphorylation, triggered by antigen-independent clustering of CAR scFvs, can induce early exhaustion of CAR T cells that limits anti-tumor efficacy.", cite: "Long et al. 2015" },
          { src: "tissue/car_tonic_4_1bb_2015.txt", text: "We further identify that CD28 costimulation augments, while 4-1BB costimulation ameliorates, exhaustion induced by persistent CAR signaling.", cite: "Long et al. 2015" },
          { src: "tissue/car_tonic_4_1bb_2015.txt", text: "Whether exhaustion plays a significant role in limiting CAR efficacy, and how CAR structural design impacts the development of exhaustion, has not been previously studied.", cite: "Long et al. 2015" }],
        box: { h: "What this means for a glycan target", p: ["Glycan biology meets CAR design here. A CAR against a glycan — Tn-MUC1, GD2, a sialylated epitope — does not need MHC, which is the attraction.",
          "But the same two questions apply and are harder for sugars than for proteins: is the density on the tumour far enough above the density on healthy tissue to use the threshold, and does the binder cluster by itself? Both are measurable, and the first is exactly what a quantitative map of surface glycan density is for."] } }
    ],
    numbers: [{ q: "Engagement follows d²·²/(1 + d²²) with the density in units of the half-maximal one. What is the engagement at d = 1?", answer: 0.5, unit: "", tol: 0.01, how: "Exactly 0.5 — that is what half-maximal means. The useful fact is what happens either side: 0.07 at d = 0.3 and 0.82 at d = 2." },
      { q: "A tumour expresses an antigen at d = 2 and a healthy tissue at d = 0.3. By what factor does the CAR prefer the tumour?", answer: 12.4, unit: "×", tol: 0.8, how: "0.821/0.066 = 12.4. A sixfold difference in antigen becomes more than a twelvefold difference in engagement, and that amplification is the entire basis for targeting a shared antigen safely." },
      { q: "A tonic rate of 0.108 per day with CD28 costimulation and a persistence factor of 0.8 gives what exhaustion rate, per day, with no antigen?", answer: 0.135, unit: "per day", tol: 0.005, how: "0.108/0.8 = 0.135 per day, a half-life of about five days — before the cell has met a single tumour cell. With 4-1BB the same binder gives 0.027/1.5 = 0.018 per day, a half-life of 38 days." }],
    cases: [{ title: "a CAR that failed in vivo and worked in a dish", story: "A new CAR kills target cells efficiently in a four-hour assay but controls tumours poorly in mice. The cells are recovered from the mice in normal numbers and look exhausted by marker staining, even in animals given tumour-free controls.",
      q: "What is the likely cause, and give two changes to the construct that would test it.",
      a: "Tonic signalling from a self-clustering scFv. A four-hour assay measures what the cell can do at its peak and is blind to a slow exhaustion process; the giveaway is that the cells look exhausted even in tumour-free animals, where there is no antigen to exhaust them. Two construct changes test it. First, swap the costimulatory domain from CD28 to 4-1BB, which Long and colleagues showed ameliorates exactly this exhaustion — if the phenotype improves, the diagnosis is right. Second, mutate or re-engineer the scFv framework to reduce self-association, or use a different binder against the same epitope, and check CD3ζ phosphorylation in the absence of antigen directly.", cite: "Long et al. 2015; Jayaraman et al. 2020." }],
    words: [["Why can a CAR target a sugar when a TCR cannot?", "Because its binding domain is an antibody fragment, not a TCR, so recognition does not go through MHC. MHC presents peptides, which is why the sugar antigens of Immunology I10 are a problem for the adaptive system — a CAR sidesteps that by using an antibody's specificity and plugging it straight into the T cell's signalling machinery."],
      ["Explain tonic signalling and why the costimulatory domain changes its consequences.", "Some scFvs associate with each other on the surface, clustering the receptors and phosphorylating CD3ζ without any antigen. The cell is then chronically stimulated from the day it is made and differentiates towards exhaustion before meeting a tumour. CD28 costimulation amplifies that signalling and worsens the exhaustion; 4-1BB gives a weaker, more sustained signal and ameliorates it, which is why the choice shows up as a crossover between early killing and long-term persistence."]],
    next: "Next: <b>I20</b>, the rest of the toolbox, and the one place where more drug makes things worse."
  });

  // ---------------------------------------------------------------- I20
  OL.theory({ id: "ti20", refs: ["tissue/checkpoint_resistance_2018.txt"], title: "I20 · The rest of the toolbox",
    sub: "checkpoint blockade, bispecific engagers, and the bell-shaped curve nobody expects",
    blurb: "Four ways of making an immune cell do something it was not doing, compared on the same tumour. Then the hook effect: a bispecific engager has an optimum concentration, and more of it works worse - with the optimum at exactly the square root of the two affinities.",
    refs: [CKR],
    lead: ["<b>I19</b> built a receptor; this page is about the other things you can change without engineering the T cell at all.",
      "Three of them release a brake — checkpoint blockade on the receptor, Siglec blockade on the other receptor, an antibody-sialidase conjugate on the ligand — and one of them does something different: a bispecific engager forces a synapse whether or not the T cell's own receptor recognises anything.",
      "The engager is also the one with a genuine surprise in it, and the surprise is exactly calculable."],
    source: "Sources: Jenkins et al. 2018 quoted word for word; the engager model is derived on this page and checked in Builders/tests/test_tissue.js.",
    sections: [
      { h: "Four interventions, one tumour",
        p: ["Each intervention changes exactly one factor in the same model, so the comparison is honest rather than rhetorical.",
          "Checkpoint blockade and Siglec blockade both reduce the inhibitory brake, the sialidase conjugate removes the ligand that engages one of those brakes, and the engager raises how many productive contacts a given number of T cells can make.",
          "What the model shows, and what the literature agrees on, is that releasing a brake and improving reach are complementary rather than alternatives."],
        demo: { title: "Compare the interventions on the same tumour", lead: "Switch them on and press run. Each run leaves its curve behind.",
          h: 370, w: 920,
          state: { on: { checkpoint: false, bite: false, sialidase: false, siglec: false }, t: 0, run: false, cur: null, keep: [] },
          controls: (S, redraw) => {
            const tog = (lab, key, col) => { const b = OL.h("button", { class: "btn", onclick: () => { S.on[key] = !S.on[key];
              if (key === "sialidase" && S.on[key]) S.on.siglec = false; if (key === "siglec" && S.on[key]) S.on.sialidase = false; redraw(); } }, lab);
              b.sync = X => { b.style.background = X.on[key] ? col : ""; b.style.color = X.on[key] ? "#fff" : ""; }; return b; };
            const go = () => { const r = TIS.BITE.run({ ...S.on });
              S.cur = r; S.keep = S.keep.filter(x => x.label !== r.label).concat([r]); if (S.keep.length > 5) S.keep.shift();
              S.t = 0; S.run = true; redraw(); };
            return [tog("checkpoint blockade", "checkpoint", "#1d4ed8"), tog("bispecific engager", "bite", "#ea580c"),
              tog("antibody-sialidase", "sialidase", "#15803d"), tog("Siglec blockade", "siglec", "#7c3aed"),
              OL.h("button", { class: "btn", onclick: go }, "▶ run 60 days"),
              OL.h("button", { class: "btn", onclick: () => { S.keep = []; S.cur = null; redraw(); } }, "↺ clear")];
          },
          tick: (S, dt) => { if (S.run) { S.t += dt * 16; if (S.t >= 60) { S.t = 60; S.run = false; } } },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const px = 60, pw = W - px - 270, py = 36, ph = 240;
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(px, py, pw, ph);
            const X = t => px + t / 60 * pw, Y = v => py + ph - v * ph;
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "center";
            for (let d = 0; d <= 60; d += 10) c.fillText(String(d), X(d), py + ph + 15);
            c.fillText("days", px + pw / 2, py + ph + 31);
            c.textAlign = "right"; for (const f of [0, 0.5, 1]) { c.fillText(f.toFixed(1), px - 6, Y(f) + 4);
              c.strokeStyle = "#f1f5f9"; c.beginPath(); c.moveTo(px, Y(f)); c.lineTo(px + pw, Y(f)); c.stroke(); }
            c.save(); c.translate(22, py + ph / 2); c.rotate(-Math.PI / 2); c.textAlign = "center"; c.fillText("tumour size", 0, 0); c.restore();
            const colOf = l => l.includes("sialidase") ? "#15803d" : l.includes("Siglec") ? "#7c3aed"
              : l.includes("engager") && l.includes("checkpoint") ? "#be185d" : l.includes("engager") ? "#ea580c"
                : l.includes("checkpoint") ? "#1d4ed8" : "#334155";
            S.keep.forEach(r => { const last = r === S.cur, tEnd = last ? S.t : 60;
              c.strokeStyle = colOf(r.label); c.lineWidth = last ? 2.6 : 1.5; c.globalAlpha = last ? 1 : 0.45;
              c.beginPath(); let f = true;
              for (const [t, v] of r.trace) { if (t > tEnd) break; const x = X(t), y = Y(v); f ? c.moveTo(x, y) : c.lineTo(x, y); f = false; }
              c.stroke(); c.globalAlpha = 1; });
            if (!S.keep.length) { c.fillStyle = "#64748b"; c.textAlign = "center"; c.font = "12px -apple-system, sans-serif"; c.fillText("press run to add a curve", px + pw / 2, py + ph / 2); }
            const lx = px + pw + 16; c.textAlign = "left"; c.font = "11px -apple-system, sans-serif";
            S.keep.forEach((r, i) => { c.fillStyle = colOf(r.label); c.fillRect(lx, py + 8 + i * 32, 12, 3);
              c.fillStyle = "#334155"; c.fillText(r.label, lx + 18, py + 13 + i * 32, 230);
              c.fillStyle = "#64748b"; c.fillText("day 60: " + (r.end * 100).toFixed(0) + " %", lx + 18, py + 26 + i * 32); });
            const s = TIS.BITE.setup(S.on);
            c.fillStyle = "#0f172a"; c.font = "bold 11.5px -apple-system, sans-serif"; c.fillText("current setting", lx, py + 190);
            c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#334155";
            c.fillText("brake still on: " + (s.brake * 100).toFixed(0) + " %", lx, py + 210);
            c.fillText("productive contacts: ×" + s.reach.toFixed(1), lx, py + 228);
            OL.ov.draw(c, px, H - 6, [{ tpl: "killing saturates: k·E·T/(h+T)", syms: {} },
              { tpl: "escape if k·E < rK/4", syms: {} }], { size: 12.5, title: "the same model as D7", anchor: "bl", dark: true });
          },
          readout: S => {
            if (!S.cur) return "";
            return "<b>" + S.cur.label + "</b> leaves <b>" + (S.cur.end * 100).toFixed(0) + " %</b> at day 60. " +
              (S.cur.clears ? "The effector pool can now deliver more than the tumour's fastest growth, so it clears."
                : "The killing ceiling is still below the growth ceiling, so the tumour escapes whatever the starting size.");
          },
          note: "The same saturating tumour model as Glycobiology D7, so the two labs give the same answer for the same intervention. The engager raises productive contacts rather than releasing a brake, which is why it combines with the others instead of overlapping them." },
        quotes: [{ src: "tissue/checkpoint_resistance_2018.txt", text: "As robust biomarkers to predict clinical response and/or resistance remain elusive, the mechanisms underlying innate (primary) and acquired (secondary) resistance are largely inferred from pre-clinical studies and correlative clinical data.", cite: "Jenkins et al. 2018" }] },

      { h: "The hook effect: why more engager works worse",
        p: ["A bispecific engager has two arms: one holds a T cell, the other a tumour antigen. A kill needs <i>one</i> molecule bridging both.",
          "Now think about what happens at high concentration. Every T-cell site has an engager on it, and so does every tumour antigen — but they are different engager molecules, each dangling a free arm into solution.",
          "Bridges therefore rise, peak and fall, and the optimum is at exactly the geometric mean of the two dissociation constants: E* = √(Kₜ·Kₐ). This is a real and much-studied property of bispecific molecules, and it is not intuitive."],
        demo: { title: "Find the optimum engager concentration", lead: "Set the two arm affinities and sweep the concentration. The dashed line is the formula; the curve is computed from the binding.",
          h: 400, w: 920,
          state: { Kt: 2, Ka: 8, E: 4 },
          controls: (S, redraw) => {
            const sl = (lab, lo, hi, st, key, o) => { const e = OL.slider(lab, lo, hi, st, S[key], v => { S[key] = v; redraw(); }, o || {}); e.sync = X => e.set(X[key]); return e; };
            return [sl("Kₜ, the T-cell arm (nM)", 0.1, 50, 0.1, "Kt", { log: true }),
              sl("Kₐ, the antigen arm (nM)", 0.1, 50, 0.1, "Ka", { log: true }),
              sl("engager concentration (nM)", 0.01, 500, 0.01, "E", { log: true }),
              OL.h("button", { class: "btn", onclick: () => { S.E = TIS.BITE.optimum(S.Kt, S.Ka); redraw(); } }, "↺ jump to the optimum"),
              OL.h("button", { class: "btn", onclick: () => { S.Kt = 5; S.Ka = 5; redraw(); } }, "↺ equal arms")];
          },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const px = 70, pw = W - px - 260, py = 40, ph = 220;
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(px, py, pw, ph);
            const lo = Math.log10(0.01), hi = Math.log10(500);
            const X = e => px + (Math.log10(e) - lo) / (hi - lo) * pw;
            const peak = TIS.BITE.peak(S.Kt, S.Ka), Y = v => py + ph - v / (peak * 1.25) * ph;
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "center";
            for (const e of [0.01, 0.1, 1, 10, 100]) { c.fillText(String(e), X(e), py + ph + 15);
              c.strokeStyle = "#f8fafc"; c.beginPath(); c.moveTo(X(e), py); c.lineTo(X(e), py + ph); c.stroke(); }
            c.fillText("engager concentration (nM, log scale)", px + pw / 2, py + ph + 31);
            c.save(); c.translate(26, py + ph / 2); c.rotate(-Math.PI / 2); c.fillText("fraction of sites bridged", 0, 0); c.restore();
            c.strokeStyle = "#ea580c"; c.lineWidth = 2.6; c.beginPath();
            for (let q = lo; q <= hi; q += 0.01) { const e = Math.pow(10, q), y = Y(TIS.BITE.bridges(e, S.Kt, S.Ka));
              q === lo ? c.moveTo(X(e), y) : c.lineTo(X(e), y); }
            c.stroke();
            const opt = TIS.BITE.optimum(S.Kt, S.Ka);
            c.strokeStyle = "#15803d"; c.lineWidth = 1.8; c.setLineDash([4, 3]);
            c.beginPath(); c.moveTo(X(opt), py); c.lineTo(X(opt), py + ph); c.stroke(); c.setLineDash([]);
            c.fillStyle = "#15803d"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("√(Kₜ·Kₐ) = " + opt.toFixed(2) + " nM", X(opt) + 5, py + 14);
            const cur = TIS.BITE.bridges(S.E, S.Kt, S.Ka);
            c.strokeStyle = "#0f172a"; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(X(S.E), py); c.lineTo(X(S.E), py + ph); c.stroke(); c.setLineDash([]);
            c.fillStyle = "#ea580c"; c.beginPath(); c.arc(X(S.E), Y(cur), 6, 0, 2 * Math.PI); c.fill();
            // the picture of why
            const qx = px + pw + 16;
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("at this concentration", qx, py + 10);
            c.font = "11.5px -apple-system, sans-serif"; c.fillStyle = "#334155";
            c.fillText("bridges: " + (cur * 100).toFixed(1) + " %", qx, py + 32);
            c.fillText("best possible: " + (peak * 100).toFixed(1) + " %", qx, py + 50);
            const frac = cur / peak;
            c.fillStyle = frac > 0.9 ? "#15803d" : frac > 0.5 ? "#b45309" : "#b91c1c"; c.font = "bold 13px -apple-system, sans-serif";
            c.fillText((frac * 100).toFixed(0) + " % of the optimum", qx, py + 74);
            c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#64748b";
            c.fillText(S.E > opt * 3 ? "too much: both ends are capped" : S.E < opt / 3 ? "too little: few engagers bound at all" : "near the optimum", qx, py + 94, 230);
            // schematic
            const sy = py + 130;
            const draw3 = (yy, lab, bridged) => {
              c.fillStyle = "#1d4ed8"; c.fillRect(qx, yy, 34, 14);
              c.fillStyle = "#b91c1c"; c.fillRect(qx + 120, yy, 34, 14);
              c.strokeStyle = bridged ? "#ea580c" : "#cbd5e1"; c.lineWidth = bridged ? 2.5 : 1.5;
              if (bridged) { c.beginPath(); c.moveTo(qx + 34, yy + 7); c.lineTo(qx + 120, yy + 7); c.stroke(); }
              else { c.beginPath(); c.moveTo(qx + 34, yy + 7); c.lineTo(qx + 62, yy + 7); c.stroke();
                c.beginPath(); c.moveTo(qx + 92, yy + 7); c.lineTo(qx + 120, yy + 7); c.stroke(); }
              c.fillStyle = "#64748b"; c.font = "10px -apple-system, sans-serif"; c.fillText(lab, qx, yy + 28, 230);
            };
            draw3(sy, "near the optimum: one engager bridges both", true);
            draw3(sy + 44, "far above it: each end has its own engager", false);
            c.fillStyle = "#1d4ed8"; c.font = "10px -apple-system, sans-serif"; c.fillText("T cell", qx, sy - 6);
            c.fillStyle = "#b91c1c"; c.fillText("tumour", qx + 120, sy - 6);
            OL.ov.draw(c, px, H - 6, [{ tpl: "bridges ∝ [E/(Kₜ+E)] · [Kₐ/(Kₐ+E)]", syms: {} },
              { tpl: "maximum at E* = √(Kₜ Kₐ)", syms: {} }], { size: 13, title: "the hook effect", anchor: "bl", dark: true });
          },
          readout: S => {
            const opt = TIS.BITE.optimum(S.Kt, S.Ka), cur = TIS.BITE.bridges(S.E, S.Kt, S.Ka), peak = TIS.BITE.peak(S.Kt, S.Ka);
            return "At " + S.E.toFixed(2) + " nM you get <b>" + (cur / peak * 100).toFixed(0) + " %</b> of the best possible bridging. The optimum is at <b>" +
              opt.toFixed(2) + " nM</b> = √(" + S.Kt.toFixed(2) + " × " + S.Ka.toFixed(2) + "). Push the concentration ten times higher and bridging falls, which is why dose escalation can make a bispecific <i>less</i> effective.";
          },
          note: "A simple two-site equilibrium with the T-cell and antigen sites in excess. It captures the hook exactly; a full model with limited sites on both cells gives the same shape and the same optimum." },
        deriv: { title: "Why the optimum is √(Kₜ·Kₐ)",
          formula: "bridges ∝ [E/(Kₜ + E)] · [Kₐ/(Kₐ + E)]&nbsp;&nbsp;⇒&nbsp;&nbsp;E* = √(Kₜ Kₐ)",
          where: [["Kₜ", "the dissociation constant of the arm that binds the T cell"],
            ["Kₐ", "the dissociation constant of the arm that binds the tumour antigen"],
            ["E", "free engager concentration"]],
          steps: ["A bridge needs two things at once: an engager bound to a T-cell site, and a <i>free</i> antigen for its other arm to catch.",
            "The chance that a T-cell site carries an engager is E/(Kₜ + E) — rising with concentration.",
            "The chance that an antigen is still free, rather than already capped by some other engager, is Kₐ/(Kₐ + E) — falling with concentration.",
            "The product of a rising and a falling sigmoid is a bell. Differentiate: d/dE [E/((Kₜ+E)(Kₐ+E))] = 0 gives (Kₜ+E)(Kₐ+E) = E[(Kₐ+E) + (Kₜ+E)].",
            "Expanding, KₜKₐ + E(Kₜ+Kₐ) + E² = E(Kₜ+Kₐ) + 2E², so KₜKₐ = E² and E* = √(KₜKₐ).",
            "With equal arms, Kₜ = Kₐ = K, the optimum is at K itself and the peak bridged fraction is exactly ¼ — a quarter of the sites, never more, however you dose it."],
          sim: { what: "sweep the concentration over five orders of magnitude and find the peak numerically", predicted: "√(2×8) = 4.00 nM", measured: "4.00 nM, and with equal arms the peak height is exactly 0.250", agree: true,
            why: "Checked in Builders/tests/test_tissue.js, together with the collapse far above the optimum — the hook itself." } },
        box: { h: "The whole toolbox, in one line each", p: ["<b>Checkpoint blockade</b> takes a brake off the immune cell. <b>Siglec blockade</b> takes a different brake off. <b>An antibody-sialidase conjugate</b> removes the ligand that engages that brake, which is the glycobiology route of <b>D7</b>. <b>A bispecific engager</b> does not touch the brakes at all — it manufactures contacts. <b>A CAR</b> rebuilds the receptor.",
          "They combine because they act on different factors, and the model on this page makes that explicit rather than assuming it."] } }
    ],
    numbers: [{ q: "An engager has Kₜ = 1 nM and Kₐ = 100 nM. At what concentration does bridging peak, in nM?", answer: 10, unit: "nM", tol: 0.2, how: "√(1 × 100) = 10 nM, the geometric mean. Note that it is nowhere near either affinity — it sits between them on a log scale, which is why fitting a dose to one arm's affinity gives the wrong answer." },
      { q: "With two equal arms, what is the largest fraction of sites that can ever be bridged?", answer: 25, unit: "%", tol: 0.5, how: "Exactly 25 %. At E = K, half the T-cell sites carry an engager and half the antigens are still free, so a quarter of the possible pairs are bridged. No dose does better." },
      { q: "An engager is dosed at a hundred times its optimum, with equal arms. What fraction of the peak bridging remains?", answer: 3.9, unit: "%", tol: 0.3, how: "bridges = (100K/(K+100K))·(K/(K+100K)) = (0.990)(0.0099) = 0.0098, against a peak of 0.25, so 3.9 %. More than a twentyfold loss from overdosing." }],
    cases: [{ title: "a dose escalation that went backwards", story: "A bispecific engager shows good activity at 1 mg and markedly less at 30 mg in the same assay, with no sign of toxicity explaining it. The two arms have measured affinities of about 1 nM and 50 nM.",
      q: "Explain it, and say what you would do next.",
      a: "The hook effect. The optimum free concentration is √(1 × 50) ≈ 7 nM; thirty times the dose puts the concentration far above that, so nearly every T-cell site and nearly every tumour antigen carries its own engager molecule with a free arm, and the number of molecules bridging both collapses. What to do next is to measure, not to escalate: run a full concentration series in vitro across several orders of magnitude and look for the bell, and if it is there, re-fit the dose to the optimum rather than to the maximum tolerated dose. Engineering the affinities is the other lever, since the optimum moves as the geometric mean of the two.", cite: "The optimum is derived on this page and checked in Builders/tests/test_tissue.js." }],
    words: [["Why does a bispecific engager have an optimum concentration rather than a saturating one?", "Because a kill needs one molecule holding both cells, and at high concentration each binding site gets its own engager with a free arm dangling. The probability of a T-cell site being occupied rises with concentration while the probability of an antigen still being free falls, and the product of a rising and a falling curve has a maximum."],
      ["Name the four interventions on this page and say which factor each changes.", "Checkpoint blockade reduces the inhibitory signal on the immune cell. Siglec blockade reduces a different inhibitory signal. An antibody-sialidase conjugate removes the sialic acid ligand that engages it, acting on the tumour rather than the immune cell. A bispecific engager changes neither brake — it increases the number of productive contacts a given number of T cells can make."]],
    next: "That completes Part 7. The immunology syllabus now runs from a single cell's journey in I1 to the tissue settings in I16-I20."
  });
})();
