import { developerGuides } from "../src/developer-guides.js";
import { marked } from "marked";
import { developerTools } from "../src/developer-tool-config.js";
import { jwtGuides, jwtGuideSlugs } from "../src/jwt-guides.js";
import { planned } from "../src/roadmap.js";
import { sharingSchema } from "../src/sharing.js";
import { readHandbook } from "../src/handbook.js";
import { formatterGuides } from "../src/formatter-guides.js";
import { formatterSamples } from "../src/formatter-samples.js";
import { targets } from "../src/topics.js";
import sharp from "sharp";
import fs from "node:fs";
import * as icons from "lucide";
import { build } from "esbuild";
const read = (file) =>
  fs
    .readFileSync(file, "utf8")
    .trim()
    .split(/\r?\n/)
    .map((row) => row.split("|"));
const tools = [
    ...read("src/tools.txt"),
    ...developerTools.map((tool) => [
      tool.id,
      tool.category,
      tool.icon,
      ...tool.titles,
      ...tool.descriptions,
      tool.titles[0].toLowerCase(),
    ]),
  ],
  guides = read("src/guides.txt");
const book = readHandbook(
  fs.readFileSync("src/handbook.txt", "utf8"),
  read("src/tools.txt"),
);
for (const tool of developerTools) {
  book.set(tool.id, {
    next: tool.category === "frontend" ? "jwt-decoder" : "json-formatter",
    localized: tool.titles.map((title, i) => ({
      intro: tool.descriptions[i],
      steps:
        i === 0
          ? [
              "Load the public sample or paste a small synthetic input.",
              "Review the settings and click Run. Compare the result with the original input.",
              "Save the output after checking the reported limits and verification scope.",
            ]
          : i === 1
            ? [
                "填入公开示例或粘贴测试内容。",
                "核对设置后点击运行，对照原文检查结果。",
                "确认页面提示的范围和限制后再保存输出。",
              ]
            : [
                "公開サンプルかテスト入力を読み込みます。",
                "設定を確認し、実行して元の入力と比較します。",
                "処理の範囲と制限を確認して結果を保存します。",
              ],
      example: tool.sample,
      faq: [
        [
          i === 0
            ? "How do I use " + title + "?"
            : i === 1
              ? title + "如何处理输入？"
              : title + "の使い方は？",
          tool.hint[i],
        ],
        [
          i === 0
            ? "What input limits apply to " + title + "?"
            : i === 1
              ? title + "的输入限制是什么？"
              : title + "の入力制限は？",
          i === 0
            ? "The workbench accepts 5 MB input, 1 MB settings and a 15-second processing window. Network services and application authorization require separate checks."
            : i === 1
              ? "输入上限 5 MB，设置上限 1 MB，处理上限 15 秒。网络服务和应用权限需另行检查。"
              : "入力 5 MB、設定 1 MB、処理 15 秒が上限です。",
        ],
      ],
      ...(i === 0
        ? {
            story: {
              heading: title + " worked example",
              first: tool.hint[0],
              second:
                "Use the accompanying guides for reproducible cases, expected output and boundary conditions.",
            },
          }
        : {}),
    })),
  });
}
for (const [id, heading, first, second] of read("src/cases.txt")) {
  const record = book.get(id)?.localized[0];
  if (
    !record ||
    record.story ||
    (targets[id] && id !== "jwt-decoder") ||
    !heading ||
    !first ||
    !second
  )
    throw Error("Invalid case: " + id);
  record.story = { heading, first, second };
}
for (const [id, { localized }] of book) {
  if (!targets[id] && !localized[0].story)
    throw Error("Missing English case: " + id);
}
const locales = ["en", "zh", "ja"];
const guideSlugs = new Set(guides.map(([slug]) => slug));
for (const { slug, localized } of formatterGuides) {
  if (
    guideSlugs.has(slug) ||
    !formatterSamples[slug] ||
    localized.length !== locales.length
  )
    throw Error("Invalid formatter guide: " + slug);
  guideSlugs.add(slug);
}
fs.mkdirSync("generated", { recursive: true });
const tasks = [
  "# 工具开发清单",
  "",
  "与[公开开发计划](https://binorytools.com/zh/roadmap/)共用 [src/roadmap.js](src/roadmap.js)。修改清单后运行 `npm run build` 更新此文件。",
  "",
  "- [x] [JSON Viewer](https://binorytools.com/zh/tools/json-viewer/) — 树形浏览、语法高亮、搜索、复制 JSONPath、类型显示、编辑与全屏。",
];
for (const [group, entries] of planned) {
  tasks.push("", "## " + (Array.isArray(group) ? group[1] : group), "");
  for (const [name, , zh] of entries) tasks.push("- [ ] " + name + " — " + zh);
}
fs.writeFileSync("TODO.md", tasks.join("\n") + "\n");
const sql = [
  `CREATE TABLE IF NOT EXISTS xxf_pages(
 locale TEXT NOT NULL, path TEXT NOT NULL, kind TEXT NOT NULL, slug TEXT NOT NULL,
 title TEXT NOT NULL, description TEXT NOT NULL, category TEXT, icon TEXT,
 example TEXT, related TEXT, keywords TEXT NOT NULL, position INTEGER NOT NULL,
 PRIMARY KEY(locale,path)
);`,
  `CREATE TABLE IF NOT EXISTS xxf_keywords(
 keyword TEXT PRIMARY KEY, destination TEXT NOT NULL, volume INTEGER, cpc_usd REAL
);`,
];
const quote = (x) =>
  x == null ? "NULL" : "'" + String(x).replaceAll("'", "''") + "'";
