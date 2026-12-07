// Glycobiology Lab, Theory: A3 sugar derivatives (Essentials ch. 2), B8 terminal structures (ch. 14), C1 principles of
// recognition (ch. 29, 30). Every quote is checked against the downloaded chapter text.
(() => {
  const arrow = (c, x1, y1, x2, y2, col, text) => {
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 2; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    const a = Math.atan2(y2 - y1, x2 - x1); c.beginPath(); c.moveTo(x2, y2);
    c.lineTo(x2 - 9 * Math.cos(a - 0.4), y2 - 9 * Math.sin(a - 0.4)); c.lineTo(x2 - 9 * Math.cos(a + 0.4), y2 - 9 * Math.sin(a + 0.4)); c.closePath(); c.fill();
    if (text) { c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(text, (x1 + x2) / 2, (y1 + y2) / 2 - 7); }
  };

  // ---------------------------------------------------------------- A3
  OL.theory({ id: "ta3", refs: ["essentials4/ch02.txt"], title: "A3 · Sugar derivatives", sub: "deoxy, amino, acidic, sulfated: the chemistry that makes glycans more than sugar",
    blurb: "Four chemical changes turn a plain hexose into the building blocks you actually meet: take an OH away, put a nitrogen on, oxidise a carbon to an acid, and hang a sulfate or phosphate on it.",
    refs: ["essentials4/ch02.txt"],
    lead: ["Almost none of the monosaccharides in a human glycan are plain sugars: they are derivatives, and the derivative is usually the part that matters for recognition.",
      "Four modifications account for nearly everything: deoxygenation removes a hydroxyl, an amino group replaces one (nearly always carrying an acetyl), oxidation turns a carbon into a carboxylic acid, and esterification adds sulfate or phosphate.",
      "Each one changes something a protein can feel: fucose loses the C-6 hydroxyl and becomes a hydrophobic handle that selectins grip, GlcNAc gains an acetamido group that lectins read, and glucuronic acid and sulfate make the chain negatively charged, which is why heparan sulfate binds so many proteins (Essentials of Glycobiology chapter 2)."],
    source: "Source: Essentials of Glycobiology, 4th edition, chapter 2 (Monosaccharide Diversity). Full citation under the page.",
    sections: [
      { h: "Taking an OH away: deoxy sugars",
        p: ["Replacing a hydroxyl with a hydrogen makes a deoxy sugar, and nature does it in a couple of enzymatic steps where a chemist would need many.",
          "Fucose is the one you must know: it is made from mannose and is deoxygenated at C-6, so its last carbon is a methyl group.",
          "That methyl group is not a detail — a patch of a sugar that is hydrophobic gives a protein something to stack against, and it is the fucose of sialyl Lewis x that reaches into the selectin's calcium site (module G8)."],
        quotes: [{ src: "essentials4/ch02.txt", text: "Deoxygenation of Hydroxyl Groups The replacement of monosaccharide hydroxyl groups with hydrogen atoms forms deoxysugars.", cite: "Essentials ch. 2" },
          { src: "essentials4/ch02.txt", text: "Fucose (Fuc), one of the common vertebrate monosaccharides, is deoxygenated at C-6 during its biosynthesis from mannose", cite: "Essentials ch. 2" }] },
      { h: "Putting nitrogen on: amino sugars",
        p: ["An amino group at C-2 gives an amino sugar, and in animal glycans it almost always carries an acetyl, giving the N-acetamido group of GlcNAc, GalNAc and sialic acid.",
          "A free amino group, with the acetyl taken off, is rare and worth remembering as the exception: it occurs in heparan sulfate, in GPI anchors, in neuraminic acid and in bacterial glycans.",
          "The amino group can also be sulfated instead of acetylated, which is exactly what happens in heparan sulfate and is part of why that chain is so highly charged."],
        demo: { title: "Modify the sugar and see what you get", lead: "Start from glucose. Change one position at a time and the lab tells you the name of what you have made and where it turns up.",
          h: 280, state: { c2: "OH", c6: "CH\u2082OH", s3: false },
          controls: (S, redraw) => {
            const b = (label, fn, on) => { const el = OL.h("button", { class: "btn", onclick: () => { fn(); redraw(); } }, label);
              el.sync = S2 => { el.style.cssText = on(S2) ? "background:#ccfbf1;border-color:#0f766e;color:#134e4a;font-weight:600" : ""; }; el.sync(S); return el; };
            return [b("C-2: amino (NHAc)", () => { S.c2 = S.c2 === "NHAc" ? "OH" : "NHAc"; }, S2 => S2.c2 === "NHAc"),
              b("C-6: deoxy (CH\u2083)", () => { S.c6 = S.c6 === "CH\u2083" ? "CH\u2082OH" : "CH\u2083"; }, S2 => S2.c6 === "CH\u2083"),
              b("C-6: oxidise (COO\u207b)", () => { S.c6 = S.c6 === "COO\u207b" ? "CH\u2082OH" : "COO\u207b"; }, S2 => S2.c6 === "COO\u207b"),
              b("C-3: sulfate", () => { S.s3 = !S.s3; }, S2 => S2.s3),
              OL.h("button", { class: "btn", onclick: () => { S.c2 = "OH"; S.c6 = "CH\u2082OH"; S.s3 = false; redraw(); } }, "\u21ba back to glucose")];
          },
          draw: (c, W, H, S) => {
            const F = CD.frame(c, 0, 0, 22);
            CD.pyranose(F, 220, 130, { c1: "OH", c2: S.c2, c3: S.s3 ? "OSO\u2083\u207b" : "OH", c4: "HO", c5: S.c6,
              c2col: S.c2 === "NHAc" ? "#1d4ed8" : "#334155", c3col: S.s3 ? "#7c3aed" : "#334155",
              c5col: S.c6 === "CH\u2083" ? "#b45309" : S.c6 === "COO\u207b" ? "#dc2626" : "#334155" }, { col: "#334155" });
            let name = "glucose", note = "the starting point: every other sugar here is a modification of it", col = "#0f172a";
            if (S.c2 === "NHAc" && S.c6 === "CH\u2082OH" && !S.s3) { name = "N-acetylglucosamine (GlcNAc)"; note = "the commonest amino sugar: the first sugar of every N-glycan, and the one O-GlcNAc puts on nuclear proteins"; col = "#1d4ed8"; }
            else if (S.c6 === "CH\u2083" && S.c2 === "OH" && !S.s3) { name = "a 6-deoxy sugar (as fucose is)"; note = "losing the C-6 hydroxyl makes that end hydrophobic: this is the handle a selectin grips in sialyl Lewis x"; col = "#b45309"; }
            else if (S.c6 === "COO\u207b" && S.c2 === "OH" && !S.s3) { name = "glucuronic acid (GlcA)"; note = "oxidising C-6 gives a carboxylate: negative charge, and the backbone sugar of glycosaminoglycans"; col = "#dc2626"; }
            else if (S.c2 === "NHAc" && S.s3 && S.c6 !== "COO\u207b") { name = "a sulfated amino sugar"; note = "amino plus sulfate: this is the chemistry of heparan sulfate, and sulfate is also what L-selectin prefers in 6-sulfo-sialyl Lewis x"; col = "#7c3aed"; }
            else if (S.s3 && S.c2 === "OH" && S.c6 === "CH\u2082OH") { name = "a 3-O-sulfated sugar"; note = "a sulfate ester: it adds negative charge and can be read directly by a lectin"; col = "#7c3aed"; }
            else if (S.c2 === "NHAc" || S.c6 !== "CH\u2082OH" || S.s3) { name = "a multiply modified sugar"; note = "real glycans combine these: sialic acid, for example, is an amino sugar with a carboxylate and often an extra acetyl"; col = "#0f766e"; }
            c.fillStyle = col; c.font = "bold 17px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(name, 470, 100);
            c.fillStyle = "#475569"; c.font = "13px -apple-system, sans-serif";
            const words = note.split(" "); let line = "", ly = 130;
            for (const w of words) { if (c.measureText(line + " " + w).width > 400) { c.fillText(line, 470, ly); ly += 19; line = w; } else line = line ? line + " " + w : w; }
            c.fillText(line, 470, ly);
            c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(445, 40); c.lineTo(445, 240); c.stroke();
          },
          note: "Four small chemical changes, and almost every sugar in a human glycan is one of these on a hexose skeleton." },
        fig: { h: 300, cap: "The four derivative types on a hexose skeleton. Each change is small in chemical terms and large in what a protein can recognise: a methyl where an OH was, an acetamido group, a carboxylate, a sulfate ester.",
          draw: (c, W, H) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const F = CD.frame(c, 0, 0, 19);
            const panel = (cx, title, subs, col, note) => {
              CD.pyranose(F, cx, 120, subs, { col: "#334155" });
              c.fillStyle = col; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(title, cx, 206);
              c.fillStyle = "#475569"; c.font = "11px -apple-system, sans-serif"; note.split("\n").forEach((t, i) => c.fillText(t, cx, 224 + i * 14));
            };
            panel(130, "deoxy: fucose", { c1: "OH", c2: "OH", c3: "OH", c4: "HO", c5: "CH₃", c5col: "#b45309" }, "#b45309", "C-6 has no OH:\na hydrophobic handle");
            panel(370, "amino: GlcNAc", { c1: "OH", c2: "NHAc", c3: "OH", c4: "HO", c5: "HOCH₂", c2col: "#1d4ed8" }, "#1d4ed8", "N-acetamido at C-2:\nread by many lectins");
            panel(610, "acid: GlcA", { c1: "OH", c2: "OH", c3: "OH", c4: "HO", c5: "COO⁻", c5col: "#dc2626" }, "#dc2626", "C-6 oxidised:\nnegative charge");
            panel(850, "sulfated", { c1: "OH", c2: "NHSO₃⁻", c3: "OSO₃⁻", c4: "HO", c5: "HOCH₂", c2col: "#7c3aed", c3col: "#7c3aed" }, "#7c3aed", "esters on O and N:\nheparan sulfate");
            c.fillStyle = "#0f172a"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("one skeleton, four kinds of change", W / 2, 30);
          } },
        quotes: [{ src: "essentials4/ch02.txt", text: "Many monosaccharides contain N-acetamido groups, such as GlcNAc, GalNAc, and NeuNAc.", cite: "Essentials ch. 2" },
          { src: "essentials4/ch02.txt", text: "Free amino groups, formed by de-N-acetylation of the N-acetamido group, are rare and found in heparan sulfate (HS) (Chapter 17), glycosylphosphatidylinositol (GPI) anchors (Chapter 12), neuraminic acid (Chapter 15), and in many bacterial glycan structures", cite: "Essentials ch. 2" }] },
      { h: "Oxidising a carbon: the acidic sugars",
        p: ["Oxidation can happen at either end of the sugar, and the names follow the position.",
          "Oxidising the aldehyde at C-1 gives a glyconic acid (glucose becomes gluconic acid), oxidising the terminal C-6 hydroxyl gives a glycuronic acid (glucuronic acid), and doing both gives a glycaric acid.",
          "Glucuronic acid is the one that matters biologically: it is an abundant part of glycosaminoglycans, and epimerising it at C-5 after it is already in the chain gives iduronic acid, one of only two L sugars in vertebrates."],
        quotes: [{ src: "essentials4/ch02.txt", text: "It is also possible to oxidize the hydroxyl groups of monosaccharides, most notably the terminal OH group (i.e., C-6 of glucose). In this reaction, a glycuronic acid is produced", cite: "Essentials ch. 2" },
          { src: "essentials4/ch02.txt", text: "Most vertebrate monosaccharides have the D configuration with the exception of fucose and iduronic acid (IdoA) L sugars.", cite: "Essentials ch. 2" },
          { src: "essentials4/ch02.txt", text: "For example, glucuronic acid (GlcA) can be epimerized at C-5 to generate IdoA.", cite: "Essentials ch. 2" }] },
      { h: "Hanging groups on: esters",
        p: ["Hydroxyls can be esterified with phosphate, sulfate or acetate, and amino groups with acetyl or sulfate, and these modifications multiply the diversity again.",
          "Sulfate is the one to watch: it adds negative charge and is read directly, as in the 6-sulfo-sialyl Lewis x that L-selectin prefers on high endothelial venules (module G8).",
          "Phosphate is the signal in a different system: mannose 6-phosphate is the tag that sends an enzyme to the lysosome."],
        quotes: [{ src: "essentials4/ch02.txt", text: "Just as is observed with proteins in nature, additional structural diversity can be imparted to glycans by modifying their hydroxyl groups with phosphate, sulfate, or acetyl esters, and/or their amino groups with acetyl or sulfate groups.", cite: "Essentials ch. 2" }] },
    ],
    numbers: [{ q: "Glucose is C₆H₁₂O₆, mass 180.16. Oxidising C-6 to a carboxylic acid replaces two hydrogens with one oxygen (−2H, +O). What is the mass of glucuronic acid?", answer: 194.14, unit: "Da", tol: 0.01, how: "180.16 − 2×1.008 + 15.999 = 194.14 Da. Mass differences like this are how a mass spectrometer tells derivatives apart (Theory G2 later)." }],
    words: [["Why is fucose unusual among the common vertebrate sugars, in two ways?", "It is deoxygenated at C-6, so its last carbon is a methyl group and that face is hydrophobic; and it is one of only two L sugars in vertebrates (the other is iduronic acid)."],
      ["Name the four derivative types and one biological example of each.", "Deoxy (fucose, in sialyl Lewis x), amino/N-acetamido (GlcNAc in LacNAc), acidic (glucuronic acid in glycosaminoglycans), and esterified (sulfate in heparan sulfate or in 6-sulfo-sialyl Lewis x; phosphate in mannose 6-phosphate)."]],
    next: "Next: <b>B8</b> puts these derivatives on the ends of chains, where lectins and antibodies actually read them."
  });

  // ---------------------------------------------------------------- B8
  OL.theory({ id: "tb8", refs: ["essentials4/ch14.txt"], title: "B8 · Terminal structures", sub: "LacNAc, blood groups, Lewis antigens and the caps",
    blurb: "The business end of a glycan: type-1 and type-2 chains, poly-LacNAc, how ABO and Lewis antigens are built from them, and what capping with sialic acid or fucose does.",
    refs: ["essentials4/ch14.txt"],
    lead: ["Whatever class a glycan belongs to, what a lectin or an antibody sees is almost always the last two or three sugars, so the terminal structures are a short list worth knowing cold.",
      "Nearly all of them are built on one of two units: Galβ1-4GlcNAc, called type-2 or N-acetyllactosamine (LacNAc), and Galβ1-3GlcNAc, called type-1, and the only difference is where the galactose is attached.",
      "That small difference propagates: a fucose added to the GlcNAc of a type-2 unit goes on in α1-3 and makes Lewis x, while on a type-1 unit it goes on in α1-4 and makes Lewis a — the same enzyme, two antigens (Essentials of Glycobiology chapter 14)."],
    source: "Source: Essentials of Glycobiology, 4th edition, chapter 14 (Structures Common to Different Glycans). Full citation under the page.",
    sections: [
      { h: "Two units, one difference",
        p: ["A terminal GlcNAc can receive galactose in either of two linkages, and which one it gets decides the whole family of antigens that can be built on top.",
          "Type-2 (LacNAc) is the common one in N-glycans and on blood cells; type-1 dominates in secretory epithelia and in milk oligosaccharides.",
          "Repeating the pair gives poly-LacNAc, the long ladder that galectins bind along (module G5) and that MGAT5 branching makes more of (module G9)."],
        fig: { h: 300, cap: "Type-1 and type-2 units and what fucose makes of them. The galactose linkage decides where fucose goes on the GlcNAc, so the same fucosyltransferase builds Lewis a on type-1 and Lewis x on type-2; adding sialic acid first gives the sialyl Lewis antigens that selectins read.",
          draw: (c, W, H) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const unit = (x, y, type, opts) => {
              SNFG.symbol(c, x, y, "GlcNAc", 22, { lw: 1 });
              c.strokeStyle = "#111"; c.lineWidth = 1.8;
              const gx = type === 1 ? x - 26 : x, gy = type === 1 ? y - 30 : y - 36;
              c.beginPath(); c.moveTo(x, y - 11); c.lineTo(gx, gy + 11); c.stroke();
              SNFG.symbol(c, gx, gy, "Gal", 22, { lw: 1 });
              c.fillStyle = "#334155"; c.font = "10px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(type === 1 ? "β1-3" : "β1-4", x + 6, y - 22);
              if (opts.fuc) { c.beginPath(); c.moveTo(x + 11, y - 4); c.lineTo(x + 30, y - 16); c.stroke(); SNFG.symbol(c, x + 40, y - 22, "Fuc", 20, { lw: 1 });
                c.fillStyle = "#b91c1c"; c.font = "bold 10px -apple-system, sans-serif"; c.fillText(type === 1 ? "α1-4" : "α1-3", x + 14, y - 2); }
              if (opts.sia) { c.beginPath(); c.moveTo(gx, gy - 11); c.lineTo(gx, gy - 28); c.stroke(); SNFG.symbol(c, gx, gy - 38, "Neu5Ac", 20, { lw: 1 });
                c.fillStyle = "#6b21a8"; c.font = "bold 10px -apple-system, sans-serif"; c.fillText("α2-3", gx + 12, gy - 22); }
            };
            const cap = (x, t, sub, col) => { c.fillStyle = col; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(t, x, 250); c.fillStyle = "#475569"; c.font = "11px -apple-system, sans-serif"; c.fillText(sub, x, 268); };
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("type-1: Galβ1-3GlcNAc", 40, 34); c.fillText("type-2 (LacNAc): Galβ1-4GlcNAc", 500, 34);
            unit(110, 200, 1, {}); cap(110, "type-1 unit", "secretory epithelia, milk", "#0f172a");
            unit(270, 200, 1, { fuc: true }); cap(280, "Lewis a", "FUT3 puts Fuc α1-4", "#b91c1c");
            unit(420, 200, 1, { fuc: true, sia: true }); cap(420, "sialyl Lewis a", "the CA19-9 marker", "#6b21a8");
            unit(570, 200, 2, {}); cap(570, "type-2 unit", "N-glycans, blood cells", "#0f172a");
            unit(700, 200, 2, { fuc: true }); cap(706, "Lewis x", "FUT3-7 put Fuc α1-3", "#b91c1c");
            unit(830, 200, 2, { fuc: true, sia: true }); cap(836, "sialyl Lewis x", "the selectin ligand (G8)", "#6b21a8");
            c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(510, 24); c.lineTo(510, 280); c.stroke();
          } },
        demo: { title: "Build a terminal structure, and the lab names it",
          lead: "Start from a bare GlcNAc on a chain. Add galactose in \u03b21-3 or \u03b21-4, then a fucose, then a sialic acid, and watch which antigen you have just made.",
          h: 300, state: { gal: 0, fuc: false, sia: false },
          controls: (S, redraw) => {
            const b = (label, fn, on) => { const el = OL.h("button", { class: "btn", onclick: () => { fn(); redraw(); } }, label);
              el.sync = () => { el.style.cssText = on() ? "background:#ccfbf1;border-color:#0f766e;color:#134e4a;font-weight:600" : ""; }; el.sync(); return el; };
            return [b("Gal \u03b21-3 (type-1)", () => { S.gal = S.gal === 1 ? 0 : 1; if (!S.gal) { S.fuc = false; S.sia = false; } }, () => S.gal === 1),
              b("Gal \u03b21-4 (type-2)", () => { S.gal = S.gal === 2 ? 0 : 2; if (!S.gal) { S.fuc = false; S.sia = false; } }, () => S.gal === 2),
              b("fucose on the GlcNAc", () => { if (S.gal) S.fuc = !S.fuc; }, () => S.fuc),
              b("sialic acid \u03b12-3 on the Gal", () => { if (S.gal) S.sia = !S.sia; }, () => S.sia),
              OL.h("button", { class: "btn", onclick: () => { S.gal = 0; S.fuc = false; S.sia = false; redraw(); } }, "\u21ba clear")];
          },
          draw: (c, W, H, S) => {
            const x = 200, y = 230;
            SNFG.symbol(c, x, y, "GlcNAc", 26, { lw: 1.1 });
            c.fillStyle = "#334155"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("GlcNAc on the chain", x, y + 34);
            c.strokeStyle = "#111"; c.lineWidth = 2;
            if (S.gal) { const gx = S.gal === 1 ? x - 32 : x, gy = S.gal === 1 ? y - 38 : y - 46;
              c.beginPath(); c.moveTo(x, y - 13); c.lineTo(gx, gy + 13); c.stroke(); SNFG.symbol(c, gx, gy, "Gal", 26, { lw: 1.1 });
              c.fillStyle = "#334155"; c.textAlign = "left"; c.fillText(S.gal === 1 ? "\u03b21-3" : "\u03b21-4", x + 8, y - 26);
              if (S.sia) { c.beginPath(); c.moveTo(gx, gy - 13); c.lineTo(gx, gy - 36); c.stroke(); SNFG.symbol(c, gx, gy - 48, "Neu5Ac", 24, { lw: 1.1 });
                c.fillStyle = "#6b21a8"; c.fillText("\u03b12-3", gx + 14, gy - 28); }
              if (S.fuc) { c.beginPath(); c.moveTo(x + 13, y - 5); c.lineTo(x + 36, y - 20); c.stroke(); SNFG.symbol(c, x + 48, y - 28, "Fuc", 24, { lw: 1.1 });
                c.fillStyle = "#b91c1c"; c.fillText(S.gal === 1 ? "\u03b11-4" : "\u03b11-3", x + 16, y - 2); } }
            const made = !S.gal ? ["a bare terminal GlcNAc", "nothing is built yet: add a galactose", "#64748b"]
              : S.gal === 1 ? (S.fuc && S.sia ? ["sialyl Lewis a", "the CA19-9 marker used to follow gastric, colorectal and pancreatic tumours (module G9)", "#6b21a8"]
                : S.fuc ? ["Lewis a", "made by FUT3 in \u03b11-4 on a type-1 chain", "#b91c1c"]
                  : S.sia ? ["a sialylated type-1 chain", "add the fucose and it becomes sialyl Lewis a", "#6b21a8"] : ["a type-1 unit (Gal\u03b21-3GlcNAc)", "common in secretory epithelia and milk", "#0f172a"])
                : (S.fuc && S.sia ? ["sialyl Lewis x", "the selectin ligand: this is what a rolling leukocyte is caught by (module G8)", "#6b21a8"]
                  : S.fuc ? ["Lewis x", "made by FUT3 to FUT7 in \u03b11-3 on a type-2 chain", "#b91c1c"]
                    : S.sia ? ["\u03b12-3-sialylated LacNAc", "MAL reads this; add the fucose for sialyl Lewis x", "#6b21a8"] : ["a type-2 unit, LacNAc (Gal\u03b21-4GlcNAc)", "repeat it and you get poly-LacNAc, which galectins bind (module G5)", "#0f172a"]);
            c.fillStyle = made[2]; c.font = "bold 17px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("you have made: " + made[0], 440, 110);
            c.fillStyle = "#475569"; c.font = "13px -apple-system, sans-serif";
            const words = made[1].split(" "); let line = "", ly = 140;
            for (const w of words) { if (c.measureText(line + " " + w).width > 430) { c.fillText(line, 440, ly); ly += 19; line = w; } else line = line ? line + " " + w : w; }
            c.fillText(line, 440, ly);
            c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(410, 40); c.lineTo(410, 260); c.stroke();
          },
          note: "Notice that the fucose goes on in a different linkage depending on which galactose you chose \u2014 one enzyme, two antigens." },
        quotes: [{ src: "essentials4/ch14.txt", text: "Type-2 Glycan Units (LacNAc) The core structures in Figure have a terminal GlcNAc and may receive β1-4Gal to generate a Type-2 unit composed of Galβ1-4GlcNAc, also called N-acetyllactosamine (LacNAc)", cite: "Essentials ch. 14" },
          { src: "essentials4/ch14.txt", text: "Terminal GlcNAc residues in N-glycans, O-glycans, and glycolipids may alternatively be modified by β1-3Gal (Figure ) to generate a Type-1 unit composed of Galβ1-3GlcNAc.", cite: "Essentials ch. 14" },
          { src: "essentials4/ch14.txt", text: "These reactions may recur to form poly-N-acetyllactosamine [-3Galβ1-4GlcNAcβ1-]n (poly-LacNAc).", cite: "Essentials ch. 14" },
          { src: "essentials4/ch14.txt", text: "Type-1 and -2 units differ in the linkage of the outermost galactose (β1-3 or β1-4, respectively), and thus in the linkage of fucose to the internal GlcNAc (α1-4 or α1-3, respectively).", cite: "Essentials ch. 14" }] },
      { h: "ABO: three genes, one pathway",
        p: ["The blood groups are the clearest case in all of biology of a phenotype that is a glycan rather than a protein.",
          "Everything starts from H: an α1-2 fucosyltransferase puts fucose on the terminal galactose, and only then can the ABO enzyme act (which is the specificity you saw in Theory B3).",
          "FUT1 makes H on red cells and FUT2 (the secretor gene) makes H in epithelia and secretions, so whether you have these antigens in your saliva is a separate question from whether you have them on your blood cells.",
          "The A allele encodes a GalNAc transferase, the B allele a Gal transferase, and the O allele encodes a protein that does not work at all — so group O is the H antigen left uncapped."],
        list: [["FUT1 (H gene)", "α1-2 fucose on red cells → H antigen"],
          ["FUT2 (Se gene)", "α1-2 fucose in epithelia and secretions → secretor status"],
          ["A allele", "α1-3 GalNAc transferase on H → A antigen"],
          ["B allele", "α1-3 Gal transferase on H → B antigen"],
          ["O allele", "an inactive enzyme, so H stays uncapped"]],
        quotes: [{ src: "essentials4/ch14.txt", text: "The blood group antigens are formed by the sequential action of glycosyltransferases encoded by the ABO, H, and Se genes, now termed the ABO, FUT1, and FUT2 loci", cite: "Essentials ch. 14" },
          { src: "essentials4/ch14.txt", text: "Blood group antigen synthesis begins with modification of Type-1 or Type-2 structures by the transfer of α1-2Fuc to Gal to form the blood group H determinant.", cite: "Essentials ch. 14" },
          { src: "essentials4/ch14.txt", text: "O alleles at the ABO locus encode a functionally inactive A/B glycosyltransferase.", cite: "Essentials ch. 14" }] },
      { h: "Lewis: the same fucose, a different place",
        p: ["The Lewis antigens are made by FUT3, an unusual enzyme that can add fucose in either α1-3 or α1-4 depending on the chain it meets.",
          "On a type-1 chain it makes Lewis a; if FUT2 has already made H on that chain, the product is Lewis b instead, so your Lewis phenotype depends on two genes at once.",
          "About 10 to 20 % of people have an inactive FUT3 and are Lewis-negative, which is a useful reminder that a glycan antigen can simply be absent from a healthy person."],
        quotes: [{ src: "essentials4/ch14.txt", text: "The Lewis a antigen (Lea) is synthesized by an α1-3/α1-4FucT (FUT3) encoded by the Lewis (LE or FUT3) blood group locus.", cite: "Essentials ch. 14" },
          { src: "essentials4/ch14.txt", text: "Individuals with an inactive FUT3 locus (∼10%–20% of the population), are termed Lewis-negative.", cite: "Essentials ch. 14" }],
        box: { h: "Why this page is worth memorising", p: ["Sialyl Lewis x is the selectin ligand of module <b>G8</b>; sialyl Lewis a is the CA19-9 tumour marker of module <b>G9</b>; poly-LacNAc is what galectins bind in module <b>G5</b>; and α2-6 sialic acid versus α2-3 is the difference SNA and MAL report in a lectin panel.",
          "All four come from this one short list of terminal structures."] } },
    ],
    numbers: [{ q: "A poly-LacNAc chain has 5 repeats of Galβ1-4GlcNAc. Galectin-3 needs one LacNAc per binding event. How many separate LacNAc units does that chain offer?", answer: 5, unit: "units", tol: 0.001, how: "Five. More branches (MGAT5) and longer poly-LacNAc both raise the number of sites, which is what sets the galectin lattice in module G5." },
      { q: "If 15 % of people are Lewis-negative, how many of a cohort of 240 donors would you expect to lack Lewis antigens?", answer: 36, unit: "donors", tol: 0.02, how: "0.15 × 240 = 36. Worth planning for when a glycan epitope is your readout across donors." }],
    cases: [{ title: "a blood group that is on the cells but not in the saliva", story: "A donor types as blood group A on red cells, but no A antigen can be detected in their saliva.", q: "Which gene explains this, and what is the person called?",
      a: "FUT2, the secretor gene. FUT1 makes the H antigen on red cells, so the A transferase can cap it there; FUT2 makes H in secretory epithelia, and without a working FUT2 there is no H in saliva for the A transferase to act on. Such a person is a non-secretor.", cite: "Essentials ch. 14." }],
    words: [["What is the only chemical difference between a type-1 and a type-2 unit, and why does it matter?", "The linkage of the galactose to GlcNAc: β1-3 in type-1 and β1-4 in type-2. It matters because it decides where fucose is added to the GlcNAc (α1-4 or α1-3), and therefore whether the product is Lewis a or Lewis x and their sialylated forms."],
      ["Why can a person be blood group O and still have the H antigen?", "The O allele encodes an inactive A/B transferase, so the H antigen made by FUT1 is simply never capped with GalNAc or Gal. Group O is uncapped H."]],
    next: "Next: <b>C1</b>, how a protein actually holds a sugar, and why single sites are weak but cells still stick."
  });

  // ---------------------------------------------------------------- C1
  OL.theory({ id: "tc1", refs: ["essentials4/ch30.txt", "essentials4/ch29.txt"], title: "C1 · Principles of recognition", sub: "weak single sites, strong multivalent binding",
    blurb: "Why one lectin site binds a sugar a thousand times more weakly than an antibody binds its antigen, and why that does not stop cells from sticking: valency, avidity and cross-linking.",
    refs: ["essentials4/ch29.txt", "essentials4/ch30.txt"],
    lead: ["A single glycan-binding site is weak, and that is not a flaw but the design: binding has to be reversible for a cell to roll, release and re-bind.",
      "The mannose receptor binds α-linked mannose with a dissociation constant in the low millimolar range, which for a protein-ligand pair is barely binding at all, and yet it holds onto a fungal surface tightly.",
      "The resolution is valency: many weak sites acting together give an avidity that can be orders of magnitude stronger than any one of them, and that is how every system in this course works, from selectin rolling to the galectin lattice to IgM (Essentials of Glycobiology chapter 29)."],
    source: "Sources: Essentials of Glycobiology, 4th edition, chapters 29 (Principles of Glycan Recognition) and 30 (Structural Biology of Glycan Recognition). Full citations under the page.",
    sections: [
      { h: "What holds a sugar in a binding site",
        p: ["A sugar is a ring covered in hydroxyls, so the obvious interaction is hydrogen bonding, and binding sites are indeed full of hydrogen bonds to those hydroxyls.",
          "The less obvious one is stacking: each sugar ring has a face where several C-H bonds point the same way, and that face packs against an aromatic side chain in a CH-π interaction, which is why tryptophan, tyrosine and phenylalanine are so common in these sites.",
          "A third mechanism is a metal ion: more than 40 of the 350 crystallised lectin families hold a calcium ion in the site, and the C-type lectins including the selectins are the main group — the fucose and galactose hydroxyls of sialyl Lewis x complete the coordination sphere of that calcium (module G8)."],
        fig: { h: 270, cap: "The three ways a protein holds a sugar: hydrogen bonds to the hydroxyls, a CH-π stack between the sugar's apolar face and an aromatic side chain, and, in C-type lectins, direct coordination of a calcium ion by two sugar hydroxyls.",
          draw: (c, W, H) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const F = CD.frame(c, 0, 0, 20);
            const pocket = (cx, title, note, col) => {
              c.fillStyle = "#eef2ff"; c.strokeStyle = "#c7d2fe"; c.lineWidth = 2;
              c.beginPath(); c.moveTo(cx - 110, 200); c.quadraticCurveTo(cx - 110, 90, cx, 90); c.quadraticCurveTo(cx + 110, 90, cx + 110, 200); c.lineTo(cx + 110, 214); c.lineTo(cx - 110, 214); c.closePath(); c.fill(); c.stroke();
              c.fillStyle = col; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(title, cx, 238);
              c.fillStyle = "#475569"; c.font = "11px -apple-system, sans-serif"; c.fillText(note, cx, 256);
            };
            pocket(160, "hydrogen bonds", "to the ring hydroxyls", "#1d4ed8");
            CD.pyranose(F, 160, 150, { c1: "OH", c3: "OH", c4: "HO" }, { col: "#0f172a" });
            for (const [x, y] of [[120, 132], [200, 132], [160, 180]]) { c.strokeStyle = "#1d4ed8"; c.setLineDash([3, 3]); c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (x < 160 ? -24 : x > 160 ? 24 : 0), y + (x === 160 ? 26 : 10)); c.stroke(); c.setLineDash([]); }
            c.fillStyle = "#1d4ed8"; c.font = "10px -apple-system, sans-serif"; c.textAlign = "right"; c.fillText("Asn", 92, 146); c.textAlign = "left"; c.fillText("Asp", 228, 146);
            pocket(490, "CH-π stacking", "the sugar's apolar face on Trp", "#15803d");
            CD.pyranose(F, 490, 142, { c3: "OH" }, { col: "#0f172a" });
            const ar = F.hex(490, 196, 1.0, 0.1); F.aryl(ar, { col: "#15803d" });
            c.fillStyle = "#15803d"; c.font = "10px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("Trp", 490, 222);
            for (const dx of [-22, 0, 22]) { c.strokeStyle = "#15803d"; c.setLineDash([2, 3]); c.beginPath(); c.moveTo(490 + dx, 158); c.lineTo(490 + dx, 176); c.stroke(); c.setLineDash([]); }
            pocket(820, "calcium coordination", "C-type lectins, including selectins", "#b45309");
            CD.pyranose(F, 820, 140, { c3: "OH", c4: "HO" }, { col: "#0f172a" });
            c.fillStyle = "#facc15"; c.strokeStyle = "#a16207"; c.lineWidth = 2; c.beginPath(); c.arc(820, 190, 13, 0, 2 * Math.PI); c.fill(); c.stroke();
            c.fillStyle = "#713f12"; c.font = "bold 10px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("Ca²⁺", 820, 194);
            for (const dx of [-30, 30]) { c.strokeStyle = "#a16207"; c.setLineDash([3, 3]); c.lineWidth = 1.8; c.beginPath(); c.moveTo(820 + dx, 158); c.lineTo(820, 180); c.stroke(); c.setLineDash([]); }
          } },
        quotes: [{ src: "essentials4/ch30.txt", text: "Interactions in Carbohydrate-Binding Sites The interactions between carbohydrates and amino acids include hydrogen bonds, van der Waals contacts, ionic bonds, and a number of more specialized interactions.", cite: "Essentials ch. 30" },
          { src: "essentials4/ch30.txt", text: "CH-π interactions, for example, are associated with the frequent occurrence of aromatic amino acids in carbohydrate-binding sites.", cite: "Essentials ch. 30" },
          { src: "essentials4/ch30.txt", text: "Among the 350 different lectin families crystallized to date, more than 40 involve calcium ions in their binding sites.", cite: "Essentials ch. 30" }] },
      { h: "Affinity against avidity: the words matter",
        p: ["These two words are used loosely in conversation and strictly in an exam, so fix them now.",
          "Affinity is the dissociation constant of one binding site with one monovalent ligand; avidity is the overall strength when several sites engage several ligands at once.",
          "Most glycan-binding proteins are oligomeric with one site per subunit, so avidity is what they actually use: galectins dimerise or oligomerise, collectins are oligomeric, and the mannose receptor carries several binding domains on one chain."],
        quotes: [{ src: "essentials4/ch29.txt", text: "Because many GBPs are oligomeric, with each subunit typically having a single carbohydrate-binding domain (carbohydrate-recognition domain [CRD]), many GBPs exhibit multivalent interactions with glycan ligands.", cite: "Essentials ch. 29" },
          { src: "essentials4/ch29.txt", text: "Thus, although the CRD within a GBP may have a particular affinity for a ligand, the multivalent feature enhances binding through increased avidity and allows ligand cross-linking.", cite: "Essentials ch. 29" },
          { src: "essentials4/ch29.txt", text: "In such cases, the single protein–glycan interaction may be weak (mm–μm Kd), as for the mannose receptor, which binds α-linked mannose with affinity in the low millimolar range, but which can bind with high avidity to the surface of fungi or microbes that may be rich in mannose-containing ligands.", cite: "Essentials ch. 29" }] },
      { h: "Why many weak bonds beat one strong bond",

        demo: { title: "Watch valency at work", lead: "Each line is one binding site, flickering on and off at the same rate. The particle is held whenever at least one is on, and it escapes only when every site happens to be off at the same moment.",
          h: 300, state: { n: 1, p: 0.3, t: 0, bonds: [false], held: 0, escapes: 0, total: 0, running: true },
          controls: (S, redraw) => [
            OL.slider("binding sites", 1, 6, 1, S.n, v => { S.n = v; S.bonds = new Array(v).fill(false); S.held = 0; S.escapes = 0; S.total = 0; redraw(); }),
            OL.slider("chance one site is open", 0.05, 0.9, 0.05, S.p, v => { S.p = v; S.held = 0; S.escapes = 0; S.total = 0; redraw(); }, { fmt: v => (100 * v).toFixed(0) + " %" }),
            OL.h("button", { class: "btn", onclick: () => { S.running = !S.running; } }, "\u23f8 pause / \u25b6 run")],
          tick: (S, dt) => {
            if (!S.running) return;
            S.t += dt;
            if (S.t > 0.25) { S.t = 0; S.total++;
              for (let i = 0; i < S.n; i++) S.bonds[i] = Math.random() > S.p;
              const anyOn = S.bonds.slice(0, S.n).some(Boolean);
              if (anyOn) S.held++; else S.escapes++; }
          },
          draw: (c, W, H, S) => {
            const surf = 236;
            c.fillStyle = "#fef3c7"; c.fillRect(40, surf, 380, 16); c.strokeStyle = "#a16207"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(40, surf); c.lineTo(420, surf); c.stroke();
            const anyOn = S.bonds.slice(0, S.n).some(Boolean);
            c.fillStyle = anyOn ? "#bbf7d0" : "#fecaca"; c.strokeStyle = anyOn ? "#15803d" : "#b91c1c"; c.lineWidth = 2.5;
            const cy = anyOn ? 120 : 96;
            c.beginPath(); if (c.roundRect) c.roundRect(150, cy, 160, 46, 14); else c.rect(150, cy, 160, 46); c.fill(); c.stroke();
            c.fillStyle = anyOn ? "#14532d" : "#7f1d1d"; c.font = "bold 13px -apple-system, sans-serif"; c.textAlign = "center";
            c.fillText(anyOn ? "held" : "escaped", 230, cy + 28);
            for (let i = 0; i < S.n; i++) { const x = 170 + i * (120 / Math.max(1, S.n)) + (6 - S.n) * 8, on = S.bonds[i];
              c.strokeStyle = on ? "#15803d" : "#e2e8f0"; c.lineWidth = on ? 4 : 2; c.setLineDash(on ? [] : [3, 4]);
              c.beginPath(); c.moveTo(x, cy + 46); c.lineTo(x, surf); c.stroke(); c.setLineDash([]);
              c.fillStyle = on ? "#15803d" : "#cbd5e1"; c.beginPath(); c.arc(x, surf - 4, 5, 0, 2 * Math.PI); c.fill(); }
            const pAll = Math.pow(S.p, S.n), measured = S.total ? S.escapes / S.total : 0;
            c.textAlign = "left"; c.fillStyle = "#0f172a"; c.font = "bold 14px -apple-system, sans-serif";
            c.fillText("all " + S.n + " site" + (S.n > 1 ? "s" : "") + " open at once", 470, 90);
            c.font = "13px -apple-system, sans-serif"; c.fillStyle = "#475569";
            c.fillText("theory:  p\u207f = " + (100 * S.p).toFixed(0) + " %" + (S.n > 1 ? " to the power " + S.n : "") + " = " + (100 * pAll).toFixed(pAll < 0.01 ? 3 : 1) + " %", 470, 116);
            c.fillText("measured here: " + (100 * measured).toFixed(pAll < 0.01 ? 3 : 1) + " % of " + S.total + " moments", 470, 140);
            c.fillStyle = "#0f766e"; c.font = "bold 13px -apple-system, sans-serif";
            c.fillText("so the particle stays on about " + (pAll > 0 ? Math.round(1 / pAll) : 0) + "\u00d7 longer than one bond would", 470, 176);
            c.fillStyle = "#475569"; c.font = "12px -apple-system, sans-serif";
            c.fillText("...while every single bond keeps letting go just as fast.", 470, 198);
            c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(445, 50); c.lineTo(445, 260); c.stroke();
          },
          note: "Push the sites up to 4 or 5 and watch the red state almost disappear \u2014 that is avidity, and it is how a galectin, a selectin cluster and an IgM molecule all work." },
        p: ["The arithmetic is simple and worth being able to produce on a whiteboard.",
          "For a cell to come off, every bond holding it must be open at the same moment; if one bond is open a fraction p of the time, then n independent bonds are all open only p to the power n of the time.",
          "With a single bond open 10 % of the time, five such bonds are all open 1 in 100 000 moments, so the residence time grows enormously while every individual bond stays fast and reversible — which is exactly what a rolling leukocyte needs (module G8) and what IgM's ten arms exploit (module I4)."],
        fig: { h: 250, cap: "Valency, drawn. One site binds weakly and lets go often; several sites on the same particle rarely let go all at once, so the particle stays bound while each individual bond keeps exchanging. The protein can also bridge two surfaces, which is what builds a galectin lattice.",
          draw: (c, W, H) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const surface = (x0, y) => { c.fillStyle = "#fef3c7"; c.fillRect(x0, y, 280, 14); c.strokeStyle = "#a16207"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + 280, y); c.stroke(); };
            const glyc = (x, y) => { c.strokeStyle = "#64748b"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 16); c.stroke(); SNFG.symbol(c, x, y - 24, "Gal", 12, { lw: 0.8 }); };
            surface(40, 190); for (let i = 0; i < 6; i++) glyc(60 + i * 46, 190);
            c.fillStyle = "#1d4ed8"; c.beginPath(); c.arc(106, 130, 17, 0, 2 * Math.PI); c.fill();
            c.strokeStyle = "#1d4ed8"; c.setLineDash([3, 3]); c.lineWidth = 2; c.beginPath(); c.moveTo(106, 147); c.lineTo(106, 166); c.stroke(); c.setLineDash([]);
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("one site: weak, lets go often", 180, 100);
            c.fillStyle = "#475569"; c.font = "11px -apple-system, sans-serif"; c.fillText("Kd in the millimolar to micromolar range", 180, 222);
            surface(360, 190); for (let i = 0; i < 6; i++) glyc(380 + i * 46, 190);
            c.fillStyle = "#15803d"; c.beginPath(); if (c.roundRect) c.roundRect(400, 112, 160, 34, 16); else c.rect(400, 112, 160, 34); c.fill();
            for (const dx of [20, 60, 100, 140]) { c.strokeStyle = "#15803d"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(400 + dx, 146); c.lineTo(380 + dx, 166); c.stroke(); }
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText("four sites: rarely all open at once", 480, 100);
            c.fillStyle = "#475569"; c.font = "11px -apple-system, sans-serif"; c.fillText("avidity: the particle stays bound, bonds still exchange", 480, 222);
            surface(680, 190); for (let i = 0; i < 5; i++) glyc(700 + i * 46, 190);
            surface(680, 60); c.save(); c.translate(0, 0); for (let i = 0; i < 5; i++) { const x = 700 + i * 46; c.strokeStyle = "#64748b"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 74); c.lineTo(x, 90); c.stroke(); SNFG.symbol(c, x, 98, "Gal", 12, { lw: 0.8 }); } c.restore();
            for (const i of [1, 3]) { const x = 700 + i * 46; c.fillStyle = "#7c3aed"; c.beginPath(); if (c.roundRect) c.roundRect(x - 12, 126, 24, 20, 8); else c.rect(x - 12, 126, 24, 20); c.fill();
              c.strokeStyle = "#7c3aed"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, 126); c.lineTo(x, 106); c.moveTo(x, 146); c.lineTo(x, 166); c.stroke(); }
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText("cross-linking two surfaces", 795, 42);
            c.fillStyle = "#475569"; c.font = "11px -apple-system, sans-serif"; c.fillText("the galectin lattice (G5)", 795, 222);
          } } },
    ],
    numbers: [{ q: "A single bond is unbound 20 % of the time. For 4 independent bonds, what fraction of the time are all four unbound at once? (give it as a percentage)", answer: 0.16, unit: "%", tol: 0.03, how: "0.2⁴ = 0.0016 = 0.16 %. The particle is held about 600 times more persistently than any one bond would suggest, while each bond keeps exchanging quickly." },
      { q: "A lectin site has Kd = 1 mM for a single sugar. A surface presents the sugar at an effective local concentration of 10 mM to a second site of the same protein. What fraction of that second site is occupied at equilibrium? (as a %)", answer: 100 * 10 / 11, unit: "%", tol: 0.02, how: "θ = c/(c + Kd) = 10/(10+1) = 91 %. Once the first site has bound, the second sees a huge local concentration — this is the whole mechanism of avidity (module I4 does the same calculation for IgM)." }],
    cases: [{ title: "a lectin that looks too weak to work", story: "A referee objects that your lectin binds its sugar with a Kd of 0.5 mM, which they say is too weak to be meaningful in a cell.", q: "How do you answer, and what measurement would you offer?",
      a: "Single-site affinity is the wrong number for a multivalent system: the lectin is oligomeric and the cell surface presents many copies of the epitope, so what matters is avidity. Offer a measurement on a surface rather than in solution — binding to cells or to a glycan array at known density — and show that it shifts by orders of magnitude relative to the monovalent Kd; the mannose receptor is the standard precedent, binding mannose in the low millimolar range yet holding firmly to a mannose-rich microbial surface.", cite: "Essentials ch. 29." }],
    words: [["Define affinity and avidity, and say which one a lectin uses on a cell surface.", "Affinity is the dissociation constant of a single binding site with a monovalent ligand; avidity is the overall strength of several sites engaging several ligands at once. On a cell surface a lectin uses avidity, because most glycan-binding proteins are oligomeric and the surface presents many copies of the epitope."],
      ["Name the three kinds of interaction that hold a sugar in a binding site.", "Hydrogen bonds to the hydroxyls; CH-π stacking of the sugar's apolar face against an aromatic side chain (which is why Trp, Tyr and Phe are common in these sites); and in C-type lectins, direct coordination of a calcium ion by sugar hydroxyls."],
      ["Why is it useful that single glycan-protein bonds are weak?", "Because the interactions have to be reversible: a rolling leukocyte must form and break bonds continuously to move along a vessel wall, and a lattice must be able to rearrange. Strength comes from valency instead, which can be tuned by how many sites are presented."]],
    next: "C1 is the frame for every recognition module: <b>C2/G8</b> selectins, <b>C3/G6</b> Siglecs, <b>C4/G5</b> galectins, and <b>I4</b> antibodies, which solve the same valency problem with ten arms."
  });
})();
