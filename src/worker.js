import catalog from "../generated/seed.json" with { type: "json" };

async function ensureCatalog(db) {
  let installed;
  try {
    installed = await db
      .prepare("SELECT version FROM xxf_metadata WHERE id=1")
      .first("version");
  } catch (e) {
    if (!e.message.includes("no such table: xxf_metadata")) throw e;
  }
  if (installed !== catalog.version)
    await db.batch(catalog.seed.map((statement) => db.prepare(statement)));
}
const languages = { en: "English", zh: "简体中文", ja: "日本語" };
const tags = { en: "en", zh: "zh-Hans", ja: "ja" };
const prefix = (lang) => (lang === "en" ? "" : "/" + lang);
const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const icon = (name, size = 20) =>
  `<svg class="icon" width="${size}" height="${size}" aria-hidden="true"><use href="/icons.svg#${name}"/></svg>`;
const pages = ["/", "/guides/", "/about/", "/updates/"];
const colors = {
  json: "purple",
  frontend: "peach",
  encoding: "blue",
  image: "green",
  data: "yellow",
  video: "pink",
};
const logo = '<img src="/mark.svg" width="36" height="36" alt="">XXF Tools';
function render(origin, lang, path, rows) {
  const l = (a, b, c) => ({ en: a, zh: b, ja: c })[lang];
  const root = prefix(lang);
  const tools = rows.filter((r) => r.kind === "tools"),
    guides = rows.filter((r) => r.kind === "guides");
  const item = rows.find((r) => r.path === path),
    home = path === "/";
  const groups = {
    all: l("All tools", "全部工具", "すべて"),
    json: "JSON",
    data: l("Data", "数据", "データ"),
    frontend: l("Frontend", "前端", "フロントエンド"),
    encoding: l("Encoding", "编码", "エンコード"),
    image: l("Image", "图片", "画像"),
    video: l("Video", "视频", "動画"),
  };
  const nav = {
    "/": l("Tools", "工具", "ツール"),
    "/guides/": l("Guides", "指南", "ガイド"),
    "/updates/": l("Updates", "更新", "更新情報"),
    "/about/": l("About", "关于", "概要"),
  };
  const fav = l("Favorites", "收藏", "お気に入り"),
    popular = l("Popular tools", "常用工具", "人気のツール"),
    search = l(
      "Search tools, tasks, or keywords…",
      "搜索工具、任务或关键词…",
      "ツール・用途・キーワードで検索…",
    );
  const title = home
    ? l(
        "Free Browser Tools for JSON, URLs, JWT & QR Codes",
        "免费在线工具箱 · JSON、URL、JWT 和二维码",
        "無料ブラウザツール集 · JSON、URL、JWT、QR コード",
      )
    : item?.title || nav[path] || "404";
  const desc =
    item?.description ||
    l(
      "Explore free browser tools for JSON, encoding, images, video and data conversion. No sign-up required.",
      "免费使用 JSON、编码、图片、视频和数据转换工具，无需注册。",
      "登録不要で使える JSON、エンコード、画像、動画、データ変換のブラウザツール集。",
    );
  const url = origin + root + path;
  const star = (r) =>
    `<button class="star" data-save="${r.slug}" title="${fav}" aria-pressed="false" aria-label="${fav} · ${esc(r.title)}">${icon("Star", 19)}</button>`;
  const tile = (r) =>
    `<span class="tile ${colors[r.category]}">${icon(r.icon, 25)}</span>`;
  const card = (r) =>
    `<article class="tool" data-group="${r.category}" data-id="${r.slug}" data-key="${esc(r.keywords)}"><a href="${root + r.path}">${tile(r)}<div><h3>${esc(r.title)}</h3><p>${esc(r.description)}</p></div></a>${star(r)}</article>`;
  const guideList = (arr) =>
    `<div class="guides">${arr.map((r) => `<a href="${root + r.path}">${tile(r)}<strong>${esc(r.title)}</strong>${icon("ArrowUpRight")}</a>`).join("")}</div>`;
  const section = (label, content) =>
    `<section><h2>${label}</h2>${content}</section>`;
  const grid = (arr) => `<div class="cards">${arr.map(card).join("")}</div>`;
  const links = Object.entries(nav)
    .map(
      ([p, n]) =>
        `<a href="${root + p}" ${(p === "/" ? home || item?.kind === "tools" : path.startsWith(p)) ? 'aria-current="page"' : ""}>${n}</a>`,
    )
    .join("");
  const crumb = (p) =>
    `<div class="crumb"><a href="${root + p}">${nav[p]}</a>${icon("ChevronRight", 15)}${groups[item.category]}</div>`;
  const examples = (g) =>
    `<div class="example"><strong>${l("Example", "示例", "使用例")}</strong><pre>${esc(g.example)}</pre><p>${esc(g.description)}</p></div>`;
  const network = l(
    "This tool contacts the address you specify directly from your browser.",
    "此工具会从浏览器直接请求你填写的地址。",
    "入力したアドレスにブラウザから接続します。",
  );
  const privacy = l(
    "Text and files are processed on your device. The video player and redirect checker contact the address you enter. Only the public catalog, guides and search phrases are stored in D1. Favorites and display preferences stay in this browser.",
    "文本和文件在本机处理。视频播放器和跳转检查会直接请求你提供的网址。D1 只保存公开工具目录、指南及关键词，收藏和显示偏好保存在当前浏览器。",
    "テキストやファイルは端末で処理します。動画プレーヤーとリダイレクト確認は入力した URL に接続します。D1 には公開カタログ、ガイド、検索キーワードを保存します。お気に入りと表示設定はこのブラウザに保存します。",
  );
  let body = "";
  if (home) {
    body = `<div class="hero"><div class="copy">
<div class="eyebrow"><i></i>${l("Free · Browser-based · No sign-up", "免费 · 浏览器内处理 · 免注册", "無料 · ブラウザで動作 · 登録不要")}</div>
<h1>${l("Browser tools,", "浏览器工具箱，", "ブラウザツールを")}<br>${l("made ", "", "もっと")}<span>${l("simple.", "简单好用。", "シンプルに。")}<svg viewBox="0 0 228 18" preserveAspectRatio="none" aria-hidden="true"><path d="M3 14Q90 -1 222 7" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round"/></svg></span></h1>
<p>${l("Format JSON, encode URLs, decode QR codes, and more.", "格式化 JSON、编码网址、识别二维码，随开随用。", "JSON 整形、URL 変換、QR コードの読み取りなど。")}</p>
<label class="search">${icon("Search", 23)}<input id="query" type="search" autocomplete="off" placeholder="${search}" aria-label="${search}"><kbd>⌘ K</kbd></label></div>
<img class="art" src="/toolbox.svg" width="540" height="355" alt=""></div>
<div class="filters" id="tools"><div class="pills">${Object.entries(groups)
      .map(
        ([k, v], i) =>
          `<button data-filter="${k}" aria-pressed="${!i}">${icon(["LayoutGrid", "Braces", "Database", "Code", "Binary", "Image", "Video"][i], 17)}${v}</button>`,
      )
      .join("")}</div>
<div class="views">${["LayoutGrid", "List"].map((id, i) => `<button aria-label="${i ? l("List", "列表", "リスト") : l("Grid", "网格", "グリッド")}" data-view="${i ? "list" : "grid"}" aria-pressed="${!i}">${icon(id, 18)}</button>`).join("")}</div></div>
<div id="directory" data-popular="${popular}" data-results="${l("Search results", "搜索结果", "検索結果")}" data-all="${groups.all}">
<h2 aria-live="polite" id="heading"><span class="fire">${icon("Flame", 25)}</span><span>${popular}</span></h2>
${grid(tools.slice(0, 4))}<h2 id="more">${groups.all} <small>${tools.length}</small></h2>${grid(tools.slice(4))}
<div hidden id="empty"><p>${l("No tools here yet. Try a different filter or use the star to save a tool.", "暂无工具。可切换筛选条件，或点击星标收藏工具。", "条件を変えるか、星を押してツールを保存してください。")}</p><button class="primary" id="reset">${l("Reset filters", "重置筛选", "絞り込みを解除")}</button></div></div>
${section(nav["/guides/"], guideList(guides))}`;
  } else if (item?.kind === "tools") {
    const matches = guides.filter((g) => g.related === item.slug);
    const related = tools
      .filter((t) => t.category === item.category && t.slug !== item.slug)
      .slice(0, 4);
    body = `${crumb("/")}<div class="tool-title">${tile(item)}<h1>${esc(title)}</h1>${star(item)}</div><p class="lead">${esc(desc)}</p>
<div id="work" data-tool="${item.slug}"></div><p class="note">${icon("Lock", 15)}${["m3u8-player", "redirect-checker"].includes(item.slug) ? network : l("Runs locally. Your input stays in this tab.", "在浏览器本地运行，输入内容仅在本标签页中处理。", "入力内容はこのタブ内で処理されます。")}</p>
${matches.length ? section(nav["/guides/"], guideList(matches)) : ""}
${section(l("Related tools", "相关工具", "関連ツール"), grid(related))}`;
  } else if (item) {
    const tool = tools.find((t) => t.slug === item.related);
    body = `${crumb("/guides/")}<div class="article"><h1>${esc(title)}</h1>${examples(item)}<a class="primary" href="${root + tool.path}">${esc(tool.title)} ${icon("ArrowRight")}</a></div>
${section(
  nav["/guides/"],
  guideList(
    guides
      .filter((g) => g !== item)
      .sort(
        (a, b) =>
          Number(b.category === item.category) -
          Number(a.category === item.category),
      )
      .slice(0, 4),
  ),
)}`;
  } else {
    body = `<div class="subpage"><h1>${title}</h1>${path === "/guides/" ? guideList(guides) : path === "/about/" ? `<p>${desc}</p><h2>${l("Privacy", "隐私说明", "プライバシー")}</h2><p>${privacy}</p>` : path === "/updates/" ? `<p>2026-12-15 · ${tools.length} ${nav["/"]}, ${guides.length} ${nav["/guides/"]} · English / 简体中文 / 日本語</p>${grid(tools.filter((r) => ["jwt-expiry-checker", "url-query-builder", "base64url"].includes(r.slug)))}` : `<a href="${root}/">← XXF Tools</a>`}</div>`;
  }
  const schema = {
    "@context": "https://schema.org",
    "@type": !item
      ? "CollectionPage"
      : item.kind === "tools"
        ? "WebApplication"
        : "TechArticle",
    name: title,
    url,
    description: desc,
    inLanguage: tags[lang],
    ...(item?.kind === "tools"
      ? {
          applicationCategory: "UtilitiesApplication",
          operatingSystem: "Any",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        }
      : {}),
  };
  return `<!doctype html><html lang="${tags[lang]}" data-lang="${lang}"><head><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} | XXF Tools</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}">${Object.keys(
    tags,
  )
    .map(
      (k) =>
        `<link rel="alternate" hreflang="${tags[k]}" href="${origin + prefix(k) + path}">`,
    )
    .join(
      "",
    )}<link rel="alternate" hreflang="x-default" href="${origin + path}"><link rel="icon" href="/mark.svg"><link rel="preload" href="/inter.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/style.css"><script>try{document.documentElement.dataset.theme=localStorage.theme||'light'}catch{}</script><script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script><script type=module src="/app.js"></script></head>
<body><header><div class="wrap top"><a class="brand" href="${root}/">${logo}</a><nav>${links}</nav><div class="actions"><a id="favorites" href="${root}/#favorites" title="${fav}" aria-label="${fav}">${icon("Star", 18)}<span>${fav}</span></a><details><summary>${icon("Globe", 18)}<span>${languages[lang]}</span>${icon("ChevronDown", 15)}</summary><div class="language">${Object.entries(
    languages,
  )
    .map(
      ([k, v]) =>
        `<a href="${prefix(k) + path}" lang="${tags[k]}">${v}${lang === k ? icon("Check", 16) : ""}</a>`,
    )
    .join(
      "",
    )}</div></details><button id="theme" aria-label="${l("Toggle theme", "切换主题", "テーマ切替")}">${icon("Moon")}${icon("Sun")}</button></div></div></header>
<main class="wrap">${body}</main><footer><div class="wrap"><a class="brand" href="${root}/">${logo}</a>${links}<a href="/sitemap.xml">Sitemap</a></div></footer></body></html>`;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const origin = env.SITE_ORIGIN
      ? new URL(env.SITE_ORIGIN).origin
      : url.origin;
    if (!["GET", "HEAD"].includes(req.method))
      return new Response(null, { status: 405 });
    const respond = (text, type, status = 200) =>
      new Response(req.method === "HEAD" ? null : text, {
        status,
        headers: {
          "Content-Type": type + "; charset=utf-8",
          "Cache-Control": "public, max-age=60",
          "X-Content-Type-Options": "nosniff",
          "Referrer-Policy": "no-referrer",
        },
      });
    if (url.pathname === "/robots.txt")
      return respond(
        "User-agent: *\nAllow: /\nSitemap: " + origin + "/sitemap.xml\n",
        "text/plain",
      );
    await ensureCatalog(env.DB);
    if (url.pathname === "/sitemap.xml") {
      const { results } = await env.DB.prepare(
        "SELECT path FROM xxf_pages WHERE locale='en'",
      ).all();
      return respond(
        '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
          Object.keys(tags)
            .flatMap((k) =>
              [...pages, ...results.map((r) => r.path)].map(
                (p) => "<url><loc>" + origin + prefix(k) + p + "</loc></url>",
              ),
            )
            .join("") +
          "</urlset>",
        "application/xml",
      );
    }
    if (!/^\/(?:[a-z0-9-]+\/)*[a-z0-9-]*$/.test(url.pathname))
      return respond("404", "text/plain", 404);
    if (!url.pathname.endsWith("/") || url.pathname.startsWith("/en/")) {
      url.pathname = (url.pathname + "/")
        .replace(/\/+$/, "/")
        .replace(/^\/en\//, "/");
      return Response.redirect(url, 301);
    }
    const lang = url.pathname.match(/^\/(ja|zh)\//)?.[1] || "en";
    const path = url.pathname.slice(prefix(lang).length);
    const { results } = await env.DB.prepare(
      "SELECT * FROM xxf_pages WHERE locale=? ORDER BY position",
    )
      .bind(lang)
      .all();
    if (!results.length)
      return respond("Catalog not initialized", "text/plain", 503);
    return respond(
      render(origin, lang, path, results),
      "text/html",
      pages.includes(path) || results.some((r) => r.path === path) ? 200 : 404,
    );
  },
};
