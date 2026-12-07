// Glycobiology Lab, module G1: one sugar - Fischer projections, the eight D-aldohexoses, the ring, the chair, mutarotation.
// Everything structural is derived from OpenStax Organic Chemistry, chapter 25:
// - the eight D-aldohexoses in the order allose, altrose, glucose, mannose, gulose, idose, galactose, talose, with the C2 –OH
//   alternating R/L, C3 2R/2L, C4 4R/4L and C5 R in all eight (the legend of their figure 25.4);
// - an –OH on the right in the Fischer projection lies on the bottom face of the pyranose ring, on the left on the top face;
// - in the chair, axial and equatorial alternate around the ring, and β-D-glucopyranose has all substituents equatorial;
//   so on C2 and C4 the bottom face is equatorial, on C1, C3 and C5 the top face is equatorial (4C1 chair of D sugars);
// - mutarotation: α +112.2, β +18.7, equilibrium +52.6, mixture 37 : 63.
const SG = (() => {
  const NAMES = ["allose", "altrose", "glucose", "mannose", "gulose", "idose", "galactose", "talose"];
  // OH sides at C2, C3, C4 of the D-aldohexoses (R/L), from the figure legend's alternation rule
  const D = NAMES.map((n, i) => ({ name: n, c2: i % 2 ? "L" : "R", c3: Math.floor(i / 2) % 2 ? "L" : "R", c4: Math.floor(i / 4) % 2 ? "L" : "R" }));
  const flip = x => x === "R" ? "L" : "R";
  function nameOf(c2, c3, c4, c5) {
    const dser = c5 === "R", k = dser ? [c2, c3, c4] : [flip(c2), flip(c3), flip(c4)];
    const m = D.find(d => d.c2 === k[0] && d.c3 === k[1] && d.c4 === k[2]); return (dser ? "D-" : "L-") + m.name;
  }
  // ring faces and chair positions for a D sugar: right → bottom; equatorial = bottom on C2, C4; top on C1, C3 (and C5)
  function chair(c2, c3, c4, anomer) {
    const face = { 1: anomer === "b" ? "top" : "bottom", 2: c2 === "R" ? "bottom" : "top", 3: c3 === "R" ? "bottom" : "top", 4: c4 === "R" ? "bottom" : "top", 5: "top" };
    const eqFace = { 1: "top", 2: "bottom", 3: "top", 4: "bottom", 5: "top" };
    const pos = {}; for (const k of [1, 2, 3, 4, 5]) pos[k] = face[k] === eqFace[k] ? "equatorial" : "axial";
    return { face, pos, axial: [1, 2, 3, 4, 5].filter(k => pos[k] === "axial").length };
  }
  const ROT = { a: 112.2, b: 18.7, eq: 52.6, xa: 0.37, xb: 0.63 };
  // first-order approach to equilibrium; k grows with acid or base (the rates are assumptions)
  const kOf = pH => 0.25 * (1 + 10 ** (4 - pH) + 10 ** (pH - 10));     // per hour
  function mutarotation(start, pH, hours, n = 200) {
    const k = kOf(pH), x0 = start === "a" ? 1 : 0, out = [];
    for (let i = 0; i <= n; i++) { const t = hours * i / n, xa = ROT.xa + (x0 - ROT.xa) * Math.exp(-k * t); out.push([t, xa, ROT.a * xa + ROT.b * (1 - xa)]); }
    return { k, out, half: Math.LN2 / k };
  }
  return { NAMES, D, nameOf, chair, ROT, kOf, mutarotation, flip };
})();
if (typeof module !== "undefined") module.exports = SG;

