// Glycobiology Lab, module G4: mucin-type O-GalNAc glycans - the cores, the Tn antigen and cancer (Essentials ch. 10, 47).
// Model: every Ser/Thr of a mucin carries GalNAc (Tn). Three enzymes then compete for Tn: C1GALT1 (needs its chaperone COSMC;
// GalNAc-O-benzyl is a decoy substrate that slows it) makes core 1 (T), ST6GALNAC1 makes sialyl-Tn (not extended further),
// B3GNT6 makes core 3. On core 1, GCNT1 makes core 2 and ST3GAL1 makes sialyl-T; on core 3, GCNT3 makes core 4.
// Each competition: the reaction that happens first wins (rates k_i, time tau in the Golgi); the rates are assumptions.
const OG = (() => {
  const TYPES = ["Tn", "sialyl-Tn", "core 1 (T)", "sialyl-T", "core 2", "core 3", "core 4"];
  const TREES = {
    "Tn": { 1: ["GalNAc", [0, 0], null, ""] },
    "sialyl-Tn": { 1: ["GalNAc", [0, 0], null, ""], 2: ["Neu5Ac", [0.9, 0.9], 1, "α6"] },
    "core 1 (T)": { 1: ["GalNAc", [0, 0], null, ""], 2: ["Gal", [-0.8, 1], 1, "β3"] },
    "sialyl-T": { 1: ["GalNAc", [0, 0], null, ""], 2: ["Gal", [-0.8, 1], 1, "β3"], 3: ["Neu5Ac", [-0.8, 2], 2, "α3"] },
    "core 2": { 1: ["GalNAc", [0, 0], null, ""], 2: ["Gal", [-0.8, 1], 1, "β3"], 3: ["GlcNAc", [0.8, 1], 1, "β6"] },
    "core 3": { 1: ["GalNAc", [0, 0], null, ""], 2: ["GlcNAc", [-0.8, 1], 1, "β3"] },
    "core 4": { 1: ["GalNAc", [0, 0], null, ""], 2: ["GlcNAc", [-0.8, 1], 1, "β3"], 3: ["GlcNAc", [0.8, 1], 1, "β6"] } };
  // one competition: returns the index of the winner, or -1 if none acted within tau
  function race(ks, tau, rnd) { const tot = ks.reduce((a, b) => a + b, 0); if (tot <= 0 || rnd() > 1 - Math.exp(-tot * tau)) return -1; let u = rnd() * tot; for (let i = 0; i < ks.length; i++) { u -= ks[i]; if (u <= 0) return i; } return ks.length - 1; }
  // P: { c1, st6n, b3gnt6, gcnt1, st3, gcnt3, cosmc (true/false), benzyl (0..), tau }
  function mucin(P, n = 400, seed = 9) {
    let r = seed >>> 0; const rnd = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; };
    const c1 = P.cosmc ? P.c1 / (1 + P.benzyl) : 0, out = [];
    for (let i = 0; i < n; i++) {
      let t = "Tn"; const w = race([c1, P.st6n, P.b3gnt6], P.tau, rnd);
      if (w === 0) { t = "core 1 (T)"; const w2 = race([P.gcnt1, P.st3], P.tau, rnd); if (w2 === 0) t = "core 2"; else if (w2 === 1) t = "sialyl-T"; }
      else if (w === 1) t = "sialyl-Tn";
      else if (w === 2) { t = "core 3"; if (race([P.gcnt3], P.tau, rnd) === 0) t = "core 4"; }
      out.push(t);
    }
    const frac = Object.fromEntries(TYPES.map(k => [k, out.filter(x => x === k).length / n]));
    return { sites: out, frac };
  }
  return { TYPES, TREES, mucin, race };
})();
if (typeof module !== "undefined") module.exports = OG;

