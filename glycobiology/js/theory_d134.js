// Glycobiology Lab, Theory D1, D3, D4: immune cells and glycosylation - the part of the syllabus closest to immune glycobiology.
// Sources: De Bousser et al. 2020; Reily et al. 2019; Silva, Videira and Sackstein 2017; Pereira et al. 2018; Chang et al. 2016;
// Jung et al. 2021 and 2023; Rosenstock and Kaufmann 2021; Essentials of Glycobiology 4th ed. ch. 35, 41, 46, 48, 56.
// The models of this page, kept outside the page definitions so Builders/tests/test_d134.js can check them in node.
const GD = (() => {
  // D1: the lectin panel is a teaching model - each row is built from a determinant that a named source states for that
  // cell, and each column from the specificity that Essentials ch. 48 gives for that probe. It is not a measured atlas.
  const LEC = [
    { k: "ConA", what: "α-mannose on N-glycans", note: "every cell has N-glycans" },
    { k: "L-PHA", what: "β1-6 branched complex N-glycans (MGAT5)", note: "branching" },
    { k: "SNA", what: "α2-6 sialic acid", note: "the CD22 determinant" },
    { k: "MAL-II", what: "α2-3 sialic acid", note: "the sLeˣ precursor" },
    { k: "PNA", what: "unsialylated core 1 (Galβ1-3GalNAc)", note: "uncapped O-glycan" },
    { k: "AAL", what: "fucose", note: "α1-3 and core fucose" },
    { k: "anti-sLeˣ", what: "sialyl Lewis x (CD15s)", note: "the selectin determinant" },
    { k: "Siglec-7-Fc", what: "densely sialylated ligands", note: "the NK brake" }];
  const CELLS = [
    { k: "naive T cell", v: [1, 0, 0, 1, 0, 0, 0, 0], col: "#2563eb" },
    { k: "effector T cell", v: [1, 1, 1, 0, 1, 0, 1, 0], col: "#1d4ed8" },
    { k: "B cell", v: [1, 0, 1, 0, 0, 0, 0, 0], col: "#7c3aed" },
    { k: "monocyte", v: [1, 0, 0, 1, 0, 1, 1, 0], col: "#ea580c" },
    { k: "neutrophil", v: [1, 0, 0, 1, 0, 1, 1, 0], col: "#dc2626" },
    { k: "tumour cell", v: [1, 1, 1, 0, 1, 1, 0, 1], col: "#15803d" }];
  const groupsOf = pick => {                       // how many cell types the chosen panel can still tell apart
    const m = new Map();
    CELLS.forEach((c, i) => { const key = pick.map(j => c.v[j]).join(""); m.set(key, (m.get(key) || []).concat(i)); });
    return [...m.values()];
  };

  // D3: the touch-down model. Structural numbers from Chang et al. 2016 (14 nm span, 21.6 nm CD45) and the pre-exclusion
  // from Jung et al. 2021; D, the 3 nm compression scale and the kinase/phosphatase rates are stated assumptions.
  const D3M = {
    D: 0.1e6, hCD45: 21.6, span: 14, lam: 3, kK: 10, kP: 60, thr: 0.5, preLevel: 0.15,
    tau: r => (r * r) / (4 * D3M.D),                               // time to clear a contact disc of radius r (s)
    gap: bulk => D3M.span + bulk,                                  // a bulky glycocalyx props the membranes apart
    cInf: bulk => { const g = D3M.gap(bulk); return g >= D3M.hCD45 ? 1 : Math.exp(-(D3M.hCD45 - g) / D3M.lam); },
    Pinf: c => D3M.kK / (D3M.kK + D3M.kP * c),                      // steady phosphorylation at a fixed CD45 occupancy
    // one touch-down, integrated: returns the peak phosphorylation reached before the microvillus lifts off
    touch: ({ r = 150, bulk = 0, dwell = 0.35, pre = true, dt = 1e-4 }) => {
      const tau = D3M.tau(r), cInf = D3M.cInf(bulk);
      let c = pre ? D3M.preLevel : 1, P = 0, peak = 0;
      for (let t = 0; t < dwell; t += dt) {
        c += (cInf - c) * Math.min(1, dt / tau);
        P += (D3M.kK * (1 - P) - D3M.kP * c * P) * dt;
        peak = Math.max(peak, P);
      }
      return { peak, triggered: peak >= D3M.thr, tau, cInf };
    }
  };

  // D4: the Fc glycoform rules. The directions are from the sources; the sizes are a stated teaching scale.
  const D4M = {
    legal: S => S.sia <= S.gal && !(S.fuc && S.bis),                // sialic acid needs galactose; GnT-III blocks FUT8
    name: S => "G" + S.gal + (S.sia ? "S" + S.sia : "") + (S.bis ? "B" : "") + (S.fuc ? "F" : ""),
    adcc: S => (S.fuc ? 1 : 8) * (S.sia ? 0.9 : 1),
    cdc: S => (S.gal === 2 ? 2 : S.gal === 1 ? 1.4 : 1) * (S.sia ? 0.4 : 1),
    anti: S => (S.sia ? 2 + S.sia : 0.6) * (S.gal === 0 ? 0.4 : 1)
  };

  const api = { LEC, CELLS, groupsOf, D3M, D4M };
  if (typeof module !== "undefined") module.exports = api;
  return api;
})();