if (typeof OL !== "undefined") (() => {
  const h = OL.h, { sel, fmt } = OL.ui, K = OL.tablekit, OC = "openstax_organic_chemistry.txt", CH = "OpenStax Organic Chemistry, 25";
  OL.page({ id: "g1", refs: ["openstax_organic_chemistry.txt"], title: "G1 · One sugar", sub: "Fischer projections, the eight hexoses, the ring, the chair, mutarotation",
    blurb: "Build any aldohexose by flipping its –OH groups, name it, close it into a ring, see which groups sit axial or equatorial on the chair, and watch glucose's two ring forms swap in a polarimeter.",
    build: main => {
      const S = { c2: "L", c3: "R", c4: "L", c5: "R", anomer: "a", start: "a", pH: 7, seen: new Set() };
      const st = { step: 0, done: [false, false, false, false, false] };
      const fisCv = h("canvas", { width: "360", height: "440" }), ringCv = h("canvas", { width: "520", height: "430" }), polCv = h("canvas", { width: "560", height: "300" });
      const stepBox = h("div", { class: "card-step" });
      let o = null;
      function physics() {
        const name = SG.nameOf(S.c2, S.c3, S.c4, S.c5), ch = SG.chair(S.c2, S.c3, S.c4, S.anomer), mr = SG.mutarotation(S.start, S.pH, 12);
        S.seen.add(name); return { name, ch, mr, isD: S.c5 === "R" };
      }
      // ------------------------------------------------ picture 1: the Fischer projection (click an –OH to move it)
      const FY = { 1: 50, 2: 110, 3: 170, 4: 230, 5: 290, 6: 345 }, FX = 170;
      function drawFischer() {
        const c = fisCv.getContext("2d"), W = 360, H = 440; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        c.strokeStyle = "#1f2937"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(FX, FY[1] + 12); c.lineTo(FX, FY[6] - 12); c.stroke();
        c.font = "16px Georgia, serif"; c.textAlign = "center"; c.fillStyle = "#1f2937"; c.fillText("CHO", FX, FY[1] + 5); c.fillText("CH₂OH", FX, FY[6] + 5);
        for (const k of [2, 3, 4, 5]) {
          const side = S["c" + k], y = FY[k];
          c.strokeStyle = "#1f2937"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(FX - 55, y); c.lineTo(FX + 55, y); c.stroke();
          c.fillStyle = k === 5 ? "#b45309" : "#1d4ed8"; c.beginPath(); c.roundRect(side === "R" ? FX + 58 : FX - 102, y - 13, 44, 26, 6); c.fill();
          c.fillStyle = "#fff"; c.font = "bold 15px Georgia, serif"; c.fillText("OH", side === "R" ? FX + 80 : FX - 80, y + 5);
          c.fillStyle = "#6b7280"; c.font = "14px Georgia, serif"; c.fillText("H", side === "R" ? FX - 68 : FX + 68, y + 5);
          c.fillStyle = "#9ca3af"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("C" + k, FX + 6, y - 5); c.textAlign = "center";
        }
        c.fillStyle = "#111827"; c.font = "bold 16px -apple-system, sans-serif"; c.fillText(o.name, W / 2, 22);
        c.fillStyle = "#6b7280"; c.font = "11px -apple-system, sans-serif"; c.fillText("click an OH to move it to the other side", W / 2, H - 8);
        OL.ov.draw(c, 6, H - 22, [{ tpl: "{n} chirality centres → 2⁴ = 16 aldohexoses", syms: { n: { t: "4", c: "#1d4ed8", to: [FX, FY[3]] } } }, { tpl: "{c5}: D (OH right) or L (left)", syms: { c5: { t: "C5", c: "#b45309", to: [S.c5 === "R" ? FX + 80 : FX - 80, FY[5] + 13] } } }], { anchor: "bl", size: 12, dark: false });
      }
      fisCv.addEventListener("mousedown", e => { const r = fisCv.getBoundingClientRect(), y = (e.clientY - r.top) * 440 / r.height; for (const k of [2, 3, 4, 5]) if (Math.abs(y - FY[k]) < 20) { S["c" + k] = SG.flip(S["c" + k]); update(); } });
      // ------------------------------------------------ picture 2: the Haworth ring and the chair
      function drawRing() {
        const c = ringCv.getContext("2d"), W = 520, H = 430; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        if (!o.isD) { c.fillStyle = "#6b7280"; c.font = "13px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("The ring is drawn here for D sugars only: set C5's OH to the right.", W / 2, H / 2); return; }
        const ch = o.ch, lab = { 1: "OH", 2: "OH", 3: "OH", 4: "OH", 5: "CH₂OH" };
        // Haworth (left half): ring atoms
        const hw = { O: [190, 70], 1: [215, 115], 2: [170, 150], 3: [90, 150], 4: [45, 115], 5: [70, 70] };
        c.strokeStyle = "#1f2937"; c.lineWidth = 2.5; c.beginPath(); ["O", 1, 2, 3, 4, 5, "O"].forEach((k, i) => { const [x, y] = hw[k]; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
        c.lineWidth = 6; c.beginPath(); c.moveTo(...hw[2]); c.lineTo(...hw[3]); c.stroke();
        c.fillStyle = "#dc2626"; c.font = "bold 14px Georgia, serif"; c.textAlign = "center"; c.fillText("O", hw.O[0], hw.O[1] + 5);
        for (const k of [1, 2, 3, 4, 5]) { const [x, y] = hw[k], up = ch.face[k] === "top"; c.strokeStyle = "#1f2937"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + (up ? -30 : 30)); c.stroke(); c.fillStyle = k === 1 ? "#7c3aed" : "#1d4ed8"; c.font = "13px Georgia, serif"; c.fillText(lab[k], x, y + (up ? -36 : 46)); c.fillStyle = "#9ca3af"; c.font = "10px -apple-system, sans-serif"; c.fillText("C" + k, x + 12, y + 4); }
        c.fillStyle = "#374151"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("Haworth: top or bottom face", 10, 18);
        // the chair (right half), 4C1: ring atoms and axial/equatorial bonds
        const cx = 260, cy = 250, P = { 4: [cx, cy], 3: [cx + 55, cy + 28], 2: [cx + 130, cy + 10], 1: [cx + 185, cy - 25], O: [cx + 130, cy - 52], 5: [cx + 55, cy - 34] };
        c.strokeStyle = "#1f2937"; c.lineWidth = 2.5; c.beginPath(); [4, 3, 2, 1, "O", 5, 4].forEach((k, i) => { const [x, y] = P[k]; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
        c.fillStyle = "#dc2626"; c.font = "bold 14px Georgia, serif"; c.textAlign = "center"; c.fillText("O", P.O[0], P.O[1] - 6);
        // in a 4C1 chair, the "up" carbons (C1? no: C5 and C2 point up/down alternately); axial bonds are vertical, pointing up on C5, C3, C1-side alternation
        const axUp = { 1: false, 2: true, 3: false, 4: true, 5: false };   // axial direction on each carbon in this drawing (alternating)
        const eqDir = { 1: [0.95, 0.3], 2: [0.6, 0.8], 3: [-0.3, 0.95], 4: [-0.95, -0.3], 5: [-0.6, -0.8] };
        const tip = {};
        for (const k of [1, 2, 3, 4, 5]) {
          const [x, y] = P[k], ax = ch.pos[k] === "axial";
          const d = ax ? [0, axUp[k] ? -1 : 1] : eqDir[k], L = 40, x2 = x + L * d[0], y2 = y + L * d[1];
          c.strokeStyle = ax ? "#dc2626" : "#16a34a"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke();
          c.fillStyle = ax ? "#dc2626" : "#16a34a"; c.font = "13px Georgia, serif"; c.fillText(lab[k], x2 + 14 * d[0], y2 + 14 * d[1] + 4); tip[k] = [x2, y2];
          c.fillStyle = "#9ca3af"; c.font = "10px -apple-system, sans-serif"; c.fillText("C" + k, x - 10 * d[0], y - 10 * d[1] + 12);
        }
        c.fillStyle = "#374151"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(`chair: ${S.anomer === "b" ? "β" : "α"}-${o.name}-pyranose`, cx - 20, 150);
        c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#16a34a"; c.fillText("green = equatorial", cx - 20, 166); c.fillStyle = "#dc2626"; c.fillText("red = axial", cx + 90, 166);
        const axK = [1, 2, 3, 4, 5].find(k => ch.pos[k] === "axial");
        OL.ov.draw(c, 6, H - 6, [{ tpl: "OH right in Fischer → {b} of the ring", syms: { b: { t: "bottom", c: "#1d4ed8", to: [hw[2][0], hw[2][1] + 30] } } }, { tpl: "{ax} = " + ch.axial + " of 5" + (ch.axial === 0 ? ": all equatorial, the most relaxed ring" : ""), syms: { ax: { t: "axial groups", c: "#dc2626", to: axK ? tip[axK] : undefined } } }], { anchor: "bl", size: 12, dark: false });
      }
      // ------------------------------------------------ picture 3: the polarimeter
      function drawPol() {
        const c = polCv.getContext("2d"), W = 560, H = 300, l = 50, r = W - 12, t = 74, bb = H - 34, mr = o.mr; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, bb, t, r, "time after dissolving (hours)", "specific rotation [α]D");
        const X = x => l + (r - l) * x / 12, Y = v => bb - (bb - t) * v / 120;
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (let x = 0; x <= 12; x += 2) c.fillText(String(x), X(x), bb + 12); c.textAlign = "right"; for (const v of [0, 18.7, 52.6, 112.2]) c.fillText(String(v), l - 4, Y(v) + 4);
        for (const [v, col] of [[112.2, "#7c3aed"], [18.7, "#0ea5e9"], [52.6, "#16a34a"]]) { c.strokeStyle = col; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(l, Y(v)); c.lineTo(r, Y(v)); c.stroke(); c.setLineDash([]); }
        c.strokeStyle = "#e11d48"; c.lineWidth = 2.5; c.beginPath(); mr.out.forEach(([tt, , v], i) => i ? c.lineTo(X(tt), Y(v)) : c.moveTo(X(tt), Y(v))); c.stroke();
        c.textAlign = "left"; c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#7c3aed"; c.fillText("pure α: +112.2", r - 110, Y(112.2) - 4); c.fillStyle = "#0ea5e9"; c.fillText("pure β: +18.7", r - 110, Y(18.7) + 13); c.fillStyle = "#16a34a"; c.fillText("measured at equilibrium: +52.6", r - 190, Y(52.6) - 4);
        const last = mr.out[mr.out.length - 1], mid = mr.out[Math.round(mr.out.length * 0.08)];
        OL.ov.draw(c, 6, 4, [{ tpl: "[α] = 112.2 · {xa} + 18.7 · {xb}", syms: { xa: { t: "x", sub: "α", c: "#7c3aed", to: [X(mid[0]), Y(mid[2])] }, xb: { t: "x", sub: "β", c: "#0ea5e9", to: [X(last[0]), Y(last[2])] } } }, { tpl: "now x_α = " + fmt(last[1], 2) + ",  half-time " + fmt(mr.half, 1) + " h at pH " + S.pH, syms: {} }], { title: "a polarimeter reads the mixture of the two anomers", size: 12, dark: false });
      }
      const drawAll = () => { drawFischer(); drawRing(); drawPol(); };
      // ------------------------------------------------ steps and cards
      const steps = [
        { title: "Step 1: build D-glucose", guide: { what: "A Fischer projection lays the carbon chain vertically: C1 (the aldehyde) on top, each –OH to the left or right.", why: "C2 to C5 are chirality centres; which side each –OH sits on decides which sugar it is. The legend of OpenStax figure 25.4 gives the pattern: C2 alternates R/L, C3 2R/2L, C4 4R/4L, in the order allose, altrose, glucose, …", doit: "Click the OH groups until the name says <b>D-glucose</b>: work out its pattern from the rule before you click.", see: "The name above the projection reads D-glucose (C2 right, C3 left, C4 right, C5 right)." }, ok: () => o.name === "D-glucose" },
        { title: "Step 2: one flip, another sugar", guide: { what: "Two sugars that differ at a single chirality centre are called epimers.", why: "Mannose and galactose, both in your glycans, are glucose with one –OH moved: that one difference changes which enzymes and lectins recognise them.", doit: "From D-glucose, flip one OH to get <b>D-mannose</b>; go back and flip another to get <b>D-galactose</b>.", see: "Mannose differs at C2, galactose at C4." }, ok: () => S.seen.has("D-mannose") && S.seen.has("D-galactose") },
        { title: "Step 3: close the ring, sit it in a chair", guide: { what: "In water, the C5 –OH attacks the C1 aldehyde and the chain closes into a six-membered ring (a pyranose); C1 becomes a new chirality centre with two forms, α and β.", why: "“An –OH group on the right in a Fischer projection is on the bottom face of the pyranose ring.” In the chair, axial and equatorial alternate around the ring; bulky groups are more relaxed equatorial.", doit: "Build D-glucose, choose the <b>β</b> anomer, and count the axial groups; then try α, mannose and galactose. Answer the card's question.", see: "β-D-glucose has every group equatorial (all green), which the book states; α puts the C1 OH axial." }, ok: () => o.name === "D-glucose" && S.anomer === "b" && fb.list.ring.asked.chair && fb.list.ring.asked.chair.shown },
        { title: "Step 4: mutarotation in the polarimeter", guide: { what: "Pure α-glucose rotates polarized light by +112.2, pure β by +18.7; dissolved, either drifts to +52.6.", why: "The ring opens and closes again, so α and β interconvert until they reach the 37 : 63 equilibrium; the polarimeter reads the mixture.", doit: "Answer the card “The rotation of the mixture”, then compare your number with the measured +52.6.", see: "The red curve falls from +112.2 and levels off; your 37 : 63 number is close to, but not exactly, +52.6." }, ok: () => fb.list.pol.asked.mix && fb.list.pol.asked.mix.shown },
        { title: "Step 5: acid, base, and why β wins", guide: { what: "The book: the equilibration “is slow at neutral pH” and “catalyzed by both acid and base”.", why: "The end point does not depend on the pH, only how fast it is reached; and β wins (63 %) because its C1 OH is equatorial like all the others.", doit: "Start from pure β, then change the pH to 3 and 11; watch the half-time but not the end point.", see: "The curve rises from +18.7 to the same +52.6, much faster at pH 3 or 11." }, ok: () => S.start === "b" && S.pH !== 7 },
      ];
      const g = OL.formulas.chips(steps, st, k => { st.step = k; update(); });
      const fb = OL.formulas.boards({ colors: {}, onLight: () => {}, onPick: () => {}, onChange: () => update() }, { fis: ["count", "name"], ring: ["face", "chair"], pol: ["mix", "rate"] });
      function cards() {
        const R = SG.ROT, mixv = R.a * R.xa + R.b * R.xb;
        return [
          { id: "count", steps: [0], title: "How many aldohexoses", lhs: "N", rhs: "2<sup>{n}</sup>", terms: { N: { sym: "N" }, n: { sym: "n", val: "4", how: "chirality centres C2, C3, C4, C5" } }, result: "16: 8 D and their 8 L mirror images",
            quotes: [{ src: "openstax_organic_chemistry.txt", text: "Each of the two D aldotetroses then leads to two D aldopentoses (four total), and each of the four D aldopentoses leads to two D aldohexoses (eight total).", cite: CH + ".4" }, { src: "openstax_organic_chemistry.txt", text: "In addition, each of the D aldoses in FIGURE 25.4 has an L enantiomer, which is not shown.", cite: CH + ".4" }] },
          { id: "name", steps: [0, 1], title: "Which sugar you built", lhs: "s", rhs: "{a}, {b}, {c}, {d}", terms: { s: { sym: "sugar" }, a: { sym: "C2", val: S.c2 === "R" ? "right" : "left", how: "–OH side" }, b: { sym: "C3", val: S.c3 === "R" ? "right" : "left", how: "–OH side" }, c: { sym: "C4", val: S.c4 === "R" ? "right" : "left", how: "–OH side" }, d: { sym: "C5", val: S.c5 === "R" ? "right" : "left", how: "right = D, left = L" } }, result: o.name,
            quotes: [{ src: "openstax_organic_chemistry.txt", text: "eight are allose, altrose, glucose, mannose, gulose, idose, galactose, and talose", cite: CH + ".4" }, { src: "openstax_organic_chemistry.txt", text: "Similarly, the –OH groups at C3 alternate two right/two left (2R/2L), the –OH groups at C4 alternate 4R/4L, and the –OH groups at C5 are to the right in all eight (8R).", cite: CH + ".4, figure 25.4 legend" }] },
          { id: "face", steps: [2], title: "From the projection to the ring", lhs: "f", rhs: "right → bottom face, left → top face", terms: { f: { sym: "face" } }, result: `C2 ${o.ch.face[2]}, C3 ${o.ch.face[3]}, C4 ${o.ch.face[4]}`,
            quotes: [{ src: "openstax_organic_chemistry.txt", text: "Note that an –OH group on the right in a Fischer projection is on the bottom face of the pyranose ring, and an –OH group on the left in a Fischer projection is on the top face of the ring.", cite: CH + ".5" }] },
          { id: "chair", steps: [2, 4], title: "Axial and equatorial on the chair", lead: "Each side of the ring has three axial and three equatorial positions in an alternating arrangement; in β-D-glucose all groups are equatorial, so on C1, C3 and C5 the top face is equatorial and on C2 and C4 the bottom face.", lhs: "a", rhs: "groups on their ring face that is axial", terms: { a: { sym: "axial" } }, result: `${o.ch.axial} of 5`,
            ask: { label: "how many groups are axial on α-D-galactopyranose? Work it out from the rules before you build it", answer: SG.chair("R", "L", "L", "a").axial, unit: "groups", tol: 0.01 },
            quotes: [{ src: "openstax_organic_chemistry.txt", text: "Note that in β-D-glucopyranose, all the substituents on the ring are equatorial.", cite: CH + ".5" }, { src: "openstax_organic_chemistry.txt", text: "Furthermore, each side of the ring has three axial and three equatorial hydrogens in an alternating arrangement.", cite: "OpenStax Organic Chemistry, 4.6" }] },
          { id: "mix", steps: [3], title: "The rotation of the mixture", lhs: "r", rhs: "{a} · {xa} + {b} · {xb}", terms: { r: { sym: "[α]<sub>mix</sub>" }, a: { sym: "[α]<sub>α</sub>", val: "+112.2", how: "pure α-D-glucopyranose" }, xa: { sym: "x<sub>α</sub>", val: "0.37", how: "α share at equilibrium" }, b: { sym: "[α]<sub>β</sub>", val: "+18.7", how: "pure β" }, xb: { sym: "x<sub>β</sub>", val: "0.63", how: "β share" } },
            result: `+${fmt(mixv, 1)}`, ask: { label: "work out the rotation of a 37 : 63 mixture", answer: mixv, unit: "", tol: 0.01 },
            sim: { what: "the book's measured equilibrium value", val: "+52.6", agree: Math.abs(mixv - 52.6) < 0.5, diff: `${fmt(mixv - 52.6, 1)} off`, why: "The 0.7 difference is about 1 %: a little glucose is in other forms (open chain, five-membered rings) at equilibrium, and 37 : 63 is rounded." },
            quotes: [{ src: "openstax_organic_chemistry.txt", text: "Pure α-D-glucopyranose has a melting point of 146 °C and a specific rotation [α]D = +112.2; pure β-D-glucopyranose has a melting point of 148 to 155 °C and a specific rotation [α]D = +18.7.", cite: CH + ".5" }, { src: "openstax_organic_chemistry.txt", text: "Called mutarotation, this change in optical rotation is due to the slow interconversion of the pure anomers to give the same 37 : 63 equilibrium mixture.", cite: CH + ".5" }] },
          { id: "rate", steps: [4], title: "How fast: acid and base", lead: "The rate constant here is an assumption (half-time near 3 hours at pH 7); the book says only that the reaction is slow at neutral pH and catalysed by acid and base.", lhs: "x", rhs: "x<sub>eq</sub> + (x<sub>0</sub> − x<sub>eq</sub>) e<sup>−{k} t</sup>", terms: { x: { sym: "x<sub>α</sub>(t)" }, k: { sym: "k", val: fmt(o.mr.k, 2) + " /h", how: `at pH ${S.pH} (an assumption)` } }, result: `half-time ${fmt(o.mr.half, 1)} h`,
            quotes: [{ src: "openstax_organic_chemistry.txt", text: "Mutarotation occurs by a reversible ring-opening of each anomer to the open-chain aldehyde, followed by reclosure.", cite: CH + ".5" }, { src: "openstax_organic_chemistry.txt", text: "Although the equilibration is slow at neutral pH, it is catalyzed by both acid and base.", cite: CH + ".5" }] },
        ];
      }
      // ------------------------------------------------ page
      const ctl = (label, opts, v, f) => h("label", {}, label, sel(opts, v, x => { f(x); update(); }));
      const PN = OL.formulas.panel;
      main.append(h("h1", {}, "G1 · One sugar: monosaccharides"),
        h("p", {}, "Every glycan on your T cells is built from a handful of sugars, and the difference between them is often a single –OH on the other side."),
        h("p", {}, "This module follows OpenStax Organic Chemistry chapter 25 (sections 25.2 to 25.5) and Essentials of Glycobiology chapter 2, “Monosaccharide Diversity”."),
        h("div", { class: "tblbar" }, g), stepBox,
        h("div", { class: "card" }, h("div", { class: "partsgrid" },
          ctl("anomer (ring form)", [["a", "α (C1 OH on the bottom face)"], ["b", "β (C1 OH on the top face)"]], S.anomer, v => { S.anomer = v; }),
          ctl("dissolve pure", [["a", "α-D-glucose"], ["b", "β-D-glucose"]], S.start, v => { S.start = v; }),
          ctl("pH", [3, 5, 7, 9, 11].map(v => [v, String(v)]), S.pH, v => { S.pH = +v; }))),
        PN("1 · The chain and the ring", "Left: the Fischer projection (click the OH groups). Right: the same sugar closed into a ring (Haworth) and in its chair.", [h("div", { class: "row" }, fisCv, ringCv)], h("div", {}, fb.el("fis"), fb.el("ring"))),
        PN("2 · Mutarotation", "The specific rotation of a glucose solution over 12 hours after dissolving one pure anomer.", [polCv], fb.el("pol")),
        OL.caseBox("a bottle labelled glucose", "A student dissolves a white powder from a bottle labelled “D-glucose” in neutral water. After a full day the polarimeter still reads +80 and no longer changes.", "Using picture 2, can the powder be pure D-glucose? What would you expect it to read?",
          "No. Whichever anomer it started as, pure D-glucose ends at +52.6 after mutarotation (the 37 : 63 mixture); a day at pH 7 is many half-times. A steady +80 means another substance, or a mixture, is in the bottle.", "From the rotations and the equilibrium given in OpenStax Organic Chemistry 25.5 (the quotes in the cards)."),
        OL.yourWords([["Why is β-D-glucose more common than α-D-glucose at equilibrium (63 : 37)?", "In β-D-glucopyranose every group on the chair is equatorial; in the α anomer the C1 OH is axial and bumps into the axial hydrogens on the same face. The more relaxed β form is favoured."], ["Mannose and glucose differ only at C2. Why can that single difference matter so much in a cell?", "Enzymes and lectins recognise sugars by the exact position of each –OH; moving one –OH changes the hydrogen bonds a binding pocket can make, so a mannose-binding protein ignores glucose and vice versa."]]));
      function update() { o = physics(); if (steps[st.step].ok()) st.done[st.step] = true; K.stepCard(stepBox, steps, st, update); g.update(); fb.render(cards()); drawAll(); }
      update();
      OL.test = { S, st, steps, update, get o() { return o; } };
    } });
})();