// Reference estimates from the supplied keyword reports. Traffic is not GSC clicks.
// Columns are search volume, CPC in USD and optional estimated traffic.
const metrics = {
  "json formatter": [192300, 1.48, 95660],
  "format json": [13540, 1.68, 4910],
  "json formater": [3120, 4.53, 3650],
  jsonformatter: [3250, 3.52, 3530],
  "json validator": [23290, 2.36, 2740],
  "url encoder": [9700, 1.04],
  "jwt reader": [390, 0],
  "extract url from qr code": [250, 0],
  "can the jwt token decoded": [110, 0],
};
const keywords = new Map();
const add = (...values) =>
  sql.push(
    "INSERT OR REPLACE INTO xxf_pages VALUES (" +
      values.map(quote).join(",") +
      ");",
  );
for (const [i, lang] of locales.entries()) {
  tools.forEach((r, n) => {
    if (r.length !== 10 || !icons[r[2]]) throw Error(r);
    const path = "/tools/" + r[0] + "/";
    const terms = [...r[9].split(","), ...(targets[r[0]]?.terms || [])];
    for (const key of terms) keywords.set(key, path);
    add(
      lang,
      path,
      "tools",
      r[0],
      r[i + 3],
      r[i + 6],
      r[1],
      r[2],
      JSON.stringify(book.get(r[0]).localized[i]),
      book.get(r[0]).next,
      [
        ...r.slice(3, 6),
        terms.join(" "),
        ...guides.filter((g) => g[1] === r[0]).flatMap((g) => g.slice(2, 5)),
        ...(r[0] === "jwt-decoder" ? ["can the jwt token decoded"] : []),
      ].join(" "),
      n,
    );
  });
  formatterGuides.forEach(
    (
      { slug, localized, terms, sources, related, code, companion, captions },
      n,
    ) => {
      const { title, description, ...body } = localized[i];
      if (
        related.some((id) => !guideSlugs.has(id) || id === slug) ||
        !tools.some((t) => t[0] === companion) ||
        !captions[i] ||
        !title ||
        !description ||
        description.length > 160
      )
        throw Error("Invalid guide references or metadata: " + slug);
      const path = "/guides/" + slug + "/";
      for (const key of terms) {
        if (keywords.has(key) && keywords.get(key) !== path)
          throw Error("Conflicting keyword: " + key);
        keywords.set(key, path);
      }
      add(
        lang,
        path,
        "guides",
        slug,
        title,
        description,
        "json",
        "Braces",
        JSON.stringify({
          ...body,
          companion,
          caption: captions[i],
          code,
          related,
          sources,
          sample: formatterSamples[slug],
        }),
        "json-formatter",
        terms.join(" "),
        guides.length + n,
      );
    },
  );
  guides.forEach((r, n) => {
    if (lang === "en" && jwtGuideSlugs.has(r[0])) return;
    const tool = tools.find((t) => t[0] === r[1]);
    if (!tool || r.length !== 9) throw Error(r);
    const path = "/guides/" + r[0] + "/";
    if (r[0] === "can-a-jwt-be-decoded")
      keywords.set("can the jwt token decoded", path);
    keywords.set(r[2].toLowerCase(), path);
    add(
      lang,
      path,
      "guides",
      r[0],
      r[i + 2],
      r[6 + i],
      tool[1],
      tool[2],
      r[5],
      r[1],
      r.slice(2, 5).join(" "),
      n,
    );
  });
}
for (const [n, article] of jwtGuides.entries()) {
  const { slug, title, description, terms, companion, related } = article;
  if (
    (!article.existing && guideSlugs.has(slug)) ||
    description.length > 160 ||
    !tools.some((t) => t[0] === companion) ||
    related.some((id) => !jwtGuideSlugs.has(id))
  )
    throw Error("Invalid JWT guide: " + slug);
  const path = "/guides/" + slug + "/";
  for (const key of terms) keywords.set(key, path);
  add(
    "en",
    path,
    "guides",
    slug,
    title,
    description,
    "frontend",
    "Fingerprint",
    JSON.stringify(article),
    "jwt-decoder",
    terms.join(" "),
    guides.length + formatterGuides.length + n,
  );
}
for (const [n, guide] of developerGuides.entries()) {
  const markdown = fs.readFileSync(
    "content/developer-guides/" + guide.slug + ".md",
    "utf8",
  );
  const headings = [];
  const renderer = new marked.Renderer();
  renderer.heading = ({ depth, text, tokens }) => {
    const id = text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (depth === 2) headings.push({ id, text });
    return `<h${depth} id="${id}">${marked.parseInline(text)}</h${depth}>`;
  };
  const html = marked.parse(markdown, { renderer });
  if (
    guide.title.length > 75 ||
    guide.description.length > 160 ||
    !tools.some((t) => t[0] === guide.tool) ||
    headings.length < 3
  )
    throw Error("Invalid developer guide: " + guide.slug);
  const references = new Set([
    ...guideSlugs,
    ...jwtGuideSlugs,
    ...developerGuides.map((g) => g.slug),
  ]);
  if (guide.related.some((id) => !references.has(id)))
    throw Error("Missing related guide: " + guide.slug);
  for (const term of guide.terms)
    keywords.set(term, "/guides/" + guide.slug + "/");
  add(
    "en",
    "/guides/" + guide.slug + "/",
    "guides",
    guide.slug,
    guide.title,
    guide.description,
    guide.tool.startsWith("jwt") || guide.tool.startsWith("sd-jwt") || guide.family === "token"
      ? "frontend"
      : "json",
    "BookOpen",
    JSON.stringify({ ...guide, html, headings }),
    guide.tool,
    guide.terms.join(" "),
    1000 + n,
  );
}
for (const [k, path] of keywords)
  sql.push(
    "INSERT OR REPLACE INTO xxf_keywords VALUES (" +
      [k, path, metrics[k]?.[0], metrics[k]?.[1]].map(quote).join(",") +
      ");",
  );
