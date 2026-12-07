// Immunology Lab: the core - the page list, small helpers (h, fmt, sel, imgToCanvas), the home page and the frame.
// The formula cards (formulas.js) and the step cards (tablekit.js) are the same as in the Optics Lab.
const OL = { pages: [], current: null, cleanup: [] };
(() => {
  const h = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === "class") e.className = v; else if (k === "html") e.innerHTML = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
    }
    for (const kid of kids.flat()) if (kid !== null && kid !== undefined) e.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    return e;
  };
  OL.h = h;
  const fmt = (v, d = 2) => (isFinite(v) ? Number(v).toFixed(d) : "∞");
  const sel = (opts, value, onchange) => { const s = h("select", { onchange: e => onchange(e.target.value) }, ...opts.map(([v, t]) => h("option", { value: String(v) }, t))); s.value = String(value); return s; };
  function imgToCanvas(cv, vals, n, colour) {
    const ctx = cv.getContext("2d"), im = ctx.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const c = colour(vals[i]); im.data[4 * i] = c[0]; im.data[4 * i + 1] = c[1]; im.data[4 * i + 2] = c[2]; im.data[4 * i + 3] = 255; }
    const tmp = document.createElement("canvas"); tmp.width = n; tmp.height = n; tmp.getContext("2d").putImageData(im, 0, 0);
    ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(tmp, 0, 0, cv.width, cv.height);
  }
  OL.ui = { sel, imgToCanvas, fmt, goals: () => h("ul") };
  // questions she answers in her own words: the model answer stays hidden until she has written something or asks
  OL.yourWords = (qs) => h("div", { class: "card" }, h("h3", {}, "In your own words"), ...qs.map(([q, model]) => {
    const ta = h("textarea", { rows: "3", placeholder: "write your answer first" }), ans = h("div", { class: "note", style: "display:none" }, h("b", {}, "One good answer: "), h("span", { html: model }));
    return h("div", { class: "yw" }, h("p", { html: "<b>" + q + "</b>" }), ta, h("div", { class: "controls" }, h("button", { class: "btn", onclick: () => { ans.style.display = ""; } }, ta.value ? "compare with a model answer" : "show a model answer")), ans);
  }));
  // a case: a question, the answer hidden until asked, with its source
  OL.caseBox = (title, story, question, answer, source) => {
    const ans = h("div", { class: "note", style: "display:none" }, h("span", { html: answer }), source ? h("div", { class: "src" }, source) : null);
    return h("div", { class: "card case" }, h("h3", {}, "Case: " + title), h("p", { html: story }), h("p", { html: "<b>" + question + "</b>" }), h("textarea", { rows: "2", placeholder: "your answer" }), h("div", { class: "controls" }, h("button", { class: "btn", onclick: () => { ans.style.display = ""; } }, "show the answer")), ans);
  };
  // a live slider: the picture follows while you drag (updates are coalesced to one per frame); opts.log for log scales
  OL.slider = (label, min, max, step, value, onChange, opts = {}) => {
    const fmtv = opts.fmt || (v => String(+(+v).toPrecision(3))), log = !!opts.log;
    const toPos = v => log ? Math.log10(v) : v, fromPos = q => log ? Math.pow(10, q) : q;
    const dec = step > 0 ? Math.max(0, -Math.floor(Math.log10(step) + 1e-9)) : 3, snap = v => log ? v : +(Math.round(v / step) * step).toFixed(dec);
    const inp = h("input", { type: "range", min: String(toPos(min)), max: String(toPos(max)), step: String(log ? (opts.logStep || 0.01) : step), value: String(toPos(value)) });
    const out = h("b", {}, fmtv(value)); let pending = false;
    inp.addEventListener("input", () => { const v = snap(fromPos(+inp.value)); out.textContent = fmtv(v); if (!pending) { pending = true; requestAnimationFrame(() => { pending = false; onChange(snap(fromPos(+inp.value))); }); } });
    const el = h("label", { class: "sl" }, h("span", {}, label), inp, out);
    el.set = v => { inp.value = String(toPos(v)); out.textContent = fmtv(v); };
    return el;
  };
  // the References box under a page: the full citation of every source quoted there (data in refs.js, made by Builders/tools/make_refs.py)
  OL.refsBox = keys => { const R = OL.REFS || {}, list = (keys || []).filter(k => R[k]); if (!list.length) return null;
    return h("div", { class: "card refs" }, h("h3", {}, "References"), h("p", { class: "note" }, "Full citations of the sources quoted on this page."),
      h("ol", {}, ...list.map(k => h("li", {}, R[k].text, ...R[k].links.map(([l, u]) => h("span", {}, " · ", h("a", { href: u, target: "_blank", rel: "noopener" }, l)))))));
  };
  OL.page = def => OL.pages.push(def);
  OL.page({ id: "home", title: "Start here", sub: "how the lab works", build: main => {
    main.append(h("h1", {}, "Immunology Lab"), ...["Every module is a small working model of one part of the immune system: you change one thing, predict what happens, and the lab checks you.", "The text follows <i>Microbiology</i> (OpenStax, 2016, free and openly licensed), whose chapters 17-20 carry the immunology; every quote here is checked by code against that text. For depth, each module names the sections of Janeway's <i>Immunobiology</i> (5th edition, free to read on NCBI Bookshelf).", "The numbers in the models that no source gives are marked as assumptions; the models show how the parts work together, not exact values."].map(t => h("p", { html: t })));
    const grid = h("div", { class: "cards" });
    for (const p of OL.pages.filter(p => p.id !== "home")) grid.append(h("div", { class: "pcard", onclick: () => OL.show(p.id) }, h("h3", {}, p.title), h("p", {}, p.blurb || p.sub)));
    main.append(grid);
  } });
})();