if (typeof OL !== "undefined") (() => {
  const h = OL.h, { sel, fmt } = OL.ui, K = OL.tablekit, E10 = "essentials4/ch10.txt", E47 = "essentials4/ch47.txt";
  const COLT = { "Tn": "#f59e0b", "sialyl-Tn": "#a855f7", "core 1 (T)": "#eab308", "sialyl-T": "#7c3aed", "core 2": "#2563eb", "core 3": "#0891b2", "core 4": "#0f766e" };
  OL.page({ id: "g4", refs: ["essentials4/ch10.txt", "essentials4/ch47.txt"], title: "G4 · Mucin O-glycans", sub: "cores 1-4, the Tn antigen, and what cancer cells change",
    blurb: "Watch enzymes compete for every serine and threonine of a mucin: core 1, 2, 3 or 4, or the truncated Tn and sialyl-Tn antigens. Knock out COSMC, add the decoy GalNAc-O-benzyl or raise ST6GALNAC1, and see the mucin turn into a tumour mucin.",
    build: main => {
      const S = { c1: 1, st6n: 0.05, b3gnt6: 0.1, gcnt1: 0.6, st3: 0.6, gcnt3: 0.5, cosmc: true, benzyl: 0, tau: 3, preset: "normal" };
      const st = { step: 0, done: [false, false, false, false] };
      const brushCv = h("canvas", { width: "980", height: "300" }), barCv = h("canvas", { width: "980", height: "300" }), coreCv = h("canvas", { width: "980", height: "210" });
      const stepBox = h("div", { class: "card-step" });
      let res = null, anim = 0, grow = 1;
      const compute = () => { res = OG.mucin(S, 400, 9); };
      function drawCores() {
        const c = coreCv.getContext("2d"), W = 980, H = 210; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        OG.TYPES.forEach((t, i) => { const x = 70 + i * 135; c.fillStyle = "#cbd5e1"; c.fillRect(x - 40, 160, 80, 8); c.fillStyle = "#334155"; c.font = "10px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("Ser/Thr", x, 182); SNFG.tree(c, OG.TREES[t], x, 140, 38, 20, { fs: 10 }); c.strokeStyle = "#111"; c.beginPath(); c.moveTo(x, 150); c.lineTo(x, 160); c.stroke(); c.fillStyle = COLT[t]; c.font = "bold 12px -apple-system, sans-serif"; c.fillText(t, x, 22); });
        c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("the seven structures of this model, in SNFG (GalNAc yellow square, Gal yellow circle, GlcNAc blue square, Neu5Ac purple diamond)", 10, H - 8);
      }
      function drawBrush() {
        const c = brushCv.getContext("2d"), W = 980, H = 300; c.clearRect(0, 0, W, H); c.fillStyle = "#fbfaf6"; c.fillRect(0, 0, W, H);
        // the membrane and the mucin backbone rising from it, with glycans on every other site
        c.fillStyle = "#e2e8f0"; c.fillRect(0, H - 30, W, 30); c.fillStyle = "#475569"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("plasma membrane", 8, H - 12);
        const n = 60, x0 = 60, x1 = W - 40;
        c.strokeStyle = "#64748b"; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, 150); c.lineTo(x1, 150); c.stroke(); c.beginPath(); c.moveTo(x0, 150); c.quadraticCurveTo(30, 200, 40, H - 30); c.stroke();
        for (let i = 0; i < n * grow; i++) {
          const t = res.sites[i], x = x0 + (x1 - x0) * (i + 0.5) / n, up = i % 2 === 0, y = up ? 140 : 160;
          const tr = OG.TREES[t], s = 9, step = 15 * (up ? 1 : -1);
          const nodes = {}; for (const [k, [rr, [gx, gy], par, l]] of Object.entries(tr)) nodes[k] = [rr, [gx, gy], par, l];
          // draw upward or downward from the backbone
          const P = {}; for (const [k, [, [gx, gy]]] of Object.entries(nodes)) P[k] = [x + gx * 12, y - gy * step - (up ? 8 : -8)];
          c.strokeStyle = "#111"; c.lineWidth = 1; for (const [k, [, , par]] of Object.entries(nodes)) { if (!par) { c.beginPath(); c.moveTo(x, y); c.lineTo(P[k][0], P[k][1]); c.stroke(); continue; } c.beginPath(); c.moveTo(P[par][0], P[par][1]); c.lineTo(P[k][0], P[k][1]); c.stroke(); }
          for (const [k, [rr]] of Object.entries(nodes)) SNFG.symbol(c, P[k][0], P[k][1], rr, s, { lw: 0.8 });
        }
        const tn = res.frac["Tn"] + res.frac["sialyl-Tn"];
        c.fillStyle = "#111827"; c.font = "bold 13px -apple-system, sans-serif"; c.fillText(`one mucin, 60 of its Ser/Thr shown${!S.cosmc ? " · COSMC knocked out" : ""}${S.benzyl ? " · GalNAc-O-benzyl" : ""}`, 10, 22);
        const iTn = res.sites.findIndex(t => t === "Tn" || t === "sialyl-Tn");
        OL.ov.draw(c, W - 10, 32, [{ tpl: "{tn} = " + fmt(100 * tn, 0) + " % of sites (Tn + sialyl-Tn)", syms: { tn: { t: "truncated", c: "#f59e0b", to: iTn >= 0 && iTn < n ? [x0 + (x1 - x0) * (iTn + 0.5) / n, iTn % 2 === 0 ? 130 : 170] : undefined } } }], { anchor: "tr", size: 12, dark: false });
      }
      function drawBars() {
        const c = barCv.getContext("2d"), W = 980, H = 300, l = 50, bb = H - 40, t = 60; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, bb, t, W - 10, "", "share of the 400 sites");
        OG.TYPES.forEach((ty, i) => { const x = l + 20 + i * 130, v = res.frac[ty], hgt = (bb - t) * v; c.fillStyle = COLT[ty]; c.fillRect(x, bb - hgt, 90, hgt); c.fillStyle = "#111827"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(fmt(100 * v, 1) + " %", x + 45, bb - hgt - 6); c.font = "11px -apple-system, sans-serif"; c.fillText(ty, x + 45, bb + 14); });
        c.textAlign = "right"; c.fillStyle = "#5d6675"; for (const v of [0, 0.5, 1]) c.fillText(String(v), l - 4, bb - (bb - t) * v + 4);
        const c1 = S.cosmc ? S.c1 / (1 + S.benzyl) : 0;
        OL.ov.draw(c, 6, 4, [{ tpl: "P(core 1 wins on Tn) = {kc} / (k_C1 + k_ST6N + k_B3GNT6) · (1 − e^(−Σk·τ))", syms: { kc: { t: "k", sub: "C1GALT1", c: "#eab308", to: [l + 20 + 2 * 130 + 45, bb - (bb - t) * res.frac["core 1 (T)"] - 2] } } }, { tpl: "k_C1GALT1 = " + fmt(c1, 2) + (S.cosmc ? "" : " (no COSMC: no T synthase)") + (S.benzyl ? " (decoy: ÷ " + (1 + S.benzyl) + ")" : ""), syms: {} }], { title: "who wins the race for each GalNAc", size: 12, dark: false });
      }
      const drawAll = () => { drawCores(); drawBrush(); drawBars(); };
      const steps = [
        { title: "Step 1: the four cores of a healthy mucin", guide: { what: "Every Ser/Thr of a mucin first gets one GalNAc (the Tn antigen), added by a GALNT enzyme.", why: "Then enzymes compete for that GalNAc: C1GALT1 (T synthase, which needs its chaperone COSMC) makes core 1, and core 1 can become core 2 or sialyl-T; B3GNT6 makes core 3, which can become core 4.", doit: "Look at the seven structures in picture 1, then at the bars of the normal mucin.", see: "Mostly core 2 and sialyl-T; very little Tn." }, ok: () => S.cosmc && !S.benzyl && res.frac["Tn"] < 0.1 },
        { title: "Step 2: knock out COSMC", guide: { what: "COSMC is the chaperone C1GALT1 needs; without it there is no T synthase.", why: "Then no core 1 or core 2 can form, and the GalNAc stays bare (Tn) or gets one sialic acid (sialyl-Tn), which is not extended further. Tumour Tn and sialyl-Tn correlate with COSMC silencing (Essentials ch. 47).", doit: "Switch COSMC off and predict the bars before you look.", see: "Tn and sialyl-Tn dominate the mucin; cores 1 and 2 vanish." }, ok: () => !S.cosmc && res.frac["Tn"] + res.frac["sialyl-Tn"] > 0.7 },
        { title: "Step 3: a decoy instead of a knockout", guide: { what: "GalNAc-O-benzyl is a small decoy substrate.", why: "It competes with the mucin for C1GALT1, so less core 1 and core 2 form on the protein, a drug-like way to the same effect.", doit: "Switch COSMC back on and add GalNAc-O-benzyl at increasing doses.", see: "Core 1 and core 2 fall step by step; Tn and sialyl-Tn rise." }, ok: () => S.cosmc && S.benzyl >= 4 },
        { title: "Step 4: an advanced tumour", guide: { what: "Many advanced tumours raise ST6GALNAC1.", why: "ST6GALNAC1 makes sialyl-Tn, “common in advanced tumors”; it competes with C1GALT1 even when COSMC is present.", doit: "Back to no decoy; raise ST6GALNAC1 to 3 and answer the card's question.", see: "Sialyl-Tn takes a large share although COSMC is intact." }, ok: () => S.cosmc && S.st6n >= 3 && fb.list.og.asked.race && fb.list.og.asked.race.shown },
      ];
      const g = OL.formulas.chips(steps, st, k => { st.step = k; update(); });
      const fb = OL.formulas.boards({ colors: {}, onLight: () => {}, onPick: () => {}, onChange: () => update() }, { og: ["cores", "race", "cancer"] });
      function cards() {
        const c1 = S.cosmc ? S.c1 / (1 + S.benzyl) : 0, tot = c1 + S.st6n + S.b3gnt6, pc1 = tot ? c1 / tot * (1 - Math.exp(-tot * S.tau)) : 0;
        return [
          { id: "cores", steps: [0], title: "The cores", lhs: "c", rhs: "Tn → core 1 (T) → core 2; Tn → core 3 → core 4", terms: { c: { sym: "cores" } }, result: `core 1 + 2 + sialyl-T: ${fmt(100 * (res.frac["core 1 (T)"] + res.frac["core 2"] + res.frac["sialyl-T"]), 0)} %`,
            quotes: [{ src: "essentials4/ch10.txt", text: "Core 1 or T antigen Galβ1-3GalNAcαSer/Thr", cite: "Essentials ch. 10, table of cores" }, { src: "essentials4/ch10.txt", text: "The enzymes responsible for core 2 synthesis are core 2 β1-6 N-acetylglucosaminyltransferases 1, 2, and 3 (GCNT1, GCNT3 and GCNT4).", cite: "Essentials ch. 10" }] },
          { id: "race", steps: [0, 1, 2, 3], title: "The race for each GalNAc", lead: "Three enzymes compete for Tn; the first to act decides the core (rates are assumptions, set below).", lhs: "P", rhs: "{k1} / ({k1} + {k2} + {k3}) · (1 − e<sup>−Σk·τ</sup>)", terms: { P: { sym: "P(core 1)" }, k1: { sym: "k<sub>C1GALT1</sub>", val: fmt(c1, 2), how: S.cosmc ? (S.benzyl ? "slowed by the decoy" : "with COSMC") : "0: no COSMC" }, k2: { sym: "k<sub>ST6GALNAC1</sub>", val: fmt(S.st6n, 2), how: "makes sialyl-Tn" }, k3: { sym: "k<sub>B3GNT6</sub>", val: fmt(S.b3gnt6, 2), how: "makes core 3" } },
            result: fmt(100 * pc1, 1) + " %", sim: { what: "the simulated mucin (400 sites) has core 1 or its products on", val: fmt(100 * (res.frac["core 1 (T)"] + res.frac["core 2"] + res.frac["sialyl-T"]), 1) + " %", agree: Math.abs(pc1 - (res.frac["core 1 (T)"] + res.frac["core 2"] + res.frac["sialyl-T"])) < 0.06 },
            ask: { label: "with k_C1GALT1 = 1, k_ST6GALNAC1 = 3, k_B3GNT6 = 0.1 and a long Golgi time (the exponential ≈ 1), what share of sites starts core 1? (in %)", answer: 100 / 4.1, unit: "%", tol: 0.03 },
            quotes: [{ src: "essentials4/ch10.txt", text: "GalNAc-O-benzyl acts as a decoy substrate for C1GALT1 and thereby reduces the synthesis of core 1 and core 2 O-GalNAc glycans on glycoproteins.", cite: "Essentials ch. 10" }, { src: "essentials4/ch10.txt", text: "Other sugars are not known to be added to this O-glycan, but it can be O-acetylated by Sia O-acetyltransferase, which prevents detection by anti-sialyl-Tn antibodies.", cite: "Essentials ch. 10, about sialyl-Tn" }] },
          { id: "cancer", steps: [1, 3], title: "Truncated O-glycans in cancer", lhs: "t", rhs: "Tn + sialyl-Tn", terms: { t: { sym: "truncated" } }, result: fmt(100 * (res.frac["Tn"] + res.frac["sialyl-Tn"]), 0) + " % of sites",
            quotes: [{ src: "essentials4/ch47.txt", text: "The appearance of excessive Tn and STn on tumor cells correlates in some instances with silencing of the COSMC gene (C1GALT1C1).", cite: "Essentials ch. 47" }, { src: "essentials4/ch10.txt", text: "Sia added to GalNAc by the α2-6 sialyltransferase ST6GALNAC1 generates the sialyl-Tn antigen, which is common in advanced tumors.", cite: "Essentials ch. 10" }] },
        ];
      }
      const ctl = (label, opts, v, f) => h("label", {}, label, sel(opts, v, x => { f(x); grow = 0; update(); }));
      const RATES = [0, 0.1, 0.3, 0.6, 1, 3].map(v => [v, String(v)]);
      const PN = OL.formulas.panel;
      main.append(h("h1", {}, "G4 · Mucin-type O-glycans: cores, Tn and cancer"),
        h("p", {}, "Mucins carry hundreds of O-glycans, one on almost every serine and threonine; which of them become long cores or stay short decides how the cell surface looks to lectins, antibodies and immune cells."),
        h("p", {}, "It follows Essentials of Glycobiology chapter 10 (O-GalNAc glycans) and chapter 47 (cancer); the enzyme rates are assumptions you can change."),
        h("div", { class: "tblbar" }, g), stepBox,
        h("div", { class: "card" }, h("div", { class: "partsgrid" },
          ctl("COSMC (chaperone of C1GALT1)", [[1, "present"], [0, "knocked out"]], 1, v => { S.cosmc = v === "1"; }),
          OL.slider("GalNAc-O-benzyl (decoy)", 0, 20, 0.5, S.benzyl, v => { S.benzyl = v; update(); }, { fmt: v => v.toFixed(1) }),
          ...[["ST6GALNAC1 (sialyl-Tn)", "st6n"], ["C1GALT1 (core 1)", "c1"], ["B3GNT6 (core 3)", "b3gnt6"], ["GCNT1 (core 2)", "gcnt1"], ["ST3GAL1 (sialyl-T)", "st3"]].map(([lab, k]) => OL.slider(lab, 0, 3, 0.01, S[k], v => { S[k] = v; update(); }, { fmt: v => v.toFixed(2) })))),
        PN("1 · The structures and one mucin", "Top: the seven structures. Bottom: one mucin rising from the membrane, with the glycan on each of 60 sites as the simulation made it.", [coreCv, brushCv], h("div")),
        PN("2 · The share of each structure", "400 sites of the mucin; change one enzyme at a time and watch who wins the race.", [barCv], fb.el("og")),
        OL.caseBox("an antibody against a tumour", "Your lab has an antibody that binds sialyl-Tn. It stains a colon tumour but not the healthy colon next to it.", "Using the model, give two different molecular reasons why the tumour may show sialyl-Tn.",
          "1) Loss of COSMC (for example by silencing): no T synthase, so GalNAc stays as Tn and can be sialylated to sialyl-Tn. 2) More ST6GALNAC1: it wins the race for GalNAc against C1GALT1 even when COSMC is present. Either way the truncated antigen reaches the surface, where an antibody can find it.", "Essentials ch. 10 and 47 (the quotes in the cards)."),
        OL.yourWords([["Why does a sialic acid on GalNAc stop the mucin glycan from growing, and why does that matter for a tumour?", "Sialyl-Tn is not known to be extended further (Essentials ch. 10), so sialylation of GalNAc ends the chain early; truncated Tn and sialyl-Tn appear on tumours and are targets for antibodies, and they change which lectins (for example Siglecs) and immune cells the tumour meets."]]));
      function update() { compute(); if (steps[st.step].ok()) st.done[st.step] = true; K.stepCard(stepBox, steps, st, update); g.update(); fb.render(cards()); drawAll(); }
      const tick = () => { if (grow < 1) { grow = Math.min(1, grow + 0.04); drawBrush(); } anim = requestAnimationFrame(tick); };
      update(); anim = requestAnimationFrame(tick); OL.cleanup.push(() => cancelAnimationFrame(anim));
      OL.test = { S, st, steps, update, get res() { return res; } };
    } });
})();
