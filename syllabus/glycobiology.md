# Glycobiology: my syllabus

This course takes you from the organic chemistry of a single sugar to the glycans that steer immune cells and cancer cells, at research level.

Biological glycosylation is the centre: how a cell builds, trims and reads glycans, and how that changes when a T cell is activated or a cell turns malignant.

## Sources

- *Essentials of Glycobiology*, 4th edition (Varki, Cummings, Esko et al., 2022), all 60 chapters, read at NCBI Bookshelf NBK579918.
- *Organic Chemistry* (OpenStax), chapter 25, and *Chemistry 2e* (OpenStax), for the chemistry.
- Joseph et al., "Glycan atlassing enables functional tracing of cell state", *Nature Nanotechnology* (2026), doi:10.1038/s41565-026-02151-y, for the labelling and imaging modules.
- The papers this course cites, downloaded in full where they are open access. Examples: De Bousser 2020 (human T-cell glycosylation), Pereira 2018, Silva 2017, Giovannone 2018, Rosenstock 2021, van Houtum 2021, Smith and Bertozzi 2021, Möckl 2019 and 2020, Paszek 2014, Chang 2016, Jung 2021 and 2023, Saxon and Bertozzi 2000, Agard 2004.

Every quote in the lab is checked by code against these texts; every model is tested against known limits before you see it.

## How each module is built

**Levels.** Every module climbs four levels: Fundamentals → Working level → Expert → recall drill.

**Figures.** Chemical structures are drawn properly, as in an organic-chemistry book:
- skeletal and Fischer projections, Haworth rings and chairs with the correct stereochemistry;
- reaction mechanisms with curved arrows;
- glycans in the official symbol notation (SNFG), with the shapes and colours of the SNFG standard (Essentials Appendix, "SNFG adoption"), and in text notation.

**Simulations.** Each module has at least one simulation you run yourself, with automatic checks, and one animation you can step through.

**Recall cards.** Each module lists what is worth knowing by heart: structures to draw from memory, enzymes, linkages, numbers.

---

## Part A · The chemistry of glycans, at organic-chemistry level

### A1 · Monosaccharides and stereochemistry (built: G1, to be deepened)
- Read: OpenStax Organic Chemistry 25.1-25.4; Essentials ch. 2 ("Monosaccharides: basic structures and stereoisomerism").
- Figures: Fischer projections of the eight D-aldohexoses with their R/S labels; D/L; epimers and enantiomers side by side.
- Simulations: the Fischer builder (done); a new R/S trainer where you assign each chirality centre with the priority rules (CIP) and the lab checks every centre.

### A2 · Rings, anomers and conformations (built in part: G1)
- Read: OpenStax 25.5; Essentials ch. 2 ("Monosaccharides exist primarily in cyclic form", "Chemistry at the anomeric center"); OpenStax 4.6-4.8 (chairs).
- Figures:
  - properly drawn Haworth and 4C1 chairs;
  - the ring-closing mechanism (hemiacetal formation) with curved arrows;
  - the anomeric effect.
- Simulations:
  - a chair you can flip (4C1 ↔ 1C4) to watch axial and equatorial swap;
  - the energy cost of each axial group;
  - mutarotation kinetics (done);
  - the pyranose/furanose/open-chain balance of fructose from the book's percentages (68 / 2.7 / 0.5 / 22.4 / 6.2 %).

### A3 · Sugar derivatives: deoxy, amino, acidic, phosphorylated, sulfated  *(theory page built 3 Dec 2026)*
- Read: OpenStax 25.7 (the eight essential monosaccharides); Essentials ch. 2 ("Chemistry of monosaccharide functional groups"), ch. 15 (sialic acids: Neu5Ac, Neu5Gc, KDN, O-acetylation), ch. 5 (donors for modifications: sulfate, phosphate, acetyl).
- Figures:
  - the chemical changes from glucose to each of the eight, drawn step by step: C2 epimer, C4 epimer, 6-deoxy, C2-NHAc, pentose;
  - the nine-carbon sialic acid with its C1 carboxylate and C5 N-acyl group;
  - Neu5Ac against Neu5Gc.
