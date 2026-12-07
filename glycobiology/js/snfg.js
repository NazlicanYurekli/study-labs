// SNFG symbols in the browser, drawn the same way as this course figures: the colours of NCBI's SNFG
// Table 2, black outlines, symbols never rotated, the non-reducing end upward.
const SNFG = (() => {
  const COL = { blue: "#0072BC", green: "#00A651", yellow: "#FFD400", purple: "#A54399", red: "#ED1C24", orange: "#F47920", lightblue: "#8FCCE9", brown: "#A17A4D", pink: "#F69EA1", white: "#FFFFFF" };
  const KIND = { Glc: ["circle", "blue"], Man: ["circle", "green"], Gal: ["circle", "yellow"], GlcNAc: ["square", "blue"], GalNAc: ["square", "yellow"],
    Neu5Ac: ["diamond", "purple"], GlcA: ["hexuronate", "blue"], Xyl: ["star", "orange"], Fuc: ["triangle", "red"], ManNAc: ["square", "green"] };
  const STAR = [[58.1834, 58.9576], [7, 58.9576], [48.4083, 89.0424], [32.5917, 137.7208], [74, 107.6359], [115.4083, 137.7208], [99.5917, 89.0424], [141, 58.9576], [89.8166, 58.9576], [74, 10.2792]].map(([x, y]) => [(x - 74) / 134, (y - 74) / 134]);
  function symbol(ctx, x, y, res, s, o = {}) {
    const [shape, col] = KIND[res], h = s / 2;
    ctx.save(); ctx.fillStyle = o.fill || COL[col]; ctx.strokeStyle = o.stroke || "#000"; ctx.lineWidth = o.lw || 1.2; ctx.lineJoin = "miter"; ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
    ctx.beginPath();
    if (shape === "circle") ctx.arc(x, y, h, 0, 2 * Math.PI);
    else if (shape === "square") ctx.rect(x - h, y - h, s, s);
    else if (shape === "diamond") { ctx.moveTo(x, y - h); ctx.lineTo(x + h, y); ctx.lineTo(x, y + h); ctx.lineTo(x - h, y); ctx.closePath(); }
    else if (shape === "triangle") { ctx.moveTo(x - h, y + h); ctx.lineTo(x + h, y + h); ctx.lineTo(x, y - h); ctx.closePath(); }
    else if (shape === "star") STAR.forEach(([u, v], i) => i ? ctx.lineTo(x + u * s, y + v * s) : ctx.moveTo(x + u * s, y + v * s));
    else if (shape === "hexuronate") { ctx.moveTo(x, y - h); ctx.lineTo(x + h, y); ctx.lineTo(x, y + h); ctx.lineTo(x - h, y); ctx.closePath(); }
    if (shape === "star") ctx.closePath();
    ctx.fill(); ctx.stroke();
    if (o.ring) { ctx.strokeStyle = o.ring; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, s * 0.85, 0, 2 * Math.PI); ctx.stroke(); }
    ctx.restore();
  }
  // nodes: { id: [residue, [gx, gy], parentId or null, linkage text] }; gy grows upward (non-reducing end up)
  function tree(ctx, nodes, x0, y0, step, s, o = {}) {
    const P = {}; for (const [k, [, [gx, gy]]] of Object.entries(nodes)) P[k] = [x0 + gx * step, y0 - gy * step];
    ctx.save(); ctx.strokeStyle = o.bond || "#111"; ctx.lineWidth = o.bondW || 1.4;
    for (const [k, [, , par, link]] of Object.entries(nodes)) {
      if (par == null || !P[par]) continue; const [x1, y1] = P[par], [x2, y2] = P[k];
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      if (o.labels !== false && link) { ctx.fillStyle = o.labelColor || "#1d232b"; ctx.font = `${o.fs || Math.max(9, s * 0.42)}px -apple-system, sans-serif`; ctx.textAlign = x2 < x1 - 1 ? "right" : x2 > x1 + 1 ? "left" : "left"; ctx.fillText(link, (x1 + x2) / 2 + (x2 < x1 - 1 ? -3 : 4), (y1 + y2) / 2 + 3); }
    }
    ctx.restore();
    for (const [k, [res]] of Object.entries(nodes)) symbol(ctx, P[k][0], P[k][1], res, s, { ring: o.rings && o.rings[k], alpha: o.fade && o.fade[k] ? 0.25 : 1 });
    return P;
  }
  // a small legend of the symbols used
  function legend(ctx, x, y, list, s = 12) { ctx.save(); ctx.font = "11px -apple-system, sans-serif"; ctx.fillStyle = "#334155"; ctx.textAlign = "left"; list.forEach((r, i) => { symbol(ctx, x + 6, y + i * (s + 8), r, s); ctx.fillStyle = "#334155"; ctx.fillText(r, x + 6 + s, y + i * (s + 8) + 4); }); ctx.restore(); }
  return { COL, KIND, symbol, tree, legend };
})();
