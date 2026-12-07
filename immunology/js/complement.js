// Immunology Lab, module I2: complement - three triggers, one amplifier.
// A small model of one surface (a bacterium, a yeast or one of your own cells) in blood:
//   dC3b/dt = s + (a·c − d − r·R) · C3b · (1 − C3b/X)        (C3b on the surface)
//   s = s_tick + s_Ab·[antibodies] + s_lec·[mannose]            (alternative, classical and lectin triggers)
//   dc/dt = −e · a · c · C3b                                    (plasma C3 is used up)
//   dMAC/dt = k5 · max(0, C3b − T5) · (1 − R)                   (C5 convertase needs dense C3b; your cells block MAC)
//   C3a and C5a released: every cleavage of C3 or C5 releases one small fragment
// The rates are assumptions chosen to show the mechanism; the text names the parts and what they do.
const CM = (() => {
  const P = { sTick: 0.02, sAb: 2.0, sLec: 1.0, a: 0.6, d: 0.1, r: 1.2, X: 1000, e: 2e-5, k5: 0.02, T5: 20, opso: 50, lysis: 30 };
  // surf: { kind: "gramneg"|"grampos"|"yeast"|"self", ab: 0|1, reg: 0|1 }; returns the time course over T minutes
  function run(surf, T = 30, dt = 0.01, p = P) {
    const R = surf.reg ? 1 : 0, man = surf.kind === "yeast" ? 1 : 0;
    const sAt = t => p.sTick + p.sAb * (surf.ab && t >= (surf.abFrom || 0) ? 1 : 0) + p.sLec * man, s = sAt(T);
    let x = 0, c = 1, m = 0, frag = 0, tOpso = null, tLysis = null; const out = [];
    for (let t = 0, k = 0; t <= T + 1e-9; t += dt, k++) {
      if (k % 10 === 0) out.push({ t, x, c, m, frag });
      if (tOpso === null && x >= p.opso) tOpso = t;
      const lyses = surf.kind === "gramneg" || surf.kind === "self";
      if (tLysis === null && lyses && m >= p.lysis) tLysis = t;
      const grow = p.a * c - p.d - p.r * R;
      const sNow = sAt(t), dx = sNow + grow * x * (1 - x / p.X), cleave = p.a * c * x + sNow;
      const dm = p.k5 * Math.max(0, x - p.T5) * (1 - R);
      x = Math.max(0, x + dt * dx); c = Math.max(0, c - dt * p.e * cleave); m += dt * dm; frag += dt * (cleave + dm);
    }
    return { out, tOpso, tLysis, s, g0: p.a - p.d - p.r * R, xEnd: x, mEnd: m, fragEnd: frag, R };
  }
  return { P, run };
})();
if (typeof module !== "undefined") module.exports = CM;

