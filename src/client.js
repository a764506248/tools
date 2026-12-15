const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const storage = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
};
const lang = document.documentElement.dataset.lang;
const t = (en, zh, ja) => ({ en, zh, ja })[lang];
$("#theme").onclick = () => {
  const el = document.documentElement;
  storage.set(
    "theme",
    (el.dataset.theme = el.dataset.theme === "dark" ? "light" : "dark"),
  );
};
window.addEventListener("click", (e) => {
  if (!e.target.closest("details")) $("details").open = false;
});
const saved = new Set((storage.get("stars") || "").split(",").filter(Boolean));
const updateStars = () =>
  all("[data-save]").forEach((b) =>
    b.setAttribute("aria-pressed", saved.has(b.dataset.save)),
  );
for (const btn of all("[data-save]"))
  btn.onclick = () => {
    const key = btn.dataset.save;
    if (saved.has(key)) saved.delete(key);
    else saved.add(key);
    storage.set("stars", [...saved].join(","));
    updateStars();
    if ($("#directory")) filter();
  };
updateStars();
const query = $("#query"),
  favorites = $("#favorites");
let category = "all";
function filter() {
  const dir = $("#directory"),
    h = $("#heading"),
    fav = location.hash === "#favorites";
  const q = query.value.toLowerCase().trim(),
    normal = !fav && category === "all" && !q;
  favorites.classList.toggle("active", fav);
  const cards = all(".tool");
  let total = 0;
  for (const c of cards) {
    const text = (
      c.dataset.key +
      " " +
      c.textContent +
      " " +
      c.dataset.group
    ).toLowerCase();
    c.hidden =
      (fav && !saved.has(c.dataset.id)) ||
      (category !== "all" && category !== c.dataset.group) ||
      !q.split(/\s+/).every((w) => text.includes(w));
    if (!c.hidden) total++;
  }
  const grids = all("#directory .cards");
  if (normal) {
    cards.slice(0, 4).forEach((c) => grids[0].append(c));
    cards.slice(4).forEach((c) => grids[1].append(c));
  } else cards.forEach((c) => grids[0].append(c));
  h.firstElementChild.hidden = !normal;
  h.lastElementChild.textContent = normal
    ? dir.dataset.popular
    : (fav
        ? favorites.title
        : q
          ? dir.dataset.results
          : $('[data-filter="' + category + '"]').textContent) +
      " (" +
      total +
      ")";
  $("#more").hidden = !normal;
  $("#empty").hidden = total > 0;
  for (const b of all("[data-filter]"))
    b.setAttribute("aria-pressed", category === b.dataset.filter);
}
if (query) {
  const view = (v) => {
    document.querySelector("main").classList.toggle("list", v === "list");
    for (const b of all("[data-view]"))
      b.setAttribute("aria-pressed", b.dataset.view === v);
    storage.set("view", v);
  };
  view(storage.get("view") || "grid");
  for (const b of all("[data-view]")) b.onclick = () => view(b.dataset.view);
  const choose = (k) => {
    category = k;
    if (location.hash === "#favorites")
      history.replaceState(null, "", location.pathname);
    filter();
  };
  for (const b of all("[data-filter]"))
    b.onclick = () => choose(b.dataset.filter);
  $("#reset").onclick = () => {
    query.value = "";
    choose("all");
  };
  favorites.onclick = (e) => {
    e.preventDefault();
    const target = location.hash === "#favorites" ? "" : "#favorites";
    history.pushState(null, "", location.pathname + target);
    category = "all";
    query.value = "";
    filter();
    if (target) $("#tools").scrollIntoView();
  };
  addEventListener("hashchange", filter);
  addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      query.focus();
      query.select();
    }
    if (e.key === "Escape") $("details").open = false;
  });
  query.oninput = filter;
  filter();
  if (location.hash === "#favorites") $("#tools").scrollIntoView();
}
if ($("#work")) import("./workspace.js").then((m) => m.setup($("#work"), t, $));
