import { mediaGuideDetails } from "./media-guides.js";
import { urlId, jsonId } from "./featured.js";
export const targets = {
  "m3u-playlist-generator": {
    title: "Video to M3U Converter – Generate a Video URL Playlist",
    description: "Create an M3U playlist from direct MP4 and video URLs. Preserve URL order and query strings, then copy or download the playlist locally.",
    terms: ["video to m3u converter", "mp4 to m3u", "m3u playlist generator"],
    related: ["video-to-m3u8", "m3u8-player", "url-parser"],
    example: ["Keep video URLs in order", "https://example.org/lesson-1.mp4\nhttps://example.org/lesson-2.mp4?version=2", "The result starts with #EXTM3U, followed by two EXTINF records and their original media URLs. The download references files on their existing hosts."],
  },
  "token-generator": {
    heading: "Random Token Generator",
    example: [
      "Check a batch before importing",
      "Bytes per token: 32\nEncoding: Base64URL\nQuantity: 10\nExpected: 10 lines, each 43 characters",
      "Generate the batch, check the line count, and download tokens.txt. The export ends with a newline. Keep account provisioning in the receiving application.",
    ],
    title: "Random Token Generator – Hex, Base64 & Base64URL",
    description: "Generate random tokens locally with Web Crypto. Choose bytes, Hex, Base64 or Base64URL, create up to 100 tokens, then copy or download a text file.",
    terms: ["token generator", "token generator online", "token creator online", "free token generator online", "random token generator", "random hex token generator", "base64url token generator", "url safe token generator", "bulk random token generator"],
    related: ["base64url", "password-generator", "hmac-generator"],
  },
  [urlId]: {
    title: "URL Encoder & Decoder Online – Percent Encoding",
    description:
      "Encode a URL component, form value or full URL. Decode percent escapes, compare %20 and + for spaces, and test UTF-8 text in your browser.",
    terms: [
      "url encoder online",
      "url decoder",
      "url encoder decoder",
      "percent encoding",
      "encode url parameter",
      "url encode spaces as %20",
      "encode plus sign in url",
      "utf-8 url encoder",
      "rfc 3986 encoder",
      "encode full url",
    ],
    related: [
      "url-query-builder",
      "url-parser",
      "base64url",
      "html-entity-encoder-decoder",
    ],
  },
  [jsonId]: {
    heading: "JSON Formatter & Validator",
    title: "JSON Formatter & Validator Online",
    description:
      "Beautify and validate JSON online. Find syntax errors by line and column, minify JSON and preserve large integers.",
    metaKeywords:
      "JSON Formatter, Format JSON, JSON Validator, Pretty Print JSON, JSON Beautifier, Validate JSON",
    terms: [
      "json formatter",
      "format json",
      "json formater",
      "jsonformatter",
      "json-formatter",
      "json formatter online",
      "online json formatter",
      "json beautifier",
      "format json online",
      "pretty print json",
      "pretty print json with tabs",
      "json formatter and validator",
      "json formatter & validator",
      "json pretty printer",
      "beautify json",
      "debug json",
      "json format",
      "format json file online",
      "format json without losing precision",
    ],
    related: [
      "json-viewer",
      "json-validator",
      "json-to-typescript",
      "json-to-zod",
      "json-to-json-schema",
    ],
  },
  "json-viewer": {
    title: "JSON Viewer Online – Explore & Edit a JSON Tree",
    description:
      "View nested JSON as a collapsible tree. Search keys and values, copy JSONPath, inspect types and edit data locally in your browser.",
    metaKeywords:
      "JSON Viewer, JSON Tree Viewer, JSON Path Finder, JSON Editor",
    terms: ["search json by key", "copy jsonpath", "view json file online"],
    related: [jsonId, "json-validator", "json-diff", "json-to-csv"],
    example: [
      "How do I copy a path for a key with a dot?",
      '{"user.name":"Ada","user":{"name":"Lin"}}',
      'Search for name and move between the two matches. Copy JSONPath on the first row to get $["user.name"]. The second row gives $.user.name because name is inside user. An array index starts at zero. Use the pencil to change one value, then switch to Format to check that the other value stayed the same.',
    ],
  },
  "jwt-decoder": {
    title: "JWT Decoder Online – Read Headers, Claims & Expiry",
    description:
      "Decode JWT headers and payloads locally. Inspect claims, read exp, iat and nbf as UTC dates, and troubleshoot token formats. Signature is not verified.",
    terms: ["jwtdecoder online", "online jwt decoder", "jwt token reader"],
    related: [
      "jwt-expiry-checker",
      "base64url",
      "json-viewer",
      "timestamp-converter",
    ],
  },
  "json-validator": {
    title: "JSON Validator – Check Syntax and Data Types",
    description:
      "Validate JSON syntax, check the root type and count top-level fields. Test arrays, objects and scalar values before using them in an application.",
    terms: [
      "validate json",
      "validation json",
      "json syntax checker",
      "json validator",
    ],
    example: [
      "What does valid JSON tell you?",
      '{"active":"false"}',
      "This object passes a syntax check. The value is a string, though, so software expecting a boolean may reject it. Remove the quotes around false and compare the two versions. Both are valid JSON. Checking field types and required properties needs a schema.",
    ],
    related: [jsonId, "json-diff", "json-to-json-schema", "json-to-zod"],
  },
  "json-to-zod": {
    heading: "JSON to Zod",
    title: "JSON to Zod – Generate a Schema from Sample Data",
    description:
      "Turn JSON objects, arrays and null values into a Zod schema. Compare inferred types with your input and see where optional fields need review.",
    terms: ["json to zod", "generate zod from json"],
    example: [
      "When should a Zod field be optional?",
      '{"id":42,"alias":null}',
      'This sample produces z.null() for alias. Try replacing null with "Ada" to see z.string(). If both values are allowed, use z.string().nullable(). If callers may also omit the field, add .optional(). Test each case against the edited schema before using it.',
    ],
    related: [
      "json-to-typescript",
      "json-to-json-schema",
      jsonId,
      "json-validator",
    ],
  },
  "json-to-json-schema": {
    title: "JSON to JSON Schema – Draft 2020-12 Generator",
    description:
      "Generate JSON Schema from a JSON example, inspect properties and required keys, and review how mixed arrays or empty lists affect the draft.",
    terms: ["json to json schema", "json schema from example"],
    example: [
      "What can an empty array tell you?",
      '{"tags":[]}',
      'The generated items schema is empty because the sample gives no evidence about element types. Add "tea" inside the brackets and generate again. The draft now describes strings. Review the required list too. A key present in a sample might still be optional in the API.',
    ],
    related: ["json-validator", "json-to-zod", "json-to-typescript", jsonId],
  },
  "json-to-typescript": {
    title: "JSON to TypeScript – Infer Types from API Responses",
    description:
      "Convert nested JSON to a TypeScript type. Inspect arrays, nulls and unions, then compare a second API response to check for missing fields.",
    terms: ["json to typescript", "json to typescript type"],
    example: [
      "What changes when the response contains two shapes?",
      '[{"id":1,"name":"Ada"},{"id":2}]',
      "Compare the generated union with the result for just the first record. The second shape lacks a name. If the field can be absent on any record, you can simplify the draft to { id: number, name?: string }. A type alone cannot check data at runtime.",
    ],
    related: ["json-to-zod", "json-to-json-schema", jsonId, "json-diff"],
  },
  "video-to-m3u8": {
    title: "Video to M3U8 – Convert MP4 to an HLS Playlist",
    description:
      "Package a local MP4 into an M3U8 playlist and TS segments. Download one ZIP, inspect the relative paths and check playback in an HLS player.",
    terms: ["video to m3u8", "convert mp4 to hls online", "mp4 to m3u8", "mp4 to m3u8 converter", "convert to m3u8", "video to m3u8 converter"],
    example: [
      "What should be inside the download?",
      "index.m3u8\npart0000.ts\npart0001.ts",
      "Open the ZIP and check the first filename after an EXTINF line. It must resolve relative to the playlist when hosted. A short clip may have only one segment. The converter copies the original streams, so choose a compatible H.264/AAC file and keep the folder structure intact.",
    ],
    related: ["m3u8-player", "url-parser", urlId],
  },
  "duplicate-line-remover": {
    title: "Duplicate Line Remover – Keep First Occurrences",
    description:
      "Remove duplicate lines online while preserving the original order. Compare case, spaces and blank lines in a list of keywords or URLs.",
    terms: ["duplicate line remover", "remove duplicate urls"],
    example: [
      "Which lines count as duplicates?",
      "Tea\nCoffee\nTea\ntea",
      "The result is Tea, Coffee and tea on separate lines. Capitalization matters, and so does a trailing space. This helps when cleaning URL paths whose case might change their destination. Repeated empty lines collapse to one blank line at its first position.",
    ],
    related: ["word-counter", "regex-tester", "url-parser", urlId],
  },
  "redirect-checker": {
    title: "Redirect Checker – Final URL and HTTP Status",
    description:
      "Check the final URL and HTTP status with HEAD or GET from your browser. Learn how to inspect 301 and 302 hops in DevTools.",
    terms: ["redirect checker", "check url redirect destination", "check final redirect url", "url redirect status checker"],
    example: [
      "How can I test a redirect?",
      "/tools → /tools/",
      "Copy the complete address of the tools directory, remove the trailing slash and run the check. This site redirects to the slash version. The result shows the final response status. Browsers usually hide intermediate hops and can block cross-origin requests, so a failed check alone does not prove a link is broken.",
    ],
    related: ["url-parser", urlId, "url-query-builder", "m3u8-player"],
  },
  "m3u8-player": {
    heading: "M3U8 Player",
    title: "M3U8 Player Online – Play an HLS Stream in Your Browser",
    description:
      "Play a public M3U8 link in your browser, check HLS playback and learn how to diagnose unavailable segments and cross-origin errors.",
    terms: ["m3u8 player", "hls player online", "m3u8 play online", "play m3u8 link online", "hls stream tester", "test m3u8 url", "live hls player online"],
    related: ["video-to-m3u8", "redirect-checker", "url-parser"],
  },
};
export const priorityTools = [
  "json-to-zod",
  "m3u8-player",
  "token-generator",
  "json-to-typescript",
  "json-to-json-schema",
  "json-validator",
  "json-viewer",
  "video-to-m3u8",
  "url-parser",
  "redirect-checker",
];

