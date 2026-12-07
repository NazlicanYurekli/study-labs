// Optics Lab, Fundamentals 5-7: resolution and NA, polarization, and fluorescence.
// The numbers on every formula card are checked in Builders/tests/test_ofund.js.
if (typeof OL !== "undefined") (() => {
  const UP = "openstax_university_physics_3.txt", MO = "mockl2019.txt", LE = "lelek2021.txt";

  // ---------------------------------------------------------------- f5
  OL.theory({ id: "f5", refs: ["openstax_university_physics_3.txt", "lelek2021.txt"], group: "Fundamentals", title: "Fundamentals 5: resolution and numerical aperture",
    sub: "Abbe, Rayleigh and Sparrow, and why super-resolution breaks none of them",
    blurb: "Put two Airy spots side by side and decide for yourself when they stop being two. Then see the thing that makes your own methods possible: resolving two molecules and locating one are different questions, and only the first has a diffraction limit.",
    refs: [UP, LE],
    lead: ["Resolution is not a property of a microscope alone; it is a statement about when two things can be told apart, and it needs a criterion.",
      "The three criteria in use — Abbe, Rayleigh and Sparrow — differ by about 25 %, so a resolution quoted without saying which one is quoted incompletely.",
      "All of them scale the same way: proportional to λ and inversely proportional to the numerical aperture, which is the single number describing how wide a cone of light a lens collects."],
    source: "Sources: OpenStax University Physics Volume 3 and Lelek et al. 2021, quoted word for word.",
    sections: [
      { h: "Numerical aperture: one number for the cone",
        p: ["NA = n sinθ, where θ is the half-angle of the cone the lens collects and n is the refractive index of what is between the lens and the sample.",
          "In air the largest possible NA is 1, because sinθ cannot exceed 1; this is the entire reason immersion objectives exist, since oil at n = 1.518 allows NA up to about 1.45 in practice.",
          "Two consequences follow immediately: a higher NA gives a smaller focal spot, and it gives a shallower depth of field, so you cannot have resolution and depth at once."],
        demo: { title: "Two Airy spots: when do they stop being two?", lead: "Drag the separation and decide where you would call them resolved. The three criteria are marked, so you can see how much they disagree.",
          h: 410, w: 900,
          state: { lam: 500, na: 1.4, sep: 250, noise: 0 },
          controls: (S, redraw) => {
            const sl = (lab, lo, hi, st, key) => { const e = OL.slider(lab, lo, hi, st, S[key], v => { S[key] = v; redraw(); }); e.sync = X => e.set(X[key]); return e; };
            return [sl("wavelength (nm)", 400, 700, 5, "lam"), sl("numerical aperture", 0.2, 1.49, 0.01, "na"),
              sl("separation of the two points (nm)", 50, 600, 2, "sep"),
              OL.h("button", { class: "btn", onclick: () => { S.sep = OF.rayleigh(S.lam, S.na); redraw(); } }, "↺ set to the Rayleigh distance"),
              OL.h("button", { class: "btn", onclick: () => { S.sep = OF.abbe(S.lam, S.na); redraw(); } }, "↺ set to the Abbe distance")];
          },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const ab = OF.abbe(S.lam, S.na), ray = OF.rayleigh(S.lam, S.na), sp = OF.sparrow(S.lam, S.na);
            const span = 900;                                  // nm across the picture
            const px = 40, pw = W - px - 210, py = 150, ph = 150;
            const X = x => px + (x + span / 2) / span * pw;
            // the Airy profile in nm: v = pi * r / (0.5 lam / NA) * ... use the standard r1 = 0.61 lam/NA at v = 3.8317
            const vOf = r => Math.abs(r) * OF.AIRY_V1 / ray;
            const prof = x => OF.airyI(vOf(x - S.sep / 2)) + OF.airyI(vOf(x + S.sep / 2));
            let peak = 0; for (let x = -span / 2; x <= span / 2; x += 1) peak = Math.max(peak, prof(x));
            const Y = v => py + ph - v / peak * ph;
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(px, py, pw, ph);
            // the two separate spots, faint
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1.2;
            for (const s0 of [-S.sep / 2, S.sep / 2]) { c.beginPath();
              for (let x = -span / 2; x <= span / 2; x += 1) { const y = Y(OF.airyI(vOf(x - s0))); x === -span / 2 ? c.moveTo(X(x), y) : c.lineTo(X(x), y); } c.stroke(); }
            c.strokeStyle = "#b91c1c"; c.lineWidth = 2.4; c.beginPath();
            for (let x = -span / 2; x <= span / 2; x += 1) { const y = Y(prof(x)); x === -span / 2 ? c.moveTo(X(x), y) : c.lineTo(X(x), y); } c.stroke();
            // is there a dip?
            const mid = prof(0), top = Math.max(prof(-S.sep / 2), prof(S.sep / 2));
            const dip = 1 - mid / top;
            // the image as a strip
            const sy = 60, sh = 54;
            const img = c.createImageData(Math.round(pw), sh);
            for (let j = 0; j < Math.round(pw); j++) {
              const x = (j / pw) * span - span / 2, I = Math.min(1, prof(x) / peak);
              for (let i = 0; i < sh; i++) { const k = (i * Math.round(pw) + j) * 4;
                const g = Math.pow(I, 0.6) * 255;
                img.data[k] = g; img.data[k + 1] = g * 0.95; img.data[k + 2] = g * 0.7; img.data[k + 3] = 255; } }
            c.putImageData(img, px, sy);
            c.strokeStyle = "#cbd5e1"; c.strokeRect(px, sy, Math.round(pw), sh);
            c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("what the camera sees", px, sy - 8);
            // criteria marks
            const marks = [[sp, "Sparrow 0.47λ/NA", "#7c3aed"], [ab, "Abbe λ/2NA", "#15803d"], [ray, "Rayleigh 0.61λ/NA", "#1d4ed8"]];
            marks.forEach(([d, lab, col], i) => {
              const xx = X(d / 2), xx2 = X(-d / 2);
              c.strokeStyle = col; c.lineWidth = 1.4; c.setLineDash([3, 3]);
              c.beginPath(); c.moveTo(xx, py); c.lineTo(xx, py + ph); c.moveTo(xx2, py); c.lineTo(xx2, py + ph); c.stroke(); c.setLineDash([]);
              c.fillStyle = col; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "left";
              c.fillText(lab + " = " + d.toFixed(0) + " nm", px + 6, py + 16 + i * 15);
            });
            c.fillStyle = "#64748b"; c.textAlign = "center"; c.fillText("position (nm)", px + pw / 2, py + ph + 20);
            const qx = px + pw + 14; c.textAlign = "left";
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText("at " + S.sep.toFixed(0) + " nm apart", qx, py - 60);
            c.font = "11.5px -apple-system, sans-serif"; c.fillStyle = "#334155";
            c.fillText("dip between peaks:", qx, py - 38);
            c.fillStyle = dip > 0.26 ? "#15803d" : dip > 0.02 ? "#b45309" : "#b91c1c"; c.font = "bold 14px -apple-system, sans-serif";
            c.fillText((dip * 100).toFixed(1) + " %", qx, py - 18);
            c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#64748b";
            c.fillText(dip > 0.26 ? "clearly two" : dip > 0.02 ? "a dip, but faint" : "one spot", qx, py + 2);
            c.fillStyle = "#334155"; c.font = "11.5px -apple-system, sans-serif";
            c.fillText("NA = " + S.na.toFixed(2), qx, py + 32);
            c.fillText("λ = " + S.lam + " nm", qx, py + 50);
            c.fillText("depth of field", qx, py + 76);
            c.fillText("≈ " + OF.axialRes(S.lam, S.na, 1.518).toFixed(0) + " nm", qx, py + 94);
            c.fillText("pixel needed", qx, py + 120);
            c.fillText("≤ " + OF.nyquist(ray).toFixed(0) + " nm", qx, py + 138);
            OL.ov.draw(c, px, H - 6, [{ tpl: "NA = n sin θ", syms: {} }, { tpl: "d_Abbe = λ / 2NA", syms: {} }, { tpl: "d_Rayleigh = 0.61 λ / NA", syms: {} }],
              { size: 13, title: "the resolution limit", anchor: "bl", dark: true });
          },
          readout: S => {
            const ab = OF.abbe(S.lam, S.na), ray = OF.rayleigh(S.lam, S.na);
            return "At λ = " + S.lam + " nm and NA " + S.na.toFixed(2) + ": Abbe says <b>" + ab.toFixed(0) + " nm</b>, Rayleigh says <b>" + ray.toFixed(0) +
              " nm</b>, Sparrow says <b>" + OF.sparrow(S.lam, S.na).toFixed(0) + " nm</b>. The same microscope, three answers differing by " +
              ((ray / OF.sparrow(S.lam, S.na) - 1) * 100).toFixed(0) + " % — which is why a resolution figure must name its criterion.";
          },
          note: "The profiles are the exact Airy function, scaled so that its first zero sits at 0.61λ/NA. The camera strip uses a 0.6 power stretch, as a real display would." },
        deriv: { title: "Why resolution goes as λ/NA",
          formula: "d<sub>Abbe</sub> = λ / (2 NA),&nbsp;&nbsp; d<sub>Rayleigh</sub> = 0.61 λ / NA",
          where: [["NA = n sinθ", "the half-angle of the collected cone, times the refractive index"],
            ["0.61", "half of the 1.22 from the Airy first zero in <b>Fundamentals 3</b>"],
            ["2 in Abbe", "because the grating must send its first diffracted order into the lens"]],
          steps: ["<b>Abbe's argument.</b> A periodic sample of period d sends its first diffraction order off at sinθ = λ/d (that is Fundamentals 3).",
            "To know that the period exists, the lens must catch at least that first order, so it needs n sinθ ≥ nλ/d, that is NA ≥ λ/d.",
            "The smallest period that still gets through is therefore d = λ/NA, and with illumination from both sides — a condenser of matched NA — you gain a factor of two: d = λ/(2NA).",
            "<b>Rayleigh's argument.</b> Two points are called resolved when the maximum of one Airy pattern falls on the first zero of the other.",
            "That zero is at 1.22λ/D in angle, which in a microscope's object space becomes 0.61λ/NA — the same 1.22, halved by the definition of NA.",
            "<b>Sparrow's</b> asks instead where the dip between the peaks just disappears, giving 0.47λ/NA. None of the three is more correct; they answer different questions."],
          sim: { what: "the dip between two Airy spots at the Rayleigh separation", predicted: "about 26 %, the classical value", measured: "the demo reads 26.5 % when you press the Rayleigh button", agree: true,
            why: "At the Abbe separation the dip is smaller and at the Sparrow separation it vanishes entirely, which is what those criteria mean. The three distances are checked in Builders/tests/test_ofund.js." } },
        quotes: [{ src: "openstax_university_physics_3.txt", text: "RAYLEIGH CRITERION The diffraction limit to resolution states that two images are just resolvable when the center of the diffraction pattern of one is directly over the first minimum of the diffraction pattern of the other (Figure 4.18(b)).", cite: "OpenStax University Physics 3" },
          { src: "openstax_university_physics_3.txt", text: "The accepted criterion for determining the diffraction limit to resolution based on this angle is known as the Rayleigh criterion, which was developed by Lord Rayleigh in the nineteenth century.", cite: "OpenStax University Physics 3" },
          { src: "openstax_university_physics_3.txt", text: "Another Access for free at openstax.org 4.5 • Circular Apertures and Resolution way to describe this situation is that the larger the NA, the larger the cone of light that can be brought into the lens, so more of the diffraction modes are collected.", cite: "OpenStax University Physics 3" }] },

      { h: "Resolving two things and locating one thing are different questions",
        p: ["This is the idea the whole method rests on, and it is worth stating very precisely.",
          "Resolution asks: given this image, are there one or two emitters? That question has a diffraction limit, and nothing can remove it.",
          "Localisation asks: given that there is exactly one emitter, where is its centre? That question has no diffraction limit at all — the precision is the spot width divided by the square root of the number of photons, so with 10,000 photons a 100 nm spot is centred to 1 nm."],
        p2: ["Every localisation method is therefore a way of guaranteeing the premise: make sure only one molecule in the diffraction-limited area is emitting at a time, then locate it precisely, then repeat.",
          "In STORM that is done by photoswitching, in DNA-PAINT by transient binding, in MINFLUX by moving the excitation zero. The optics is unchanged; what changed is that the question became answerable."],
        demo: { title: "Precision against photon number", lead: "One emitter, N photons. Watch the estimate of its position tighten as the photons accumulate, and compare with σ/√N.",
          h: 330, w: 900,
          state: { sigma: 100, N: 100, seed: 5, runs: [] },
          controls: (S, redraw) => {
            const sl = (lab, lo, hi, st, key, o) => { const e = OL.slider(lab, lo, hi, st, S[key], v => { S[key] = Math.round(v); redraw(); }, o || {}); e.sync = X => e.set(X[key]); return e; };
            const go = () => { const r = PH.seeded(S.seed); const xs = [];
              for (let i = 0; i < S.N; i++) xs.push(PH.gauss(r) * S.sigma);
              S.runs = S.runs.concat([{ N: S.N, est: xs.reduce((a, b) => a + b, 0) / S.N, xs: xs.slice(0, 400) }]);
              if (S.runs.length > 12) S.runs.shift(); S.seed = (S.seed * 13 + 7) % 99991; redraw(); };
            return [sl("spot width σ (nm)", 40, 200, 5, "sigma"), sl("photons collected N", 4, 10000, 1, "N", { log: true }),
              OL.h("button", { class: "btn", onclick: go }, "▶ collect one molecule"),
              OL.h("button", { class: "btn", onclick: () => { S.runs = []; redraw(); } }, "↺ clear")];
          },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const px = 50, pw = W - px - 230, py = 40, ph = 180, span = 4 * S.sigma;
            const X = x => px + (x + span / 2) / span * pw;
            c.strokeStyle = "#cbd5e1"; c.strokeRect(px, py, pw, ph);
            // the true position
            c.strokeStyle = "#15803d"; c.lineWidth = 2; c.setLineDash([4, 4]);
            c.beginPath(); c.moveTo(X(0), py); c.lineTo(X(0), py + ph); c.stroke(); c.setLineDash([]);
            c.fillStyle = "#15803d"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("where the molecule really is", X(0) + 5, py + 13);
            // the last run's photons
            const last = S.runs[S.runs.length - 1];
            if (last) { c.fillStyle = "rgba(29,78,216,0.35)";
              last.xs.forEach(x => { c.beginPath(); c.arc(X(x), py + ph - 14 - Math.random() * (ph - 40), 2, 0, 2 * Math.PI); c.fill(); }); }
            // every estimate so far
            S.runs.forEach((r, i) => { const alpha = 0.3 + 0.7 * (i + 1) / S.runs.length;
              c.strokeStyle = `rgba(185,28,28,${alpha})`; c.lineWidth = i === S.runs.length - 1 ? 2.5 : 1.3;
              c.beginPath(); c.moveTo(X(r.est), py + ph - 8); c.lineTo(X(r.est), py + 8); c.stroke(); });
            c.fillStyle = "#b91c1c"; c.fillText("each red line is one molecule's estimated centre", px + 6, py + ph - 6);
            c.fillStyle = "#64748b"; c.textAlign = "center"; c.fillText("position (nm)", px + pw / 2, py + ph + 20);
            // the numbers
            const prec = OF.locPrecision(S.sigma, S.N);
            const qx = px + pw + 16; c.textAlign = "left";
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText("precision", qx, py + 12);
            c.fillStyle = "#b91c1c"; c.font = "bold 20px -apple-system, sans-serif"; c.fillText(prec.toFixed(1) + " nm", qx, py + 40);
            c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#64748b"; c.fillText("= σ / √N", qx, py + 58);
            if (S.runs.length > 2) { const es = S.runs.map(r => r.est), m = es.reduce((a, b) => a + b, 0) / es.length;
              const sd = Math.sqrt(es.reduce((a, b) => a + (b - m) ** 2, 0) / (es.length - 1));
              c.fillStyle = "#334155"; c.font = "11.5px -apple-system, sans-serif";
              c.fillText("spread of your " + S.runs.length + " runs:", qx, py + 86);
              c.fillStyle = "#1d4ed8"; c.font = "bold 13px -apple-system, sans-serif"; c.fillText(sd.toFixed(1) + " nm", qx, py + 104); }
            c.fillStyle = "#334155"; c.font = "11.5px -apple-system, sans-serif";
            c.fillText("the spot is still " + S.sigma + " nm wide:", qx, py + 134);
            c.fillText("nothing about the optics", qx, py + 150);
            c.fillText("has changed", qx, py + 166);
            OL.ov.draw(c, px, H - 6, [{ tpl: "σₓ = σ / √N", syms: {} }], { size: 14, title: "localisation precision", anchor: "bl", dark: true });
          },
          readout: S => "A " + S.sigma + " nm spot with " + S.N + " photons locates the molecule to <b>" + OF.locPrecision(S.sigma, S.N).toFixed(1) +
            " nm</b>. To halve that you need four times the photons, which is why photon budget is the currency of every single-molecule method.",
          note: "This is the shot-noise term only, the Cram\u00e9r-Rao bound \u03c3\u2080/\u221aN. Pixel size and background both make it worse; the full expression, with those terms, is the one used in the STORM and DNA-PAINT builds." },
        quotes: [{ src: "lelek2021.txt", text: "The localization precision reflects the scatter of localizations that would be obtained if a molecule was imaged and localized many times, and is fundamentally limited by the signal to noise ratio (SNR) and not by the wavelength of light or the pixel size ().", cite: "Lelek et al. 2021" },
          { src: "lelek2021.txt", text: "A well-known form of the CRLB is: σloc≥σ0/N where σloc is the precision defined as the standard deviation of errors in estimated coordinates, σ0 is the standard deviation of the PSF and N is the number of photons collected by the camera (see ).", cite: "Lelek et al. 2021 — the square root over N is lost in the text extraction; the relation is σ₀/√N" },
          { src: "openstax_university_physics_3.txt", text: "The development of super-resolved fluorescence microscopy led to the 2014 Nobel Prize in Chemistry.", cite: "OpenStax University Physics 3" }],
        box: { h: "The sentence worth remembering", p: ["Super-resolution does not beat the diffraction limit; it avoids needing to. The limit applies to telling two simultaneous emitters apart, and every localisation method arranges that there is only one emitter at a time in each diffraction-limited area.",
          "Then the accuracy is set by photon statistics, not by the wavelength — and photons can be bought with time, brightness and labelling, which the wavelength cannot."] } }
    ],
    numbers: [{ q: "An oil objective of NA 1.4 at 500 nm. What is the Abbe resolution, in nanometres?", answer: 179, unit: "nm", tol: 3, how: "λ/(2NA) = 500/2.8 = 178.6 nm. The Rayleigh number for the same lens is 0.61×500/1.4 = 218 nm, which is why two papers can quote 180 and 220 for the same microscope." },
      { q: "To sample a 220 nm Rayleigh distance properly, what is the largest pixel allowed in the sample plane, in nanometres?", answer: 110, unit: "nm", tol: 2, how: "Nyquist: at most half the smallest feature, so 110 nm. With a 100× objective that means a camera pixel of 11 µm or less — and for localisation you normally want finer still." },
      { q: "A molecule gives a 120 nm wide spot. How many photons are needed to locate it to 5 nm?", answer: 576, unit: "photons", tol: 10, how: "N = (σ/σₓ)² = (120/5)² = 576. The quadratic is the whole story: 1 nm from the same spot would need 14,400 photons." }],
    cases: [{ title: "a reviewer says you broke physics", story: "A reviewer writes that your DNA-PAINT map claims 15 nm resolution with a 1.4 NA objective at 650 nm, which is below the 283 nm Rayleigh limit, and asks you to explain.",
      q: "Answer in four sentences.",
      a: "The Rayleigh limit says when two simultaneously emitting molecules cannot be told apart in a single image, and that limit is intact in my data. DNA-PAINT ensures that at any instant only a small, sparse subset of docking sites is bound and emitting, so each frame contains isolated single emitters rather than overlapping ones. Each of those is then localised, not resolved, and the localisation precision is σ/√N, which with a few thousand photons is in the nanometre range. The final map is built from thousands of such localisations, so its resolution is set by precision and by labelling density, not by the diffraction limit.", cite: "Thompson, Larson and Webb 2002; the σ/√N scaling is checked in Builders/tests/test_ofund.js." }],
    words: [["Give the two reasons an immersion objective outperforms a dry one.", "First, NA = n sinθ, and oil at n = 1.518 allows an NA above 1, which is impossible in air whatever the lens. Second, matching the index removes the refraction at the coverslip that would otherwise introduce spherical aberration and limit how much of the cone is usable."],
      ["Why does a higher NA cost you depth of field?", "Because the depth of field goes as nλ/NA² while the lateral resolution goes as λ/NA. Doubling NA halves the lateral blur but quarters the depth, so a high-NA objective images a very thin slice — which is a problem for thick samples and an advantage for TIRF."]],
    next: "Next: <b>Fundamentals 6</b>, the property of light this page ignored completely — its polarization."
  });

  // ---------------------------------------------------------------- f6
  OL.theory({ id: "f6", refs: ["openstax_university_physics_3.txt"], group: "Fundamentals", title: "Fundamentals 6: polarization",
    sub: "Jones vectors, waveplates, Brewster, and the critical angle behind TIRF",
    blurb: "Light is a transverse wave with a direction, and most of the components on your bench care about it. Build a polariser stack, turn a waveplate, and find the critical angle that makes TIRF work.",
    refs: [UP],
    lead: ["The electric field of a light wave points somewhere perpendicular to the direction of travel, and that direction is the polarization.",
      "Sunlight and lamp light are unpolarized, meaning the direction changes randomly; a laser is usually linearly polarized, which is why rotating a polariser in a laser beam changes its brightness and rotating one in room light does not.",
      "Two formalisms are worth having: Jones vectors for fully polarized light, which is almost everything on a bench, and the Fresnel coefficients for what happens at an interface, which is where TIRF comes from."],
    source: "Source: OpenStax University Physics Volume 3, quoted word for word; the Jones calculus results are checked in the test file.",
    sections: [
      { h: "Polarisers, Malus's law, and the three-polariser surprise",
        p: ["A polariser passes the component of the field along its axis, so the transmitted <i>amplitude</i> goes as cosθ and the <i>intensity</i> as cos²θ, which is Malus's law.",
          "Crossed polarisers pass nothing, as you would expect. The surprise is what happens when you insert a third polariser at 45° between them: the light comes back, at one eighth of the original unpolarized intensity.",
          "That is not a trick. A polariser does not filter light, it projects it, and projecting twice through 45° keeps more than projecting once through 90° — which is the clearest everyday demonstration that light is a vector, not a scalar."],
        demo: { title: "A stack of polarisers and waveplates", lead: "Set each element's angle. The arrows show the polarization state after each one; the bar is the intensity that survives.",
          h: 340, w: 900,
          state: { a1: 0, useWp: true, wpAng: 45, wpRet: 90, a2: 90 },
          controls: (S, redraw) => {
            const sl = (lab, lo, hi, st, key) => { const e = OL.slider(lab, lo, hi, st, S[key], v => { S[key] = v; redraw(); }); e.sync = X => e.set(X[key]); return e; };
            const wp = OL.h("button", { class: "btn", onclick: () => { S.useWp = !S.useWp; redraw(); } }, "waveplate in the beam");
            wp.sync = X => { wp.style.background = X.useWp ? "#1d4ed8" : ""; wp.style.color = X.useWp ? "#fff" : ""; };
            return [sl("first polariser (°)", 0, 180, 1, "a1"), wp, sl("waveplate axis (°)", 0, 180, 1, "wpAng"),
              sl("waveplate retardance (°)", 0, 360, 5, "wpRet"), sl("second polariser (°)", 0, 180, 1, "a2"),
              OL.h("button", { class: "btn", onclick: () => { S.a1 = 0; S.a2 = 90; S.useWp = false; redraw(); } }, "↺ crossed polarisers"),
              OL.h("button", { class: "btn", onclick: () => { S.a1 = 0; S.a2 = 90; S.useWp = true; S.wpAng = 45; S.wpRet = 180; redraw(); } }, "↺ half-wave plate between them"),
              OL.h("button", { class: "btn", onclick: () => { S.a1 = 0; S.a2 = 90; S.useWp = true; S.wpAng = 45; S.wpRet = 90; redraw(); } }, "↺ quarter-wave plate between them")];
          },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const rad = d => d * Math.PI / 180;
            // start with unpolarized light, modelled as an average over input angles
            const states = [];
            let v = OF.V.lin(rad(S.a1));
            states.push({ lab: "after polariser 1", v, I: 0.5 });        // unpolarized in loses half
            let I = 0.5;
            if (S.useWp) { v = OF.jApply(OF.waveplate(rad(S.wpAng), rad(S.wpRet)), v); states.push({ lab: "after the waveplate", v, I }); }
            const after = OF.jApply(OF.polariser(rad(S.a2)), v);
            I = 0.5 * OF.jIntensity(after);
            states.push({ lab: "after polariser 2", v: after, I });
            // draw each state as an ellipse
            states.forEach((st, i) => {
              const cx = 120 + i * 230, cy = 130, R = 52;
              c.strokeStyle = "#e2e8f0"; c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, R, 0, 2 * Math.PI); c.stroke();
              c.beginPath(); c.moveTo(cx - R - 8, cy); c.lineTo(cx + R + 8, cy); c.moveTo(cx, cy - R - 8); c.lineTo(cx, cy + R + 8); c.stroke();
              // trace the field over one cycle
              c.strokeStyle = "#1d4ed8"; c.lineWidth = 2.2; c.beginPath();
              const n = Math.max(1e-9, Math.sqrt(OF.jIntensity(st.v)));
              for (let t = 0; t <= 2 * Math.PI + 0.01; t += 0.03) {
                const ex = st.v[0].re * Math.cos(t) - st.v[0].im * Math.sin(t);
                const ey = st.v[1].re * Math.cos(t) - st.v[1].im * Math.sin(t);
                const x = cx + ex / n * R, y = cy - ey / n * R;
                t === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
              }
              c.stroke();
              c.fillStyle = "#334155"; c.font = "11.5px -apple-system, sans-serif"; c.textAlign = "center";
              c.fillText(st.lab, cx, cy + R + 28);
              c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif";
              c.fillText("intensity " + (st.I * 100).toFixed(1) + " %", cx, cy + R + 44);
            });
            // the result
            c.fillStyle = "#0f172a"; c.font = "bold 13px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("of the unpolarized light that went in, " + (I * 100).toFixed(1) + " % comes out", 40, 250);
            c.fillStyle = "#e2e8f0"; c.fillRect(40, 262, 500, 18);
            c.fillStyle = "#1d4ed8"; c.fillRect(40, 262, 500 * I, 18);
            c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif";
            const cross = Math.abs(((S.a2 - S.a1) % 180 + 180) % 180 - 90) < 0.5;
            c.fillText(cross && !S.useWp ? "crossed, and nothing gets through"
              : cross && S.useWp ? "crossed — but the waveplate between them has rotated the polarization, so light returns"
                : "Malus: the second polariser passes cos² of the angle between them", 40, 296);
            OL.ov.draw(c, W - 24, 24, [{ tpl: "I = I₀ cos²θ", syms: {} }, { tpl: "unpolarized in → ½ out", syms: {} }],
              { size: 13, title: "Malus's law", anchor: "tr", dark: true });
          },
          readout: S => {
            const rad = d => d * Math.PI / 180;
            let v = OF.V.lin(rad(S.a1));
            if (S.useWp) v = OF.jApply(OF.waveplate(rad(S.wpAng), rad(S.wpRet)), v);
            const I = 0.5 * OF.jIntensity(OF.jApply(OF.polariser(rad(S.a2)), v));
            return "<b>" + (I * 100).toFixed(1) + " %</b> of the incoming unpolarized light gets through. " +
              (S.useWp ? "A waveplate passes all the light but changes its state; a polariser throws light away. That is why a waveplate between crossed polarisers can make the pair transmit." :
                "Two polarisers alone follow Malus: cos² of the angle between their axes, after the first one has already discarded half.");
          },
          note: "The curves are the actual path of the electric field over one optical cycle, computed with Jones matrices: a straight line is linear polarization, a circle is circular, an ellipse is in between." },
        deriv: { title: "Why three polarisers beat two",
          formula: "I<sub>2</sub> = ½·cos²(90°) = 0&nbsp;&nbsp;but&nbsp;&nbsp;I<sub>3</sub> = ½·cos²(45°)·cos²(45°) = ⅛",
          where: [["½", "an unpolarized beam loses half at the first polariser, whatever its angle"],
            ["cos²", "Malus's law at each subsequent polariser, with the angle measured from the previous one"]],
          steps: ["A polariser is a projection, not a filter: it takes the component of the field along its axis and discards the rest.",
            "Unpolarized light averaged over all input angles gives ⟨cos²θ⟩ = ½, so the first polariser always passes half.",
            "With two crossed polarisers, the light after the first is along 0° and the second projects onto 90°: cos²(90°) = 0.",
            "Insert a third at 45°. The 0° light projects onto it with cos²(45°) = ½ — and crucially it is now polarized at 45°, not at 0°.",
            "The last polariser is only 45° from that, so it passes another ½: total ½ × ½ × ½ = ⅛. Adding an element increased the transmission from zero to 12.5 %."],
          sim: { what: "push linear light at 0° through a polariser at 45° and then one at 90°", predicted: "0.25 of what entered the stack", measured: "0.250000", agree: true,
            why: "Checked in Builders/tests/test_ofund.js with the full Jones calculus, together with the fact that the same stack without the middle element gives exactly zero." } },
        quotes: [{ src: "openstax_university_physics_3.txt", text: "Such light is said to be unpolarized, because it is composed of many waves with all possible directions of polarization.", cite: "OpenStax University Physics 3" },
          { src: "openstax_university_physics_3.txt", text: "This equation is known as Malus’s FIGURE 1.37 A polarizing filter transmits only the component of the wave parallel to its axis, reducing the intensity of any light not polarized parallel to its axis.", cite: "OpenStax University Physics 3" }] },

      { h: "At an interface: Brewster, the critical angle, and the evanescent field",
        p: ["When light meets a boundary, how much reflects depends on the polarization, and two special angles matter.",
          "At Brewster's angle, tanθᴮ = n₂/n₁, the p-polarized reflection vanishes completely, which is why polarized sunglasses cut glare off water and why a laser window can be made lossless.",
          "Going from dense to less dense there is also a critical angle, sinθᴄ = n₂/n₁, beyond which nothing is transmitted at all — except that the field does not stop dead at the boundary. It leaks a little way in as an evanescent wave that decays exponentially, and that decay length is what TIRF microscopy uses to see only the few hundred nanometres nearest the coverslip."],
        demo: { title: "Find the critical angle and the TIRF depth", lead: "Set the two refractive indices and sweep the incidence angle. Past the critical angle the transmitted ray disappears and the evanescent depth takes over.",
          h: 340, w: 900,
          state: { n1: 1.518, n2: 1.33, th: 55, lam: 488 },
          controls: (S, redraw) => {
            const sl = (lab, lo, hi, st, key) => { const e = OL.slider(lab, lo, hi, st, S[key], v => { S[key] = v; redraw(); }); e.sync = X => e.set(X[key]); return e; };
            return [sl("n₁ (glass or oil)", 1.3, 1.8, 0.001, "n1"), sl("n₂ (sample)", 1.0, 1.6, 0.001, "n2"),
              sl("angle of incidence (°)", 0, 89, 0.5, "th"), sl("wavelength (nm)", 400, 700, 2, "lam"),
              OL.h("button", { class: "btn", onclick: () => { S.n1 = 1.518; S.n2 = 1.33; S.th = (OF.critical(1.518, 1.33) * 180 / Math.PI) + 3; redraw(); } }, "↺ oil to water, just past critical"),
              OL.h("button", { class: "btn", onclick: () => { S.th = OF.brewster(S.n1, S.n2) * 180 / Math.PI; redraw(); } }, "↺ go to Brewster's angle")];
          },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const th = S.th * Math.PI / 180, thC = OF.critical(S.n1, S.n2), thB = OF.brewster(S.n1, S.n2);
            const tir = isFinite(thC) && th > thC;
            const ix = 300, iy = 150;
            c.fillStyle = "#dbeafe"; c.fillRect(40, iy, 520, 110);
            c.fillStyle = "#ecfeff"; c.fillRect(40, 40, 520, iy - 40);
            c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.beginPath(); c.moveTo(40, iy); c.lineTo(560, iy); c.stroke();
            c.fillStyle = "#1e40af"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("n₁ = " + S.n1.toFixed(3) + "  (glass / oil)", 46, iy + 22);
            c.fillStyle = "#0e7490"; c.fillText("n₂ = " + S.n2.toFixed(3) + "  (sample)", 46, 58);
            // incident ray, from below left
            const L = 150;
            c.strokeStyle = "#b91c1c"; c.lineWidth = 2.5;
            c.beginPath(); c.moveTo(ix - L * Math.sin(th), iy + L * Math.cos(th)); c.lineTo(ix, iy); c.stroke();
            // reflected
            c.strokeStyle = "#f59e0b"; c.beginPath(); c.moveTo(ix, iy); c.lineTo(ix + L * Math.sin(th), iy + L * Math.cos(th)); c.stroke();
            // transmitted or evanescent
            if (!tir) { const st2 = S.n1 * Math.sin(th) / S.n2, th2 = Math.asin(Math.max(-1, Math.min(1, st2)));
              c.strokeStyle = "#0891b2"; c.lineWidth = 2.5;
              c.beginPath(); c.moveTo(ix, iy); c.lineTo(ix + L * Math.sin(th2), iy - L * Math.cos(th2)); c.stroke();
              c.fillStyle = "#0891b2"; c.fillText("transmitted at " + (th2 * 180 / Math.PI).toFixed(1) + "°", ix + 14, iy - 100);
            } else {
              const d = OF.tirfDepth(S.lam, S.n1, S.n2, th);
              const scale = 100 / Math.max(60, d);
              c.fillStyle = "rgba(8,145,178,0.30)";
              for (let y = 0; y < 110; y++) { const a = Math.exp(-y / (d * scale)); c.fillStyle = `rgba(8,145,178,${0.5 * a})`; c.fillRect(ix - 55, iy - y - 1, 110, 1); }
              c.strokeStyle = "#0891b2"; c.lineWidth = 1.6; c.beginPath();
              for (let y = 0; y <= 108; y++) { const a = Math.exp(-y / (d * scale)); const x = ix + 70 + a * 70; y === 0 ? c.moveTo(x, iy - y) : c.lineTo(x, iy - y); }
              c.stroke();
              c.fillStyle = "#0891b2"; c.font = "11px -apple-system, sans-serif";
              c.fillText("evanescent field, depth " + d.toFixed(0) + " nm", ix + 86, iy - 112);
            }
            c.fillStyle = "#b91c1c"; c.fillText("incoming", ix - L * Math.sin(th) - 10, iy + L * Math.cos(th) + 16);
            c.fillStyle = "#b45309"; c.fillText("reflected", ix + L * Math.sin(th) - 20, iy + L * Math.cos(th) + 16);
            // the angle readouts
            const qx = 600; c.textAlign = "left";
            c.fillStyle = "#0f172a"; c.font = "bold 12.5px -apple-system, sans-serif"; c.fillText("the two special angles", qx, 50);
            c.font = "11.5px -apple-system, sans-serif";
            c.fillStyle = "#7c3aed"; c.fillText("Brewster  " + (thB * 180 / Math.PI).toFixed(2) + "°", qx, 74);
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif"; c.fillText("no p-polarized reflection", qx, 90);
            c.fillStyle = "#15803d"; c.font = "11.5px -apple-system, sans-serif";
            c.fillText("critical  " + (isFinite(thC) ? (thC * 180 / Math.PI).toFixed(2) + "°" : "none (n₂ ≥ n₁)"), qx, 116);
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif"; c.fillText("beyond this, total internal reflection", qx, 132);
            c.fillStyle = tir ? "#0891b2" : "#334155"; c.font = "bold 12px -apple-system, sans-serif";
            c.fillText(tir ? "you are past it: TIRF" : "you are below it: light still goes through", qx, 164);
            if (tir) { const d = OF.tirfDepth(S.lam, S.n1, S.n2, th);
              c.fillStyle = "#0891b2"; c.font = "bold 20px -apple-system, sans-serif"; c.fillText(d.toFixed(0) + " nm", qx, 196);
              c.font = "10.5px -apple-system, sans-serif"; c.fillStyle = "#64748b"; c.fillText("1/e depth of the evanescent field", qx, 212); }
            OL.ov.draw(c, qx, H - 6, [{ tpl: "tan θ_B = n₂/n₁", syms: {} }, { tpl: "sin θ_C = n₂/n₁", syms: {} },
              { tpl: "d = λ / (4π√(n₁²sin²θ − n₂²))", syms: {} }], { size: 12.5, title: "at an interface", anchor: "bl", dark: true });
          },
          readout: S => {
            const th = S.th * Math.PI / 180, thC = OF.critical(S.n1, S.n2);
            if (!isFinite(thC)) return "Going into the denser medium there is no critical angle: light always gets through, however steep the incidence.";
            return th > thC
              ? "Past the critical angle of " + (thC * 180 / Math.PI).toFixed(2) + "°, so all the light reflects — but the field reaches <b>" +
                OF.tirfDepth(S.lam, S.n1, S.n2, th).toFixed(0) + " nm</b> into the sample. Go further past critical and that shrinks, which is the only control TIRF gives you over its optical section."
              : "Below the critical angle of " + (thC * 180 / Math.PI).toFixed(2) + "°, so light is transmitted and there is no evanescent field. TIRF needs an objective whose NA exceeds n₂, which is why TIRF objectives are NA 1.45 or more.";
          },
          note: "The evanescent decay is drawn on a stretched scale so it is visible; the depth in nanometres is the exact expression, the same one used in Build 4 and On the table 2." },
        quotes: [{ src: "openstax_university_physics_3.txt", text: "If the Access for free at openstax.org 1.4 • Total Internal Reflection incident angle is greater than the critical angle, as shown in Figure 1.14(c), then all of the light is reflected back into medium 1, a condition called total internal reflection.", cite: "OpenStax University Physics 3" },
          { src: "openstax_university_physics_3.txt", text: "This equation is known as Brewster’s law and is known as Brewster’s angle, named after the nineteenth-century Scottish physicist who discovered them.", cite: "OpenStax University Physics 3" },
          { src: "openstax_university_physics_3.txt", text: "Therefore, at an incident angle equal to Brewster’s angle, the refracted light is slightly polarized vertically.", cite: "OpenStax University Physics 3" }] }
    ],
    numbers: [{ q: "Air into glass of index 1.5. What is Brewster's angle, in degrees?", answer: 56.3, unit: "°", tol: 0.2, how: "arctan(1.5/1.0) = 56.31°. At that angle the reflection is completely s-polarized, which is what polarized sunglasses exploit." },
      { q: "Immersion oil at 1.518 against water at 1.33. What is the critical angle, in degrees?", answer: 61.2, unit: "°", tol: 0.2, how: "arcsin(1.33/1.518) = 61.19°. A TIRF objective must reach beyond this, so it needs NA > 1.33 at minimum, and in practice 1.45 to 1.49 to leave room." },
      { q: "Unpolarized light through three polarisers at 0°, 45° and 90°. What fraction gets through?", answer: 12.5, unit: "%", tol: 0.2, how: "½ × cos²(45°) × cos²(45°) = ½ × ½ × ½ = ⅛ = 12.5 %. Removing the middle polariser gives zero: a projection is not a filter." }],
    cases: [{ title: "a TIRF image that is not TIRF", story: "Your TIRF images show structures deep inside the cell, not just at the coverslip. The objective is NA 1.49, the oil is the right one, and the laser is coupled into the back focal plane off-axis as it should be.",
      q: "Give two things that could put you below the critical angle, and the quick test for each.",
      a: "First, the beam may not be far enough off-axis at the back focal plane: the incidence angle is set by how far from the centre the focused spot sits, so a small error there drops you below 61° and gives oblique illumination rather than TIRF. The test is to look at the back reflection: in true TIRF a beam comes straight back out of the objective, and below critical it does not. Second, the medium may not be n = 1.33: a dense cytoplasm or a mounting medium with a higher index raises the critical angle, and if n₂ exceeds what the objective can reach there is no TIRF to be had. The test is to image a known thin sample, or to measure the depth by moving the beam further off-axis and watching whether the signal sharpens as the formula says it should.", cite: "The critical angle and the depth formula are checked in Builders/tests/test_ofund.js; the alignment procedure is On the table 2." }],
    words: [["Why does an unpolarized beam always lose exactly half at the first polariser?", "Because unpolarized light is an even mixture of all polarization directions, and a polariser passes cos²θ of each. Averaging cos²θ over all angles gives ½, whatever angle the polariser is set to — which is why rotating a single polariser in room light changes nothing."],
      ["What is the evanescent field, and what single thing can you change to make it shallower?", "Beyond the critical angle no energy is transmitted, but the field does not vanish abruptly at the boundary: it penetrates as a non-propagating wave whose amplitude decays exponentially with depth. The only handle is the incidence angle: the further past critical you go, the shorter the decay length, from a few hundred nanometres just past critical down to around 60 to 80 nm at steep angles."]],
    next: "Next: <b>Fundamentals 7</b>, where the light in a fluorescence microscope actually comes from."
  });

  // ---------------------------------------------------------------- f7
  OL.theory({ id: "f7", refs: ["openstax_university_physics_3.txt", "mockl2019.txt"], group: "Fundamentals", title: "Fundamentals 7: fluorescence",
    sub: "the Jablonski diagram, lifetime and quantum yield, saturation and bleaching",
    blurb: "A dye absorbs a photon, loses a little energy, and emits a redder one a few nanoseconds later. Those few nanoseconds set a hard ceiling on how fast it can work, and that ceiling is the reason single-molecule imaging is a photon-budget problem.",
    refs: [UP, MO],
    lead: ["A fluorophore absorbs a photon, relaxes within the excited state, and then emits from the lowest excited level, which is why the emitted photon is always redder than the absorbed one.",
      "The time it waits before emitting is the fluorescence lifetime, typically one to five nanoseconds, and it sets a maximum emission rate that no amount of laser power can exceed.",
      "Everything you have to manage in a single-molecule experiment — brightness, saturation, bleaching, blinking — falls out of the competition between a handful of rates."],
    source: "Sources: OpenStax University Physics Volume 3 and Möckl, Lamb and Bräuchle 2019, quoted word for word.",
    sections: [
      { h: "Lifetime and quantum yield are two views of the same competition",
        p: ["An excited molecule can get back down radiatively, at rate kᵣ, or non-radiatively, at rate kₙᵣ, and those two compete.",
          "The lifetime is τ = 1/(kᵣ + kₙᵣ) — how long it waits before doing either — and the quantum yield is Φ = kᵣ/(kᵣ + kₙᵣ) — the fraction of the time it chooses to emit.",
          "So a quencher that opens a new non-radiative channel shortens the lifetime and lowers the yield together, in exactly the same proportion. That is why fluorescence lifetime imaging reports on the environment at all, and it is the physics behind the MIET measurement in build 9."],
        demo: { title: "Turn the rates and watch the lifetime and the yield", lead: "Set the radiative and non-radiative rates. The decay curve is what a lifetime measurement records.",
          h: 330, w: 900,
          state: { kr: 0.25, knr: 0.25 },
          controls: (S, redraw) => {
            const sl = (lab, lo, hi, st, key, o) => { const e = OL.slider(lab, lo, hi, st, S[key], v => { S[key] = v; redraw(); }, o || {}); e.sync = X => e.set(X[key]); return e; };
            return [sl("radiative rate kᵣ (per ns)", 0.02, 2, 0.01, "kr", { log: true }), sl("non-radiative rate kₙᵣ (per ns)", 0.001, 5, 0.001, "knr", { log: true }),
              OL.h("button", { class: "btn", onclick: () => { S.kr = 0.25; S.knr = 0.001; redraw(); } }, "↺ a very good dye"),
              OL.h("button", { class: "btn", onclick: () => { S.kr = 0.25; S.knr = 2; redraw(); } }, "↺ a strongly quenched dye")];
          },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const tau = OF.lifetime(S.kr, S.knr), qy = OF.quantumYield(S.kr, S.knr);
            // the Jablonski diagram
            const jx = 60, S0 = 250, S1 = 90;
            c.strokeStyle = "#0f172a"; c.lineWidth = 3;
            c.beginPath(); c.moveTo(jx, S0); c.lineTo(jx + 150, S0); c.stroke();
            c.beginPath(); c.moveTo(jx, S1); c.lineTo(jx + 150, S1); c.stroke();
            c.fillStyle = "#334155"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("S₀", jx - 24, S0 + 5); c.fillText("S₁", jx - 24, S1 + 5);
            for (let i = 1; i <= 3; i++) { c.strokeStyle = "#cbd5e1"; c.lineWidth = 1;
              c.beginPath(); c.moveTo(jx, S1 - i * 11); c.lineTo(jx + 150, S1 - i * 11); c.stroke();
              c.beginPath(); c.moveTo(jx, S0 - i * 11); c.lineTo(jx + 150, S0 - i * 11); c.stroke(); }
            const arrow = (x, y1, y2, col, w, lab) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y1); c.lineTo(x, y2); c.stroke();
              const d = Math.sign(y2 - y1); c.fillStyle = col; c.beginPath(); c.moveTo(x, y2); c.lineTo(x - 5, y2 - 9 * d); c.lineTo(x + 5, y2 - 9 * d); c.closePath(); c.fill();
              if (lab) { c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(lab, x, y2 + (d > 0 ? 16 : -14)); } };
            arrow(jx + 25, S0, S1 - 22, "#1d4ed8", 2.5, "absorb");
            c.strokeStyle = "#94a3b8"; c.setLineDash([2, 2]); c.lineWidth = 2;
            c.beginPath(); c.moveTo(jx + 25, S1 - 22); c.lineTo(jx + 60, S1); c.stroke(); c.setLineDash([]);
            c.fillStyle = "#64748b"; c.font = "10px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("relaxes first", jx + 30, S1 - 26);
            arrow(jx + 80, S1, S0 - 22, "#15803d", Math.max(1.2, 5 * qy), "emit kᵣ");
            arrow(jx + 125, S1, S0 - 22, "#b91c1c", Math.max(1.2, 5 * (1 - qy)), "kₙᵣ");
            // the decay curve
            const px = 300, pw = W - px - 230, py = 50, ph = 180;
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(px, py, pw, ph);
            const tmax = 20;
            const X = t => px + t / tmax * pw, Y = v => py + ph - v * ph;
            c.strokeStyle = "#15803d"; c.lineWidth = 2.4; c.beginPath();
            for (let t = 0; t <= tmax; t += 0.05) { const y = Y(Math.exp(-t / tau)); t === 0 ? c.moveTo(X(t), y) : c.lineTo(X(t), y); } c.stroke();
            c.setLineDash([4, 4]); c.strokeStyle = "#94a3b8"; c.beginPath(); c.moveTo(px, Y(1 / Math.E)); c.lineTo(px + pw, Y(1 / Math.E)); c.stroke();
            c.beginPath(); c.moveTo(X(tau), py); c.lineTo(X(tau), py + ph); c.stroke(); c.setLineDash([]);
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("1/e", px + 4, Y(1 / Math.E) - 5);
            c.textAlign = "center"; c.fillText("time after excitation (ns)", px + pw / 2, py + ph + 20);
            c.fillStyle = "#15803d"; c.textAlign = "left"; c.fillText("the decay a lifetime measurement records", px + 8, py + 16);
            const qx = px + pw + 16; c.textAlign = "left";
            c.fillStyle = "#0f172a"; c.font = "bold 12.5px -apple-system, sans-serif"; c.fillText("lifetime", qx, py + 14);
            c.fillStyle = "#15803d"; c.font = "bold 20px -apple-system, sans-serif"; c.fillText(tau.toFixed(2) + " ns", qx, py + 42);
            c.fillStyle = "#0f172a"; c.font = "bold 12.5px -apple-system, sans-serif"; c.fillText("quantum yield", qx, py + 76);
            c.fillStyle = "#1d4ed8"; c.font = "bold 20px -apple-system, sans-serif"; c.fillText(qy.toFixed(3), qx, py + 104);
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif";
            c.fillText("both fall together when a", qx, py + 132);
            c.fillText("quencher is added: that is", qx, py + 146);
            c.fillText("what MIET measures", qx, py + 160);
            OL.ov.draw(c, px, H - 6, [{ tpl: "τ = 1/(kᵣ + kₙᵣ)", syms: {} }, { tpl: "Φ = kᵣ/(kᵣ + kₙᵣ)", syms: {} }, { tpl: "Φ = kᵣ τ", syms: {} }],
              { size: 13, title: "lifetime and yield", anchor: "bl", dark: true });
          },
          readout: S => "kᵣ = " + S.kr.toPrecision(2) + " and kₙᵣ = " + S.knr.toPrecision(2) + " per ns give a lifetime of <b>" +
            OF.lifetime(S.kr, S.knr).toFixed(2) + " ns</b> and a quantum yield of <b>" + OF.quantumYield(S.kr, S.knr).toFixed(3) +
            "</b>. Notice that Φ = kᵣτ exactly: measure the lifetime and you know the yield, provided kᵣ has not changed.",
          note: "A real dye also has intersystem crossing to a triplet state, which is where blinking and much of the bleaching come from; this two-channel picture is the minimum that gets the lifetime and yield right." },
        deriv: { title: "Why the emission rate saturates, and what the ceiling is",
          formula: "R<sub>max</sub> = Φ / (2τ)",
          where: [["τ", "the fluorescence lifetime, one to five nanoseconds for a typical dye"],
            ["Φ", "the quantum yield"], ["the 2", "because at saturation the molecule is excited only half the time"]],
          steps: ["A molecule can only emit from the excited state, and it can only be in one state at a time.",
            "Driving it harder raises the excitation rate kₑₓ, so the excited fraction is p = kₑₓτ/(1 + 2kₑₓτ).",
            "As kₑₓ → ∞ that fraction tends to ½, not 1: the molecule spends half its time up and half its time coming down.",
            "The emission rate is Φp/τ, so its ceiling is Φ/(2τ) — for a 4 ns dye with Φ = 1 that is 1.25×10⁸ photons per second, and no laser power raises it.",
            "This is why increasing the power past saturation only increases bleaching and background: the signal has stopped responding while the damage has not."],
          sim: { what: "drive the model emitter with an enormous excitation rate and read the emission rate", predicted: "exactly 1/(2τ) for Φ = 1", measured: "0.125 per ns for τ = 4 ns, which is 1/(2×4)", agree: true,
            why: "Checked in Builders/tests/test_ofund.js, together with the excited fraction tending to exactly ½." } },
        quotes: [{ src: "openstax_university_physics_3.txt", text: "In a different type of microscope, molecules within a specimen are made to emit light through a mechanism called fluorescence.", cite: "OpenStax University Physics 3" },
          { src: "mockl2019.txt", text: "Performing SR on these emitters enables visualization of single sugars in the glycocalyx at 10-20 nm precision in 2D and 3D.", cite: "Möckl et al. 2019" }] },

      { h: "The photon budget",
        p: ["A dye does not shine for ever: it bleaches, and the number of photons it emits before it does is the hard currency of every single-molecule experiment.",
          "If the yield is Φ and the probability of bleaching per excitation is Φᵇ, the expected number of photons is Φ/Φᵇ, which for a good dye with Φᵇ ≈ 10⁻⁶ is of order a million — though in practice, in a cell, far fewer.",
          "Combine that with the precision formula of <b>Fundamentals 5</b>: every nanometre of precision has to be bought with photons, and the exchange rate is quadratic, so the last factor of two is four times as expensive as the first."],
        box: { h: "How the fundamentals join up", p: ["<b>F2</b> gave you amplitudes and phase; <b>F3</b> turned that into the Airy spot; <b>F4</b> put lenses around it; <b>F5</b> turned the spot into a resolution limit and then showed how to sidestep it with photons; <b>F6</b> added the vector nature of light, with the critical angle that makes TIRF; and <b>F7</b> says where the photons come from and how many there are.",
          "That is the chain behind every build in this lab. The builds and the tables are these six pages applied to real hardware."] } }
    ],
    numbers: [{ q: "A dye has kᵣ = 0.2 per ns and kₙᵣ = 0.3 per ns. What is its lifetime, in nanoseconds?", answer: 2, unit: "ns", tol: 0.01, how: "τ = 1/(0.2 + 0.3) = 2 ns, and the quantum yield is 0.2/0.5 = 0.4. Measure either one and the other follows, since Φ = kᵣτ." },
      { q: "A dye with a 4 ns lifetime and a quantum yield of 1. What is the most it can emit, in photons per second?", answer: 1.25e8, unit: "photons/s", tol: 1e6, how: "Φ/(2τ) = 1/(8×10⁻⁹ s) = 1.25×10⁸ per second. Past saturation more power buys only bleaching, which is why confocal and STED systems are so careful about it." },
      { q: "Your spot is 120 nm wide and you want 5 nm precision. How many photons do you need?", answer: 576, unit: "photons", tol: 10, how: "(120/5)² = 576. A dye emitting a million photons before bleaching could in principle give 1 nm — which is why MINFLUX, which uses photons far more efficiently, gets there with hundreds." }],
    cases: [{ title: "more laser power, no more signal", story: "A student doubles the excitation power on a single-molecule sample and finds the photon count per molecule barely changes, while the molecules bleach in half the time.",
      q: "Explain what they have hit, and what they should change instead.",
      a: "They are at or past saturation. The emission rate cannot exceed Φ/(2τ) because the molecule can only emit from the excited state and spends at most half its time there, so doubling the power stops adding signal once kₑₓτ is of order one. Bleaching, however, scales with the number of excitation events and keeps rising, so the photon budget per molecule is spent faster for no gain. The things that do help are a longer integration time at the lower power, a brighter or more photostable dye, better collection efficiency, or an oxygen-scavenging buffer — all of which raise the total photons collected rather than the instantaneous rate.", cite: "The saturation ceiling is derived on this page and checked in Builders/tests/test_ofund.js." }],
    words: [["Why is the emitted photon always redder than the absorbed one?", "Because the molecule relaxes within the excited state before it emits, losing some energy to vibrations, and it usually lands on an excited vibrational level of the ground state as well. Both losses come out of the photon, so the emitted energy is lower and the wavelength longer — the Stokes shift."],
      ["Give the relation between quantum yield and lifetime, and say why it makes lifetime imaging useful.", "Φ = kᵣτ, so for a fixed radiative rate the yield and the lifetime are proportional. Anything in the environment that opens a non-radiative channel shortens the lifetime, and the lifetime can be measured without knowing the concentration or the illumination intensity — which is exactly what makes it a usable reporter, and what MIET exploits to turn a lifetime into a height."]],
    next: "That is the fundamentals chain. From here the builds put it on a bench: <b>Build 1</b> is F2 and F4, <b>Build 4</b> is F6, and the single-molecule builds are F5 and F7."
  });
})();
