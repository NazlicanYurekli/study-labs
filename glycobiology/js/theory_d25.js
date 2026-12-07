// Glycobiology Lab, Theory D2 and D5: what activation does to a T cell's coat, and the sialic acid brake on NK cells.
// Sources: De Bousser et al. 2020; Pereira et al. 2018; Giovannone et al. 2018; Rosenstock and Kaufmann 2021;
// van Houtum et al. 2021; Essentials of Glycobiology 4th ed. ch. 35 and 36.
const GD25 = (() => {

  // D2: activation remodels the coat. The enzymes move first, the glycans follow, and the lattice sets the threshold.
  // Directions from De Bousser et al. 2020 and Pereira et al. 2018; the sizes are a stated teaching scale.
  const D2M = {
    tau: 1.2, Bnaive: 0.25, Bmax: 1.0, Pnaive: 0.10, Pmax: 0.85, Hnaive: 0.05, Hmax: 0.9,
    K: 0.55, n: 3, alpha: 1.6, half: 0.6, il10w: 0.45,
    drive: (s, il10) => { const x = s + D2M.il10w * il10; return x / (D2M.half + x); },     // saturating enzyme drive
    Bss: (s, il10, ko) => ko ? 0 : D2M.Bnaive + (D2M.Bmax - D2M.Bnaive) * D2M.drive(s, il10),
    Pss: s => D2M.Pnaive + (D2M.Pmax - D2M.Pnaive) * D2M.drive(s, 0),                       // core 1 uncapped: PNA binding
    Hss: s => D2M.Hnaive + (D2M.Hmax - D2M.Hnaive) * D2M.drive(s, 0),                       // core 2 scaffolds carrying sLe-x
    lattice: B => Math.pow(B, D2M.n) / (Math.pow(D2M.K, D2M.n) + Math.pow(B, D2M.n)),       // multivalent, so cooperative
    thresh: B => 1 + D2M.alpha * D2M.lattice(B),                                            // relative to a lattice-free cell
    // the time course: every glycan output relaxes to its steady state with the same time constant
    run: ({ s = 1, il10 = 0, ko = false, days = 6, dt = 0.004 }) => {
      let B = D2M.Bnaive * (ko ? 0 : 1), P = D2M.Pnaive, H = D2M.Hnaive; const tr = [];
      const bT = D2M.Bss(s, il10, ko), pT = D2M.Pss(s), hT = D2M.Hss(s);
      for (let t = 0; t <= days + 1e-9; t += dt) {
        tr.push([t, B, P, H, D2M.thresh(B)]);
        B += (bT - B) / D2M.tau * dt; P += (pT - P) / D2M.tau * dt; H += (hT - H) / D2M.tau * dt;
      }
      return { trace: tr, B, P, H, thresh: D2M.thresh(B), lattice: D2M.lattice(B) };
    }
  };

  // D5: the NK cell's decision with the sialoglycan brake. Siglec-7 reads sialic acid in trans on the target and in cis
  // on the NK cell itself, where it masks the receptor (Rosenstock and Kaufmann 2021).
  const D5M = {
    wH: 1.0, wS: 2.9, A0: 1.0, k0: 0.9, steep: 3, mask: 0.5,
    effSiglec: (sig, cis) => sig * (cis ? D5M.mask : 1),            // cis ligands occupy the receptor
    inhib: (hla, sia, sig, cis) => D5M.wH * hla + D5M.wS * D5M.effSiglec(sig, cis) * sia,
    rate: (hla, sia, sig, cis) => D5M.k0 / (1 + Math.exp(D5M.steep * (D5M.inhib(hla, sia, sig, cis) - D5M.A0))),
    killed: (k, t) => 1 - Math.exp(-k * t),                          // first-order killing of a target population
    // the three sialidase experiments: on the target, on the NK cell, or in the medium
    apply: (st, where) => where === "target" ? { ...st, sia: 0 }
      : where === "nk" ? { ...st, cis: false }
        : where === "both" ? { ...st, sia: 0, cis: false } : { ...st }
  };

  const api = { D2M, D5M };
  if (typeof module !== "undefined") module.exports = api;
  return api;
})();

