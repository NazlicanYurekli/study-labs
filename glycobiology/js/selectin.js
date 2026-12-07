// Glycobiology Lab, module G8: selectins and leukocyte rolling under flow - the ligand (sialyl Lewis x on a core 2 O-glycan of PSGL-1,
// plus sulfated tyrosines), the force the blood puts on each bond, catch and slip bonds, and the shear threshold.
// Sources: Essentials ch. 34, 45, 46; McEver and Zhu 2010; Yago et al. 2004; Lou et al. 2006; Pereverzev et al. 2005 (abstract only).
// Model (stop and go, as Yago et al. 2004 analysed rolling): the cell is either held by N bonds (stopped) or free (moving at
// v_free = 0.5·γ̇·a, a model value). The tether force is F_t = 125 pN per dyn/cm² of wall shear stress (Yago et al. 2004, neutrophil of
// radius a = 4.25 µm), shared equally by the N bonds. A bond breaks at k_off(f) = k_c·e^(−f/f_c) + k_s·e^(f/f_s) (a catch pathway that force
// closes and a slip pathway that force opens); while the cell is held, new bonds form at (M − N)·k_f·ρ; a free cell is caught at k_cap·ρ or
// drifts off the wall at k_lift. The mean stop time follows a birth-death recursion; the mean velocity is v_free·T_go/(T_go + T_stop).
// The rate constants, M, k_f, k_cap, k_lift and the glycan weights are model values chosen to show what the sources describe.
const SEL = (() => {
  const CF = 125, A = 4.25, ALPHA = 62.3, LW = 72;
  const BONDS = {
    L: { name: "L-selectin with PSGL-1", short: "L-selectin", kc: 60, fc: 7, ks: 0.3, fs: 40, col: "#2563eb" },
    N138G: { name: "L-selectin N138G (looser hinge) with PSGL-1", short: "L-selectin N138G", kc: 25, fc: 6, ks: 0.3, fs: 34, col: "#7c3aed" },
    P: { name: "P-selectin with PSGL-1", short: "P-selectin", kc: 15, fc: 6, ks: 0.25, fs: 40, col: "#16a34a" },
    slip: { name: "a plain slip bond (made up, for comparison)", short: "slip bond", kc: 0, fc: 1, ks: 1.2, fs: 40, col: "#64748b" } };
  const DEF = { M: 6, kf: 0.5, kcap: 12, klift: 0.08 };
  const koff = (b, f) => b.kc * Math.exp(-f / b.fc) + b.ks * Math.exp(f / b.fs);
  const fOpt = b => b.kc > 0 ? b.fc * b.fs / (b.fc + b.fs) * Math.log(b.kc * b.fs / (b.ks * b.fc)) : 0;
  const tau = (g, mu) => 0.01 * mu * g, force = (g, mu) => CF * tau(g, mu), vFree = g => 0.5 * g * A;
  function stopTime(b, F, M, kf) { let t = 1 / (M * koff(b, F / M)); for (let n = M - 1; n >= 1; n--) t = (1 + (M - n) * kf * t) / (n * koff(b, F / n)); return t; }
  function mean(b, g, mu, rho = 1, P = DEF) {
    const F = force(g, mu);
    if (rho <= 1e-6) return { F, Ts: 0, Tg: Infinity, v: vFree(g), stop: 0, roll: () => 0 };
    const Ts = stopTime(b, F, P.M, P.kf * rho), kc = P.kcap * rho, Tg = 1 / (kc + P.klift), pd = P.klift / (kc + P.klift), cyc = Ts + Tg;
    return { F, Ts, Tg, v: vFree(g) * Tg / cyc, stop: Ts / cyc, roll: T => Math.exp(-T * pd / cyc) };
  }
  // one cell for T seconds, starting with one bond (exact stochastic simulation); rnd() gives numbers in [0, 1)
  function simulate(b, g, mu, rho, T, rnd, P = DEF) {
    const F = force(g, mu), vf = vFree(g); let t = 0, x = 0, N = 1, tStop = 0, stops = 0, detached = false;
    while (t < T) {
      if (N === 0) {
        const kc = P.kcap * rho, r = kc + P.klift, w = -Math.log(1 - rnd()) / r;
        if (t + w >= T) { x += vf * (T - t); t = T; break; }
        x += vf * w; t += w; if (rnd() * r < kc) N = 1; else { detached = true; break; }
      } else {
        const lam = (P.M - N) * P.kf * rho, mo = N * koff(b, F / N), r = lam + mo, w = -Math.log(1 - rnd()) / r;
        if (t + w >= T) { tStop += T - t; t = T; break; }
        tStop += w; t += w; if (rnd() * r < mo) { N--; if (N === 0) stops++; } else N++;
      }
    }
    return { x, t, tStop, stops, detached, v: t > 0 ? x / t : 0 };
  }
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let z = Math.imul(seed ^ seed >>> 15, 1 | seed); z = z + Math.imul(z ^ z >>> 7, 61 | z) ^ z; return ((z ^ z >>> 14) >>> 0) / 4294967296; };
  // threshold: the lowest flow at which half the caught cells still roll after T s; optimum: the slowest stable rolling; end: the last stable flow
  function range(b, mu, rho = 1, T = 30) {
    const ms = []; for (let i = 0; i <= 200; i++) { const g = 2 * Math.pow(200, i / 200); ms.push({ g, ...mean(b, g, mu, rho) }); }
    const st = ms.filter(m => m.roll(T) >= 0.5);
    return st.length ? { thr: st[0].g, opt: st.reduce((a, m) => m.v < a.v ? m : a).g, end: st[st.length - 1].g } : null;
  }
  const GENES = [
    ["COSMC", "C1GalT1 + Cosmc", "core 1: Galβ1-3 on the GalNAc"],
    ["GCNT1", "C2GnT-I (GCNT1)", "core 2: the GlcNAcβ1-6 branch"],
    ["ST3GAL4", "ST3Gal-4", "the α2-3 sialic acid"],
    ["FUT7", "FUT-VII", "the α1-3 fucose"],
    ["FUT4", "FUT-IV", "α1-3 fucose too (minor here)"],
    ["SLC35C1", "SLC35C1", "carries GDP-fucose into the Golgi"],
    ["TYR", "the three N-terminal Tyr", "carry the sulfates"] ];
  const ALL = Object.fromEntries(GENES.map(([k]) => [k, true]));
  // the share of PSGL-1 with a working selectin ligand; the weights for FUT-IV alone, a missing ST3Gal-4, LAD-II with or without dietary
  // fucose, unsulfated tyrosines, sialidase and the blocking antibody are model values
  function ligand(G, o = {}) {
    const core1 = G.COSMC ? 1 : 0, core2 = core1 * (G.GCNT1 ? 1 : 0), gdp = G.SLC35C1 ? 1 : o.fucose ? 0.5 : 0.04;
    const fuc = gdp * (G.FUT7 ? 1 : G.FUT4 ? 0.3 : 0), sia = (G.ST3GAL4 ? 1 : 0.2) * (o.sialidase ? 0.05 : 1), tyr = G.TYR ? 1 : 0.05;
    const block = o.antiP && o.bond === "P" ? 0.02 : 1;
    return { core1, core2, gdp, fuc, sia, tyr, slex: core2 * fuc * sia, q: core2 * fuc * sia * tyr * block };
  }
  const PRESETS = {
    neutrophil: { name: "neutrophil", G: { ...ALL } },
    naiveT: { name: "naive T cell", G: { ...ALL, GCNT1: false, FUT7: false } },
    actT: { name: "activated T cell", G: { ...ALL } },
    lad2: { name: "LAD-II neutrophil", G: { ...ALL, SLC35C1: false } },
    lad2f: { name: "LAD-II + dietary fucose", G: { ...ALL, SLC35C1: false }, fucose: true } };
  return { CF, A, ALPHA, LW, BONDS, DEF, koff, fOpt, tau, force, vFree, stopTime, mean, simulate, rng, range, GENES, ALL, ligand, PRESETS };
})();
if (typeof module !== "undefined") module.exports = SEL;

