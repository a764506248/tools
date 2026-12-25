import { developerFixtures as f } from "./developer-fixtures.js";
const json = (value) => JSON.stringify(value, null, 2);
export const developerTools = [
  {
    id: "discord-timestamp",
    category: "frontend",
    icon: "Clock",
    titles: [
      "Discord Timestamp",
      "Discord 时间戳生成器",
      "Discord タイムスタンプ生成",
    ],
    descriptions: [
      "Generate Discord timestamp codes from a date and time zone. Preview and copy all nine formats, including relative countdowns.",
      "选择日期和时区，预览并复制 Discord 的 9 种时间格式，包括相对倒计时。",
      "日時とタイムゾーンから Discord のコードを生成し、相対時刻を含む9形式をプレビュー・コピーできます。",
    ],
    sample: "2027-01-15 19:00 America/New_York → <t:1800057600:F>",
    hint: [
      "Choose the event's date, time and IANA time zone. Copy one code into Discord as plain text. Discord renders it in each reader's local settings.",
      "选择活动日期、时间和 IANA 时区，把代码作为普通文本发到 Discord。每位读者看到自己的本地时间。",
      "イベントの日時と IANA タイムゾーンを選び、コードを Discord に貼り付けます。表示は閲覧者の設定に従います。",
    ],
  },
  {
    id: "m3u-playlist-generator",
    category: "video",
    icon: "ListVideo",
    titles: [
      "Video to M3U Playlist Generator",
      "视频链接转 M3U 播放列表",
      "動画 URL から M3U を生成",
    ],
    descriptions: [
      "Create an M3U playlist from MP4 or other HTTP(S) video URLs. Keep URL order and download a playlist locally.",
      "将 MP4 等 HTTP(S) 视频链接按顺序生成 M3U 播放列表，在本地复制或下载。",
      "MP4 などの HTTP(S) 動画 URL を順番どおり M3U に変換し、ローカルで保存します。",
    ],
    sample:
      "https://example.org/video/lesson-1.mp4\nhttps://example.org/video/lesson-2.mp4?version=2",
    extension: "m3u",
    mime: "audio/x-mpegurl;charset=utf-8",
    hint: [
      "Enter one direct HTTP(S) media URL per line, up to 1,000 URLs. The playlist references existing videos. Files stay on their current hosts. To create HLS segments from an MP4, use Video to M3U8. URLs are never fetched by this generator.",
      "每行输入一个 HTTP(S) 视频直链，最多 1,000 条。列表引用现有视频，文件保留在原站。如需将 MP4 切片为 HLS，请使用视频转 M3U8。本工具不会请求输入的网址。",
      "各行に HTTP(S) 動画の直接 URL を入力します。最大1,000件。動画は元の配信先に保持されます。MP4 の HLS 分割には Video to M3U8 を使います。URL への通信は行いません。",
    ],
  },
  {
    id: "mcp-config-validator",
    category: "frontend",
    icon: "FileCheck",
    titles: ["MCP Config Validator", "MCP 配置校验器", "MCP 設定検証"],
    descriptions: [
      "Check MCP JSON configuration for Claude Code, Cursor or VS Code editor. Report syntax, transport and field-type issues locally.",
      "本地检查 Claude Code、Cursor 或 VS Code editor 的 MCP 配置，定位语法、传输方式与字段类型问题。",
      "Claude Code、Cursor、VS Code editor の MCP 設定をローカルで検証します。",
    ],
    sample:
      '{"mcpServers":{"demo":{"command":"node","args":["server.mjs"],"env":{"PORT":"3000"}}}}',
    modesLabel: ["Client profile", "客户端格式", "クライアント形式"],
    modeSamples: {
      claude: json({
        mcpServers: {
          demo: {
            command: "node",
            args: ["server.mjs"],
            env: { PORT: "3000" },
          },
        },
      }),
      cursor: json({
        mcpServers: { demo: { url: "https://example.test/mcp" } },
      }),
      vscode: json({
        servers: {
          demo: {
            type: "stdio",
            command: "node",
            args: ["server.mjs"],
            env: { PORT: 3000, REMOVE: null },
          },
        },
      }),
    },
    modes: [
      ["claude", "Claude Code (.mcp.json)"],
      ["cursor", "Cursor (mcpServers)"],
      ["vscode", "VS Code editor (servers)"],
    ],
    hint: [
      "Basic configuration checks, with line and column diagnostics. VS Code editor supports JSONC. Commands and endpoints are never executed or contacted. Client-specific extensions require the client's own validation.",
      "提供带行列号的基础配置检查。VS Code editor 模式支持 JSONC。工具不执行命令或连接端点，扩展字段还需在客户端验证。",
      "行・列付きの基本検証です。VS Code editor は JSONC に対応。コマンド実行や接続は行わず、拡張項目は各クライアントで確認してください。",
    ],
  },
  {
    id: "jsonl-viewer",
    category: "data",
    icon: "ListTree",
    titles: [
      "JSONL / NDJSON Log Viewer",
      "JSONL / NDJSON 日志查看器",
      "JSONL / NDJSON ログビューアー",
    ],
    descriptions: [
      "Inspect JSON Lines locally with paged raw records, text search, log-level filters and invalid-line diagnostics. Open files up to 100 MiB.",
      "本地逐行查看 JSONL，支持分页原文、文本搜索、日志级别筛选及错误行定位，文件上限 100 MiB。",
      "JSONL をページ表示し、検索、ログレベルと無効行で絞り込みます。最大100 MiB。",
    ],
    sample:
      '{"id":9007199254740993,"level":"INFO","message":"Started"}\n{"id":2,"severity":"WARNING","message":"Retry"}\n{"id":3,"log":{"level":"ERROR"},"message":"Failed"}\n{"broken":}\n',
    hint: [
      "100 MiB per file, 1 MiB per physical line, 500,000 lines. The worker indexes byte ranges and displays 100 rows per page. Original numeric text is preserved. Gzip files require decompression first.",
      "每个文件最多 100 MiB，每行最多 1 MiB，最多 50 万行。Worker 按字节位置索引，每页 100 行，保留数字原文。gzip 文件需先解压。",
      "各ファイル100 MiB、各行1 MiB、最大50万行。Worker がバイト位置を索引し100行ずつ表示。数値の元の表記を保持します。gzip は先に展開してください。",
    ],
  },
  {
    id: "jwt-verifier",
    category: "frontend",
    icon: "ShieldCheck",
    titles: [
      "JWT Signature & Claims Verifier",
      "JWT 签名与声明验证",
      "JWT 署名・クレーム検証",
    ],
    descriptions: [
      "Verify test JWT signatures with a pasted key and check issuer, audience, exp and nbf locally.",
      "用本地密钥验证测试 JWT 签名，核对签发方、受众和有效期。",
      "入力した鍵で JWT の署名、発行者、宛先と期限を検証します。",
    ],
    sample: f.jwt,
    extra: json(f.policy),
    extraLabel: [
      "Trusted key and expected claims (JSON)",
      "可信密钥与预期声明（JSON）",
      "信頼する鍵と期待するクレーム（JSON）",
    ],
    hint: [
      "Choose the algorithm in settings. Public JWKS or a test HS256 secret stays in this tab. Sample now is fixed Unix seconds.",
      "在设置中指定算法。公钥集或测试密钥在本标签页处理，示例 now 是固定秒级时间。",
      "設定でアルゴリズムを指定します。サンプルの now は固定の Unix 秒です。",
    ],
  },
  {
    id: "sd-jwt-verifier",
    category: "frontend",
    icon: "Fingerprint",
    titles: ["SD-JWT Verifier", "SD-JWT 验证器", "SD-JWT 検証"],
    descriptions: [
      "Check issuer signatures, disclosures and optional holder key binding for RFC 9901 test presentations.",
      "检查 RFC 9901 测试凭证的签名、披露摘要与持有人密钥绑定。",
      "RFC 9901 の署名、開示ダイジェストと保有者の鍵バインディングを確認します。",
    ],
    sample: f.sdPresentation,
    extra: json(f.sdPolicy),
    extraLabel: [
      "Trusted issuer key and holder policy (JSON)",
      "可信签发方密钥与持有人策略（JSON）",
      "発行者の鍵と保有者ポリシー（JSON）",
    ],
    hint: [
      "Uses pasted public keys. Checks RFC 9901 core; credential status, trust chains and VC profiles need issuer-specific validation.",
      "使用粘贴的公钥检查 RFC 9901 核心格式。凭证撤销状态、信任链和 VC 配置需另外验证。",
      "貼り付けた公開鍵を使用します。失効、信頼チェーンと VC プロファイルは別途確認してください。",
    ],
  },
  {
    id: "json-repair",
    category: "json",
    icon: "Wrench",
    titles: ["JSON Repair", "JSON 结构修复", "JSON 修復"],
    descriptions: [
      "Repair malformed JSON and LLM output locally, then review the result before schema validation.",
      "本地修复 LLM 输出等损坏的 JSON 结构，审核结果后再校验数据约束。",
      "壊れた JSON や LLM 出力をローカルで修復し、結果を確認できます。",
    ],
    sample: "```json\n{name: 'Ada', tags: ['api',],}\n```",
    hint: [
      "Repairs can infer missing structure. Review values and truncation before using the output; schema validation is a separate step.",
      "修复可能推断缺失结构。请检查字段值和截断位置，再进行 Schema 校验。",
      "欠落した構造を推測する場合があります。値を確認してからスキーマ検証を行ってください。",
    ],
  },
  {
    id: "claude-json-output-checker",
    category: "json",
    icon: "FileCheck",
    titles: [
      "Claude JSON Output Checker",
      "Claude JSON 输出检查器",
      "Claude JSON 出力チェッカー",
    ],
    descriptions: [
      "Check Claude API stop reasons, incomplete JSON and JSON Schema errors locally. Diagnose schema_enforcement_failed before using a response.",
      "本地检查 Claude API 停止原因、JSON 截断及 Schema 错误，排查 schema_enforcement_failed。",
      "Claude API の停止理由、JSON の途切れとスキーマエラーをローカルで確認します。",
    ],
    sample: json({
      type: "message",
      role: "assistant",
      stop_reason: "schema_enforcement_failed",
      content: [{ type: "text", text: '{"invoice_id":"0007","amount":' }],
    }),
    modesLabel: ["Input format", "输入格式", "入力形式"],
    modes: [
      ["message", "Messages API response"],
      ["json", "JSON value"],
    ],
    modeSamples: {
      message: json({
        type: "message",
        role: "assistant",
        stop_reason: "schema_enforcement_failed",
        content: [{ type: "text", text: '{"invoice_id":"0007","amount":' }],
      }),
      json: '{"invoice_id":"0007","amount":"19.50","currency":"USD"}',
    },
    extra: json({
      type: "object",
      properties: {
        invoice_id: { type: "string" },
        amount: { type: "number" },
        currency: { type: "string", enum: ["USD"] },
      },
      required: ["invoice_id", "amount", "currency"],
      additionalProperties: false,
    }),
    extraLabel: [
      "Your JSON Schema (optional)",
      "你的 JSON Schema（选填）",
      "JSON Schema（任意）",
    ],
    inputLabel: [
      "Full Messages API response or extracted JSON",
      "完整 Messages API 响应或提取的 JSON",
      "Messages API 応答全体または JSON",
    ],
    hint: [
      "Choose the input format and paste a saved response. Messages mode accepts a complete non-streaming assistant message and checks stop_reason before the last text block. JSON value mode checks extracted JSON. Paste the application schema to check fields and types. Processing stays in this tab. Review source values before use.",
      "选择输入格式后粘贴已保存的响应。Messages 模式接受完整的非流式 assistant message，先检查 stop_reason，再检查最后一个 text 块。JSON 模式检查已提取的数据。填写业务 Schema 可检查字段和类型。内容在本标签页处理，使用前请核对源数据。",
      "形式を選び、保存した応答を貼り付けます。Messages モードは非ストリームの assistant message と停止理由、最後の text を確認します。JSON モードは抽出済みデータ用です。スキーマで項目と型を検証し、元の値も確認してください。",
    ],
  },
  {
    id: "json-schema-validator",
    category: "json",
    icon: "FileCheck",
    titles: ["JSON Schema Validator", "JSON Schema 校验器", "JSON Schema 検証"],
    descriptions: [
      "Validate required, nullable and extra properties against draft 2020-12 or draft-07 JSON Schema.",
      "按 2020-12 或 draft-07 Schema 校验必填、空值及额外字段。",
      "2020-12 または draft-07 で必須、null と追加プロパティを検証します。",
    ],
    sample: '{"name":"Ada","age":null,"debug":true}',
    extra: json({
      $schema: "https://json-schema.org/draft/2020-12/schema",
      type: "object",
      properties: {
        name: { type: "string" },
        age: { type: ["integer", "null"] },
      },
      required: ["name", "age"],
      additionalProperties: false,
    }),
    extraLabel: ["JSON Schema", "JSON Schema", "JSON Schema"],
    hint: [
      "No type coercion or defaults. Formats are annotations. Remote references are not fetched; use local definitions. Duplicate keys are rejected.",
      "不自动改类型或填默认值。format 仅作注释，不请求远程引用，重复键会被拒绝。",
      "型の変換や既定値の追加は行いません。外部参照は取得せず、重複キーを拒否します。",
    ],
  },
  {
    id: "jsonl-converter",
    category: "data",
    icon: "ListTree",
    titles: [
      "JSONL / NDJSON Converter",
      "JSONL / NDJSON 转换器",
      "JSONL / NDJSON 変換",
    ],
    descriptions: [
      "Convert JSON Lines to an array and arrays to NDJSON while preserving numeric tokens.",
      "在逐行 JSON 与 JSON 数组间转换，保留数字原始文本。",
      "数値トークンを保持して JSON Lines と配列を相互変換します。",
    ],
    sample: '{"id":9007199254740993,"name":"Ada"}\n{"id":2,"name":"Lin"}\n',
    modes: [
      ["jsonl-to-array", "JSONL → JSON array"],
      ["array-to-jsonl", "JSON array → JSONL"],
    ],
    hint: [
      "Every line must be JSON; interior blank lines fail. Paste or load up to 5 MB. Conversion holds the input and output in memory.",
      "每行必须是有效 JSON，中间空行会报错。最多载入 5 MB，转换会在内存中保存输入和输出。",
      "各行に JSON が必要です。途中の空行はエラーです。上限 5 MB、入力と出力をメモリに保持します。",
    ],
  },
  {
    id: "json-duplicate-key-checker",
    category: "json",
    icon: "CopyCheck",
    titles: [
      "JSON Duplicate Key Checker",
      "JSON 重复键检查",
      "JSON 重複キー検査",
    ],
    descriptions: [
      "Find duplicate names in each JSON object with escaped JSON Pointer paths and exact offsets.",
      "检查每个对象的重复键，提供 JSON Pointer 路径与原文偏移。",
      "各オブジェクトの重複名を JSON Pointer と位置で報告します。",
    ],
    sample: '{"role":"reader","role":"admin","nested":{"a":1,"\\u0061":2}}',
    hint: [
      "Repeated names in different objects are independent. This checker reports duplicates without rewriting your input.",
      "不同对象里的同名键独立处理，结果报告不会改写输入。",
      "別のオブジェクトの同名キーは別扱いです。入力を書き換えずに報告します。",
    ],
  },
  {
    id: "http-json-response-inspector",
    category: "frontend",
    icon: "Network",
    titles: [
      "HTTP JSON Response Inspector",
      "HTTP JSON 响应检查",
      "HTTP JSON レスポンス検査",
    ],
    descriptions: [
      "Inspect pasted status, headers and body to explain HTML responses, redirects and empty JSON errors.",
      "粘贴 HTTP 状态、响应头和正文，检查 HTML、重定向或空响应。",
      "貼り付けた HTTP レスポンスの HTML、リダイレクトと空本文を確認します。",
    ],
    sample:
      "HTTP/1.1 200 OK\nContent-Type: text/html\n\n<!DOCTYPE html><title>Sign in</title>",
    hint: [
      "Paste an HTTP response with a blank line before its body. No URL is contacted. Inspect the redirect chain separately in DevTools.",
      "粘贴 HTTP 响应，头和正文间保留空行。工具不请求网址，重定向链请在开发者工具中查看。",
      "ヘッダーと本文の間に空行を入れます。URL に接続せず、貼り付けたレスポンスだけを解析します。",
    ],
  },
  {
    id: "json-prompt-generator",
    category: "json",
    icon: "MessageSquareCode",
    titles: [
      "JSON Prompt Generator",
      "JSON 提示词生成器",
      "JSON プロンプト生成",
    ],
    descriptions: [
      "Build a schema-based JSON output prompt locally for your AI task and validate the response separately.",
      "按任务和 Schema 在本地构建 JSON 输出提示词，再单独校验模型结果。",
      "タスクとスキーマから JSON 出力プロンプトをローカルで作成します。",
    ],
    sample: "Extract the product name and price from the supplied description.",
    extra: json({
      type: "object",
      properties: {
        name: { type: "string" },
        price: { type: ["number", "null"] },
      },
      required: ["name", "price"],
      additionalProperties: false,
    }),
    extraLabel: ["Output JSON Schema", "输出 JSON Schema", "出力 JSON Schema"],
    hint: [
      "Builds instructions; it does not call a model. Paste the prompt into your chosen model and validate its returned JSON.",
      "工具构建提示词，不调用模型。将提示词交给所选模型后，再校验其输出。",
      "指示文を作成します。モデルは呼び出しません。返された JSON を別途検証してください。",
    ],
  },
  {
    id: "json-fixture-generator",
    category: "data",
    icon: "Database",
    titles: [
      "JSON Test Data Generator",
      "JSON 测试数据生成器",
      "JSON テストデータ生成",
    ],
    descriptions: [
      "Generate deterministic synthetic JSON records with string IDs for local parsing and load tests.",
      "生成带字符串 ID 的确定性 JSON 假数据，用于解析与负载测试。",
      "文字列 ID の合成 JSON を生成し、解析テストに使用できます。",
    ],
    sample: json({ records: 100, startId: "9007199254740993" }),
    hint: [
      "Synthetic records only, 1–50,000 rows. IDs are strings. Increase gradually and use a streaming program for larger files.",
      "仅生成假数据，支持 1–50,000 行，ID 为字符串。更大的文件请用流式脚本生成。",
      "合成データを 1〜50,000 行生成します。大きなファイルはストリーミングプログラムを使用してください。",
    ],
  },
  {
    id: "json-combination-generator",
    category: "json",
    icon: "Workflow",
    titles: [
      "JSON Combination Generator",
      "JSON 选项组合生成器",
      "JSON 組み合わせ生成",
    ],
    descriptions: [
      "Generate every combination of product options as JSON. Combine colors, storage sizes and other choices locally, then copy or download the variants.",
      "将颜色、容量等选项的全部组合生成 JSON，在浏览器本地处理并复制或下载商品变体。",
      "色や容量などの選択肢から全組み合わせの JSON をローカルで生成し、コピー・保存できます。",
    ],
    sample: json({
      color: ["Space Black", "Silver"],
      storage: ["512GB", "1TB"],
    }),
    hint: [
      "Enter an object whose properties are non-empty arrays of choices. Every choice combines with every other choice. Up to 50,000 combinations and 10 MiB output. Original numeric text is preserved. Review which combinations your catalog actually sells.",
      "输入 JSON 对象，每个属性填写非空选项数组。工具生成所有选项的交叉组合，最多 50,000 条、输出上限 10 MiB，保留数字原文。请核对商品目录实际允许的组合。",
      "各プロパティに空でない選択肢配列を入力します。最大50,000組、出力10 MiBまで。数値の元の表記を保持します。販売可能な組み合わせを確認してください。",
    ],
  },
  {
    id: "jsonb-query-builder",
    category: "data",
    icon: "TableProperties",
    titles: [
      "PostgreSQL JSONB CRUD Builder",
      "PostgreSQL JSONB CRUD 模板",
      "PostgreSQL JSONB CRUD テンプレート",
    ],
    descriptions: [
      "Build parameterized PostgreSQL CRUD templates and JSON parameters for custom fields.",
      "为自定义字段生成 PostgreSQL 参数化 CRUD 模板和独立参数。",
      "カスタムフィールド用の PostgreSQL CRUD と独立したパラメータを生成します。",
    ],
    sample: '{"plan":"starter","seats":3}',
    hint: [
      "Generates SQL and separate parameters. It does not connect to a database. Patch uses a top-level merge; validate allowed fields server-side.",
      "生成 SQL 和独立参数，不连接数据库。更新仅合并顶层字段，服务端仍需校验允许的字段。",
      "SQL とパラメータを作成します。DB 接続は行わず、更新はトップレベルのマージです。",
    ],
  },
];
export const developerToolIds = new Set(developerTools.map((t) => t.id));