if (typeof OL !== "undefined") (() => {
  const { D2M, D5M } = GD25;

  // ---------------------------------------------------------------- D2
  OL.theory({ id: "td2", refs: ["papers/debousser2020.txt", "papers/giovannone2018.txt", "essentials4/ch36.txt", "papers/pereira2018.txt"], title: "D2 · Activation remodels the T-cell coat",
    sub: "the enzymes move first, the glycans follow, and the galectin lattice resets the threshold",
    blurb: "A T cell changes its own coat when it is switched on: branching rises, the O-glycan caps come off, the galectin lattice tightens and the activation threshold moves. Run the time course, knock out Mgat5, add IL-10, and watch the threshold follow.",
    refs: ["papers/debousser2020.txt", "papers/pereira2018.txt", "papers/giovannone2018.txt", "essentials4/ch36.txt"],
    lead: ["Activation is not only a signalling event; it is a biosynthetic one, because TCR signalling changes which glycosyltransferases the cell is running.",
      "De Bousser et al. 2020 give the loop in one sentence: TCR activation signalling normally leads to increased Mgat5 activity and N-glycan branching, and that branching then feeds back on the receptor it came from.",
      "So the coat of an activated T cell is a record of what the cell has been through, which is why your panel can read state and not only identity."],
    source: "Sources: De Bousser et al. 2020; Pereira et al. 2018; Giovannone et al. 2018; Essentials of Glycobiology 4th ed. ch. 36. Full citations under the page.",
    sections: [
      { h: "Three things change, and they change together",
        p: ["Branching goes up, O-glycan capping goes down, and the scaffolds for tissue homing appear, all within a couple of days of the same stimulus.",
          "More β1-6 branching means more LacNAc arms per glycan, and LacNAc is what galectins grip, so the lattice that holds surface receptors in place tightens as the cell activates.",
          "At the same time core 1 loses its α2-3 sialic acid cap, which is why activated and effector T cells bind PNA, and core 2 poly-LacNAc chains appear, which Giovannone et al. 2018 describe as the scaffolds on which sialyl Lewis x is built for trafficking."],
        list: [["β1-6 branching (MGAT5, GnT-V)", "rises with TCR signalling; every branch carries LacNAc, so galectin binding rises faster than branching itself."],
          ["core 1 capping (ST3Gal1)", "falls, so the bare Galβ1-3GalNAc is exposed and PNA binds: the classical marker of an activated or effector T cell."],
          ["core 2 poly-LacNAc", "appears, giving both galectin ligands and the scaffold on which sialyl Lewis x is assembled for homing (module D6)."]],
        quotes: [{ src: "papers/debousser2020.txt", text: "TCR activation signaling normally leads to increased Mgat5 activity and N-glycan branching.", cite: "De Bousser et al. 2020" },
          { src: "papers/debousser2020.txt", text: "β-1,6-N-acetylglucosaminyltransferase-V (MGAT5) is the enzyme responsible for the initiation of GlcNAc-β-(1,6)-branching on N-glycans and is involved in multiple aspects of T cell activation.", cite: "De Bousser et al. 2020" },
          { src: "papers/giovannone2018.txt", text: "Additionally, T-antigen expression on thymocytes and activated T cells is associated with synthesis of Core 2 poly-N-acetyllactosamines (poly-LacNAcs)", cite: "Giovannone et al. 2018" },
          { src: "papers/giovannone2018.txt", text: "Simultaneously, Core 2 poly-LacNAcs also serve as scaffolds for synthesis of glycan functional groups such as sialyl lewis X, which drives selectin-mediated trafficking of T cells to tissues", cite: "Giovannone et al. 2018" }] },

      { h: "The lattice is a brake the cell builds for itself",
        p: ["Galectins are soluble and have more than one binding site, so they cross-link LacNAc on many glycoproteins at once into what Essentials ch. 36 calls a crystal latticework.",
          "A receptor held in that lattice cannot cluster freely, so more branching means a higher threshold for the next activation: the cell that has just been switched on is harder to switch on again.",
          "The experiment that proves the direction is the knockout, where Pereira et al. 2018 report that losing Mgat5 markedly increases TCR clustering and signalling at the synapse, lowers the threshold and raises autoimmune disease."],
        quotes: [{ src: "essentials4/ch36.txt", text: "The N-glycan is bridged between two galectin-1 dimers, thus effectively creating a crystal latticework.", cite: "Essentials ch. 36" },
          { src: "essentials4/ch36.txt", text: "Galectin-3, through its multivalent interactions, can form lattices with cell-surface glycoproteins—for example, with T-cell receptor (TCR) and the immune synapse (e.g., the interface between an antigen-presenting cell and a T/B cell or natural killer cell).", cite: "Essentials ch. 36" },
          { src: "papers/debousser2020.txt", text: "It has been demonstrated that absence of Mgat5 and thus a decrease in N-acetyllactosamine, lowers T cell activation thresholds in vitro by enhancing TCR clustering due to the absence of Galectin-glycoprotein lattice formation.", cite: "De Bousser et al. 2020" },
          { src: "papers/debousser2020.txt", text: "Along the same line, an increased incidence of autoimmune disease is seen in the absence of Mgat5 in vivo.", cite: "De Bousser et al. 2020" }] },

      { h: "Run the time course yourself",
        p: ["Press stimulate and watch the three glycan outputs rise with the same time constant while the threshold follows the branching.",
          "Then knock out Mgat5 and see the threshold drop below the naive value, which is the knockout result stated above drawn as a curve.",
          "Finally add IL-10: De Bousser et al. 2020 report that it induces Mgat5 and so lowers the antigen sensitivity of CD8 T cells in chronic infection, which is the same loop used by the cell to calm itself down."],
        demo: { title: "Stimulate a T cell and watch its coat change", lead: "Set the strength of the stimulus, then press stimulate. The curves are branching, PNA binding, homing scaffolds, and the activation threshold the cell now has.",
          h: 330, w: 920,
          state: { s: 1, il10: 0, ko: false, t: 0, run: false, res: null },
          controls: (S, redraw) => {
            const go = () => { S.res = D2M.run({ s: S.s, il10: S.il10, ko: S.ko, days: 6 }); S.t = 0; S.run = true; redraw(); };
            const il = OL.h("button", { class: "btn", onclick: () => { S.il10 = S.il10 ? 0 : 1; if (S.res) go(); else redraw(); } }, "IL-10 present");
            il.sync = St => { il.style.background = St.il10 ? "#1d4ed8" : ""; il.style.color = St.il10 ? "#fff" : ""; };
            const ko = OL.h("button", { class: "btn", onclick: () => { S.ko = !S.ko; if (S.res) go(); else redraw(); } }, "Mgat5 knockout");
            ko.sync = St => { ko.style.background = St.ko ? "#b91c1c" : ""; ko.style.color = St.ko ? "#fff" : ""; };
            const sl = OL.slider("strength of the stimulus", 0, 2, 0.05, S.s, v => { S.s = v; if (S.res) go(); else redraw(); });
            return [sl, il, ko, OL.h("button", { class: "btn", onclick: go }, "▶ stimulate"),
              OL.h("button", { class: "btn", onclick: () => { S.res = null; S.run = false; S.t = 0; redraw(); } }, "↺ back to naive")];
          },
          tick: (S, dt) => { if (S.run) { S.t += dt * 1.6; if (S.t >= 6) { S.t = 6; S.run = false; } } },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const px = 60, py = 36, pw = W - px - 250, ph = 230;
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(px, py, pw, ph);
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "center";
            for (let d = 0; d <= 6; d++) { const x = px + d / 6 * pw; c.fillText(String(d), x, py + ph + 15); c.strokeStyle = "#f1f5f9"; c.beginPath(); c.moveTo(x, py); c.lineTo(x, py + ph); c.stroke(); }
            c.fillText("days after the stimulus", px + pw / 2, py + ph + 30);
            c.save(); c.translate(16, py + ph / 2); c.rotate(-Math.PI / 2); c.fillText("fraction of the maximum", 0, 0); c.restore();
            c.textAlign = "right";
            for (const f of [0, 0.5, 1]) { const y = py + ph - f * ph; c.fillStyle = "#64748b"; c.fillText(f.toFixed(1), px - 8, y + 4);
              c.strokeStyle = "#f1f5f9"; c.beginPath(); c.moveTo(px, y); c.lineTo(px + pw, y); c.stroke(); }
            c.textAlign = "center";
            if (!S.res) { c.fillStyle = "#64748b"; c.font = "12px -apple-system, sans-serif"; c.fillText("a naive T cell: press stimulate", px + pw / 2, py + ph / 2); }
            const X = t => px + t / 6 * pw, Y = v => py + ph - v * ph;
            const lines = [["branching (L-PHA)", 1, "#1d4ed8", v => v], ["PNA binding", 2, "#15803d", v => v],
              ["homing scaffolds (sLeˣ)", 3, "#ea580c", v => v], ["activation threshold", 4, "#7c3aed", v => v / 2.7]];
            if (S.res) for (const [lab, idx, col, sc] of lines) {
              c.strokeStyle = col; c.lineWidth = 2.3; c.beginPath();
              let first = true;
              for (const row of S.res.trace) { if (row[0] > S.t) break; const x = X(row[0]), y = Y(sc(row[idx])); first ? c.moveTo(x, y) : c.lineTo(x, y); first = false; }
              c.stroke();
            }
            const lx = px + pw + 22; c.textAlign = "left"; c.font = "11.5px -apple-system, sans-serif";
            lines.forEach(([lab, idx, col], i) => { c.fillStyle = col; c.fillRect(lx, py + 4 + i * 22, 14, 3); c.fillStyle = "#334155"; c.fillText(lab, lx + 20, py + 9 + i * 22); });
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif";
            c.fillText("the threshold line is drawn to the", lx, py + 112); c.fillText("same axis, divided by 2.7", lx, py + 126);
            if (S.res) {
              const now = S.res.trace[Math.min(S.res.trace.length - 1, Math.round(S.t / 0.004))];
              c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText("day " + S.t.toFixed(1), lx, py + 160);
              c.font = "11.5px -apple-system, sans-serif"; c.fillStyle = "#334155";
              c.fillText("branching " + (now[1] * 100).toFixed(0) + " %", lx, py + 180);
              c.fillText("lattice " + (D2M.lattice(now[1]) * 100).toFixed(0) + " %", lx, py + 196);
              c.fillText("threshold ×" + now[4].toFixed(2), lx, py + 212);
            }
          },
          readout: S => {
            if (!S.res) return "A naive T cell sits at branching " + (D2M.Bnaive * 100).toFixed(0) + " %, with a threshold of ×" + D2M.thresh(D2M.Bnaive).toFixed(2) + " relative to a cell with no lattice at all.";
            const naive = D2M.thresh(D2M.Bnaive), end = S.res.thresh;
            return "After six days the threshold is <b>×" + end.toFixed(2) + "</b>, against ×" + naive.toFixed(2) + " for a naive cell" +
              (S.ko ? " — <b>below</b> naive, because with no Mgat5 there is no lattice at all, which is the knockout phenotype: easier to trigger, and autoimmune in vivo."
                : S.il10 ? " — IL-10 pushed Mgat5 higher still, so the cell is less sensitive to antigen, as reported for CD8 T cells in chronic infection."
                  : ". The cell has made its own brake.");
          },
          note: "The directions are from the sources named above. The time constant of 1.2 days, the Hill coefficient of the lattice and the size of the threshold shift are a teaching scale, not measured values; the point is the shape of the loop, not the numbers." },
        quotes: [{ src: "papers/debousser2020.txt", text: "On the other hand, Mgat5 expression can be induced by the anti–inflammatory cytokine IL-10, decreasing antigen sensitivity of CD8+ T cells during chronic infection.", cite: "De Bousser et al. 2020" },
          { src: "papers/pereira2018.txt", text: "Furthermore the deficiency of the Mgat5 gene, that encodes for a Golgi branching enzyme N-acetylglucosaminyltransferase V (GnT-V) was shown to markedly increases TCR clustering and signaling at the immune synapse, resulting in a lower T cell activation threshold and increased incidence of autoimmune disease in vivo and in human", cite: "Pereira et al. 2018" }] },

      { h: "What the lattice also does to the co-receptors",
        p: ["The lattice does not only hold the TCR; it changes how much of several other receptors stays on the surface at all.",
          "De Bousser et al. 2020 report that removing complex N-glycans from CD25 by deleting Mgat1 cut its surface expression and retention, while raising branching had the opposite effect.",
          "The same paper reports that Mgat5-null T cells put less CTLA-4 on the surface after weak TCR stimulation, which means branching tunes the brakes as well as the accelerator, and is one reason the knockout phenotype is autoimmune rather than simply hyperactive."],
        quotes: [{ src: "papers/debousser2020.txt", text: "Abolishing complex and hybrid type N-glycosylation in favor of the oligomannose type on CD25 via Mgat1 deletion reduced surface expression and retention while upregulation of branching via GlcNac supplementation or Mgat5 overexpression had the opposite effect, by raising CD25 surface levels.", cite: "De Bousser et al. 2020" },
          { src: "papers/debousser2020.txt", text: "It was demonstrated that in Mgat5−/- T cells, the fractions of T cells expressing CTLA-4 on their cell surfaces, as well as the CTLA-4 expression levels are decreased following low levels of TCR stimulation while CD28 surface levels are comparable in Mgat5−/- vs WT T cells.", cite: "De Bousser et al. 2020" },
          { src: "papers/debousser2020.txt", text: "Furthermore, negative regulation of TCR signaling by β-1,6-GlcNAc-containing N-glycans promotes development of Th2 over Th1 responses, enhances Th2 polarization, and suggests a mechanism for the increased autoimmune disease susceptibility observed in Mgat5−/- mice.", cite: "De Bousser et al. 2020" }],
        box: { h: "Where this sits in this course", p: ["Section 2.1.4: the activated T cell is the state you image, and this page says what makes its coat different from the naive one.",
          "It is also the honest answer to “why measure glycans at all”: the glycome is downstream of signalling and upstream of the next signalling event, so it is a state variable, not a label."] } }
    ],
    numbers: [{ q: "A naive cell has branching at 25 % of maximum and an activated cell at 72 %. With a lattice that follows B³/(0.55³ + B³), what is the lattice occupancy of the activated cell, in per cent?", answer: 69, unit: "%", tol: 1.5, how: "0.72³ = 0.373 and 0.55³ = 0.166, so 0.373/(0.166 + 0.373) = 0.69. The naive cell sits at 0.0156/(0.166 + 0.0156) = 0.086, so an increase of less than threefold in branching raises the lattice eightfold: that is what the cube does." },
      { q: "If the glycan outputs relax with a time constant of 1.2 days, how many days does it take to cover 90 % of the distance to the new steady state?", answer: 2.76, unit: "days", tol: 0.1, how: "−τ ln(0.1) = 1.2 × 2.303 = 2.76 days. The coat lags the signal by days, which is why a glycan measurement reports the recent history of the cell rather than this minute." }],
    cases: [{ title: "a knockout that is easier to activate and worse off", story: "Mgat5-null T cells cluster their TCRs more readily, cross the activation threshold at lower antigen doses, and the mice develop autoimmune disease.",
      q: "Explain the chain from the missing enzyme to the disease, and say why “more sensitive” is not the same as “better”.",
      a: "No GnT-V means no β1-6 branch, so far less LacNAc, so galectins cannot build the lattice that holds receptors apart. TCRs cluster freely, the threshold falls, and weakly self-reactive cells that would have been ignored now respond, which is autoimmunity. It is not better because the threshold exists to separate self from non-self: the same cells also put less CTLA-4 on the surface after weak stimulation, so the brake is weaker exactly where it is most needed.", cite: "De Bousser et al. 2020; Pereira et al. 2018." }],
    words: [["Describe the branching loop in one sentence, with its sign.", "TCR signalling raises Mgat5 and therefore β1-6 branching, more branching means more LacNAc and a tighter galectin lattice, and a tighter lattice holds receptors apart so the next activation needs more antigen: a negative feedback loop built out of sugar."],
      ["Why does PNA binding mark an activated T cell?", "PNA binds the bare core 1 disaccharide Galβ1-3GalNAc. Resting cells cap it with α2-3 sialic acid, so PNA cannot bind; on activation the capping sialyltransferase activity falls, the disaccharide is exposed, and the lectin binds."]],
    next: "Next in the Theory section: <b>D5</b>, the same sialic acids read from the other side - as the brake an NK cell feels."
  });

  // ---------------------------------------------------------------- D5
  OL.theory({ id: "td5", refs: ["papers/rosenstock2021.txt", "papers/vanhoutum2021.txt"], title: "D5 · NK cells: self-recognition and escape",
    sub: "sialic acid as a second brake, and why it matters which cell you take it off",
    blurb: "An NK cell adds up activating and inhibitory signals, and sialic acid feeds the inhibitory side twice: as ligands on the target, and as cis ligands on the NK cell itself that mask its own Siglecs. Run a killing assay and take the sialic acid off one cell at a time.",
    refs: ["papers/rosenstock2021.txt", "papers/vanhoutum2021.txt", "essentials4/ch35.txt"],
    lead: ["The missing-self rule says an NK cell kills what has lost its HLA class I, because class I is the main inhibitory input.",
      "That leaves an obvious gap: a tumour that escapes CD8 T cells by losing class I should be an easy NK target, and often is not.",
      "Rosenstock and Kaufmann 2021 give the second brake: NK cells carry sialic acid-binding receptors, above all Siglec-7, which is expressed on a vast majority of NK cells and carries ITIM motifs, so a densely sialylated target inhibits killing even with no class I at all."],
    source: "Sources: Rosenstock and Kaufmann 2021; van Houtum et al. 2021; Essentials of Glycobiology 4th ed. ch. 35. Full citations under the page.",
    sections: [
      { h: "Two brakes, one sum",
        p: ["The NK cell does not decide by one receptor; it adds activating and inhibitory signals and fires when the sum crosses a threshold.",
          "Class I engages inhibitory receptors, and sialic acid on the target engages Siglec-7 and Siglec-9, which recruit phosphatases through their ITIM motifs just as class I receptors do.",
          "Because the two brakes are independent, a tumour needs only one of them: losing class I removes one, but hypersialylation supplies the other, which is why van Houtum et al. 2021 compare the Siglec-sialoglycan axis with PD-1 and PD-L1."],
        fig: { h: 300, cap: "The same NK cell meeting three targets. A healthy cell inhibits through class I; a class I-negative target would be killed; a hypersialylated class I-negative target is still inhibited, through Siglec-7. The second brake is made of sugar, and does not need class I at all.",
          draw: (c, W, H) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const cells = [["healthy cell", true, 0.3, "#0ea5e9", "inhibited: class I"],
              ["class I-negative", false, 0.2, "#16a34a", "killed: missing self"],
              ["class I-negative,\nhypersialylated", false, 1, "#dc2626", "inhibited: Siglec-7"]];
            cells.forEach(([lab, hla, sia, col, verdict], i) => {
              const x = 110 + i * 260, y = 150;
              c.fillStyle = "#f1f5f9"; c.strokeStyle = "#94a3b8"; c.lineWidth = 2;
              c.beginPath(); c.arc(x, y, 52, 0, 2 * Math.PI); c.fill(); c.stroke();
              if (hla) for (let k = 0; k < 4; k++) { const a = -2.2 + k * 0.45; const sx = x + Math.cos(a) * 52, sy = y + Math.sin(a) * 52;
                c.strokeStyle = "#0369a1"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a) * 14, sy + Math.sin(a) * 14); c.stroke();
                c.fillStyle = "#0369a1"; c.beginPath(); c.arc(sx + Math.cos(a) * 18, sy + Math.sin(a) * 18, 5, 0, 2 * Math.PI); c.fill(); }
              const nSia = Math.round(sia * 12);
              for (let k = 0; k < nSia; k++) { const a = -2.9 + k * (2.2 / Math.max(1, nSia - 1)); const sx = x + Math.cos(a) * 52, sy = y + Math.sin(a) * 52;
                c.strokeStyle = "#a54399"; c.lineWidth = 1.8; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a) * 12, sy + Math.sin(a) * 12); c.stroke();
                SNFG.symbol(c, sx + Math.cos(a) * 18, sy + Math.sin(a) * 18, "Neu5Ac", 8, { lw: 0.6 }); }
              c.fillStyle = "#334155"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "center";
              lab.split("\n").forEach((ln, j) => c.fillText(ln, x, y + 76 + j * 15));
              c.fillStyle = col; c.font = "bold 12px -apple-system, sans-serif"; c.fillText(verdict, x, y - 74);
            });
            c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center";
            c.fillText("blue sticks = HLA class I · purple diamonds = sialic acid (SNFG)", W / 2, H - 14);
          } },
        quotes: [{ src: "papers/rosenstock2021.txt", text: "Different NK cell receptors can bind sialic acids, leading to NK cell inhibition or activation.", cite: "Rosenstock and Kaufmann 2021" },
          { src: "papers/rosenstock2021.txt", text: "Siglec-7 (also termed CD328 or p75/AIRM1) is a type-1 membrane protein that is expressed on a vast majority of NK cells and a small number of CD8+ T cells and is also present at lower levels on granulocytes and monocytes.", cite: "Rosenstock and Kaufmann 2021" },
          { src: "papers/vanhoutum2021.txt", text: "The majority of Siglecs contains immune inhibitory motifs comparable to the immune checkpoint receptor PD-1.", cite: "van Houtum et al. 2021" },
          { src: "papers/vanhoutum2021.txt", text: "In the tumor microenvironment (TME), signaling through the Siglec-sialoglycan axis appears to be enhanced through multiple mechanisms favoring tumor immune evasion similar to the PD-1/PD-L1 signaling pathway.", cite: "van Houtum et al. 2021" }] },

      { h: "cis and trans: the NK cell masks its own receptor",
        p: ["Siglecs bind sialic acid wherever they find it, including on the very cell that carries them, and this changes what the receptor can still do.",
          "Rosenstock and Kaufmann 2021 state both halves: Siglecs bind in trans on other cells and in cis on the same cell, and those cis interactions may mask the surface and so inhibit ligand binding.",
          "This matters for every experiment with a sialidase, because the enzyme does not know whose sialic acid it is cutting: take it off the target and the brake is released, take it off the NK cell and you unmask its Siglecs instead."],
        quotes: [{ src: "papers/rosenstock2021.txt", text: "Siglecs bind sialic acid molecules on other cells (trans-interaction), but can also bind residues on the same cell (cis-interaction).", cite: "Rosenstock and Kaufmann 2021" },
          { src: "papers/rosenstock2021.txt", text: "These cis interactions might fulfill a masking function on the surface of the cell resulting in a potential inhibition of sialic acid ligand binding [].", cite: "Rosenstock and Kaufmann 2021" },
          { src: "papers/rosenstock2021.txt", text: "Treatment with a neuraminidase, an enzyme hydrolyzing the covalent bond between the sialic acid and the glycoconjugate, removes these cis ligands.", cite: "Rosenstock and Kaufmann 2021" },
          { src: "papers/rosenstock2021.txt", text: "Human NK cells express receptors that can bind sialic acids, but also have sialylated molecules on their surface, which both contribute significantly to NK cell function.", cite: "Rosenstock and Kaufmann 2021" }] },

      { h: "Run the killing assay and choose whose sialic acid to remove",
        p: ["The experiment below is the one that separates the two effects: the same sialidase, applied to one cell or the other or both.",
          "Removing it from the target destroys the trans ligands, so the Siglec brake disappears and killing goes up.",
          "Removing it from the NK cell only takes the mask off its own Siglecs, so the receptor becomes more available for the target's ligands, and killing goes <i>down</i> — the counterintuitive result that the cis and trans distinction predicts."],
        demo: { title: "The sialic acid brake, measured", lead: "Set the target's class I and sialic acid and the NK cell's Siglec-7, then run a four-hour killing assay. Then do it again with a sialidase on one cell, the other, or both.",
          h: 340, w: 920,
          state: { hla: 0.2, sia: 0.9, sig: 1.0, cis: true, where: "none", t: 0, run: false, traces: [] },
          controls: (S, redraw) => {
            const go = () => { const st = D5M.apply({ hla: S.hla, sia: S.sia, sig: S.sig, cis: S.cis }, S.where);
              const k = D5M.rate(st.hla, st.sia, st.sig, st.cis);
              S.traces.push({ k, label: S.where === "none" ? "no sialidase" : S.where === "target" ? "sialidase on the target" : S.where === "nk" ? "sialidase on the NK cell" : "sialidase on both", where: S.where });
              if (S.traces.length > 4) S.traces.shift();
              S.t = 0; S.run = true; redraw(); };
            const pick = (lab, w) => { const b = OL.h("button", { class: "btn", onclick: () => { S.where = w; redraw(); } }, lab); b.sync = St => { b.style.background = St.where === w ? "#1d4ed8" : ""; b.style.color = St.where === w ? "#fff" : ""; }; return b; };
            const cis = OL.h("button", { class: "btn", onclick: () => { S.cis = !S.cis; redraw(); } }, "cis ligands mask Siglec-7");
            cis.sync = St => { cis.style.background = St.cis ? "#15803d" : ""; cis.style.color = St.cis ? "#fff" : ""; };
            return [OL.slider("HLA class I on the target", 0, 1.2, 0.05, S.hla, v => { S.hla = v; redraw(); }),
              OL.slider("sialic acid on the target", 0, 1, 0.05, S.sia, v => { S.sia = v; redraw(); }),
              OL.slider("Siglec-7 on the NK cell", 0, 1.2, 0.05, S.sig, v => { S.sig = v; redraw(); }),
              cis, pick("no sialidase", "none"), pick("on the target", "target"), pick("on the NK cell", "nk"), pick("on both", "both"),
              OL.h("button", { class: "btn", onclick: go }, "▶ run 4 hours"),
              OL.h("button", { class: "btn", onclick: () => { S.traces = []; S.t = 0; S.run = false; redraw(); } }, "↺ clear")];
          },
          tick: (S, dt) => { if (S.run) { S.t += dt * 1.4; if (S.t >= 4) { S.t = 4; S.run = false; } } },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            // the balance, on the left
            const st = D5M.apply({ hla: S.hla, sia: S.sia, sig: S.sig, cis: S.cis }, S.where);
            const inh = D5M.inhib(st.hla, st.sia, st.sig, st.cis), k = D5M.rate(st.hla, st.sia, st.sig, st.cis);
            const bx = 24, bw = 230;
            c.fillStyle = "#334155"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("the sum the NK cell makes", bx, 22);
            const bar = (y, lab, v, mx, col) => {
              c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.fillText(lab, bx, y - 5);
              c.fillStyle = "#e2e8f0"; c.fillRect(bx, y, bw, 15); c.fillStyle = col; c.fillRect(bx, y, bw * Math.min(1, v / mx), 15);
              c.fillStyle = "#0f172a"; c.font = "bold 10.5px -apple-system, sans-serif"; c.fillText(v.toFixed(2), bx + bw + 6, y + 12);
            };
            bar(44, "activating signal", D5M.A0, 3.2, "#16a34a");
            bar(84, "inhibition from class I", D5M.wH * st.hla, 3.2, "#0369a1");
            bar(124, "inhibition from Siglec-7 × sialic acid", D5M.wS * D5M.effSiglec(st.sig, st.cis) * st.sia, 3.2, "#a54399");
            bar(164, "total inhibition", inh, 3.2, "#b91c1c");
            c.fillStyle = inh > D5M.A0 ? "#b91c1c" : "#15803d"; c.font = "bold 12.5px -apple-system, sans-serif";
            c.fillText(inh > D5M.A0 ? "inhibition wins: little killing" : "activation wins: the NK cell fires", bx, 206);
            c.fillStyle = "#334155"; c.font = "11.5px -apple-system, sans-serif";
            c.fillText("killing rate " + k.toFixed(3) + " per hour", bx, 228);
            if (st.cis !== S.cis || st.sia !== S.sia) { c.fillStyle = "#7c3aed"; c.fillText("sialidase applied: " + (S.where === "target" ? "target desialylated" : S.where === "nk" ? "NK cell unmasked" : "both"), bx, 248); }
            // the killing curves, on the right
            const px = 320, pw = W - px - 190, py = 40, ph = 220;
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(px, py, pw, ph);
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "center";
            for (let hh = 0; hh <= 4; hh++) { const x = px + hh / 4 * pw; c.fillText(String(hh), x, py + ph + 15); }
            c.fillText("hours", px + pw / 2, py + ph + 30);
            c.save(); c.translate(px - 52, py + ph / 2); c.rotate(-Math.PI / 2); c.fillText("targets killed", 0, 0); c.restore();
            c.textAlign = "right"; for (const f of [0, 0.5, 1]) c.fillText((f * 100) + " %", px - 6, py + ph - f * ph + 4);
            const COL = { none: "#334155", target: "#16a34a", nk: "#b91c1c", both: "#7c3aed" };
            S.traces.forEach((tr, i) => {
              const last = i === S.traces.length - 1, tEnd = last ? S.t : 4;
              c.strokeStyle = COL[tr.where]; c.lineWidth = last ? 2.6 : 1.6; c.globalAlpha = last ? 1 : 0.45;
              c.beginPath();
              for (let t = 0; t <= tEnd + 1e-9; t += 0.02) { const x = px + t / 4 * pw, y = py + ph - D5M.killed(tr.k, t) * ph; t ? c.lineTo(x, y) : c.moveTo(x, y); }
              c.stroke(); c.globalAlpha = 1;
            });
            const lx = px + pw + 16; c.textAlign = "left"; c.font = "11px -apple-system, sans-serif";
            S.traces.forEach((tr, i) => { c.fillStyle = COL[tr.where]; c.fillRect(lx, py + 6 + i * 30, 12, 3);
              c.fillStyle = "#334155"; c.fillText(tr.label, lx + 18, py + 11 + i * 30);
              c.fillStyle = "#64748b"; c.fillText((D5M.killed(tr.k, 4) * 100).toFixed(0) + " % at 4 h", lx + 18, py + 24 + i * 30); });
            if (!S.traces.length) { c.fillStyle = "#64748b"; c.textAlign = "center"; c.fillText("press run to add a curve", px + pw / 2, py + ph / 2); }
          },
          readout: S => {
            const base = D5M.rate(S.hla, S.sia, S.sig, S.cis);
            const tgt = D5M.rate(0, 0, S.sig, S.cis), nk = D5M.rate(S.hla, S.sia, S.sig, false);
            return "At 4 hours: no sialidase <b>" + (D5M.killed(base, 4) * 100).toFixed(0) + " %</b> · sialidase on the target <b>" + (D5M.killed(tgt, 4) * 100).toFixed(0) +
              " %</b> · sialidase on the NK cell alone <b>" + (D5M.killed(nk, 4) * 100).toFixed(0) + " %</b>. Unmasking the NK cell's own Siglecs without removing the target's ligands makes killing " +
              (nk < base ? "worse" : "no worse") + ", which is why the control matters.";
          },
          note: "A teaching model: the inhibitory sum, the weights and the sigmoid are assumptions chosen to show the structure of the decision. What comes from the sources is that Siglec-7 is inhibitory and ITIM-bearing, that it binds sialic acid in trans and in cis, and that cis ligands mask the receptor." },
        quotes: [{ src: "papers/rosenstock2021.txt", text: "Sialic acids can influence the interaction of NK cells with potential targets in several ways.", cite: "Rosenstock and Kaufmann 2021" },
          { src: "papers/rosenstock2021.txt", text: "Moreover, NK cells have sialic acids on their surface, which can regulate receptor abundance and activity.", cite: "Rosenstock and Kaufmann 2021" }],
        box: { h: "Where this sits in this course", p: ["Section 2.1.5, and the reason this course treats sialylation as a checkpoint rather than a decoration.",
          "The interactive module <b>I9</b> runs the same decision from the immunology side; this page is the glycan side, where the variable is how much sialic acid is on which cell."] } }
    ],
    numbers: [{ q: "A killing assay follows 1 − e^(−kt). If 55 % of targets are dead after 4 hours, what is k, per hour?", answer: 0.2, unit: "per hour", tol: 0.01, how: "1 − e^(−4k) = 0.55 gives e^(−4k) = 0.45, so k = −ln(0.45)/4 = 0.1996 per hour. Reading a rate out of an endpoint is the standard way these assays are quantified." },
      { q: "If cis ligands leave only 45 % of Siglec-7 free, by what factor does desialylating the NK cell alone raise the Siglec contribution to inhibition?", answer: 2.22, unit: "fold", tol: 0.05, how: "1/0.45 = 2.22. The target's ligands have not changed, so the same sialic acid now presses harder on the brake: the experiment that looks like it should help can hurt." }],
    cases: [{ title: "a sialidase experiment with the wrong control", story: "You treat a co-culture of NK cells and tumour cells with a soluble sialidase and see more killing. A reviewer asks whether the effect comes from the tumour cell or the NK cell.",
      q: "Design the two experiments that separate them, and say what you expect from each.",
      a: "Treat the tumour cells with sialidase, wash, then add untreated NK cells: killing should rise, because the trans ligands for Siglec-7 are gone. Then treat the NK cells, wash, and add untreated tumour cells: killing should fall or at best stay the same, because removing cis ligands unmasks Siglec-7 while the target still carries the ligands it reads. If the washed experiments both show an increase, the effect is not through the Siglec-sialoglycan axis and something else was desialylated.", cite: "Rosenstock and Kaufmann 2021." }],
    words: [["Why is losing MHC class I not enough for a tumour to be killed by NK cells?", "Because class I is only one of the inhibitory inputs. Dense sialylation engages Siglec-7 and Siglec-9, which carry ITIM motifs and recruit the same phosphatases, so a class I-negative but hypersialylated target still keeps the inhibitory sum above the activating one."],
      ["State the cis-trans problem in one sentence and why it matters for an experiment.", "A Siglec binds sialic acid on the target cell (trans) and on its own cell (cis), where the cis ligands mask the receptor; so a sialidase applied to the whole culture does two opposite things at once, and only treating one cell at a time tells you which effect you measured."]],
    next: "Next in the Theory section: <b>D6</b>, the glycans that decide where a leukocyte goes, and which protein has to carry them."
  });
})();
