// Immunology Lab, module I3: innate sensing and leukocyte recruitment - how LPS on a bacterium becomes cytokines and fever (LBP, CD14,
// TLR4–MD-2, MyD88, NF-κB), how a signal cloud spreads from resident macrophages (diffusion with decay), how the venule wakes up and
// neutrophils roll, stop and squeeze through, and how they find the bacteria (a biased persistent random walk).
// Sources: OpenStax Microbiology ch. 17; OpenStax Anatomy and Physiology 2e ch. 18; Park and Lee 2013; McEver and Zhu 2010; Essentials
// of Glycobiology ch. 45 (LAD-II). Glycan link: Glycobiology Lab G8 (the selectin ligand sLeX).
// Model: one signal S (cytokines, chemokines and C5a lumped together) obeys ∂S/∂t = D∇²S − kS + sources on a 10-µm grid (explicit steps,
// no flux through the walls); around a steady point source it falls as K0(r/λ) with λ = √(D/k). A neutrophil in the tissue turns toward
// ∇S at a rate a = χ·L·|∇S|/(S + S0) while its direction diffuses with D_r = 1/P, so its chemotactic index is I1(κ)/I0(κ) with κ = a·P.
// Activated macrophages crawl toward the bacteria they sense (3 µm/min); the endothelium makes its adhesion molecules through two
// 45-min delays. D, k, χ, all rates, thresholds and the relay gains are model values; the order of the steps comes from the sources.
const INN = (() => {
  const H = 10;
  // modified Bessel functions (polynomial approximations of Abramowitz and Stegun 9.8.1-9.8.6, checked by the tests against series and integrals)
  const p0s = y => 1 + y * (3.5156229 + y * (3.0899424 + y * (1.2067492 + y * (0.2659732 + y * (0.0360768 + y * 0.0045813)))));
  const p0l = y => 0.39894228 + y * (0.01328592 + y * (0.00225319 + y * (-0.00157565 + y * (0.00916281 + y * (-0.02057706 + y * (0.02635537 + y * (-0.01647633 + y * 0.00392377)))))));
  const p1s = y => 0.5 + y * (0.87890594 + y * (0.51498869 + y * (0.15084934 + y * (0.02658733 + y * (0.00301532 + y * 0.00032411)))));
  const p1l = y => 0.39894228 + y * (-0.03988024 + y * (-0.00362018 + y * (0.00163801 + y * (-0.01031555 + y * (0.02282967 + y * (-0.02895312 + y * (0.01787654 - y * 0.00420059)))))));
  const I0 = x => { const a = Math.abs(x); return a < 3.75 ? p0s((x / 3.75) ** 2) : Math.exp(a) / Math.sqrt(a) * p0l(3.75 / a); };
  const I1 = x => { const a = Math.abs(x), r = a < 3.75 ? a * p1s((x / 3.75) ** 2) : Math.exp(a) / Math.sqrt(a) * p1l(3.75 / a); return x < 0 ? -r : r; };
  const K0 = x => { if (x <= 2) { const y = x * x / 4; return -Math.log(x / 2) * I0(x) + (-0.57721566 + y * (0.4227842 + y * (0.23069756 + y * (0.0348859 + y * (0.00262698 + y * (0.0001075 + y * 0.0000074)))))); } const y = 2 / x; return Math.exp(-x) / Math.sqrt(x) * (1.25331414 + y * (-0.07832358 + y * (0.02189568 + y * (-0.01062446 + y * (0.00587872 + y * (-0.0025154 + y * 0.00053208)))))); };
  const CI = k => k <= 0 ? 0 : k < 3.75 ? I1(k) / I0(k) : p1l(3.75 / k) / p0l(3.75 / k);
  // one explicit step of ∂S/∂t = D∇²S − kS + q (q in signal units per s per grid cell), no flux through the walls
  function diffuse(S, T, nx, ny, D, k, q, dt) {
    const c = D * dt / (H * H), kd = k * dt;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const n = j * nx + i, s = S[n], l = i > 0 ? S[n - 1] : s, r = i < nx - 1 ? S[n + 1] : s, d = j > 0 ? S[n - nx] : s, u = j < ny - 1 ? S[n + nx] : s;
      T[n] = s + c * (l + r + d + u - 4 * s) - kd * s + q[n] * dt;
    }
  }
  const stableDt = D => Math.min(5, 0.9 * H * H / (4 * D));
  // the relay from LPS to fever: each block multiplies its step (the factors, the half-saturation and the switch are model values)
  const RELAY = [["LBP", "pulls LPS out of the bacterial membrane", "LBP"], ["CD14", "hands single LPS to TLR4–MD-2 (GPI anchor)", "CD14"], ["TLR4–MD-2", "binds lipid A and pairs up", "TLR4"],
    ["MyD88", "adaptor on the TIR domains", "MyD88"], ["NF-κB", "switches on cytokine genes", "NFKB"], ["IL-1, IL-6, TNF", "endogenous pyrogens", null], ["PGE2", "prostaglandin E2", "PGE2"], ["hypothalamus", "raises the set point", null]];
  function relay(lps, B = {}) {
    const a1 = lps * (B.LBP ? 0.3 : 1), a2 = a1 * (B.CD14 ? 0.02 : 1), occ = a2 / (a2 + 1) * (B.TLR4 ? 0.05 : 1), my = occ * (B.MyD88 ? 0.1 : 1);
    const nf = B.NFKB ? 0 : my * my / (my * my + 0.09), pge = nf / (nf + 0.3) * (B.PGE2 ? 0.05 : 1);
    return { vals: [a1 / (a1 + 1), a2 / (a2 + 1), occ, my, nf, nf, pge, pge], nf, pge, fever: 3 * pge };
  }
  const gaussFrom = rnd => () => { let u = 0; while (u === 0) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };
  // a direction that diffuses (persistence time P) and turns toward the gradient direction g at rate a
  const turn = (th, g, a, P, dt, z) => dt > 0 ? th - a * Math.sin(th - g) * dt + Math.sqrt(2 * dt / P) * z : th;
  const DEF = { D: 50, life: 10, chi: 20, Td: 40, supply: 1, comp: true, selBlock: false, intBlock: false, B: {}, v: 12, Pp: 2 };
  const K = { q0: 1, qC: 0.002, SE: 0.1, SA: 0.1, S0: 0.01, L: 10, tauAct: 30, tauE: 45, vMac: 3, rcap: 0.04, vroll: 120, aArr: 1.5, Ttm: 3, kEat: 2, cap: 25, macR: 20, macEat: 0.3, maxB: 2000, sense: 50 };
  const MAC = [[90, 250], [200, 120], [300, 300], [420, 160], [520, 280], [600, 110], [150, 330]];
  // the tissue: 640 × 360 µm above a venule; y is the height above the vessel wall
  function makeTissue(P, rnd) {
    const nx = 64, ny = 36, W = nx * H, Ht = ny * H, z = gaussFrom(rnd);
    const T = { t: 0, nx, ny, W, Ht, S: new Float64Array(nx * ny), S2: new Float64Array(nx * ny), q: new Float64Array(nx * ny), A: new Float64Array(nx), E: new Float64Array(nx),
      bact: [], mac: MAC.map(([x, y]) => ({ x, y, act: 0 })), neut: [], roll: [], dead: [], temp: 37, tmax: 37, kills: 0, macKills: 0, recruited: 0, captured: 0, rec: [], nextRec: 0 };
    const cell = (x, y) => Math.min(ny - 1, Math.max(0, Math.floor(y / H))) * nx + Math.min(nx - 1, Math.max(0, Math.floor(x / H)));
    const sample = (x, y) => { const fx = Math.min(nx - 1.001, Math.max(0, x / H - 0.5)), fy = Math.min(ny - 1.001, Math.max(0, y / H - 0.5)), i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, n = j * nx + i;
      return (1 - u) * (1 - v) * T.S[n] + u * (1 - v) * T.S[n + 1] + (1 - u) * v * T.S[n + nx] + u * v * T.S[n + nx + 1]; };
    T.sample = sample;
    T.addBacteria = (x, y, n) => { for (let i = 0; i < n && T.bact.length < K.maxB; i++) T.bact.push({ x: Math.min(W - 1, Math.max(1, x + 12 * (rnd() - 0.5))), y: Math.min(Ht - 1, Math.max(1, y + 12 * (rnd() - 0.5))), a: rnd() * Math.PI }); };
    T.step = dtMin => {
      // bacteria in 10-µm buckets, for sensing and eating
      const buck = new Map(); T.bact.forEach((b, i) => { const c = cell(b.x, b.y); if (!buck.has(c)) buck.set(c, []); buck.get(c).push(i); });
      const near = (x, y, R) => { const out = [], i0 = Math.floor(x / H), j0 = Math.floor(y / H), m = Math.ceil(R / H);
        for (let j = j0 - m; j <= j0 + m; j++) for (let i = i0 - m; i <= i0 + m; i++) { if (i < 0 || j < 0 || i >= nx || j >= ny) continue; const L = buck.get(j * nx + i); if (L) for (const k of L) { const b = T.bact[k]; if (!b.dead && (b.x - x) ** 2 + (b.y - y) ** 2 <= R * R) out.push(b); } } return out; };
      // macrophages sense bacteria through the relay, secrete, and eat a little
      T.q.fill(0);
      for (const m of T.mac) {
        const nb = near(m.x, m.y, K.sense), target = nb.length ? relay(0.5 * nb.length, P.B).nf : 0;
        m.act += (target - m.act) * Math.min(1, dtMin / K.tauAct); T.q[cell(m.x, m.y)] += K.q0 * m.act;
        if (nb.length && m.act > 0.2) { let cx = 0, cy = 0; for (const b of nb) { cx += b.x; cy += b.y; } cx /= nb.length; cy /= nb.length; const d = Math.hypot(cx - m.x, cy - m.y), stepL = Math.min(d, K.vMac * m.act * dtMin); if (d > 1) { m.x += (cx - m.x) / d * stepL; m.y += (cy - m.y) / d * stepL; } }
        const e = near(m.x, m.y, K.macR); if (e.length && rnd() < K.macEat * dtMin) { e[Math.floor(rnd() * e.length)].dead = true; T.macKills++; }
      }
      if (P.comp) for (const b of T.bact) if (!b.dead) T.q[cell(b.x, b.y)] += K.qC;
      // the signal field
      const secs = dtMin * 60, dts = stableDt(P.D), n = Math.ceil(secs / dts), dt = secs / n, k = 1 / (P.life * 60);
      for (let s = 0; s < n; s++) { diffuse(T.S, T.S2, nx, ny, P.D, k, T.q, dt); const tmp = T.S; T.S = T.S2; T.S2 = tmp; }
      // the endothelium wakes up where the signal reaches the wall; neutrophils are caught, roll, stop and squeeze through
      for (let i = 0; i < nx; i++) { const sw = T.S[i], f = Math.min(1, dtMin / K.tauE); T.A[i] += (sw / (sw + K.SE) - T.A[i]) * f; T.E[i] += (T.A[i] - T.E[i]) * f;
        if (rnd() < K.rcap * T.E[i] * (P.selBlock ? 0.02 : 1) * P.supply * dtMin) { T.roll.push({ x: i * H + rnd() * H, st: 0, t0: 0 }); T.captured++; } }
      for (const r of T.roll) {
        if (r.st === 0) { r.x += K.vroll * dtMin; const sw = sample(r.x, 0); if (!P.intBlock && rnd() < K.aArr * sw / (sw + K.SA) * dtMin) { r.st = 1; r.t0 = T.t; } }
        else if (T.t - r.t0 >= K.Ttm) { r.st = 2; T.neut.push({ x: r.x, y: 2, th: Math.PI / 2, eaten: 0, trail: [] }); T.recruited++; }
      }
      T.roll = T.roll.filter(r => r.st < 2 && r.x < W);
      // neutrophils in the tissue: a persistent random walk biased up the gradient; they eat bacteria and die when full
      for (const c of T.neut) {
        const sl = sample(c.x, c.y), gx = (sample(c.x + H, c.y) - sample(c.x - H, c.y)) / (2 * H), gy = (sample(c.x, c.y + H) - sample(c.x, c.y - H)) / (2 * H), gm = Math.hypot(gx, gy);
        const a = P.chi * K.L * gm / (sl + K.S0);
        c.th = turn(c.th, Math.atan2(gy, gx), a, P.Pp, dtMin, z());
        c.x += P.v * Math.cos(c.th) * dtMin; c.y += P.v * Math.sin(c.th) * dtMin;
        if (c.x < 1) { c.x = 1; c.th = Math.PI - c.th; } if (c.x > W - 1) { c.x = W - 1; c.th = Math.PI - c.th; } if (c.y < 1) { c.y = 1; c.th = -c.th; } if (c.y > Ht - 1) { c.y = Ht - 1; c.th = -c.th; }
        if ((c.trail.length === 0) || Math.hypot(c.x - c.trail[c.trail.length - 1][0], c.y - c.trail[c.trail.length - 1][1]) > 4) { c.trail.push([c.x, c.y]); if (c.trail.length > 14) c.trail.shift(); }
        const e = near(c.x, c.y, 8); if (e.length && rnd() < 1 - Math.exp(-K.kEat * dtMin)) { e[0].dead = true; c.eaten++; T.kills++; if (c.eaten >= K.cap) c.dead = true; }
      }
      for (const c of T.neut) if (c.dead) T.dead.push([c.x, c.y]);
      T.neut = T.neut.filter(c => !c.dead);
      T.bact = T.bact.filter(b => !b.dead);
      // the bacteria divide
      const pdiv = Math.LN2 * dtMin / P.Td, nb0 = T.bact.length;
      for (let i = 0; i < nb0 && T.bact.length < K.maxB; i++) if (rnd() < pdiv) { const b = T.bact[i], ang = rnd() * 2 * Math.PI; T.bact.push({ x: Math.min(W - 1, Math.max(1, b.x + 3 * Math.cos(ang))), y: Math.min(Ht - 1, Math.max(1, b.y + 3 * Math.sin(ang))), a: rnd() * Math.PI }); }
      // fever: the macrophages' cytokines reach the hypothalamus through PGE2
      const csys = T.mac.reduce((s, m) => s + m.act, 0) / T.mac.length, pge = csys / (csys + 0.3) * (P.B.PGE2 ? 0.05 : 1);
      T.temp += (37 + 3 * pge - T.temp) * Math.min(1, dtMin / 45); T.tmax = Math.max(T.tmax, T.temp);
      T.t += dtMin;
      if (T.t >= T.nextRec) { T.rec.push({ t: T.t, b: T.bact.length, n: T.neut.length, E: T.E.reduce((s, v) => s + v, 0) / nx, T: T.temp }); T.nextRec += 2; }
    };
    return T;
  }
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
  return { H, I0, I1, K0, CI, diffuse, stableDt, RELAY, relay, turn, gaussFrom, DEF, K, makeTissue, rng };
})();
if (typeof module !== "undefined") module.exports = INN;

