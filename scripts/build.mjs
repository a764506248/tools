import { developerGuides } from "../src/developer-guides.js";
import { declaudeSchema } from "../src/declaude.js";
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
    next: tool.category === "video" ? "video-to-m3u8" : tool.category === "frontend" ? "jwt-decoder" : "json-formatter",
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
book.get("claude-json-output-checker").next = "json-schema-validator";
book.get("json-schema-validator").next = "claude-json-output-checker";
const discordBook = book.get("discord-timestamp");
discordBook.next = "timestamp-converter";
discordBook.localized.forEach((entry, i) => {
  entry.steps = [
    ["Choose the event date and its IANA time zone.", "Check the UTC instant and local preview.", "Copy :F for a full date or :R for a countdown, then paste the code in Discord."],
    ["选择活动日期及 IANA 时区。", "核对 UTC 时间和本地预览。", "复制 :F 完整日期或 :R 倒计时，粘贴到 Discord。"],
    ["イベントの日時と IANA タイムゾーンを選びます。", "UTC の時刻と表示例を確認します。", ":F の日時や :R の相対時刻を Discord に貼り付けます。"],
  ][i];
  entry.faq[1] = [
    ["What if the local clock changes?", "A skipped time prompts you to pick another time. For a repeated time, select the intended UTC offset."],
    ["遇到夏令时怎么办？", "跳过的时间需要另选，重复的时间需要明确选择 UTC 偏移。"],
    ["夏時間の切り替えは？", "存在しない時刻は選び直し、重複時刻は UTC オフセットを選びます。"],
  ][i];
});
const combinationBook = book.get("json-combination-generator");
combinationBook.next = "json-validator";
combinationBook.localized.forEach((entry, i) => {
  entry.steps = [
    [
      "Enter one property per option, with an array of allowed values. For example, color has two values and storage has two values.",
      "Click Run to generate four records. Add further option arrays to include their choices in every combination.",
      "Review the variants, then copy or download the JSON array. Keep only combinations your product actually supports.",
    ],
    [
      "每个属性代表一种选项，属性值填写允许值数组。示例中颜色和容量各有两个值。",
      "点击运行生成四条记录。增加其他选项数组后，所有选项会一起参与组合。",
      "核对商品变体，复制或下载 JSON 数组，并按实际商品规则保留适用组合。",
    ],
    [
      "オプションごとにプロパティを作り、選択肢を配列で指定します。サンプルの色と容量にはそれぞれ2個の値があります。",
      "実行すると4件を生成します。ほかの選択肢配列も追加して組み合わせられます。",
      "結果を確認し、JSON 配列をコピー・保存します。商品の条件に合う組み合わせを選んでください。",
    ],
  ][i];
  entry.faq = [
    [
      [
        "How many combinations will I get?",
        "Multiply the number of values in each option. Two colors, two storage sizes and three keyboards produce 12 records. The last option changes fastest. Repeated values in an option produce repeated records.",
      ],
      [
        "What values and limits are supported?",
        "Use at least one uniquely named option with a non-empty array. Values can be JSON strings, numbers, booleans, nulls, objects or arrays. Input is limited to 5 MiB, output to 10 MiB and combinations to 50,000. Numeric digits are preserved. All choices are combined, including incompatible product variants, which require your own review.",
      ],
    ],
    [
      [
        "会生成多少条组合？",
        "将每种选项的值数量相乘。两个颜色、两个容量和三种键盘生成 12 条记录，最后一种选项变化最快。数组中的重复值会产生重复记录。",
      ],
      [
        "支持哪些值和限制？",
        "至少输入一个名称唯一的选项，每种选项必须是非空数组。允许字符串、数字、布尔值、null、对象和数组。输入上限 5 MiB、输出上限 10 MiB、最多 50,000 条组合。保留数字原文，实际不兼容的商品组合需要人工核对。",
      ],
    ],
    [
      [
        "組み合わせ数は？",
        "各配列の要素数を掛け合わせます。色2種類、容量2種類、キーボード3種類で12件です。最後の選択肢が最も早く変わり、重複する値は重複レコードになります。",
      ],
      [
        "使える値と上限は？",
        "名前が重複しない選択肢を1個以上指定し、空でない配列を使います。文字列、数値、真偽値、null、オブジェクト、配列に対応。入力5 MiB、出力10 MiB、50,000組までです。数値表記を保持し、商品の互換性は利用者が確認します。",
      ],
    ],
  ][i];
});
combinationBook.localized[0].story = {
  heading: "Generate product variants from option lists",
  first:
    'The sample combines Space Black and Silver with 512GB and 1TB. The result contains four objects, each with one color and one storage value. Add keyboard: ["English", "Arabic"] to double the result to eight records.',
  second:
    "The generator copies each listed value exactly into the JSON output. Use quoted strings for model names, capacities and identifiers. Product compatibility rules still determine which generated variants belong in your store.",
};
const logBook = book.get("jsonl-viewer");
logBook.next = "jsonl-converter";
logBook.localized.forEach((entry, i) => {
  entry.steps = [
    [
      "Open a local JSONL file up to 100 MiB, or paste up to 5 MiB.",
      "Set text, level or invalid-only filters, then Inspect / apply filters.",
      "Select a physical line to read, copy or download its original text. Use Next for another page.",
    ],
    [
      "打开最多 100 MiB 的本地 JSONL 文件，或粘贴最多 5 MiB 的文本。",
      "设置文本、日志级别或无效行筛选，再点击查看／应用筛选。",
      "点击物理行号查看、复制或下载原文，使用下一页浏览更多记录。",
    ],
    [
      "最大100 MiBのJSONLファイルを開くか、最大5 MiBを貼り付けます。",
      "文字列、レベル、無効行で絞り込み、検査を実行します。",
      "物理行番号で元の行を表示、コピー、保存し、次へでページを切り替えます。",
    ],
  ][i];
  entry.faq = [
    [
      [
        "What limits apply to JSONL file inspection?",
        "Files are limited to 100 MiB, physical lines to 1 MiB, and total physical lines to 500,000. Paste limit is 5 MiB. A scan has a 60-second timeout. Gzip input requires decompression first.",
      ],
      [
        "Does this JSONL viewer follow changes to the file?",
        "It reads a selected file snapshot. Reopen an updated file to inspect later records. Clear and Cancel discard partial scan results.",
      ],
    ],
    [
      [
        "JSONL 文件检查有哪些限制？",
        "文件上限 100 MiB，每行上限 1 MiB，总计最多 50 万物理行；粘贴上限 5 MiB，扫描超时为 60 秒。gzip 文件需先解压。",
      ],
      [
        "JSONL 查看器会自动跟随文件更新吗？",
        "工具读取所选文件快照。查看更新后的日志需重新打开文件。清空或取消会丢弃未完成的扫描结果。",
      ],
    ],
    [
      [
        "JSONL検査の上限は？",
        "ファイル100 MiB、各行1 MiB、物理行50万行まで。貼付は5 MiB、検査は60秒までです。gzipは先に展開してください。",
      ],
      [
        "JSONLファイルの変更に追従しますか？",
        "選択したファイルのスナップショットを読みます。更新後は再度開いてください。クリアとキャンセルは部分結果を破棄します。",
      ],
    ],
  ][i];
});
logBook.localized[0].story = {
  heading: "Inspect valid and malformed neighbors",
  first:
    "The public sample contains four physical lines. Three are valid JSON values, and line four has a missing value. The summary reports three valid and one invalid record.",
  second:
    "Select Invalid lines only to isolate line four, or choose ERROR to locate the nested log.level record on line three. Selecting the first raw line preserves its 9007199254740993 identifier exactly.",
};
book.get("mcp-config-validator").next = "json-validator";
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
    const terms = [...r[9].split(","), ...(targets[r[0]]?.terms || []),
      ...(r[0] === "discord-timestamp" ? ["discord timestamp", "discord timestamp generator", "discord timestamp converter", "discord timestamp countdown"] : []),
    ];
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
    const guideTerms = {
      "url-encode-special-characters": ["url encode plus sign", "url encoding %20 vs +", "double url encoding %2520"],
      "unix-seconds-milliseconds": ["unix timestamp 10 vs 13 digits", "unix timestamp seconds or milliseconds", "epoch milliseconds to iso javascript"],
      "redirect-final-url": ["check 301 or 302 in chrome devtools", "redirect checker head vs get"],
    }[r[0]] || [];
    for (const term of guideTerms) keywords.set(term, path);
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
      [...r.slice(2, 5), ...guideTerms].join(" "),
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
    related.some((id) => !jwtGuideSlugs.has(id) && !developerGuides.some((guide) => guide.slug === id))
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
    (!(guide.family === "reference" && !guide.tool) &&
      !tools.some((t) => t[0] === guide.tool)) ||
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
    ["video-to-m3u8", "m3u-playlist-generator", "m3u8-player"].includes(guide.tool)
      ? "video"
      : guide.tool === "url-shortener"
        ? "encoding"
      : guide.family === "media" || guide.tool === "qr-code-decoder"
        ? "image"
        : guide.tool?.startsWith("jwt") ||
          guide.tool?.startsWith("sd-jwt") ||
          guide.family === "token" ||
          guide.tool === "mcp-config-validator"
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
sql.push(...declaudeSchema.map((q) => q + ";"));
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
const humanityArt = await sharp("public/declaude-humanity.webp")
  .resize(650, 630, { fit: "cover", position: "centre" })
  .toBuffer();
await sharp({
  create: { width: 1200, height: 630, channels: 3, background: "#101218" },
})
  .composite([
    { input: humanityArt, left: 550, top: 0 },
    {
      input: Buffer.from(fs.readFileSync("scripts/declaude-share.svg")),
      left: 0,
      top: 0,
    },
  ])
  .png()
  .toFile("dist/declaude-share-v1.png");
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
    "jsonl-viewer-worker": "src/jsonl-viewer-worker.js",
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
  ...declaudeSchema,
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
