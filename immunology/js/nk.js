// Immunology Lab, module I9: the NK cell's decision ( Rosenstock and Kaufmann 2021; van Houtum et al. 2021).
// Model: the NK cell adds activating input A (activating ligands on the target, read by activating receptors) and subtracts
// inhibitory input: HLA class I read by inhibitory receptors (weight w_H) and sialic acids read by the ITIM-bearing Siglec-7 and
// Siglec-9 (weight w_S times the Siglec level). It kills when A − w_H·HLA − w_S·Siglec·Sia exceeds a threshold θ.
// The weights, threshold and levels are assumptions chosen to show the logic; the receptors and their roles are from the papers.
const NKM = (() => {
  const W = { wH: 1.0, wS: 0.8, theta: 0.3 };
  const net = (T, siglec, P = W) => T.act - P.wH * T.hla - P.wS * siglec * T.sia;
  const kills = (T, siglec, P = W) => net(T, siglec, P) > P.theta;
  const PRESETS = {
    healthy: { name: "a healthy cell", act: 0.3, hla: 1.0, sia: 0.5 },
    virus: { name: "a virus-infected cell that lost HLA class I", act: 0.9, hla: 0.15, sia: 0.5 },
    tumour: { name: "a tumour cell that lost HLA class I", act: 1.0, hla: 0.1, sia: 0.6 },
    hypersia: { name: "a hypersialylated tumour cell", act: 1.0, hla: 0.1, sia: 1.6 } };
  return { W, net, kills, PRESETS };
})();
if (typeof module !== "undefined") module.exports = NKM;

