// Optics Lab: the vectorial focus of a high-NA objective (Richards and Wolf, in the Debye approximation), for a beam with an
// optional vortex phase (a vortex phase plate) and any polarization. Used by "On the table 7: MINFLUX" for the doughnut.
//
// The pupil is a Cartesian grid of direction cosines s = n sin(theta) up to the NA. Each pupil point sends a plane wave into
// the focus; the lens turns the input polarization (radial part p, azimuthal part a) into
//   E = sqrt(cos theta) * [ p (cos theta cos phi, cos theta sin phi, -sin theta) + a (-sin phi, cos phi, 0) ],
// and summing over the grid with the measure ds_x ds_y / cos theta gives the focal field. The sum is done row by row of the
// grid (same s_y), so a W x W map costs about W * W * rows operations instead of W * W * points.
const VF = (() => {
  // NA, n: objective; R: pupil samples across the radius; opts.vortex: topological charge (0 = no plate);
  // opts.pol: input Jones vector [Ex_re, Ex_im, Ey_re, Ey_im]; opts.fill: Gaussian amplitude exp(-fill (s/NA)^2) (0 = even)
  function pupil(NA, n, R, opts) {
    const rows = [], ds = NA / R, l = opts.vortex || 0, fill = opts.fill || 0, [qr, qi, ur, ui] = opts.pol;
    for (let iy = -R; iy <= R; iy++) {
      const sy = iy * ds, row = [];
      for (let ix = -R; ix <= R; ix++) {
        const sx = ix * ds, s = Math.hypot(sx, sy); if (s > NA + 1e-12) continue;
        const st = s / n, ct = Math.sqrt(1 - st * st), ph = Math.atan2(sy, sx), cp = Math.cos(ph), sp = Math.sin(ph);
        const amp = Math.exp(-fill * (s / NA) ** 2) / Math.sqrt(ct);          // sqrt(cos) of the aplanatic lens times 1/cos of the measure
        let exr = qr, exi = qi, eyr = ur, eyi = ui;
        if (l) { const c = Math.cos(l * ph), si = Math.sin(l * ph); [exr, exi] = [exr * c - exi * si, exr * si + exi * c]; [eyr, eyi] = [eyr * c - eyi * si, eyr * si + eyi * c]; }
        const pr = exr * cp + eyr * sp, pim = exi * cp + eyi * sp, ar = -exr * sp + eyr * cp, aim = -exi * sp + eyi * cp;
        row.push({ sx, w: [(pr * ct * cp - ar * sp) * amp, (pim * ct * cp - aim * sp) * amp,
                           (pr * ct * sp + ar * cp) * amp, (pim * ct * sp + aim * cp) * amp,
                           -pr * st * amp, -pim * st * amp] });
      }
      if (row.length) rows.push({ sy, row });
    }
    return rows;
  }
  // the focal intensity |Ex|^2 + |Ey|^2 + |Ez|^2 on the grid xs × ys (nm), wavelength lam (nm, in vacuum); also |Ez|^2
  function map(P, lam, xs, ys) {
    const k = 2 * Math.PI / lam, nx = xs.length, ny = ys.length, I = new Float64Array(nx * ny), Iz = new Float64Array(nx * ny);
    const G = P.map(({ row }) => {
      const g = new Float64Array(6 * nx);
      for (const p of row) for (let j = 0; j < nx; j++) {
        const a = k * p.sx * xs[j], c = Math.cos(a), s = Math.sin(a);
        for (let m = 0; m < 3; m++) { const wr = p.w[2 * m], wi = p.w[2 * m + 1]; g[2 * m * nx + j] += wr * c - wi * s; g[(2 * m + 1) * nx + j] += wr * s + wi * c; }
      }
      return g;
    });
    const E = new Float64Array(6 * nx);
    for (let i = 0; i < ny; i++) {
      E.fill(0);
      for (let r = 0; r < P.length; r++) {
        const a = k * P[r].sy * ys[i], c = Math.cos(a), s = Math.sin(a), g = G[r];
        for (let m = 0; m < 3; m++) for (let j = 0; j < nx; j++) { const gr = g[2 * m * nx + j], gi = g[(2 * m + 1) * nx + j]; E[2 * m * nx + j] += gr * c - gi * s; E[(2 * m + 1) * nx + j] += gr * s + gi * c; }
      }
      for (let j = 0; j < nx; j++) { let v = 0; for (let m = 0; m < 6; m++) v += E[m * nx + j] ** 2; I[i * nx + j] = v; Iz[i * nx + j] = E[4 * nx + j] ** 2 + E[5 * nx + j] ** 2; }
    }
    return { I, Iz, nx, ny };
  }
  const grid = (half, step) => { const a = []; for (let x = -half; x <= half + 1e-9; x += step) a.push(x); return a; };
  // polarization behind a quarter-wave plate whose fast axis is at `deg` to the incoming linear (x) polarization;
  // +45 and -45 give the two circular hands, 0 leaves it linear
  function jones(deg) {
    const t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
    // QWP = R(t) diag(1, i) R(-t) acting on (1, 0)
    const ex = [c * c, s * s], ey = [c * s, -c * s];          // real and imaginary parts: Ex = c² + i s², Ey = cs - i cs
    return [ex[0], ex[1], ey[0], ey[1]];
  }
  return { pupil, map, grid, jones };
})();
if (typeof module !== "undefined") module.exports = VF;
