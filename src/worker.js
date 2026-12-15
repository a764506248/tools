import { formatterSamples } from "./formatter-samples.js";
import { shareTools } from "./sharing.js";
import { shareEditor } from "./share-editor.js";
import { handleSharing, quotaDay } from "./share-api.js";
import { handbook } from "./handbook.js";
import { urlId, jsonId, featuredEditor } from "./featured.js";
import {
  targets,
  secondary,
  fieldNotes,
  checks,
  guideDetail,
} from "./topics.js";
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
const pages = ["/", "/tools/", "/guides/", "/about/", "/updates/"];
// Keep every file at the root so each sitemap can cover its localized URLs.
const sitemaps = Object.keys(tags).flatMap((lang) =>
  ["pages", "tools", "guides"].map((kind) => ({
    lang,
    kind,
    path: `/sitemap-${lang}-${kind}.xml`,
  })),
);
function sitemapXml(origin, paths, index = false) {
  const root = index ? "sitemapindex" : "urlset";
  const entry = index ? "sitemap" : "url";
  const rows = paths.map(
    (path) => `  <${entry}><loc>${esc(origin + path)}</loc></${entry}>`,
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<${root} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...rows,
    `</${root}>`,
    "",
  ].join("\n");
}
const colors = {
  json: "purple",
  frontend: "peach",
  encoding: "blue",
  image: "green",
  data: "yellow",
  video: "pink",
};
function render(origin, lang, path, rows) {
  const l = (a, b, c) => ({ en: a, zh: b, ja: c })[lang];
  const brand = l("Browser Tools", "在线工具", "ウェブツール");
  const logo = `<img src="/mark.svg" width="36" height="36" alt="">${brand}`;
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
    "/tools/": l("Tools", "工具", "ツール"),
    "/guides/": l("Guides", "指南", "ガイド"),
    "/updates/": l("Updates", "更新", "更新情報"),
    "/about/": l("About", "关于", "概要"),
  };
  const fav = l("Favorites", "收藏", "お気に入り"),
    search = l(
      "Search tools, tasks, or keywords…",
      "搜索工具、任务或关键词…",
      "ツール・用途・キーワードで検索…",
    );
  const entry = item?.kind === "tools" ? JSON.parse(item.example) : null;
  const target = targets[item?.slug];
  const englishTarget = lang === "en" ? target : null;
  const title = home
    ? l(
        "JSON Formatter & URL Encoder",
        "JSON 格式化与 URL 编码",
        "JSON 整形と URL 変換",
      )
    : englishTarget?.heading || item?.title || nav[path] || "404";
  const descriptions = {
    "/": l(
      "Format JSON, check syntax errors and encode or decode URL parameters with free browser tools. Try working examples and keep your data on your device.",
      "免费在线编码 URL 参数、格式化 JSON、定位语法错误，数据在本机处理。",
      "URL パラメータを変換し、JSON の整形と構文確認をブラウザで行います。",
    ),
    "/tools/": l(
      "Search all 42 online browser tools for JSON, URLs, data conversion, images and HLS video. Filter by category or save your favorites.",
      "搜索 42 个在线工具，按分类筛选、收藏常用工具。",
      "42 個のツールを検索し、分類やお気に入りで絞り込めます。",
    ),
    "/guides/": l(
      "Learn to format JSON in Chrome, VS Code, Python and JavaScript with examples you can run. Explore URL encoding, QR codes and HLS guides.",
      "在 Chrome、VS Code、Python 和 JavaScript 中格式化 JSON，动手排查真实数据中常见的格式问题。另有 URL 编码、二维码和视频指南。",
      "Chrome、VS Code、Python、JavaScript の JSON 整形をサンプルで試せます。URL 変換、QR コードと動画の使い方も紹介します。",
    ),
    "/about/": l(
      "Learn how these tools process text and files, how we check the examples and when your browser contacts an external address.",
      "了解本地数据处理、示例检查和外部请求。",
      "データの処理、サンプルの確認、外部アクセスについて説明します。",
    ),
    "/updates/": l(
      "Explore the latest changes to URL encoding, JSON formatting and local file support.",
      "查看 URL 编码方式和 JSON 格式化更新。",
      "JSON 整形と URL 変換の更新情報です。",
    ),
  };
  const desc =
    englishTarget?.description ||
    descriptions[path] ||
    item?.description ||
    title;
  const metaTitle =
    (lang === "en"
      ? home
        ? "JSON Formatter Online & URL Encoder"
        : target?.title ||
          {
            "url-shortener": "URL Shortener – Create a Short Link and QR Code",
            "image-hosting":
              "Free Image Hosting – Upload Images for Direct Links",
            "jwt-decoder":
              "JWT Reader – Decode Headers, Payloads and UTC Dates",
            "qr-code-decoder":
              "QR Code Decoder – Extract a URL from a Screenshot",
            "image-compressor": "Image Compressor – Resize JPG, WebP and PNG",
            "qr-code-generator":
              "QR Code Generator – Live Preview & Free PNG Download",
            "url-parser": "URL Parser – Inspect Query Parameters and Fragments",
            "regex-tester":
              "JavaScript Regex Tester – Matches and Capture Groups",
            "json-to-csv": "JSON to CSV Converter – Export Objects as Rows",
            "json-diff": "JSON Diff – Compare Objects and Arrays Online",
            "json-minifier": "JSON Minifier – Compact JSON into One Line",
            "json-to-yaml": "JSON to YAML Converter for Configuration Files",
            "yaml-to-json": "YAML to JSON Converter – Parse Settings Online",
            "csv-to-json": "CSV to JSON Converter – Map Headers to Object Keys",
            "json-to-xml": "JSON to XML Converter – Elements and Attributes",
            "xml-to-json": "XML to JSON Converter – Keep Text and Attributes",
          }[item?.slug] ||
          {
            "/guides/fix-json-syntax/":
              "How to Validate JSON and Fix Trailing Commas",
            "/guides/url-encode-special-characters/":
              "URL Encoding Guide – Spaces, Plus Signs and Ampersands",
            "/tools/": "All Browser Tools – JSON, Encoding, Data & Media",
            "/about/": "About Our Tools, Testing & Privacy",
            "/updates/": "Tool Updates and Release Notes",
            "/guides/": "JSON Formatter Guides and Developer Examples",
          }[path]
      : null) || title;
  const brandedTitle = `${metaTitle} | ${brand}`;
  const titleTag =
    englishTarget?.appendBrand !== false &&
    brandedTitle.length <= 60 &&
    !metaTitle.includes(brand)
      ? brandedTitle
      : metaTitle;
  const keywordsTag = englishTarget?.metaKeywords
    ? `<meta name="keywords" content="${esc(englishTarget.metaKeywords)}">`
    : "";
  const guideSummary =
    lang === "en"
      ? {
          "fix-json-syntax":
            "Find and fix trailing commas in JSON arrays and objects. Follow a broken API response from the first parser error to a valid document.",
          "url-encode-special-characters":
            "Build a search link with a literal plus and ampersand. Check the decoded query and learn when spaces become plus signs or percent escapes.",
        }[item?.slug]
      : null;
  const summary =
    guideSummary ||
    (entry && (lang !== "en" || !target) && entry.intro.length <= 160
      ? entry.intro
      : null) ||
    (desc.length > 160
      ? desc.slice(0, 156).replace(/\s+\S*$/, "") + "…"
      : desc);
  const findTool = (slug) => tools.find((r) => r.slug === slug);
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
        `<a href="${root + p}" ${path.startsWith(p) ? 'aria-current="page"' : ""}>${n}</a>`,
    )
    .join("");
  const footerGroup = (heading, entries) => `<section>
    <h2>${heading}</h2>
    <ul>${entries.map(([href, text]) => `<li><a href="${root + href}">${esc(text)}</a></li>`).join("")}</ul>
  </section>`;
  const otherSites = [
    [
      "https://christmasgiftbox.org/",
      "ChristmasGiftBox",
      "Gift",
      l(
        "Advent calendars and virtual gifts",
        "圣诞倒数日历与线上礼盒",
        "アドベントカレンダーとギフト",
      ),
    ],
    [
      "https://chinacarselect.com/",
      "ChinaCarSelect",
      "CarFront",
      l(
        "Compare Chinese cars and EVs",
        "中国汽车与新能源车型对比",
        "中国車と電気自動車の比較",
      ),
    ],
  ];
  const footer = `<footer>
    <div class="wrap">
      <div class="footer-grid">
        <div class="footer-intro">
          <a class="brand" href="${root}/">${logo}</a>
          <p>${l("Format JSON, encode URLs and convert files in your browser. No account required.", "在浏览器中格式化 JSON、编码网址、转换文件，免注册即可使用。", "JSON 整形、URL 変換、ファイル変換を登録不要でブラウザから利用できます。")}</p>
        </div>
        ${footerGroup(l("Popular tools", "常用工具", "人気のツール"), [
          ...[jsonId, urlId, "json-validator", "qr-code-decoder"].map((id) => {
            const tool = findTool(id);
            return [tool.path, tool.title];
          }),
          ["/tools/", groups.all],
        ])}
        ${footerGroup(l("Practical guides", "使用指南", "使い方ガイド"), [
          [
            "/guides/url-encode-special-characters/",
            l("URL special characters", "URL 特殊字符编码", "URL の特殊文字"),
          ],
          [
            "/guides/query-string-spaces/",
            l("Spaces in query strings", "查询参数中的空格", "クエリの空白"),
          ],
          [
            "/guides/format-json-indentation/",
            l("JSON indentation", "JSON 缩进设置", "JSON のインデント"),
          ],
          [
            "/guides/fix-json-syntax/",
            l(
              "Fix JSON syntax errors",
              "修复 JSON 语法错误",
              "JSON の構文エラー",
            ),
          ],
          ["/guides/", l("All guides", "全部指南", "すべてのガイド")],
        ])}
        <section class="footer-sites">
          <h2>${l("Our other sites", "我们的其他网站", "関連サイト")}</h2>
          <ul>${otherSites
            .map(
              ([href, name, symbol, summary]) => `<li>
            <a href="${href}" target="_blank" rel="noopener">
              <span class="site-icon">${icon(symbol, 19)}</span>
              <span><strong>${name} ${icon("ArrowUpRight", 14)}</strong><small>${summary}</small></span>
            </a>
          </li>`,
            )
            .join("")}</ul>
        </section>
      </div>
      <div class="footer-bottom">
        <span>© ${new Date().getUTCFullYear()} ${brand}</span>
        <a href="${root}/about/">${nav["/about/"]}</a>
        <a href="${root}/updates/">${nav["/updates/"]}</a>
        <a href="/sitemap.xml">${l("Sitemap", "网站地图", "サイトマップ")}</a>
        <a href="#top" class="to-top">${l("Back to top", "返回顶部", "ページ上部へ")} ${icon("ArrowUp", 15)}</a>
      </div>
    </div>
  </footer>`;
  const crumb = (p) =>
    `<div class="crumb"><a href="${root + p}">${nav[p]}</a>${icon("ChevronRight", 15)}${groups[item.category]}</div>`;
  const examples = (g) =>
    `<div class="example"><strong>${l("Example", "示例", "使用例")}</strong><pre>${esc(g.example)}</pre><p>${esc(g.description)}</p></div>`;
  const isFormatterGuide = (g) => Object.hasOwn(formatterSamples, g.slug);
  const formatterLabel = l(
    "JSON Formatter guides",
    "JSON 格式化专题",
    "JSON 整形ガイド",
  );
  const directory = () =>
    section(formatterLabel, guideList(guides.filter(isFormatterGuide))) +
    section(
      l("More guides", "更多指南", "その他のガイド"),
      guideList(guides.filter((g) => !isFormatterGuide(g))),
    );
  function formatterArticle() {
    const data = JSON.parse(item.example);
    const formatter = findTool(jsonId);
    const inline = (text) => esc(text).replace(/`([^`]+)`/g, "<code>$1</code>");
    const figure = (label, text) =>
      `<figure><figcaption>${icon("Code", 17)}${esc(label)}</figcaption><pre><code>${esc(text)}</code></pre></figure>`;
    const next = data.related
      .map((slug) => guides.find((g) => g.slug === slug))
      .filter(Boolean);
    const toolsForGuide = [formatter, findTool(data.companion)];
    return `${crumb("/guides/")}
    <div class="reading lesson">
      <article class="manual">
        <h1>${esc(title)}</h1>
        <div class="byline"><a href="${root}/about/">${brand}</a> · <time datetime="2026-12-15">2026-12-15</time></div>
        <p>${inline(data.lead)}</p>
        ${figure(l("Sample input", "输入示例", "入力例"), data.sample)}
        <a class="next-tool" href="${root + formatter.path}#example=${item.slug}">${l("Try this example in JSON Formatter", "在 JSON 格式化工具中试这个示例", "この例を JSON 整形で試す")} ${icon("ArrowRight", 16)}</a>
        <section><h2>${esc(data.step)}</h2><p>${inline(data.action)}</p>
        ${figure(data.caption, data.code)}</section>
        <section><h2>${esc(data.check)}</h2><p>${inline(data.conclusion)}</p></section>
        <div class="references">${l("References", "参考资料", "参考資料")}
          ${data.sources.map(([name, href]) => `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(name)} ${icon("ArrowUpRight", 14)}</a>`).join("")}
        </div>
      </article>
      <aside><div class="reader-links">
        ${section(nav["/tools/"], guideList(toolsForGuide))}
        ${section(l("Related guides", "相关阅读", "関連ガイド"), guideList(next))}
      </div></aside>
    </div>`;
  }
  const network = l(
    "This tool contacts the address you specify directly from your browser.",
    "此工具会从浏览器直接请求你填写的地址。",
    "入力したアドレスにブラウザから接続します。",
  );
  const shareNote = l(
    "Public service. Daily limits apply separately to your IP and browser fingerprint, resetting at midnight UTC+8.",
    "公开分享服务。IP 和浏览器指纹分别限额，任一用完即暂停创建，每天北京时间零点重置。",
    "公開サービスです。IP とブラウザ指紋のどちらかが上限になると UTC+8 の午前0時まで作成できません。",
  );
  const privacy = l(
    "Most tools run on your device. The video player and redirect checker contact the address you enter. Short links save destinations in D1. Image hosting stores original files in R2 and metadata in D1 without an automatic expiry. Links and images are public to anyone who has their address. When you publish, your browser sends a digest based on browser version, language, time zone, display and device capabilities. The daily quotas use keyed hashes of this digest and your network address, cleared after the daily reset. Recent links and deletion keys stay in this browser alongside favorites and settings.",
    "多数工具在本地运行。视频播放和跳转检查会请求目标地址。短链接会把目标网址保存到 D1，图床会将原图长期保存至 R2，文件信息存入 D1，持有链接的人都能访问。发布时浏览器会发送由浏览器版本、语言、时区、屏幕及设备特征生成的摘要。每日限额使用该摘要和 IP 地址各自的加密散列，重置后定时清理。最近记录、删除密钥、收藏和偏好保存在本浏览器。",
    "多くの処理は端末内で行います。動画と転送確認は指定先に接続します。短縮先は D1、公開画像は R2、画像情報は D1 に期限なしで保存します。公開時にブラウザの種類、言語、タイムゾーン、画面、端末特性から作ったダイジェストを送信します。上限の判定にはその値と IP の鍵付きハッシュを使い、リセット後に消去します。履歴、削除キー、お気に入り、設定は端末に残ります。",
  );
  const searchBox = `<label class="search">${icon("Search", 23)}<input id="query" type="search" autocomplete="off" placeholder="${search}" aria-label="${search}"><kbd>⌘ K</kbd></label>`;
  let body = "";
  if (home) {
    body = `<div class="hero">
