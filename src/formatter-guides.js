// The build stores only the current language's article in each D1 row.
// Backticks mark inline code. Sample data comes from formatter-samples.js.
function article(title, description, lead, step, action, check, conclusion) {
  return { title, description, lead, step, action, check, conclusion };
}

export const formatterGuides = [
  {
    slug: "json-formatter-online-nested-arrays",
    companion: "json-to-csv",
    captions: ["Field paths", "字段路径", "項目のパス"],
    terms: [
      "json formatter online for nested arrays",
      "format nested json online",
      "pretty print nested json array",
    ],
    related: [
      "json-formatter-chrome-devtools",
      "json-formatter-js",
      "format-json-indentation",
    ],
    sources: [
      [
        "RFC 8259 · Arrays",
        "https://www.rfc-editor.org/rfc/rfc8259.html#section-5",
      ],
    ],
    code: "orders[0].items[0].qty → 2\norders[1].items        → []\ntotal                  → 2",
    localized: [
      article(
        "Using an Online JSON Formatter to Read Nested Arrays",
        "Trace a quantity through a nested JSON order response. See which order owns each item and how to tell an empty array from a missing field.",
        "A customer ordered two boxes of tea. The order list also shows a total of two. Are those numbers measuring the same thing? Open this one-line response in the online JSON formatter and follow the brackets before you change the report.",
        "Find the order that owns the quantity",
        "Start at `orders`. Its opening square bracket introduces a list. The first object, A7, has another list called `items`. Follow the indentation down to `qty`, then back up to the closing bracket of that list. The next order begins at the same depth as A7. Array positions start at zero, so these three paths give you a quick check.",
        "Test what the total counts",
        "Change the quantity from 2 to 5. The formatter still shows two orders and the original `total` value. It displays the supplied data without recalculating it. Check the API documentation to learn whether that total covers this page or all pages. B4 explicitly supplies an empty list. If the field were missing, a client reading its length would first need to handle the absent value.",
      ),
      article(
        "在线格式化嵌套 JSON，读懂数组里的订单明细",
        "订单总数和商品数量恰好都是 2，应该取哪个字段？用在线 JSON 格式化工具沿数组层级找到商品数量，并区分空数组和缺失字段。",
        "顾客买了两盒茶，订单接口的 total 也是 2。报表里的销量能直接取这个值吗？把下面这行数据放进在线 JSON 格式化工具，先看每个数字归哪一层管。",
        "沿着缩进找到商品数量",
        "找到 `orders` 后的左方括号。第一笔订单 A7 里还有一个 `items` 数组，商品的 `qty` 就藏在里面。顺着缩进往回看，第二笔订单 B4 和 A7 对齐。数组下标从 0 开始，下面三条路径分别指向不同位置。",
        "改一个数字，看看哪里跟着变",
        "把茶叶数量改为 5，订单仍有两笔，最外层的 `total` 也保持原值。格式化工具只展示接口返回的内容，不会重算统计值。至于总数指当前页还是全部订单，要查接口定义。B4 明确返回了空数组，长度为 0。如果连 `items` 字段都没有，读取长度前还需要判断字段是否存在。",
      ),
      article(
        "オンライン JSON 整形で入れ子の配列を読み解く",
        "注文一覧と商品数がどちらも 2 のとき、どの値を使えばよいでしょうか。注文データを整形して配列の階層をたどり、空の配列と項目の欠落を見分けます。",
        "お茶を 2 箱買った注文があり、一覧の total も 2 です。売上集計にはどちらを使うべきでしょうか。オンラインで次の JSON を整形し、それぞれの数字が属する階層を確認します。",
        "注文から商品の個数までたどる",
        "`orders` の直後の角括弧が注文リストの始まりです。最初の注文 A7 にある `items` を開き、商品の `qty` を探します。インデントを戻ると、A7 と同じ位置に次の注文 B4 があります。添字は 0 から始まるので、各値は次のように参照できます。",
        "数量を変えて確かめる",
        "お茶の個数を 5 に変えても、注文は 2 件で `total` の値も変わりません。整形ツールは集計をやり直さず、入力された値を表示します。合計がページ単位か全件かは API の仕様で確認してください。B4 の配列は空で長さは 0 です。項目そのものが欠けている場合は、長さを読む前に存在の確認が必要です。",
      ),
    ],
  },
  {
    slug: "json-formatter-and-validator-errors",
    companion: "json-validator",
    captions: ["Test each line separately", "逐行测试", "1 行ずつ検証"],
    terms: [
      "json formatter and validator with error line",
      "json colonexpected error",
      "json formatter with line and column",
    ],
    related: [
      "fix-json-syntax",
      "json-formatter-vscode",
      "format-escaped-json-string",
    ],
    sources: [
      [
        "RFC 8259 · Objects",
        "https://www.rfc-editor.org/rfc/rfc8259.html#section-4",
      ],
    ],
    code: '{"qty": 3}\n{"qty": "3"}',
    localized: [
      article(
        "JSON Formatter and Validator Errors by Line and Column",
        "Fix a ColonExpected error at line 1, column 8. Then compare two valid JSON quantities to see why an API can still reject a formatted request.",
        "The JSON formatter and validator highlights a problem at the digit 3. Deleting that digit would lose the quantity. The useful clue is the word `ColonExpected`. The parser reached a value while it was still waiting for a separator.",
        "Read one token to the left",
        "In this exact sample, column 8 is the first place the parser can tell something is missing. Look back past the space to the closing quote of `qty`. Insert a colon immediately after that quote. Switch to Validate and check that the syntax passes. Now try both versions below, one at a time.",
        "Why a valid request can still fail",
        "Both lines pass the syntax check. In the first, the quantity is a number. In the second, the quotes make it text. If the endpoint requires an integer, the second request can still fail. Keep the first version for that endpoint. When another error appears after a repair, use the new line and column because the edit may have moved the remaining text.",
      ),
      article(
        "JSON 格式化与校验报错，怎样按行列号找出缺失的冒号",
        "用第 1 行第 8 列的 ColonExpected 报错，演示如何定位缺失的冒号，再对比两种都能通过校验的写法，找出接口仍然拒收的原因。",
        "JSON 格式化工具报错指向数字 3，直接删掉它就丢了数量。先看提示里的 `ColonExpected`。解析器读到了值，却还在等一个分隔符。",
        "从报错位置往前看",
        "这段原文的第 1 行第 8 列是数字 3。向左跳过空格，找到 `qty` 的右引号，紧接着补一个英文冒号。切到「校验」，确认语法通过。再分别粘贴下面两行，每次只试一行。",
        "为什么语法通过了，接口仍然拒收",
        "第一行的数量是数字，第二行的引号让它变成了字符串。两行语法都正确，但要求整数的接口可能拒绝第二行。遇到这种情况就保留第一种写法。修复后如果出现其他错误，按新的行列号继续查，因为刚才插入的字符会改变后面的位置。",
      ),
      article(
        "JSON 整形と検証で行番号と列番号からエラーを直す",
        "1 行 8 列の ColonExpected を手がかりに、抜けたコロンを見つけます。構文が正しくても API に拒否される数量の書き方も比較します。",
        "JSON の整形中に数字の 3 でエラーが出ても、そこを消すと数量が失われます。手がかりは `ColonExpected` です。区切りを待っているところに値が現れました。",
        "エラー位置の一つ前を読む",
        "この例では 1 行 8 列の 3 で初めて区切りの欠落が分かります。空白を左にたどり、`qty` を閉じる引用符の直後に半角のコロンを入れます。「検証」で構文を確認したら、次の 2 行を一つずつ試してください。",
        "検証を通っても送信に失敗するとき",
        "どちらも正しい JSON ですが、1 行目の数量は数値、2 行目は文字列です。整数を要求する API には 1 行目を使います。修正してもエラーが続く場合は新しい行と列を確認してください。文字を挿入すると、後ろの位置が変わるためです。",
      ),
    ],
  },
  {
    slug: "json-formatter-vscode",
    companion: "json-validator",
    captions: ["settings.json", "settings.json", "settings.json"],
    terms: [
      "json formatter vscode",
      "vscode format json on save",
      "vscode json formatter shortcut",
      "vscode format document json not working",
      "vscode json format selection",
    ],
    related: [
      "json-formatter-and-validator-errors",
      "json-formatter-notepad-plus-plus",
      "format-json-indentation",
    ],
    sources: [
      ["VS Code · JSON", "https://code.visualstudio.com/docs/languages/json"],
      [
        "VS Code · Format on Save",
        "https://code.visualstudio.com/docs/editing/codebasics#_formatting",
      ],
    ],
    code: '{\n  "[json]": {\n    "editor.formatOnSave": true\n  }\n}',
    localized: [
      article(
        "VS Code JSON Formatter Shortcuts and Format on Save",
        "Format a JSON file in VS Code with a shortcut, enable format on save for JSON alone and check why comments work in settings but fail in API requests.",
        "VS Code includes a JSON formatter. Save the theme sample as `theme.json` and check the language indicator in the status bar. If a new tab still says Plain Text, click the indicator and choose JSON so the editor knows which formatter to use.",
        "Run it once, then automate saves",
        "Choose Format Document from the editor menu. The default shortcut is Shift+Alt+F on Windows, Shift+Option+F on macOS and Ctrl+Shift+I on Linux. To format only JSON files on save, merge the following block into your user settings. Add the property to an existing `[json]` section if you already have one.",
        "Keep comments out of API fixtures",
        "Put the theme back on one line, make a change and save. The nested accent should move onto its own line. If a configuration example works in `settings.json` but fails in an API client, check the language mode again. VS Code uses JSON with Comments for settings. Remove comments from the request copy and validate it as strict JSON before sending. If Format Document has no effect, first fix any JSON syntax errors, then run Format Document With… and select the built-in JSON formatter if another formatter is selected. For a fragment in a valid document, use Format Selection where available. Language-specific JSON settings apply separately from JSONC settings.",
      ),
      article(
        "VS Code 格式化 JSON 的快捷键和保存时自动格式化",
        "查看 Windows、macOS、Linux 的 JSON 格式化快捷键，只为 JSON 文件开启保存时自动格式化，并排查配置里的注释为何让接口报错。",
        "VS Code 自带 JSON 格式化功能。把示例另存为 `theme.json`，看状态栏里的语言模式。新标签页如果还显示「纯文本」，点击它并选择 JSON，让编辑器知道该用哪个格式化程序。",
        "先试快捷键，再开启保存时自动格式化",
        "右键选择「格式化文档」。默认快捷键在 Windows 上是 Shift+Alt+F，在 macOS 上是 Shift+Option+F，在 Linux 上是 Ctrl+Shift+I。想让设置只影响 JSON 文件，把下面这段合并进用户设置。如果已经有 `[json]`，只需在里面添加这一项。",
        "把配置片段拿去调接口时留意注释",
        "把主题压回一行，改一个颜色再保存，检查 accent 是否独立成行。若在 `settings.json` 里能用，复制给接口却报错，看看状态栏是否显示「带注释的 JSON」。VS Code 允许设置文件写注释。发请求前把副本中的注释删掉，再按严格 JSON 校验。 如果文档完全没变化，先修复 JSON 语法错误，再用「使用…格式化文档」选择内置 JSON 格式化器。只想格式化合法文档里的片段时，可尝试「格式化选定内容」。JSON 与 JSONC 的语言专用设置分别生效。",
      ),
      article(
        "VS Code で JSON を整形するショートカットと保存時の設定",
        "OS ごとの整形キーと JSON ファイルだけを保存時に整形する設定を紹介します。設定内のコメントが API でエラーになる理由も確認できます。",
        "VS Code には JSON の整形機能があります。テーマの例を `theme.json` として保存し、ステータスバーの言語モードを確認します。プレーンテキストのままなら、そこをクリックして JSON を選択します。",
        "一度整形してから保存時の動作を決める",
        "右クリックして「ドキュメントのフォーマット」を実行します。標準のキーは Windows が Shift+Alt+F、macOS が Shift+Option+F、Linux が Ctrl+Shift+I です。JSON だけを保存時に整形するには次の内容をユーザー設定に統合します。`[json]` があればその中に項目を追加します。",
        "API に送る前にコメントを確認する",
        "テーマを 1 行に戻して色を変え、保存したときに accent が独立した行になるか確認します。`settings.json` からのコピーが API で失敗したら、言語モードを見直してください。設定ファイルにはコメントが書ける JSONC が使われます。送信用のコピーからコメントを除き、通常の JSON として検証しましょう。 整形されない場合は、JSON の構文エラーを直し、「使用するフォーマッターを指定してドキュメントをフォーマット」から標準の JSON フォーマッターを選びます。文書の一部には選択範囲のフォーマットも試せます。JSON と JSONC の言語別設定は別々に適用されます。",
      ),
    ],
  },
  {
    slug: "json-formatter-chrome-devtools",
    companion: "url-parser",
    captions: ["Pagination clues", "分页线索", "ページ情報"],
    terms: [
      "json formatter chrome",
      "format json in chrome without extension",
      "pretty print json response chrome devtools",
      "chrome devtools copy json response",
      "chrome デベロッパーツール json レスポンス 整形",
    ],
    related: [
      "json-formatter-chrome-extension",
      "json-formatter-online-nested-arrays",
      "format-escaped-json-string",
    ],
    sources: [
      [
        "Chrome DevTools · Network",
        "https://developer.chrome.com/docs/devtools/network/reference",
      ],
    ],
    code: "page = 4\ntotalPages = 3\nresults.length = 0",
    localized: [
      article(
        "Format JSON in Chrome DevTools Without an Extension",
        "Find a Fetch/XHR response in Chrome, copy its JSON body and diagnose an empty results page using the page number and totalPages fields.",
        "An empty search screen can hide a perfectly good response. In Chrome, open DevTools and choose Network before repeating the search. Filter by Fetch/XHR and select the request whose query matches the search. The Preview tab lets you expand a JSON response without installing an extension.",
        "Copy just the response body",
        "On the request row, choose Copy → Copy response. Check the Response tab first if you see several similar requests. The request payload shows what you sent, while the response body contains the server’s answer. Remove personal data from any example you plan to share. Here is what the JSON formatter reveals in this one.",
        "Repeat the search on page one",
        "The interface requested page four of a three-page result set. This can happen when a filter narrows a search while the page selector keeps its old position. Reset the page selector, repeat the request and check whether the list fills. If the Response tab shows a sign-in page beginning with `<html`, inspect the request status and session before looking for a JSON syntax problem. If Fetch/XHR shows nothing, confirm recording is active and repeat the request with Network open. Switch to All if the browser loaded JSON as a document. The original response text remains available in Response when Preview does not expand it.",
      ),
      article(
        "Chrome 不装扩展也能格式化 JSON 接口响应",
        "用 Chrome 开发者工具找到 Fetch/XHR 请求，复制响应正文，结合页码和总页数排查筛选后列表为空的问题。",
        "搜索结果一片空白，接口可能已经正常返回。打开 Chrome 开发者工具的 Network 面板，再做一次搜索。筛选 Fetch/XHR，选中查询参数与搜索词匹配的请求。点开 Preview 就能展开 JSON 层级，无需安装扩展。",
        "只复制服务器返回的正文",
        "有多个相似请求时，先在 Response 中核对内容。右键请求行，选 Copy → Copy response。Payload 里是你发出去的参数，返回结果在 Response 里。要给同事发示例，先删掉个人信息。把上面的数据格式化，关键线索就有三条。",
        "把页码切回第一页再搜一次",
        "筛选后只有三页，界面还在请求第四页。常见原因是用户在第四页缩小了搜索范围，列表没有重置页码。切回第一页，重新请求，观察结果是否恢复。如果 Response 里显示的是以 `<html` 开头的登录页，先检查请求状态和登录会话。 Fetch/XHR 没有记录时，检查 Network 是否正在录制，再触发一次请求。直接打开的 JSON 可能归到文档请求，切回 All 查看。Preview 无法展开时，可在 Response 检查原始文本。",
      ),
      article(
        "Chrome の開発者ツールで拡張機能なしで JSON を整形する",
        "Chrome の Fetch/XHR から応答本文をコピーし、ページ番号と総ページ数を見比べて、絞り込み後に一覧が空になる原因を調べます。",
        "検索結果が空でも、サーバーから応答が届いていることがあります。Chrome の開発者ツールで Network を開いてから検索をやり直します。Fetch/XHR に絞り、検索条件が一致するリクエストを選びます。Preview で JSON の階層を展開できます。",
        "応答本文だけをコピーする",
        "似たリクエストが複数あれば Response で中身を確認し、行を右クリックして Copy → Copy response を選択します。Payload は送信した条件で、結果は Response にあります。共有する際は個人情報を取り除きます。例を整形すると次の 3 点が分かります。",
        "先頭ページに戻して検索する",
        "結果は全 3 ページなのに 4 ページ目を要求しています。4 ページ目で検索条件を絞ったときに、ページ番号が更新されないと起こります。先頭に戻して再検索し、一覧が表示されるか確認します。Response が `<html` で始まるログイン画面なら、先にステータスとログイン状態を調べましょう。 Fetch/XHR に項目が出ないときは、Network の記録が有効な状態で操作を繰り返します。JSON ファイルを直接開いた場合は、All に切り替えてドキュメントの要求を探します。Preview が展開できないときも Response で元の応答を確認できます。",
      ),
    ],
  },
  {
    slug: "json-formatter-chrome-extension",
    companion: "json-validator",
    captions: [
      "File and website addresses",
      "文件网址和网页地址",
      "ファイルとサイトの URL",
    ],
    terms: [
      "json formatter chrome extension",
      "json formatter extension",
      "json formatter extension not working on local files",
    ],
    related: [
      "json-formatter-chrome-devtools",
      "json-formatter-vscode",
      "json-formatter-python",
    ],
    sources: [
      [
        "Chrome · Extension access",
        "https://support.google.com/chrome/answer/2664769",
      ],
      [
        "Chrome · File URLs",
        "https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions",
      ],
    ],
    code: "file:///…/check.json\nhttps://example.org/check.json",
    localized: [
      article(
        "Why Your JSON Formatter Chrome Extension Skips Local Files",
        "Diagnose a Chrome JSON formatter extension that works on websites but ignores local files. Check file URL access and test with a small sample.",
        "Your JSON formatter Chrome extension opens API links as a tree, yet a downloaded file still appears on one long line. Save the example as `check.json` and open it in Chrome. Look at the beginning of the address. A local file and a website use different access settings.",
        "Check which address Chrome opened",
        "For a `file://` address, open `chrome://extensions`, find the formatter and choose Details. Look for Allow access to file URLs. If the extension supports local files and you trust it with that access, enable the option and reload the test file. For an HTTPS page, review site access for that particular host.",
        "Separate access problems from bad input",
        "If the sample expands but the downloaded file does not, open the download in a text editor. A sign-in page or an incomplete transfer can still have a .json filename. If you only need to inspect one file, leave extension permissions unchanged and choose Open JSON file in the browser formatter. That picker lets you select the exact file to read.",
      ),
      article(
        "Chrome 的 JSON 格式化扩展打不开本地文件怎么办",
        "网页上的 JSON 能展开，下载的文件却只显示一行？用小样本区分文件网址权限、站点访问范围和下载内容异常。",
        "同一个 Chrome JSON 格式化扩展，在线接口可以展开成树，下载的文件却挤在一行。把示例存成 `check.json`，用 Chrome 打开，先看地址栏的开头。本地文件和网页各有对应的访问设置。",
        "根据地址找到对应的设置",
        "如果以 `file://` 开头，在 `chrome://extensions` 找到扩展，进入「详情」，查看是否有「允许访问文件网址」。确认扩展支持本地文件且你愿意授予该权限后再开启，重新加载测试文件。如果地址是 HTTPS，检查这个域名的站点访问权限。",
        "用样本区分权限问题和文件问题",
        "样本能展开，下载的文件却不行，就用文本编辑器看看下载内容。登录页或没下完整的文件也可能带着 .json 后缀。只想临时看一份文件，可以保持扩展权限不变，在本站格式化工具里选择「打开 JSON 文件」，单独选取要读的文件。",
      ),
      article(
        "Chrome の JSON 整形拡張機能でローカルファイルが開けないとき",
        "API の JSON は展開できても保存したファイルは 1 行のまま。小さな例を使い、ファイル URL の権限とサイトへのアクセス、ファイルの中身を切り分けます。",
        "Chrome の JSON 整形拡張機能が API の応答だけをツリー表示する場合、例を `check.json` として保存して Chrome で開きます。アドレスの先頭に注目してください。ローカルとウェブではアクセス設定が異なります。",
        "アドレスに対応する設定を探す",
        "`file://` なら `chrome://extensions` で拡張機能の「詳細」を開き、「ファイルの URL へのアクセスを許可する」を探します。ローカル対応を確認し、信頼できる場合にだけ有効にして再読み込みします。HTTPS のページなら対象サイトへのアクセス設定を調べます。",
        "サンプルで原因を切り分ける",
        "サンプルだけが展開される場合はダウンロードした内容をエディターで確認します。ログイン画面や途中で切れたファイルにも .json という名前が付くことがあります。一度だけ確認するなら設定を変えずに、整形ツールの「JSON ファイルを開く」から対象のファイルを選べます。",
      ),
    ],
  },
  {
    slug: "json-formatter-js",
    companion: "json-escape-unescape",
    captions: ["JavaScript module", "JavaScript 模块", "JavaScript モジュール"],
    terms: [
      "json-formatter-js",
      "json formatter js",
      "javascript pretty print json string",
      "json stringify indent",
    ],
    related: [
      "format-escaped-json-string",
      "format-json-large-integers",
      "json-formatter-online-nested-arrays",
    ],
    sources: [
      [
        "json-formatter-js · GitHub",
        "https://github.com/mohsen1/json-formatter-js",
      ],
      [
        "MDN · JSON.stringify",
        "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify",
      ],
    ],
    code: `import JSONFormatter from "json-formatter-js";

const build = JSON.parse(raw);
const text = JSON.stringify(build, null, 2);
const tree = new JSONFormatter(build, 1);
document.querySelector("#report").replaceChildren(tree.render());`,
    localized: [
      article(
        "json-formatter-js or JSON.stringify for JavaScript?",
        "Render a collapsible JSON tree with json-formatter-js or produce indented text with JSON.stringify. Learn which value to copy into a bug report.",
        "A build dashboard needs an expandable view of failed tests. A teammate filing a bug needs plain text. The JavaScript package `json-formatter-js` can render the tree. The built-in `JSON.stringify` gives you a string you can paste into the issue. Use the same build record for both.",
        "Render the tree and keep a text copy",
        "In a bundled web project, install the package with `npm install json-formatter-js`. Give the page an empty `<div id='report'></div>` and assign the sample text to `raw`. Run the module after that element exists. If your client already returned an object, use it directly as `build` and skip the parse step.",
        "Check the type before copying",
        "Expand `tests` to find the single failure. Copy the value of `text` for the issue. The final 2 in stringify sets the indentation width. The 1 passed to the tree controls its initial expansion depth. If your text begins with a quote followed by escaped quotes, check whether you serialized the raw string twice.",
      ),
      article(
        "JavaScript 格式化 JSON，选 json-formatter-js 还是 JSON.stringify",
        "构建面板需要可折叠的树，缺陷报告需要可复制的文本。用同一份测试记录对比 json-formatter-js 和 JSON.stringify 的输出。",
        "构建面板要能展开失败的测试，提交缺陷的同事却只想复制一段纯文本。JavaScript 包 `json-formatter-js` 可以渲染树形视图，内置的 `JSON.stringify` 负责生成字符串。两边可以共用这份构建记录。",
        "一次解析，同时得到树和文本",
        "在使用打包器的项目里运行 `npm install json-formatter-js`。页面准备一个空的 `<div id='report'></div>`，把示例原文赋给 `raw`。等元素创建好再运行下面的模块代码。若客户端已经返回对象，直接赋给 `build`，省掉解析步骤。",
        "复制前检查拿到的类型",
        "展开 `tests` 能看到有一项失败。提交缺陷时复制 `text` 的值。stringify 最后的 2 表示缩进宽度，创建树时传入的 1 控制初始展开深度。若文本被外层引号包住、内部全是转义引号，检查是否把原始字符串又序列化了一次。",
      ),
      article(
        "JavaScript の JSON 整形に json-formatter-js と JSON.stringify を使い分ける",
        "テスト結果を折りたためるツリーと報告用テキストに変換します。json-formatter-js の展開深度と JSON.stringify の字下げの違いも確認します。",
        "ビルド画面では失敗したテストを展開したい一方、障害報告には文字列が必要です。`json-formatter-js` でツリーを描画し、組み込みの `JSON.stringify` で貼り付け用のテキストを作れます。同じ記録で試しましょう。",
        "ツリーとテキストを一緒に作る",
        "バンドラーのあるプロジェクトで `npm install json-formatter-js` を実行します。空の `<div id='report'></div>` を用意し、例の文字列を `raw` に入れます。要素の作成後に次のモジュールを実行します。すでにオブジェクトならそのまま `build` に代入し、解析を省きます。",
        "コピーする値の型を確認する",
        "`tests` を開くと失敗は 1 件です。報告には `text` の値をコピーします。stringify の最後の 2 は字下げ幅、ツリーに渡す 1 は最初に開く深さです。全体が引用符に囲まれ、中にエスケープされた引用符が並ぶ場合は二重に文字列化していないか確認します。",
      ),
    ],
  },
  {
    slug: "json-formatter-python",
    companion: "json-diff",
    captions: ["Terminal", "终端命令", "ターミナル"],
    terms: [
      "json formatter python",
      "python pretty print json file",
      "python json.tool unicode",
    ],
    related: [
      "json-formatter-notepad-plus-plus",
      "format-json-large-integers",
      "json-formatter-js",
    ],
    sources: [
      [
        "Python · json.tool",
        "https://docs.python.org/3/library/json.html#command-line-interface",
      ],
    ],
    code: "python3 -m json.tool --indent 2 --no-ensure-ascii fare.json fare.pretty.json",
    localized: [
      article(
        "Python JSON Formatter for Files With Unicode Text",
        "Pretty print a UTF-8 JSON file with Python’s json.tool command. Keep Japanese text readable, write to a separate file and check the parsed values.",
        "A fare export is easy to review until the city appears as a series of Unicode escapes. Python’s built-in JSON formatter can write the actual characters in an indented copy. Save the sample as `fare.json` in UTF-8 and run the command from the folder containing that file.",
        "Write the result to a separate path",
        "Use Python 3.9 or newer for these options. Substitute `py -3` for `python3` if you use the Windows launcher. The first path is your input. Pick an unused filename for the second path so an earlier review copy stays intact. Omit that path if you only want to preview the result in the terminal.",
        "Verify the city survived the round trip",
        "Open `fare.pretty.json` as UTF-8 and look for 東京. The flag `--no-ensure-ascii` changes how Python writes characters. Both an escaped city and the literal characters can represent the same string. Load the two files with `json.load` and compare their city fields to check the value. For a quick visual check, open the original in the online formatter alongside the terminal output.",
      ),
      article(
        "用 Python 格式化 JSON 文件，保留可读的中文和日文",
        "用 Python 的 json.tool 把 UTF-8 文件另存为带缩进的副本，避免汉字变成 Unicode 转义序列，并核对转换前后的城市名。",
        "票价文件里的城市名变成一串 Unicode 转义后，人工核对很吃力。Python 自带的 JSON 格式化工具可以在副本里直接写出汉字。用 UTF-8 把示例保存为 `fare.json`，进入文件所在目录。",
        "把结果写到新文件",
        "下面的选项适用于 Python 3.9 及以上版本。使用 Windows 启动器时，可把 `python3` 换成 `py -3`。第一个路径是输入文件，第二个路径选一个没用过的文件名，避免覆盖旧副本。只想在终端预览就省略第二个路径。",
        "确认城市名没有变",
        "用 UTF-8 打开 `fare.pretty.json`，找到「東京」。`--no-ensure-ascii` 控制字符的写出方式，转义序列和原字符可能代表同一段文字。分别用 `json.load` 读入两份文件，比较 city 字段即可核对实际值。也可以在本站打开原文件，和终端的输出并排查看。",
      ),
      article(
        "Python で JSON ファイルを日本語のまま整形する",
        "Python 標準の json.tool で UTF-8 の JSON を別ファイルに整形します。日本語をそのまま表示し、読み込んだ都市名を比較する手順です。",
        "運賃データの都市名が Unicode エスケープで並ぶと目視確認が難しくなります。Python 標準の JSON 整形機能なら日本語を直接書き出せます。例を UTF-8 の `fare.json` として保存し、そのフォルダーでコマンドを実行します。",
        "出力先には別の名前を指定する",
        "このオプションは Python 3.9 以降で使えます。Windows ランチャーでは `python3` を `py -3` に置き換えます。最初のパスは入力です。次のパスには未使用の名前を選ぶと以前の出力を残せます。画面で見るだけなら出力先を省略します。",
        "都市名を読み直して確認する",
        "`fare.pretty.json` を UTF-8 で開き、東京と表示されるか確認します。`--no-ensure-ascii` は文字の出力方法を変えます。エスケープ表記でも同じ文字列を表せるため、両方を `json.load` で読み込んで city の値を比べると確実です。元のファイルをブラウザーで開いて見比べることもできます。",
      ),
    ],
  },
  {
    slug: "json-formatter-notepad-plus-plus",
    companion: "json-minifier",
    captions: ["Original log line", "原始日志行", "元のログ"],
    terms: [
      "json formatter notepad ++",
      "json formatter notepad++",
      "notepad++ format json selection",
      "notepad++ json formatter plugin",
    ],
    related: [
      "json-formatter-vscode",
      "json-formatter-python",
      "format-escaped-json-string",
    ],
    sources: [
      [
        "JsonTools · Notepad++",
        "https://github.com/molsonkiko/JsonToolsNppPlugin/blob/main/docs/README.md",
      ],
    ],
    code: '09:14 INFO {"job":"sync","stats":{"read":50,"written":48}} done',
    localized: [
      article(
        "Notepad++ JSON Formatter for a Selection Inside a Log",
        "Use JsonTools in Notepad++ to pretty print one JSON object inside a log. Keep the timestamp outside the selection and protect one-record-per-line files.",
        "The sync job read 50 records and wrote 48. You want to see those counters together, but a timestamp and a status word surround the JSON. A Notepad++ formatter can work on a selection, so the rest of the log can stay in place.",
        "Select the whole object, including both closing braces",
        "Work in a scratch tab. If needed, find JsonTools in Plugins Admin and install it. Paste the log line below. Select from the first opening brace through the last closing brace. Leave the time, INFO and `done` outside. Choose Plugins → JsonTools → Pretty-print current JSON file with that selection active.",
        "Keep the machine-readable log intact",
        "Check that the two counts sit under `stats` and that the surrounding words are unchanged. If you stop at the first closing brace, the selection ends inside the outer object and parsing fails. Keep this expanded view in the scratch tab. Writing a multiline object back into JSON Lines would break the rule that each physical line holds a complete value.",
      ),
      article(
        "Notepad++ 怎样只格式化日志中选中的 JSON",
        "用 Notepad++ 的 JsonTools 单独排版日志中的对象，避开时间戳和状态文字，判断嵌套花括号的选区边界，保留原始逐行日志。",
        "同步任务读了 50 条，只写入 48 条。想对照两个计数，JSON 两边却夹着时间戳和状态文字。用 Notepad++ 的选区格式化，只处理对象就够了。",
        "别漏掉第二个右花括号",
        "新建临时标签页。还没安装 JsonTools 时，在插件管理器 Plugins Admin 中搜索并安装。粘贴下面的日志，从第一个左花括号一直选到最后一个右花括号。时间、INFO 和 `done` 都留在选区外。保持选中，执行 Plugins → JsonTools → Pretty-print current JSON file。",
        "保留按行读取的原始文件",
        "检查两个计数是否都在 `stats` 下面，前后的日志文字是否还在。只选到第一个右花括号时，外层对象还没闭合，解析就会失败。把展开的结果留在临时页。若原文件是 JSON Lines，直接保存多行对象会破坏每个物理行包含一个完整值的约定。",
      ),
      article(
        "Notepad++ でログ内の選択した JSON だけを整形する",
        "Notepad++ の JsonTools でタイムスタンプを除いた部分だけを整形します。入れ子の括弧の範囲を確認し、行単位のログを元のまま残します。",
        "同期処理で読み込んだ件数は 50、書き込んだ件数は 48 です。比較したい JSON の前後には時刻と状態が付いています。Notepad++ の選択範囲を使えばオブジェクトだけを整形できます。",
        "末尾の閉じ括弧を二つとも含める",
        "作業用タブを開きます。必要なら Plugins Admin で JsonTools を検索してインストールします。次のログを貼り、最初の開き波括弧から最後の閉じ波括弧までを選びます。時刻、INFO、`done` は含めません。選択したまま Plugins → JsonTools → Pretty-print current JSON file を実行します。",
        "機械が読むログは元のまま残す",
        "二つの件数が `stats` の下にあり、前後の文字が変わっていないか確認します。最初の閉じ括弧で止めると外側が閉じず解析に失敗します。展開した結果は作業用タブに残してください。JSON Lines に複数行の値を書き戻すと、物理的な 1 行に一つの値という形式が崩れます。",
      ),
    ],
  },
  {
    slug: "format-escaped-json-string",
    companion: "json-escape-unescape",
    captions: ["After decoding once", "解码一次之后", "1 回デコードした結果"],
    terms: [
      "how to format escaped json string",
      "json formatter remove backslashes",
      "pretty print double encoded json",
    ],
    related: [
      "json-formatter-js",
      "json-formatter-and-validator-errors",
      "json-formatter-notepad-plus-plus",
    ],
    sources: [
      [
        "RFC 8259 · Strings",
        "https://www.rfc-editor.org/rfc/rfc8259.html#section-7",
      ],
    ],
    code: String.raw`{"room":"B2","note":"first\nsecond"}`,
    localized: [
      article(
        "How to Format an Escaped JSON String With Backslashes",
        "Decode a double-encoded JSON string one layer at a time. Recover a room object while preserving the newline escape inside its note field.",
        "The formatter accepts your input, yet the output stays on one line with backslashes everywhere. Check the first character. Here it is a double quote. The entire document is one string, and the braces inside that string count as text. There is no object to indent yet.",
        "Unwrap exactly one layer",
        "Copy the complete example, including both outer quotes, into JSON Escape / Unescape and select Decode. The first character should now be an opening brace. Copy that result into JSON Formatter. You should see two fields, `room` and `note`. The intermediate text looks like this before indentation.",
        "Leave the remaining newline escape alone",
        "The remaining `\\n` represents a line break inside the note when software reads the value. Removing the backslash would leave a literal letter n. Replacing it with a physical line break inside the quotes would make the JSON invalid. Stop decoding once the expected object appears. If only one field of a larger response is encoded, work on a copy of that field alone.",
      ),
      article(
        "带反斜杠的 JSON 字符串怎么格式化",
        "JSON 校验通过却无法展开？分两步解开被二次编码的字符串，还原房间信息对象，同时保留备注中的换行转义。",
        "校验通过了，格式化后却还是一长串反斜杠。看第一个字符，这里是双引号。整个文档只有一个字符串，花括号也属于字符串内容，所以还没有对象可以展开。",
        "先只解开一层",
        "连同最外面的双引号，把完整示例复制到「JSON 转义与还原」，选择「解码」。现在第一个字符应该是左花括号。把结果贴回 JSON 格式化工具，就能看到 `room` 和 `note` 两个字段。解码后、排版前的文本如下。",
        "留下备注里的换行转义",
        "剩下的 `\\n` 表示程序读取备注后会得到一个换行。删掉反斜杠会留下字母 n，在引号里直接按回车又会造成语法错误。看到预期对象就可以停止解码。如果整份响应中只有一个字段被二次编码，只复制那个字段的值来处理。",
      ),
      article(
        "バックスラッシュを含む JSON 文字列を整形する方法",
        "検証を通っても展開できない二重エンコードの JSON を 1 段階だけ戻し、メモ内の改行を残したままオブジェクトを整形します。",
        "検証に成功してもバックスラッシュが並んだ 1 行のままなら、先頭を確認してください。この例は二重引用符で始まります。文書全体が一つの文字列なので、中の括弧も文字として扱われ、まだ字下げできる階層がありません。",
        "外側を 1 段階だけ戻す",
        "外側の引用符も含めて例全体を JSON エスケープのツールに貼り、「デコード」を選びます。先頭が開き波括弧に変わります。結果を JSON 整形に貼ると `room` と `note` が見えます。字下げ前の状態は次のとおりです。",
        "メモの改行記号は残す",
        "残った `\\n` は値を読み込むと改行になります。バックスラッシュを消すと文字の n だけが残ります。引用符の中で直接改行すると構文エラーになります。目的のオブジェクトに戻ったら処理を止めます。応答の一部だけが二重に変換されている場合はその値だけをコピーして試してください。",
      ),
    ],
  },
  {
    slug: "format-json-large-integers",
    companion: "json-minifier",
    captions: [
      "JavaScript console",
      "JavaScript 控制台",
      "JavaScript コンソール",
    ],
    terms: [
      "json formatter for large integers",
      "json formatter bigint",
      "pretty print json without rounding large numbers",
    ],
    related: [
      "json-formatter-js",
      "json-formatter-python",
      "compare-json-key-order",
    ],
    sources: [
      [
        "MDN · JSON.parse",
        "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse",
      ],
      [
        "RFC 8259 · Numbers",
        "https://www.rfc-editor.org/rfc/rfc8259.html#section-6",
      ],
    ],
    code: `const raw = '{"parcel":9007199254740993,"mass":1.200e-8}';
JSON.stringify(JSON.parse(raw))
// {"parcel":9007199254740992,"mass":1.2e-8}`,
    localized: [
      article(
        "How to Format Large JSON Integers Without Rounding IDs",
        "Test a JSON formatter with 9007199254740993. See why a JavaScript round trip changes a parcel ID and how to check the original digits after formatting.",
        "One digit can send a parcel lookup to the wrong record. Before formatting a batch of tracking data, try a number just above JavaScript’s safe integer range. Save the original response text so you have something reliable to compare against.",
        "Try the same parcel in JavaScript",
        "Run this snippet in a console. JavaScript parses the parcel number into a Number that cannot represent this particular integer exactly. The final digit changes from 3 to 2. The mass also looks different, but dropping the two trailing zeros in its exponent notation leaves the numerical value unchanged.",
        "Compare the original characters",
        "Open the example in JSON Formatter, then switch to Minify. The tool checks syntax and copies the original number tokens when laying out the text. Look for the final 3 and the spelling `1.200e-8`. If the input already ends in 2, retrieve the raw response again. No formatter can reconstruct a digit lost upstream. When designing an API, consider sending identifiers as strings if both sides agree on that type.",
      ),
      article(
        "格式化 JSON 时怎样保留长整数 ID 的每一位",
        "用 9007199254740993 测试 JSON 格式化工具，对比 JavaScript 解析前后的包裹编号，并区分精度损失与科学计数法写法变化。",
        "包裹编号只差一位就可能查到另一条记录。在批量排版物流数据前，先用一个刚超过 JavaScript 安全整数范围的数做实验。保留原始响应文本，核对时才有依据。",
        "在 JavaScript 控制台试同一个编号",
        "运行下面的代码。JavaScript 解析时用 Number 表示包裹编号，无法精确表示这个整数，末位从 3 变成了 2。质量字段看起来也变了，但科学计数法中尾部两个零省略后，数值依然相等。",
        "对照原文逐位核实",
        "在 JSON 格式化工具中打开示例，再切到「压缩」。本站校验语法后直接按原文排版数字，检查编号尾部的 3 和 `1.200e-8` 是否都保留。如果输入时末位已经是 2，需要重新拿到原始响应，无法靠格式化找回丢失的数字。设计接口时，若两端都接受字符串类型，可以用字符串传递标识符。",
      ),
      article(
        "JSON 整形で大きな整数の ID を末尾まで保つ方法",
        "9007199254740993 を使って JavaScript で荷物番号の末尾が変わる理由を確かめ、指数表記の変化と数値の精度低下を見分けます。",
        "荷物番号が 1 桁違うだけで別の配送記録にたどり着きます。まとめて整形する前に、JavaScript の安全な整数の範囲を少し超える数で試します。比較用に元の応答テキストを残しておきます。",
        "同じ番号を JavaScript で読み込む",
        "次のコードをコンソールで実行します。解析時に使われる Number ではこの整数を正確に表せず、末尾が 3 から 2 に変わります。質量の表記も変わりますが、仮数の末尾のゼロを二つ省いても数値は同じです。",
        "元の文字列と照合する",
        "JSON 整形で例を開き「圧縮」に切り替えます。このツールは構文を検証した後、数値の元の表記を使って整形します。末尾の 3 と `1.200e-8` を確認します。入力がすでに 2 で終わっている場合は元の応答を取得し直してください。失われた桁は復元できません。API 設計時は双方で合意できれば ID を文字列として渡す方法もあります。",
      ),
    ],
  },
];

