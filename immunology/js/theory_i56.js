// Immunology Lab, Theory I5 (building a receptor by rearrangement) and I6 (showing antigen on MHC).
// Cell biology, not clinical: how a limited genome produces millions of receptors, and how a peptide gets into a groove.
// Source: OpenStax Microbiology ch. 18 (Janeway is not downloadable). Every quote is checked against the downloaded text.
(() => {
  const OX = "openstax_microbiology.txt";
  const arrow = (c, x1, y1, x2, y2, col, text) => {
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 2; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    const a = Math.atan2(y2 - y1, x2 - x1); c.beginPath(); c.moveTo(x2, y2);
    c.lineTo(x2 - 9 * Math.cos(a - 0.4), y2 - 9 * Math.sin(a - 0.4)); c.lineTo(x2 - 9 * Math.cos(a + 0.4), y2 - 9 * Math.sin(a + 0.4)); c.closePath(); c.fill();
    if (text) { c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(text, (x1 + x2) / 2, (y1 + y2) / 2 - 8); }
  };

  // ---------------------------------------------------------------- I5
  OL.theory({ id: "ti5", refs: ["openstax_microbiology.txt"], title: "I5 · Building a receptor", sub: "how 25,000 genes make millions of different receptors",
    blurb: "The counting problem and its solution: gene segments cut and joined at random in each developing cell, so a small genome produces a receptor repertoire far larger than itself.",
    refs: [OX],
    lead: ["Adaptive immunity needs a receptor for almost anything, but the genome is far too small to carry one gene per receptor.",
      "The estimate in the textbook is that about 25 million T cells with different receptors are needed to cover the range of pathogens, while the human genome has only about 25,000 genes in total.",
      "The way out is that the receptor gene is not inherited whole: it is assembled in each developing cell by cutting and joining a choice of segments, so the diversity is generated in the cell rather than stored in the genome (OpenStax Microbiology chapter 18)."],
    source: "Source: OpenStax Microbiology, chapter 18. Full citation under the page.",
    sections: [
      { h: "The counting problem",
        p: ["Start with the mismatch, because it is what makes the mechanism necessary rather than merely clever.",
          "Roughly 25 million distinct receptors against roughly 25,000 genes: even if every gene in the body were dedicated to receptors, you would be a thousandfold short."],
        quotes: [{ src: "openstax_microbiology.txt", text: "it has been estimated that 25 million T cells with unique epitope-binding TCRs are required to protect an individual against a wide range of microbial pathogens", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "Because the human genome only contains about 25,000 genes, we know that each specific TCR cannot be encoded by its own set of genes.", cite: "OpenStax Microbiology ch. 18" }] },
      { h: "Segments, chosen and joined",
        p: ["The variable part of each receptor chain is encoded not as one piece but as a library of interchangeable segments: variable (V), diversity (D) and joining (J).",
          "In a developing T cell, one segment of each kind is brought together and the rest is cut out, so the finished gene is unique to that cell and to all of its descendants.",
          "The α chain uses V and J only, while the β chain uses V, D and J, and the numbers for the β chain are given in the book: 52 Vβ, 2 Dβ and 13 Jβ segments."],
        demo: { title: "Roll the segments and count the repertoire", lead: "Press the button to rearrange one cell's chain: a V, a D and a J are drawn at random. Every roll is a different cell.",
          h: 270, state: { v: null, d: null, j: null, seen: 0, set: null },
          controls: (S, redraw) => {
            const draw1 = () => { if (!S.set) S.set = new Set();
              S.v = 1 + Math.floor(Math.random() * 52); S.d = 1 + Math.floor(Math.random() * 2); S.j = 1 + Math.floor(Math.random() * 13);
              S.set.add(S.v + "-" + S.d + "-" + S.j); S.seen = S.set.size; };
            return [OL.h("button", { class: "btn expbtn", onclick: () => { draw1(); redraw(); } }, "\u25b6 rearrange one cell"),
              OL.h("button", { class: "btn", onclick: () => { for (let i = 0; i < 200; i++) draw1(); redraw(); } }, "\u25b6\u25b6 200 cells at once"),
              OL.h("button", { class: "btn", onclick: () => { S.set = new Set(); S.seen = 0; S.v = S.d = S.j = null; redraw(); } }, "\u21ba clear")];
          },
          draw: (c, W, H, S) => {
            const box = (x, y, w, col, lab) => { c.fillStyle = col; c.strokeStyle = "#334155"; c.lineWidth = 1.2; c.beginPath();
              if (c.roundRect) c.roundRect(x, y, w, 30, 6); else c.rect(x, y, w, 30); c.fill(); c.stroke();
              c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(lab, x + w / 2, y + 20); };
            c.fillStyle = "#334155"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("this cell's rearranged chain", 60, 52);
            if (S.v) { box(60, 66, 90, "#93c5fd", "V" + S.v); box(158, 66, 70, "#fcd34d", "D" + S.d); box(236, 66, 80, "#86efac", "J" + S.j); box(324, 66, 80, "#e2e8f0", "C"); }
            else { c.fillStyle = "#94a3b8"; c.font = "13px -apple-system, sans-serif"; c.fillText("press the button to rearrange a cell", 60, 86); }
            const total = 52 * 2 * 13;
            c.fillStyle = "#0f172a"; c.font = "13px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("possible V-D-J combinations for this chain: 52 \u00d7 2 \u00d7 13 = " + total, 60, 140);
            c.fillText("different combinations you have drawn so far: " + S.seen, 60, 164);
            const w = 820, y = 184;
            c.fillStyle = "#e2e8f0"; c.fillRect(60, y, w, 20);
            c.fillStyle = "#1d4ed8"; c.fillRect(60, y, w * Math.min(1, S.seen / total), 20);
            c.fillStyle = "#0f172a"; c.font = "12px -apple-system, sans-serif"; c.fillText(((100 * S.seen) / total).toFixed(1) + " % of the possible combinations", 60, y + 38);
            c.fillStyle = "#475569"; c.font = "12px -apple-system, sans-serif";
            c.fillText("And this is only one chain: pair it with the other (70 V and 61 J) and the joints vary too, which is how millions arise.", 60, y + 62);
          },
          note: "Each press is one developing cell making its one irreversible choice. The cell keeps it for life, and so does every cell it divides into." },
        fig: { h: 310, cap: "Rearrangement of the TCR β chain. One Vβ, one Dβ and one Jβ segment are selected from the library and joined; everything between them is removed. 52 × 2 × 13 = 1,352 combinations for this chain alone, before the α chain is paired with it and before the joints themselves vary.",
          draw: (c, W, H) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const seg = (x, y, w, col, label) => { c.fillStyle = col; c.strokeStyle = "#334155"; c.lineWidth = 1; c.beginPath();
              if (c.roundRect) c.roundRect(x, y, w, 24, 5); else c.rect(x, y, w, 24); c.fill(); c.stroke();
              if (label) { c.fillStyle = "#0f172a"; c.font = "10px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(label, x + w / 2, y + 16); } };
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("the germline β-chain locus, as inherited", 40, 36);
            for (let i = 0; i < 13; i++) seg(40 + i * 34, 50, 28, i === 7 ? "#93c5fd" : "#e0f2fe", i === 7 ? "V" : "");
            c.fillStyle = "#1d4ed8"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("52 Vβ segments", 40, 92);
            for (let i = 0; i < 2; i++) seg(520 + i * 34, 50, 28, i === 1 ? "#fcd34d" : "#fef3c7", i === 1 ? "D" : "");
            c.fillStyle = "#b45309"; c.fillText("2 Dβ", 520, 92);
            for (let i = 0; i < 8; i++) seg(610 + i * 34, 50, 28, i === 3 ? "#86efac" : "#dcfce7", i === 3 ? "J" : "");
            c.fillStyle = "#15803d"; c.fillText("13 Jβ segments", 610, 92);
            seg(890, 50, 44, "#e2e8f0", "C");
            c.fillStyle = "#475569"; c.fillText("constant", 890, 92);
            arrow(c, 480, 130, 480, 166, "#dc2626", "");
            c.fillStyle = "#dc2626"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("one of each is chosen; the DNA between them is cut out", 480, 126);
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("the rearranged gene in this one cell", 40, 196);
            seg(300, 210, 60, "#93c5fd", "V"); seg(366, 210, 40, "#fcd34d", "D"); seg(412, 210, 50, "#86efac", "J"); seg(468, 210, 70, "#e2e8f0", "C");
            c.strokeStyle = "#dc2626"; c.lineWidth = 2; c.setLineDash([4, 3]);
            c.beginPath(); c.moveTo(360, 222); c.lineTo(366, 222); c.moveTo(406, 222); c.lineTo(412, 222); c.stroke(); c.setLineDash([]);
            c.fillStyle = "#dc2626"; c.font = "10px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("the joints themselves are imprecise: more diversity still", 420, 252);
            c.fillStyle = "#0f172a"; c.font = "12px -apple-system, sans-serif"; c.fillText("β chain: 52 × 2 × 13 = 1,352 segment combinations · paired with a rearranged α chain, the repertoire runs to millions", W / 2, 286);
          } },
        quotes: [{ src: "openstax_microbiology.txt", text: "The genes that code for the variable regions of the TCR are divided into distinct gene segments called variable (V), diversity (D), and joining (J) segments.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "The gene segments associated with the β chain of the TCR consist of 52 different Vβ segments, two different Dβ segments, and 13 different Jβ segments.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "All the possible combinations of rearrangements between different segments of V, D, and J provide the genetic diversity required to produce millions of TCRs with unique epitope-specific variable regions.", cite: "OpenStax Microbiology ch. 18" }] },
      { h: "One cell, one receptor — and what follows from it",
        p: ["Because the rearrangement happens once per cell, each lymphocyte carries one specificity and passes it to its clone.",
          "This is what makes the immune system a selection system rather than an instruction system: the repertoire is generated blindly first, and the antigen afterwards picks out the cells that happen to fit.",
          "It also makes the thymus necessary. A receptor built at random is as likely to fit you as to fit a pathogen, so every one has to be tested before the cell is allowed out, which is the subject of module I8 and the reason only about 2 % survive."],
        p2: ["The receptor does not read a whole antigen either, which keeps the problem tractable: it reads a small patch."],
        quotes: [{ src: "openstax_microbiology.txt", text: "antibodies and T cells do not 701 702 18 • Adaptive Specific Host Defenses recognize and interact with an entire antigen but with smaller exposed regions on the surface of antigens called epitopes", cite: "OpenStax Microbiology ch. 18" }],
        box: { h: "The glycan footnote", p: ["A rearranged receptor is a glycoprotein like any other, and its N-glycans are added in the usual way (Glycobiology <b>B1</b>, <b>G3</b>).",
          "That matters in two places in this course: the sequons on the TCR chains and CD45 (module <b>G3</b> finds them), and the fact that removing or adding those glycans changes how the receptors cluster and signal (module <b>I7</b>)."] } },
    ],
    numbers: [{ q: "The β chain has 52 V, 2 D and 13 J segments. How many V(D)J combinations are possible for that chain?", answer: 1352, unit: "combinations", tol: 0.001, how: "52 × 2 × 13 = 1,352. That is only the β chain; pairing with an independently rearranged α chain multiplies it again, and imprecise joining multiplies it much further." },
      { q: "If the α chain can be made in 70 × 61 ways, how many αβ pairs are possible, counting segment choice only? (give it in millions)", answer: 70 * 61 * 1352 / 1e6, unit: "million", tol: 0.02, how: "70 × 61 × 1,352 ≈ 5.8 million — already the right order of magnitude for the 25 million estimate, before junctional diversity is counted." }],
    words: [["State the counting problem and its solution in two sentences.", "About 25 million different T-cell receptors are needed but the genome has only about 25,000 genes, so one gene per receptor is impossible. The receptor gene is instead assembled in each developing cell by choosing and joining one V, one D and one J segment from a library, which generates the diversity in the cell rather than storing it in the genome."],
      ["Why does random receptor generation make a testing organ necessary?", "Because a receptor built at random is as likely to fit the body's own molecules as a pathogen's. Each new cell must therefore be tested before release, which is thymic selection; most fail and die, and only about 2 % leave the thymus."]],
    next: "Next: <b>I6</b>, how a peptide is put into an MHC groove so a T-cell receptor can read it."
  });

  // ---------------------------------------------------------------- I6
  OL.theory({ id: "ti6", refs: ["openstax_microbiology.txt"], title: "I6 · Showing the antigen", sub: "MHC class I and II, and the two routes a peptide takes",
    blurb: "A T cell cannot see a whole protein: it reads a short peptide held in a groove. Which groove a peptide ends up in depends on where in the cell it came from, and that is the logic of the whole system.",
    refs: [OX],
    lead: ["A T-cell receptor reads a peptide lying in the groove of an MHC molecule, never a protein in solution, and this single constraint shapes how the system works.",
      "There are two classes of groove with two different jobs: class I is on every nucleated cell and shows what that cell is making inside, while class II is restricted to macrophages, dendritic cells and B cells and shows what they have swallowed from outside.",
      "The division is a reporting system: class I says what is going on in here, class II says what I found out there, and the two are read by different T cells (OpenStax Microbiology chapter 18)."],
    source: "Source: OpenStax Microbiology, chapter 18. Full citation under the page.",
    sections: [
      { h: "Two classes, two distributions",
        p: ["Class I is on every nucleated cell, which is why any infected cell can be recognised and killed; red blood cells, which have no nucleus, are the exception.",
          "Class II is only on the professional antigen-presenting cells, which is why only they can start a helper T-cell response.",
          "Both are transmembrane glycoproteins assembled as dimers, but built differently: class I is a long α chain with a small β2-microglobulin partner, with the groove formed by the α1 and α2 domains; class II is two chains of similar length, with the groove formed by α1 and β1."],
        fig: { h: 300, cap: "MHC class I and class II compared. Class I: one membrane-spanning α chain with three domains plus β2-microglobulin, groove between α1 and α2. Class II: two membrane-spanning chains of similar length, groove between α1 and β1. The peptide lies in the groove with its side chains pointing up, where the T-cell receptor reads them.",
          draw: (c, W, H) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const mem = 250;
            const drawMHC = (cx, cls) => {
              c.fillStyle = "#fde68a"; c.fillRect(cx - 170, mem, 340, 20); c.strokeStyle = "#a16207"; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - 170, mem); c.lineTo(cx + 170, mem); c.stroke();
              const dom = (x, y, w, hh, fill, lab) => { c.fillStyle = fill; c.strokeStyle = "#334155"; c.lineWidth = 1.4; c.beginPath();
                if (c.roundRect) c.roundRect(x, y, w, hh, 8); else c.rect(x, y, w, hh); c.fill(); c.stroke();
                c.fillStyle = "#0f172a"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(lab, x + w / 2, y + hh / 2 + 4); };
              if (cls === 1) {
                dom(cx - 62, 110, 60, 34, "#bfdbfe", "α1"); dom(cx + 2, 110, 60, 34, "#bfdbfe", "α2");
                dom(cx - 30, 152, 60, 34, "#dbeafe", "α3"); dom(cx + 44, 152, 60, 34, "#e2e8f0", "β2m");
                c.strokeStyle = "#1d4ed8"; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, 186); c.lineTo(cx, mem); c.stroke();
              } else {
                dom(cx - 62, 110, 60, 34, "#fecaca", "α1"); dom(cx + 2, 110, 60, 34, "#fed7aa", "β1");
                dom(cx - 62, 152, 60, 34, "#fee2e2", "α2"); dom(cx + 2, 152, 60, 34, "#ffedd5", "β2");
                c.strokeStyle = "#b91c1c"; c.lineWidth = 3; c.beginPath(); c.moveTo(cx - 32, 186); c.lineTo(cx - 32, mem); c.moveTo(cx + 32, 186); c.lineTo(cx + 32, mem); c.stroke();
              }
              c.strokeStyle = "#15803d"; c.lineWidth = 3.4; c.beginPath(); c.moveTo(cx - 54, 104); c.lineTo(cx + 54, 104); c.stroke();
              for (let i = 0; i < 5; i++) { const x = cx - 42 + i * 21; c.strokeStyle = "#15803d"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 104); c.lineTo(x, 92); c.stroke(); c.fillStyle = "#15803d"; c.beginPath(); c.arc(x, 88, 4, 0, 2 * Math.PI); c.fill(); }
              c.fillStyle = "#15803d"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("peptide in the groove", cx, 74);
              c.fillStyle = "#0f172a"; c.font = "bold 13px -apple-system, sans-serif"; c.fillText(cls === 1 ? "MHC class I" : "MHC class II", cx, 44);
              c.fillStyle = "#475569"; c.font = "11px -apple-system, sans-serif";
              c.fillText(cls === 1 ? "on every nucleated cell" : "only on macrophages, dendritic cells, B cells", cx, 60);
              c.fillText(cls === 1 ? "groove: α1 + α2 · read by CD8 T cells" : "groove: α1 + β1 · read by CD4 helper T cells", cx, mem + 38);
            };
            drawMHC(250, 1); drawMHC(720, 2);
            c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(485, 30); c.lineTo(485, 282); c.stroke();
          } },
        quotes: [{ src: "openstax_microbiology.txt", text: "The major histocompatibility complex (MHC) is a collection of genes coding for MHC molecules found on the surface of all nucleated cells of the body.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "MHC I molecules are found on all nucleated cells; they present normal self-antigens as well as abnormal or nonself pathogens to the effector T cells involved in cellular immunity.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "In contrast, MHC II molecules are only found on macrophages, dendritic cells, and B cells; they present abnormal or nonself pathogen antigens for the initial activation of T cells.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "Both types of MHC molecules are transmembrane glycoproteins that assemble as dimers in the cytoplasmic membrane of cells, but their structures are quite different.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "For MHC I, the antigenbinding cleft is formed by the α1 and α2 domains, whereas for MHC II, the cleft is formed by the α1 and β1 domains", cite: "OpenStax Microbiology ch. 18" }] },
      { h: "Two routes for a peptide",
        p: ["Where a protein is degraded decides which groove its peptides reach, and that is the elegant part of the design.",
          "Proteins in the cytoplasm are chopped up by proteasomes, and those peptides are loaded onto class I — so a healthy cell displays its own normal proteins, and an infected cell displays the pathogen's, which marks it for killing.",
          "Proteins taken in from outside are degraded by proteases in the phagolysosome, and those peptides go onto class II — so a phagocyte reports what it found in the tissue.",
          "There is one deliberate exception: dendritic cells can route externally acquired antigen onto class I, called cross-presentation, which lets them prime killer T cells against a virus that never infected them."],
        demo: { title: "Send a protein down a route and see who reads it", lead: "Choose where the protein came from, and step it along. The route decides which groove it lands in and which T cell can see it.",
          h: 280, state: { origin: "cyto", cross: false, step: 0 },
          controls: (S, redraw) => {
            const b = (t2, k) => { const el = OL.h("button", { class: "btn", onclick: () => { S.origin = k; S.step = 0; redraw(); } }, t2);
              el.sync = S2 => { el.style.cssText = S2.origin === k ? "background:#dbeafe;border-color:#1d4ed8;color:#1e3a8a;font-weight:600" : ""; }; el.sync(S); return el; };
            const x = OL.h("button", { class: "btn", onclick: () => { S.cross = !S.cross; S.step = 0; redraw(); } }, "cross-presentation");
            x.sync = S2 => { x.style.cssText = S2.cross ? "background:#ede9fe;border-color:#7c3aed;color:#5b21b6;font-weight:600" : ""; }; x.sync(S);
            return [b("made inside this cell", "cyto"), b("swallowed from outside", "phago"), x,
              OL.h("button", { class: "btn expbtn", onclick: () => { S.step = Math.min(3, S.step + 1); redraw(); } }, "next step \u25b6"),
              OL.h("button", { class: "btn", onclick: () => { S.step = 0; redraw(); } }, "\u21ba restart")];
          },
          draw: (c, W, H, S) => {
            const classI = S.origin === "cyto" || S.cross;
            const steps = S.origin === "cyto"
              ? ["a protein in the cytoplasm", "proteasome cuts it into peptides", "peptides are loaded onto MHC class I", "a CD8 T cell reads it: kill this cell if it is wrong"]
              : S.cross ? ["material taken in by phagocytosis", "a dendritic cell routes it unusually", "peptides are loaded onto MHC class I", "a CD8 T cell is primed, though this cell was never infected"]
                : ["material taken in by phagocytosis", "proteases cut it in the phagolysosome", "peptides are loaded onto MHC class II", "a CD4 helper T cell reads it: organise a response"];
            const col = classI ? ["#dbeafe", "#1d4ed8"] : ["#fee2e2", "#b91c1c"];
            steps.forEach((t2, i) => { const x = 30 + i * 228, on = i <= S.step;
              c.fillStyle = on ? (i >= 2 ? col[0] : "#f1f5f9") : "#fafafa";
              c.strokeStyle = on ? (i >= 2 ? col[1] : "#94a3b8") : "#e2e8f0"; c.lineWidth = i === S.step ? 2.6 : 1.2;
              c.beginPath(); if (c.roundRect) c.roundRect(x, 70, 210, 110, 12); else c.rect(x, 70, 210, 110); c.fill(); c.stroke();
              c.fillStyle = on ? "#0f172a" : "#cbd5e1"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "center";
              const words = t2.split(" "); let line = "", ly = 104;
              for (const w of words) { if (c.measureText(line + " " + w).width > 190) { c.fillText(line, x + 105, ly); ly += 17; line = w; } else line = line ? line + " " + w : w; }
              c.fillText(line, x + 105, ly);
              if (i < 3) { c.strokeStyle = on ? "#64748b" : "#e2e8f0"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 212, 125); c.lineTo(x + 226, 125); c.stroke(); } });
            c.fillStyle = col[1]; c.font = "bold 14px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText(classI ? "route: MHC class I \u2014 on every nucleated cell, read by CD8 T cells" : "route: MHC class II \u2014 only on antigen-presenting cells, read by CD4 helper T cells", 30, 42);
            c.font = "12px -apple-system, sans-serif";
            if (S.cross && S.origin === "phago") { c.fillStyle = "#7c3aed";
              c.fillText("cross-presentation: a dendritic cell puts outside material onto class I, so killer T cells can be primed against a virus that never infected it.", 30, 222); }
            else { c.fillStyle = "#475569";
              c.fillText(S.origin === "cyto" ? "Every nucleated cell reports its own contents this way, which is what makes an infected cell visible." : "A phagocyte reports what it found in the tissue, which is how a helper response gets started.", 30, 222); }
          },
          note: "Switch the source and watch the groove change. Then turn cross-presentation on with the swallowed protein and see the exception." },
        fig: { h: 300, cap: "The two routes. Left: cytoplasmic proteins are cut by proteasomes and loaded onto class I, so every nucleated cell reports its own contents. Right: material taken in by phagocytosis is cut in the phagolysosome and loaded onto class II. Cross-presentation (dashed) lets a dendritic cell put external antigen onto class I.",
          draw: (c, W, H) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            c.fillStyle = "#f8fafc"; c.strokeStyle = "#cbd5e1"; c.lineWidth = 2;
            c.beginPath(); if (c.roundRect) c.roundRect(30, 40, 430, 230, 16); else c.rect(30, 40, 430, 230); c.fill(); c.stroke();
            c.beginPath(); if (c.roundRect) c.roundRect(500, 40, 430, 230, 16); else c.rect(500, 40, 430, 230); c.fill(); c.stroke();
            c.fillStyle = "#1d4ed8"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("any nucleated cell: what I am making inside", 245, 64);
            c.fillStyle = "#b91c1c"; c.fillText("antigen-presenting cell: what I found outside", 715, 64);
            const blob = (x, y, col, lab) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, 30, 18, 0, 0, 2 * Math.PI); c.fill(); c.fillStyle = "#fff"; c.font = "10px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(lab, x, y + 4); };
            blob(110, 104, "#60a5fa", "protein"); arrow(c, 148, 108, 196, 126, "#64748b", "");
            c.fillStyle = "#7c3aed"; c.beginPath(); if (c.roundRect) c.roundRect(200, 112, 86, 34, 8); else c.rect(200, 112, 86, 34); c.fill();
            c.fillStyle = "#fff"; c.font = "11px -apple-system, sans-serif"; c.fillText("proteasome", 243, 133);
            arrow(c, 292, 128, 340, 148, "#64748b", "");
            for (let i = 0; i < 4; i++) { c.fillStyle = "#15803d"; c.beginPath(); c.arc(350 + i * 13, 152, 5, 0, 2 * Math.PI); c.fill(); }
            c.fillStyle = "#334155"; c.font = "11px -apple-system, sans-serif"; c.fillText("peptides", 376, 176);
            arrow(c, 376, 186, 300, 218, "#1d4ed8", "");
            c.fillStyle = "#bfdbfe"; c.strokeStyle = "#1d4ed8"; c.lineWidth = 2; c.beginPath(); if (c.roundRect) c.roundRect(200, 212, 110, 30, 8); else c.rect(200, 212, 110, 30); c.fill(); c.stroke();
            c.fillStyle = "#1e3a8a"; c.font = "bold 11px -apple-system, sans-serif"; c.fillText("MHC class I", 255, 232);
            blob(580, 104, "#fca5a5", "bacterium"); arrow(c, 618, 108, 664, 126, "#64748b", "phagocytosis");
            c.fillStyle = "#b45309"; c.beginPath(); c.arc(700, 134, 26, 0, 2 * Math.PI); c.fill();
            c.fillStyle = "#fff"; c.font = "10px -apple-system, sans-serif"; c.fillText("phago-", 700, 132); c.fillText("lysosome", 700, 144);
            arrow(c, 728, 144, 776, 160, "#64748b", "");
            for (let i = 0; i < 4; i++) { c.fillStyle = "#15803d"; c.beginPath(); c.arc(786 + i * 13, 164, 5, 0, 2 * Math.PI); c.fill(); }
            arrow(c, 812, 196, 760, 218, "#b91c1c", "");
            c.fillStyle = "#fecaca"; c.strokeStyle = "#b91c1c"; c.lineWidth = 2; c.beginPath(); if (c.roundRect) c.roundRect(650, 212, 115, 30, 8); else c.rect(650, 212, 115, 30); c.fill(); c.stroke();
            c.fillStyle = "#7f1d1d"; c.font = "bold 11px -apple-system, sans-serif"; c.fillText("MHC class II", 707, 232);
            c.strokeStyle = "#7c3aed"; c.setLineDash([6, 4]); c.lineWidth = 2;
            c.beginPath(); c.moveTo(640, 180); c.quadraticCurveTo(520, 300, 320, 250); c.stroke(); c.setLineDash([]);
            c.fillStyle = "#7c3aed"; c.font = "11px -apple-system, sans-serif"; c.fillText("cross-presentation: dendritic cells only", 500, 292);
          } },
        quotes: [{ src: "openstax_microbiology.txt", text: "In a healthy cell, proteins normally found in the cytoplasm are degraded by proteasomes (enzyme complexes responsible for degradation and processing of proteins) and processed into self-antigen epitopes; these self-antigen epitopes bind within the MHC I antigen-binding cleft and are then presented on the cell surface.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "Proteases process bacterial antigens, and the most antigenic epitopes are selected and presented on the cell’s surface in conjunction with MHC II molecules.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "In cross-presentation, antigens are brought into the APC by mechanisms normally leading to presentation with MHC II (i.e., through phagocytosis), but the antigen is presented on an MHC I molecule for CD8 T cells.", cite: "OpenStax Microbiology ch. 18" }] },
      { h: "Why this matters for the rest of the lab",
        p: ["MHC is not only a way of showing antigen; it is also a way of showing that you are still a normal cell.",
          "An NK cell watches for the absence of class I, so a virus or tumour that hides class I to escape T cells becomes a target for NK cells instead, and module I9 makes you balance exactly that trade-off.",
          "And the contact where all of this is read is the one from Glycobiology B9: a TCR-peptide-MHC pair spans about 14 nm, so forming it excludes the taller CD45, which is what lets signalling start (module I7)."],
        box: { h: "Where each idea is simulated", p: ["<b>I7</b> kinetic proofreading and segregation at the contact; <b>I8</b> how a random receptor is tested against self peptides on MHC; <b>I9</b> the NK cell reading missing class I; <b>G3</b> the N-glycan sequons on the receptors themselves."] } },
    ],
    numbers: [{ q: "A cell displays about 100,000 class I molecules, and a T cell can respond when roughly 10 of them carry its peptide. What fraction of the displayed peptides must be the right one? (as a %)", answer: 0.01, unit: "%", tol: 0.05, how: "10/100,000 = 0.01 %. The receptor has to pick out a handful of correct complexes among a vast background of self peptides, which is why discrimination (module I7) has to be so sharp." }],
    cases: [{ title: "a cell that stops showing class I", story: "A tumour cell line loses expression of MHC class I entirely, and cytotoxic T cells no longer kill it.", q: "Why does that not make the cell safe, and which module simulates the consequence?",
      a: "NK cells read the absence of class I as a danger signal rather than as safety: their inhibitory receptors have nothing to engage, so the activating side of the balance wins and they kill. Module I9 lets you set class I and the activating ligands and watch the decision; adding heavy sialylation is the tumour's next escape, through inhibitory Siglecs.", cite: "OpenStax Microbiology ch. 18; modules I9 and G6." }],
    words: [["State in one sentence each what class I and class II report, and who reads them.", "Class I is on every nucleated cell and reports the proteins being made inside it, read by CD8 cytotoxic T cells; class II is on macrophages, dendritic cells and B cells and reports material taken in from outside, read by CD4 helper T cells."],
      ["Why is cross-presentation needed at all?", "Because a virus may never infect a dendritic cell, so there would be nothing in that cell's cytoplasm to load onto class I. Cross-presentation routes externally acquired antigen onto class I so that killer T cells can still be primed against it."]],
    next: "With I1, I5 and I6 you have the players, the receptor and the way antigen is shown. The interactive modules take it from there: <b>I7</b> how the T cell reads it, <b>I8</b> how the repertoire is cleaned up, <b>I9</b> what happens when a target hides."
  });
})();
