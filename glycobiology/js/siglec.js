// Glycobiology Lab, module G6: Siglecs - sialic acids on the same cell (cis) mask them, sialic acids on another cell (trans)
// engage them, and engaged Siglecs inhibit through their ITIMs (Essentials ch. 35; Rosenstock and Kaufmann 2021).
// Model: a Siglec binds ligand pools competitively: θ_cis = (L_cis/K) / (1 + L_cis/K + L_trans/K), θ_trans likewise, where each
// pool is the sum over linkages of (sialic acid with that linkage × the Siglec's preference for it). Inhibition
// I = w_trans·θ_trans + w_cis·θ_cis; the cell's activation = A·(1 − I). K, the preferences beyond the quoted ones, the weights and
// levels are assumptions; masking, the linkage preferences quoted and the ITIM-phosphatase step come from the sources.
const SG6 = (() => {
  const SIGLECS = {
    CD22: { name: "CD22 (Siglec-2, B cells)", pref: { a26: 1, a23: 0.1, a28: 0.1 } },
    Sn: { name: "Sialoadhesin (Siglec-1, macrophages)", pref: { a23: 1, a26: 0.4, a28: 0.4 } },
    S7: { name: "a CD33-related Siglec such as Siglec-7 (no linkage preference here: an assumption)", pref: { a23: 1, a26: 1, a28: 1 } } };
  function occupancy(sig, cis, trans, K) {
    const p = SIGLECS[sig].pref, L = side => (side.a23 * p.a23 + side.a26 * p.a26 + side.a28 * p.a28) / K;
    const lc = L(cis), lt = L(trans), z = 1 + lc + lt; return { cis: lc / z, trans: lt / z, free: 1 / z, lc, lt };
  }
  const activation = (o, w) => Math.max(0, 1 - w.trans * o.trans - w.cis * o.cis);
  return { SIGLECS, occupancy, activation };
})();
if (typeof module !== "undefined") module.exports = SG6;

