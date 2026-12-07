// Glycobiology Lab, Theory B4 (N-glycosylation, Essentials ch. 9) and B5 (mucin-type O-GalNAc glycans, ch. 10).
// Each page carries a hands-on piece in the flow of the reading. Quotes are checked against the chapter text.
(() => {
  const C9 = "essentials4/ch09.txt", C10 = "essentials4/ch10.txt";

  // ---------------------------------------------------------------- B4
  OL.theory({ id: "tb4", refs: ["essentials4/ch09.txt"], title: "B4 · N-glycosylation", sub: "one precursor, three classes, and why the variety comes from trimming",
    blurb: "The whole N-glycan pathway in one page: built on a lipid, transferred whole onto N-X-S/T, trimmed back, then rebuilt into oligomannose, hybrid or complex.",
    refs: [C9],
    lead: ["Every N-glycan in every eukaryote starts life as the same molecule, which is a remarkable thing to say about a class so diverse.",
      "A 14-sugar block is assembled on a lipid carrier, dolichol, and transferred in one piece onto an asparagine in the sequence Asn-X-Ser/Thr; everything that distinguishes one mature N-glycan from another happens afterwards, by cutting the block back and building it up again.",
      "That is why a single cell makes oligomannose, hybrid and complex glycans side by side from one starting structure: each molecule passes the trimming and branching enzymes once, and how far it gets depends on timing and access (Essentials of Glycobiology chapter 9)."],
    source: "Source: Essentials of Glycobiology, 4th edition, chapter 9 (N-Glycans). Full citation under the page.",
    sections: [
      { h: "The shared core and the three classes",
        p: ["Every mature N-glycan keeps the same five-sugar core, and the class is decided by what extends it.",
          "Oligomannose glycans are extended only by mannose; complex glycans have antennae started by GlcNAc; hybrid glycans have one of each, mannose on one arm and an antenna on the other.",
          "Learning to name the class from a picture is worth a few minutes, because the class tells you how far through the Golgi that molecule got."],
        list: [["Oligomannose", "only mannose extends the core; it never met MGAT1, or never reached the enzymes that act after it"],
          ["Hybrid", "mannose on the α1-6 arm, an antenna on the α1-3 arm: caught halfway"],
          ["Complex", "antennae on both arms, started by GlcNAc, usually extended with galactose and capped with sialic acid"]],
        quotes: [{ src: "essentials4/ch09.txt", text: "All eukaryotic N-glycans share a common core sequence, Manα1-3(Manα1-6)Manβ1-4GlcNAcβ1–4GlcNAcβ1–Asn-X-Ser/Thr, and are classified into three types: (1) oligomannose, in which only Man residues extend the core; (2) complex, in which “antennae” initiated by GlcNAc extend the core", cite: "Essentials ch. 9" }] },
      { h: "Built on a lipid, transferred whole",
        p: ["The precursor is assembled on dolichol phosphate, starting on the cytosolic face of the ER and flipping into the lumen partway through.",
          "The first reaction is the one tunicamycin blocks, which is why tunicamycin removes N-glycosylation altogether rather than changing it.",
          "The finished 14-sugar block is then transferred onto an asparagine in a sequon by the oligosaccharyltransferase complex — and not every sequon gets one, which is why a sequon in a sequence is a candidate, not a certainty (module G3 finds the sequons in your own receptors)."],
        demo: { title: "Build the precursor and transfer it", lead: "Step through the assembly on dolichol and the transfer onto the protein. Switch tunicamycin on and watch the whole pathway fail at the first reaction.",
          h: 300, state: { step: 0, tunica: false },
          controls: (S, redraw) => {
            const back = OL.h("button", { class: "btn", onclick: () => { S.step = Math.max(0, S.step - 1); redraw(); } }, "◀ back");
            const fwd = OL.h("button", { class: "btn expbtn", onclick: () => { S.step = Math.min(4, S.step + 1); redraw(); } }, "next ▶");
            const tun = OL.h("button", { class: "btn", onclick: () => { S.tunica = !S.tunica; S.step = 0; redraw(); } }, "tunicamycin");
            tun.sync = S2 => { tun.style.cssText = S2.tunica ? "background:#fee2e2;border-color:#dc2626;color:#991b1b;font-weight:600" : ""; }; tun.sync(S);
            return [back, fwd, tun];
          },
          draw: (c, W, H, S) => {
            const mem = 150;
            c.fillStyle = "#e0f2fe"; c.fillRect(0, mem, W, 22); c.strokeStyle = "#0369a1"; c.lineWidth = 2;
            c.beginPath(); c.moveTo(0, mem); c.lineTo(W, mem); c.stroke(); c.beginPath(); c.moveTo(0, mem + 22); c.lineTo(W, mem + 22); c.stroke();
            c.fillStyle = "#0369a1"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("cytosol", 10, mem - 8); c.fillText("ER lumen", 10, mem + 42);
            const dol = (x, up) => { c.strokeStyle = "#b45309"; c.lineWidth = 2.4; c.beginPath();
              for (let i = 0; i <= 10; i++) { const y = up ? mem - 4 - i * 4 : mem + 26 + i * 4; const xx = x + (i % 2 ? 7 : -7); i ? c.lineTo(xx, y) : c.moveTo(x, y); } c.stroke(); };
            if (S.tunica) {
              c.fillStyle = "#b91c1c"; c.font = "bold 15px -apple-system, sans-serif"; c.textAlign = "center";
              c.fillText("tunicamycin blocks the very first reaction: no GlcNAc on dolichol", W / 2, 90);
              c.fillStyle = "#475569"; c.font = "13px -apple-system, sans-serif";
              c.fillText("so no precursor is made, no N-glycan is transferred, and the protein stays bare.", W / 2, 114);
              dol(300, true); c.strokeStyle = "#b91c1c"; c.lineWidth = 4;
              c.beginPath(); c.moveTo(330, 86); c.lineTo(370, 126); c.moveTo(370, 86); c.lineTo(330, 126); c.stroke();
              c.fillStyle = "#334155"; c.font = "12px -apple-system, sans-serif"; c.fillText("dolichol-P, still empty", 300, mem - 20);
              return;
            }
            const steps = ["GlcNAc-1-P is put on dolichol phosphate, on the cytosolic face",
              "the chain is extended to GlcNAc₂Man₅, still facing the cytosol",
              "the whole lipid-linked glycan is flipped into the ER lumen",
              "four more mannoses and three glucoses are added from Dol-P-Man and Dol-P-Glc: 14 sugars",
              "the oligosaccharyltransferase moves the block onto an Asn in a sequon N-X-S/T"];
            const up = S.step <= 1;
            if (S.step < 4) dol(300, up);
            const base = up ? mem - 48 : mem + 70;
            const nodes = {};
            const add = (id, res, gx, gy, par) => { nodes[id] = [res, [gx, gy], par || null, ""]; };
            add("1", "GlcNAc", 0, 0); if (S.step >= 1) add("2", "GlcNAc", 0, 1, "1");
            if (S.step >= 1) { add("3", "Man", 0, 2, "2"); add("4", "Man", -0.8, 3, "3"); add("5", "Man", 0.8, 3, "3");
              add("6", "Man", -1.3, 4, "4"); add("7", "Man", -0.5, 4, "4"); }
            if (S.step >= 3) { add("8", "Man", 0.5, 4, "5"); add("9", "Man", 1.1, 4, "5"); add("10", "Man", 1.7, 4, "5"); add("11", "Man", -1.8, 5, "6");
              add("g1", "Glc", -1.3, 5, "6"); add("g2", "Glc", -1.3, 6, "g1"); add("g3", "Glc", -1.3, 7, "g2"); }
            const gx0 = S.step >= 4 ? 640 : 300, gy0 = S.step >= 4 ? mem + 110 : base;
            if (S.step >= 4) { c.strokeStyle = "#475569"; c.lineWidth = 5; c.beginPath(); c.moveTo(560, mem + 120); c.lineTo(720, mem + 120); c.stroke();
              c.fillStyle = "#334155"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("Asn-X-Ser/Thr", 640, mem + 136);
              c.strokeStyle = "#475569"; c.lineWidth = 2; c.beginPath(); c.moveTo(640, mem + 116); c.lineTo(640, mem + 104); c.stroke(); }
            SNFG.tree(c, nodes, gx0, S.step >= 4 ? mem + 96 : (up ? base : base), 17, 13, { labels: false });
            if (S.step === 2) { c.strokeStyle = "#7c3aed"; c.fillStyle = "#7c3aed"; c.lineWidth = 2.5;
              c.beginPath(); c.moveTo(420, mem - 20); c.quadraticCurveTo(470, mem + 11, 420, mem + 44); c.stroke();
              c.font = "12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("flipped", 440, mem + 16); }
            c.fillStyle = "#0f172a"; c.font = "13px -apple-system, sans-serif"; c.textAlign = "center";
            c.fillText((S.step + 1) + " of 5 · " + steps[S.step], W / 2, 24);
          },
          note: "Notice where the chain is while it is being built: half of it is made facing the cytosol and then flipped, which is why both sides of the membrane need their own donors." },
        quotes: [{ src: "essentials4/ch09.txt", text: "N-Glycan synthesis begins with the transfer of GlcNAc-1-P from UDP-GlcNAc to Dol-P to generate dolichol pyrophosphate N-acetylglucosamine (Dol-P-P-GlcNAc). This reaction is inhibited by tunicamycin, which blocks N-glycan synthesis.", cite: "Essentials ch. 9" },
          { src: "essentials4/ch09.txt", text: "The 14-sugar oligosaccharide is transferred to the Asn side chain within the sequon N-X-S/T by an oligosaccharyltransferase complex (OST) of 8-9 transmembrane proteins.", cite: "Essentials ch. 9" },
          { src: "essentials4/ch09.txt", text: "However, not all Asn residues in this sequon are N-glycosylated, as discussed below.", cite: "Essentials ch. 9" }] },
      { h: "Trimming is a quality control test",
        p: ["The three glucoses on the end of the precursor are not decoration: they are a tag the cell reads to decide whether the protein has folded.",
          "Glucosidase I takes off the outermost glucose and glucosidase II the two inner ones; the lectins calnexin and calreticulin hold the glycoprotein while it folds, and UGGT puts a glucose back if it is not folded yet.",
          "A protein that keeps failing is sent for degradation, so the same sugars that will later become a recognition signal first serve as a folding checklist (Essentials ch. 39 covers the cycle in detail)."],
        quotes: [{ src: "essentials4/ch09.txt", text: "Both glucosidases function in the lumen of the ER, with α-glucosidase I acting specifically on the terminal α1–2Glc and α-glucosidase II sequentially removing the two inner α1–3Glc residues.", cite: "Essentials ch. 9" },
          { src: "essentials4/ch09.txt", text: "These reactions are intimately associated with the folding of the glycoprotein assisted by the lectins calnexin and calreticulin and the UDP-glucose:glycoprotein glucosyltransferase (UGGT), which together determine whether the glycoprotein with Man9GlcNAc2 continues to the Golgi or is degraded", cite: "Essentials ch. 9" }] },
      { h: "The branch point: MGAT1",
        p: ["Once the glycan has been cut back to Man5GlcNAc2, one enzyme decides whether it will ever become complex.",
          "MGAT1 adds the first GlcNAc to the α1-3 arm, and only after that can the mannosidase remove two more mannoses and the other branching enzymes act.",
          "Without MGAT1 the glycan stays oligomannose for ever, which is why it is the classic knockout in this field and why module G3 lets you switch it off and watch everything downstream vanish."],
        quotes: [{ src: "essentials4/ch09.txt", text: "The action of MGAT1 on Man5GlcNAc2 in the medial-Golgi initiates the first branch of a complex or hybrid N-glycan.", cite: "Essentials ch. 9" }],
        box: { h: "Where to go next", p: ["Module <b>G3</b> runs this pathway as a simulation: block each enzyme, read the product with Endo H and lectins, and find the sequons in your own receptors.",
          "Module <b>G9</b> shows what happens when the branching enzymes are turned up in a tumour, and <b>B8</b> covers what is put on the ends."] } },
    ],
    numbers: [{ q: "The precursor carries 14 sugars: 2 GlcNAc, 9 Man and 3 Glc. After the ER glucosidases and the mannosidases have cut it back to Man5GlcNAc2, how many sugars have been removed?", answer: 7, unit: "sugars", tol: 0.001, how: "14 − 7 = 7 removed (3 glucoses and 4 mannoses). Nearly half the precursor is thrown away before the rebuilding starts." },
      { q: "A protein has 6 sequons. If each is glycosylated independently with probability 0.7, how many sites carry a glycan on average?", answer: 4.2, unit: "sites", tol: 0.02, how: "6 × 0.7 = 4.2. A sequon is a candidate, not a certainty, which is why predicted and measured site counts differ." }],
    words: [["Why do oligomannose, hybrid and complex glycans all come from one precursor?", "Because the precursor is transferred whole and then trimmed; what a molecule becomes depends on how far it gets through the trimming and branching enzymes as it passes through the Golgi. Oligomannose never got past MGAT1, hybrid got one antenna, complex got antennae on both arms."],
      ["What do the three glucoses on the precursor do?", "They are a folding tag: glucosidases remove them, calnexin and calreticulin hold the glycoprotein while it folds, and UGGT adds a glucose back if it is still unfolded, so the protein cycles until it passes or is degraded."]],
    next: "Next: <b>B5</b> does the same for the other great class, the mucin-type O-glycans."
  });

  // ---------------------------------------------------------------- B5
  OL.theory({ id: "tb5", refs: ["essentials4/ch10.txt"], title: "B5 · Mucin-type O-glycans", sub: "no precursor, no sequon: built one sugar at a time",
    blurb: "The opposite design to N-glycans: initiation by any of twenty enzymes on any Ser or Thr, four core structures in competition, and a protein that becomes a rod because of its sugars.",
    refs: [C10],
    lead: ["Mucin-type O-glycosylation is the mirror image of N-glycosylation, and setting the two side by side is the fastest way to understand either.",
      "There is no lipid-linked precursor and no consensus sequence: a GalNAc is simply put on a serine or threonine by one of about twenty enzymes, and the chain is built outwards from there.",
      "Because there is no sequon, you cannot predict the sites from the sequence; and because twenty enzymes with overlapping preferences compete for them, which sites are used is itself a property of the cell type (Essentials of Glycobiology chapter 10)."],
    source: "Source: Essentials of Glycobiology, 4th edition, chapter 10 (O-GalNAc Glycans). Full citation under the page.",
    sections: [
      { h: "Initiation without a rule",
        p: ["The first sugar is GalNAc, put directly on the hydroxyl of a serine or threonine by a polypeptide GalNAc transferase.",
          "Humans have about twenty of these enzymes, with different tissue distributions and overlapping but not identical site preferences, and some only act on peptides that already carry a GalNAc nearby.",
          "The result is that O-glycosylation is dense and patchy at the same time: in a mucin's PTS domain almost every Ser and Thr is used, while elsewhere on the same protein a perfectly good Thr may be left bare."],
        quotes: [{ src: "essentials4/ch10.txt", text: "Mucins are the class of glycoproteins carrying the greatest number of O-GalNAc glycans (also called mucin-type O-glycans), but this posttranslational modification is common among many glycoproteins.", cite: "Essentials ch. 10" }] },
      { h: "Four cores, decided by competition",
        p: ["After the GalNAc, a small set of enzymes compete for it, and which one acts first fixes the core for good.",
          "C1GalT1, with its chaperone COSMC, makes core 1; GCNT1 can then turn core 1 into core 2; B3GNT6 makes core 3, which GCNT3 can turn into core 4; and a sialyltransferase that caps the bare GalNAc produces sialyl-Tn, which is a dead end.",
          "All four cores can then be extended, branched and capped with the terminal structures from B8, which is where selectin ligands and blood group antigens appear."],
        demo: { title: "Race the enzymes for one serine", lead: "Set how active each enzyme is and run a few hundred sites through. Every site is an independent race: whichever enzyme acts first decides the core, and the losers never get a turn.",
          h: 300, state: { c1: 1, st6: 0.05, b3: 0.1, gcnt1: 0.6, st3: 0.6, cosmc: true, res: null },
          controls: (S, redraw) => {
            const sl = (lab, k, max) => OL.slider(lab, 0, max, 0.05, S[k], v => { S[k] = v; S.res = null; redraw(); }, { fmt: v => v.toFixed(2) });
            const cos = OL.h("button", { class: "btn", onclick: () => { S.cosmc = !S.cosmc; S.res = null; redraw(); } }, "COSMC");
            cos.sync = S2 => { cos.style.cssText = S2.cosmc ? "" : "background:#fee2e2;border-color:#dc2626;color:#991b1b;font-weight:600"; }; cos.sync(S);
            return [sl("C1GalT1 (core 1)", "c1", 3), sl("ST6GALNAC1 (sialyl-Tn)", "st6", 3), sl("B3GNT6 (core 3)", "b3", 3),
              sl("GCNT1 (core 2)", "gcnt1", 3), sl("ST3GAL1 (sialyl-T)", "st3", 3), cos];
          },
          draw: (c, W, H, S) => {
            const tau = 3, c1 = S.cosmc ? S.c1 : 0;
            const K1 = c1 + S.st6 + S.b3, e1 = Math.exp(-K1 * tau), w1 = K1 > 0 ? (1 - e1) / K1 : 0;
            const K2 = S.gcnt1 + S.st3, e2 = Math.exp(-K2 * tau), w2 = K2 > 0 ? (1 - e2) / K2 : 0;
            const e3 = 1, T0 = c1 * w1, C3 = S.b3 * w1;
            const frac = { "Tn": e1, "sialyl-Tn": S.st6 * w1, "core 1 (T)": T0 * e2, "sialyl-T": T0 * S.st3 * w2, "core 2": T0 * S.gcnt1 * w2, "core 3": C3 };
            const cols = { "Tn": "#f59e0b", "sialyl-Tn": "#a855f7", "core 1 (T)": "#eab308", "sialyl-T": "#7c3aed", "core 2": "#2563eb", "core 3": "#0891b2" };
            const keys = Object.keys(frac);
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("what 100 serines end up carrying", 40, 30);
            keys.forEach((k, i) => { const y = 48 + i * 40, v = frac[k];
              c.fillStyle = "#334155"; c.font = "12px -apple-system, sans-serif"; c.fillText(k, 40, y + 14);
              c.fillStyle = "#e2e8f0"; c.fillRect(170, y, 330, 20); c.fillStyle = cols[k]; c.fillRect(170, y, 330 * v, 20);
              c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText((100 * v).toFixed(0) + " %", 510, y + 15); });
            const tn = frac["Tn"] + frac["sialyl-Tn"];
            c.fillStyle = tn > 0.5 ? "#b91c1c" : "#15803d"; c.font = "bold 14px -apple-system, sans-serif";
            c.fillText(tn > 0.5 ? "truncated: this surface looks like a tumour mucin" : "a normally built mucin", 580, 70);
            c.fillStyle = "#475569"; c.font = "12px -apple-system, sans-serif";
            const msg = !S.cosmc ? ["Without COSMC the T synthase cannot fold, so core 1", "never forms and everything stops at Tn or sialyl-Tn.", "This is what is seen when COSMC is silenced in tumours."]
              : S.st6 > 1 ? ["A high ST6GALNAC1 caps the bare GalNAc as sialyl-Tn,", "which cannot be extended: another route to a truncated", "surface, and one seen in carcinomas."]
                : ["Raise GCNT1 and core 2 wins over sialyl-T: that is the", "switch an activated T cell throws to build selectin ligands.", "Lower it and the mucin ends short."];
            msg.forEach((t, i) => c.fillText(t, 580, 100 + i * 20));
            c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(560, 44); c.lineTo(560, 270); c.stroke();
          },
          note: "The exact same race is simulated site by site in module G4; here it is solved exactly, so you can see the whole distribution move as you change one enzyme." },
        quotes: [{ src: "essentials4/ch10.txt", text: "All four core structures (boxed) may be extended, branched, and terminated with Fuc, Sia, or blood group antigenic determinants", cite: "Essentials ch. 10" },
          { src: "essentials4/ch10.txt", text: "The O-GalNAc glycans expressed on a mucin are the result of the spectrum of glycosyltransferases active in the cell type producing the mucin.", cite: "Essentials ch. 10" }] },
      { h: "Why a mucin is a rod",
        p: ["Mucins carry their glycans in dense blocks called PTS domains, named for the proline, threonine and serine they are made of.",
          "Half to four-fifths of a mucin's mass is sugar, and the glycans are packed so closely along the backbone that they force it into an extended rod rather than letting it fold.",
          "That is the structural reason a mucin reaches 80 nm from the membrane and behaves as the bulky polymer of module B9: the sugars are not decorating a protein, they are holding it straight."],
        quotes: [{ src: "essentials4/ch10.txt", text: "Mucins are characterized by having densely glycosylated regions, previously termed “variable number tandem repeat” (VNTR) regions, but now called PTS domains (for the abundance of proline, threonine, and serine), which carry the majority of the O-GalNAc glycans on Ser and Thr residues (50%–80% of their molecular weight)", cite: "Essentials ch. 10" }],
        box: { h: "N-glycans against O-glycans, side by side", p: ["<b>Start:</b> N-glycans from a preassembled 14-sugar block; O-glycans from a single GalNAc.<br><b>Site rule:</b> N-glycans need the sequon N-X-S/T; O-glycans have none.<br><b>Enzymes that initiate:</b> one OST complex; about twenty GalNAc transferases.<br><b>Where the variety is made:</b> N-glycans by trimming and rebuilding; O-glycans from the first reaction onwards.<br><b>Effect on the protein:</b> N-glycans help it fold; dense O-glycans stop it folding and make a rod."] } },
    ],
    numbers: [{ q: "A mucin is 60 % sugar by mass and its protein backbone weighs 120 kDa. What is the mass of the whole glycoprotein? (kDa)", answer: 300, unit: "kDa", tol: 0.02, how: "If protein is 40 % of the total, total = 120/0.4 = 300 kDa, of which 180 kDa is sugar." },
      { q: "A PTS domain has 100 Ser and Thr residues and 85 of them carry a glycan. If each glycan is on average 3 sugars, how many sugars does that domain carry?", answer: 255, unit: "sugars", tol: 0.02, how: "85 × 3 = 255. This density is what forces the backbone into a rod." }],
    cases: [{ title: "a mucin that stops short", story: "A carcinoma line shows strong staining with VVA (which reads the bare Tn antigen) and almost none for core 2.", q: "Give two different enzyme changes that could produce this, and say how you would tell them apart.",
      a: "Either COSMC is lost, so C1GalT1 cannot fold and core 1 never forms; or ST6GALNAC1 is overexpressed and caps the GalNAc as sialyl-Tn before C1GalT1 can act. Tell them apart by staining for sialyl-Tn: the ST6GALNAC1 route gives strong sialyl-Tn with little bare Tn, while COSMC loss leaves a large bare Tn fraction. Sequencing COSMC (it is X-linked, so one hit suffices) settles it.", cite: "Essentials ch. 10 and 47; the race demo above lets you produce both patterns." }],
    words: [["Give three ways O-GalNAc glycosylation differs from N-glycosylation.", "It has no lipid-linked precursor (the chain is built one sugar at a time on the protein); it has no consensus sequence, so sites cannot be predicted from the sequence; and it is initiated by about twenty competing enzymes rather than one complex. It also tends to stop a protein folding rather than help it fold."],
      ["Why does the core, once chosen, stay chosen?", "Because the enzymes compete for the same GalNAc and the first one to act takes the substrate away from the others: adding Gal β1-3 (core 1) or GlcNAc β1-3 (core 3) or capping with sialic acid (sialyl-Tn) each exclude the alternatives."]],
    next: "Next: <b>B6</b> covers the O-glycans that are not mucin-type, including the O-GlcNAc that sits inside the cell."
  });
})();
