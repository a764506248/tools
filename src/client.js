import { shareTools } from "./sharing.js";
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
function setupToolMenu() {
  const nav = $(".tool-nav");
  if (!nav) return;
  const trigger = $("#browse-tools"),
    panel = $("#tool-menu"),
    mobile = matchMedia("(max-width: 760px)");
  let timer;
  function show(open) {
    clearTimeout(timer);
    panel.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
    if (open) $(".actions details").open = false;
  }
  nav.onpointerenter = (event) => {
    if (event.pointerType !== "mouse" || mobile.matches) return;
    clearTimeout(timer);
    timer = setTimeout(() => show(true), 90);
  };
  nav.onpointerleave = (event) => {
    if (event.pointerType !== "mouse" || mobile.matches) return;
    clearTimeout(timer);
    if (!panel.contains(document.activeElement))
      timer = setTimeout(() => show(false), 180);
  };
  trigger.onclick = () => show(panel.hidden);
  nav.querySelector("a").onclick = (event) => {
    if (mobile.matches || event.pointerType === "touch") {
      event.preventDefault();
      show(panel.hidden);
    }
  };
  for (const button of all(".category-toggle")) {
    button.onclick = () => {
      const expand = button.getAttribute("aria-expanded") === "false";
      for (const other of all(".category-toggle"))
        other.setAttribute("aria-expanded", String(other === button && expand));
      if (expand) button.scrollIntoView({ block: "nearest" });
    };
  }
  nav.onfocusout = (event) => {
    if (event.relatedTarget && !nav.contains(event.relatedTarget)) show(false);
  };
  document.addEventListener("click", (event) => {
    if (!nav.contains(event.target) || event.target.closest("#tool-menu a"))
      show(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) {
      if (nav.contains(document.activeElement)) trigger.focus();
      show(false);
    }
    if (event.key === "ArrowDown" && event.target === trigger) {
      event.preventDefault();
      show(true);
      $(".menu-all").focus();
    }
  });
  mobile.addEventListener("change", () => show(false));
}
setupToolMenu();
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
const toolCards = all("#directory .tool");
let category = "all",
  promoted;
function filter() {
  const dir = $("#directory"),
    h = $("#heading"),
    fav = location.hash === "#favorites";
  const q = query.value.toLowerCase().trim();
  favorites.classList.toggle("active", fav);
  // An exact tool name should appear before tools that merely mention it.
  const slug = q.replace(/\s+/g, "-");
  const exact = toolCards.find(
    (c) =>
      c.dataset.id === slug ||
      c.querySelector("h3").textContent.toLowerCase() === q,
  );
  if (exact !== promoted) {
    if (promoted)
      promoted.parentElement.insertBefore(
        promoted,
        toolCards[toolCards.indexOf(promoted) + 1] || null,
      );
    if (exact) exact.parentElement.prepend(exact);
    promoted = exact;
  }
  let total = 0;
  for (const c of toolCards) {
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
      (c !== exact && !q.split(/\s+/).every((w) => text.includes(w)));
    if (!c.hidden) total++;
  }
  h.lastElementChild.textContent =
    (fav
      ? favorites.title
      : q
        ? dir.dataset.results
        : $('[data-filter="' + category + '"]').textContent) +
    " (" +
    total +
    ")";
  $("#empty").hidden = total > 0;
  for (const b of all("[data-filter]"))
    b.setAttribute("aria-pressed", category === b.dataset.filter);
}
if (
  !query &&
  location.hash === "#favorites" &&
  ["/", "/ja/", "/zh/"].includes(location.pathname)
)
  location.replace(favorites.href);
if ($("#home-search")) {
  addEventListener("keydown", (e) => {
    if (
      (e.ctrlKey || e.metaKey) &&
      e.key.toLowerCase() === "k" &&
      !$("dialog[open]")
    ) {
      e.preventDefault();
      $("#home-search").focus();
    }
  });
}
if (query) {
  query.value = new URLSearchParams(location.search).get("q") || "";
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
    if (location.hash) history.replaceState(null, "", location.pathname);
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
  const applyCategory = () => {
    const selected = all("[data-filter]").find(
      (button) => "#" + button.dataset.filter === location.hash,
    );
    category = selected?.dataset.filter || "all";
    if (selected) query.value = "";
    filter();
  };
  for (const link of all(".category-link")) {
    link.addEventListener("click", () => {
      if (link.hash === location.hash) applyCategory();
    });
  }
  addEventListener("hashchange", applyCategory);
  addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      query.focus();
      query.select();
    }
    if (e.key === "Escape") $("details").open = false;
  });
  query.oninput = filter;
  applyCategory();
  if (location.hash === "#favorites") $("#tools").scrollIntoView();
}
const work = $("#work");
if (work) {
  const editor = work.classList.contains("json-desk")
    ? import("./home-json.js")
    : shareTools.includes(work.dataset.tool)
      ? import("./share-client.js")
      : work.dataset.tool === "qr-code-generator"
        ? import("./qr-generator.js")
        : import("./workspace.js");
  editor.then((m) => m.setup(work, t, $));
}
