// Immunology Lab, Theory I1: the cells of the immune system, where they are made, and where they go.
// Cell biology, not infection types: lineages, what each cell is built to do, the organs they develop and meet in, and the
// glycan side of trafficking. Sources: OpenStax Anatomy and Physiology 2e ch. 18; OpenStax Microbiology ch. 17 and 18;
// De Bousser et al. 2020 for the glycan link. Every quote is checked against the downloaded text.
(() => {
  const AP = "openstax_anatomy_physiology_2e.txt", OX = "openstax_microbiology.txt";
  const arrow = (c, x1, y1, x2, y2, col) => { c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 2; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    const a = Math.atan2(y2 - y1, x2 - x1); c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - 8 * Math.cos(a - 0.4), y2 - 8 * Math.sin(a - 0.4)); c.lineTo(x2 - 8 * Math.cos(a + 0.4), y2 - 8 * Math.sin(a + 0.4)); c.closePath(); c.fill(); };
  const cell = (c, x, y, r, fill, stroke, kind) => {
    c.fillStyle = fill; c.strokeStyle = stroke; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill(); c.stroke();
    c.fillStyle = stroke;
    if (kind === "poly") { for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(x - 5 + i * 5, y - 2 + (i % 2) * 5, r * 0.26, r * 0.19, 0.5, 0, 2 * Math.PI); c.fill(); } }
    else if (kind === "big") { c.beginPath(); c.ellipse(x - 2, y, r * 0.42, r * 0.3, 0.6, 0, 2 * Math.PI); c.fill(); }
    else { c.beginPath(); c.arc(x, y, r * 0.62, 0, 2 * Math.PI); c.fill(); }
  };
  const BLUE = ["#dbeafe", "#1d4ed8"], AMB = ["#fef3c7", "#b45309"], RED = ["#fee2e2", "#b91c1c"], GRN = ["#dcfce7", "#15803d"];
  const ROUTES = {
    T: [["bone marrow", "A hematopoietic stem cell commits to the lymphoid branch and its descendant leaves for the thymus.", "nothing specific yet: it is still a progenitor.", AMB],
      ["thymus", "Here the receptor is built by rearranging V, D and J segments, and then tested against the body's own peptides on MHC. Only about 2 % of thymocytes survive both tests.", "a brand new T-cell receptor, plus CD4 or CD8, and a great deal of CD45.", AMB],
      ["blood", "The survivor circulates, looking for the one antigen its receptor fits.", "L-selectin and homing receptors, which steer it into lymph nodes rather than tissues.", RED],
      ["lymph node", "It squeezes through a high endothelial venule and files past dendritic cells carrying antigen from the tissues.", "no core 2 O-glycans yet, so it cannot bind P- or E-selectin and cannot enter inflamed tissue.", BLUE],
      ["activated, in tissue", "If it met its antigen it divides and changes program; now it can leave the lymphoid circuit.", "GCNT1 and FUT7 are switched on, so it builds core 2 O-glycans carrying sialyl Lewis x and can roll into inflamed tissue.", GRN]],
    B: [["bone marrow", "The receptor is built here by the same kind of rearrangement, and self-reactive cells are removed on the spot.", "a brand new B-cell receptor: a membrane-bound antibody.", AMB],
      ["blood", "It circulates to the secondary organs.", "L-selectin and chemokine receptors for homing.", RED],
      ["lymph node follicle", "It waits for an antigen that binds its receptor directly, with no MHC needed, and for help from a T cell.", "MHC class II, so it can show what it took up to a helper T cell.", BLUE],
      ["plasma cell", "Once activated it becomes a factory, secreting the soluble form of its own receptor.", "it loses most surface receptor and pours out antibody instead.", GRN]],
    N: [["bone marrow", "Made in very large numbers on the myeloid branch, and already fully equipped when it leaves.", "selectin ligands are built in advance: sialyl Lewis x on core 2 O-glycans of PSGL-1.", AMB],
      ["blood", "It circulates for a day or so, ready to go at once.", "PSGL-1 with sialyl Lewis x, and integrins waiting to be activated.", RED],
      ["inflamed venule", "Selectins on the woken endothelium catch it; it rolls, a chemokine activates its integrins, it stops and squeezes through a junction.", "the glycan ligand does the catching; the integrin does the stopping.", RED],
      ["the tissue", "It climbs the chemoattractant gradient to the bacteria and eats them, then dies. The remains are pus.", "nothing is kept in reserve: this cell is built to be spent.", GRN]] };

  OL.theory({ id: "ti1", refs: ["openstax_anatomy_physiology_2e.txt", "openstax_microbiology.txt", "papers/debousser2020.txt"], title: "I1 · The cells and where they go", sub: "two lineages, what each cell is built for, and the organs that sort them",
    blurb: "The map before the mechanisms: which cell comes from which stem cell, what each one is physically built to do, which organs they are made and matured in, and why a T cell has to change its glycans before it can leave the blood.",
    refs: [AP, OX, "papers/debousser2020.txt"],
    lead: ["Every immune cell in your blood comes from one kind of stem cell in the bone marrow, and the first branch of that tree decides almost everything about what the cell will be able to do.",
      "One branch, the myeloid one, makes short-lived cells that are packed with the machinery to swallow and kill, and that arrive at a site within hours; the other, the lymphoid one, makes long-lived cells that carry a single rearranged receptor and wait to meet the one thing it fits.",
      "The practical consequence for your work is that these two branches carry different glycocalyces: a neutrophil is built to roll out of a vessel immediately and carries selectin ligands ready-made, while a naive T cell cannot make the core 2 O-glycans those ligands sit on until it has been activated (De Bousser et al. 2020)."],
    source: "Sources: OpenStax Anatomy and Physiology 2e, chapter 18; OpenStax Microbiology, chapters 17 and 18; De Bousser et al. 2020. Full citations under the page.",
    sections: [
      { h: "One stem cell, two branches",
        p: ["The hematopoietic stem cell in the bone marrow divides to give a myeloid and a lymphoid branch, and every cell you will meet in this lab sits on one of them.",
          "Keeping the branch in mind saves a great deal of memorising: myeloid cells are the ones with granules and phagocytic appetite, lymphoid cells are the ones with rearranged antigen receptors, and NK cells are the lymphoid exception that kills without one."],
        fig: { h: 330, cap: "The two branches from the hematopoietic stem cell. Myeloid cells (left) are built to eat and kill at once; lymphoid cells (right) carry antigen receptors and live far longer. NK cells are lymphoid by descent but act without a rearranged receptor, which is why module I9 treats them on their own.",
          draw: (c, W, H) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            cell(c, W / 2, 46, 20, "#e2e8f0", "#334155", "round");
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("hematopoietic stem cell (bone marrow)", W / 2, 20);
            arrow(c, W / 2 - 14, 64, 300, 104, "#64748b"); arrow(c, W / 2 + 14, 64, 640, 104, "#64748b");
            c.fillStyle = "#b45309"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText("myeloid branch", 300, 100);
            c.fillStyle = "#1d4ed8"; c.fillText("lymphoid branch", 640, 100);
            const row = (x0, items, col, fill, y) => items.forEach(([name, note, kind], i) => {
              const x = x0 + i * 112; cell(c, x, y, 17, fill, col, kind);
              c.fillStyle = col; c.font = "bold 11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(name, x, y + 34);
              c.fillStyle = "#475569"; c.font = "10px -apple-system, sans-serif"; note.split("\n").forEach((t, k) => c.fillText(t, x, y + 48 + k * 12));
              arrow(c, x0 === 90 ? 300 : 640, 112, x, y - 20, "#cbd5e1");
            });
            row(90, [["neutrophil", "first to arrive\neats bacteria", "poly"], ["monocyte", "becomes macrophage\nor dendritic cell", "big"], ["eosinophil", "granules against\nlarge parasites", "poly"], ["basophil", "granules, histamine", "poly"]], "#b45309", "#fef3c7", 170);
            row(540, [["T cell", "rearranged TCR\nmatures in thymus", "round"], ["B cell", "rearranged BCR\nmakes antibodies", "round"], ["NK cell", "kills without a\nrearranged receptor", "round"]], "#1d4ed8", "#dbeafe", 170);
            c.fillStyle = "#334155"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center";
            c.fillText("short-lived, act within hours, no antigen specificity", 258, 268);
            c.fillText("long-lived, specific, build memory", 650, 268);
            c.strokeStyle = "#e2e8f0"; c.beginPath(); c.moveTo(470, 120); c.lineTo(470, 290); c.stroke();
            c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif";
            c.fillText("Macrophages and dendritic cells sit on the myeloid branch but behave like a bridge: they eat, and then they show what they ate to T cells.", W / 2, 306);
          } },
        quotes: [{ src: "openstax_anatomy_physiology_2e.txt", text: "Myeloid stem cells give rise to all the other formed elements, including the erythrocytes; megakaryocytes that produce platelets; and a myeloblast lineage that gives rise to monocytes and three forms of granular leukocytes: neutrophils, eosinophils, and basophils.", cite: "OpenStax Anatomy and Physiology 2e" },
          { src: "openstax_anatomy_physiology_2e.txt", text: "Lymphoid stem cells give rise to a class of leukocytes known as lymphocytes, which include the various T cells, B cells, and natural killer (NK) cells, all of which function in immunity.", cite: "OpenStax Anatomy and Physiology 2e" }] },
      { h: "What each cell is built to do",
        p: ["It helps to read each cell as a piece of machinery with one main job, because its shape, its lifetime and its surface follow from that job."],
        list: [["Neutrophil", "a disposable eater: lobed nucleus so it can squeeze through junctions, granules of antimicrobial enzymes, a lifetime measured in hours to days, and selectin ligands already on its surface so it can leave a vessel immediately (module I3)"],
          ["Monocyte, macrophage, dendritic cell", "the mononuclear phagocyte system: monocytes circulate, then settle in tissues as macrophages (with tissue-specific names) or as dendritic cells that carry antigen to lymph nodes"],
          ["T cell", "a receptor looking for a peptide held in an MHC molecule; its surface carries the large phosphatase CD45, whose exclusion from close contacts is what lets signalling start (modules I7 and Glycobiology B9)"],
          ["B cell", "a receptor that binds antigen directly and, once activated, becomes a factory for the soluble version of that receptor, the antibody"],
          ["NK cell", "a cell that adds up activating and inhibitory signals from a target's surface, including its sialic acids, and kills when the balance tips (module I9)"]],
        quotes: [{ src: "openstax_anatomy_physiology_2e.txt", text: "Macrophages, neutrophils, and dendritic cells are the major phagocytes of the immune system.", cite: "OpenStax Anatomy and Physiology 2e" },
          { src: "openstax_anatomy_physiology_2e.txt", text: "Neutrophils are rapid responders to the site of infection and are efficient phagocytes with a preference for bacteria.", cite: "OpenStax Anatomy and Physiology 2e" },
          { src: "openstax_microbiology.txt", text: "The monocytes differentiate into macrophages and dendritic cells, which are collectively referred to as the mononuclear phagocyte system.", cite: "OpenStax Microbiology ch. 17" },
          { src: "openstax_microbiology.txt", text: "Macrophages are given tissue-specific names, and a few examples of tissue-specific macrophages are listed in Table", cite: "OpenStax Microbiology ch. 17" }] },
      { h: "Primary and secondary organs: made here, matured there, meet over there",
        p: ["The organs divide cleanly into two kinds, and the division is about what happens to the cell's receptor.",
          "In the primary organs, the bone marrow and the thymus, a lymphocyte builds and tests its receptor, and most cells fail that test and die: only about 2 % of thymocytes leave the thymus (module I8 simulates that selection).",
          "In the secondary organs, the lymph nodes, spleen and tonsils, the survivors wait, and antigen is brought to them by dendritic cells, so a meeting that would be hopelessly unlikely in the whole body becomes likely in a small volume."],
        demo: { title: "Follow one cell on its journey", lead: "Pick a cell and step it along its route. Each stop says what is happening to it and what its surface has to be able to do there.",
          h: 290, state: { cell: "T", step: 0 },
          controls: (S, redraw) => {
            const b = (t, k) => { const el = OL.h("button", { class: "btn", onclick: () => { S.cell = k; S.step = 0; redraw(); } }, t);
              el.sync = S2 => { el.style.cssText = S2.cell === k ? "background:#dbeafe;border-color:#1d4ed8;color:#1e3a8a;font-weight:600" : ""; }; el.sync(S); return el; };
            return [b("T cell", "T"), b("B cell", "B"), b("neutrophil", "N"),
              OL.h("button", { class: "btn", onclick: () => { S.step = Math.max(0, S.step - 1); redraw(); } }, "\u25c0 back"),
              OL.h("button", { class: "btn expbtn", onclick: () => { const r = ROUTES[S.cell]; S.step = Math.min(r.length - 1, S.step + 1); redraw(); } }, "next stop \u25b6")];
          },
          draw: (c, W, H, S) => {
            const route = ROUTES[S.cell];
            route.forEach(([place, what, surf, col], i) => {
              const x = 40 + i * (860 / route.length), w = 860 / route.length - 20, here = i === S.step;
              c.fillStyle = here ? col[0] : "#f8fafc"; c.strokeStyle = here ? col[1] : "#e2e8f0"; c.lineWidth = here ? 2.5 : 1;
              c.beginPath(); if (c.roundRect) c.roundRect(x, 56, w, 62, 10); else c.rect(x, 56, w, 62); c.fill(); c.stroke();
              c.fillStyle = here ? col[1] : "#94a3b8"; c.font = (here ? "bold " : "") + "12px -apple-system, sans-serif"; c.textAlign = "center";
              c.fillText(place, x + w / 2, 92);
              if (i < route.length - 1) { c.strokeStyle = "#cbd5e1"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + w + 2, 87); c.lineTo(x + w + 16, 87); c.stroke(); }
            });
            const r = route[S.step];
            c.fillStyle = r[3][1]; c.font = "bold 15px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(r[0], 60, 160);
            c.fillStyle = "#334155"; c.font = "13px -apple-system, sans-serif";
            const wrap = (txt, y) => { const words = txt.split(" "); let line = "", ly = y;
              for (const w2 of words) { if (c.measureText(line + " " + w2).width > 800) { c.fillText(line, 60, ly); ly += 19; line = w2; } else line = line ? line + " " + w2 : w2; }
              c.fillText(line, 60, ly); return ly; };
            const y2 = wrap(r[1], 186);
            c.fillStyle = "#0f766e"; c.font = "13px -apple-system, sans-serif"; wrap("On its surface: " + r[2], y2 + 30);
          },
          note: "The last stop is where the glycans decide: a neutrophil already carries its selectin ligand, a naive T cell does not." },
        fig: { h: 300, cap: "Where a lymphocyte is made, where it is tested, and where it waits. Bone marrow and thymus are primary: the receptor is built and tested there. Lymph nodes, spleen and tonsils are secondary: antigen is carried in and the cells recirculate between them through blood and lymph.",
          draw: (c, W, H) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const organ = (x, y, w, hh, fill, stroke, name, note) => {
              c.fillStyle = fill; c.strokeStyle = stroke; c.lineWidth = 2; c.beginPath();
              if (c.roundRect) c.roundRect(x, y, w, hh, 12); else c.rect(x, y, w, hh); c.fill(); c.stroke();
              c.fillStyle = stroke; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(name, x + w / 2, y + 22);
              c.fillStyle = "#475569"; c.font = "10.5px -apple-system, sans-serif"; note.split("\n").forEach((t, i) => c.fillText(t, x + w / 2, y + 40 + i * 13));
            };
            c.fillStyle = "#b45309"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("PRIMARY: the receptor is built and tested", 40, 32);
            organ(40, 44, 180, 86, "#fef3c7", "#b45309", "bone marrow", "B cells mature here\nall lineages start here");
            organ(250, 44, 180, 86, "#fef3c7", "#b45309", "thymus", "T cells mature here\nabout 2 % survive");
            c.fillStyle = "#1d4ed8"; c.textAlign = "left"; c.fillText("SECONDARY: antigen is brought to the cells", 520, 32);
            organ(520, 44, 130, 86, "#dbeafe", "#1d4ed8", "lymph nodes", "drain tissues\nDCs arrive here");
            organ(668, 44, 110, 86, "#dbeafe", "#1d4ed8", "spleen", "filters blood");
            organ(796, 44, 120, 86, "#dbeafe", "#1d4ed8", "tonsils", "guard the\nentry routes");
            arrow(c, 435, 88, 512, 88, "#64748b");
            c.fillStyle = "#334155"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("blood", 474, 78);
            c.fillStyle = "#fee2e2"; c.fillRect(40, 180, 876, 26); c.strokeStyle = "#b91c1c"; c.lineWidth = 1.5; c.strokeRect(40, 180, 876, 26);
            c.fillStyle = "#7f1d1d"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("blood: cells circulate until a surface signal tells them to stop", 48, 197);
            c.fillStyle = "#dcfce7"; c.fillRect(40, 236, 876, 24); c.strokeStyle = "#15803d"; c.strokeRect(40, 236, 876, 24);
            c.fillStyle = "#14532d"; c.fillText("lymph: carries antigen and cells back from tissues to the nodes, and finally back into the blood", 48, 252);
            for (let i = 0; i < 7; i++) { const x = 180 + i * 110; cell(c, x, 193, 8, "#fff", "#1d4ed8", "round"); }
            arrow(c, 120, 170, 120, 146, "#64748b"); arrow(c, 860, 230, 860, 212, "#64748b");
            c.fillStyle = "#334155"; c.textAlign = "center"; c.font = "11px -apple-system, sans-serif";
            c.fillText("a naive lymphocyte makes this circuit again and again until it meets its antigen", W / 2, 284);
          } },
        quotes: [{ src: "openstax_microbiology.txt", text: "The primary lymphoid tissue includes bone marrow and the thymus.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "The maturation of T cells occurs in the thymus.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "B cells mature in the bone marrow and are responsible for the production of glycoproteins called antibodies, or immunoglobulins.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "The remaining 2% that exit the thymus migrate through the bloodstream and lymphatic system to sites of secondary lymphoid organs/ tissues, such as the lymph nodes, spleen, and tonsils", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_anatomy_physiology_2e.txt", text: "In brief, lymphoid stem cells quickly migrate from the bone marrow to lymphatic tissues, including the lymph nodes, spleen, and thymus, where their production and differentiation continues.", cite: "OpenStax Anatomy and Physiology 2e" }] },
      { h: "Traffic is a glycan problem",
        p: ["A cell that circulates has to decide where to stop, and that decision is made on its surface, by sugars.",
          "A neutrophil already carries the sialyl Lewis x needed for selectins to catch it, which is why it can leave a vessel within hours of an alarm (modules I3 and Glycobiology G8).",
          "A naive T cell cannot: it does not make the core 2 O-glycans that carry those ligands, so it is largely restricted to the lymphoid circuit until activation switches on GCNT1 and FUT7 and lets it enter inflamed tissue."],
        quotes: [{ src: "papers/debousser2020.txt", text: "Naive T cells cannot synthesize core 2 O-glycans or bind to P (CD62P)- and E-Selectin (CD62E), which essentially excludes them from entering non-lymphoid tissues.", cite: "De Bousser et al. 2020" },
          { src: "papers/debousser2020.txt", text: "Following stimulation of the T cell receptor, both CD8+ and CD4+ T cells increase expression of core 2 β-1,6-N-acetylglucosaminyltransferase-I (GCNT1), α-1,3-fucosyltransferase-VII (FUT7), and likely additional enzymes that facilitate core 2 O-glycan synthesis.", cite: "De Bousser et al. 2020" }],
        box: { h: "Why this page matters", p: ["These courses centre on glycans on immune cells, so it is worth starting with the cell rather than the sugar: which cell is it, where was it made, where was it going, and what does its surface have to be able to do.",
          "This page is the frame for that answer, and the modules fill it in: <b>I3</b> recruitment, <b>I7</b> the T-cell contact, <b>I8</b> thymic selection, <b>I9</b> the NK decision, <b>G7</b> what activation changes on the surface, <b>G8</b> the rolling ligands."] } },
    ],
    numbers: [{ q: "About 2 % of thymocytes leave the thymus. If 50 million enter per day, how many mature T cells leave per day? (in millions)", answer: 1, unit: "million", tol: 0.02, how: "0.02 × 50 million = 1 million. Almost everything made is discarded, which is the price of testing every receptor." },
      { q: "A neutrophil lives about 1 day in the blood and a memory T cell for years. Taking the T cell as 10 years, how many times longer does it live?", answer: 3650, unit: "×", tol: 0.02, how: "10 × 365 = 3650 times. The two branches are built on opposite trade-offs: disposable and immediate against long-lived and specific." }],
    cases: [{ title: "a cell that cannot leave the vessel", story: "Two cells are in the same inflamed venule: a neutrophil and a naive T cell. Only the neutrophil enters the tissue.", q: "What is different about their surfaces, and what would have to change for the T cell to follow?",
      a: "The neutrophil already displays sialyl Lewis x on core 2 O-glycans of PSGL-1, so selectins on the activated endothelium can catch it and it rolls, arrests and transmigrates. A naive T cell does not make core 2 O-glycans and so has no ligand. It would have to be activated through its receptor first, which raises GCNT1 and FUT7 and builds the core 2 structures that carry the selectin ligand.", cite: "De Bousser et al. 2020; modules I3 and G8." }],
    words: [["Name the two branches from the hematopoietic stem cell and the defining difference.", "Myeloid and lymphoid. Myeloid cells (neutrophils, monocytes and their macrophages and dendritic cells, eosinophils, basophils) are short-lived, granule-bearing and phagocytic, and act without antigen specificity; lymphoid cells (T, B and NK) are long-lived, and T and B cells carry a rearranged antigen receptor."],
      ["What is the difference between a primary and a secondary lymphoid organ?", "In a primary organ (bone marrow, thymus) a lymphocyte builds and tests its receptor, and most cells fail and die there. In a secondary organ (lymph node, spleen, tonsil) the survivors wait while antigen is carried to them, so rare matching cells and rare antigens meet in a small volume."],
      ["Why can a neutrophil enter inflamed tissue within hours while a naive T cell cannot?", "The neutrophil already carries selectin ligands (sialyl Lewis x on core 2 O-glycans), so it can be caught, roll and arrest as soon as the endothelium is activated. A naive T cell cannot make core 2 O-glycans and therefore has no ligand until activation turns on GCNT1 and FUT7."]],
    next: "Next in the Theory section: how an antigen receptor is built (I5) and how antigen is shown to a T cell (I6). The interactive modules I2, I3, I4, I7, I8 and I9 take the mechanisms further."
  });
})();