- Simulations: a "modify the sugar" workbench where you replace a group and the lab names the product and its SNFG symbol; the charge of sialic acids at pH 7.4 from their pKa (Essentials ch. 15).

### A4 · The glycosidic bond
- Read: OpenStax 25.6, 25.8; Essentials ch. 2 ("Glycosidic linkages"), ch. 6 ("Catalytic and kinetic mechanisms").
- Figures: glycoside formation through an oxocarbenium-like ion, drawn with curved arrows; α versus β bonds in 3D; the reducing end.
- Simulations: the disaccharide builder (done) extended to any two of the eight sugars and every linkage; acid hydrolysis kinetics (a first-order decay you measure).

### A5 · Writing glycans: SNFG, text notation and masses
- Read: Essentials ch. 1 and the SNFG appendix; Neelamegham 2019 (SNFG update).
- Figures: the SNFG table (shape = sugar family, colour = stereochemistry); a sialyl-LacNAc and a core-fucosylated biantennary N-glycan drawn in SNFG, in text notation and as chemical structures, side by side.
- Simulations:
  - an SNFG editor where you build any glycan by clicking and the lab writes its text notation and composition;
  - a mass calculator that turns the glycan into its monoisotopic mass and the peaks of a mass spectrum (prepares G-methods).

### A6 · Glycans in three dimensions
- Read: Essentials ch. 3 (oligosaccharides and polysaccharides), ch. 30 (structural biology of glycan recognition); the GlycoSHIELD conformer library.
- Figures: a complex N-glycan and a core-1 O-glycan drawn to scale next to a protein, a DNA docking strand, a dye and a diffraction-limited spot (length scales).
- Simulations: glycan flexibility as a random walk of its bonds, with the space a glycan sweeps; how far a lectin's dye can sit from the glycan it binds (the linkage error).

### A7 · Bioorthogonal chemistry: how you put a dye on a glycan
- Read: Saxon and Bertozzi 2000 (Staudinger ligation on cells), Agard 2004 (strain-promoted azide-alkyne cycloaddition), Essentials ch. 55 (chemical tools) and ch. 53-54 (synthesis); the glycan atlassing paper (Nat Nanotechnol 2026) (metabolic oligosaccharide engineering with DNA-tagged reagents).
- Figures, all as curved-arrow mechanisms:
  - Ac4ManNAz entering the cell, its acetyl groups removed by esterases, turned into an azido-sialic acid and built into glycans;
  - the Staudinger ligation;
  - the copper-catalysed and the strain-promoted (DBCO) cycloadditions.
- Simulations:
  - second-order labeling kinetics: how complete a click reaction is after a given time at a given reagent concentration (rate constants from the papers);
  - the metabolic route as a flux model (how much azido-sialic acid reaches the surface);
  - the cost of copper toxicity against speed.

---

## Part B · Biological glycosylation: how cells build glycans

### B1 · Where glycosylation happens  *(theory page built 3 Dec 2026)*
- Read: Essentials ch. 4 (secretory pathway, Golgi topology, localization of enzymes, unexpected locations, turnover and recycling).
- Figures: a cell cross-section with the ER and the Golgi stacks, the orientation of every enzyme's active site (lumen or cytosol), and a glycoprotein's journey.
- Simulations: a glycoprotein travelling through the Golgi. You set its transit time and the enzyme gradient across cis, medial and trans cisternae, and watch which glycans it leaves with.

### B2 · Sugar supply: nucleotide sugars and transporters  *(theory page built 3 Dec 2026)*
- Read: Essentials ch. 5 (activated sugar donors, salvage, interconversion, nucleotide sugar transporters, control of precursors, carrier lipids).
- Figures: the map from glucose to every activated donor (UDP-Glc, UDP-Gal, UDP-GlcNAc, UDP-GalNAc, GDP-Man, GDP-Fuc, CMP-Neu5Ac, UDP-Xyl, UDP-GlcA), with the hexosamine pathway drawn in full.
- Simulations: a flux model of the hexosamine pathway. You change glucose and glutamine and watch UDP-GlcNAc. Feeding ManNAz enters the sialic acid branch, which links to A7.

