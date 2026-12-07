// Immunology Lab: the models behind the tissue modules I16-I20.
// Every one is checked in Builders/tests/test_tissue.js against a limit that can be worked out by hand,
// so each page can show a prediction beside the number its own simulation produces.
const TIS = (() => {

  // ---------------------------------------------------------------- I16 the wound
  // Neutrophils arrive first and are cleared; macrophages arrive and switch from the inflammatory to the
  // repair program; fibroblasts follow the repair signal and lay matrix; the wound closes as matrix fills it.
  // The switch rate is the one knob that decides whether the wound closes or becomes chronic.
  const WOUND = {
    aN: 2.2, dN: 0.9,          // neutrophil recruitment and clearance, per day
    aM: 0.8, dM: 0.25,         // macrophage recruitment and loss
    sw: 0.8,                   // M1 -> M2 switch rate, per day: the knob this page is about
    fb: 0.5,                   // an open wound keeps recruiting inflammatory macrophages: the feedback
    aF: 0.9, dF: 0.35,         // fibroblast response to the repair signal
    kMat: 0.75,                // matrix deposition into the remaining defect
    kDamage: 0.3,              // matrix lost to continuing inflammatory damage
    run: (opt = {}) => {
      const P = { ...WOUND, ...opt };
      const days = opt.days || 30, dt = opt.dt || 0.002;
      let N = 0, M1 = 0, M2 = 0, F = 0, mat = 0;
      const insult = t => Math.exp(-t / 0.6);                 // the injury signal itself, gone within a day
      const tr = [];
      for (let t = 0; t <= days + 1e-9; t += dt) {
        tr.push([t, N, M1, M2, F, mat, Math.max(0, Math.min(1, 1 - mat))]);
        const open = 1 - mat;
        const dN = P.aN * insult(t) - P.dN * N;
        // the feedback that matters: while the wound is open it keeps calling inflammatory macrophages in
        const dM1 = P.aM * (insult(t) + 0.35 * N + P.fb * open) - P.sw * M1 - P.dM * M1;
        const dM2 = P.sw * M1 - P.dM * M2;
        const dF = P.aF * M2 - P.dF * F;
        const dMat = P.kMat * F * open - P.kDamage * M1 * mat;
        N += dN * dt; M1 += dM1 * dt; M2 += dM2 * dt; F += dF * dt; mat += dMat * dt;
        N = Math.max(0, N); M1 = Math.max(0, M1); M2 = Math.max(0, M2); F = Math.max(0, F);
        mat = Math.max(0, Math.min(1, mat));
      }
      const peak = i => tr.reduce((b, r) => r[i] > b[1] ? [r[0], r[i]] : b, [0, -1]);
      const closed = tr.find(r => r[5] >= 0.8);
      return { trace: tr, matrix: mat, M1, M2, peakN: peak(1), peakM1: peak(2), peakM2: peak(3),
        closureDay: closed ? closed[0] : Infinity, chronic: mat < 0.5 };
    }
  };

  // ---------------------------------------------------------------- I17 the tumour microenvironment
  // Oxygen through a tumour islet fed from one edge, with uniform consumption: D C'' = Q.
  // The exact solution with C(0) = C0 and C'(L) = 0 is C(x) = C0 - (Q/D)(Lx - x^2/2), which is
  // the same profile the Glycobiology G9 module uses, so the two labs agree by construction.
  const TME = {
    D: 2000, Q: 2.4, C0: 60,                                // um^2/s, uM/s, uM at the vessel
    oxygen: (x, L, p = TME) => Math.max(0, p.C0 - (p.Q / p.D) * (L * x - x * x / 2)),
    hypoxicAt: (L, thresh = 10, p = TME) => {               // the depth at which oxygen falls below a threshold
      let lo = 0, hi = L;
      if (TME.oxygen(L, L, p) >= thresh) return Infinity;
      for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; TME.oxygen(m, L, p) >= thresh ? lo = m : hi = m; }
      return (lo + hi) / 2;
    },
    // T cells entering from the vessel edge are slowed by the matrix the CAFs lay down.
    // A cell that crawls at v0 through free tissue and is impeded in proportion to matrix density
    // reaches a depth v0 * tau / (1 + caf/caf50) in the time it survives.
    v0: 110, tau: 6, caf50: 0.35,                            // um per hour, hours, half-impeding CAF density
    reach: (caf, p = TME) => p.v0 * p.tau / (1 + caf / p.caf50),
    // the fraction of the islet a T cell population can actually patrol
    patrolled: (caf, L, p = TME) => Math.min(1, TME.reach(caf, p) / L)
  };

  // ---------------------------------------------------------------- I18 exhaustion as a state, not a death
  // Three states along one path: progenitor (TCF1+, can self-renew and respond to blockade),
  // intermediate, terminal (TOX-high, absorbing). Chronic antigen drives the flow; hypoxia speeds the last step.
  const EXH = {
    k1: 0.22, k2: 0.16, hypoxFactor: 2.1,                    // per day
    rates: ({ antigen = 1, hypoxia = 0 } = {}) => ({
      k1: EXH.k1 * antigen,
      k2: EXH.k2 * antigen * (1 + hypoxia * (EXH.hypoxFactor - 1))
    }),
    // the exact solution of a two-step linear chain starting entirely in the progenitor state
    exact: (t, opt = {}) => {
      const { k1, k2 } = EXH.rates(opt);
      const P = Math.exp(-k1 * t);
      const I = Math.abs(k1 - k2) < 1e-9 ? k1 * t * Math.exp(-k1 * t)
        : k1 / (k2 - k1) * (Math.exp(-k1 * t) - Math.exp(-k2 * t));
      return { prog: P, inter: I, term: Math.max(0, 1 - P - I) };
    },
    // the same chain integrated numerically, which is what the page animates
    run: (opt = {}) => {
      const { k1, k2 } = EXH.rates(opt);
      const days = opt.days || 30, dt = opt.dt || 0.002;
      let P = 1, I = 0, T = 0; const tr = [];
      for (let t = 0; t <= days + 1e-9; t += dt) {
        tr.push([t, P, I, T, EXH.killing(P, I, T)]);
        const a = k1 * P, b = k2 * I;
        P -= a * dt; I += (a - b) * dt; T += b * dt;
      }
      return { trace: tr, prog: P, inter: I, term: T };
    },
    // how much killing the population still does: progenitors are not the killers, intermediates are
    killing: (P, I, T) => 0.25 * P + 1.0 * I + 0.08 * T,
    // checkpoint blockade acts on the progenitor pool: it expands what is left of it
    blockade: (state, strength = 1) => ({ ...state, boost: 1 + strength * 2.2 * state.prog })
  };

  // ---------------------------------------------------------------- I19 the CAR as a built object
  // Killing needs enough antigen; tonic signalling from scFv clustering exhausts the cell even with none.
  const CAR = {
    COSTIM: { cd28: { name: "CD28", speed: 1.55, tonic: 1.6, persist: 0.8 },
      "4-1bb": { name: "4-1BB", speed: 1.0, tonic: 0.45, persist: 1.5 } },
    nH: 2.2, dens50: 1.0,                                    // Hill coefficient and half-maximal antigen density
    // the engagement a given antigen density produces, as a fraction of maximum
    engage: (density, aff = 1) => Math.pow(density * aff, CAR.nH) / (Math.pow(CAR.dens50, CAR.nH) + Math.pow(density * aff, CAR.nH)),
    // tonic signalling comes from the binder clustering by itself, so it does not need antigen at all
    tonicRate: ({ costim = "4-1bb", clustering = 1 } = {}) => 0.06 * clustering * CAR.COSTIM[costim].tonic,
    run: (opt = {}) => {
      const { density = 1, aff = 1, costim = "4-1bb", clustering = 1, days = 25, dt = 0.004 } = opt;
      const C = CAR.COSTIM[costim], e = CAR.engage(density, aff);
      let fit = 1, tumour = opt.T0 === undefined ? 1 : opt.T0; const tr = [];
      const kTonic = CAR.tonicRate({ costim, clustering });
      for (let t = 0; t <= days + 1e-9; t += dt) {
        tr.push([t, fit, tumour, C.speed * e * fit]);
        const exhaust = (kTonic + 0.10 * e) / C.persist;      // chronic antigen also exhausts, tonic adds to it
        fit += (-exhaust * fit) * dt;
        tumour += (0.22 * tumour * (1 - tumour) - 1.9 * C.speed * e * fit * tumour / (0.12 + tumour)) * dt;
        fit = Math.max(0, Math.min(1, fit)); tumour = Math.max(0, Math.min(1, tumour));
      }
      return { trace: tr, fitness: fit, tumour, engage: e, cleared: tumour < 0.01 };
    }
  };

  // ---------------------------------------------------------------- I20 a bispecific engager, and the hook
  // One arm holds a T cell, the other a tumour antigen. A bridge needs an engager bound to a T-cell site
  // whose other arm finds a FREE antigen - and at high engager concentration the antigens are all capped
  // by their own engagers, so bridging collapses. The optimum is exactly sqrt(Kt*Ka).
  const BITE = {
    bridges: (E, Kt = 2, Ka = 8) => (E / (Kt + E)) * (Ka / (Ka + E)),
    optimum: (Kt = 2, Ka = 8) => Math.sqrt(Kt * Ka),
    peak: (Kt = 2, Ka = 8) => { const E = Math.sqrt(Kt * Ka); return BITE.bridges(E, Kt, Ka); },
    // the four interventions of D7 and I20, each changing exactly one factor
    setup: on => ({
      brake: on.sialidase ? 0 : on.siglec ? 0.15 : on.checkpoint ? 0.25 : 0.85,
      reach: on.bite ? 2.4 : 1,                               // an engager does not need the TCR to find its target
      label: [on.checkpoint ? "checkpoint blockade" : null, on.bite ? "bispecific engager" : null,
        on.sialidase ? "antibody-sialidase" : null, on.siglec ? "Siglec blockade" : null].filter(Boolean).join(" + ") || "no intervention"
    }),
    r: 0.4, K: 1, kkill: 0.3, h: 0.08, T0: 0.25,
    run: (on, { days = 60, dt = 0.004 } = {}) => {
      const s = BITE.setup(on), E = s.reach * (1 - s.brake);
      let T = BITE.T0; const tr = [];
      for (let t = 0; t <= days + 1e-9; t += dt) {
        tr.push([t, T]);
        T += (BITE.r * T * (1 - T / BITE.K) - BITE.kkill * E * T / (BITE.h + T)) * dt;
        T = Math.max(0, Math.min(BITE.K, T));
      }
      return { trace: tr, end: T, E, label: s.label, clears: BITE.kkill * E > BITE.r * BITE.K / 4 };
    }
  };

  // ---------------------------------------------------------------- I12 a pathway with a missing step
  // Immunodeficiency as cell biology: a defence pathway is a chain of steps, each done by a named cell or
  // molecule. Knock one out and exactly the functions that need it fail - which is how you reason backwards
  // from a cellular phenotype to the broken step.
  const PATH = {
    steps: [
      { k: "phagocyte", t: "a phagocyte arrives and engulfs", needs: [] },
      { k: "burst", t: "the respiratory burst kills what was engulfed", needs: ["phagocyte"] },
      { k: "present", t: "peptides are loaded onto MHC class II", needs: ["phagocyte"] },
      { k: "tcell", t: "a helper T cell is activated", needs: ["present"] },
      { k: "help", t: "the T cell licenses a B cell", needs: ["tcell"] },
      { k: "switch", t: "the B cell class-switches and matures affinity", needs: ["help"] },
      { k: "antibody", t: "high-affinity IgG is secreted", needs: ["switch"] },
      { k: "complement", t: "complement is fixed and the target is opsonised", needs: ["antibody"] }],
    // which outcomes exist, and which steps each one needs to have worked
    outcomes: [
      { k: "pus", t: "pus forms at an infected site", needs: ["phagocyte"] },
      { k: "kill", t: "engulfed bacteria are actually killed", needs: ["phagocyte", "burst"] },
      { k: "igm", t: "an early IgM response", needs: ["tcell", "help"] },
      { k: "igg", t: "a class-switched IgG response", needs: ["switch", "antibody"] },
      { k: "memory", t: "lasting memory", needs: ["switch"] },
      { k: "opsonise", t: "complement-mediated opsonisation", needs: ["antibody", "complement"] }],
    works: (step, ko) => {
      if (ko.includes(step)) return false;
      const S = PATH.steps.find(x => x.k === step);
      return !S || S.needs.every(n => PATH.works(n, ko));
    },
    outcome: (o, ko) => PATH.outcomes.find(x => x.k === o).needs.every(n => PATH.works(n, ko)),
    profile: ko => PATH.outcomes.map(o => [o.k, PATH.outcome(o.k, ko)]),
    // given an observed profile, which single knockouts could explain it
    explains: profile => PATH.steps.map(s => s.k).filter(k =>
      PATH.profile([k]).every(([o, v], i) => v === profile[i][1]))
  };

  // ---------------------------------------------------------------- I13 the mast cell: cross-linking
  // A mast cell fires when its IgE-loaded receptors are CROSS-LINKED, which needs one allergen bridging two
  // IgE molecules. The same arithmetic as the bispecific engager of I20: a bridge needs one site occupied
  // and a neighbouring site still free, so the response is bell-shaped in allergen concentration.
  const MAST = {
    receptors: 5e5,                        // IgE molecules a single mast cell can carry
    crossLinks: (A, K = 5) => (A / (K + A)) * (K / (K + A)),
    optimum: (K = 5) => K,                  // for a bivalent allergen the peak sits at K itself
    peak: () => 0.25,                       // and never exceeds a quarter of the sites
    // firing needs the cross-linked fraction to pass a threshold
    thresh: 0.06,
    fires: (A, K = 5) => MAST.crossLinks(A, K) >= MAST.thresh,
    // a monovalent hapten occupies sites without bridging them, so it blocks instead of firing
    withBlocker: (A, Bq, K = 5) => (A / (K + A + Bq)) * ((K + Bq) / (K + A + Bq))
  };

  // ---------------------------------------------------------------- I14 two filters on self-reactivity
  // Central tolerance in the thymus, then peripheral tolerance outside it. Each is a filter, and what
  // reaches the tissue is the product of what each one lets through.
  const TOL = {
    central: 0.98,                          // fraction of self-reactive thymocytes removed
    treg: 0.9,                              // fraction of the escapees held in check outside
    escape: (c = TOL.central) => 1 - c,
    unchecked: (c = TOL.central, t = TOL.treg) => (1 - c) * (1 - t),
    // out of a starting pool, how many self-reactive cells end up acting
    acting: (n, c = TOL.central, t = TOL.treg) => n * TOL.unchecked(c, t)
  };

  // ---------------------------------------------------------------- I15 why an allograft is special
  // A normal peptide engages about one T cell in a million. An allogeneic MHC molecule is a new surface
  // that many TCRs cross-react with, so the responding frequency is percent-level: a thousand times more.
  const ALLO = {
    normal: 1e-6,                           // precursor frequency for one peptide-MHC
    direct: 0.05,                           // fraction of T cells responding to an allo-MHC directly
    ratio: () => ALLO.direct / ALLO.normal,
    responders: (n, allo) => n * (allo ? ALLO.direct : ALLO.normal),
    // the indirect route: allo-MHC taken up, processed and shown as peptide on self MHC - back to normal numbers
    indirect: 3e-6
  };

  const api = { WOUND, TME, EXH, CAR, BITE, PATH, MAST, TOL, ALLO };
  if (typeof module !== "undefined") module.exports = api;
  return api;
})();
