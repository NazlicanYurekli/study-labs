// Glycobiology Lab, Theory B6 (other O-glycans and O-GlcNAc; Essentials ch. 13, 19), B7 (glycolipids, GPI anchors and
// glycosaminoglycans; ch. 11, 12, 16, 17) and B10 (why glycosylation is not template-encoded; ch. 1, 6, 8).
(() => {
  const C13 = "essentials4/ch13.txt", C19 = "essentials4/ch19.txt", C11 = "essentials4/ch11.txt",
    C12 = "essentials4/ch12.txt", C16 = "essentials4/ch16.txt", C17 = "essentials4/ch17.txt",
    C1 = "essentials4/ch01.txt", C6 = "essentials4/ch06.txt", C8 = "essentials4/ch08.txt";

  // ---------------------------------------------------------------- B6
  OL.theory({ id: "tb6", refs: ["essentials4/ch13.txt", "essentials4/ch19.txt"], title: "B6 · Other O-glycans and O-GlcNAc", sub: "small glycans with large jobs, and the one that lives inside the cell",
    blurb: "O-fucose, O-glucose and O-mannose on specific protein folds, and O-GlcNAc: a single sugar put on and taken off nuclear and cytoplasmic proteins by just two enzymes.",
    refs: [C13, C19],
    lead: ["Not every O-glycan is a mucin-type chain; several are a single sugar in a precise place, and they matter out of all proportion to their size.",
      "O-fucose, O-glucose and O-GlcNAc are added to particular folds, above all the EGF-like repeats of Notch, where they tune how the receptor responds to its ligands, and defects in the enzymes that add them cause human disease.",
      "The most abundant of all sits where glycobiology was long assumed not to happen: O-GlcNAc, a single GlcNAc on serines and threonines of nuclear and cytoplasmic proteins, added and removed by just two enzymes (Essentials of Glycobiology chapters 13 and 19)."],
    source: "Sources: Essentials of Glycobiology, 4th edition, chapters 13 (Other Classes of Eukaryotic Glycans) and 19 (The O-GlcNAc Modification). Full citations under the page.",
    sections: [
      { h: "Single sugars on particular folds",
        p: ["These glycans are defined by the protein module they decorate rather than by a sequon in the ordinary sense.",
          "EGF-like repeats receive O-fucose, O-glucose and O-GlcNAc; thrombospondin repeats receive O-fucose too; and α-dystroglycan carries O-mannose glycans whose loss causes muscular dystrophies.",
          "The clearest functional case is Notch: fucose on its EGF repeats, and the GlcNAc that Fringe enzymes add to that fucose, change which ligand the receptor responds to — a sugar acting as a switch rather than as a coat."],
        list: [["O-fucose", "on EGF-like and thrombospondin repeats; on Notch it sets ligand preference once Fringe extends it"],
          ["O-glucose", "on EGF-like repeats, needed for Notch to fold and traffic properly"],
          ["O-GlcNAc on EGF repeats", "the extracellular kind, distinct from the nuclear and cytoplasmic one below"],
          ["O-mannose", "on α-dystroglycan, linking the cell to its matrix; defects cause muscular dystrophy"]],
        quotes: [{ src: "essentials4/ch13.txt", text: "O-linked sugars on epidermal growth factor (EGF)-like repeats (O-fucose, O-glucose, and O-GlcNAc) regulate Notch signaling and the functions of several other proteins.", cite: "Essentials ch. 13" },
          { src: "essentials4/ch13.txt", text: "Defects in the glycosyltransferases that add these glycans (O-fucose, O-glucose, O-GlcNAc, and O-mannose) result in human diseases.", cite: "Essentials ch. 13" }] },
      { h: "O-GlcNAc: the glycan on the wrong side of the membrane",
        p: ["O-GlcNAc breaks every rule the rest of this part has established, which is exactly why it is worth its own section.",
          "It is a single GlcNAc, never extended; it is in the cytosol and nucleus rather than the secretory pathway; and it is reversible, cycling on and off a protein many times, more like phosphorylation than like a glycan.",
          "Two enzymes do all of it in mammals: OGT puts it on and OGA takes it off, and the donor is UDP-GlcNAc, the end product of the hexosamine pathway — which makes the modification a direct readout of how much glucose, glutamine, acetyl-CoA and UTP the cell has."],
        demo: { title: "Run the nutrient sensor", lead: "The hexosamine pathway feeds UDP-GlcNAc, OGT puts the sugar on and OGA takes it off. Change the nutrients and the balance of OGT against OGA, and watch how much of the protein pool carries O-GlcNAc — and how it competes with phosphorylation.",
          h: 300, state: { glc: 1, ogt: 1, oga: 1, kinase: 1 },
          controls: (S, redraw) => [
            OL.slider("glucose and glutamine supply", 0.1, 4, 0.1, S.glc, v => { S.glc = v; redraw(); }, { fmt: v => v.toFixed(1) }),
            OL.slider("OGT (puts it on)", 0.1, 4, 0.1, S.ogt, v => { S.ogt = v; redraw(); }, { fmt: v => v.toFixed(1) }),
            OL.slider("OGA (takes it off)", 0.1, 4, 0.1, S.oga, v => { S.oga = v; redraw(); }, { fmt: v => v.toFixed(1) }),
            OL.slider("kinase activity", 0, 4, 0.1, S.kinase, v => { S.kinase = v; redraw(); }, { fmt: v => v.toFixed(1) })],
          draw: (c, W, H, S) => {
            const udp = S.glc, onRate = S.ogt * udp / (udp + 0.6), occ = onRate / (onRate + S.oga);
            const free = 1 - occ, phos = free * S.kinase / (S.kinase + 1);
            const bar = (x, y, w, hh, v, col, lab, val) => { c.fillStyle = "#e2e8f0"; c.fillRect(x, y, w, hh); c.fillStyle = col; c.fillRect(x, y + hh * (1 - v), w, hh * v);
              c.fillStyle = "#334155"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(lab, x + w / 2, y + hh + 16);
              c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText(val, x + w / 2, y - 6); };
            bar(60, 60, 54, 150, Math.min(1, udp / 4), "#0891b2", "UDP-GlcNAc", (100 * Math.min(1, udp / 4)).toFixed(0) + " %");
            c.strokeStyle = "#64748b"; c.lineWidth = 2; c.fillStyle = "#64748b";
            c.beginPath(); c.moveTo(124, 130); c.lineTo(168, 130); c.stroke();
            c.beginPath(); c.moveTo(174, 130); c.lineTo(164, 126); c.lineTo(164, 134); c.closePath(); c.fill();
            bar(186, 60, 54, 150, occ, "#15803d", "O-GlcNAc on", (100 * occ).toFixed(0) + " %");
            bar(300, 60, 54, 150, phos, "#dc2626", "phosphate on", (100 * phos).toFixed(0) + " %");
            bar(414, 60, 54, 150, 1 - occ - phos > 0 ? 1 - occ - phos : 0, "#94a3b8", "bare", (100 * Math.max(0, 1 - occ - phos)).toFixed(0) + " %");
            c.fillStyle = "#0f172a"; c.font = "13px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("the same Ser/Thr residues, shared between two modifications", 520, 76);
            c.fillStyle = "#475569"; c.font = "12px -apple-system, sans-serif";
            const lines = occ > 0.6 ? ["Plenty of nutrient and strong OGT: most sites carry O-GlcNAc,", "and the kinase finds fewer free residues to phosphorylate.", "", "This is the nutrient-sensing arm: feed the cell more glucose", "and the hexosamine pathway raises UDP-GlcNAc, which raises", "O-GlcNAc on hundreds of proteins at once."]
              : occ < 0.2 ? ["Little O-GlcNAc: either the sugar supply is low or OGA is", "winning. The sites are left free, so phosphorylation takes", "over wherever a kinase is active.", "", "Cancer cells often push the hexosamine pathway up, which", "shifts this balance (module G9)."]
                : ["A balance: the two modifications share the residues, and", "which one you measure depends on the nutrient state of the", "cell at the moment you fixed it."];
            lines.forEach((t, i) => c.fillText(t, 520, 104 + i * 19));
            c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(500, 50); c.lineTo(500, 260); c.stroke();
            c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center";
            c.fillText("OGT and OGA are the only two enzymes doing this in mammals, for thousands of proteins", W / 2, 285);
          },
          note: "The competition with phosphorylation here is a model of the idea, not a measured rate; what the chapter states is that on a subset of proteins the two modifications compete for the same residues." },
        quotes: [{ src: "essentials4/ch19.txt", text: "In mammals, O-GlcNAc is dynamically added and removed from proteins by just two enzymes, the O-GlcNAc transferase (OGT) and the O-GlcNAcase (OGA).", cite: "Essentials ch. 19" },
          { src: "essentials4/ch19.txt", text: "The high-energy nucleotide sugar used by OGT is UDP-GlcNAc, which is synthesized by the hexosamine biosynthetic pathway (HBP).", cite: "Essentials ch. 19" },
          { src: "essentials4/ch19.txt", text: "On a subset of proteins, O-GlcNAc competes with phosphorylation for Ser/Thr residues.", cite: "Essentials ch. 19" },
          { src: "essentials4/ch19.txt", text: "Recently, changes in O-GlcNAc cycling have been shown in response to cellular stress, the cell cycle, developmental stages, neuron depolarization, nutrient sensing, and insulin signaling.", cite: "Essentials ch. 19" }],
        box: { h: "Why this matters for your imaging", p: ["O-GlcNAc is on the cytoplasmic face, so a probe that stains it on an intact cell is telling you the membrane is leaky, not that the sugar is outside (Theory <b>B1</b>, the topological rule).",
          "It is also the reason a GlcNAc-binding lectin is a poor choice for surface work without a permeability control."] } },
    ],
    numbers: [{ q: "A protein pool is 70 % O-GlcNAc-modified when OGA activity is 1. If OGA doubles while OGT and the sugar supply stay the same, what percentage carries O-GlcNAc? (the on-rate is unchanged)", answer: 100 * (7 / 3) / ((7 / 3) + 2), unit: "%", tol: 0.03, how: "Occupancy = on/(on+off). At 70 % the ratio on/off = 7/3, so on = 2.33. Doubling off to 2 gives 2.33/(2.33+2) = 54 %." }],
    words: [["Name three ways O-GlcNAc differs from every other glycan in this part.", "It is a single sugar that is never extended; it is in the cytosol and nucleus rather than the ER-Golgi lumen; and it is reversible, cycling on and off like phosphorylation. Only two enzymes, OGT and OGA, handle it in mammals."],
      ["Why is O-GlcNAc described as a nutrient sensor?", "Its donor, UDP-GlcNAc, is the end product of the hexosamine biosynthetic pathway, which draws on glucose, glutamine, acetyl-CoA and UTP; so the amount of donor, and with it the modification on thousands of proteins, tracks the metabolic state of the cell."]],
    next: "Next: <b>B7</b> leaves protein behind and looks at the glycans on lipids, the anchors made of sugar, and the long chains of the matrix."
  });

  // ---------------------------------------------------------------- B7
  OL.theory({ id: "tb7", refs: ["essentials4/ch11.txt", "essentials4/ch12.txt", "essentials4/ch17.txt", "essentials4/ch16.txt"], title: "B7 · Glycolipids, GPI anchors and glycosaminoglycans", sub: "the glycans that are not on a protein chain",
    blurb: "Three classes that break the pattern: sugars on a lipid, a sugar-and-lipid anchor that replaces a transmembrane domain, and the long repeating chains that fill the space between cells.",
    refs: [C11, C12, C16, C17],
    lead: ["Up to here every glycan has been attached to a polypeptide, but three large classes are not, and each solves a different problem.",
      "Glycosphingolipids put the sugar on a lipid, so the glycan sits in the membrane without any protein; GPI anchors use a glycan to tie a protein to the membrane instead of a transmembrane helix; and glycosaminoglycans are long repeating chains that hold water and bind proteins in the space around cells.",
      "They also behave differently in your experiments: a GPI-anchored protein can be released from a cell by a phospholipase, and hyaluronan is made at the plasma membrane rather than in the Golgi (Essentials of Glycobiology chapters 11, 12, 16 and 17)."],
    source: "Sources: Essentials of Glycobiology, 4th edition, chapters 11, 12, 16 and 17. Full citations under the page.",
    sections: [
      { h: "Glycosphingolipids: the sugar is on the lipid",
        p: ["A glycosphingolipid is a glycan attached directly to ceramide, a lipid, with no protein involved.",
          "The first one characterised was galactosylceramide, a single galactose on ceramide; adding sialic acids gives the gangliosides, which are abundant in the nervous system and are the GD2 and GD3 you met as tumour targets in module G9.",
          "Because the anchor is a lipid, these glycans cluster in the membrane with cholesterol and sphingolipids, so they present their sugars in patches rather than evenly — which matters when you measure nearest-neighbour distances."],
        quotes: [{ src: "essentials4/ch11.txt", text: "It consists of a single galactose residue in β-glycosidic linkage to the C-1 hydroxyl group of a lipid moiety called ceramide", cite: "Essentials ch. 11" }] },
      { h: "GPI anchors: a glycan instead of a transmembrane domain",
        p: ["Some proteins never cross the membrane at all: they are tied to it by a glycosylphosphatidylinositol anchor, built in advance and attached to the protein's carboxyl end in one step.",
          "The protein is made with a C-terminal signal that is cut off as the preassembled anchor is put on, so the mature protein is covalently joined to a lipid through a glycan.",
          "CD14, in module I3, is one of these, and so are many of the proteins lost in paroxysmal nocturnal haemoglobinuria, where an early step in anchor synthesis fails."],
        demo: { title: "Anchor a protein three ways and test it", lead: "Compare a transmembrane protein, a GPI-anchored one and a glycolipid. Add a phospholipase and see which ones come off the cell — this is the classic experiment that revealed GPI anchors in the first place.",
          h: 290, state: { plc: false },
          controls: (S, redraw) => { const b = OL.h("button", { class: "btn expbtn", onclick: () => { S.plc = !S.plc; redraw(); } }, "add phospholipase C");
            b.sync = S2 => { b.textContent = S2.plc ? "✓ phospholipase added — wash it off" : "add phospholipase C"; }; b.sync(S); return [b]; },
          draw: (c, W, H, S) => {
            const mem = 190;
            c.fillStyle = "#fde68a"; c.fillRect(0, mem, W, 26); c.strokeStyle = "#a16207"; c.lineWidth = 2;
            c.beginPath(); c.moveTo(0, mem); c.lineTo(W, mem); c.stroke(); c.beginPath(); c.moveTo(0, mem + 26); c.lineTo(W, mem + 26); c.stroke();
            c.fillStyle = "#92400e"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("plasma membrane", 10, mem + 46);
            const released = S.plc;
            // 1 transmembrane
            const tm = 160;
            c.strokeStyle = "#1d4ed8"; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(tm, mem + 34); c.lineTo(tm, mem - 36); c.stroke();
            c.fillStyle = "#1d4ed8"; c.beginPath(); c.arc(tm, mem - 48, 16, 0, 2 * Math.PI); c.fill();
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("transmembrane", tm, 268);
            c.fillStyle = "#475569"; c.font = "11px -apple-system, sans-serif"; c.fillText("a helix crosses the bilayer", tm, 284);
            // 2 GPI anchored
            const gp = 460, lift = released ? 90 : 0;
            if (!released) { c.strokeStyle = "#b45309"; c.lineWidth = 5; c.beginPath(); c.moveTo(gp - 8, mem + 24); c.lineTo(gp - 8, mem + 4); c.moveTo(gp + 8, mem + 24); c.lineTo(gp + 8, mem + 4); c.stroke(); }
            const gy = mem - 6 - lift;
            SNFG.symbol(c, gp, gy, "Man", 13, { lw: 0.8 }); SNFG.symbol(c, gp, gy - 16, "Man", 13, { lw: 0.8 }); SNFG.symbol(c, gp, gy - 32, "GlcNAc", 13, { lw: 0.8 });
            c.strokeStyle = "#b45309"; c.lineWidth = 2; c.beginPath(); c.moveTo(gp, gy + 8); c.lineTo(gp, mem + 4 - lift); c.stroke();
            c.fillStyle = "#15803d"; c.beginPath(); c.arc(gp, gy - 54, 16, 0, 2 * Math.PI); c.fill();
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText("GPI-anchored", gp, 268);
            c.fillStyle = "#475569"; c.font = "11px -apple-system, sans-serif"; c.fillText("held by a glycan on a lipid", gp, 284);
            if (released) { c.fillStyle = "#b91c1c"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText("released into the medium", gp, gy - 84); }
            // 3 glycolipid
            const gl = 760;
            c.strokeStyle = "#7c3aed"; c.lineWidth = 5; c.beginPath(); c.moveTo(gl - 7, mem + 24); c.lineTo(gl - 7, mem + 2); c.moveTo(gl + 7, mem + 24); c.lineTo(gl + 7, mem + 2); c.stroke();
            SNFG.symbol(c, gl, mem - 12, "Gal", 14, { lw: 0.9 }); SNFG.symbol(c, gl, mem - 30, "Neu5Ac", 14, { lw: 0.9 });
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText("glycolipid", gl, 268);
            c.fillStyle = "#475569"; c.font = "11px -apple-system, sans-serif"; c.fillText("sugar straight on ceramide", gl, 284);
            c.fillStyle = "#0f172a"; c.font = "13px -apple-system, sans-serif"; c.textAlign = "center";
            c.fillText(released ? "Phospholipase C cuts the lipid off the GPI anchor: only that protein is released, and that is how GPI anchors were discovered."
              : "All three sit in the membrane. Add the phospholipase and see which one is not really anchored by protein at all.", W / 2, 36);
          },
          note: "In the original 1963 observation a crude bacterial phospholipase C selectively released alkaline phosphatase from cells; it was the selectivity that gave the anchor away." },
        quotes: [{ src: "essentials4/ch12.txt", text: "The reaction involves two complex substrates, the preassembled GPI precursor and the carboxyl terminus of a partially folded nascent protein", cite: "Essentials ch. 12" }] },
      { h: "Glycosaminoglycans and the space between cells",
        p: ["Glycosaminoglycans are long unbranched chains of a repeating disaccharide, and in all but one case they are attached to a core protein, making a proteoglycan.",
          "Most of them start with the same trick: a xylose is put on a serine of the core protein, extended to a short linker, and then the repeating chain is built on that.",
          "Hyaluronan is the exception on every count: it has no core protein, is not sulfated, and is made at the plasma membrane and pushed straight out, which is how a cell can surround itself with a coat far larger than itself (module G9's tumour hyaluronan)."],
        quotes: [{ src: "essentials4/ch17.txt", text: "Xylosyltransferase initiates the process using UDP-xylose as donor.", cite: "Essentials ch. 17" },
          { src: "essentials4/ch16.txt", text: "Animal cells and some bacteria produce hyaluronan, a high-molecular-weight, nonsulfated glycosaminoglycan synthesized at the cell surface and extruded into the extracellular environment.", cite: "Essentials ch. 16" },
          { src: "essentials4/ch16.txt", text: "In contrast to the other classes of glycosaminoglycans, hyaluronan is not further modified by sulfation or by epimerization of the glucuronic acid moiety to iduronic acid", cite: "Essentials ch. 16" }] },
    ],
    numbers: [{ q: "A hyaluronan chain of 2,000 disaccharides has a disaccharide mass of about 400 Da. What is the chain's mass, in kDa?", answer: 800, unit: "kDa", tol: 0.02, how: "2,000 × 400 Da = 800,000 Da = 800 kDa, far larger than most proteins — and a single cell can carry a coat of these." }],
    words: [["How would you show that a surface protein is GPI-anchored rather than transmembrane?", "Treat intact cells with a phosphatidylinositol-specific phospholipase C and look for selective release of that protein into the medium while transmembrane proteins stay. That selectivity is how GPI anchors were first found."],
      ["Name three ways hyaluronan differs from the other glycosaminoglycans.", "It carries no core protein, it is not sulfated or epimerised, and it is synthesised at the plasma membrane and extruded directly outwards rather than being built in the Golgi."]],
    next: "Next: <b>B10</b> asks the question this whole part has been circling: if there is no template, what actually decides a cell's glycans?"
  });

  // ---------------------------------------------------------------- B10
  OL.theory({ id: "tb10", refs: ["essentials4/ch01.txt", "essentials4/ch08.txt", "essentials4/ch06.txt"], title: "B10 · No template", sub: "what decides a cell's glycans, if not a gene for each one",
    blurb: "The central structural fact of the field: glycans are not transcribed and translated, they are the output of a set of competing enzymes — which is why they are heterogeneous, cell-type specific, and so hard to predict.",
    refs: [C1, C6, C8],
    lead: ["A protein's sequence is written down in a gene and copied; a glycan's structure is not written down anywhere.",
      "What is inherited is a set of enzymes, each with its own specificity, abundance and position in the Golgi, and the glycan that comes out is whatever that set produces on the molecules that pass through.",
      "This single fact explains almost everything awkward about glycobiology: why one protein carries a distribution of glycoforms rather than one structure, why the same protein is glycosylated differently in two cell types, and why you cannot read a glycan off a genome (Essentials of Glycobiology chapters 1 and 8)."],
    source: "Sources: Essentials of Glycobiology, 4th edition, chapters 1, 6 and 8. Full citations under the page.",
    sections: [
      { h: "Why the field was late",
        p: ["The reason glycobiology lagged behind genetics and protein science is written plainly in the first chapter of the textbook: you cannot predict these structures from the DNA.",
          "There is no base-pairing step, no proofreading against a master copy, and no simple colinearity between a gene and a product.",
          "What there is instead is a cell's expressed set of glycosylation genes, and the structures follow from it."],
        quotes: [{ src: "essentials4/ch01.txt", text: "This was in part because of their inherent structural complexity, the difficulty in determining their sequences, and the fact that their biosynthesis could not be directly predicted from a DNA template.", cite: "Essentials ch. 1" },
          { src: "essentials4/ch08.txt", text: "Thus, the glycan complement of a cell depends on which genes are actively transcribed and which transcripts are translated and stably expressed.", cite: "Essentials ch. 8" }] },
      { h: "What takes the place of a template",
        p: ["Four things together decide the product, and all four are things you can measure or change in an experiment.",
          "Each one is a lever in the modules you have already used: donor supply in B2 and G10, enzyme levels in G3, G4 and G9, order and position in B1, and transit time in B1 and G3."],
        list: [["Which enzymes the cell expresses", "a missing transferase removes exactly one feature; an extra one adds it (B3, G9)"],
          ["How much donor reaches the Golgi", "a starved donor pool leaves chains short even with the enzyme present (B2)"],
          ["Where the enzymes sit along the Golgi", "the order of compartments is the order of reactions (B1)"],
          ["How long each molecule spends there", "a fast-moving protein meets fewer reactions, so sites are left unfinished"]],
        demo: { title: "Make a glycoform distribution without a template", lead: "Set the enzymes and the time in the Golgi, and watch what comes out: not one structure but a distribution. Nothing here is copied from a template — the pattern is simply what these rates produce.",
          h: 310, state: { gal: 1, sia: 0.8, fuc: 0.4, tau: 1 },
          controls: (S, redraw) => [
            OL.slider("galactosyltransferase", 0, 3, 0.05, S.gal, v => { S.gal = v; redraw(); }, { fmt: v => v.toFixed(2) }),
            OL.slider("sialyltransferase", 0, 3, 0.05, S.sia, v => { S.sia = v; redraw(); }, { fmt: v => v.toFixed(2) }),
            OL.slider("fucosyltransferase", 0, 3, 0.05, S.fuc, v => { S.fuc = v; redraw(); }, { fmt: v => v.toFixed(2) }),
            OL.slider("time in the Golgi", 0.2, 4, 0.05, S.tau, v => { S.tau = v; redraw(); }, { fmt: v => v.toFixed(2) })],
          draw: (c, W, H, S) => {
            const pg = 1 - Math.exp(-S.gal * S.tau), ps = pg * (1 - Math.exp(-S.sia * S.tau)), pf = 1 - Math.exp(-S.fuc * S.tau);
            const forms = [["bare GlcNAc", (1 - pg) * (1 - pf), "#94a3b8"], ["+ Gal", (pg - ps) * (1 - pf), "#eab308"],
              ["+ Gal + Sia", ps * (1 - pf), "#7c3aed"], ["+ Fuc", (1 - pg) * pf, "#dc2626"],
              ["+ Gal + Fuc", (pg - ps) * pf, "#f59e0b"], ["+ Gal + Sia + Fuc", ps * pf, "#0f766e"]];
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("one protein, one cell, one moment: the glycoforms that come out", 40, 28);
            let x = 40; const top = 50, bw = 880;
            forms.forEach(([name, v, col]) => { const w = bw * v;
              if (w > 1) { c.fillStyle = col; c.fillRect(x, top, w, 34); if (w > 54) { c.fillStyle = "#fff"; c.font = "bold 11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText((100 * v).toFixed(0) + " %", x + w / 2, top + 22); } }
              x += w; });
            let lx = 40, ly = 104;
            forms.forEach(([name, v, col]) => { if (v < 0.005) return;
              c.fillStyle = col; c.fillRect(lx, ly - 9, 12, 12); c.fillStyle = "#334155"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "left";
              const t = name + "  " + (100 * v).toFixed(1) + " %"; c.fillText(t, lx + 17, ly + 1);
              lx += 20 + c.measureText(t).width + 18; if (lx > 760) { lx = 40; ly += 22; } });
            const n = forms.filter(f => f[1] > 0.02).length;
            c.fillStyle = "#0f172a"; c.font = "13px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText(n + " different structures above 2 % — from one protein, one cell and no template at all.", 40, ly + 44);
            c.fillStyle = "#475569"; c.font = "12px -apple-system, sans-serif";
            c.fillText("Shorten the time in the Golgi and the unfinished forms grow; raise one enzyme and its product takes over.", 40, ly + 68);
            c.fillText("Every lever here is something a cell really changes: expression level, donor supply, and transit time.", 40, ly + 88);
            c.fillStyle = "#0f766e"; c.font = "12px -apple-system, sans-serif";
            c.fillText("This is why a mass spectrum of one glycoprotein is a spectrum, not a single peak.", 40, ly + 116);
          },
          note: "The rates here are illustrative; the shape of the result — a distribution rather than a structure — is the real point, and it is what you measure in any glycoproteomics experiment." },
        quotes: [{ src: "essentials4/ch06.txt", text: "Generally speaking, the enzymes that elongate glycans act sequentially so that the product of one enzyme yields a preferred acceptor substrate for the subsequent action of another.", cite: "Essentials ch. 6" }] },
      { h: "What follows for your own measurements",
        p: ["If the output is a distribution set by rates, then three habits follow, and they are worth stating as rules.",
          "First, compare like with like: two samples are only comparable if they were grown, labeled and processed the same way, because every one of those steps touches the rates.",
          "Second, expect heterogeneity and report it rather than averaging it away; a single number for a glycan on a protein is almost always hiding a distribution.",
          "Third, when something changes, look for the enzyme or the supply that changed, because those are the only things that can have changed."],
        box: { h: "Where you have already used this", p: ["<b>G3</b> the Golgi as a mixture of glycoforms; <b>G4</b> a race between enzymes for every site; <b>G9</b> oncogenic programs moving enzyme levels; <b>G10</b> labeling that samples that distribution, incompletely.",
          "And the reason a lectin panel needs identical protocols between conditions is exactly this: you are comparing rates, not reading a sequence."] } },
    ],
    numbers: [{ q: "Three independent modifications each occur on 50 % of molecules. How many distinct glycoforms can that one site produce, and what fraction carries all three?", answer: 8, unit: "glycoforms", tol: 0.001, how: "2³ = 8 combinations; the fraction with all three is 0.5³ = 12.5 %. Heterogeneity grows exponentially with the number of independent steps." }],
    words: [["Why is a glycan not predictable from the genome in the way a protein is?", "Because there is no template for it. The genome encodes the enzymes, not the structure; what comes out depends on which enzymes are expressed, how much donor reaches them, where they sit in the Golgi and how long each molecule spends there, so the product is a distribution set by rates."],
      ["Give three experimental habits that follow from there being no template.", "Compare only samples treated identically, since every step changes the rates; report heterogeneity instead of averaging it into one number; and when something changes, look for a change in an enzyme or in donor supply, because nothing else can have changed."]],
    next: "That closes Part B. Part C asks how proteins read what Part B has built, starting from <b>C1</b>."
  });
})();
