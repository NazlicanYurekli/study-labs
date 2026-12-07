// Glycobiology Lab frame: the list of modules and the page area.
(() => {
  const h = OL.h;
  const store = { get(k) { try { return localStorage.getItem("glycolab:" + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem("glycolab:" + k, v); } catch (e) { /* not kept */ } } };
  OL.show = id => {
    for (const f of OL.cleanup) f();
    OL.cleanup = []; OL.test = null;
    const p = OL.pages.find(x => x.id === id) || OL.pages[0];
    OL.current = p.id; store.set("page", p.id);
    for (const b of document.querySelectorAll("nav .item")) b.classList.toggle("active", b.dataset.id === p.id);
    const area = document.getElementById("area"); area.innerHTML = ""; area.className = "area";
    const main = h("div", { class: "col-main" }), side = h("aside", { class: "col-side" });
    area.append(main, side);
    p.build(main, side);
    if (p.refs && OL.refsBox) { const box = OL.refsBox(p.refs); if (box) main.append(box); }
    area.classList.toggle("noside", !side.children.length);
    window.scrollTo(0, 0);
  };
  const nav = document.getElementById("nav");
  /* the Theory pages are shown in syllabus order; their titles start with the module code */
  const theory = OL.pages.filter(p => p.group === "Theory").sort((x, y) => x.title.localeCompare(y.title, "en", { numeric: true }));
  OL.pages = [...OL.pages.filter(p => p.id === "home"), ...theory, ...OL.pages.filter(p => p.id !== "home" && p.group !== "Theory")];
  let lastGroup = null;
  for (const p of OL.pages) {
    const g = p.group || (p.id === "home" ? null : "Interactive modules");
    if (g !== lastGroup) { if (g) nav.append(h("div", { class: "navgroup" }, g)); lastGroup = g; }
    nav.append(h("button", { class: "item", "data-id": p.id, onclick: () => OL.show(p.id) }, p.title, h("small", {}, p.sub)));
  }
  const want = new URLSearchParams(location.search).get("page");
  OL.show(want || store.get("page") || "home");
})();
