// Glycobiology Lab, Theory B9: the glycocalyx as a physical layer - her own field ( 2.1.4).
// Sources: Möckl 2019 and 2020; Paszek et al. 2014; Chang et al. 2016; the glycan atlassing paper.
(() => {
  const M19 = "papers/mockl2019.txt", M20 = "papers/mockl2020.txt", PA = "papers/paszek2014.txt", CH = "papers/chang2016.txt", GA = "papers/glycan_atlassing_2026.txt";
  OL.theory({ id: "tb9", refs: ["papers/mockl2020.txt", "papers/chang2016.txt", "papers/paszek2014.txt", "papers/mockl2019.txt", "papers/glycan_atlassing_2026.txt"], title: "B9 · The glycocalyx as a physical layer", sub: "heights in nanometres, exclusion by size, and mechanics",
    blurb: "The glycocalyx in numbers: how tall the glycocalyx is, why a tall molecule cannot enter a close contact, how a bulky glycocalyx bends the membrane and clusters integrins, and why all of this sits just below the diffraction limit.",
    refs: [M19, M20, PA, CH, GA],
    lead: ["The glycocalyx does things that have nothing to do with which sugar is which: it takes up space, and the space it takes up decides what can reach the membrane.",
      "A receptor-ligand pair that spans 14 nm cannot work at a place where a 22 nm phosphatase is standing, and a bulky mucin that is 80 nm long cannot enter an adhesion where the integrin is only 20 nm tall, so the layer sorts molecules by height before any chemistry happens.",
      "That is why your measurements are made in nanometres: the whole layer is tens to a few hundred nanometres thick, which is below the ~200 nm diffraction limit, so it was invisible as a structure until super-resolution (Möckl et al. 2019)."],
    source: "Sources: Möckl et al. 2019 and Möckl 2020; Paszek et al. 2014; Chang et al. 2016; the glycan atlassing paper (Nat Nanotechnol 2026). Full citations under the page.",
    sections: [
      { h: "Not a coat but an organelle",
        p: ["The older picture of the glycocalyx was a passive sugar coat; the current one is an active compartment with its own mechanics and its own signalling consequences.",
          "It is dense enough to work as a barrier: anything that wants to touch the membrane has to get through it first, and that is as true for a virus or an antibody as it is for a neighbouring cell."],
        quotes: [{ src: "papers/mockl2020.txt", text: "The glycocalyx is a central constituent of any cell, consisting of sugars and the proteins and lipids to which they are attached.", cite: "Möckl 2020" },
          { src: "papers/mockl2020.txt", text: "Rather than a passive coat, the glycocalyx is an active player in cell biology, chiefly involved in a range of vital cellular processes.", cite: "Möckl 2020" },
          { src: "papers/mockl2020.txt", text: "The glycocalyx is a dense, gel-like meshwork that surrounds the cell, constituting a physical barrier for any object to enter the cell.", cite: "Möckl 2020" }] },
      { h: "The sizes, drawn to scale",
        p: ["The numbers are the point of this section, because every argument about exclusion is an argument about which molecule is taller.",
          "Keep these four in your head: a TCR bound to peptide-MHC spans about 14 nm, the short CD45 isoform's extracellular region is about 22 nm (216 Å measured end to end, Chang et al. 2016), an integrin is about 20 nm, and a long mucin or mucin mimetic reaches 80 nm (Paszek et al. 2014)."],
        fig: { h: 340, cap: "The molecules of a cell surface drawn at the same scale, with the membrane at the bottom. A close contact can only form where the tall molecules are pushed aside: the TCR-pMHC pair at about 14 nm is shorter than CD45 at about 22 nm, so engaging the TCR means excluding the phosphatase.",
          draw: (c, W, H) => {
            const base = H - 60, nm = 2.6;
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            c.fillStyle = "#fde68a"; c.fillRect(0, base, W, 22); c.strokeStyle = "#a16207"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, base); c.lineTo(W, base); c.stroke();
            c.fillStyle = "#92400e"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("plasma membrane", 10, base + 38);
            c.strokeStyle = "#cbd5e1"; c.setLineDash([3, 4]); c.lineWidth = 1; c.fillStyle = "#94a3b8"; c.font = "10px -apple-system, sans-serif"; c.textAlign = "right";
            for (const nmv of [20, 40, 60, 80]) { const y = base - nmv * nm; c.beginPath(); c.moveTo(60, y); c.lineTo(W - 10, y); c.stroke(); c.fillText(nmv + " nm", 56, y + 3); }
            c.setLineDash([]);
            const stalk = (x, hnm, col, w) => { c.strokeStyle = col; c.lineWidth = w || 7; c.lineCap = "round"; c.beginPath(); c.moveTo(x, base); c.lineTo(x, base - hnm * nm); c.stroke(); };
            const lab = (x, t, sub, col, hnm) => { c.fillStyle = col; c.font = "bold 11.5px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(t, x, base - hnm * nm - 16); c.font = "10.5px -apple-system, sans-serif"; c.fillStyle = "#475569"; c.fillText(sub, x, base - hnm * nm - 3); };
            stalk(150, 14, "#2563eb"); c.fillStyle = "#2563eb"; c.beginPath(); c.arc(150, base - 14 * nm, 9, 0, 2 * Math.PI); c.fill(); lab(150, "TCR + peptide-MHC", "spans about 14 nm", "#2563eb", 14);
            stalk(300, 22, "#dc2626"); c.fillStyle = "#dc2626"; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(300, base - (5 + i * 5.3) * nm, 7, 0, 2 * Math.PI); c.fill(); } lab(300, "CD45 (short isoform)", "216 Å end to end ≈ 22 nm", "#dc2626", 22);
            stalk(450, 20, "#7c3aed"); c.fillStyle = "#7c3aed"; c.beginPath(); c.arc(450, base - 20 * nm, 9, 0, 2 * Math.PI); c.fill(); lab(450, "integrin", "about 20 nm when extended", "#7c3aed", 20);
            stalk(600, 30, "#0891b2", 5); lab(600, "N-glycoprotein", "a few nm of glycan on a short stalk", "#0891b2", 30);
            stalk(780, 80, "#15803d", 9);
            for (let i = 0; i < 9; i++) { const y = base - (8 + i * 8.5) * nm; c.strokeStyle = "#15803d"; c.lineWidth = 2; c.beginPath(); c.moveTo(780, y); c.lineTo(780 + (i % 2 ? 16 : -16), y - 6); c.stroke(); SNFG.symbol(c, 780 + (i % 2 ? 22 : -22), y - 9, i % 3 === 0 ? "Neu5Ac" : "GalNAc", 8, { lw: 0.6 }); }
            lab(780, "mucin (MUC1-like)", "reaches 80 nm", "#15803d", 80);
            c.fillStyle = "#0f172a"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "center";
            c.fillText("height decides who can meet whom", W / 2, 24);
          } },
        quotes: [{ src: "papers/chang2016.txt", text: "At ~216 Å from N- to C-terminus the CD45R0 ECD is smaller than suggested by rotary-shadowing experiments but matches predictions based on domain assignments.", cite: "Chang et al. 2016" },
          { src: "papers/paszek2014.txt", text: "We found that large glycopolymers with lengths of 80 nm, significantly longer than the reported integrin length of 20 nm, are consistently excluded from sites of integrin adhesion on the surface of non-malignant mammary epithelial cells", cite: "Paszek et al. 2014" }] },
      { h: "Exclusion by size: the kinetic segregation idea",
        p: ["If a receptor-ligand pair is shorter than a phosphatase, then wherever that pair binds, the phosphatase is squeezed out, and the local balance of kinase against phosphatase tips towards phosphorylation.",
          "Chang et al. 2016 made the structural case: CD45's extracellular region is rigid and taller than the span of a TCR-ligand complex, so it cannot fit where the TCR is engaged.",
          "The striking part of that paper is that the exclusion alone is enough: contacts formed without any TCR ligand, by segregation alone, already start signalling, which is why module I7 treats segregation and proofreading as two separate ideas."],
        demo: { title: "Drag the molecules and see whether a contact can form", lead: "Set how far the receptor-ligand pair holds the two membranes apart, and how tall the phosphatase is. Drag either bar. The contact only works when the tall molecule cannot fit.",
          h: 320, state: { span: 14, cd45: 22, drag: null },
          controls: (S, redraw) => [
            OL.slider("receptor-ligand span (nm)", 5, 40, 1, S.span, v => { S.span = v; redraw(); }),
            OL.slider("phosphatase height (nm)", 5, 50, 1, S.cd45, v => { S.cd45 = v; redraw(); }),
            OL.h("button", { class: "btn", onclick: () => { S.span = 14; S.cd45 = 22; redraw(); } }, "\u21ba real values (14 and 22 nm)")],
          on: { down: (x, y, S) => { S.drag = x < 420 ? "span" : "cd45"; return true; },
            move: (x, y, S) => { const nm = Math.max(5, Math.min(50, Math.round((268 - y) / 4.4))); if (S.drag === "span") S.span = Math.max(5, Math.min(40, nm)); else S.cd45 = nm; },
            up: S => { S.drag = null; } },
          draw: (c, W, H, S) => {
            const base = 268, sc = 4.4, excluded = S.cd45 > S.span;
            c.fillStyle = "#fde68a"; c.fillRect(0, base, W, 20); c.strokeStyle = "#a16207"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, base); c.lineTo(W, base); c.stroke();
            c.fillStyle = "#92400e"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("T-cell membrane", 8, base + 15);
            const gap = base - S.span * sc, cL = 120, cR = 520;
            c.fillStyle = "#fecaca"; c.fillRect(cL, gap - 20, cR - cL, 20); c.strokeStyle = "#b91c1c"; c.lineWidth = 2;
            c.beginPath(); c.moveTo(cL, gap); c.lineTo(cR, gap); c.stroke();
            c.setLineDash([5, 5]); c.strokeStyle = "#fca5a5"; c.lineWidth = 1.4;
            c.beginPath(); c.moveTo(cR, gap); c.lineTo(W - 100, gap); c.stroke(); c.setLineDash([]);
            c.fillStyle = "#7f1d1d"; c.fillText("the other cell, held at " + S.span + " nm", cL + 6, gap - 6);
            c.fillStyle = "#94a3b8"; c.font = "11px -apple-system, sans-serif"; c.fillText("outside the contact", cR + 10, gap - 6);
            c.font = "11px -apple-system, sans-serif";
            c.strokeStyle = "#2563eb"; c.lineWidth = 8; c.lineCap = "round"; c.beginPath(); c.moveTo(300, base); c.lineTo(300, gap); c.stroke();
            c.fillStyle = "#2563eb"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("receptor + ligand", 300, base + 36); c.fillText(S.span + " nm", 300, base + 52);
            const cx = excluded ? 620 : 320, top = base - S.cd45 * sc;
            c.strokeStyle = "#dc2626"; c.lineWidth = 8; c.beginPath(); c.moveTo(cx, base); c.lineTo(cx, top); c.stroke();
            for (let i = 0; i < 4; i++) { c.fillStyle = "#dc2626"; c.beginPath(); c.arc(cx, base - (4 + i * (S.cd45 - 6) / 3) * sc, 7, 0, 2 * Math.PI); c.fill(); }
            c.fillStyle = "#dc2626"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText("phosphatase " + S.cd45 + " nm", cx, base + 36);
            if (excluded) { c.fillStyle = "#dc2626"; c.font = "11px -apple-system, sans-serif"; c.fillText("pushed out of the contact", cx, base + 52);
              c.strokeStyle = "#dc2626"; c.setLineDash([4, 4]); c.lineWidth = 2; c.beginPath(); c.moveTo(528, gap - 26); c.lineTo(596, gap - 26); c.stroke(); c.setLineDash([]);
              c.fillStyle = "#15803d"; c.font = "bold 14px -apple-system, sans-serif"; c.textAlign = "left";
              c.fillText("\u2713 the phosphatase does not fit, so the contact stays phosphorylated \u2014 signalling can start", 60, 46);
              c.fillStyle = "#475569"; c.font = "12px -apple-system, sans-serif"; c.fillText("it is " + (S.cd45 - S.span) + " nm too tall for a gap of " + S.span + " nm", 60, 68); }
            else { c.fillStyle = "#b91c1c"; c.font = "bold 14px -apple-system, sans-serif"; c.textAlign = "left";
              c.fillText("\u2717 the phosphatase fits inside the contact and strips the phosphates off again", 60, 46);
              c.fillStyle = "#475569"; c.font = "12px -apple-system, sans-serif"; c.fillText("no size difference, no segregation, no signal", 60, 68); }
            c.strokeStyle = "#cbd5e1"; c.setLineDash([2, 4]); c.lineWidth = 1; c.fillStyle = "#94a3b8"; c.font = "10px -apple-system, sans-serif"; c.textAlign = "right";
            for (const nmv of [10, 20, 30, 40]) { const y = base - nmv * sc; c.beginPath(); c.moveTo(W - 90, y); c.lineTo(W - 20, y); c.stroke(); c.fillText(nmv + " nm", W - 94, y + 3); }
            c.setLineDash([]);
          },
          note: "The real numbers are a 14 nm TCR-pMHC span against a 22 nm CD45: drag the phosphatase below 14 nm and watch the mechanism fail." },
        quotes: [{ src: "papers/chang2016.txt", text: "Using structural and biophysical analysis we show that the extracellular region of CD45 is rigid and extends beyond the distance spanned by TCR-ligand complexes, implying that sites of TCR-ligand engagement would sterically exclude CD45.", cite: "Chang et al. 2016" },
          { src: "papers/chang2016.txt", text: "We also show that the formation of new structures characterized by spontaneous sub-micron scale CD45 and kinase segregation, called ‘close-contacts’, initiates signaling even when TCR ligands are absent.", cite: "Chang et al. 2016" },
          { src: "papers/chang2016.txt", text: "Owing to its abundance (>100,000 molecules/cell and >3 molecules/TCR) and its high specific activity (10-1000 fold higher than that of kinases) CD45 likely constrains tyrosine phosphorylation in resting cells.", cite: "Chang et al. 2016" }] },
      { h: "Mechanics: a bulky glycocalyx clusters integrins",
        p: ["A thick glycocalyx does not only keep things apart, it also pushes the membrane away from the matrix and changes how adhesion receptors behave.",
          "Paszek et al. 2014 measured it: 80 nm glycoprotein mimetics widened the gap between membrane and matrix by 19 nm, lowered the overall rate at which integrins found their ligand, and yet increased integrin clustering.",
          "The explanation they give is a kinetic trap: once an integrin has bound in a gap held open by the glycocalyx, it is hard for it to leave, so bound integrins accumulate next to each other and build a focal adhesion, and the tension that the compressed layer applies keeps them in the active state."],
        fig: { h: 290, cap: "Why a bulky glycocalyx clusters integrins (Paszek et al. 2014). The layer holds the membrane away from the matrix, so an integrin binds less often; but where one has bound, the surrounding polymers press the membrane down, favouring the next binding event nearby. Fewer first bindings, but far more clustering.",
          draw: (c, W, H) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const panel = (x0, title, bulky) => {
              const base = 214, mat = 250;
              c.fillStyle = "#e2e8f0"; c.fillRect(x0, mat, 400, 24); c.fillStyle = "#475569"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("extracellular matrix", x0 + 200, mat + 17);
              const gap = bulky ? 40 : 14;
              c.strokeStyle = "#a16207"; c.lineWidth = 3; c.beginPath();
              for (let i = 0; i <= 400; i += 8) { const dip = bulky ? (i > 150 && i < 250 ? 14 : 0) : 0; const y = mat - gap + dip; i ? c.lineTo(x0 + i, y) : c.moveTo(x0 + i, y); } c.stroke();
              c.fillStyle = "#92400e"; c.textAlign = "left"; c.fillText("membrane", x0 + 4, mat - gap - 8);
              if (bulky) for (let i = 0; i < 9; i++) { const x = x0 + 20 + i * 44; if (x > x0 + 160 && x < x0 + 250) continue;
                c.strokeStyle = "#15803d"; c.lineWidth = 6; c.lineCap = "round"; c.beginPath(); c.moveTo(x, mat - gap); c.lineTo(x, mat - gap - 52); c.stroke(); }
              const integrin = (x, bound) => { const y0 = mat - gap + (bulky && x > x0 + 150 && x < x0 + 250 ? 14 : 0);
                c.strokeStyle = bound ? "#7c3aed" : "#c4b5fd"; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, mat); c.stroke();
                c.fillStyle = bound ? "#7c3aed" : "#c4b5fd"; c.beginPath(); c.arc(x, mat, 5, 0, 2 * Math.PI); c.fill(); };
              if (bulky) { for (const dx of [168, 186, 204, 222, 240]) integrin(x0 + dx, true); integrin(x0 + 60, false); integrin(x0 + 350, false); }
              else { for (const dx of [60, 140, 220, 300, 360]) integrin(x0 + dx, true); }
              c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(title, x0 + 200, 34);
              c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#475569";
              c.fillText(bulky ? "binding is rarer, but bound integrins cluster" : "integrins bind easily and stay spread out", x0 + 200, 52);
            };
            panel(30, "thin glycocalyx", false); panel(500, "bulky glycocalyx (80 nm mucins)", true);
            c.strokeStyle = "#cbd5e1"; c.beginPath(); c.moveTo(470, 20); c.lineTo(470, 272); c.stroke();
          } },
        quotes: [{ src: "papers/paszek2014.txt", text: "Polymers designed to mimic large native glycoproteins (~80 nm) expanded the membrane–ECM gap by 19 nm", cite: "Paszek et al. 2014" },
          { src: "papers/paszek2014.txt", text: "Thus, the model predicted that whereas bulky glycoproteins reduce the overall integrin-binding rate, they enhance, rather than impede, integrin clustering and focal adhesion assembly by generating a physically based kinetic trap", cite: "Paszek et al. 2014" },
          { src: "papers/paszek2014.txt", text: "Our data revealed that a bulky glycocalyx facilitates integrin clustering by funnelling active integrins into adhesions and altering integrin state by applying tension to matrix-bound integrins, independent of actomyosin contractility.", cite: "Paszek et al. 2014" },
          { src: "papers/paszek2014.txt", text: "Thus, a bulky glycocalyx is a feature of tumour cells that could foster metastasis by mechanically enhancing cell-surface receptor function.", cite: "Paszek et al. 2014" }] },
      { h: "Why you need super-resolution to see any of it",
        p: ["Every number above is smaller than the resolution of a conventional microscope, so the layer appears as a featureless rim in a confocal image.",
          "That is the gap your methods fill: localisation microscopy puts single sugars at 10 to 20 nm, which is finer than the differences in height that do the sorting.",
          "It is also why the labeling questions in module G10 matter so much here: if you are measuring distances of tens of nanometres, the size of the label and the fraction of sites you label are not details."],
        quotes: [{ src: "papers/mockl2019.txt", text: "Also, the axial thickness of the glycocalyx is in the range of tens to hundreds of nanometers, and is therefore too small to be resolved with conventional light microscopy, which is diffraction-limited at ~200 nm.", cite: "Möckl et al. 2019" },
          { src: "papers/mockl2019.txt", text: "Performing SR on these emitters enables visualization of single sugars in the glycocalyx at 10-20 nm precision in 2D and 3D.", cite: "Möckl et al. 2019" },
          { src: "papers/glycan_atlassing_2026.txt", text: "The glycocalyx is a complex layer of glycosylated molecules that surrounds all cells in the human body.", cite: "the glycan atlassing paper (Nat Nanotechnol 2026)" }],
        box: { h: "Where this sits in this course", p: ["This is the physical half of section 2.1: the glycocalyx as a layer with a height, a density and a stiffness, as opposed to the chemical half, which asks which glycan is where.",
          "The interactive modules that use these ideas are <b>I7</b> (kinetic segregation of CD45), <b>G5</b> (the galectin lattice holding receptors), <b>G7</b> (nanoscale patterns on immune cells) and <b>G10</b> (what labeling does to the distances you measure)."] } },
    ],
    numbers: [{ q: "A TCR-pMHC complex spans 14 nm and CD45's extracellular region is 22 nm. By how many nanometres would CD45 have to be compressed to fit into a TCR-engaged contact? (nm)", answer: 8, unit: "nm", tol: 0.01, how: "22 − 14 = 8 nm. Since the domains are rigid, it is pushed out instead, which is the structural basis of kinetic segregation." },
      { q: "An 80 nm mucin mimetic widened the membrane-matrix gap by 19 nm, from the thin-glycocalyx value. If the integrin is 20 nm tall and the thin gap was 11 nm, what is the new gap, and is the integrin still long enough to reach? (give the new gap in nm)", answer: 30, unit: "nm", tol: 0.02, how: "11 + 19 = 30 nm, which is more than the 20 nm integrin, so binding needs the membrane to be pressed down locally — exactly the mechanism the paper describes." }],
    cases: [{ title: "a tumour cell that survives where it should not", story: "Non-malignant mammary cells die within two days on a very soft gel, but the same cells carrying long (80 nm) glycoprotein mimetics survive.", q: "What does the glycocalyx do for them, and what would you predict for a 30 nm mimetic?",
      a: "The bulky layer clusters integrins into focal adhesions by the kinetic trap and keeps tension on the bound integrins, so growth and survival signalling continues even though the substrate is too soft to generate much force by itself. A 30 nm mimetic should do nothing: Paszek et al. found that 3 and 30 nm polymers neither clustered integrins nor rescued survival, because they are not taller than the integrin.", cite: "Paszek et al. 2014." }],
    words: [["Why is the height of a molecule a signalling parameter?", "Because a receptor-ligand pair holds the two membranes at a fixed separation; anything taller than that separation is pushed out of the contact. For the TCR at about 14 nm this excludes CD45 at about 22 nm, so the local kinase-phosphatase balance shifts and phosphorylation can persist."],
      ["Give the paradox in the Paszek result and its resolution.", "A bulky glycocalyx lowers the rate at which integrins bind, yet increases integrin clustering. It is resolved by a kinetic trap: binding is rarer, but once an integrin is bound the surrounding polymers press the membrane down nearby, so the next binding happens next to it and adhesions grow."]],
    next: "Next in the Theory section: <b>C1</b>, how a protein reads a sugar in the first place, and why weak single bonds become strong through multivalency."
  });
})();
