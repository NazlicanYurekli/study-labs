// Glycobiology Lab, Theory part B: how a cell builds glycans.
// B1 Where glycosylation happens (Essentials ch. 4), B2 Sugar supply (ch. 5), B3 The enzymes (ch. 6).
// Every quote is checked against the downloaded chapter text by Builders/tools/check_app_quotes.py.
(() => {
  const C4 = "essentials4/ch04.txt", C5 = "essentials4/ch05.txt", C6 = "essentials4/ch06.txt";
  const box = (c, x, y, w, hh, fill, stroke, label, sub) => {
    c.fillStyle = fill; c.strokeStyle = stroke; c.lineWidth = 1.6;
    c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, hh, 10); else c.rect(x, y, w, hh); c.fill(); c.stroke();
    c.fillStyle = stroke; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(label, x + w / 2, y + 18);
    if (sub) { c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#475569"; sub.split("\n").forEach((t, i) => c.fillText(t, x + w / 2, y + 36 + i * 14)); }
  };
  const arrow = (c, x1, y1, x2, y2, col, text) => {
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 2; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    const a = Math.atan2(y2 - y1, x2 - x1); c.beginPath(); c.moveTo(x2, y2);
    c.lineTo(x2 - 9 * Math.cos(a - 0.4), y2 - 9 * Math.sin(a - 0.4)); c.lineTo(x2 - 9 * Math.cos(a + 0.4), y2 - 9 * Math.sin(a + 0.4)); c.closePath(); c.fill();
    if (text) { c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(text, (x1 + x2) / 2, (y1 + y2) / 2 - 7); }
  };

  // ---------------------------------------------------------------- B1
  OL.theory({ id: "tb1", refs: ["essentials4/ch04.txt"], title: "B1 · Where glycosylation happens", sub: "the ER–Golgi pathway, topology, and the rule with no exceptions",
    blurb: "The cell's geography: which compartment adds which glycan, why the inside of the Golgi becomes the outside of the cell, and where the donors come from.",
    refs: [C4],
    lead: ["Glycosylation is not one reaction but a production line laid out along the secretory pathway, and the position of each enzyme along that line decides what a glycan ends up looking like.",
      "A protein made for the surface is threaded into the endoplasmic reticulum as it is translated, folded and checked there, then carried through the Golgi stacks, where one enzyme after another adds or removes sugars, and finally sorted from the trans-Golgi network to its destination.",
      "Because the enzymes sit in a fixed order along that path and each has only a short time with the protein, the glycan that comes out is not a single structure but a mixture, which is why one protein from one cell carries many glycoforms (Essentials of Glycobiology chapter 4)."],
    source: "Source: Essentials of Glycobiology, 4th edition, chapter 4 (Cellular Organization of Glycosylation). Full citation under the page.",
    sections: [
      { h: "Every cell is covered in glycans",
        p: ["Glycosylation is universal, and evolution keeps choosing sugars for the cell's outer face.",
          "Even a virus that buds from an infected cell carries the host cell's glycosylation with it, and most secreted proteins in blood plasma, albumin aside, are heavily glycosylated."],
        quotes: [{ src: "essentials4/ch04.txt", text: "After more than three billion years of evolution, every free-living cell and every cell type within eukaryotic organisms remains covered with a dense and complex layer of glycans", cite: "Essentials ch. 4" },
          { src: "essentials4/ch04.txt", text: "Thus, evolution has repeatedly and consistently selected glycans as being the most diverse and flexible molecules to position at the interface between cells and the extracellular milieu.", cite: "Essentials ch. 4" }] },
      { h: "The topological rule: lumen becomes outside",
        p: ["The single most useful fact about glycosylation geography is that the lumen of the ER and Golgi is topologically the same space as the outside of the cell.",
          "A sugar added to the luminal face of a protein in the Golgi will therefore end up facing the extracellular space once the vesicle fuses with the plasma membrane, or facing the inside of a lysosome or secretory granule.",
          "This is why the glycans on the two sides of the plasma membrane are different kinds of molecule: the outside carries N-glycans, O-GalNAc glycans and glycolipids built in the ER-Golgi, while the cytoplasmic face carries O-GlcNAc, put there by a soluble cytosolic enzyme."],
        demo: { title: "Walk one protein along the line", lead: "Move the protein from the ER to the surface one compartment at a time, and watch its glycan being built and trimmed as it goes. Switch an enzyme off and see what is missing at the end.",
          h: 300, state: { step: 0, mgat1: true, galt: true, st: true },
          controls: (S, redraw) => {
            const names = ["ER: glycan added en bloc", "ER: glucoses trimmed", "cis Golgi: mannoses removed", "medial: first branch (MGAT1)", "trans: galactose", "trans: sialic acid", "surface"];
            const back = OL.h("button", { class: "btn", onclick: () => { S.step = Math.max(0, S.step - 1); redraw(); } }, "\u25c0 back");
            const fwd = OL.h("button", { class: "btn expbtn", onclick: () => { S.step = Math.min(6, S.step + 1); redraw(); } }, "next step \u25b6");
            const lab = OL.h("b", {}, ""); lab.sync = S2 => { lab.textContent = (S2.step + 1) + " of 7 \u00b7 " + names[S2.step]; }; lab.sync(S);
            const tog = (t, k) => { const el = OL.h("button", { class: "btn", onclick: () => { S[k] = !S[k]; redraw(); } }, t);
              el.sync = S2 => { el.style.cssText = S2[k] ? "" : "background:#fee2e2;border-color:#dc2626;color:#991b1b"; }; el.sync(S); return el; };
            return [back, fwd, lab, tog("MGAT1", "mgat1"), tog("galactosyltransferase", "galt"), tog("sialyltransferase", "st")];
          },
          draw: (c, W, H, S) => {
            const zones = [["ER", "#e0f2fe", "#0369a1"], ["ER", "#e0f2fe", "#0369a1"], ["cis", "#fef3c7", "#a16207"], ["medial", "#fef3c7", "#a16207"], ["trans", "#fef3c7", "#a16207"], ["trans", "#fef3c7", "#a16207"], ["surface", "#fee2e2", "#b91c1c"]];
            for (let i = 0; i < 7; i++) { const x = 30 + i * 128, z = zones[i];
              c.fillStyle = i === S.step ? z[1] : "#f8fafc"; c.strokeStyle = i === S.step ? z[2] : "#e2e8f0"; c.lineWidth = i === S.step ? 2.5 : 1;
              c.beginPath(); if (c.roundRect) c.roundRect(x, 40, 118, 210, 10); else c.rect(x, 40, 118, 210); c.fill(); c.stroke();
              c.fillStyle = i === S.step ? z[2] : "#94a3b8"; c.font = (i === S.step ? "bold " : "") + "12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(z[0], x + 59, 60); }
            const x0 = 30 + S.step * 128 + 59, yb = 228;
            c.strokeStyle = "#475569"; c.lineWidth = 4; c.beginPath(); c.moveTo(x0, yb); c.lineTo(x0, yb - 26); c.stroke();
            c.fillStyle = "#cbd5e1"; c.beginPath(); c.ellipse(x0, yb + 8, 26, 10, 0, 0, 2 * Math.PI); c.fill();
            c.fillStyle = "#334155"; c.font = "10px -apple-system, sans-serif"; c.fillText("protein", x0, yb + 12);
            const N = { 1: ["GlcNAc", [0, 0], null, ""], 2: ["GlcNAc", [0, 1], 1, ""], 3: ["Man", [0, 2], 2, ""], 4: ["Man", [-0.9, 3], 3, ""], 5: ["Man", [0.9, 3], 3, ""] };
            const add = (id, res, gx, gy, par) => { N[id] = [res, [gx, gy], par, ""]; };
            const st = S.step;
            if (st <= 1) { for (let i = 0; i < 3; i++) add("m" + i, "Man", -1.6 + i * 0.5, 4, 4); for (let i = 0; i < 3; i++) add("n" + i, "Man", 0.6 + i * 0.5, 4, 5); }
            if (st === 0) for (let i = 0; i < 3; i++) add("g" + i, "Glc", -1.6 + i * 0.45, 5, "m0");
            if (st === 2) { add("m0", "Man", -1.3, 4, 4); add("n0", "Man", 0.6, 4, 5); add("n1", "Man", 1.2, 4, 5); }
            if (st >= 3) { add("b1", "GlcNAc", -1.3, 4, 4); if (st >= 3) { add("n0", "Man", 0.8, 4, 5); } }
            if (st >= 4 && S.galt) add("g1", "Gal", -1.3, 5, "b1");
            if (st >= 5 && S.galt && S.st) add("s1", "Neu5Ac", -1.3, 6, "g1");
            if (st >= 3 && !S.mgat1) { delete N.b1; delete N.g1; delete N.s1; add("m0", "Man", -1.3, 4, 4); }
            SNFG.tree(c, N, x0, yb - 34, 20, 15, { labels: false });
            const msg = ["the 14-sugar precursor arrives in one piece from dolichol", "glucosidases remove the three glucoses: the folding check",
              "ER and cis mannosidases cut mannoses back", S.mgat1 ? "MGAT1 adds the first GlcNAc branch \u2014 now it can become complex" : "MGAT1 is off: the glycan stays oligomannose and nothing can be added",
              S.galt ? "galactose is added to the branch" : "no galactosyltransferase: the branch ends in GlcNAc",
              S.st ? "sialic acid caps it" : "no sialyltransferase: the branch ends in galactose", "on the surface, facing out"][st];
            c.fillStyle = "#0f172a"; c.font = "13px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(msg, W / 2, 278);
          },
          note: "Switching MGAT1 off is the classic experiment: every branch downstream disappears, because the enzymes act in a fixed order and each needs the product of the one before it." },
        fig: { h: 330, cap: "The secretory pathway and the topological rule. The shaded face of each compartment is the lumen; follow it and it becomes the outside of the cell. N-glycans and GPI anchors are transferred as preassembled blocks, while O-glycans and glycosaminoglycans are built one sugar at a time on the protein.",
          draw: (c, W, H) => {
            c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
            c.fillStyle = "#e0f2fe"; c.fillRect(40, 60, 170, 150); c.strokeStyle = "#0369a1"; c.lineWidth = 1.6; c.strokeRect(40, 60, 170, 150);
            c.fillStyle = "#0369a1"; c.font = "bold 13px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("endoplasmic reticulum", 125, 48);
            c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#334155";
            ["protein threaded in", "N-glycan added en bloc", "GPI anchor attached", "folding checked"].forEach((t, i) => c.fillText(t, 125, 86 + i * 20));
            for (let i = 0; i < 4; i++) { const y = 70 + i * 36; c.fillStyle = "#fef3c7"; c.strokeStyle = "#a16207";
              c.beginPath(); if (c.roundRect) c.roundRect(280, y, 190, 26, 13); else c.rect(280, y, 190, 26); c.fill(); c.stroke();
              c.fillStyle = "#92400e"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center";
              c.fillText(["cis Golgi: trimming", "medial: branching (MGAT)", "trans: Gal, sialic acid", "trans-Golgi network: sorting"][i], 375, y + 17); }
            c.fillStyle = "#0f172a"; c.font = "bold 13px -apple-system, sans-serif"; c.fillText("Golgi stacks", 375, 48);
            arrow(c, 215, 135, 275, 110, "#64748b", "");
            c.fillStyle = "#fecaca"; c.fillRect(530, 150, 390, 18); c.strokeStyle = "#b91c1c"; c.beginPath(); c.moveTo(530, 150); c.lineTo(920, 150); c.stroke();
            c.fillStyle = "#7f1d1d"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("plasma membrane", 536, 186);
            arrow(c, 478, 120, 560, 140, "#64748b", "vesicle");
            for (let i = 0; i < 7; i++) { const x = 560 + i * 48; c.strokeStyle = "#475569"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 150); c.lineTo(x, 126); c.stroke();
              SNFG.symbol(c, x, 118, "GlcNAc", 9, { lw: 0.7 }); SNFG.symbol(c, x, 106, "Man", 9, { lw: 0.7 }); if (i % 2 === 0) SNFG.symbol(c, x, 94, "Neu5Ac", 9, { lw: 0.7 }); }
            c.fillStyle = "#1e293b"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("outside the cell: the glycocalyx", 730, 76);
            c.fillStyle = "#475569"; c.font = "11px -apple-system, sans-serif"; c.fillText("cytoplasm: O-GlcNAc only, added by a soluble enzyme", 730, 212);
            for (let i = 0; i < 5; i++) { const x = 600 + i * 56; SNFG.symbol(c, x, 196, "GlcNAc", 8, { lw: 0.6 }); c.strokeStyle = "#475569"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, 190); c.lineTo(x, 172); c.stroke(); }
            c.strokeStyle = "#0891b2"; c.setLineDash([5, 4]); c.lineWidth = 2; c.beginPath(); c.moveTo(60, 230); c.lineTo(60, 262); c.lineTo(880, 262); c.lineTo(880, 174); c.stroke(); c.setLineDash([]);
            c.fillStyle = "#0e7490"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("the lumen of the ER and Golgi is the same space as the outside of the cell", 470, 282);
            c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#475569"; c.fillText("so whatever is built facing the lumen ends up facing out — with no documented exception", 470, 300);
          } },
        quotes: [{ src: "essentials4/ch04.txt", text: "the portion of a molecule that faces the inside of the lumen of the ER or Golgi will ultimately face the outside of the cell or the inside of a secretory granule or lysosome. To date, there are no well-documented exceptions to this topological rule.", cite: "Essentials ch. 4" }] },
      { h: "Two ways to start a glycan",
        p: ["Glycan classes differ in how they are begun, and that difference explains much of their later behaviour."],
        list: [["Transferred as a block", "N-glycans and GPI anchors are assembled first on a lipid carrier and then moved onto the protein in one piece, so every site starts from the same precursor and the variety comes afterwards, from trimming and rebuilding."],
          ["Built one sugar at a time", "O-GalNAc glycans and glycosaminoglycans start with a single sugar put on a serine or threonine and are extended step by step, so the variety is created from the first reaction onwards."],
          ["Built on a lipid and flipped", "The common glycosphingolipids are started by adding glucose to ceramide on the cytosolic face, then flipped into the lumen for extension."]],
        quotes: [{ src: "essentials4/ch04.txt", text: "N-Glycans and glycosylphosphatidylinositol (GPI) anchors are initiated by the en bloc transfer of a large preformed precursor glycan to a newly synthesized glycoprotein.", cite: "Essentials ch. 4" },
          { src: "essentials4/ch04.txt", text: "O-glycans and sulfated glycosaminoglycans are initiated by the addition of a single monosaccharide to a serine or threonine in the case of O-glycans or to specific tetrasaccharide linkers in the case of sulfated glycosaminoglycans, followed by extension.", cite: "Essentials ch. 4" }] },
      { h: "The donors are made on the other side",
        p: ["The sugar donors are built in the cytosol, but most glycosylation happens inside the ER and Golgi, so nearly every donor has to be carried across a membrane before it can be used.",
          "That transport step is the subject of B2, and it is also where several congenital disorders sit: a missing transporter starves the Golgi of one donor while the cytosol still has plenty."],
        quotes: [{ src: "essentials4/ch04.txt", text: "Almost all donors for glycosylation reactions and glycan modifications are synthesized within the cytosolic compartment, from precursors of endogenous origin.", cite: "Essentials ch. 4" }] },
      { h: "Exceptions worth remembering",
        p: ["Some proteins that end up outside never travel through the ER at all, and interestingly many of them are the ones that read glycans.",
          "Galectins are the example closest to your work: they are made in the cytosol and exported without entering the secretory pathway, which spares them from being glycosylated themselves and from binding glycans on the way out."],
        quotes: [{ src: "essentials4/ch04.txt", text: "Some “leaderless secretory proteins” destined for the extracellular space never enter the ER lumen, but are instead transferred directly through the plasma membrane, by as yet poorly defined mechanisms, including cytokines such as IL-1β and IL-18, growth factors such as fibroblast growth factor 2 (FGF2), and galectins.", cite: "Essentials ch. 4" }] },
      { h: "Glycans do not last for ever",
        p: ["Surface glycans are continuously taken back into the cell and broken down, and the monosaccharides are largely reused.",
          "The speed of that turnover is what sets how quickly a cell's surface can change after it switches an enzyme on or off, and it is also why metabolic labeling needs days rather than hours (module G10)."],
        quotes: [{ src: "essentials4/ch04.txt", text: "Most glycoconjugate turnover occurs by endocytosis and subsequent degradation in lysosomes", cite: "Essentials ch. 4" },
          { src: "essentials4/ch04.txt", text: "In contrast to the relatively slow turnover of glycans derived from the ER–Golgi pathway, glycans of the nucleus and cytoplasm may be more dynamic and rapidly turned over", cite: "Essentials ch. 4" }] },
    ],
    numbers: [{ q: "A surface glycoprotein population is replaced with a time constant τ = 20 h. You switch on a new sialyltransferase at t = 0. After how many hours is the surface 90 % of the way to its new state? (Use t = τ·ln 10.)", answer: 20 * Math.log(10), unit: "h", tol: 0.03, how: "t = τ·ln(1/0.1) = 20 × 2.30 = 46 h, which is why surface changes are measured over days, not hours." }],
    cases: [{ title: "a glycan that should be on the inside", story: "A student reports that a lectin which binds O-GlcNAc stains the outer surface of intact, unpermeabilised cells.", q: "Why should you doubt that result, and what would you check first?",
      a: "O-GlcNAc is added by a soluble enzyme in the cytosol and nucleus, so topologically it belongs on the cytoplasmic face, not the outside; the ER-Golgi lumen and the outside are one space, and the cytosol is the other. First checks: is the membrane really intact (a permeability control), and does the probe cross-react with other GlcNAc-terminated structures, which do exist on the outside.", cite: "Essentials ch. 4 (the topological rule) and ch. 19 for O-GlcNAc." }],
    words: [["Why does a protein carry a mixture of glycoforms rather than one structure?", "Because the enzymes are laid out in a fixed order along the ER-Golgi path and each molecule spends only a limited time passing them, so reactions compete and not every site is fully processed; the product is a distribution, not a single structure."],
      ["State the topological rule in one sentence and give one consequence.", "What faces the lumen of the ER or Golgi ends up facing the outside of the cell (or the inside of a lysosome or granule); a consequence is that the glycans on the two faces of the plasma membrane are different classes, with O-GlcNAc on the cytoplasmic side."]],
    next: "Next: <b>B2</b> asks where the sugar donors come from and how they get into the Golgi; <b>B3</b> asks what the enzymes themselves do."
  });

  // ---------------------------------------------------------------- B2
  OL.theory({ id: "tb2", refs: ["essentials4/ch05.txt"], title: "B2 · Sugar supply", sub: "nucleotide sugars, salvage, and the transporters that feed the Golgi",
    blurb: "Where the building blocks come from: activation to nucleotide sugars, salvage from degraded glycans, and the antiporters that carry donors into the Golgi against their charge.",
    refs: [C5],
    lead: ["A glycosyltransferase cannot use a free sugar: the sugar must first be activated, almost always by attaching it to a nucleotide, and that activated form is what the enzyme transfers.",
      "Activation costs energy and uses a nucleoside triphosphate, which is why the supply of donors is a real constraint on glycosylation rather than a detail of bookkeeping.",
      "In animal cells the pattern is simple enough to memorise: glucose, galactose, GlcNAc, GalNAc, glucuronic acid and xylose travel as UDP-sugars, mannose and fucose as GDP-sugars, and sialic acid alone as CMP-sialic acid (Essentials of Glycobiology chapter 5)."],
    source: "Source: Essentials of Glycobiology, 4th edition, chapter 5 (Glycosylation Precursors). Full citation under the page.",
    sections: [
      { h: "Activation: no free sugar is ever transferred",
        p: ["The rule is absolute for the pathways you will meet: the donor is a nucleotide sugar, made in the cytosol, and the transferase moves the sugar off it onto the acceptor.",
          "Sialic acid is the odd one out in a way worth remembering, because it is activated as a monophosphate rather than a diphosphate, and that activation happens in the nucleus."],
        list: [["UDP-sugars", "Glc, Gal, GlcNAc, GalNAc, GlcA, Xyl"], ["GDP-sugars", "Man, Fuc"], ["CMP-sugar", "sialic acid, alone among the animal monosaccharides"],
          ["No nucleotide parent", "iduronic acid, which is made by epimerising glucuronic acid after it is already in the chain"]],
        quotes: [{ src: "essentials4/ch05.txt", text: "Monosaccharides must be activated to a high-energy donor for use in glycan synthesis.", cite: "Essentials ch. 5" },
          { src: "essentials4/ch05.txt", text: "Sialic acids and their evolutionary ancestors (prokaryotic nonulosonic acids and Kdo) are the only monosaccharides in animals activated as CMP-mononucleotides.", cite: "Essentials ch. 5" },
          { src: "essentials4/ch05.txt", text: "Iduronic acid does not have a nucleotide sugar parent because it is formed by epimerization of glucuronic acid after it is incorporated into glycosaminoglycan (GAG) chains.", cite: "Essentials ch. 5" }] },
      { h: "Where the sugars come from",
        p: ["Three sources feed the nucleotide sugar pools, and they are not equally important for every sugar.",
          "Salvage, the reuse of monosaccharides freed when old glycans are broken down in lysosomes, is far larger than it is usually given credit for, and it is also the route that metabolic labeling exploits (module G10)."],
        list: [["From glucose", "most monosaccharides can be made from glucose or fructose by interconversion pathways in the cytosol"],
          ["From the medium", "taken up by transporters: the facilitated GLUT family (SLC2A genes) and the sodium-dependent SGLTs (SLC5A)"],
          ["From salvage", "monosaccharides released by lysosomal degradation, exported to the cytosol and reactivated"]],
        quotes: [{ src: "essentials4/ch05.txt", text: "For example, 80% of the radiolabeled N-acetylglucosamine from glycoproteins degraded in liver lysosomes is converted into UDP-GlcNAc, and at least one-third is used to synthesize secreted glycoproteins.", cite: "Essentials ch. 5" },
          { src: "essentials4/ch05.txt", text: "Typically, the GLUTs have Km values for glucose uptake in the 1–20 mm range.", cite: "Essentials ch. 5" }] },
      { h: "The donors are on the wrong side of the membrane",
        p: ["Nucleotide sugars are made in the cytosol and nucleus, but the enzymes that use them sit inside the ER and Golgi, so every donor has to cross a membrane.",
          "They cannot simply diffuse across, because they carry a strong negative charge, so the cell uses antiporters: one nucleotide sugar goes in, one nucleoside monophosphate comes out.",
          "That exchange has a tidy consequence: the nucleoside diphosphate left behind by the transferase must first be cut to the monophosphate, which is what makes the antiport possible and also keeps the product from inhibiting the enzyme."],
        demo: { title: "Fill the Golgi and see if the enzyme can work", lead: "Set how much nucleotide sugar the cytosol holds and how hard the antiporter pumps. The transferase only runs properly when the luminal concentration is above its own Km.",
          h: 270, state: { cyt: 2, fold: 30, km: 20 },
          controls: (S, redraw) => [
            OL.slider("cytosolic donor (\u00b5M)", 0.1, 20, 0, S.cyt, v => { S.cyt = v; redraw(); }, { log: true, fmt: v => v.toFixed(1) }),
            OL.slider("antiporter: fold enrichment", 1, 50, 1, S.fold, v => { S.fold = v; redraw(); }),
            OL.slider("transferase Km (\u00b5M)", 1, 200, 0, S.km, v => { S.km = v; redraw(); }, { log: true, fmt: v => v.toFixed(0) })],
          draw: (c, W, H, S) => {
            const lum = S.cyt * S.fold, v = lum / (lum + S.km);
            c.fillStyle = "#f1f5f9"; c.fillRect(40, 40, 300, 180); c.strokeStyle = "#94a3b8"; c.lineWidth = 1.5; c.strokeRect(40, 40, 300, 180);
            c.fillStyle = "#334155"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("cytosol", 190, 60);
            const dots = (x0, y0, w, hh, n, col) => { c.fillStyle = col; for (let i = 0; i < n; i++) { const x = x0 + ((i * 53) % w), y = y0 + ((i * 37) % hh); c.beginPath(); c.arc(x, y, 3.4, 0, 2 * Math.PI); c.fill(); } };
            dots(55, 75, 270, 130, Math.min(120, Math.round(S.cyt * 4)), "#1d4ed8");
            c.fillStyle = "#fef3c7"; c.fillRect(420, 40, 320, 180); c.strokeStyle = "#a16207"; c.strokeRect(420, 40, 320, 180);
            c.fillStyle = "#92400e"; c.fillText("Golgi lumen", 580, 60);
            dots(435, 75, 290, 130, Math.min(200, Math.round(lum * 1.2)), "#15803d");
            c.fillStyle = "#7c3aed"; c.beginPath(); if (c.roundRect) c.roundRect(348, 100, 64, 60, 10); else c.rect(348, 100, 64, 60); c.fill();
            c.fillStyle = "#fff"; c.font = "bold 10px -apple-system, sans-serif"; c.fillText("anti-", 380, 126); c.fillText("porter", 380, 140);
            c.fillStyle = "#0f172a"; c.font = "13px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("cytosol " + S.cyt.toFixed(1) + " \u00b5M \u00d7 " + S.fold + " = lumen " + lum.toFixed(0) + " \u00b5M", 760, 80);
            c.fillText("transferase Km = " + S.km.toFixed(0) + " \u00b5M", 760, 104);
            c.fillStyle = v > 0.5 ? "#15803d" : "#b91c1c"; c.font = "bold 15px -apple-system, sans-serif";
            c.fillText("enzyme at " + (100 * v).toFixed(0) + " % of its top speed", 760, 140);
            c.fillStyle = "#475569"; c.font = "12px -apple-system, sans-serif";
            c.fillText(v > 0.8 ? "plenty: the glycan gets finished" : v > 0.4 ? "workable, but a shortage shows" : "starved: this sugar is often missing", 760, 162);
            c.strokeStyle = "#e2e8f0"; c.beginPath(); c.moveTo(752, 50); c.lineTo(752, 210); c.stroke();
          },
          readout: S => { const lum = S.cyt * S.fold; return "A transporter that is lost in a congenital disorder drops the enrichment to 1: try it and watch the enzyme starve while the cytosol still looks full."; },
          note: "The measured values are a Km of 1 to 10 \u00b5M for the transporters and a 10- to 50-fold enrichment inside the Golgi (Essentials ch. 5); the transferase Km is yours to set." },
        fig: { h: 300, cap: "The nucleotide sugar antiporter. UDP-Gal enters the Golgi and UMP leaves; the UDP released by the transferase is first cut to UMP by a nucleoside diphosphatase. The transporters raise the donor concentration inside by 10- to 50-fold, which is what brings it up to the Km of the transferases.",
          draw: (c, W, H) => {
            c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
            c.fillStyle = "#fef3c7"; c.fillRect(380, 40, 520, 215); c.strokeStyle = "#a16207"; c.lineWidth = 2; c.strokeRect(380, 40, 520, 215);
            c.fillStyle = "#92400e"; c.font = "bold 13px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("Golgi lumen", 396, 62);
            c.fillStyle = "#334155"; c.font = "12px -apple-system, sans-serif"; c.fillText("cytosol: nucleotide sugars are made here", 40, 62);
            c.fillStyle = "#cbd5e1"; c.fillRect(356, 30, 24, 235); c.fillStyle = "#334155"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center";
            c.save(); c.translate(368, 148); c.rotate(-Math.PI / 2); c.fillText("membrane", 0, 4); c.restore();
            c.fillStyle = "#1d4ed8"; c.beginPath(); if (c.roundRect) c.roundRect(340, 92, 56, 44, 8); else c.rect(340, 92, 56, 44); c.fill();
            c.fillStyle = "#fff"; c.font = "bold 10px -apple-system, sans-serif"; c.fillText("anti-", 368, 112); c.fillText("porter", 368, 124);
            arrow(c, 180, 100, 334, 100, "#15803d", "UDP-Gal in");
            arrow(c, 402, 128, 250, 128, "#b45309", "UMP out");
            c.fillStyle = "#15803d"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("UDP-Gal", 60, 104); SNFG.symbol(c, 150, 100, "Gal", 13, { lw: 0.8 });
            c.fillStyle = "#b45309"; c.fillText("UMP", 180, 132);
            c.strokeStyle = "#475569"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(560, 215); c.lineTo(560, 180); c.stroke();
            SNFG.symbol(c, 560, 170, "GlcNAc", 13, { lw: 0.8 });
            c.fillStyle = "#334155"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("acceptor glycan", 560, 232);
            SNFG.symbol(c, 560, 142, "Gal", 13, { lw: 0.8, alpha: 0.95 });
            arrow(c, 470, 110, 540, 136, "#15803d", "");
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText("β1-4 galactosyltransferase", 700, 110);
            c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#475569"; c.fillText("transfers Gal, releases UDP", 700, 128);
            arrow(c, 640, 150, 470, 150, "#dc2626", "");
            c.fillStyle = "#dc2626"; c.textAlign = "center"; c.fillText("UDP", 560, 166 + 18);
            c.fillStyle = "#7c3aed"; c.beginPath(); if (c.roundRect) c.roundRect(406, 170, 60, 34, 8); else c.rect(406, 170, 60, 34); c.fill();
            c.fillStyle = "#fff"; c.font = "bold 10px -apple-system, sans-serif"; c.fillText("NDPase", 436, 191);
            c.fillStyle = "#475569"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center";
            c.fillText("UDP → UMP + Pi, so the antiporter has something to exchange", 650, 212);
            c.fillStyle = "#0f172a"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "center";
            c.fillText("Km of the transporters 1–10 µM · they raise the luminal donor concentration 10- to 50-fold", W / 2, 280);
          } },
        quotes: [{ src: "essentials4/ch05.txt", text: "Therefore, newly synthesized nucleotide sugars are on the “wrong” side of the membrane for most glycosylation reactions and so must be transported into the ER and Golgi.", cite: "Essentials ch. 5" },
          { src: "essentials4/ch05.txt", text: "Negative charge prevents these donors from simply diffusing into these compartments.", cite: "Essentials ch. 5" },
          { src: "essentials4/ch05.txt", text: "The Km of the transporters ranges from 1 to 10 µm.", cite: "Essentials ch. 5" },
          { src: "essentials4/ch05.txt", text: "Using in vitro systems, the transporters have been shown to increase the concentration of the nucleotide sugars within the Golgi lumen by 10- to 50-fold.", cite: "Essentials ch. 5" }] },
      { h: "Control, and what happens when it fails",
        p: ["Donor pools are small and fast, so glycosylation can respond to metabolic state within minutes.",
          "Feedback matters: the first enzyme of the sialic acid pathway, GNE, is normally switched off by the end product CMP-sialic acid, and when that feedback is broken the cell makes sialic acid without restraint.",
          "Sialuria is the clearest demonstration you can cite, because patients excrete grams of free sialic acid per day from a single broken feedback site."],
        quotes: [{ src: "essentials4/ch05.txt", text: "Most glycosylation precursor pools turn over within a matter of minutes.", cite: "Essentials ch. 5" },
          { src: "essentials4/ch05.txt", text: "Sialuria is caused by mutations in the enzyme responsible for the first step in sialic acid biosynthesis, GNE.", cite: "Essentials ch. 5" }],
        box: { h: "Why this matters for your work", p: ["Metabolic labeling (module G10) is a salvage pathway experiment: Ac₄ManNAz is taken up, de-acetylated, and pushed through the sialic acid pathway to CMP-SiaNAz, and it competes with the natural pool at every step.",
          "A labeling experiment that gives a weak signal may therefore be a supply problem rather than a chemistry problem, and the way to tell them apart is to vary the dose and see whether the plateau moves."] } },
    ],
    numbers: [{ q: "A Golgi transporter has Km = 5 µM and raises the luminal donor concentration 30-fold above a cytosolic level of 2 µM. What luminal concentration does that give? (µM)", answer: 60, unit: "µM", tol: 0.02, how: "30 × 2 µM = 60 µM, about twelve times the transporter's own Km and comfortably above the Km of most transferases." },
      { q: "If 80 % of the GlcNAc from degraded glycoproteins is converted to UDP-GlcNAc and one third of that is reused for secreted glycoproteins, what fraction of the degraded GlcNAc ends up in new secreted glycoproteins? (as a %)", answer: 100 * 0.8 / 3, unit: "%", tol: 0.03, how: "0.80 × 1/3 = 0.267, so about 27 %: salvage is a major supply route, not a trace pathway." }],
    words: [["Why must nucleotide sugars be transported rather than diffusing into the Golgi?", "They carry a strong negative charge, which stops them crossing the bilayer; antiporters carry them in while sending the matching nucleoside monophosphate out, and the nucleoside diphosphate released by the transferase has to be cut to the monophosphate first."],
      ["Name the activated form of sialic acid and say why it is unusual.", "CMP-sialic acid: it is the only monosaccharide in animals activated as a monophosphate rather than a di-phosphate nucleotide sugar, and it is made in the nucleus."]],
    next: "Next: <b>B3</b> covers the enzymes that use these donors, and what “one enzyme, one linkage” does and does not mean."
  });

  // ---------------------------------------------------------------- B3
  OL.theory({ id: "tb3", refs: ["essentials4/ch06.txt"], title: "B3 · The enzymes", sub: "glycosyltransferases, glycosidases, and one enzyme–one linkage",
    blurb: "What the enzymes can and cannot do: strict donor and acceptor specificity, why trimming enzymes are part of biosynthesis, and the two stereochemical mechanisms.",
    refs: [C6],
    lead: ["Glycans have no template, so the structure that a cell makes is decided entirely by which enzymes it expresses, where they sit, and what they will accept as a substrate.",
      "A glycosyltransferase takes an activated sugar and attaches it to a particular hydroxyl of a particular acceptor, in a particular anomeric configuration, and most will do only that one reaction.",
      "That strictness is the reason a pathway can be read as a sequence at all: the product of one enzyme is the preferred substrate of the next, so the glycan grows in a defined order (Essentials of Glycobiology chapter 6)."],
    source: "Source: Essentials of Glycobiology, 4th edition, chapter 6 (Glycosyltransferases and Glycan-Processing Enzymes). Full citation under the page.",
    sections: [
      { h: "One enzyme, one linkage",
        p: ["The classical statement, from Saul Roseman and colleagues, is that each linkage in a glycan is made by its own enzyme.",
          "The blood group B transferase is the textbook demonstration: it adds galactose in α1-3 linkage, but only to a galactose that already carries an α1-2 fucose, so the H antigen is a substrate and an unmodified or sialylated chain is not.",
          "This is why a single missing enzyme removes exactly one feature from the glycome rather than disorganising it, and why the cancer changes in module G9 can be traced to named genes."],
        demo: { title: "Will the B transferase act on this chain?", lead: "Four acceptors are offered. Decide for each whether the blood group B transferase can add its galactose, then press to test it.",
          h: 290, state: { pick: -1, tested: [false, false, false, false], right: 0, wrong: 0 },
          controls: (S, redraw) => [OL.h("button", { class: "btn", onclick: () => { S.tested = [false, false, false, false]; S.pick = -1; S.right = 0; S.wrong = 0; redraw(); } }, "\u21ba start again")],
          on: { down: (x, y, S) => { const i = Math.floor((x - 30) / 225); if (i >= 0 && i < 4 && y > 60 && y < 250 && !S.tested[i]) { S.tested[i] = true; const ok = i === 1; if (ok) S.right++; else S.wrong++; S.pick = i; } return false; } },
          draw: (c, W, H, S) => {
            const kinds = [["bare type-2 chain", false, {}], ["H antigen (\u03b11-2 Fuc)", true, { fuc: true }], ["\u03b12-6 sialylated", false, { sia: true }], ["already has B (\u03b11-3 Gal)", false, { fuc: true, b: true }]];
            kinds.forEach(([name, ok, o], i) => {
              const x = 30 + i * 225, cx = x + 112;
              c.fillStyle = S.tested[i] ? (ok ? "#dcfce7" : "#fee2e2") : "#f8fafc";
              c.strokeStyle = S.tested[i] ? (ok ? "#15803d" : "#b91c1c") : "#cbd5e1"; c.lineWidth = 2;
              c.beginPath(); if (c.roundRect) c.roundRect(x, 56, 210, 196, 12); else c.rect(x, 56, 210, 196); c.fill(); c.stroke();
              const y = 200;
              SNFG.symbol(c, cx, y, "GlcNAc", 20, { lw: 1 }); c.strokeStyle = "#111"; c.lineWidth = 1.6;
              c.beginPath(); c.moveTo(cx, y - 10); c.lineTo(cx, y - 32); c.stroke(); SNFG.symbol(c, cx, y - 42, "Gal", 20, { lw: 1 });
              if (o.fuc) { c.beginPath(); c.moveTo(cx + 10, y - 48); c.lineTo(cx + 28, y - 60); c.stroke(); SNFG.symbol(c, cx + 38, y - 66, "Fuc", 18, { lw: 1 }); }
              if (o.sia) { c.beginPath(); c.moveTo(cx, y - 52); c.lineTo(cx, y - 74); c.stroke(); SNFG.symbol(c, cx, y - 84, "Neu5Ac", 18, { lw: 1 }); }
              if (o.b) { c.beginPath(); c.moveTo(cx - 10, y - 48); c.lineTo(cx - 28, y - 60); c.stroke(); SNFG.symbol(c, cx - 38, y - 66, "Gal", 18, { lw: 1 }); }
              c.fillStyle = "#0f172a"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(name, cx, 80);
              if (S.tested[i]) { c.fillStyle = ok ? "#15803d" : "#b91c1c"; c.font = "bold 13px -apple-system, sans-serif";
                c.fillText(ok ? "\u2713 it acts" : "\u2717 no reaction", cx, 100);
                c.fillStyle = "#475569"; c.font = "11px -apple-system, sans-serif";
                const why = ["no \u03b11-2 fucose, so it is not a substrate", "the \u03b11-2 fucose is there: B antigen made", "the chain is capped by sialic acid", "the galactose is already added"][i];
                c.fillText(why, cx, 118); }
              else { c.fillStyle = "#94a3b8"; c.font = "11px -apple-system, sans-serif"; c.fillText("click to test", cx, 100); }
            });
            c.fillStyle = "#0f172a"; c.font = "13px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("correct predictions need only one rule: the enzyme requires an \u03b11-2 fucose on the galactose and an unoccupied C-3", 30, 34);
          },
          note: "Only one of the four is a substrate. That is what one enzyme\u2013one linkage means in practice, and why losing a single transferase removes exactly one feature." },
        fig: { h: 260, cap: "Strict acceptor specificity of the blood group B transferase. It will add galactose to the H antigen (middle) but not to the bare type-2 chain (left) or to a sialylated chain (right): the α1-2 fucose has to be there first.",
          draw: (c, W, H) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const chain = (x, y, kind) => {
              SNFG.symbol(c, x, y, "GlcNAc", 20, { lw: 1 });
              c.strokeStyle = "#111"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y - 10); c.lineTo(x, y - 34); c.stroke();
              SNFG.symbol(c, x, y - 44, "Gal", 20, { lw: 1 });
              if (kind !== "bare") {
                if (kind === "H" || kind === "B") { c.beginPath(); c.moveTo(x + 10, y - 50); c.lineTo(x + 30, y - 62); c.stroke(); SNFG.symbol(c, x + 40, y - 68, "Fuc", 18, { lw: 1 }); c.fillStyle = "#334155"; c.font = "10px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("α1-2", x + 14, y - 64); }
                if (kind === "sia") { c.beginPath(); c.moveTo(x, y - 54); c.lineTo(x, y - 76); c.stroke(); SNFG.symbol(c, x, y - 86, "Neu5Ac", 18, { lw: 1 }); c.fillStyle = "#334155"; c.font = "10px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("α2-6", x + 12, y - 70); }
              }
              if (kind === "B") { c.strokeStyle = "#15803d"; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 10, y - 50); c.lineTo(x - 32, y - 64); c.stroke(); SNFG.symbol(c, x - 42, y - 70, "Gal", 18, { lw: 1 }); c.fillStyle = "#15803d"; c.font = "bold 10px -apple-system, sans-serif"; c.textAlign = "right"; c.fillText("α1-3", x - 16, y - 66); }
            };
            const label = (x, t, col, sub) => { c.fillStyle = col; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(t, x, 212); c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#475569"; c.fillText(sub, x, 230); };
            chain(130, 180, "bare"); label(130, "type-2 chain", "#b91c1c", "no fucose → not a substrate");
            chain(390, 180, "H"); label(390, "H antigen", "#15803d", "α1-2 fucose present → substrate");
            chain(840, 180, "sia"); label(840, "sialylated chain", "#b91c1c", "capped → not a substrate");
            c.strokeStyle = "#15803d"; c.fillStyle = "#15803d"; c.lineWidth = 2;
            arrow(c, 462, 118, 548, 118, "#15803d", "B transferase");
            chain(620, 180, "B"); c.fillStyle = "#15803d"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("B antigen", 620, 248);
            for (const x of [130, 840]) { c.strokeStyle = "#b91c1c"; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 46, 92); c.lineTo(x + 74, 120); c.moveTo(x + 74, 92); c.lineTo(x + 46, 120); c.stroke(); }
          } },
        quotes: [{ src: "essentials4/ch06.txt", text: "Most glycosyltransferases show a high degree of specificity for both their donor and acceptor substrates, and this led Saul Roseman and coworkers to advance the “one enzyme–one linkage” hypothesis.", cite: "Essentials ch. 6" },
          { src: "essentials4/ch06.txt", text: "However, the enzyme only acts on galactose modified by fucose in α1-2-linkage and prior modification by other monosaccharides, such as α2-6-linked sialic acid, yields a glycan that is not a substrate", cite: "Essentials ch. 6" },
          { src: "essentials4/ch06.txt", text: "Generally speaking, the enzymes that elongate glycans act sequentially so that the product of one enzyme yields a preferred acceptor substrate for the subsequent action of another.", cite: "Essentials ch. 6" }] },
      { h: "Where the rule bends",
        p: ["The hypothesis is a good first approximation, not a law, and the exceptions are the ones examiners ask about.",
          "Several enzymes can make the same linkage, one enzyme can sometimes make two, and in one famous case a protein partner changes what an enzyme will accept."],
        list: [["Several enzymes, one linkage", "the human fucosyltransferases III to VII all put fucose in α1-3 linkage on N-acetyllactosamine"],
          ["One enzyme, two linkages", "fucosyltransferase III can make either α1-3 or α1-4"],
          ["A partner changes the specificity", "β1-4 galactosyltransferase with α-lactalbumin becomes lactose synthase and takes glucose instead of GlcNAc"]],
        quotes: [{ src: "essentials4/ch06.txt", text: "We now know that there are instances in which more than one glycosyltransferase can use the same acceptor to make the same linkage.", cite: "Essentials ch. 6" },
          { src: "essentials4/ch06.txt", text: "The human fucosyltransferases III–VII, for example, all attach fucose in α1-3-linkage to N-acetyllactosamine moieties on glycans", cite: "Essentials ch. 6" },
          { src: "essentials4/ch06.txt", text: "When β1-4 galactosyltransferase binds α-lactalbumin (the complex is called lactose synthase), it switches its acceptor specificity from N-acetylglucosamine to glucose, which enables the synthesis of lactose and other oligosaccharides during milk production", cite: "Essentials ch. 6" }] },
      { h: "Glycosidases build as well as destroy",
        p: ["It is tempting to file glycosidases under degradation, but in N-glycan synthesis they are part of the construction.",
          "The precursor transferred to the protein is trimmed by glucosidases and mannosidases before the branching transferases can act, so the mature complex N-glycan is the product of cutting and adding in turn (module G3 walks through it).",
          "They are also an enormous and independently evolved group, which is worth knowing when you read about a new enzyme family."],
        quotes: [{ src: "essentials4/ch06.txt", text: "Glycosidases are a very large group of enzymes with more than 870,000 members falling into more than 170 CAZy database families", cite: "Essentials ch. 6" }] },
      { h: "Two mechanisms, two outcomes at C1",
        p: ["Every transfer either keeps or flips the configuration at the anomeric carbon, and which one happens is a property of the enzyme.",
          "An inverting enzyme works by a single in-line displacement: the acceptor hydroxyl attacks the anomeric carbon on one side while the nucleotide leaves from the other, so α-linked donor gives β-linked product.",
          "β1-4 galactosyltransferase is the clean example, taking UDP-α-Gal and making a β1-4 linked galactose."],
        fig: { h: 250, cap: "Inverting mechanism. The acceptor hydroxyl attacks the anomeric carbon from the face opposite the leaving nucleotide, so the configuration flips: UDP-α-Gal gives a β-linked galactose. In GT-A enzymes a metal ion held by the DXD motif stabilises the leaving diphosphate.",
          draw: (c, W, H) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const F = CD.frame(c, 0, 0, 24);
            CD.pyranose(F, 250, 110, { c1: "", c3: "OH", c4: "HO", c5: "HOCH₂" }, { col: "#0f172a" });
            c.fillStyle = "#334155"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("UDP-α-Gal (donor)", 250, 180);
            c.fillStyle = "#b45309"; c.font = "bold 13px -apple-system, sans-serif"; c.fillText("UDP", 348, 128);
            c.strokeStyle = "#b45309"; c.lineWidth = 2; c.beginPath(); c.moveTo(300, 118); c.lineTo(332, 126); c.stroke();
            c.fillStyle = "#1d4ed8"; c.font = "bold 13px -apple-system, sans-serif"; c.fillText("HO–acceptor", 150, 72);
            F.arrow([186, 78], [288, 104], { col: "#1d4ed8", h: 0.4 });
            F.arrow([340, 140], [392, 162], { col: "#b45309", h: -0.4 });
            c.fillStyle = "#1d4ed8"; c.font = "11px -apple-system, sans-serif"; c.fillText("attacks from this side", 140, 90);
            c.fillStyle = "#b45309"; c.fillText("UDP leaves from the other", 430, 172);
            arrow(c, 470, 110, 560, 110, "#334155", "");
            CD.pyranose(CD.frame(c, 0, 0, 24), 700, 110, { c1: "", c3: "OH", c4: "HO", c5: "HOCH₂" }, { col: "#15803d" });
            c.strokeStyle = "#15803d"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(742, 124); c.lineTo(790, 150); c.stroke();
            c.fillStyle = "#15803d"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText("β1-4 linkage", 820, 158);
            c.fillText("product: configuration inverted", 700, 180);
            c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center";
            c.fillText("A general base (Asp, Glu or His) takes the proton from the attacking hydroxyl; a metal ion on the DXD motif helps the UDP leave.", W / 2, 222);
          } },
        quotes: [{ src: "essentials4/ch06.txt", text: "Glycosyltransferases catalyze their reactions with either inversion or retention of stereochemistry at the anomeric carbon atom of the donor substrate", cite: "Essentials ch. 6" },
          { src: "essentials4/ch06.txt", text: "In the GT-A enzymes, a metal ion, bound by the DXD motif, is typically positioned to interact with the diphosphate moiety.", cite: "Essentials ch. 6" }] },
    ],
    numbers: [{ q: "A pathway needs four different linkages made in sequence. Under strict one enzyme–one linkage, how many different glycosyltransferase genes must the cell express for that pathway?", answer: 4, unit: "genes", tol: 0.001, how: "One per linkage. This is why knocking out a single gene removes exactly one feature, which is what makes glycosylation genetics tractable." }],
    cases: [{ title: "a blood group that will not form", story: "A cell expresses a perfectly good B transferase but makes no B antigen, and the precursor chains are present and unsialylated.", q: "What is the most likely missing step, and how would you test it?",
      a: "The α1-2 fucosyltransferase that makes the H antigen: the B transferase only acts on a galactose that already carries an α1-2 fucose, so without H there is no substrate. Test it by staining for the H antigen (for example with a fucose-reading lectin or an anti-H antibody), or by supplying H-antigen acceptor in vitro and showing the B transferase then works.", cite: "Essentials ch. 6 (the B transferase specificity figure)." }],
    words: [["State one enzyme–one linkage, then give two ways the rule bends.", "Each linkage in a glycan is normally made by its own enzyme with strict donor and acceptor specificity. It bends when several enzymes make the same linkage (FUT3 to FUT7 all make α1-3 fucose) and when one enzyme makes more than one (FUT3 makes α1-3 and α1-4); a protein partner can also change specificity, as α-lactalbumin does to β1-4 galactosyltransferase."],
      ["Why are glycosidases part of N-glycan biosynthesis and not only of degradation?", "The N-glycan arrives on the protein as a large precursor that must be trimmed by glucosidases and mannosidases before the branching transferases can use it, so cutting and adding alternate to build the mature complex glycan."]],
    next: "With B1 to B3 you have the machine: compartments, donors and enzymes. <b>G3</b> and <b>G4</b> then run it for N- and O-glycans."
  });
})();
