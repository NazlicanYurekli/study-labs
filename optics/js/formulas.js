// Optics Lab: formula cards that show where every number comes from.
// Every symbol has the colour of the table part it comes from. Hover a symbol and that part lights up on the table;
// click a part on the table and its symbols light up in every formula. A symbol that another card computes points
// to that card, and hovering it lights every part behind it (the whole chain).
//
// card: { id, title, lead, lhs: key, rhs: "template with {key}", sub: optional template for the numbers line,
//         result: html, note: html, terms: { key: { sym, val, part: name | [names], card: id, how } },
//         steps: [step indexes where the card matters], deriv: [summary, [li, ...]], quotes: [{ src, text, cite }],
//         ask: { label, answer, unit, tol } (the result stays hidden until she answers or asks to see it),
//         sim: { what, val, agree: true | false | null, diff, why } (the same number measured in the simulation) }
(() => {
  const h = OL.h;
  const NEUTRAL = "#2b4a6f";

  function board(opts = {}) {
    const colors = opts.colors || {};
    const el = h("div", { class: "fboard" });
    let cards = [], selected = null, hover = null;
    const open = new Set(), asked = {};
    const byId = id => cards.find(c => c.id === id);

    // every table part behind a term, following the chain of cards
    function partsOf(card, key, seen = new Set([card.id])) {
      const t = card.terms[key], out = new Set();
      if (!t) return out;
      for (const p of [].concat(t.part || [])) out.add(p);
      if (t.card && !seen.has(t.card)) {
        seen.add(t.card);
        const c = byId(t.card);
        if (c) for (const k of Object.keys(c.terms)) if (k !== c.lhs) for (const p of partsOf(c, k, seen)) out.add(p);
      }
      return out;
    }
    const colourOf = t => { const p = [].concat(t.part || [])[0]; return p && colors[p] ? colors[p] : NEUTRAL; };
    function span(card, key, text, mode) {
      const t = card.terms[key];
      if (!t) return `<span class="bad">{${key}}</span>`;
      const direct = [].concat(t.part || []), all = [...partsOf(card, key)];
      const col = key === card.lhs ? NEUTRAL : colourOf(t), viz = [].concat((key === card.lhs ? card.viz : t.viz) || []);
      return `<span class="sym ${mode}${t.card ? " chain" : ""}${viz.length ? " viz" : ""}" data-card="${card.id}" data-key="${key}" data-direct="${direct.join("|")}" data-all="${all.join("|")}" data-viz="${viz.join("|")}" style="color:${col}">${text}</span>`;
    }
    // fill a template: symbols, or numbers (a number with a unit gets brackets before a power)
    const fill = (card, tpl, mode) => tpl.replace(/\{(\w+)\}(²|³)?/g, (_, k, pow) => {
      const t = card.terms[k] || {};
      let text = mode === "sym" ? t.sym : (t.val ?? t.sym);
      if (pow && mode === "val" && /\s/.test(String(text))) text = `(${text})`;
      return span(card, k, text, mode) + (pow || "");
    });
    function fromText(t) {
      const parts = [].concat(t.part || []);
      const where = parts.length ? parts.map(p => `<b style="color:${colors[p] || NEUTRAL}">${p}</b>`).join(" + ") : "";
      const chain = t.card && byId(t.card) ? `<a class="fjump" data-jump="${t.card}">↑ ${byId(t.card).title}</a>` : "";
      return [where, chain, t.how || ""].filter(Boolean).join(" · ");
    }
    function askBox(c) {
      const a = asked[c.id], box = h("div", { class: "fask" });
      if (a.shown) { box.append(h("span", { class: a.ok ? "okc" : "note" }, a.ok ? `✓ your answer, ${a.given} ${c.ask.unit}, is right` : "shown without your answer")); return box; }
      const inp = h("input", { type: "number", step: "any", style: "width:90px" }), msg = h("span", { class: "note" });
      const check = () => {
        const v = parseFloat(inp.value); if (!isFinite(v)) { msg.textContent = "type a number first"; return; }
        if (Math.abs(v - c.ask.answer) <= c.ask.tol * Math.abs(c.ask.answer)) { Object.assign(a, { shown: true, ok: true, given: v }); opts.onChange && opts.onChange(); }
        else msg.textContent = v > c.ask.answer ? " too large: check the units and the formula" : " too small: check the units and the formula";
      };
      inp.addEventListener("keydown", e => { if (e.key === "Enter") check(); });
      box.append(h("div", { class: "fask-q" }, "Your turn: " + c.ask.label),
        h("div", { class: "controls" }, inp, h("span", {}, c.ask.unit), h("button", { class: "btn", onclick: check }, "check"),
          h("button", { class: "btn", onclick: () => { a.shown = true; opts.onChange && opts.onChange(); } }, "show the answer")), msg);
      return box;
    }

    function render(list) {
      cards = list;
      el.innerHTML = "";
      const usedBy = {};
      for (const c of cards) for (const t of Object.values(c.terms)) if (t.card) (usedBy[t.card] = usedBy[t.card] || []).push(c);
      for (const c of cards) {
        if (c.ask && !asked[c.id]) asked[c.id] = { shown: false };
        const hidden = c.ask && !asked[c.id].shown;
        const box = h("div", { class: "fcard" + (c.now ? " now" : ""), "data-id": c.id });
        box.append(h("div", { class: "ftitle" }, c.title, c.now ? h("span", { class: "fnow" }, "this step") : null));
        if (c.lead) box.append(h("div", { class: "flead", html: c.lead }));
        box.append(h("div", { class: "fexpr", html: `${span(c, c.lhs, c.terms[c.lhs].sym, "sym")} = ${fill(c, c.rhs, "sym")}` }));
        box.append(h("div", { class: "fsub", html: `= ${fill(c, c.sub || c.rhs, "val")}` }));
        box.append(h("div", { class: "fres", html: hidden ? `= <span class="qm">?</span>` : `= <b>${c.result}</b>` }));
        if (c.sim && !hidden) box.append(h("div", { class: "fsim", html: `<span class="fsim-h">▶ the simulation measures</span> ${c.sim.what} = <b>${c.sim.val}</b>` +
          (c.sim.agree === true ? ` <span class="okc">✓ the formula gives the same${c.sim.diff ? " (" + c.sim.diff + ")" : ""}</span>` : c.sim.agree === false ? ` <span class="noc">≠ formula${c.sim.diff ? " (" + c.sim.diff + ")" : ""}</span>` : "") +
          (c.sim.why ? `<div class="note" style="max-width:none">${c.sim.why}</div>` : "") }));
        if (c.ask) box.append(askBox(c));
        if (c.note && !hidden) box.append(h("div", { class: "fnote", html: c.note }));
        const rows = Object.entries(c.terms).filter(([k]) => k !== c.lhs).map(([k, t]) => {
          const p = [].concat(t.part || [])[0];
          return `<div class="frow"><span class="dot" style="background:${p ? colors[p] || NEUTRAL : "transparent"};border-color:${p ? colors[p] || NEUTRAL : NEUTRAL}"></span>
            <span class="fval">${span(c, k, t.sym, "sym")} = ${t.val ?? "–"}</span><span class="from">${fromText(t)}</span></div>`;
        });
        box.append(h("div", { class: "fsrc", html: `<div class="fsrc-h">where the numbers come from</div>${rows.join("")}` }));
        if (usedBy[c.id]) box.append(h("div", { class: "fuse", html: "this number goes on into: " + usedBy[c.id].map(u => `<a class="fjump" data-jump="${u.id}">${u.title}</a>`).join(", ") }));
        if (c.deriv) {
          const d = h("details", { class: "deriv" }, h("summary", { html: c.deriv[0] }), h("ol", {}, ...c.deriv[1].map(s => h("li", { html: s }))));
          if (open.has(c.id)) d.open = true;
          d.addEventListener("toggle", () => { if (d.open) open.add(c.id); else open.delete(c.id); });
          box.append(d);
        }
        for (const q of c.quotes || []) box.append(h("div", { class: "fquote", html: `“${q.text}” <span class="cite">${q.cite}</span>` }));
        el.append(box);
      }
      paint();
    }
    // colour the symbols of the part in focus: the hovered symbol's parts, else the part selected on the table
    function paint() {
      const focus = hover ? hover.parts : new Set(selected ? [selected] : []);
      for (const s of el.querySelectorAll(".sym")) {
        const direct = s.dataset.direct ? s.dataset.direct.split("|") : [], all = s.dataset.all ? s.dataset.all.split("|") : [];
        const d = !hover && direct.some(p => focus.has(p)), ind = !hover && !d && all.some(p => focus.has(p));
        s.classList.toggle("lit", d); s.classList.toggle("lit2", ind);
      }
      for (const b of el.querySelectorAll(".fcard")) b.classList.toggle("chainlit", !!(hover && hover.card === b.dataset.id));
    }
    el.addEventListener("mouseover", e => {
      const s = e.target.closest(".sym"); if (!s) return;
      const c = byId(s.dataset.card), t = c && c.terms[s.dataset.key];
      hover = { parts: new Set(s.dataset.all ? s.dataset.all.split("|") : []), card: t && t.card };
      paint(); opts.onLight && opts.onLight(hover.parts);
      if (OL.vizHover) OL.vizHover(new Set(s.dataset.viz ? s.dataset.viz.split("|") : []));
    });
    el.addEventListener("mouseout", e => {
      const s = e.target.closest(".sym"); if (!s || (e.relatedTarget && s.contains(e.relatedTarget))) return;
      hover = null; paint(); opts.onLight && opts.onLight(new Set());
      if (OL.vizHover) OL.vizHover(new Set());
    });
    el.addEventListener("click", e => {
      const j = e.target.closest(".fjump");
      if (j) { const b = el.querySelector(`.fcard[data-id="${j.dataset.jump}"]`); if (b) { b.scrollIntoView({ behavior: "smooth", block: "center" }); b.classList.add("flash"); setTimeout(() => b.classList.remove("flash"), 900); } return; }
      const s = e.target.closest(".sym"); if (!s) return;
      const direct = s.dataset.direct ? s.dataset.direct.split("|") : [];
      if (direct.length && opts.onPick) opts.onPick(direct[0]);
    });
    return { el, render, select: p => { selected = p; paint(); }, asked, partsOf: (id, key) => [...partsOf(byId(id), key)] };
  }
  // several boards on one page (one next to each picture) that share the selected part
  function boards(opts, groups) {
    const list = Object.fromEntries(Object.keys(groups).map(k => [k, board(opts)]));
    return { list, el: k => list[k].el,
      select: p => { for (const b of Object.values(list)) b.select(p); },
      render: cards => { for (const [k, ids] of Object.entries(groups)) list[k].render(ids.map(id => cards.find(c => c.id === id)).filter(Boolean)); } };
  }
  // a picture (or several) with its formulas right beside it
  function panel(title, lead, views, formulaEl, opts = {}) {
    return h("section", { class: "fpanel" + (opts.stack ? " stack" : "") }, h("h2", {}, title), lead ? h("p", { class: "note", style: "max-width:none" }, lead) : null,
      h("div", { class: "fpanel-grid" }, h("div", { class: "fpanel-views" }, ...views), h("div", { class: "fpanel-formulas" }, formulaEl)));
  }
  // the steps as a row of chips
  function chips(steps, st, onPick) {
    const el = h("div", { class: "stepchips" });
    const items = steps.map((s, k) => { const b = h("button", { class: "stepchip", onclick: () => onPick(k) }, h("span", { class: "mark" }, "○"), " " + s.title.replace(/^Step (\d): /, "$1 · ")); el.append(b); return b; });
    el.update = () => items.forEach((b, k) => { const ok = !!(st.done && st.done[k]); b.classList.toggle("ok", ok); b.classList.toggle("cur", k === st.step); b.querySelector(".mark").textContent = ok ? "✓" : "○"; });
    return el;
  }
  // a demonstration: segments of { dur (ms), caption (html), at(u) } played with a caption bar; onTick redraws
  function demo(segments, { onTick, onEnd, title, host }) {
    for (const f of OL.cleanup.filter(f => f.isDemo)) f();
    const txt = h("div", { class: "democap-t" }), fill = h("div", { class: "democap-fill" }), bar = h("div", { class: "democap-bar" }, fill);
    const row = h("div", { class: "democap-row" }, bar, h("button", { class: "btn", onclick: () => finish(false) }, "■ stop"));
    const cap = h("div", { class: "democap" }, h("div", { class: "democap-h" }, "▶ " + (title || "demonstration")), txt, row);
    if (host) { cap.classList.add("inpanel"); const col = host.querySelector(".fpanel-views") || host; col.prepend(cap); host.scrollIntoView({ behavior: "smooth", block: "start" }); } else document.body.append(cap);
    const total = segments.reduce((a, s) => a + s.dur, 0), t0 = performance.now();
    let raf = 0, last = 0, done = false, ended = false;
    function frame(now) {
      const t = Math.min(total, now - t0); let acc = 0, seg = segments[segments.length - 1], u = 1;
      for (const s of segments) { if (t < acc + s.dur) { seg = s; u = (t - acc) / s.dur; break; } acc += s.dur; }
      if (txt.dataset.cap !== seg.caption) { txt.dataset.cap = seg.caption; txt.innerHTML = seg.caption; }
      seg.at(Math.min(1, u));
      if (now - last > 60 || t >= total) { onTick(); last = now; }
      fill.style.width = (100 * t / total) + "%";
      if (t >= total) { ended = true; row.innerHTML = ""; row.append(h("span", { class: "note", style: "color:#cbd5e1" }, "Finished."), h("button", { class: "btn", onclick: () => finish(true) }, "keep this setup"), h("button", { class: "btn", onclick: () => finish(false) }, "back to my setup")); return; }
      raf = requestAnimationFrame(frame);
    }
    function finish(keep) { if (done) return; done = true; cancelAnimationFrame(raf); cap.remove(); onEnd && onEnd(keep && ended); }
    finish.isDemo = true;
    raf = requestAnimationFrame(frame);
    OL.cleanup.push(finish);
    return { stop: () => finish(false), get running() { return !done; } };
  }
  OL.formulas = { board, boards, panel, chips, demo };
})();

