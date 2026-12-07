// Immunology Lab, Theory I10 (how a B cell is activated and what it becomes) and I11 (the response over time: lag, class
// switch, memory). Source: OpenStax Microbiology ch. 18. Every quote is checked against the downloaded text.
(() => {
  const OX = "openstax_microbiology.txt";

  // ---------------------------------------------------------------- I10
  OL.theory({ id: "ti10", refs: ["openstax_microbiology.txt"], title: "I10 · The antibody response", sub: "two ways to switch a B cell on, and why sugar is the hard case",
    blurb: "A B cell binds antigen directly, with no MHC needed — but what happens next depends entirely on whether that antigen is a protein, and for a polysaccharide the answer is a problem worth a vaccine.",
    refs: [OX],
    lead: ["A B-cell receptor works quite differently from a T-cell receptor, and the difference decides the whole shape of the antibody response.",
      "A T cell can only see a peptide held in an MHC groove; a B cell binds its antigen directly, on a free molecule or on the intact surface of a microbe, and it can bind proteins, polysaccharides and lipids alike.",
      "That breadth comes at a price: only a protein antigen can be chopped up and shown to a helper T cell, so only a protein response gets T-cell help — and a pure sugar antigen does not, which is why polysaccharide vaccines fail in small children and why conjugate vaccines exist (OpenStax Microbiology chapter 18)."],
    source: "Source: OpenStax Microbiology, chapter 18. Full citation under the page.",
    sections: [
      { h: "A receptor that does not need MHC",
        p: ["This is the clean contrast to modules I5 and I6, and it is worth stating as a pair of sentences you can produce under questioning.",
          "The B-cell receptor is a membrane-bound antibody, built by the same kind of V(D)J rearrangement, but it reads the antigen itself rather than a processed fragment of it.",
          "So a B cell can recognise the shape of a capsular sugar on an intact bacterium — something no T cell can ever do."],
        quotes: [{ src: "openstax_microbiology.txt", text: "Whereas TCRs can only interact with antigenic epitopes that are presented within the antigen-binding cleft of MHC I or MHC II, BCRs do not require antigen presentation with MHC; they can interact with epitopes on free antigens or with epitopes displayed on the surface of intact pathogens.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "Another important difference is that TCRs only recognize protein epitopes, whereas BCRs can recognize epitopes associated with different molecular classes (e.g., proteins, polysaccharides, lipopolysaccharides).", cite: "OpenStax Microbiology ch. 18" }] },
      { h: "T-dependent and T-independent: the same B cell, two outcomes",
        p: ["If the antigen is a protein, the B cell can swallow it, cut it up and present a peptide on MHC class II — so it becomes an antigen-presenting cell and recruits a helper T cell.",
          "That help is what licenses the full programme: class switching, affinity maturation and memory, all of which happen in the germinal centres of lymphoid tissue.",
          "If the antigen is a polysaccharide there is nothing to present, so the B cell can be activated but gets no help, and the response stays limited: mostly IgM, little switching, and poor memory."],
        demo: { title: "Give a B cell a protein, a sugar, or a sugar tied to a protein", lead: "Choose the antigen and follow what the B cell can and cannot do with it. The third option is the trick that made childhood meningitis vaccines work.",
          h: 310, state: { ag: "protein", step: 0 },
          controls: (S, redraw) => {
            const b = (t, k) => { const el = OL.h("button", { class: "btn", onclick: () => { S.ag = k; S.step = 0; redraw(); } }, t);
              el.sync = S2 => { el.style.cssText = S2.ag === k ? "background:#dbeafe;border-color:#1d4ed8;color:#1e3a8a;font-weight:600" : ""; }; el.sync(S); return el; };
            return [b("a protein antigen", "protein"), b("a capsular polysaccharide", "sugar"), b("sugar conjugated to a protein", "conj"),
              OL.h("button", { class: "btn expbtn", onclick: () => { S.step = Math.min(3, S.step + 1); redraw(); } }, "next step ▶"),
              OL.h("button", { class: "btn", onclick: () => { S.step = 0; redraw(); } }, "↺ restart")];
          },
          draw: (c, W, H, S) => {
            const helped = S.ag !== "sugar";
            const steps = S.ag === "protein"
              ? ["the BCR binds the protein and takes it in", "peptides are shown on MHC class II", "a helper T cell gives help", "class switching, affinity maturation, memory"]
              : S.ag === "sugar"
                ? ["the BCR binds the repeating sugar", "nothing can be presented: sugar is not a peptide", "no helper T cell is recruited", "mostly IgM, little switching, poor memory"]
                : ["the BCR binds the sugar part", "the attached protein is processed and shown on MHC class II", "a helper T cell gives help, aimed at the protein", "the anti-sugar response now gets the full programme"];
            steps.forEach((t, i) => { const x = 24 + i * 228, on = i <= S.step, good = helped || i < 1;
              c.fillStyle = on ? (good ? "#f1f5f9" : "#fef2f2") : "#fafafa";
              c.strokeStyle = on ? (good ? "#64748b" : "#b91c1c") : "#e2e8f0"; c.lineWidth = i === S.step ? 2.6 : 1.2;
              c.beginPath(); if (c.roundRect) c.roundRect(x, 92, 208, 96, 12); else c.rect(x, 92, 208, 96); c.fill(); c.stroke();
              c.fillStyle = on ? "#0f172a" : "#cbd5e1"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "center";
              const words = t.split(" "); let line = "", ly = 124;
              for (const w of words) { if (c.measureText(line + " " + w).width > 186) { c.fillText(line, x + 104, ly); ly += 17; line = w; } else line = line ? line + " " + w : w; }
              c.fillText(line, x + 104, ly);
              if (i < 3) { c.strokeStyle = on ? "#64748b" : "#e2e8f0"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 210, 140); c.lineTo(x + 224, 140); c.stroke(); } });
            const ax = 120, ay = 56;
            if (S.ag === "protein") { c.fillStyle = "#1d4ed8"; c.beginPath(); c.ellipse(ax, ay, 30, 16, 0, 0, 2 * Math.PI); c.fill();
              c.fillStyle = "#fff"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("protein", ax, ay + 4); }
            else { for (let i = 0; i < 6; i++) SNFG.symbol(c, ax - 50 + i * 20, ay, i % 2 ? "Gal" : "GlcNAc", 14, { lw: 0.8 });
              if (S.ag === "conj") { c.strokeStyle = "#475569"; c.lineWidth = 2; c.beginPath(); c.moveTo(ax + 56, ay); c.lineTo(ax + 78, ay); c.stroke();
                c.fillStyle = "#1d4ed8"; c.beginPath(); c.ellipse(ax + 108, ay, 28, 15, 0, 0, 2 * Math.PI); c.fill();
                c.fillStyle = "#fff"; c.font = "10px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText("protein", ax + 108, ay + 4); } }
            c.fillStyle = "#0f172a"; c.font = "bold 13px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText(S.ag === "protein" ? "T-dependent antigen" : S.ag === "sugar" ? "T-independent antigen" : "a T-independent sugar made T-dependent", 300, 44);
            c.fillStyle = helped ? "#15803d" : "#b91c1c"; c.font = "bold 14px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText(helped ? "✓ full programme: class switch, affinity maturation, lasting memory" : "✗ limited: mostly IgM, little class switching, poor memory", 24, 216);
            c.fillStyle = "#475569"; c.font = "12px -apple-system, sans-serif";
            const note = S.ag === "sugar" ? "This is why a plain polysaccharide vaccine protects adults poorly and children under two hardly at all."
              : S.ag === "conj" ? "The B cell binds the sugar but presents peptides from the attached protein, so help arrives for an anti-sugar response: the conjugate vaccine."
                : "The ordinary case: a protein antigen gives the B cell something to present, and help follows.";
            c.fillText(note, 24, 240);
            c.fillStyle = "#64748b"; c.font = "11px -apple-system, sans-serif";
            c.fillText("The limit is not the B cell's receptor — it binds the sugar perfectly well — but what can be loaded into an MHC groove.", 24, 264);
          },
          note: "This is the clearest place in immunology where a glycan's chemistry sets an immunological limit, and where chemistry was used to get round it." },
        quotes: [{ src: "openstax_microbiology.txt", text: "Activation of a B cell by a protein antigen requires the B cell to function as an APC, presenting the protein epitopes with MHC II to helper T cells.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "Because of their dependence on T cells for activation of B cells, protein antigens are classified as T-dependent antigens.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "In contrast, polysaccharides, lipopolysaccharides, and other nonprotein antigens are considered T-independent antigens because they can activate B cells without antigen processing and presentation to T cells.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "These structures contain areas called germinal centers that are rich in B and T lymphocytes.", cite: "OpenStax Microbiology ch. 18" }] },
      { h: "The conjugate trick",
        p: ["The fix is chemical rather than immunological: attach the polysaccharide to a protein.",
          "The B cell still binds the sugar with its receptor, but what it internalises now contains a protein, so it can present peptides from that protein and recruit help — and the help is delivered to a B cell whose antibody is anti-sugar.",
          "Children under two, who respond poorly to plain capsular polysaccharides, respond well to the conjugate, which is why these vaccines changed childhood meningitis."],
        quotes: [{ src: "openstax_microbiology.txt", text: "A conjugate vaccine is a type of subunit vaccine that consists of a protein conjugated to a capsule polysaccharide.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "The subunit vaccines against these pathogens introduce T-independent capsular polysaccharide antigens that result in the production of antibodies that can opsonize the capsule and thus combat the infection; however, children under the age of two years do not respond effectively to these vaccines.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "Children do respond effectively when vaccinated with the conjugate vaccine, in which a protein with T-dependent antigens is conjugated to the capsule polysaccharide.", cite: "OpenStax Microbiology ch. 18" }],
        box: { h: "Why this belongs here", p: ["It is the cleanest example of a glycan determining an immune outcome through its chemistry rather than through a receptor: sugars cannot be presented on MHC, so they cannot recruit T-cell help by themselves.",
          "If an examiner asks what difference it makes that your targets are glycans rather than proteins, this is one of the sharpest answers available."] } },
      { h: "What an activated B cell becomes",
        p: ["Two fates follow activation, and both matter for the next page.",
          "Plasma cells are dedicated factories: the surface receptor disappears and the cell pours out the soluble form of the same specificity.",
          "Memory cells do the opposite — they keep the receptor, stop dividing, and wait, which is what makes the second encounter so different from the first."],
        quotes: [{ src: "openstax_microbiology.txt", text: "Plasma cells are antibody factories that secrete large quantities of antibodies.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "After differentiation, the surface BCRs disappear and the plasma cell secretes pentameric IgM molecules that have the same antigen specificity as the BCRs", cite: "OpenStax Microbiology ch. 18" }] },
    ],
    numbers: [{ q: "A conjugate vaccine carries 1 protein per 4 polysaccharide chains. If a B cell internalises 20 polysaccharide chains through its receptor, how many protein molecules does it take in with them?", answer: 5, unit: "proteins", tol: 0.01, how: "20/4 = 5. Every one of them is a source of peptides for MHC class II, which is the whole point of the conjugation." }],
    cases: [{ title: "a vaccine that works in adults but not in toddlers", story: "A capsular polysaccharide vaccine protects adults reasonably well but gives almost no protection under the age of two.", q: "Explain it in terms of B-cell activation, and say what change fixes it.",
      a: "A plain capsular polysaccharide is a T-independent antigen: the B cell binds it but has nothing to load into MHC class II, so no helper T cell is recruited and the response stays IgM-dominated with little class switching and poor memory — and young children's T-independent responses are especially weak. Conjugating the polysaccharide to a protein supplies peptides for presentation, so help arrives and the anti-sugar response gains class switching, affinity maturation and memory.", cite: "OpenStax Microbiology ch. 18." }],
    words: [["Give two ways a B-cell receptor differs from a T-cell receptor.", "It binds antigen directly without MHC presentation, on free molecules or on intact pathogen surfaces; and it can recognise proteins, polysaccharides and lipids, whereas a T-cell receptor only reads peptides held in an MHC groove."],
      ["Why does a pure polysaccharide antigen give a limited antibody response?", "Because the B cell has nothing it can present on MHC class II, so no helper T cell is recruited. Without that help the response is mostly IgM with little class switching, little affinity maturation and poor memory."]],
    next: "Next: <b>I11</b> follows the same response through time — the lag, the switch from IgM to IgG, and what memory actually changes."
  });

  // ---------------------------------------------------------------- I11
  OL.theory({ id: "ti11", refs: ["openstax_microbiology.txt"], title: "I11 · The response over time", sub: "ten days of nothing, then IgM, then IgG — and the second time is different",
    blurb: "The shape of an antibody response in days: why the first one is slow, what the class switch does to the curve, and exactly what memory buys.",
    refs: [OX],
    lead: ["The antibody response has a characteristic shape in time, and the numbers are worth knowing because an examiner can ask for them and because they explain what a vaccine is for.",
      "The first encounter begins with about ten days during which no antibody can be detected at all — not because nothing is happening, but because binding, presentation, help, activation and proliferation all have to happen first.",
      "IgM then appears and peaks around day 14, class switching begins at about the same moment, and IgG rises to a peak at roughly three weeks (OpenStax Microbiology chapter 18)."],
    source: "Source: OpenStax Microbiology, chapter 18. Full citation under the page.",
    sections: [
      { h: "What the lag period is made of",
        p: ["Ten days of nothing measurable is a long time when a pathogen is dividing, and it is the single best argument for vaccination.",
          "The textbook lists what has to fit into it: a naive B cell binding antigen through its receptor, processing and presentation, helper T-cell activation, B-cell activation and clonal proliferation.",
          "None of those steps can be skipped the first time, and that is precisely what memory removes on the second encounter."],
        quotes: [{ src: "openstax_microbiology.txt", text: "The initial stage of the primary response is a lag period, or latent period, of approximately 10 days, during which no antibody can be detected in serum.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "The end of the lag period is characterized by a rise in IgM levels in the serum, as TH2 cells stimulate B cell differentiation into plasma cells.", cite: "OpenStax Microbiology ch. 18" }] },
      { h: "Run the response and then run it again",
        p: ["The clearest way to hold these numbers is to watch the two curves on the same axes.",
          "In the primary response IgM leads and IgG follows; in the secondary, the lag shrinks to days, IgG dominates, the level is much higher and it stays up for longer because the plasma cells themselves live longer.",
          "The antibodies are also better: affinity maturation means the same specificity now binds its epitope more tightly, which is the molecular half of what memory means."],
        demo: { title: "Watch a primary and a secondary response", lead: "Press to infect. Watch the ten-day silence, then IgM, then the class switch to IgG. Infect again and compare: the second curve is the point of every vaccine.",
          h: 320, state: { t: 0, running: false, exposures: [], series: [], secondDone: false },
          controls: (S, redraw) => [
            OL.h("button", { class: "btn expbtn", onclick: () => { if (!S.running) { S.t = 0; S.series = []; S.exposures = [0]; S.running = true; S.secondDone = false; } else S.exposures.push(S.t); } }, "▶ first exposure / expose again"),
            OL.h("button", { class: "btn", onclick: () => { S.t = 0; S.series = []; S.exposures = []; S.running = false; S.secondDone = false; } }, "↺ clear")],
          tick: (S, dt) => {
            if (!S.running) return;
            S.t += dt * 9;
            if (S.t > 70) { S.running = false; return; }
            const resp = (tt, isSecond) => { const lag = isSecond ? 3 : 10, pk = isSecond ? 8 : 14;
              if (tt < lag) return [0, 0];
              const x = tt - lag;
              const igm = (isSecond ? 0.35 : 1) * 1.0 * Math.exp(-Math.pow((x - (pk - lag)) / 5, 2));
              const igg = (isSecond ? 3.4 : 1) * 1.0 * (1 - Math.exp(-x / 5)) * Math.exp(-x / (isSecond ? 34 : 17));
              return [igm, igg]; };
            let m = 0, g = 0;
            S.exposures.forEach((e0, i) => { const [a, b] = resp(S.t - e0, i > 0); m += a; g += b; });
            S.series.push([S.t, m, g]);
          },
          draw: (c, W, H, S) => {
            const l = 60, r = W - 180, t = 30, b = H - 50;
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.beginPath(); c.moveTo(l, t); c.lineTo(l, b); c.lineTo(r, b); c.stroke();
            const X = d => l + (r - l) * d / 70, Y = v => b - (b - t) * Math.min(1, v / 3.6);
            c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center";
            for (let d = 0; d <= 70; d += 10) c.fillText(String(d), X(d), b + 15);
            c.fillText("days after the first exposure", (l + r) / 2, b + 36);
            c.save(); c.translate(22, (t + b) / 2); c.rotate(-Math.PI / 2); c.fillText("antibody in serum", 0, 0); c.restore();
            S.exposures.forEach((e0, i) => { c.strokeStyle = "#0f172a"; c.setLineDash([4, 4]); c.lineWidth = 1.4;
              c.beginPath(); c.moveTo(X(e0), t); c.lineTo(X(e0), b); c.stroke(); c.setLineDash([]);
              c.fillStyle = "#0f172a"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left";
              c.fillText(i === 0 ? "first exposure" : "exposure " + (i + 1), X(e0) + 4, t + 12); });
            const line = (k, col, w) => { if (S.series.length < 2) return; c.strokeStyle = col; c.lineWidth = w; c.beginPath();
              S.series.forEach((p, i) => { const x = X(p[0]), y = Y(p[k]); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); };
            line(1, "#7c3aed", 2.4); line(2, "#15803d", 3);
            c.fillStyle = "#7c3aed"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("IgM", r + 16, 60);
            c.fillStyle = "#15803d"; c.fillText("IgG", r + 16, 80);
            c.fillStyle = "#475569"; c.font = "11px -apple-system, sans-serif";
            const lines = S.exposures.length === 0 ? ["press the button to", "give the first exposure"]
              : S.exposures.length === 1 ? ["lag about 10 days", "IgM peaks near day 14", "class switch begins", "IgG peaks near day 21", "", "press again to expose", "a second time"]
                : ["second exposure:", "lag only a few days", "IgG much higher", "stays up far longer", "and binds more tightly", "", "that is what memory is"];
            lines.forEach((t2, i) => c.fillText(t2, r + 16, 110 + i * 17));
            c.fillStyle = "#0f172a"; c.font = "12px -apple-system, sans-serif"; c.textAlign = "left";
            c.fillText("day " + S.t.toFixed(0), l + 6, t - 12);
          },
          note: "The shapes here follow the textbook description — lag 10 days, IgM peak 14, IgG peak 21, and a secondary response with a lag of only days and a much higher, longer IgG. The exact curve is illustrative." },
        quotes: [{ src: "openstax_microbiology.txt", text: "IgM levels reach their peak around 14 days after primary antigen exposure; at about this same time, TH2 stimulates antibody class switching, and IgM levels in serum begin to decline.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "Meanwhile, levels of IgG increase until they reach a peak about three weeks into the primary response", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "The lag period is decreased to only a few days and the production of IgG is significantly higher than observed for the primary response", cite: "OpenStax Microbiology ch. 18" }] },
      { h: "What memory actually changes",
        p: ["It is worth being precise here, because memory is easy to describe vaguely and easy to examine on.",
          "Four things differ on the second encounter: the lag is shorter, the amount is higher, the class is mostly IgG rather than IgM, and the antibodies bind their epitope more tightly.",
          "A fifth difference is about duration: the plasma cells made in a secondary response live longer, so protection persists instead of fading quickly."],
        quotes: [{ src: "openstax_microbiology.txt", text: "Subsequent exposures result in a secondary response that is faster and stronger as a result of the body’s memory of the first exposure", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "In addition, the antibodies produced during the secondary response are more effective and bind with higher affinity to the targeted epitopes.", cite: "OpenStax Microbiology ch. 18" },
          { src: "openstax_microbiology.txt", text: "Plasma cells produced during secondary responses live longer than those produced during the primary response, so levels of specific antibody remain elevated for a longer period of time.", cite: "OpenStax Microbiology ch. 18" }],
        box: { h: "Tying it back", p: ["The affinity improvement is the <b>I4</b> story running in reverse: IgM compensated for weak sites with ten arms, and affinity maturation now makes the sites good enough that IgG's two arms suffice.",
          "The germinal centre where that selection happens is in the secondary lymphoid organs of <b>I1</b>, and the help that licenses it comes from the MHC class II route of <b>I6</b>."] } },
    ],
    numbers: [{ q: "A primary response has a 10-day lag and a secondary response a 3-day lag. A pathogen doubles every 8 hours. How many more doublings does it get during the primary lag than during the secondary?", answer: 21, unit: "doublings", tol: 0.02, how: "7 extra days × 3 doublings per day = 21 doublings, a factor of 2²¹ ≈ 2 million in pathogen numbers. That difference is what a vaccine is buying." },
      { q: "If a secondary IgG peak is 10× the primary and stays above half-maximum for 4× as long, by what factor does the total antibody exposure (peak × duration) increase?", answer: 40, unit: "×", tol: 0.02, how: "10 × 4 = 40. Memory changes both the height and the width of the curve." }],
    words: [["List four things that differ between a primary and a secondary antibody response.", "The lag is much shorter (days rather than about ten days); the amount of antibody is far higher; the class is predominantly IgG rather than IgM; and the antibodies bind with higher affinity. The plasma cells also live longer, so the protection lasts."],
      ["Why is there a ten-day lag at all?", "Because every step of the primary response has to happen first: a naive B cell has to find and bind the antigen, process and present it, activate a helper T cell, be activated in turn, and proliferate into a clone. Memory removes almost all of that waiting on the next encounter."]],
    next: "That completes Part 4. The remaining immunology syllabus is Part 5 (when the system fails or overreacts), Part 6 (using it) and the tissue modules I16 to I20."
  });
})();