if (typeof OL !== "undefined") (() => {
  const h = OL.h, { sel, fmt } = OL.ui, K = OL.tablekit, RK = "rosenstock2021.txt", VH = "vanhoutum2021.txt";
  OL.page({ id: "i9", refs: ["rosenstock2021.txt"], title: "I9 · The NK cell's decision", sub: "activating against inhibitory signals; sialic acids and Siglec-7/9",
    blurb: "Put an NK cell against a healthy cell, a virus-infected cell, a tumour that lost HLA class I and a hypersialylated tumour. Watch it add up activating and inhibitory signals, kill or spare, and then rescue the killing by removing sialic acids or blocking Siglecs.",
    build: main => {
      const S = { target: "healthy", act: 0.3, hla: 1.0, sia: 0.5, siglec: 1, sialidase: false, seen: new Set() };
      const st = { step: 0, done: [false, false, false, false] };
      const synCv = h("canvas", { width: "980", height: "380" }), sumCv = h("canvas", { width: "560", height: "300" }), mapCv = h("canvas", { width: "400", height: "300" }), assayCv = h("canvas", { width: "980", height: "300" });
      const assay = { on: false, t0: 0, last: 0, tmin: 0, cells: [], ref: [], series: [] };
      let actSl = null, hlaSl = null, siaSl = null;
      const stepBox = h("div", { class: "card-step" });
      let o = null, anim = 0, kt = 0;
      function physics() {
        const T = { act: S.act, hla: S.hla, sia: S.sialidase ? S.sia * 0.1 : S.sia };
        const n = NKM.net(T, S.siglec), kill = n > NKM.W.theta;
        S.seen.add(S.target + (S.sialidase ? "+sialidase" : "") + (S.siglec < 0.5 ? "+block" : "") + (kill ? ":kill" : ":spare"));
        return { T, n, kill, inh: NKM.W.wH * T.hla, sinh: NKM.W.wS * S.siglec * T.sia };
      }
      function drawSyn(now) {
        const c = synCv.getContext("2d"), W = 980, H = 380; c.clearRect(0, 0, W, H); c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
        // NK cell (left) and target (right), touching at the synapse
        const killing = o.kill, ph = (now / 1200) % 1;
        c.fillStyle = "#dbeafe"; c.beginPath(); c.ellipse(260, 190, 210, 150, 0, 0, 2 * Math.PI); c.fill(); c.strokeStyle = "#2563eb"; c.lineWidth = 3; c.stroke();
        const shrink = killing ? Math.max(0.75, 1 - 0.25 * ph) : 1;
        c.fillStyle = killing ? `rgba(254,202,202,${1 - 0.4 * ph})` : "#fef3c7"; c.beginPath(); c.ellipse(700, 190, 210 * shrink, 150 * shrink, 0, 0, 2 * Math.PI); c.fill(); c.strokeStyle = killing ? "#dc2626" : "#d97706"; c.stroke();
        c.fillStyle = "#1e3a8a"; c.font = "bold 14px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("NK cell", 180, 70); c.fillStyle = "#92400e"; c.fillText(NKM.PRESETS[S.target].name + (S.sialidase ? " (sialidase-treated)" : ""), 720, 30);
        // receptor-ligand pairs along the synapse x ≈ 470-490
        const pairs = [];
        const nAct = Math.round(6 * S.act), nH = Math.round(6 * S.hla), nS = Math.round(6 * o.T.sia);
        for (let i = 0; i < nAct; i++) pairs.push(["act", i]); for (let i = 0; i < nH; i++) pairs.push(["hla", i]); for (let i = 0; i < nS; i++) pairs.push(["sia", i]);
        pairs.forEach(([t], k) => { const y = 70 + (k + 0.5) * 240 / Math.max(1, pairs.length);
          c.strokeStyle = t === "act" ? "#16a34a" : t === "hla" ? "#7c3aed" : "#a54399"; c.lineWidth = 3; c.beginPath(); c.moveTo(455, y); c.lineTo(478, y); c.stroke();
          if (t === "sia") { if (S.siglec > 0.4) { c.fillStyle = "#475569"; c.fillRect(448, y - 4, 8, 8); } SNFG.symbol(c, 488, y, "Neu5Ac", 11); }
          else { c.fillStyle = t === "act" ? "#16a34a" : "#7c3aed"; c.beginPath(); c.arc(486, y, 5, 0, 2 * Math.PI); c.fill(); } });
        // granules travelling when killing
        if (killing) for (let i = 0; i < 6; i++) { const x = 300 + ((ph + i / 6) % 1) * 170, y = 150 + 15 * Math.sin(i * 1.7); c.fillStyle = "#dc2626"; c.beginPath(); c.arc(x, y, 6, 0, 2 * Math.PI); c.fill(); }
        c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; [["#16a34a", "activating ligand + receptor"], ["#7c3aed", "HLA class I + inhibitory receptor"], ["#a54399", "sialic acid + Siglec-7/9 (grey: Siglec)"]].forEach(([col, t], i) => { c.fillStyle = col; c.fillRect(20, H - 64 + i * 18, 12, 10); c.fillStyle = "#334155"; c.fillText(t, 38, H - 55 + i * 18); });
        c.fillStyle = killing ? "#b91c1c" : "#15803d"; c.font = "bold 22px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(killing ? "KILL" : "SPARE", 700, 200);
        OL.ov.draw(c, W - 8, H - 8, [{ tpl: "{n} = A − w_H·HLA − w_S·Siglec·Sia = " + fmt(o.n, 2) + (killing ? " > θ" : " ≤ θ") + " (θ = " + NKM.W.theta + ")", syms: { n: { t: "net signal", c: killing ? "#b91c1c" : "#15803d", to: [470, 190] } } }], { anchor: "br", size: 12, dark: false });
      }
      function drawSum() {
        const c = sumCv.getContext("2d"), W = 560, H = 300, l = 40, r = W - 20, z = 150, s = 70; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        c.strokeStyle = "#cbd5e1"; c.beginPath(); c.moveTo(l, z); c.lineTo(r, z); c.stroke();
        const bars = [["activating", S.act, "#16a34a"], ["HLA class I", -o.inh, "#7c3aed"], ["sialic acid via Siglec", -o.sinh, "#a54399"], ["net", o.n, o.kill ? "#b91c1c" : "#15803d"]];
        bars.forEach(([lab, v, col], i) => { const x = l + 20 + i * 125; c.fillStyle = col; c.fillRect(x, v >= 0 ? z - v * s : z, 70, Math.abs(v) * s); c.fillStyle = "#111827"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText((v >= 0 ? "+" : "") + fmt(v, 2), x + 35, v >= 0 ? z - v * s - 6 : z + Math.abs(v) * s + 14); c.font = "11px -apple-system, sans-serif"; c.fillText(lab, x + 35, H - 8); });
        c.strokeStyle = "#111"; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(l, z - NKM.W.theta * s); c.lineTo(r, z - NKM.W.theta * s); c.stroke(); c.setLineDash([]); c.fillStyle = "#111"; c.textAlign = "left"; c.fillText("threshold θ", r - 80, z - NKM.W.theta * s - 4);
        c.fillStyle = "#111827"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText("the NK cell's sum", 8, 16);
      }
      function drawMap() {
        const c = mapCv.getContext("2d"), W = 400, H = 300, l = 46, bb = H - 36, t = 30, r = W - 10; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, bb, t, r, "sialic acid on the target", "HLA class I on the target");
        for (let i = 0; i < 40; i++) for (let j = 0; j < 30; j++) { const sia = 2 * i / 39, hla = 1.2 * (1 - j / 29); const k = NKM.kills({ act: S.act, hla, sia: S.sialidase ? sia * 0.1 : sia }, S.siglec); c.fillStyle = k ? "rgba(220,38,38,0.35)" : "rgba(22,163,74,0.25)"; c.fillRect(l + (r - l) * i / 40, t + (bb - t) * j / 30, (r - l) / 40 + 0.5, (bb - t) / 30 + 0.5); }
        const X = sia => l + (r - l) * sia / 2, Y = hla => t + (bb - t) * (1 - hla / 1.2);
        c.fillStyle = "#111"; c.beginPath(); c.arc(X(S.sia), Y(S.hla), 6, 0, 2 * Math.PI); c.fill();
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (const v of [0, 1, 2]) c.fillText(String(v), X(v), bb + 12); c.textAlign = "right"; for (const v of [0, 0.6, 1.2]) c.fillText(String(v), l - 4, Y(v) + 4);
        c.textAlign = "left"; c.fillStyle = "#111827"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText("red = killed, green = spared (at this activating input)", 8, 16);
      }
      const drawAll = () => { drawSyn(performance.now()); drawSum(); drawMap(); };
      const has = k => [...S.seen].some(x => x.startsWith(k));
      const steps = [
        { title: "Step 1: a healthy cell is spared", guide: { what: "NK cells do not recognize one antigen; they read many activating and inhibitory ligands at once.", why: "A healthy cell shows plenty of HLA class I and sialic acids, both read by inhibitory receptors, so the sum stays below the threshold.", doit: "Keep the healthy cell and read the sum in picture 2.", see: "SPARE: the purple and magenta bars outweigh the green one." }, ok: () => has("healthy:spare") },
        { title: "Step 2: losing HLA class I", guide: { what: "Virus-infected and tumour cells often lose HLA class I.", why: "The inhibitory input drops, and with stress ligands up the net signal crosses the threshold.", doit: "Choose the virus-infected cell, then the tumour that lost HLA class I.", see: "KILL: granules travel into the target." }, ok: () => has("virus") && has("tumour:kill") },
        { title: "Step 3: escape by hypersialylation", guide: { what: "Some tumours cover themselves in sialic acids.", why: "Siglec-7 and Siglec-9 on NK cells carry ITIM motifs; their sialic-acid ligands add inhibition even without HLA class I (Rosenstock and Kaufmann 2021).", doit: "Choose the hypersialylated tumour.", see: "SPARE again, although HLA class I is lost: the magenta bar is large." }, ok: () => has("hypersia:spare") },
        { title: "Step 4: rescue the killing", guide: { what: "Two ways to remove the sialic-acid brake: cut the sialic acids (a sialidase) or block the Siglecs.", why: "Rosenstock and Kaufmann: “the hypersialylation of cancerous cells and their interaction with Siglecs on NK cells might be a good target for cancer treatment.”", doit: "With the hypersialylated tumour, switch on the sialidase; then switch it off and block Siglecs instead.", see: "KILL with either treatment; picture 3 shows the dot moving into the red zone." }, ok: () => has("hypersia+sialidase:kill") && has("hypersia+block:kill") },
      ];
      const g = OL.formulas.chips(steps, st, k => { st.step = k; update(); });
      const fb = OL.formulas.boards({ colors: {}, onLight: () => {}, onPick: () => {}, onChange: () => update() }, { nk: ["sum", "siglec", "therapy"] });
      function cards() {
        return [
          { id: "sum", steps: [0, 1], title: "The NK cell adds up its inputs", lhs: "n", rhs: "{A} − {wH} · {H} − {wS} · {Sg} · {Si}", terms: { n: { sym: "net" }, A: { sym: "A", val: fmt(S.act, 2), how: "activating ligands (an assumed level)" }, wH: { sym: "w<sub>H</sub>", val: String(NKM.W.wH), how: "weight of HLA class I inhibition (an assumption)" }, H: { sym: "HLA", val: fmt(o.T.hla, 2), how: "HLA class I on the target" }, wS: { sym: "w<sub>S</sub>", val: String(NKM.W.wS), how: "weight of Siglec inhibition (an assumption)" }, Sg: { sym: "Siglec", val: fmt(S.siglec, 2), how: "Siglec-7/9 available (0 when blocked)" }, Si: { sym: "Sia", val: fmt(o.T.sia, 2), how: "sialic acid on the target" } }, result: `${fmt(o.n, 2)} → ${o.kill ? "kill" : "spare"}`,
            quotes: [{ src: "rosenstock2021.txt", text: "NK cells do not recognize specific antigens, but have different activating and inhibitory receptors that can detect several ligands on potential target cells.", cite: "Rosenstock and Kaufmann 2021" }] },
          { id: "siglec", steps: [2], title: "Siglec-7 and Siglec-9", lhs: "s", rhs: "sialic acid → Siglec → ITIM → inhibition", terms: { s: { sym: "Siglec brake" } }, result: fmt(o.sinh, 2) + " of inhibition",
            quotes: [{ src: "rosenstock2021.txt", text: "Siglec-7 (also termed CD328 or p75/AIRM1) is a type-1 membrane protein that is expressed on a vast majority of NK cells and a small number of CD8+ T cells and is also present at lower levels on granulocytes and monocytes.", cite: "Rosenstock and Kaufmann 2021" }, { src: "rosenstock2021.txt", text: "Siglec-9 (CD329) shares over 84% of its protein sequence with Siglec-7 and also contains two C2-set domains and one N-terminal V-set domain, as well as an ITIM and ITIM-like motif.", cite: "Rosenstock and Kaufmann 2021" }] },
          { id: "therapy", steps: [3], title: "Taking the sialic-acid brake off", lhs: "t", rhs: "sialidase (Sia × 0.1) or Siglec blockade (Siglec = 0)", terms: { t: { sym: "treatment" } }, result: (S.sialidase ? "sialidase on" : "no sialidase") + ", " + (S.siglec < 0.5 ? "Siglecs blocked" : "Siglecs free"),
            ask: { label: "for the hypersialylated tumour (A = 1.0, HLA = 0.1, Sia = 1.6, w_H = 1, w_S = 0.8, Siglec = 1), what is the net signal without treatment?", answer: 1.0 - 0.1 - 0.8 * 1.6, unit: "", tol: 0.02 },
            quotes: [{ src: "rosenstock2021.txt", text: "Therefore, the hypersialylation of cancerous cells and their interaction with Siglecs on NK cells might be a good target for cancer treatment.", cite: "Rosenstock and Kaufmann 2021" }] },
        ];
      }
      const setTarget = k => { S.target = k; Object.assign(S, (({ act, hla, sia }) => ({ act, hla, sia }))(NKM.PRESETS[k])); if (actSl) { actSl.set(S.act); hlaSl.set(S.hla); siaSl.set(S.sia); } };
      const ctl = (label, opts, v, f) => h("label", {}, label, sel(opts, v, x => { f(x); update(); }));
      const PN = OL.formulas.panel;
      main.append(h("h1", {}, "I9 · The NK cell's decision"), h("p", {}, "NK cells kill without recognizing a specific antigen: they weigh activating against inhibitory signals, and sialic acids are one of the inhibitory signals a tumour can exploit."),
        h("p", {}, "Sources: Rosenstock and Kaufmann 2021 and van Houtum et al. 2021 (both from the reading list, read in full) The weights and levels are model values."),
        h("div", { class: "tblbar" }, g), stepBox,
        h("div", { class: "card" }, h("div", { class: "partsgrid" },
          ctl("target cell", Object.entries(NKM.PRESETS).map(([k, p]) => [k, p.name]), S.target, v => setTarget(v)),
          ctl("sialidase on the target", [[0, "off"], [1, "on (removes 90 % of sialic acids)"]], 0, v => { S.sialidase = v === "1"; }),
          ctl("Siglec-7/9 on the NK cell", [[1, "free"], [0, "blocked by antibodies"]], 1, v => { S.siglec = +v; }),
          (actSl = OL.slider("activating ligands on the target", 0, 1.5, 0.01, S.act, v => { S.act = v; update(); }, { fmt: v => v.toFixed(2) })),
          (hlaSl = OL.slider("HLA class I on the target", 0, 1.5, 0.01, S.hla, v => { S.hla = v; update(); }, { fmt: v => v.toFixed(2) })),
          (siaSl = OL.slider("sialic acid on the target", 0, 2.5, 0.01, S.sia, v => { S.sia = v; update(); }, { fmt: v => v.toFixed(2) })))),
        PN("1 · The synapse", "The NK cell (left) and its target (right); every receptor-ligand pair at the contact is drawn.", [synCv, h("div", { class: "row" }, sumCv, mapCv)], fb.el("nk")),
        PN("2 · Experiment: a 4-hour killing assay", "60 target cells like yours and 60 healthy cells meet NK cells; each target dies at a rate that rises steeply once the net signal passes the threshold (a model). Watch the cells and the curves as the assay runs.", [h("div", { class: "controls" }, h("button", { class: "btn expbtn", onclick: () => { assay.on = true; assay.t0 = assay.last = performance.now(); assay.tmin = 0; assay.cells = Array(60).fill(true); assay.ref = Array(60).fill(true); assay.series = [[0, 0, 0]]; } }, "▶ run the killing assay")), assayCv], h("div")),
        OL.caseBox("a tumour that should have been killed", "A tumour has lost HLA class I, yet NK cells in the patient's tumour do not kill it. Its cells bind the lectin SNA strongly.", "Using the model, propose a reason and one experiment to test it.",
          "SNA binds α2-6-linked sialic acids, so the tumour may be hypersialylated; Siglec-7/9 on the NK cells would then inhibit them despite the HLA loss. Test: treat the tumour cells with a sialidase (or block Siglec-7/9 with antibodies) and measure whether NK killing returns.", "Rosenstock and Kaufmann 2021; lectin SNA from Essentials ch. 48."),
        OL.yourWords([["Why is losing HLA class I risky for a tumour, and how can sialic acids compensate?", "HLA class I is a main inhibitory signal for NK cells, so a tumour that loses it to hide from T cells becomes an NK target (missing self). Sialic acids read by the ITIM-bearing Siglec-7 and Siglec-9 add a second inhibitory signal that can keep the sum below the killing threshold."]]));
      function update() { o = physics(); if (steps[st.step].ok()) st.done[st.step] = true; K.stepCard(stepBox, steps, st, update); g.update(); fb.render(cards()); drawAll(); drawAssay(); }
      // the rate of killing per minute rises steeply around the threshold (an assumption: a logistic with width 0.1)
      const hazard = n => 0.03 / (1 + Math.exp(-(n - NKM.W.theta) / 0.1));
      function drawAssay() {
        const c = assayCv.getContext("2d"), W = 980, H = 300; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        // the wells: your target (left grid) and healthy cells (right grid)
        const grid = (x0, arr, col, lab) => { c.fillStyle = "#111827"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(lab, x0, 18); arr.forEach((alive, i) => { const x = x0 + (i % 10) * 20 + 8, y = 34 + Math.floor(i / 10) * 20 + 8; c.fillStyle = alive ? col : "#e5e7eb"; c.beginPath(); c.arc(x, y, 7, 0, 2 * Math.PI); c.fill(); if (!alive) { c.strokeStyle = "#9ca3af"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 4, y - 4); c.lineTo(x + 4, y + 4); c.moveTo(x + 4, y - 4); c.lineTo(x - 4, y + 4); c.stroke(); } }); };
        const cells = assay.cells.length ? assay.cells : Array(60).fill(true), ref = assay.ref.length ? assay.ref : Array(60).fill(true);
        grid(10, cells, "#fca5a5", "your target cells"); grid(230, ref, "#bbf7d0", "healthy cells");
        const l = 480, r = W - 12, t = 30, bb = H - 34; K.axes(c, W, H, l, bb, t, r, "time (minutes)", "% killed"); const X = m => l + (r - l) * m / 240, Y = v => bb - (bb - t) * v / 100;
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (let m = 0; m <= 240; m += 60) c.fillText(String(m), X(m), bb + 12); c.textAlign = "right"; for (const v of [0, 50, 100]) c.fillText(String(v), l - 4, Y(v) + 4);
        for (const [k, col] of [[1, "#dc2626"], [2, "#16a34a"]]) { if (assay.series.length > 1) { c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); assay.series.forEach((p, i) => i ? c.lineTo(X(p[0]), Y(p[k])) : c.moveTo(X(p[0]), Y(p[k]))); c.stroke(); } }
        c.textAlign = "left"; c.fillStyle = "#dc2626"; c.fillText("your target", r - 100, bb - 30); c.fillStyle = "#16a34a"; c.fillText("healthy cells", r - 100, bb - 16);
        if (!assay.series.length) { c.fillStyle = "#94a3b8"; c.font = "13px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("press “run the killing assay”", (l + r) / 2, H / 2); }
        else { const last = assay.series[assay.series.length - 1]; OL.ov.draw(c, l + 6, t + 4, [{ tpl: "{k}: " + fmt(last[1], 0) + " % of your targets, " + fmt(last[2], 0) + " % of healthy cells after " + fmt(last[0], 0) + " min", syms: { k: { t: "killed", c: "#dc2626", to: [X(last[0]), Y(last[1])] } } }], { size: 12, dark: false }); }
      }
      const tick = now => {
        if (assay.on) { const dm = (now - assay.last) / 25; assay.last = now; assay.tmin = Math.min(240, assay.tmin + dm);
          const hT = hazard(o.n), hR = hazard(NKM.net({ act: NKM.PRESETS.healthy.act, hla: NKM.PRESETS.healthy.hla, sia: NKM.PRESETS.healthy.sia }, S.siglec));
          assay.cells = assay.cells.map(a => a && Math.random() > 1 - Math.exp(-hT * dm)); assay.ref = assay.ref.map(a => a && Math.random() > 1 - Math.exp(-hR * dm));
          assay.series.push([assay.tmin, 100 * assay.cells.filter(a => !a).length / 60, 100 * assay.ref.filter(a => !a).length / 60]); drawAssay(); if (assay.tmin >= 240) assay.on = false; }
        drawSyn(now); anim = requestAnimationFrame(tick); };
      setTarget("healthy"); update(); anim = requestAnimationFrame(tick); OL.cleanup.push(() => cancelAnimationFrame(anim));
      OL.test = { S, st, steps, update, setTarget: k => { setTarget(k); update(); }, get o() { return o; } };
    } });
})();
