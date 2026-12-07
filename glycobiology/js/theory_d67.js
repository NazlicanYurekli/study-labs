// Glycobiology Lab, Theory D6 and D7: where a leukocyte is allowed to go, and glycans as checkpoints and drugs.
// Sources: Silva, Videira and Sackstein 2017; Giovannone et al. 2018; Smith and Bertozzi 2021; van Houtum et al. 2021;
// Essentials of Glycobiology 4th ed. ch. 34 and 57.
const GD67 = (() => {

  // D6: a selectin ligand needs three things at once - a carrier, a core 2 branch on it, and the two capping enzymes.
  // Rules from Silva, Videira and Sackstein 2017: FTVII acts only on sialylated acceptors; FTIV works mainly on glycolipids.
  const CARRIERS = [
    { k: "PSGL-1", cap: 1.0, kind: "O", note: "the main scaffold; the E-selectin-reactive glycoform is CLA" },
    { k: "CD43", cap: 0.55, kind: "O", note: "a second mucin scaffold on monocytes" },
    { k: "CD44 (HCELL)", cap: 0.6, kind: "O", note: "carries E-selectin ligand activity on monocytes" },
    { k: "glycolipids", cap: 0.45, kind: "L", note: "no core 2 needed; the route FTIV mainly uses" }];
  const D6M = {
    v0: 120, N50: 0.9, arrest: 1.3,                    // free-flow velocity in um/s, half-slowing, arrest threshold
    // how complete the capping is on a given carrier class, given the enzyme set
    cap: (E, kind) => {
      if (!E.st3) return 0;                            // without alpha2-3 sialic acid there is no sLe-x at all
      const needCore2 = kind === "O";
      const scaffold = needCore2 ? (E.c2gnt ? 1 : 0.1) : 1;   // core 2 builds the clustered O-glycan stalk
      const fut = Math.min(1, (E.fut7 ? 1 : 0) + (E.fut4 ? (kind === "L" ? 0.8 : 0.25) : 0));
      return scaffold * fut;
    },
    sites: (pick, E) => pick.reduce((a, i) => a + CARRIERS[i].cap * D6M.cap(E, CARRIERS[i].kind), 0),
    vel: N => D6M.v0 / (1 + N / D6M.N50),
    arrests: N => N >= D6M.arrest,
    PRESETS: { monocyte: { pick: [0, 1, 2, 3], E: { st3: true, fut7: true, fut4: true, c2gnt: true } },
      dc: { pick: [0], E: { st3: true, fut7: true, fut4: false, c2gnt: true } },
      ladII: { pick: [0, 1, 2, 3], E: { st3: true, fut7: false, fut4: false, c2gnt: true } } }
  };

  // D7: a tumour growing logistically against immune killing that saturates, because a fixed number of effector cells
  // can only engage so many targets at once. That saturation is what lets a large tumour outrun a working immune system.
  const D7M = {
    r: 0.4, K: 1, kkill: 0.3, E0: 1, h: 0.08, T0: 0.25,    // per day; h is the size at which killing is half-maximal
    // each intervention changes one term, and nothing else
    setup: on => {
      const brake = on.sialidase ? 0 : on.block ? 0.15 : 0.85;   // how much of the Siglec brake is still engaged
      const infil = on.car ? 1.8 : 1;                            // sLe-x-engineered CAR T cells infiltrate better
      return { brake, infil, E: D7M.E0 * infil * (1 - brake) };
    },
    growth: T => D7M.r * T * (1 - T / D7M.K),
    kill: (T, E) => D7M.kkill * E * T / (D7M.h + T),
    maxGrowth: () => D7M.r * D7M.K / 4,                          // the fastest the tumour can ever grow, at T = K/2
    maxKill: E => D7M.kkill * E,                                 // the most the effector pool can ever deliver
    clears: E => D7M.maxKill(E) > D7M.maxGrowth(),               // no escape equilibrium exists above this
    run: (on, { days = 60, dt = 0.004, T0 = D7M.T0 } = {}) => {
      const { E } = D7M.setup(on); let T = T0; const tr = [];
      for (let t = 0; t <= days + 1e-9; t += dt) {
        tr.push([t, T]);
        T += (D7M.growth(T) - D7M.kill(T, E)) * dt;
        T = Math.max(0, Math.min(D7M.K, T));
      }
      return { trace: tr, end: T, E };
    },
    logistic: (t, T0) => D7M.K * T0 * Math.exp(D7M.r * t) / (D7M.K + T0 * (Math.exp(D7M.r * t) - 1))
  };

  const api = { CARRIERS, D6M, D7M };
  if (typeof module !== "undefined") module.exports = api;
  return api;
})();

