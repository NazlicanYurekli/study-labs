# Immunology: my syllabus

This course takes you from the cells of the immune system to T-cell signalling, tumours and therapies, with a simulation in every module.

The module order follows *Immunobiology* by Janeway, Travers, Walport et al. (5th edition, 2001), free to read on NCBI Bookshelf (NBK10757). Janeway 5e cannot be downloaded, so where a module needed text to quote from, the written pages are built on OpenStax *Biology 2e* and *Microbiology* (both CC BY) and on open-access papers; each module below names what it was actually built from.

The book is from 2001, so newer topics (regulatory T cells in depth, checkpoint therapy, CAR T cells, imaging of the immune synapse) come from recent open-access papers downloaded in full.

The chapter and section numbers below are taken from NCBI's own records, not from memory.

## How every module works

1. You read the named sections (about 20-40 minutes).
2. You use the simulation: you change one thing at a time and predict before you look, and the app checks your answer.
3. You answer two or three questions in your own words; model answers stay hidden until you ask.
4. You work through one clinical or cellular case as a question; the answer is checked against the book before it is shown.
5. Every quote in the module is checked by code against the downloaded text, as in the optics course.

## Scope

The immunology part teaches the **cell biology of immune cells**, not infection types and not clinical medicine. Cases are framed as cell experiments: a knockout, a blocking antibody, an engineered cell, a transporter that is missing. Where a disease name is unavoidable it is used to name a molecular defect, not to teach a diagnosis.

**Tissue settings** are the stage the cells act on: a wound, a site of infection, the surroundings of a tumour (including cancer-associated fibroblasts), different tumour environments, CAR T cells and other immunotherapy. They are being added as a new part:

## Part 1 · The players and the first line of defence

**I1 · Cells, organs and traffic** (ch. 1, sections 1-1 to 1-4; ch. 7, 7-30)  *(theory page built 3 Dec 2026, from OpenStax since Janeway is not downloadable)*
- Goal: you can name where each white blood cell is made and where it travels.
- Simulation: lymphocytes recirculating between blood, lymph nodes and lymph; you change the entry rate and see how long a rare T cell takes to meet its antigen.
- Case: why do swollen lymph nodes appear near an infected cut?

**I2 · Innate immunity: complement** (ch. 2, sections 2-5 to 2-14)  *(theory page built 3 Dec 2026)*
- Goal: you can draw the three complement pathways and say why the amplification loop is dangerous without control proteins.
- Simulation: the complement cascade as a reaction network; you remove a control protein and watch C3b spread from the bacterium to your own cell.
- Glycan link: the lectin pathway (section 2-7) starts with a sugar-binding protein; Glycobiology G10 shows which sugars it reads.

**I3 · Innate immunity: sensing and inflammation** (ch. 2, sections 2-17 to 2-23) (built: I3, 3 Dec 2026, with OpenStax and Park and Lee 2013 as sources)
- Goal: you can explain how LPS on a bacterium becomes a fever, through CD14, TLR4 and cytokines.
- Simulation: a neutrophil following a chemokine gradient (a biased random walk), then rolling and stopping on the vessel wall.
- Glycan link: section 2-21 names the adhesion molecules for rolling; Glycobiology G8 shows the sugars that the selectins bind.

## Part 2 · How lymphocytes recognise antigen

**I4 · Antibodies and binding** (ch. 3, sections 3-1 to 3-9)  *(theory page built 3 Dec 2026)*
- Goal: you can relate the shape of an antibody to its affinity and avidity.
- Simulation: binding kinetics with k_on, k_off and K_d; one arm against two arms (IgG) and ten arms (IgM). The same kinetics govern DNA-PAINT imager strands in the Optics Lab.
- Your words: why does avidity rescue a weak single bond?

**I5 · Making a receptor: V(D)J recombination** (ch. 4)  *(theory page built 3 Dec 2026, from OpenStax)*
- Goal: you can calculate how many different receptors gene segments, pairing and junctions can make.
- Simulation: you build a receptor by picking V, D and J segments and adding junction nucleotides; a counter shows the diversity.

**I6 · Showing the antigen: MHC class I and II** (ch. 5)  *(theory page built 3 Dec 2026, from OpenStax)*
- Goal: you can follow a viral protein to MHC class I and a bacterial protein to MHC class II.
- Simulation: the two pathways as a cell map; you block TAP or the proteasome and see what reaches the surface.
- Glycan link, as a question: does the calnexin cycle of Glycobiology G5 take part in folding MHC class I? (Janeway section 5-4, Essentials ch. 39)

## Part 3 · T cells: from signal to action

**I7 · Signalling through the T-cell receptor** (ch. 6, sections 6-1 to 6-14)  *(theory page built 3 Dec 2026)*
- Goal: you can explain how a T cell tells a foreign peptide from a self peptide that binds only slightly more weakly.
- Simulation: kinetic proofreading. Each extra signalling step must finish before the receptor lets go, so the response depends steeply on the bond lifetime.
- Simulation: the immune synapse as a contact zone between two membranes. You change the height of the glycocalyx and see which molecules fit into the close contact. The model is the kinetic-segregation idea (does the large, glycosylated CD45 get pushed out?), read first in one of the papers named below. This links to the glycocalyx modules of the Glycobiology Lab.
- Paper to choose: a recent open review on the immune synapse imaged by TIRF and single-molecule methods (Fritzsche et al. 2017 is one candidate).