if (typeof OL !== "undefined") (() => {
  const { LEC, CELLS, groupsOf, D3M, D4M } = GD;

  // ---------------------------------------------------------------- D1 - the glycome of each immune cell
  OL.theory({ id: "td1", refs: ["papers/debousser2020.txt", "essentials4/ch35.txt", "essentials4/ch41.txt", "essentials4/ch48.txt", "papers/silva2017.txt", "papers/reily2019.txt"], title: "D1 · The glycome of each immune cell",
    sub: "every immune cell wears a different sugar coat, and a panel of lectins is how you read it",
    blurb: "Same genome, different coat: which glycans sit on a naive T cell, an effector T cell, a B cell, a monocyte and a neutrophil, which lectin reads which determinant, and how many cell types a given panel can actually separate.",
    refs: ["papers/debousser2020.txt", "papers/reily2019.txt", "papers/silva2017.txt", "essentials4/ch48.txt", "essentials4/ch35.txt", "essentials4/ch41.txt"],
    lead: ["Every immune cell carries the same glycosyltransferase genes, so the differences between their surfaces come from which of those genes are switched on.",
      "De Bousser et al. 2020 put it as a rule: glycosyltransferase expression is controlled in a cell-type specific way and changes with development, differentiation and activation, so the glycome is a readout of cell state rather than a fixed label.",
      "That is exactly why a lectin panel works at all, and it is the assumption underneath glycan atlassing: if two cells differ in state, their coats differ, and a probe that reads one determinant can tell them apart."],
    source: "Sources: De Bousser et al. 2020; Reily et al. 2019; Silva, Videira and Sackstein 2017; Essentials of Glycobiology 4th ed. ch. 35, 41 and 48. Full citations under the page.",
    sections: [
      { h: "The coat follows the cell state, not the cell type alone",
        p: ["The glycome is made by enzymes, and enzyme levels move, so the same T cell has a different coat before and after it meets antigen.",
          "This is the single most useful idea in Part D, because it turns a sugar measurement into a measurement of what a cell is doing.",
          "A concrete case: effector CD8 T cells bind the peanut lectin PNA more strongly than naive ones, which means their core 1 O-glycans have lost the α2-3 sialic acid cap, so one probe reports an activation state (De Bousser et al. 2020)."],
        quotes: [{ src: "papers/debousser2020.txt", text: "The expression of these glycosyltransferases is often highly regulated in a cell-type specific manner that changes during development, differentiation and activation, implying that changes in the glycome can occur in response to environmental and genetic stimuli.", cite: "De Bousser et al. 2020" },
          { src: "papers/debousser2020.txt", text: "Effector CD8+ T cells have increased binding to PNA, indicating lowered capping of core 1 O-glycans with α-2,3-linked sialic acids.", cite: "De Bousser et al. 2020" },
          { src: "papers/debousser2020.txt", text: "Sialylation provides steric hindrance for ligand binding, diminishing receptor potency and decreasing signaling ability; reflected by low CCR7 sialylation on recirculating T cells and high CCR7 sialylation on activated T cells", cite: "De Bousser et al. 2020" }] },

      { h: "The readers are cell-restricted too",
        p: ["It is not only the sugars that differ between immune cells; so do the lectins that read them, and the pairing of a restricted reader with a restricted ligand is how specificity is built.",
          "Siglecs are the clearest case: Essentials ch. 35 states that they appear on single or related cell types, and that these patterns are thought to reflect cell-specific functions.",
          "So CD22 on B cells reading α2-6 sialic acid, Siglec-7 on NK cells reading dense sialylation, and the selectins on endothelium reading sialyl Lewis x are three separate conversations happening on three separate cell pairs."],
        list: [["Siglecs (I-type lectins)", "sialic acid readers, each on one cell type or a few: CD22 on B cells (α2-6), Siglec-7 and -9 on NK cells and myeloid cells, CD169/sialoadhesin on macrophages."],
          ["C-type lectins", "calcium-dependent: the selectins on endothelium and leukocytes reading sialyl Lewis x, DC-SIGN on antigen-presenting cells, the mannose receptor."],
          ["Galectins", "soluble β-galactoside readers, cross-linking LacNAc on many receptors at once into a lattice (module G5)."]],
        quotes: [{ src: "essentials4/ch35.txt", text: "Siglecs show restricted patterns of expression in single or related cell types", cite: "Essentials ch. 35" },
          { src: "essentials4/ch35.txt", text: "These cell type–restricted expression patterns are thought to reflect discrete, cell-specific functions mediated by each of these Siglecs.", cite: "Essentials ch. 35" },
          { src: "essentials4/ch35.txt", text: "With recombinant CD22, abrogation of cell adhesive interactions by sialidase treatment led to the discovery that it was a Sia-binding lectin, with a high degree of specificity for α2-6-linked Sias.", cite: "Essentials ch. 35" },
          { src: "essentials4/ch41.txt", text: "Galectins (Chapter 36) play key roles in immune cell activation and function, as do C-type lectins such as dendritic cell–specific intercellular adhesion molecule-3-grabbing nonintegrin (DC-SIGN) on antigen-presenting cells (Chapter 34).", cite: "Essentials ch. 41" }] },

      { h: "Build a lectin panel and see what it can separate",
        p: ["A panel is only as good as the differences it reads, so the useful question is not “which lectins exist” but “how many cell types can this set of lectins still tell apart”.",
          "Each probe below reads one determinant, with the specificity taken from Essentials ch. 48: ConA reads α-mannose on N-glycans, L-PHA the β1-6 branch made by MGAT5, E-PHA the bisecting GlcNAc made by MGAT3, SNA α2-6 and MAL α2-3 sialic acid, and PNA the unsialylated core 1 disaccharide.",
          "Add probes one at a time and watch the number of separable groups: it rises fast at first and then stops, and where it stops is the interesting part."],
        demo: { title: "Pick your lectin panel", lead: "Click probes to add them. The grid shows which cells each probe binds; cells that give the same pattern cannot be told apart by that panel.",
          h: 330, state: { pick: [1, 2] },
          controls: (S, redraw) => {
            const btns = LEC.map((L, j) => {
              const b = OL.h("button", { class: "btn", onclick: () => { const i = S.pick.indexOf(j); if (i < 0) S.pick.push(j); else S.pick.splice(i, 1); S.pick.sort((a, b2) => a - b2); redraw(); } }, L.k);
              b.sync = St => { b.style.background = St.pick.includes(j) ? "#1d4ed8" : ""; b.style.color = St.pick.includes(j) ? "#fff" : ""; };
              return b;
            });
            return btns.concat([OL.h("button", { class: "btn", onclick: () => { S.pick = []; redraw(); } }, "↺ none")]);
          },
          draw: (c, W, H, S) => {
            const x0 = 180, colw = Math.min(86, (W - x0 - 30) / Math.max(1, S.pick.length)), y0 = 56, rowh = 38;
            c.font = "12px -apple-system, sans-serif";
            if (!S.pick.length) { c.fillStyle = "#64748b"; c.textAlign = "center"; c.fillText("no probe chosen - every cell looks the same", W / 2, 150); return; }
            const gs = groupsOf(S.pick);
            c.textAlign = "center"; c.fillStyle = "#334155"; c.font = "bold 12px -apple-system, sans-serif";
            S.pick.forEach((j, n) => { c.save(); c.translate(x0 + n * colw + colw / 2, y0 - 12); c.fillText(LEC[j].k, 0, 0); c.restore(); });
            CELLS.forEach((cell, i) => {
              const y = y0 + i * rowh;
              const gi = gs.findIndex(g => g.includes(i)), alone = gs[gi].length === 1;
              c.fillStyle = alone ? "#f0fdf4" : "#fef2f2"; c.fillRect(x0 - 172, y - 2, 172 + S.pick.length * colw, rowh - 6);
              c.textAlign = "right"; c.font = "12.5px -apple-system, sans-serif"; c.fillStyle = cell.col; c.fillText(cell.k, x0 - 14, y + 18);
              c.textAlign = "center";
              S.pick.forEach((j, n) => {
                const cx = x0 + n * colw + colw / 2, cy = y + 13;
                c.beginPath(); c.arc(cx, cy, 11, 0, 2 * Math.PI);
                if (cell.v[j]) { c.fillStyle = cell.col; c.fill(); } else { c.strokeStyle = "#cbd5e1"; c.lineWidth = 1.5; c.stroke(); }
              });
            });
            c.textAlign = "left"; c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#64748b";
            c.fillText("filled = the probe binds · green row = this cell is unique in the panel · red row = it shares its pattern with another", 8, H - 12);
            c.fillStyle = "#334155"; c.fillText(LEC[S.pick[S.pick.length - 1]].k + ": " + LEC[S.pick[S.pick.length - 1]].what, 8, 24);
          },
          readout: S => {
            if (!S.pick.length) return "<b>1</b> group of 6 cells: nothing is separated.";
            const gs = groupsOf(S.pick), clash = gs.filter(g => g.length > 1).map(g => g.map(i => CELLS[i].k).join(" = "));
            return "<b>" + gs.length + " of 6</b> cell types separated with " + S.pick.length + " probe" + (S.pick.length > 1 ? "s" : "") +
              (clash.length ? ". Still identical: " + clash.join("; ") + "." : ". Every cell has its own pattern.");
          },
          note: "The rows are built from determinants a named source states for that cell (De Bousser 2020 for T cells, Essentials ch. 35 for CD22 and the Siglecs, Silva, Videira and Sackstein 2017 for monocyte selectin ligands), and the columns from the specificities in Essentials ch. 48. It is a teaching model, not a measured glycan atlas." },
        quotes: [{ src: "essentials4/ch48.txt", text: "For example, concanavalin A (ConA) is an α-mannose/α-glucose-binding lectin that recognizes N-glycans and is not known to bind common O-glycans on animal cell glycoproteins.", cite: "Essentials ch. 48" },
          { src: "essentials4/ch48.txt", text: "L-PHA binds to certain branched, complex-type N-glycans containing the pentasaccharide sequence Galβ1-4GlcNAcβ1-2(Galβ1-4GlcNAcβ1-6)Manα1-R", cite: "Essentials ch. 48" },
          { src: "essentials4/ch48.txt", text: "L-PHA binding is dramatically decreased in mice genetically null for the branching β1-6 N-acetylglucosaminyltransferase (MGAT5 and -5B) (Chapter 9).", cite: "Essentials ch. 48" },
          { src: "essentials4/ch48.txt", text: "their products have been measured with MAL (which binds to the α2-3-sialylated product) or SNA (which binds to the α2-6-sialylated product)", cite: "Essentials ch. 48" },
          { src: "essentials4/ch48.txt", text: "For example, the lectin PNA, which binds to nonsialylated Galβ1-3GalNAcα1-Ser/Thr in O-glycans, can be used to measure bacterial sialidases by agglutination of treated erythrocytes.", cite: "Essentials ch. 48" }] },

      { h: "Where a lectin panel runs out",
        p: ["The demo has a deliberate dead end: the monocyte and the neutrophil give the same pattern whatever lectins you add, because they both carry sialyl Lewis x on α2-3-sialylated, α1-3-fucosylated lactosamine.",
          "The real difference between them is not the terminal tetrasaccharide but which protein carries it, which is the whole subject of Silva, Videira and Sackstein 2017 on E-selectin ligands of human monocytes and dendritic cells.",
          "So the fix is not another lectin: it is an antibody against the carrier (PSGL-1, CD44, CD43) read together with the lectin, which is exactly the two-colour logic your DNA-PAINT panel uses."],
        quotes: [{ src: "papers/silva2017.txt", text: "The terminal tetrasaccharide known as sialyl Lewis X (sLex—Siaα2-3Galβ1-4(Fucα1-3)GlcNAc) is the prototypical E-selectin-binding determinant", cite: "Silva, Videira and Sackstein 2017" },
          { src: "papers/silva2017.txt", text: "Thus, insights into the structural and functional properties of the E-selectin ligands expressed by different monocyte and DC populations is key to understanding the biology of protective immunity and the pathobiology of several acute and chronic inflammatory diseases.", cite: "Silva, Videira and Sackstein 2017" },
          { src: "papers/reily2019.txt", text: "Below, we present several examples to illustrate various biological roles of glycans and glycan-recognizing molecules in B cell and T cell biology, including immunoglobulin effector functions.", cite: "Reily et al. 2019" }],
        box: { h: "Where this sits in this course", p: ["This is the cell-identity half of section 2.1.4: which glycans mark which immune cell, and which probe reads each one.",
          "It is the reasoning behind every panel choice in the glycan atlassing paper (Nat Nanotechnol 2026), and it sets up <b>D3</b> (what those glycans do at the T-cell contact) and <b>D4</b> (what they do on an antibody)."] } }
    ],
    numbers: [{ q: "A panel of n lectins scored only as binds or does not bind gives how many possible patterns, for n = 4?", answer: 16, unit: "patterns", tol: 0.01, how: "2⁴ = 16. Six cell types need only three bits in principle, so when four probes still cannot separate them, the problem is not the number of probes but that they read overlapping determinants." },
      { q: "In the panel above, how many of the eight probes bind every one of the six cells and therefore separate nothing? (count them)", answer: 1, unit: "probe", tol: 0.01, how: "Only ConA, because every cell makes N-glycans with α-mannose in the core. A probe that binds everything is a positive control, not a discriminator." }],
    cases: [{ title: "a panel that cannot see what you need", story: "You stain a mixed leukocyte preparation with SNA, MAL-II and AAL and find two populations, but your flow data say there should be three: naive T cells, monocytes and neutrophils.",
      q: "Which two are merged, why, and what would you add?",
      a: "Monocytes and neutrophils are merged: both carry α2-3 sialic acid and α1-3 fucose as part of sialyl Lewis x, so MAL-II and AAL give the same answer on both, and neither carries α2-6 sialic acid in this model. No further lectin separates them, because the determinant really is shared; the difference is in the carrier protein, which Silva, Videira and Sackstein 2017 review for monocytes and dendritic cells. Add an antibody against a carrier (PSGL-1 or CD44) or a cell-identity marker (CD14, CD16) and read it together with the lectin.", cite: "Silva, Videira and Sackstein 2017; Essentials of Glycobiology 4th ed. ch. 48." }],
    words: [["Why is a glycan a readout of cell state rather than a fixed cell-type label?", "Because glycans are made by enzymes, not copied from a template, and glycosyltransferase expression is regulated by cell type, development, differentiation and activation. A T cell before and after activation has different branching, different sialylation and different PNA binding, with no change in its genome."],
      ["A colleague asks why you need antibodies at all if you have lectins. Answer in two sentences.", "A lectin reads a determinant, not a molecule: the same sialyl Lewis x sits on several carrier proteins and on several cell types, so lectin signal alone cannot say what carried it. Pairing a lectin with an antibody against the carrier turns a determinant measurement into a molecular one, which is what makes the two-colour panel informative."]],
    next: "Next in the Theory section: <b>D3</b>, what these glycans do where it matters most for you - at the contact between a T cell and the cell it is reading."
  });

  // ---------------------------------------------------------------- D3 - the T-cell surface and the synapse
  OL.theory({ id: "td3", refs: ["papers/jung2021.txt", "papers/jung2023.txt", "papers/chang2016.txt", "papers/pereira2018.txt", "papers/debousser2020.txt"], title: "D3 · The T-cell surface and the synapse",
    sub: "the contact is sorted by height before it is sorted by affinity, and the surface is already arranged before antigen arrives",
    blurb: "Youras a page you can play with: CD45 pre-excluded from microvillus tips, exclusion by size when a contact forms, a touch-down simulation where the signal builds while the phosphatase leaves, and the branching that sets the threshold.",
    refs: ["papers/jung2021.txt", "papers/jung2023.txt", "papers/chang2016.txt", "papers/pereira2018.txt", "papers/debousser2020.txt"],
    lead: ["A T cell does not meet an antigen-presenting cell with a flat, randomly mixed surface; it meets it with microvilli whose tips are already sorted.",
      "Jung et al. 2021 showed with expansion super-resolution microscopy that CD45, the phosphatase that holds T-cell signalling down, is mostly missing from the tips of microvilli before any antigen is seen, so the brake is already off at the place that touches first.",
      "That turns the old order on its head: in the classical kinetic-segregation picture the contact sorts the molecules, and in this picture the molecules are sorted first and the contact only has to happen."],
    source: "Sources: Jung et al. 2021 and 2023; Chang et al. 2016; Pereira et al. 2018; De Bousser et al. 2020. Full citations under the page.",
    sections: [
      { h: "The surface is organised before anything binds",
        p: ["Pre-organisation means a receptor sits in a nanoscale cluster, or is kept out of one, in the resting cell, with no ligand involved.",
          "Jung 2023 make the argument that this arrangement is set by the physical properties of the membrane and the protein rather than by signalling, so it is a starting condition rather than a result.",
          "The concrete number from Jung et al. 2021 is that pre-exclusion of CD45 from the tips survives when the extracellular domain is removed but is lost when cholesterol is depleted or when CD45's transmembrane domain is lengthened, which says the sorting is done by the membrane, not by the big sugar-covered ectodomain."],
        fig: { h: 300, cap: "A T-cell microvillus before it meets anything. CD45 (red) sits on the shaft and is largely absent from the tip; the TCR and the small adhesion molecules are at the tip. The contact a microvillus makes is only about 100 to 300 nm across, which is why the arrangement at the tip, not the average over the cell, decides what happens first.",
          draw: (c, W, H) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const bx = W / 2, base = H - 50;
            c.fillStyle = "#fde68a"; c.beginPath(); c.moveTo(bx - 260, base); c.lineTo(bx + 260, base); c.lineTo(bx + 260, base + 26); c.lineTo(bx - 260, base + 26); c.closePath(); c.fill();
            c.strokeStyle = "#a16207"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(bx - 260, base);
            c.lineTo(bx - 46, base); c.quadraticCurveTo(bx - 40, base - 150, bx - 22, base - 196); c.quadraticCurveTo(bx, base - 222, bx + 22, base - 196);
            c.quadraticCurveTo(bx + 40, base - 150, bx + 46, base); c.lineTo(bx + 260, base); c.stroke();
            c.fillStyle = "#92400e"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("T-cell plasma membrane", bx - 258, base + 42);
            const put = (x, y, col, r) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r || 6, 0, 2 * Math.PI); c.fill(); };
            for (const [x, y] of [[bx - 150, base - 10], [bx - 110, base - 12], [bx - 70, base - 20], [bx - 52, base - 70], [bx - 46, base - 120], [bx + 48, base - 110], [bx + 54, base - 60], [bx + 72, base - 18], [bx + 120, base - 10], [bx + 180, base - 12]]) {
              c.strokeStyle = "#dc2626"; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y + 6); c.lineTo(x, y - 36); c.stroke(); put(x, y - 40, "#dc2626", 7);
            }
            for (const x of [bx - 20, bx + 4, bx + 24]) { c.strokeStyle = "#2563eb"; c.lineWidth = 3; c.beginPath(); c.moveTo(x, base - 195); c.lineTo(x, base - 218); c.stroke(); put(x, base - 222, "#2563eb", 7); }
            c.strokeStyle = "#7c3aed"; c.lineWidth = 3; c.beginPath(); c.moveTo(bx - 40, base - 176); c.lineTo(bx - 44, base - 198); c.stroke(); put(bx - 45, base - 202, "#7c3aed", 6);
            c.font = "12px -apple-system, sans-serif"; c.textAlign = "center";
            c.fillStyle = "#2563eb"; c.fillText("TCR at the tip", bx + 2, base - 240);
            c.fillStyle = "#dc2626"; c.textAlign = "left"; c.fillText("CD45 on the shaft and the cell body", bx + 90, base - 70);
            c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.fillText("tip contact ≈ 100-300 nm across", bx + 90, base - 52);
            c.strokeStyle = "#94a3b8"; c.lineWidth = 1; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(bx - 70, base - 206); c.lineTo(bx + 70, base - 206); c.stroke(); c.setLineDash([]);
          } },
        quotes: [{ src: "papers/jung2021.txt", text: "Here, we use expansion super-resolution microscopy to reveal that CD45 is mostly pre-excluded from the tips of microvilli (MV) on primary T cells prior to antigen encounter.", cite: "Jung et al. 2021" },
          { src: "papers/jung2021.txt", text: "This pre-exclusion is diminished by depleting cholesterol or by engineering the transmembrane domain of CD45 to increase its membrane integration length, but is independent of the CD45 extracellular domain.", cite: "Jung et al. 2021" },
          { src: "papers/jung2021.txt", text: "We propose that the scarcity of CD45 phosphatase activity at the tips of MV enables or facilitates TCR triggering from brief T cell-APC contacts before formation of a stable IS, and that these MV-mediated contacts represent the earliest step in the initiation of a T cell adaptive immune response.", cite: "Jung et al. 2021" },
          { src: "papers/jung2023.txt", text: "Receptor pre-organization is established and maintained in the naïve or resting T cell state and is, therefore, more likely to be controlled by the intrinsic physical properties of the plasma membrane or protein itself, rather than by the outcome of specific signaling events triggered by receptor-ligand interactions.", cite: "Jung 2023" }] },

      { h: "Exclusion by size, with the real heights",
        p: ["When a TCR binds peptide-MHC, it fixes the gap between the two membranes at about 14 nm, and anything taller than that gap has to leave or the contact cannot close.",
          "CD45's short isoform measures about 216 Å from end to end (Chang et al. 2016), which is 21.6 nm, so it is some 8 nm too tall, and because its domains are rigid it is pushed out rather than squashed.",
          "The force of the Chang result is that this is enough on its own: contacts made with CD2 and CD48, with no TCR ligand anywhere, already excluded CD45 and already started signalling."],
        quotes: [{ src: "papers/chang2016.txt", text: "At ~216 Å from N- to C-terminus the CD45R0 ECD is smaller than suggested by rotary-shadowing experiments but matches predictions based on domain assignments.", cite: "Chang et al. 2016" },
          { src: "papers/chang2016.txt", text: "Contacts formed rapidly and were characterized by the accumulation of fluorescently labeled CD2 under the cell and, invariably, CD45 exclusion", cite: "Chang et al. 2016" },
          { src: "papers/chang2016.txt", text: "There is also large-scale CD45 exclusion during immunological synapse formation, but this is too late to impact early signaling.", cite: "Chang et al. 2016" }] },

      { h: "Touch down with a microvillus and watch the signal build",
        p: ["Put the two ideas together and you get a race: a microvillus touches for a short time, CD45 has to diffuse out of the contact disc, and phosphorylation only accumulates while the phosphatase is gone.",
          "Clearing a disc of radius r by diffusion takes about r²/(4D), so a small contact clears in milliseconds and a large one does not clear within a brief touch, and pre-exclusion removes that delay altogether.",
          "A bulky glycocalyx works the other way: it props the two membranes further apart, the gap grows towards CD45's own height, and the exclusion that drives the whole thing disappears."],
        demo: { title: "Touch down, hold, and see whether the cell triggers", lead: "Set the contact size, how bulky the glycocalyx is and how long the microvillus stays down, then press touch down. The left panel is the contact; the right panel is the phosphorylation building up while CD45 is out.",
          h: 340, w: 920,
          state: { r: 150, bulk: 0, dwell: 0.35, pre: true, t: 0, phase: "idle", P: 0, cd45: 1, trace: [], runs: 0, hits: 0 },
          controls: (S, redraw) => {
            const btn = OL.h("button", { class: "btn", onclick: () => { S.phase = "down"; S.t = 0; S.P = 0; S.trace = []; S.cd45 = S.pre ? D3M.preLevel : 1; S.runs++; redraw(); } }, "▶ touch down");
            const pre = OL.h("button", { class: "btn", onclick: () => { S.pre = !S.pre; redraw(); } }, "CD45 pre-excluded at the tip");
            pre.sync = St => { pre.style.background = St.pre ? "#15803d" : ""; pre.style.color = St.pre ? "#fff" : ""; };
            return [OL.slider("contact radius (nm)", 50, 500, 10, S.r, v => { S.r = v; redraw(); }),
              OL.slider("extra glycocalyx height (nm)", 0, 14, 0.5, S.bulk, v => { S.bulk = v; redraw(); }),
              OL.slider("how long it stays down (s)", 0.05, 2, 0.05, S.dwell, v => { S.dwell = v; redraw(); }),
              pre, btn, OL.h("button", { class: "btn", onclick: () => { S.trace = []; S.phase = "idle"; S.P = 0; S.cd45 = 1; S.runs = 0; S.hits = 0; redraw(); } }, "↺ clear")];
          },
          tick: (S, dt) => {
            if (S.phase === "idle") return;
            const tau = D3M.tau(S.r), cInf = D3M.cInf(S.bulk);
            S.t += dt;
            if (S.phase === "down") {
              S.cd45 += (cInf - S.cd45) * Math.min(1, dt / tau);
              S.P += (D3M.kK * (1 - S.P) - D3M.kP * S.cd45 * S.P) * dt;
              S.trace.push([S.t, Math.max(0, Math.min(1, S.P)), S.cd45]);
              if (S.t >= S.dwell) { S.phase = "up"; if (S.P >= D3M.thr) S.hits++; }
            } else { S.cd45 += (1 - S.cd45) * Math.min(1, dt / tau); S.P += (-D3M.kP * S.cd45 * S.P) * dt; S.trace.push([S.t, Math.max(0, S.P), S.cd45]); if (S.t > S.dwell + 0.5) S.phase = "idle"; }
          },
          draw: (c, W, H, S) => {
            const gap = D3M.gap(S.bulk), hCD45 = D3M.hCD45;
            // left: the contact in cross-section
            const bx = 30, bw = 380, base = 250, sc = 5.2;
            c.fillStyle = "#fde68a"; c.fillRect(bx, base, bw, 18); c.strokeStyle = "#a16207"; c.lineWidth = 2; c.beginPath(); c.moveTo(bx, base); c.lineTo(bx + bw, base); c.stroke();
            c.fillStyle = "#92400e"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("antigen-presenting cell", bx + 4, base + 14);
            if (S.bulk > 0.2) { c.fillStyle = "rgba(21,128,61,0.16)"; c.fillRect(bx, base - S.bulk * sc, bw, S.bulk * sc); c.fillStyle = "#15803d"; c.fillText("bulky glycocalyx +" + S.bulk.toFixed(1) + " nm", bx + bw - 182, base - S.bulk * sc - 4); }
            // the T cell: a body membrane with one microvillus, which comes down to touch
            const touching = S.phase === "down", cx = bx + bw / 2, bodyY = 74;
            const tip = base - gap * sc - (touching ? 0 : 56), halfw = Math.max(18, Math.min(126, S.r * 0.3));
            const skin = () => { c.beginPath(); c.moveTo(bx, bodyY); c.lineTo(cx - halfw - 46, bodyY);
              c.quadraticCurveTo(cx - halfw - 12, bodyY + 10, cx - halfw, tip);
              c.lineTo(cx + halfw, tip);
              c.quadraticCurveTo(cx + halfw + 12, bodyY + 10, cx + halfw + 46, bodyY);
              c.lineTo(bx + bw, bodyY); };
            skin(); c.lineTo(bx + bw, 8); c.lineTo(bx, 8); c.closePath(); c.fillStyle = "#eef2f7"; c.fill();
            skin(); c.strokeStyle = "#0f172a"; c.lineWidth = 2.5; c.stroke();
            c.fillStyle = "#0f172a"; c.font = "11px -apple-system, sans-serif"; c.fillText("T cell, with one microvillus", bx + 6, bodyY - 8);
            // the TCR reaches down from the tip and fixes the gap
            for (let i = 0; i < 3; i++) { const x = cx - 22 + i * 22; c.strokeStyle = touching ? "#2563eb" : "#93c5fd"; c.lineWidth = 3; c.beginPath(); c.moveTo(x, tip); c.lineTo(x, tip + gap * sc); c.stroke(); c.fillStyle = touching ? "#2563eb" : "#93c5fd"; c.beginPath(); c.arc(x, tip + gap * sc, 5, 0, 2 * Math.PI); c.fill(); }
            if (!touching) { c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("press touch down", cx, tip + gap * sc + 26); c.textAlign = "left"; }
            // CD45 hangs from the T-cell membrane: plenty of room outside, no room inside the contact
            const cd45 = (x, yTop, inContact) => {
              const want = yTop + hCD45 * sc, stop = inContact ? Math.min(want, base) : want;
              c.strokeStyle = "#dc2626"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, yTop); c.lineTo(x, stop); c.stroke();
              c.fillStyle = "#dc2626"; c.beginPath(); c.arc(x, stop, 5, 0, 2 * Math.PI); c.fill();
              if (inContact && want > base) { c.setLineDash([3, 3]); c.strokeStyle = "rgba(220,38,38,0.45)"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, base); c.lineTo(x, want); c.stroke(); c.setLineDash([]); }
            };
            const nIn = touching ? Math.round(S.cd45 * 3) : 0;
            for (let i = 0; i < nIn; i++) cd45(cx - 30 + i * 30, tip, true);
            for (let i = 0; i < 6; i++) cd45(bx + 24 + (i < 3 ? i * 36 : bw - 128 + (i - 3) * 36), bodyY, false);
            if (nIn && gap < hCD45) { c.fillStyle = "#b91c1c"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("too tall for the gap", cx, base + 34); c.textAlign = "left"; }
            c.fillStyle = "#334155"; c.font = "11.5px -apple-system, sans-serif"; c.fillText("gap " + gap.toFixed(1) + " nm · CD45 is 21.6 nm", bx + 4, 20);
            c.fillStyle = gap >= hCD45 ? "#b91c1c" : "#15803d"; c.fillText(gap >= hCD45 ? "the gap is as tall as CD45: no exclusion" : "CD45 is " + (hCD45 - gap).toFixed(1) + " nm too tall: it is pushed out", bx + 4, 36);
            // right: the trace
            const px = 470, pw = W - px - 30, py = 40, ph = 200;
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(px, py, pw, ph);
            const tmax = Math.max(0.6, S.dwell + 0.5);
            c.setLineDash([4, 4]); c.strokeStyle = "#f59e0b"; c.beginPath(); c.moveTo(px, py + ph * 0.5); c.lineTo(px + pw, py + ph * 0.5); c.stroke(); c.setLineDash([]);
            c.fillStyle = "#b45309"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("triggering threshold", px + 4, py + ph * 0.5 - 4);
            const X = t => px + (t / tmax) * pw, Y = v => py + ph - v * ph;
            c.strokeStyle = "rgba(220,38,38,0.5)"; c.lineWidth = 1.8; c.beginPath();
            S.trace.forEach(([t, p, cd], i) => { const x = X(t), y = Y(cd); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
            c.strokeStyle = "#1d4ed8"; c.lineWidth = 2.4; c.beginPath();
            S.trace.forEach(([t, p], i) => { const x = X(t), y = Y(p); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
            if (S.phase !== "idle" && S.dwell < tmax) { c.setLineDash([3, 3]); c.strokeStyle = "#94a3b8"; c.beginPath(); c.moveTo(X(S.dwell), py); c.lineTo(X(S.dwell), py + ph); c.stroke(); c.setLineDash([]); c.fillStyle = "#64748b"; c.fillText("lifts off", X(S.dwell) + 3, py + 12); }
            c.fillStyle = "#1d4ed8"; c.font = "11.5px -apple-system, sans-serif"; c.fillText("phosphorylation", px + 6, py + 14);
            c.fillStyle = "#dc2626"; c.fillText("CD45 in the contact", px + 6, py + 28);
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("time after touch-down (s), full scale " + tmax.toFixed(2) + " s", px + pw / 2, py + ph + 18);
          },
          readout: S => {
            const tau = D3M.tau(S.r), cInf = D3M.cInf(S.bulk);
            return "contact clears in about <b>" + (tau * 1000).toFixed(1) + " ms</b> (r²/4D, D = 0.1 µm²/s) · CD45 left at equilibrium <b>" + (cInf * 100).toFixed(0) + " %</b> · phosphorylation now <b>" + (Math.max(0, S.P) * 100).toFixed(0) + " %</b> · touches that reached the threshold: <b>" + S.hits + " of " + S.runs + "</b>";
          },
          note: "A teaching model with its sources named: the 14 nm span and CD45's 21.6 nm come from Chang et al. 2016, the pre-exclusion from Jung et al. 2021. The diffusion coefficient, the 3 nm compression scale and the kinase and phosphatase rates are assumptions chosen to put the timescales in the right range; the shape of the result, not the exact numbers, is what the page is teaching." } },

      { h: "Branching sets where the threshold sits",
        p: ["Everything above is geometry; the chemistry enters through how much N-glycan branching the T cell is making.",
          "GnT-V, the product of MGAT5, puts the β1-6 branch on, every branch carries LacNAc, and LacNAc is what galectins grip, so more branching means a tighter galectin lattice holding the receptors apart.",
          "The experiment that makes this concrete is the Mgat5 knockout: without the branch the lattice is weaker, TCRs cluster more easily, the activation threshold falls, and the mice become autoimmune (Pereira et al. 2018)."],
        quotes: [{ src: "papers/pereira2018.txt", text: "Furthermore the deficiency of the Mgat5 gene, that encodes for a Golgi branching enzyme N-acetylglucosaminyltransferase V (GnT-V) was shown to markedly increases TCR clustering and signaling at the immune synapse, resulting in a lower T cell activation threshold and increased incidence of autoimmune disease in vivo and in human", cite: "Pereira et al. 2018" },
          { src: "papers/debousser2020.txt", text: "It has been demonstrated that absence of Mgat5 and thus a decrease in N-acetyllactosamine, lowers T cell activation thresholds in vitro by enhancing TCR clustering due to the absence of Galectin-glycoprotein lattice formation.", cite: "De Bousser et al. 2020" },
          { src: "papers/pereira2018.txt", text: "In a model of positive selection, it was demonstrated that branching N-glycosylation dynamically expands the affinity spectrum of positive selection by differentially controlling both the lower and upper limits of positively selected TCR-MHC-antigen interactions", cite: "Pereira et al. 2018" }],
        box: { h: "Where this sits in this course", p: ["The glycosylation of the TCR, CD45 and the adhesion molecules, read as heights and as lattice strength rather than as structures.",
          "It connects Immunology <b>I7</b> (proofreading and segregation), Glycobiology <b>B9</b> (the glycocalyx as a physical layer) and <b>G5</b> (the galectin lattice), and it is what multiplexed single-molecule imaging of these molecules sets out to measure."] } }
    ],
    numbers: [{ q: "Clearing a contact disc of radius r takes about r²/(4D). With D = 0.1 µm²/s, how long does a 150 nm contact take, in milliseconds?", answer: 56, unit: "ms", tol: 2, how: "r = 0.15 µm, so r²/(4D) = 0.0225/0.4 = 0.056 s = 56 ms. A 500 nm contact takes 625 ms, which is longer than many microvillus touches - so small contacts and pre-exclusion both buy the same thing: time." },
      { q: "A bulky glycocalyx props the gap from 14 nm up towards CD45's 21.6 nm. How many nanometres of extra height remove the exclusion completely? (nm)", answer: 7.6, unit: "nm", tol: 0.2, how: "21.6 − 14 = 7.6 nm. That is a small number compared with a mucin that reaches 80 nm, which is why a heavily mucinous surface can switch off size-based sorting altogether." }],
    cases: [{ title: "a T cell that will not trigger on a tumour cell", story: "A T cell engages a tumour cell carrying the right peptide-MHC but never reaches the phosphorylation threshold, while the same T cell triggers normally on a bead carrying the same peptide-MHC.",
      q: "Give a glycan explanation that does not involve affinity, and name a measurement that would test it.",
      a: "The tumour cell carries a bulky glycocalyx, so the two membranes are held further apart than the 14 nm the TCR-pMHC pair would impose, the gap approaches CD45's 21.6 nm, and the phosphatase is no longer excluded; phosphorylation never accumulates even though the receptor is correctly bound. The bead has no glycocalyx, so the same pair works. To test it: measure the membrane-to-membrane distance at the contact, or shorten the layer with a sialidase or a mucinase and repeat; height, not affinity, is the variable.", cite: "Chang et al. 2016; Paszek et al. 2014." }],
    words: [["What does pre-organisation change about the kinetic-segregation story?", "Kinetic segregation says the contact sorts the molecules: the receptor binds, the gap closes, the tall phosphatase is pushed out. Pre-organisation says the sorting is partly done before the contact exists, because CD45 is already scarce at microvillus tips, so a brief touch can trigger without waiting for diffusion to clear the disc."],
      ["Why is a small contact better than a large one for fast triggering?", "Because the phosphatase has to leave by diffusion, and the time to clear a disc goes as r². A 150 nm contact clears in about 56 ms while a 500 nm contact needs more than half a second, which is longer than a microvillus usually stays down."]],
    next: "Next in the Theory section: <b>D4</b>, the one conserved glycan on an antibody and how it decides what that antibody does."
  });

  // ---------------------------------------------------------------- D4 - antibody glycans
  const FORM = D4M.name;
  OL.theory({ id: "td4", refs: ["papers/reily2019.txt", "essentials4/ch46.txt", "essentials4/ch41.txt", "essentials4/ch56.txt"], title: "D4 · Antibody glycans",
    sub: "one conserved sugar at Asn297 decides whether an antibody kills, inflames or calms",
    blurb: "The IgG Fc glycan built residue by residue: take the core fucose away and killing goes up, take the galactose away and the antibody turns inflammatory, add sialic acid and it calms things down - with the rules taken from the sources and the arrows marked as a teaching scale.",
    refs: ["papers/reily2019.txt", "essentials4/ch46.txt", "essentials4/ch56.txt", "essentials4/ch41.txt"],
    lead: ["Every IgG carries two N-glycans in its Fc region, one on each heavy chain, at the same conserved asparagine, Asn297.",
      "They are small biantennary glycans with only a few variable positions - core fucose, a bisecting GlcNAc, nought to two galactoses and nought to two sialic acids - and yet those few positions decide which Fcγ receptors the antibody engages and how strongly it fixes complement.",
      "Reily et al. 2019 state the consequence plainly: an IgG glycoform can be pro-inflammatory, such as one with galactose-deficient N-glycans, or anti-inflammatory, such as one with sialylated N-glycans."],
    source: "Sources: Reily et al. 2019; Essentials of Glycobiology 4th ed. ch. 41, 46 and 56. Full citations under the page.",
    sections: [
      { h: "One site, a handful of switches",
        p: ["The Fc glycan is buried between the two CH2 domains, so it is not a decoration on the outside; it holds the two halves of the Fc apart in the open shape that Fcγ receptors can bind.",
          "Essentials ch. 46 notes an unusual property of these glycans: they are rarely fully sialylated and instead end in one or two galactoses, which are named G1 and G2, with the galactose-free form called G0.",
          "So a real serum IgG population is a mixture of glycoforms, and what changes in disease is the proportions, not the site."],
        quotes: [{ src: "papers/reily2019.txt", text: "All four human IgG subclasses have two variable biantennary glycans in their crystallizable fragment (Fc) region, attached at the conserved Asn297 site", cite: "Reily et al. 2019" },
          { src: "papers/reily2019.txt", text: "The Fc glycans in the IgG molecule are biantennary glycans with variable content of fucose (Fuc), bisecting N-acetylglucosamine (GlcNAc), galactose (Gal) and sialic acid; most IgG molecules are fucosylated.", cite: "Reily et al. 2019" },
          { src: "essentials4/ch46.txt", text: "Third, the IgG complex-type biantennary N-glycans are rarely fully sialylated, and instead have one or two terminal β-linked galactose residues (termed G1 and G2, respectively).", cite: "Essentials ch. 46" },
          { src: "essentials4/ch41.txt", text: "Sialylated N-glycans in the IgG Fc domain play critical roles in antibody effector functions, and modulation of fucosylation and/or N-glycan display at Asn297 of human IgG regulates antibody-dependent cell-mediated cytotoxicity (ADCC) and complement activation.", cite: "Essentials ch. 41" }] },

      { h: "Build the glycan and watch the antibody change job",
        p: ["Four switches are enough to move an antibody between three different jobs, and the directions below all come from the quoted sources.",
          "Removing the core fucose raises antibody-dependent cell-mediated cytotoxicity, which is why therapeutic antibodies are made in cells with FUT8 deleted; adding galactose raises complement-dependent killing, as shown with rituximab; adding sialic acid lowers C1q binding and makes the antibody anti-inflammatory.",
          "The bisecting GlcNAc is a special case: it does not act directly, it blocks core fucosylation, because GnT-III competes for the same substrate, and Essentials ch. 56 records that overexpressing it gave CHO cells a highly limited capacity for core fucosylation."],
        demo: { title: "Build the Asn297 glycan", lead: "Switch the four variable residues and watch the three outputs. The bisecting GlcNAc takes the core fucose with it, because that is what the enzyme competition does.",
          h: 330, state: { fuc: true, gal: 0, bis: false, sia: 0 },
          controls: (S, redraw) => {
            const tog = (lab, get, set) => { const b = OL.h("button", { class: "btn", onclick: () => { set(); redraw(); } }, lab); b.sync = St => { b.style.background = get(St) ? "#1d4ed8" : ""; b.style.color = get(St) ? "#fff" : ""; }; return b; };
            const gsl = OL.slider("galactose (0, 1 or 2)", 0, 2, 1, S.gal, v => { S.gal = v; if (S.sia > S.gal) S.sia = S.gal; redraw(); });
            gsl.sync = St => gsl.set(St.gal);
            const ssl = OL.slider("sialic acid (needs galactose under it)", 0, 2, 1, S.sia, v => { S.sia = Math.min(v, S.gal); redraw(); });
            ssl.sync = St => ssl.set(St.sia);
            return [tog("core fucose", St => St.fuc, () => { S.fuc = !S.fuc; if (S.fuc) S.bis = false; }),
              tog("bisecting GlcNAc", St => St.bis, () => { S.bis = !S.bis; if (S.bis) S.fuc = false; }),
              gsl, ssl,
              OL.h("button", { class: "btn", onclick: () => { S.fuc = true; S.gal = 0; S.bis = false; S.sia = 0; redraw(); } }, "↺ G0F, the rheumatoid form"),
              OL.h("button", { class: "btn", onclick: () => { S.fuc = false; S.gal = 2; S.bis = false; S.sia = 0; redraw(); } }, "↺ afucosylated, for killing"),
              OL.h("button", { class: "btn", onclick: () => { S.fuc = true; S.gal = 2; S.bis = false; S.sia = 2; redraw(); } }, "↺ fully sialylated, anti-inflammatory")];
          },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            // the IgG, schematic, with the glycan between the CH2 domains
            const ax = 150, ay = 70;
            c.strokeStyle = "#334155"; c.lineWidth = 3.5; c.lineCap = "round";
            c.beginPath(); c.moveTo(ax - 60, ay); c.lineTo(ax, ay + 60); c.lineTo(ax + 60, ay); c.stroke();
            c.beginPath(); c.moveTo(ax, ay + 60); c.lineTo(ax - 14, ay + 150); c.stroke();
            c.beginPath(); c.moveTo(ax, ay + 60); c.lineTo(ax + 14, ay + 150); c.stroke();
            c.fillStyle = "#64748b"; c.font = "11.5px -apple-system, sans-serif"; c.textAlign = "center";
            c.fillText("Fab", ax - 70, ay - 8); c.fillText("Fab", ax + 70, ay - 8); c.fillText("Fc (CH2)", ax, ay + 172);
            c.fillStyle = "#1d4ed8"; c.font = "bold 11.5px -apple-system, sans-serif"; c.fillText("Asn297", ax + 2, ay + 196);
            c.strokeStyle = "#1d4ed8"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(ax - 6, ay + 150); c.lineTo(ax + 60, ay + 118); c.stroke();
            // the glycan in SNFG
            const gx = 300, gy = 180, st = 30;
            const link = (x1, y1, x2, y2) => { c.strokeStyle = "#334155"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
            link(gx, gy, gx + st, gy); link(gx + st, gy, gx + 2 * st, gy);
            link(gx + 2 * st, gy, gx + 3 * st, gy - st); link(gx + 2 * st, gy, gx + 3 * st, gy + st);
            for (const dy of [-st, st]) { link(gx + 3 * st, gy + dy, gx + 4 * st, gy + dy); }
            SNFG.symbol(c, gx, gy, "GlcNAc", 13); SNFG.symbol(c, gx + st, gy, "GlcNAc", 13); SNFG.symbol(c, gx + 2 * st, gy, "Man", 13);
            SNFG.symbol(c, gx + 3 * st, gy - st, "Man", 13); SNFG.symbol(c, gx + 3 * st, gy + st, "Man", 13);
            SNFG.symbol(c, gx + 4 * st, gy - st, "GlcNAc", 13); SNFG.symbol(c, gx + 4 * st, gy + st, "GlcNAc", 13);
            if (S.fuc) { link(gx, gy, gx, gy + st); SNFG.symbol(c, gx, gy + st, "Fuc", 13); c.fillStyle = "#b91c1c"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("core fucose", gx, gy + st + 26); }
            if (S.bis) { link(gx + 2 * st, gy, gx + 3 * st, gy); SNFG.symbol(c, gx + 3 * st, gy, "GlcNAc", 13); c.fillStyle = "#1d4ed8"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("bisecting", gx + 3 * st, gy + 26); }
            const arms = [-st, st];
            for (let a = 0; a < 2; a++) {
              if (S.gal > a) { link(gx + 4 * st, gy + arms[a], gx + 5 * st, gy + arms[a]); SNFG.symbol(c, gx + 5 * st, gy + arms[a], "Gal", 13); }
              if (S.sia > a) { link(gx + 5 * st, gy + arms[a], gx + 6 * st, gy + arms[a]); SNFG.symbol(c, gx + 6 * st, gy + arms[a], "Neu5Ac", 13); }
            }
            c.fillStyle = "#0f172a"; c.font = "bold 13px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(FORM(S), gx - 10, gy - 70);
            c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.fillText("G = galactose count, S = sialic acid count, B = bisecting, F = core fucose", gx + 34, gy - 70);
            // the three outputs as bars
            const adcc = D4M.adcc(S), cdc = D4M.cdc(S), antiInf = D4M.anti(S);
            const bars = [["killing by NK cells (ADCC)", adcc, 8, "#b91c1c"], ["complement killing (CDC)", cdc, 4, "#7c3aed"], ["anti-inflammatory (DC-SIGN, FcγRIIb)", antiInf, 4, "#15803d"]];
            const bx = 560, bw = W - bx - 40;
            c.font = "12px -apple-system, sans-serif";
            bars.forEach(([lab, v, mx, col], i) => {
              const y = 70 + i * 62;
              c.fillStyle = "#334155"; c.textAlign = "left"; c.fillText(lab, bx, y - 8);
              c.fillStyle = "#e2e8f0"; c.fillRect(bx, y, bw, 18);
              c.fillStyle = col; c.fillRect(bx, y, bw * Math.min(1, v / mx), 18);
              c.fillStyle = "#0f172a"; c.font = "bold 11.5px -apple-system, sans-serif"; c.fillText("×" + v.toFixed(1), bx + bw + 6, y + 14); c.font = "12px -apple-system, sans-serif";
            });
            c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.fillText("relative to the plain G0F form", bx, 70 + 3 * 62 - 24);
          },
          readout: S => {
            const where = !S.fuc ? "This is what a FUT8 knockout CHO line makes: Essentials ch. 56 records cells that produce completely nonfucosylated antibodies, used to raise ADCC in cancer therapy."
              : S.gal === 0 && !S.sia ? "This is G0: Essentials ch. 46 states that IgG from patients with rheumatoid arthritis has even less galactose or none at all, and Reily et al. 2019 class galactose-deficient IgG as pro-inflammatory."
                : S.sia >= 1 ? "A sialylated form: Reily et al. 2019 call these anti-inflammatory, and enhanced Fc sialylation reduces C1q binding, which matters for IVIG therapy."
                  : S.gal === 2 ? "G2F, fully galactosylated: increased Fc galactosylation enhanced complement-dependent cytotoxicity in rituximab."
                    : "An intermediate form; real serum IgG is a mixture of all of these, and disease shifts the proportions.";
            return "<b>" + FORM(S) + "</b> · " + where;
          },
          note: "The directions of all three arrows are taken from the quoted sources. The sizes of the arrows (×8 for losing fucose, ×2 for full galactosylation, ×0.4 for sialic acid on complement) are a teaching scale chosen to make the comparisons visible; they are assumptions, not measured values." },
        quotes: [{ src: "papers/reily2019.txt", text: "For example, removal of fucose increases antibody-dependent cell-mediated cytotoxicity, which is very important for certain antibodies used to treat patients with cancer", cite: "Reily et al. 2019" },
          { src: "papers/reily2019.txt", text: "Increased galactosylation of the Fc in rituximab, an anti-CD20 antibody, enhances complement-dependent cytotoxicity", cite: "Reily et al. 2019" },
          { src: "papers/reily2019.txt", text: "Specifically, enhanced sialylation of IgG Fc glycans decreases complement-mediated cytotoxicity by reducing C1q binding to IgG1 Fc; these observations have important implications for the treatment of patients using IVIG therapy.", cite: "Reily et al. 2019" },
          { src: "papers/reily2019.txt", text: "In fact, immunoglobulin glycosylation can determine whether an antibody glycoform is pro-inflammatory, such as IgG with galactose-deficient N-glycans, or anti-inflammatory, such as IgG with sialylated N-glycans.", cite: "Reily et al. 2019" }] },

      { h: "The galactose story, told honestly",
        p: ["The best-known case is rheumatoid arthritis, where IgG carries less galactose, and the textbook is careful about what that does and does not prove.",
          "Essentials ch. 46 reports that the severity of the disease tends to correlate inversely with galactosylation and that spontaneous improvement in pregnancy comes with restored galactosylation, which is a strong association.",
          "But the same chapter says the causal role is debatable, because G0 is also seen in other diseases, and a structural idea is offered instead: the protein surface normally covered by the glycan becomes exposed."],
        p2: ["The modern answer leans towards causal, from the other direction: Reily et al. 2019 report that glycoengineering IgG confirmed the pathogenicity of galactose-deficient antibodies, and that sialylating pathogenic autoantibodies reduced what they did.",
          "This is a good example to keep worth remembering, because it shows the difference between a correlation in patient serum and an experiment on the molecule itself."],
        quotes: [{ src: "essentials4/ch46.txt", text: "IgG from patients with rheumatoid arthritis (RA) have even less galactose or none at all (termed G0).", cite: "Essentials ch. 46" },
          { src: "essentials4/ch46.txt", text: "The severity of this inflammatory disease tends to correlate inversely with the level of galactosylation.", cite: "Essentials ch. 46" },
          { src: "essentials4/ch46.txt", text: "Spontaneous clinical improvement occurs during pregnancy and correlates with restored galactosylation.", cite: "Essentials ch. 46" },
          { src: "essentials4/ch46.txt", text: "Thus, it is thought that regions of the protein surface normally covered by the glycan are exposed in rheumatoid arthritis.", cite: "Essentials ch. 46" },
          { src: "papers/reily2019.txt", text: "IgG glycoengineering in vitro and in vivo confirmed the pathogenicity of IgGs with galactose-deficient (and therefore, also sialic acid-deficient) N-glycans.", cite: "Reily et al. 2019" },
          { src: "papers/reily2019.txt", text: "Conversely, sialylation of pathogenic IgG autoantibodies attenuated their pathogenic activity", cite: "Reily et al. 2019" }] },

      { h: "Engineering the glycan on purpose",
        p: ["Because the rules are known, the glycan is now a design parameter rather than a property of the cell line you happened to use.",
          "The direct route is to delete FUT8 so no core fucose can be added at all, and Essentials ch. 56 records that zinc-finger nucleases gave CHO lines producing completely nonfucosylated antibodies.",
          "The indirect route uses the competition the demo already shows: overexpressing GnT-III puts the bisecting GlcNAc on and leaves the fucosyltransferase with very little to work on."],
        quotes: [{ src: "essentials4/ch56.txt", text: "Highly efficient deletion of FUT8 in CHO cell lines using zinc-finger nucleases yields cells that produce completely nonfucosylated antibodies.", cite: "Essentials ch. 56" },
          { src: "essentials4/ch56.txt", text: "Overexpression of bisecting GlcNAcT-III (MGAT3) resulted in stable CHO cells with highly limited capacity for core fucosylation (commercialized by Roche).", cite: "Essentials ch. 56" },
          { src: "essentials4/ch56.txt", text: "Of particular importance is the role of N-glycosylation for effector functions of IgG antibodies; therapeutic IgG antibodies with N-glycosylation designed to improve their cytotoxic properties are in clinical use.", cite: "Essentials ch. 56" }],
        box: { h: "Where this sits in this course", p: ["This is the cleanest single example in all of glycobiology of a glycan changing a protein's function without changing its sequence, which is the sentence your introduction needs.",
          "It also answers the question an immunologist will ask about <b>I10</b>: a sugar can be a poor antigen and at the same time a powerful switch on the antibody that was raised against something else."] } }
    ],
    numbers: [{ q: "Each Asn297 glycan can be G0, G1 or G2, with or without core fucose and with or without a bisecting GlcNAc. How many different forms can one site have?", answer: 12, unit: "forms", tol: 0.01, how: "3 × 2 × 2 = 12. An IgG has two such sites, so a single antibody molecule already has 12 × 13 / 2 = 78 distinct unordered pairs - which is why Fc glycan analysis is a distribution, never a single structure." },
      { q: "A therapeutic antibody batch is 90 % fucosylated. If killing by ADCC came only from the afucosylated 10 %, by what factor would deleting FUT8 raise it?", answer: 10, unit: "fold", tol: 0.01, how: "1 / 0.10 = 10-fold. The all-or-nothing assumption is a simplification, but it is the reasoning behind producing therapeutic antibodies in FUT8-null cells." }],
    cases: [{ title: "two batches of the same antibody", story: "The same anti-tumour antibody is produced in two cell lines. Batch A kills target cells well in an NK-cell assay but fixes complement poorly; batch B is the other way round. The protein sequences are identical and both bind the antigen equally.",
      q: "Give the most likely difference in the Asn297 glycan, and say which batch you would choose for a tumour with few complement components in its surroundings.",
      a: "Batch A is probably afucosylated, which raises FcγRIIIa-mediated ADCC, and relatively low in galactose; batch B is fucosylated but well galactosylated, which raises complement-dependent cytotoxicity. If complement is scarce where the tumour sits, choose batch A, because its killing route uses NK cells rather than the complement cascade. The check is to measure the glycans, not to infer them: the batches differ in a sugar, not in a sequence.", cite: "Reily et al. 2019; Essentials of Glycobiology 4th ed. ch. 56." }],
    words: [["Explain in two sentences why Asn297 is a good example of glycans doing real work.", "The protein sequence is unchanged, the antigen binding is unchanged, and yet removing one fucose raises NK-cell killing while adding sialic acid lowers complement fixation. The glycan, not the sequence, selects which effector pathway the antibody uses."],
      ["Why does the bisecting GlcNAc raise ADCC without touching the Fcγ receptor?", "It does not act on the receptor at all. GnT-III and the core fucosyltransferase compete for the same N-glycan, so putting a bisecting GlcNAc on leaves little capacity for core fucosylation, and it is the missing fucose that raises ADCC."]],
    next: "Next in the Theory section: the rest of Part D - <b>D2</b> activation remodelling the T-cell glycocalyx, <b>D5</b> NK cells and escape, <b>D6</b> trafficking, and <b>D7</b> glycans as checkpoints."
  });
})();