### B3 · The enzymes: glycosyltransferases and glycosidases  *(theory page built 3 Dec 2026)*
- Read: Essentials ch. 6 (specificity, protein-recognizing transferases, sequence families and fold types, glycosidases, catalytic and kinetic mechanisms, sulfation), ch. 8 (a genomic view).
- Figures:
  - the GT-A and GT-B folds;
  - inverting (one-step) and retaining mechanisms with curved arrows;
  - the same for glycosidases, with the two carboxylates.
- Simulations:
  - Michaelis-Menten kinetics of a transferase with donor and acceptor;
  - competition of two enzymes for the same acceptor (why one cell makes α2,3- and another α2,6-sialylated glycans).

### B4 · N-glycosylation, from the precursor to complex glycans  *(theory page built 3 Dec 2026)*
- Read: Essentials ch. 9 (sites, synthesis of the dolichol-linked precursor, transfer to proteins, maturation, glycoforms, functions), ch. 39 (quality control: calnexin/calreticulin, UGGT, ERAD).
- Figures:
  - the dolichol-PP-GlcNAc2Man9Glc3 precursor built step by step on both sides of the ER membrane;
  - oligosaccharyltransferase on the sequon N-X-S/T (X ≠ P);
  - trimming to Man5;
  - MGAT1-MGAT5 branching into bi-, tri- and tetra-antennary glycans;
  - high-mannose, hybrid and complex types side by side in SNFG.
- Simulations:
  - a sequon finder on real T-cell receptors (TCR, CD45, CD43, CTLA-4, ICAM-1, from UniProt);
  - the calnexin cycle as a folding game;
  - a Golgi assembly line that makes a distribution of glycoforms, compared with mass spectrometry.

### B5 · Mucin-type O-GalNAc glycans  *(theory page built 3 Dec 2026)*
- Read: Essentials ch. 10 (mucins, core structures, biosynthesis, functions).
- Figures: GALNT adding GalNAc to Ser/Thr; core 1 (T antigen) by C1GALT1 with its chaperone COSMC; cores 2-4; Tn, T and sialyl-Tn; a mucin as a densely glycosylated bottlebrush.
- Simulations: a core builder where you add enzymes in any order and the lab tells you which cores form; remove COSMC and watch Tn appear (prepares cancer E3).

### B6 · Other O-glycans and O-GlcNAc  *(theory page built 3 Dec 2026)*
- Read: Essentials ch. 13 (other classes of eukaryotic glycans: O-Fuc, O-Glc, O-Man), ch. 18 (nucleocytoplasmic glycosylation), ch. 19 (O-GlcNAc).
- Figures: O-GlcNAc on a nuclear protein beside phosphate on the same site; OGT and OGA.
- Simulations: O-GlcNAc cycling as a two-enzyme switch competing with a kinase and a phosphatase; nutrient (UDP-GlcNAc) sensing.

### B7 · Glycolipids, GPI anchors and glycosaminoglycans  *(theory page built 3 Dec 2026)*
- Read: Essentials ch. 11 (glycosphingolipids), ch. 12 (GPI anchors), ch. 16 (hyaluronan), ch. 17 (proteoglycans and sulfated GAGs).
- Figures: gangliosides in SNFG; a GPI-anchored protein in the outer leaflet; heparan sulfate with its sulfation pattern; hyaluronan as a long unbranched chain.
- Simulations: GAG sulfation patterns as a "code" a growth factor reads; hyaluronan chain length against viscosity.

### B8 · Terminal structures: LacNAc, blood groups, Lewis antigens, sialylation, fucosylation  *(theory page built 3 Dec 2026)*
- Read: Essentials ch. 14 (A, B, H, Lewis, P, milk oligosaccharides, α-Gal, Sda), ch. 15 (sialic acids, linkages, polysialic acid).
- Figures: type 1 and type 2 LacNAc; H, A and B built by FUT1/FUT2 and the A and B transferases; Lewis x, sialyl-Lewis x, Lewis a and sialyl-Lewis a; α2,3-, α2,6- and α2,8-linked sialic acids.
- Simulations: the ABO genotype → structure → transfusion game; which terminal structure a cell makes from its enzyme levels.

