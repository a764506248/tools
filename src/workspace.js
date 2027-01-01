import { developerToolIds } from "./developer-tool-config.js";
import { jwtSample, jwtExampleSlugs } from "./jwt-samples.js";
import { patternFromExamples } from "./regex-pattern.js";
import { convert } from "./convert.js";
const jwt =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9." +
  btoa('{"sub":"42","iat":1699990000,"exp":1700000000}').replaceAll("=", "") +
  ".demo";
const sampleURL = "https://example.org/docs?tag=a&tag=b";
export const samples = {
  "jwt-decoder": jwt,
  "jwt-expiry-checker": jwt,
  "url-encoder-decoder": "A+B & C 上海",
  "url-parser": sampleURL,
  "url-query-builder": "q=A+B C\nlang=en",
  "timestamp-converter": "1700000000",
  "word-counter": "Hello, 世界!",
  "regex-tester": "Order 182 and order 205",
  "duplicate-line-remover": "Paris\nTokyo\nParis",
  "json-escape-unescape": 'Hello "World"\nNext line',
  "yaml-to-json": "name: Ada\nactive: true",
  "csv-to-json": "sku,qty,city\n0007,2,Tokyo\n7,1,Paris",
  "xml-to-json": '<item id="12"><name>Ada</name></item>',
  "html-entity-encoder-decoder": "<p>Hello & welcome</p>",
  "color-converter": "#bbf554",
  "sha256-generator": "abc",
  "css-formatter-minifier": ".card{color:red;margin:4px 8px}",
  "redirect-checker": "https://binorytools.com/about",
  "m3u8-player": "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
  "uuid-generator": "",
  "binary-translator": "Hello",
  "binary-to-decimal": "1100100",
  "decimal-to-binary": "100",
  "hex-to-decimal": "FF",
  "decimal-to-hex": "255",
  "binary-to-text": "01001000 01101001",
  "text-to-binary": "Hi",
  "hex-to-binary": "A5",
  "octal-to-decimal": "377",
  "binary-calculator": "1010 + 0110",
  "case-converter": "user profile name",
  "diff-checker": "Hello, 世界!",
  "lorem-ipsum-generator": "",
  "sort-text": "banana\napple\ncherry",
  "px-to-rem": "16px 24px",
  "css-gradient-generator": "linear 90deg\n#f97316 0%, #8b5cf6 100%",
  "box-shadow-generator": "0 2px 4px rgba(0,0,0,0.2)",
  "ascii-table": "",
  "http-status-codes": "",
  "chmod-calculator": "755",
  "subnet-calculator": "192.168.1.10/24",
  "cidr-calculator": "192.168.1.0/25\n192.168.1.128/25",
  "xml-formatter": "<items><item id=\"1\"><name>Ada</name></item></items>",
  "sql-formatter": "select id, name from users where id = 1 order by name",
  "yaml-validator": "# Service settings\nservice:\n    name: api\n    active: true",
  "html-formatter": "<div class=\"card\">   <h1>Hello</h1>   <p>World<span>!</span></p> </div>",
  "html-minifier": "<div class=\"card\">   <h1>Hello</h1>   <!-- note --> <p>World</p> </div>",
  "javascript-beautifier": "function add(a,b){return a+b}const x={a:1,b:[1,2,3]};",
  "javascript-minifier": "function add(a, b) {\n  // sum two numbers\n  return a + b;\n}\nconst x = { a: 1, b: [1, 2, 3] };",
  "yaml-to-go": "name: Ada\nage: 36\nactive: true",
  "json-to-go": "{\"name\":\"Ada\",\"age\":36,\"active\":true,\"tags\":[\"a\",\"b\"]}",
  "markdown-html": "## Hello\n\n- one\n- two\n\n**bold** and `code`",
  "curl-converter": "curl -X POST https://api.example.org/items -H \"Content-Type: application/json\" -d '{\"name\":\"Ada\"}'",
  "toml-to-json": "title = \"TOML\"\n[owner]\nname = \"Ada\"\nactive = true",
  "compression-comparison": "The quick brown fox jumps over the lazy dog. The quick brown fox jumps over the lazy dog. The quick brown fox jumps over the lazy dog. The quick brown fox jumps over the lazy dog. ",
  "token-generator": "",
  "password-generator": "",
  "hmac-generator": "hello",
  "aes-encryption": "hello secret text",
  "jwt-generator": "{\"sub\":\"42\",\"exp\":1700000000}",
  "bcrypt-generator": "correct horse battery staple",
  "iam-policy-explainer": "{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Action\":[\"s3:GetObject\"],\"Resource\":\"arn:aws:s3:::bucket/*\"}]}",
  "meta-tag-generator": "title=My Page\ndescription=A short summary.\nurl=https://example.org/\nimage=https://example.org/cover.png",
  "gitignore-generator": "node, macos",
  "htaccess-generator": "https, spa",
  "llm-token-counter": "Hello world, \u4f60\u597d",
  "llm-cost-calculator": "input=1000\noutput=500",
  "context-window-checker": "Hello world",
  "jsonl-validator": "{\"a\":1}\n{\"a\":2}",
  "invisible-character-cleaner": "text\u200bhere",
  "hex-to-oklch": "#ff0000",
  "color-picker": "#ff8800",
  "color-contrast-checker": "#000000",
  "image-to-base64": "",
  "favicon-generator": "",
  "har-file-viewer": "{\"log\":{\"entries\":[{\"time\":12,\"request\":{\"method\":\"GET\",\"url\":\"https://example.org/\"},\"response\":{\"status\":200,\"content\":{\"size\":512}}}]}}",
  "cron-parser": "0 9 * * 1-5",
  "user-agent-parser": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  "cookie-parser": "session=abc123; Path=/; HttpOnly; SameSite=Lax",
  "meta-tag-previewer": "<html><head><title>My Page</title><meta name=\"description\" content=\"A short summary.\"><meta property=\"og:title\" content=\"My Page\"><meta name=\"twitter:card\" content=\"summary\"></head></html>",
  "jsonpath-tester": "[{\"name\":\"Ada\",\"id\":1},{\"name\":\"Lin\",\"id\":2}]",
  "webrtc-ice-test": "stun:stun.l.google.com:19302",
  "webrtc-leak-test": "",
};
export const sampleFor = (id) =>
  samples[id] ??
  (id.startsWith("json-")
    ? '[{"name":"Ada","id":1},{"name":"Lin","id":2}]'
    : "Hello, 世界!");
