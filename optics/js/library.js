// Optics Lab: the component library (what each part does, its numbers, how to mount and align it, usual mistakes)
// and the step-by-step derivations shown in the builds.
(() => {
  const h = OL.h;
  const add = def => { const i = OL.pages.findIndex(p => p.id === "free"); OL.pages.splice(i < 0 ? OL.pages.length : i, 0, def); };
  const PARTS = [
    ["Laser", "The light source: one wavelength, a narrow beam with a Gaussian profile (TEM00) and a fixed polarization.",
      "Wavelength (match the dye's excitation), power, beam diameter at 1/e², divergence, polarization and its ratio, beam quality M² (1 = perfect Gaussian), power and pointing stability.",
      "Never move the laser to aim it: fix it, then steer with two mirrors. Wear goggles for that wavelength, keep the beam below eye level, block every stray reflection.",
      "Looking along the beam; watches and rings in the beam path; using goggles for the wrong wavelength.", "On the table 1, builds 1, 4-7"],
    ["Mirror in a kinematic mount", "Folds and steers the beam. A kinematic mount holds the mirror on a fixed pivot and two screws: one tilts it sideways, one up and down.",
      "Coating: dielectric (very high reflection in a band, for a given angle and polarization) or metal (silver, aluminium: broad band, a few % loss). Size (Ø1\" or Ø2\"), flatness.",
      "Two mirrors give four adjustments (two positions, two angles): enough to put the beam on any line. Walk the beam: mirror 1 for the near iris, mirror 2 for the far iris, repeat.",
      "A dielectric mirror used outside its band or angle; touching the surface; using the knobs to correct a beam height that should be set with the posts.", "On the table 1"],
    ["Iris and alignment targets", "An adjustable round opening on a post; two irises on one hole row define the line the beam must follow.",
      "Smallest opening (about 1 mm), largest opening, height.", "Put both at exactly the beam height on one row of holes; close them to align, open them to work.",
      "Irises at different heights, so the line they define is tilted.", "On the table 1"],
    ["Posts, post holders and clamps", "Hold every part at one beam height above the table.",
      "Post length, holder length; the beam height you choose for the whole setup.", "Choose one beam height and keep it for every part; clamp the holders on the holes along the beam.",
      "Mixed heights, which force you to tilt mirrors and lenses.", "every build"],
    ["Lens", "Focuses or collimates light. Plano-convex and bi-convex lenses are single glass pieces; an achromatic doublet glues two glasses together so that two colours focus at the same point and spherical aberration is smaller.",
      "Focal length, diameter, glass (N-BK7 for the visible, fused silica for UV), anti-reflection coating range (e.g. 350-700 nm), achromat or single lens.",
      "Plano-convex: the curved side faces the collimated beam. Achromat: the more curved side faces the collimated beam. Centre it on the beam (the beam downstream must not move) and keep it square to the beam (the back reflection goes back to the source).",
      "A lens turned the wrong way round (more spherical aberration); a tilted lens (astigmatism); a coating for the wrong wavelength.", "On the table 1, builds 1-3"],
    ["Lens tube and cage system", "Hold lenses on one axis at fixed distances: a lens tube is a threaded tube, a cage uses four rods.",
      "Diameter (SM1 for Ø1\" parts), length, spacers.", "The handout mounts the f = 100 mm lens in a lens tube to leave room for the pinhole stage.",
      "Forgetting that the tube's length fixes the lens distance.", "On the table 1"],
    ["Pinhole and spatial filter", "A small hole in the focus of a lens lets the clean Gaussian pass and blocks the light scattered by dust, which lands farther out in the focal plane.",
      "Hole diameter; choose it from the focus radius w₀′ = λf/(πw): in this lab, 2.14 w₀′ to 5 w₀′ (at least 90% passes, the dust is blocked).",
      "Mount it on an XYZ stage: first along the beam to the focus, then sideways in micrometre steps to the highest power. The handout's tip: shine light from the back side to find it.",
      "A hole much smaller than the focus: it cuts the Gaussian and adds rings (Airy pattern); high power in the focus can damage the pinhole.", "On the table 1, build 1"],
    ["Beam expander", "Makes the beam wider (and its focus smaller later). Keplerian: two positive lenses f₁ + f₂ apart, with a focus between them (room for a pinhole). Galilean: a negative and a positive lens, no focus inside, shorter.",
      "Magnification f₂/f₁, the lens diameters, the room inside.", "Set the distance by checking collimation with a shear plate.",
      "Lenses not exactly f₁ + f₂ apart: the beam leaves converging or diverging.", "On the table 1, build 1, free bench"],
    ["Shear plate (shearing interferometer)", "A slightly wedged glass plate: its two surfaces reflect two shifted copies of the beam, and their fringes show whether the beam is collimated.",
      "Shear (shift), wedge angle, the beam size it accepts.", "Place it in the beam at 45°, look at the fringes on its diffuser: parallel to the reference line = collimated.",
      "Judging collimation by eye over a short distance instead.", "On the table 1, builds 1, A2"],
    ["Beam splitter", "Splits a beam in two. A non-polarizing splitter divides by a ratio (e.g. 50:50); a polarizing beam splitter cube sends s-polarized light one way and p-polarized light the other.",
      "Ratio, wavelength range, cube or plate, extinction ratio for polarizers.", "A plate splitter adds a second, weaker reflection from its back side; a cube does not.",
      "Using a polarizing splitter with unpolarized or wrongly rotated light.", "later builds"],
    ["Dichroic mirror", "Reflects one colour band and transmits another: in a fluorescence microscope it reflects the laser into the objective and lets the longer-wavelength fluorescence pass to the camera.",
      "Cut-on (edge) wavelength, angle of incidence (usually 45°), flatness, thickness.", "Mount it at the angle it was made for, coating side towards the light, in the parallel beam space.",
      "The wrong side facing the light; a tilted dichroic that shifts its edge.", "On the table 2 (TIRF)"],
    ["Filters", "Excitation filters clean the laser or lamp light; emission filters pass only the fluorescence; notch filters block the laser line.",
      "Pass band, blocking depth (optical density, OD 6 = 1 part in a million passes), angle of incidence.", "Put emission filters in the parallel beam between objective and tube lens.",
      "Too little blocking of the laser; a tilted filter shifts its band to shorter wavelengths.", "builds 4-7"],
    ["Objective", "Collects the light from the sample over a cone of half-angle θ: NA = n sin θ sets resolution, brightness and TIRF.",
      "Magnification (with the tube lens it was made for), NA, immersion (oil 1.515, water 1.33, air), correction collar, cover glass thickness (#1.5 = 0.17 mm), working distance, back focal plane diameter 2·f·NA.",
      "Use the immersion and cover glass it was designed for; for objective-type TIRF the NA must be above the sample's refractive index.", "Oil on a water objective; the wrong cover glass, which adds spherical aberration.", "builds 3, 4"],
    ["Tube lens", "Focuses the parallel beams from an infinity objective onto the camera; magnification = f(tube) / f(objective).",
      "Focal length (Zeiss 164.5 mm, Olympus 180 mm, Leica and Nikon 200 mm: handout Table 1), diameter, correction.", "The camera sits in its focal plane; its distance to the objective changes vignetting, not magnification.",
      "A tube lens of another maker: the magnification is no longer the one written on the objective.", "build 3"],
    ["Camera", "Records the image: sCMOS (fast, low read noise, small pixels) or EMCCD (multiplies electrons, for very few photons, with an excess noise factor of √2).",
      "Pixel size, number of pixels, quantum efficiency, read noise, frame rate, EM gain.", "Pixel in the sample = camera pixel / magnification; for Nyquist it should be at most half the resolution.",
      "Pixels too large for the objective (undersampling); EM gain on bright samples.", "builds 3, 5-7"],
    ["Translation stage", "Moves a part by precise amounts with micrometre screws or motors.", "Travel, resolution, number of axes.", "Use it for pinholes, fibre coupling and focusing; approach a position from the same side each time.",
      "Backlash from turning back and forth.", "On the table 1"],
    ["Single-mode fibre", "Guides light by total internal reflection in a tiny core; only the Gaussian mode passes, so it also cleans the beam.",
      "Mode field diameter (MFD), NA, wavelength range, connector.", "Match the focused spot to the MFD: the handout's formula for the beam diameter before the coupling lens is d = 4λf/(π·MFD).",
      "A spot larger than the mode field: little light gets in.", "Lab 2 optional part"],
    ["Power meter and beam profiler", "Measure the power (and so the transmission of every part) and the beam's profile and size.", "Wavelength range, power range, sensor size.",
      "Measure the power before and after a part to find its loss; a knife edge or a camera gives the beam radius.", "Saturating the sensor; forgetting the background.", "build 1, A3"],
  ];
  add({ id: "parts", title: "Parts library", sub: "every component: what it does, numbers, alignment, mistakes",
    blurb: "Lasers, mirrors, irises, lenses, pinholes, dichroics, filters, objectives, tube lenses, cameras and more: what each does, the numbers you choose, how to mount and align it, and the usual mistakes.",
    build: main => {
      main.append(h("h1", {}, "Parts library"), h("p", {}, "Click a part to open it; each one says where in the lab you use it."));
      for (const [name, what, specs, how, mistakes, where] of PARTS) {
        main.append(h("details", { class: "part" }, h("summary", {}, name),
          h("p", {}, h("b", {}, "What it does. "), what), h("p", {}, h("b", {}, "The numbers you choose. "), specs),
          h("p", {}, h("b", {}, "How to mount and align it. "), how), h("p", {}, h("b", {}, "Usual mistakes. "), mistakes), h("p", { class: "note" }, "Used in: " + where)));
      }
    } });

  // step-by-step derivations, attached under the math panel of the builds
  const DERIV = {
    b1: [["Why the focus radius is λf/(πw)", [
      "A Gaussian beam is described by one complex number, q, with 1/q = 1/R − iλ/(πw²): R is the wavefront radius and w the beam radius.",
      "At a waist the wavefront is flat (R = ∞), so q = i·z<sub>R</sub> with the Rayleigh length z<sub>R</sub> = πw²/λ.",
      "Free travel over a distance d adds d to q; a thin lens of focal length f subtracts 1/f from 1/q.",
      "After the lens, 1/q′ = −1/f − i/z<sub>R</sub>, so q′ = −1 / (1/f + i/z<sub>R</sub>).",
      "The new waist lies where q becomes purely imaginary again, at a distance close to f when z<sub>R</sub> is much longer than f.",
      "There Im(q) = z<sub>R</sub>′ ≈ f²/z<sub>R</sub>, and w₀′ = √(λ z<sub>R</sub>′/π) = √(λ f² λ / (π · π w²)) = λf/(πw)."]],
      ["Why a centred pinhole passes 1 − exp(−2a²/w²)", [
        "The intensity of the beam is I(r) = (2P/πw²)·exp(−2r²/w²), normalized so that its integral over the plane is the power P.",
        "The power inside radius a is ∫₀<sup>a</sup> I(r)·2πr dr = P·[1 − exp(−2a²/w²)].",
        "So T = 1 − exp(−2a²/w²): a = w passes 86.5%, a = 1.5w passes 98.9%."]],
      ["Why the telescope collimates at f₁ + f₂", [
        "Write the expander as ray matrices: lens(f₂) · free(f₁ + f₂) · lens(f₁).",
        "Multiplied out, the matrix is [[−f₂/f₁, f₁ + f₂], [0, −f₁/f₂]].",
        "The lower-left element is the system's −1/f: it is 0, so parallel rays leave parallel.",
        "The upper-left element −f₂/f₁ is the magnification of the beam size, the minus sign means the beam is inverted."]]],
    b4: [["Where the evanescent depth formula comes from", [
      "In the glass the light travels at the angle θ, so the wave vector along the surface is k<sub>x</sub> = k₀ n₁ sin θ, with k₀ = 2π/λ.",
      "This component stays the same across the surface (the boundary condition), so in the sample k<sub>x</sub>² + k<sub>z</sub>² = (k₀ n₂)².",
      "Beyond the critical angle, k<sub>x</sub> > k₀ n₂, so k<sub>z</sub>² is negative and k<sub>z</sub> = i·κ with κ = k₀ √(n₁² sin²θ − n₂²).",
      "The field then falls as exp(−κz) and the intensity, its square, as exp(−2κz).",
      "Writing I(z) = I₀ exp(−z/d) gives d = 1/(2κ) = λ / (4π √(n₁² sin²θ − n₂²)), the formula in the panel above."]],
      ["Why the laser must be off-centre in the back focal plane", [
        "A well-corrected objective obeys the Abbe sine condition: a beam focused at a distance ρ from the axis in the back focal plane leaves as a parallel beam at an angle θ with n₁ sin θ = ρ / f.",
        "TIRF needs n₁ sin θ > n₂, so ρ > f·n₂; the largest possible ρ is the pupil edge, f·NA.",
        "So the laser focus must lie in the ring between f·n₂ and f·NA, which is why the NA must be larger than n₂."]]],
    storm: [["Where the localization precision comes from", [
      "A molecule's image is a spot of width σ; each detected photon is one sample of the molecule's position with spread σ.",
      "The mean of N such samples has the spread σ/√N: this is the core of every precision formula.",
      "Square pixels of size a add a uniform blur, which adds a²/12 to the variance of each photon: σ<sub>a</sub>² = σ² + a²/12.",
      "The Gaussian-mask estimate does a bit worse than this ideal, by the factor 16/9 in the variance, and background photons add the term 8πσ<sub>a</sub>²b²/(Na²) (Mortensen 2010, Eq. 6); a maximum-likelihood fit comes closer to the ideal (their Eq. 5).",
      "An EMCCD's electron multiplication doubles the variance (excess noise), which is why the panel doubles it for an EMCCD."]]],
    paint: [["Why the dark time is 1/(k<sub>on</sub>·c)", [
      "An empty docking strand meets imager strands at a rate proportional to their concentration: the rate of binding is k<sub>on</sub>·c.",
      "Events that happen at a constant rate have exponentially distributed waiting times, P(wait > t) = exp(−k<sub>on</sub>·c·t), with the mean 1/(k<sub>on</sub>·c).",
      "With n docking sites, any of them can bind, so the rate is n·k<sub>on</sub>·c and the mean dark time of the group is 1/(n·k<sub>on</sub>·c).",
      "Measuring the group's mean dark time τ<sub>d</sub>* therefore gives n = 1/(k<sub>on</sub>·c·τ<sub>d</sub>*): qPAINT."]]],
    minflux: [["Why MINFLUX needs so few photons", [
      "Near its zero, the doughnut intensity grows as the square of the distance: I(x) ∝ (x − x<sub>0</sub>)².",
      "With two zeros at ±L/2, each detected photon came from exposure 1 with the probability p = (x + L/2)² / [(x + L/2)² + (x − L/2)²].",
      "The counts follow a binomial distribution; its Fisher information about x, from N photons, gives the smallest possible spread, the Cramér-Rao bound.",
      "For this model the bound is σ<sub>CRB</sub>(x) = L/(4√N)·[(2x/L)² + 1] (Balzarotti 2017): it scales with L, not with the width of the spot, so a small L beats a camera."]]],
  };
  OL.derivations = DERIV;
  // after a page is built (main.js runs these hooks), its derivations go below the math panel
  OL.afterShow = OL.afterShow || [];
  OL.afterShow.push(id => {
    const list = DERIV[id], side = document.querySelector(".col-side");
    if (!list || !side) return;
    side.append(h("h3", {}, "Step-by-step derivations"));
    for (const [title, stepsT] of list) side.append(h("details", { class: "deriv" }, h("summary", {}, title), h("ol", {}, ...stepsT.map(s => h("li", { html: s })))));
  });
})();