sql.push(...sharingSchema.map((q) => q + ";"));
fs.writeFileSync("generated/catalog.sql", sql.join("\n"));
fs.writeFileSync(
  "generated/keywords.csv",
  [
    "keyword,path,volume,cpc_usd,reference_traffic",
    ...Array.from(keywords, ([k, path]) =>
      [
        '"' + k.replaceAll('"', '""') + '"',
        path,
        metrics[k]?.[0],
        metrics[k]?.[1],
        metrics[k]?.[2],
      ].join(","),
    ),
  ].join("\n"),
);
fs.rmSync("dist", { recursive: true, force: true });
fs.cpSync("public", "dist", { recursive: true });
const logo = sharp("public/mark.svg");
const mark = await logo.clone().resize(76, 76).png().toBuffer();
await logo.clone().resize(32, 32).png().toFile("dist/favicon-32.png");
await logo
  .clone()
  .resize(142, 142)
  .extend({ top: 19, bottom: 19, left: 19, right: 19, background: "#fff" })
  .flatten({ background: "#fff" })
  .png()
  .toFile("dist/apple-touch-icon.png");
await sharp("scripts/share.svg")
  .composite([{ input: mark, left: 78, top: 86 }])
  .png()
  .toFile("dist/binorytools-json.png");
await sharp("public/toolbox.svg", { density: 120 })
  .resize({ width: 610 })
  .extend({
    top: 48,
    bottom: 181,
    left: 295,
    right: 295,
    background: "#f8f8f3",
  })
  .flatten({ background: "#f8f8f3" })
  .composite([
    { input: mark, left: 385, top: 478 },
    {
      input: Buffer.from(
        '<svg width="1200" height="140"><text x="477" y="85" fill="#121d37" font-family="Arial, Helvetica, sans-serif" font-weight="bold" font-size="70" letter-spacing="-3">binorytools</text></svg>',
      ),
      left: 0,
      top: 456,
    },
  ])
  .png({ palette: true })
  .toFile("dist/share.png");