### B9 · The glycocalyx as a physical layer  *(theory page built 3 Dec 2026)*
- Read: Möckl 2019 (Dev Cell, glycocalyx super-resolution), Möckl 2020 (glycocalyx review), Paszek 2014 (glycocalyx mechanics and integrin clustering), Chang 2016 (size-based segregation at contacts); Joseph 2026 (glycan atlassing).
- Figures: the glycocalyx at scale over the basal membrane in TIRF, with mucins, N-glycans and glycolipids drawn at their real heights.
- Simulations:
  - glycocalyx thickness against mucin density (a polymer brush model);
  - membrane bending by a dense glycocalyx (Paszek 2014);
  - how large glycosylated molecules are excluded from close cell contacts (Chang 2016).

### B10 · Why glycosylation is not template-encoded, and how it is regulated  *(theory page built 3 Dec 2026)*
- Read: Essentials ch. 4, ch. 6, ch. 8; De Bousser 2020.
- Figures: DNA → mRNA → protein (templated) beside enzyme levels, Golgi transit and donor supply → glycoforms (not templated).
- Simulations: the same protein in two cell states (resting and activated T cell) with different enzyme levels, giving different glycoform distributions.

---

## Part C · Proteins that read glycans

### C1 · Principles of recognition  *(theory page built 3 Dec 2026)*
- Read: Essentials ch. 28-30 (discovery and classification, principles of recognition, thermodynamics, techniques, structural biology).
- Figures: a lectin pocket with its hydrogen bonds and CH-π stacking; one site against a multivalent array.
- Simulations:
  - binding curves and multivalency (the cluster glycoside effect), with the same kinetics as Immunology I4;
  - isothermal titration calorimetry as a simulated experiment (ΔH, ΔS, K_d).

### C2 · C-type lectins: selectins, collectins, myeloid lectins (selectins built: G8, 3 Dec 2026; collectins and myeloid lectins to come)
- Read: Essentials ch. 34 (subfamilies, Ashwell-Morell receptor, collectins, myeloid C-type lectins, selectins, PSGL-1).
- Figures: a Ca²⁺-dependent carbohydrate-recognition domain; E-, P- and L-selectin with sialyl-Lewis x on PSGL-1.
- Simulations: a leukocyte rolling on endothelium under flow (bond formation and rupture under force, with catch bonds); change the shear and the ligand density.

### C3 · Siglecs
- Read: Essentials ch. 35 (common features, conserved and CD33-related Siglecs, human-specific changes); van Houtum 2021 (Siglec signalling in the tumour microenvironment).
- Figures: a Siglec with its ITIM, recruiting SHP-1/2; cis ligands on the same cell, trans ligands on another.
- Simulations: Siglec inhibition of an activating signal as a function of sialic acid density (links to NK cells D5 and cancer E4).

### C4 · Galectins
- Read: Essentials ch. 36 (family, structure, ligands, export, biological roles).
- Figures: galectin-1, -3 and -9 with poly-LacNAc ligands; the galectin lattice cross-linking glycoproteins on the cell surface.
- Simulations: lattice formation as a percolation model. More β1,6-branching (MGAT5) gives more LacNAc and a bigger lattice, which slows receptor clustering (links to D2).

### C5 · Microbial lectins
- Read: Essentials ch. 37, ch. 42 (viral and bacterial infections).
- Figures: influenza hemagglutinin binding α2,6- versus α2,3-sialic acids; neuraminidase cutting them.
- Simulations: the binding-release balance of HA and NA for a virus particle.

---

## Part D · Immune cells and glycosylation (expanded)

### D1 · The glycome of each immune cell  *(theory page built 3 Dec 2026, with the lectin-panel separation demo)*
- Read: De Bousser 2020 (human T-cell glycosylation); Essentials ch. 41 (section "Immunology"); Joseph 2026 (how glycans trace cell state).
- Figures: the surface glycans of T, B and NK cells, monocytes and neutrophils in SNFG; which lectin of a DNA-PAINT panel reads which structure.
- Simulations: a "lectin fingerprint" game: you choose lectins and the lab tells you which cell types you can tell apart.