export function priorityNotes(id, l, esc, root) {
  if (id === "json-to-zod")
    return `<section class="notes" id="worked-checks">
      <h2>${l("Generate a Zod schema from JSON and test it", "从 JSON 生成 Zod 并验证结果", "JSON から Zod を生成して検証する")}</h2>
      <p>${l("Paste the JSON below into Input. The converter infers a number and a boolean and produces a schema declaration. Copy the declaration into a project that imports Zod, then run the three checks. The complete record succeeds, a quoted number fails, and a missing open property fails.", "将下方 JSON 粘贴到输入框，工具会推断数字和布尔类型并生成 Schema 声明。把声明放入已引入 Zod 的项目，执行下面三项检查。完整记录应通过，带引号的数字和缺少 open 字段的记录应失败。", "下の JSON を入力すると、数値と真偽値を推定したスキーマ宣言を生成します。Zod を読み込んだプロジェクトで三つの検証を実行します。正常なレコードは成功し、文字列の数値と open の欠損は失敗します。")}</p>
      <pre><code>${esc('{"count":2,"open":true}')}</code></pre>
      <pre><code>${esc('import { z } from "zod";\n\nconst schema = z.object({ count: z.number(), open: z.boolean() });\n\nschema.safeParse({ count: 2, open: true }).success; // true\nschema.safeParse({ count: "2", open: true }).success; // false\nschema.safeParse({ count: 2 }).success; // false')}</code></pre>
      <h3>${l("Review nullable, optional and array fields", "检查空值、可选字段与数组", "null・省略可能な項目・配列を確認する")}</h3>
      <p>${l("A single sample describes the values it contains. A null value generates z.null(). If the contract permits a string or null, edit that field to z.string().nullable(). Add optional() when omission is valid. Empty arrays use z.unknown() for their elements, while mixed values can produce unions. Review those choices against another real response before using the draft.", "单个示例只反映其中出现的值。null 会生成 z.null()。若业务允许字符串或 null，需要将该字段改为 z.string().nullable()；允许省略时再添加 optional()。空数组的元素会使用 z.unknown()，混合类型可能生成联合类型。使用草稿前，应拿另一份真实响应核对这些选择。", "単一のサンプルは含まれる値を表します。null は z.null() になります。文字列と null を許す仕様なら z.string().nullable() に編集し、省略を許す場合は optional() を追加します。空配列の要素は z.unknown()、混在する型はユニオンになります。別の実際のレスポンスと照合してから利用します。")}</p>
      <p><a href="${root}/tools/json-to-typescript/">${l("Generate TypeScript types from the same input", "用相同输入生成 TypeScript 类型", "同じ入力から TypeScript の型を生成")}</a> · <a href="${root}/tools/json-to-json-schema/">${l("Generate JSON Schema", "生成 JSON Schema", "JSON Schema を生成")}</a> · <a href="https://zod.dev/basics">${l("Zod parsing documentation", "Zod 官方验证文档", "Zod 公式の検証ドキュメント")}</a></p>
    </section>`;
  if (id === "m3u8-player")
    return `<section class="notes" id="worked-checks">
      <h2>${l("Play an M3U8 URL online", "在线播放 M3U8 链接", "M3U8 URL をオンラインで再生する")}</h2>
      <p>${l("Choose Use sample, then Play to check the browser with the included public HLS demo. After the first frame appears, watch playback cross a segment boundary. Use the player's playback controls if the browser pauses automatic playback. Next, paste a direct HTTPS playlist URL that you have permission to use.", "先点击填入示例，再点击播放，用内置公开 HLS 演示检查浏览器。出现首帧后，观察能否跨分片连续播放。若浏览器暂停自动播放，可使用播放器自带的播放控件。随后粘贴你有权使用的 HTTPS 播放列表直链。", "「サンプル」を選んで「再生」を押し、公開 HLS デモでブラウザを確認します。最初のフレームが表示されたら、セグメントの切り替えまで再生します。自動再生が停止した場合は動画の再生ボタンを使います。次に、利用許可のある HTTPS プレイリスト URL を入力します。")}</p>
      <h3>${l("Check the playlist and each media request", "检查播放列表及每个媒体请求", "プレイリストと各メディア要求を確認する")}</h3>
      <p>${l("Open the browser Network panel and find the first failed request. A master playlist can point to another playlist, which then points to media segments. Each request needs a reachable address and the appropriate cross-origin permissions. For example, part0000.ts resolves relative to the playlist's directory. A 403 can indicate an expired or unauthorized source URL, while a 404 can identify a missing playlist or segment.", "打开浏览器 Network 面板，找到第一个失败的请求。主列表可能先指向另一个播放列表，再指向视频分片。每个请求都需要地址可达并具有相应的跨域许可。例如 part0000.ts 相对于播放列表所在目录解析。403 可能来自过期或未获授权的源链接，404 则可指向缺失的播放列表或分片。", "ブラウザの Network パネルで最初に失敗した要求を探します。マスタープレイリストが別のリストを参照し、その先で分割メディアを取得する場合があります。各 URL に到達でき、必要なクロスオリジン許可があることを確認します。part0000.ts はリストのディレクトリを基準に解決されます。403 は期限切れや未許可の URL、404 は欠損したリストやセグメントの手掛かりになります。")}</p>
      <pre><code>https://example.org/video/index.m3u8\nhttps://example.org/video/part0000.ts</code></pre>
      <h3>${l("Check browser support and HTTPS", "核对浏览器支持与 HTTPS", "ブラウザの対応と HTTPS を確認する")}</h3>
      <p>${l("Playback uses native HLS when available, or HLS.js with Media Source Extensions. The media codec must be supported by the browser. An HTTPS page can block HTTP media as mixed content. Keep the playlist and its child resources on HTTPS, and test the built-in demo again to distinguish a browser problem from a source-hosting problem.", "播放器优先使用浏览器原生 HLS，或通过支持 Media Source Extensions 的 HLS.js 播放。媒体编码仍需浏览器支持。HTTPS 页面可能将 HTTP 媒体视为混合内容并阻止加载，因此播放列表和下级资源应统一使用 HTTPS。再次播放内置演示，有助于定位浏览器或源站托管问题。", "対応環境ではネイティブ HLS を使い、それ以外は Media Source Extensions 対応の HLS.js を利用します。コーデックもブラウザの対応が必要です。HTTPS ページは HTTP メディアを混在コンテンツとして遮断する場合があるため、リストと参照先を HTTPS に統一します。サンプルを再生してブラウザと配信元の問題を切り分けます。")}</p>
      <p><a href="${root}/guides/m3u8-playback-errors/">${l("Troubleshoot M3U8 playback errors", "排查 M3U8 播放错误", "M3U8 再生エラーを確認する")}</a> · <a href="${root}/tools/video-to-m3u8/">${l("Package an MP4 as HLS", "将 MP4 打包为 HLS", "MP4 を HLS に変換")}</a> · <a href="https://github.com/video-dev/hls.js#compatibility">${l("HLS.js browser compatibility", "HLS.js 浏览器兼容性", "HLS.js のブラウザ互換性")}</a></p>
    </section>`;
  return "";
}

