// Immunology Lab, module I4: antibodies - affinity and avidity.
// One arm (a Fab) binding an epitope:  dθ/dt = k_on c (1 − θ) − k_off θ,  θ_eq = c / (c + K_d),  K_d = k_off / k_on,
//   and the approach to equilibrium takes τ = 1 / (k_on c + k_off).
// n arms (IgG: 2, IgM: 10): once one arm is bound, each free arm binds a nearby epitope with k_on · c_eff (c_eff, the local
//   concentration of epitopes an arm can reach, is an assumption) and unbinds with k_off. Then
//   K_app = K_d / Σ_{k=1..n} C(n,k) (c_eff/K_d)^(k−1)      (statistical weights of the bound states),
//   and the mean time until the last arm lets go follows from the chain k → k+1 at (n−k) k_on c_eff, k → k−1 at k k_off.
const AB = (() => {
  const binom = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };
  const Kapp = (Kd, n, ceff) => { let s = 0; for (let k = 1; k <= n; k++) s += binom(n, k) * (ceff / Kd) ** (k - 1); return Kd / s; };
  // mean residence time from 1 bound arm until 0: with τ_k the mean time to step down from k arms to k−1,
  // τ_n = 1/d_n and τ_k = (1 + u_k τ_(k+1)) / d_k (u_k = (n−k) k_on c_eff, d_k = k k_off); the answer is τ_1 (only positive terms)
  function residence(kon, koff, n, ceff) {
    let t = 1 / (n * koff);
    for (let k = n - 1; k >= 1; k--) t = (1 + (n - k) * kon * ceff * t) / (k * koff);
    return t;
  }
  const theta = (c, K) => c / (c + K);
  const tau = (kon, koff, c) => 1 / (kon * c + koff);
  return { binom, Kapp, residence, theta, tau };
})();
if (typeof module !== "undefined") module.exports = AB;