if (typeof OL !== "undefined") (() => {
  const h = OL.h, { sel, fmt } = OL.ui, K = OL.tablekit, OX = "openstax_microbiology.txt", OS = "OpenStax Microbiology, 17.2";
  const KIND = { gramneg: "a gram-negative bacterium", grampos: "a gram-positive bacterium", yeast: "a yeast (mannose-rich wall)", self: "one of your own cells" };
  OL.page({ id: "i2", refs: ["openstax_microbiology.txt"], title: "I2 · Complement", sub: "three triggers, one amplifier, and how your own cells are spared",
    blurb: "C3b sticks to a surface and makes more of itself: a loop that runs away on a microbe and is held down on your own cells. Start the three pathways, watch the loop, punch membrane attack complexes, and find out why the same blood does not attack you.",
    build: main => {
      const S = { kind: "gramneg", ab: 0, reg: 0, T: 30 };
      const st = { step: 0, done: [false, false, false, false, false] };
      let res = null, tNow = 0, anim = 0, playing = true;
      const surfCv = h("canvas", { width: "420", height: "300" }), pathCv = h("canvas", { width: "520", height: "300" }), plotCv = h("canvas", { width: "520", height: "300" });
      const stepBox = h("div", { class: "card-step" });
      const compute = () => { S.reg = S.kind === "self" ? (S.regOff ? 0 : 1) : 0; res = CM.run(S, S.T); };
      const at = t => { const o = res.out; const i = Math.min(o.length - 1, Math.max(0, Math.round(t / (S.T / (o.length - 1))))); return o[i]; };
      // ------------------------------------------------ picture 1: the surface
      function drawSurface() {
        const c = surfCv.getContext("2d"), W = 420, H = 300, cur = at(tNow);
        c.clearRect(0, 0, W, H); c.fillStyle = "#fff7ed"; c.fillRect(0, 0, W, H);
        const self = S.kind === "self", cx = W / 2, cy = 150;
        c.fillStyle = self ? "#fecaca" : S.kind === "yeast" ? "#fde68a" : "#bbf7d0"; c.strokeStyle = S.kind === "grampos" ? "#166534" : "#475569"; c.lineWidth = S.kind === "grampos" ? 9 : 3;
        c.beginPath(); if (self) c.ellipse(cx, cy, 120, 90, 0, 0, 2 * Math.PI); else if (S.kind === "yeast") c.ellipse(cx, cy, 100, 90, 0, 0, 2 * Math.PI); else c.roundRect(cx - 150, cy - 60, 300, 120, 60); c.fill(); c.stroke();
        // C3b dots on the rim, as many as the model says (log scale, so a few appear early)
        const n = Math.min(240, Math.round(30 * Math.log10(1 + cur.x * 4)));
        const rim = k => { const a = 2 * Math.PI * ((k * 0.618) % 1); if (self || S.kind === "yeast") { const rx = self ? 120 : 100, ry = 90; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a), a]; } const L = 2 * 240 + 2 * Math.PI * 60, u = ((k * 0.618) % 1) * L; if (u < 240) return [cx - 120 + u, cy - 60, -Math.PI / 2]; if (u < 240 + Math.PI * 60) { const b = -Math.PI / 2 + (u - 240) / 60; return [cx + 120 + 60 * Math.cos(b), cy + 60 * Math.sin(b), b]; } if (u < 480 + Math.PI * 60) return [cx + 120 - (u - 240 - Math.PI * 60), cy + 60, Math.PI / 2]; const b = Math.PI / 2 + (u - 480 - Math.PI * 60) / 60; return [cx - 120 + 60 * Math.cos(b), cy + 60 * Math.sin(b), b]; };
        for (let k = 0; k < n; k++) { const [x, y] = rim(k); c.fillStyle = "#2563eb"; c.beginPath(); c.arc(x, y, 3.2, 0, 2 * Math.PI); c.fill(); }
        if (S.ab) for (let k = 0; k < 10; k++) { const [x, y, a] = rim(k * 7 + 3); c.strokeStyle = "#7c3aed"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 12 * Math.cos(a), y + 12 * Math.sin(a)); c.lineTo(x + 4 * Math.cos(a), y + 4 * Math.sin(a)); c.moveTo(x + 12 * Math.cos(a), y + 12 * Math.sin(a)); c.lineTo(x + 18 * Math.cos(a + 0.5), y + 18 * Math.sin(a + 0.5)); c.moveTo(x + 12 * Math.cos(a), y + 12 * Math.sin(a)); c.lineTo(x + 18 * Math.cos(a - 0.5), y + 18 * Math.sin(a - 0.5)); c.stroke(); }
        if (self && !S.regOff) for (let k = 0; k < 8; k++) { const [x, y] = rim(k * 13 + 5); c.fillStyle = "#dc2626"; c.fillRect(x - 3, y - 3, 6, 6); }
        const pores = Math.min(40, Math.floor(cur.m / 2)); for (let k = 0; k < pores; k++) { const [x, y] = rim(k * 11 + 1); c.strokeStyle = "#111827"; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 5, 0, 2 * Math.PI); c.stroke(); }
        // C3a/C5a fragments drifting away: inflammation
        const nf = Math.min(80, Math.round(12 * Math.log10(1 + cur.frag))); for (let k = 0; k < nf; k++) { const a = 2 * Math.PI * ((k * 0.381) % 1), r = 140 + ((k * 37 + tNow * 20) % 60); c.fillStyle = "#f97316"; c.beginPath(); c.arc(cx + r * Math.cos(a), cy + 0.8 * r * Math.sin(a), 2, 0, 2 * Math.PI); c.fill(); }
        const lysed = res.tLysis !== null && tNow >= res.tLysis;
        c.fillStyle = "#111827"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText(`${KIND[S.kind]}, t = ${fmt(tNow, 1)} min${lysed ? " · LYSED" : ""}`, 8, 16);
        c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#2563eb"; c.fillText("● C3b", 8, H - 30); c.fillStyle = "#111827"; c.fillText("○ MAC pore", 60, H - 30); c.fillStyle = "#f97316"; c.fillText("• C3a/C5a", 140, H - 30); if (S.ab) { c.fillStyle = "#7c3aed"; c.fillText("Y antibody", 210, H - 30); } if (self && !S.regOff) { c.fillStyle = "#dc2626"; c.fillText("■ control protein", 280, H - 30); }
        const [px, py] = rim(2);
        OL.ov.draw(c, W - 6, 26, [{ tpl: "{x} = " + fmt(cur.x, 1) + " (opsonized at " + CM.P.opso + ")", syms: { x: { t: "C3b", c: "#2563eb", to: [px, py] } } }, { tpl: "MAC = " + fmt(cur.m, 1) + (S.kind === "grampos" ? " (cannot pass the thick wall)" : S.kind === "yeast" ? " (a thick cell wall: no lysis in this model)" : " (lysis at " + CM.P.lysis + ")"), syms: {} }], { anchor: "tr", size: 12, dark: false });
      }
      // ------------------------------------------------ picture 2: the pathways
      function drawPath() {
        const c = pathCv.getContext("2d"), W = 520, H = 300, cur = at(tNow); c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        const on = { cl: !!S.ab, lec: S.kind === "yeast", alt: true, loop: res.g0 > 0, mac: cur.m > 0.5 && S.kind !== "grampos" };
        const box = (x, y, w, t, act, col) => { c.fillStyle = act ? col : "#f1f5f9"; c.strokeStyle = act ? "#0f172a" : "#cbd5e1"; c.lineWidth = act ? 2 : 1; c.beginPath(); c.roundRect(x, y, w, 30, 6); c.fill(); c.stroke(); c.fillStyle = act ? "#0f172a" : "#94a3b8"; c.font = (act ? "bold " : "") + "12px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(t, x + w / 2, y + 19); };
        const arrow = (x1, y1, x2, y2, act) => { c.strokeStyle = act ? "#0f172a" : "#cbd5e1"; c.lineWidth = act ? 2 : 1; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); const a = Math.atan2(y2 - y1, x2 - x1); c.fillStyle = c.strokeStyle; c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - 8 * Math.cos(a - 0.4), y2 - 8 * Math.sin(a - 0.4)); c.lineTo(x2 - 8 * Math.cos(a + 0.4), y2 - 8 * Math.sin(a + 0.4)); c.fill(); };
        box(10, 20, 150, "classical: antibody", on.cl, "#ddd6fe"); box(10, 70, 150, "lectin: MBL on sugars", on.lec, "#fde68a"); box(10, 120, 150, "alternative: C3 alone", on.alt, "#bfdbfe");
        box(200, 70, 120, "C3 → C3a + C3b", true, "#bfdbfe"); arrow(160, 35, 200, 80, on.cl); arrow(160, 85, 200, 85, on.lec); arrow(160, 135, 200, 92, on.alt);
        box(360, 20, 150, "C3b on the surface", cur.x > 1, "#93c5fd"); arrow(320, 80, 360, 40, true);
        // the loop
        c.strokeStyle = on.loop ? "#16a34a" : "#cbd5e1"; c.lineWidth = on.loop ? 3 : 1.5; c.setLineDash(on.loop ? [] : [4, 4]); c.beginPath(); c.moveTo(435, 52); c.bezierCurveTo(470, 120, 330, 140, 270, 102); c.stroke(); c.setLineDash([]);
        c.fillStyle = on.loop ? "#16a34a" : "#94a3b8"; c.font = "bold 11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("amplification loop: C3b makes more C3b", 390, 140);
        if (S.reg) { c.strokeStyle = "#dc2626"; c.lineWidth = 5; c.beginPath(); c.moveTo(380, 100); c.lineTo(410, 125); c.stroke(); c.fillStyle = "#dc2626"; c.fillText("control proteins stop it", 420, 160); }
        box(200, 190, 120, "C5 → C5a + C5b", cur.x > CM.P.T5, "#fed7aa"); arrow(430, 52, 290, 190, cur.x > CM.P.T5);
        box(360, 190, 150, "C6-C9: MAC pore", on.mac, "#e5e7eb"); arrow(320, 205, 360, 205, on.mac);
        box(10, 250, 150, "C3a, C5a: inflammation", cur.frag > 1, "#fed7aa"); arrow(240, 100, 100, 250, true);
        box(200, 250, 150, "C3b, C4b: opsonins", cur.x > 1, "#bfdbfe");
        const hide = S.kind === "self" && !S.regOff && !(fb.list.loop && fb.list.loop.asked.loop && fb.list.loop.asked.loop.shown);
        OL.ov.draw(c, W - 6, H - 6, [{ tpl: hide ? "{g} = a·c − d − r·R = ? (work it out in the card)" : "{g} = a·c − d − r·R = " + fmt(res.g0, 2) + " /min " + (res.g0 > 0 ? "> 0: runs away" : "< 0: held down"), syms: { g: { t: "g", c: res.g0 > 0 ? "#16a34a" : "#dc2626", to: [400, 112] } } }], { anchor: "br", size: 12, dark: false });
      }
      // ------------------------------------------------ picture 3: the time course
      function drawPlot() {
        const c = plotCv.getContext("2d"), W = 520, H = 300, l = 50, r = W - 12, t = 74, bb = H - 34; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
        K.axes(c, W, H, l, bb, t, r, "time (min)", "amount (log scale)");
        const X = x => l + (r - l) * x / S.T, Y = v => bb - (bb - t) * (Math.log10(Math.max(1e-3, v)) + 3) / 6;
        c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "right"; for (const e of [-3, -1, 1, 3]) c.fillText("10" + ["⁻³", "", "⁻¹", "", "¹", "", "³"][e + 3], l - 4, Y(10 ** e) + 4);
        c.textAlign = "center"; for (let m = 0; m <= S.T; m += 5) c.fillText(String(m), X(m), bb + 12);
        const line = (key, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); res.out.forEach((o, i) => { const v = o[key]; i ? c.lineTo(X(o.t), Y(v)) : c.moveTo(X(o.t), Y(v)); }); c.stroke(); };
        c.strokeStyle = "#93c5fd"; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(l, Y(CM.P.opso)); c.lineTo(r, Y(CM.P.opso)); c.stroke(); c.setLineDash([]);
        line("x", "#2563eb", 2.5); line("m", "#111827", 1.8); line("frag", "#f97316", 1.5);
        if (S.ab && S.abFrom > 0) { c.strokeStyle = "#7c3aed"; c.lineWidth = 2; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(X(S.abFrom), t); c.lineTo(X(S.abFrom), bb); c.stroke(); c.setLineDash([]); c.fillStyle = "#7c3aed"; c.font = "bold 11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("antibodies added", X(S.abFrom) + 4, t + 14); }
        c.strokeStyle = "#e11d48"; c.beginPath(); c.moveTo(X(tNow), t); c.lineTo(X(tNow), bb); c.stroke();
        c.textAlign = "left"; c.fillStyle = "#2563eb"; c.fillText("C3b on the surface", r - 130, bb - 52); c.fillStyle = "#111827"; c.fillText("MAC", r - 130, bb - 38); c.fillStyle = "#f97316"; c.fillText("C3a + C5a released", r - 130, bb - 24); c.fillStyle = "#60a5fa"; c.fillText("opsonized", l + 4, Y(CM.P.opso) - 4);
        // the formula on the curve: s sets the start, g the slope
        const o1 = res.out[Math.round(res.out.length * 0.12)], o2 = res.out[Math.round(res.out.length * 0.3)];
        OL.ov.draw(c, 6, 4, [{ tpl: "dC3b/dt = {s} + {g} · C3b", syms: { s: { t: "s", c: "#7c3aed", to: [X(res.out[2].t), Y(res.out[2].x)] }, g: { t: "g", c: res.g0 > 0 ? "#16a34a" : "#dc2626", to: [X((o1.t + o2.t) / 2), Y(Math.sqrt(Math.max(1e-3, o1.x) * Math.max(1e-3, o2.x)))] } } },
          { tpl: "s = " + fmt(res.s, 2) + " (triggers),  g = " + (S.kind === "self" && !S.regOff && !(fb.list.loop && fb.list.loop.asked.loop && fb.list.loop.asked.loop.shown) ? "?" : fmt(res.g0, 2) + " /min") + ",  opsonized at " + (res.tOpso === null ? "never" : fmt(res.tOpso, 1) + " min"), syms: {} }], { title: "the start comes from the triggers, the slope from the loop", size: 12, dark: false });
      }
      const drawAll = () => { drawSurface(); drawPath(); drawPlot(); };
      // ------------------------------------------------ steps
      const steps = [
        { title: "Step 1: the alternative pathway on a bacterium", guide: { what: "C3 in the blood splits by itself now and then; the C3b piece sticks to any nearby surface.", why: "On a microbe nothing removes C3b, and C3b helps split more C3: a loop that grows exponentially (“The alternative pathway is initiated by the spontaneous activation of the complement protein C3.”).", doit: "Keep the gram-negative bacterium, no antibodies; press <b>▶ play</b> and watch the three pictures.", see: "The blue C3b dots fill the bacterium; on the plot the C3b line climbs with a constant slope (g > 0) and crosses “opsonized”." }, ok: () => S.kind === "gramneg" && res.tOpso !== null },
        { title: "Step 2: the same blood on your own cell", guide: { what: "Your own cells carry control proteins that remove C3b and break up the enzymes it forms.", why: "They make the loss term r·R larger than the gain a·c, so g becomes negative and C3b stays at a tiny steady level s/|g| (Janeway section 2-14: “Complement control proteins regulate all three pathways of complement activation and protect the host from its destructive effects”, a section title).", doit: "Choose <b>one of your own cells</b> as the surface and answer the question in the card “The loop's growth rate”.", see: "The C3b line stays flat far below “opsonized”; the red control proteins sit on the cell." }, ok: () => S.kind === "self" && !S.regOff && fb.list.loop && fb.list.loop.asked.loop && fb.list.loop.asked.loop.shown },
        { title: "Step 3: when control fails", guide: { what: "Without its control proteins, your own cell is just another surface.", why: "g turns positive again and the loop runs away on your own cell: opsonization, MAC pores, lysis.", doit: "Keep your own cell and switch the control proteins <b>off</b> in the settings.", see: "Your cell fills with C3b and MAC pores and is lysed, like the bacterium." }, ok: () => S.kind === "self" && S.regOff && res.tLysis !== null },
        { title: "Step 4: antibodies start the classical pathway", guide: { what: "An antibody bound to the microbe recruits C1 and starts the classical pathway, which feeds the same C3 step.", why: "It adds a large start term s, so the loop reaches “opsonized” sooner (“The classical pathway provides a more efficient mechanism of activating the complement cascade, but it depends upon the production of antibodies”).", doit: "Choose the gram-negative bacterium, note the time to opsonization, then add <b>antibodies</b> and compare.", see: "The C3b curve starts higher and crosses the line several minutes earlier; the slope (the loop) is the same." }, ok: () => S.kind === "gramneg" && S.ab && res.tOpso !== null },
        { title: "Step 5: sugars start the lectin pathway; walls stop the MAC", guide: { what: "Mannose-binding lectin, made by the liver in an infection, binds sugars on microbes and starts the lectin pathway.", why: "Mannose-rich yeast walls start complement without antibodies. The MAC needs a thin outer membrane: “it cannot penetrate the thick layer of peptidoglycan associated with cell walls of gram-positive bacteria.”", doit: "Try the <b>yeast</b>, then the <b>gram-positive bacterium</b>.", see: "The yeast is opsonized quickly by the lectin trigger; the gram-positive bacterium is opsonized but never lysed." }, ok: () => S.kind === "grampos" && res.tOpso !== null && res.tLysis === null },
      ];
      const g = OL.formulas.chips(steps, st, k => { st.step = k; update(); });
      const fb = OL.formulas.boards({ colors: {}, onLight: () => {}, onPick: () => {}, onChange: () => update() }, { loop: ["loop", "start", "steady"], out: ["opso", "mac", "infl"] });
      function cards() {
        const R = S.reg ? 1 : 0, P = CM.P;
        return [
          { id: "loop", steps: [0, 1, 2], title: "The loop's growth rate", lhs: "g", rhs: "{a} · {c} − {d} − {r} · {R}", terms: { g: { sym: "g" }, a: { sym: "a", val: P.a + " /min", how: "how fast surface C3b helps split more C3 (an assumption)" }, c: { sym: "c", val: "1 at the start", how: "plasma C3, as a fraction of its normal level" }, d: { sym: "d", val: P.d + " /min", how: "C3b lost by itself (an assumption)" }, r: { sym: "r", val: P.r + " /min", how: "how fast control proteins remove C3b (an assumption)" }, R: { sym: "R", val: String(R), how: "1 on your own cells with their control proteins, 0 on microbes" } },
            result: `${fmt(res.g0, 2)} /min: ${res.g0 > 0 ? "the loop runs away" : "the loop is held down"}`, ask: { label: "work out g for your own cell (R = 1) with the numbers above (per minute)", answer: P.a - P.d - P.r, unit: "/min", tol: 0.02 },
            quotes: [{ src: "openstax_microbiology.txt", text: "When no invader microbes are present, C3b is very quickly degraded in a hydrolysis reaction using the water in the blood.", cite: OS }, { src: "openstax_microbiology.txt", text: "However, if invading microbes are present, C3b attaches to the surface of these microbes.", cite: OS }] },
          { id: "start", steps: [0, 3, 4], title: "The start term: three triggers", lhs: "s", rhs: "{st} + {sa} · [antibody] + {sl} · [mannose]", terms: { s: { sym: "s" }, st: { sym: "s<sub>tick</sub>", val: String(P.sTick), how: "C3 splitting by itself (alternative pathway)" }, sa: { sym: "s<sub>Ab</sub>", val: String(P.sAb), how: "antibody-bound C1 (classical pathway)" }, sl: { sym: "s<sub>lec</sub>", val: String(P.sLec), how: "mannose-binding lectin on sugars (lectin pathway)" } },
            result: `${fmt(res.s, 2)}`, quotes: [{ src: "openstax_microbiology.txt", text: "The alternative pathway is initiated by the spontaneous activation of the complement protein C3.", cite: OS }, { src: "openstax_microbiology.txt", text: "To initiate the classical pathway, a specific antibody must first bind to the pathogen to form an antibody-antigen complex.", cite: OS }, { src: "openstax_microbiology.txt", text: "These acutephase proteins act as opsonins, activating complement cascades through the lectin pathway.", cite: OS }] },
          { id: "steady", steps: [1], title: "Where C3b settles on your own cell", lead: "When g < 0, dC3b/dt = s + g·C3b is zero at C3b = s/|g|.", lhs: "x", rhs: "{s} / |{g}|", terms: { x: { sym: "C3b<sub>steady</sub>" }, s: { sym: "s", val: fmt(res.s, 2), card: "start", how: "start term" }, g: { sym: "g", val: fmt(res.g0, 2) + " /min", card: "loop", how: "growth rate" } },
            result: res.g0 < 0 ? `${fmt(res.s / -res.g0, 3)}` : "no steady level: g > 0", sim: res.g0 < 0 ? { what: "the model after 30 minutes", val: fmt(res.xEnd, 3), agree: Math.abs(res.xEnd / (res.s / -res.g0) - 1) < 0.02 } : null },
          { id: "opso", steps: [0, 3], title: "Opsonization", lhs: "o", rhs: "C3b on the surface above {T}", terms: { o: { sym: "opsonized" }, T: { sym: "threshold", val: String(P.opso), how: "enough C3b for phagocytes to grab (an assumption)" } }, result: res.tOpso === null ? "not reached" : `after ${fmt(res.tOpso, 1)} min`,
            quotes: [{ src: "openstax_microbiology.txt", text: "The term opsonization refers to the coating of a pathogen by a chemical substance (called an opsonin) that allows phagocytic cells to recognize, engulf, and destroy it more easily.", cite: OS }, { src: "openstax_microbiology.txt", text: "Opsonins from the complement cascade include C1q, C3b, and C4b.", cite: OS }] },
          { id: "mac", steps: [2, 4], title: "The membrane attack complex", lhs: "m", rhs: "∫ {k} · (C3b − {T5}) dt", terms: { m: { sym: "MAC" }, k: { sym: "k<sub>5</sub>", val: String(P.k5), how: "rate of C5 splitting once C3b is dense (an assumption)" }, T5: { sym: "T<sub>5</sub>", val: String(P.T5), how: "C3b density needed to form the C5 enzyme (an assumption)" } },
            result: `${fmt(res.mEnd, 1)} pores${res.tLysis !== null ? `: lysed at ${fmt(res.tLysis, 1)} min` : S.kind === "grampos" ? ": the thick wall protects it" : ""}`,
            quotes: [{ src: "openstax_microbiology.txt", text: "C5b also binds to the cell surface and then recruits C6 through C9; these molecules form a ring structure called the membrane attack complex (MAC), which punches through the cell membrane of the invading pathogen, causing it to swell and burst.", cite: OS }, { src: "openstax_microbiology.txt", text: "However, the MAC is only effective against gram-negative bacteria; it cannot penetrate the thick layer of peptidoglycan associated with cell walls of gram-positive bacteria.", cite: OS }] },
          { id: "infl", steps: [3], title: "Inflammation from the small fragments", lhs: "f", rhs: "every C3 or C5 split releases C3a or C5a", terms: { f: { sym: "C3a + C5a" } }, result: `${fmt(res.fragEnd, 0)} released (relative)`,
            quotes: [{ src: "openstax_microbiology.txt", text: "The complement fragments C3a and C5a are well-characterized anaphylatoxins with potent proinflammatory functions.", cite: OS }, { src: "openstax_microbiology.txt", text: "This process, called extravasation, or diapedesis, is initiated by complement factor C5a, as well as cytokines released into the immediate vicinity by resident macrophages and tissue cells responding to the presence of the infectious agent (Figure 17.19).", cite: "OpenStax Microbiology, 17.5" }] },
        ];
      }
      // ------------------------------------------------ page
      const SEL = {};
      const ctl = (label, opts, v, f, k) => { const e = sel(opts, v, x => { f(x); restart(); }); SEL[k] = e; return h("label", {}, label, e); };
      const playBtn = h("button", { class: "btn", onclick: () => { playing = !playing; playBtn.textContent = playing ? "❚❚ pause" : "▶ play"; if (playing && tNow >= S.T) tNow = 0; } }, "❚❚ pause");
      const PN = OL.formulas.panel;
      main.append(h("h1", {}, "I2 · Complement: three triggers, one amplifier"),
        h("p", {}, "Complement is a set of blood proteins that mark microbes, call phagocytes and punch holes; this module models one surface in blood for 30 minutes."),
        h("p", {}, "The rates are assumptions chosen to show the mechanism; the parts and what they do come from OpenStax Microbiology 17.2, and the depth from Janeway chapter 2, sections 2-5 to 2-14."),
        h("div", { class: "tblbar" }, g), stepBox,
        h("div", { class: "card" }, h("div", { class: "partsgrid" },
          ctl("surface", Object.entries(KIND), S.kind, v => { S.kind = v; }, "kind"),
          ctl("antibodies on it", [[0, "none"], [1, "yes, from the start (classical pathway)"]], S.ab, v => { S.ab = +v; S.abFrom = 0; }, "ab"),
          ctl("control proteins (own cell)", [[0, "on"], [1, "off"]], 0, v => { S.regOff = v === "1"; }, "reg")), h("div", { class: "controls" }, playBtn, h("button", { class: "btn", onclick: () => { tNow = 0; playing = true; playBtn.textContent = "❚❚ pause"; } }, "↺ start again"), h("button", { class: "btn expbtn", onclick: () => { S.ab = 1; S.abFrom = tNow; SEL.ab.value = "1"; compute(); update(); } }, "＋ add antibodies now (mid-run)"))),
        PN("1 · The surface and the pathways", "Left: what sits on the surface at this moment. Right: which pathways are running (dark) and the loop.", [h("div", { class: "row" }, surfCv, pathCv)], fb.el("loop")),
        PN("2 · Over 30 minutes", "C3b on the surface, MAC pores and the fragments released, on a log scale; the red line is now.", [plotCv], fb.el("out")),
        OL.caseBox("a meningitis vaccine and complement", "Gram-negative <i>Neisseria</i> bacteria are among the microbes the MAC can kill.", "Using the model, which of the three complement outcomes (opsonization, inflammation, lysis) would a person without C5-C9 lose, and against which kind of bacteria would that matter most?",
          "Lysis by the MAC: C5b recruits C6 to C9 to form it, so without these proteins only opsonization (C3b) and part of the inflammation (C3a) remain. It matters most against gram-negative bacteria, because the MAC cannot pass the thick peptidoglycan of gram-positive ones.", "Reasoned from OpenStax Microbiology 17.2 (the MAC quotes in the cards); check the clinical details in Janeway section 2-13."),
        OL.yourWords([["Why does a positive feedback loop need a brake on your own cells, and where in the formula does the brake act?", "C3b on a surface makes more C3b, so any C3b would grow without limit. Control proteins on your own cells remove C3b and break up its enzymes; in the model they add r·R to the losses, which makes g = a·c − d − r·R negative."], ["The classical pathway changes the start term s, not the slope g. What does that mean for how fast a microbe is coated?", "The curve starts higher, so it reaches the threshold sooner, but once the loop runs, C3b grows at the same rate; antibodies give a head start, the loop does the bulk of the work."]]));
      function restart() { compute(); tNow = 0; playing = true; playBtn.textContent = "❚❚ pause"; update(); }
      function update() { if (!res) compute(); if (steps[st.step].ok()) st.done[st.step] = true; K.stepCard(stepBox, steps, st, update); g.update(); fb.render(cards()); drawAll(); }
      const tick = () => { if (playing) { tNow = Math.min(S.T, tNow + 0.08); if (tNow >= S.T) { playing = false; playBtn.textContent = "▶ play"; } drawAll(); } anim = requestAnimationFrame(tick); };
      compute(); update(); anim = requestAnimationFrame(tick); OL.cleanup.push(() => cancelAnimationFrame(anim));
      OL.test = { S, st, steps, update, restart, get res() { return res; }, setT: v => { tNow = v; drawAll(); } };
    } });
})();