if (typeof OL !== "undefined") (() => {
  const h = OL.h, { sel, fmt } = OL.ui, K = OL.tablekit, OX = "openstax_microbiology.txt", AP = "openstax_anatomy_physiology_2e.txt", PK = "park2013.txt";
  OL.page({ id: "i3", refs: ["openstax_microbiology.txt", "openstax_anatomy_physiology_2e.txt", "park2013.txt", "selectins/mcever2010.txt", "essentials4/ch45.txt"], title: "I3 · Innate sensing and recruitment", sub: "TLR4 to fever; the cytokine cloud; neutrophils roll, stop and hunt",
    blurb: "Put bacteria into a tissue and watch resident macrophages sense them, a cytokine cloud spread, the venule wake up, and neutrophils roll, stop, squeeze through and hunt the bacteria up the gradient. Block CD14, MyD88, selectins or integrins and run a 6-hour infection to see which step matters.",
    build: main => {
      const P = { ...INN.DEF, B: {} };
      const S = { speed: 6, clicks: 0, running: false, lps: 4, seen: new Set(), seed: 1 };
      let T = INN.makeTissue(P, INN.rng(S.seed));
      const runs = [], st = { step: 0, done: [false, false, false, false, false, false] };
      const sceneCv = h("canvas", { width: "980", height: "590", style: "cursor:crosshair" }), timeCv = h("canvas", { width: "980", height: "210" });
      const relayCv = h("canvas", { width: "980", height: "200", style: "cursor:pointer" }), feverCv = h("canvas", { width: "560", height: "270" }), doseCv = h("canvas", { width: "400", height: "270" });
      const runCv = h("canvas", { width: "980", height: "300" }), walkCv = h("canvas", { width: "560", height: "360" }), ciCv = h("canvas", { width: "400", height: "360" });
      const stepBox = h("div", { class: "card-step" }), runMsg = h("span", { class: "note" }, "no run yet"), walkMsg = h("span", { class: "note" }, "");
      const X0 = 20, Y0 = 12, SC = 1.4, WALL = Y0 + 360 * SC;
      const toPx = (x, y) => [X0 + x * SC, WALL - y * SC], fromPx = (px, py) => [(px - X0) / SC, (WALL - py) / SC];
      const condLabel = () => { const b = Object.keys(P.B).filter(k => P.B[k]); const parts = []; if (b.length) parts.push(b.map(k => (INN.RELAY.find(r => r[2] === k) || [k])[0]).join(", ") + " blocked"); if (!P.comp) parts.push("no complement"); if (P.selBlock) parts.push("selectins blocked"); if (P.intBlock) parts.push("integrins blocked"); return parts.length ? parts.join(" · ") : "everything working"; };
      // ------------------------------------------------------------ picture 1: tissue and venule
      const off = document.createElement("canvas"); off.width = T.nx; off.height = T.ny;
      const heat = v => { const u = Math.max(0, Math.min(1, v / 0.5)); return u < 0.5 ? [255, 250 - 128 * u, 240 - 248 * u] : [255 - 70 * (u - 0.5) * 2, 186 - 150 * (u - 0.5) * 2, 116 - 80 * (u - 0.5) * 2]; };
      function drawScene() {
        const c = sceneCv.getContext("2d"), W = 980, Hh = 590; c.clearRect(0, 0, W, Hh); c.fillStyle = "#fff"; c.fillRect(0, 0, W, Hh);
        const oc = off.getContext("2d"), im = oc.createImageData(T.nx, T.ny);
        for (let j = 0; j < T.ny; j++) for (let i = 0; i < T.nx; i++) { const col = heat(T.S[j * T.nx + i]), p = 4 * ((T.ny - 1 - j) * T.nx + i); im.data[p] = col[0]; im.data[p + 1] = col[1]; im.data[p + 2] = col[2]; im.data[p + 3] = 255; }
        oc.putImageData(im, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(off, X0, Y0, 640 * SC, 360 * SC);
        // the venule: lumen, flowing red cells, the endothelium coloured by its activation
        c.fillStyle = "#fecaca"; c.fillRect(X0, WALL, 640 * SC, 64); const now = performance.now() / 1000;
        for (let k = 0; k < 26; k++) { const x = X0 + ((k * 61 + now * 140) % (640 * SC)), y = WALL + 22 + (k * 17) % 34; c.fillStyle = "#f87171"; c.beginPath(); c.ellipse(x, y, 7, 3, 0, 0, 2 * Math.PI); c.fill(); }
        for (let i = 0; i < T.nx; i++) { const e = T.E[i]; c.fillStyle = `rgb(${200 - 40 * e},${200 - 170 * e},${210 - 20 * e})`; c.fillRect(X0 + i * 10 * SC, WALL - 3, 10 * SC + 0.5, 7); }
        c.fillStyle = "#7f1d1d"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("venule (blood flows →) · the endothelium turns purple where it expresses adhesion molecules", X0 + 6, WALL + 58);
        for (const r of T.roll) { const [x, y] = toPx(r.x, 0); c.fillStyle = "#fff"; c.strokeStyle = r.st === 1 ? "#ca8a04" : "#1e3a8a"; c.lineWidth = r.st === 1 ? 2.5 : 1.4; c.beginPath(); c.arc(x, y + 9, 5.5, 0, 2 * Math.PI); c.fill(); c.stroke(); }
        // pus, bacteria, macrophages, neutrophils with their tracks
        c.fillStyle = "rgba(161,98,7,0.55)"; for (const [x, y] of T.dead) { const [px, py] = toPx(x, y); c.beginPath(); c.arc(px, py, 2.6, 0, 2 * Math.PI); c.fill(); }
        c.fillStyle = "#15803d"; for (const b of T.bact) { const [px, py] = toPx(b.x, b.y); c.save(); c.translate(px, py); c.rotate(b.a); c.fillRect(-2.6, -1.2, 5.2, 2.4); c.restore(); }
        for (const m of T.mac) { const [px, py] = toPx(m.x, m.y); c.fillStyle = `rgb(${190 + 60 * m.act},${170 - 140 * m.act},${210 - 10 * m.act})`; c.strokeStyle = "#581c87"; c.lineWidth = 1.5; c.beginPath(); for (let k = 0; k < 9; k++) { const a = k * 2 * Math.PI / 9, rr = 11 + 3 * Math.sin(3 * a + m.x); c.lineTo(px + rr * Math.cos(a), py + rr * Math.sin(a)); } c.closePath(); c.fill(); c.stroke(); }
        for (const n of T.neut) { c.strokeStyle = "rgba(37,99,235,0.35)"; c.lineWidth = 1.2; c.beginPath(); n.trail.forEach(([x, y], i) => { const [px, py] = toPx(x, y); i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke(); const [px, py] = toPx(n.x, n.y); c.fillStyle = "#fff"; c.strokeStyle = "#1d4ed8"; c.lineWidth = 1.6; c.beginPath(); c.arc(px, py, 4.5, 0, 2 * Math.PI); c.fill(); c.stroke(); }
        // the cloud size around the most active macrophage, and the formulas on the picture
        const best = T.mac.reduce((a, m) => m.act > a.act ? m : a, T.mac[0]), lam = Math.sqrt(P.D * P.life * 60);
        if (best.act > 0.05) { const [px, py] = toPx(best.x, best.y); c.strokeStyle = "#9a3412"; c.setLineDash([6, 4]); c.lineWidth = 1.6; c.beginPath(); c.arc(px, py, lam * SC, 0, 2 * Math.PI); c.stroke(); c.setLineDash([]); }
        const iE = T.E.reduce((a, v, i) => v > T.E[a] ? i : a, 0), [ex, ey] = toPx(iE * 10 + 5, 0);
        const bp = toPx(best.x, best.y);
        OL.ov.draw(c, W - 12, Y0 + 6, [
          { tpl: "{lam} = √({D}/k) = √(" + fmt(P.D, 0) + " µm²/s × " + fmt(P.life * 60, 0) + " s) = " + fmt(lam, 0) + " µm", syms: { lam: { t: "λ", c: "#9a3412", to: best.act > 0.05 ? [bp[0] + lam * SC * 0.707, bp[1] - lam * SC * 0.707] : undefined }, D: { t: "D", c: "#9a3412" } } },
          { tpl: "{E} = S/(S + S_E) at the wall: up to " + fmt(T.E[iE], 2), syms: { E: { t: "E", c: "#7e22ce", to: T.E[iE] > 0.05 ? [ex, ey] : undefined } } },
          { tpl: "t = " + Math.floor(T.t / 60) + " h " + String(Math.floor(T.t % 60)).padStart(2, "0") + " min · bacteria " + T.bact.length + " · neutrophils " + T.neut.length + " · " + fmt(T.temp, 1) + " °C", syms: {} }], { anchor: "tr", size: 13, dark: false, title: condLabel() });
        if (!T.bact.length && !T.t) { c.fillStyle = "#334155"; c.font = "bold 15px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("click in the tissue to put bacteria there (drag a macrophage to move it)", X0 + 320 * SC, Y0 + 180 * SC); }
        if (T.bact.length >= INN.K.maxB) { c.fillStyle = "#b91c1c"; c.font = "bold 15px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("2,000 bacteria: the infection is out of control (the simulation stops counting here)", X0 + 8, Y0 + 20); }
      }
      // the time course under picture 1
      function axesLR(c, W, Hh, l, r, t, b, yl, yr) { c.strokeStyle = "#cbd5e1"; c.beginPath(); c.moveTo(l, t); c.lineTo(l, b); c.lineTo(r, b); c.lineTo(r, t); c.stroke(); c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.save(); c.translate(12, (t + b) / 2); c.rotate(-Math.PI / 2); c.textAlign = "center"; c.fillText(yl, 0, 0); c.restore(); c.save(); c.translate(W - 6, (t + b) / 2); c.rotate(Math.PI / 2); c.textAlign = "center"; c.fillText(yr, 0, 0); c.restore(); }
      function drawSeries(c, rec, l, r, t, b, nMax, style) {
        const X = tt => l + (r - l) * tt / 360, YB = v => b - (b - t) * Math.log10(Math.max(1, v)) / Math.log10(2000), YN = v => b - (b - t) * Math.min(1, v / nMax);
        c.lineWidth = style.w || 2.2; c.setLineDash(style.dash || []);
        c.strokeStyle = style.cb || "#15803d"; c.beginPath(); rec.forEach((p, i) => i ? c.lineTo(X(p.t), YB(p.b)) : c.moveTo(X(p.t), YB(p.b))); c.stroke();
        c.strokeStyle = style.cn || "#1d4ed8"; c.beginPath(); rec.forEach((p, i) => i ? c.lineTo(X(p.t), YN(p.n)) : c.moveTo(X(p.t), YN(p.n))); c.stroke(); c.setLineDash([]);
      }
      function drawTime() {
        const c = timeCv.getContext("2d"), W = 980, Hh = 210, l = 56, r = W - 56, t = 18, b = Hh - 30; c.clearRect(0, 0, W, Hh); c.fillStyle = "#fff"; c.fillRect(0, 0, W, Hh);
        axesLR(c, W, Hh, l, r, t, b, "bacteria (log)", "neutrophils in the tissue");
        const nMax = Math.max(50, ...T.rec.map(p => p.n)) * 1.1, X = tt => l + (r - l) * tt / 360, YB = v => b - (b - t) * Math.log10(Math.max(1, v)) / Math.log10(2000);
        c.fillStyle = "#5d6675"; c.textAlign = "center"; for (let hh = 0; hh <= 6; hh++) c.fillText(hh + " h", X(60 * hh), b + 14); c.textAlign = "right"; for (const v of [1, 10, 100, 1000]) c.fillText(String(v), l - 4, YB(v) + 4); c.textAlign = "left"; c.fillText(fmt(nMax, 0), r + 4, t + 8); c.fillText("0", r + 4, b);
        const first = T.rec.find(p => p.b > 0);
        if (first) { c.strokeStyle = "#86efac"; c.setLineDash([5, 4]); c.lineWidth = 1.6; c.beginPath(); for (let tt = first.t; tt <= 360; tt += 4) { const v = first.b * Math.pow(2, (tt - first.t) / P.Td); if (v > 2000) break; const x = X(tt), y = YB(v); tt === first.t ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); c.setLineDash([]); }
        c.fillStyle = "rgba(126,34,206,0.15)"; T.rec.forEach(p => c.fillRect(X(p.t), b - (b - t) * p.E, (r - l) * 2 / 360 + 0.5, (b - t) * p.E));
        drawSeries(c, T.rec, l, r, t, b, nMax, {});
        c.font = "12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillStyle = "#15803d"; c.fillText("bacteria", l + 8, t + 12); c.fillStyle = "#86efac"; c.fillText("no defence: N₀·2^(t/T_d)", l + 80, t + 12); c.fillStyle = "#1d4ed8"; c.fillText("neutrophils in the tissue", l + 260, t + 12); c.fillStyle = "#7e22ce"; c.fillText("endothelium activation (shaded)", l + 440, t + 12); c.fillStyle = "#b91c1c"; c.fillText("body temperature " + fmt(T.temp, 1) + " °C", l + 660, t + 12);
      }
      // ------------------------------------------------------------ picture 2: the relay from LPS to fever
      let relayHits = [];
      function drawRelay() {
        const c = relayCv.getContext("2d"), W = 980, Hh = 200, R = INN.relay(S.lps, P.B); c.clearRect(0, 0, W, Hh); c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, Hh);
        relayHits = [];
        INN.RELAY.forEach(([name, what, key], i) => {
          const x = 14 + i * 120, y = 46, w = 104, hh = 78, v = R.vals[i], blocked = key && P.B[key];
          c.fillStyle = "#fff"; c.strokeStyle = blocked ? "#dc2626" : key ? "#0f766e" : "#64748b"; c.lineWidth = blocked ? 2.5 : 1.6; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, hh, 10); else c.rect(x, y, w, hh); c.fill(); c.stroke();
          c.fillStyle = blocked ? "#fecaca" : "#99f6e4"; c.fillRect(x + 6, y + hh - 14, (w - 12) * Math.max(0, Math.min(1, v)), 8); c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(x + 6, y + hh - 14, w - 12, 8);
          c.fillStyle = "#0f172a"; c.font = "bold 13px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(name, x + w / 2, y + 20);
          c.font = "10px -apple-system, sans-serif"; c.fillStyle = "#475569"; const words = what.split(" "); let line = "", ly = y + 36; for (const wd of words) { if (c.measureText(line + " " + wd).width > w - 10) { c.fillText(line, x + w / 2, ly); ly += 12; line = wd; } else line = line ? line + " " + wd : wd; } c.fillText(line, x + w / 2, ly);
          if (blocked) { c.strokeStyle = "#dc2626"; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 8, y + 8); c.lineTo(x + w - 8, y + hh - 8); c.moveTo(x + w - 8, y + 8); c.lineTo(x + 8, y + hh - 8); c.stroke(); }
          if (i < INN.RELAY.length - 1) { c.strokeStyle = "#94a3b8"; c.fillStyle = "#94a3b8"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + w + 2, y + hh / 2); c.lineTo(x + w + 13, y + hh / 2); c.stroke(); c.beginPath(); c.moveTo(x + w + 16, y + hh / 2); c.lineTo(x + w + 10, y + hh / 2 - 4); c.lineTo(x + w + 10, y + hh / 2 + 4); c.closePath(); c.fill(); }
          if (key) relayHits.push({ key, x, y, w, h: hh });
        });
        c.fillStyle = "#0f172a"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("LPS (lipid A) from a gram-negative bacterium →", 14, 30);
        c.textAlign = "right"; c.fillText("fever: set point " + fmt(37 + R.fever, 1) + " °C", W - 14, 30);
        c.fillStyle = "#64748b"; c.textAlign = "left"; c.fillText("click a teal box to block that step (red); the macrophages in picture 1 use the same relay", 14, Hh - 22);
        OL.ov.draw(c, W - 12, Hh - 8, [{ tpl: "NF-κB activity " + fmt(R.nf, 2) + " → cytokines → PGE2 " + fmt(R.pge, 2), syms: {} }], { anchor: "br", size: 12, dark: false });
      }
      relayCv.addEventListener("click", e => { const r = relayCv.getBoundingClientRect(), x = (e.clientX - r.left) * 980 / r.width, y = (e.clientY - r.top) * 200 / r.height, hit = relayHits.find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); if (hit) { P.B[hit.key] = !P.B[hit.key]; if (P.B[hit.key]) S.seen.add("block:" + hit.key); update(); } });
      // the LPS injection: a bolus cleared with a 60-min time constant; cytokines follow NF-κB (40 min); temperature follows the set point (45 min)
      const inj = { on: false, t: 0, last: 0, L: 0, C: 0, temp: 37, series: [], ref: [] };
      function injStep(dt) { inj.L *= Math.exp(-dt / 60); const R = INN.relay(inj.L, P.B); inj.C += (R.nf - inj.C) * dt / 40; const pge = inj.C / (inj.C + 0.3) * (P.B.PGE2 ? 0.05 : 1); inj.temp += (37 + 3 * pge - inj.temp) * dt / 45; inj.t += dt; }
      function drawFever() {
        const c = feverCv.getContext("2d"), W = 560, Hh = 270, l = 50, r = W - 48, t = 22, b = Hh - 34; c.clearRect(0, 0, W, Hh); c.fillStyle = "#fff"; c.fillRect(0, 0, W, Hh);
        axesLR(c, W, Hh, l, r, t, b, "LPS and cytokines (relative)", "body temperature (°C)");
        const X = tt => l + (r - l) * tt / 480, Y = v => b - (b - t) * Math.min(1, v), YT = v => b - (b - t) * (v - 36.5) / 4;
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (let hh = 0; hh <= 8; hh += 2) c.fillText(hh + " h", X(60 * hh), b + 14); c.textAlign = "left"; for (const v of [37, 38, 39, 40]) c.fillText(String(v), r + 4, YT(v) + 4);
        for (const [arr, dash] of [[inj.ref, [4, 4]], [inj.series, []]]) { if (arr.length < 2) continue; c.setLineDash(dash);
          for (const [k, col, f] of [[1, "#64748b", p => Y(p[1] / (p[1] + 1))], [2, "#0f766e", p => Y(p[2])], [3, "#dc2626", p => YT(p[3])]]) { c.strokeStyle = col; c.lineWidth = dash.length ? 1.4 : 2.4; c.beginPath(); arr.forEach((p, i) => i ? c.lineTo(X(p[0]), f(p)) : c.moveTo(X(p[0]), f(p))); c.stroke(); void k; } c.setLineDash([]); }
        c.font = "12px -apple-system, sans-serif"; c.fillStyle = "#64748b"; c.fillText("LPS in the blood", l + 8, t + 12); c.fillStyle = "#0f766e"; c.fillText("cytokines", l + 130, t + 12); c.fillStyle = "#dc2626"; c.fillText("temperature", l + 210, t + 12); c.fillStyle = "#94a3b8"; c.fillText("dashes: the previous injection", l + 310, t + 12);
        if (!inj.series.length) { c.fillStyle = "#94a3b8"; c.textAlign = "center"; c.font = "13px -apple-system, sans-serif"; c.fillText("press “inject LPS”", W / 2, Hh / 2); }
      }
      function drawDose() {
        const c = doseCv.getContext("2d"), W = 400, Hh = 270, l = 50, r = W - 14, t = 22, b = Hh - 34; c.clearRect(0, 0, W, Hh); c.fillStyle = "#fff"; c.fillRect(0, 0, W, Hh);
        K.axes(c, W, Hh, l, b, t, r, "LPS dose (relative, log)", "NF-κB activity");
        const X = d => l + (r - l) * (Math.log10(d) + 2) / 4, Y = v => b - (b - t) * v;
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (const d of [0.01, 0.1, 1, 10, 100]) c.fillText(String(d), X(d), b + 14); c.textAlign = "right"; for (const v of [0, 0.5, 1]) c.fillText(String(v), l - 4, Y(v) + 4);
        const curve = (B, col, w, dash) => { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); for (let i = 0; i <= 120; i++) { const d = Math.pow(10, -2 + 4 * i / 120), y = Y(INN.relay(d, B).nf); i ? c.lineTo(X(d), y) : c.moveTo(X(d), y); } c.stroke(); c.setLineDash([]); };
        curve({}, "#94a3b8", 1.5, [4, 3]); curve(P.B, "#0f766e", 2.6);
        c.fillStyle = "#0f766e"; c.beginPath(); c.arc(X(S.lps), Y(INN.relay(S.lps, P.B).nf), 6, 0, 2 * Math.PI); c.fill();
        c.font = "12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillStyle = "#64748b"; c.fillText("dashes: nothing blocked", l + 8, t + 12); c.fillStyle = "#0f766e"; c.fillText("solid: with your blocks", l + 8, t + 26);
      }
      // ------------------------------------------------------------ picture 3: the 6-hour runs, compared
      const RUNCOL = ["#0f172a", "#dc2626", "#7c3aed", "#ea580c", "#0891b2", "#65a30d"];
      function drawRuns() {
        const c = runCv.getContext("2d"), W = 980, Hh = 300, l = 56, r = W - 56, t = 20, b = Hh - 34; c.clearRect(0, 0, W, Hh); c.fillStyle = "#fff"; c.fillRect(0, 0, W, Hh);
        axesLR(c, W, Hh, l, r, t, b, "bacteria (log, solid)", "neutrophils in the tissue (dashes)");
        const nMax = Math.max(50, ...runs.flatMap(rn => rn.rec.map(p => p.n))) * 1.1, X = tt => l + (r - l) * tt / 360, YB = v => b - (b - t) * Math.log10(Math.max(1, v)) / Math.log10(2000);
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (let hh = 0; hh <= 6; hh++) c.fillText(hh + " h", X(60 * hh), b + 14); c.textAlign = "right"; for (const v of [1, 10, 100, 1000]) c.fillText(String(v), l - 4, YB(v) + 4); c.textAlign = "left"; c.fillText(fmt(nMax, 0), r + 4, t + 8);
        runs.forEach((rn, i) => { const col = RUNCOL[i % RUNCOL.length];
          c.strokeStyle = col; c.lineWidth = 2.4; c.beginPath(); rn.rec.forEach((p, k) => k ? c.lineTo(X(p.t), YB(p.b)) : c.moveTo(X(p.t), YB(p.b))); c.stroke();
          c.setLineDash([5, 4]); c.lineWidth = 1.8; c.beginPath(); rn.rec.forEach((p, k) => { const y = b - (b - t) * Math.min(1, p.n / nMax); k ? c.lineTo(X(p.t), y) : c.moveTo(X(p.t), y); }); c.stroke(); c.setLineDash([]);
          const last = rn.rec[rn.rec.length - 1]; c.fillStyle = col; c.font = "12px -apple-system, sans-serif"; c.fillText(rn.label + ": " + (last.b >= INN.K.maxB ? "≥ 2,000" : last.b) + " bacteria, " + last.n + " neutrophils at " + fmt(last.t / 60, 1) + " h", l + 10, t + 14 + i * 15); });
        if (!runs.length) { c.fillStyle = "#94a3b8"; c.font = "13px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("press “infect and run 6 h”; each finished run stays here for comparison", W / 2, Hh / 2); }
      }
      // ------------------------------------------------------------ picture 4: a gradient and a crowd of neutrophils
      const WK = { ang: 0, lam: 200, cells: [], on: false, t: 0, acc: 0, n: 0, pts: [] };
      const wkReset = () => { const r = INN.rng(7 + WK.pts.length); WK.cells = Array.from({ length: 60 }, () => ({ x: 20 + 520 * r(), y: 20 + 320 * r(), th: 2 * Math.PI * r(), tr: [] })); WK.t = 0; WK.acc = 0; WK.n = 0; };
      wkReset();
      const wkKappa = () => P.chi * INN.K.L / WK.lam * P.Pp;
      const wkMeasure = () => { wkReset(); WK.on = true; walkMsg.textContent = "measuring…"; };
      const zW = INN.gaussFrom(Math.random);
      function wkStep(dt) {
        const a = P.chi * INN.K.L / WK.lam;
        for (const c of WK.cells) { c.th = INN.turn(c.th, WK.ang, a, P.Pp, dt, zW()); c.x += P.v * Math.cos(c.th) * dt; c.y -= P.v * Math.sin(c.th) * dt; c.x = (c.x + 560) % 560; c.y = (c.y + 360) % 360;
          if (!c.tr.length || Math.hypot(c.x - c.tr[c.tr.length - 1][0], c.y - c.tr[c.tr.length - 1][1]) > 3) { c.tr.push([c.x, c.y]); if (c.tr.length > 30) c.tr.shift(); }
          if (WK.on && WK.t > 10) { WK.acc += Math.cos(c.th - WK.ang); WK.n++; } }
        WK.t += dt;
        if (WK.on && WK.t >= 30 && WK.n > 0) { WK.on = false; const ci = WK.acc / WK.n; WK.pts.push([wkKappa(), ci]); walkMsg.textContent = "measured CI = " + fmt(ci, 2) + " at κ = " + fmt(wkKappa(), 2) + " (theory " + fmt(INN.CI(wkKappa()), 2) + ")"; update(); }
      }
      function drawWalk() {
        const c = walkCv.getContext("2d"), W = 560, Hh = 360; c.clearRect(0, 0, W, Hh);
        const gx = Math.cos(WK.ang), gy = -Math.sin(WK.ang), g = c.createLinearGradient(W / 2 - gx * 300, Hh / 2 - gy * 300, W / 2 + gx * 300, Hh / 2 + gy * 300); g.addColorStop(0, "#fff7ed"); g.addColorStop(1, "#fdba74"); c.fillStyle = g; c.fillRect(0, 0, W, Hh);
        for (const cl of WK.cells) { c.strokeStyle = "rgba(37,99,235,0.35)"; c.lineWidth = 1.2; c.beginPath(); let prev = null; for (const p of cl.tr) { if (prev && Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 40) c.moveTo(p[0], p[1]); else if (prev) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); prev = p; } c.stroke(); c.fillStyle = "#fff"; c.strokeStyle = "#1d4ed8"; c.beginPath(); c.arc(cl.x, cl.y, 4, 0, 2 * Math.PI); c.fill(); c.stroke(); }
        const hx = W - 60 + 40 * gx, hy = 60 + 40 * gy; c.strokeStyle = "#9a3412"; c.lineWidth = 1.4; c.beginPath(); c.arc(W - 60, 60, 40, 0, 2 * Math.PI); c.stroke();
        c.strokeStyle = "#9a3412"; c.lineWidth = 3; c.beginPath(); c.moveTo(W - 60, 60); c.lineTo(hx, hy); c.stroke(); c.fillStyle = "#9a3412"; c.beginPath(); c.arc(hx, hy, 7, 0, 2 * Math.PI); c.fill();
        c.fillStyle = "#7c2d12"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("drag: gradient", W - 60, 114);
        OL.ov.draw(c, 8, 8, [{ tpl: "{k} = χ·L·P/λ = " + fmt(P.chi, 0) + "/min × 10 µm × " + fmt(P.Pp, 1) + " min / " + fmt(WK.lam, 0) + " µm = " + fmt(wkKappa(), 2), syms: { k: { t: "κ", c: "#9a3412" } } }, { tpl: "CI = I₁(κ)/I₀(κ) = " + fmt(INN.CI(wkKappa()), 2), syms: {} }], { size: 12, dark: false });
      }
      let wkDrag = false;
      const wkAng = e => { const r = walkCv.getBoundingClientRect(), x = (e.clientX - r.left) * 560 / r.width, y = (e.clientY - r.top) * 360 / r.height; return Math.atan2(-(y - 60), x - (560 - 60)); };
      walkCv.addEventListener("mousedown", e => { const r = walkCv.getBoundingClientRect(), x = (e.clientX - r.left) * 560 / r.width, y = (e.clientY - r.top) * 360 / r.height; if (Math.hypot(x - 500, y - 60) < 52) { wkDrag = true; WK.ang = wkAng(e); } });
      function drawCI() {
        const c = ciCv.getContext("2d"), W = 400, Hh = 360, l = 50, r = W - 14, t = 24, b = Hh - 38; c.clearRect(0, 0, W, Hh); c.fillStyle = "#fff"; c.fillRect(0, 0, W, Hh);
        K.axes(c, W, Hh, l, b, t, r, "κ = a·P (how strongly the gradient steers)", "chemotactic index CI");
        const X = k => l + (r - l) * k / 8, Y = v => b - (b - t) * v;
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (let k = 0; k <= 8; k += 2) c.fillText(String(k), X(k), b + 14); c.textAlign = "right"; for (const v of [0, 0.5, 1]) c.fillText(String(v), l - 4, Y(v) + 4);
        c.strokeStyle = "#9a3412"; c.lineWidth = 2.4; c.beginPath(); for (let i = 0; i <= 160; i++) { const k = 8 * i / 160; i ? c.lineTo(X(k), Y(INN.CI(k))) : c.moveTo(X(k), Y(INN.CI(k))); } c.stroke();
        for (const [k, ci] of WK.pts) { c.fillStyle = "#1d4ed8"; c.beginPath(); c.arc(X(Math.min(8, k)), Y(Math.max(0, ci)), 5, 0, 2 * Math.PI); c.fill(); }
        c.fillStyle = "#9a3412"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("theory: I₁(κ)/I₀(κ)", l + 8, t + 12); c.fillStyle = "#1d4ed8"; c.fillText("dots: your measurements (60 cells, 20 min)", l + 8, t + 28);
      }
      // ------------------------------------------------------------ steps, cards, controls
      const fbAsked = (g, id) => !!(fb.list[g].asked[id] && fb.list[g].asked[id].shown);
      const steps = [
        { title: "Step 1: bacteria in the tissue", guide: { what: "Click in the tissue to put about ten bacteria there; they divide every " + P.Td + " minutes (a model value).", why: "Resident macrophages carry pattern recognition receptors such as Toll-like receptors, which bind molecules shared by microbes (PAMPs, OpenStax Microbiology ch. 17).", doit: "Click once in the tissue near a macrophage (the purple cells) and watch for a simulated half hour.", see: "The bacteria multiply, the nearest macrophage turns pink, and a warm cloud of signal spreads around it." }, ok: () => S.clicks >= 1 && T.mac.some(m => m.act > 0.3) },
        { title: "Step 2: how far the signal reaches", guide: { what: "The signal spreads by diffusion (D) and disappears with a lifetime 1/k.", why: "Diffusion with decay gives a cloud of size λ = √(D/k): beyond a few λ the signal is gone.", doit: "Change D and the signal lifetime with the sliders; then answer the card “How far a cytokine reaches”.", see: "A longer lifetime or faster diffusion widens the dashed circle and the cloud." }, ok: () => fbAsked("tissue", "lam") },
        { title: "Step 3: the venule wakes up", guide: { what: "Where the cloud reaches the vessel, the endothelium expresses adhesion molecules; neutrophils roll, stop and squeeze through.", why: "OpenStax Microbiology: cytokines bind to cells of small blood vessels, leukocytes stick slightly, roll, and at a junction flatten out and squeeze through (transendothelial migration).", doit: "Watch the vessel below the infection.", see: "Rolling neutrophils (white), stopped ones (yellow ring), then neutrophils in the tissue." }, ok: () => T.recruited >= 3 },
        { title: "Step 4: neutrophils find the bacteria", guide: { what: "In the tissue a neutrophil turns toward the rising signal while it also wanders at random.", why: "The relative difference across a cell, ΔS/S ≈ L/λ, tells it which way to go (picture 4 measures how well).", doit: "Watch the tracks; then set χ to 0 for a while and compare.", see: "With χ = 0 the cells wander and seldom reach the bacteria; with χ back they hunt them down." }, ok: () => T.kills >= 10 && S.seen.has("chi0") },
        { title: "Step 5: a 6-hour infection, with and without TLR4 signalling", guide: { what: "“Infect and run 6 h” starts the same infection again and records it; finished runs stay in picture 3.", why: "Two alarms call neutrophils here: cytokines from macrophages (through CD14, TLR4 and MyD88) and C5a from complement on the bacteria.", doit: "Run once with everything working, then block MyD88 in picture 2 and run again (blocking CD14 only shifts the dose: a big infection still fires the relay).", see: "Without MyD88 the macrophages barely answer; only C5a calls neutrophils, so the bacteria peak later and higher, and there is no fever." }, ok: () => runs.some(r => r.label === "everything working") && runs.some(r => /CD14|MyD88|TLR4|NF-κB/.test(r.label)) },
        { title: "Step 6: break the cascade", guide: { what: "Block selectins (as in LAD-II) or integrins, and run 6 h again.", why: "Recruitment needs every step: rolling (selectins), stopping (chemokine-activated integrins), squeezing through (McEver and Zhu 2010; OpenStax).", doit: "Tick “selectins blocked” or “integrins blocked” and press “infect and run 6 h”.", see: "The endothelium is activated, but no neutrophil reaches the tissue, and the bacteria overgrow." }, ok: () => runs.some(r => /selectins blocked|integrins blocked/.test(r.label)) },
      ];
      const chips = OL.formulas.chips(steps, st, k => { st.step = k; update(); });
      const fb = OL.formulas.boards({ colors: {}, onLight: () => {}, onPick: () => {}, onChange: () => update() }, { tissue: ["prr", "lam", "tdiff", "grad"], relay: ["relay", "fever"], runs: ["cascade", "race"], walk: ["walk", "ci"] });
      function cards() {
        const lam = Math.sqrt(P.D * P.life * 60), R = INN.relay(S.lps, P.B), Dc = P.v * P.v * P.Pp / 2, kap = wkKappa(), lastPt = WK.pts[WK.pts.length - 1];
        return [
          { id: "prr", steps: [0], title: "Sensing: pattern recognition receptors", lhs: "prr", rhs: "PAMP on the microbe + PRR (for example a TLR) on the phagocyte → a signal to the nucleus", terms: { prr: { sym: "sensing" } }, result: "macrophages active now: " + T.mac.filter(m => m.act > 0.3).length + " of " + T.mac.length,
            quotes: [{ src: "openstax_microbiology.txt", text: "The structures that allow phagocytic cells to detect PAMPs are called pattern recognition receptors (PRRs).", cite: "OpenStax Microbiology ch. 17" }, { src: "openstax_microbiology.txt", text: "One group of PRRs is the toll-like receptors (TLRs), which bind to various PAMPs and communicate with the nucleus of the phagocyte to elicit a response.", cite: "OpenStax Microbiology ch. 17" }, { src: "openstax_anatomy_physiology_2e.txt", text: "Injured cells, mast cells, and resident macrophages release chemical signals that cause vasodilation and fluid leakage in the surrounding tissue.", cite: "OpenStax Anatomy and Physiology 2e" }] },
          { id: "lam", steps: [1], title: "How far a cytokine reaches", lhs: "lam", rhs: "√({D} / {k})", terms: { lam: { sym: "λ" }, D: { sym: "D", val: fmt(P.D, 0) + " µm²/s", how: "diffusion coefficient of the signal in the tissue (model value)" }, k: { sym: "k", val: "1/" + fmt(P.life * 60, 0) + " s", how: "removal rate: the signal lasts " + fmt(P.life, 0) + " min on average (model value)" } }, result: fmt(lam, 0) + " µm",
            ask: { label: "With D = 50 µm²/s and a lifetime of 10 min, how far does the cloud reach (λ, in µm)?", answer: Math.sqrt(50 * 600), unit: "µm", tol: 0.02 },
            deriv: ["Where λ comes from", ["At steady state the cloud stops changing: 0 = D∇²S − kS + source.", "Away from the source ∇²S = S/λ² with λ² = D/k; in one dimension that gives S ∝ e<sup>−x/λ</sup>.", "Around a point source in a plane the solution is S(r) = (Q/2πD)·K<sub>0</sub>(r/λ), which also dies off over a few λ (the tests compare the grid with K<sub>0</sub>).", "So a longer lifetime or faster diffusion spreads the alarm further; fast removal keeps it local."]] },
          { id: "tdiff", steps: [1], title: "How fast it spreads", lhs: "t", rhs: "r² / (4 {D})", terms: { t: { sym: "t" }, D: { sym: "D", val: fmt(P.D, 0) + " µm²/s", card: "lam" } }, result: fmt(100 * 100 / (4 * P.D), 0) + " s to spread 100 µm",
            ask: { label: "With D = 50 µm²/s, how long does the signal take to spread 100 µm (in s)?", answer: 50, unit: "s", tol: 0.03 },
            deriv: ["Why r² and not r", ["A diffusing molecule takes random steps; its mean squared distance grows as ⟨r²⟩ = 4Dt in a plane.", "So covering ten times the distance takes a hundred times longer: diffusion is fast over a cell, slow over a millimetre."]] },
          { id: "grad", steps: [3], title: "The difference a neutrophil feels", lhs: "d", rhs: "{L} / {lam}", terms: { d: { sym: "ΔS/S" }, L: { sym: "L", val: "10 µm", how: "the length of a neutrophil (a model value)" }, lam: { sym: "λ", val: fmt(lam, 0) + " µm", card: "lam" } }, result: fmt(100 * 10 / lam, 1) + " % more signal at the front than at the back",
            ask: { label: "A 10-µm neutrophil in an exponential cloud with λ = 173 µm: how much more signal does its front see than its back (in %)?", answer: 1000 / Math.sqrt(30000), unit: "%", tol: 0.04 },
            quotes: [{ src: "openstax_microbiology.txt", text: "The chemokines are chemotactic factors that recruit leukocytes to sites of infection, tissue damage, and inflammation.", cite: "OpenStax Microbiology ch. 17" }, { src: "openstax_microbiology.txt", text: "C5a is also one of the most potent chemoattractants for neutrophils and other white blood cells, cellular defenses that will be discussed in the next section.", cite: "OpenStax Microbiology ch. 17" }, { src: "openstax_anatomy_physiology_2e.txt", text: "This attracting of leukocytes occurs because of positive chemotaxis (literally “movement in response to chemicals”), a phenomenon in which injured or infected cells and nearby leukocytes emit the equivalent of a chemical “911” call, attracting more leukocytes to the site.", cite: "OpenStax Anatomy and Physiology 2e" }] },
          { id: "relay", steps: [4], title: "From LPS to cytokines: the TLR4 relay", lhs: "nf", rhs: "LBP → CD14 → TLR4–MD-2 → MyD88 → NF-κB", terms: { nf: { sym: "NF-κB activity" } }, result: fmt(R.nf, 2) + " at LPS dose " + fmt(S.lps, 2),
            quotes: [{ src: "park2013.txt", text: "LPS is initially extracted from bacterial membranes and vesicles released from them by LPS binding protein (LBP) in serum.", cite: "Park and Lee 2013" }, { src: "park2013.txt", text: "LBP then transfers LPS to CD14, which can be found either in soluble form or linked to the cell surface by a glycosylphosphatidylinositol anchor.", cite: "Park and Lee 2013 (a GPI anchor: a glycan link)" }, { src: "park2013.txt", text: "CD14 splits LPS aggregates into monomeric molecules and presents them to the TLR4–MD-2 complex.", cite: "Park and Lee 2013" }, { src: "park2013.txt", text: "LPS binding induces dimerization of the TLR4–MD-2 complex, which is proposed to enable dimerization of the intracellular TIR domains and recruitment of adaptor molecules such as MyD88.", cite: "Park and Lee 2013" }, { src: "park2013.txt", text: "Phosphorylation of the signaling kinases eventually activates the transcription factors, NF-κB and activator protein 1 via a signaling cascade.", cite: "Park and Lee 2013" }, { src: "park2013.txt", text: "Instead of the MyD88-dependent pathway, the TRIF (TIR-domain containing adaptor inducing interferon-β) pathway of TLR4 activates interferon response factors to produce and secrete type-I interferons.", cite: "Park and Lee 2013 (why a MyD88 block leaves 10 % here)" }] },
          { id: "fever", steps: [4], title: "From cytokines to fever", lhs: "T", rhs: "37 °C + 3 °C × PGE2 activity (the 3 °C is a model value)", terms: { T: { sym: "set point" } }, result: fmt(37 + R.fever, 1) + " °C",
            quotes: [{ src: "openstax_microbiology.txt", text: "For example, the endotoxin lipopolysaccharide (LPS), produced by gram-negative bacteria, is an exogenous pyrogen that may induce the leukocytes to release endogenous pyrogens such as interleukin-1 (IL-1), IL-6, interferon-γ (IFN-γ), and tumor necrosis factor (TNF).", cite: "OpenStax Microbiology ch. 17" }, { src: "openstax_microbiology.txt", text: "In a cascading effect, these molecules can then lead to the release of prostaglandin E2 (PGE2) from other cells, resetting the hypothalamus to initiate fever (Figure 17.26).", cite: "OpenStax Microbiology ch. 17" }, { src: "openstax_microbiology.txt", text: "A fever is an inflammatory response that extends beyond the site of infection and affects the entire body, resulting in an overall increase in body temperature.", cite: "OpenStax Microbiology ch. 17" }, { src: "park2013.txt", text: "However, when the LPS response is not properly controlled it can lead to fatal septic shock syndrome.", cite: "Park and Lee 2013" }] },
          { id: "cascade", steps: [2, 5], title: "Recruitment needs every step", lhs: "f", rhs: "caught (selectins) × stopped (chemokine-activated integrins) × squeezed through", terms: { f: { sym: "neutrophils in" } }, result: "this run so far: caught " + T.captured + ", in the tissue " + T.recruited,
            quotes: [{ src: "openstax_microbiology.txt", text: "This process, called extravasation, or diapedesis, is initiated by complement factor C5a, as well as cytokines released into the immediate vicinity by resident macrophages and tissue cells responding to the presence of the infectious agent (Figure 17.19).", cite: "OpenStax Microbiology ch. 17" }, { src: "openstax_microbiology.txt", text: "Leukocytes passing through will stick slightly to the adhesion molecules, slowing down and rolling along the blood vessel walls near the infected area. When they reach a cellular junction, they will bind to even more of these adhesion molecules, flattening out and squeezing through the cellular junction in a process known as transendothelial migration.", cite: "OpenStax Microbiology ch. 17" }, { src: "selectins/mcever2010.txt", text: "In the original multistep paradigm for leukocyte recruitment, selectin-mediated rolling on endothelial cells enables leukocytes to encounter immobilized chemokines that activate integrins, leading to arrest, or firm adhesion.", cite: "McEver and Zhu 2010" }, { src: "openstax_microbiology.txt", text: "The first to arrive typically are neutrophils, often within hours of a bacterial infection.", cite: "OpenStax Microbiology ch. 17" }] },
          { id: "race", steps: [4, 5], title: "Bacteria against neutrophils", lhs: "dN", rhs: "(ln 2 / {Td}) N − {ke} n<sub>eating</sub>", terms: { dN: { sym: "dN/dt" }, Td: { sym: "T<sub>d</sub>", val: P.Td + " min", how: "doubling time of the bacteria (model value)" }, ke: { sym: "k<sub>eat</sub>", val: INN.K.kEat + " /min", how: "bacteria one neutrophil kills per minute when it touches them; it dies after " + INN.K.cap + " (model values)" } }, result: "now: " + T.bact.length + " bacteria; to hold them, about " + fmt(Math.LN2 / P.Td * T.bact.length / INN.K.kEat, 1) + " neutrophils must be eating",
            ask: { label: "500 bacteria doubling every 40 min; each neutrophil kills 1 per min. How many neutrophils must be eating just to stop the growth?", answer: Math.LN2 / 40 * 500 / 1, unit: "", tol: 0.03 },
            quotes: [{ src: "openstax_anatomy_physiology_2e.txt", text: "Neutrophils are rapid responders to the site of infection and are efficient phagocytes with a preference for bacteria.", cite: "OpenStax Anatomy and Physiology 2e" }, { src: "openstax_anatomy_physiology_2e.txt", text: "When local infections are severe, neutrophils are attracted to the sites of infections in large numbers, and as they phagocytose the pathogens and subsequently die, their accumulated cellular remains are visible as pus at the infection site.", cite: "OpenStax Anatomy and Physiology 2e (the brown dots in picture 1)" }, { src: "essentials4/ch45.txt", text: "This defect greatly elevates circulating leukocytes and decreases leukocyte extravasation, so patients have frequent infections.", cite: "Essentials of Glycobiology ch. 45, about LAD-II" }] },
          { id: "walk", steps: [3], title: "Wandering without a gradient", lhs: "Dc", rhs: "{v}² × {Pp} / 2", terms: { Dc: { sym: "D<sub>cell</sub>" }, v: { sym: "v", val: P.v + " µm/min", how: "crawling speed (model value)" }, Pp: { sym: "P", val: fmt(P.Pp, 1) + " min", how: "persistence time: how long a cell keeps its direction (model value)" } }, result: fmt(Dc, 0) + " µm²/min; to wander 300 µm by chance takes about " + fmt(300 * 300 / (4 * Dc), 0) + " min",
            ask: { label: "v = 12 µm/min and P = 2 min: how long does a cell need, on average, to wander 300 µm by chance (r²/(4·D_cell), in min)?", answer: 300 * 300 / (4 * 144), unit: "min", tol: 0.03 },
            deriv: ["The persistent random walk", ["A cell keeps its direction for about P, then forgets it: its steps are correlated over a length v·P.", "Over long times it diffuses with D<sub>cell</sub> = v²P/2 in a plane, and ⟨r²⟩ = 4·D<sub>cell</sub>·t.", "Moving straight up a gradient would take only r/(v·CI): 300 µm at 12 µm/min and CI = 0.8 is about 31 min instead of 156."]] },
          { id: "ci", steps: [3], title: "How well a gradient steers", lhs: "ci", rhs: "I<sub>1</sub>({kap}) / I<sub>0</sub>({kap}),  {kap} = a·P", terms: { ci: { sym: "CI" }, kap: { sym: "κ", val: fmt(kap, 2), how: "turning rate a = χ·L·|∇S|/(S + S<sub>0</sub>) times the persistence time P" } }, result: fmt(INN.CI(kap), 3),
            sim: { what: "your last measurement in picture 4", val: lastPt ? fmt(lastPt[1], 3) + " at κ = " + fmt(lastPt[0], 2) : "not yet", agree: lastPt ? Math.abs(lastPt[1] - INN.CI(lastPt[0])) < 0.08 : null, why: "60 cells for 20 min is a finite sample; the scatter is a few hundredths" },
            deriv: ["Why Bessel functions", ["The direction θ turns toward the gradient at rate a·sin(θ<sub>g</sub> − θ) and diffuses with D<sub>r</sub> = 1/P.", "Its steady distribution is p(θ) ∝ e<sup>κ cos(θ − θ<sub>g</sub>)</sup> with κ = a/D<sub>r</sub> = a·P (a von Mises distribution).", "The mean of cos(θ − θ<sub>g</sub>) over that distribution is I<sub>1</sub>(κ)/I<sub>0</sub>(κ): 0 without steering, close to 1 for strong steering."]] },
        ];
      }
      const PN = OL.formulas.panel;
      const sl = (label, min, max, step, val, f, o) => OL.slider(label, min, max, step, val, v => { f(v); update(); }, o);
      const chiSl = sl("chemotaxis χ (per min)", 0, 60, 1, P.chi, v => { P.chi = v; if (v === 0) S.seen.add("chi0"); });
      const ck = (label, get, set) => { const inp = h("input", { type: "checkbox" }); inp.checked = get(); inp.addEventListener("change", () => { set(inp.checked); update(); }); return h("label", {}, inp, " " + label); };
      function newInfection() { T = INN.makeTissue(P, INN.rng(++S.seed)); T.addBacteria(400, 190, 40); S.running = true; runMsg.textContent = "running: " + condLabel(); }
      main.append(h("h1", {}, "I3 · Innate sensing and recruitment: from one bacterium to a crowd of neutrophils"),
        h("p", {}, "Resident macrophages sense bacteria through pattern recognition receptors, release cytokines, and within hours neutrophils leave the blood and hunt the bacteria down."),
        h("p", {}, "The alarm is a cloud that spreads by diffusion and is cleared at the same time, so it reaches about λ = √(D/k) from its source (OpenStax Microbiology ch. 17 for the biology; the physics is diffusion with decay)."),
        h("p", {}, "With D = 50 µm²/s and a signal lifetime of 10 minutes, λ = √(50 × 600) ≈ 173 µm, so a macrophage 150 µm from a venule can wake it up, and one 600 µm away cannot."),
        h("p", { class: "note" }, "Sources: OpenStax Microbiology ch. 17 and Anatomy and Physiology 2e ch. 18; Park and Lee 2013 (the TLR4 relay); McEver and Zhu 2010 (rolling and arrest); Essentials of Glycobiology ch. 45 (LAD-II). All rates, gains and thresholds are model values chosen to show the steps the sources describe; the glycan behind rolling is in the Glycobiology Lab, G8."),
        h("div", { class: "tblbar" }, chips), stepBox,
        h("div", { class: "card" }, h("div", { class: "partsgrid" },
          sl("diffusion D (µm²/s)", 5, 200, 0, P.D, v => { P.D = v; }, { log: true, fmt: v => v.toFixed(0) }), sl("signal lifetime (min)", 1, 60, 0, P.life, v => { P.life = v; }, { log: true, fmt: v => v.toFixed(1) }), chiSl,
          sl("bacterial doubling time (min)", 20, 120, 5, P.Td, v => { P.Td = v; }), sl("neutrophil supply (× normal)", 0, 3, 0.1, P.supply, v => { P.supply = v; }, { fmt: v => v.toFixed(1) }),
          h("label", {}, "speed ", sel([[1, "1 min per second"], [6, "6 min per second"], [20, "20 min per second"]], 6, v => { S.speed = +v; })),
          ck("complement (C5a from bacteria)", () => P.comp, v => { P.comp = v; }), ck("selectins blocked (as in LAD-II)", () => P.selBlock, v => { P.selBlock = v; }), ck("integrins blocked", () => P.intBlock, v => { P.intBlock = v; }))),
        PN("1 · A tissue, its macrophages and a venule", "Click in the tissue to add bacteria; drag a macrophage to move it. The warm colour is the signal; the dashed circle has radius λ around the most active macrophage.",
          [h("div", { class: "controls" }, h("button", { class: "btn expbtn", onclick: () => { newInfection(); update(); } }, "▶ infect and run 6 h"), h("button", { class: "btn", onclick: () => { T = INN.makeTissue(P, INN.rng(++S.seed)); S.running = false; S.clicks = 0; runMsg.textContent = "reset"; update(); } }, "reset the tissue"), h("button", { class: "btn", onclick: () => { S.running = !S.running; } }, "⏸ pause / ▶ go"), runMsg), sceneCv, timeCv], fb.el("tissue"), { stack: true }),
        PN("2 · From LPS to fever: the relay inside a macrophage", "Click a step to block it. The dose plot and the injection use the same relay; so do the macrophages in picture 1.",
          [relayCv, h("div", { class: "controls" }, sl("LPS dose (relative)", 0.01, 100, 0, S.lps, v => { S.lps = v; }, { log: true, fmt: v => v < 1 ? v.toFixed(2) : v.toFixed(1) }), h("button", { class: "btn expbtn", onclick: () => { inj.ref = inj.series; inj.series = []; inj.on = true; inj.t = 0; inj.L = S.lps; inj.C = 0; inj.temp = 37; } }, "▶ inject LPS (8 h)")), h("div", { class: "row" }, feverCv, doseCv)], fb.el("relay"), { stack: true }),
        PN("3 · Experiment: 6-hour infections, compared", "Every finished run of “infect and run 6 h” stays here with its conditions, up to six runs.",
          [h("div", { class: "controls" }, h("button", { class: "btn", onclick: () => { runs.length = 0; drawRuns(); } }, "clear the runs")), runCv], fb.el("runs"), { stack: true }),
        PN("4 · A gradient and a crowd of neutrophils", "60 neutrophils in an exponential gradient of length λ; drag the arrow to turn the gradient. “Measure” runs 30 min and records the chemotactic index over the last 20.",
          [h("div", { class: "controls" }, sl("gradient length λ (µm)", 50, 1000, 0, WK.lam, v => { WK.lam = v; }, { log: true, fmt: v => v.toFixed(0) }), sl("persistence P (min)", 0.5, 8, 0.1, P.Pp, v => { P.Pp = v; }, { fmt: v => v.toFixed(1) }), h("button", { class: "btn expbtn", onclick: () => wkMeasure() }, "▶ measure 30 min"), walkMsg), h("div", { class: "row" }, walkCv, ciCv)], fb.el("walk"), { stack: true }),
        OL.caseBox("neutrophils that cannot finish sialyl Lewis x", "Neutrophils whose Golgi gets no GDP-fucose (the transporter SLC35C1 is missing) cannot add the α1-3 fucose of sialyl Lewis x, the selectin ligand (Glycobiology Lab G8). Bacteria are put into the tissue next to their venule.", "Tick “selectins blocked” and run 6 h. What happens to the bacteria, to the neutrophils in the tissue, and to the neutrophils in the blood?",
          "The venule is activated, but neutrophils are not caught, so they roll past and none reach the tissue; only the macrophages eat bacteria, so the bacteria keep growing. The neutrophils stay in the blood, so blood counts rise: Essentials ch. 45 says the defect “greatly elevates circulating leukocytes and decreases leukocyte extravasation, so patients have frequent infections.”", "Essentials of Glycobiology ch. 45; the cascade card in picture 3."),
        OL.caseBox("macrophages without CD14", "Mice whose cells lack CD14 survive injections of LPS that kill normal mice.", "Block CD14 in picture 2 and inject LPS. Why are they protected, and what could be the price in a real infection (try picture 1)?",
          "CD14 hands single LPS molecules to TLR4–MD-2; without it the relay barely fires, little IL-1 and TNF are made and the runaway systemic response does not start (Park and Lee 2013: “CD14-deficient mice are highly resistant to septic shock”). The price: the local alarm is weaker too, so in picture 1 neutrophils come later (only C5a calls them) and the bacteria grow for longer.", "Park and Lee 2013."),
        OL.yourWords([["Trace one LPS molecule from a bacterium to a fever.", "LBP pulls LPS out of the bacterial membrane and hands it to CD14, which presents single molecules to TLR4–MD-2; the receptor pairs up, recruits MyD88 and switches on NF-κB, so the macrophage makes IL-1, IL-6 and TNF. These endogenous pyrogens lead to PGE2, which resets the hypothalamus to a higher temperature."],
          ["Why does the cytokine cloud have a size, and what sets it?", "Because the signal is removed while it diffuses: at steady state diffusion and removal balance over λ = √(D/k). Faster diffusion or a longer lifetime makes the cloud bigger; quick removal keeps the alarm local."],
          ["Why do neutrophils need a gradient and not just a high concentration?", "A high but even concentration says that something is near, not where; the difference between the front and the back of the cell (about L/λ) gives the direction. In a flat field they only wander (picture 4, κ = 0)."]]));
      // dragging macrophages and clicking bacteria into picture 1
      let macDrag = null;
      const scenePt = e => { const r = sceneCv.getBoundingClientRect(); return [(e.clientX - r.left) * 980 / r.width, (e.clientY - r.top) * 590 / r.height]; };
      sceneCv.addEventListener("mousedown", e => { const [px, py] = scenePt(e), [x, y] = fromPx(px, py); if (x < 0 || x > 640 || y < 0 || y > 360) return; const m = T.mac.find(m => Math.hypot(m.x - x, m.y - y) < 14); if (m) { macDrag = m; return; } if (T.t >= 360) { T = INN.makeTissue(P, INN.rng(++S.seed)); runMsg.textContent = "a fresh tissue"; } T.addBacteria(x, y, 10); S.clicks++; if (!S.running) S.running = true; });
      const onMove = e => { if (macDrag) { const [px, py] = scenePt(e), [x, y] = fromPx(px, py); macDrag.x = Math.max(5, Math.min(635, x)); macDrag.y = Math.max(5, Math.min(355, y)); } if (wkDrag) WK.ang = wkAng(e); };
      const onUp = () => { macDrag = null; wkDrag = false; };
      window.addEventListener("mousemove", onMove); window.addEventListener("mouseup", onUp);
      function update() {
        for (let k = 0; k < steps.length; k++) if (!st.done[k] && steps[k].ok()) st.done[k] = true;
        K.stepCard(stepBox, steps, st, update); chips.update(); fb.render(cards());
        drawRelay(); drawFever(); drawDose(); drawRuns(); drawCI();
      }
      let anim = 0, last = performance.now(), chk = 0;
      const tick = now => {
        const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
        if (S.running) {
          const mins = dt * S.speed, n = Math.ceil(mins / 0.1);
          for (let i = 0; i < n && T.t < 360; i++) T.step(mins / n);
          if (T.t >= 360) { S.running = false; if (T.rec.length > 10 && !T.stored) { T.stored = true; runs.push({ label: condLabel(), rec: T.rec.slice() }); if (runs.length > 6) runs.shift(); } runMsg.textContent = "finished 6 h: " + condLabel(); update(); }
        }
        if (inj.on) { const mins = dt * 30; for (let i = 0; i < 5; i++) injStep(mins / 5); if (inj.t - inj.last >= 4 || !inj.series.length) { inj.series.push([inj.t, inj.L, inj.C, inj.temp]); inj.last = inj.t; } if (inj.t >= 480) inj.on = false; drawFever(); }
        wkStep(dt * 2); drawScene(); drawTime(); drawWalk();
        if (now - chk > 500) { chk = now; let changed = false; for (let k = 0; k < steps.length; k++) if (!st.done[k] && steps[k].ok()) { st.done[k] = true; changed = true; } if (changed) { K.stepCard(stepBox, steps, st, update); chips.update(); } }
        anim = requestAnimationFrame(tick);
      };
      update(); anim = requestAnimationFrame(tick);
      OL.cleanup.push(() => { cancelAnimationFrame(anim); window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp); });
      OL.test = { P, S, st, steps, update, runs, WK, inj, newInfection, wkMeasure, get T() { return T; }, set T(v) { T = v; }, cards, get fb() { return fb; } };
    } });
})();
