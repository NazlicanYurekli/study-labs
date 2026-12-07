// Immunology Lab, Theory I2 (complement), I3 (innate sensing and inflammation) and I4 (antibodies and binding).
// Cell biology, not clinical. Source: OpenStax Microbiology ch. 17 and 18; OpenStax Anatomy and Physiology 2e ch. 18.
(() => {
  const OX = "openstax_microbiology.txt", AP = "openstax_anatomy_physiology_2e.txt";

  // ---------------------------------------------------------------- I2
  OL.theory({ id: "ti2", refs: ["openstax_microbiology.txt"], title: "I2 · Complement", sub: "three triggers, one amplifier, and why your own cells survive it",
    blurb: "Thirty-odd proteins waiting in the blood, a cascade that amplifies itself, and the control proteins that are the only reason it does not destroy you.",
    refs: [OX],
    lead: ["Complement is the immune system's standing army: a set of proteins already circulating as inactive precursors, able to act within seconds because nothing has to be made first.",
      "All three ways of starting it converge on one reaction, the cleavage of C3, and from there the same four outcomes follow: coating the target, calling cells in, inflaming the tissue, and punching holes.",
      "The dangerous part is that the cascade amplifies itself — C3b made on a surface helps make more C3b — so the question that really matters is not how it starts but why it stops on your own cells (OpenStax Microbiology chapter 17)."],
    source: "Source: OpenStax Microbiology, chapter 17. Full citation under the page.",
    sections: [
      { h: "Three ways in, one pathway out",
        p: ["The three triggers differ only in what recognises the target first.",
          "The alternative pathway needs no recognition at all: C3 activates spontaneously, all the time, and the only thing that decides the outcome is what the fragment lands on.",
          "The lectin pathway starts when mannose-binding lectin finds a sugar pattern typical of microbes, and the classical pathway starts when an antibody has already bound — which is why it is the slowest to become available but the most precise."],
        list: [["Alternative", "C3 hydrolyses by itself; C3b sticks to whatever surface is nearby"],
          ["Lectin", "mannose-binding lectin recognises a microbial sugar pattern (a glycan recognition event: Glycobiology C2)"],
          ["Classical", "an antibody has bound the target first, and C1 binds the antibody"]],
        quotes: [{ src: "openstax_microbiology.txt", text: "The complement system is composed of more than 30 proteins (including C1 through C9) that normally circulate as precursor proteins in blood.", cite: "OpenStax Microbiology ch. 17" },
          { src: "openstax_microbiology.txt", text: "This process is a cascade that can be triggered by one of three different mechanisms, known as the alternative, classical, and lectin pathways.", cite: "OpenStax Microbiology ch. 17" },
          { src: "openstax_microbiology.txt", text: "The alternative pathway is initiated by the spontaneous activation of the complement protein C3.", cite: "OpenStax Microbiology ch. 17" },
          { src: "openstax_microbiology.txt", text: "To initiate the classical pathway, a specific antibody must first bind to the pathogen to form an antibody-antigen complex.", cite: "OpenStax Microbiology ch. 17" }] },
      { h: "Why a self cell survives a system that is always on",
        p: ["If C3 is activating spontaneously the whole time, every cell in your body is being probed constantly, and the difference between a bacterium and your own cell is entirely in what happens next.",
          "On a surface with no protection, the C3b that lands stays, builds more C3b, and the cascade runs away; in the blood, free C3b is destroyed by water within moments.",
          "Your cells carry control proteins that take C3b apart as fast as it forms — so self and non-self are not distinguished by recognition here but by a race between deposition and removal."],
        demo: { title: "Race deposition against removal", lead: "C3b lands on a surface at a steady rate and is taken apart by the cell's control proteins. Each new C3b also helps make more. Set the controls and see whether the surface survives.",
          h: 300, state: { prot: 1, amp: 1.6, t: 0, n: 0, hist: [], running: true, blew: false },
          controls: (S, redraw) => [
            OL.slider("control proteins on the surface", 0, 3, 0.05, S.prot, v => { S.prot = v; S.n = 0; S.hist = []; S.t = 0; S.blew = false; redraw(); }, { fmt: v => v.toFixed(2) }),
            OL.slider("amplification per C3b", 1, 3, 0.05, S.amp, v => { S.amp = v; S.n = 0; S.hist = []; S.t = 0; S.blew = false; redraw(); }, { fmt: v => v.toFixed(2) }),
            OL.h("button", { class: "btn", onclick: () => { S.n = 0; S.hist = []; S.t = 0; S.blew = false; } }, "↺ start again")],
          tick: (S, dt) => {
            if (!S.running) return;
            S.t += dt;
            const seed = 0.6, grow = S.amp * S.n, off = S.prot * S.n * 3;
            S.n = Math.max(0, S.n + (seed + grow - off) * dt * 0.8);
            if (S.n > 120) { S.n = 120; S.blew = true; }
            if (S.hist.length === 0 || S.t - S.hist[S.hist.length - 1][0] > 0.08) S.hist.push([S.t, S.n]);
            while (S.hist.length && S.hist[0][0] < S.t - 12) S.hist.shift();
          },
          draw: (c, W, H, S) => {
            const mem = 232;
            const safe = S.prot * 3 > S.amp;
            c.fillStyle = safe ? "#dcfce7" : "#fee2e2"; c.fillRect(0, mem, 470, 24);
            c.strokeStyle = safe ? "#15803d" : "#b91c1c"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, mem); c.lineTo(470, mem); c.stroke();
            c.fillStyle = safe ? "#14532d" : "#7f1d1d"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText(safe ? "this surface is protected" : "this surface has no protection", 10, mem + 40);
            const n = Math.round(S.n);
            for (let i = 0; i < Math.min(60, n); i++) { const x = 20 + ((i * 71) % 430), y = mem - 8 - ((i * 37) % 90);
              c.fillStyle = "#dc2626"; c.beginPath(); c.arc(x, y, 5, 0, 2 * Math.PI); c.fill();
              c.strokeStyle = "#dc2626"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y + 5); c.lineTo(x, mem); c.stroke(); }
            c.fillStyle = "#0f172a"; c.font = "bold 13px -apple-system, sans-serif"; c.fillText("C3b on the surface: " + n, 10, 28);
            if (S.blew) { c.fillStyle = "#b91c1c"; c.font = "bold 15px -apple-system, sans-serif"; c.fillText("runaway: the membrane attack complex forms and the cell is lysed", 10, 52); }
            else if (safe) { c.fillStyle = "#15803d"; c.font = "13px -apple-system, sans-serif"; c.fillText("removal outruns amplification, so deposits never build up", 10, 52); }
            const l = 520, r = W - 20, t = 40, b = 250;
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.beginPath(); c.moveTo(l, t); c.lineTo(l, b); c.lineTo(r, b); c.stroke();
            c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "right";
            for (const v of [0, 40, 80, 120]) { const y = b - (b - t) * v / 120; c.fillText(String(v), l - 4, y + 4); }
            c.textAlign = "center"; c.fillText("time", (l + r) / 2, b + 16);
            c.save(); c.translate(l - 34, (t + b) / 2); c.rotate(-Math.PI / 2); c.fillText("C3b on the surface", 0, 0); c.restore();
            if (S.hist.length > 1) { const t0 = S.hist[0][0], t1 = Math.max(S.hist[S.hist.length - 1][0], t0 + 1);
              c.strokeStyle = safe ? "#15803d" : "#dc2626"; c.lineWidth = 2.5; c.beginPath();
              S.hist.forEach(([tt, nn], i) => { const x = l + (r - l) * (tt - t0) / (t1 - t0), y = b - (b - t) * Math.min(1, nn / 120); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); }
            c.fillStyle = "#334155"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("removal rate " + (3 * S.prot).toFixed(2) + " against amplification " + S.amp.toFixed(2) + " per C3b", l, t - 14);
          },
          note: "Set the control proteins to zero and the same surface that was safe a moment ago is destroyed: self-protection here is a rate, not a recognition event." },
        quotes: [{ src: "openstax_microbiology.txt", text: "When no invader microbes are present, C3b is very quickly degraded in a hydrolysis reaction using the water in the blood.", cite: "OpenStax Microbiology ch. 17" }] },
      { h: "Four outcomes, whichever way it started",
        p: ["Once C3 has been cleaved, the consequences are the same for all three pathways, and it is worth holding all four in mind because they act on different cells.",
          "C3b coats the target so phagocytes can grip it; C3a and C5a diffuse away and call cells in (C5a is the chemoattractant you used in module I3); the cascade inflames the surrounding tissue; and C5b through C9 build the membrane attack complex that punches a hole."],
        quotes: [{ src: "openstax_microbiology.txt", text: "Although each complement activation pathway is initiated in a different way, they all provide the same protective outcomes: opsonization, inflammation, chemotaxis, and cytolysis.", cite: "OpenStax Microbiology ch. 17" },
          { src: "openstax_microbiology.txt", text: "C5b also binds to the cell surface and then recruits C6 through C9; these molecules form a ring structure called the membrane attack complex (MAC), which punches through the cell membrane of the invading pathogen, causing it to swell and burst.", cite: "OpenStax Microbiology ch. 17" }],
        box: { h: "Where this is simulated", p: ["Module <b>I2</b> runs the full cascade as differential equations: switch the pathways on and off, add antibodies mid-run, and watch the amplification loop and the control proteins fight it out.",
          "The glycan connection is the lectin pathway: mannose-binding lectin is a C-type lectin reading a microbial sugar pattern, which is Glycobiology <b>C1</b> and <b>C2</b>."] } },
    ],
    numbers: [{ q: "Each C3b deposited leads to 1.6 more, and the control proteins remove 3 per unit of their activity. At what level of control protein does removal exactly balance amplification?", answer: 1.6 / 3, unit: "units", tol: 0.03, how: "3 × prot = 1.6, so prot = 0.53. Below that the cascade runs away; above it, deposits never accumulate." }],
    words: [["Why does complement not destroy your own cells, given that C3 is activating all the time?", "Because self cells carry control proteins that take C3b apart as fast as it is deposited, and free C3b in the blood is destroyed by water within moments. The distinction is a race between deposition and removal, not a recognition step."],
      ["Name the three triggers and the four outcomes.", "Triggers: alternative (spontaneous C3 activation), lectin (mannose-binding lectin on a microbial sugar pattern) and classical (an antibody has bound first). Outcomes, the same for all three: opsonization, inflammation, chemotaxis and cytolysis."]],
    next: "Next: <b>I3</b>, how a cell notices a microbe in the first place and calls the rest of the system in."
  });

  // ---------------------------------------------------------------- I3
  OL.theory({ id: "ti3", refs: ["openstax_microbiology.txt", "openstax_anatomy_physiology_2e.txt"], title: "I3 · Sensing and inflammation", sub: "patterns, receptors, and the cloud that calls cells in",
    blurb: "How a cell detects something it has never met before, and how a local detection becomes a signal that reaches a blood vessel.",
    refs: [OX, AP],
    lead: ["Innate sensing solves a hard problem with a simple trick: instead of recognising a particular microbe, recognise something that all microbes of a class must have and you do not.",
      "Those shared features are the pathogen-associated molecular patterns, and the receptors that read them are the pattern recognition receptors, of which the Toll-like receptors are the best known group.",
      "Detection by itself changes nothing, though: the sensing cell has to turn it into a diffusible signal, and the physics of that signal — how far it spreads before it is cleared — decides whether a blood vessel hears about it at all (OpenStax Microbiology chapter 17)."],
    source: "Sources: OpenStax Microbiology, chapter 17; OpenStax Anatomy and Physiology 2e. Full citations under the page.",
    sections: [
      { h: "Recognise the class, not the individual",
        p: ["A pattern receptor is built to bind something structural and indispensable: the lipopolysaccharide of a gram-negative outer membrane, peptidoglycan, flagellin, or a nucleic acid form that does not occur in your cytosol.",
          "The pay-off is enormous coverage from a small number of receptors; the price is that the system cannot tell one bacterium from another, which is what adaptive immunity is later for."],
        quotes: [{ src: "openstax_microbiology.txt", text: "The structures that allow phagocytic cells to detect PAMPs are called pattern recognition receptors (PRRs).", cite: "OpenStax Microbiology ch. 17" },
          { src: "openstax_microbiology.txt", text: "One group of PRRs is the toll-like receptors (TLRs), which bind to various PAMPs and communicate with the nucleus of the phagocyte to elicit a response.", cite: "OpenStax Microbiology ch. 17" }] },
      { h: "From one cell's detection to a tissue-wide alarm",
        p: ["A macrophage that has sensed something releases cytokines and chemokines, and those molecules spread by diffusion while being cleared at the same time.",
          "That combination gives the signal a size: it reaches roughly the distance at which clearance catches up with diffusion, and beyond that distance there is effectively no signal at all.",
          "So whether a vessel is activated is a question of geometry as much as biology — a macrophage near a venule wakes it up, one far away does not."],
        demo: { title: "Put a sensing cell down and see how far its alarm reaches", lead: "Drag the macrophage. The cloud spreads from it by diffusion and is cleared as it goes; the venule below only wakes up if enough signal reaches the wall.",
          h: 300, state: { x: 300, D: 50, life: 10, drag: false },
          controls: (S, redraw) => [
            OL.slider("diffusion D (µm²/s)", 5, 200, 0, S.D, v => { S.D = v; redraw(); }, { log: true, fmt: v => v.toFixed(0) }),
            OL.slider("signal lifetime (min)", 1, 60, 0, S.life, v => { S.life = v; redraw(); }, { log: true, fmt: v => v.toFixed(0) })],
          on: { down: (x, y, S) => { S.x = Math.max(40, Math.min(900, x)); return true; }, move: (x, y, S) => { S.x = Math.max(40, Math.min(900, x)); }, up: S => { S.drag = false; } },
          draw: (c, W, H, S) => {
            const lam = Math.sqrt(S.D * S.life * 60), wall = 250, my = 110, SC = 1.0;
            for (let x = 0; x < W; x += 4) { const d = Math.hypot(x - S.x, wall - my), v = Math.exp(-d / lam);
              c.fillStyle = `rgba(249,115,22,${0.55 * v})`; c.fillRect(x, 40, 4, wall - 40); }
            c.fillStyle = "#fecaca"; c.fillRect(0, wall, W, 30); c.strokeStyle = "#b91c1c"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, wall); c.lineTo(W, wall); c.stroke();
            const reach = Math.exp(-Math.abs(wall - my) / lam);
            for (let i = 0; i < 24; i++) { const x = 20 + i * 40, d = Math.hypot(x - S.x, 0), act = Math.exp(-Math.hypot(x - S.x, wall - my) / lam);
              c.fillStyle = `rgb(${200 - 40 * act},${200 - 170 * act},${210 - 20 * act})`; c.fillRect(x - 18, wall - 4, 36, 8); }
            c.fillStyle = "#7f1d1d"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("venule: the wall turns purple where it is activated", 10, wall + 48);
            c.fillStyle = "#c084fc"; c.strokeStyle = "#581c87"; c.lineWidth = 2; c.beginPath();
            for (let k = 0; k < 9; k++) { const a = k * 2 * Math.PI / 9, rr = 16 + 5 * Math.sin(3 * a); c.lineTo(S.x + rr * Math.cos(a), my + rr * Math.sin(a)); }
            c.closePath(); c.fill(); c.stroke();
            c.fillStyle = "#581c87"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("drag me", S.x, my - 26);
            c.strokeStyle = "#9a3412"; c.setLineDash([5, 4]); c.lineWidth = 1.6; c.beginPath(); c.arc(S.x, my, lam, 0, 2 * Math.PI); c.stroke(); c.setLineDash([]);
            c.fillStyle = "#0f172a"; c.font = "13px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("λ = √(D/k) = " + lam.toFixed(0) + " µm — the size of the cloud", 14, 26);
            c.fillStyle = reach > 0.3 ? "#15803d" : "#b91c1c"; c.font = "bold 13px -apple-system, sans-serif";
            c.fillText(reach > 0.3 ? "the vessel hears it: neutrophils will be recruited" : "the signal dies before it reaches the wall: no recruitment", 400, 26);
          },
          note: "This is the same λ = √(D/k) you used in module I3's simulation; here you can feel it by moving the cell instead of reading the formula." },
        quotes: [{ src: "openstax_microbiology.txt", text: "The first to arrive typically are neutrophils, often within hours of a bacterial infection.", cite: "OpenStax Microbiology ch. 17" },
          { src: "openstax_anatomy_physiology_2e.txt", text: "Neutrophils are rapid responders to the site of infection and are efficient phagocytes with a preference for bacteria.", cite: "OpenStax Anatomy and Physiology 2e" }],
        box: { h: "Where this is simulated", p: ["Module <b>I3</b> runs the whole thing: TLR4 to fever through CD14 and MyD88, the cytokine field on a grid, the venule waking up, and neutrophils rolling, arresting and hunting bacteria up the gradient.",
          "The glycan half of the recruitment step is Glycobiology <b>G8</b>."] } },
    ],
    numbers: [{ q: "With D = 50 µm²/s and a 10-minute lifetime, λ = 173 µm. A macrophage sits 350 µm from a venule. What fraction of the peak signal reaches the wall, using e^(−d/λ)? (as a %)", answer: 100 * 2.718281828 ** (-350 / 173), unit: "%", tol: 0.05, how: "e^(−350/173) = e^(−2.02) ≈ 13 %. Twice the decay length away, the alarm is already down to about an eighth." }],
    words: [["What is the trade-off in recognising patterns instead of individuals?", "Enormous coverage from very few receptors, because the features chosen are indispensable to whole classes of microbes; but no ability to distinguish one species or strain from another, which is why adaptive immunity with its rearranged receptors is needed as well."],
      ["Why does the position of a sensing cell matter?", "Because the signal it releases spreads by diffusion while being cleared, so it has a finite reach λ = √(D/k). A macrophage within about one λ of a vessel can activate it; one several λ away cannot, however strongly it is signalling."]],
    next: "Next: <b>I4</b>, the molecule that the classical complement pathway waits for and that B cells make."
  });

  // ---------------------------------------------------------------- I4
  OL.theory({ id: "ti4", refs: ["openstax_microbiology.txt"], title: "I4 · Antibodies", sub: "one shape, five classes, and why ten weak arms beat two strong ones",
    blurb: "The structure that makes an antibody work twice over: two ends with different jobs, five constant regions that decide what happens after binding, and valency as the way weak sites become strong.",
    refs: [OX],
    lead: ["An antibody is a single molecule doing two unrelated jobs, and its Y shape is the reason it can.",
      "The two arms carry the variable regions that grip the antigen, and the stem carries the constant region that tells the rest of the immune system what to do about it — which phagocyte should grip it, whether complement should be called, where in the body it can go.",
      "Changing the stem while keeping the arms is class switching, and it is how one B cell's specificity can be redeployed from the blood to a mucosal surface without the antigen recognition changing at all (OpenStax Microbiology chapter 18)."],
    source: "Source: OpenStax Microbiology, chapter 18. Full citation under the page.",
    sections: [
      { h: "Two ends, two jobs",
        p: ["The basic unit is four chains: two identical heavy chains and two identical light chains held together by disulfide bonds.",
          "The arms are the Fab regions, named for fragment of antigen binding, and their tips are the variable regions built by the rearrangement of module I5.",
          "The stem is the constant region, and it is what determines the class, and with it almost everything that happens after binding."],
        quotes: [{ src: "openstax_microbiology.txt", text: "They have two identical heavy chains and two identical light chains connected by disulfide bonds into a basic “Y” shape", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "The two ‘arms’ of the Y-shaped antibody molecule are known as the Fab region, for “fragment of antigen binding.” The far end of the Fab region is the variable region, which serves as the site of antigen binding.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "Antibody Classes The constant region of an antibody molecule determines its class, or isotype.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "The five classes of antibodies are IgG, IgM, IgA, IgD, and IgE. Each class possesses unique heavy chains designated by Greek letters γ, μ, α, δ, and ε, respectively.", cite: "OpenStax Microbiology ch. 18" }] },
      { h: "Why IgM has ten arms",
        p: ["A newly made antibody has not been refined yet, so each of its sites binds weakly — and the first response is made before any refinement has happened.",
          "IgM solves this by valency rather than by affinity: it is secreted as a pentamer with ten binding arms, so a target it can touch at several points at once is held firmly even though every single site is poor.",
          "Later, after affinity maturation, IgG can afford to have only two arms because each one is much better — the same trade-off between affinity and avidity that module C1 in the Glycobiology Lab makes for lectins."],
        demo: { title: "Trade affinity against valency", lead: "Set how good a single binding site is and how many arms the antibody has, then see how firmly it holds a surface. Watch what IgM buys with ten weak arms and what IgG buys with two good ones.",
          h: 300, state: { kd: 1000, arms: 10, dens: 1 },
          controls: (S, redraw) => [
            OL.slider("single-site Kd (nM)", 1, 10000, 0, S.kd, v => { S.kd = v; redraw(); }, { log: true, fmt: v => v < 1000 ? v.toFixed(0) : (v / 1000).toFixed(1) + "k" }),
            OL.slider("arms on the antibody", 1, 10, 1, S.arms, v => { S.arms = v; redraw(); }),
            OL.slider("epitope density on the target", 0.1, 3, 0.1, S.dens, v => { S.dens = v; redraw(); }, { fmt: v => v.toFixed(1) }),
            OL.h("button", { class: "btn", onclick: () => { S.kd = 1000; S.arms = 10; S.dens = 1; redraw(); } }, "IgM: weak, ten arms"),
            OL.h("button", { class: "btn", onclick: () => { S.kd = 10; S.arms = 2; S.dens = 1; redraw(); } }, "IgG: strong, two arms")],
          draw: (c, W, H, S) => {
            const reach = Math.min(S.arms, Math.max(1, Math.round(S.arms * Math.min(1, S.dens))));
            const pOpen = S.kd / (S.kd + 100 * S.dens);
            const pAllOpen = Math.pow(pOpen, reach), hold = 1 / Math.max(1e-12, pAllOpen);
            const mem = 236;
            c.fillStyle = "#fef3c7"; c.fillRect(20, mem, 420, 16); c.strokeStyle = "#a16207"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(20, mem); c.lineTo(440, mem); c.stroke();
            const nEp = Math.round(6 * S.dens) + 2;
            for (let i = 0; i < nEp; i++) { const x = 40 + i * (390 / Math.max(1, nEp - 1));
              c.fillStyle = "#15803d"; c.beginPath(); c.arc(x, mem - 6, 5, 0, 2 * Math.PI); c.fill(); }
            const cx = 230, cy = 120;
            c.fillStyle = "#1d4ed8"; c.beginPath(); c.arc(cx, cy, 20, 0, 2 * Math.PI); c.fill();
            for (let i = 0; i < S.arms; i++) { const a = -Math.PI / 2 + (i - (S.arms - 1) / 2) * (Math.PI / Math.max(6, S.arms + 2));
              const bound = i < reach, ex = cx + 90 * Math.sin(a + Math.PI / 2) * 1.1, ey = cy + 86;
              const tx = cx + (i - (S.arms - 1) / 2) * (360 / Math.max(2, S.arms));
              c.strokeStyle = bound ? "#1d4ed8" : "#cbd5e1"; c.lineWidth = bound ? 3.5 : 2; c.setLineDash(bound ? [] : [3, 4]);
              c.beginPath(); c.moveTo(cx, cy + 16); c.lineTo(tx, bound ? mem - 10 : mem - 44); c.stroke(); c.setLineDash([]); }
            c.fillStyle = "#0f172a"; c.font = "bold 13px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText(S.arms + " arms, " + reach + " of them reaching an epitope", 20, 36);
            c.fillStyle = "#475569"; c.font = "12px -apple-system, sans-serif";
            c.fillText("a single site is open " + (100 * pOpen).toFixed(0) + " % of the time", 20, 58);
            const l = 500;
            c.fillStyle = "#0f172a"; c.font = "13px -apple-system, sans-serif";
            c.fillText("all " + reach + " open at once: " + (100 * pAllOpen).toFixed(pAllOpen < 0.001 ? 4 : 2) + " %", l, 70);
            c.fillStyle = hold > 50 ? "#15803d" : hold > 5 ? "#b45309" : "#b91c1c"; c.font = "bold 16px -apple-system, sans-serif";
            c.fillText("held about " + (hold > 1e6 ? "a million" : Math.round(hold)) + "× longer than one site alone", l, 104);
            c.fillStyle = "#475569"; c.font = "12px -apple-system, sans-serif";
            const msg = S.arms >= 8 && S.kd > 300 ? ["This is IgM's bargain: every site is poor, but ten of them", "on a repetitive surface are almost never all open at once.", "", "Lower the epitope density and watch it collapse — IgM needs", "a target it can touch in many places."]
              : S.arms <= 2 && S.kd < 50 ? ["This is IgG after affinity maturation: only two arms, but each", "one is strong, so it works on sparse targets too.", "", "That is what the germinal centre buys with weeks of selection."]
                : ["Somewhere in between. Try the two buttons to compare the", "IgM and IgG strategies on the same target."];
            msg.forEach((t, i) => c.fillText(t, l, 134 + i * 19));
            c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(478, 40); c.lineTo(478, 260); c.stroke();
          },
          note: "Drop the epitope density with ten arms and the advantage disappears: valency only helps when the target is repetitive, which is exactly what a microbial surface is." },
        quotes: [{ src: "openstax_microbiology.txt", text: "IgM is initially produced in a monomeric membrane-bound form that serves as an antigen-binding receptor on B cells.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "The memory cells also undergo affinity maturation, resulting in a pool of antibodies with higher average affinity.", cite: "OpenStax Microbiology ch. 18" }],
        box: { h: "Where this is simulated", p: ["Module <b>I4</b> computes the residence time of a multivalent antibody exactly, by a recursion over how many arms are bound, and lets you compare IgG and IgM on targets of different density.",
          "The same arithmetic appears in Glycobiology <b>C1</b> for lectins and in <b>G8</b> for a rolling cell held by several bonds."] } },
    ],
    numbers: [{ q: "A single IgM site is unbound 60 % of the time. If 5 of its arms reach epitopes, what fraction of moments are all five unbound? (as a %)", answer: 100 * 0.6 ** 5, unit: "%", tol: 0.03, how: "0.6⁵ = 7.8 %. Weak arms, but five of them together let go about thirteen times less often than one." },
      { q: "An antibody is a glycoprotein. Its Fc region carries one N-glycan per heavy chain. How many N-glycans does a pentameric IgM with 10 heavy chains carry at that site?", answer: 10, unit: "glycans", tol: 0.001, how: "One per heavy chain, so ten. Those Fc glycans are what decide how strongly the antibody engages receptors and complement — which is why they are engineered in therapeutic antibodies (Glycobiology D4)." }],
    words: [["What does the constant region decide, and what does the variable region decide?", "The variable regions at the tips of the arms decide what the antibody binds. The constant region of the stem decides the class, and with it what happens after binding: which receptors engage it, whether complement is activated, and where the antibody can go in the body."],
      ["Why does IgM need ten arms and IgG only two?", "IgM is made first, before affinity maturation, so each of its sites is weak; ten arms on a repetitive target are almost never all unbound at once, which gives high avidity from low affinity. After affinity maturation each IgG site is much stronger, so two suffice, and they work on sparse targets where valency would not help."]],
    next: "The receptor side of the story continues in <b>I5</b> and <b>I6</b>; the T-cell side in <b>I7</b> to <b>I9</b>."
  });
})();
