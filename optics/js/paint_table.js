// Optics Lab: "On the table 6" - DNA-PAINT on the setup of Jungmann et al. (2014, 2016): Nikon Eclipse Ti with Perfect
// Focus and a TIRF illuminator, CFI Apo TIRF 100×/1.49, Coherent Sapphire 488/561 and MPB 647 lasers with Chroma clean-up
// filters, a multi-band beam splitter and emission filters, an optional 1.5× magnifier, an Andor iXon DU-897 EMCCD.
// Views: colours (lasers, filters, dye), precision against pixel size (Mortensen 2010), background against the angle,
// binding kinetics, and the super-resolved image of DNA origami with two lines 16 nm apart.
(() => {
  const h = OL.h, { sel, fmt } = OL.ui, K = OL.tablekit;
  const add = def => { const i = OL.pages.findIndex(p => p.id === "free"); OL.pages.splice(i < 0 ? OL.pages.length : i, 0, def); };
  const JU = "Jungmann et al. 2014, Methods", JU16 = "Jungmann et al. 2016";
  const LASERS = { 488: { name: "Coherent Sapphire 488", y: 400 }, 561: { name: "Coherent Sapphire 561", y: 350 }, 647: { name: "MPB Communications 647", y: 300 } };
  const CLEAN = { "ZT488/10": [483, 493], "ZET561/10": [556, 566], "ZET640/20": [630, 650] };
  const EMF = { "ET525/50m": [500, 550], "ET600/50m": [575, 625], "ET700/75m": [662.5, 737.5] };
  const DYES = { 488: { name: "Atto 488 (emits about 520 nm; an example)", em: 520 }, 561: { name: "Cy3B (emits about 570 nm), as in Jungmann et al. 2014", em: 572 }, 647: { name: "Atto 655 (emits about 680 nm; an example)", em: 680 } };
  const N1 = 1.518, NA = 1.49, CAMPIX = 16, KON = 1e6;
  const COL = { "488 nm": "#00a6d6", "561 nm": "#a5c400", "647 nm": "#e03131", "clean-up filters": "#7a9e1f", "TIRF illuminator": "#e07a12", "beam splitter": "#b64ad6", objective: "#2e9d5b", "emission filter": "#0f9d8a", "1.5× lens": "#9b6bdf", EMCCD: "#b38f00", sample: "#6f6fe0" };

  add({ id: "t6", title: "On the table 6: DNA-PAINT", sub: "Jungmann's setup: lasers, filters, TIRF, pixels, binding, 16 nm",
    blurb: "The DNA-PAINT microscope of Jungmann et al.: match filters to lasers, pick the magnification by its localization precision, use TIRF against the background of free imagers, set the imager concentration for one binding per spot, and resolve two lines 16 nm apart.",
    build: (main) => {
      const S = { clean: { 488: "ZET640/20", 561: "ZT488/10", 647: "ZET561/10" }, ch: 561, em: "ET525/50m", mag15: false, naInc: 1.25, c: 10, frames: 15000, exp: 0.2, tb: 1.0, rate: 5000 };
      const st = { step: 0, done: [false, false, false, false, false] };
      let selName = "TIRF illuminator", lit = new Set(), vz = new Set(), demoOn = false;
      const lamEm = () => DYES[S.ch].em;
      function physics() {
        const pix = CAMPIX / (100 * (S.mag15 ? 1.5 : 1)) * 1000, sig = 0.21 * lamEm() / NA;                // nm
        const n2 = 1.33, tir = S.naInc > n2, depth = tir ? S.ch / (4 * Math.PI * Math.sqrt(S.naInc ** 2 - n2 ** 2)) : (S.naInc >= 0.95 ? 1500 : 5000);   // inclined: 1-2 µm (Dempsey et al. 2011); straight up: the whole 5 µm sample
        const bg = 1.0 * S.c * depth / 100;                                         // photons/pixel/frame: 1 at 1 nM in 100 nm (an assumption)
        const BCAM = 2, bgAt = a => bg * (a / 160) ** 2 + BCAM;                       // photons from free imagers scale with the pixel area; the camera adds about 2 per pixel (an assumption)
        const bgPix = bgAt(pix);
        const N = S.rate * Math.min(S.exp, S.tb);                                    // photons per frame from one bound imager
        const prec = PH.locPrecision(N, sig, pix, bgPix, true), pIn = PH.locPrecision(N, sig, 1e6 * CAMPIX / 150 / 1000, bgAt(1e6 * CAMPIX / 150 / 1000), true), pOut = PH.locPrecision(N, sig, 160, bgAt(160), true);
        let best = 0, bestP = Infinity; for (let a = 30; a <= 300; a += 1) { const p = PH.locPrecision(N, sig, a, bgAt(a), true); if (p < bestP) { bestP = p; best = a; } }
        const td = 1 / (KON * S.c * 1e-9), pOn = S.tb / (S.tb + td), nSites = 80, lam = nSites * pOn, multi = lam > 0 ? (1 - Math.exp(-lam) - lam * Math.exp(-lam)) / (1 - Math.exp(-lam)) : 0;
        const T = S.frames * S.exp, events = T / (S.tb + td), locsPerSite = events * Math.max(1, S.tb / S.exp);
        const cleanOk = [488, 561, 647].every(l => { const b = CLEAN[S.clean[l]]; return l >= b[0] && l <= b[1]; });
        const eb = EMF[S.em], spec = l => Math.exp(-(((l - lamEm()) / 22) ** 2)); let inB = 0, all = 0; for (let l = 450; l <= 800; l += 1) { all += spec(l); if (l >= eb[0] && l <= eb[1]) inB += spec(l); }
        const passShare = inB / all, emOk = passShare >= 0.3 && !(S.ch >= eb[0] && S.ch <= eb[1]);
        return { pix, sig, tir, depth, bg: bgPix, bgAt, N, prec, pIn, pOut, best, bestP, td, pOn, lam, multi, T, events, locsPerSite, cleanOk, emOk, passShare };
      }
      // the sample: DNA origami with two lines 16 nm apart (docking sites every 5 nm along 200 nm); localizations over the run
      let recon = null;
      function reconstruct(o) {
        const r = PH.seeded(13), locs = [];
        if (!o.emOk || !o.cleanOk) { recon = { locs, resolved: false, dip: 0 }; return; }
        const nEv = (lamE) => PH.poisson(lamE, r);
        for (let line = 0; line < 2; line++) for (let k = 0; k < 40; k++) {
          const x0 = -100 + 5 * k + 2.5, y0 = line ? 8 : -8, ev = nEv(o.events);
          for (let e = 0; e < ev; e++) { const nl = Math.max(1, Math.round(PH.expo(S.tb / S.exp, r))); for (let f = 0; f < Math.min(nl, 40); f++) locs.push([x0 + o.prec * PH.gauss(r), y0 + o.prec * PH.gauss(r), o.multi > 0.1 && r() < o.multi ? 1 : 0]); }
        }
        // double binding in one spot gives a localization between the two (a wrong point)
        for (const L of locs) if (L[2]) L[1] *= 0.1;
        const hist = new Array(60).fill(0); for (const [x, y] of locs) if (Math.abs(x) < 100) { const b = Math.floor((y + 30) / 1); if (b >= 0 && b < 60) hist[b]++; }
        const sm = hist.map((v, i) => (hist[i - 1] || 0) * 0.25 + v * 0.5 + (hist[i + 1] || 0) * 0.25), peak = Math.max(sm[22], sm[38], ...sm.slice(18, 26), ...sm.slice(34, 42)), mid = Math.min(...sm.slice(28, 33));
        recon = { locs, hist: sm, resolved: peak > 0 && mid < 0.7 * peak, dip: peak > 0 ? 1 - mid / peak : 0 };
      }
      let cur = null;
      // ------------------------------------------------------------ the table
      const cv = h("canvas", { width: "1000", height: "500", class: "bench" }), knobs = h("div", { class: "posbox" }), stepBox = h("div", { class: "card-step" });
      const specCv = h("canvas", { width: "460", height: "200" }), precCv = h("canvas", { width: "420", height: "290" }), bgCv = h("canvas", { width: "420", height: "260" }), kinCv = h("canvas", { width: "460", height: "200" }), recCv = h("canvas", { width: "420", height: "160" }), wfCv = h("canvas", { width: "160", height: "160" }), xsCv = h("canvas", { width: "300", height: "210" });
      function drawTable() {
        const b = K.board(cv, 900, 450, COL, selName), o = cur; b.clear(300);
        b.body(470, 300, 860, 445, "Nikon Eclipse Ti with Perfect Focus (top view)");
        const cols = { 488: "#38bdf8", 561: "#a3e635", 647: "#f87171" };
        for (const l of [488, 561, 647]) { const y = LASERS[l].y; b.beam([[110, y], [230, y], [230, 300]], cols[l], l === S.ch ? 3 : 1.5); b.box(70, y, 80, 26, l + " nm", LASERS[l].name.split(" ").pop() + " nm"); b.label(l + " nm", 70, y + 20, -4); b.plate(160, y, "#84cc16", "clean-up filters"); b.mirror(230, y, 45, ""); }
        b.label("clean-up filters", 160, 270, 0); b.label("(combiners)", 270, 410, 0, 11);
        b.beam([[230, 300], [420, 300], [560, 300], [560, 380]], cols[S.ch], 3);
        b.box(320, 300, 50, 24, "", "shutter"); b.box(420, 300, 60, 30, "TIRF illuminator", "TIRF"); b.label("TIRF illuminator", 420, 330, -4);
        b.ctx.strokeStyle = "#e9d5ff"; b.ctx.lineWidth = 3; b.ctx.beginPath(); b.ctx.moveTo(b.X(548), b.Y(368)); b.ctx.lineTo(b.X(572), b.Y(392)); b.ctx.stroke(); b.label("beam splitter", 560, 352, 0, 12);
        b.ctx.strokeStyle = "#86efac"; b.ctx.lineWidth = 1.5; b.ctx.beginPath(); b.ctx.arc(b.X(560), b.Y(380), 13 * b.sx, 0, 2 * Math.PI); b.ctx.stroke(); b.label("objective", 560, 412, 0); b.label("sample", 560, 432, 0, 11);
        if (o.emOk) b.beam([[575, 380], [820, 380]], "#4ade80", 2, [6, 4]);
        b.plate(650, 380, "#2dd4bf", "emission filter"); b.label("emission filter", 650, 352, 0, 12);
        if (S.mag15) b.lens(720, 380, "1.5× lens"); else { b.ctx.strokeStyle = "rgba(203,213,225,0.4)"; b.ctx.setLineDash([3, 3]); b.ctx.strokeRect(b.X(712), b.Y(392), 16 * b.sx, 24 * b.sx); b.ctx.setLineDash([]); } b.label("1.5× lens", 720, 412, 0, 12);
        b.box(830, 380, 40, 40, "EMCCD", "EMCCD"); b.label("EMCCD", 830, 412, 0, 12);
        b.rings(lit, { "488 nm": [70, 400, 40], "561 nm": [70, 350, 40], "647 nm": [70, 300, 40], "clean-up filters": [160, 350, 60], "TIRF illuminator": [420, 300, 36], "beam splitter": [560, 380, 30], objective: [560, 380, 22], sample: [560, 425, 22], "emission filter": [650, 380, 22], "1.5× lens": [720, 380, 22], EMCCD: [830, 380, 30] });
        if (!o.cleanOk) b.warn("a laser goes through the wrong clean-up filter: it is blocked", 14, b.Y(252)); else if (!o.emOk) b.warn("the emission filter does not pass this dye's light (or passes the laser)", 14, b.Y(252));
        b.foot("top view, schematic; parts from Jungmann et al. 2014 (combining dichroics and shutter not named there)");
        { const Q = (x, y) => [b.X(x), b.Y(y)], at = { las: Q(70, LASERS[S.ch].y), cl: Q(160, LASERS[S.ch].y), tirf: Q(420, 300), bs: Q(560, 368), obj: Q(560, 392), em: Q(650, 380), mag: Q(720, 380), cam: Q(830, 380), sample: Q(560, 425) };
          const FORM = [
            { title: "STEP 1 · each laser through its own clean-up filter", lines: [{ tpl: "{l} inside the band of {f}", syms: { l: { t: S.ch + " nm", c: COL[S.ch + " nm"], to: at.las }, f: { t: S.clean[S.ch], c: COL["clean-up filters"], to: at.cl } } }], point: [160, 350, "clean-up filters: Parts menu"] },
            { title: "STEP 2 · the emission filter for the dye", lines: [{ tpl: "{le} passes {ef}, {l} is blocked", syms: { le: { t: "λ", sub: "em", c: COL["emission filter"] }, ef: { t: S.em, c: COL["emission filter"], to: at.em }, l: { t: S.ch + " nm", c: COL[S.ch + " nm"] } } }], point: [650, 380, "emission filter: Parts menu"] },
            { title: "STEP 3 · the pixel size", lines: [{ tpl: "{p} = {pc} / (100 · {m}) = " + fmt(o.pix, 0) + " nm", syms: { p: { t: "p" }, pc: { t: "16 µm", c: COL.EMCCD, to: at.cam }, m: { t: "m", c: COL["1.5× lens"], to: at.mag } } }, { tpl: "precision " + fmt(o.prec, 2) + " nm (picture 2)", syms: {} }], point: [720, 380, "1.5× lens: Parts menu"] },
            { title: "STEP 4 · TIRF against the free imagers", lines: [(o.tir ? { tpl: "{d} = {lam} / (4π √({na}² − 1.33²)) = " + fmt(o.depth, 0) + " nm", syms: { d: { t: "d", c: COL.sample, to: at.sample }, lam: { t: S.ch + " nm", c: COL[S.ch + " nm"], to: at.las }, na: { t: fmt(S.naInc, 2), c: COL["TIRF illuminator"], to: at.tirf } } }
                    : { tpl: "{na} < {n2}: no total reflection, about " + fmt(o.depth / 1000, 1) + " µm of buffer is lit", syms: { na: { t: "n₁ sin θ = " + fmt(S.naInc, 2), c: COL["TIRF illuminator"], to: at.tirf }, n2: { t: "n₂ = 1.33", c: COL.sample, to: at.sample } } }), { tpl: "background " + fmt(o.bg, 1) + " photons/pixel, precision " + fmt(o.prec, 2) + " nm", syms: {} }], point: [420, 300, "tilt the beam"] },
            { title: "STEP 5 · one binding at a time", lines: [{ tpl: "{td} = 1 / (k_on · {c}) = " + fmt(o.td, 0) + " s", syms: { td: { t: "τ", sub: "d" }, c: { t: "c", c: COL.sample, to: at.sample } } }, { tpl: "P(2 bound) = " + fmt(100 * o.multi, 1) + " %  (needs < 10 %)", syms: {} }], point: [560, 425, "concentration: Parts menu"] }];
          const Fm = FORM[st.step]; OL.ov.draw(b.ctx, 14, b.Y(238), Fm.lines, { title: Fm.title, size: 15 }); if (!demoOn) OL.ov.pointer(b.ctx, b.X(Fm.point[0]) - 6, b.Y(Fm.point[1]) - 6, Fm.point[2]);
          const role = (t, x, y) => { b.ctx.fillStyle = "#94a3b8"; b.ctx.font = "11px -apple-system, sans-serif"; b.ctx.textAlign = "center"; b.ctx.fillText(t, b.X(x), b.Y(y)); };
          role("three laser lines", 70, 272); role("tilts the beam (TIRF angle)", 420, 270); role("keeps only the dye's light", 640, 332); role("1.5× more magnification", 780, 318); role("counts photons per pixel", 830, 348); }
      }
      const HOT = "#fb923c";
      function drawViews() {
        const o = cur;
        // colours
        { const c = specCv.getContext("2d"), W = 460, H = 200, l = 20, r = W - 10, t = 16, bb = H - 30, X = lam => l + (r - l) * (lam - 450) / 300; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
          for (let lam = 450; lam <= 750; lam += 2) { c.fillStyle = `hsl(${Math.max(0, 270 - (lam - 400) * 0.77)},80%,55%)`; c.fillRect(X(lam), bb + 4, X(lam + 2) - X(lam) + 0.5, 6); }
          c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (let lam = 450; lam <= 750; lam += 50) c.fillText(String(lam), X(lam), H - 6);
          const cb = CLEAN[S.clean[S.ch]], eb = EMF[S.em];
          c.fillStyle = "rgba(132,204,22,0.35)"; c.fillRect(X(cb[0]), t + 4, X(cb[1]) - X(cb[0]), 18); c.fillStyle = "rgba(45,212,191,0.35)"; c.fillRect(X(eb[0]), t + 28, X(eb[1]) - X(eb[0]), 18);
          c.fillStyle = "#1d2430"; c.textAlign = "left"; c.fillText(`clean-up ${S.clean[S.ch]} (for the ${S.ch} nm laser)`, l + 2, t + 16); c.fillText(`emission ${S.em}`, l + 2, t + 40);
          c.fillStyle = vz.has("em") ? "rgba(234,88,12,0.35)" : "rgba(37,99,235,0.22)"; c.beginPath(); c.moveTo(X(450), bb); for (let lam = 450; lam <= 750; lam += 2) c.lineTo(X(lam), bb - Math.exp(-(((lam - lamEm()) / 22) ** 2)) * (bb - t - 50)); c.lineTo(X(750), bb); c.closePath(); c.fill();
          c.strokeStyle = "#e11d48"; c.lineWidth = 3; c.beginPath(); c.moveTo(X(S.ch), t); c.lineTo(X(S.ch), bb); c.stroke(); c.fillStyle = "#e11d48"; c.textAlign = "center"; c.fillText(`laser ${S.ch} nm`, X(S.ch), t - 3); c.fillStyle = "#1d4ed8"; c.fillText(`dye about ${lamEm()} nm (a sketch)`, X(lamEm()), bb - (bb - t - 50) - 4); }
        // precision against pixel size
        { const c = precCv.getContext("2d"), W = 420, H = 290, l = 40, bb = H - 28, t = 14, r = W - 10; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); K.axes(c, W, H, l, bb, t, r, "pixel size in the sample (nm)", "precision (nm)");
          const X = a => l + (r - l) * (a - 30) / 270, ymax = Math.max(14, o.bestP * 3.4), Y = p => bb - (bb - t) * Math.min(1, p / ymax);
          c.strokeStyle = vz.has("prec") ? HOT : "#1d4ed8"; c.lineWidth = vz.has("prec") ? 3.5 : 2; c.beginPath(); for (let a = 30; a <= 300; a += 2) { const p = PH.locPrecision(o.N, o.sig, a, o.bgAt(a), true); a === 30 ? c.moveTo(X(a), Y(p)) : c.lineTo(X(a), Y(p)); } c.stroke();
          c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (const a of [50, 100, 150, 200, 250, 300]) c.fillText(String(a), X(a), bb + 12); c.textAlign = "right"; for (const p of [0, ymax / 2, ymax]) c.fillText(fmt(p, 1), l - 4, Y(p) + 4);
          for (const [a, lab] of [[107, "107 nm (with 1.5×)"], [160, "160 nm"]]) { c.strokeStyle = "#94a3b8"; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(X(a), t); c.lineTo(X(a), bb); c.stroke(); c.setLineDash([]); c.fillStyle = "#64748b"; c.textAlign = "center"; c.fillText(lab, X(a), t + 10 + (a === 160 ? 12 : 0)); }
          c.fillStyle = "#e0457b"; c.beginPath(); c.arc(X(o.pix), Y(o.prec), 6, 0, 2 * Math.PI); c.fill(); c.fillStyle = "#16a34a"; c.beginPath(); c.arc(X(o.best), Y(o.bestP), 4, 0, 2 * Math.PI); c.fill();
          c.textAlign = "left"; c.fillStyle = "#1d2430"; c.fillText(`yours: ${fmt(o.prec, 2)} nm at ${fmt(o.pix, 0)} nm; best: ${fmt(o.bestP, 2)} nm at ${o.best} nm (green)`, l + 6, bb - 8);
          OL.ov.draw(c, r - 2, t + 34, [
            { tpl: "{s} = √( 2 · σₐ²/N · (16/9 + 8π σₐ² b² / (N a²)) ) = " + fmt(o.prec, 2) + " nm", syms: { s: { t: "σ", c: "#e0457b", to: [X(o.pix), Y(o.prec)] } } },
            { tpl: "σₐ² = s² + {a}²/12,   a = " + fmt(o.pix, 0) + " nm pixel", syms: { a: { t: "a", c: "#9b6bdf", to: [X(o.pix), bb] } } },
            { tpl: "N = " + fmt(o.N, 0) + " photons,  b² = " + fmt(o.bg, 1) + " per pixel,  s = " + fmt(o.sig, 0) + " nm", syms: {} }],
            { anchor: "tr", size: 12, dark: false, title: "Mortensen et al. 2010, Eq. 6 (EMCCD: × 2)" }); }
        // background against the angle
        { const c = bgCv.getContext("2d"), W = 420, H = 260, l = 40, bb = H - 28, t = 14, r = W - 10; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); K.axes(c, W, H, l, bb, t, r, "incident NA = n₁ sin θ", "background (photons/pixel/frame)");
          const X = na => l + (r - l) * (na - 1.0) / 0.49, depthAt = na => na > 1.33 ? S.ch / (4 * Math.PI * Math.sqrt(na * na - 1.33 * 1.33)) : (na >= 0.95 ? 1500 : 5000), bgAt = na => S.c * depthAt(na) / 100 * (o.pix / 160) ** 2 + 2;
          const ymax = Math.max(...Array.from({ length: 50 }, (_, i) => bgAt(1.0 + 0.0098 * i))) * 1.9, Y = v => bb - (bb - t) * v / ymax;
          c.fillStyle = "rgba(47,127,193,0.10)"; c.fillRect(X(1.33), t, X(1.49) - X(1.33), bb - t); c.fillStyle = "#2b4a6f"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("TIRF", (X(1.33) + X(1.49)) / 2, t + 12); c.fillText("HILO (inclined)", (X(1.0) + X(1.33)) / 2, t + 12);
          c.strokeStyle = "#e07a12"; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 98; i++) { const na = 1.0 + 0.49 * i / 98; i ? c.lineTo(X(na), Y(bgAt(na))) : c.moveTo(X(na), Y(bgAt(na))); } c.stroke();
          c.fillStyle = "#e0457b"; c.beginPath(); c.arc(X(S.naInc), Y(o.bg), 6, 0, 2 * Math.PI); c.fill();
          c.fillStyle = "#5d6675"; for (const na of [1.0, 1.1, 1.2, 1.3, 1.4, 1.49]) c.fillText(String(na), X(na), bb + 12); c.textAlign = "left"; c.fillText(`lit depth ${fmt(o.depth, 0)} nm → background ${fmt(o.bg, 1)}`, l + 6, bb - 8);
          OL.ov.draw(c, r - 2, t + 18, [
            { tpl: "{bg} = c · d / 100 nm · (a / 160 nm)² + 2 = " + fmt(o.bg, 1), syms: { bg: { t: "b²", c: "#e0457b", to: [X(S.naInc), Y(o.bg)] } } },
            o.tir ? { tpl: "d = λ / (4π √({na}² − 1.33²)) = " + fmt(o.depth, 0) + " nm", syms: { na: { t: fmt(S.naInc, 2), c: "#e07a12", to: [X(S.naInc), bb] } } }
                  : { tpl: "{na} < 1.33: no TIR, d ≈ " + fmt(o.depth / 1000, 1) + " µm (HILO)", syms: { na: { t: "n₁ sin θ = " + fmt(S.naInc, 2), c: "#e07a12", to: [X(S.naInc), bb] } } },
            { tpl: "c = " + S.c + " nM imager,  a = " + fmt(o.pix, 0) + " nm pixel", syms: {} }],
            { anchor: "tr", size: 12, dark: false }); }
        // kinetics: one docking site
        { const c = kinCv.getContext("2d"), W = 460, H = 200; c.clearRect(0, 0, W, H); c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H); const r = PH.seeded(21), Tshow = Math.min(o.T, 3000); let t = 0, on = false, darkAt = null, brightAt = null; c.strokeStyle = "#5eead4"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(10, 120);
          while (t < Tshow) { const dt = PH.expo(on ? S.tb : o.td, r); const x0 = 10 + (W - 20) * t / Tshow, x1 = 10 + (W - 20) * Math.min(Tshow, t + dt) / Tshow; c.lineTo(x0, on ? 40 : 120); c.lineTo(x1, on ? 40 : 120); if (!on && x1 - x0 > (darkAt ? darkAt[2] : 12)) darkAt = [(x0 + x1) / 2, 120, x1 - x0]; if (on && !brightAt) brightAt = [(x0 + x1) / 2, 40]; t += dt; on = !on; } c.stroke();
          c.fillStyle = "#e2e8f0"; c.font = "11px -apple-system, sans-serif"; c.fillText(`one docking site over ${fmt(Tshow, 0)} s: bright ${S.tb} s per binding, dark ${fmt(o.td, 0)} s on average (${S.c} nM imager)`, 10, 16);
          OL.ov.draw(c, 10, H - 6, [
            { tpl: "{td} = 1 / ({kon} · {c}) = 1 / (10⁶ M⁻¹s⁻¹ · " + S.c + " nM) = " + fmt(o.td, 0) + " s", syms: { td: { t: "τ", sub: "d", c: "#93c5fd", hot: vz.has("td"), to: darkAt ? [darkAt[0], darkAt[1]] : undefined, label: darkAt ? "dark: waiting for an imager" : undefined }, kon: { t: "k", sub: "on" }, c: { t: "c", c: "#a5b4fc" } } },
            { tpl: "{tb} = " + S.tb + " s: one imager bound, the site shines", syms: { tb: { t: "τ", sub: "b", c: "#5eead4", to: brightAt || undefined } } }],
            { anchor: "bl", size: 12 }); }
        // the reconstruction
        { const c = recCv.getContext("2d"), W = 420, H = 160, sc = W / 220; c.clearRect(0, 0, W, H); c.fillStyle = "#000"; c.fillRect(0, 0, W, H);
          const img = new Float64Array(W * H); for (const [x, y] of recon.locs) { const px = Math.round(W / 2 + x * sc), py = Math.round(H / 2 + y * sc); if (px >= 0 && px < W && py >= 0 && py < H) img[py * W + px] += 1; }
          const m = Math.max(1, ...img); const im = c.createImageData(W, H); for (let p = 0; p < W * H; p++) { const v = Math.min(1, Math.sqrt(img[p] / m) * 1.6), col = PH.magma(v); im.data[4 * p] = col[0]; im.data[4 * p + 1] = col[1]; im.data[4 * p + 2] = col[2]; im.data[4 * p + 3] = 255; } c.putImageData(im, 0, 0);
          c.fillStyle = "#fff"; c.font = "11px -apple-system, sans-serif"; c.fillText(`${recon.locs.length} localizations; 20 nm bar:`, 6, 14); c.fillRect(170, 9, 20 * sc, 3); }
        { const c = wfCv.getContext("2d"), n = 160, im = c.createImageData(n, n), s = o.sig / 1.6; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = (j - n / 2) * 1.6, y = (i - n / 2) * 1.6; let v = 0; for (let k = -100; k <= 100; k += 10) for (const y0 of [-8, 8]) v += Math.exp(-((x - k) ** 2 + (y - y0) ** 2) / (2 * o.sig * o.sig)); const col = PH.magma(Math.min(1, v / 14)); const p = 4 * (i * n + j); im.data[p] = col[0]; im.data[p + 1] = col[1]; im.data[p + 2] = col[2]; im.data[p + 3] = 255; } c.putImageData(im, 0, 0); c.fillStyle = "#fff"; c.font = "11px -apple-system, sans-serif"; c.fillText("the same, wide-field", 6, 14); }
        { const c = xsCv.getContext("2d"), W = 300, H = 210, l = 30, bb = H - 24, t = 16, r = W - 10; c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); K.axes(c, W, H, l, bb, t, r, "across the two lines (nm)", "localizations");
          const hs = recon.hist || [], m = Math.max(1, ...hs) * 1.5, X = i => l + (r - l) * i / 59; c.fillStyle = "#1d4ed8"; hs.forEach((v, i) => c.fillRect(X(i), bb - (bb - t) * v / m, (r - l) / 60 - 0.5, (bb - t) * v / m));
          c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; for (const y of [-30, -15, 0, 15, 30]) c.fillText(String(y), X(y + 30), bb + 12);
          if (hs.length) { let ip = 18, im = 28; for (const i of [...Array(8).keys()].flatMap(k => [18 + k, 34 + k])) if (hs[i] > hs[ip]) ip = i; for (let i = 28; i <= 32; i++) if (hs[i] < hs[im]) im = i;
            const pt = i => [X(i) + (r - l) / 120, bb - (bb - t) * hs[i] / m];
            OL.ov.draw(c, r - 2, t + 2, [{ tpl: "dip = 1 − {mid} / {pk} = " + fmt(100 * recon.dip, 0) + " %" + (recon.resolved ? " > 30 %: resolved" : ": not resolved yet"), syms: { mid: { t: "I", sub: "middle", c: "#c2410c", to: pt(im) }, pk: { t: "I", sub: "peak", c: "#1d4ed8", to: pt(ip) } } }], { anchor: "tr", size: 11, dark: false }); }
          else { c.textAlign = "left"; c.fillStyle = "#c8413b"; c.fillText("no localizations: check the filters", l + 4, t + 2); } }
      }
      // ------------------------------------------------------------ steps and cards
      const steps = [
        { title: "Step 1: one clean-up filter per laser", guide: { what: "Three lasers (488, 561, 647 nm) are combined into one beam; each first passes its own clean-up filter.", why: "A laser also emits weak light at other colours that would leak through the emission filter; the clean-up filter keeps only its own line. The part name tells the band: ZT488/10 = 488 nm ± 5 nm.", doit: "In the parts menu give each laser its filter: 488 → ZT488/10, 561 → ZET561/10, 647 → ZET640/20.", see: "The red warning on the table disappears; picture 1 shows the laser line inside its green band." }, text: ["Each laser line carries weak light at other colours; a clean-up filter in front of each laser keeps only its own line.", "Read the part names: ZT488/10 passes 488 nm ± 5 nm. Give every laser its filter in the parts menu."], ok: o => o.cleanOk },
        { title: "Step 2: the emission filter for the channel", guide: { what: "The multi-band beam splitter reflects the laser lines into the objective and passes the fluorescence; the emission filter keeps only the dye's colour.", why: "For Cy3B with the 561 nm laser (Jungmann et al.), the filter must pass Cy3B's light and block 561 nm.", doit: "Choose the 561 nm channel and the emission filter ET600/50m.", see: "Picture 1: the dye's light overlaps the teal band and the laser line lies outside it." }, text: ["Jungmann et al. imaged Cy3B with the 561 nm laser; the multi-band beam splitter reflects all three laser lines into the objective and passes the fluorescence.", "Choose the 561 nm channel and the emission filter that passes Cy3B's light and blocks the laser."], ok: o => S.ch === 561 && o.emOk },
        { title: "Step 3: the magnification for the best precision", guide: { what: "A single molecule's spot (σ ≈ 80 nm) is spread over a few pixels; its centre is found to a few nanometres.", why: "Big pixels blur the position (the a²/12 term); small pixels spread the photons over more pixels, each with its own camera noise (Mortensen et al. 2010).", doit: "Switch the 1.5× lens in and out in the parts menu and keep the setting with the better precision.", see: "Picture 2: the pink dot (yours) lies lower with 107 nm pixels; the step ticks." }, text: ["Large pixels blur the spot's position (the pixel term a²/12); small pixels share the photons among many pixels, each with its own background.", "Compare the precision with and without the 1.5× lens and choose the better one: Jungmann et al. used 1.5× for 2D, giving 107 nm pixels."], ok: o => o.prec <= Math.min(o.pIn, o.pOut) + 1e-9 },
        { title: "Step 4: TIRF against the background of free imagers", guide: { what: "The imager strands swim freely in the buffer; every lit one adds background light.", why: "TIRF lights only about 100 nm of buffer instead of 1-2 µm (HILO, Dempsey et al. 2011), so the background drops and the precision improves.", doit: "Click the <b>TIRF illuminator</b> and tilt the beam until n₁ sin θ is above 1.33 (try 1.45).", see: "Picture 3: the pink dot drops onto the low TIRF part of the curve; the precision reaches 6 nm or better." }, text: ["In DNA-PAINT the imagers swim freely in the buffer and every lit one adds background.", "Tilt the beam into TIRF with the TIRF illuminator: only about 100 nm of buffer is lit instead of micrometres, and the precision improves. Aim for a precision of 6 nm or better."], ok: o => o.tir && o.prec <= 6 },
        { title: "Step 5: one binding per spot, enough bindings per site", guide: { what: "Each docking site binds an imager for about 1 s, then waits τ<sub>d</sub> = 1/(k<sub>on</sub>c) for the next.", why: "All 80 sites of the origami lie in one spot, so only one may be bound at a time (P(≥2) < 10%), yet each must bind several times during the 15,000 frames.", doit: "Lower the imager concentration in the parts menu (try 2 nM).", see: "Picture 5: the two lines 16 nm apart appear as two peaks." }, text: ["The whole origami lies inside one diffraction-limited spot, so only one imager may be bound at a time; but each site must bind often enough during the run.", "Set the imager concentration and the number of frames until the two lines 16 nm apart appear as two peaks."], ok: o => o.multi < 0.1 && recon && recon.resolved },
      ];
      const g = OL.formulas.chips(steps, st, k => { st.step = k; update(); });
      const GROUPS = { col: ["clean", "emf"], prec: ["pix", "psf", "photons", "mort"], bg: ["depth", "bgc"], kin: ["td", "sparse"], rec: ["events", "res"] };
      const fb = OL.formulas.boards({ colors: COL, onLight: s => { lit = s; drawTable(); }, onPick: n => { if (n === "TIRF illuminator") { selName = n; update(); } }, onChange: () => update() }, GROUPS);
      OL.vizHover = s => { vz = s; if (cur) drawViews(); };
      OL.cleanup.push(() => { OL.vizHover = null; });
      function cards(o) {
        const lamT = { sym: "λ<sub>em</sub>", val: `${lamEm()} nm`, part: "emission filter", how: DYES[S.ch].name };
        return [
          { id: "clean", steps: [0], title: "Clean-up filters, read from their names", lhs: "ok", rhs: "{l} inside the band of {f}", terms: { ok: { sym: "check" }, l: { sym: "λ<sub>laser</sub>", val: `${S.ch} nm`, part: `${S.ch} nm`, how: LASERS[S.ch].name }, f: { sym: "filter", val: S.clean[S.ch], part: "clean-up filters", how: "ZT488/10 = centre 488 nm, width 10 nm (read from the name; check the data sheet)" } },
            result: o.cleanOk ? "<span class='okc'>✓ every laser has its own filter</span>" : "<span class='noc'>a laser sits outside its filter's band and is blocked</span>",
            quotes: [{ src: "jungmann2014.txt", text: "The laser beam was passed through cleanup filters (ZT488/10, ZET561/10, and ZET640/20, Chroma Technology) and coupled into the microscope objective using a multi-band beam splitter (ZT488rdc/ZT561rdc/ZT640rdc, Chroma Technology).", cite: JU }] },
          { id: "emf", viz: "em", steps: [1], title: "The emission filter for the dye", lhs: "ok", rhs: "{le} passes, {l} blocked", terms: { ok: { sym: "check" }, le: lamT, l: { sym: "λ<sub>laser</sub>", val: `${S.ch} nm`, part: `${S.ch} nm`, how: "the active laser" } },
            result: o.emOk ? `<span class='okc'>✓ ${fmt(100 * o.passShare, 0)}% of the dye's light passes, the laser is blocked</span>` : `<span class='noc'>✗ only ${fmt(100 * o.passShare, 0)}% of the dye's light passes, or the laser gets through</span>`,
            quotes: [{ src: "jungmann2014.txt", text: "Fluorescence light was spectrally filtered with emission filters (ET525/50m, ET600/50m, and ET700/75m, Chroma Technology) and imaged on an EMCCD camera (iXon X3 DU-897, Andor Technologies).", cite: JU }] },
          { id: "pix", viz: "prec", steps: [2], title: "The pixel size in the sample", lhs: "p", rhs: "{pc} / ({M} · {m})", terms: { p: { sym: "p" }, pc: { sym: "p<sub>cam</sub>", val: "16 µm", part: "EMCCD", how: "iXon DU-897: 107 nm × 150 = 160 nm × 100 = 16 µm, from the papers' own numbers" }, M: { sym: "M", val: "100", part: "objective", how: "CFI Apo TIRF 100×, NA 1.49" }, m: { sym: "m", val: S.mag15 ? "1.5" : "1", part: "1.5× lens", how: "the optional 1.5× magnifier" } },
            result: `${fmt(o.pix, 1)} nm`, quotes: [{ src: "jungmann2014.txt", text: "For 2D imaging an additional 1.5 magnification was used to obtain a final magnification of ≈150-fold, corresponding to a pixel size of 107 nm.", cite: JU }] },
          { id: "psf", steps: [2], title: "The width of a single molecule's spot", lhs: "s", rhs: "0.21 · {le} / {NA}", terms: { s: { sym: "σ<sub>PSF</sub>" }, le: lamT, NA: { sym: "NA", val: "1.49", part: "objective", how: "CFI Apo TIRF 100×" } }, result: `${fmt(o.sig, 0)} nm` },
          { id: "photons", steps: [2, 3], title: "Photons per frame from one bound imager", lhs: "N", rhs: "{R} · min({te}, {tb})", terms: { N: { sym: "N" }, R: { sym: "R", val: `${S.rate}/s`, part: `${S.ch} nm`, how: "photons per second detected from one bound imager (set by the laser power; an example value)" }, te: { sym: "t<sub>exp</sub>", val: `${S.exp} s`, part: "EMCCD", how: "exposure per frame (Jungmann: 5 Hz)" }, tb: { sym: "τ<sub>b</sub>", val: `${S.tb} s`, part: "sample", how: "the bright time of one binding (set by the strand length)" } }, result: `${fmt(o.N, 0)} photons` },
          { id: "mort", viz: "prec", steps: [2, 3], title: "Localization precision (Mortensen et al. 2010, Eq. 6)", lead: "σ<sub>a</sub>² = σ² + a²/12 adds the pixel; b is the background per pixel; the factor 2 is the EMCCD's excess noise.",
            lhs: "sx", rhs: "√(2 · {sa}² / {N} · (16/9 + 8π{sa}²{b} / ({N}{a}²)))", terms: { sx: { sym: "σ<sub>x</sub>" }, sa: { sym: "σ<sub>a</sub>", val: `${fmt(Math.sqrt(o.sig ** 2 + o.pix ** 2 / 12), 1)} nm`, card: "psf", how: "spot width with the pixel term" }, N: { sym: "N", val: fmt(o.N, 0), card: "photons", how: "photons per frame" }, b: { sym: "b", val: fmt(o.bg, 2), card: "bgc", how: "background photons per pixel per frame" }, a: { sym: "a", val: `${fmt(o.pix, 0)} nm`, card: "pix", how: "pixel size" } },
            result: `${fmt(o.prec, 2)} nm`,
            sim: { what: "scanning the pixel size from 30 to 300 nm, the formula is smallest at", val: `${o.best} nm (${fmt(o.bestP, 2)} nm)`, agree: null, why: `The curve is flat near its minimum: your ${fmt(o.pix, 0)} nm pixels give ${fmt(100 * (o.prec / o.bestP - 1), 0)}% worse precision than the best. Of the two real options, 107 nm gives ${fmt(o.pIn, 2)} nm and 160 nm ${fmt(o.pOut, 2)} nm.` },
            quotes: [{ src: "mortensen2010.txt", text: "which is an excellent approximation for a ≤ σ", cite: "Mortensen et al. 2010, about the pixel term σa² = σ² + a²/12" }] },
          { id: "depth", steps: [3], title: "How deep the light reaches", lhs: "d", rhs: o.tir ? "{lam} / (4π√({na}² − {n2}²))" : "inclined (HILO): about 1.5 µm", terms: { d: { sym: "d" }, lam: { sym: "λ", val: `${S.ch} nm`, part: `${S.ch} nm`, how: "the laser" }, na: { sym: "n₁ sin θ", val: fmt(S.naInc, 2), part: "TIRF illuminator", how: "the beam's angle, set with the TIRF illuminator" }, n2: { sym: "n₂", val: "1.33", part: "sample", how: "buffer" } },
            result: `${fmt(o.depth, 0)} nm${o.tir ? " (TIRF)" : " (the middle of the 1-2 µm that Dempsey et al. report)"}`,
            quotes: [{ src: "dempsey2011.txt", text: "In the oblique incidence geometry, the incidence angle was slightly below the critical angle such that the excitation light illuminated 1–2 µm deep into the sample in the field of view.", cite: "Dempsey et al. 2011, Methods (STORM)" }] },
          { id: "bgc", steps: [3], title: "Background from free imagers", lead: "Model: free imagers give 1 photon per 160 nm pixel per frame at 1 nM in 100 nm, growing with concentration, lit depth and pixel area; the camera adds about 2 per pixel (both assumptions).", lhs: "b", rhs: "{c} · {d} / 100 nm · ({a}/160 nm)² + 2", terms: { b: { sym: "b" }, c: { sym: "c", val: `${S.c} nM`, part: "sample", how: "imager concentration" }, d: { sym: "d", val: `${fmt(o.depth, 0)} nm`, card: "depth", how: "lit depth" }, a: { sym: "a", val: `${fmt(o.pix, 0)} nm`, card: "pix", how: "pixel size" } }, result: `${fmt(o.bg, 2)} photons per pixel per frame` },
          { id: "td", viz: "td", steps: [4], title: "The dark time between bindings", lhs: "td", rhs: "1 / ({kon} · {c})", terms: { td: { sym: "τ<sub>d</sub>" }, kon: { sym: "k<sub>on</sub>", val: "10⁶ /(M·s)", how: "the association rate used by Jungmann et al. 2016" }, c: { sym: "c", val: `${S.c} nM`, part: "sample", how: "imager concentration" } },
            result: `${fmt(o.td, 0)} s`, quotes: [{ src: "jungmann2016.txt", text: "corresponding to 5 nM and 10 nM imager strand concentration at a constant association rate k on of 10 6 (Ms) −1", cite: JU16 }] },
          { id: "sparse", steps: [4], title: "Only one imager bound at a time", lead: "The origami has 80 docking sites inside one spot; each is bound a fraction p = τ<sub>b</sub>/(τ<sub>b</sub> + τ<sub>d</sub>) of the time.",
            lhs: "P2", rhs: "share of frames with 2 or more bound, mean {lam}", terms: { P2: { sym: "P(≥2 | ≥1)" }, lam: { sym: "80·p", val: fmt(o.lam, 3), card: "td", how: "expected number bound at once" } },
            result: `${fmt(100 * o.multi, 1)}% ${o.multi < 0.1 ? "<span class='okc'>✓ below 10%</span>" : "<span class='noc'>too many double bindings: lower the concentration</span>"}`,
            quotes: [{ src: "jungmann2014.txt", text: "Generally, a high enough fluorescence OFF/ON-ratio has to be ensured in order to guarantee binding of only a single imager strand per diffraction-limited area.", cite: JU }] },
          { id: "events", steps: [4], title: "Bindings per site during the run", lhs: "n", rhs: "{fr} · {te} / ({tb} + {td})", terms: { n: { sym: "n" }, fr: { sym: "frames", val: `${S.frames}`, part: "EMCCD", how: "number of frames (Jungmann: 15,000)" }, te: { sym: "t<sub>exp</sub>", val: `${S.exp} s`, part: "EMCCD", how: "exposure" }, tb: { sym: "τ<sub>b</sub>", val: `${S.tb} s`, part: "sample", how: "bright time" }, td: { sym: "τ<sub>d</sub>", val: `${fmt(o.td, 0)} s`, card: "td", how: "dark time" } },
            result: `${fmt(o.events, 1)} bindings per site in ${fmt(o.T / 60, 0)} min`, quotes: [{ src: "jungmann2014.txt", text: "DNA-PAINT super-resolution images obtained using Cy3b-labeled imager strands (15,000 frames, 5 Hz frame rate).", cite: "Jungmann et al. 2014, figure legend" }] },
          { id: "res", steps: [4], title: "Can two lines 16 nm apart be told apart?", lhs: "F", rhs: "2.35 · {sx}", terms: { F: { sym: "FWHM" }, sx: { sym: "σ<sub>x</sub>", val: `${fmt(o.prec, 2)} nm`, card: "mort", how: "localization precision" } },
            result: `${fmt(2.35 * o.prec, 1)} nm ${2.35 * o.prec < 16 ? "< 16 nm" : "≥ 16 nm: too wide"}`,
            sim: recon ? { what: "the simulated localizations across the lines", val: recon.resolved ? `two peaks (dip ${fmt(100 * recon.dip, 0)}%)` : "one blob", agree: null } : null,
            quotes: [{ src: "jungmann2014.txt", text: "both reveal designed distance of ≈16 nm", cite: "Jungmann et al. 2014, figure legend" }] },
        ];
      }
      // ------------------------------------------------------------ demonstration
      function demo() {
        const saved = JSON.stringify(S), savedStep = st.step; demoOn = true;
        Object.assign(S, { clean: { 488: "ZT488/10", 561: "ZET561/10", 647: "ZET640/20" }, ch: 561, em: "ET600/50m", mag15: true, naInc: 1.0, c: 2, frames: 15000, exp: 0.2 });
        const seg = (dur, caption, at) => ({ dur, caption, at });
        const segs = [
          seg(4000, "<b>HILO: the beam is inclined below the critical angle</b> and lights 1-2 µm of buffer full of free imagers: a high background and a poor precision.", () => { S.naInc = 1.0; }),
          seg(6000, "<b>Tilting the beam with the TIRF illuminator:</b> past n₁ sin θ = 1.33 only the evanescent wave enters the buffer, about 100 nm deep, and the background drops.", u => { S.naInc = 1.0 + 0.45 * u; }),
          seg(4000, "<b>Too much imager (20 nM)</b> means several imagers bound in the same spot at once: their localizations land between the lines.", () => { S.naInc = 1.45; S.c = 20; }),
          seg(5000, "<b>At 2 nM</b> there is mostly one binding at a time, each site still binds several times in the 50 minutes, and the two lines 16 nm apart separate.", () => { S.c = 2; })];
        OL.formulas.demo(segs, { title: "from HILO to a resolved origami", host: main.querySelectorAll(".fpanel")[2], onTick: () => update(true),
          onEnd: keep => { demoOn = false; if (!keep) { Object.assign(S, JSON.parse(saved)); st.step = savedStep; } syncSelects(); update(); } });
      }
      // ------------------------------------------------------------ page
      const SEL = {}, ctl = (label, opts, v, f, key) => { const e = sel(opts, v, x => { f(x); update(); }); SEL[key] = e; return h("label", {}, label, e); };
      const syncSelects = () => { for (const l of [488, 561, 647]) SEL["c" + l].value = S.clean[l]; SEL.ch.value = String(S.ch); SEL.em.value = S.em; SEL.mag.value = S.mag15 ? "1" : "0"; SEL.c.value = String(S.c); SEL.frames.value = String(S.frames); };
      const PN = OL.formulas.panel, CL = Object.keys(CLEAN).map(k => [k, k]);
      main.append(h("h1", {}, "On the table 6: DNA-PAINT"),
        h("p", {}, "The DNA-PAINT microscope of Jungmann et al. (2014, 2016), with their parts: three lasers with clean-up filters, a Nikon TIRF illuminator, a multi-band beam splitter, the CFI Apo TIRF 100×/1.49, emission filters, an optional 1.5× lens and an Andor EMCCD. The sample is their DNA origami with two lines 16 nm apart. Click the TIRF illuminator to tilt the beam."),
        h("div", { class: "tblbar" }, g, h("button", { class: "btn demo", onclick: () => demo() }, "▶ from HILO to a resolved origami")),
        cv, knobs, stepBox,
        h("details", { class: "part", open: "" }, h("summary", {}, "Parts and settings: choose them here"), h("div", { class: "partsgrid" },
          ctl("clean-up for 488 nm", CL, S.clean[488], v => { S.clean[488] = v; }, "c488"), ctl("clean-up for 561 nm", CL, S.clean[561], v => { S.clean[561] = v; }, "c561"), ctl("clean-up for 647 nm", CL, S.clean[647], v => { S.clean[647] = v; }, "c647"),
          ctl("channel (laser)", [[488, "488 nm"], [561, "561 nm (Cy3B)"], [647, "647 nm"]], S.ch, v => { S.ch = +v; }, "ch"),
          ctl("emission filter", Object.keys(EMF).map(k => [k, k]), S.em, v => { S.em = v; }, "em"),
          ctl("1.5× magnifier", [[0, "out (160 nm pixels)"], [1, "in (107 nm pixels)"]], 0, v => { S.mag15 = v === "1"; }, "mag"),
          ctl("imager concentration", [[0.5, "0.5 nM"], [1, "1 nM"], [2, "2 nM"], [5, "5 nM"], [10, "10 nM"], [20, "20 nM"]], S.c, v => { S.c = +v; }, "c"),
          ctl("frames (at 5 Hz)", [[3000, "3,000"], [7500, "7,500"], [15000, "15,000 (Jungmann)"], [30000, "30,000"]], S.frames, v => { S.frames = +v; }, "frames"))),
        PN("1 · Colours", "Laser line, clean-up band, emission band and the dye's light for the channel you chose.", [specCv], fb.el("col")),
        PN("2 · Pixel size and precision", "The precision formula of Mortensen et al. (2010) against the pixel size: too large blurs, too small spreads the photons.", [precCv], fb.el("prec")),
        PN("3 · Background: why TIRF", "Free imagers in the lit buffer make the background; TIRF lights only about 100 nm of it.", [bgCv], fb.el("bg")),
        PN("4 · Binding kinetics", "One docking site switching between bound (bright) and free (dark).", [kinCv], fb.el("kin")),
        PN("5 · The super-resolved origami", "Every binding gives localizations scattered by the precision; together they draw the structure.", [recCv, h("div", { class: "row" }, wfCv, xsCv)], fb.el("rec")));
      const knobDefs = { "TIRF illuminator": [[() => `beam angle: n₁ sin θ = ${fmt(S.naInc, 3)}`, [["−0.05", () => S.naInc -= 0.05], ["−0.01", () => S.naInc -= 0.01], ["+0.01", () => S.naInc += 0.01], ["+0.05", () => S.naInc += 0.05]]]] };
      K.hits(cv, 900, () => [["488 nm", 70, 400], ["561 nm", 70, 350], ["647 nm", 70, 300], ["clean-up filters", 160, 350], ["TIRF illuminator", 420, 300], ["beam splitter", 560, 360], ["objective", 560, 395], ["emission filter", 650, 380], ["1.5× lens", 720, 380], ["EMCCD", 830, 380]], fb, () => selName, n => { selName = n; update(); }, ["TIRF illuminator"]);
      function update(light) {
        S.naInc = Math.max(0.9, Math.min(1.47, S.naInc));
        const o = physics(); cur = o; reconstruct(o);
        if (!demoOn && steps[st.step].ok(o)) st.done[st.step] = true;
        drawTable(); drawViews();
        if (light) return;
        K.knobBar(knobs, knobDefs, selName, update); K.stepCard(stepBox, steps, st, update); g.update();
        fb.select(selName); fb.render(cards(o));
      }
      update(); let pulseT = 0; const pulse = () => { if (cur) drawTable(); pulseT = setTimeout(pulse, 160); }; pulse(); OL.cleanup.push(() => clearTimeout(pulseT));
      OL.test = { S, st, steps, update, physics, demo, get recon() { return recon; } };
    } });
})();
