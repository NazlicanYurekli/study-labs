// Optics Lab: shared pieces for the "On the table" pages - the breadboard drawing, parts with colour dots and glowing
// rings, hit testing on the table, the knob bar, the step card, and the page skeleton (steps, demo buttons, table, parts,
// panels with formulas). Each table page defines its geometry, physics, cards and views and uses these.
(() => {
  const h = OL.h, { fmt } = OL.ui;
  // a top-view breadboard (width × height in mm) drawn on a canvas; returns drawing helpers in table coordinates
  function board(cv, W, Hh, colors, selName) {
    const ctx = cv.getContext("2d"), sx = cv.width / W, X = x => x * sx, Y = y => cv.height - y * sx;
    const k = {
      ctx, sx, X, Y, cvW: cv.width, cvH: cv.height,
      clear(holesTo = Hh) { ctx.clearRect(0, 0, cv.width, cv.height); ctx.fillStyle = "#2f3640"; ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.fillStyle = "#4a5361"; for (let x = 12.5; x < W; x += 25) for (let y = 12.5; y < holesTo; y += 25) { ctx.beginPath(); ctx.arc(X(x), Y(y), 1.6, 0, 2 * Math.PI); ctx.fill(); } },
      body(x0, y0, x1, y1, text) { ctx.fillStyle = "#3b4452"; ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1.5; ctx.fillRect(X(x0), Y(y1), (x1 - x0) * sx, (y1 - y0) * sx); ctx.strokeRect(X(x0), Y(y1), (x1 - x0) * sx, (y1 - y0) * sx);
        if (text) { ctx.fillStyle = "#cbd5e1"; ctx.font = "13px -apple-system, sans-serif"; ctx.textAlign = "left"; ctx.fillText(text, X(x0) + 8, Y(y0) - 8); } },
      beam(pts, col, w = 2.5, dash) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.shadowColor = col; ctx.shadowBlur = 7; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))); ctx.stroke(); ctx.restore(); },
      label(name, x, y, dy = 0, size = 13) { const s = name === selName; ctx.font = (s ? "bold " : "") + size + "px -apple-system, sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = s ? "#fbbf24" : "#e5e7eb"; ctx.fillText(name, X(x), Y(y) + dy);
        if (colors[name]) { const w = ctx.measureText(name).width; ctx.fillStyle = colors[name]; ctx.beginPath(); ctx.arc(X(x) - w / 2 - 8, Y(y) + dy - 4, 4.5, 0, 2 * Math.PI); ctx.fill(); } },
      lens(x, y, name, vertical = true, half = 12.7) { ctx.fillStyle = "rgba(147,197,253,0.55)"; ctx.strokeStyle = name === selName ? "#fbbf24" : "#cbd5e1"; ctx.lineWidth = 2; ctx.beginPath();
        if (vertical) ctx.ellipse(X(x), Y(y), 4, half * sx, 0, 0, 2 * Math.PI); else ctx.ellipse(X(x), Y(y), half * sx, 4, 0, 0, 2 * Math.PI); ctx.fill(); ctx.stroke(); },
      mirror(x, y, ang, name, len = 12) { const a = ang * Math.PI / 180; ctx.strokeStyle = name === selName ? "#fbbf24" : "#cbd5e1"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X(x - len * Math.cos(a)), Y(y - len * Math.sin(a))); ctx.lineTo(X(x + len * Math.cos(a)), Y(y + len * Math.sin(a))); ctx.stroke(); },
      plate(x, y, col, name, vertical = true) { ctx.fillStyle = col; ctx.strokeStyle = name === selName ? "#fbbf24" : "rgba(0,0,0,0)"; ctx.lineWidth = 2; if (vertical) { ctx.fillRect(X(x) - 3, Y(y + 12), 6, 24 * sx); ctx.strokeRect(X(x) - 3, Y(y + 12), 6, 24 * sx); } else { ctx.fillRect(X(x - 12), Y(y) - 3, 24 * sx, 6); ctx.strokeRect(X(x - 12), Y(y) - 3, 24 * sx, 6); } },
      box(x, y, w, hh, name, sub, fill = "#111827") { ctx.fillStyle = fill; ctx.strokeStyle = name === selName ? "#fbbf24" : "#9ca3af"; ctx.lineWidth = 1.2; ctx.fillRect(X(x - w / 2), Y(y + hh / 2), w * sx, hh * sx); ctx.strokeRect(X(x - w / 2), Y(y + hh / 2), w * sx, hh * sx);
        if (sub) { ctx.fillStyle = "#9ca3af"; ctx.font = "11px -apple-system, sans-serif"; ctx.textAlign = "center"; ctx.fillText(sub, X(x), Y(y) + 4); } },
      stop(x, y, open, name, half = 14) { ctx.fillStyle = name === selName ? "#fbbf24" : "#cbd5e1"; ctx.fillRect(X(x) - 3, Y(y + half), 6, (half - open) * sx); ctx.fillRect(X(x) - 3, Y(y - open), 6, (half - open) * sx); },
      rings(lit, pos) { for (const n of lit) { const p = pos[n]; if (!p || !colors[n]) continue; ctx.save(); ctx.strokeStyle = colors[n]; ctx.lineWidth = 3; ctx.shadowColor = colors[n]; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), p[2] || 24, 0, 2 * Math.PI); ctx.stroke(); ctx.restore(); } },
      warn(text, x = 14, y = 24) { ctx.fillStyle = "#fca5a5"; ctx.font = "bold 15px -apple-system, sans-serif"; ctx.textAlign = "left"; ctx.fillText("✗ " + text, x, y); },
      foot(text) { ctx.fillStyle = "#9ca3af"; ctx.font = "13px -apple-system, sans-serif"; ctx.textAlign = "right"; ctx.fillText(text, cv.width - 10, cv.height - 8); },
    };
    return k;
  }
  // hovering a part lights its symbols in the formulas; clicking a part that has knobs selects it
  function hits(cv, W, parts, fb, getSel, onPick, pickable) {
    const toMm = e => { const r = cv.getBoundingClientRect(), sx = cv.width / W; return [(e.clientX - r.left) * cv.width / r.width / sx, (cv.height - (e.clientY - r.top) * cv.height / r.height) / sx]; };
    const near = e => { const [x, y] = toMm(e); return parts().map(([n, px, py]) => ({ n, d: Math.hypot(px - x, py - y) })).sort((a, b) => a.d - b.d)[0]; };
    cv.addEventListener("mousemove", e => { const n = near(e); fb.select(n && n.d < 30 ? n.n : getSel()); });
    cv.addEventListener("mouseleave", () => fb.select(getSel()));
    cv.addEventListener("mousedown", e => { const n = near(e); if (n && n.d < 30 && pickable.includes(n.n)) onPick(n.n); });
  }
  // the knob bar for the selected part: knobs = { part: [[label(), [[text, fn], ...]], ...] }
  function knobBar(el, knobs, sel, update) {
    el.innerHTML = "";
    const list = knobs[sel];
    if (!list) { el.append(h("span", { class: "note" }, "Click a part with knobs on the table: " + Object.keys(knobs).join(", ") + ".")); return; }
    for (const [lab, btns] of list) el.append(h("span", {}, lab() + "  "), ...btns.map(([t, f]) => h("button", { class: "btn", onclick: () => { f(); update(); } }, t)), h("span", {}, "   "));
  }
  function stepCard(el, steps, st, update, extra) {
    const s = steps[st.step];
    el.innerHTML = ""; el.append(h("h3", {}, s.title), ...(s.guide ? [["What happens", s.guide.what], ["Why", s.guide.why], ["Do this", s.guide.doit], ["You will see", s.guide.see]].map(([q, v]) => h("div", { class: "guide-row" }, h("div", { class: "guide-k" }, q), h("div", { class: "guide-v", html: v }))) : s.text.map(t => h("p", { html: t }))));
    if (extra) { const x = extra(st.step); if (x) el.append(x); }
    el.append(h("div", { class: "controls" },
      h("button", { class: "btn", onclick: () => { if (st.step > 0) { st.step--; update(); } } }, "◀ previous step"),
      h("span", { class: st.done[st.step] ? "okc" : "noc" }, st.done[st.step] ? "✓ done" : "not yet"),
      h("button", { class: "btn", onclick: () => { if (st.step < steps.length - 1) { st.step++; update(); } } }, "next step ▶")));
  }
  const axes = (c, W, H, l, b, t, r, xl, yl) => { c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.beginPath(); c.moveTo(l, t); c.lineTo(l, b); c.lineTo(r, b); c.stroke(); c.fillStyle = "#5d6675"; c.font = "11px -apple-system, sans-serif"; c.textAlign = "center"; c.fillText(xl, (l + r) / 2, H - 4); c.save(); c.translate(10, (t + b) / 2); c.rotate(-Math.PI / 2); c.fillText(yl, 0, 0); c.restore(); };
  OL.tablekit = { board, hits, knobBar, stepCard, axes };
})();