if (typeof OL !== "undefined") (() => {
  const h = OL.h, { sel, fmt } = OL.ui, K = OL.tablekit, E35 = "essentials4/ch35.txt";
  OL.page({ id: "g6", refs: ["essentials4/ch35.txt"], title: "G6 · Siglecs", sub: "cis masking, trans engagement, and the ITIM brake",
    blurb: "Siglecs read sialic acids. On their own cell (cis) the sialic acids mask them; on another cell (trans) they engage them and recruit a phosphatase that damps activation. Change linkages, sialidase on either cell and the Siglec type, and watch the brake tighten or loosen.",
    build: main => {
      const S = { sig: "S7", K: 1, cis: { a23: 2, a26: 2, a28: 0.5 }, trans: { a23: 1, a26: 1, a28: 0.3 }, sdE: false, sdT: false, wT: 0.9, wC: 0.1, seen: new Set() };
      const st = { step: 0, done: [false, false, false, false] };
      const memCv = h("canvas", { width: "980", height: "380" }), barCv = h("canvas", { width: "560", height: "300" }), dosCv = h("canvas", { width: "400", height: "300" }), tlCv = h("canvas", { width: "980", height: "240" });
      const tl = { on: false, t0: 0, series: [], f: 1 };
      const stepBox = h("div", { class: "card-step" });
      let o = null, act = 1, anim = 0;
      const eff = (side, sd, f = 0.1) => sd ? { a23: side.a23 * f, a26: side.a26 * f, a28: side.a28 * f } : side;
      function compute() { o = SG6.occupancy(S.sig, eff(S.cis, S.sdE), tl.on ? eff(S.trans, true, tl.f) : eff(S.trans, S.sdT), S.K); act = SG6.activation(o, { trans: S.wT, cis: S.wC }); S.seen.add(`${S.sig}|${S.sdE ? "E" : ""}${S.sdT ? "T" : ""}`); }
      function drawMem(now) {
        const c = memCv.getContext("2d"), W = 980, H = 380; c.clearRect(0, 0, W, H); c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
        const yE = 120, yT = 270;
        c.fillStyle = "#dbeafe"; c.fillRect(0, yE - 18, W, 18); c.fillStyle = "#fef3c7"; c.fillRect(0, yT, W, 18);
        c.fillStyle = "#1e3a8a"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("immune cell (Siglecs, its own sialic acids: cis)" + (S.sdE ? " · sialidase-treated" : ""), 10, yE - 26);
        c.fillStyle = "#92400e"; c.fillText("other cell (sialic acids: trans)" + (S.sdT ? " · sialidase-treated" : ""), 10, yT + 34);
        // sialylated glycans on both membranes: diamonds for sialic acid, drawn by linkage colour
        const linkCol = { a23: "#A54399", a26: "#7c3aed", a28: "#c084fc" };
        const draw = (side, y, dir, n) => { const tot = side.a23 + side.a26 + side.a28; let k = 0; for (const lk of ["a23", "a26", "a28"]) { const m = Math.round(n * side[lk] / Math.max(1e-9, Math.max(3, tot))); for (let i = 0; i < m; i++, k++) { const x = 40 + ((k * 97) % 900); c.strokeStyle = "#475569"; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + dir * 18); c.stroke(); SNFG.symbol(c, x, y + dir * 18, "Gal", 8, { lw: 0.6 }); SNFG.symbol(c, x, y + dir * 28, "Neu5Ac", 9, { lw: 0.7, fill: linkCol[lk] }); } } };
        draw(eff(S.cis, S.sdE), yE, 1, 28); draw(eff(S.trans, S.sdT), yT, -1, 28);
        // 14 Siglecs, each free, cis-bound or trans-bound in proportion to the occupancy
        const n = 14, nT = Math.round(n * o.trans), nC = Math.round(n * o.cis);
        for (let i = 0; i < n; i++) {
          const x = 70 + i * 63, state = i < nT ? "trans" : i < nT + nC ? "cis" : "free", wob = 3 * Math.sin(now / 300 + i);
          c.strokeStyle = "#2563eb"; c.lineWidth = 4; c.beginPath(); c.moveTo(x, yE); c.lineTo(x + (state === "cis" ? 10 : 0), state === "trans" ? yT - 32 : yE + 34 + wob); c.stroke();
          c.fillStyle = "#2563eb"; c.beginPath(); c.arc(x + (state === "cis" ? 10 : 0), state === "trans" ? yT - 32 : yE + 34 + wob, 6, 0, 2 * Math.PI); c.fill();
          // ITIM tail and SHP-1 recruited when engaged in trans
          c.strokeStyle = "#1e3a8a"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, yE - 18); c.lineTo(x, yE - 48); c.stroke();
          if (state === "trans") { c.fillStyle = "#dc2626"; c.beginPath(); c.arc(x + 9, yE - 52, 8, 0, 2 * Math.PI); c.fill(); c.fillStyle = "#fff"; c.font = "bold 7px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("SHP", x + 9, yE - 50); }
        }
        c.textAlign = "left"; c.font = "11px -apple-system, sans-serif"; [["#A54399", "α2-3"], ["#7c3aed", "α2-6"], ["#c084fc", "α2-8"]].forEach(([col, t], i) => { c.fillStyle = col; c.fillRect(W - 230 + i * 70, 12, 12, 12); c.fillStyle = "#334155"; c.fillText(t + " Sia", W - 214 + i * 70, 22); });
        const iT = 0; OL.ov.draw(c, W - 8, H - 8, [{ tpl: "{tr}: " + fmt(100 * o.trans, 0) + " % · cis (masked): " + fmt(100 * o.cis, 0) + " % · free: " + fmt(100 * o.free, 0) + " %", syms: { tr: { t: "engaged in trans", c: "#dc2626", to: nT ? [79, yE - 52] : undefined } } }, { tpl: "activation = A·(1 − I) = " + fmt(act, 2), syms: {} }], { anchor: "br", size: 12, dark: false });
      }
      function drawBars() {
        const c = barCv.getContext("2d"), W = 560, H = 300, l = 50, bb = H - 40, t = 60; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, bb, t, W - 10, "", "share of Siglecs");
        [["free", o.free, "#94a3b8"], ["cis (masked)", o.cis, "#2563eb"], ["trans (engaged)", o.trans, "#dc2626"], ["activation", act, "#16a34a"]].forEach(([lab, v, col], i) => { const x = l + 20 + i * 120, hh = (bb - t) * v; c.fillStyle = col; c.fillRect(x, bb - hh, 80, hh); c.fillStyle = "#111827"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(fmt(100 * v, 0) + " %", x + 40, bb - hh - 6); c.font = "11px -apple-system, sans-serif"; c.fillText(lab, x + 40, bb + 14); });
        OL.ov.draw(c, 6, 4, [{ tpl: "{tc} = (L_cis/K) / (1 + L_cis/K + L_trans/K)", syms: { tc: { t: "θ", sub: "cis", c: "#2563eb", to: [l + 20 + 120 + 40, bb - (bb - t) * o.cis - 2] } } }, { tpl: "L_cis/K = " + fmt(o.lc, 2) + ", L_trans/K = " + fmt(o.lt, 2), syms: {} }], { title: "competition between cis and trans ligands", size: 12, dark: false });
      }
      function drawDose() {
        const c = dosCv.getContext("2d"), W = 400, H = 300, l = 46, bb = H - 36, t = 40, r = W - 10; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, bb, t, r, "sialic acid on the other cell (× now)", "Siglecs engaged in trans");
        const X = m => l + (r - l) * m / 4, Y = v => bb - (bb - t) * v;
        for (const [lab, cis, col] of [["own sialic acids as now", eff(S.cis, S.sdE), "#2563eb"], ["own sialic acids removed", eff(S.cis, true), "#f97316"]]) { c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i <= 80; i++) { const m = 4 * i / 80, tr = eff(S.trans, S.sdT), oo = SG6.occupancy(S.sig, cis, { a23: tr.a23 * m, a26: tr.a26 * m, a28: tr.a28 * m }, S.K); i ? c.lineTo(X(m), Y(oo.trans)) : c.moveTo(X(m), Y(oo.trans)); } c.stroke(); c.fillStyle = col; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(lab, l + 6, t + 14 + (col === "#f97316" ? 14 : 0)); }
        c.fillStyle = "#e11d48"; c.beginPath(); c.arc(X(1), Y(o.trans), 6, 0, 2 * Math.PI); c.fill();
        c.fillStyle = "#5d6675"; c.textAlign = "center"; for (const m of [0, 1, 2, 3, 4]) c.fillText(String(m), X(m), bb + 12); c.textAlign = "right"; for (const v of [0, 0.5, 1]) c.fillText(String(v), l - 4, Y(v) + 4);
      }
      const drawAll = () => { drawMem(performance.now()); drawBars(); drawDose(); };
      const has = k => [...S.seen].some(x => x.includes(k));
      const steps = [
        { title: "Step 1: most Siglecs are masked", guide: { what: "Siglecs are sialic acid-binding Ig-like lectins on immune cells.", why: "The immune cell's own glycocalyx is full of sialic acids at a local concentration far above each Siglec's Kd, so many Siglecs bind in cis and are masked from other cells (Essentials ch. 35).", doit: "Read picture 1 and the bars: how many Siglecs are cis, trans, free?", see: "Most Siglecs bound in cis; few engaged in trans." }, ok: () => o.cis > o.trans },
        { title: "Step 2: remove the cell's own sialic acids", guide: { what: "A sialidase on the immune cell removes 90 % of its own sialic acids.", why: "Unmasked Siglecs are free to bind sialic acids on the other cell: the trans engagement and the ITIM brake both rise, a counter-intuitive result of masking.", doit: "Switch on the sialidase on the immune cell; predict first whether activation goes up or down.", see: "More Siglecs reach across (red SHP-1 dots); activation drops." }, ok: () => has("E") && S.sdE },
        { title: "Step 3: remove the other cell's sialic acids", guide: { what: "Now the sialidase acts on the other cell (for example a tumour).", why: "Without trans ligands there is nothing to engage: the brake falls away. This is the idea behind sialidase-based tumour therapies.", doit: "Switch the immune cell's sialidase off and the other cell's on.", see: "Trans engagement near zero; activation back up." }, ok: () => S.sdT && !S.sdE },
        { title: "Step 4: linkage matters", guide: { what: "Siglecs differ in which sialic acid linkage they prefer.", why: "Sialoadhesin “prefers α2-3-linked Sias more than α2-6- and α2-8-linked Sias”; CD22 reads α2-6-sialylated ligands. The same glycocalyx engages different Siglecs differently.", doit: "Switch between CD22 and sialoadhesin, then change the α2-6 level on the other cell; answer the card.", see: "CD22 follows α2-6; sialoadhesin follows α2-3." }, ok: () => has("CD22") && has("Sn") && fb.list.sg.asked.occ && fb.list.sg.asked.occ.shown },
      ];
      const g = OL.formulas.chips(steps, st, k => { st.step = k; update(); });
      const fb = OL.formulas.boards({ colors: {}, onLight: () => {}, onPick: () => {}, onChange: () => update() }, { sg: ["mask", "occ", "itim", "link"] });
      function cards() {
        return [
          { id: "mask", steps: [0, 1], title: "Cis masking", lhs: "m", rhs: "local Sia concentration ≫ K<sub>d</sub> → Siglecs bound in cis", terms: { m: { sym: "masking" } }, result: fmt(100 * o.cis, 0) + " % of Siglecs masked",
            quotes: [{ src: "essentials4/ch35.txt", text: "The high local concentration of Sias is likely to greatly exceed the Kd value of each Siglec, resulting in self-binding to sialoglycans on the same membrane (cis) that can be directly functional or that can “mask” the Sia-binding site from interacting with sialoglycans on other cells (trans).", cite: "Essentials ch. 35" }, { src: "essentials4/ch35.txt", text: "In addition, changes in expression of glycosyltransferases or sialidases of endogenous or exogenous origin could influence masking and unmasking of Siglecs at the cell surface, especially during immune and inflammatory responses.", cite: "Essentials ch. 35" }] },
          { id: "occ", steps: [0, 1, 2, 3], title: "Competition between the two pools", lhs: "tt", rhs: "({Lt}/{K}) / (1 + {Lc}/{K} + {Lt}/{K})", terms: { tt: { sym: "θ<sub>trans</sub>" }, Lt: { sym: "L<sub>trans</sub>", val: fmt(o.lt * S.K, 2), how: "sialic acid on the other cell, weighted by the Siglec's linkage preference" }, Lc: { sym: "L<sub>cis</sub>", val: fmt(o.lc * S.K, 2), how: "the immune cell's own sialic acid, weighted the same way" }, K: { sym: "K", val: String(S.K), how: "dissociation constant (relative, an assumption)" } }, result: fmt(100 * o.trans, 1) + " %",
            ask: { label: "with L_cis/K = 4 and L_trans/K = 1, what share of Siglecs is engaged in trans? Then: what if the cis sialic acids are cut to 10 %? (answer the first, in %)", answer: 100 / 6, unit: "%", tol: 0.03 } },
          { id: "itim", steps: [1, 2], title: "The ITIM brake", lhs: "a", rhs: "A · (1 − {wt} θ<sub>trans</sub> − {wc} θ<sub>cis</sub>)", terms: { a: { sym: "activation" }, wt: { sym: "w<sub>trans</sub>", val: String(S.wT), how: "inhibition per engaged Siglec (an assumption)" }, wc: { sym: "w<sub>cis</sub>", val: String(S.wC), how: "inhibition by cis-bound Siglecs (cis binding “can be directly functional”; an assumption)" } }, result: fmt(act, 2),
            quotes: [{ src: "essentials4/ch35.txt", text: "Following tyrosine phosphorylation by Src family kinases, they function by recruiting and activating SH2-domain-containing effectors, especially the protein tyrosine phosphatases SHP-1 and SHP-2.", cite: "Essentials ch. 35" }] },
          { id: "link", steps: [3], title: "Linkage preferences", lhs: "p", rhs: "Sn: α2-3 > α2-6, α2-8 · CD22: α2-6", terms: { p: { sym: "preference" } }, result: SG6.SIGLECS[S.sig].name,
            quotes: [{ src: "essentials4/ch35.txt", text: "Sn prefers α2-3-linked Sias more than α2-6- and α2-8-linked Sias, and does not bind Sias modified by hydroxylation (Neu5Gc) or side-chain O-acetylation (e.g., Neu5,9Ac2).", cite: "Essentials ch. 35" }, { src: "essentials4/ch35.txt", text: "This could be important for raising B-cell activation thresholds to “self”-antigens and may help to ensure that signaling through the BCR can only occur in lymphoid tissues in which CD22 α2-6-sialylated ligands are abundant.", cite: "Essentials ch. 35" }] },
        ];
      }
      const ctl = (label, opts, v, f) => h("label", {}, label, sel(opts, v, x => { f(x); update(); }));
      const LV = [0, 0.3, 1, 2, 4].map(v => [v, String(v)]);
      const PN = OL.formulas.panel;
      main.append(h("h1", {}, "G6 · Siglecs: masked, engaged, inhibitory"), h("p", {}, "Sialic acids are a 'self' signal: Siglecs on immune cells read them on neighbouring cells and use an inhibitory motif to damp activation, while the cell's own sialic acids keep many Siglecs busy."),
        h("p", {}, "Sources: Essentials of Glycobiology chapter 35; Rosenstock and Kaufmann 2021 and van Houtum et al. 2021 for NK cells and tumours (Immunology Lab I9 uses the same idea). Concentrations and weights are model values."),
        h("div", { class: "tblbar" }, g), stepBox,
        h("div", { class: "card" }, h("div", { class: "partsgrid" },
          ctl("Siglec", Object.entries(SG6.SIGLECS).map(([k, s]) => [k, s.name]), S.sig, v => { S.sig = v; }),
          ctl("sialidase on the immune cell", [[0, "off"], [1, "on"]], 0, v => { S.sdE = v === "1"; }),
          ctl("sialidase on the other cell", [[0, "off"], [1, "on"]], 0, v => { S.sdT = v === "1"; }),
          ...[["other cell: α2-3 Sia", "trans", "a23"], ["other cell: α2-6 Sia", "trans", "a26"], ["own cell: α2-3 Sia", "cis", "a23"], ["own cell: α2-6 Sia", "cis", "a26"]].map(([lab, side, lk]) => OL.slider(lab, 0, 4, 0.05, S[side][lk], v => { S[side][lk] = v; update(); }, { fmt: v => v.toFixed(2) })))),
        PN("1 · Two membranes and their Siglecs", "Top: the immune cell with its Siglecs (blue), ITIM tails and recruited SHP-1 (red); bottom: the other cell. Sialic acids are coloured by linkage.", [memCv, h("div", { class: "row" }, barCv, dosCv)], fb.el("sg")),
        PN("2 · Experiment: a sialidase acts on the other cell", "The enzyme removes 90 % of the other cell's sialic acids over 30 minutes (here 6 seconds); follow trans engagement and activation as it happens.", [h("div", { class: "controls" }, h("button", { class: "btn expbtn", onclick: () => { S.sdT = false; tl.on = true; tl.t0 = performance.now(); tl.series = []; } }, "▶ add the sialidase now")), tlCv], h("div")),
        OL.caseBox("a B cell without ST6GAL1", "B cells lacking ST6GAL1 make no α2-6-linked sialic acids.", "Using the model with CD22, what happens to CD22's cis masking, and why might B-cell responses change?",
          "CD22 prefers α2-6-linked sialic acids, so without them its cis ligands vanish: CD22 is unmasked and either free or engaged by α2-6 ligands on other cells. The balance of CD22's inhibition of B-cell receptor signalling changes, which the chapter links to B-cell activation thresholds.", "Essentials ch. 35 (the quotes in the cards)."),
        OL.yourWords([["Why can removing a cell's own sialic acids make it MORE inhibited by a neighbouring cell?", "Its Siglecs were masked by cis sialic acids; without them they bind the neighbour's sialic acids in trans, recruit SHP-1/2 through their ITIMs and damp activation more."]]));
      function update() { compute(); if (steps[st.step].ok()) st.done[st.step] = true; K.stepCard(stepBox, steps, st, update); g.update(); fb.render(cards()); drawAll(); drawTL(); }
      function drawTL() {
        const c = tlCv.getContext("2d"), W = 980, H = 240, l = 54, r = W - 12, t = 30, bb = H - 34; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, bb, t, r, "minutes after adding the sialidase", "share");
        const X = m => l + (r - l) * m / 30, Y = v => bb - (bb - t) * v;
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (let m = 0; m <= 30; m += 5) c.fillText(String(m), X(m), bb + 12); c.textAlign = "right"; for (const v of [0, 0.5, 1]) c.fillText(String(v), l - 4, Y(v) + 4);
        for (const [k, col, lab] of [[1, "#dc2626", "Siglecs engaged in trans"], [2, "#16a34a", "activation"], [3, "#A54399", "sialic acid left on the other cell"]]) { if (tl.series.length > 1) { c.strokeStyle = col; c.lineWidth = k === 3 ? 1.8 : 3; c.setLineDash(k === 3 ? [4, 3] : []); c.beginPath(); tl.series.forEach((p, i) => i ? c.lineTo(X(p[0]), Y(p[k])) : c.moveTo(X(p[0]), Y(p[k]))); c.stroke(); c.setLineDash([]); } c.fillStyle = col; c.textAlign = "left"; c.fillText(lab, r - 230, t + 12 + (k - 1) * 14); }
        if (!tl.series.length) { c.fillStyle = "#94a3b8"; c.font = "13px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("press “add the sialidase now”", W / 2, H / 2); }
      }
      const tick = now => {
        if (tl.on) { const m = Math.min(30, (now - tl.t0) / 200); tl.f = 0.1 + 0.9 * Math.exp(-m / 5); compute(); tl.series.push([m, o.trans, act, tl.f]); drawTL(); drawBars(); if (m >= 30) { tl.on = false; S.sdT = true; update(); } }
        drawMem(now); anim = requestAnimationFrame(tick); };
      update(); anim = requestAnimationFrame(tick); OL.cleanup.push(() => cancelAnimationFrame(anim));
      OL.test = { S, st, steps, update, get o() { return o; }, get act() { return act; } };
    } });
})();