### D2 · T-cell development and activation remodel the glycocalyx  *(theory page built 3 Dec 2026, with the activation time-course simulation)*
- Read: Pereira 2018 (glycans as key checkpoints of T-cell activity and function); Essentials ch. 36 (galectins in T cells).
- Figures: naive, activated and memory T cells with their branching, sialylation and poly-LacNAc.
- Simulations:
  - activation over days: enzyme levels change, the glycoforms follow, and the galectin lattice and the TCR's sensitivity shift;
  - checks against a published result: N-glycan branching lowers CD8+ T-cell antigen sensitivity.

### D3 · The T-cell surface and the synapse  *(theory page built 3 Dec 2026, with the microvillus touch-down simulation)*
- Read: Chang 2016 (CD45 exclusion by size at close contacts), Jung 2021 (CD45 pre-exclusion from microvilli tips), Jung 2023 (pre-organized T-cell surface)(glycosylation of TCR, CTLA-4, CD40L, ICAM-1).
- Figures: TCR, CD45, CD43, LFA-1/ICAM-1 drawn to scale with their glycans in a close contact.
- Simulations: kinetic segregation with glycan height as a parameter, linked to Immunology I7.

### D4 · Antibody glycans  *(theory page built 3 Dec 2026, with the Asn297 glycoform builder)*
- Read: Essentials ch. 46 ("Changes in IgG glycosylation in rheumatoid arthritis"), ch. 57 (therapeutic glycoproteins, glycosylation engineering).
- Figures: the IgG Fc N-glycan at Asn297 with its galactose, sialic acid and core fucose variants.
- Simulations: Fc glycoforms against effector function (the rules taken from the chapters); a glyco-engineered afucosylated antibody.

### D5 · NK cells: self-recognition and escape  *(theory page built 3 Dec 2026, with the cis/trans sialidase killing assay)*
- Read: Rosenstock 2021 (sialic acids and human NK cells); van Houtum 2021.
- Figures: an NK cell meeting a healthy cell (HLA class I and sialic acids → inhibition) and a cancer cell (hypersialylation → Siglec-7/9 escape).
- Simulations: the NK decision as a sum of activating and inhibitory inputs; change HLA, sialic acid density and Siglec levels.

### D6 · Leukocyte trafficking  *(theory page built 3 Dec 2026, with the build-your-own-trafficking-equipment flow chamber)*
- Read: Silva 2017 (E-selectin ligands on human monocytes), Giovannone 2018, Essentials ch. 34.
- Figures: rolling, arrest and transmigration with the selectin ligands drawn.
- Simulations: homing of a monocyte under flow with and without sialyl-Lewis x (shared engine with C2).

### D7 · Glycans as immune checkpoints and drug targets  *(theory page built 3 Dec 2026, with the glyco-checkpoint tumour experiment)*
- Read: Smith and Bertozzi 2021 (the clinical impact of glycobiology); Essentials ch. 57.
- Figures: sialidase-conjugated antibodies, Siglec blockade, glyco-engineered CAR T cells.
- Simulations: a tumour-immune model with a glyco-checkpoint you can remove (shared with Immunology I15).

---

## Part E · Cancer and glycosylation (expanded; Essentials ch. 47 section by section)

*Built on 3 Dec 2026 as module G9: E1 (nonrandom changes and their mechanisms), E2 (branching and fucosylation), E3 (mucins and truncated O-glycans), E4 (sialic acids and Neu5Gc) and the reading side of E8 (lectin panel, flow cytometry, CA19-9) are in the lab. Still to build: E5 selectin ligands and metastasis (the rolling engine of G8 on a tumour cell), E6 blood groups, glycosphingolipids, GPI anchors and GAGs, E7 cancer stem cells and EMT in depth, E8 therapy (GD2 antibodies and CAR T cells, selectin inhibitors, Siglec blockade, PD-L1 glycosylation).*