if (typeof OL !== "undefined") (() => {
  const h = OL.h, { sel, fmt } = OL.ui, K = OL.tablekit;
  const E34 = "essentials4/ch34.txt", YA = "selectins/yago2004.txt", MZ = "selectins/mcever2010.txt";
  OL.page({ id: "g8", refs: ["selectins/yago2004.txt", "selectins/mcever2010.txt", "selectins/pereverzev2005_abstract.txt", "essentials4/ch34.txt", "selectins/lou2006.txt", "essentials4/ch45.txt", "papers/debousser2020.txt", "essentials4/ch46.txt"], title: "G8 · Selectins and rolling", sub: "sLeX, catch bonds and the shear threshold",
    blurb: "A leukocyte rolls along the venule wall on selectin bonds that the blood pulls on. Drag the flow, wipe ligands off the wall, knock out the enzymes that build sialyl Lewis x, and run a flow-chamber shear ramp to find the threshold.",
    build: main => {
      const S = { bond: "L", g: 40, mu: 1, brush: 0, speed: 1, paused: false, G: { ...SEL.ALL }, fucose: false, sialidase: false, antiP: false, preset: "neutrophil", xaxis: "g", seen: new Set() };
      const NB = SEL.LW / 2, wall = new Array(NB).fill(1);
      const C = { x: 20, N: 0, bonds: [], t: 0, phi: 0, lift: -1, trace: [], tethers: 0, detach: 0, lowL: 0, lowSlip: 0 };
      const R = { runs: [], job: null };
      const st = { step: 0, done: [false, false, false, false, false, false] };
      const sceneCv = h("canvas", { width: "980", height: "400", style: "cursor:crosshair" }), traceCv = h("canvas", { width: "980", height: "190" });
      const lifeCv = h("canvas", { width: "560", height: "320", style: "cursor:ew-resize" }), pathCv = h("canvas", { width: "400", height: "320" });
      const rampCv = h("canvas", { width: "980", height: "340" }), molCv = h("canvas", { width: "560", height: "340", style: "cursor:pointer" }), barCv = h("canvas", { width: "400", height: "340" });
      const stepBox = h("div", { class: "card-step" }), rampMsg = h("span", { class: "note" }, "not run yet"), geneRow = h("div", { class: "controls" });
      const lig = () => SEL.ligand(S.G, { fucose: S.fucose, sialidase: S.sialidase, antiP: S.antiP, bond: S.bond });
      const rhoBar = () => wall.reduce((a, v) => a + v, 0) / NB, rhoAt = x => wall[Math.floor((((x % SEL.LW) + SEL.LW) % SEL.LW) / 2) % NB];
      const traceMean = () => { let d = 0, T = 0; for (const p of C.trace) if (isFinite(p[1])) { d += p[1] * p[3]; T += p[3]; } return T > 2 ? d / T : NaN; };
      // ------------------------------------------------------------ the live cell (exact stochastic simulation, frame by frame)
      function addBond() { C.N++; C.bonds.push({ xa: C.x + (Math.random() * 3.4 - 2.2) }); }
      function removeBond() { C.N--; let k = 0; C.bonds.forEach((b, i) => { if (b.xa < C.bonds[k].xa) k = i; }); C.bonds.splice(k, 1); }
      function respawn() { C.x = 2; C.N = 0; C.bonds = []; C.lift = -1; }
      function stepSim(dt) {
        const b = SEL.BONDS[S.bond], F = SEL.force(S.g, S.mu), vf = SEL.vFree(S.g), q = lig().q, P = SEL.DEF, x0 = C.x;
        C.t += dt; if (S.bond === "L" && S.g <= 10) C.lowL += dt; if (S.bond === "slip" && S.g <= 10) C.lowSlip += dt;
        if (C.lift >= 0) { C.lift += dt; C.x += 1.5 * vf * dt; if (C.lift > 1.6) respawn(); }
        else {
          let t = 0;
          while (t < dt) {
            const rho = rhoAt(C.x) * q;
            if (C.N === 0) {
              const kc = P.kcap * rho, r = kc + P.klift, w = -Math.log(1 - Math.random()) / r;
              if (t + w >= dt) { C.x += vf * (dt - t); break; }
              C.x += vf * w; t += w;
              if (Math.random() * r < kc) { addBond(); C.tethers++; } else { C.lift = 0; C.detach++; break; }
            } else {
              const lam = (P.M - C.N) * P.kf * rho, mo = C.N * SEL.koff(b, F / C.N), r = lam + mo, w = -Math.log(1 - Math.random()) / r;
              if (t + w >= dt) break;
              t += w; if (Math.random() * r < mo) removeBond(); else addBond();
            }
          }
        }
        const dx = C.x - x0; C.phi += dx / SEL.A;
        if (C.x > SEL.LW) { C.x -= SEL.LW; for (const bd of C.bonds) bd.xa -= SEL.LW; }
        C.trace.push([C.t, C.lift >= 0 ? NaN : dx / dt, C.N, dt]); while (C.trace.length && C.trace[0][0] < C.t - 20) C.trace.shift();
      }
      // ------------------------------------------------------------ picture 1: the venule
      const W1 = 980, H1 = 400, WY = 330, SC = W1 / SEL.LW, RP = SEL.A * SC, GAP = 1.4;
      const LG0 = Math.log10(2), LG1 = Math.log10(400), arrowLen = g => 30 + 150 * (Math.log10(g) - LG0) / (LG1 - LG0);
      const gFromLen = L => Math.pow(10, LG0 + Math.max(0, Math.min(1, (L - 30) / 150)) * (LG1 - LG0)), HY = WY - 230;
      const forceCol = (b, f) => { const fo = SEL.fOpt(b) || 15, u = f / fo; return u < 0.45 ? "#60a5fa" : u < 0.8 ? "#34d399" : u < 1.35 ? "#16a34a" : u < 2 ? "#f59e0b" : "#dc2626"; };
      function drawScene() {
        const c = sceneCv.getContext("2d"), b = SEL.BONDS[S.bond], F = SEL.force(S.g, S.mu), L = lig();
        const gr = c.createLinearGradient(0, 0, 0, WY); gr.addColorStop(0, "#fff1f2"); gr.addColorStop(1, "#ffe4e6"); c.fillStyle = gr; c.fillRect(0, 0, W1, WY);
        c.fillStyle = "#fecdd3"; c.fillRect(0, WY, W1, H1 - WY);
        for (let i = 0; i < 9; i++) { const x0 = i * 118 - 20; c.strokeStyle = "#fda4af"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x0, WY + 4); c.quadraticCurveTo(x0 + 59, WY + 58, x0 + 118, WY + 4); c.stroke(); c.fillStyle = "#fb7185"; c.beginPath(); c.ellipse(x0 + 59, WY + 26, 22, 7, 0, 0, 2 * Math.PI); c.fill(); }
        // ligands on the floor, drawn from the painted density
        const floorCol = S.bond === "P" ? b.col : "#a16207";
        for (let i = 0; i < NB; i++) { const n = Math.round(wall[i] * 3); for (let k = 0; k < n; k++) { const x = (i * 2 + 0.3 + k * 0.62) * SC; c.strokeStyle = floorCol; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, WY); c.lineTo(x, WY - 8); c.stroke(); c.fillStyle = floorCol; c.beginPath(); c.arc(x, WY - 9, 2.3, 0, 2 * Math.PI); c.fill(); } }
        c.fillStyle = "#9f1239"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left";
        c.fillText(S.bond === "P" ? "activated endothelium with P-selectin (Weibel–Palade bodies fused)" : S.bond === "slip" ? "floor with a made-up partner that forms slip bonds" : "flow-chamber floor coated with PSGL-1 (as in Yago et al. 2004)", 200, H1 - 10);
        // the flow profile, linear near the wall; the top arrow can be dragged
        const Lt = arrowLen(S.g);
        for (let k = 1; k <= 6; k++) { const y = WY - k * (WY - HY) / 6, len = Lt * k / 6; c.strokeStyle = "rgba(190,18,60,0.55)"; c.fillStyle = "rgba(190,18,60,0.55)"; c.lineWidth = 2; c.beginPath(); c.moveTo(14, y); c.lineTo(14 + len, y); c.stroke(); c.beginPath(); c.moveTo(14 + len + 7, y); c.lineTo(14 + len - 2, y - 4); c.lineTo(14 + len - 2, y + 4); c.closePath(); c.fill(); }
        c.strokeStyle = "rgba(190,18,60,0.4)"; c.beginPath(); c.moveTo(14, WY); c.lineTo(14, HY); c.stroke();
        const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 260);
        c.fillStyle = "#be123c"; c.beginPath(); c.arc(14 + Lt + 12, HY, 8 + 2 * pulse, 0, 2 * Math.PI); c.fill(); c.fillStyle = "#fff"; c.font = "bold 10px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("⇔", 14 + Lt + 12, HY + 4);
        c.fillStyle = "#881337"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("flow: γ̇ = " + fmt(S.g, S.g < 10 ? 1 : 0) + " s⁻¹ · τ = " + fmt(SEL.tau(S.g, S.mu), 2) + " dyn/cm²" + (S.mu > 1 ? " (Ficoll)" : ""), 14, HY - 16);
        // the cell
        const lift = C.lift >= 0 ? C.lift * C.lift * 60 : 0, cx = ((C.x % SEL.LW) + SEL.LW) % SEL.LW * SC, cy = WY - 9 - (SEL.A + GAP) * SC - lift, alpha = C.lift >= 0 ? Math.max(0, 1 - C.lift / 1.6) : 1;
        c.save(); c.globalAlpha = alpha;
        if (C.lift < 0) for (const bd of C.bonds) {
          const xa = bd.xa * SC + (cx - C.x * SC), px = xa + 9, dxp = Math.max(-RP * 0.95, Math.min(RP * 0.95, px - cx)), py = cy + Math.sqrt(RP * RP - dxp * dxp) + 4, fbd = F / C.N;
          c.strokeStyle = forceCol(b, fbd); c.lineWidth = 2.6; c.beginPath(); const n = 7; c.moveTo(xa, WY - 9);
          for (let i = 1; i < n; i++) { const u = i / n, x = xa + (cx + dxp - xa) * u, y = WY - 9 + (py - WY + 9) * u; c.lineTo(x + (i % 2 ? 3 : -3), y); } c.lineTo(cx + dxp, py); c.stroke();
        }
        c.fillStyle = "#e0f2fe"; c.strokeStyle = "#0369a1"; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, RP, 0, 2 * Math.PI); c.fill(); c.stroke();
        for (let i = 0; i < 30; i++) { const a = C.phi + i * 2 * Math.PI / 30, x1 = cx + RP * Math.cos(a), y1 = cy + RP * Math.sin(a), x2 = cx + (RP + 5) * Math.cos(a), y2 = cy + (RP + 5) * Math.sin(a); c.strokeStyle = "#0369a1"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.fillStyle = S.bond === "P" ? (L.q > 0.3 ? "#a16207" : "#cbd5e1") : b.col; c.beginPath(); c.arc(x2, y2, 1.8, 0, 2 * Math.PI); c.fill(); }
        c.fillStyle = "#93c5fd"; for (let k = 0; k < 3; k++) { const a = C.phi + k * 2.1; c.beginPath(); c.ellipse(cx + 0.38 * RP * Math.cos(a), cy + 0.38 * RP * Math.sin(a), 0.26 * RP, 0.18 * RP, a, 0, 2 * Math.PI); c.fill(); }
        c.restore();
        // formulas on the picture
        const fbd = F / Math.max(1, C.N), life = 1 / SEL.koff(b, fbd), held = C.N > 0 && C.lift < 0;
        const bTo = held && C.bonds.length ? [C.bonds[0].xa * SC + (cx - C.x * SC) + 4, WY - 14] : undefined;
        OL.ov.draw(c, W1 - 10, 10, [
          { tpl: "{Ft} = 125 pN/(dyn/cm²) × {tau} = " + fmt(F, 0) + " pN", syms: { Ft: { t: "F", sub: "t", c: "#be123c", to: bTo }, tau: { t: "τ", c: "#be123c", to: [14 + Lt + 12, HY + 10] } } },
          { tpl: held ? "{f} = F_t / N = " + fmt(F, 0) + " / " + C.N + " = " + fmt(fbd, 1) + " pN per bond" : "free: no bond holds the cell", syms: { f: { t: "f", c: forceCol(b, fbd) } } },
          { tpl: held ? "lifetime 1/k_off(f) = " + fmt(life * 1000, 0) + " ms" : "speed v_free = 0.5·γ̇·a = " + fmt(SEL.vFree(S.g), 0) + " µm/s", syms: {} },
          { tpl: "working ligand: " + fmt(100 * L.q, 0) + " % · tethers " + C.tethers + " · let go " + C.detach, syms: {} }], { anchor: "tr", size: 13, dark: false, title: SEL.BONDS[S.bond].short });
        if (C.lift >= 0) { c.fillStyle = "#b91c1c"; c.font = "bold 14px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("let go of the wall", Math.min(W1 - 80, cx + 40), cy - RP - 10); }
        if (!st.done[0]) OL.ov.pointer(c, 14 + Lt + 12, HY + 12, "drag the flow", { below: true });
      }
      // the velocity trace under picture 1
      function drawTrace() {
        const c = traceCv.getContext("2d"), W = 980, H = 190, l = 54, r = W - 12, t = 16, bb = 128; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        const vmax = Math.max(5, SEL.vFree(S.g) * 1.15), t1 = C.t, t0 = t1 - 20, X = tt => l + (r - l) * (tt - t0) / 20, Y = v => bb - (bb - t) * Math.min(1, v / vmax);
        c.strokeStyle = "#cbd5e1"; c.beginPath(); c.moveTo(l, t); c.lineTo(l, bb); c.lineTo(r, bb); c.stroke();
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "right"; c.fillText(fmt(vmax, 0), l - 4, t + 8); c.fillText("0", l - 4, bb + 4);
        c.save(); c.translate(12, (t + bb) / 2); c.rotate(-Math.PI / 2); c.textAlign = "center"; c.fillText("speed (µm/s)", 0, 0); c.restore();
        c.strokeStyle = "#0369a1"; c.lineWidth = 1.6; c.beginPath(); let on = false;
        for (const p of C.trace) { if (!isFinite(p[1])) { on = false; continue; } const x = X(p[0]), y = Y(p[1]); if (on) c.lineTo(x, y); else c.moveTo(x, y); on = true; } c.stroke();
        const m = SEL.mean(SEL.BONDS[S.bond], S.g, S.mu, rhoBar() * lig().q);
        c.strokeStyle = "#f97316"; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(l, Y(m.v)); c.lineTo(r, Y(m.v)); c.stroke(); c.setLineDash([]);
        const yN = n => H - 8 - 6 * n; c.fillStyle = "rgba(22,163,74,0.35)"; for (const p of C.trace) { const x = X(p[0]); c.fillRect(x, yN(p[2]), Math.max(1, (r - l) * p[3] / 20), 6 * p[2]); }
        c.fillStyle = "#166534"; c.textAlign = "right"; c.fillText("bonds", l - 4, H - 12);
        const tm = traceMean(); c.textAlign = "left"; c.fillStyle = "#0f172a"; c.font = "12px -apple-system, sans-serif";
        c.fillText("last 20 s: mean speed " + (isFinite(tm) ? fmt(tm, 1) : "–") + " µm/s (blue) · model average " + fmt(m.v, 1) + " µm/s (orange dashes) · time stopped in the model " + fmt(100 * m.stop, 0) + " %", l + 4, 12);
      }
      // ------------------------------------------------------------ picture 2: lifetime against force, and the two pathways
      const FMAX = 120;
      function drawLife() {
        const c = lifeCv.getContext("2d"), W = 560, H = 320, l = 50, bb = H - 38, t = 30, r = W - 14; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, bb, t, r, "force on one bond f (pN)", "bond lifetime 1/k_off (s)");
        const X = f => l + (r - l) * f / FMAX, Y = s => bb - (bb - t) * Math.min(1, s / 1.8);
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (let f = 0; f <= FMAX; f += 20) c.fillText(String(f), X(f), bb + 13); c.textAlign = "right"; for (const s of [0, 0.5, 1, 1.5]) c.fillText(String(s), l - 4, Y(s) + 4);
        for (const [k, b] of Object.entries(SEL.BONDS)) { const me = k === S.bond; c.strokeStyle = b.col; c.globalAlpha = me ? 1 : 0.35; c.lineWidth = me ? 3 : 1.6; c.beginPath(); for (let i = 0; i <= 240; i++) { const f = FMAX * i / 240, y = Y(1 / SEL.koff(b, f)); i ? c.lineTo(X(f), y) : c.moveTo(X(f), y); } c.stroke(); c.globalAlpha = 1; }
        const b = SEL.BONDS[S.bond], F = SEL.force(S.g, S.mu), f = F / Math.max(1, C.N), fo = SEL.fOpt(b);
        c.strokeStyle = "#475569"; c.setLineDash([4, 3]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(X(Math.min(F, FMAX)), t); c.lineTo(X(Math.min(F, FMAX)), bb); c.stroke(); c.setLineDash([]);
        c.fillStyle = "#475569"; c.textAlign = "center"; c.fillText("F_t = " + fmt(F, 0) + " pN" + (F > FMAX ? " →" : ""), X(Math.min(F, FMAX)), t - 6);
        c.fillStyle = b.col; c.beginPath(); c.arc(X(Math.min(f, FMAX)), Y(1 / SEL.koff(b, f)), 6, 0, 2 * Math.PI); c.fill();
        if (fo > 0) OL.ov.draw(c, r, t + 4, [{ tpl: "{fs} = (f_c f_s/(f_c + f_s))·ln(k_c f_s/(k_s f_c)) = " + fmt(fo, 1) + " pN", syms: { fs: { t: "f", sub: "*", c: b.col, to: [X(fo), Y(1 / SEL.koff(b, fo))] } } }], { anchor: "tr", size: 12, dark: false, title: "longest lifetime" });
        c.textAlign = "left"; Object.entries(SEL.BONDS).forEach(([k, bd], i) => { c.fillStyle = bd.col; c.fillRect(r - 150, t + 92 + i * 15, 10, 10); c.fillStyle = "#334155"; c.fillText(bd.short, r - 136, t + 101 + i * 15); });
      }
      function drawPath() {
        const c = pathCv.getContext("2d"), W = 400, H = 320, l = 50, bb = H - 38, t = 30, r = W - 12; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, bb, t, r, "force on one bond f (pN)", "rate of leaving (1/s, log)");
        const b = SEL.BONDS[S.bond], X = f => l + (r - l) * f / FMAX, Y = k => bb - (bb - t) * (Math.log10(Math.max(1e-3, k)) + 2) / 4.5;
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "right"; for (const k of [0.01, 0.1, 1, 10, 100]) c.fillText(String(k), l - 4, Y(k) + 4); c.textAlign = "center"; for (let f = 0; f <= FMAX; f += 40) c.fillText(String(f), X(f), bb + 13);
        const curve = (fn, col, w, dash) => { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); for (let i = 0; i <= 200; i++) { const f = FMAX * i / 200, y = Y(fn(f)); i ? c.lineTo(X(f), y) : c.moveTo(X(f), y); } c.stroke(); c.setLineDash([]); };
        if (b.kc > 0) curve(f => b.kc * Math.exp(-f / b.fc), "#2563eb", 2, [5, 4]);
        curve(f => b.ks * Math.exp(f / b.fs), "#dc2626", 2, [5, 4]); curve(f => SEL.koff(b, f), "#0f172a", 3);
        c.textAlign = "left"; c.font = "12px -apple-system, sans-serif"; c.fillStyle = "#2563eb"; c.fillText(b.kc > 0 ? "catch pathway: k_c·e^(−f/f_c)" : "no catch pathway", l + 8, t + 4); c.fillStyle = "#dc2626"; c.fillText("slip pathway: k_s·e^(f/f_s)", l + 8, t + 20); c.fillStyle = "#0f172a"; c.fillText("sum = k_off(f)", l + 8, t + 36);
      }
      let lifeDrag = false;
      const lifeToF = e => { const r = lifeCv.getBoundingClientRect(), x = (e.clientX - r.left) * 560 / r.width; return Math.max(0.5, Math.min(FMAX, (x - 50) / (560 - 64) * FMAX)); };
      const setForce = F => { S.g = Math.max(2, Math.min(400, F / (SEL.CF * 0.01 * S.mu))); gSl.set(S.g); scheduleUpdate(); };
      lifeCv.addEventListener("mousedown", e => { lifeDrag = true; setForce(lifeToF(e)); });
      // ------------------------------------------------------------ picture 3: the shear ramp
      const LEVELS = Array.from({ length: 14 }, (_, i) => 2 * Math.pow(200, i / 13));
      function newRun(mu) { const run = { bond: S.bond, mu, rho: rhoBar() * lig().q, pts: [], done: false, seed: 1000 + R.runs.length * 77 + Math.round(mu * 10) }; R.runs.push(run); if (R.runs.length > 6) R.runs.shift(); return run; }
      function rampLevel(run, g) {
        const rnd = SEL.rng(run.seed + Math.round(g * 100)), b = SEL.BONDS[run.bond]; let v = 0, kept = 0, stopT = 0, tt = 0;
        for (let i = 0; i < 40; i++) { const s = SEL.simulate(b, g, run.mu, run.rho, 30, rnd); v += s.v; kept += s.detached ? 0 : 1; stopT += s.tStop; tt += s.t; }
        run.pts.push({ g, F: SEL.force(g, run.mu), v: v / 40, roll: kept / 40, stop: stopT / tt });
      }
      function startRamp(mus) { R.job = { mus: [...mus], mi: 0, li: 0, last: 0, run: newRun(mus[0]) }; }
      function rampTick(now) {
        const j = R.job; if (!j || now - j.last < 170) return; j.last = now;
        rampLevel(j.run, LEVELS[j.li]); j.li++;
        rampMsg.textContent = `${SEL.BONDS[j.run.bond].short}${j.run.mu > 1 ? " in 6 % Ficoll" : ""}: flow ${j.li} of ${LEVELS.length} · 40 cells × 30 s each`;
        if (j.li >= LEVELS.length) { j.run.done = true; j.mi++; if (j.mi < j.mus.length) { j.li = 0; j.run = newRun(j.mus[j.mi]); } else { R.job = null; rampMsg.textContent = "finished: " + R.runs.length + " run(s) on the plot"; update(); } }
        drawRamp();
      }
      function drawRamp() {
        const c = rampCv.getContext("2d"), W = 980, H = 340; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        const byF = S.xaxis === "F", xr = byF ? [2, 1500] : [2, 400], P1 = { l: 64, r: 470, t: 34, b: H - 44 }, P2 = { l: 566, r: 966, t: 34, b: H - 44 };
        const lx = (P, v) => P.l + (P.r - P.l) * (Math.log10(v) - Math.log10(xr[0])) / (Math.log10(xr[1]) - Math.log10(xr[0]));
        const yV = v => P1.b - (P1.b - P1.t) * (Math.log10(Math.max(0.1, Math.min(1000, v))) + 1) / 4, yR = s => P2.b - (P2.b - P2.t) * s;
        for (const [P, yl] of [[P1, "mean rolling speed (µm/s, log)"], [P2, "caught cells still rolling after 30 s"]]) {
          c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.beginPath(); c.moveTo(P.l, P.t); c.lineTo(P.l, P.b); c.lineTo(P.r, P.b); c.stroke();
          c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(byF ? "tether force F_t (pN, log)" : "wall shear rate γ̇ (s⁻¹, log)", (P.l + P.r) / 2, H - 8);
          for (const v of byF ? [2, 5, 10, 20, 50, 100, 200, 500, 1000] : [2, 5, 10, 20, 50, 100, 200, 400]) { c.fillText(String(v), lx(P, v), P.b + 13); }
          c.save(); c.translate(P.l - 44, (P.t + P.b) / 2); c.rotate(-Math.PI / 2); c.fillText(yl, 0, 0); c.restore();
        }
        c.textAlign = "right"; for (const v of [0.1, 1, 10, 100, 1000]) c.fillText(String(v), P1.l - 4, yV(v) + 4); for (const s of [0, 0.5, 1]) c.fillText(fmt(100 * s, 0) + " %", P2.l - 4, yR(s) + 4);
        c.strokeStyle = "#94a3b8"; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(P2.l, yR(0.5)); c.lineTo(P2.r, yR(0.5)); c.stroke(); c.setLineDash([]); c.fillStyle = "#64748b"; c.textAlign = "left"; c.fillText("half still rolling: the threshold sits where a curve first crosses this line", P2.l + 6, yR(0.5) - 5);
        R.runs.forEach((run, ri) => {
          const b = SEL.BONDS[run.bond], col = b.col, fic = run.mu > 1, xv = p => byF ? p.F : p.g;
          c.globalAlpha = 0.6; c.strokeStyle = col; c.lineWidth = 1.4; c.setLineDash(fic ? [2, 3] : [6, 4]);
          for (const [P, fy] of [[P1, m => yV(m.v)], [P2, m => yR(m.roll(30))]]) { c.beginPath(); for (let i = 0; i <= 120; i++) { const g = 2 * Math.pow(200, i / 120), m = SEL.mean(b, g, run.mu, run.rho), xx = lx(P, byF ? m.F : g); if (xx < P.l || xx > P.r) continue; i ? c.lineTo(xx, fy(m)) : c.moveTo(xx, fy(m)); } c.stroke(); }
          c.setLineDash([]); c.globalAlpha = 1;
          for (const [P, fy] of [[P1, p => yV(p.v)], [P2, p => yR(p.roll)]]) {
            c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); run.pts.forEach((p, i) => { const xx = lx(P, xv(p)); i ? c.lineTo(xx, fy(p)) : c.moveTo(xx, fy(p)); }); c.stroke();
            for (const p of run.pts) { const xx = lx(P, xv(p)), yy = fy(p); c.fillStyle = fic ? "#fff" : col; c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); if (fic) c.rect(xx - 4, yy - 4, 8, 8); else c.arc(xx, yy, 4, 0, 2 * Math.PI); c.fill(); c.stroke(); }
          }
          c.fillStyle = col; c.font = "12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText((fic ? "□ " : "● ") + b.short + (fic ? " · 6 % Ficoll (2.6 cP)" : " · plain medium") + (run.rho < 0.999 ? " · ligand " + fmt(100 * run.rho, 0) + " %" : ""), P1.l + 8, P1.t + 4 + ri * 15);
        });
        if (!R.runs.length) { c.fillStyle = "#94a3b8"; c.font = "13px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("press “run the ramp”", W / 2, H / 2); }
      }
      // ------------------------------------------------------------ picture 4: the ligand on PSGL-1 and its enzymes
      const SLEX = { 1: ["GalNAc", [0, 0], null, ""], 2: ["Gal", [-1, 1], 1, "β3"], 3: ["GlcNAc", [1, 1], 1, "β6"], 4: ["Gal", [1, 2], 3, "β4"], 5: ["Fuc", [2, 1], 3, "α3"], 6: ["Neu5Ac", [1, 3], 4, "α3"] };
      let pills = [];
      function drawMol() {
        const c = molCv.getContext("2d"), W = 560, H = 340, L = lig(), b = SEL.BONDS[S.bond], selCell = S.bond === "P" ? "endothelium" : "leukocyte", psCell = S.bond === "P" ? "leukocyte" : "flow-chamber floor";
        c.clearRect(0, 0, W, H); c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
        c.fillStyle = S.bond === "P" ? "#fecdd3" : "#e0f2fe"; c.fillRect(0, 0, W, 22); c.fillStyle = S.bond === "P" ? "#e0f2fe" : "#fef3c7"; c.fillRect(0, H - 22, W, 22);
        c.fillStyle = "#334155"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(b.short + " on the " + selCell, 8, 15); c.fillText("PSGL-1 on the " + psCell, 8, H - 7);
        for (let k = 0; k < 3; k++) { c.fillStyle = "#e2e8f0"; c.strokeStyle = "#64748b"; c.beginPath(); c.ellipse(300, 28 + k * 9, 16, 5, 0, 0, 2 * Math.PI); c.fill(); c.stroke(); }
        c.fillStyle = "rgba(37,99,235,0.12)"; c.strokeStyle = b.col; c.lineWidth = 2; c.beginPath(); c.ellipse(300, 92, 190, 46, 0, 0, 2 * Math.PI); c.fill(); c.stroke();
        c.fillStyle = b.col; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("lectin domain of " + b.short, 300, 84); c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#475569"; c.fillText("(EGF domain and consensus repeats above)", 300, 100);
        const ca = [380, 132]; c.fillStyle = "#facc15"; c.strokeStyle = "#a16207"; c.beginPath(); c.arc(ca[0], ca[1], 7, 0, 2 * Math.PI); c.fill(); c.stroke(); c.fillStyle = "#713f12"; c.font = "bold 10px -apple-system, sans-serif"; c.fillText("Ca²⁺", ca[0] + 22, ca[1] + 4);
        // the N-terminal peptide of PSGL-1, its three tyrosines and the threonine that carries the glycan
        c.strokeStyle = "#475569"; c.lineWidth = 3; c.beginPath(); c.moveTo(120, 262); for (let x = 120; x <= 470; x += 10) c.lineTo(x, 262 + 3 * Math.sin(x / 9)); c.stroke();
        c.lineWidth = 6; c.strokeStyle = "#94a3b8"; c.beginPath(); c.moveTo(470, 262); c.quadraticCurveTo(520, 270, 528, H - 22); c.stroke();
        for (let k = 0; k < 6; k++) SNFG.symbol(c, 496 + k * 4.5, 270 + k * 9, "GalNAc", 6, { lw: 0.6 });
        const tyrX = [150, 190, 230], tyrOn = L.tyr > 0.5;
        tyrX.forEach(x => { c.fillStyle = tyrOn ? "#fde68a" : "#e5e7eb"; c.strokeStyle = "#92400e"; c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; c.lineTo(x + 9 * Math.cos(a), 262 + 9 * Math.sin(a)); } c.closePath(); c.fill(); c.stroke(); c.fillStyle = "#78350f"; c.font = "9px -apple-system, sans-serif"; c.fillText("Tyr", x, 265); if (tyrOn) { c.fillStyle = "#b45309"; c.font = "bold 10px -apple-system, sans-serif"; c.fillText("SO₃⁻", x, 244); } });
        c.fillStyle = "#475569"; c.font = "10px -apple-system, sans-serif"; c.fillText("Thr", 330, 282);
        const fade = { 2: !L.core1, 3: L.core2 < 0.5, 4: L.core2 < 0.5, 5: L.core2 < 0.5 || L.fuc < 0.5, 6: L.core2 < 0.5 || L.sia < 0.5 };
        const Pn = SNFG.tree(c, SLEX, 330, 248, 28, 20, { fade, fs: 10 });
        // contacts named in Essentials ch. 34: sulfated tyrosines, the fucose on the Ca²⁺, the galactose and the sialic acid
        const ellY = x => 92 + 46 * Math.sqrt(Math.max(0, 1 - ((x - 300) / 190) ** 2));
        const contact = (p, q2, okc) => { c.strokeStyle = okc ? "#16a34a" : "#dc2626"; c.lineWidth = okc ? 2 : 1.4; c.setLineDash(okc ? [3, 3] : [2, 4]); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q2[0], q2[1]); c.stroke(); c.setLineDash([]); if (!okc) { c.fillStyle = "#dc2626"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText("✗", (p[0] + q2[0]) / 2 + 7, (p[1] + q2[1]) / 2); } };
        const binds = L.q > 0.3;
        tyrX.forEach(x => contact([x, 236], [x + 10, ellY(x + 10)], tyrOn));
        contact([Pn[5][0], Pn[5][1] - 10], ca, !fade[5]); contact([Pn[6][0], Pn[6][1] - 10], [Pn[6][0], ellY(Pn[6][0])], !fade[6]); contact([Pn[4][0] - 10, Pn[4][1]], [Pn[4][0] - 16, ellY(Pn[4][0] - 16)], !fade[4]);
        c.fillStyle = binds ? "#166534" : "#b91c1c"; c.font = "bold 13px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(binds ? "binds: working ligand " + fmt(100 * L.q, 0) + " %" : "hardly binds: working ligand " + fmt(100 * L.q, 0) + " %", 230, 312);
        // the enzymes as pills on the picture: click one to knock it out
        pills = [];
        const pill = (gene, text, x, y) => { const on = S.G[gene]; c.font = "bold 11px -apple-system, sans-serif"; const w = c.measureText(text).width + 14; c.fillStyle = on ? "#dcfce7" : "#fee2e2"; c.strokeStyle = on ? "#16a34a" : "#dc2626"; c.lineWidth = 1.3; c.beginPath(); if (c.roundRect) c.roundRect(x, y - 13, w, 18, 9); else c.rect(x, y - 13, w, 18); c.fill(); c.stroke(); c.fillStyle = on ? "#166534" : "#991b1b"; c.textAlign = "left"; c.fillText(text, x + 7, y); if (!on) { c.strokeStyle = "#991b1b"; c.beginPath(); c.moveTo(x + 5, y - 4); c.lineTo(x + w - 5, y - 4); c.stroke(); } pills.push({ gene, x, y: y - 13, w, h: 18 }); };
        pill("COSMC", "C1GalT1 + Cosmc", 180, 224); pill("GCNT1", "C2GnT-I", 372, 254); pill("ST3GAL4", "ST3Gal-4", 394, 162); pill("FUT7", "FUT-VII", 408, 216); pill("FUT4", "FUT-IV", 474, 216); pill("SLC35C1", "SLC35C1 (GDP-Fuc)", 408, 192); pill("TYR", "3 Tyr (sulfated)", 118, 300);
      }
      molCv.addEventListener("click", e => { const r = molCv.getBoundingClientRect(), x = (e.clientX - r.left) * 560 / r.width, y = (e.clientY - r.top) * 340 / r.height; const p = pills.find(p => x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h); if (p) { S.G[p.gene] = !S.G[p.gene]; S.preset = "custom"; preSel.value = "custom"; update(); } });
      function drawBars() {
        const c = barCv.getContext("2d"), W = 400, H = 340; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("each cell type at " + fmt(S.g, 0) + " s⁻¹ on " + SEL.BONDS[S.bond].short + " (model average)", 10, 18);
        c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#0284c7"; c.fillRect(10, 28, 10, 8); c.fillStyle = "#334155"; c.fillText("caught: tethering rate, % of a healthy neutrophil", 24, 36);
        c.fillStyle = "#0f766e"; c.fillRect(10, 42, 10, 8); c.fillStyle = "#334155"; c.fillText("of the caught cells: still rolling after 30 s", 24, 50);
        const rows = Object.entries(SEL.PRESETS).map(([k, p]) => [p.name, SEL.ligand(p.G, { fucose: p.fucose, bond: S.bond })]).concat([["your cell now", lig()]]);
        rows.forEach(([name, L], i) => { const y = 66 + i * 45, m = SEL.mean(SEL.BONDS[S.bond], S.g, S.mu, rhoBar() * L.q), v = m.roll(30), me = i === rows.length - 1;
          c.fillStyle = me ? "#0f172a" : "#334155"; c.font = (me ? "bold " : "") + "12px -apple-system, sans-serif"; c.fillText(name, 10, y + 15);
          for (const [k, val, col] of [[0, L.q, "#0284c7"], [1, v, "#0f766e"]]) { const yy = y + 2 + k * 15; c.fillStyle = "#e2e8f0"; c.fillRect(170, yy, 180, 11); c.fillStyle = col; c.fillRect(170, yy, 180 * Math.min(1, val), 11); c.fillStyle = "#0f172a"; c.font = "11px -apple-system, sans-serif"; c.fillText(fmt(100 * val, 0) + " %", 356, yy + 10); }
        });
      }
      // ------------------------------------------------------------ steps, cards and controls
      const steps = [
        { title: "Step 1: watch a leukocyte roll", guide: { what: "A leukocyte with L-selectin on its microvilli rolls over PSGL-1 at 40 s⁻¹ (0.4 dyn/cm²); the blood pulls each bond with F_t/N.", why: "“A cell rolls by forming new adhesive bonds at the leading edge to replace bonds that dissociate at the trailing edge” (McEver and Zhu 2010): it stops while bonds hold and moves while none does.", doit: "Watch picture 1 and the trace for 15 seconds; read the force per bond and the lifetime on the picture.", see: "Stop and go: flat zero stretches (held) and short spikes (free); the bond colours show the load." }, ok: () => C.t >= 15 },
        { title: "Step 2: drop the flow below the threshold", guide: { what: "Drag the top flow arrow to the left until γ̇ is 10 s⁻¹ or less, with L-selectin.", why: "Below the threshold each bond carries too little force for its long-lived catch state, so it breaks within milliseconds (Essentials ch. 34: leukocytes “roll faster and more unstably and then detach”).", doit: "Predict first: will a slower flow help the cell to hold on? Then drag, set the speed to 4 × faster and watch the counter “let go” on the picture.", see: "Short stops, long free runs, and sooner or later the cell lets go of the wall." }, ok: () => C.lowL >= 8 },
        { title: "Step 3: a slip bond has no threshold", guide: { what: "Switch the bond to the made-up slip bond and keep the flow low.", why: "A slip bond lives longest at zero force, so a slow flow only helps it; the threshold needs a catch bond (Yago et al. 2004).", doit: "Choose “a plain slip bond” and watch for 5 seconds at 10 s⁻¹ or less.", see: "The cell holds and crawls along; compare the lifetime curves in picture 2." }, ok: () => C.lowSlip >= 5 },
        { title: "Step 4: run the flow-chamber ramp", guide: { what: "Picture 3 runs 40 cells for 30 s at each of 14 flows, as in a flow-chamber experiment.", why: "Yago et al. 2004 found that rolling gets slower and more regular from the threshold up to an optimal shear, and faster and less regular above it.", doit: "Choose L-selectin, press “run the ramp”, and answer the card “The shear threshold”.", see: "Few cells keep rolling at low flow; the rolling speed dips to a minimum at the optimum, then rises." }, ok: () => R.runs.some(r => r.bond === "L" && r.done) && !!(fb.list.ramp.asked.thr && fb.list.ramp.asked.thr.shown) },
        { title: "Step 5: force, not flow (Ficoll)", guide: { what: "6 % Ficoll raises the viscosity 2.6-fold, so the same shear rate pulls 2.6 times harder on the bonds.", why: "If force sets the threshold, the curves must line up when plotted against force, not against shear rate (Yago et al. 2004).", doit: "Press “run with and without Ficoll”, then switch the x-axis between shear rate and force.", see: "Against shear rate the Ficoll curve sits 2.6-fold to the left; against force the two curves fall on top of each other." }, ok: () => R.runs.some(r => r.mu > 1 && r.done) && R.runs.some(r => r.mu === 1 && r.done) && S.xaxis === "F" },
        { title: "Step 6: break the ligand", guide: { what: "PSGL-1 binds selectins through sialyl Lewis x on one core 2 O-glycan plus sulfated tyrosines.", why: "Each enzyme adds one piece; without the fucose (FUT-VII, or GDP-fucose in the Golgi) the ligand fails, as in leukocyte adhesion deficiency type II (Essentials ch. 34 and 45).", doit: "Click the enzyme pills in picture 4, then choose the LAD-II preset and after it LAD-II with dietary fucose.", see: "Without fucose the cells are rarely caught and do not roll; fucose brings part of the ligand back." }, ok: () => S.seen.has("lad2") && S.seen.has("lad2f") },
      ];
      const g8chips = OL.formulas.chips(steps, st, k => { st.step = k; update(); });
      const fb = OL.formulas.boards({ colors: {}, onLight: () => {}, onPick: () => {}, onChange: () => update() }, { roll: ["force", "balance", "share", "vel"], bond: ["life", "stop"], ramp: ["thr", "ficoll"], lig: ["slex", "three", "lad", "drugs"] });
      function cards() {
        const b = SEL.BONDS[S.bond], F = SEL.force(S.g, S.mu), n = Math.max(1, C.N), f1 = F / n, L = lig(), rho = rhoBar() * L.q, m = SEL.mean(b, S.g, S.mu, rho), rg = SEL.range(b, S.mu, rho), bL = SEL.BONDS.L, tm = traceMean();
        const lad = SEL.ligand(SEL.PRESETS.lad2.G, { bond: S.bond }), ladf = SEL.ligand(SEL.PRESETS.lad2f.G, { fucose: true, bond: S.bond });
        return [
          { id: "force", steps: [0, 1, 4], title: "From flow to force on the bonds", lhs: "Ft", rhs: "{c} × {tau}", terms: { Ft: { sym: "F<sub>t</sub>" }, c: { sym: "c", val: "125 pN/(dyn/cm²)", how: "tether force per unit wall shear stress for a neutrophil of radius 4.25 µm (Yago et al. 2004)" }, tau: { sym: "τ", val: fmt(SEL.tau(S.g, S.mu), 2) + " dyn/cm²", how: "wall shear stress τ = μ·γ̇ = " + S.mu + " cP × " + fmt(S.g, 0) + " s⁻¹ (1 cP = 0.01 dyn·s/cm²)" } }, result: fmt(F, 1) + " pN",
            ask: { label: "A 3-µm microsphere carries 119 pN per dyn/cm². At 50 s⁻¹ in medium of 1 cP, what force pulls on its rear tether? (pN)", answer: 59.5, unit: "pN", tol: 0.03 },
            quotes: [{ src: "selectins/yago2004.txt", text: "13.2, 119, and 125 pN/(dyn/cm2) for 1-μm microspheres, 3-μm microspheres, and 4.25-μm neutrophils, respectively.", cite: "Yago et al. 2004, the conversion from shear stress to tether force" }, { src: "selectins/yago2004.txt", text: "wall shear rates up to 50 s−1 (potential tether forces up to 60 pN)", cite: "Yago et al. 2004, 3-µm microspheres: your answer to the question" }, { src: "selectins/mcever2010.txt", text: "The product of shear rate and viscosity is shear stress, a measure of tangential force per unit area, usually expressed in a unit of dyne/cm2", cite: "McEver and Zhu 2010" }] },
          { id: "balance", steps: [0], title: "Why the bond pulls harder than the flow pushes", lhs: "Fs", rhs: "{Ft} × cos {al}", terms: { Fs: { sym: "F<sub>s</sub>" }, Ft: { sym: "F<sub>t</sub>", val: fmt(F, 1) + " pN", card: "force" }, al: { sym: "α", val: "62.3°", how: "the angle of the rear tether to the wall for a neutrophil (Yago et al. 2004)" } }, result: fmt(F * Math.cos(SEL.ALPHA * Math.PI / 180), 1) + " pN of drag along the wall",
            ask: { label: "Per dyn/cm² of wall shear stress, how large is the drag F_s along the wall for the neutrophil? (pN)", answer: 125 * Math.cos(SEL.ALPHA * Math.PI / 180), unit: "pN", tol: 0.03 },
            deriv: ["The balance along the wall", ["The flow pushes the cell with F<sub>s</sub> and turns it with a torque T<sub>s</sub>; the bonds at the trailing edge pull back with F<sub>t</sub> and the wall pushes up on the cell bottom.", "If the push from the wall is straight up (no friction), only the tether holds the cell along the wall: F<sub>t</sub>·cos α = F<sub>s</sub>.", "The tether is steep (α = 62.3°), so F<sub>t</sub> = F<sub>s</sub>/cos α ≈ 2.15·F<sub>s</sub>: the bond carries about twice the drag."]],
            quotes: [{ src: "selectins/mcever2010.txt", text: "Fs and Ts must be balanced by a tensile force Ft on the adhesive bonds at the trailing edge and a compressive force Fc on the cell bottom.", cite: "McEver and Zhu 2010" }, { src: "selectins/yago2004.txt", text: "75.9° and 62.3° for 3-μm microspheres and neutrophils, respectively", cite: "Yago et al. 2004, the tether angle α" }] },
          { id: "share", steps: [0], title: "Bonds share the load", lhs: "f", rhs: "{Ft} / {N}", terms: { f: { sym: "f" }, Ft: { sym: "F<sub>t</sub>", val: fmt(F, 1) + " pN", card: "force" }, N: { sym: "N", val: String(n), how: "bonds holding the cell right now (equal sharing is a model assumption)" } }, result: fmt(f1, 1) + " pN per bond",
            quotes: [{ src: "selectins/mcever2010.txt", text: "A rolling cell stops when the adhesive bond (or bond cluster) can withstand the force required to balance the maximal force and torque applied to the cell", cite: "McEver and Zhu 2010" }, { src: "selectins/mcever2010.txt", text: "L-selectin and PSGL-1 are concentrated on the tips of microvilli; this enhances tethering by increasing the contacts with ligands on endothelial cells", cite: "McEver and Zhu 2010" }] },
          { id: "vel", steps: [0, 1, 2], title: "Rolling speed: stops and free runs", lhs: "v", rhs: "{vf} × {Tg} / ({Tg} + {Ts})", terms: { v: { sym: "v̄" }, vf: { sym: "v<sub>free</sub>", val: fmt(SEL.vFree(S.g), 1) + " µm/s", how: "0.5·γ̇·a: a free cell near the wall moves at about half the fluid speed at its centre (a model value)" }, Tg: { sym: "T<sub>go</sub>", val: fmt(1000 * m.Tg, 0) + " ms", how: "mean free run, 1/(k<sub>cap</sub>ρ + k<sub>lift</sub>)" }, Ts: { sym: "T<sub>stop</sub>", val: fmt(1000 * m.Ts, 0) + " ms", card: "stop" } }, result: fmt(m.v, 2) + " µm/s",
            sim: { what: "the cell in picture 1 over the last 20 s", val: isFinite(tm) ? fmt(tm, 2) + " µm/s" : "not yet", agree: isFinite(tm) ? Math.abs(tm - m.v) <= 0.5 * m.v + 0.5 : null, why: "one cell for 20 s is a small sample: stops last a random time, so the trace scatters around the average" },
            quotes: [{ src: "selectins/mcever2010.txt", text: "The velocity of a rolling cell is primarily determined by the off-rates of adhesive bonds at the trailing edge of the cell.", cite: "McEver and Zhu 2010" }, { src: "selectins/mcever2010.txt", text: "A cell rolls by forming new adhesive bonds at the leading edge to replace bonds that dissociate at the trailing edge.", cite: "McEver and Zhu 2010" }] },
          { id: "life", steps: [1, 2], title: "Two ways out of a selectin bond", lhs: "t", rhs: "1 / ({kc} e<sup>−f/{fc}</sup> + {ks} e<sup>f/{fs}</sup>)", terms: { t: { sym: "lifetime" }, kc: { sym: "k<sub>c</sub>", val: b.kc + " s⁻¹", how: "catch pathway at zero force (model value)" }, fc: { sym: "f<sub>c</sub>", val: b.fc + " pN", how: "force that closes the catch pathway e-fold (model value)" }, ks: { sym: "k<sub>s</sub>", val: b.ks + " s⁻¹", how: "slip pathway at zero force (model value)" }, fs: { sym: "f<sub>s</sub>", val: b.fs + " pN", how: "force that opens the slip pathway e-fold (model value)" } }, result: fmt(1000 / SEL.koff(b, f1), 0) + " ms at f = " + fmt(f1, 1) + " pN",
            ask: { label: "With the L-selectin values (k_c = 60 s⁻¹, f_c = 7 pN, k_s = 0.3 s⁻¹, f_s = 40 pN), at which force does the bond last longest? (pN)", answer: SEL.fOpt(bL), unit: "pN", tol: 0.02 },
            deriv: ["Where the lifetime peaks", ["The lifetime is longest where k<sub>off</sub> is smallest: dk<sub>off</sub>/df = −(k<sub>c</sub>/f<sub>c</sub>)e<sup>−f/f<sub>c</sub></sup> + (k<sub>s</sub>/f<sub>s</sub>)e<sup>f/f<sub>s</sub></sup> = 0.", "So e<sup>f(1/f<sub>c</sub> + 1/f<sub>s</sub>)</sup> = k<sub>c</sub>f<sub>s</sub>/(k<sub>s</sub>f<sub>c</sub>), and f* = (f<sub>c</sub>f<sub>s</sub>/(f<sub>c</sub> + f<sub>s</sub>))·ln(k<sub>c</sub>f<sub>s</sub>/(k<sub>s</sub>f<sub>c</sub>)).", "Without a catch pathway (k<sub>c</sub> = 0) the lifetime only falls with force: a slip bond (Bell 1978)."]],
            quotes: [{ src: "selectins/pereverzev2005_abstract.txt", text: "We describe analytically how these results are supported by a physical model whereby the ligand escapes the receptor binding site via two alternative routes, a catch-pathway that is opposed by the applied force and a slip-pathway that is promoted by force.", cite: "Pereverzev et al. 2005 (abstract)" }, { src: "selectins/yago2004.txt", text: "Low forces decrease L-selectin–PSGL-1 off-rates (catch bonds), whereas higher forces increase off-rates (slip bonds).", cite: "Yago et al. 2004" }, { src: "essentials4/ch34.txt", text: "At threshold levels, the force actually strengthens the bonds, which prolongs their lifetimes. These are called “catch bonds.” As the flow rate increases further, the applied force begins to weaken the bonds, which shortens their lifetimes. These are called “slip bonds.”", cite: "Essentials ch. 34" }] },
          { id: "stop", steps: [0, 1], title: "How long a stop lasts", lhs: "Ts", rhs: "T<sub>1</sub>, with T<sub>n</sub> = (1 + {lam} T<sub>n+1</sub>) / {mun}", terms: { Ts: { sym: "T<sub>stop</sub>" }, lam: { sym: "λ<sub>n</sub>", val: "(" + SEL.DEF.M + " − n)·" + SEL.DEF.kf + " s⁻¹·" + fmt(rho, 2), how: "new bonds form at the free contact sites (M = 6 sites and k<sub>f</sub> = 0.5 s⁻¹ are model values)" }, mun: { sym: "μ<sub>n</sub>", val: "n·k<sub>off</sub>(F<sub>t</sub>/n)", card: "life" } }, result: fmt(1000 * m.Ts, 0) + " ms (one bond alone: " + fmt(1000 / SEL.koff(b, F), 0) + " ms)",
            ask: { label: "No new bonds (k_f = 0): how long does a stop last with one L-selectin bond pulled by 50 pN? (ms)", answer: 1000 / SEL.koff(bL, 50), unit: "ms", tol: 0.03 },
            deriv: ["The recursion", ["From n bonds the cell must first fall to n − 1. It waits 1/(λ<sub>n</sub> + μ<sub>n</sub>), then loses a bond (probability μ<sub>n</sub>/(λ<sub>n</sub> + μ<sub>n</sub>)) or gains one and must come back down from n + 1.", "So T<sub>n</sub> = 1/(λ<sub>n</sub> + μ<sub>n</sub>) + (λ<sub>n</sub>/(λ<sub>n</sub> + μ<sub>n</sub>))(T<sub>n+1</sub> + T<sub>n</sub>), which gives T<sub>n</sub> = (1 + λ<sub>n</sub>T<sub>n+1</sub>)/μ<sub>n</sub>, starting from T<sub>M</sub> = 1/μ<sub>M</sub>.", "Check: with no new bonds (λ = 0), T<sub>stop</sub> = 1/k<sub>off</sub>(F<sub>t</sub>), the lifetime of a single tether.", "The same recursion gives the residence time of a multivalent antibody in the Immunology Lab (I4)."]] },
          { id: "thr", steps: [3], title: "The shear threshold", lhs: "thr", rhs: "the lowest flow at which half of the caught cells still roll after 30 s", terms: { thr: { sym: "threshold" } }, result: rg ? "model, " + b.short + (S.mu > 1 ? " in Ficoll" : "") + ": threshold " + fmt(rg.thr, 0) + " s⁻¹, slowest rolling (optimum) " + fmt(rg.opt, 0) + " s⁻¹, stable up to " + fmt(rg.end, 0) + " s⁻¹" : "no stable rolling with these settings",
            ask: rg ? { label: "Read your ramp: at which shear rate is rolling slowest for the current bond (the optimum)? (s⁻¹)", answer: rg.opt, unit: "s⁻¹", tol: 0.3 } : undefined,
            quotes: [{ src: "essentials4/ch34.txt", text: "Rolling mediated by L-selectin exhibits a counterintuitive “shear threshold” requirement (e.g., a minimum flow rate is required for leukocytes to roll). As the flow rate drops below this threshold, leukocytes roll faster and more unstably and then detach.", cite: "Essentials ch. 34" }, { src: "selectins/yago2004.txt", text: "Catch bonds enabled increasing force to convert short-lived tethers into longer-lived tethers, which decreased rolling velocities and increased the regularity of rolling steps as shear rose from the threshold to an optimal value.", cite: "Yago et al. 2004" }, { src: "selectins/yago2004.txt", text: "As shear increased above the optimum, transitions to slip bonds shortened tether lifetimes, which increased rolling velocities and decreased rolling regularity.", cite: "Yago et al. 2004" }, { src: "selectins/yago2004.txt", text: "The catch–slip bond transition occurs at a higher force range for L-selectin than for P-selectin, consistent with the higher shear threshold for L-selectin–dependent rolling", cite: "Yago et al. 2004" }, { src: "selectins/mcever2010.txt", text: "The N138G substitution in L-selectin reduces the shear threshold for rolling on both PSGL-1 and 6-sulfo-sLex by prolonging bond lifetimes at lower forces (Lou et al 2006).", cite: "McEver and Zhu 2010" }] },
          { id: "ficoll", steps: [4], title: "Force, not flow", lhs: "Ft", rhs: "c × ({mu} × γ̇)", terms: { Ft: { sym: "F<sub>t</sub>" }, mu: { sym: "μ", val: S.mu + " cP", how: "plain medium 1.0 cP; 6 % Ficoll 2.6 cP (Yago et al. 2004)" } }, result: "same pump setting, " + (S.mu > 1 ? "2.6 times the force" : "plain medium"),
            ask: { label: "If the optimum is at 31 s⁻¹ in plain medium, at which shear rate is it in 6 % Ficoll? (s⁻¹)", answer: 31 / 2.6, unit: "s⁻¹", tol: 0.03 },
            quotes: [{ src: "selectins/yago2004.txt", text: "Thus, we compared media with or without 6% Ficoll, which changes viscosity, and hence wall shear stress and tether force by 2.6-fold without changing wall shear rate;", cite: "Yago et al. 2004" }, { src: "selectins/yago2004.txt", text: "If transitions between catch and slip bonds primarily regulate rolling behavior, the biphasic curves of rolling parameters should scale with tether force, but not with wall shear rate or with wall shear stress unless the microspheres or cells are the same size.", cite: "Yago et al. 2004" }] },
          { id: "slex", steps: [5], title: "The ligand: sLeX on core 2, plus sulfated tyrosines", lhs: "q", rhs: "{c2} × {fu} × {si} × {ty}", terms: { q: { sym: "working ligand" }, c2: { sym: "core 2", val: fmt(L.core2, 2), how: "C1GalT1 + Cosmc, then C2GnT-I" }, fu: { sym: "Fuc", val: fmt(L.fuc, 2), how: "FUT-VII (FUT-IV alone: 0.3, a model value) × GDP-fucose in the Golgi (SLC35C1)" }, si: { sym: "Sia", val: fmt(L.sia, 2), how: "ST3Gal-4 (without it 0.2, a model value); sialidase 0.05" }, ty: { sym: "Tyr-SO₃⁻", val: fmt(L.tyr, 2), how: "the three N-terminal tyrosines" } }, result: fmt(100 * L.q, 0) + " %",
            quotes: [{ src: "essentials4/ch34.txt", text: "Key enzymes mediating the formation of the selectin-ligand on human PSGL-1 include core-1 synthase (T-synthase/C1GalT1) and it chaperone Cosmc (C1GalT1C1) that facilitate initial O-glycan biosynthesis; β1-6-N-acetylglucosaminyltransferase-I (C2GnT-I) that facilitates core-2 structure formation; and the capping glycosyltransferases α2-3 sialyltransferases ST3Gal-4 and α1,3 fucosyltransferase FUT-VII that aid the formation of the functional SLex epitope.", cite: "Essentials ch. 34" }, { src: "essentials4/ch34.txt", text: "Site-directed mutagenesis of a specific O-glycosylated amino-terminal threonine and/or the three tyrosine residues in the amino terminus of PSGL-1 prevents binding to P- and L-selectin.", cite: "Essentials ch. 34" }, { src: "essentials4/ch34.txt", text: "These include contacts of at least two of the three tyrosine sulfate residues as well as other PSGL-1 amino acids with multiple residues within the P-selectin CRD, and hydroxyl groups in the fucose residue of SLex that ligate the lectin domain-bound Ca++, and there are additional binding interactions with the hydroxyl groups of galactose and the –COOH group of Neu5Ac.", cite: "Essentials ch. 34, the contacts drawn in picture 4" }, { src: "selectins/mcever2010.txt", text: "Disruption of the genes encoding the α1-3-fucosyltransferases that construct sLex eliminates selectin-mediated leukocyte rolling but does not affect platelet rolling in inflamed venules (Frenette et al 1998).", cite: "McEver and Zhu 2010" }] },
          { id: "three", steps: [0, 5], title: "Three selectins, three places", lhs: "sel", rhs: "L-selectin on leukocytes; P- and E-selectin on activated platelets and/or endothelial cells", terms: { sel: { sym: "selectins" } }, result: "PSGL-1 is the main ligand of P- and L-selectin; E-selectin also reads sLeX on other glycans",
            quotes: [{ src: "selectins/lou2006.txt", text: "L-selectin is expressed on leukocytes, whereas P- and E-selectin are expressed on activated platelets and/or endothelial cells.", cite: "Lou et al. 2006" }, { src: "essentials4/ch34.txt", text: "P-selectin is normally expressed in Weibel–Palade bodies of endothelial cells, but within minutes after endothelial cell activation by thrombin, histamine, hypoxia, or injury, these bodies fuse with the plasma membrane, promoting the expression of P-selectin on the endothelial cell surface.", cite: "Essentials ch. 34" }, { src: "selectins/mcever2010.txt", text: "E-selectin is constitutively expressed on endothelial cells of skin and bone marrow. In most other tissues, inflammatory cytokines such as TNF-α transiently induce its expression in endothelial cells of postcapillary venules.", cite: "McEver and Zhu 2010" }, { src: "selectins/mcever2010.txt", text: "P- and L-selectin, but not E-selectin, preferentially bind to specific glycoproteins that must be sulfated as well as sialylated and fucosylated.", cite: "McEver and Zhu 2010" }, { src: "essentials4/ch34.txt", text: "Although PSGL-1 is the major ligand for L- and P-selectin, E-selectin binds additional glycoconjugates also.", cite: "Essentials ch. 34" }] },
          { id: "lad", steps: [5], title: "LAD-II, fucose and T cells", lhs: "lad", rhs: "no GDP-fucose in the Golgi → no α1-3 fucose → no sLeX → no rolling", terms: { lad: { sym: "LAD-II" } }, result: "working ligand: LAD-II " + fmt(100 * lad.q, 0) + " %, with dietary fucose " + fmt(100 * ladf.q, 0) + " % (model values)",
            quotes: [{ src: "essentials4/ch45.txt", text: "Patients with leukocyte adhesion deficiency type II (LAD-II or SLC35C1-CDG) have mutations in SLC35C1, encoding the GDP-Fuc transporter in the Golgi.", cite: "Essentials ch. 45" }, { src: "essentials4/ch45.txt", text: "This defect greatly elevates circulating leukocytes and decreases leukocyte extravasation, so patients have frequent infections. A few patients responded to dietary fucose therapy. Sialyl-Lewis x reappeared on their leukocytes, and circulating neutrophils promptly returned to normal levels.", cite: "Essentials ch. 45" }, { src: "papers/debousser2020.txt", text: "Naive T cells cannot synthesize core 2 O-glycans or bind to P (CD62P)- and E-Selectin (CD62E), which essentially excludes them from entering non-lymphoid tissues.", cite: "De Bousser et al. 2020" }, { src: "papers/debousser2020.txt", text: "Following stimulation of the T cell receptor, both CD8+ and CD4+ T cells increase expression of core 2 β-1,6-N-acetylglucosaminyltransferase-I (GCNT1), α-1,3-fucosyltransferase-VII (FUT7), and likely additional enzymes that facilitate core 2 O-glycan synthesis.", cite: "De Bousser et al. 2020" }] },
          { id: "drugs", steps: [5], title: "Blocking selectins in the clinic", lhs: "drug", rhs: "fewer working selectin–ligand pairs → fewer cells caught → less adhesion in venules", terms: { drug: { sym: "selectin blockers" } }, result: S.antiP && S.bond === "P" ? "antibody on: working ligand " + fmt(100 * L.q, 0) + " %" : "switch on the anti-P-selectin antibody with the P-selectin bond",
            quotes: [{ src: "essentials4/ch46.txt", text: "Now, it is clear that abnormal adhesion of multiple cell types is responsible, and that this is partially mediated by selectins.", cite: "Essentials ch. 46, sickle cell disease" }, { src: "essentials4/ch46.txt", text: "A pan-selectin inhibitor (GMI-1070, “rivipansel”) has undergone clinical trials for reduction of severity and duration of sickle cell crisis.", cite: "Essentials ch. 46" }, { src: "essentials4/ch46.txt", text: "Notably, glycopeptide mimetics of PSGL-1 and antibodies that block PSGL-1-P-selectin interactions (e.g., FDA-approved crizanlizumab) can mitigate sickle cell vaso-occlusive crises.", cite: "Essentials ch. 46" }] },
        ];
      }
      const PN = OL.formulas.panel;
      const gSl = OL.slider("wall shear rate γ̇ (s⁻¹)", 2, 400, 0, S.g, v => { S.g = v; update(); }, { log: true, fmt: v => v.toFixed(v < 10 ? 1 : 0) });
      const ctl = (label, opts, v, f) => h("label", {}, label, sel(opts, v, x => { f(x); update(); }));
      const preSel = sel([...Object.entries(SEL.PRESETS).map(([k, p]) => [k, p.name]), ["custom", "your own (click the pills)"]], "neutrophil", v => { if (SEL.PRESETS[v]) { const p = SEL.PRESETS[v]; S.G = { ...p.G }; S.fucose = !!p.fucose; fucSel.value = S.fucose ? "1" : "0"; S.seen.add(v); } S.preset = v; update(); });
      const fucSel = sel([[0, "no"], [1, "yes"]], 0, v => { S.fucose = v === "1"; if (S.preset === "lad2" && S.fucose) S.seen.add("lad2f"); update(); });
      const fillWall = f => { for (let i = 0; i < NB; i++) wall[i] = f(i); update(); };
      main.append(h("h1", {}, "G8 · Selectins: how a leukocyte rolls against the blood"),
        h("p", {}, "A leukocyte leaves the blood by first rolling along the venule wall, held by selectins that bind sialyl Lewis x (sLeX) on PSGL-1."),
        h("p", {}, "The blood pulls on every bond, and selectin bonds are unusual: a little force makes them last longer (catch bonds) and more force makes them break sooner (slip bonds), so L-selectin needs a minimum flow to roll at all (Essentials of Glycobiology chapter 34; Yago et al. 2004)."),
        h("p", {}, "For a neutrophil of radius 4.25 µm, Yago et al. (2004) give 125 pN on the rear tether per dyn/cm² of wall shear stress, so a flow of 40 s⁻¹ in plain medium (0.4 dyn/cm²) pulls with 50 pN."),
        h("p", { class: "note" }, "Sources: Essentials chapters 34, 45 and 46; McEver and Zhu 2010; Yago et al. 2004; Lou et al. 2006; Pereverzev et al. 2005 (abstract only: please save the PDF). The force conversion, cell radius, tether angle and Ficoll viscosity are measured values from Yago et al.; the bond and capture rate constants and the glycan weights are model values chosen to show what the papers describe."),
        h("div", { class: "tblbar" }, g8chips), stepBox,
        h("div", { class: "card" }, h("div", { class: "partsgrid" },
          ctl("bond", Object.entries(SEL.BONDS).map(([k, b]) => [k, b.name]), S.bond, v => { S.bond = v; }), gSl,
          ctl("medium", [[1, "plain (1.0 cP)"], [2.6, "6 % Ficoll (2.6 cP)"]], 1, v => { S.mu = +v; }),
          OL.slider("paint brush: ligand density", 0, 2, 0.1, S.brush, v => { S.brush = v; }, { fmt: v => v.toFixed(1) }),
          ctl("speed", [[0.25, "¼ × (slow motion)"], [1, "real time"], [4, "4 × faster"]], 1, v => { S.speed = +v; }),
          h("div", { class: "controls" }, h("button", { class: "btn", onclick: () => fillWall(() => 1) }, "even coating"), h("button", { class: "btn", onclick: () => fillWall(i => (Math.floor(i / 6) % 2 ? 0 : 1.6)) }, "stripes"), h("button", { class: "btn", onclick: () => fillWall(i => (i >= 14 && i < 22 ? 0 : 1)) }, "one bare patch"), h("button", { class: "btn", onclick: () => { S.paused = !S.paused; } }, "⏸ pause / ▶ go")))),
        PN("1 · A leukocyte rolling in a venule", "Drag the round handle on the top flow arrow to set the shear rate; drag along the floor to wipe ligands off (brush 0) or paint them back (brush 1 to 2). Bonds and microvilli are drawn larger than scale, coloured by the force each bond carries (blue: little, green: near the longest lifetime, red: much more).", [sceneCv, traceCv], fb.el("roll"), { stack: true }),
        PN("2 · How long one bond lasts under force", "Left: lifetime against force for the four bonds; drag across the plot to set the tether force (the flow follows). The dot is the force each bond carries now. Right: the two exits from the bond.", [h("div", { class: "row" }, lifeCv, pathCv)], fb.el("bond"), { stack: true }),
        PN("3 · Experiment: a flow-chamber shear ramp", "40 caught cells for 30 s at each of 14 flows, run one flow after another; dots and squares are the simulation, dashed lines the model average for the same settings.",
          [h("div", { class: "controls" }, h("button", { class: "btn expbtn", onclick: () => { if (!R.job) startRamp([S.mu]); } }, "▶ run the ramp"), h("button", { class: "btn expbtn", onclick: () => { if (!R.job) startRamp([1, 2.6]); } }, "▶ run with and without Ficoll"), h("button", { class: "btn", onclick: () => { R.runs = []; R.job = null; rampMsg.textContent = "cleared"; drawRamp(); } }, "clear"), h("label", {}, "x-axis ", sel([["g", "wall shear rate"], ["F", "tether force"]], "g", v => { S.xaxis = v; update(); })), rampMsg), rampCv], fb.el("ramp"), { stack: true }),
        PN("4 · The ligand: sLeX on core 2 of PSGL-1, with sulfated tyrosines", "Click an enzyme pill on the picture to knock it out (red) or back in (green); picture 1 and the ramp use this ligand. Green dashes are the contacts Essentials ch. 34 names; red crosses are contacts lost.",
          [h("div", { class: "row" }, molCv, barCv), h("div", { class: "controls" }, h("label", {}, "cell ", preSel), h("label", {}, "dietary fucose ", fucSel), h("label", {}, "sialidase on PSGL-1 ", sel([[0, "no"], [1, "yes"]], 0, v => { S.sialidase = v === "1"; update(); })), h("label", {}, "anti-P-selectin antibody (P-selectin bond only) ", sel([[0, "no"], [1, "yes"]], 0, v => { S.antiP = v === "1"; update(); }))), geneRow], fb.el("lig"), { stack: true }),
        OL.caseBox("leukocyte adhesion deficiency type II", "A child has frequent infections, the blood holds far more leukocytes than normal, and a gene test finds mutations in SLC35C1.", "Why do the leukocytes stay in the blood, and why could dietary fucose help?",
          "SLC35C1 carries GDP-fucose into the Golgi. Without it FUT-VII has no donor, so the core 2 O-glycan of PSGL-1 lacks the α1-3 fucose of sialyl Lewis x; selectins cannot catch the cells, they do not roll or leave the blood, and infections in the tissues are not cleared. Extra fucose raises GDP-fucose by the salvage pathway; in a few patients sialyl Lewis x reappeared on their leukocytes and neutrophil counts returned to normal.", "Essentials ch. 45 (quoted in the card “LAD-II, fucose and T cells”)."),
        OL.caseBox("a sickle cell crisis", "In sickle cell disease, abnormal adhesion of several cell types in small vessels, partly mediated by selectins, causes painful vaso-occlusive crises.", "Crizanlizumab is an antibody that blocks PSGL-1 binding to P-selectin. With the P-selectin bond and the antibody switched on in picture 4, what happens to rolling, and why could that help?",
          "The working ligand falls to about 2 %, so cells are rarely caught and almost none roll on P-selectin; fewer cells stick in the venules, which lowers the adhesion behind vaso-occlusion. Essentials ch. 46: “glycopeptide mimetics of PSGL-1 and antibodies that block PSGL-1-P-selectin interactions (e.g., FDA-approved crizanlizumab) can mitigate sickle cell vaso-occlusive crises.”", "Essentials ch. 46."),
        OL.yourWords([["Why does a leukocyte rolling on L-selectin roll faster and let go when the flow drops below the threshold?", "Below the threshold each bond carries too little force to reach its long-lived catch state, so bonds break within milliseconds; the cell spends most of its time free, moves fast between short stops, and sooner or later drifts off the wall."],
          ["Why did Yago et al. add 6 % Ficoll, and what did it show?", "Ficoll raises the viscosity 2.6-fold, so at the same shear rate (the same transport of molecules) the force on the bonds is 2.6 times higher. The rolling curves lined up with force, not with shear rate, so force-dependent bond lifetimes (catch bonds) set the threshold."],
          ["Name the enzymes that build the selectin ligand on PSGL-1 and what each adds.", "C1GalT1 with its chaperone Cosmc makes core 1; C2GnT-I adds the GlcNAcβ1-6 branch of core 2; ST3Gal-4 adds the α2-3 sialic acid and FUT-VII the α1-3 fucose of sialyl Lewis x (Essentials ch. 34). The three sulfated tyrosines next to it complete the ligand for P- and L-selectin."]]));
      function renderGenes() {
        geneRow.innerHTML = "";
        for (const [k, name, what] of SEL.GENES) geneRow.append(h("button", { class: "btn", style: S.G[k] ? "" : "background:#fee2e2;border-color:#dc2626;color:#991b1b", title: what, onclick: () => { S.G[k] = !S.G[k]; S.preset = "custom"; preSel.value = "custom"; update(); } }, (S.G[k] ? "✓ " : "✗ ") + name));
      }
      function update() {
        if (SEL.PRESETS[S.preset]) S.seen.add(S.preset);
        if (!S.G.SLC35C1) S.seen.add(S.fucose ? "lad2f" : "lad2");
        if (st.step < steps.length && steps[st.step].ok()) st.done[st.step] = true;
        for (let k = 0; k < steps.length; k++) if (!st.done[k] && k !== st.step && steps[k].ok()) st.done[k] = true;
        K.stepCard(stepBox, steps, st, update); g8chips.update(); fb.render(cards()); renderGenes();
        drawLife(); drawPath(); drawRamp(); drawMol(); drawBars();
      }
      // dragging the flow arrow, painting the floor, dragging the force in picture 2
      let drag = null, lastPaint = null;
      const toScene = e => { const r = sceneCv.getBoundingClientRect(); return [(e.clientX - r.left) * W1 / r.width, (e.clientY - r.top) * H1 / r.height]; };
      const paintTo = x => { const i1 = Math.max(0, Math.min(NB - 1, Math.floor(x / SC / 2))), i0 = lastPaint == null ? i1 : lastPaint; for (let i = Math.min(i0, i1); i <= Math.max(i0, i1); i++) wall[i] = S.brush; lastPaint = i1; };
      sceneCv.addEventListener("mousedown", e => { const [x, y] = toScene(e); if (Math.hypot(x - (14 + arrowLen(S.g) + 12), y - HY) < 18 || (y < HY + 20 && y > HY - 20 && x < 220)) drag = "flow"; else if (y > WY - 26) { drag = "paint"; lastPaint = null; paintTo(x); } e.preventDefault(); });
      const onMove = e => {
        if (lifeDrag) { setForce(lifeToF(e)); return; }
        if (!drag) return; const [x] = toScene(e);
        if (drag === "flow") { S.g = gFromLen(x - 14 - 12); gSl.set(S.g); scheduleUpdate(); } else paintTo(x);
      };
      const onUp = () => { if (drag === "paint") update(); drag = null; lastPaint = null; lifeDrag = false; };
      let pend = false; const scheduleUpdate = () => { if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; update(); }); } };
      window.addEventListener("mousemove", onMove); window.addEventListener("mouseup", onUp);
      let anim = 0, lastT = performance.now(), lastStepCheck = 0;
      const tick = now => {
        const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000)); lastT = now;
        if (!S.paused) stepSim(dt * S.speed);
        rampTick(now); drawScene(); drawTrace();
        if (now - lastStepCheck > 500) { lastStepCheck = now; const k = st.step; if (!st.done[k] && steps[k].ok()) { st.done[k] = true; K.stepCard(stepBox, steps, st, update); g8chips.update(); } }
        anim = requestAnimationFrame(tick);
      };
      update(); anim = requestAnimationFrame(tick);
      OL.cleanup.push(() => { cancelAnimationFrame(anim); window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp); });
      OL.test = { S, C, R, wall, st, steps, update, lig, startRamp, rampLevel, newRun, cards, drawRamp, get fb() { return fb; } };
    } });
})();