// English additions retain the established canonical URLs and translated entries.
formatterGuides.find(
  (g) => g.slug === "format-json-large-integers",
).localized[0].updated = "2026-12-18";
formatterGuides.find(
  (g) => g.slug === "format-json-large-integers",
).localized[0].extraSections = [
  {
    heading: "Compare raw digits before and after a parse",
    paragraphs: [
      "I keep the raw JSON token visible when comparing formatters. The literal 9007199254740993 is valid JSON, but an ordinary JavaScript Number parse can already change its last digit. Converting that rounded value to BigInt afterward cannot recover the original token. Formatting source text and performing arithmetic are different operations.",
      "The lossless formatter keeps the original numeric spelling, including exponent notation and duplicate member names, while adding indentation. The JSONL converter uses the same principle when framing complete records. When a workflow actually needs parsed application values, I choose a string-ID contract or a suitable lossless parser and test every consumer in the round trip.",
      "I also distinguish this issue from JSON.stringify refusing a JavaScript BigInt value. That exception needs a deliberate serialization representation, such as a field-specific decimal string. A test should compare the received identifier with the source digits, not merely check that parsing succeeded. The companion BigInt serialization guide includes a runnable replacer and the boundary cases.",
    ],
  },
];
formatterGuides.find(
  (g) => g.slug === "format-escaped-json-string",
).localized[0].updated = "2026-12-18";
formatterGuides.find(
  (g) => g.slug === "format-escaped-json-string",
).localized[0].extraSections = [
  {
    heading: "Stop after the intended encoding layer",
    paragraphs: [
      "I check the type returned by each decode before applying another transformation. A JSON string containing object-shaped text requires one parse to read that string, and a separate parse if the application contract says its contents are another JSON document. A normal object containing a backslash in a path or an escaped newline does not imply that an extra document layer exists.",
      "For a small test I preserve an identifier such as 007 as a quoted string and compare it after decoding. I also keep a literal backslash-containing value. Deleting all backslashes with a regular expression can damage those values even when the output looks easier to read. The correct operation follows the producer’s encoding boundary.",
      "After unwrapping the intended layer, run a syntax check and inspect the resulting value type. If an API expects an object and the decoded result is still a string, document the producer’s double-encoding behavior instead of silently adding an unlimited decode loop. For a response that starts with HTML, use the HTTP response diagnosis; unescaping cannot turn a login page into the expected API data.",
    ],
  },
];