if (typeof OL !== "undefined") (() => {
  const { CARRIERS, D6M, D7M } = GD67;

  // ---------------------------------------------------------------- D6
  OL.theory({ id: "td6", refs: ["essentials4/ch34.txt", "papers/silva2017.txt", "papers/smith2021.txt", "papers/giovannone2018.txt"], title: "D6 · Leukocyte trafficking",
    sub: "the determinant is the same on every cell, so what differs is which protein carries it",
    blurb: "Sialyl Lewis x is one tetrasaccharide, but a cell only rolls if that tetrasaccharide sits on the right scaffold, built by the right enzymes. Equip a leukocyte yourself and send it down a flow chamber.",
    refs: ["papers/silva2017.txt", "papers/giovannone2018.txt", "essentials4/ch34.txt"],
    lead: ["Leaving the bloodstream is a sequence: tether, roll, arrest, cross, and the first two steps are done by selectins reading a glycan.",
      "The glycan is sialyl Lewis x, Siaα2-3Galβ1-4(Fucα1-3)GlcNAc, which Silva, Videira and Sackstein 2017 call the prototypical E-selectin-binding determinant.",
      "What makes trafficking selective is not the determinant, which is shared, but the scaffold it is clustered on and the enzymes a given cell happens to be running."],
    source: "Sources: Silva, Videira and Sackstein 2017; Giovannone et al. 2018; Essentials of Glycobiology 4th ed. ch. 34. Full citations under the page.",
    sections: [
      { h: "Rolling is adhesion that is designed to break",
        p: ["A rolling bond has to form fast and let go fast, or the cell would either fly past or stop dead and be torn off.",
          "Essentials ch. 34 states it directly: rolling is a form of adhesion that requires rapid formation and dissociation of bonds between selectins and their ligands.",
          "The point of rolling is not adhesion itself but sampling: a rolling cell is slow enough to read the chemokines displayed on the endothelium, and that reading is what activates its integrins and stops it."],
        quotes: [{ src: "essentials4/ch34.txt", text: "Rolling is a form of adhesion that requires rapid formation and dissociation of bonds between selectins and their ligands.", cite: "Essentials ch. 34" },
          { src: "essentials4/ch34.txt", text: "Rolling adhesion enables leukocytes to encounter endothelium-bound chemokines.", cite: "Essentials ch. 34" },
          { src: "essentials4/ch34.txt", text: "Signaling through chemokine receptors cooperates with signaling through selectin ligands to activate leukocyte integrins, which bind to immunoglobulin superfamily ligands on endothelial cells to slow rolling velocities and arrest leukocytes on vascular surfaces.", cite: "Essentials ch. 34" }] },

      { h: "One determinant, several carriers",
        p: ["The same tetrasaccharide does different work depending on what it is attached to, because selectin binding needs the determinant clustered along a long stalk, not scattered.",
          "On PSGL-1 the sialylated, fucosylated core 2 O-glycans are cluster-distributed along the stalk region, which is what gives that molecule its binding activity.",
          "And the carrier set is cell-specific: Silva, Videira and Sackstein 2017 report that human classical monocytes display sialyl Lewis x on PSGL-1, CD43, CD44 and glycosphingolipids, while circulating dendritic cells display it on PSGL-1 alone."],
        list: [["PSGL-1", "the main scaffold on every type; its E-selectin-reactive glycoform is called the cutaneous lymphocyte antigen (CLA)."],
          ["CD43 and CD44", "further mucin-type scaffolds, used by monocytes but not by circulating dendritic cells."],
          ["glycosphingolipids", "a lipid-borne route that needs no core 2 branch, and the one FTIV mainly serves."]],
        quotes: [{ src: "papers/silva2017.txt", text: "Human classical monocytes greatly display sLex decorations on an array of protein scaffolds, consisting of P-selectin glycoprotein ligand-1 (PSGL-1), CD43 and CD44, and GSLs (), whereas human circulating DCs appear to display sLex solely on PSGL-1", cite: "Silva, Videira and Sackstein 2017" },
          { src: "papers/silva2017.txt", text: "E-selectin binding activity of PSGL-1 is conferred by sialylated and fucosylated core 2-based-O-glycans that are cluster-distributed along the stalk region of the PSGL-1 extracellular domain", cite: "Silva, Videira and Sackstein 2017" },
          { src: "papers/silva2017.txt", text: "The cutaneous lymphocyte antigen (CLA) is the E-selectin-reactive glycoform of PSGL-1.", cite: "Silva, Videira and Sackstein 2017" },
          { src: "papers/silva2017.txt", text: "PSGL-1 is a transmembrane 240-kDa homodimeric, mucin-like glycoprotein expressed on leukocytes (and, reportedly, on some activated endothelial cells) that plays a crucial role in the homing of leukocytes into inflamed tissue", cite: "Silva, Videira and Sackstein 2017" }] },

      { h: "Equip a leukocyte and send it down the chamber",
        p: ["Three things must be true at once: a carrier with a long clustered stalk, an α2-3 sialic acid, and an α1-3 fucose on top of it.",
          "The order matters, because FTVII can only act on sialylated type 2 lactosamines, so taking away the sialyltransferase does not merely remove one sugar — it removes the acceptor the fucosyltransferase needs.",
          "Try the preset for leukocyte adhesion deficiency II, where fucosylation is lost: every carrier is still there, every stalk is still there, and the cell does not roll at all."],
        demo: { title: "Build the trafficking equipment", lead: "Choose the carriers and the enzymes, then send the cell down the flow chamber. The velocity is what a video microscope would measure.",
          h: 330, w: 920,
          state: { pick: [0, 1, 2, 3], E: { st3: true, fut7: true, fut4: true, c2gnt: true }, x: 0 },
          controls: (S, redraw) => {
            const car = CARRIERS.map((C, i) => { const b = OL.h("button", { class: "btn", onclick: () => { const j = S.pick.indexOf(i); j < 0 ? S.pick.push(i) : S.pick.splice(j, 1); S.pick.sort(); redraw(); } }, C.k);
              b.sync = St => { b.style.background = St.pick.includes(i) ? "#1d4ed8" : ""; b.style.color = St.pick.includes(i) ? "#fff" : ""; }; return b; });
            const enz = [["ST3Gal-IV (α2-3 Sia)", "st3"], ["FTVII (α1-3 Fuc)", "fut7"], ["FTIV (α1-3 Fuc)", "fut4"], ["C2GnT (core 2)", "c2gnt"]]
              .map(([lab, key]) => { const b = OL.h("button", { class: "btn", onclick: () => { S.E[key] = !S.E[key]; redraw(); } }, lab);
                b.sync = St => { b.style.background = St.E[key] ? "#15803d" : ""; b.style.color = St.E[key] ? "#fff" : ""; }; return b; });
            const pre = (lab, key) => OL.h("button", { class: "btn", onclick: () => { const P = D6M.PRESETS[key]; S.pick = P.pick.slice(); S.E = { ...P.E }; redraw(); } }, lab);
            return car.concat(enz, [pre("↺ a monocyte", "monocyte"), pre("↺ a circulating dendritic cell", "dc"), pre("↺ no fucosylation (LAD II)", "ladII")]);
          },
          tick: (S, dt) => { const N = D6M.sites(S.pick, S.E); S.x = (S.x + D6M.vel(N) * dt * 0.9) % 1000; },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const N = D6M.sites(S.pick, S.E), v = D6M.vel(N), stop = D6M.arrests(N);
            // the flow chamber
            const vy = 70, vh = 96, vx = 24, vw = W - 300;
            c.fillStyle = "#fee2e2"; c.fillRect(vx, vy, vw, vh);
            c.strokeStyle = "#b91c1c"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(vx, vy + vh); c.lineTo(vx + vw, vy + vh); c.stroke();
            c.fillStyle = "#7f1d1d"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "left"; c.fillText("inflamed endothelium, E-selectin on top", vx + 6, vy + vh + 16);
            for (let x = vx + 14; x < vx + vw; x += 26) { c.strokeStyle = "#b91c1c"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, vy + vh); c.lineTo(x, vy + vh - 13); c.stroke(); c.fillStyle = "#b91c1c"; c.beginPath(); c.arc(x, vy + vh - 16, 4, 0, 2 * Math.PI); c.fill(); }
            c.fillStyle = "#94a3b8"; c.textAlign = "right"; c.fillText("flow →", vx + vw - 6, vy + 16);
            const cxp = stop ? vx + vw * 0.62 : vx + 40 + (S.x / 1000) * (vw - 90);
            c.fillStyle = "#e0e7ff"; c.strokeStyle = "#1d4ed8"; c.lineWidth = 2;
            c.beginPath(); c.arc(cxp, vy + vh - 30, 26, 0, 2 * Math.PI); c.fill(); c.stroke();
            const nSticks = Math.min(8, Math.round(N * 5));
            for (let i = 0; i < nSticks; i++) { const a = Math.PI * (0.18 + i * 0.64 / Math.max(1, nSticks - 1)); const sx = cxp - Math.cos(a) * 26, sy = vy + vh - 30 + Math.sin(a) * 26;
              c.strokeStyle = "#0891b2"; c.lineWidth = 1.8; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx, sy + 8); c.stroke(); SNFG.symbol(c, sx, sy + 13, "Neu5Ac", 7, { lw: 0.5 }); }
            c.fillStyle = stop ? "#15803d" : N > 0.2 ? "#b45309" : "#b91c1c"; c.font = "bold 12px -apple-system, sans-serif"; c.textAlign = "center";
            c.fillText(stop ? "arrested" : N > 0.2 ? "rolling" : "free flow: it never touches", cxp, vy + vh - 66);
            // the scoreboard
            const sx0 = vx, sy0 = vy + vh + 44;
            c.textAlign = "left"; c.font = "11.5px -apple-system, sans-serif";
            CARRIERS.forEach((C, i) => {
              const on = S.pick.includes(i), f = on ? D6M.cap(S.E, C.kind) : 0, y = sy0 + i * 26;
              c.fillStyle = on ? "#334155" : "#cbd5e1"; c.fillText(C.k, sx0, y + 11);
              c.fillStyle = "#e2e8f0"; c.fillRect(sx0 + 130, y, 150, 13);
              c.fillStyle = f > 0.5 ? "#1d4ed8" : f > 0 ? "#f59e0b" : "#fca5a5"; c.fillRect(sx0 + 130, y, 150 * (on ? C.cap * f : 0), 13);
              c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif"; c.fillText(on ? (f === 0 ? "carrier present, no sLeˣ on it" : C.note) : "not used", sx0 + 292, y + 11);
              c.font = "11.5px -apple-system, sans-serif";
            });
            // the right-hand readout
            const rx = W - 250;
            c.fillStyle = "#0f172a"; c.font = "bold 13px -apple-system, sans-serif"; c.fillText("rolling velocity", rx, vy + 6);
            c.fillStyle = stop ? "#15803d" : "#1d4ed8"; c.font = "bold 24px -apple-system, sans-serif";
            c.fillText(stop ? "0" : v.toFixed(0), rx, vy + 36); c.font = "12px -apple-system, sans-serif"; c.fillStyle = "#64748b";
            c.fillText("µm per second", rx + (stop ? 16 : 44), vy + 36);
            c.fillStyle = "#334155"; c.font = "11.5px -apple-system, sans-serif";
            c.fillText("sLeˣ sites (arbitrary): " + N.toFixed(2), rx, vy + 62);
            c.fillText("arrest needs " + D6M.arrest.toFixed(1), rx, vy + 80);
            if (!S.E.st3) { c.fillStyle = "#b91c1c"; c.fillText("no α2-3 sialic acid, so FTVII", rx, vy + 108); c.fillText("has no acceptor at all", rx, vy + 124); }
            else if (!S.E.fut7 && !S.E.fut4) { c.fillStyle = "#b91c1c"; c.fillText("no α1-3 fucose: the determinant", rx, vy + 108); c.fillText("is never finished", rx, vy + 124); }
            else if (!S.E.c2gnt) { c.fillStyle = "#b45309"; c.fillText("no core 2: the mucin stalks lose", rx, vy + 108); c.fillText("their clusters, lipids carry on", rx, vy + 124); }
          },
          readout: S => {
            const N = D6M.sites(S.pick, S.E);
            return "sites <b>" + N.toFixed(2) + "</b> · velocity <b>" + (D6M.arrests(N) ? "0 (arrested)" : D6M.vel(N).toFixed(0) + " µm/s") + "</b> · " +
              (N === 0 ? "nothing to bind: the cell stays in the stream and never reaches the tissue."
                : D6M.arrests(N) ? "enough clustered sialyl Lewis x to slow down and stop, so the integrins can take over."
                  : "it rolls but does not stop: in a real vessel it would be washed on to the next segment.");
          },
          note: "A teaching model. What comes from Silva, Videira and Sackstein 2017 is which carriers each cell type uses, that FTVII acts only on sialylated acceptors, that FTIV works mainly through glycolipids, and that PSGL-1 needs clustered core 2 O-glycans. The velocities and the arrest threshold are illustrative." },
        quotes: [{ src: "papers/silva2017.txt", text: "Uniquely, FTVII can only act on sialylated type 2 lactosamines, yielding sLex and di/tri-fucosyl-sLex-structures (, ), whereas FTIX is known to synthesize mostly Lex", cite: "Silva, Videira and Sackstein 2017" },
          { src: "papers/silva2017.txt", text: "Importantly, E-selectin binding activity conferred by murine FTIV, but not by FTVII, apparently occurs mainly on glycolipids rather than glycoproteins ().", cite: "Silva, Videira and Sackstein 2017" },
          { src: "papers/silva2017.txt", text: "Assembly of sLex is driven by the terminal addition of Sia (to Gal) and of Fuc (to GlcNAc) through the action of α(2,3)-sialyltransferases and α(1,3)-fucosyltransferases (FTs), respectively, on type 2 lactosamine (LacNAc) chains", cite: "Silva, Videira and Sackstein 2017" },
          { src: "papers/silva2017.txt", text: "In fact, murine leukocytes lacking FTVII show poor adhesive contacts with E- and P-selectin, indicating that this FT plays a prominent role in murine E-selectin ligand biosynthesis", cite: "Silva, Videira and Sackstein 2017" }] },

      { h: "A cell can be re-equipped",
        p: ["Because the determinant is enzymatic rather than genetic, a cell's address can be rewritten from outside.",
          "Silva, Videira and Sackstein 2017 note that G-CSF raises E-selectin ligands on human myeloid cells along with the genes for ST3Gal-IV, FTIV and FTVII, which is the cell doing it to itself.",
          "Smith and Bertozzi 2021 describe the engineered version: CAR T cells with enforced sialyl Lewis x expression, to boost E-selectin ligand display and get more of them into the marrow, which is module D7's territory."],
        quotes: [{ src: "papers/silva2017.txt", text: "Interestingly, human myeloid cells treated with granulocyte-colony stimulating factor (G-CSF) show increased cell surface expression of E-selectin ligands associated with significant increases in gene expression of the glycosyltransferases ST3Gal-IV, FTIV, and FTVII ().", cite: "Silva, Videira and Sackstein 2017" },
          { src: "papers/smith2021.txt", text: "These approaches include nanoparticles decorated with P-selectin ligands for targeted drug delivery, and chimeric antigen receptor (CAR) T cells with enforced expression of sLex to boost E-selectin ligand display and increase infiltration into the marrow.", cite: "Smith and Bertozzi 2021" },
          { src: "papers/giovannone2018.txt", text: "In T cells, acquisition of PNA binding by activated T cells and thymocytes has been linked with altered tissue homing patterns, cell signaling, and survival.", cite: "Giovannone et al. 2018" }],
        box: { h: "Where this sits in this course", p: ["This is the clearest case in immunology of a glycan acting as an address, and of the carrier mattering as much as the sugar — the same argument your two-colour panel makes in <b>D1</b>.",
          "The mechanics of the bond itself, including the catch-bond behaviour and the shear threshold, are in the interactive module <b>G8</b>."] } }
    ],
    numbers: [{ q: "A cell rolls at 120 µm/s with no ligand, and the velocity follows v₀/(1 + N/0.9). At how many sites N does it roll at 30 µm/s?", answer: 2.7, unit: "sites", tol: 0.05, how: "120/(1 + N/0.9) = 30 gives 1 + N/0.9 = 4, so N = 2.7. Four times slower needs three times the half-slowing number of sites: slowing down is not linear in ligand." },
      { q: "A monocyte uses four carriers with relative capacities 1.00, 0.55, 0.60 and 0.45. A dendritic cell uses only PSGL-1. With all enzymes present, what fraction of the monocyte's sites does the dendritic cell have?", answer: 38, unit: "%", tol: 1, how: "1.00/(1.00 + 0.55 + 0.60 + 0.45) = 1.00/2.60 = 0.385. The determinant is identical on both; the difference is entirely in how many scaffolds carry it." }],
    cases: [{ title: "a child whose neutrophils never leave the vessel", story: "A child has repeated bacterial infections with no pus at the infected sites. The neutrophils are present in the blood in normal or raised numbers and carry normal PSGL-1, CD43 and CD44, but they do not roll on E-selectin in a flow chamber.",
      q: "Which enzymatic step is missing, and why does normal carrier protein not help?",
      a: "The α1-3 fucosylation step. Sialyl Lewis x needs a sialic acid and a fucose on the same lactosamine; without the fucosyltransferase the determinant is never completed, so every scaffold is present and every stalk is in place but none of them binds a selectin. No rolling means no arrest, no transmigration and no pus, while the cells accumulate in the blood instead. This is the pattern of leukocyte adhesion deficiency II, a congenital disorder of glycosylation of fucose metabolism.", cite: "Silva, Videira and Sackstein 2017; Essentials of Glycobiology 4th ed. ch. 34 and 45." }],
    words: [["Why does removing the α2-3 sialyltransferase do more damage than removing one sugar?", "Because FTVII can only act on an already sialylated type 2 lactosamine. Without the sialic acid the fucosyltransferase has no acceptor, so both of the two capping steps are lost from one deletion, and the determinant cannot be built at all."],
      ["Two cells carry the same amount of sialyl Lewis x but only one rolls. Give a reason.", "Clustering. Selectin binding needs the determinant presented repeatedly along a long stalk, as it is on the core 2 O-glycans distributed along PSGL-1's extracellular domain; the same total amount scattered over short glycans on many different proteins does not give the multivalent grip that rolling needs."]],
    next: "Next in the Theory section: <b>D7</b>, what happens when these same glycans are treated as drug targets."
  });

  // ---------------------------------------------------------------- D7
  OL.theory({ id: "td7", refs: ["papers/smith2021.txt", "papers/vanhoutum2021.txt"], title: "D7 · Glycans as immune checkpoints and drug targets",
    sub: "a brake made of sugar can be cut off with an enzyme",
    blurb: "The Siglec-sialoglycan axis behaves like a checkpoint, and unlike a protein checkpoint it can be attacked at the ligand: an antibody-sialidase conjugate strips the ligands off the target cell. Run a tumour experiment and compare the interventions.",
    refs: ["papers/smith2021.txt", "papers/vanhoutum2021.txt", "essentials4/ch57.txt"],
    lead: ["A checkpoint is any inhibitory receptor whose engagement stops an immune cell doing its job, and the Siglecs qualify: van Houtum et al. 2021 point out that most of them carry inhibitory motifs comparable to PD-1.",
      "The difference that matters for a drug is on the other side of the contact: PD-L1 is a protein and has to be blocked with an antibody, while a Siglec ligand is a sialic acid and can simply be cut off.",
      "Smith and Bertozzi 2021 describe the device that does it: an antibody directed against a tumour antigen, conjugated to a broad-acting sialidase, so the enzyme is delivered only where the antigen is."],
    source: "Sources: Smith and Bertozzi 2021; van Houtum et al. 2021; Essentials of Glycobiology 4th ed. ch. 57. Full citations under the page.",
    sections: [
      { h: "Why hypersialylation counts as evasion",
        p: ["The association between sialic acid and cancer is old; the mechanism is recent.",
          "Smith and Bertozzi 2021 record that increased sialic acid on malignant cells was seen in the 1960s and that desialylated tumours engrafted less well, but that the field stalled without a mechanism.",
          "The experiment that settled it was an immunological control: desialylated fibrosarcoma cells grew more slowly than sialylated ones only in immunocompetent mice and not in irradiated ones, so the sialic acid was working on the immune system, not on the tumour cell's own growth."],
        quotes: [{ src: "papers/smith2021.txt", text: "The first hints that sialic acids are important in tumorigenesis came from studies in the 1960s, in which increased sialic acid content was observed on malignant cells and desialylated tumours exhibited reduced engraftment in in vivo models.", cite: "Smith and Bertozzi 2021" },
          { src: "papers/smith2021.txt", text: "The observation that desialylated fibrosarcoma cells proliferated slower than their fully sialylated counterparts only in immunocompetent, and not irradiated, mice reinvigorated the field and clearly established that tumour sialic acids play a role in immune evasion.", cite: "Smith and Bertozzi 2021" },
          { src: "papers/vanhoutum2021.txt", text: "At the same time, enhanced Siglec ligand expression has been reported for several tumor types as a result of aberrant glycosylation, glycan modifications, and the increased expression of sialoglycans on proteins and lipids.", cite: "van Houtum et al. 2021" },
          { src: "papers/vanhoutum2021.txt", text: "Siglec expression on tumor-infiltrating immune cells appears increased in the immune suppressive microenvironment.", cite: "van Houtum et al. 2021" }] },

      { h: "Three ways to take the brake off, and one to get more cells in",
        p: ["Each intervention changes exactly one term, which is why they combine sensibly.",
          "An antibody-sialidase conjugate removes the ligand, a blocking antibody occupies the receptor, and an engineered CAR T cell does neither — it changes how many effectors arrive in the first place.",
          "The first-generation conjugate was trastuzumab carrying a bacterial sialidase, and Smith and Bertozzi 2021 report that it removed Siglec ligands on breast cancer cells and boosted NK-cell antibody-dependent cellular cytotoxicity against resistant lines in vitro."],
        list: [["antibody-sialidase conjugate", "cuts the ligand off the target cell, and only where the targeting antibody binds."],
          ["Siglec blockade", "occupies the receptor on the immune cell; the ligands stay, so any residual engagement stays too."],
          ["glyco-engineered CAR T cells", "enforced sialyl Lewis x raises E-selectin ligand display and gets more cells into the tissue (module D6)."],
          ["glycomimetic selectin inhibitors", "the other direction: block adhesion rather than release killing, as with rivipansel and the earlier Cylexin."]],
        quotes: [{ src: "papers/smith2021.txt", text: "Antibody–enzyme conjugates comprise antibodies directed to target cell-specific antigens conjugated to a glycocalyx editing enzyme such as a sialidase.", cite: "Smith and Bertozzi 2021" },
          { src: "papers/smith2021.txt", text: "In the case of an antibody–sialidase conjugate, removal of sialic acid destroys Siglec ligands, thereby antagonizing immune cell Siglecs.", cite: "Smith and Bertozzi 2021" },
          { src: "papers/smith2021.txt", text: "The first-generation antibody enzyme conjugate, consisting of an anti-HER2 antibody (trastuzumab) conjugated to a bacterial sialidase, removed Siglec ligands on breast cancer cells, boosting natural killer cell antibody-dependent cellular cytotoxicity against resistant breast cancer lines in vitro.", cite: "Smith and Bertozzi 2021" },
          { src: "papers/smith2021.txt", text: "Instead, Siglec interactions can be inhibited by complete desialylation.", cite: "Smith and Bertozzi 2021" }] },

      { h: "Run the experiment and keep the curves",
        p: ["The model below has two parts: a tumour that grows logistically, and immune killing that saturates, because a fixed number of effector cells can only engage so many targets at a time.",
          "That saturation is what makes escape possible at all: the tumour's fastest growth is rK/4 = 0.1 per day, so if the effector pool cannot deliver more than that, there is a size above which it never catches up.",
          "Watch what the CAR T intervention does on its own: 1.8 times as many effectors arriving into a brake that is still 85 % engaged does not reach the threshold, which is the whole argument for combining it with something that releases the brake."],
        demo: { title: "A tumour, a brake, and three ways to interfere", lead: "Switch interventions on and press run. Each run leaves its curve behind, so you can compare them.",
          h: 340, w: 920,
          state: { on: { sialidase: false, block: false, car: false }, t: 0, run: false, cur: null, keep: [] },
          controls: (S, redraw) => {
            const tog = (lab, key, col) => { const b = OL.h("button", { class: "btn", onclick: () => { S.on[key] = !S.on[key]; if (key === "sialidase" && S.on[key]) S.on.block = false; if (key === "block" && S.on[key]) S.on.sialidase = false; redraw(); } }, lab);
              b.sync = St => { b.style.background = St.on[key] ? col : ""; b.style.color = St.on[key] ? "#fff" : ""; }; return b; };
            const go = () => { const res = D7M.run({ ...S.on });
              const name = [S.on.sialidase ? "antibody-sialidase" : null, S.on.block ? "Siglec blockade" : null, S.on.car ? "sLeˣ CAR T" : null].filter(Boolean).join(" + ") || "no intervention";
              S.cur = { ...res, name, on: { ...S.on } };
              S.keep = S.keep.filter(x => x.name !== name).concat([S.cur]); if (S.keep.length > 4) S.keep.shift();
              S.t = 0; S.run = true; redraw(); };
            return [tog("antibody-sialidase conjugate", "sialidase", "#15803d"), tog("Siglec-7 blocking antibody", "block", "#1d4ed8"),
              tog("sLeˣ-engineered CAR T cells", "car", "#ea580c"),
              OL.h("button", { class: "btn", onclick: go }, "▶ run 60 days"),
              OL.h("button", { class: "btn", onclick: () => { S.keep = []; S.cur = null; S.t = 0; S.run = false; redraw(); } }, "↺ clear")];
          },
          tick: (S, dt) => { if (S.run) { S.t += dt * 16; if (S.t >= 60) { S.t = 60; S.run = false; } } },
          draw: (c, W, H, S) => {
            c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
            const px = 60, py = 30, pw = W - px - 250, ph = 240;
            c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(px, py, pw, ph);
            c.fillStyle = "#64748b"; c.font = "10.5px -apple-system, sans-serif"; c.textAlign = "center";
            for (let d = 0; d <= 60; d += 10) { const x = px + d / 60 * pw; c.fillText(String(d), x, py + ph + 15); }
            c.fillText("days", px + pw / 2, py + ph + 30);
            c.save(); c.translate(20, py + ph / 2); c.rotate(-Math.PI / 2); c.fillText("tumour size (fraction of the limit)", 0, 0); c.restore();
            c.textAlign = "right"; for (const f of [0, 0.5, 1]) { c.fillText(f.toFixed(1), px - 6, py + ph - f * ph + 4);
              c.strokeStyle = "#f1f5f9"; c.beginPath(); c.moveTo(px, py + ph - f * ph); c.lineTo(px + pw, py + ph - f * ph); c.stroke(); }
            const colOf = o => o.sialidase && o.car ? "#7c3aed" : o.sialidase ? "#15803d" : o.block ? "#1d4ed8" : o.car ? "#ea580c" : "#334155";
            S.keep.forEach(tr => {
              const last = tr === S.cur, tEnd = last ? S.t : 60;
              c.strokeStyle = colOf(tr.on); c.lineWidth = last ? 2.6 : 1.6; c.globalAlpha = last ? 1 : 0.45; c.beginPath();
              let first = true;
              for (const [t, v] of tr.trace) { if (t > tEnd) break; const x = px + t / 60 * pw, y = py + ph - v * ph; first ? c.moveTo(x, y) : c.lineTo(x, y); first = false; }
              c.stroke(); c.globalAlpha = 1;
            });
            if (!S.keep.length) { c.fillStyle = "#64748b"; c.textAlign = "center"; c.font = "12px -apple-system, sans-serif"; c.fillText("press run to add a curve", px + pw / 2, py + ph / 2); }
            const lx = px + pw + 18; c.textAlign = "left"; c.font = "11px -apple-system, sans-serif";
            S.keep.forEach((tr, i) => { c.fillStyle = colOf(tr.on); c.fillRect(lx, py + 6 + i * 34, 12, 3);
              c.fillStyle = "#334155"; c.fillText(tr.name, lx + 18, py + 11 + i * 34);
              c.fillStyle = "#64748b"; c.fillText("day 60: " + (tr.end * 100).toFixed(0) + " % of the limit", lx + 18, py + 24 + i * 34); });
            const st = D7M.setup(S.on);
            c.fillStyle = "#0f172a"; c.font = "bold 11.5px -apple-system, sans-serif"; c.fillText("current setting", lx, py + 170);
            c.font = "11px -apple-system, sans-serif"; c.fillStyle = "#334155";
            c.fillText("Siglec brake still engaged: " + (st.brake * 100).toFixed(0) + " %", lx, py + 190);
            c.fillText("effectors arriving: ×" + st.infil.toFixed(1), lx, py + 206);
            c.fillText("most killing it can deliver: " + D7M.maxKill(st.E).toFixed(3) + "/day", lx, py + 222);
            c.fillStyle = D7M.clears(st.E) ? "#15803d" : "#b91c1c";
            c.fillText(D7M.clears(st.E) ? "killing beats growth at every size" : "the tumour can outgrow the killing", lx, py + 242);
          },
          readout: S => {
            const base = D7M.run({}), now = D7M.run({ ...S.on });
            return "With no intervention the tumour reaches <b>" + (base.end * 100).toFixed(0) + " %</b> of the limit by day 60; with this setting, <b>" + (now.end * 100).toFixed(0) +
              " %</b>. The tumour can only be cleared when the effector pool delivers more than the fastest growth rate, rK/4 = " + D7M.maxGrowth().toFixed(2) +
              " per day; here it delivers at most " + D7M.maxKill(D7M.setup(S.on).E).toFixed(3) + ".";
          },
          note: "A teaching model, and deliberately a simple one: logistic growth minus killing that saturates with tumour size, which is what lets a large tumour escape a working immune system. What comes from the sources is that the Siglec axis is inhibitory and ligand-based, that an antibody-sialidase conjugate removes the ligand and boosts NK killing, and that sLeˣ-engineered CAR T cells infiltrate better. The rates are illustrative. One property is worth noticing: the model is bistable, so with no intervention at all a tumour of 1 % is cleared while one of 25 % escapes — the same immune system, two outcomes, decided by the size it was found at." },
        quotes: [{ src: "papers/vanhoutum2021.txt", text: "Siglec signaling has been identified as important regulator of anti-tumor immunity in the TME, but the key factors contributing to Siglec activation by tumor-associated sialoglycans are diverse and poorly defined.", cite: "van Houtum et al. 2021" },
          { src: "papers/vanhoutum2021.txt", text: "Among others, Siglec activation and signaling are co-determined by their expression levels, cell surface distribution, and their binding preferences for cis- and trans-ligands in the TME.", cite: "van Houtum et al. 2021" }] },

      { h: "The failures are as instructive as the successes",
        p: ["Glycan-directed drugs have a long record of near misses, and the reasons are worth knowing before you propose one.",
          "The first selectin blocker, Cylexin, reduced neutrophilic inflammation in animal models and then failed its phase II trial in infants undergoing cardiac surgery, and the programme was cancelled.",
          "The response was not to abandon the target but to stop using the oligosaccharide itself: later compounds kept the parts of sialyl Lewis x that do the binding and replaced the rest with easier chemistry."],
        quotes: [{ src: "papers/smith2021.txt", text: "The resulting glycomimetic drug, Cylexin (CY-1503), comprising sLex β-linked to a methyl-protected GalNAc, reduced neutrophilic inflammation after myocardial ischaemia in animal models.", cite: "Smith and Bertozzi 2021" },
          { src: "papers/smith2021.txt", text: "Ultimately, a phase II trial (NCT00226369) (Table ) found that Cylexin was not effective in reducing myocardial infarctions in infants undergoing cardiac surgery and led to cancellation of the programme.", cite: "Smith and Bertozzi 2021" },
          { src: "papers/smith2021.txt", text: "This information was incorporated into the design of GlycoMimetics’ pan-selectin inhibitor, rivipansel (GMI-1070), which retained moieties analogous to the sLex tetrasaccharide, the carboxylic acid of sialic acid, and included a sulfated naphthalene group to mimic the sulfotyrosines in PSGL1 (ref.", cite: "Smith and Bertozzi 2021" },
          { src: "papers/smith2021.txt", text: "At best, pathways for glycan biosynthesis can be inhibited or engineered, and synthetic glycans on polymeric carriers can be added into a system, leaving researchers to deconvolute the pleiotropic effects of these treatments.", cite: "Smith and Bertozzi 2021" }],
        box: { h: "Where this sits in this course", p: ["This is the “so what” of Part D, and the paragraph your introduction needs: the glycans you map are not only markers, they are the ligands of inhibitory receptors, and they are being removed with enzymes in the clinic.",
          "It also sets up a fair question about your own method: if a sialidase changes what an NK cell does, then the fixation and labelling steps in <b>G10</b> had better not be changing the sialic acid you are trying to count."] } }
    ],
    numbers: [{ q: "A tumour follows rT(1 − T/K) with r = 0.4 per day and K = 1. What is the fastest it can ever grow, in units of K per day?", answer: 0.1, unit: "per day", tol: 0.005, how: "The logistic term peaks at T = K/2, where it equals rK/4 = 0.4/4 = 0.1 per day. Any effector pool that cannot remove cells faster than that leaves a tumour size at which escape is permanent, however long you wait." },
      { q: "If the Siglec brake removes 85 % of the effector pressure, by what factor does cutting the ligand off restore it?", answer: 6.67, unit: "fold", tol: 0.05, how: "1/(1 − 0.85) = 6.67. The same arithmetic explains why a blockade that leaves 15 % of the brake engaged gives most, but not all, of the benefit." }],
    cases: [{ title: "a CAR T product that reaches the tumour and does nothing", story: "A CAR T product engineered to express sialyl Lewis x infiltrates a solid tumour far better than the parent product, but the tumour grows at the same rate.",
      q: "Give the glycan explanation and the experiment that would test it.",
      a: "Getting more effectors in only helps if the effectors can act once they arrive. If the tumour is hypersialylated, every arriving cell meets engaged inhibitory Siglecs, so the killing pressure per cell is near zero and multiplying the number of cells multiplies almost nothing. The test is to combine: treat with an antibody-sialidase conjugate directed at a tumour antigen, or block Siglec-7 and -9 on the CAR T cells, and see whether infiltration now translates into killing. A control for the infiltration itself is to measure cell numbers in the tumour, which should be unchanged by the sialidase.", cite: "Smith and Bertozzi 2021; van Houtum et al. 2021." }],
    words: [["Why is a Siglec checkpoint easier to attack at the ligand than a PD-1 checkpoint?", "PD-L1 is a protein, so the only way to remove it is to block it or to stop the cell making it. A Siglec ligand is a sialic acid put on by an enzyme, so it can be cut off by another enzyme, and an antibody-sialidase conjugate delivers that enzyme only to cells carrying the chosen antigen."],
      ["What did the irradiated-mouse experiment prove, and why was the control necessary?", "It proved that tumour sialic acid works through the immune system rather than through the tumour cell itself. Desialylated cells grew more slowly only in immunocompetent mice; in irradiated mice the difference disappeared, which rules out the simpler explanation that removing sialic acid damages the cell's own growth."]],
    next: "Part D is complete. Next in the Theory section: Part E, where the same glycan changes are read as the cancer cell's own programme."
  });
})();
