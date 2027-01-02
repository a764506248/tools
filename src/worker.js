import {
  markdownUrl,
  markdownPagePath,
  prefersMarkdown,
  pageMarkdown,
  llmsIndex,
} from "./agent-content.js";
import { mcpJsonlGuideSlugs } from "./mcp-jsonl-guides.js";
import { declaudeHost, declaudeGuides, handleDeclaude } from "./declaude.js";
import { cleanCommunity } from "./declaude-community.js";
import { tokenGuideSlugs } from "./token-guides.js";
import { developerGuideSlugs, referenceGuideSlugs } from "./developer-guides.js";
import { developerArticle } from "./developer-article.js";
import { jsonLd, publisherOrganization } from "./structured-data.js";
import { jwtGuides, jwtGuideSlugs } from "./jwt-guides.js";
import { jwtArticle } from "./jwt-article.js";
import { roadmap } from "./roadmap.js";
import { homeEditor, orderQuery } from "./home-json.js";
import { formatterSamples } from "./formatter-samples.js";
import { shareTools } from "./sharing.js";
import { shareEditor } from "./share-editor.js";
import { cleanUsage } from "./share-store.js";
import { handleSharing, quotaDay } from "./share-api.js";
import { handbook } from "./handbook.js";
import { indexNowKey, indexNowKeyPath, indexNowOrigin } from "./indexnow.js";
import { zhSearchMetadata } from "./zh-search-metadata.js";
import { urlId, jsonId, featuredEditor } from "./featured.js";
import {
  targets,
  fieldNotes,
  checks,
  guideDetail,
  redirectLoopDetail,
  priorityTools,
  priorityNotes,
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
const brand = "binorytools";
const adsensePublisher = "pub-9937079049530221";
const languages = { en: "English", zh: "简体中文", ja: "日本語" };
const tags = { en: "en", zh: "zh-Hans", ja: "ja" };
const prefix = (lang) => (lang === "en" ? "" : "/" + lang);
const isFormatterGuide = (guide) => Object.hasOwn(formatterSamples, guide.slug);
const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const icon = (name, size = 20) =>
  `<svg class="icon" width="${size}" height="${size}" aria-hidden="true"><use href="/icons.svg#${name}"/></svg>`;
const pages = ["/", "/tools/", "/guides/", "/about/", "/updates/", "/roadmap/"];
const pageUpdates = {
  "/tools/aes-encryption/": "2026-12-31",
  "/tools/ascii-table/": "2026-12-31",
  "/tools/base64-encoder-decoder/": "2026-12-31",
  "/tools/base64url/": "2026-12-31",
  "/tools/bcrypt-generator/": "2026-12-31",
  "/tools/binary-calculator/": "2026-12-31",
  "/tools/binary-to-decimal/": "2026-12-31",
  "/tools/binary-to-text/": "2026-12-31",
  "/tools/binary-translator/": "2026-12-31",
  "/tools/box-shadow-generator/": "2026-12-31",
  "/tools/case-converter/": "2026-12-31",
  "/tools/chmod-calculator/": "2026-12-31",
  "/tools/cidr-calculator/": "2026-12-31",
  "/tools/claude-json-output-checker/": "2026-12-31",
  "/tools/color-contrast-checker/": "2026-12-31",
  "/tools/color-converter/": "2026-12-31",
  "/tools/color-picker/": "2026-12-31",
  "/tools/compression-comparison/": "2026-12-31",
  "/tools/context-window-checker/": "2026-12-31",
  "/tools/cookie-parser/": "2026-12-31",
  "/tools/cron-parser/": "2026-12-31",
  "/tools/css-formatter-minifier/": "2026-12-31",
  "/tools/css-gradient-generator/": "2026-12-31",
  "/tools/csv-to-json/": "2027-01-01",
  "/tools/curl-converter/": "2026-12-31",
  "/tools/decimal-to-binary/": "2026-12-31",
  "/tools/decimal-to-hex/": "2026-12-31",
  "/tools/diff-checker/": "2026-12-31",
  "/tools/discord-timestamp/": "2026-12-31",
  "/tools/duplicate-line-remover/": "2026-12-31",
  "/tools/favicon-generator/": "2026-12-31",
  "/tools/gif-to-mp4/": "2026-12-31",
  "/tools/gitignore-generator/": "2026-12-31",
  "/tools/har-file-viewer/": "2026-12-31",
  "/tools/heic-to-jpg/": "2026-12-31",
  "/tools/hex-to-binary/": "2026-12-31",
  "/tools/hex-to-decimal/": "2026-12-31",
  "/tools/hex-to-oklch/": "2026-12-31",
  "/tools/hmac-generator/": "2026-12-31",
  "/tools/htaccess-generator/": "2026-12-31",
  "/tools/html-entity-encoder-decoder/": "2026-12-31",
  "/tools/html-formatter/": "2026-12-31",
  "/tools/html-minifier/": "2026-12-31",
  "/tools/http-json-response-inspector/": "2026-12-31",
  "/tools/http-status-codes/": "2026-12-31",
  "/tools/iam-policy-explainer/": "2026-12-31",
  "/tools/image-compressor/": "2026-12-31",
  "/tools/image-hosting/": "2026-12-31",
  "/tools/image-to-base64/": "2026-12-31",
  "/tools/invisible-character-cleaner/": "2026-12-31",
  "/tools/javascript-beautifier/": "2026-12-31",
  "/tools/javascript-minifier/": "2026-12-31",
  "/tools/jpg-to-png/": "2027-01-01",
  "/tools/json-combination-generator/": "2026-12-31",
  "/tools/json-diff/": "2026-12-31",
  "/tools/json-duplicate-key-checker/": "2026-12-31",
  "/tools/json-escape-unescape/": "2026-12-31",
  "/tools/json-fixture-generator/": "2026-12-31",
  "/tools/json-formatter/": "2026-12-31",
  "/tools/json-key-sorter/": "2026-12-31",
  "/tools/json-minifier/": "2026-12-31",
  "/tools/json-prompt-generator/": "2026-12-31",
  "/tools/json-repair/": "2026-12-31",
  "/tools/json-schema-validator/": "2026-12-31",
  "/tools/json-to-csv/": "2026-12-31",
  "/tools/json-to-go/": "2026-12-31",
  "/tools/json-to-html-table/": "2026-12-31",
  "/tools/json-to-json-schema/": "2026-12-31",
  "/tools/json-to-markdown-table/": "2026-12-31",
  "/tools/json-to-typescript/": "2026-12-31",
  "/tools/json-to-xml/": "2026-12-31",
  "/tools/json-to-yaml/": "2026-12-31",
  "/tools/json-to-zod/": "2026-12-31",
  "/tools/json-validator/": "2026-12-31",
  "/tools/json-viewer/": "2026-12-31",
  "/tools/jsonb-query-builder/": "2026-12-31",
  "/tools/jsonl-converter/": "2026-12-31",
  "/tools/jsonl-validator/": "2026-12-31",
  "/tools/jsonl-viewer/": "2026-12-31",
  "/tools/jsonpath-tester/": "2026-12-31",
  "/tools/jwt-decoder/": "2026-12-31",
  "/tools/jwt-expiry-checker/": "2026-12-31",
  "/tools/jwt-generator/": "2026-12-31",
  "/tools/jwt-verifier/": "2026-12-31",
  "/tools/llm-cost-calculator/": "2026-12-31",
  "/tools/llm-token-counter/": "2026-12-31",
  "/tools/lorem-ipsum-generator/": "2026-12-31",
  "/tools/m3u-playlist-generator/": "2026-12-31",
  "/tools/m3u8-player/": "2026-12-31",
  "/tools/markdown-html/": "2026-12-31",
  "/tools/mcp-config-validator/": "2026-12-31",
  "/tools/meta-tag-generator/": "2026-12-31",
  "/tools/meta-tag-previewer/": "2026-12-31",
  "/tools/mkv-to-mp4/": "2026-12-31",
  "/tools/mov-to-mp4/": "2026-12-31",
  "/tools/mp4-to-webm/": "2026-12-31",
  "/tools/octal-to-decimal/": "2026-12-31",
  "/tools/password-generator/": "2026-12-31",
  "/tools/photo-collage-maker/": "2026-12-31",
  "/tools/png-to-jpg/": "2026-12-31",
  "/tools/px-to-rem/": "2026-12-31",
  "/tools/qr-code-decoder/": "2026-12-31",
  "/tools/qr-code-generator/": "2026-12-31",
  "/tools/redirect-checker/": "2026-12-31",
  "/tools/regex-tester/": "2026-12-31",
  "/tools/sd-jwt-verifier/": "2026-12-31",
  "/tools/sha256-generator/": "2026-12-31",
  "/tools/sort-text/": "2026-12-31",
  "/tools/sql-formatter/": "2026-12-31",
  "/tools/subnet-calculator/": "2026-12-31",
  "/tools/svg-to-png/": "2026-12-31",
  "/tools/text-to-binary/": "2026-12-31",
  "/tools/timestamp-converter/": "2026-12-31",
  "/tools/token-generator/": "2026-12-31",
  "/tools/toml-to-json/": "2026-12-31",
  "/tools/url-encoder-decoder/": "2026-12-31",
  "/tools/url-parser/": "2026-12-31",
  "/tools/url-query-builder/": "2026-12-31",
  "/tools/url-shortener/": "2026-12-31",
  "/tools/user-agent-parser/": "2026-12-31",
  "/tools/uuid-generator/": "2026-12-31",
  "/tools/video-compressor/": "2026-12-31",
  "/tools/video-to-gif/": "2026-12-31",
  "/tools/video-to-m3u8/": "2026-12-31",
  "/tools/video-trimmer/": "2026-12-31",
  "/tools/webm-to-mp4/": "2026-12-31",
  "/tools/webp-to-png/": "2026-12-31",
  "/tools/webrtc-ice-test/": "2026-12-31",
  "/tools/webrtc-leak-test/": "2026-12-31",
  "/tools/word-counter/": "2026-12-31",
  "/tools/xml-formatter/": "2026-12-31",
  "/tools/xml-to-json/": "2026-12-31",
  "/tools/yaml-to-go/": "2026-12-31",
  "/tools/yaml-to-json/": "2026-12-31",
  "/tools/yaml-validator/": "2026-12-31",
  "/guides/claude-schema-enforcement-failed/": "2026-12-25",
  "/": "2026-12-28",
  "/tools/": "2026-12-21",
  "/guides/mp4-to-hls/": "2026-12-23",
  "/guides/http-503-service-unavailable/": "2026-12-25",
  "/guides/uri-vs-url/": "2026-12-25",
  "/guides/m3u8-playback-errors/": "2026-12-22",
  "/guides/extract-url-from-qr-code/": "2026-12-22",
  "/guides/compare-json-key-order/": "2026-12-23",
  "/guides/discord-event-timestamp-time-zones/": "2026-12-23",
  "/guides/install-favicon-ico-png/": "2026-12-23",
  "/guides/m3u8-to-mp4-ffmpeg/": "2026-12-23",
  "/updates/": "2026-12-23",
  "/guides/url-encode-special-characters/": "2026-12-23",
  "/guides/json-formatter-vscode/": "2026-12-23",
  "/guides/json-formatter-chrome-devtools/": "2026-12-23",
  "/guides/read-jwt-expiration/": "2026-12-23",
  "/guides/redirect-final-url/": "2027-01-02",
  "/guides/hls-master-vs-media-playlist/": "2026-12-23",
  "/guides/short-url-qr-code-for-print/": "2026-12-23",
  "/guides/unix-seconds-milliseconds/": "2026-12-23",
  "/guides/claude-alternatives-json-workflows/": "2026-12-21",
};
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
  const rows = paths.map((path) => {
    const modified = !index && pageUpdates[path.replace(/^\/(?:zh|ja)(?=\/)/, "")];
    return `  <${entry}><loc>${esc(origin + path)}</loc>${modified ? `<lastmod>${modified}</lastmod>` : ""}</${entry}>`;
  });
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
// Retain the full D1 catalog so adding the IMAGES binding restores the tool.
function publishedRows(rows, env) {
  return rows.filter(
    (row) =>
      (env.IMAGES || row.path !== "/tools/image-hosting/") &&
      !declaudeGuides.some((guide) => row.path === `/guides/${guide.slug}/`),
  );
}
function render(origin, lang, path, rows, adsense) {
  const l = (a, b, c) => ({ en: a, zh: b, ja: c })[lang];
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
    "/roadmap/": l("Roadmap", "开发计划", "開発予定"),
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
  const jwtEnglish =
    lang === "en" && item?.kind === "guides" && jwtGuideSlugs.has(item.slug);
  const developerEnglish =
    lang === "en" &&
    item?.kind === "guides" &&
    developerGuideSlugs.has(item.slug);
  const englishOnly =
    developerEnglish ||
    (jwtEnglish && !jwtGuides.find((g) => g.slug === item.slug).existing);
  const referenceEnglish = developerEnglish && referenceGuideSlugs.has(item.slug);
  const guide = item?.kind === "guides";
  const formatterGuide = guide && isFormatterGuide(item);
  const guideData =
    formatterGuide || jwtEnglish || developerEnglish ? JSON.parse(item.example) : null;
  const datePublished = formatterGuide
    ? "2026-12-15"
    : jwtEnglish
      ? "2026-12-16"
      : guideData?.date;
  const dateModified = guideData?.updated;
  const bylineDate = (label, value) =>
    value ? ` · ${label} <time datetime="${esc(value)}">${esc(value.slice(0, 10))}</time>` : "";
  const byline = guide
    ? `<div class="byline"><a href="${root}/about/">${brand}</a>${bylineDate(l("Published", "发布于", "公開日"), datePublished)}${bylineDate(l("Updated", "更新于", "更新日"), dateModified)}</div>`
    : "";
  const pageLanguages = englishOnly ? ["en"] : Object.keys(tags);
  const target = targets[item?.slug];
  const englishTarget = lang === "en" ? target : null;
  const more = tools.length - 1;
  const title = home
    ? l("JSON Workspace", "JSON 工作台", "JSON ワークスペース")
    : englishTarget?.heading || item?.title || nav[path] || "404";
  const siteIntro = l(
    `${brand} offers a JSON workspace for formatting, tree editing, JSONPath queries and data conversion.`,
    `${brand} 提供 JSON 格式化、树形编辑、JSONPath 查询和数据转换工作台。`,
    `${brand} は JSON の整形、ツリー編集、JSONPath 検索、変換を提供します。`,
  );
  const chineseMeta = lang === "zh" ? zhSearchMetadata[path] : undefined;
  const descriptions = {
    "/tools/diff-checker/": l(
      "Compare two texts or UTF-8 files line by line. Highlight changes, ignore spacing or case and copy or download the differences.",
      "逐行对比两段文本或 UTF-8 文件，高亮增删，可忽略空白和大小写并导出差异。",
      "テキストや UTF-8 ファイルを行単位で比較し、空白・大文字小文字の無視や結果の保存が可能です。",
    ),
    "/tools/url-shortener/": l(
      "Shorten a public URL, copy the redirect link and download its QR code as a PNG. Manage recent links in the same browser.",
      "缩短公开网址，复制短链并下载二维码 PNG，在同一浏览器管理最近生成的链接。",
      "公開 URL を短縮し、リンクのコピーや QR の PNG 保存ができます。同じブラウザで履歴を管理できます。",
    ),
    "/": l(
      `Inspect API responses, edit a JSON tree and run JSONPath queries in one tab. Explore ${tools.length} tools for data conversion, URLs, images and HLS video.`,
      `在同一标签页中查看 API 响应、编辑 JSON 树并运行 JSONPath 查询。还可搜索全站 ${tools.length} 款工具，涵盖数据转换、URL 编码、图片处理和 M3U8 播放。`,
      `API レスポンスの確認、JSON ツリーの編集、JSONPath 検索を一つのタブで。データ変換、URL、画像処理、M3U8 再生など全 ${tools.length} ツールを検索できます。`,
    ),
    "/tools/": l(
      `Browse all ${tools.length} tools on ${brand} for JSON, URLs, data conversion, images and HLS video. Search by task, filter by category or save favorites.`,
      `按名称搜索或按类别筛选 BinoryTools 的 ${tools.length} 款工具。这里可格式化和校验 JSON、转换 CSV 与 YAML、检查 URL 参数、生成和识别二维码、压缩图片以及播放 M3U8 视频。给常用工具加星标，下次可从收藏列表直接打开。`,
      `${brand} の ${tools.length} 種類のツールを用途別に検索し、カテゴリーで絞り込んだり、お気に入りに保存したりできます。`,
    ),
    "/guides/": l(
      "Learn to format JSON in Chrome, VS Code, Python and JavaScript with examples you can run. Explore URL encoding, QR codes and HLS guides.",
      "在 Chrome、VS Code、Python 和 JavaScript 中格式化 JSON，动手排查真实数据中常见的格式问题。另有 URL 编码、二维码和视频指南。",
      "Chrome、VS Code、Python、JavaScript の JSON 整形をサンプルで試せます。URL 変換、QR コードと動画の使い方も紹介します。",
    ),
    "/about/": l(
      `Learn how ${brand} handles text and files, how we test our examples and when your browser contacts an external site.`,
      `了解 ${brand} 如何在本地处理数据、检查示例，以及何时向外部站点发送请求。`,
      `${brand} でのデータの処理、サンプルの確認、外部アクセスについて説明します。`,
    ),
    "/roadmap/": l(
      "Explore the latest JSON Viewer features and planned tools for editing JSON, converting spreadsheets, formatting code and building campaign links.",
      "查看已经上线的 JSON 树形查看器和接下来计划开发的工具。",
      "公開済みの JSON ビューアーと今後の開発予定を紹介します。",
    ),
    "/updates/": l(
      "See recent BinoryTools releases for HLS playback, short-link QR downloads, redirects and JSON workflows.",
      "查看 BinoryTools 的近期更新，包括 HLS 播放、短链二维码下载、跳转检查和 JSON 工具。",
      "HLS 再生、短縮リンクの QR 保存、リダイレクト確認、JSON ツールの更新情報です。",
    ),
  };
  const desc =
    englishTarget?.description ||
    descriptions[path] ||
    item?.description ||
    title;
  const localizedTitles = {
    "/tools/jpg-to-png/": l(
      "Batch JPG to PNG Converter – Keep Filenames",
      "JPG 批量转 PNG：保留文件名并下载 ZIP",
      "JPG から PNG に一括変換 – ファイル名を保持",
    ),
    "/tools/": l(
      `All ${tools.length} Tools for JSON, URLs, Images & Data`,
      `全部 ${tools.length} 款工具 – JSON、URL、图片与数据转换`,
      `全 ${tools.length} ツール – JSON・URL・画像・データ変換`,
    ),
    "/tools/json-to-zod/": l(
      targets["json-to-zod"].title,
      "JSON 转 Zod – 从示例生成校验 Schema",
      "JSON から Zod – サンプルから検証スキーマを生成",
    ),
    "/tools/m3u8-player/": l(
      targets["m3u8-player"].title,
      "M3U8 在线播放器 – 浏览器播放 HLS 视频",
      "M3U8 プレーヤー – ブラウザで HLS を再生",
    ),
  };
  const metaTitle =
    chineseMeta?.title ||
    localizedTitles[path] ||
    (home
      ? l(
          "JSON Workspace – Edit & Query API Responses",
          "JSON 工作台 – 编辑和查询 API 响应",
          "JSON ワークスペース – API レスポンスを編集・検索",
        )
      : lang === "en"
        ? target?.title ||
          {
            "image-hosting": "Image Hosting – Upload Images for Direct Links",
            "url-shortener": "URL Shortener with QR Code – Create a Short Link",
            "jwt-decoder":
              "JWT Reader – Decode Headers, Payloads and UTC Dates",
            "qr-code-decoder":
              "QR Code Decoder – Extract a URL from a Screenshot",
            "image-compressor": "Image Compressor – Resize JPG, WebP and PNG",
            "qr-code-generator":
              "QR Code Generator – Live Preview & PNG Download",
            "url-parser": "URL Parser – Inspect Query Parameters and Fragments",
            "diff-checker": "Diff Checker – Compare Text and Code Online",
            "discord-timestamp": "Discord Timestamp – Time Zone & Countdown Generator",
            "favicon-generator": "Favicon Generator – PNG, ICO and HTML Tags",
            "chmod-calculator": "Chmod Calculator – Convert Octal and rwx Permissions",
            "regex-tester":
              "JavaScript Regex Tester – Matches and Capture Groups",
            "json-to-csv": "JSON to CSV Converter – Export Objects as Rows",
            "json-diff": "JSON Diff – Compare JSON Values by Path",
            "json-key-sorter": "JSON Key Sorter – Sort Nested Object Keys",
            "color-converter": "Color Converter – HEX, RGB and HSL",
            "uuid-generator": "UUID Generator – Create Random v4 UUIDs",
            "json-minifier": "JSON Minifier – Compact JSON into One Line",
            "json-to-yaml": "JSON to YAML Converter for Configuration Files",
            "yaml-to-json": "YAML to JSON Converter – Parse Settings Online",
            "yaml-validator": "YAML Formatter & Validator – Format YAML Online",
            "case-converter": "Title Case Converter – Capitalize Titles and Text Online",
            "llm-token-counter": "LLM Token Counter – Estimate Prompt Tokens Online",
            "csv-to-json": "CSV to JSON Converter – Map Headers to Object Keys",
            "json-to-xml": "JSON to XML Converter – Elements and Attributes",
            "xml-to-json": "XML to JSON Converter – Keep Text and Attributes",
          }[item?.slug] ||
          {
            "/guides/fix-json-syntax/":
              "How to Validate JSON and Fix Trailing Commas",
            "/guides/url-encode-special-characters/":
              "URL Encoding Guide – Spaces, Plus Signs and Ampersands",
            "/about/": "About Our Tools, Testing & Privacy",
            "/roadmap/": "Tool Roadmap – New and Upcoming Features",
            "/updates/": "Tool Updates and Release Notes",
            "/guides/": "JSON Formatter Guides and Developer Examples",
          }[path]
        : null) || title;
  const brandedTitle = `${metaTitle} | ${brand}`;
  const titleTag =
    brandedTitle.length <= 60 && !metaTitle.includes(brand)
      ? brandedTitle
      : metaTitle;
  const keywords = englishTarget?.metaKeywords;
  const keywordsTag = keywords
    ? `<meta name="keywords" content="${esc(keywords)}">`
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
    chineseMeta?.description ||
    guideSummary ||
    (entry && (lang !== "en" || !target) && entry.intro.length <= 160
      ? entry.intro
      : null) ||
    (desc.length > 160
      ? desc.slice(0, 156).replace(/\s+\S*$/, "") + "…"
      : desc);
  const findTool = (slug) => tools.find((r) => r.slug === slug);
  const services = shareTools.filter(findTool);
  const url = origin + root + path;
  const star = (r) =>
    `<button class="star" data-save="${r.slug}" title="${fav}" aria-pressed="false" aria-label="${fav} · ${esc(r.title)}">${icon("Star", 19)}</button>`;
  const tile = (r) =>
    `<span class="tile ${colors[r.category]}">${icon(r.icon, 25)}</span>`;
  const card = (r) =>
    `<article class="tool" data-group="${r.category}" data-id="${r.slug}" data-key="${esc(r.keywords)}"><a href="${root + r.path}">${tile(r)}<div><h3>${esc(r.title)}</h3><p>${esc(r.description)}</p></div></a>${star(r)}</article>`;
  const guideList = (arr, className = "guides") =>
    `<div class="${className}">${arr.map((r) => `<a href="${root + r.path}">${tile(r)}<strong>${esc(r.title)}</strong>${icon("ArrowUpRight")}</a>`).join("")}</div>`;
  const focusLinks = `<div id="focus-tools" role="navigation" aria-label="${l("Schema generation and HLS playback", "Schema 生成与 HLS 播放", "スキーマ生成と HLS 再生")}">${guideList(priorityTools.slice(0, 2).map(findTool), "focus-tools")}</div>`;
  const section = (label, content) =>
    `<section><h2>${label}</h2>${content}</section>`;
  const grid = (arr) => `<div class="cards">${arr.map(card).join("")}</div>`;
  const groupIcons = {
    all: "LayoutGrid",
    json: "Braces",
    data: "Database",
    frontend: "Code",
    encoding: "Binary",
    image: "Image",
    video: "Video",
  };
  const allTools = l(
    `All ${tools.length} tools`,
    `全部 ${tools.length} 款工具`,
    `全 ${tools.length} ツール`,
  );
  const toolGroup = (key) => {
    const rows = tools.filter((r) => r.category === key);
    if (!rows.length) return "";
    const heading = `<span class="tile ${colors[key]}">${icon(groupIcons[key], 17)}</span>${groups[key]}<small>${rows.length}</small>`;
    return `<div class="nav-group">
      <a class="category-link" href="${root}/tools/#${key}">${heading}${icon("ChevronRight", 14)}</a>
      <button class="category-toggle" aria-expanded="false" aria-controls="nav-${key}">${heading}${icon("ChevronDown", 16)}</button>
      <div id="nav-${key}" class="category-tools">${rows
        .map(
          (r) =>
            `<a href="${root + r.path}"${path === r.path ? ' aria-current="page"' : ""}>${icon(r.icon, 16)}${esc(r.title)}</a>`,
        )
        .join("")}</div>
    </div>`;
  };
  const columns = [
    ["json"],
    ["encoding", "video"],
    ["frontend"],
    ["data", "image"],
  ];
  const directoryLink = `<a class="menu-all" href="${root}/tools/">${icon("LayoutGrid", 17)}${allTools}${icon("ArrowRight", 16)}</a>`;
  const menu = columns
    .map((keys, i) => {
      const content = keys.map(toolGroup).join("");
      return `<div class="menu-col">${content}${i === 0 ? directoryLink : ""}</div>`;
    })
    .join("");
  const links = Object.entries(nav)
    .map(([p, n]) => {
      const anchor = `<a href="${root + p}"${path.startsWith(p) ? ' aria-current="page"' : ""}>${n}</a>`;
      if (p !== "/tools/") return anchor;
      return `<div class="tool-nav">
        ${anchor}<button id="browse-tools" aria-label="${l("Browse by category", "按分类浏览工具", "カテゴリー別に見る")}" aria-controls="tool-menu" aria-expanded="false">${icon("ChevronDown", 15)}</button>
        <div id="tool-menu" hidden><div class="menu-inner">${menu}</div></div>
      </div>`;
    })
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
          ...[
            jsonId,
            "json-viewer",
            "json-diff",
            "json-validator",
            "json-to-csv",
          ].map((id) => {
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
        <a href="${root}/roadmap/">${nav["/roadmap/"]}</a>
        <a href="${root}/updates/">${nav["/updates/"]}</a>
        <a href="/sitemap.xml">${l("Sitemap", "网站地图", "サイトマップ")}</a>
        <a href="#top" class="to-top">${l("Back to top", "返回顶部", "ページ上部へ")} ${icon("ArrowUp", 15)}</a>
      </div>
    </div>
  </footer>`;
  const crumb = (p) =>
    `<div class="crumb"><a href="${root + p}">${nav[p]}</a>${icon("ChevronRight", 15)}${referenceEnglish ? "AI workflows" : groups[item.category]}</div>`;
  const examples = (g) =>
    `<div class="example"><strong>${l("Example", "示例", "使用例")}</strong><pre>${esc(g.example)}</pre><p>${esc(g.description)}</p></div>`;
  const formatterLabel = l(
    "JSON Formatter guides",
    "JSON 格式化专题",
    "JSON 整形ガイド",
  );
  const directory = () =>
    (lang === "en"
      ? section(
          "AI workflow guides",
          guideList(guides.filter((g) => referenceGuideSlugs.has(g.slug))),
        ) + section(
          "JWT & JSON troubleshooting",
          guideList(
            guides.filter(
              (g) =>
                developerGuideSlugs.has(g.slug) &&
                !referenceGuideSlugs.has(g.slug) &&
                g.category !== "image" &&
                !tokenGuideSlugs.has(g.slug) &&
                !mcpJsonlGuideSlugs.has(g.slug),
            ),
          ),
        ) +
        section(
          "Image troubleshooting",
          guideList(
            guides.filter((g) => developerGuideSlugs.has(g.slug) && g.category === "image"),
          ),
        ) +
        section(
          "MCP configuration and JSONL logs",
          guideList(guides.filter((g) => mcpJsonlGuideSlugs.has(g.slug))),
        ) +
        section(
          "Random token guides",
          guideList(guides.filter((g) => tokenGuideSlugs.has(g.slug))),
        )
      : "") +
    section(formatterLabel, guideList(guides.filter(isFormatterGuide))) +
    (lang === "en"
      ? section(
          "JWT Decoder guides",
          guideList(guides.filter((g) => jwtGuideSlugs.has(g.slug))),
        )
      : "") +
    section(
      l("More guides", "更多指南", "その他のガイド"),
      guideList(
        guides.filter(
          (g) =>
            !isFormatterGuide(g) &&
            !(
              lang === "en" &&
              (jwtGuideSlugs.has(g.slug) || developerGuideSlugs.has(g.slug))
            ),
        ),
      ),
    );
  function formatterArticle() {
    const data = guideData;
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
        ${byline}
        <p>${inline(data.lead)}</p>
        ${figure(l("Sample input", "输入示例", "入力例"), data.sample)}
        <a class="next-tool" href="${root + formatter.path}#example=${item.slug}">${l("Try this example in JSON Formatter", "在 JSON 格式化工具中试这个示例", "この例を JSON 整形で試す")} ${icon("ArrowRight", 16)}</a>
        <section><h2>${esc(data.step)}</h2><p>${inline(data.action)}</p>
        ${figure(data.caption, data.code)}</section>
        <section><h2>${esc(data.check)}</h2><p>${inline(data.conclusion)}</p></section>
        ${(data.extraSections || []).map((s) => `<section><h2>${esc(s.heading)}</h2>${s.paragraphs.map((p) => `<p>${inline(p)}</p>`).join("")}</section>`).join("")}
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
  const iceNote = l(
    "WebRTC contacts ICE servers to gather connection candidates.",
    "WebRTC 会连接 ICE 服务器以收集连接候选地址。",
    "WebRTC は ICE サーバーに接続して通信候補を収集します。",
  );
  const shareNote = l(
    "Public service. Daily limits apply separately to your IP and browser fingerprint, resetting at midnight UTC+8.",
    "公开分享服务。IP 和浏览器指纹分别限额，任一用完即暂停创建，每天北京时间零点重置。",
    "公開サービスです。IP とブラウザ指紋のどちらかが上限になると UTC+8 の午前0時まで作成できません。",
  );
  const imagePolicy = services.includes("image-hosting")
    ? l(
        " Original images are public by link. Files stay in R2 and their metadata stays in D1 until deleted.",
        "图床将原图保存在 R2，文件信息保存在 D1，持有直链的人都能查看原图，图片不自动过期。",
        "画像はリンクで公開されます。削除するまで原本は R2 に、画像情報は D1 に保存されます。",
      )
    : "";
  const privacy = l(
    `Most tools run on your device. The video player, redirect checker and JSON URL importer contact the address you enter when you run them. Pasted JSON and local files stay in the browser. Short link destinations are saved in D1 and accessible to anyone with the short link.${imagePolicy} When you publish, your browser sends a digest based on browser version, language, time zone, display and device capabilities. The daily quotas use keyed hashes of this digest and your network address, cleared after the daily reset. Recent links and deletion keys stay in this browser alongside favorites and settings.`,
    `多数工具在本地运行。视频播放、跳转检查和 JSON 网址导入会在你主动操作后请求目标地址。粘贴的 JSON 和本地 JSON 文件只在浏览器中处理。短链接的目标网址保存在 D1，持有短链接的人都能访问。${imagePolicy}发布时浏览器会发送由浏览器版本、语言、时区、屏幕及设备特征生成的摘要。每日限额使用该摘要和 IP 地址各自的加密散列，重置后定时清理。最近记录、删除密钥、收藏和偏好保存在本浏览器。`,
    `多くの処理は端末内で行います。動画の再生、転送確認、JSON の URL 読み込みは実行時に指定先へ接続します。貼り付けた JSON とローカルの JSON ファイルはブラウザ内で処理します。短縮先は D1 に保存され、短縮 URL を知る人がアクセスできます。${imagePolicy}公開時にブラウザの種類、言語、タイムゾーン、画面、端末特性から作ったダイジェストを送信します。上限の判定にはその値と IP の鍵付きハッシュを使い、リセット後に消去します。履歴、削除キー、お気に入り、設定は端末に残ります。`,
  );
  const advertising = adsense && path === "/about/" ? `<h3>${l("Google AdSense and cookies", "Google AdSense 与 Cookie", "Google AdSense と Cookie")}</h3>
<p>${l(
    "Google and its advertising partners may place or read cookies and use IP addresses, web beacons and other identifiers to serve and measure ads. Advertising cookies can help show ads based on visits to this and other sites.",
    "Google 及其广告合作伙伴可能设置或读取 Cookie，并使用 IP 地址、网页信标及其他标识符投放和衡量广告。广告 Cookie 可根据对本站和其他网站的访问情况展示广告。",
    "Google と広告パートナーは、広告の配信や計測のために Cookie の保存・読み取りを行い、IP アドレス、ウェブビーコン、その他の識別子を使用する場合があります。広告 Cookie は、このサイトや他のサイトへのアクセスに基づく広告の表示に使われます。",
  )}</p>
<p><a href="https://policies.google.com/technologies/partner-sites">${l("How Google uses data on partner sites", "Google 如何使用合作网站数据", "パートナーサイトでの Google のデータの利用")}</a> · <a href="https://myadcenter.google.com/">${l("Manage personalized Google ads", "管理 Google 个性化广告", "Google のパーソナライズ広告を管理")}</a> · <a href="https://optout.aboutads.info/">${l("Opt out with participating ad providers", "退出参与平台的个性化广告", "参加事業者の広告をオプトアウト")}</a></p>` : "";
  const searchBox = `<label class="search">${icon("Search", 23)}<input id="query" type="search" autocomplete="off" placeholder="${search}" aria-label="${search}"><kbd>⌘ K</kbd></label>`;
  const upcoming = `<a class="plan-link" href="${root}/roadmap/">${icon("ListTree", 18)}${l("See upcoming tools", "查看待开发工具", "開発予定のツールを見る")}${icon("ArrowRight", 16)}</a>`;
  let body = "";
  if (home) {
    const shortcuts = [...new Set([
      ...priorityTools.slice(0, 2),
      jsonId,
      ...priorityTools.slice(2),
      ...services,
      urlId,
      "json-viewer",
      "regex-tester",
      "base64-encoder-decoder",
      "qr-code-generator",
      "jwt-decoder",
      "timestamp-converter",
      "image-compressor",
      "json-validator",
      "json-minifier",
      "json-diff",
      "json-escape-unescape",
      "json-to-typescript",
      "json-to-json-schema",
      "json-to-zod",
      "json-key-sorter",
      "json-to-csv",
      "csv-to-json",
      "json-to-yaml",
      "yaml-to-json",
      "json-to-xml",
      "xml-to-json",
      "json-to-html-table",
      "json-to-markdown-table",
      "url-parser",
      "url-query-builder",
      "redirect-checker",
      "base64url",
      "uuid-generator",
      "word-counter",
      "sha256-generator",
      "duplicate-line-remover",
      "qr-code-decoder",
      "image-compressor",
      "m3u8-player",
      "video-to-m3u8",
    ])].slice(0, 36);
    const guideIds = [
      "json-formatter-online-nested-arrays",
      "json-formatter-chrome-devtools",
      "json-formatter-vscode",
      "url-encode-special-characters",
      "unix-seconds-milliseconds",
      "m3u8-playback-errors",
    ];
    const rowTitle = (text, href, label) =>
      `<div class="home-links"><h2>${text}</h2><a href="${root + href}">${label} ${icon("ArrowRight", 16)}</a></div>`;
    body = `<div class="desk-head">
      <div><h1>${esc(title)}</h1>
      <p>${l("Paste an API response or drop a JSON file. Explore the tree, edit a value or query a field.", "粘贴接口响应或拖入 JSON 文件，展开树视图、编辑数值或查询字段。", "API レスポンスを貼り付けるか、JSON ファイルをドロップして、ツリーの確認、値の編集、フィールドの検索ができます。")}</p></div>
      <form class="search" role="search" action="${root}/tools/">
        <button aria-label="${l("Search", "搜索", "検索")}">${icon("Search", 19)}</button>
        <input type="search" id="home-search" name="q" placeholder="${l(`Search ${tools.length} tools…`, `搜索 ${tools.length} 款工具…`, `${tools.length} のツールを検索…`)}" aria-label="${search}" maxlength="90" required><kbd>⌘ K</kbd>
      </form>
    </div>
    ${homeEditor(l, icon)}
    ${rowTitle(l("Tools", "工具", "ツール"), "/tools/", allTools)}
    ${guideList(shortcuts.map(findTool))}
    ${rowTitle(l("Practical guides", "使用指南", "使い方ガイド"), "/guides/", l("All guides", "全部指南", "すべてのガイド"))}
    ${guideList(guideIds.map((id) => guides.find((g) => g.slug === id)).filter(Boolean))}
    <section class="notes home-notes">
      <h2>${l("Which items have a quantity above one?", "哪些商品的数量大于 1？", "数量が 1 を超える商品を探すには？")}</h2>
      <p>${l(
        `With the sample order open, select JSONPath and run <code>${orderQuery}</code>. Only <code>tea</code> matches. The second item has a quantity of exactly 1.`,
        `用示例订单打开 JSONPath，运行 <code>${orderQuery}</code>。只有 <code>tea</code> 符合条件，第二件商品的数量刚好是 1。`,
        `サンプルの注文で JSONPath を選び、<code>${orderQuery}</code> を実行します。2 番目の商品の数量はちょうど 1 なので、<code>tea</code> だけが一致します。`,
      )}</p>
      <h3>${l("Check the result after an edit", "修改后再查一次", "編集後に結果を確認する")}</h3>
      <p>${l(
        'In Tree, change <code>items[1].qty</code> from 1 to 3. Switch back to JSONPath and the result now includes <code>coffee</code>. Use Format to see the entire order again.',
        '切换到树视图，把 <code>items[1].qty</code> 从 1 改成 3。回到 JSONPath，结果中会多出 <code>coffee</code>。切换到格式化即可重新查看完整订单。',
        'ツリーで <code>items[1].qty</code> を 1 から 3 に変更します。JSONPath に戻ると結果に <code>coffee</code> が加わります。整形に切り替えると注文全体を確認できます。',
      )}</p>
      <h3>${l("Where does my JSON go?", "JSON 数据会上传吗？", "入力データは送信されますか？")}</h3>
      <p>${l("Text and local files are processed in this tab. Load URL makes a request from your browser to the HTTPS address you confirm. If the server blocks cross-origin requests, save the response and open the file instead.", "粘贴的文本和本地文件都在当前标签页处理。只有确认从网址导入时，浏览器才会请求指定的 HTTPS 地址。若对方不允许跨域读取，可以把响应保存为文件后再打开。", "貼り付けたテキストやファイルはこのタブで処理します。URL の読み込みを実行するとブラウザから指定した HTTPS アドレスに接続します。アクセスできない場合は応答を保存してファイルを開いてください。")}</p>
      <p class="desk-related">${[
        jsonId,
        "json-validator",
        "json-to-zod",
        "json-to-json-schema",
      ]
        .map(findTool)
        .map((r) => `<a href="${root + r.path}">${esc(r.title)}</a>`)
        .join("")}</p>
    </section>${upcoming}`;
  } else if (path === "/roadmap/") {
    body = roadmap(l, root, icon);
  } else if (path === "/tools/") {
    body = `<div class="tool-index"><h1>${groups.all}</h1>${searchBox}</div>${focusLinks}
<div class="filters" id="tools"><div class="pills">${Object.entries(groups)
      .map(
        ([k, v], i) =>
          `<button data-filter="${k}" aria-pressed="${!i}">${icon(groupIcons[k], 17)}${v}</button>`,
      )
      .join("")}</div>
<div class="views">${["LayoutGrid", "List"].map((id, i) => `<button aria-label="${i ? l("List", "列表", "リスト") : l("Grid", "网格", "グリッド")}" data-view="${i ? "list" : "grid"}" aria-pressed="${!i}">${icon(id, 18)}</button>`).join("")}</div></div>
<div id="directory"  data-results="${l("Search results", "搜索结果", "検索結果")}" data-all="${groups.all}">
<h2 aria-live="polite" id="heading"><span>${groups.all} (${tools.length})</span></h2>
${grid(tools)}
<div hidden id="empty"><p>${l("No tools here yet. Try a different filter or use the star to save a tool.", "暂无工具。可切换筛选条件，或点击星标收藏工具。", "条件を変えるか、星を押してツールを保存してください。")}</p><button class="primary" id="reset">${l("Reset filters", "重置筛选", "絞り込みを解除")}</button></div></div>
${upcoming}
`;
  } else if (item?.kind === "tools") {
    const sharing = services.includes(item.slug);
    const desk = [jsonId, "json-viewer"].includes(item.slug);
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
    const crossTool = {
      "timestamp-converter": "discord-timestamp",
      "discord-timestamp": "timestamp-converter",
      "json-diff": "diff-checker",
    }[item.slug];
    const crossToolLink = crossTool && findTool(crossTool);
    const quickLink = crossToolLink ? `<p class="work-hint"><a href="${root + crossToolLink.path}">${esc(crossToolLink.title)}</a></p>` : "";
    const diffFollowups = item.slug === "diff-checker"
      ? `<section id="diff-related" aria-labelledby="diff-related-title">
        <h2 id="diff-related-title">${l("Related tools", "相关工具", "関連ツール")}</h2>
        ${guideList(["json-diff", "json-formatter", "jsonl-converter", "duplicate-line-remover"].map(findTool).filter(Boolean))}
      </section>`
      : "";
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
${desk ? homeEditor(l, icon, item.slug) : `<div id="work" data-tool="${item.slug}">${sharing ? shareEditor(item.slug, l, icon) : featuredEditor(item.slug, l, icon, root)}</div><p class="note">${icon(sharing ? "Globe" : "Lock", 15)}${sharing ? shareNote : ["webrtc-ice-test", "webrtc-leak-test"].includes(item.slug) ? iceNote : ["m3u8-player", "redirect-checker"].includes(item.slug) ? network : l("Runs locally. Your input stays in this tab.", "在浏览器本地运行，输入内容仅在本标签页中处理。", "入力内容はこのタブ内で処理されます。")}</p>`}
${quickLink}
${handbook({ entry, item, l, icon, esc, next, root, extra: extra + priorityNotes(item.slug, l, esc, root), links: diffFollowups ? "" : guideList(related) })}
${diffFollowups}
${matches.length ? section(item.slug === jsonId ? formatterLabel : nav["/guides/"], guideList(matches)) : ""}${desk ? upcoming : ""}`;
  } else if (developerEnglish) {
    body = crumb("/guides/") + developerArticle(guideData, rows, esc, icon, byline);
  } else if (jwtEnglish) {
    body = crumb("/guides/") + jwtArticle(guideData, esc, icon, byline);
  } else if (formatterGuide) {
    body = formatterArticle();
  } else if (item) {
    const tool = tools.find((t) => t.slug === item.related);
    const timestampGuide = item.slug === "unix-seconds-milliseconds";
    const toolLabel = timestampGuide
      ? l("Open Timestamp Converter", "打开时间戳转换器", "Unix 時刻変換を開く")
      : tool.title;
    const example = timestampGuide ? `<div class="example timestamp-example">
        <table>
          <caption>${l("The same moment in seconds and milliseconds", "同一时刻的秒与毫秒写法", "同じ時刻を秒とミリ秒で表す例")}</caption>
          <thead><tr>
            <th scope="col">${l("Unit", "单位", "単位")}</th>
            <th scope="col">${l("Unix timestamp", "Unix 时间戳", "Unix タイムスタンプ")}</th>
          </tr></thead>
          <tbody>
            <tr><th scope="row">${l("Seconds", "秒", "秒")}</th><td><code>1700000000</code></td></tr>
            <tr><th scope="row">${l("Milliseconds", "毫秒", "ミリ秒")}</th><td><code>1700000000000</code></td></tr>
          </tbody>
        </table>
        <p>${l("Both values represent", "两者对应同一时刻", "どちらも同じ時刻を表します")} <time datetime="2023-11-14T22:13:20Z">2023-11-14 22:13:20 UTC</time>.</p>
        <p>${esc(item.description)}</p>
      </div>` : examples(item);
    const loopDetail = item.slug === "redirect-final-url" ? redirectLoopDetail(l, root) : "";
    body = `${crumb("/guides/")}<div class="article"><h1>${esc(title)}</h1>${byline}${example}${lang === "en" ? guideDetail(item.slug) : ""}${loopDetail}<a class="primary" href="${root + tool.path}">${esc(toolLabel)} ${icon("ArrowRight")}</a></div>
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
  } else if (path === "/updates/") {
    const release = (date, heading, details, ids) =>
      `<section class="notes"><h2>${heading}</h2><time datetime="${date}">${date}</time><p>${details}</p>${guideList(ids.map(findTool).filter(Boolean))}</section>`;
    body = `<div class="subpage"><h1>${title}</h1>
      ${release("2026-12-23",
        l("Playback, short links and diagnostics", "播放器、短链接与排查工具", "再生・短縮リンク・診断"),
        l("See when HLS playback starts or buffers, download short-link QR codes as PNG, choose HEAD or GET for redirects and check which Unix time unit was used.", "查看 HLS 加载与缓冲状态，下载短链接二维码 PNG，使用 HEAD 或 GET 检查跳转，并查看时间戳采用的单位。", "HLS の読み込み・バッファリング状態、短縮リンクの QR の PNG 保存、HEAD と GET の切り替え、Unix 時刻の入力単位を確認できます。"),
        ["m3u8-player", "url-shortener", "redirect-checker", "timestamp-converter"])}
      ${release("2026-12-22",
        l("Video playlists and QR decoding", "视频播放列表和二维码识别", "動画プレイリストと QR 読み取り"),
        l("Build an M3U playlist from video URLs, package an MP4 with a selectable HLS segment target and review links extracted from QR screenshots.", "用视频链接生成 M3U，按目标时长将 MP4 打包为 HLS 分片，并核对从二维码截图读出的链接。", "動画 URL から M3U を作成し、目標時間を選んで MP4 を HLS に分割し、QR 画像から抽出したリンクを確認できます。"),
        ["m3u-playlist-generator", "video-to-m3u8", "qr-code-decoder"])}
    </div>`;
  } else {
    body = `<div class="subpage"><h1>${title}</h1>${path === "/guides/" ? directory() : path === "/about/" ? `<p>${siteIntro}</p><h2>${l("Privacy", "隐私说明", "プライバシー")}</h2><p>${privacy}</p>${advertising}${lang === "en" ? '<h2>How we check the tools</h2><p>Examples use synthetic inputs. Automated tests check round trips, invalid syntax and sample outputs. The <a href="https://github.com/a764506248/tools">source and tests</a> are public. To report a problem, share a minimal example in the <a href="https://github.com/a764506248/tools/issues">issue tracker</a>. Remove credentials and personal details first.</p>' : ""}` : `<a href="${root}/">← ${brand}</a>`}</div>`;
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
  const siteId = origin + "/#website";
  const publisher = publisherOrganization(origin);
  const app = home || item?.kind === "tools";
  const schema = {
    "@type":
      app
        ? "WebApplication"
        : guide
          ? referenceEnglish
            ? "Article"
            : "TechArticle"
          : path === "/about/"
            ? "AboutPage"
            : "CollectionPage",
    "@id": url + (app ? "#application" : guide ? "#article" : "#webpage"),
    name: title,
    publisher,
    isPartOf: { "@id": siteId },
    ...(guide
      ? {
          headline: title,
          author: publisher,
          mainEntityOfPage: url,
          datePublished,
          dateModified,
        }
      : {}),
    url,
    description: desc,
    inLanguage: tags[lang],
    ...(app
      ? {
          mainEntityOfPage: url,
          applicationCategory: "UtilitiesApplication",
          operatingSystem: "Any",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
        }
      : {}),
  };
  const shareImage = origin + (home ? "/binorytools-json.png" : "/share.png");
  // Keep the site identity readable even for clients that only parse the first block.
  const website = {
    "@type": "WebSite",
    "@id": siteId,
    name: brand,
    url: origin + "/",
    description: siteIntro,
    inLanguage: Object.values(tags),
    publisher,
  };
  const structured =
    pages.includes(path) || item
      ? (home && lang === "en" ? jsonLd(website) : "") +
        jsonLd(trail ? { "@graph": [schema, trail] } : schema)
      : "";
  const adsenseHead = adsense
    ? `<meta name="google-adsense-account" content="ca-${adsensePublisher}">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-${adsensePublisher}" crossorigin="anonymous"></script>`
    : "";
  return `<!doctype html><html lang="${tags[lang]}" data-lang="${lang}"><head><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="baidu-site-verification" content="codeva-ULkDL3vAqD">${adsenseHead}<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-MF56Q667"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
</script><title>${esc(titleTag)}</title><meta name="description" content="${esc(summary)}">${keywordsTag}<meta property="og:site_name" content="${brand}"><meta property="og:title" content="${esc(titleTag)}"><meta property="og:description" content="${esc(summary)}"><meta property="og:type" content="${item?.kind === "guides" ? "article" : "website"}"><meta property="og:url" content="${url}"><meta property="og:image" content="${shareImage}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(titleTag)}"><meta name="twitter:description" content="${esc(summary)}"><meta name="twitter:image" content="${shareImage}"><link rel="canonical" href="${url}">${pages.includes(path) || item ? `<link rel="alternate" type="text/markdown" href="${markdownUrl(url)}"><link rel="describedby" type="text/plain" href="${origin + root}/llms.txt">` : ""}${pageLanguages
    .map(
      (k) =>
        `<link rel="alternate" hreflang="${tags[k]}" href="${origin + prefix(k) + path}">`,
    )
    .join(
      "",
    )}<link rel="alternate" hreflang="x-default" href="${origin + path}"><link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png"><link rel="icon" type="image/svg+xml" sizes="any" href="/mark.svg?v=2"><link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"><link rel="preload" href="/inter.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/style.css"><script>try{document.documentElement.dataset.theme=localStorage.theme||'light'}catch{}</script>${structured}<script type=module src="/app.js"></script></head>
<body><header id="top"><div class="wrap top"><a class="brand" href="${root}/">${logo}</a><nav>${links}</nav><div class="actions"><a id="favorites" href="${root}/tools/#favorites" title="${fav}" aria-label="${fav}">${icon("Star", 18)}<span>${fav}</span></a><details><summary>${icon("Globe", 18)}<span>${languages[lang]}</span>${icon("ChevronDown", 15)}</summary><div class="language">${pageLanguages
    .map((k) => [k, languages[k]])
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
    await cleanUsage(env, quotaDay(event.scheduledTime));
    await cleanCommunity(env.DB, event.scheduledTime);
  },
  async fetch(req, env) {
    const url = new URL(req.url);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (url.hostname === declaudeHost || (local && /^\/declaude(?:\/|$)/.test(url.pathname)))
      return handleDeclaude(req, env, ensureCatalog, local);
    const origin =
      env.SITE_ORIGIN && !local ? new URL(env.SITE_ORIGIN).origin : url.origin;
    if (/^\/(?:api|s|i)\//.test(url.pathname))
      return handleSharing(req, env, origin, ensureCatalog);
    if (!["GET", "HEAD"].includes(req.method))
      return new Response(null, { status: 405 });
    if (/^\/(?:en\/)?token-generator\/?$/.test(url.pathname))
      return Response.redirect(
        new URL("/tools/token-generator/" + url.search, origin),
        301,
      );
    const movedGuide = declaudeGuides.find(
      (guide) =>
        url.pathname === `/guides/${guide.slug}/` ||
        url.pathname === `/guides/${guide.slug}`,
    );
    if (movedGuide)
      return Response.redirect(
        `https://${declaudeHost}/guides/${movedGuide.slug}/${url.search}`,
        301,
      );
    if (url.protocol === "http:" && origin.startsWith("https://")) {
      const destination = new URL(origin);
      destination.pathname = url.pathname;
      destination.search = url.search;
      return Response.redirect(destination, 301);
    }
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
    const adsense = url.hostname === "binorytools.com";
    if (url.origin === indexNowOrigin && url.pathname === indexNowKeyPath)
      return respond(indexNowKey, "text/plain");
    if (adsense && url.pathname === "/ads.txt")
      return respond(`google.com, ${adsensePublisher}, DIRECT, f08c47fec0942fa0\n`, "text/plain");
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
        paths = publishedRows(results, env).map((r) => r.path);
      }
      return respond(
        sitemapXml(
          origin,
          paths.map((p) => prefix(lang) + p),
        ),
        "application/xml",
      );
    }
    const indexMatch = url.pathname.match(/^\/(?:(zh|ja)\/)?llms\.txt$/);
    if (indexMatch) {
      await ensureCatalog(env.DB);
      const lang = indexMatch[1] || "en";
      const { results } = await env.DB.prepare(
        "SELECT path,kind,slug,title,description FROM xxf_pages WHERE locale=? ORDER BY position, path",
      )
        .bind(lang)
        .all();
      if (!results.length)
        return respond("Catalog not initialized", "text/plain", 503);
      return respond(
        llmsIndex(origin, lang, publishedRows(results, env)),
        "text/plain",
      );
    }
    const markdownPath = markdownPagePath(url.pathname);
    if (markdownPath) url.pathname = markdownPath;
    if (!/^\/(?:[a-z0-9-]+\/)*[a-z0-9-]*$/.test(url.pathname))
      return respond("404", "text/plain", 404);
    if (!url.pathname.endsWith("/") || url.pathname.startsWith("/en/")) {
      url.pathname = (url.pathname + "/")
        .replace(/\/+$/, "/")
        .replace(/^\/en\//, "/");
      if (markdownPath) url.pathname += "index.md";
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
    const visible = publishedRows(results, env);
    const exists =
      pages.includes(path) || visible.some((row) => row.path === path);
    const markdown =
      !!markdownPath || prefersMarkdown(req.headers.get("Accept") || "");
    if (!exists && markdown) return respond("404", "text/plain", 404);
    const canonical = origin + prefix(lang) + path;
    const html = render(origin, lang, path, visible, adsense && exists && !markdown);
    const response = respond(
      markdown && req.method !== "HEAD" ? pageMarkdown(html, canonical) : html,
      markdown ? "text/markdown" : "text/html",
      exists ? 200 : 404,
    );
    response.headers.set("Vary", "Accept");
    if (exists) {
      response.headers.set(
        "Link",
        `<${canonical}>; rel="canonical", <${markdownUrl(canonical)}>; rel="alternate"; type="text/markdown", <${origin + prefix(lang)}/llms.txt>; rel="describedby"`,
      );
    }
    return response;
  },
};
