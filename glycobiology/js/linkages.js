// Glycobiology Lab, module G2: linking sugars - the glycosidic bond, four disaccharides, reducing ends, the eight sugars of
// glycans, and how fast the number of possible glycans grows. Source: OpenStax Organic Chemistry 25.6-25.8.
// The count of linear chains: n residues chosen from k sugars, each of the n − 1 bonds α or β to one of 4 hydroxyls
// (C2, C3, C4, C6 of a hexopyranose) gives k^n · 8^(n−1) (branches, ring sizes and modifications not counted).
const LK = (() => {
  const KNOWN = { "Glc|a|4|Glc": "maltose", "Glc|b|4|Glc": "cellobiose", "Gal|b|4|Glc": "lactose", "Glc|-|1-2|Fru": "sucrose" };
  function describe(d) {     // d: { donor, anomer, pos, acceptor }  pos: 2|3|4|6 or "1-2" (anomeric to anomeric, glucose–fructose)
    const both = d.pos === "1-2", key = `${d.donor}|${both ? "-" : d.anomer}|${d.pos}|${d.acceptor}`;
    const name = KNOWN[key] || null, reducing = !both;
    const code = both ? `${d.donor}(1↔2)${d.acceptor}` : `${d.donor}(${d.anomer === "a" ? "α" : "β"}1-${d.pos})${d.acceptor}`;
    return { name, reducing, code, both };
  }
  const count = (k, n) => k ** n * 8 ** (n - 1);
  return { KNOWN, describe, count };
})();
if (typeof module !== "undefined") module.exports = LK;

