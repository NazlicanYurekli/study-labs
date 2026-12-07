// A side-view optical bench: components on a rail, a Gaussian laser beam with moving wavefronts, dragging.
class Rail {
  constructor(canvas, opt) {
    this.cv = canvas; this.ctx = canvas.getContext("2d");
    this.zMax = opt.zMax; this.comps = opt.comps; this.lamNm = opt.lamNm || 532; this.w0 = opt.w0 || 0.5;
    this.onChange = opt.onChange || (() => {}); this.selected = null; this.phase = 0; this.drag = null;
    this.left = 46; this.right = 24; this.top = 46; this.bottom = 46;
    this.compute();
    canvas.addEventListener("mousedown", e => this.down(e));
    window.addEventListener("mousemove", e => this.move(e));
    window.addEventListener("mouseup", () => { if (this.drag) { this.drag = null; this.onChange(); } });
    canvas.tabIndex = 0;
    canvas.addEventListener("keydown", e => {
      if (!this.selected || this.selected.fixed) return;
      const step = e.shiftKey ? 1 : 0.1;
      if (e.key === "ArrowLeft") { this.moveTo(this.selected, this.selected.z - step); e.preventDefault(); }
      if (e.key === "ArrowRight") { this.moveTo(this.selected, this.selected.z + step); e.preventDefault(); }
    });
    const loop = () => { this.phase = (this.phase + 0.6) % 1e6; this.draw(); this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.raf); }
  get lam() { return this.lamNm * 1e-6; }                       // mm
  get colour() { const l = this.lamNm; return l < 450 ? "#8b2be2" : l < 500 ? "#00a6d6" : l < 545 ? "#2fb344" : l < 590 ? "#a5c400" : "#e03131"; }
  zToX(z) { return this.left + z / this.zMax * (this.cv.width - this.left - this.right); }
  xToZ(x) { return (x - this.left) / (this.cv.width - this.left - this.right) * this.zMax; }
  get axisY() { return this.top + (this.cv.height - this.top - this.bottom) / 2; }
  compute() {
    const optics = this.comps.filter(c => ["lens", "pinhole", "iris"].includes(c.type));
    this.res = PH.beam(optics, this.lam, this.w0, this.zMax, this.zMax / 1600);
  }
  moveTo(c, z) { c.z = Math.max(1, Math.min(this.zMax - 1, Math.round(z * 10) / 10)); this.compute(); this.onChange(); }
  pick(x) {
    let best = null, bd = 12;
    for (const c of this.comps) { const d = Math.abs(this.zToX(c.z) - x); if (d < bd) { bd = d; best = c; } }
    return best;
  }
  down(e) {
    const r = this.cv.getBoundingClientRect(), x = (e.clientX - r.left) * this.cv.width / r.width;
    const c = this.pick(x);
    this.selected = c; this.cv.focus();
    if (c && !c.fixed) this.drag = c;
    this.onChange();
  }
  move(e) {
    if (!this.drag) return;
    const r = this.cv.getBoundingClientRect(), x = (e.clientX - r.left) * this.cv.width / r.width;
    this.drag.z = Math.max(1, Math.min(this.zMax - 1, Math.round(this.xToZ(x) * 10) / 10));
    this.compute(); this.onChange(true);
  }
  draw() {
    const { ctx, cv } = this, W = cv.width, H = cv.height, ay = this.axisY, half = (H - this.top - this.bottom) / 2 - 8;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fbfcfd"; ctx.fillRect(0, 0, W, H);
    // rail and ruler
    const ry = H - this.bottom + 16;
    ctx.fillStyle = "#c9d1dc"; ctx.fillRect(this.left - 6, ry - 3, W - this.left - this.right + 12, 6);
    ctx.fillStyle = "#5d6675"; ctx.font = "11px -apple-system, sans-serif"; ctx.textAlign = "center";
    const tick = this.zMax > 450 ? 100 : 50;
    for (let z = 0; z <= this.zMax + 1e-6; z += tick) { const x = this.zToX(z); ctx.fillRect(x - 0.5, ry + 3, 1, 5); ctx.fillText(z + " mm", x, ry + 19); }
    // optical axis
    ctx.strokeStyle = "#d5dbe3"; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(this.left, ay); ctx.lineTo(W - this.right, ay); ctx.stroke(); ctx.setLineDash([]);
    // beam envelope, scaled so the widest part fills the height
    const stop = this.stopAt === undefined ? Infinity : this.stopAt;     // a filter that blocks the laser ends the beam there
    const S = this.res.samples.filter(s => s.z <= stop), wMax = Math.max(0.2, Math.min(5, Math.max(...S.map(s => s.w))));
    this.vs = half / wMax;
    const vs = this.vs;
    ctx.fillStyle = this.colour + "40"; ctx.strokeStyle = this.colour; ctx.lineWidth = 1.4;
    ctx.beginPath(); S.forEach((s, i) => { const x = this.zToX(s.z), y = ay - Math.min(half, s.w * vs); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    for (let i = S.length - 1; i >= 0; i--) ctx.lineTo(this.zToX(S[i].z), ay + Math.min(half, S[i].w * vs));
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // moving wavefronts: arcs across the beam, bent by the wavefront curvature R (drawn on the screen's scales)
    const hs = (W - this.left - this.right) / this.zMax, spacing = this.zMax / 38;
    ctx.strokeStyle = this.colour; ctx.lineWidth = 1;
    for (let k = 0; k < 40; k++) {
      const z = ((this.phase / 60) * spacing + k * spacing) % this.zMax;
      if (z > stop) continue;
      const s = S[Math.min(S.length - 1, Math.round(z / this.zMax * (S.length - 1)))];
      const wpx = Math.min(half, s.w * vs), x = this.zToX(s.z);
      let sag = isFinite(s.R) ? (wpx * wpx) / (2 * s.R * hs) : 0;
      sag = Math.max(-wpx * 0.9, Math.min(wpx * 0.9, sag));
      ctx.beginPath(); ctx.moveTo(x - sag, ay - wpx); ctx.quadraticCurveTo(x + sag, ay, x - sag, ay + wpx); ctx.stroke();
    }
    // components
    // labels in two rows, so that neighbouring parts do not cover each other's names
    const order = this.comps.slice().sort((a, b) => a.z - b.z), last = [-1e9, -1e9, -1e9], rows = this.labelRows || 2;
    for (const c of order) { const x = this.zToX(c.z); let r = 0; while (r < rows && x - last[r] < 190) r++; c._row = r < rows ? r : 0; last[c._row] = x; }
    for (const c of this.comps) this.drawComp(c, half);
  }
  drawComp(c, half) {
    const { ctx } = this, x = this.zToX(c.z), ay = this.axisY, sel = c === this.selected;
    ctx.save();
    ctx.lineWidth = sel ? 2.4 : 1.6; ctx.strokeStyle = sel ? "#E8871E" : "#2b4a6f";
    if (c.type === "lens" && c.isObj) {                    // an objective: a barrel that narrows towards the sample
      ctx.fillStyle = "#cfd8e3"; ctx.beginPath(); ctx.moveTo(x - 14, ay - half * 0.7); ctx.lineTo(x + 6, ay - half * 0.35); ctx.lineTo(x + 6, ay + half * 0.35); ctx.lineTo(x - 14, ay + half * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(160,200,235,0.8)"; ctx.fillRect(x + 6, ay - half * 0.2, 4, half * 0.4);
    } else if (c.type === "filter") {
      ctx.fillStyle = c.colour || "rgba(46,157,91,0.55)"; ctx.fillRect(x - 3, ay - half * 0.8, 6, half * 1.6); ctx.strokeRect(x - 3, ay - half * 0.8, 6, half * 1.6);
    } else if (c.type === "dichroic") {
      ctx.strokeStyle = sel ? "#E8871E" : "#9b6bdf"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - half * 0.5, ay + half * 0.7); ctx.lineTo(x + half * 0.5, ay - half * 0.7); ctx.stroke();
    } else if (c.type === "mirror") {
      ctx.strokeStyle = sel ? "#E8871E" : "#64748b"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - half * 0.4, ay - half * 0.7); ctx.lineTo(x + half * 0.4, ay + half * 0.7); ctx.stroke();
    } else if (c.type === "lens") {
      const hh = half * 0.92;
      ctx.fillStyle = "rgba(160,200,235,0.55)";
      ctx.beginPath();
      if (c.f < 0) { ctx.moveTo(x - 9, ay - hh); ctx.lineTo(x + 9, ay - hh); ctx.quadraticCurveTo(x + 1, ay, x + 9, ay + hh); ctx.lineTo(x - 9, ay + hh); ctx.quadraticCurveTo(x - 1, ay, x - 9, ay - hh); }
      else { ctx.moveTo(x, ay - hh); ctx.quadraticCurveTo(x + 13, ay, x, ay + hh); ctx.quadraticCurveTo(x - 13, ay, x, ay - hh); }
      ctx.fill(); ctx.stroke();
    } else if (c.type === "pinhole" || c.type === "iris") {
      const gap = c.type === "iris" ? Math.min(half, c.d / 2 * this.vs) : 2.5;
      ctx.fillStyle = "#39424e";
      ctx.fillRect(x - 3, ay - half, 6, half - gap); ctx.fillRect(x - 3, ay + gap, 6, half - gap);
      if (sel) ctx.strokeRect(x - 4, ay - half, 8, 2 * half);
    } else if (c.type === "laser") {
      ctx.fillStyle = "#2b3442"; ctx.fillRect(x - 40, ay - 16, 40, 32); ctx.fillStyle = this.colour; ctx.fillRect(x - 6, ay - 4, 6, 8);
    } else if (c.type === "screen") {
      ctx.fillStyle = "#6b7684"; ctx.fillRect(x - 3, ay - half, 6, 2 * half);
    }
    ctx.fillStyle = sel ? "#c46a0b" : "#2b4a6f"; ctx.font = (sel ? "bold " : "") + "12px -apple-system, sans-serif"; ctx.textAlign = "center";
    const lbl = c.label + (c.type === "lens" ? ` f = ${+c.f.toFixed(3)} mm` : c.type === "pinhole" ? ` ${Math.round(c.d * 1000)} µm` : c.type === "iris" ? ` ${c.d} mm` : "")
      + (c.fixed ? "" : ` · at ${c.z.toFixed(1)} mm`);
    ctx.fillText(lbl, Math.max(80, Math.min(this.cv.width - 80, x)), 16 + 15 * (c._row || 0));
    ctx.restore();
  }
}