export const secondary = [
  "json-to-zod",
  "json-to-json-schema",
  "json-to-typescript",
  "video-to-m3u8",
  "duplicate-line-remover",
  "redirect-checker",
];

export function fieldNotes(id) {
  if (id === urlId)
    return `<section class="notes">
 <h2>Which part of the URL should I encode?</h2>
 <p>Start with the text that belongs in one field. For a search link such as <code>https://example.org/search?q=</code>, enter only the search term. Select Encode and <strong>URL component</strong>. The output updates as you type. Append the result after the equals sign. This keeps a literal ampersand inside the search term from starting another parameter.</p>
 <h3>Compare a space, a plus sign and an ampersand</h3>
 <p>Try <code>A+B &amp; C</code> with each mode. The plus sign is part of the product name. The two spaces around the ampersand separate words.</p>
 <div class="table-wrap"><table><thead><tr><th>Mode</th><th>Encoded result</th><th>Use it for</th></tr></thead><tbody>
 <tr><td>URL component</td><td><code>A%2BB%20%26%20C</code></td><td>One path segment or query value</td></tr>
 <tr><td>Form value</td><td><code>A%2BB+%26+C</code></td><td>A field in a form-encoded query</td></tr>
 <tr><td>Full URL</td><td><code>A+B%20&amp;%20C</code></td><td>An address with intentional separators</td></tr>
 <tr><td>RFC 3986</td><td><code>A%2BB%20%26%20C</code></td><td>A component that also escapes <code>!'()*</code></td></tr>
 </tbody></table></div>
 <h3>Why does decoding sometimes leave a plus sign?</h3>
 <p>A plus represents a space when the sender used form encoding. In a path, it can be a literal plus. Decode <code>C%2B%2B+guide</code> in Form value mode to get <code>C++ guide</code>. URL component mode produces <code>C+++guide</code>. To compare both directions, encode a sample and press Swap.</p>
 <h3>What happens to a complete URL?</h3>
 <p>Full URL mode uses <code>encodeURI</code>. It keeps separators such as the colon, slash, question mark and hash. For example, <code>https://example.org/tea shop?q=green</code> keeps its structure and gains <code>%20</code> between the words. If a full link needs to travel inside a callback parameter, encode that inner link as one component instead.</p>
 <h3>How do I decode UTF-8 and fix a malformed escape?</h3>
 <p>The character <code>上</code> takes three UTF-8 bytes, written as <code>%E4%B8%8A</code>. Copy all three groups. A cut-off sequence or a literal percent sign can trigger a URI error. When you see <code>%2520</code>, one pass gives <code>%20</code>. Check the source before decoding again because a literal percent may be intentional.</p>
 <p>Use the <a href="/tools/url-query-builder/">query builder</a> to assemble multiple values or the <a href="/tools/url-parser/">URL parser</a> to inspect repeated keys. For the browser rules, see MDN on <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent">encodeURIComponent</a> and <a href="https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams">URLSearchParams</a>.</p></section>`;
  if (id === jsonId)
    return `<section class="notes">
 <h2>How to format JSON from an API response</h2>
 <p>Copy the response body into Input or open a local JSON file. If the first line starts with <code>HTTP/</code>, remove the status line and headers first. Choose Format and pick two spaces, four spaces or tabs. The preview updates as you edit. Copy the result into your editor or download it as a JSON file.</p>
 <h3>Pretty print a compact JSON response</h3>
 <p>Try the built-in sample with two spaces. Each item starts on a separate line, so you can see which values belong to the array. Change the indentation to four spaces to make the nesting easier to follow.</p>
 <pre>{
  "id": 9007199254740993,
  "items": [
    "tea",
    "milk"
  ],
  "active": true
}</pre>
 <h3>Will formatting change a large integer?</h3>
 <p>Compare the last digit of the sample ID before and after formatting. A JavaScript number can round this value to <code>9007199254740992</code>. This formatter checks syntax and then copies the original tokens, adjusting only whitespace outside strings. It preserves the digits, number spelling, escape sequences, key order and even duplicate names. A downstream parser can still interpret those values differently.</p>
 <h3>Find a syntax error by line and column</h3>
 <p>Choose Validate and try <code>{"city":"Paris",}</code>. The comma tells the parser to expect another property, but the next character is a closing brace. Remove the comma and watch the validation message update. When the reported location looks correct, check the character immediately before it. A missing quote or a missing comma can move the first visible error to the next line.</p>
 <p>JSON requires double quotes around names and strings. Comments and trailing commas are invalid. Syntax validation accepts a single number, boolean or string as a complete document. If an endpoint expects an array of objects, inspect the root type in the <a href="/tools/json-validator/">JSON validator</a>.</p>
 <h3>How do I get single-line JSON?</h3>
 <p>Select Minify to strip indentation and extra line breaks. Spaces inside quoted strings remain intact. If your entire response is wrapped in quotes and contains backslashes, use <a href="/tools/json-escape-unescape/">JSON unescape</a> once before formatting the inner document.</p>
 <p>For a more detailed comparison, run a <a href="/tools/json-diff/">JSON diff</a> on two responses. See <a href="https://www.rfc-editor.org/rfc/rfc8259.html">RFC 8259</a> for the syntax rules and interoperability limits.</p></section>`;
  return "";
}
export const checks = {
  "json-validator": [
    "Check a nested response in two steps",
    '[{"user":{"id":42,"name":"Ada"}},{"user":null}]',
    "The expected result is an array of size two. That number counts the records at the root, even though the first user has two fields and the second is null. Remove the outer square brackets and check again. Two objects separated by a comma do not form a single JSON document. If your source is a log with one complete object per line, validate each line separately or collect the records inside an array with commas between entries.",
  ],
  "json-to-zod": [
    "Test mixed arrays before copying the schema",
    '{"prices":[12,15,"19"]}',
    "Look for a union of numbers and strings inside the array. A numeric string can come from a CSV export, so decide whether your service really accepts both representations. If all prices must be numbers, correct the source record and regenerate the schema. After importing z from Zod, call schema.safeParse on one known good payload and a second with a deliberately wrong price. Check the failure path to confirm the rule applies to the array element you intended.",
  ],
  "json-to-json-schema": [
    "Check the difference between number and integer",
    '{"quantity":3,"unit":"box"}',
    "The inferred schema uses number for quantity. That also permits 3.5, even when the sample shows a whole box. Use integer if partial quantities are invalid, and add a minimum if the value must be positive. Before publishing the schema, try a missing unit, a fractional quantity and a new property. Decide how each should behave. The draft leaves extra properties allowed. Add additionalProperties set to false only where the contract explicitly rejects unknown keys.",
  ],
  "json-to-typescript": [
    "Check identifiers and timestamps",
    '{"orderId":"00042","createdAt":"2026-08-02T12:00:00Z"}',
    "Both fields should appear as strings. Keeping the order ID as text preserves its leading zeros. The timestamp also arrives as text, even if your app later turns it into a Date. Use the generated type for the data arriving over the network and a separate type for the transformed record. Try a response with an empty list as well. The generator cannot determine a member type from an empty list, so include a representative item before committing the type.",
  ],
  "video-to-m3u8": [
    "Why are the segment lengths different?",
    "#EXTINF:6.400,\npart0000.ts",
    "The duration in the playlist describes the actual media in seconds. The six-second setting is a target. Cutting a copied video stream can require waiting for the next keyframe. If you need exact boundaries, prepare a source with suitable keyframes before packaging. To test a hosted copy, open the playlist in the M3U8 player and seek across the first boundary. If the video stops there, check that the second segment is present on the server and has the same capitalization as its entry.",
  ],
  "duplicate-line-remover": [
    "Clean a list of links without changing destinations",
    "https://example.org/a\nhttps://example.org/a/\nhttps://example.org/a",
    "Two rows survive. The trailing slash belongs to the text, so the two spellings remain distinct. A site might redirect one to the other, but this tool makes no requests to check. Review the final destinations before combining variants. For a keyword list, look for invisible differences such as a trailing space or a tab copied from a spreadsheet. Remove those characters in your source only when they are irrelevant, then run the list through the tool again.",
  ],
  "redirect-checker": [
    "Read the result for a redirect to a missing page",
    "redirected = true   final status = 404",
    "Here the browser followed a redirect and reached a destination that returned a missing-page response. Fix the target before changing the first link. If the address bar works but the check returns a network error, the target may disallow cross-origin reads. A 405 can mean the server rejects HEAD. To inspect individual hops in a site you manage, open the Network panel in your browser, preserve the log, navigate to the original URL and compare each Location header with the next request.",
  ],
  "m3u8-player": [
    "Which URL should I paste?",
    "https://example.org/live/index.m3u8",
    "Use the address of the playlist itself. A web page containing a video can return HTML instead of the list of media segments. Start with the included sample, then try your own public stream. If the sample plays and the other stream does not, check how the playlist refers to its segments. A relative name points to a file under the playlist’s directory. A leading slash starts at the root of the host. A player also needs a compatible codec and permission to request every file. Check the first failing media request before changing the player. A stream can start successfully and still stop if later segments are missing or the session link expires.",
  ],
};
export function redirectLoopDetail(l, root) {
  return `<section class="notes" id="redirect-loop">
    <h2>${l("How to identify a redirect loop", "如何确认重定向循环", "リダイレクトループの見つけ方")}</h2>
    <p>${l(
      "In DevTools Network, enable Preserve log and open the page again. Follow document requests in order. Compare each request URL with its response status and Location. Resolve a relative Location against the URL that returned it.",
      "在开发者工具的网络面板启用「保留日志」，重新打开页面。按顺序查看文档请求，把请求网址与响应状态和 Location 对照。相对 Location 要以返回该响应的网址为基准还原。",
      "DevTools の Network でログの保持を有効にし、ページを開き直します。文書リクエストを順にたどり、URL、応答ステータス、Location を照合します。相対 Location は、その応答を返した URL を基準に解決します。",
    )}</p>
    <div class="table-wrap"><table>
      <caption>${l("Synthetic example", "合成示例", "テスト用の例")}</caption>
      <thead><tr><th scope="col">${l("Request URL", "请求网址", "リクエスト URL")}</th><th scope="col">${l("Status", "状态码", "ステータス")}</th><th scope="col">Location</th></tr></thead>
      <tbody>
        <tr><td><code>https://example.test/start</code></td><td>301</td><td><code>https://example.test/next</code></td></tr>
        <tr><td><code>https://example.test/next</code></td><td>302</td><td><code>/start</code></td></tr>
      </tbody>
    </table></div>
    <p>${l(
      "The second response sends the browser back to the first URL. Check the rule that returns /start and compare it with the rule that sends /start to /next. A repeated request alone is insufficient evidence. The Location values show the cycle.",
      "第二个响应把浏览器送回第一个网址。检查返回 /start 的规则，再与把 /start 送到 /next 的规则对照。单有重复请求还不足以确认循环，要看到 Location 指回此前的请求。",
      "2 番目の応答は最初の URL に戻します。/start を返すルールと、/start から /next に転送するルールを照合してください。リクエストが繰り返される場合は、Location が以前の URL を指すことまで確認します。",
    )}</p>
    <p>${l(
      `<a href="/fixtures/redirect-loop.har" download>Download the example HAR</a>, open it in a text editor and paste the JSON into <a href="${root}/tools/har-file-viewer/">HAR File Viewer</a>. Expect two rows with status codes 301 and 302. Read Location in the HAR's response headers. If you share a real HAR, remove cookies, authorization headers and private query values first.`,
      `<a href="/fixtures/redirect-loop.har" download>下载示例 HAR</a>，用文本编辑器打开，再把 JSON 粘贴到 <a href="${root}/tools/har-file-viewer/">HAR 文件查看器</a>。应看到状态码为 301 和 302 的两行。Location 可在 HAR 的响应头中查看。分享真实 HAR 前，先移除 Cookie、授权标头和私密查询参数值。`,
      `<a href="/fixtures/redirect-loop.har" download>サンプル HAR を保存</a>し、テキストエディターで開いて、JSON を <a href="${root}/tools/har-file-viewer/">HAR ビューアー</a>に貼り付けます。301 と 302 が 1 行ずつ表示されます。Location は HAR の応答ヘッダーで確認します。実際の HAR を共有する前に、Cookie、認証ヘッダー、非公開のクエリ値を削除してください。`,
    )}</p>
    <p>${l(
      'If the loop starts after enabling the Cloudflare proxy, compare the browser-facing URL, the protocol used to reach the origin, and the redirect rules on both sides. Flexible mode can send HTTP to an origin that always redirects to HTTPS. Follow the <a href="https://developers.cloudflare.com/ssl/troubleshooting/too-many-redirects/">Cloudflare troubleshooting guide</a> for your actual configuration. The <a href="https://www.reddit.com/r/CloudFlare/comments/1rjsa53/technical_synopsis_github_pages_cloudflare_proxy/">GitHub Pages report</a> is a real example of the symptom.',
      '开启 Cloudflare 代理后出现循环时，分别核对浏览器访问的网址、回源协议，以及边缘与源站的跳转规则。Flexible 模式可能用 HTTP 回源，而源站又强制跳转到 HTTPS。按实际配置对照 <a href="https://developers.cloudflare.com/ssl/troubleshooting/too-many-redirects/">Cloudflare 排错文档</a>。这个 <a href="https://www.reddit.com/r/CloudFlare/comments/1rjsa53/technical_synopsis_github_pages_cloudflare_proxy/">GitHub Pages 求助</a>记录了类似现象。',
      'Cloudflare プロキシを有効にした後で発生する場合は、ブラウザー側の URL、オリジンへの接続方式、両側の転送ルールを照合します。Flexible モードで HTTP 接続したオリジンが HTTPS を強制すると、ループになることがあります。実際の設定を <a href="https://developers.cloudflare.com/ssl/troubleshooting/too-many-redirects/">Cloudflare の手順</a>と照合してください。<a href="https://www.reddit.com/r/CloudFlare/comments/1rjsa53/technical_synopsis_github_pages_cloudflare_proxy/">GitHub Pages の相談</a>にも同様の症状が報告されています。',
    )}</p>
  </section>`;
}

export function guideDetail(slug) {
  if (mediaGuideDetails[slug]) return mediaGuideDetails[slug];
  switch (slug) {
    case "fix-json-syntax":
      return `<section class="notes"><h2>Find the broken item in a longer response</h2>
 <p>In the <a href="/tools/json-formatter/">JSON formatter</a>, select Validate and paste this response. Look at the reported line and column, then check the previous item.</p>
 <pre>{
  "items": [
    {"id": 1},
    {"id": 2},
  ]
}</pre>
 <p>The closing bracket is legal in that position only after a complete item. Here the comma on the preceding line starts a third item. Delete that last comma, leave the comma between the two objects in place and check the updated result. Select Format to confirm that the array has two rows.</p>
 <h2>Can I delete all commas before brackets?</h2>
 <p>A global text replacement could damage a quoted string. For example, <code>{"label":"ends with ,]"}</code> is valid as written. Fix the reported location, check again and repeat until the parser reaches the end. A document can have more than one error.</p>
 <h2>Check the response shape</h2>
 <p>Paste the corrected response into the <a href="/tools/json-validator/">JSON validator</a>. The root is an object with one property named items. If the receiving API expects an array, a syntax check alone cannot catch the difference. Compare the request with the documented schema before sending it.</p></section>`;
    case "url-encode-special-characters":
      return `<section class="notes"><h2>Build a search link with two parameters</h2>
 <p>Imagine a catalog with a product named A+B &amp; C. You want the full product name in the query field, with a second parameter that selects English. Start in the <a href="/tools/url-encoder-decoder/">URL encoder</a> using URL component mode. Encode just the product name and put the result into the address below.</p>
 <pre>https://example.org/search?q=A%2BB%20%26%20C&amp;lang=en</pre>
 <p>Paste the address into the <a href="/tools/url-parser/">URL parser</a>. You should see two query entries. The ampersand inside the product name was escaped as <code>%26</code>. The one before lang separates the entries.</p>
 <h2>What if a plus sign turns into a space?</h2>
 <p>Try replacing <code>%2B</code> with a literal plus in the same address. The query parser follows form rules, so the name now starts with A, a space and B. Restore the encoded plus to keep it intact. If the sender builds a form, use the <a href="/tools/url-query-builder/">query builder</a> and enter the raw name only once. Encoding an already escaped value can turn each percent sign into <code>%25</code>.</p>
 <h2>Diagnose %2520 and double URL encoding</h2>
 <p>Compare <code>tea%20milk</code> with <code>tea%2520milk</code>. Parse the query once. The first becomes <code>tea milk</code> and the second becomes the literal text <code>tea%20milk</code>. Check what your application intends the recipient to receive before changing the encoding step. For a normal query value, pass the raw string to <code>URLSearchParams.set()</code> and let the API encode it when serializing. For a nested URL, pass the complete inner URL as the outer parameter value and parse each layer once. See <a href="https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams">MDN URLSearchParams</a>.</p></section>`;
    case "redirect-final-url":
      return `<section class="notes">
        <h2>Choose HEAD for a quick check or GET for navigation behavior</h2>
        <p>Start with HEAD. If the host returns 405 or handles HEAD differently, choose GET and retry a URL you have permission to check. The result names the request method, the final URL and its HTTP status. The browser follows redirects and applies CORS rules. When the browser blocks a response, the checker cannot establish the destination or status.</p>
        <h2>Inspect the 301 or 302 hops in DevTools</h2>
        <p>Open Network in a separate browser tab, enable Preserve log, then visit the original address. Select each document request and read Status Code and the response Location header in Headers. Compare each Location with the next request. A final 200 only describes the final response. The earlier requests tell you whether the first hop used 301, 302, or another redirect status.</p>
        <p>When testing a page you manage, compare HTTP, HTTPS and a path without its trailing slash. Record the first failing status and check whether a source link can point directly to the canonical destination. See <a href="https://developer.chrome.com/docs/devtools/network/reference">Chrome Network documentation</a>.</p>
      </section>`;
    case "compare-json-key-order":
      return `<section class="notes"><h2>Compare values at the same JSON path</h2>
        <p>Paste <code>{"plan":{"limit":8,"active":true}}</code> and <code>{"plan":{"active":true,"limit":10}}</code>. The report contains one change at <code>/plan/limit</code>. Reordering <code>active</code> does not create another change. A text-line diff of pretty-printed inputs can highlight both moved lines.</p>
        <p>Array order remains meaningful. Compare <code>["a","b"]</code> and <code>["b","a"]</code> to see two indexed changes. Use <a href="/tools/diff-checker/">Diff Checker</a> when indentation, line order or the original text is what you need to review. To protect the result, JSON Diff asks for unique keys and flags integer values outside the safe JavaScript range.</p>
      </section>`;
    case "unix-seconds-milliseconds":
      return `<section class="notes">
        <h2>Check the detected Unix timestamp unit</h2>
        <p>The <a href="/tools/timestamp-converter/">Timestamp Converter</a> displays its interpretation as <code>inputUnit</code>. Auto treats absolute values below 100,000,000,000 as seconds and larger values as milliseconds. For older dates or unusually large seconds values, choose the unit specified by your source. For example, <code>86400000</code> milliseconds corresponds to 1970-01-02T00:00:00Z, while Auto interprets it as seconds.</p>
        <h2>Convert epoch milliseconds to an ISO date in JavaScript</h2>
        <pre><code>new Date(1700000000123).toISOString()
new Date(1700000000 * 1000).toISOString()</code></pre>
        <p>The first expression preserves the .123 second in the event log. The second turns seconds into milliseconds before constructing the Date. Negative values refer to times before the epoch. For JWT <code>exp</code>, use seconds and compare the result with the <a href="/guides/read-jwt-expiration/">JWT expiration guide</a>. See the <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date">JavaScript Date reference</a>.</p>
      </section>`;
    default:
      return "";
  }
}
