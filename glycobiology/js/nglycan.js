// Glycobiology Lab, module G3: N-glycosylation - from the dolichol precursor to complex glycans (Essentials ch. 9, 39, 55, 48).
// Part 1: the pathway, step by step, with inhibitors and knockouts, read out with Endo H and lectins.
// Part 2: a Golgi assembly line: every glycoprotein is processed by chance, so one protein leaves as many glycoforms.
// Part 3: sequons (N-X-S/T, X not P) in the receptors of this course, against UniProt's annotated sites.
const NG = (() => {
  // node ids of Glc3Man9GlcNAc2 and of the complex antennae; positions in SNFG grid units (non-reducing end up)
  const POS = { 1: [0, 0], 2: [0, 1], 3: [0, 2], 4: [-1.2, 3], 7: [1.2, 3], 5: [-1.2, 4], 6: [-1.2, 5], 12: [-1.2, 6], 13: [-1.2, 7], 14: [-1.2, 8],
    8: [0.6, 4], 9: [0.6, 5], 10: [1.8, 4], 11: [1.8, 5], 15: [-1.2, 4], 17: [-2.2, 4], 16: [1.2, 4], 18: [2.2, 4], F: [1, 0] };
  const ANT = { 15: 4, 17: 4, 16: 7, 18: 7 }, ANTLINK = { 15: "β2", 17: "β4", 16: "β2", 18: "β6" }, ANTX = { 15: -1.2, 17: -2.2, 16: 1.2, 18: 2.2 };
  // the state of one glycan
  const fresh = () => ({ dol: 0, attached: false, glc: 0, man: new Set(), gn: new Set(), gal: new Set(), sia: {}, fuc: false });
  // the steps of the pathway, in order (Essentials ch. 9); each: id, enzyme, where, can(state), apply(state), blockedBy
  const STEPS = [
    { id: "gpt", enzyme: "GlcNAc-1-P transferase (GPT)", where: "ER membrane, cytoplasmic side", what: "GlcNAc-1-P from UDP-GlcNAc onto dolichol-P", can: s => s.dol === 0, apply: s => { s.dol = 1; }, block: ["tunicamycin"] },
    { id: "alg_cyt", enzyme: "ALG enzymes (cytoplasmic side)", where: "ER membrane, cytoplasmic side", what: "a second GlcNAc and five Man: Man5GlcNAc2-PP-Dol", can: s => s.dol === 1, apply: s => { s.dol = 2; for (const k of [3, 4, 5, 6, 7]) s.man.add(k); } },          // ALG1, ALG2, ALG11: β4 Man, α3 and α6 Man, two α2 Man on the α3 arm
    { id: "flip", enzyme: "flippase", where: "ER membrane", what: "Man5GlcNAc2-PP-Dol turns to the lumen", can: s => s.dol === 2, apply: s => { s.dol = 3; } },
    { id: "alg_lum", enzyme: "ALG enzymes (lumen)", where: "ER lumen", what: "four Man and three Glc from Dol-P-Man and Dol-P-Glc: Glc3Man9GlcNAc2-PP-Dol", can: s => s.dol === 3, apply: s => { s.dol = 4; for (const k of [8, 9, 10, 11]) s.man.add(k); s.glc = 3; } },    // ALG3, ALG9, ALG12; ALG6, ALG8, ALG10 add the Glc
    { id: "ost", enzyme: "oligosaccharyltransferase (OST)", where: "ER lumen", what: "the 14-sugar glycan onto Asn of N-X-S/T in the new protein", can: s => s.dol === 4, apply: s => { s.attached = true; } },
    { id: "gls1", enzyme: "α-glucosidase I", where: "ER", what: "removes the terminal α1-2 Glc", can: s => s.attached && s.glc === 3, apply: s => { s.glc = 2; }, block: ["castanospermine"] },
    { id: "gls2", enzyme: "α-glucosidase II (calnexin/calreticulin cycle)", where: "ER", what: "removes the two inner α1-3 Glc; the lectins calnexin and calreticulin hold the protein while it folds", can: s => s.attached && s.glc === 2, apply: s => { s.glc = 0; }, block: ["castanospermine"] },
    { id: "man1b", enzyme: "ER α-mannosidase I (MAN1B1)", where: "ER", what: "removes the terminal α1-2 Man of the central arm: Man8GlcNAc2", can: s => s.attached && s.glc === 0 && s.man.has(9), apply: s => { s.man.delete(9); }, block: ["kifunensine"] },
    { id: "man1a", enzyme: "Golgi α-mannosidase I", where: "cis-Golgi", what: "removes the other α1-2 Man: Man5GlcNAc2", can: s => s.attached && s.glc === 0 && !s.man.has(9) && s.man.has(5), apply: s => { for (const k of [5, 6, 11]) s.man.delete(k); }, block: ["kifunensine"] },
    { id: "mgat1", enzyme: "MGAT1", where: "medial-Golgi", what: "GlcNAc β1-2 on the α1-3 Man: the first branch, a hybrid glycan", can: s => s.attached && s.man.size === 5 && !s.man.has(5) && !s.gn.has(15), apply: s => { s.gn.add(15); }, ko: "MGAT1" },
    { id: "man2", enzyme: "α-mannosidase II", where: "medial-Golgi", what: "removes the α1-3 and α1-6 Man of the α1-6 arm: GlcNAcMan3GlcNAc2", can: s => s.gn.has(15) && s.man.has(8), apply: s => { s.man.delete(8); s.man.delete(10); }, block: ["swainsonine"] },
    { id: "mgat2", enzyme: "MGAT2", where: "medial-Golgi", what: "GlcNAc β1-2 on the α1-6 Man: a biantennary complex glycan", can: s => s.gn.has(15) && !s.man.has(8) && !s.gn.has(16), apply: s => { s.gn.add(16); }, ko: "MGAT2" },
    { id: "mgat4", enzyme: "MGAT4", where: "medial-Golgi", what: "GlcNAc β1-4 on the α1-3 Man: a third antenna", can: s => s.gn.has(16) && !s.gn.has(17), apply: s => { s.gn.add(17); }, ko: "MGAT4", optional: true },
    { id: "mgat5", enzyme: "MGAT5", where: "medial-Golgi", what: "GlcNAc β1-6 on the α1-6 Man: the β1-6 branch (tri- and tetra-antennary)", can: s => s.gn.has(16) && !s.gn.has(18), apply: s => { s.gn.add(18); }, ko: "MGAT5", optional: true },
    { id: "fut8", enzyme: "FUT8", where: "medial-Golgi", what: "core α1-6 Fuc on the first GlcNAc", can: s => s.gn.has(15) && !s.fuc, apply: s => { s.fuc = true; }, ko: "FUT8", optional: true },
    { id: "b4galt", enzyme: "B4GALT", where: "trans-Golgi", what: "Gal β1-4 on every GlcNAc antenna (LacNAc)", can: s => [...s.gn].some(a => !s.gal.has(a)), apply: s => { for (const a of s.gn) s.gal.add(a); }, ko: "B4GALT" },
    { id: "st6", enzyme: "ST6GAL1", where: "trans-Golgi", what: "Neu5Ac α2-6 on Gal", can: s => [...s.gal].some(a => !s.sia[a]), apply: s => { for (const a of s.gal) if (!s.sia[a]) s.sia[a] = "α6"; }, ko: "ST6GAL1", optional: true }];
  const INHIB = { tunicamycin: "Tunicamycin", castanospermine: "Castanospermine", kifunensine: "Kifunensine (or deoxymannojirimycin)", swainsonine: "Swainsonine" };
  // run the pathway with inhibitors and knockouts; returns the final state and the steps that ran or were blocked
  function run(inhib = new Set(), ko = new Set(), upTo = STEPS.length) {
    const s = fresh(), log = [];
    for (let i = 0; i < upTo; i++) {
      const st = STEPS[i];
      if (!st.can(s)) { log.push([st, "skip"]); continue; }
      const blocked = (st.block || []).find(b => inhib.has(b)) || (st.ko && ko.has(st.ko) ? st.ko : null);
      if (blocked) { log.push([st, "blocked", blocked]); if (!st.optional) { if (["gpt", "gls1", "gls2", "man1b", "man1a", "man2", "mgat1", "mgat2"].includes(st.id)) continue; } continue; }
      st.apply(s); log.push([st, "done"]);
    }
    return { s, log };
  }
  function nodes(s) {
    if (s.dol === 0) return {};
    const N = { 1: ["GlcNAc", POS[1], null, ""] };
    if (s.dol >= 2 || s.attached) N[2] = ["GlcNAc", POS[2], 1, "β4"];
    const manLink = { 3: [2, "β4"], 4: [3, "α3"], 7: [3, "α6"], 5: [4, "α2"], 6: [5, "α2"], 8: [7, "α3"], 9: [8, "α2"], 10: [7, "α6"], 11: [10, "α2"] };
    for (const k of s.man) N[k] = ["Man", POS[k], manLink[k][0], manLink[k][1]];
    if (s.glc >= 1) N[12] = ["Glc", POS[12], 6, "α3"]; if (s.glc >= 2) N[13] = ["Glc", POS[13], 12, "α3"]; if (s.glc >= 3) N[14] = ["Glc", POS[14], 13, "α2"];
    for (const a of s.gn) { N[a] = ["GlcNAc", [ANTX[a], 4], ANT[a], ANTLINK[a]]; if (s.gal.has(a)) N["g" + a] = ["Gal", [ANTX[a], 5], a, "β4"]; if (s.sia[a]) N["s" + a] = ["Neu5Ac", [ANTX[a], 6], "g" + a, s.sia[a]]; }
    if (s.fuc) N.F = ["Fuc", POS.F, 1, "α6"];
    return N;
  }
  function type(s) {
    if (!s.attached) return s.dol ? "precursor on dolichol (not on the protein yet)" : "no N-glycan";
    if (s.glc) return "oligomannose with glucoses (Glc" + s.glc + "Man" + s.man.size + "GlcNAc2)";
    if (!s.gn.size) return "oligomannose (Man" + s.man.size + "GlcNAc2)";
    if (s.man.has(8)) return "hybrid";
    const n = s.gn.size; return "complex, " + (n === 2 ? "biantennary" : n === 3 ? "triantennary" : "tetra-antennary");
  }
  // read-outs (Essentials ch. 9 and 48): Endo H cuts oligomannose and hybrid, not complex; L-PHA needs the Gal-capped β1-6 branch
  // (Galβ1-4GlcNAcβ1-6 together with Galβ1-4GlcNAcβ1-2 on the α1-6 Man); SNA reads α2-6 sialic acid; ConA reads oligomannose
  function readout(s) {
    const t = type(s);
    return { endoH: !s.attached ? "nothing to cut" : t.startsWith("complex") ? "resistant" : "sensitive (released)",
      lpha: s.gal.has(18) && s.gal.has(16), sna: Object.values(s.sia).includes("α6"), cona: s.attached && !s.gn.size };
  }
  // part 2: the Golgi assembly line. Each glycoprotein spends tau minutes in each of cis, medial and trans; an enzyme with activity
  // k (per minute) acts on an available site with probability 1 − exp(−k·tau). Enzymes act in the order of STEPS within a compartment.
  const COMP = { cis: ["man1a"], medial: ["mgat1", "man2", "mgat2", "mgat4", "mgat5", "fut8"], trans: ["b4galt", "st6"] };
  function golgi(K, tau, n = 2000, seed = 3, inhib = new Set()) {
    let r = seed >>> 0; const rnd = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; };
    const counts = new Map();
    for (let i = 0; i < n; i++) {
      // arriving from the ER as Man8GlcNAc2 (after glucosidases and ER α-mannosidase I)
      const s = fresh(); for (let j = 0; j < 5; j++) STEPS[j].apply(s); STEPS[5].apply(s); STEPS[6].apply(s); if (!inhib.has("kifunensine")) STEPS[7].apply(s);
      for (const c of ["cis", "medial", "trans"]) for (const id of COMP[c]) {
        const st = STEPS.find(x => x.id === id); if ((st.block || []).some(b => inhib.has(b))) continue;
        // antenna steps act per site: B4GALT and ST6GAL1 per antenna, others once
        if (id === "b4galt") { for (const a of s.gn) if (!s.gal.has(a) && rnd() < 1 - Math.exp(-K[id] * tau)) s.gal.add(a); continue; }
        if (id === "st6") { for (const a of s.gal) if (!s.sia[a] && rnd() < 1 - Math.exp(-K[id] * tau)) s.sia[a] = "α6"; continue; }
        if (st.can(s) && rnd() < 1 - Math.exp(-K[id] * tau)) st.apply(s);
      }
      const key = type(s) + (s.fuc ? ", core Fuc" : "") + (s.gn.size ? ", " + s.gal.size + " Gal, " + Object.keys(s.sia).length + " Sia" : "");
      const e = counts.get(key) || { n: 0, s }; e.n++; counts.set(key, e);
    }
    return [...counts.entries()].map(([k, v]) => ({ key: k, n: v.n, frac: v.n / n, s: v.s })).sort((a, b) => b.n - a.n);
  }
  const sequons = seq => { const out = []; for (let i = 0; i + 2 < seq.length; i++) if (seq[i] === "N" && seq[i + 1] !== "P" && (seq[i + 2] === "S" || seq[i + 2] === "T")) out.push(i + 1); return out; };
  return { STEPS, INHIB, run, nodes, type, readout, golgi, sequons, fresh };
})();
if (typeof module !== "undefined") module.exports = NG;

