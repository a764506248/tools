// Each localized pair contains a question and an answer, in en, zh and ja order.
export const toolQA = {
  "jpg-to-png": {
    source: ["Reddit", "https://www.reddit.com/r/linuxquestions/comments/pk0c3u/"],
    localized: [
      [
        "Can I convert several JPGs to PNG without losing their filenames?",
        "Select SKU-0007.jpg and Item Two.jpeg together. Download the ZIP and check for SKU-0007.png and Item Two.png. If two names differ only by extension or case, the converter keeps both and adds an available suffix such as -2 to the later file. Each batch can contain up to 16 images. If a file cannot be decoded, remove it and try the batch again.",
      ],
      [
        "怎样把多张 JPG 批量转成 PNG 并保留原文件名？",
        "同时选择 SKU-0007.jpg 和 Item Two.jpeg，下载 ZIP 后核对 SKU-0007.png 和 Item Two.png。如果两个文件名只差扩展名或大小写，转换器会保留两张图，给后出现的重名文件加上可用后缀，例如 -2。一次最多转换 16 张。如果有图片解码失败，移除该文件后重试。",
      ],
      [
        "ファイル名を保持したまま複数の JPG を PNG に変換できますか？",
        "SKU-0007.jpg と Item Two.jpeg を一緒に選び、保存した ZIP に SKU-0007.png と Item Two.png があることを確認します。拡張子や大文字・小文字だけが違う名前は両方保存し、後のファイルに -2 などの空いている番号を付けます。一度に変換できるのは 16 枚までです。読み込めない画像があれば外して再試行します。",
      ],
    ],
  },
  "regex-tester": {
    source: [
      "Reddit",
      "https://www.reddit.com/r/regex/comments/1ywvey5/why_wont_my_regex_match_a_string_containing_both/",
    ],
    localized: [
      [
        "Why does my regex split text that contains spaces and underscores?",
        "With the default gu flags, use [A-Za-z0-9_ ]+ and try alpha_beta gamma, then copy alpha_beta gamma (the gap in the second sample is a non-breaking space, U+00A0). The first sample gives one match. The second gives alpha_beta and gamma. To accept both space characters, try [A-Za-z0-9_ \\u00A0]+ and check that the second sample now gives one match. JavaScript \\s also matches tabs and line breaks. A character class allows any of its listed characters to appear. This tester uses JavaScript, so enter the pattern without Python's r-string wrapper.",
      ],
      [
        "为什么正则允许空格和下划线，却把一段文字拆成了两个匹配？",
        "保留默认 gu 标志，输入模式 [A-Za-z0-9_ ]+。先试 alpha_beta gamma，再复制 alpha_beta gamma（第二个样例用的是不换行空格 U+00A0）。第一个样例匹配整段，第二个只得到 alpha_beta 和 gamma。要接收这两种空格，用 [A-Za-z0-9_ \\u00A0]+，再确认第二个样例恢复为一处匹配。JavaScript 的 \\s 还会匹配制表符和换行。字符类允许其中任意字符出现。此工具用 JavaScript 执行，输入时去掉 Python 的 r 字符串包装。",
      ],
      [
        "空白とアンダースコアを許可した正規表現で、なぜ文字列が分かれて一致しますか？",
        "既定の gu フラグで [A-Za-z0-9_ ]+ を入力します。alpha_beta gamma を試し、次に alpha_beta gamma をコピーしてください。後者の空白は改行しない空白 U+00A0 です。普通の空白では全体が一致し、後者では alpha_beta と gamma が別々に一致します。両方を許可するには [A-Za-z0-9_ \\u00A0]+ を試し、後者も全体が一致することを確認します。JavaScript の \\s はタブや改行にも一致します。文字クラスは列挙した文字のいずれかを許可します。このツールでは Python の r 文字列の記法を外してパターンを入力します。",
      ],
    ],
  },
  "csv-to-json": {
    source: [
      "GitHub",
      "https://github.com/mholt/PapaParse/issues/1024",
    ],
    localized: [
      [
        "Why did my CSV header become value_1 in the JSON output?",
        'Paste id,value,value on the first line and 007,planned,actual on the second. Check the status for "value" → "value_1" and the output for both values and the string "007". The converter gives repeated headers distinct keys so both columns survive. For a predictable schema, name the columns planned_value and actual_value in the CSV and run the conversion again.',
      ],
      [
        "为什么 CSV 表头在 JSON 结果里变成了 value_1？",
        '第一行输入 id,value,value，第二行输入 007,planned,actual。转换后状态栏会显示 "value" → "value_1"，结果保留两列的值和字符串 "007"。转换器为同名列分配不同的键，保留每一列的数据。如果下游要求固定字段名，请在 CSV 中把两列命名为 planned_value 和 actual_value，再重新转换。',
      ],
      [
        "CSV の列名が JSON の出力で value_1 になるのはなぜですか？",
        '1 行目に id,value,value、2 行目に 007,planned,actual を入力します。ステータスに "value" → "value_1" と表示され、出力には両列の値と文字列 "007" が残ります。重複した列名には異なるキーを付けて各列の値を保持します。決まったキーが必要な場合は、CSV の列名を planned_value と actual_value に変更して再度変換します。',
      ],
    ],
  },
  "timestamp-converter": {
    source: [
      "Reddit",
      "https://www.reddit.com/r/excel/comments/1jw3jmq/converting_unix_timestamp_like_167253e12_into/",
    ],
    localized: [
      [
        "How do I convert a Unix timestamp from Excel when it displays as 1.7E+12?",
        "Check the formula bar for the full value. If the copied text has been rounded, retrieve the original value from the source export. To check one row, paste 1700000000123 here, select Milliseconds, and look for 2023-11-14T22:13:20.123Z in the UTC field. For a column in Excel, enter =DATE(1970,1,1)+A2/86400000, format the result as a date and time, and fill down. The formula gives UTC when the source value is Unix milliseconds.",
      ],
      [
        "Excel 把 Unix 时间戳显示成 1.7E+12，怎么换算成日期？",
        "先在公式栏查看完整数值。如果复制出来的文本已被四舍五入，就从原始导出文件找回完整数字。单条核对时，在此输入 1700000000123 并选择毫秒，UTC 字段应显示 2023-11-14T22:13:20.123Z。要在 Excel 中批量换算，在新列输入 =DATE(1970,1,1)+A2/86400000，把结果设为日期和时间格式，再向下填充。源值为 Unix 毫秒时，公式算出的是 UTC 时间。",
      ],
      [
        "Excel で 1.7E+12 と表示された Unix 時刻を日時に変換するには？",
        "数式バーで元の桁を確認します。コピーした文字列が丸められている場合は、元のエクスポートから完全な値を取得してください。このツールに 1700000000123 を入力してミリ秒を選ぶと、UTC 欄に 2023-11-14T22:13:20.123Z と表示されます。Excel の列をまとめて変換する場合は =DATE(1970,1,1)+A2/86400000 を入力し、表示形式を日時に設定して下にコピーします。元の値が Unix ミリ秒なら、計算結果は UTC の日時です。",
      ],
    ],
  },
  "json-validator": {
    source: [
      "Stack Overflow",
      "https://stackoverflow.com/questions/53329918/an-instance-of-needing-double-json-parse-for-text-response",
    ],
    localized: [
      [
        "Why is my API response valid JSON but reported as a string?",
        String.raw`Paste "{\"status\":\"ok\"}", including the outer quotes. The validator reports type "string". Paste {"status":"ok"} and it reports type "object". If the client expects an object, check whether the server serialized the response twice. Decode a single layer with JSON Escape / Unescape to inspect the inner text.`,
      ],
      [
        "为什么接口响应通过了 JSON 校验，类型却是字符串？",
        String.raw`粘贴 "{\"status\":\"ok\"}"，保留最外层引号，结果的 type 是 "string"。再粘贴 {"status":"ok"}，type 会变为 "object"。如果客户端预期收到对象，检查服务端是否序列化了两次。可用 JSON 转义与还原解开一层，查看里面的文本。`,
      ],
      [
        "API の応答は有効な JSON なのに、なぜ文字列と判定されますか？",
        String.raw`外側の引用符も含めて "{\"status\":\"ok\"}" を貼り付けると、type は "string" になります。{"status":"ok"} では "object" です。クライアントがオブジェクトを想定している場合は、サーバーで二重にシリアライズしていないか確認してください。JSON エスケープ変換で一段分を戻すと中身を確認できます。`,
      ],
    ],
  },
  "jsonl-validator": {
    source: [
      "Stack Overflow",
      "https://stackoverflow.com/questions/30146703/json-parse-syntaxerror-unexpected-token-while-parsing-file-with-json",
    ],
    localized: [
      [
        "Why does JSON.parse fail on the second line of my log export?",
        'Put {"event":"open"} on line 1 and {"event":"close"} on line 2. The JSONL Validator should count two valid object lines. A parser expecting a single JSON document consumes the first object and then encounters extra data. If your importer expects a JSON array, wrap the records in brackets and separate them with a comma.',
      ],
      [
        "为什么导出的日志在第二行触发 JSON.parse 错误？",
        '第一行输入 {"event":"open"}，第二行输入 {"event":"close"}，JSONL 校验器应识别出两行有效对象。把整个文件当成一份 JSON 解析时，第二个对象会被视为多余内容。如果导入程序要求 JSON 数组，给这些对象加上方括号，并用逗号分隔。',
      ],
      [
        "ログの書き出し結果を JSON.parse に渡すと、なぜ 2 行目で失敗しますか？",
        '1 行目に {"event":"open"}、2 行目に {"event":"close"} を入力すると、JSONL 検証で有効なオブジェクトが 2 行と表示されます。単一の JSON 文書として読むと、最初のオブジェクトの後に余分なデータがあると判定されます。取り込み先が配列を要求する場合は、全体を角括弧で囲み、オブジェクトをカンマで区切ります。',
      ],
    ],
  },
  "json-to-csv": {
    source: [
      "Stack Overflow",
      "https://stackoverflow.com/questions/74466994/import-csv-file-into-excel-without-losing-leading-zeroes",
    ],
    localized: [
      [
        "Why does Excel show SKU 00123 as 123 after export?",
        'Convert [{"sku":"00123","qty":2}] and open the downloaded CSV in a text editor. The data row should read 00123,2. Excel can infer that the SKU is a number on open. Import the CSV and set the sku column to Text before loading it, then confirm that the cell still reads 00123.',
      ],
      [
        "为什么导出的 SKU 00123 在 Excel 里变成了 123？",
        '转换 [{"sku":"00123","qty":2}]，再用文本编辑器打开下载的 CSV。数据行应为 00123,2。Excel 直接打开时可能把 SKU 识别成数字。改用导入功能，在加载前把 sku 列设为文本，再核对单元格是否显示 00123。',
      ],
      [
        "CSV に書き出した SKU の 00123 が、Excel ではなぜ 123 になりますか？",
        '[{"sku":"00123","qty":2}] を変換し、CSV をテキストエディターで開くと、データ行は 00123,2 になります。Excel で直接開くと SKU が数値と判定されることがあります。CSV の取り込み時に sku 列をテキスト型に指定し、セルに 00123 と表示されることを確認してください。',
      ],
    ],
  },
  "url-parser": {
    source: [
      "Stack Overflow",
      "https://stackoverflow.com/questions/5450190/how-to-encode-the-plus-symbol-in-a-url",
    ],
    localized: [
      [
        "Why did the plus sign disappear from a query parameter?",
        "Compare https://example.org/search?q=A+B with https://example.org/search?q=A%2BB in URL Parser. The first query value appears as A B and the second as A+B. If the plus sign belongs to the value, enter q=A+B as raw input in URL Query Builder and use its q=A%2BB output.",
      ],
      [
        "为什么 URL 参数里的加号变成了空格？",
        "在 URL 解析器中分别试试 https://example.org/search?q=A+B 和 https://example.org/search?q=A%2BB。前者的参数值显示为 A B，后者显示为 A+B。如果值里需要保留加号，在 URL 参数生成器中原样输入 q=A+B，使用生成的 q=A%2BB。",
      ],
      [
        "URL のクエリ値に入れたプラス記号が、なぜ空白になりますか？",
        "URL 解析で https://example.org/search?q=A+B と https://example.org/search?q=A%2BB をそれぞれ試してください。前者の値は A B、後者は A+B です。値にプラス記号を含める場合は、クエリ文字列生成に q=A+B をそのまま入力し、出力された q=A%2BB を使います。",
      ],
    ],
  },
  "qr-code-decoder": {
    source: [
      "Stack Overflow",
      "https://stackoverflow.com/questions/13097509/how-to-read-qr-codes-without-securing-marginquiet-zone",
    ],
    localized: [
      [
        "Why does a QR code scan before cropping but fail afterwards?",
        "Try decoding the original screenshot and the crop. If the crop sits flush against the code, make another copy that keeps the clear border on all four sides. If the original still has every square but no border, try adding a plain light margin about four QR squares wide. For a QR you created, confirm that the decoded text matches the input exactly.",
      ],
      [
        "为什么同一张二维码截图，裁剪前能扫，裁剪后却扫不出来？",
        "分别选择原截图和裁剪版进行本地识别。如果裁剪边缘紧贴二维码，重新裁剪并保留四周留白。如果原图保留了所有方格但缺少留白，可以试着补一圈约四个二维码小方格宽的浅色边。用自己生成的二维码测试时，核对解码出的文本是否与输入完全一致。",
      ],
      [
        "同じ QR コードが、画像を切り抜くと読み取れなくなるのはなぜですか？",
        "元のスクリーンショットと切り抜き後の画像をそれぞれ読み取ります。コードの端ぎりぎりで切った場合は、四辺の余白を残して切り抜き直します。すべてのマス目が残っていて余白だけがない場合は、マス目約 4 個分の明るい余白を追加して試してください。自分で作ったコードなら、読み取った文字列が元の入力と一致するか確認できます。",
      ],
    ],
  },
  "image-compressor": {
    source: [
      "Stack Overflow",
      "https://stackoverflow.com/questions/26049403/how-to-compress-png-images-when-exporting-from-canvas-using-todataurl",
    ],
    localized: [
      [
        "How can I tell if reducing PNG colors helps me meet an upload limit?",
        "With the same image and maximum width, compare PNG exports at quality 100 and 60. Check the byte counts and zoom in on gradients and translucent edges, where a smaller palette can show banding or change the appearance. If the tool kept the original, try a smaller width or use WebP if your upload accepts it.",
      ],
      [
        "怎么判断减少 PNG 颜色能不能满足上传大小限制？",
        "用同一张图和相同的最大宽度，分别以质量 100 和 60 导出 PNG。对比字节数，再放大查看渐变和半透明边缘，确认减色后有没有色阶断层或外观变化。如果工具保留了原文件，可以减小宽度，或在平台支持时改用 WebP。",
      ],
      [
        "PNG の色数を減らしてアップロード上限に収まるか、どう確認しますか？",
        "同じ画像と最大幅で、品質 100 と 60 の PNG を書き出します。バイト数を比べ、グラデーションや半透明の輪郭を拡大して、色数を減らした影響が見えないか確認します。元ファイルが保持された場合は、幅を下げるか、アップロード先が対応していれば WebP を試してください。",
      ],
    ],
  },
  "m3u8-player": {
    source: ["GitHub", "https://github.com/video-dev/hls.js/issues/322"],
    localized: [
      [
        "Why does my stream work in a desktop player but fail in the browser?",
        "Paste a playlist you control and inspect the browser’s Network panel during playback. Check the manifest and the first media segment separately. A manifest returning HTTP 200 only confirms that request succeeded. If the browser reports a CORS error for the segment, configure its serving host to allow requests from the web player’s origin, then retry and confirm playback advances.",
      ],
      [
        "为什么桌面播放器能播，浏览器里的 M3U8 播放器却失败？",
        "输入你有权限管理的播放列表，在播放时打开浏览器开发者工具的网络面板，分别检查清单和首个媒体分片。清单返回 HTTP 200 只说明该请求成功。如果分片报告 CORS 错误，在分片服务器上允许网页播放器来源的跨域请求，再重试并确认播放进度正常推进。",
      ],
      [
        "デスクトッププレーヤーでは再生できるのに、ブラウザーではなぜ失敗しますか？",
        "自分で管理しているプレイリストを入力し、開発者ツールのネットワーク欄でマニフェストと最初のメディアセグメントを個別に確認します。マニフェストの HTTP 200 は、その要求が成功したことを示します。セグメントに CORS エラーが出る場合は、配信元でウェブプレーヤーのオリジンからの要求を許可し、再生が進むか確認します。",
      ],
    ],
  },
  "json-diff": {
    source: [
      "Stack Overflow",
      "https://stackoverflow.com/questions/19435340/json-difference-between-explicitly-setting-a-field-to-null-vs-not-passing-that-f",
    ],
    localized: [
      [
        "How do I spot a field that went from missing to explicitly null?",
        'Compare {"id":7} on the left with {"id":7,"nickname":null} on the right. The result at /nickname has after set to null and no before field. Reverse the inputs and the result has before set to null and no after field. Check both directions when reviewing an API contract or a partial update.',
      ],
      [
        "怎么识别接口从省略字段变成显式返回 null？",
        '左侧输入 {"id":7}，右侧输入 {"id":7,"nickname":null}。差异路径是 /nickname，结果里 after 为 null，before 字段缺失。对调输入后，before 为 null，after 字段缺失。在核对接口契约或部分更新语义时，可以用这组输入对照。',
      ],
      [
        "省略されていたフィールドが明示的に null になったら、どう見分けますか？",
        '左に {"id":7}、右に {"id":7,"nickname":null} を入力します。差分の /nickname では after が null になり、before フィールドは省略されます。左右を入れ替えると before が null になり、after が省略されます。API 仕様や部分更新の確認に使えます。',
      ],
    ],
  },
};
