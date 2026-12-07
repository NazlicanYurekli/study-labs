// Glycobiology and Immunology Labs: the Theory section - one page per syllabus module, written from the textbooks.
// A theory page is data, not code: OL.theory({ id, group, title, sub, blurb, lead, sections, numbers, words, refs }).
//   lead      paragraphs that open the page, in the study style: the point first, then the explanation, then a case with numbers
//   sections  [{ h, p: [paragraphs], fig: { draw(ctx, w, h), h, cap }, list: [[term, meaning]], quotes: [{ src, text, cite }],
//               demo: an interactive piece (see demoBlock below), box: {h, p} }]
//   cases     [{ title, story, q, a, cite }] a case with the answer hidden; `cite` is prose, not a quote source
//   numbers   [{ q, answer, unit, tol, how }] small calculations she does herself, answer hidden until she tries
//   words     [[question, model answer]] passed to OL.yourWords
// Quotes are shown where they belong in the text and checked by Builders/tools/check_app_quotes.py; the References box at the
// end of the page comes from the refs list, as on every other page.
(() => {
  const h = OL.h;
  const para = t => h("p", { class: "thy-p", html: t });
  function figure(f) {
    const cv = h("canvas", { width: String(f.w || 920), height: String(f.h || 300) });
    const wrap = h("figure", { class: "thy-fig" }, cv, f.cap ? h("figcaption", { html: f.cap }) : null);
    requestAnimationFrame(() => { const c = cv.getContext("2d"); c.clearRect(0, 0, cv.width, cv.height); c.fillStyle = "#fff"; c.fillRect(0, 0, cv.width, cv.height); f.draw(c, cv.width, cv.height); });
    return wrap;
  }
  const quoteBlock = q => h("blockquote", { class: "thy-q" }, h("span", { html: "“" + q.text + "”" }), h("cite", {}, " — " + q.cite));
  // an interactive piece inside the reading: its own state, its own controls, and a canvas it draws on.
  // demo: { title, lead, w, h, state, controls(S, redraw) -> [elements], draw(c, W, H, S), tick(S, dt) (optional),
  //         on: { down(x, y, S, redraw), move(x, y, S), up(S) } (optional, canvas coordinates), note }
  // A control may carry el.sync(S), which is called after every redraw so a button can show whether it is on.
  function demoBlock(d) {
    const S = Object.assign({}, d.state || {});
    const W = d.w || 920, Hh = d.h || 280;
    const cv = h("canvas", { width: String(W), height: String(Hh), style: d.on ? "cursor:pointer" : "" });
    const out = h("div", { class: "thy-demo-out" });
    let pending = false;
    let ctrls = [];
    const paint = () => { const c = cv.getContext("2d"); c.clearRect(0, 0, W, Hh); c.fillStyle = "#fff"; c.fillRect(0, 0, W, Hh); d.draw(c, W, Hh, S);
      if (d.readout) out.innerHTML = d.readout(S);
      for (const el of ctrls) if (el && el.sync) el.sync(S); };
    const redraw = () => { if (pending) return; pending = true; requestAnimationFrame(() => { pending = false; paint(); }); };
    ctrls = d.controls ? d.controls(S, redraw) : [];
    const bar = h("div", { class: "controls" }, ...ctrls);
    const wrap = h("div", { class: "card thy-demo" }, h("h3", {}, "▶ " + (d.title || "Try it yourself")),
      d.lead ? h("p", { class: "note", style: "max-width:none" }, d.lead) : null, bar, cv, out,
      d.note ? h("p", { class: "note", html: d.note }) : null);
    if (d.on) {
      const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * Hh / r.height]; };
      let dragging = false;
      cv.addEventListener("mousedown", e => { const [x, y] = pt(e); dragging = d.on.down ? d.on.down(x, y, S, redraw) !== false : true; redraw(); e.preventDefault(); });
      const mv = e => { if (!dragging || !d.on.move) return; const [x, y] = pt(e); d.on.move(x, y, S); redraw(); };
      const up = () => { if (dragging && d.on.up) d.on.up(S); dragging = false; redraw(); };
      window.addEventListener("mousemove", mv); window.addEventListener("mouseup", up);
      OL.cleanup.push(() => { window.removeEventListener("mousemove", mv); window.removeEventListener("mouseup", up); });
    }
    if (d.tick) { let raf = 0, last = performance.now();
      const loop = now => { const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; d.tick(S, dt); paint(); raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop); OL.cleanup.push(() => cancelAnimationFrame(raf));
    } else requestAnimationFrame(paint);
    return wrap;
  }
  function numberBox(n, i) {
    const inp = h("input", { type: "number", step: "any", style: "width:110px" }), msg = h("span", { class: "note" }), ans = h("div", { class: "note", style: "display:none" });
    const show = () => { ans.style.display = ""; ans.innerHTML = "<b>" + OL.ui.fmt(n.answer, Math.abs(n.answer) < 1 ? 3 : 2) + " " + (n.unit || "") + "</b>" + (n.how ? " — " + n.how : ""); };
    const check = () => { const v = parseFloat(inp.value); if (!isFinite(v)) { msg.textContent = "type a number first"; return; }
      const ok = Math.abs(v - n.answer) <= Math.abs(n.answer) * (n.tol || 0.03) + 1e-12;
      msg.textContent = ok ? "✓ right" : "not yet — try again"; msg.className = ok ? "okc" : "note"; if (ok) show(); };
    return h("div", { class: "thy-num" }, h("p", { html: "<b>Work it out " + (i + 1) + ".</b> " + n.q }),
      h("div", { class: "controls" }, inp, h("span", {}, n.unit || ""), h("button", { class: "btn", onclick: check }, "check"), h("button", { class: "btn", onclick: show }, "show the answer"), msg), ans);
  }
  // A formula card: the formula, where each symbol comes from, the derivation on request, and the same
  // number measured in the simulation so she can see whether the formula is right rather than be told.
  function derivBlock(d) {
    const steps = h("ol", { class: "thy-steps", style: "display:none" }, ...(d.steps || []).map(t => h("li", { html: t })));
    const btn = h("button", { class: "btn", onclick: () => { const on = steps.style.display === "none";
      steps.style.display = on ? "" : "none"; btn.textContent = on ? "hide the derivation" : "show me where it comes from"; } },
      "show me where it comes from");
    const sim = d.sim ? h("div", { class: "card", style: "margin-top:10px;background:" + (d.sim.agree ? "#f0fdf4" : "#fef2f7") },
      h("h3", {}, (d.sim.agree ? "\u2713 " : "\u2717 ") + "checked against the simulation"),
      h("p", { html: "<b>" + d.sim.what + "</b>" }),
      h("p", { html: "the formula says <b>" + d.sim.predicted + "</b> \u00b7 the simulation gives <b>" + d.sim.measured + "</b>" }),
      d.sim.why ? h("p", { class: "note", html: d.sim.why }) : null) : null;
    return h("div", { class: "card thy-deriv" },
      h("h3", {}, d.title),
      h("div", { class: "fml", style: "font:600 20px/1.6 'STIX Two Math','Cambria Math',Georgia,serif;text-align:center;padding:10px 0;color:#1d4ed8", html: d.formula }),
      d.where ? h("dl", { class: "thy-dl" }, ...d.where.flatMap(([a, b]) => [h("dt", { html: a }), h("dd", { html: b })])) : null,
      h("div", { class: "controls" }, btn), steps, sim);
  }
  // A walk-through: one figure, several stages, a caption per stage. The picture does the explaining and
  // the text under it is one line. Plays itself, or step through with the chips. Not an interactive model -
  // a moving diagram, for the places where interaction would add nothing.
  function walkBlock(d) {
    const W = d.w || 900, Hh = d.h || 320;
    const cv = h("canvas", { width: String(W), height: String(Hh) });
    const cap = h("p", { class: "note", style: "min-height:40px;margin:6px 0 0;font-size:13.5px;color:#334155" });
    const S = { k: 0, u: 0, playing: !!d.auto };
    const chips = d.steps.map((st, i) => {
      const b = h("button", { class: "btn", style: "padding:4px 10px;font-size:12px",
        onclick: () => { S.k = i; S.u = 0; S.playing = false; sync(); } }, String(i + 1));
      return b;
    });
    const play = h("button", { class: "btn", onclick: () => { S.playing = !S.playing; if (S.playing && S.k >= d.steps.length - 1 && S.u >= 1) { S.k = 0; S.u = 0; } sync(); } }, "\u25b6 play");
    function sync() {
      play.textContent = S.playing ? "\u25fc pause" : "\u25b6 play";
      chips.forEach((b, i) => { b.style.background = i === S.k ? "#1d4ed8" : ""; b.style.color = i === S.k ? "#fff" : ""; });
      cap.innerHTML = "<b>" + (S.k + 1) + ".</b> " + d.steps[S.k].t;
    }
    const c = cv.getContext("2d");
    function paint() {
      c.clearRect(0, 0, W, Hh); c.fillStyle = "#fff"; c.fillRect(0, 0, W, Hh);
      if (d.back) d.back(c, W, Hh, S.k, S.u);
      d.steps[S.k].draw(c, W, Hh, S.u, S.k);
      // a progress strip so it is obvious this is a sequence
      const bw = (W - 40) / d.steps.length;
      for (let i = 0; i < d.steps.length; i++) {
        c.fillStyle = i < S.k ? "#bfdbfe" : i === S.k ? "#1d4ed8" : "#e2e8f0";
        c.fillRect(20 + i * bw + 2, Hh - 8, bw - 4, 4);
        if (i === S.k) { c.fillStyle = "#1d4ed8"; c.fillRect(20 + i * bw + 2, Hh - 10, (bw - 4) * S.u, 8); }
      }
    }
    let raf = 0, last = performance.now();
    const loop = now => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
      if (S.playing) {
        S.u += dt / (d.steps[S.k].dur || 2.4);
        if (S.u >= 1) { if (S.k < d.steps.length - 1) { S.k++; S.u = 0; sync(); } else { S.u = 1; S.playing = false; sync(); } }
      }
      paint(); raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    OL.cleanup.push(() => cancelAnimationFrame(raf));
    sync();
    return h("div", { class: "card thy-demo" },
      h("h3", { style: "color:#1d4ed8" }, "\u25b6 " + d.title),
      d.lead ? h("p", { class: "note" }, d.lead) : null,
      cv, cap,
      h("div", { class: "controls" }, play, ...chips,
        h("button", { class: "btn", onclick: () => { S.k = 0; S.u = 0; S.playing = true; sync(); } }, "\u21ba from the start")));
  }
  OL.theory = def => {
    OL.page({ id: def.id, refs: def.refs, group: def.group || "Theory", title: def.title, sub: def.sub, blurb: def.blurb,
      build: main => {
        main.append(h("h1", {}, def.title.replace(/^[A-Z]\d+ · /, m => m)), ...(def.lead || []).map(para));
        if (def.source) main.append(h("p", { class: "note" }, def.source));
        for (const s of def.sections || []) {
          const sec = h("section", { class: "thy-sec" }, h("h2", {}, s.h));
          for (const p of s.p || []) sec.append(para(p));
          if (s.fig) sec.append(figure(s.fig));
          if (s.list) sec.append(h("dl", { class: "thy-dl" }, ...s.list.flatMap(([t, m]) => [h("dt", { html: t }), h("dd", { html: m })])));
          for (const p of s.p2 || []) sec.append(para(p));
          for (const q of s.quotes || []) sec.append(quoteBlock(q));
          if (s.walk) for (const d of [].concat(s.walk)) sec.append(walkBlock(d));
          if (s.demo) sec.append(demoBlock(s.demo));
          if (s.deriv) for (const d of [].concat(s.deriv)) sec.append(derivBlock(d));
          if (s.box) sec.append(h("div", { class: "card thy-box" }, h("h3", {}, s.box.h), ...(s.box.p || []).map(para)));
          main.append(sec);
        }
        if (def.numbers && def.numbers.length) main.append(h("section", { class: "thy-sec" }, h("h2", {}, "Numbers you work out yourself"), ...def.numbers.map(numberBox)));
        if (def.cases) for (const c of def.cases) main.append(OL.caseBox(c.title, c.story, c.q, c.a, c.cite));
        if (def.words) main.append(OL.yourWords(def.words));
        if (def.next) main.append(h("p", { class: "note thy-next", html: def.next }));
      } });
  };
})();