<div class="orbit" aria-hidden="true">${["qr-code-generator", "json-formatter", "url-encoder-decoder", "color-converter"].map((id) => tile(findTool(id))).join("")}</div>
<div class="eyebrow">${icon("Zap", 15)}${l("42 free tools · No sign-up", "42 款免费工具 · 无需注册", "無料のツール 42 選 · 登録不要")}</div>
<h1><span>${l("JSON Formatter", "JSON 格式化", "JSON 整形")}</span>${l(" &amp; URL Encoder", " 与 URL 编码", "と URL 変換")}</h1>
<p>${l("Format JSON, check for errors and encode links right in your browser.", "格式化 JSON、定位语法错误、编码网址，打开浏览器就能用。", "JSON の整形と構文チェック、URL の変換をブラウザで。")}</p>
<form class="search" role="search" action="${root}/tools/">${icon("Search", 21)}<input type="search" id="home-search" name="q" placeholder="${search}" aria-label="${search}" maxlength="90" required><kbd>⌘ K</kbd><button aria-label="${l("Search", "搜索", "検索")}">${icon("ArrowRight", 20)}</button></form>
</div>
<div class="home-links"><h2>${l("Featured tools", "精选工具", "おすすめツール")}</h2><a href="${root}/tools/">${l("All 42 tools", "全部 42 款工具", "全 42 ツール")} ${icon("ArrowRight", 16)}</a></div>
<div class="spotlights">${[jsonId, urlId]
      .map((id) => {
        const r = findTool(id),
          urlTool = id === urlId;
        return `<a class="spot" href="${root + r.path}"><div>${tile(r)}<h2>${esc(r.title)}</h2>${icon("ArrowUpRight", 24)}</div>
<p>${urlTool ? l("Encode a query value or decode a percent-encoded link.", "编码查询参数，或还原百分号编码的链接。", "クエリ値の変換や URL のデコードができます。") : l("Pretty print, validate or minify JSON without rounding IDs.", "格式化、校验或压缩 JSON，保留大整数的精度。", "整数の精度を保ちながら JSON を整形・検証・圧縮します。")}</p>
<div class="demo"><code>${urlTool ? "A+B &amp; C" : '{"id":42}'}</code>${icon("ArrowRight", 17)}<code>${urlTool ? "A%2BB%20%26%20C" : '{<br>  "id": 42<br>}'}</code></div></a>`;
      })
      .join("")}</div>