- **E1 · The changes are not random; how they arise.** Read ch. 47 (introduction and "Mechanisms of altered glycan expression"). Figures: a normal and a tumour glycocalyx side by side. Simulation: which of enzyme expression, Golgi organization or donor supply explains an observed change (a diagnosis game).
- **E2 · Branching and fucosylation of N-glycans.** Read: ch. 47 ("Altered branching and fucosylation of N-glycans"). Figures: β1,6-GlcNAc branching by MGAT5; core fucose by FUT8. Simulation: branching against galectin lattice and growth-factor receptor residence at the surface (shared with C4).
- **E3 · Mucins and truncated O-glycans.** Read: ch. 47 ("Altered mucin expression and truncated O-glycans"), ch. 10. Figures: Tn, sialyl-Tn and T antigens on MUC1; COSMC loss. Simulation: the core builder of B5 in a tumour cell.
- **E4 · Sialic acids.** Read: ch. 47 ("Altered sialic acid expression"), ch. 15 (Neu5Gc). Figures: hypersialylation and the Siglec checkpoint. Simulation: the NK and Siglec model of D5 on a tumour cell.
- **E5 · Selectin ligands and metastasis.** Read: ch. 47 ("Increased selectin ligand expression"). Figures: a circulating tumour cell rolling with sialyl-Lewis x or a. Simulation: the rolling engine of C2 on a tumour cell.
- **E6 · Blood groups, glycosphingolipids, GPI anchors, hyaluronan, GAGs.** Read: the matching sections of ch. 47. Figures: each change drawn in SNFG. Simulation: a quiz map of changes against tumour types.
- **E7 · Cancer stem cells and EMT.** Read: ch. 47 ("Glycan changes in cancer stem cells and during EMT").
- **E8 · Clinical significance.** Read: ch. 47 ("Clinical significance"), Smith and Bertozzi 2021. Figures: serum tumour markers that are glycans; glycan-targeted antibodies, vaccines and CAR T cells. Simulation: a screening-test calculator (sensitivity, specificity and positive predictive value at a given prevalence), showing why a glycan marker can monitor a known tumour but cannot screen healthy people.

---

## Part F · Glycosylation and disease beyond cancer

- **F1 · Congenital disorders of glycosylation** (Essentials ch. 45). Cases: a defect in N-glycan synthesis and the transferrin glycoform test; a defect that removes a selectin ligand and leaves neutrophils unable to roll. Simulation: knock out a gene on the pathway map and see what disappears and what piles up.
- **F2 · Disorders of glycan breakdown** (ch. 44): lysosomal storage diseases, with a simulation of substrate accumulation against residual enzyme activity.
- **F3 · Acquired diseases** (ch. 46): selectins in reperfusion injury and skin inflammation, heparin, IgG glycans in rheumatoid arthritis, paroxysmal nocturnal hemoglobinuria (a GPI anchor defect), Tn syndrome. These link to Immunology I2, since PNH cells lack complement control proteins.
- **F4 · Infections** (ch. 42, 43): bacterial capsules, viral glycan shields, host-microbe glycan interactions in the gut.

---

## Part G · Methods (shared with the Methods Library)

- **G1 · Lectins and antibodies as probes** (Essentials ch. 48). Simulation: a lectin specificity panel against a set of glycans.
- **G2 · Structural analysis and glycomics** (ch. 50, 51). Simulations: release, separation and composition; a mass-spectrometry simulator for glycans and glycopeptides.
- **G3 · Glycoinformatics** (ch. 52): databases and how to read them.
- **G4 · Chemical tools, inhibitors and glycoengineering** (ch. 55, 56). Simulation: which step each inhibitor (for example tunicamycin, kifunensine, swainsonine, benzyl-GalNAc) blocks in the Part B pathways, and what the cell surface then shows.
- **G5 · Imaging glycans by super-resolution.** Simulations:
  - DNA-tagged lectins and metabolic labeling in DNA-PAINT;
  - Exchange-PAINT rounds;
  - labeling density and linkage error against the resolution you can claim.

  This links to the Optics Lab tables.
- **G6 · Glycans in biotechnology** (ch. 57-59): therapeutic glycoproteins, vaccines, nanotechnology.

---

## Order of building

1. **A7 bioorthogonal chemistry and G5 imaging**.
2. **A2-A5 chemistry with the new drawing engine** (proper Haworth, chair and mechanism figures; the SNFG editor).
3. **B1-B5 biological glycosylation**.
4. **C1-C4 and D1-D7**.
5. **E1-E8 cancer.**
6. **B6-B10, C5, F1-F4, G1-G4, G6.**