**I8 · Development in the thymus** (ch. 7, sections 7-20 to 7-27)  *(theory page built 3 Dec 2026)*
- Goal: you can explain why most thymocytes die, and what positive and negative selection keep.
- Simulation: a population of thymocytes with random receptor affinities; you set the two affinity windows and see what survives and how many self-reactive cells escape.

**I9 · T-cell effector functions** (ch. 8)  *(theory page built 3 Dec 2026)*
- Goal: you can say what helper T cells, cytotoxic T cells and costimulation do.
- Simulation: clonal expansion and contraction after an infection, as a model with growth and death rates; then a cytotoxic T cell killing targets one by one.

## Part 4 · B cells, infection and memory

**I10 · The antibody response** (ch. 9)  *(theory page built 3 Dec 2026, from OpenStax: T-dependent vs T-independent activation and the conjugate trick)*
- Goal: you can explain affinity maturation in the germinal centre and class switching.
- Simulation: a germinal centre with mutation and selection; you watch the average affinity rise over rounds.
- Glycan link, as a question: how do the sugars on an antibody's Fc region change what it does? (Glycobiology G11)

**I11 · The response over time** (ch. 10)  *(theory page built 3 Dec 2026, from OpenStax: the primary and secondary curves and what memory changes)*
- Goal: you can draw the course of an acute infection: innate response, adaptive response, memory.
- Simulation: a virus spreading through target cells, with and without a T-cell response (a within-host model).

## Part 5 · When the immune system fails or overreacts

**I12 · Reading a broken pathway** (ch. 11)  *(theory page built 3 Dec 2026, reframed as cell biology: which step is broken, not which disease)*
- Goal: you can recognise the main inherited immunodeficiencies and follow HIV's attack on CD4 T cells.
- Simulation: HIV dynamics, with infected cells, free virus and CD4 count over years, and the effect of therapy.
- Case: a child with repeated bacterial infections and no pus at the infected sites. Which step of neutrophil recruitment is missing? (Glycobiology ch. 45, congenital disorders of glycosylation, will give the glycan answer.)

**I13 · The mast cell and cross-linking** (ch. 12)  *(theory page built 3 Dec 2026, reframed as receptor cross-linking)*
- Goal: you can tell the four types of hypersensitivity apart by mechanism and timing.
- Cases: hay fever, a transfusion reaction, serum sickness, a skin test, each as a question.

**I14 · Two filters on self-reactivity** and **I15 · Recognising non-self MHC** (ch. 13)  *(theory pages built 3 Dec 2026, reframed as tolerance arithmetic and precursor frequency)*
- Goal: you can explain how tolerance breaks, and why MHC matching matters for grafts.
- Simulation: donor and recipient MHC matching, with the chance of a match against the number of loci.

## Part 6 · Using the immune system

**I21 · Vaccines, antibodies as drugs, and tumour immunology** (ch. 14, plus recent papers)  *(to build)*
- Goal: you can explain prime-boost vaccination, monoclonal antibody therapy, checkpoint blockade and CAR T cells.
- Simulation: antibody levels after a prime and a boost; tumour cells against T cells, with and without a checkpoint brake.
- Papers to choose: one open review each on checkpoint therapy and CAR T cells.
- Glycan link, as a question: how do tumour sugars (sialic acids read by Siglecs, ligands of galectins) hold back immune cells? → Glycobiology G13

## Part 7 · Immune cells in tissues

**I16 · The wound**  *(theory page built 3 Dec 2026)*: the first hours, platelets and fibrin, macrophages switching their program, fibroblasts and matrix, resolution. Simulations: the same signal field as I3, now with two macrophage programs and a repair phase; what happens when resolution fails.

**I17 · The tumour microenvironment**  *(theory page built 3 Dec 2026)*: a tumour islet, its hypoxic core (the oxygen profile of Glycobiology G9), cancer-associated fibroblasts building a matrix barrier, myeloid cells drawn in and re-programmed, T cells kept at the margin. Simulations: drag a T cell through the stroma; switch the fibroblast barrier on and off; chemokine gradients against the matrix.

**I18 · T cells inside tumours**  *(theory page built 3 Dec 2026)*: exhaustion as a state, not a death; checkpoint molecules (PD-1 and PD-L1, with the glycan side from G9); killing one tumour cell step by step. Simulations: a killing assay as in I9, now inside a tissue.

**I19 · CAR T cells and engineered immunity**  *(theory page built 3 Dec 2026)*: the receptor as a built object (binder, hinge, transmembrane, costimulatory domain, CD3ζ), what each part changes; antigen density thresholds; on-target off-tumour risk; glycan targets (Tn-MUC1, GD2) from G9. Simulations: build a CAR, set antigen density on the target cell, watch the killing curve; compare with a TCR using the kinetic proofreading model of I7.

**I20 · Other immunotherapy**  *(theory page built 3 Dec 2026)*: checkpoint blockade, bispecific antibodies, sialidase conjugates and Siglec blockade (from G6 and G9), antibody engineering (from I4). Simulations: the same cells with each treatment switched on.

## Methods you will meet (with simulations)

- Flow cytometry: a gating simulator on synthetic cells.
- ELISA: fitting a standard curve.
- Immunofluorescence and super-resolution of T cells, linked to the Optics Lab tables (TIRF, DNA-PAINT, MINFLUX).

## Status

Every module marked *(theory page built 3 Dec 2026)* has a written page with simulations in the
Immunology Lab. I21 is planned and not built. Part 7 is written and sits last here, although the
tissue modules were the most recent ones added.