${section(l("More developer tools", "更多开发工具", "開発ツール"), guideList([...shareTools, ...secondary].map(findTool)))}
${section(l("JSON and URL encoding guides", "JSON 与 URL 编码指南", "JSON と URL のガイド"), guideList([...guides.filter(isFormatterGuide).slice(0, 2), ...guides.filter((g) => !isFormatterGuide(g) && [urlId, jsonId, "json-validator", "url-query-builder", "url-parser"].includes(g.related))]))}
${
  lang === "en"
    ? `<section class="notes"><h2>From a search link to a readable JSON filter</h2>
<p>Some sites store a filter as a JSON object in the address bar. Try the link below in the <a href="/tools/url-parser/">URL parser</a>. Look for the value of <code>filter</code> in the query list.</p>
<pre>https://example.org/shop?filter=%7B%22size%22%3A%22M%22%2C%22sale%22%3Atrue%7D</pre>
<h3>Read the filter</h3><p>If you have only the part after <code>filter=</code>, paste it into the <a href="/tools/url-encoder-decoder/">URL decoder</a> and select Decode. The result should be <code>{"size":"M","sale":true}</code>. The URL parser already decodes the query, so use just one of these paths.</p>
<h3>Check the data and rebuild the link</h3><p>To <a href="/tools/json-formatter/">format JSON</a>, paste the decoded filter into Input and select Format. Check that <code>true</code> has no quotes. Change the size to L, minify the JSON and encode just that value. Replace the original filter and parse the new link to confirm the size changed.</p>
<p>Use the <a href="/tools/json-validator/">JSON validator</a> for a syntax check or the <a href="/tools/json-diff/">JSON comparison tool</a> to see which fields changed. When a link contains repeated keys, the <a href="/tools/url-query-builder/">query builder</a> accepts one pair per line.</p></section>`
    : ""
}`;
  } else if (path === "/tools/") {
    body = `<div class="tool-index"><h1>${groups.all}</h1>${searchBox}</div>