// ---------------------------------------------------------------- formulas drawn ON the pictures
// OL.ov.draw(ctx, x, y, lines, opts): a panel of formula lines at (x, y) (top-left corner) on a canvas.
// A line is a template like "{d} = {lam} / (4π √({n1}² sin²{th} − {n2}²)) = 89 nm" and a map of symbols:
//   key → { t: "d", sub: "obj", c: colour, to: [x, y] (the place in the picture this number belongs to), hot: bool }
// Symbols with "to" get a thin line from the symbol to that place, with a dot there, so the formula points into the picture.
OL.ov = (() => {
  const FONT = s => `${s}px "STIX Two Math", "Cambria Math", Georgia, serif`;
  function measure(ctx, size, parts) { let w = 0; for (const p of parts) { ctx.font = FONT(p.small ? size * 0.68 : size); w += ctx.measureText(p.s).width; } return w; }
  function parse(tpl, syms) {
    const out = [];
    tpl.split(/(\{\w+\})/).forEach(seg => {
      const m = seg.match(/^\{(\w+)\}$/);
      if (!m) { if (seg) out.push({ text: seg }); return; }
      const s = syms[m[1]] || { t: "?" }; out.push({ sym: s });
    });
    return out;
  }
  function draw(ctx, x, y, lines, opts = {}) {
    if (OL.ov.off) return null;
    const size = opts.size || 15, lh = size * 1.55, pad = 8, fg = opts.fg || "#f8fafc", dark = opts.dark !== false;
    const rows = lines.map(L => parse(L.tpl, L.syms || {}));
    // widths
    const pieces = rows.map(r => r.map(p => p.text !== undefined ? [{ s: p.text }] : [{ s: p.sym.t }, ...(p.sym.sub ? [{ s: p.sym.sub, small: 1 }] : [])]));
    const widths = pieces.map(r => r.reduce((a, parts) => a + measure(ctx, size, parts), 0));
    const W = Math.max(...widths) + 2 * pad, H = rows.length * lh + pad * 1.2 + (opts.title ? lh * 0.75 : 0);
    let X0 = x, Y0 = y;
    if (opts.anchor === "tr") X0 = x - W; if (opts.anchor === "br") { X0 = x - W; Y0 = y - H; } if (opts.anchor === "bl") Y0 = y - H;
    ctx.save(); ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.fillStyle = dark ? "rgba(2,6,23,0.80)" : "rgba(255,255,255,0.92)"; ctx.strokeStyle = dark ? "rgba(94,234,212,0.55)" : "rgba(43,74,111,0.35)"; ctx.lineWidth = 1;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(X0, Y0, W, H, 8); else ctx.rect(X0, Y0, W, H); ctx.fill(); ctx.stroke();
    let yy = Y0 + pad + size;
    if (opts.title) { ctx.font = `bold ${Math.round(size * 0.72)}px -apple-system, sans-serif`; ctx.fillStyle = dark ? "#5eead4" : "#2b4a6f"; ctx.textAlign = "left"; ctx.fillText(opts.title, X0 + pad, Y0 + pad + size * 0.6); yy += lh * 0.75; }
    const leaders = [];
    rows.forEach((r, i) => {
      let xx = X0 + pad;
      r.forEach((p, k) => {
        const parts = pieces[i][k];
        if (p.text !== undefined) { ctx.font = FONT(size); ctx.fillStyle = dark ? fg : "#1d2430"; ctx.textAlign = "left"; ctx.fillText(p.text, xx, yy); xx += measure(ctx, size, parts); return; }
        const s = p.sym, col = s.c || (dark ? "#fde68a" : "#2b4a6f"), w = measure(ctx, size, parts), x0 = xx;
        if (s.hot) { ctx.fillStyle = "rgba(251,146,60,0.35)"; ctx.fillRect(xx - 2, yy - size, w + 4, size * 1.3); }
        ctx.font = FONT(size); ctx.fillStyle = col; ctx.fillText(s.t, xx, yy); xx += ctx.measureText(s.t).width;   // same font as measured, so nothing overlaps
        if (s.sub) { ctx.font = FONT(size * 0.68); ctx.fillText(s.sub, xx, yy + size * 0.25); xx += ctx.measureText(s.sub).width; }
        if (s.to) leaders.push({ from: [x0 + w / 2, yy + size * 0.32], to: s.to, col, hot: s.hot, label: s.label });
      });
      yy += lh;
    });
    // the lines from the symbols to their places in the picture
    for (const L of leaders) {
      const [fx, fy] = L.from, [tx, ty] = L.to, below = ty > fy, sy = below ? fy : fy - size * 1.15, mx = (fx + tx) / 2;
      ctx.strokeStyle = L.col; ctx.globalAlpha = L.hot ? 1 : 0.85; ctx.lineWidth = L.hot ? 2.4 : 1.4; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(fx, sy); ctx.bezierCurveTo(fx, sy + (below ? 30 : -30), tx, ty + (below ? -30 : 30), tx, ty); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = L.col; ctx.beginPath(); ctx.arc(tx, ty, L.hot ? 5 : 3.5, 0, 2 * Math.PI); ctx.fill(); ctx.globalAlpha = 1;
      if (L.label) { ctx.font = "bold 11px -apple-system, sans-serif"; ctx.fillStyle = L.col; ctx.textAlign = "center"; ctx.fillText(L.label, tx, ty + (below ? 16 : -9)); }
    }
    ctx.restore();
    return { x: X0, y: Y0, w: W, h: H };
  }
  // a pulsing arrow onto (x, y) with a label; opts.below = the arrow comes from below (for parts near the top of a picture)
  function pointer(ctx, x, y, text, opts = {}) {
    const k = 0.5 + 0.5 * Math.sin(performance.now() / 220), L = 34 + 8 * k, sy = opts.below ? -1 : 1;
    ctx.save(); ctx.font = "bold 13px -apple-system, sans-serif";
    const sx = x - L - 4 - ctx.measureText(text).width < 4 ? -1 : 1;                 // no room on the left: the arrow comes from the right
    ctx.strokeStyle = "#fbbf24"; ctx.fillStyle = "#fbbf24"; ctx.lineWidth = 3; ctx.shadowColor = "#fbbf24"; ctx.shadowBlur = 10 + 8 * k;
    ctx.beginPath(); ctx.moveTo(x - sx * L, y - sy * L); ctx.lineTo(x - sx * 9, y - sy * 9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - sx * 6, y - sy * 6); ctx.lineTo(x - sx * 18, y - sy * 9); ctx.lineTo(x - sx * 9, y - sy * 18); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0; ctx.textAlign = sx > 0 ? "right" : "left"; ctx.fillText(text, x - sx * (L + 4), opts.below ? y + L + 14 : y - L - 4); ctx.restore();
  }
  return { draw, pointer, off: false };
})();
