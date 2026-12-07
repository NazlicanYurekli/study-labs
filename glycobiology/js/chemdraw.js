// Glycobiology Lab: a small drawing kit for structural formulas on a canvas (skeletal style, as in an organic chemistry paper).
// Bonds are drawn between points in a local coordinate frame whose unit is one bond length; atoms that are not carbon are
// written as labels, and the bond stops short of a label so the letters stay readable. Everything a module needs:
//   CD.frame(ctx, x0, y0, L)  -> a frame with .pt(u, v), .bond(a, b, opts), .label(p, text, opts), .ring(pts, opts)
//   opts: { order: 1|2|3, wedge: "up"|"down", col, w, dash }
const CD = (() => {
  const SQ3 = Math.sqrt(3) / 2;
  function frame(ctx, x0, y0, L, base = {}) {
    const F = {
      ctx, L, x0, y0,
      pt: (u, v) => [x0 + u * L, y0 - v * L],
      // a hexagon in chair-free, flat (Haworth-like) projection: returns its six corners
      hex(cx, cy, r = 1, rot = 0) { const p = []; for (let i = 0; i < 6; i++) { const a = rot + i * Math.PI / 3; p.push([cx + r * L * Math.cos(a), cy - r * L * Math.sin(a)]); } return p; },
      label(p, text, o = {}) {
        const size = o.size || L * 0.82; ctx.save(); ctx.font = (o.bold ? "bold " : "") + size + "px " + (o.font || '"STIX Two Math", "Cambria Math", Georgia, serif');
        ctx.textAlign = o.align || "center"; ctx.textBaseline = o.baseline || "middle";
        const w = ctx.measureText(text).width;
        if (o.clear !== false) { ctx.fillStyle = o.bg || "#fff"; ctx.fillRect(p[0] - w / 2 - 2, p[1] - size * 0.56, w + 4, size * 1.12); }
        ctx.fillStyle = o.col || base.col || "#0f172a"; ctx.fillText(text, p[0], p[1]);
        if (o.sub) { ctx.font = Math.round(size * 0.66) + "px " + (o.font || '"STIX Two Math", "Cambria Math", Georgia, serif'); ctx.textAlign = "left"; ctx.fillText(o.sub, p[0] + w / 2, p[1] + size * 0.3); }
        ctx.restore(); return { w, h: size };
      },
      bond(a, b, o = {}) {
        const col = o.col || base.col || "#0f172a", w = o.w || Math.max(1.3, L * 0.075);
        let [ax, ay] = a, [bx, by] = b; const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
        const s = o.trimA || 0, e = o.trimB || 0; ax += ux * s; ay += uy * s; bx -= ux * e; by -= uy * e;
        ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = w; ctx.lineCap = "round"; ctx.setLineDash(o.dash || []);
        if (o.wedge === "up") { const h = w * 2.2; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx - uy * h, by + ux * h); ctx.lineTo(bx + uy * h, by - ux * h); ctx.closePath(); ctx.fill(); }
        else if (o.wedge === "down") { const n = 6; for (let i = 1; i <= n; i++) { const t = i / n, h = w * 2.2 * t, px = ax + dx * t, py = ay + dy * t; ctx.beginPath(); ctx.moveTo(px - uy * h, py + ux * h); ctx.lineTo(px + uy * h, py - ux * h); ctx.stroke(); } }
        else { const n = o.order || 1, gap = w * 1.9;
          for (let i = 0; i < n; i++) { const off = (i - (n - 1) / 2) * gap; ctx.beginPath(); ctx.moveTo(ax - uy * off, ay + ux * off); ctx.lineTo(bx - uy * off, by + ux * off); ctx.stroke(); } }
        ctx.restore();
      },
      ring(pts, o = {}) { for (let i = 0; i < pts.length; i++) F.bond(pts[i], pts[(i + 1) % pts.length], o); },
      // an aromatic ring: the hexagon plus an inner circle
      aryl(pts, o = {}) { F.ring(pts, o); const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
        const r = Math.hypot(pts[0][0] - cx, pts[0][1] - cy) * 0.62; ctx.save(); ctx.strokeStyle = o.col || base.col || "#0f172a"; ctx.lineWidth = o.w || Math.max(1.2, L * 0.065); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI); ctx.stroke(); ctx.restore(); },
      // a curved reaction arrow from a to b, bulging by h (for mechanisms)
      arrow(a, b, o = {}) { const col = o.col || "#b45309", h = o.h == null ? 0.5 : o.h;
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
        const cx = mx - dy / len * h * L, cy = my + dx / len * h * L;
        ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = o.w || Math.max(1.4, L * 0.07); ctx.setLineDash(o.dash || []);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(cx, cy, b[0], b[1]); ctx.stroke(); ctx.setLineDash([]);
        const tx = b[0] - cx, ty = b[1] - cy, tl = Math.hypot(tx, ty) || 1, hx = tx / tl, hy = ty / tl, s = (o.head || 0.3) * L;
        ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[0] - hx * s - hy * s * 0.45, b[1] - hy * s + hx * s * 0.45); ctx.lineTo(b[0] - hx * s + hy * s * 0.45, b[1] - hy * s - hx * s * 0.45); ctx.closePath(); ctx.fill(); ctx.restore(); },
      // a straight reaction arrow with text above and below
      react(a, b, over, under, o = {}) { const col = o.col || "#334155"; ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = o.w || 1.8;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0] - 7, b[1]); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[0] - 9, b[1] - 4.5); ctx.lineTo(b[0] - 9, b[1] + 4.5); ctx.closePath(); ctx.fill();
        ctx.font = (o.size || 11) + "px -apple-system, sans-serif"; ctx.textAlign = "center";
        if (over) ctx.fillText(over, (a[0] + b[0]) / 2, a[1] - 7);
        if (under) ctx.fillText(under, (a[0] + b[0]) / 2, a[1] + 15); ctx.restore(); },
    };
    return F;
  }
  // ---- the molecules this course needs, each drawn into a frame at (cx, cy) with bond length L
  // a pyranose drawn as a Haworth projection; subs: { c1, c2, c3, c4, c6 } text for the substituents
  function pyranose(F, cx, cy, subs = {}, o = {}) {
    const L = F.L, ctx = F.ctx, w = 1.75 * L, h = 0.62 * L;
    const P = { o: [cx + w * 0.42, cy - h], c1: [cx + w, cy], c2: [cx + w * 0.42, cy + h], c3: [cx - w * 0.42, cy + h], c4: [cx - w, cy], c5: [cx - w * 0.42, cy - h] };
    const col = o.col || "#0f172a";
    F.bond(P.o, P.c1, { col }); F.bond(P.c1, P.c2, { col }); F.bond(P.c2, P.c3, { col, w: Math.max(2.4, L * 0.16) }); F.bond(P.c3, P.c4, { col, w: Math.max(2.4, L * 0.16) }); F.bond(P.c4, P.c5, { col }); F.bond(P.c5, P.o, { col });
    F.label(P.o, "O", { col, size: L * 0.8 });
    const stub = (p, dir, text, tcol) => { if (!text) return null; const q = [p[0], p[1] - dir * L * 0.72]; F.bond(p, q, { col: tcol || col, trimB: L * 0.1 }); F.label([q[0], q[1] - dir * L * 0.34], text, { col: tcol || col, size: L * 0.62 }); return q; };
    const out = {};
    out.c1 = stub(P.c1, 1, subs.c1, subs.c1col); out.c2 = stub(P.c2, -1, subs.c2, subs.c2col);
    out.c3 = stub(P.c3, -1, subs.c3, subs.c3col); out.c4 = stub(P.c4, 1, subs.c4, subs.c4col);
    out.c5 = stub(P.c5, 1, subs.c5, subs.c5col);
    out.P = P; return out;
  }
  // the azide group -N3, drawn from a point going right: N=N=N with charges
  function azide(F, p, o = {}) {
    const L = F.L, col = o.col || "#1d4ed8", d = o.dir || [1, 0], n1 = [p[0] + d[0] * L, p[1] + d[1] * L], n2 = [n1[0] + d[0] * L, n1[1] + d[1] * L], n3 = [n2[0] + d[0] * L, n2[1] + d[1] * L];
    F.bond(p, n1, { col, trimA: L * 0.22, trimB: L * 0.26 }); F.bond(n1, n2, { col, order: 2, trimA: L * 0.26, trimB: L * 0.26 }); F.bond(n2, n3, { col, order: 2, trimA: L * 0.26, trimB: L * 0.26 });
    F.label(n1, "N", { col, size: L * 0.75 }); F.label(n2, "N", { col, size: L * 0.75 }); F.label(n3, "N", { col, size: L * 0.75 });
    F.ctx.save(); F.ctx.font = Math.round(L * 0.5) + "px -apple-system, sans-serif"; F.ctx.fillStyle = col; F.ctx.textAlign = "left";
    F.ctx.fillText("+", n2[0] + L * 0.22, n2[1] - L * 0.3); F.ctx.fillText("−", n3[0] + L * 0.22, n3[1] - L * 0.3); F.ctx.restore();
    return { n1, n2, n3 };
  }
  // dibenzocyclooctyne (DBCO): two benzene rings fused to an eight-membered ring with the strained triple bond
  function dbco(F, cx, cy, o = {}) {
    const L = F.L, col = o.col || "#7c3aed", R = 1.25 * L;
    const ring = [], n = 8; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / n; ring.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
    const triple = [ring[2], ring[3]];
    for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n]; const isT = (i === 2); F.bond(a, b, { col, order: isT ? 3 : 1 }); }
    const ar1 = F.hex((ring[6][0] + ring[7][0]) / 2 - L * 0.95, (ring[6][1] + ring[7][1]) / 2 - L * 0.1, 0.85, 0.1);
    const ar2 = F.hex((ring[0][0] + ring[1][0]) / 2 + L * 0.95, (ring[0][1] + ring[1][1]) / 2 - L * 0.1, 0.85, 0.1);
    F.aryl(ar1, { col }); F.aryl(ar2, { col });
    F.label(ring[5], "N", { col, size: L * 0.75 });
    return { ring, triple, N: ring[5] };
  }
  // the 1,2,3-triazole formed by the cycloaddition
  function triazole(F, cx, cy, o = {}) {
    const L = F.L, col = o.col || "#15803d", R = 0.95 * L, p = [];
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; p.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
    F.bond(p[0], p[1], { col }); F.bond(p[1], p[2], { col, order: 2 }); F.bond(p[2], p[3], { col }); F.bond(p[3], p[4], { col, order: 2 }); F.bond(p[4], p[0], { col });
    F.label(p[0], "N", { col, size: L * 0.72 }); F.label(p[1], "N", { col, size: L * 0.72 }); F.label(p[4], "N", { col, size: L * 0.72 });
    return p;
  }
  return { frame, pyranose, azide, dbco, triazole, SQ3 };
})();
if (typeof module !== "undefined") module.exports = CD;