<div class="filters" id="tools"><div class="pills">${Object.entries(groups)
      .map(
        ([k, v], i) =>
          `<button data-filter="${k}" aria-pressed="${!i}">${icon(["LayoutGrid", "Braces", "Database", "Code", "Binary", "Image", "Video"][i], 17)}${v}</button>`,
      )
      .join("")}</div>
<div class="views">${["LayoutGrid", "List"].map((id, i) => `<button aria-label="${i ? l("List", "列表", "リスト") : l("Grid", "网格", "グリッド")}" data-view="${i ? "list" : "grid"}" aria-pressed="${!i}">${icon(id, 18)}</button>`).join("")}</div></div>
<div id="directory"  data-results="${l("Search results", "搜索结果", "検索結果")}" data-all="${groups.all}">
<h2 aria-live="polite" id="heading"><span>${groups.all} (${tools.length})</span></h2>
${grid(tools)}
<div hidden id="empty"><p>${l("No tools here yet. Try a different filter or use the star to save a tool.", "暂无工具。可切换筛选条件，或点击星标收藏工具。", "条件を変えるか、星を押してツールを保存してください。")}</p><button class="primary" id="reset">${l("Reset filters", "重置筛选", "絞り込みを解除")}</button></div></div>
`;
  } else if (item?.kind === "tools") {
    const sharing = shareTools.includes(item.slug);
    const matches = guides.filter((g) => g.related === item.slug);
    const next = findTool(item.related);
    const related = [
      ...new Set([
        next,
        ...(target?.related.map(findTool) || []),
        ...tools.filter(
          (t) => t.category === item.category && t.slug !== item.slug,
        ),
      ]),
    ].slice(0, 4);
    const extra =
      lang !== "en"
        ? ""
        : (target?.example
            ? section(
                target.example[0],
                examples({
                  example: target.example[1],
                  description: target.example[2],
                }),
              )
            : fieldNotes(item.slug)) +
          (checks[item.slug]
            ? section(
                checks[item.slug][0],
                examples({
                  example: checks[item.slug][1],
                  description: checks[item.slug][2],
                }),
              )
            : "");
    body = `${crumb("/tools/")}<div class="tool-title">${tile(item)}<h1>${esc(title)}</h1>${star(item)}</div><p class="lead">${esc(desc)}</p>
