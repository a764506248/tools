import { fromHtml } from "hast-util-from-html";
import { toMdast } from "hast-util-to-mdast";
import { toMarkdown } from "mdast-util-to-markdown";
import { gfmTableToMarkdown } from "mdast-util-gfm-table";

export const markdownUrl = (pageUrl) => pageUrl + "index.md";

export function markdownPagePath(path) {
  if (!/^\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.md$/.test(path)) return null;
  return path.endsWith("/index.md")
    ? path.slice(0, -8)
    : path.slice(0, -3) + "/";
}

export function prefersMarkdown(accept = "") {
  const ranges = accept
    .toLowerCase()
    .split(",")
    .map((value) => {
      const [type, ...parameters] = value.trim().split(";");
      const quality = parameters.find((part) => part.trim().startsWith("q="));
      const q = quality ? Number(quality.trim().slice(2)) : 1;
      return {
        type: type.trim(),
        q: Number.isFinite(q) && q >= 0 && q <= 1 ? q : 0,
      };
    });
  const quality = (type) =>
    Math.max(
      0,
      ...ranges.filter((range) => range.type === type).map((range) => range.q),
    );
  const markdown = quality("text/markdown");
  return (
    markdown > 0 &&
    markdown >= Math.max(quality("text/html"), quality("application/xhtml+xml"))
  );
}

const omittedTags = new Set([
  "script",
  "style",
  "noscript",
  "template",
  "svg",
  "button",
  "input",
  "textarea",
  "select",
  "dialog",
  "nav",
  "aside",
  "form",
]);

function mainElement(node) {
  if (node.tagName === "main") return node;
  for (const child of node.children || []) {
    const main = mainElement(child);
    if (main) return main;
  }
}

function cleanContent(node, pageUrl) {
  if (node.type === "element") {
    const props = node.properties || {};
    if (
      omittedTags.has(node.tagName) ||
      props.id === "work" ||
      props.className?.includes("crumb") ||
      props.hidden ||
      props.ariaHidden === "true"
    )
      return false;
    for (const field of ["href", "src"]) {
      if (!props[field]) continue;
      const link = new URL(props[field], pageUrl);
      if (["http:", "https:", "mailto:"].includes(link.protocol))
        props[field] = link.href;
      else delete props[field];
    }
  }
  if (node.children)
    node.children = node.children.filter((child) =>
      cleanContent(child, pageUrl),
    );
  return true;
}

export function pageMarkdown(html, pageUrl) {
  const main = mainElement(fromHtml(html));
  if (!main) throw new Error("Page has no main content");
  cleanContent(main, pageUrl);
  const document = toMdast(main);
  return (
    toMarkdown(document, { extensions: [gfmTableToMarkdown()], fences: true }) +
    `\n---\n\n[HTML version](${pageUrl})\n`
  );
}

export function llmsIndex(origin, lang, rows) {
  const root = lang === "en" ? "" : "/" + lang;
  const description = {
    en: "Free browser tools for JSON formatting, tree editing, JSONPath and data conversion, with practical guides.",
    zh: "免费的浏览器 JSON 格式化、树形编辑、JSONPath 查询和数据转换工具，附使用指南。",
    ja: "JSON の整形、ツリー編集、JSONPath 検索、データ変換を行う無料ブラウザーツールと実践ガイド。",
  }[lang];
  const link = (title, path, description = "") =>
    `- [${title.replace(/[\[\]\\]/g, "\\$&")}](${markdownUrl(origin + root + path)})${description ? " — " + description.replace(/\s+/g, " ") : ""}`;
  const priorities = [
    "json-formatter",
    "json-viewer",
    "json-to-zod",
    "base64url",
    "json-to-json-schema",
    "jsonl-viewer",
  ];
  const toolRows = rows.filter((row) => row.kind === "tools");
  const guideRows = rows.filter((row) => row.kind === "guides");
  return [
    "# binorytools",
    "",
    "> " + description,
    "",
    "Interactive tools run in a web browser. Markdown pages describe their usage, examples and limits.",
    "Pasted JSON and local JSON files are processed in the browser. URL imports contact the supplied address and require CORS.",
    "JSON formatting preserves original numeric tokens. JSONPath numeric comparisons use JavaScript precision.",
    "",
    "## Start here",
    "",
    link("binorytools", "/"),
    link("Tools", "/tools/"),
    link("Guides", "/guides/"),
    link("About and data handling", "/about/"),
    "",
    ...priorities.flatMap((slug) => {
      const row = toolRows.find((row) => row.slug === slug);
      return row ? [link(row.title, row.path, row.description)] : [];
    }),
    "",
    "## Tools",
    "",
    ...toolRows.map((row) => link(row.title, row.path, row.description)),
    "",
    "## Guides",
    "",
    ...guideRows.map((row) => link(row.title, row.path, row.description)),
    "",
    "## Languages",
    "",
    `- [English](${origin}/llms.txt)`,
    `- [简体中文](${origin}/zh/llms.txt)`,
    `- [日本語](${origin}/ja/llms.txt)`,
    "",
  ].join("\n");
}