if (typeof OL !== "undefined") (() => {
  const h = OL.h, { sel, fmt } = OL.ui, K = OL.tablekit, E9 = "essentials4/ch09.txt", E55 = "essentials4/ch55.txt", E48 = "essentials4/ch48.txt";
  OL.page({ id: "g3", refs: ["essentials4/ch09.txt", "essentials4/ch55.txt", "essentials4/ch48.txt"], title: "G3 · N-glycosylation", sub: "build an N-glycan, block it with inhibitors, read it with lectins",
    blurb: "Follow one N-glycan from dolichol in the ER to a complex glycan at the cell surface, watching it grow in SNFG; block steps with tunicamycin, kifunensine or swainsonine and test the result with Endo H and lectins; run a Golgi assembly line that makes a mixture of glycoforms; find the glycosylation sites of your own receptors.",
    build: main => {
      const S = { step: 0, inhib: new Set(), ko: new Set(), K: { man1a: 1, mgat1: 1, man2: 1, mgat2: 1, mgat4: 0.3, mgat5: 0.3, fut8: 0.6, b4galt: 1, st6: 0.5 }, tau: 3, rec: 0, auto: false };
      const st = { step: 0, done: [false, false, false, false, false] };
      const cellCv = h("canvas", { width: "980", height: "430" }), glyCv = h("canvas", { width: "420", height: "430" }), golCv = h("canvas", { width: "980", height: "330" }), seqCv = h("canvas", { width: "980", height: "300" });
      const stepBox = h("div", { class: "card-step" }), readBox = h("div", { class: "card" }), recSel = h("div");
      let res = null, gol = null, anim = 0, t0 = 0, timer = 0;
      const COMPX = { "ER membrane, cytoplasmic side": 120, "ER membrane": 150, "ER lumen": 200, ER: 230, "cis-Golgi": 450, "medial-Golgi": 610, "trans-Golgi": 770 };
      function compute() { res = NG.run(S.inhib, S.ko, S.step); gol = NG.golgi(S.K, S.tau, 2000, 3, S.inhib); }
      // ------------------------------------------------ picture 1: the cell, where the glycan is now
      function drawCell() {
        const c = cellCv.getContext("2d"), W = 980, H = 430; c.clearRect(0, 0, W, H); c.fillStyle = "#fbfaf6"; c.fillRect(0, 0, W, H);
        // ER (folded membrane) and Golgi stacks, plasma membrane
        c.strokeStyle = "#7c9cbf"; c.lineWidth = 3; c.fillStyle = "rgba(124,156,191,0.12)";
        c.beginPath(); c.moveTo(60, 120); for (let x = 60; x <= 330; x += 6) c.lineTo(x, 120 + 22 * Math.sin(x / 18)); for (let x = 330; x >= 60; x -= 6) c.lineTo(x, 200 + 22 * Math.sin(x / 18)); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = "#1e3a5f"; c.font = "bold 13px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("endoplasmic reticulum", 195, 245); c.font = "11px -apple-system, sans-serif"; c.fillText("cytoplasmic side above, lumen inside", 195, 262);
        for (const [x, lab] of [[450, "cis"], [610, "medial"], [770, "trans"]]) { c.strokeStyle = "#c08a3e"; c.fillStyle = "rgba(192,138,62,0.15)"; c.lineWidth = 3; c.beginPath(); c.ellipse(x, 160, 62, 20, 0, 0, 2 * Math.PI); c.fill(); c.stroke(); c.fillStyle = "#7a4e12"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText(lab + "-Golgi", x, 196); }
        c.strokeStyle = "#475569"; c.lineWidth = 4; c.beginPath(); c.moveTo(880, 40); c.lineTo(880, 390); c.stroke(); c.fillStyle = "#334155"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText("cell surface", 925, 30);
        // arrows of the route
        c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(330, 160); c.lineTo(388, 160); c.moveTo(512, 160); c.lineTo(548, 160); c.moveTo(672, 160); c.lineTo(708, 160); c.moveTo(832, 160); c.lineTo(875, 160); c.stroke(); c.setLineDash([]);
        // the current step and where it happens
        const last = [...res.log].reverse().find(x => x[1] !== "skip");
        const where = last ? last[0].where : "ER membrane, cytoplasmic side", x = res.s.attached && S.step >= NG.STEPS.length ? 905 : COMPX[where] || 150;
        c.fillStyle = "#fbbf24"; c.beginPath(); c.arc(x, 160, 9 + 3 * Math.sin(performance.now() / 200), 0, 2 * Math.PI); c.fill();
        // enzyme labels with blocked marks
        c.textAlign = "left"; c.font = "11px -apple-system, sans-serif";
        NG.STEPS.forEach((stp, i) => { const yy = 290 + (i % 6) * 21, xx = 40 + Math.floor(i / 6) * 300; const lg = res.log.find(l => l[0] === stp); const state = lg ? lg[1] : "pending";
          c.fillStyle = state === "done" ? "#16a34a" : state === "blocked" ? "#dc2626" : i === S.step ? "#b45309" : "#94a3b8"; c.fillText(`${state === "done" ? "✓" : state === "blocked" ? "✗" : i === S.step ? "▶" : "·"} ${stp.enzyme}${state === "blocked" ? " (blocked: " + lg[2] + ")" : ""}`, xx, yy); });
        const cur = NG.STEPS[Math.min(S.step, NG.STEPS.length - 1)];
        OL.ov.draw(c, W - 10, H - 8, [{ tpl: "{now}: " + (S.step < NG.STEPS.length ? cur.what : "the glycoprotein is at the cell surface"), syms: { now: { t: S.step < NG.STEPS.length ? "next" : "done", c: "#b45309", to: [x, 160] } } }, { tpl: "glycan now: " + NG.type(res.s), syms: {} }], { anchor: "br", size: 12, dark: false });
      }
      // ------------------------------------------------ picture 2: the glycan in SNFG
      function drawGlycan() {
        const c = glyCv.getContext("2d"), W = 420, H = 430; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        const N = NG.nodes(res.s);
        // the protein backbone with Asn (or dolichol)
        c.fillStyle = res.s.attached ? "#cbd5e1" : "#fde68a"; c.fillRect(60, 384, 300, 14); c.fillStyle = "#334155"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "center";
        c.fillText(res.s.attached ? "protein · Asn of N-X-S/T" : res.s.dol ? "dolichol-PP in the ER membrane" : "dolichol-P (nothing yet)", 210, 414);
        if (Object.keys(N).length) { SNFG.tree(c, N, 210, 360, 38, 22, { fs: 10 }); c.strokeStyle = "#111"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(210, 371); c.lineTo(210, 384); c.stroke(); }
        SNFG.legend(c, 10, 20, ["GlcNAc", "Man", "Glc", "Gal", "Neu5Ac", "Fuc"], 12);
        c.fillStyle = "#111827"; c.font = "bold 13px -apple-system, sans-serif"; c.textAlign = "right"; c.fillText(NG.type(res.s), W - 10, 22);
        const count = Object.keys(N).length; c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#64748b"; c.fillText(count + " sugars", W - 10, 38);
      }
      function drawRead() {
        const r = NG.readout(res.s), done = S.step >= NG.STEPS.length;
        readBox.innerHTML = ""; readBox.append(h("b", {}, done ? "Test the glycan at the surface:" : "Tests (run the pathway to the end first):"),
          h("table", { class: "plan" }, h("tr", {}, h("th", {}, "test"), h("th", {}, "result"), h("th", {}, "why")),
            h("tr", {}, h("td", {}, "Endo H"), h("td", {}, done ? r.endoH : "…"), h("td", {}, "cuts oligomannose and hybrid N-glycans, not complex ones")),
            h("tr", {}, h("td", {}, "ConA"), h("td", {}, done ? (r.cona ? "binds" : "weak or none") : "…"), h("td", {}, "reads oligomannose N-glycans")),
            h("tr", {}, h("td", {}, "L-PHA"), h("td", {}, done ? (r.lpha ? "binds" : "no") : "…"), h("td", {}, "needs the galactosylated β1-6 branch made by MGAT5")),
            h("tr", {}, h("td", {}, "SNA"), h("td", {}, done ? (r.sna ? "binds" : "no") : "…"), h("td", {}, "reads α2-6-linked sialic acid (made by ST6GAL1)"))));
      }
      // ------------------------------------------------ picture 3: the Golgi assembly line (glycoform mixture)
      function drawGolgi() {
        const c = golCv.getContext("2d"), W = 980, H = 330; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        const top = gol.slice(0, 6), bw = 150, x0 = 30;
        c.fillStyle = "#111827"; c.font = "bold 13px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(`2000 copies of one glycoprotein after the Golgi (${S.tau} min per compartment): the six most common glycoforms`, 12, 18);
        top.forEach((g, i) => {
          const x = x0 + i * (bw + 10), bh = 150 * g.frac;
          c.fillStyle = "#e0e7ff"; c.fillRect(x, 300 - bh, bw, bh); c.strokeStyle = "#6366f1"; c.strokeRect(x, 300 - bh, bw, bh);
          c.fillStyle = "#1e1b4b"; c.font = "bold 13px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(fmt(100 * g.frac, 1) + " %", x + bw / 2, 296 - bh);
          const N = NG.nodes(g.s); SNFG.tree(c, N, x + bw / 2, 128, 15, 10, { labels: false, bondW: 1 });
          c.fillStyle = "#475569"; c.font = "10px -apple-system, sans-serif"; const words = g.key.split(", "); words.forEach((w, j) => c.fillText(w, x + bw / 2, 150 + j * 12));
        });
        c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(`${gol.length} different glycoforms in total; one protein, one site, many glycans`, 12, H - 6);
        const g0 = top[0];
        OL.ov.draw(c, W - 8, 26, [{ tpl: "P(an enzyme acts) = 1 − e^(−{k}·{tau})", syms: { k: { t: "k", c: "#6366f1" }, tau: { t: "τ = " + fmt(S.tau, 1) + " min", c: "#b45309" } } }, { tpl: "most common: " + g0.key + " (" + fmt(100 * g0.frac, 1) + " %)", syms: {} }], { anchor: "tr", size: 12, dark: false });
      }
      // ------------------------------------------------ picture 4: sequons in a real receptor
      function drawSeq() {
        const c = seqCv.getContext("2d"), W = 980, H = 300, R = RECEPTORS[S.rec], L = R.seq.length; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        const X = i => 40 + (W - 80) * (i - 1) / (L - 1), y = 120;
        // topology track
        for (const [type, desc, a, b] of R.topo) { if (type === "Chain") continue; c.fillStyle = type === "Signal" ? "#fde68a" : type === "Transmembrane" ? "#94a3b8" : /Extracellular/.test(desc) ? "#bfdbfe" : "#fecaca"; c.fillRect(X(a), y - 10, Math.max(2, X(b) - X(a)), 20); }
        c.strokeStyle = "#334155"; c.strokeRect(40, y - 10, W - 80, 20);
        const sq = NG.sequons(R.seq), ann = new Set(R.nsites);
        for (const p of sq) { c.fillStyle = ann.has(p) ? "#0072BC" : "#ffffff"; c.strokeStyle = "#0072BC"; c.lineWidth = 1.5; c.fillRect(X(p) - 4, y - 34, 8, 8); c.strokeRect(X(p) - 4, y - 34, 8, 8); c.beginPath(); c.moveTo(X(p), y - 26); c.lineTo(X(p), y - 10); c.stroke(); }
        for (const p of R.osites) { c.fillStyle = "#FFD400"; c.strokeStyle = "#000"; c.lineWidth = 1; c.fillRect(X(p) - 3, y + 14, 6, 6); c.strokeRect(X(p) - 3, y + 14, 6, 6); }
        c.fillStyle = "#111827"; c.font = "bold 13px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(`${R.gene} · ${R.name} · ${L} amino acids`, 40, 30);
        c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#334155";
        const lg = [["#fde68a", "signal peptide"], ["#bfdbfe", "extracellular"], ["#94a3b8", "membrane"], ["#fecaca", "cytoplasmic"]]; lg.forEach(([col, t], i) => { c.fillStyle = col; c.fillRect(40 + i * 130, y + 40, 12, 12); c.fillStyle = "#334155"; c.fillText(t, 58 + i * 130, y + 50); });
        c.fillStyle = "#0072BC"; c.fillRect(560, y + 40, 10, 10); c.fillStyle = "#334155"; c.fillText("sequon used (UniProt)", 575, y + 50); c.strokeStyle = "#0072BC"; c.strokeRect(720, y + 40, 10, 10); c.fillText("sequon not annotated", 735, y + 50);
        if (R.osites.length) { c.fillStyle = "#FFD400"; c.fillRect(560, y + 62, 10, 10); c.fillStyle = "#334155"; c.fillText("O-GalNAc site (UniProt)", 575, y + 72); }
        const extra = sq.filter(p => !ann.has(p)).length;
        OL.ov.draw(c, W - 10, H - 8, [{ tpl: "{s}: N-X-S/T, X not Pro → " + sq.length + " found, " + sq.filter(p => ann.has(p)).length + " annotated as glycosylated", syms: { s: { t: "sequons", c: "#0072BC", to: sq.length ? [X(sq[0]), y - 30] : undefined } } }, { tpl: extra ? `${extra} sequon${extra > 1 ? "s are" : " is"} not annotated: a sequon is needed, but not every sequon is used` : "every sequon is annotated as used", syms: {} }], { anchor: "br", size: 12, dark: false });
      }
      const drawAll = () => { drawCell(); drawGlycan(); drawRead(); drawGolgi(); drawSeq(); };
      // ------------------------------------------------ steps
      const steps = [
        { title: "Step 1: build the precursor and put it on the protein", guide: { what: "N-glycans start on a lipid, dolichol, in the ER membrane, not on the protein.", why: "The cell builds the 14-sugar precursor Glc3Man9GlcNAc2 first (half on the cytoplasmic side, then flipped into the lumen) and the oligosaccharyltransferase moves it in one piece onto Asn in N-X-S/T of the new protein.", doit: "Press <b>next step</b> five times (or <b>play</b>) and watch the glycan grow in picture 2.", see: "14 sugars on the protein: two GlcNAc, nine Man, three Glc." }, ok: () => res.s.attached },
        { title: "Step 2: trim, fold, and get to the Golgi", guide: { what: "Glucosidases remove the three Glc; calnexin and calreticulin hold the protein while it folds; mannosidases trim the Man.", why: "The Glc residues are a folding tag: UGGT puts one back on a misfolded protein so the lectins hold it again. Only folded proteins go on to the Golgi, where trimming reaches Man5GlcNAc2.", doit: "Continue to Man5GlcNAc2 (after Golgi α-mannosidase I).", see: "Man5GlcNAc2 in picture 2; Endo H would still cut it." }, ok: () => res.s.attached && res.s.man.size === 5 && !res.s.gn.size },
        { title: "Step 3: branch, cap, and test it", guide: { what: "MGAT1 starts the first branch; α-mannosidase II and MGAT2 make a biantennary complex glycan; MGAT4 and MGAT5 add more branches; galactose and sialic acid cap them.", why: "Branching decides which lectins can read the glycan: L-PHA needs the galactosylated β1-6 branch from MGAT5, SNA needs α2-6 sialic acid, and complex glycans become resistant to Endo H.", doit: "Run to the end and read the test table.", see: "A complex, Endo H-resistant glycan that binds L-PHA and SNA." }, ok: () => S.step >= NG.STEPS.length && NG.type(res.s).startsWith("complex") },
        { title: "Step 4: the inhibitor experiment", guide: { what: "Classic drugs block single steps: tunicamycin the first, castanospermine the glucosidases, kifunensine α-mannosidase I, swainsonine α-mannosidase II.", why: "Each drug stops the glycan at its own stage, so the surface test pattern tells you which step was blocked; swainsonine, for example, gives hybrid chains “at the expense of complex oligosaccharides”.", doit: "Tick <b>swainsonine</b>, run to the end, and predict the Endo H and L-PHA results before you look. Then try kifunensine and tunicamycin.", see: "Swainsonine: hybrid, Endo H-sensitive, no L-PHA." }, ok: () => S.inhib.has("swainsonine") && S.step >= NG.STEPS.length },
        { title: "Step 5: one protein, many glycoforms; and your receptors", guide: { what: "In a real Golgi every copy of the protein spends a limited time with each enzyme, so not every step finishes.", why: "That is why one site carries a mixture of glycoforms, and why changing one enzyme's level (for example MGAT5 in a T cell) shifts the whole mixture.", doit: "In picture 3 raise MGAT5 and shorten the time per compartment; then choose CD45 or CD43 in picture 4 and answer the card.", see: "The mixture shifts; CD45 has many N-glycan sequons, CD43 mostly O-glycan sites." }, ok: () => fb.list.seq && fb.list.seq.asked.sequ && fb.list.seq.asked.sequ.shown },
      ];
      const g = OL.formulas.chips(steps, st, k => { st.step = k; update(); });
      const fb = OL.formulas.boards({ colors: {}, onLight: () => {}, onPick: () => {}, onChange: () => update() }, { path: ["prec", "trim", "branch"], inh: ["drugs", "reads"], seq: ["sequ", "mix"] });
      function cards() {
        const R = RECEPTORS[S.rec], sq = NG.sequons(R.seq);
        return [
          { id: "prec", steps: [0], title: "The precursor", lhs: "p", rhs: "Glc<sub>3</sub>Man<sub>9</sub>GlcNAc<sub>2</sub>-PP-dolichol → Asn of N-X-S/T", terms: { p: { sym: "precursor" } }, result: res.s.attached ? "on the protein" : "being built",
            quotes: [{ src: "essentials4/ch09.txt", text: "The 14-sugar oligosaccharide is transferred to the Asn side chain within the sequon N-X-S/T by an oligosaccharyltransferase complex (OST) of 8-9 transmembrane proteins.", cite: "Essentials ch. 9" }, { src: "essentials4/ch09.txt", text: "A second GlcNAc and five Man residues are subsequently transferred from UDP-GlcNAc and GDP-Man, respectively, to generate Man5GlcNAc2-P-P-Dol on the cytoplasmic side of the ER membrane (Figure ).", cite: "Essentials ch. 9" }] },
          { id: "trim", steps: [1], title: "Glucose trimming and folding", lhs: "t", rhs: "glucosidase I, II; calnexin/calreticulin; UGGT", terms: { t: { sym: "quality control" } }, result: NG.type(res.s),
            quotes: [{ src: "essentials4/ch09.txt", text: "Both glucosidases function in the lumen of the ER, with α-glucosidase I acting specifically on the terminal α1–2Glc and α-glucosidase II sequentially removing the two inner α1–3Glc residues.", cite: "Essentials ch. 9" }, { src: "essentials4/ch09.txt", text: "These reactions are intimately associated with the folding of the glycoprotein assisted by the lectins calnexin and calreticulin and the UDP-glucose:glycoprotein glucosyltransferase (UGGT), which together determine whether the glycoprotein with Man9GlcNAc2 continues to the Golgi or is degraded (Chapter 39).", cite: "Essentials ch. 9" }] },
          { id: "branch", steps: [2], title: "Branching", lhs: "b", rhs: "MGAT1 → α-mannosidase II → MGAT2 → MGAT4, MGAT5", terms: { b: { sym: "antennae" } }, result: res.s.gn.size ? `${res.s.gn.size} antennae` : "none yet",
            quotes: [{ src: "essentials4/ch09.txt", text: "The action of MGAT1 on Man5GlcNAc2 in the medial-Golgi initiates the first branch of a complex or hybrid N-glycan.", cite: "Essentials ch. 9" }, { src: "essentials4/ch09.txt", text: "Additional branches can be initiated at C-4 of the core α1-3Man by GlcNAc-TIV (MGAT4A, MGAT4B, MGAT4C) and at C-6 of the core α1-6Man by GlcNAc-TV (MGAT5) to yield tri- and tetra-antennary N-glycans (Figure ).", cite: "Essentials ch. 9" }] },
          { id: "drugs", steps: [3], title: "What each inhibitor blocks", lhs: "d", rhs: "tunicamycin · castanospermine · kifunensine · swainsonine", terms: { d: { sym: "drug" } }, result: S.inhib.size ? [...S.inhib].map(x => NG.INHIB[x]).join(", ") + " → " + NG.type(res.s) : "none chosen",
            quotes: [{ src: "essentials4/ch55.txt", text: "Tunicamycin inhibits N-glycosylation in eukaryotes by blocking the transfer of N-acetylglucosamine-1-phosphate (GlcNAc-1-P) from UDP-GlcNAc to dolichol-P (catalyzed by GlcNAc phosphotransferase; GPT), thereby decreasing the formation of dolichol-PP-GlcNAc (Chapter 9).", cite: "Essentials ch. 55" }, { src: "essentials4/ch55.txt", text: "Swainsonine inhibits α-mannosidase II, causing accumulation of paucimannose oligosaccharides (Man4GlcNAc2 and Man5GlcNAc2) and hybrid-type chains at the expense of complex oligosaccharides.", cite: "Essentials ch. 55" }, { src: "essentials4/ch55.txt", text: "Other mannosidase inhibitors include deoxymannojirimycin and kifunensin, which selectively inhibit α-mannosidase I.", cite: "Essentials ch. 55" }] },
          { id: "reads", steps: [2, 3], title: "Reading the result: Endo H and lectins", lhs: "r", rhs: "Endo H · ConA · L-PHA · SNA", terms: { r: { sym: "read-out" } }, result: S.step >= NG.STEPS.length ? `Endo H ${NG.readout(res.s).endoH}` : "run to the end",
            quotes: [{ src: "essentials4/ch09.txt", text: "Endoglycosidase H releases oligomannose and hybrid N-glycans, but not complex N-glycans.", cite: "Essentials ch. 9" }, { src: "essentials4/ch48.txt", text: "L-PHA binds to certain branched, complex-type N-glycans containing the pentasaccharide sequence Galβ1-4GlcNAcβ1-2(Galβ1-4GlcNAcβ1-6)Manα1-R (the so-called “2-6-branch”), as shown in the boxed portion of the glycan in Figure .", cite: "Essentials ch. 48" }] },
          { id: "sequ", steps: [4], title: "Sequons in " + R.gene, lhs: "s", rhs: "N-X-S/T with X not Pro", terms: { s: { sym: "sequons" } }, result: `${sq.length} sequons; ${sq.filter(p => R.nsites.includes(p)).length} annotated as glycosylated`,
            ask: { label: "how many sequons does CD45 (PTPRC) have that UniProt does not annotate as glycosylated? Choose CD45 in picture 4 and count", answer: (() => { const r = RECEPTORS.find(x => x.gene === "PTPRC"); const q = NG.sequons(r.seq); return q.filter(p => !r.nsites.includes(p)).length; })(), unit: "", tol: 0.01 } },
          { id: "mix", steps: [4], title: "Why one protein carries many glycoforms", lhs: "P", rhs: "1 − e<sup>−{k}·{tau}</sup>", terms: { P: { sym: "P(acts)" }, k: { sym: "k", val: "set per enzyme", how: "enzyme activity (an assumption, per minute)" }, tau: { sym: "τ", val: `${S.tau} min`, how: "time in each Golgi compartment (an assumption)" } }, result: `${gol.length} glycoforms; the most common ${fmt(100 * gol[0].frac, 1)} %`, sim: { what: "limit check: with very fast enzymes every copy ends as", val: NG.golgi({ man1a: 99, mgat1: 99, man2: 99, mgat2: 99, mgat4: 99, mgat5: 99, fut8: 99, b4galt: 99, st6: 99 }, 5, 50)[0].key, agree: null } },
        ];
      }
      // ------------------------------------------------ page
      const inhibBox = h("div", { class: "controls" }), koBox = h("div", { class: "controls" });
      const KOS = ["MGAT1", "MGAT2", "MGAT4", "MGAT5", "FUT8", "B4GALT", "ST6GAL1"];
      function renderBoxes() {
        inhibBox.innerHTML = ""; inhibBox.append(h("b", {}, "inhibitors: "), ...Object.entries(NG.INHIB).map(([k, t]) => h("label", {}, h("input", { type: "checkbox", ...(S.inhib.has(k) ? { checked: "" } : {}), onchange: e => { e.target.checked ? S.inhib.add(k) : S.inhib.delete(k); update(); } }), " " + t + "  ")));
        koBox.innerHTML = ""; koBox.append(h("b", {}, "knockouts: "), ...KOS.map(k => h("label", {}, h("input", { type: "checkbox", ...(S.ko.has(k) ? { checked: "" } : {}), onchange: e => { e.target.checked ? S.ko.add(k) : S.ko.delete(k); update(); } }), " " + k + "  ")), h("span", { class: "note" }, " · or click an enzyme in picture 1 to block it"));
      }
      // click an enzyme in the list under the cell to knock it out (or to add the drug that blocks it)
      cellCv.addEventListener("mousedown", e => { const r = cellCv.getBoundingClientRect(), x = (e.clientX - r.left) * 980 / r.width, y = (e.clientY - r.top) * 430 / r.height;
        NG.STEPS.forEach((stp, i) => { const xx = 40 + Math.floor(i / 6) * 300, yy = 290 + (i % 6) * 21; if (x >= xx && x <= xx + 290 && y >= yy - 14 && y <= yy + 5) {
          if (stp.ko) { S.ko.has(stp.ko) ? S.ko.delete(stp.ko) : S.ko.add(stp.ko); } else if (stp.block) { const d = stp.block[0]; S.inhib.has(d) ? S.inhib.delete(d) : S.inhib.add(d); } update(); } }); });
      cellCv.style.cursor = "pointer";
      const playBtn = h("button", { class: "btn", onclick: () => { S.auto = !S.auto; playBtn.textContent = S.auto ? "❚❚ pause" : "▶ play"; if (S.auto && S.step >= NG.STEPS.length) S.step = 0; } }, "▶ play");
      const ctrl = h("div", { class: "controls" }, h("button", { class: "btn", onclick: () => { S.step = Math.max(0, S.step - 1); update(); } }, "◀ back"), h("button", { class: "btn", onclick: () => { S.step = Math.min(NG.STEPS.length, S.step + 1); update(); } }, "next step ▶"), playBtn, h("button", { class: "btn", onclick: () => { S.step = NG.STEPS.length; update(); } }, "run to the end"), h("button", { class: "btn", onclick: () => { S.step = 0; update(); } }, "↺ start again"));
      const kSliders = h("div", { class: "partsgrid" }, ...[["mgat4", "MGAT4 activity"], ["mgat5", "MGAT5 activity"], ["fut8", "FUT8 activity"], ["b4galt", "B4GALT activity"], ["st6", "ST6GAL1 activity"]].map(([k, lab]) => OL.slider(lab, 0, 3, 0.05, S.K[k], v => { S.K[k] = v; update(); }, { fmt: v => v.toFixed(2) + " /min" })), OL.slider("time per compartment", 0.1, 20, 0, S.tau, v => { S.tau = v; update(); }, { log: true, fmt: v => v.toFixed(1) + " min" }));
      recSel.append(h("label", {}, "receptor: ", sel(RECEPTORS.map((r, i) => [i, `${r.gene} (${r.name})`]), S.rec, v => { S.rec = +v; update(); })));
      const PN = OL.formulas.panel;
      main.append(h("h1", {}, "G3 · N-glycosylation: from dolichol to the cell surface"),
        h("p", {}, "Most proteins on your T cells carry N-glycans; this module builds one, sugar by sugar, in the order the cell does, and lets you break the pathway like a cell biologist."),
        h("p", {}, "It follows Essentials of Glycobiology chapter 9 (N-glycans), 39 (quality control), 55 (inhibitors) and 48 (lectins); the receptor sequences come from UniProt."),
        h("div", { class: "tblbar" }, g), stepBox,
        h("div", { class: "card" }, ctrl, inhibBox, koBox),
        PN("1 · The pathway in the cell", "Where the glycan is now (yellow dot), which enzymes have acted (green), and which were blocked (red); right: the glycan in SNFG.", [cellCv, h("div", { class: "row" }, glyCv, readBox)], fb.el("path")),
        PN("2 · Inhibitors and read-outs", "What each drug blocks, and how Endo H and lectins report the stage the glycan reached.", [h("p", { class: "note" }, "Use the inhibitor and knockout boxes above, run to the end, and compare the test table.")], fb.el("inh")),
        PN("3 · The Golgi assembly line", "Many copies of the same glycoprotein, each processed by chance: the mixture of glycoforms that leaves the Golgi.", [golCv, kSliders], fb.el("seq")),
        PN("4 · Sequons in your receptors", "N-X-S/T (X not Pro) along the real sequence, against the sites UniProt annotates as glycosylated.", [recSel, seqCv], h("div")),
        OL.caseBox("a misfolded receptor", "A cell line expresses a receptor that misfolds. Its N-glycans stay Endo H-sensitive, and the receptor never reaches the surface.", "Using picture 1, at which stage is the glycan held, and which proteins hold it?",
          "In the ER, before the Golgi: calnexin and calreticulin bind the monoglucosylated glycan, and UGGT re-adds a glucose to misfolded proteins so they are held again; proteins that never fold are degraded instead of moving on to the Golgi, so their glycans are never processed to the Endo H-resistant complex form.", "Essentials ch. 9 and 39 (the quotes in the cards)."),
        OL.yourWords([["Why does swainsonine give Endo H-sensitive glycans on the cell surface?", "It blocks α-mannosidase II, so the glycan stops as a hybrid (GlcNAcMan5GlcNAc2 plus caps); Endo H cuts hybrid and oligomannose N-glycans, so the surface glycans stay sensitive."], ["A sequon is necessary but not sufficient. Explain with CD45.", "N-glycans are only added at N-X-S/T (X not Pro), but OST does not use every sequon: folding, the position in the protein and accessibility decide. CD45 has more sequons than sites annotated as glycosylated."]]));
      function update() { compute(); renderBoxes(); if (steps[st.step].ok()) st.done[st.step] = true; K.stepCard(stepBox, steps, st, update); g.update(); fb.render(cards()); drawAll(); }
      const tick = now => { if (S.auto && now - t0 > 900) { t0 = now; if (S.step < NG.STEPS.length) { S.step++; update(); } else { S.auto = false; playBtn.textContent = "▶ play"; } } drawCell(); anim = requestAnimationFrame(tick); };
      update(); anim = requestAnimationFrame(tick); OL.cleanup.push(() => cancelAnimationFrame(anim));
      OL.test = { S, st, steps, update, get res() { return res; }, get gol() { return gol; } };
    } });
})();
