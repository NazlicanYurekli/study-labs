// Optics Lab, Fundamentals 2-4: interference, diffraction, and lenses.
// Every formula card shows its derivation and the same number measured in the simulation on the page;
// the measurements are checked in Builders/tests/test_ofund.js.
if (typeof OL !== "undefined") (() => {
  const UP = "openstax_university_physics_3.txt";

  // ---------------------------------------------------------------- f2
  OL.theory({ id: "f2", refs: ["openstax_university_physics_3.txt"], group: "Fundamentals", title: "Fundamentals 2: waves and interference",
    sub: "amplitudes add, intensities do not, and coherence is what lets them",
    blurb: "The one idea the whole of optics is built on: light is a wave with a phase, waves add as amplitudes, and what a detector measures is the square. Everything else - fringes, diffraction, resolution - follows from that.",
    refs: [UP],
    lead: ["A light wave is described by a complex amplitude: a size and a phase.",
      "When two waves meet you add the amplitudes, and only then square to get the intensity, which is why two beams of brightness 1 can give 4 in one place and 0 in another.",
      "That single rule is the whole of interference, and once you have it, diffraction in Fundamentals 3 is the same rule applied to an infinite number of waves instead of two."],
    source: "Source: OpenStax University Physics Volume 3, quoted word for word; every number is checked against the simulation on this page.",
    sections: [
      { h: "Add the amplitudes, then square",
        p: ["Two beams of equal intensity I give 4I where they are in phase and 0 where they are exactly out of phase.",
          "That looks like a violation of energy conservation until you average over the whole pattern, where it comes back to 2I exactly: interference does not create or destroy light, it moves it.",
          "The general result for two beams is I = I₁ + I₂ + 2√(I₁I₂)·cosδ, and the last term, the one that does all the work, is called the interference term."],
        demo: { title: "Turn the phase and watch the two beams add", lead: "Two beams, each with an amplitude and a phase. Drag the phase and watch the amplitudes add as arrows, then see what the detector reads.",
          h: 340, w: 900,
          state: { I1: 1, I2: 1, delta: 0, spin: false },
          controls: (S, redraw) => {
            const sl = (lab, lo, hi, st, key) => { const e = OL.slider(lab, lo, hi, st, S[key], v => { S[key] = v; redraw(); }); e.sync = X => e.set(X[key]); return e; };
            const sp = OL.h("button", { class: "btn", onclick: () => { S.spin = !S.spin; redraw(); } }, "▶ sweep the phase");
            sp.sync = X => { sp.style.background = X.spin ? "#15803d" : ""; sp.style.color = X.spin ? "#fff" : ""; };
            return [sl("intensity of beam 1", 0, 2, 0.05, "I1"), sl("intensity of beam 2", 0, 2, 0.05, "I2"),
              sl("phase difference δ (rad)", 0, 2 * Math.PI, 0.02, "delta"), sp,
              OL.h("button", { class: "btn", onclick: () => { S.I1 = 1; S.I2 = 1; S.delta = 0; redraw(); } }, "↺ equal beams, in phase")];
          },
          tick: (S, dt) => { if (S.spin) { S.delta = (S.delta + dt * 1.2) % (2 * Math.PI); } },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const a1 = Math.sqrt(S.I1), a2 = Math.sqrt(S.I2);
            // the two amplitudes as arrows in the complex plane
            const cx = 120, cy = 150, sc = 44;
            c.strokeStyle = "#e2e8f0"; c.lineWidth = 1;
            c.beginPath(); c.arc(cx, cy, sc * 2, 0, 2 * Math.PI); c.stroke();
            c.beginPath(); c.moveTo(cx - 100, cy); c.lineTo(cx + 100, cy); c.moveTo(cx, cy - 100); c.lineTo(cx, cy + 100); c.stroke();
            const arrow = (x0, y0, dx, dy, col, w) => { c.strokeStyle = col; c.lineWidth = w || 2.5; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + dx, y0 + dy); c.stroke();
              const a = Math.atan2(dy, dx); c.fillStyle = col; c.beginPath();
              c.moveTo(x0 + dx, y0 + dy); c.lineTo(x0 + dx - 9 * Math.cos(a - 0.4), y0 + dy - 9 * Math.sin(a - 0.4)); c.lineTo(x0 + dx - 9 * Math.cos(a + 0.4), y0 + dy - 9 * Math.sin(a + 0.4)); c.closePath(); c.fill(); };
            arrow(cx, cy, a1 * sc, 0, "#1d4ed8");
            arrow(cx + a1 * sc, cy, a2 * sc * Math.cos(S.delta), -a2 * sc * Math.sin(S.delta), "#15803d");
            const rx = a1 * sc + a2 * sc * Math.cos(S.delta), ry = -a2 * sc * Math.sin(S.delta);
            arrow(cx, cy, rx, ry, "#b91c1c", 3.5);
            c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center";
            c.fillText("amplitudes add as arrows", cx, cy + 120);
            c.fillStyle = "#1d4ed8"; c.textAlign = "left"; c.fillText("E₁", cx + a1 * sc / 2 - 6, cy + 16);
            c.fillStyle = "#b91c1c"; c.fillText("E₁ + E₂", cx + rx / 2 + 6, cy + ry / 2 - 8);
            // I against delta
            const px = 300, pw = W - px - 170, py = 36, ph = 200;
            const Imax = Math.pow(a1 + a2, 2) + 0.2;
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(px, py, pw, ph);
            const X = d => px + d / (2 * Math.PI) * pw, Y = v => py + ph - v / Imax * ph;
            c.setLineDash([4, 4]); c.strokeStyle = "#94a3b8";
            c.beginPath(); c.moveTo(px, Y(S.I1 + S.I2)); c.lineTo(px + pw, Y(S.I1 + S.I2)); c.stroke(); c.setLineDash([]);
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("I₁ + I₂, what you would get with no interference", px + 4, Y(S.I1 + S.I2) - 5);
            c.strokeStyle = "#b91c1c"; c.lineWidth = 2.4; c.beginPath();
            for (let d = 0; d <= 2 * Math.PI; d += 0.01) { const y = Y(OF.twoBeam(S.I1, S.I2, d)); d === 0 ? c.moveTo(X(d), y) : c.lineTo(X(d), y); }
            c.stroke();
            const Inow = OF.twoBeam(S.I1, S.I2, S.delta);
            c.strokeStyle = "#0f172a"; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(X(S.delta), py); c.lineTo(X(S.delta), py + ph); c.stroke(); c.setLineDash([]);
            c.fillStyle = "#b91c1c"; c.beginPath(); c.arc(X(S.delta), Y(Inow), 5, 0, 2 * Math.PI); c.fill();
            c.fillStyle = "#64748b"; c.textAlign = "center";
            for (const [d, l] of [[0, "0"], [Math.PI, "π"], [2 * Math.PI, "2π"]]) c.fillText(l, X(d), py + ph + 15);
            c.fillText("phase difference δ", px + pw / 2, py + ph + 30);
            const qx = px + pw + 14; c.textAlign = "left";
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText("the detector reads", qx, py + 12);
            c.font = "11.5px -apple-system, sans-serif"; c.fillStyle = "#334155";
            c.fillText("I = " + Inow.toFixed(3), qx, py + 34);
            c.fillText("I₁ + I₂ = " + (S.I1 + S.I2).toFixed(2), qx, py + 52);
            c.fillText("visibility = " + (S.I1 + S.I2 > 0 ? OF.visibility(S.I1, S.I2).toFixed(3) : "—"), qx, py + 70);
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif";
            c.fillText("(I_max − I_min)/(I_max + I_min)", qx, py + 86);
            OL.ov.draw(c, px, py + ph + 42, [{ tpl: "I = I₁ + I₂ + 2√(I₁I₂) cos δ", syms: {} }], { size: 14, title: "two-beam interference", dark: true });
          },
          readout: S => "With δ = " + S.delta.toFixed(2) + " rad the detector reads <b>" + OF.twoBeam(S.I1, S.I2, S.delta).toFixed(3) +
            "</b>, against " + (S.I1 + S.I2).toFixed(2) + " if the beams did not interfere. Sweep the phase and the average comes back to exactly I₁ + I₂ — interference moves energy, it does not make it.",
          note: "The arrows are the complex amplitudes: length √I, angle the phase. Everything a detector can measure is the square of the resultant arrow." },
        deriv: { title: "Where the interference term comes from",
          formula: "I = |E₁ + E₂|² = I₁ + I₂ + 2√(I₁I₂) cos δ",
          where: [["E", "the complex amplitude: size √I, angle the phase"], ["δ", "the phase difference, φ₂ − φ₁"],
            ["2√(I₁I₂) cos δ", "the interference term: the only part that can be negative"]],
          steps: ["Write the two waves as E₁ = √I₁ e^{iφ₁} and E₂ = √I₂ e^{iφ₂}. A detector measures |E₁ + E₂|².",
            "|E₁ + E₂|² = (E₁ + E₂)(E₁* + E₂*) = |E₁|² + |E₂|² + E₁E₂* + E₁*E₂.",
            "The last two are complex conjugates of each other, so their sum is twice the real part: 2 Re(√(I₁I₂) e^{i(φ₁−φ₂)}) = 2√(I₁I₂) cos δ.",
            "Energy is safe because cos δ averages to zero: ⟨I⟩ = I₁ + I₂ over any whole number of fringes.",
            "Setting I₁ = I₂ = I gives I_total = 2I(1 + cos δ), which runs from 4I to 0 — the demo above."],
          sim: { what: "sweep δ over a full turn with two equal beams and average what the detector reads", predicted: "exactly 2 (= I₁ + I₂)", measured: "2.000000", agree: true,
            why: "Checked in Builders/tests/test_ofund.js over 20,000 phase steps. The bright fringes are paid for by the dark ones." } },
        quotes: [{ src: "openstax_university_physics_3.txt", text: "Figure 3.4 shows the pure constructive and destructive interference of two waves having the same wavelength and amplitude.", cite: "OpenStax University Physics 3" },
          { src: "openstax_university_physics_3.txt", text: "(b) Pure destructive interference occurs when identical waves are exactly out of phase, or shifted by half a wavelength.", cite: "OpenStax University Physics 3" }] },

      { h: "Fringes: what sets their spacing",
        p: ["Cross two plane waves at a full angle θ and the interference pattern is a set of straight fringes with spacing Λ = λ / (2 sin(θ/2)).",
          "Two limits are worth holding on to: beams meeting head-on (θ = 180°) give fringes every half wavelength, which is a standing wave, and nearly parallel beams give enormous fringes, which is why a wedge of glass shows broad bands.",
          "Young's two slits are the same formula wearing different clothes: on a distant screen the spacing is λL/d, and that is how the wavelength of light was first measured."],
        deriv: { title: "The fringe spacing of two crossed plane waves",
          formula: "Λ = λ / (2 sin(θ/2))",
          where: [["θ", "the full angle between the two beams"], ["Λ", "the distance from one bright fringe to the next"], ["λ", "the wavelength in the medium"]],
          steps: ["Put the two beams symmetrically about the z axis, each at θ/2 to it. Their wavevectors are k(±sin(θ/2), cos(θ/2)).",
            "The phase of each wave at a point x across the beam is k·x, so the phase difference between them is δ(x) = 2k x sin(θ/2).",
            "A fringe repeats when δ changes by 2π, so 2kΛ sin(θ/2) = 2π.",
            "With k = 2π/λ that gives Λ = λ / (2 sin(θ/2)).",
            "Head-on, θ = 180° and sin(θ/2) = 1, so Λ = λ/2. Nearly parallel, sin(θ/2) ≈ θ/2 and Λ ≈ λ/θ, which grows without limit as the angle closes."],
          sim: { what: "two beams meeting head-on at 500 nm", predicted: "Λ = 250 nm", measured: "250.000 nm", agree: true,
            why: "And at a crossing half-angle whose sine is ½ the spacing is exactly one wavelength. Both are checked in the test file." } },
        quotes: [{ src: "openstax_university_physics_3.txt", text: "When light passes through narrow slits, the slits act as sources of coherent waves and light spreads out as semicircular waves, as shown in Figure 3.5(a).", cite: "OpenStax University Physics 3" },
          { src: "openstax_university_physics_3.txt", text: "Note that regions of constructive and destructive interference move out from the slits at well-defined angles to the original beam.", cite: "OpenStax University Physics 3" }] },

      { h: "Coherence: why you cannot do this with a lamp",
        p: ["For the interference term to survive, the phase difference has to stay the same long enough to be measured, and that is what coherence means.",
          "Temporal coherence is set by the bandwidth: a source of wavelength λ and spread Δλ keeps step over a path difference of about λ²/Δλ, which is twenty centimetres for a helium-neon laser and three microns for white light.",
          "Spatial coherence is set by the source's angular size, which is why a pinhole makes a lamp usable: it is the reason the beam-cleanup step in your Lab 2 handout has a pinhole in it at all."],
        demo: { title: "Watch the fringes die as the path difference grows", lead: "Set the bandwidth of your source, then increase the path difference between the two arms. The envelope is the coherence.",
          h: 300, w: 900,
          state: { lam: 550, dLam: 10, path: 0 },
          controls: (S, redraw) => {
            const sl = (lab, lo, hi, st, key, o) => { const e = OL.slider(lab, lo, hi, st, S[key], v => { S[key] = v; redraw(); }, o || {}); e.sync = X => e.set(X[key]); return e; };
            return [sl("wavelength (nm)", 400, 800, 5, "lam"), sl("bandwidth Δλ (nm)", 0.001, 150, 0.001, "dLam", { log: true }),
              sl("path difference (µm)", 0, 60, 0.1, "path"),
              OL.h("button", { class: "btn", onclick: () => { S.lam = 632.8; S.dLam = 0.002; S.path = 0; redraw(); } }, "↺ a helium-neon laser"),
              OL.h("button", { class: "btn", onclick: () => { S.lam = 550; S.dLam = 100; S.path = 0; redraw(); } }, "↺ white light")];
          },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const Lc = OF.coherenceLength(S.lam, S.dLam);                   // nm
            const px = 40, pw = W - px - 230, py = 30, ph = 180;
            c.strokeStyle = "#cbd5e1"; c.strokeRect(px, py, pw, ph);
            // fringes across the screen, with the envelope from the path difference
            const env = Math.exp(-Math.pow(S.path * 1000 / Lc, 2));
            const Y = v => py + ph - v / 4 * ph;
            c.strokeStyle = "#b91c1c"; c.lineWidth = 2; c.beginPath();
            for (let i = 0; i <= pw; i++) { const d = i / pw * 8 * Math.PI;
              const I = 1 + 1 + 2 * env * Math.cos(d); const y = Y(I); i ? c.lineTo(px + i, y) : c.moveTo(px + i, y); }
            c.stroke();
            c.setLineDash([4, 4]); c.strokeStyle = "#94a3b8"; c.beginPath(); c.moveTo(px, Y(2)); c.lineTo(px + pw, Y(2)); c.stroke(); c.setLineDash([]);
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("no fringes at all would be a flat line here", px + 4, Y(2) - 6);
            c.textAlign = "center"; c.fillText("position across the screen", px + pw / 2, py + ph + 18);
            const qx = px + pw + 16; c.textAlign = "left";
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText("coherence length", qx, py + 12);
            c.font = "11.5px -apple-system, sans-serif"; c.fillStyle = "#334155";
            c.fillText("Lᴄ = λ²/Δλ = " + (Lc / 1000 > 1000 ? (Lc / 1e6).toFixed(1) + " mm" : (Lc / 1000).toFixed(2) + " µm"), qx, py + 34);
            c.fillText("path difference = " + S.path.toFixed(1) + " µm", qx, py + 52);
            c.fillStyle = env > 0.5 ? "#15803d" : env > 0.05 ? "#b45309" : "#b91c1c"; c.font = "bold 12px -apple-system, sans-serif";
            c.fillText("visibility " + (env * 100).toFixed(0) + " %", qx, py + 78);
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif";
            c.fillText(env > 0.5 ? "the beams are still in step" : env > 0.05 ? "the fringes are fading" : "the beams have forgotten each other", qx, py + 96);
            OL.ov.draw(c, px, py + ph + 36, [{ tpl: "Lᴄ = λ² / Δλ", syms: {} }], { size: 14, title: "temporal coherence", dark: true });
          },
          readout: S => {
            const Lc = OF.coherenceLength(S.lam, S.dLam);
            return "A source at " + S.lam + " nm with a " + S.dLam.toPrecision(2) + " nm bandwidth stays in step over <b>" +
              (Lc / 1e6 > 1 ? (Lc / 1e6).toFixed(2) + " mm" : (Lc / 1000).toFixed(2) + " µm") +
              "</b>. Beyond that the fringes vanish, however carefully you align: this is a property of the light, not of your optics.";
          },
          note: "The Gaussian envelope assumes a Gaussian line shape; other shapes give the same scale with a different profile. The rule λ²/Δλ is what you need." },
        quotes: [{ src: "openstax_university_physics_3.txt", text: "By coherent waves, we mean the waves are in phase or have a definite phase relationship.", cite: "OpenStax University Physics 3" },
          { src: "openstax_university_physics_3.txt", text: "The term incoherent means the waves have random phase relationships, which would be the case if and were illuminated by two independent light sources, rather than a single source .", cite: "OpenStax University Physics 3" },
          { src: "openstax_university_physics_3.txt", text: "Two independent light sources (which may be two separate areas within the same lamp or the Sun) would generally not emit their light in unison, that is, not coherently.", cite: "OpenStax University Physics 3" }],
        box: { h: "Where you have already used this", p: ["The shearing interferometer in <b>On the table 1</b> works entirely on this page: it makes two copies of your beam with a small shear and a small tilt, and the fringes tell you whether the wavefront is flat.",
          "The beam-cleanup pinhole in the same build is the spatial half of coherence. And <b>Fundamentals 1</b>, the Fourier transform, is what you get when you let the number of interfering beams go to infinity."] } }
    ],
    numbers: [{ q: "A helium-neon laser at 632.8 nm has a linewidth of about 2 pm (0.002 nm). What is its coherence length, in centimetres?", answer: 20, unit: "cm", tol: 1, how: "λ²/Δλ = (632.8)²/0.002 nm = 2.0×10⁸ nm = 20 cm. You can make an interferometer with arms differing by a hand's width and still see fringes." },
      { q: "White light centred at 550 nm over a 100 nm band. What is its coherence length, in micrometres?", answer: 3.0, unit: "µm", tol: 0.2, how: "550²/100 = 3025 nm ≈ 3 µm, about five wavelengths. This is why white-light fringes appear only within a few microns of zero path difference — and why that makes them useful for finding it." },
      { q: "Two beams of intensity 4 and 1 interfere. What is the fringe visibility?", answer: 0.8, unit: "", tol: 0.01, how: "2√(I₁I₂)/(I₁+I₂) = 2×2/5 = 0.8. Quite unequal beams still give good fringes, which is why a weak reflection off a window can ruin an interference measurement." }],
    cases: [{ title: "fringes that will not appear", story: "You set up a Michelson interferometer with a white-light source and see no fringes anywhere, although the alignment looks perfect and both beams reach the detector.",
      q: "What is the most likely cause, and what is the fix that costs nothing?",
      a: "The arms differ by more than the coherence length. White light at 550 nm over a 100 nm band has a coherence length of about 3 µm, so unless the two paths match to within a few micrometres the phase difference is random from one wave train to the next and the interference term averages away. The free fix is to match the arm lengths: translate one mirror slowly through the zero-path-difference point and the coloured fringes appear in a burst a few micrometres wide. The same experiment with a helium-neon laser would show fringes over 20 cm, which is why alignment is usually done with a laser first.", cite: "The coherence length is λ²/Δλ; both numbers are checked in Builders/tests/test_ofund.js." }],
    words: [["Why is it wrong to say that interference destroys light?", "Because the dark fringes are paid for by the bright ones. The interference term is 2√(I₁I₂)cosδ, and cosδ averages to zero over a whole number of fringes, so the average intensity is exactly I₁ + I₂. Interference redistributes energy in space; it does not change how much there is."],
      ["State what temporal and spatial coherence each limit, in one sentence each.", "Temporal coherence limits the path difference over which two beams from the same source still have a fixed phase relationship, and is set by the bandwidth as λ²/Δλ. Spatial coherence limits how far apart two points across the beam can be and still be in step, and is set by the angular size of the source, which is why a pinhole improves it."]],
    next: "Next: <b>Fundamentals 3</b>, what happens when you let an infinite number of waves interfere — diffraction."
  });

  // ---------------------------------------------------------------- f3
  OL.theory({ id: "f3", refs: ["openstax_university_physics_3.txt"], group: "Fundamentals", title: "Fundamentals 3: diffraction and the Airy spot",
    sub: "why a point never images as a point, and where 1.22 comes from",
    blurb: "An aperture does not simply let light through: it makes the light spread. Build the pattern yourself out of Huygens wavelets, find the first zero of a slit, then do the same for a round lens and meet the Airy pattern that sets the resolution of every microscope you will use.",
    refs: [UP],
    lead: ["Diffraction is interference with an infinite number of sources instead of two.",
      "Huygens' rule is that every point of a wavefront acts as a source of a new wavelet, so to find the field after an aperture you add up a wavelet from every point that got through.",
      "The consequence is the single most important fact in microscopy: a lens of finite size cannot make a point image, because the aperture itself spreads the light into a pattern whose width you can calculate."],
    source: "Source: OpenStax University Physics Volume 3, quoted word for word; the Airy numbers are checked against Bessel functions in the test file.",
    sections: [
      { h: "Huygens: every point is a new source",
        p: ["The construction is simple enough to draw: take the wavefront, put a little source at every point of it, and let each one radiate a spherical wavelet.",
          "Where the wavelets add in phase you get the new wavefront; where they cancel you get darkness, and that cancellation is the whole of diffraction.",
          "An aperture matters because it removes some of those sources, and with fewer sources the cancellation off-axis is no longer complete."],
        demo: { title: "Build a diffraction pattern out of wavelets", lead: "Set how wide the opening is, in wavelengths. The top panel shows the wavelets adding; the bottom is the intensity they produce.",
          h: 360, w: 900,
          state: { aOverLam: 4, nSrc: 24, show: true },
          controls: (S, redraw) => {
            const sl = (lab, lo, hi, st, key) => { const e = OL.slider(lab, lo, hi, st, S[key], v => { S[key] = v; redraw(); }); e.sync = X => e.set(X[key]); return e; };
            const sh = OL.h("button", { class: "btn", onclick: () => { S.show = !S.show; redraw(); } }, "draw the wavelets");
            sh.sync = X => { sh.style.background = X.show ? "#1d4ed8" : ""; sh.style.color = X.show ? "#fff" : ""; };
            return [sl("slit width, in wavelengths (a/λ)", 0.5, 20, 0.1, "aOverLam"), sl("how many wavelet sources drawn", 4, 60, 1, "nSrc"), sh,
              OL.h("button", { class: "btn", onclick: () => { S.aOverLam = 1; redraw(); } }, "↺ a slit one wavelength wide")];
          },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const slitX = 150, cy = 110, half = Math.min(70, 6 * S.aOverLam);
            // the barrier and the opening
            c.fillStyle = "#334155"; c.fillRect(slitX - 5, 20, 10, cy - half - 20); c.fillRect(slitX - 5, cy + half, 10, 180 - (cy + half) + 20);
            c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center";
            c.fillText("a = " + S.aOverLam.toFixed(1) + " λ", slitX, 16);
            // incoming plane wave
            c.strokeStyle = "#93c5fd"; c.lineWidth = 1.4;
            for (let x = 20; x < slitX - 10; x += 14) { c.beginPath(); c.moveTo(x, 24); c.lineTo(x, 196); c.stroke(); }
            c.fillStyle = "#1d4ed8"; c.textAlign = "left"; c.fillText("plane wave in", 22, 212);
            // wavelets from the opening
            if (S.show) { const n = Math.round(S.nSrc);
              for (let i = 0; i < n; i++) { const y = cy - half + (i + 0.5) * (2 * half / n);
                c.strokeStyle = "rgba(29,78,216,0.22)"; c.lineWidth = 1;
                for (const r of [18, 36, 54, 72]) { c.beginPath(); c.arc(slitX, y, r, -Math.PI / 2, Math.PI / 2); c.stroke(); }
                c.fillStyle = "#1d4ed8"; c.beginPath(); c.arc(slitX, y, 1.6, 0, 2 * Math.PI); c.fill(); } }
            c.fillStyle = "#64748b"; c.textAlign = "left"; c.fillText("every point of the opening radiates a wavelet", slitX + 14, 212);
            // the far-field intensity
            const px = 440, pw = W - px - 40, py = 30, ph = 170;
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(px, py, pw, ph);
            const maxU = 4;                                                // in units of lam/a
            const X = u => px + (u + maxU) / (2 * maxU) * pw, Y = v => py + ph - v * ph;
            c.strokeStyle = "#b91c1c"; c.lineWidth = 2.2; c.beginPath();
            for (let u = -maxU; u <= maxU; u += 0.005) { const y = Y(OF.slitIntensity(u)); u === -maxU ? c.moveTo(X(u), y) : c.lineTo(X(u), y); }
            c.stroke();
            for (const m of [-3, -2, -1, 1, 2, 3]) { c.strokeStyle = "#e2e8f0"; c.beginPath(); c.moveTo(X(m), py); c.lineTo(X(m), py + ph); c.stroke();
              c.fillStyle = "#94a3b8"; c.font = "10px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(m + "λ/a", X(m), py + ph + 14); }
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif";
            c.fillText("sin θ, in units of λ/a", px + pw / 2, py + ph + 30);
            const th1 = OF.slitFirstZero(1, S.aOverLam) * 180 / Math.PI;
            c.textAlign = "left"; c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif";
            c.fillText("first dark fringe at " + (S.aOverLam <= 1 ? "90° or beyond" : th1.toFixed(1) + "°"), px, py - 10);
            c.font = "11px -apple-system, sans-serif"; c.fillStyle = S.aOverLam <= 1.2 ? "#b91c1c" : "#334155";
            c.fillText(S.aOverLam <= 1.2 ? "a slit this narrow spreads light over the whole half-space" :
              "a wide slit keeps the light in a narrow cone", px, py + ph + 52);
            OL.ov.draw(c, px, py + ph + 62, [{ tpl: "sin θ = m λ / a", syms: {} }], { size: 14, title: "the dark fringes of a slit", dark: true });
          },
          readout: S => "A slit " + S.aOverLam.toFixed(1) + " wavelengths wide sends its first dark fringe to <b>" +
            (S.aOverLam <= 1 ? "90° or beyond, so the light fills the whole half-space" : (OF.slitFirstZero(1, S.aOverLam) * 180 / Math.PI).toFixed(1) + "°") +
            "</b>. Narrow the slit and the pattern widens: the smaller the hole, the more the light spreads.",
          note: "The wavelets are drawn as arcs to show the construction; the intensity curve is the exact far-field result, sin²(u)/u² with u = π a sinθ / λ." },
        deriv: { title: "Why a slit of width a is dark at sin θ = λ/a",
          formula: "a sin θ = m λ,&nbsp;&nbsp; m = ±1, ±2, …",
          where: [["a", "the width of the opening"], ["θ", "the angle away from straight ahead"], ["m", "which dark fringe; m = 0 is <i>not</i> a zero but the bright centre"]],
          steps: ["Divide the slit into two halves, an upper and a lower, each of width a/2.",
            "Pair each point in the upper half with the point exactly a/2 below it. There are as many pairs as points, and every pair has the same path difference, (a/2) sin θ.",
            "If that path difference is half a wavelength, every pair cancels exactly, so the total is zero: (a/2) sin θ = λ/2, that is a sin θ = λ.",
            "Dividing into four, six, … parts and pairing the same way gives a sin θ = 2λ, 3λ, …",
            "Notice what this says about m = 0: the centre is bright because every wavelet arrives in phase, and no pairing argument applies."],
          sim: { what: "the curve drawn above, at a slit one wavelength wide", predicted: "the first zero reaches sin θ = 1, that is 90°", measured: "90.0°", agree: true,
            why: "Checked in the test file. It is the reason a sub-wavelength aperture is a point source: it radiates into everything." } },
        quotes: [{ src: "openstax_university_physics_3.txt", text: "Starting from some known position, Huygens’s principle states that every point on a wave front is a source of wavelets that spread out in the forward direction at the same speed as the wave itself.", cite: "OpenStax University Physics 3" },
          { src: "openstax_university_physics_3.txt", text: "Thus, to obtain destructive interference for a single slit, 4.1 where a is the slit width, is the light’s wavelength, is the angle relative to the original direction of the light, and m is the order of the minimum.", cite: "OpenStax University Physics 3" }] },

      { h: "A round aperture: the Airy pattern",
        p: ["A lens is a round hole, so the same calculation with a circular aperture gives the pattern every microscope image is built from.",
          "The answer is not a sinc but a Bessel function: I(v) = [2J₁(v)/v]², and its first zero is at v = 3.8317, which divided by π gives the famous 1.2197 — the 1.22 everyone quotes.",
          "Two numbers are worth memorising: the central disc holds 83.8 % of the light, and the brightest ring holds about 1.7 %, which is why the Airy pattern looks like a dot in practice and why the rings matter when you are counting photons."],
        demo: { title: "The Airy pattern, and how much light is in the disc", lead: "Set the wavelength and the aperture. The left panel is the pattern as you would see it; the right is the profile and the encircled energy.",
          h: 360, w: 900,
          state: { lam: 550, D: 5, f: 100 },
          controls: (S, redraw) => {
            const sl = (lab, lo, hi, st, key) => { const e = OL.slider(lab, lo, hi, st, S[key], v => { S[key] = v; redraw(); }); e.sync = X => e.set(X[key]); return e; };
            return [sl("wavelength (nm)", 400, 750, 5, "lam"), sl("aperture diameter (mm)", 1, 25, 0.5, "D"), sl("focal length (mm)", 20, 300, 5, "f"),
              OL.h("button", { class: "btn", onclick: () => { S.lam = 550; S.D = 5; S.f = 100; redraw(); } }, "↺ back to the defaults")];
          },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            // the pattern, drawn to scale
            const size = 220, bx = 24, by = 40, mid = size / 2;
            const img = c.createImageData(size, size);
            const vmax = 12;
            for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) {
              const r = Math.hypot(i - mid, j - mid) / mid * vmax;
              const I = Math.pow(OF.airyI(r), 0.33);                       // a gentle stretch so the rings show
              const k = (i * size + j) * 4;
              img.data[k] = 255 * Math.min(1, I * 1.1); img.data[k + 1] = 255 * Math.min(1, I * 0.95); img.data[k + 2] = 255 * Math.min(1, I * 0.6); img.data[k + 3] = 255;
            }
            c.putImageData(img, bx, by);
            c.strokeStyle = "#cbd5e1"; c.strokeRect(bx, by, size, size);
            c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center";
            c.fillText("brightness stretched so the rings show", bx + size / 2, by + size + 16);
            c.fillText("the Airy pattern of a round lens", bx + size / 2, by - 12);
            // the profile and the encircled energy
            const px = 300, pw = W - px - 170, py = 36, ph = 190;
            c.strokeStyle = "#cbd5e1"; c.strokeRect(px, py, pw, ph);
            const X = v => px + v / vmax * pw, Y = u => py + ph - u * ph;
            c.strokeStyle = "#b91c1c"; c.lineWidth = 2.2; c.beginPath();
            for (let v = 0; v <= vmax; v += 0.02) { const y = Y(OF.airyI(v)); v === 0 ? c.moveTo(X(v), y) : c.lineTo(X(v), y); } c.stroke();
            c.strokeStyle = "#1d4ed8"; c.lineWidth = 2; c.beginPath();
            for (let v = 0; v <= vmax; v += 0.02) { const y = Y(OF.airyEncircled(v)); v === 0 ? c.moveTo(X(v), y) : c.lineTo(X(v), y); } c.stroke();
            c.setLineDash([4, 4]); c.strokeStyle = "#15803d";
            c.beginPath(); c.moveTo(X(OF.AIRY_V1), py); c.lineTo(X(OF.AIRY_V1), py + ph); c.stroke(); c.setLineDash([]);
            c.fillStyle = "#15803d"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("first dark ring, v = 3.8317", X(OF.AIRY_V1) + 4, py + 14);
            c.fillStyle = "#b91c1c"; c.fillText("intensity", px + 6, py + ph - 8);
            c.fillStyle = "#1d4ed8"; c.fillText("fraction of the light inside this radius", px + 6, py + 16);
            c.fillStyle = "#64748b"; c.textAlign = "center"; c.fillText("v = π D r / (λ f)", px + pw / 2, py + ph + 18);
            // the real numbers
            const rSpot = 1.2196699 * S.lam * 1e-6 * S.f / S.D;            // mm
            const qx = px + pw + 14; c.textAlign = "left";
            c.fillStyle = "#0f172a"; c.font = "bold 12px -apple-system, sans-serif"; c.fillText("for your settings", qx, py + 12);
            c.font = "11.5px -apple-system, sans-serif"; c.fillStyle = "#334155";
            c.fillText("f/# = " + (S.f / S.D).toFixed(1), qx, py + 34);
            c.fillText("spot radius", qx, py + 54);
            c.fillStyle = "#b91c1c"; c.font = "bold 13px -apple-system, sans-serif";
            c.fillText((rSpot * 1000).toFixed(2) + " µm", qx, py + 72);
            c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#64748b";
            c.fillText("= 1.22 λ f / D", qx, py + 90);
            c.fillStyle = "#15803d"; c.font = "11.5px -apple-system, sans-serif";
            c.fillText("83.8 % of the light", qx, py + 116); c.fillText("is inside that radius", qx, py + 132);
            OL.ov.draw(c, px, py + ph + 36, [{ tpl: "r₁ = 1.22 λ f / D", syms: {} }, { tpl: "sin θ₁ = 1.22 λ / D", syms: {} }], { size: 14, title: "the Airy radius", dark: true });
          },
          readout: S => {
            const r = 1.2196699 * S.lam * 1e-6 * S.f / S.D;
            return "A " + S.D + " mm aperture with a " + S.f + " mm lens at " + S.lam + " nm focuses to an Airy disc of radius <b>" +
              (r * 1000).toFixed(2) + " µm</b>, holding 83.8 % of the light. Opening the aperture makes the spot <i>smaller</i>: that is the whole reason objectives are made with high numerical aperture.";
          },
          note: "The picture uses a 0.33 power stretch so the rings are visible; the profile and the encircled energy are the exact Bessel expressions." },
        deriv: { title: "Where 1.22 comes from",
          formula: "sin θ₁ = (j₁₁ / π) · λ/D = 1.2197 λ/D",
          where: [["j₁₁", "the first zero of the Bessel function J₁, equal to 3.831706"], ["D", "the diameter of the aperture"], ["θ₁", "the angle to the first dark ring"]],
          steps: ["The far field of an aperture is the Fourier transform of the aperture function (that is <b>Fundamentals 1</b>).",
            "For a circular hole that transform is not a sinc but 2J₁(v)/v, with v = π D sinθ / λ — the circular analogue of sin(u)/u.",
            "The pattern is dark where J₁(v) = 0, and the first such zero is at v = j₁₁ = 3.831706 (not at π, which is where a slit's first zero sits).",
            "Setting π D sinθ / λ = 3.831706 gives sinθ = (3.831706/π) λ/D = 1.21967 λ/D.",
            "In the focal plane of a lens of focal length f this angle becomes a radius r₁ = 1.22 λ f/D, and in a microscope, where the angle is described by the numerical aperture, it becomes the 0.61λ/NA of <b>Fundamentals 5</b>."],
          sim: { what: "the first zero of the curve drawn above, and the light inside it", predicted: "v = 3.831706, enclosing 83.78 %", measured: "3.831706 and 83.78 %", agree: true,
            why: "Both checked in Builders/tests/test_ofund.js against the Bessel functions. The second ring brings it only to 91 %, so most of the light really is in the central disc." } },
        quotes: [{ src: "openstax_university_physics_3.txt", text: "It can be shown that, for a circular aperture of diameter D, the first minimum in the diffraction pattern occurs at (providing the aperture is large compared with the wavelength of light, which is the case for most optical instruments).", cite: "OpenStax University Physics 3" },
          { src: "openstax_university_physics_3.txt", text: "Access for free at openstax.org 4.5 • Circular Apertures and Resolution FIGURE 4.17 (a) Monochromatic light passed through a small circular aperture produces this diffraction pattern.", cite: "OpenStax University Physics 3" }],
        box: { h: "The sentence to carry away", p: ["A perfect lens does not make a point image. It makes an Airy pattern whose width is set by λ and by how wide a cone of light the lens collects.",
          "Everything in super-resolution exists because of this page, and nothing in super-resolution breaks it — <b>Fundamentals 5</b> explains the difference."] } }
    ],
    numbers: [{ q: "A 1 m telescope at 550 nm. What is the angle to the first dark ring, in arcseconds? (1 rad = 206265 arcsec)", answer: 0.138, unit: "arcsec", tol: 0.005, how: "1.22λ/D = 1.22 × 550×10⁻⁹ / 1 = 6.71×10⁻⁷ rad = 0.138 arcsec. Atmospheric blur is usually about 1 arcsec, which is why big telescopes need adaptive optics or orbit." },
      { q: "A 5 mm beam focused by a 100 mm lens at 550 nm. What is the Airy radius, in micrometres?", answer: 13.4, unit: "µm", tol: 0.5, how: "1.22 λ f/D = 1.22 × 0.55 µm × 100 mm / 5 mm = 13.4 µm. This is the number behind the pinhole-size calculation in your Lab 2 handout." },
      { q: "What fraction of the light in an Airy pattern lies outside the central disc?", answer: 16.2, unit: "%", tol: 0.5, how: "100 − 83.8 = 16.2 %. It is spread over many faint rings, which is why they are hard to see but still matter for background when you are counting single molecules." }],
    cases: [{ title: "a pinhole that made things worse", story: "In a beam-cleanup step you choose a pinhole half the diameter of the calculated Airy disc, reasoning that a smaller pinhole must clean the beam better. The output is dimmer, as expected, but it now shows strong rings.",
      q: "Explain what went wrong, in terms of this page.",
      a: "The pinhole is now itself an aperture small enough to diffract. A pinhole matched to the Airy disc passes the 83.8 % of the light in the central lobe and blocks the rings, which is the cleanup you want. One at half that diameter cuts into the central lobe, and a sharply truncated lobe is a new aperture function whose own far-field pattern has strong rings. The rule in the handout — match the pinhole to the calculated Airy diameter, not smaller — is exactly this.", cite: "The 83.8 % encircled energy is checked in Builders/tests/test_ofund.js; the pinhole procedure is in your Lab 2 handout." }],
    words: [["State Huygens' principle and say what it explains about an aperture.", "Every point of a wavefront acts as a source of a spherical wavelet, and the new wavefront is the sum of all of them. An aperture removes some of those sources, so the cancellation that would have kept the light going straight ahead is no longer complete, and the light spreads at angles set by the size of the opening relative to the wavelength."],
      ["Why is the first zero of a round aperture at 1.22λ/D and not at λ/D?", "Because the aperture is round, not a slit. A slit's far field is sin(u)/u, whose first zero is at u = π. A circle's is 2J₁(v)/v, whose first zero is at v = 3.8317, and 3.8317/π = 1.22. The extra factor is pure geometry: the circle's edge contributes differently from a straight slit's."]],
    next: "Next: <b>Fundamentals 4</b>, the lenses that collect this light and where they put it."
  });

  // ---------------------------------------------------------------- f4
  OL.theory({ id: "f4", refs: ["openstax_university_physics_3.txt"], group: "Fundamentals", title: "Fundamentals 4: lenses and imaging",
    sub: "the thin lens, ray matrices, and what infinity space is for",
    blurb: "Drag an object and watch the image move; then build a bench out of matrices and discover that “imaging” has an exact algebraic definition: B = 0. That is the tool you use to understand every build in this lab.",
    refs: [UP],
    lead: ["Geometric optics is the limit in which you can forget the wave and follow rays, and it is enough for almost all of bench work.",
      "A thin lens does one thing: it bends every ray by an angle proportional to its height, Δθ = −h/f, and everything else follows from that.",
      "The useful way to handle a whole bench is a 2×2 matrix per element, because then a system of ten elements is one matrix multiplication, and you can read what the system does off the matrix."],
    source: "Source: OpenStax University Physics Volume 3, quoted word for word; the matrix results are checked in the test file.",
    sections: [
      { h: "The thin lens, and the three rays",
        p: ["The thin-lens equation 1/s' = 1/f − 1/s is the whole of imaging for a single lens, and it is worth knowing what each of its limits looks like.",
          "An object far away images at the focal plane; an object at 2f images at 2f the same size but inverted; an object at the focal plane images at infinity, which is what the word <i>infinity space</i> means in a modern microscope.",
          "An object inside the focal length gives no real image at all: the rays diverge and the image is virtual, which is what you use when you hold a lens up as a magnifier."],
        demo: { title: "Drag the object and watch the image", lead: "Three rays are drawn: one parallel to the axis, one through the centre, one through the front focus. Where they cross is the image.",
          h: 330, w: 900,
          state: { s: 180, f: 80, hObj: 40, drag: false },
          controls: (S, redraw) => {
            const sl = (lab, lo, hi, st, key) => { const e = OL.slider(lab, lo, hi, st, S[key], v => { S[key] = v; redraw(); }); e.sync = X => e.set(X[key]); return e; };
            return [sl("object distance s (mm)", 20, 350, 1, "s"), sl("focal length f (mm)", 30, 150, 1, "f"),
              OL.h("button", { class: "btn", onclick: () => { S.s = 2 * S.f; redraw(); } }, "↺ put it at 2f"),
              OL.h("button", { class: "btn", onclick: () => { S.s = S.f; redraw(); } }, "↺ put it at the focal plane"),
              OL.h("button", { class: "btn", onclick: () => { S.s = S.f * 0.6; redraw(); } }, "↺ put it inside f")];
          },
          on: { down: (x, y, S) => { S.drag = true; return true; }, move: (x, y, S) => { S.s = Math.max(20, Math.min(350, (450 - x) * 1.0)); }, up: S => { S.drag = false; } },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const lx = 450, ax = 165, sc = 1.0;
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.setLineDash([5, 4]);
            c.beginPath(); c.moveTo(20, ax); c.lineTo(W - 20, ax); c.stroke(); c.setLineDash([]);
            // the lens
            c.strokeStyle = "#1d4ed8"; c.lineWidth = 2.5;
            c.beginPath(); c.ellipse(lx, ax, 13, 86, 0, 0, 2 * Math.PI); c.stroke();
            c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center";
            for (const sgn of [-1, 1]) { const fx = lx + sgn * S.f * sc;
              c.fillStyle = "#15803d"; c.beginPath(); c.arc(fx, ax, 3.5, 0, 2 * Math.PI); c.fill();
              c.fillText(sgn < 0 ? "F" : "F′", fx, ax + 18); }
            // the object
            const ox = lx - S.s * sc, oh = S.hObj;
            c.strokeStyle = "#b91c1c"; c.lineWidth = 3; c.beginPath(); c.moveTo(ox, ax); c.lineTo(ox, ax - oh); c.stroke();
            c.fillStyle = "#b91c1c"; c.beginPath(); c.moveTo(ox, ax - oh); c.lineTo(ox - 5, ax - oh + 10); c.lineTo(ox + 5, ax - oh + 10); c.closePath(); c.fill();
            c.textAlign = "center"; c.fillText("object", ox, ax + 20);
            // the image
            const si = OF.imageDistance(S.f, S.s), m = OF.magnification(S.f, S.s);
            const real = isFinite(si) && si > 0;
            const ray = (x1, y1, x2, y2, col, dash) => { c.strokeStyle = col; c.lineWidth = 1.6; if (dash) c.setLineDash(dash); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]); };
            const ix = lx + (isFinite(si) ? si * sc : 1e5), ih = oh * m;
            // ray 1: parallel in, through F' out
            ray(ox, ax - oh, lx, ax - oh, "#f59e0b");
            if (isFinite(si)) ray(lx, ax - oh, ix, ax + ih, "#f59e0b"); else ray(lx, ax - oh, W - 20, ax - oh + (ax - oh - ax) * 0, "#f59e0b");
            // ray 2: through the centre, undeviated
            ray(ox, ax - oh, lx, ax, "#7c3aed"); if (isFinite(si)) ray(lx, ax, ix, ax + ih, "#7c3aed");
            if (real && ix < W - 20) {
              c.strokeStyle = "#15803d"; c.lineWidth = 3; c.beginPath(); c.moveTo(ix, ax); c.lineTo(ix, ax + ih); c.stroke();
              c.fillStyle = "#15803d"; c.beginPath(); c.moveTo(ix, ax + ih); c.lineTo(ix - 5, ax + ih - 10 * Math.sign(ih)); c.lineTo(ix + 5, ax + ih - 10 * Math.sign(ih)); c.closePath(); c.fill();
              c.textAlign = "center"; c.fillText("image", ix, ax + ih + (ih > 0 ? 20 : -14));
            }
            c.fillStyle = "#0f172a"; c.font = "bold 12.5px -apple-system, sans-serif"; c.textAlign = "left";
            const msg = !isFinite(si) ? "the object is at the focal plane: the image is at infinity (this is infinity space)"
              : si < 0 ? "the object is inside f: the image is virtual, upright and magnified — a magnifying glass"
                : ix > W - 20 ? "the image is real but off the right of the picture" : "a real, inverted image";
            c.fillText(msg, 24, 28);
            c.font = "11.5px -apple-system, sans-serif"; c.fillStyle = "#334155";
            c.fillText("s = " + S.s.toFixed(0) + " mm · f = " + S.f.toFixed(0) + " mm · s′ = " + (isFinite(si) ? si.toFixed(0) + " mm" : "∞") +
              " · magnification = " + (isFinite(m) ? m.toFixed(2) : "—"), 24, 48);
            OL.ov.draw(c, 24, H - 8, [{ tpl: "1/s′ = 1/f − 1/s", syms: {} }, { tpl: "m = −s′/s", syms: {} }], { size: 14, title: "the thin lens", anchor: "bl", dark: true });
          },
          readout: S => {
            const si = OF.imageDistance(S.f, S.s), m = OF.magnification(S.f, S.s);
            return !isFinite(si) ? "The object sits exactly at the focal plane, so the rays leave parallel and the image is at infinity. That is the condition every infinity-corrected objective is built to satisfy."
              : si < 0 ? "The image is virtual: it is at " + (-si).toFixed(0) + " mm on the same side as the object, upright and " + Math.abs(m).toFixed(2) + " times larger. You cannot put a camera there."
                : "A real image " + si.toFixed(0) + " mm behind the lens, magnification " + m.toFixed(2) + " (the minus sign means inverted).";
          },
          note: "Drag anywhere on the picture to move the object as well. The third construction ray, through the front focus and out parallel, is left out to keep the drawing readable." },
        quotes: [{ src: "openstax_university_physics_3.txt", text: "A convex or converging lens is shaped so that all light rays that enter it parallel to its optical axis intersect (or focus) at a single point on the optical axis on the opposite side of the lens, as shown in part (a) of Figure 2.18.", cite: "OpenStax University Physics 3" },
          { src: "openstax_university_physics_3.txt", text: "These equations, called the thin-lens equation and the lens maker’s equation, allow us to quantitatively analyze thin lenses.", cite: "OpenStax University Physics 3" }] },

      { h: "Ray matrices, and what imaging means algebraically",
        p: ["Describe a ray by its height h and its angle θ, and every element becomes a 2×2 matrix acting on the pair.",
          "Free space of length d is [[1, d], [0, 1]], and a lens of focal length f is [[1, 0], [−1/f, 1]]; multiply them along the bench and you have the whole system.",
          "Then imaging has an exact definition: the system images when B = 0, because B is the coefficient that lets the output height depend on the input angle, and an image is precisely a place where all the rays from one point arrive at one point whatever angle they left at."],
        deriv: { title: "The thin-lens equation, derived from the matrices",
          formula: "B = 0&nbsp;&nbsp;⇔&nbsp;&nbsp;1/s + 1/s′ = 1/f",
          where: [["B", "the top-right element of the system matrix: how much the output height depends on the input angle"],
            ["s, s′", "the distances from object to lens and lens to image"]],
          steps: ["The system is: free space s, then the lens, then free space s′. Multiplying in that order,",
            "M = [[1, s′],[0,1]] · [[1,0],[−1/f,1]] · [[1,s],[0,1]].",
            "The middle product is [[1, 0], [−1/f, 1]]·[[1, s],[0,1]] = [[1, s], [−1/f, 1 − s/f]].",
            "Multiplying by the last free space gives B = s + s′(1 − s/f) = s + s′ − s s′/f.",
            "Setting B = 0 and dividing by s s′ gives 1/s′ + 1/s = 1/f: the thin-lens equation falls out of the requirement that the output height not depend on the input angle.",
            "And then A = 1 − s′/f, which with the same condition equals −s′/s: the magnification."],
          sim: { what: "build the matrix for s = s′ = 2f with f = 100 and read off B and A", predicted: "B = 0 and A = −1", measured: "B = 0.000 and A = −1.000", agree: true,
            why: "Checked in Builders/tests/test_ofund.js, together with the fact that every ray-transfer matrix has determinant 1 — which is conservation of étendue, the reason you cannot make a beam both narrow and well collimated." } },
        demo: { title: "Build a bench and read the matrix", lead: "Add lenses and spaces, then trace rays through. The matrix below the bench tells you what the system is.",
          h: 340, w: 900,
          state: { f1: 50, d: 250, f2: 200, mode: "telescope" },
          controls: (S, redraw) => {
            const sl = (lab, lo, hi, st, key) => { const e = OL.slider(lab, lo, hi, st, S[key], v => { S[key] = v; redraw(); }); e.sync = X => e.set(X[key]); return e; };
            return [sl("f of the first lens (mm)", 20, 150, 5, "f1"), sl("distance between them (mm)", 50, 450, 5, "d"), sl("f of the second lens (mm)", 20, 300, 5, "f2"),
              OL.h("button", { class: "btn", onclick: () => { S.d = S.f1 + S.f2; redraw(); } }, "↺ make it a telescope (d = f₁ + f₂)")];
          },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const ax = 130, x0 = 60, sc = 1.3;
            c.strokeStyle = "#cbd5e1"; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(20, ax); c.lineTo(W - 20, ax); c.stroke(); c.setLineDash([]);
            const l1 = x0 + 40, l2 = l1 + S.d * sc * 0.5;
            for (const [lx, f, lab] of [[l1, S.f1, "f₁"], [l2, S.f2, "f₂"]]) {
              c.strokeStyle = "#1d4ed8"; c.lineWidth = 2.5; c.beginPath(); c.ellipse(lx, ax, 9, 62, 0, 0, 2 * Math.PI); c.stroke();
              c.fillStyle = "#1d4ed8"; c.font = "11.5px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(lab + " = " + f, lx, ax + 80);
            }
            // trace three parallel rays
            const afterFirst = OF.chain(OF.M.lens(S.f1));
            for (const h0 of [-28, 0, 28]) {
              let r = [h0, 0], x = x0;
              c.strokeStyle = h0 === 0 ? "#94a3b8" : "#f59e0b"; c.lineWidth = 1.8;
              c.beginPath(); c.moveTo(x, ax - r[0]); x = l1; c.lineTo(x, ax - r[0]);
              r = OF.apply(afterFirst, r);
              const seg = (l2 - l1) / sc / 0.5;
              let rMid = OF.apply(OF.M.free(seg), r);
              c.lineTo(l2, ax - rMid[0]);
              const rOut = OF.apply(OF.M.lens(S.f2), rMid);
              const rEnd = OF.apply(OF.M.free(200), rOut);
              c.lineTo(W - 30, ax - rEnd[0]); c.stroke();
            }
            // the matrix
            const Msys = OF.chain(OF.M.lens(S.f1), OF.M.free(S.d), OF.M.lens(S.f2));
            const [[A, B], [C, D]] = Msys;
            const bx = 60, by = 240;
            c.fillStyle = "#0f172a"; c.font = "bold 12.5px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("the system matrix, lens → space → lens", bx, by - 12);
            c.font = "15px 'STIX Two Math', Georgia, serif";
            c.fillStyle = "#1d4ed8";
            c.fillText("A = " + A.toFixed(3), bx, by + 12); c.fillText("B = " + B.toFixed(3), bx + 120, by + 12);
            c.fillText("C = " + C.toFixed(4), bx, by + 34); c.fillText("D = " + D.toFixed(3), bx + 120, by + 34);
            c.font = "11.5px -apple-system, sans-serif"; c.fillStyle = "#334155";
            c.fillText("determinant = " + OF.det(Msys).toFixed(6) + " (always 1)", bx + 250, by + 12);
            const afocal = Math.abs(C) < 1e-9;
            c.fillStyle = afocal ? "#15803d" : "#b45309"; c.font = "bold 12px -apple-system, sans-serif";
            c.fillText(afocal ? "C = 0: parallel in, parallel out — this is a telescope, expanding the beam ×" + Math.abs(A).toFixed(2)
              : "C ≠ 0: parallel rays come to a focus, so this is not afocal", bx + 250, by + 34);
            OL.ov.draw(c, W - 24, 24, [{ tpl: "[hₒᵤₜ; θₒᵤₜ] = [A B; C D] [hᵢₙ; θᵢₙ]", syms: {} },
              { tpl: "B = 0 → imaging", syms: {} }, { tpl: "C = 0 → afocal", syms: {} }], { size: 13, title: "how to read the matrix", anchor: "tr", dark: true });
          },
          readout: S => {
            const M = OF.chain(OF.M.lens(S.f1), OF.M.free(S.d), OF.M.lens(S.f2));
            const afocal = Math.abs(M[1][0]) < 1e-9;
            return afocal
              ? "With d = f₁ + f₂ the two lenses share a focal plane: C = 0, the system is afocal, and a parallel beam comes out parallel, expanded by f₂/f₁ = <b>" + OF.telescopeExpansion(S.f1, S.f2).toFixed(2) + "×</b>. That is the beam expander of build 1."
              : "C = " + M[1][0].toFixed(5) + ", so the system is not afocal: a parallel beam in comes to a focus somewhere. Press the button to set d = f₁ + f₂ and watch C go to zero.";
          },
          note: "The rays are traced with the same matrices that are printed below them, so the picture and the algebra cannot disagree." },
        box: { h: "Why infinity space matters on a real microscope", p: ["Put the sample at the objective's focal plane and the light leaves the objective as a parallel beam. In that parallel space you can insert a filter, a dichroic or a beam splitter of any thickness without moving the image, because a parallel beam does not care how far it travels.",
          "A separate tube lens then forms the image. That is why every build in this lab from <b>Build 3</b> onwards is drawn with an objective, a space, and a tube lens, and why the magnification of a modern objective is only meaningful together with its tube-lens focal length."] }
      }
    ],
    numbers: [{ q: "A 50 mm and a 200 mm lens separated by 250 mm. By what factor does this expand a collimated beam?", answer: 4, unit: "×", tol: 0.01, how: "f₂/f₁ = 200/50 = 4. The separation must be f₁ + f₂ = 250 mm for the beam to come out collimated, which is exactly the condition C = 0 in the matrix." },
      { q: "An object 150 mm in front of a 100 mm lens. Where is the image, in millimetres behind the lens?", answer: 300, unit: "mm", tol: 1, how: "1/s′ = 1/100 − 1/150 = (3 − 2)/300, so s′ = 300 mm, and the magnification is −300/150 = −2: twice as big, inverted." },
      { q: "An objective of focal length 2 mm used with a 200 mm tube lens. What magnification does it give?", answer: 100, unit: "×", tol: 1, how: "f_tube/f_obj = 200/2 = 100×. This is why an objective engraved 100× is only 100× on the tube length it was designed for — put a Nikon objective on an Olympus stand and the magnification is wrong." }],
    cases: [{ title: "a beam expander that will not collimate", story: "You build a two-lens expander with f₁ = 50 mm and f₂ = 200 mm, set the separation to 250 mm with a ruler, and the shear plate still shows tilted fringes: the output is slightly diverging.",
      q: "Say what the shear plate is telling you and how you would correct it, using this page.",
      a: "Tilted fringes on a shear plate mean the wavefront is not flat, so the beam is converging or diverging rather than collimated. In matrix terms C is not quite zero, which happens when the separation is not exactly f₁ + f₂. A ruler is not accurate enough, and the focal lengths themselves are nominal and wavelength-dependent. The correction is to move the second lens while watching the fringes until they are parallel to the reference line, which is the standard shear-plate procedure — you are nulling C, not measuring a distance.", cite: "The afocal condition and the expansion ratio are checked in Builders/tests/test_ofund.js; the procedure is On the table 1." }],
    words: [["What does B = 0 mean physically, and why is it the definition of imaging?", "B is the coefficient that lets the output height depend on the input angle. If B = 0 then every ray leaving one point of the object arrives at the same output height whatever angle it left at — which is precisely what it means for a point to be imaged to a point."],
      ["Why does every ray-transfer matrix have determinant 1, and what does that cost you?", "Because free space and a thin lens both have determinant 1, and determinants multiply. Physically it is conservation of étendue: the product of beam size and angular spread cannot be reduced by any arrangement of lenses. So you can make a beam narrower only by making it diverge faster, which is why a tight focus and a long collimated path are opposite requests."]],
    next: "Next: <b>Fundamentals 5</b>, putting the diffraction of 3 and the lenses of 4 together into a resolution limit — and what super-resolution actually does about it."
  });
})();