const symbols = new Set([
  ...tools.map((t) => t[2]),
  ..."ArrowDownAZ Circle Pencil FoldVertical Undo2 ChevronUp Maximize ListTree CircleCheck IndentIncrease Wrench MessageCircleQuestion Moon Sun Star Gift CarFront ArrowUp LayoutGrid List Database Code ChevronDown ArrowUpRight Search Image Video Flame ArrowRight BookOpen Clock Trash Copy Download Lock Globe File SlidersHorizontal Check X Menu Braces Binary ChevronRight Upload Plus Bookmark CheckCheck FolderOpen MoveRight Heart RotateCcw Zap Layers".split(
    " ",
  ),
]);
fs.writeFileSync(
  "dist/icons.svg",
  '<svg xmlns="http://www.w3.org/2000/svg">' +
    Array.from(
      symbols,
      (id) =>
        '<symbol id="' +
        id +
        '" viewBox="0 0 24 24">' +
        icons[id]
          .map(
            ([tag, attr]) =>
              "<" +
              tag +
              " " +
              Object.entries(attr)
                .map(([k, v]) => k + '="' + v + '"')
                .join(" ") +
              "/>",
          )
          .join("") +
        "</symbol>",
    ).join("") +
    "</svg>",
);
fs.copyFileSync(
  "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  "dist/inter.woff2",
);
fs.copyFileSync(
  "node_modules/@fontsource-variable/inter/LICENSE",
  "dist/inter-license.txt",
);
fs.copyFileSync("node_modules/lucide/LICENSE", "dist/lucide-license.txt");
const core = "node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.";
fs.copyFileSync(core + "js", "dist/core.js");
const wasm = fs.readFileSync(core + "wasm");
if (!WebAssembly.validate(wasm)) throw Error("Invalid ffmpeg binary");
const half = Math.ceil(wasm.length / 2);
fs.writeFileSync("dist/core-1.bin", wasm.subarray(0, half));
fs.writeFileSync("dist/core-2.bin", wasm.subarray(half));
await build({
  entryPoints: {
    app: "src/client.js",
    ffworker: "node_modules/@ffmpeg/ffmpeg/dist/esm/worker.js",
    regex: "src/regex.js",
    "json-query": "src/json-query-worker.js",
    "png-compressor": "src/png-compressor-worker.js",
    "developer-worker": "src/developer-worker.js",
  },
  outdir: "dist",
  platform: "browser",
  minify: true,
  bundle: true,
  splitting: true,
  format: "esm",
  target: "es2022",
});
console.log(
  tools.length +
    " tools in catalog (image hosting requires IMAGES), " +
    (guides.length +
      formatterGuides.length +
      jwtGuides.filter((g) => !g.existing).length +
      developerGuides.length) +
    " guides, " +
    keywords.size +
    " keywords, " +
    locales.length +
    " locales",
);

// Stay within D1 request limits by grouping catalog rows into multi-value inserts.
const { createHash } = await import("node:crypto");
const version = createHash("sha256").update(sql.join("\n")).digest("hex");
const seed = [
  ...sql.slice(0, 2),
  ...sharingSchema,
  "CREATE TABLE IF NOT EXISTS xxf_metadata (id INTEGER PRIMARY KEY, version TEXT NOT NULL)",
];
for (const table of ["xxf_pages", "xxf_keywords"]) {
  const start = "INSERT OR REPLACE INTO " + table + " VALUES ";
  const rows = sql
    .filter((s) => s.startsWith(start))
    .map((s) => s.slice(start.length, -1));
  for (let i = 0; i < rows.length; i += 12)
    seed.push(start + rows.slice(i, i + 12).join(","));
}
seed.push("INSERT OR REPLACE INTO xxf_metadata VALUES(1,'" + version + "')");
fs.writeFileSync("generated/seed.json", JSON.stringify({ version, seed }));