<div id="work" data-tool="${item.slug}">${sharing ? shareEditor(item.slug, l, icon) : featuredEditor(item.slug, l, icon)}</div><p class="note">${icon(sharing ? "Globe" : "Lock", 15)}${sharing ? shareNote : ["m3u8-player", "redirect-checker"].includes(item.slug) ? network : l("Runs locally. Your input stays in this tab.", "在浏览器本地运行，输入内容仅在本标签页中处理。", "入力内容はこのタブ内で処理されます。")}</p>
${handbook({ entry, item, l, icon, esc, next, root, extra, links: guideList(related) })}
${matches.length ? section(item.slug === jsonId ? formatterLabel : nav["/guides/"], guideList(matches)) : ""}`;
  } else if (item && isFormatterGuide(item)) {
    body = formatterArticle();
  } else if (item) {
    const tool = tools.find((t) => t.slug === item.related);
    body = `${crumb("/guides/")}<div class="article"><h1>${esc(title)}</h1>${examples(item)}${lang === "en" ? guideDetail(item.slug) : ""}<a class="primary" href="${root + tool.path}">${esc(tool.title)} ${icon("ArrowRight")}</a></div>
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
    body = `<div class="subpage"><h1>${title}</h1>${path === "/guides/" ? directory() : path === "/about/" ? `<p>${desc}</p><h2>${l("Privacy", "隐私说明", "プライバシー")}</h2><p>${privacy}</p>${lang === "en" ? '<h2>How we check the tools</h2><p>Examples use synthetic inputs. Automated tests check round trips, invalid syntax and sample outputs. The <a href="https://github.com/a764506248/tools">source and tests</a> are public. To report a problem, share a minimal example in the <a href="https://github.com/a764506248/tools/issues">issue tracker</a>. Remove credentials and personal details first.</p>' : ""}` : path === "/updates/" ? `<p>2026-12-15 · ${tools.length} ${nav["/tools/"]}, ${guides.length} ${nav["/guides/"]} · English / 简体中文 / 日本語</p>${section(nav["/tools/"], grid(tools.filter((r) => [...shareTools, urlId, jsonId].includes(r.slug))))}` : `<a href="${root}/">← ${brand}</a>`}</div>`;
  }
  const trail = item
    ? {
        "@type": "BreadcrumbList",
        itemListElement: [
          [brand, origin + root + "/"],
          [nav["/" + item.kind + "/"], origin + root + "/" + item.kind + "/"],
          [title, url],
        ].map(([name, item], i) => ({
          "@type": "ListItem",
          position: i + 1,
          name,
          item,
        })),
      }
    : null;
  const schema = {
    "@context": "https://schema.org",
    "@type": !item
      ? "CollectionPage"
      : item.kind === "tools"
        ? "WebApplication"
        : "TechArticle",
    name: title,
    ...(item?.kind === "guides" ? { headline: title } : {}),
    ...(item && isFormatterGuide(item)
      ? {
          datePublished: "2026-12-15",
          author: {
            "@type": "Organization",
            name: brand,
            url: origin + root + "/about/",
          },
          mainEntityOfPage: url,
          image: origin + "/share.png",
        }
      : {}),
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
  return `<!doctype html><html lang="${tags[lang]}" data-lang="${lang}"><head><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titleTag)}</title><meta name="description" content="${esc(summary)}">${keywordsTag}<meta property="og:title" content="${esc(titleTag)}"><meta property="og:description" content="${esc(summary)}"><meta property="og:type" content="${item?.kind === "guides" ? "article" : "website"}"><meta property="og:url" content="${url}"><meta property="og:image" content="${origin}/share.png"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(titleTag)}"><meta name="twitter:description" content="${esc(summary)}"><meta name="twitter:image" content="${origin}/share.png"><link rel="canonical" href="${url}">${Object.keys(
    tags,
  )
    .map(
      (k) =>
        `<link rel="alternate" hreflang="${tags[k]}" href="${origin + prefix(k) + path}">`,
    )
    .join(
      "",
    )}<link rel="alternate" hreflang="x-default" href="${origin + path}"><link rel="icon" href="/mark.svg"><link rel="preload" href="/inter.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/style.css"><script>try{document.documentElement.dataset.theme=localStorage.theme||'light'}catch{}</script><script type="application/ld+json">${JSON.stringify(trail ? { "@context": "https://schema.org", "@graph": [schema, trail] } : schema).replaceAll("<", "\\u003c")}</script><script type=module src="/app.js"></script></head>
<body><header id="top"><div class="wrap top"><a class="brand" href="${root}/">${logo}</a><nav>${links}</nav><div class="actions"><a id="favorites" href="${root}/tools/#favorites" title="${fav}" aria-label="${fav}">${icon("Star", 18)}<span>${fav}</span></a><details><summary>${icon("Globe", 18)}<span>${languages[lang]}</span>${icon("ChevronDown", 15)}</summary><div class="language">${Object.entries(
    languages,
  )
    .map(
      ([k, v]) =>
        `<a href="${prefix(k) + path}" lang="${tags[k]}">${v}${lang === k ? icon("Check", 16) : ""}</a>`,
    )
    .join(
      "",
    )}</div></details><button id="theme" aria-label="${l("Toggle theme", "切换主题", "テーマ切替")}">${icon("Moon")}${icon("Sun")}</button></div></div></header>
<main class="wrap${home ? " landing" : entry ? " detail" : ""}">${body}</main>${footer}</body></html>`;
}