if (typeof OL !== "undefined") (() => {
  const h = OL.h, { sel, fmt } = OL.ui, K = OL.tablekit, CH = "OpenStax Organic Chemistry, 25";
  const SUGAR = { Glc: "D-glucose", Gal: "D-galactose", Man: "D-mannose", Fru: "D-fructose" };
  const FAM = [
    { k: "Glc", name: "D-glucose", rel: "the starting point", x: 280, y: 150 },
    { k: "Man", name: "D-mannose", rel: "glucose with the C2 –OH on the other side (C2 epimer)", x: 110, y: 60 },
    { k: "Gal", name: "D-galactose", rel: "glucose with the C4 –OH on the other side (C4 epimer)", x: 450, y: 60 },
    { k: "Fuc", name: "L-fucose", rel: "6-deoxy-L-galactose: the C6 –OH replaced by –H", x: 560, y: 150 },
    { k: "GlcNAc", name: "N-acetyl-D-glucosamine", rel: "glucose with the C2 –OH replaced by –NH₂, then acetylated", x: 140, y: 240 },
    { k: "GalNAc", name: "N-acetyl-D-galactosamine", rel: "galactose with the C2 –OH replaced by –NH₂, then acetylated", x: 450, y: 240 },
    { k: "Xyl", name: "D-xylose", rel: "an aldopentose: five carbons", x: 280, y: 290 },
    { k: "Neu5Ac", name: "N-acetyl-D-neuraminic acid", rel: "nine carbons: N-acetylmannosamine joined to pyruvate (aldol reaction)", x: 70, y: 150 }];
  OL.page({ id: "g2", refs: ["openstax_organic_chemistry.txt"], title: "G2 · Linking sugars", sub: "the glycosidic bond, four disaccharides, the eight sugars of glycans",
    blurb: "Join two sugars yourself: choose α or β and the hydroxyl, build maltose, cellobiose, lactose and sucrose, find the reducing end, meet the eight sugars your glycans are made of, and count how fast the possible glycans multiply.",
    build: main => {
      const S = { donor: "Glc", anomer: "b", pos: 4, acceptor: "Glc", n: 3, fam: "Glc", seen: new Set() };
      const st = { step: 0, done: [false, false, false, false, false] };
      const bondCv = h("canvas", { width: "560", height: "330" }), famCv = h("canvas", { width: "640", height: "330" }), cntCv = h("canvas", { width: "520", height: "300" });
      const stepBox = h("div", { class: "card-step" }), famNote = h("div", { class: "note", style: "max-width:620px" });
      let o = null;
      function physics() { if (S.pos === "1-2") { S.donor = "Glc"; S.acceptor = "Fru"; } else if (S.acceptor === "Fru") S.acceptor = "Glc"; const d = LK.describe(S); if (d.name) S.seen.add(d.name); return d; }
      // ------------------------------------------------ picture 1: two rings and the bond
      const RING = [[60, -30], [30, 15], [-30, 15], [-60, -30], [-30, -60], [30, -60]];   // C1, C2, C3, C4, C5, O (relative, Haworth)
      function drawBond() {
        const c = bondCv.getContext("2d"), W = 560, H = 330; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        const ring = (cx, cy, label, col, fru) => { c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); const pts = fru ? [[50, -20], [25, 20], [-25, 20], [-50, -20], [0, -50]] : RING; pts.forEach(([x, y], i) => i ? c.lineTo(cx + x, cy + y) : c.moveTo(cx + x, cy + y)); c.closePath(); c.stroke();
          const oi = fru ? 4 : 5; c.fillStyle = "#dc2626"; c.font = "bold 13px Georgia, serif"; c.textAlign = "center"; c.fillText("O", cx + pts[oi][0], cy + pts[oi][1] + 4);
          c.fillStyle = col; c.font = "bold 13px -apple-system, sans-serif"; c.fillText(label, cx, cy + 50); return pts; };
        const dx = 150, ax = 400, cy = 160;
        const dp = ring(dx, cy, SUGAR[S.donor] + " (donor)", "#2563eb", false), ap = ring(ax, cy, SUGAR[S.acceptor] + " (acceptor)", "#16a34a", S.acceptor === "Fru");
        const lab = (cx, pts, k, t) => { c.fillStyle = "#9ca3af"; c.font = "10px -apple-system, sans-serif"; c.fillText(t, cx + pts[k][0] + (pts[k][0] > 0 ? 10 : -10), cy + pts[k][1] + 12); };
        ["C1", "C2", "C3", "C4", "C5"].forEach((t, k) => lab(dx, dp, k, t));
        if (S.acceptor === "Fru") ["C2", "C3", "C4", "C5"].forEach((t, k) => lab(ax, ap, k, t)); else ["C1", "C2", "C3", "C4", "C5"].forEach((t, k) => lab(ax, ap, k, t));
        // the donor's anomeric C1 and the bond: β up (top face), α down
        const d1 = [dx + dp[0][0], cy + dp[0][1]], up = S.anomer === "b" && !o.both, oy = o.both ? cy - 30 : up ? cy - 80 : cy + 40;
        let tgt; if (o.both) tgt = [ax + ap[0][0], cy + ap[0][1]]; else if (S.pos === 6) tgt = [ax + ap[4][0] - 10, cy + ap[4][1] - 40]; else tgt = [ax + ap[[0, 0, 1, 2, 3][S.pos]][0], cy + ap[[0, 0, 1, 2, 3][S.pos]][1]];
        if (S.pos === 6 && !o.both) { c.strokeStyle = "#16a34a"; c.lineWidth = 2; c.beginPath(); c.moveTo(ax + ap[4][0], cy + ap[4][1]); c.lineTo(tgt[0], tgt[1]); c.stroke(); c.fillStyle = "#16a34a"; c.font = "11px Georgia, serif"; c.fillText("C6", tgt[0] - 14, tgt[1]); }
        const ox = (d1[0] + tgt[0]) / 2;
        c.strokeStyle = "#7c3aed"; c.lineWidth = 3.5; c.beginPath(); c.moveTo(d1[0], d1[1]); c.lineTo(d1[0] + 20, oy); c.lineTo(ox, oy); c.lineTo(tgt[0], oy); c.lineTo(tgt[0], tgt[1]); c.stroke();
        c.fillStyle = "#fff"; c.beginPath(); c.arc(ox, oy, 11, 0, 2 * Math.PI); c.fill(); c.fillStyle = "#7c3aed"; c.font = "bold 14px Georgia, serif"; c.fillText("O", ox, oy + 5);
        // the reducing end
        if (o.reducing) { const r1 = [ax + ap[0][0], cy + ap[0][1]]; c.strokeStyle = "#f59e0b"; c.lineWidth = 3; c.beginPath(); c.arc(r1[0], r1[1], 12, 0, 2 * Math.PI); c.stroke(); c.fillStyle = "#b45309"; c.font = "11px -apple-system, sans-serif"; c.fillText("free C1–OH: reducing end", r1[0] + 30, r1[1] + 40); }
        c.fillStyle = "#111827"; c.font = "bold 14px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText((o.name ? o.name + ": " : "") + o.code, 10, 20);
        OL.ov.draw(c, 6, H - 6, [{ tpl: "{gb}: donor C1 ({an}) → acceptor {p}", syms: { gb: { t: "glycosidic bond", c: "#7c3aed", to: [ox, oy] }, an: { t: o.both ? "anomeric" : S.anomer === "a" ? "α" : "β", c: "#2563eb", to: d1 }, p: { t: o.both ? "C2 (anomeric)" : "C" + S.pos, c: "#16a34a", to: tgt } } }, { tpl: o.reducing ? "one anomeric C1 stays free → reducing, mutarotates" : "both anomeric carbons are used → not reducing", syms: {} }], { anchor: "bl", size: 12, dark: false });
      }
      // ------------------------------------------------ picture 2: the eight sugars as a family around glucose
      function drawFam() {
        const c = famCv.getContext("2d"), W = 640, H = 330; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        const g = FAM[0];
        for (const f of FAM.slice(1)) { const from = f.k === "GalNAc" || f.k === "Fuc" ? FAM.find(x => x.k === "Gal") : f.k === "Neu5Ac" ? FAM.find(x => x.k === "Man") : g; c.strokeStyle = "#cbd5e1"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(from.x, from.y); c.lineTo(f.x, f.y); c.stroke(); }
        for (const f of FAM) { const on = f.k === S.fam; c.fillStyle = on ? "#7c3aed" : "#ede9fe"; c.strokeStyle = "#7c3aed"; c.lineWidth = 1.5; c.beginPath(); c.roundRect(f.x - 52, f.y - 15, 104, 30, 8); c.fill(); c.stroke(); c.fillStyle = on ? "#fff" : "#4c1d95"; c.font = "bold 13px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(f.k, f.x, f.y + 5); }
        c.fillStyle = "#6b7280"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("click a sugar: lines show which one it is made from", 8, H - 8);
        const f = FAM.find(x => x.k === S.fam);
        OL.ov.draw(c, W - 6, 6, [{ tpl: "{s} = " + f.rel, syms: { s: { t: f.k, c: "#7c3aed", to: [f.x, f.y - 15] } } }], { anchor: "tr", size: 12, dark: false });
      }
      famCv.addEventListener("mousedown", e => { const r = famCv.getBoundingClientRect(), x = (e.clientX - r.left) * 640 / r.width, y = (e.clientY - r.top) * 330 / r.height; const f = FAM.find(f => Math.abs(x - f.x) < 52 && Math.abs(y - f.y) < 16); if (f) { S.fam = f.k; S.seen.add("fam:" + f.k); update(); } });
      // ------------------------------------------------ picture 3: how many possible chains
      function drawCount() {
        const c = cntCv.getContext("2d"), W = 520, H = 300, l = 54, r = W - 12, t = 74, bb = H - 34; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, bb, t, r, "chain length n (residues)", "possible chains (log scale)");
        const X = n => l + (r - l) * (n - 1) / 5, Y = v => bb - (bb - t) * Math.log10(v) / 16;
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (let n = 1; n <= 6; n++) c.fillText(String(n), X(n), bb + 12); c.textAlign = "right"; for (const e of [0, 4, 8, 12, 16]) c.fillText("10" + String(e).replace(/\d/g, d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]), l - 4, Y(10 ** e) + 4);
        const series = [["glycans: 8ⁿ · 8ⁿ⁻¹", n => LK.count(8, n), "#7c3aed"], ["peptides: 20ⁿ", n => 20 ** n, "#2563eb"], ["DNA: 4ⁿ", n => 4 ** n, "#16a34a"]];
        for (const [lab, f, col] of series) { c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); for (let n = 1; n <= 6; n++) n === 1 ? c.moveTo(X(n), Y(f(n))) : c.lineTo(X(n), Y(f(n))); c.stroke(); c.fillStyle = col; c.textAlign = "left"; c.fillText(lab, X(6) - 110, Y(f(6)) + (col === "#16a34a" ? -6 : 14)); }
        c.fillStyle = "#e11d48"; c.beginPath(); c.arc(X(S.n), Y(LK.count(8, S.n)), 6, 0, 2 * Math.PI); c.fill();
        const shown = fb.list.cnt && fb.list.cnt.asked.count && fb.list.cnt.asked.count.shown, val = S.n === 3 && !shown ? "? (work it out in the card first)" : LK.count(8, S.n).toLocaleString("en");
        OL.ov.draw(c, 6, 4, [{ tpl: "{N} = kⁿ · 8ⁿ⁻¹ = 8^" + S.n + " · 8^" + (S.n - 1) + " = " + val, syms: { N: { t: "N", c: "#e11d48", to: [X(S.n), Y(LK.count(8, S.n))] } } }, { tpl: "each bond: α or β to C2, C3, C4 or C6 → 8 choices", syms: {} }], { title: "linear chains from the eight sugars (no branches counted)", size: 12, dark: false });
      }
      const drawAll = () => { drawBond(); drawFam(); drawCount(); };
      // ------------------------------------------------ steps and cards
      const steps = [
        { title: "Step 1: build maltose", guide: { what: "A glycosidic bond joins the anomeric carbon (C1) of one sugar to an –OH of another, through an oxygen.", why: "The bond keeps the α or β form the C1 had (it no longer mutarotates) and can go to any –OH; 1→4 is the most common. Maltose, from starch, is two α-glucoses joined 1→4.", doit: "Set donor glucose, <b>α</b>, to <b>C4</b> of acceptor glucose.", see: "The name reads maltose: Glc(α1-4)Glc; the bond leaves C1 downwards (α)." }, ok: () => S.seen.has("maltose") },
        { title: "Step 2: the same atoms, a different sugar: cellobiose", guide: { what: "Change only α to β.", why: "Cellobiose (from cellulose) differs from maltose only in the bond's direction, yet humans cannot digest it; enzymes recognise the exact shape of the bond.", doit: "Switch the anomer to <b>β</b>, keep 1→4.", see: "The bond now leaves C1 upwards; the name reads cellobiose." }, ok: () => S.seen.has("cellobiose") },
        { title: "Step 3: lactose, the sugar of milk", guide: { what: "Lactose joins two different sugars: galactose and glucose.", why: "The galactose C1 (β) bonds to glucose C4; the glucose C1 stays free, so lactose is a reducing sugar and mutarotates.", doit: "Make <b>galactose</b> the donor, β, to C4 of glucose.", see: "The name reads lactose; the orange ring marks the free C1 of glucose, the reducing end." }, ok: () => S.seen.has("lactose") },
        { title: "Step 4: sucrose has no reducing end", guide: { what: "Sucrose joins glucose and fructose through both of their anomeric carbons.", why: "With both anomeric carbons used, no hemiacetal is left: sucrose is not reducing and does not mutarotate.", doit: "Choose the linkage <b>1↔2 (both anomeric carbons)</b>.", see: "The orange reducing-end ring disappears; the name reads sucrose." }, ok: () => S.seen.has("sucrose") },
        { title: "Step 5: why glycans can carry so much information", guide: { what: "Every new residue can be any of eight sugars, and every bond α or β to one of four hydroxyls.", why: "So the possible chains multiply much faster than peptides or DNA of the same length, even before branches are counted.", doit: "Answer the card “How many possible chains”, then click through the eight sugars in picture 2.", see: "At n = 3 the glycans already beat the peptides; the gap grows with every residue." }, ok: () => fb.list.cnt.asked.count && fb.list.cnt.asked.count.shown },
      ];
      const g = OL.formulas.chips(steps, st, k => { st.step = k; update(); });
      const fb = OL.formulas.boards({ colors: {}, onLight: () => {}, onPick: () => {}, onChange: () => update() }, { bond: ["gly", "red"], cnt: ["count", "eight"] });
      function cards() {
        return [
          { id: "gly", steps: [0, 1, 2], title: "The glycosidic bond", lhs: "b", rhs: "donor C1 ({an}) – O – {p}", terms: { b: { sym: "bond" }, an: { sym: "anomer", val: o.both ? "anomeric–anomeric" : S.anomer === "a" ? "α" : "β", how: "the donor's C1 form, fixed by the bond" }, p: { sym: "acceptor –OH", val: o.both ? "C2 of fructose" : "C" + S.pos, how: "the acceptor's hydroxyl" } }, result: (o.name ? o.name + ": " : "") + o.code,
            quotes: [{ src: "openstax_organic_chemistry.txt", text: "Disaccharides contain a glycosidic acetal bond between the anomeric carbon of one sugar and an –OH group at any position on the other sugar.", cite: CH + ".8" }, { src: "openstax_organic_chemistry.txt", text: "Maltose, the disaccharide obtained by enzymecatalyzed hydrolysis of starch, consists of two α-D-glucopyranose units joined by a 1→4-α-glycoside bond.", cite: CH + ".8" }, { src: "openstax_organic_chemistry.txt", text: "Cellobiose, the disaccharide obtained by partial hydrolysis of cellulose, consists of two β-D-glucopyranose units joined by a 1→4-β-glycoside bond.", cite: CH + ".8" }, { src: "openstax_organic_chemistry.txt", text: "Cellobiose can’t be digested by humans and can’t be fermented by yeast.", cite: CH + ".8" }] },
          { id: "red", steps: [2, 3], title: "Reducing or not", lhs: "r", rhs: "a free anomeric C1–OH (hemiacetal) is left?", terms: { r: { sym: "reducing" } }, result: o.reducing ? "yes: it opens to the aldehyde and mutarotates" : "no: both anomeric carbons are in the bond",
            quotes: [{ src: "openstax_organic_chemistry.txt", text: "Unlike maltose and cellobiose, however, lactose contains two different monosaccharides—D-glucose and D-galactose—joined by a β-glycosidic bond between C1 of galactose and C4 of glucose.", cite: CH + ".8" }, { src: "openstax_organic_chemistry.txt", text: "Unlike most other disaccharides, sucrose is not a reducing sugar and does not undergo mutarotation.", cite: CH + ".8" }] },
          { id: "count", steps: [4], title: "How many possible chains", lhs: "N", rhs: "{k}<sup>n</sup> · 8<sup>n−1</sup>", terms: { N: { sym: "N" }, k: { sym: "k", val: "8", how: "the eight sugars of human glycans" } }, result: LK.count(8, S.n).toLocaleString("en") + " for n = " + S.n + " (picture 3)", ask: { label: "how many linear trisaccharides (n = 3) can the eight sugars make with this rule?", answer: LK.count(8, 3), unit: "", tol: 0.001 } },
          { id: "eight", steps: [4], title: "The eight sugars of human glycans", lhs: "s", rhs: "{f}", terms: { s: { sym: S.fam }, f: { sym: FAM.find(x => x.k === S.fam).name } }, result: FAM.find(x => x.k === S.fam).rel,
            quotes: [{ src: "openstax_organic_chemistry.txt", text: "The eight are L-fucose (6-deoxy-L-galactose), D-galactose, D-glucose, D-mannose, N-acetyl-D-glucosamine, N-acetyl-D-galactosamine, D-xylose, and N-acetyl-D-neuraminic acid (FIGURE 25.10).", cite: CH + ".7" }, { src: "openstax_organic_chemistry.txt", text: "N-Acetylglucosamine and N-acetylgalactosamine are amide derivatives of amino sugars in which an –OH (the one at C2) is replaced by an –NH2 group.", cite: CH + ".7" }, { src: "openstax_organic_chemistry.txt", text: "N-Acetylneuraminic acid is the parent compound of the sialic acids, a group of more than 30 compounds with different modifications, including various oxidations, acetylations, sulfations, and methylations.", cite: CH + ".7" }] },
        ];
      }
      // ------------------------------------------------ page
      const ctl = (label, opts, v, f) => h("label", {}, label, sel(opts, v, x => { f(x); update(); }));
      const PN = OL.formulas.panel;
      main.append(h("h1", {}, "G2 · Linking sugars: the glycosidic bond"),
        h("p", {}, "A glycan is sugars joined by glycosidic bonds, and every bond has two choices that a peptide bond does not have: α or β, and which hydroxyl."),
        h("p", {}, "This module follows OpenStax Organic Chemistry 25.7 and 25.8, and Essentials of Glycobiology chapter 2 (“Glycosidic linkages”) and chapter 3."),
        h("div", { class: "tblbar" }, g), stepBox,
        h("div", { class: "card" }, h("div", { class: "partsgrid" },
          ctl("donor (gives its C1)", [["Glc", "glucose"], ["Gal", "galactose"], ["Man", "mannose"]], S.donor, v => { S.donor = v; }),
          ctl("anomer of the bond", [["a", "α"], ["b", "β"]], S.anomer, v => { S.anomer = v; }),
          ctl("to the acceptor's", [[2, "C2 –OH"], [3, "C3 –OH"], [4, "C4 –OH"], [6, "C6 –OH"], ["1-2", "1↔2: both anomeric carbons (glucose–fructose)"]], S.pos, v => { S.pos = v === "1-2" ? v : +v; }),
          ctl("acceptor", [["Glc", "glucose"], ["Gal", "galactose"], ["Man", "mannose"]], S.acceptor, v => { S.acceptor = v; }),
          ctl("chain length n (picture 3)", [1, 2, 3, 4, 5, 6].map(v => [v, String(v)]), S.n, v => { S.n = +v; }))),
        PN("1 · Join two sugars", "The donor's anomeric C1 bonds through an oxygen to a hydroxyl of the acceptor.", [bondCv], fb.el("bond")),
        PN("2 · The eight sugars and the number of glycans", "Top: the eight sugars of human glycans, each linked to the sugar it is made from. Bottom: how many linear chains are possible.", [famCv, cntCv], fb.el("cnt")),
        OL.caseBox("milk and the reducing end", "A lab test for “reducing sugars” turns positive with lactose and maltose but not with sucrose.", "Using picture 1, explain the difference in one sentence each.",
          "Lactose and maltose keep one free anomeric C1 (a hemiacetal) on their glucose, which opens to the aldehyde that the test detects; sucrose joins glucose C1 to fructose C2, both anomeric carbons, so no hemiacetal is left.", "OpenStax Organic Chemistry 25.8 (the quotes in the cards)."),
        OL.yourWords([["Maltose and cellobiose have the same atoms. Why can you digest one and not the other?", "They differ only in the bond: α1-4 in maltose, β1-4 in cellobiose. Digestive enzymes fit the shape of the α bond; the β bond has a different geometry that they do not cut."], ["Why can eight sugars make more different short chains than twenty amino acids?", "Amino acids join in only one way (one peptide bond per pair), but each glycosidic bond has eight choices here (α or β, to four hydroxyls), so the combinations multiply by 8 at every bond on top of the choice of sugar."]]));
      function update() { o = physics(); if (steps[st.step].ok()) st.done[st.step] = true; K.stepCard(stepBox, steps, st, update); g.update(); fb.render(cards()); drawAll(); }
      update();
      OL.test = { S, st, steps, update, get o() { return o; } };
    } });
})();
