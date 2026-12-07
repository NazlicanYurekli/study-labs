// Optics Lab frame: the list of builds and the page area.
(() => {
  const h = OL.h;
  const store = { get(k) { try { return localStorage.getItem((window.LAB || "optics") + "lab:" + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem((window.LAB || "optics") + "lab:" + k, v); } catch (e) { /* not kept */ } } };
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
    for (const f of OL.afterShow || []) f(p.id);
    area.classList.toggle("noside", !side.children.length);
    window.scrollTo(0, 0);
  };
  // two labs share this code: the Optics Lab (index.html) and the Imaging Lab (imaging.html sets window.LAB = "imaging")
  const LAB = window.LAB || "optics";
  const SETS = { optics: ["home", "f1", "f2", "f3", "f4", "f5", "f6", "f7", "b1", "b2", "b3", "t1", "t4", "t5", "design", "parts", "free"],
                 imaging: ["home", "b4", "t2", "storm", "paint", "t6", "minflux", "t7", "miet", "t3", "tfm", "llsm", "design", "parts"] };
  OL.lab = LAB; OL.pages = [...SETS[LAB].map(id => OL.pages.find(p => p.id === id)).filter(Boolean), ...OL.pages.filter(p => p.lab === LAB && !SETS[LAB].includes(p.id))];
  const nav = document.getElementById("nav");
  for (const p of OL.pages) nav.append(h("button", { class: "item", "data-id": p.id, onclick: () => OL.show(p.id) }, p.title, h("small", {}, p.sub)));
  const want = new URLSearchParams(location.search).get("page");
  OL.show(want || store.get("page") || "home");
})();