if (typeof OL !== "undefined") (() => {
  const h = OL.h, { sel, fmt } = OL.ui, K = OL.tablekit, OX = "openstax_microbiology.txt";
  const sci = v => { if (!isFinite(v)) return "∞"; const e = Math.floor(Math.log10(Math.abs(v))), m = v / 10 ** e; return (Math.abs(m - 1) < 0.005 ? "" : fmt(m, 2) + " × ") + "10" + String(e).replace("-", "⁻").replace(/\d/g, d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]); };
  const conc = v => v >= 1e-6 ? fmt(v * 1e6, v >= 1e-5 ? 0 : 1) + " µM" : v >= 1e-9 ? fmt(v * 1e9, v >= 1e-8 ? 0 : 1) + " nM" : fmt(v * 1e12, 0) + " pM";
  const time = s => s < 60 ? fmt(s, 0) + " s" : s < 3600 ? fmt(s / 60, 1) + " min" : s < 86400 * 2 ? fmt(s / 3600, 1) + " h" : s < 3.15e7 * 2 ? fmt(s / 86400, 1) + " days" : s < 3.15e11 ? fmt(s / 3.15e7, 0) + " years" : sci(s / 3.15e7) + " years";
  OL.page({ id: "i4", refs: ["openstax_microbiology.txt", "jungmann2016.txt"], title: "I4 · Antibodies", sub: "affinity, avidity, and why IgM's ten arms hold on",
    blurb: "One antibody arm binds and lets go; two arms (IgG) or ten (IgM) rarely let go of all at once. Measure affinity, time to equilibrium and avidity on a surface of antigens, with the same kinetics as DNA-PAINT.",
    build: main => {
      const S = { kon: 1e5, koff: 1e-3, c: 1e-9, n: 1, ceff: 1e-6 };
      const st = { step: 0, done: [false, false, false, false, false] };
      const surfCv = h("canvas", { width: "460", height: "260" }), curveCv = h("canvas", { width: "460", height: "300" }), timeCv = h("canvas", { width: "460", height: "260" }), resCv = h("canvas", { width: "460", height: "260" });
      const stepBox = h("div", { class: "card-step" });
      let o = null, agents = [], tSim = 0, anim = 0, lastT = 0;
      function physics() {
        const Kd = S.koff / S.kon, Ka = AB.Kapp(Kd, S.n, S.ceff), th = AB.theta(S.c, Ka), tau1 = AB.tau(S.kon, S.koff, S.c);
        const res = [1, 2, 10].map(n => [n, AB.residence(S.kon, S.koff, n, S.ceff)]), resN = AB.residence(S.kon, S.koff, S.n, S.ceff);
        return { Kd, Ka, th, tau1, res, resN };
      }
      // the stochastic surface: 24 antibodies, each with its number of bound arms; the rates of the model, sped up for viewing
      function resetAgents() { agents = Array.from({ length: 24 }, (_, i) => ({ x: 20 + i * 18, k: 0 })); tSim = 0; }
      function stepAgents(dtReal) {
        const speed = Math.max(1, 5 / (o.tau1 * (S.n > 1 ? 1 : 1))) , dt = dtReal * Math.min(speed, 1 / (o.tau1 * 0.02));
        tSim += dt;
        for (const a of agents) {
          const on = a.k === 0 ? S.n * S.kon * S.c / S.n : (S.n - a.k) * S.kon * S.ceff, off = a.k * S.koff;    // free: binds at k_on c per site
          const r = Math.random();
          if (a.k === 0) { if (r < 1 - Math.exp(-S.kon * S.c * dt)) a.k = 1; }
          else { const tot = on + off; if (r < 1 - Math.exp(-tot * dt)) a.k += Math.random() < on / tot ? 1 : -1; }
        }
      }
      // ------------------------------------------------ pictures
      function drawSurface() {
        const c = surfCv.getContext("2d"), W = 460, H = 260; c.clearRect(0, 0, W, H); c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
        c.fillStyle = "#cbd5e1"; c.fillRect(0, 200, W, 60); for (let x = 10; x < W; x += 9) { c.fillStyle = "#16a34a"; c.beginPath(); c.arc(x, 198, 3, 0, 2 * Math.PI); c.fill(); }
        let bound = 0;
        for (const a of agents) {
          const y = a.k ? 168 : 60 + 40 * Math.sin(a.x * 0.7 + tSim * 0.001), arms = Math.min(S.n, 10); if (a.k) bound++;
          c.strokeStyle = a.k ? "#7c3aed" : "#a78bfa"; c.lineWidth = 2;
          c.beginPath(); c.moveTo(a.x, y - 14); c.lineTo(a.x, y); c.stroke();
          for (let j = 0; j < Math.min(arms, 2); j++) { const s = j ? 1 : -1, tipY = a.k > j ? 194 : y + 12; c.beginPath(); c.moveTo(a.x, y); c.lineTo(a.x + s * 6, tipY); c.stroke(); }
          if (arms > 2) { c.fillStyle = "#7c3aed"; c.font = "9px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(a.k + "/" + arms, a.x, y - 18); }
        }
        c.fillStyle = "#111827"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(`${S.n === 1 ? "Fab (one arm)" : S.n === 2 ? "IgG (two arms)" : "IgM (ten arms)"} at ${conc(S.c)}: ${bound} of 24 bound now`, 8, 16);
        c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#16a34a"; c.fillText("● epitopes on the surface", 8, H - 8); c.fillStyle = "#64748b"; c.fillText(`model time ${time(tSim)}`, W - 130, H - 8);
        const a0 = agents.find(a => a.k > 0) || agents[0] || { x: W / 2, k: 0 };
        OL.ov.draw(c, W - 6, 26, [{ tpl: "{th} = c / (c + {K}) = " + fmt(100 * o.th, 0) + " % expected", syms: { th: { t: "θ", c: "#7c3aed", to: [a0.x, a0.k ? 168 : 60] }, K: { t: "K", sub: S.n > 1 ? "app" : "d", c: "#0f766e" } } }], { anchor: "tr", size: 12, dark: false });
      }
      function drawCurve() {
        const c = curveCv.getContext("2d"), W = 460, H = 300, l = 46, r = W - 10, t = 76, bb = H - 34; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, bb, t, r, "antibody concentration c (log scale)", "share of epitopes bound θ");
        const X = lc => l + (r - l) * (lc + 13) / 8, Y = v => bb - (bb - t) * v;
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (const [lc, lab] of [[-12, "1 pM"], [-10, "100 pM"], [-9, "1 nM"], [-7, "100 nM"], [-6, "1 µM"]]) c.fillText(lab, X(lc), bb + 12); c.textAlign = "right"; for (const v of [0, 0.5, 1]) c.fillText(String(v), l - 4, Y(v) + 4);
        const cols = { 1: "#94a3b8", 2: "#60a5fa", 10: "#a78bfa" };
        for (const n of [1, 2, 10]) { const Ka = AB.Kapp(o.Kd, n, S.ceff); c.strokeStyle = n === S.n ? "#7c3aed" : cols[n]; c.lineWidth = n === S.n ? 3 : 1.5; c.beginPath(); for (let lc = -13; lc <= -5; lc += 0.05) { const v = AB.theta(10 ** lc, Ka); lc === -13 ? c.moveTo(X(lc), Y(v)) : c.lineTo(X(lc), Y(v)); } c.stroke(); c.fillStyle = c.strokeStyle; c.textAlign = "left"; c.fillText(n === 1 ? "1 arm" : n + " arms", X(Math.log10(Ka)) + 4, Y(0.5) + (n === 10 ? -10 : n === 2 ? 14 : 26)); }
        c.strokeStyle = "#e5e7eb"; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(l, Y(0.5)); c.lineTo(r, Y(0.5)); c.stroke(); c.setLineDash([]);
        const lcN = Math.log10(S.c); c.fillStyle = "#e11d48"; c.beginPath(); c.arc(X(lcN), Y(o.th), 6, 0, 2 * Math.PI); c.fill();
        OL.ov.draw(c, 6, 4, [{ tpl: "{th} = c / (c + {K}),  at c = K half the epitopes are bound", syms: { th: { t: "θ", c: "#e11d48", to: [X(lcN), Y(o.th)] }, K: { t: "K", sub: S.n > 1 ? "app" : "d", c: "#7c3aed", to: [X(Math.log10(o.Ka)), Y(0.5)] } } }, { tpl: "{kd} = {koff} / {kon} = " + (fb.list.eq && fb.list.eq.asked.kd && fb.list.eq.asked.kd.shown ? conc(o.Kd) : "? (card “Affinity”)") + (S.n > 1 ? ",  K_app = " + conc(o.Ka) : ""), syms: { kd: { t: "K", sub: "d" }, koff: { t: "k", sub: "off" }, kon: { t: "k", sub: "on" } } }], { title: "the binding curve", size: 12, dark: false });
      }
      function drawTime() {
        const c = timeCv.getContext("2d"), W = 460, H = 260, l = 46, r = W - 10, t = 70, bb = H - 34; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, bb, t, r, "time after adding the antibody (one arm)", "θ(t)");
        const thE = AB.theta(S.c, o.Kd), T = (v => { const e = 10 ** Math.floor(Math.log10(v)); return [1, 2, 5, 10].map(m => m * e).find(x => x >= v); })(5 * o.tau1), top = Math.min(1, Math.max(0.05, thE * 1.2)), X = s => l + (r - l) * s / T, Y = v => bb - (bb - t) * v / top;
        c.strokeStyle = "#7c3aed"; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i <= 200; i++) { const s = T * i / 200, v = thE * (1 - Math.exp(-s / o.tau1)); i ? c.lineTo(X(s), Y(v)) : c.moveTo(X(s), Y(v)); } c.stroke();
        c.strokeStyle = "#94a3b8"; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(X(o.tau1), bb); c.lineTo(X(o.tau1), Y(thE * (1 - Math.exp(-1)))); c.moveTo(l, Y(thE)); c.lineTo(r, Y(thE)); c.stroke(); c.setLineDash([]);
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (let i = 0; i <= 5; i++) c.fillText(time(T * i / 5), X(T * i / 5), bb + 12); c.textAlign = "right"; c.fillText(fmt(thE, 2), l - 4, Y(thE) + 4); c.fillText("0", l - 4, bb + 4);
        OL.ov.draw(c, 6, 4, [{ tpl: "{tau} = 1 / (k_on c + k_off) = " + (fb.list.kin && fb.list.kin.asked.tau && fb.list.kin.asked.tau.shown ? time(o.tau1) : "? (card “Time to equilibrium”)"), syms: { tau: { t: "τ", c: "#0f766e", to: [X(o.tau1), Y(thE * (1 - Math.exp(-1)))] } } }, { tpl: "θ(t) = θ_eq (1 − e^(−t/τ)):  63 % of the way at t = τ", syms: {} }], { title: "how long until equilibrium", size: 12, dark: false });
      }
      function drawRes() {
        const c = resCv.getContext("2d"), W = 460, H = 260, l = 60, r = W - 10, t = 70, bb = H - 34; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, bb, t, r, "", "time bound (log scale)");
        const lo = Math.log10(o.res[0][1]) - 0.5, hi = Math.max(lo + 2, Math.log10(o.res[2][1]) + 0.5), Y = s => bb - (bb - t) * (Math.log10(s) - lo) / (hi - lo);
        const xs = [];
        o.res.forEach(([n, s], i) => { const x = l + 30 + i * 120, y = Math.max(t, Y(s)); xs.push([x + 30, y]); c.fillStyle = n === S.n ? "#7c3aed" : "#c4b5fd"; c.fillRect(x, y, 60, bb - y); c.fillStyle = "#1d2430"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(n === 1 ? "Fab (1)" : n === 2 ? "IgG (2)" : "IgM (10)", x + 30, bb + 12); c.fillText(time(s), x + 30, y - 4); });
        OL.ov.draw(c, W - 6, 4, [{ tpl: "one arm: {T} = 1 / k_off = " + time(1 / S.koff), syms: { T: { t: "T", c: "#7c3aed", to: xs[0] } } }, { tpl: "more arms: all must let go at once (" + time(o.resN) + " for yours)", syms: {} }], { anchor: "tr", size: 12, dark: false, title: "avidity" });
      }
      const drawAll = () => { drawSurface(); drawCurve(); drawTime(); drawRes(); };
      // ------------------------------------------------ steps and cards
      const steps = [
        { title: "Step 1: affinity: one arm", guide: { what: "One antibody arm (a Fab) binds its epitope with the rate k<sub>on</sub>·c and lets go with k<sub>off</sub>.", why: "At equilibrium binding and unbinding balance: θ = c/(c + K<sub>d</sub>) with K<sub>d</sub> = k<sub>off</sub>/k<sub>on</sub>. At c = K<sub>d</sub> exactly half the epitopes are bound; a smaller K<sub>d</sub> means a higher affinity.", doit: "Keep the Fab (one arm). Work out K<sub>d</sub> in the card, then set the concentration c equal to it.", see: "The red point sits on the dashed half line; about 12 of the 24 antibodies are bound at any moment." }, ok: () => S.n === 1 && Math.abs(Math.log10(S.c / o.Kd)) < 0.05 },
        { title: "Step 2: how long it takes", guide: { what: "After adding the antibody, θ climbs to its equilibrium value along an exponential.", why: "The time constant τ = 1/(k<sub>on</sub>c + k<sub>off</sub>) contains both rates: at low concentrations k<sub>off</sub> alone sets how long you must wait, which matters for every staining protocol.", doit: "Answer the question in the card “Time to equilibrium”, then lower c tenfold and see τ in picture 3.", see: "At low c, τ approaches 1/k<sub>off</sub> = 1000 s (17 min); at high c it shortens." }, ok: () => fb.list.kin.asked.tau && fb.list.kin.asked.tau.shown },
        { title: "Step 3: avidity: two arms (IgG)", guide: { what: "IgG has two arms; once one is bound, the other finds a neighbouring epitope quickly.", why: "To leave, both arms must be free at the same moment. That is rare, so IgG stays bound far longer than one Fab, and its apparent K<sub>app</sub> is much smaller (“avidity is the total strength of all the interactions”).", doit: "Choose <b>IgG (two arms)</b> and compare the bars in picture 4 and the curves in picture 2.", see: "The time bound jumps from 17 minutes to hours; the IgG curve sits far to the left." }, ok: () => S.n === 2 },
        { title: "Step 4: IgM's ten arms", guide: { what: "Secreted IgM is a pentamer: five antibodies with ten Fab sites in total.", why: "Ten arms make complete release almost impossible, so even IgM's often low-affinity arms hold on; it is also why IgM clumps microbes so well.", doit: "Choose <b>IgM (ten arms)</b>, then make the affinity worse (k<sub>off</sub> 10× larger).", see: "IgM still binds at concentrations where a single arm barely binds at all." }, ok: () => S.n === 10 && S.koff >= 1e-2 },
        { title: "Step 5: affinity maturation", guide: { what: "In a secondary response, B cells make antibodies that bind more tightly.", why: "Most of the gain is a slower k<sub>off</sub>: the antibody lets go less often (“bind with higher affinity to the targeted epitopes”).", doit: "Go back to the Fab and make k<sub>off</sub> 10× and 100× smaller.", see: "K<sub>d</sub> falls from 10 nM to 100 pM; the curve moves two decades to the left, and τ gets longer at low concentration." }, ok: () => S.n === 1 && S.koff <= 1e-5 },
      ];
      const g = OL.formulas.chips(steps, st, k => { st.step = k; update(); });
      const fb = OL.formulas.boards({ colors: {}, onLight: () => {}, onPick: () => {}, onChange: () => update() }, { eq: ["kd", "theta"], kin: ["tau", "paint"], av: ["kapp", "res"] });
      function cards() {
        const kon = { sym: "k<sub>on</sub>", val: sci(S.kon) + " /(M·s)", how: "association rate (an example value; set it in the settings)" }, koff = { sym: "k<sub>off</sub>", val: sci(S.koff) + " /s", how: "dissociation rate of one arm (an example value)" };
        return [
          { id: "kd", steps: [0, 4], title: "Affinity: the dissociation constant", lhs: "Kd", rhs: "{koff} / {kon}", terms: { Kd: { sym: "K<sub>d</sub>" }, koff, kon }, result: conc(o.Kd), ask: { label: "work out K<sub>d</sub> = k<sub>off</sub>/k<sub>on</sub> (in nM)", answer: o.Kd * 1e9, unit: "nM", tol: 0.02 },
            quotes: [{ src: "openstax_microbiology.txt", text: "Affinity, which can be determined experimentally, is a measure of the binding strength between an antibody's binding site and an epitope, whereas avidity is the total strength of all the interactions in an antibody-antigen complex (which may have more than one bonding site).", cite: "OpenStax Microbiology, 20.1" }] },
          { id: "theta", steps: [0], title: "The share of epitopes bound", lhs: "th", rhs: "{c} / ({c} + {K})", terms: { th: { sym: "θ" }, c: { sym: "c", val: conc(S.c), how: "antibody concentration" }, K: { sym: S.n > 1 ? "K<sub>app</sub>" : "K<sub>d</sub>", val: conc(o.Ka), card: S.n > 1 ? "kapp" : "kd", how: "the dissociation constant" } }, result: `${fmt(100 * o.th, 1)} %`,
            sim: { what: "the 24 simulated antibodies, averaged over time", val: "watch picture 1", agree: null } },
          { id: "tau", steps: [1], title: "Time to equilibrium", lhs: "tau", rhs: "1 / ({kon} · {c} + {koff})", terms: { tau: { sym: "τ" }, kon, c: { sym: "c", val: conc(S.c), how: "antibody concentration" }, koff }, result: time(o.tau1), ask: { label: "work out τ for these numbers (in seconds)", answer: o.tau1, unit: "s", tol: 0.03 } },
          { id: "paint", steps: [1], title: "The same kinetics in DNA-PAINT", lead: "Your imager strands bind and leave their docking strands exactly like an antibody arm: the dark time between bindings is 1/(k<sub>on</sub>c).", lhs: "td", rhs: "1 / ({kon} · {c})", terms: { td: { sym: "τ<sub>dark</sub>" }, kon: { sym: "k<sub>on</sub>", val: "10⁶ /(M·s)", how: "Jungmann et al. 2016 for imager strands" }, c: { sym: "c", val: "5 nM", how: "imager concentration" } }, result: "200 s",
            quotes: [{ src: "jungmann2016.txt", text: "corresponding to 5 nM and 10 nM imager strand concentration at a constant association rate k on of 10 6 (Ms) −1", cite: "Jungmann et al. 2016" }] },
          { id: "kapp", steps: [2, 3], title: "Avidity: the apparent dissociation constant", lead: "Once one arm is bound, each free arm finds an epitope at the local concentration c<sub>eff</sub> (an assumption: 1 µM, set in the settings). Summing the bound states gives the formula below. The model lets every arm reach an epitope; a real IgM cannot always do that, so its IgM numbers are an upper limit.", lhs: "Ka", rhs: "{Kd} / Σ<sub>k=1..n</sub> C(n,k) ({ce}/K<sub>d</sub>)<sup>k−1</sup>", terms: { Ka: { sym: "K<sub>app</sub>" }, Kd: { sym: "K<sub>d</sub>", val: conc(o.Kd), card: "kd", how: "one arm" }, ce: { sym: "c<sub>eff</sub>", val: conc(S.ceff), how: "epitopes within reach of a second arm (an assumption)" } }, result: `${conc(o.Ka)} for ${S.n} arm${S.n > 1 ? "s" : ""}: ${fmt(o.Kd / o.Ka, 0)}× tighter than one arm`,
            quotes: [{ src: "openstax_microbiology.txt", text: "The pentameric structure of IgM provides ten Fab binding sites per molecule, making it the most efficient antibody for agglutination.", cite: "OpenStax Microbiology, 18.4" }] },
          { id: "res", steps: [2, 3], title: "How long an antibody stays", lhs: "T", rhs: "mean time until all {n} arms are free", terms: { T: { sym: "T" }, n: { sym: "n", val: String(S.n), how: "arms: Fab 1, IgG 2, IgM 10" } }, result: time(o.resN), sim: { what: "for one arm the chain gives", val: time(AB.residence(S.kon, S.koff, 1, S.ceff)), agree: Math.abs(AB.residence(S.kon, S.koff, 1, S.ceff) * S.koff - 1) < 1e-9, why: "the limit check: one arm stays 1/k<sub>off</sub> on average" },
            quotes: [{ src: "openstax_microbiology.txt", text: "The secondary response develops more quickly and produces higher and more sustained levels of antibody with higher affinity for the specific antigen.", cite: "OpenStax Microbiology, 18.4" }] },
        ];
      }
      // ------------------------------------------------ page
      const ctl = (label, opts, v, f) => h("label", {}, label, sel(opts, v, x => { f(x); update(); resetAgents(); }));
      const PN = OL.formulas.panel;
      main.append(h("h1", {}, "I4 · Antibodies: affinity and avidity"),
        h("p", {}, "An antibody arm binds its epitope and lets go again; how tightly, how fast, and how many arms decide what the antibody does."),
        h("p", {}, "The rates are example values you can change; the formulas are exact for this model, and each picture checks a limit (one arm stays 1/k_off)."),
        h("div", { class: "tblbar" }, g), stepBox,
        h("div", { class: "card" }, h("div", { class: "partsgrid" },
          ctl("antibody", [[1, "Fab (one arm)"], [2, "IgG (two arms)"], [10, "IgM (ten arms)"]], S.n, v => { S.n = +v; }),
          OL.slider("concentration c", 1e-12, 1e-6, 0, S.c, v => { S.c = v; update(); }, { log: true, fmt: conc }),
          OL.slider("k_on (1/(M·s))", 1e4, 1e7, 0, S.kon, v => { S.kon = v; update(); }, { log: true, fmt: sci }),
          OL.slider("k_off (1/s)", 1e-5, 1e-1, 0, S.koff, v => { S.koff = v; update(); }, { log: true, fmt: sci }),
          OL.slider("c_eff for extra arms", 1e-7, 1e-5, 0, S.ceff, v => { S.ceff = v; update(); }, { log: true, fmt: conc }))),
        PN("1 · Antibodies on a surface of epitopes", "24 antibodies switching between free and bound with the model's rates (sped up to watch).", [surfCv], fb.el("eq")),
        PN("2 · The binding curve and the time course", "Left: the share bound against concentration for 1, 2 and 10 arms. Right: how one arm approaches equilibrium.", [h("div", { class: "row" }, curveCv, timeCv)], fb.el("kin")),
        PN("3 · Avidity", "The mean time until an antibody lets go completely.", [resCv], fb.el("av")),
        OL.caseBox("an early and a late antibody", "A patient's first antibodies against a new virus are mostly IgM; weeks later they are mostly IgG of higher affinity.", "Using pictures 2 and 3, why can the early IgM already bind the virus well even though each of its arms binds weakly?",
          "IgM has ten Fab sites; to let go, all ten must be free at once, which is very unlikely, so its apparent K<sub>app</sub> is far below the K<sub>d</sub> of one arm (avidity). Later IgG makes up with arms of higher affinity (smaller k<sub>off</sub>).", "OpenStax Microbiology 18.4 (IgM's ten Fab sites; higher affinity in the secondary response)."),
        OL.yourWords([["Why does a slow k_off matter more than a fast k_on for how long an antibody stays bound?", "Once bound, the time until it leaves is 1/k_off; k_on only sets how quickly it arrives. A tenfold smaller k_off makes the antibody stay ten times longer and lowers K_d tenfold."], ["Explain avidity to a first-year student using IgG's two arms.", "Each arm lets go now and then, but while one arm is off the other still holds the antibody near the surface, so the free arm rebinds quickly. The antibody leaves only if both arms are off at the same moment, which is rare."]]));
      function update() { o = physics(); if (steps[st.step].ok()) st.done[st.step] = true; K.stepCard(stepBox, steps, st, update); g.update(); fb.render(cards()); drawAll(); }
      const tick = now => { const dtReal = Math.min(0.1, (now - (lastT || now)) / 1000); lastT = now; if (o) { stepAgents(dtReal); drawSurface(); } anim = requestAnimationFrame(tick); };
      resetAgents(); update(); anim = requestAnimationFrame(tick); OL.cleanup.push(() => cancelAnimationFrame(anim));
      OL.test = { S, st, steps, update, get o() { return o; } };
    } });
})();