export default {
  async scheduled(event, env) {
    await ensureCatalog(env.DB);
    await env.DB.prepare("DELETE FROM share_usage WHERE day < ?")
      .bind(quotaDay(event.scheduledTime))
      .run();
  },
  async fetch(req, env) {
    const url = new URL(req.url);
    const origin = env.SITE_ORIGIN
      ? new URL(env.SITE_ORIGIN).origin
      : url.origin;
    if (/^\/(?:api|s|i)\//.test(url.pathname))
      return handleSharing(req, env, origin, ensureCatalog);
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
    if (url.pathname === "/sitemap.xml")
      return respond(
        sitemapXml(
          origin,
          sitemaps.map((m) => m.path),
          true,
        ),
        "application/xml",
      );
    const map = sitemaps.find((m) => m.path === url.pathname);
    if (map) {
      const { lang, kind } = map;
      let paths = pages;
      if (kind !== "pages") {
        await ensureCatalog(env.DB);
        const { results } = await env.DB.prepare(
          "SELECT path FROM xxf_pages WHERE locale=? AND kind=? ORDER BY position, path",
        )
          .bind(lang, kind)
          .all();
        if (!results.length)
          return respond("Catalog not initialized", "text/plain", 503);
        paths = results.map((r) => r.path);
      }
      return respond(
        sitemapXml(
          origin,
          paths.map((p) => prefix(lang) + p),
        ),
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
    await ensureCatalog(env.DB);
    const lang = url.pathname.match(/^\/(ja|zh)\//)?.[1] || "en";
    const path = url.pathname.slice(prefix(lang).length);
    const { results } = await env.DB.prepare(
      "SELECT locale,path,kind,slug,title,description,category,icon, CASE WHEN path=? THEN example END AS example,related,keywords,position FROM xxf_pages WHERE locale=? ORDER BY position",
    )
      .bind(path, lang)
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