export function setup(el, t, $) {
  if (el.dataset.tool === "jsonl-viewer") {
    import("./jsonl-viewer-client.js").then(module => module.setup(el, t));
    return;
  }
  if (el.dataset.tool === "token-generator") {
    import("./token-client.js").then(module => module.setup(el, t));
    return;
  }
  if (el.dataset.tool === "diff-checker") {
    import("./text-diff-client.js").then((module) => module.setup(el, t));
    return;
  }
  if (el.dataset.tool === "discord-timestamp") {
    import("./discord-time-client.js").then((module) => module.setup(el, t));
    return;
  }
  if (developerToolIds.has(el.dataset.tool)) {
    import("./developer-client.js").then(module => module.setup(el, t));
    return;
  }
  const id = el.dataset.tool;
  const decimalToHex = id === "decimal-to-hex";
  const videoToHls = id === "video-to-m3u8";
  const manual = [
    "m3u8-player",
    "redirect-checker",
    "webrtc-ice-test",
    "webrtc-leak-test",
  ].includes(id);
  const file = [
    "qr-code-decoder",
    "image-compressor",
    "photo-collage-maker",
    "video-to-m3u8",
    "favicon-generator",
    "image-to-base64",
    "png-to-jpg",
    "jpg-to-png",
    "webp-to-png",
    "svg-to-png",
    "heic-to-jpg",
    "mov-to-mp4",
    "mkv-to-mp4",
    "webm-to-mp4",
    "mp4-to-webm",
    "video-to-gif",
    "gif-to-mp4",
    "video-compressor",
    "video-trimmer",
  ].includes(id);
  const media = [
    "image-compressor",
    "photo-collage-maker",
    "video-to-m3u8",
    "m3u8-player",
    "favicon-generator",
    "png-to-jpg",
    "jpg-to-png",
    "webp-to-png",
    "svg-to-png",
    "heic-to-jpg",
    "mov-to-mp4",
    "mkv-to-mp4",
    "webm-to-mp4",
    "mp4-to-webm",
    "video-to-gif",
    "gif-to-mp4",
    "video-compressor",
    "video-trimmer",
  ].includes(id);
  const optional = [
      "ascii-table",
      "http-status-codes",
      "lorem-ipsum-generator",
    "token-generator",
    "password-generator",
    ].includes(id),
    hasExtra = [
      "json-diff",
      "hmac-generator",
      "aes-encryption",
      "jwt-generator",
      "bcrypt-generator",
      "color-contrast-checker",
      "jsonpath-tester",
      "video-trimmer",
    ].includes(id),
    requiresExtra = [
      "json-diff",
      "hmac-generator",
      "aes-encryption",
      "jwt-generator",
      "color-contrast-checker",
      "jsonpath-tester",
      "video-trimmer",
    ].includes(id);
  const uuid = id === "uuid-generator",
    dual = [
      "url-encoder-decoder",
      "base64-encoder-decoder",
      "base64url",
      "html-entity-encoder-decoder",
      "json-escape-unescape",
      "css-formatter-minifier",
    ].includes(id);
  const css = id === "css-formatter-minifier";
  const extraLabel =
    id === "json-diff"
      ? "JSON B"
      : id === "color-contrast-checker"
        ? t("Background colour (opaque)", "背景色（不透明）", "背景色（不透明）")
        : id === "hmac-generator" || id === "jwt-generator"
          ? t("Secret key", "密钥", "秘密鍵")
          : id === "aes-encryption"
            ? t("Password", "口令", "パスワード")
            : id === "bcrypt-generator"
              ? t("Hash to verify (optional)", "要验证的哈希（可省略）", "照合するハッシュ（任意）")
              : id === "jsonpath-tester"
                ? "JSONPath"
                : id === "video-trimmer"
                  ? t("Start and end (00:00:00 00:00:03)", "开始和结束时间（00:00:00 00:00:03）", "開始と終了（00:00:00 00:00:03）")
                  : t("Text B", "第二段文本", "2番目のテキスト");
  const button = (key, label) =>
    '<button id="' + key + '">' + label + "</button>";
  const option = (k, label) =>
    '<option value="' + k + '">' + label + "</option>";
  const number = (name, val, max, min = 1) =>
    "<label>" +
    name +
    ' <input type="number" id="n" required min="' +
    min +
    '" value="' +
    val +
    '" max="' +
    max +
    '"></label>';
  let options = "";
  if (dual)
    options =
      '<select id="mode" aria-label="' +
      t("Mode", "模式", "モード") +
      '">' +
      option(
        "encode",
        css ? t("Format", "格式化", "整形") : t("Encode", "编码", "エンコード"),
      ) +
      option(
        "decode",
        css ? t("Minify", "压缩", "圧縮") : t("Decode", "解码", "デコード"),
      ) +
      "</select>";
  if (id === "redirect-checker")
    options = '<label>' + t("Request method", "请求方式", "リクエスト方法") +
      ' <select id="mode"><option value="head">HEAD</option><option value="get">GET</option></select></label>';
  if (id === "timestamp-converter")
    options =
      '<select id="mode" aria-label="' + t("Input unit", "输入单位", "入力単位") + '">' +
      option("auto", t("Auto", "自动", "自動")) +
      option("seconds", t("Seconds", "秒", "秒")) +
      option("ms", t("Milliseconds", "毫秒", "ミリ秒")) +
      "</select>";
  if (id === "regex-tester")
    options = `<label>${t("JavaScript pattern", "JavaScript 表达式", "JavaScript パターン")} <input id="extra" value="[0-9]+" maxlength="4000" spellcheck="false"></label>
      <label>${t("Flags", "标志", "フラグ")} <input id="regex-flags" value="gu" maxlength="8" spellcheck="false" size="8"></label>`;
  if (uuid) options = number(t("Count", "数量", "個数"), 5, 100);
  if (id === "case-converter")
    options =
      '<select id="mode" aria-label="' +
      t("Style", "命名规范", "表記") +
      '">' +
      [
        ["camel", "camelCase"],
        ["heading", t("English Title Case", "英文标题大小写", "英語タイトルケース")],
        ["pascal", "PascalCase"],
        ["snake", "snake_case"],
        ["kebab", "kebab-case"],
        ["constant", "CONSTANT_CASE"],
        ["title", t("Capitalize Every Word", "每个单词首字母大写", "各単語の先頭を大文字にする")],
        ["sentence", "Sentence case"],
        ["lower", "lowercase"],
        ["upper", "UPPERCASE"],
      ]
        .map(([k, label]) => option(k, label))
        .join("") +
      "</select>";
  if (id === "yaml-validator")
    options =
      '<select id="mode" aria-label="' +
      t("YAML action", "YAML 操作", "YAML の操作") +
      '">' +
      option("format", t("Format YAML", "格式化 YAML", "YAML を整形")) +
      option("validate", t("Validate and preview JSON", "校验并预览 JSON", "検証して JSON をプレビュー")) +
      "</select>";
  if (id === "sort-text")
    options =
      '<select id="mode" aria-label="' +
      t("Order", "排序方式", "並び順") +
      '">' +
      [
        ["asc", "A → Z"],
        ["desc", "Z → A"],
        ["numeric", t("Numeric", "按数字", "数値順")],
        ["length", t("By length", "按长度", "長さ順")],
      ]
        .map(([k, label]) => option(k, label))
        .join("") +
      "</select>";
  if (id === "px-to-rem")
    options =
      '<select id="mode" aria-label="' +
      t("Direction", "转换方向", "変換方向") +
      '">' +
      option("px", "px → rem") +
      option("rem", "rem → px") +
      "</select>" +
      number(t("Base font size", "基准字号", "基準フォントサイズ"), 16, 96);
  if (id === "lorem-ipsum-generator")
    options = number(t("Paragraphs", "段落数", "段落数"), 3, 20);
  if (id === "sql-formatter")
    options =
      '<select id="mode" aria-label="' +
      t("Dialect", "SQL 方言", "方言") +
      '">' +
      ["sql", "mysql", "postgresql", "sqlite", "plsql", "tsql", "bigquery"]
        .map((k) => option(k, k))
        .join("") +
      "</select>";
  if (id === "curl-converter")
    options =
      '<select id="mode" aria-label="' +
      t("Target", "目标语言", "出力言語") +
      '">' +
      option("fetch", "JavaScript fetch") +
      option("python", "Python requests") +
      "</select>";
  if (id === "password-generator")
    options =
      number(t("Length", "长度", "長さ"), 20, 64) +
      '<select id="mode" aria-label="' +
      t("Symbols", "符号", "記号") +
      '">' +
      option("symbols", t("With symbols", "包含符号", "記号あり")) +
      option("letters", t("Letters and digits", "仅字母数字", "英数字のみ")) +
      "</select>";
  if (id === "hmac-generator")
    options =
      '<select id="mode" aria-label="' +
      t("Hash", "摘要算法", "ハッシュ") +
      '">' +
      ["SHA-256", "SHA-1", "SHA-384", "SHA-512"]
        .map((k) => option(k, k))
        .join("") +
      "</select>";
  if (id === "aes-encryption")
    options =
      '<select id="mode" aria-label="' +
      t("Mode", "模式", "モード") +
      '">' +
      option("encrypt", t("Encrypt", "加密", "暗号化")) +
      option("decrypt", t("Decrypt", "解密", "復号")) +
      "</select>";
  if (id === "bcrypt-generator")
    options = number(t("Rounds", "轮数", "ラウンド"), 10, 12, 4);
  if (id === "photo-collage-maker")
    options = number(t("Columns", "列数", "列数"), 2, 16);
  if (id === "json-to-csv")
    options = '<label>' + t("Nested objects", "嵌套对象", "入れ子のオブジェクト") + '<select id="mode">' +
      option("preserve", t("Keep JSON cells", "保留为 JSON 单元格", "JSON セルを保持")) +
      option("flatten", t("Flatten with JSON Pointer headers", "按 JSON Pointer 展开列", "JSON Pointer の列に展開")) + '</select></label>';
  if (id === "image-compressor")
    options =
      number(t("Max width", "最大宽度", "最大幅"), 1280, 4096) +
      '<select id="mode" aria-label="Format">' +
      ["webp", "jpeg", "png"].map((k) => option(k, k.toUpperCase())).join("") +
      "</select><label>" +
      t("Quality", "质量", "品質") +
      '<input id="quality" type="range" min="1" max="100" value="78"><output id="quality-value" for="quality">78</output></label>' +
      '<span id="png-quality-note" hidden>' +
      t(
        "PNG quality below 100 reduces colors and can alter pixels. Quality 100 skips color reduction.",
        "PNG 质量低于 100 时会减少颜色，可能改变像素。质量 100 跳过减色。",
        "PNG は品質100未満で減色し、画素が変わる場合があります。品質100は減色を行いません。",
      ) +
      '</span>';
  if (videoToHls)
    options =
      '<label>' +
      t("Target segment duration", "目标分片时长", "目標セグメント長") +
      '<select id="n">' +
      [2, 4, 6, 10]
        .map((seconds) => `<option value="${seconds}"${seconds === 6 ? " selected" : ""}>${seconds} s</option>`)
        .join("") +
      '</select></label>';
  const copy = t("Copy", "复制", "コピー"),
    download = t("Download", "下载", "保存"),
    clear = t("Clear", "清空", "クリア"),
    run = uuid
      ? t("Regenerate", "重新生成", "再生成")
      : id === "m3u8-player"
        ? t("Play", "播放", "再生")
        : ["webrtc-ice-test", "webrtc-leak-test"].includes(id)
          ? t("Test", "测试", "テスト")
          : t("Check redirect", "检查跳转", "転送を確認");
  if (manual || uuid)
    options += `<button class="primary" id="run">${run} →</button>`;
  const input = id === "color-contrast-checker"
    ? t("Text colour", "文字颜色", "文字色")
    : t("Input", "输入", "入力"),
    output = manual
      ? t("Output", "输出", "出力")
      : t("Live output", "实时输出", "リアルタイム出力");
  const jpgToPng = id === "jpg-to-png";
  const csvInput = id === "csv-to-json";
  if (jpgToPng)
    options = `<label>${t("Canvas", "画布", "キャンバス")} <select id="mode">
      ${option("original", t("Original size", "原始尺寸", "元のサイズ"))}
      ${option("square", t("Square with transparent padding", "透明补边为正方形", "透明な余白で正方形にする"))}
    </select></label>
    <span id="square-help" class="work-hint" hidden>${t("Center each image without cropping or scaling. Longest side up to 4096 px.", "每张图按长边居中补齐，不裁剪、不缩放。长边最多 4096 像素。", "各画像を切り抜きや拡大縮小なしで中央に配置。長辺は最大 4096 px です。")}</span>`;
  if (csvInput)
    options = `<label>${t("Mode", "模式", "モード")} <select id="mode">
      ${option("convert", t("CSV to JSON", "CSV 转 JSON", "CSV から JSON"))}
      ${option("repeat-csv", t("Repeat rows by quantity → CSV", "按数量展开行 → CSV", "数量で行を展開 → CSV"))}
      ${option("repeat-json", t("Repeat rows by quantity → JSON", "按数量展开行 → JSON", "数量で行を展開 → JSON"))}
    </select></label>
    <label id="quantity-label" hidden>${t("Quantity column", "数量列", "数量列")} <select id="quantity"></select></label>
    <button type="button" id="open-csv">${t("Open CSV", "打开 CSV", "CSV を開く")}</button>
    <input type="file" id="csv-file" accept=".csv,.tsv,text/csv,text/tab-separated-values" hidden>
    <span id="quantity-help" class="work-hint" hidden>${t("One row per unit, up to 10,000 rows. Zero skips a row. Only the quantity changes to 1. Order totals are copied, so do not sum them again.", "每件一行，最多展开 10,000 行。跳过零数量，仅将数量改为 1。订单总价会原样复制，请勿重复求和。", "1 個につき 1 行、最大 10,000 行。数量 0 は除外し、数量だけを 1 に変更します。注文合計は繰り返されるため再集計しないでください。")}</span>`;
  const multipleFiles = jpgToPng || id === "photo-collage-maker";
  const fileText = jpgToPng
    ? t(
        "Choose up to 16 JPG, PNG or WebP images",
        "拖放或选择最多 16 张 JPG、PNG 或 WebP",
        "JPG・PNG・WebP を最大 16 枚選択",
      )
    : videoToHls
      ? t("Drop a video or choose a file", "拖入或选择视频", "動画をドロップまたは選択")
      : t(
          "Drop a file, paste or browse",
          "拖放、粘贴或选择文件",
          "ドロップ、貼り付け、またはファイルを選択",
        );
  const streamHint = id === "m3u8-player"
    ? '<p class="work-hint">' + t("Paste a direct HTTPS HLS playlist URL, or load the public sample.", "粘贴 HTTPS HLS 播放列表直链，或填入公开示例。", "HTTPS の HLS プレイリスト URL を入力するか、公開サンプルを使います。") + '</p>'
    : "";
  const hlsFileHint = videoToHls
    ? `<p class="work-hint" id="hls-file-hint">${t(
        "Start with an MP4 with H.264 video and AAC audio. Packaging starts when you select a file.",
        "建议选择 H.264 视频、AAC 音频的 MP4，选中文件后会自动开始打包。",
        "H.264 映像と AAC 音声の MP4 が推奨です。ファイルを選ぶとパッケージ化が始まります。",
      )}</p>`
    : "";
  const hlsOutputHint = videoToHls
    ? `<div class="hls-output-hint"><p class="work-hint">${t(
        "The ZIP contains index.m3u8 and .ts segments. Host the extracted files together.",
        "ZIP 包含 index.m3u8 和 .ts 分片。解压后请将它们放在服务器的同一个目录。",
        "ZIP には index.m3u8 と .ts セグメントが入ります。展開したファイルを同じディレクトリで公開してください。",
      )}</p><a href="../m3u8-player/">${t("Test a hosted playlist in M3U8 Player", "用 M3U8 播放器验证已发布的列表", "公開したプレイリストを M3U8 プレーヤーで確認")}</a></div>`
    : "";
  const regexGenerator = id === "regex-tester" ? `<details class="notes">
    <summary>${t("Regex generator from examples", "从示例生成正则", "例から正規表現を生成")}</summary>
    <p class="work-hint">${t("Enter one allowed value per line. Choose exact matches for a fixed list, or allow any digits of the same length in IDs. Test acceptable and rejected values below.", "每行输入一个允许值。可精确匹配列表，也可让编号中的数字按位数匹配。生成后请测试应通过与应拒绝的内容。", "許可する値を1行に1件入力します。完全一致か、識別子の数字を同じ桁数で許可する方法を選びます。生成後に一致・不一致の両方を試してください。")}</p>
    <label for="regex-examples">${t("Matching examples", "匹配示例", "一致する例")}</label>
    <textarea id="regex-examples" spellcheck="false">ORD-123
ORD-456</textarea>
    <div class="row">
      <label><input type="checkbox" id="regex-digits"> ${t("Generalize digit runs", "按位数泛化数字", "数字を同じ桁数で一般化")}</label>
      <button type="button" id="generate-regex">${t("Generate pattern", "生成表达式", "パターンを生成")}</button>
      <button type="button" id="copy-pattern">${t("Copy pattern", "复制表达式", "パターンをコピー")}</button>
    </div>
  </details>` : "";
  if (!el.hasChildNodes())
    el.innerHTML = `${options ? `<div class="options">${options}</div>` : ""}<div class="panes">
 <div><div class="bar"><strong>${input}</strong><div class="row">${file || uuid ? "" : button("sample", t("Use sample", "填入示例", "サンプル"))}${button("clear", clear)}</div></div>
 ${streamHint}${hlsFileHint}${file ? `<label class="drop"><span>${fileText}</span><input id="files" type="file" accept="${["video-to-m3u8", "mov-to-mp4", "mkv-to-mp4", "webm-to-mp4", "mp4-to-webm", "video-to-gif", "gif-to-mp4", "video-compressor", "video-trimmer"].includes(id) ? "video/*,image/gif" : "image/*"}" ${multipleFiles ? "multiple" : ""}></label>` : uuid ? '<div class="preview">UUID v4</div>' : `<textarea spellcheck="false" id="input" aria-label="${input}"></textarea>`}
 ${hasExtra ? '<div class="bar"><strong>' + extraLabel + '</strong></div><textarea id="extra" aria-label="' + extraLabel + '"></textarea>' : ""}</div>
 <div><div class="bar"><strong class="${manual ? "" : "live"}">${output}</strong><div class="row">${media ? "" : button("copy", copy)}${id === "m3u8-player" ? "" : button("download", download)}</div></div>
 ${id === "qr-code-decoder" ? '<div id="qr-links" class="work-hint" aria-live="polite"></div>' : ""}${hlsOutputHint}${media ? '<div class="preview" id="preview"></div>' : `<textarea id="output" aria-label="${output}" readonly></textarea>`}</div></div>
 <div class="row"><span role="status"></span></div>${regexGenerator}`;
  const status = el.querySelector("[role=status]"),
    src = $("#input"),
    dest = $("#output"),
    preview = $("#preview"),
    action = $("#run"),
    reverse = $("#reverse"),
    mode = $("#mode"),
    extra = $("#extra"),
    param = $("#n");
  const resultButtons = el.querySelectorAll("#download,#copy,#reverse");
  const message = (s, err = false) => {
    status.textContent = s;
    status.classList.toggle("error", err);
  };
  let files = [],
    blobURL,
    player,
    timer,
    job,
    filename = id === "json-to-csv" ? "output.csv" : "output.txt",
    revision = 0;

  function clearResult() {
    if (dest) dest.value = "";
    $("#qr-links")?.replaceChildren();
    const video = preview?.querySelector("video");
    if (video) {
      video.oncanplay = video.onplaying = video.onwaiting = video.onerror = null;
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    if (preview) preview.replaceChildren();
    if (blobURL) URL.revokeObjectURL(blobURL);
    blobURL = null;
  }

  // Invalidate even while debouncing or composing. Old jobs must never
  // publish a result after another edit, file choice or Clear.
  function reset() {
    revision++;
    clearTimeout(timer);
    job?.abort();
    job = null;
    player?.destroy();
    player = null;
    clearResult();
    for (const b of resultButtons) b.disabled = true;
    if (action) action.disabled = false;
    el.setAttribute("aria-busy", "false");
    message("");
  }

  function update(event) {
    reset();
    if (jpgToPng) {
      $("#square-help").hidden = mode.value !== "square";
      preview.classList.toggle("square-preview", mode.value === "square");
    }
    if (csvInput) {
      $("#quantity-label").hidden = $("#quantity-help").hidden = mode.value === "convert";
      filename = mode.value === "repeat-csv" ? "expanded.csv"
        : mode.value === "repeat-json" ? "expanded.json" : "output.json";
      if (!src.value) $("#quantity").replaceChildren();
    }
    if (
      event?.isComposing ||
      manual ||
      (file && !files.length) ||
      (src && !src.value && !optional) ||
      (requiresExtra && !extra.value) ||
      (param && !param.validity.valid)
    )
      return;
    const heavy =
      file ||
      id === "regex-tester" ||
      src?.value.length > 50000 ||
      extra?.value.length > 50000;
    const delay = !event ? 0 : heavy ? 180 : id.startsWith("json-") ? 100 : 0;
    if (delay) timer = setTimeout(execute, delay);
    else execute();
  }

  async function sample() {
    reset();
    const current = revision;
    const example =
      id === "redirect-checker"
        ? location.origin + "/about"
        : id === "case-converter" && mode?.value === "heading"
          ? "a guide to local tools: getting started"
          : sampleFor(id);
    src.value = src.defaultValue || example;
    if (hasExtra)
      extra.value =
        id === "json-diff"
          ? '[{"name":"Ada","id":3}]'
            : id === "hmac-generator" || id === "jwt-generator"
              ? "my-secret-key"
              : id === "aes-encryption"
                ? "my-password"
                : id === "bcrypt-generator"
                  ? ""
                  : id === "jsonpath-tester"
                    ? "$[*].name"
                    : id === "video-trimmer"
                      ? "00:00:00 00:00:03"
                      : "#ffffff";
    if (mode?.value === "decode" && dual && !css) {
      try {
        const encoded = await convert(id, src.value, {
          scope: $("#scope")?.value,
        });
        if (current !== revision) return;
        src.value = encoded;
      } catch (e) {
        if (current === revision) message(e.message, true);
        return;
      }
    }
    update();
  }
  if ($("#sample")) $("#sample").onclick = sample;
  for (const example of el.querySelectorAll("[data-radix-example]")) {
    example.onclick = () => {
      src.value = example.dataset.radixExample;
      update();
    };
    example.disabled = false;
  }
  $("#clear").onclick = () => {
    if (src) src.value = "";
    if (csvInput) $("#quantity").replaceChildren();
    if (extra && hasExtra) extra.value = "";
    if (file) {
      files = [];
      $("#files").value = "";
      $(".drop span").textContent = fileText;
      $(".drop img")?.remove();
    }
    reset();
    src?.focus();
  };
  if (csvInput) {
    const upload = $("#csv-file");
    $("#open-csv").onclick = () => upload.click();
    upload.onchange = async () => {
      const input = upload.files[0];
      if (!input) return;
      upload.value = "";
      reset();
      const current = revision;
      try {
        if (input.size > 5 * 1024 * 1024)
          throw Error(t("Choose a file up to 5 MB.", "请选择不超过 5 MB 的文件。", "5 MB 以下のファイルを選択してください。"));
        let text;
        try {
          text = new TextDecoder("utf-8", { fatal: true }).decode(await input.arrayBuffer());
        } catch {
          throw Error(t("Save the CSV as UTF-8 and try again.", "请另存为 UTF-8 CSV 后重试。", "UTF-8 の CSV として保存し直してください。"));
        }
        if (current !== revision) return;
        src.value = text;
        $("#quantity").replaceChildren();
        update();
      } catch (error) {
        if (current === revision) message(error.message, true);
      }
    };
  }
  if (decimalToHex) $("#clear").disabled = false;
  if (id === "image-compressor") {
    const updateQuality = () => {
      $("#quality-value").textContent = $("#quality").value;
      $("#png-quality-note").hidden = mode.value !== "png";
    };
    mode.addEventListener("input", updateQuality);
    $("#quality").addEventListener("input", updateQuality);
    updateQuality();
  }
  for (const control of el.querySelectorAll(
    "#input,select,#extra,#quality,#n,#regex-flags",
  )) {
    control.addEventListener("input", update);
    control.addEventListener("compositionend", update);
  }
  if (id === "regex-tester") {
    $("#copy-pattern").onclick = async () => {
      try {
        await navigator.clipboard.writeText(extra.value);
        message(t("Pattern copied", "已复制表达式", "パターンをコピーしました"));
      } catch {
        extra.select();
      }
    };
    $("#generate-regex").onclick = () => {
      try {
        extra.value = patternFromExamples($("#regex-examples").value, $("#regex-digits").checked);
        $("#regex-flags").value = "u";
        update();
      } catch {
        message(t("Enter 1–30 example lines, up to 80 characters each.", "请输入 1–30 行示例，每行最多 80 字符。", "1～30行、各80文字以内の例を入力してください。"), true);
      }
    };
  }
  if (file) {
    const area = $(".drop");
    if (jpgToPng) $("#files").accept = "image/jpeg,image/png,image/webp";
    if (videoToHls) $("#files").setAttribute("aria-describedby", "hls-file-hint");
    const read = (selected) => {
      files = [...selected];
      area.querySelector("span").textContent =
        files.map((f) => f.name).join(", ") || fileText;
      area.querySelector("img")?.remove();
      if (files[0]?.type.startsWith("image/")) {
        const img = new Image();
        img.onload = img.onerror = () => URL.revokeObjectURL(img.src);
        img.src = URL.createObjectURL(files[0]);
        area.append(img);
      }
      update();
    };
    $("#files").onchange = (e) => {
      read(e.target.files);
      e.target.value = "";
    };
    area.ondragover = (e) => {
      e.preventDefault();
      area.classList.add("drag");
    };
    area.ondragleave = () => area.classList.remove("drag");
    area.ondrop = (e) => {
      e.preventDefault();
      area.classList.remove("drag");
      read(e.dataTransfer.files);
    };
    document.addEventListener("paste", (e) => {
      if (e.clipboardData.files.length) read(e.clipboardData.files);
    });
  }
  if ($("#copy"))
    $("#copy").onclick = async () => {
      try {
        await navigator.clipboard.writeText(dest.value);
        message(t("Copied", "已复制", "コピーしました"));
      } catch {
        dest.select();
        message(
          t(
            "Press Ctrl/Cmd + C",
            "按 Ctrl/Cmd + C 复制",
            "Ctrl/Cmd + C でコピー",
          ),
        );
      }
    };
  if ($("#download"))
    $("#download").onclick = () => {
      if (!blobURL && !dest?.value) return;
      const a = document.createElement("a");
      a.href =
        blobURL ||
        URL.createObjectURL(new Blob([dest.value], { type: filename.endsWith(".csv") ? "text/csv;charset=utf-8" : "text/plain" }));
      a.download = id === "yaml-validator" && mode?.value === "format"
        ? "formatted.yaml"
        : filename;
      a.click();
      if (!blobURL) setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    };
  async function execute() {
    if (action) action.disabled = true;
    const current = revision;
    job = new AbortController();
    el.setAttribute("aria-busy", "true");
    let hasProgress = false;
    const waiting = setTimeout(() => {
      if (!hasProgress && current === revision) message(t("Working…", "处理中…", "処理中…"));
    }, 200);
    let warning = "", summary = "";
    const s = src?.value || "",
      o = {
        signal: job.signal,
        onWarning: (value) => {
          warning = value;
        },
        onProgress: (value) => {
          hasProgress = true;
          if (current === revision) message(value);
        },
        n: param?.value,
        mode: mode?.value,
        scope: $("#scope")?.value,
        regexFlags: $("#regex-flags")?.value,
        extra: extra?.value,
        quality: Number($("#quality")?.value) / 100,
      };
    try {
      if (csvInput && mode.value !== "convert") {
        const column = $("#quantity");
        o.quantity = column.value;
        o.previousHeaders = Array.from(column.options, opt => opt.value).slice(1);
        o.onColumns = (headers, selected) => {
          if (current !== revision) return;
          column.replaceChildren(new Option(t("Choose column", "选择列", "列を選択"), ""),
            ...headers.map(name => new Option(name, name)));
          column.value = selected;
        };
        o.onSummary = value => { summary = value; };
      }
      if (file || media) {
        const { processMedia } = await import("./media.js");
        if (current !== revision) return;
        const res = await processMedia(id, s, o, files, t);
        if (current !== revision) {
          res.player?.destroy();
          return;
        }
        if (dest) dest.value = res.text;
        if (id === "qr-code-decoder") {
          const links = $("#qr-links");
          if (!res.urls.length)
            links.textContent = t(
              "Decoded text contains no HTTP(S) URL.",
              "已识别文字，其中没有 HTTP(S) 网址。",
              "読み取り結果に HTTP(S) URL はありません。",
            );
          for (const url of res.urls) {
            const link = document.createElement("a");
            link.href = url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent =
              t("Review before opening · ", "打开前核对 · ", "開く前に確認 · ") + url;
            links.append(link, document.createElement("br"));
          }
        }
        if (res.blob) {
          filename = res.name;
          blobURL = URL.createObjectURL(res.blob);
          if (res.blob.type.startsWith("image/")) {
            const img = new Image();
            img.src = blobURL;
            preview.append(img);
          } else if (res.blob.type.startsWith("video/")) {
            const video = document.createElement("video");
            video.controls = true;
            video.src = blobURL;
            preview.append(video);
          }
          if (id === "image-compressor") {
            const before = files[0].size;
            const after = res.blob.size;
            const percent = (Math.abs(before - after) / before * 100).toFixed(1);
            let change = t("Same size", "体积相同", "同じサイズ");
            if (res.original) {
              change = t(
                "The encoded file is no smaller. Original file kept.",
                "重新编码未减小体积，保留原文件。",
                "再エンコードで小さくならなかったため、元のファイルを保持しました。",
              );
            } else if (after < before) {
              change = t("Reduced by ", "减少 ", "削減 ") + percent + "%";
            } else if (after > before) {
              change = t("Increased by ", "增加 ", "増加 ") + percent + "%" + t(
                ". Lower quality or dimensions for a smaller file.",
                "，可降低质量或尺寸以缩小文件。",
                "。品質やサイズを下げると小さくできます。",
              );
            }
            preview.append(
              filename + " · " + t("Original ", "原图 ", "元画像 ") +
              before.toLocaleString() + " B → " + t("Output ", "输出 ", "出力 ") +
              after.toLocaleString() + " B · " + change,
            );
          } else {
            preview.append(
              filename + " · " + Math.ceil(res.blob.size / 1024) + " KB" + (res.summary ? " · " + res.summary : ""),
            );
          }
        }
        if (res.video) {
          const { video } = res;
          player = res.player;
          let failed = false;
          const streamStatus = (value) => {
            if (!failed && current === revision) message(value);
          };
          video.oncanplay = () => {
            if (video.paused)
              streamStatus(t("Ready. Press play in the video controls.", "已就绪，请点播放器内的播放按钮。", "再生できます。プレーヤーの再生ボタンを押してください。"));
          };
          video.onplaying = () => streamStatus(t("Playing", "播放中", "再生中"));
          video.onwaiting = () => streamStatus(t("Buffering…", "正在缓冲…", "バッファリング中…"));
          video.onerror = () => {
            if (current !== revision) return;
            failed = true;
            const detail = video.dataset.hlsError || {
              2: t("Network error", "网络错误", "ネットワークエラー"),
              3: t("Media decoding error", "媒体解码错误", "メディアのデコードエラー"),
              4: t("Check the playlist address and media format", "请核对播放列表地址和媒体格式", "プレイリストの URL とメディア形式を確認してください"),
            }[video.error?.code];
            message(t("Cannot load stream", "无法播放该视频流", "再生できません") + (detail ? " · " + detail : ""), true);
          };
          message(t("Loading playlist…", "正在加载播放列表…", "プレイリストを読み込み中…"));
          preview.append(video);
          res.start();
          video.play().catch(() => {});
          return;
        }
      } else {
        const value = await convert(id, s, o, t);
        if (current !== revision) return;
        dest.value = value;
      }
      if (!decimalToHex) {
        message(
          dest
            ? (summary ? summary + " · " : "") + new TextEncoder().encode(dest.value).length + " B" +
                (warning ? " · " + warning : "")
            : t("Done", "完成", "完了"),
        );
      }
    } catch (e) {
      if (current === revision)
        message(
          decimalToHex && e.message === "base 10"
            ? t("Enter a whole number, such as 255 or -42.", "请输入整数，例如 255 或 -42。", "255 や -42 のような整数を入力してください。")
            : t("Check input", "请检查输入", "入力を確認") + " · " + e.message,
          true,
        );
    } finally {
      clearTimeout(waiting);
      if (current === revision) {
        job = null;
        el.setAttribute("aria-busy", "false");
        if (action) action.disabled = false;
        for (const b of resultButtons) b.disabled = !(dest?.value || blobURL);
      }
    }
  }
  if (reverse)
    reverse.onclick = () => {
      if (!dest.value) return;
      src.value = dest.value;
      mode.value = mode.value === "encode" ? "decode" : "encode";
      update();
    };
  if (action)
    action.onclick = () => {
      if (uuid) return update();
      reset();
      execute();
    };
  el.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || !(e.ctrlKey || e.metaKey) || e.isComposing) return;
    e.preventDefault();
    if (action) action.click();
    else update();
  });
  const jwtExample = location.hash.match(/^#jwt-example=([a-z0-9-]+)$/)?.[1];
  if (id === "jwt-decoder" && jwtExampleSlugs.has(jwtExample))
    src.value = src.defaultValue = jwtSample;
  if (src && !src.defaultValue) sample();
  else update();
  const caseId = location.hash.match(/^#case=([a-z0-9-]+)$/)?.[1];
  if (caseId) import("./developer-cases.js").then(({ developerCases }) => {
    const example = developerCases[caseId];
    if (!example || !src) return;
    reset(); src.value = example.source;
    if (extra && example.extra !== undefined) extra.value = example.extra;
    if (mode && example.mode) mode.value = example.mode;
    el.dataset.caseReady = caseId;
    update();
  });
}
