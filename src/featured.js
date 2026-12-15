export const urlId = "url-encoder-decoder",
  jsonId = "json-formatter";
export function featuredEditor(id, t, icon) {
  if (id === "qr-code-generator") {
    const preview = t("Live preview", "实时预览", "ライブプレビュー");
    return `<div class="panes qr-editor">
      <div>
        <div class="bar"><label for="input"><strong>${t("URL or text", "网址或文字", "URL またはテキスト")}</strong></label>
          <div class="row"><button id="sample">${icon("FileText", 15)}${t("Use sample", "填入示例", "サンプル")}</button><button id="clear">${icon("Trash", 15)}${t("Clear", "清空", "クリア")}</button></div>
        </div>
        <textarea id="input" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" placeholder="${t("Paste a link or type a message…", "粘贴网址或输入文字…", "URL を貼り付けるか、テキストを入力…")}"></textarea>
        <div class="qr-meta"><span id="length">0 B</span><span>PNG · 768 × 768 px</span></div>
      </div>
      <div>
        <div class="bar"><strong class="live">${preview}</strong>
          <button id="download" disabled class="primary" disabled>${icon("Download", 16)}${t("Download PNG", "下载 PNG", "PNG を保存")}</button>
        </div>
        <div class="preview" id="preview">
          <canvas hidden role="img" aria-label="${t("QR code", "二维码", "QR コード")}"></canvas>
          <div role="status">${icon("QrCode", 42)}<span>${t("Your QR code will appear here", "输入后，这里会显示二维码", "入力するとここに QR コードが表示されます")}</span></div>
        </div>
      </div>
    </div>`;
  }
  if (id !== urlId && id !== jsonId) return "";
  const url = id === urlId;
  const mode = url
    ? [
        ["encode", t("Encode", "编码", "エンコード")],
        ["decode", t("Decode", "解码", "デコード")],
      ]
    : [
        ["format", t("Format", "格式化", "整形")],
        ["minify", t("Minify", "压缩", "圧縮")],
        ["validate", t("Validate", "校验", "検証")],
      ];
  const select = (key, label, choices) =>
    `<select id="${key}" aria-label="${label}">${choices.map(([k, name]) => `<option value="${k}">${name}</option>`).join("")}</select>`;
  const params = url
    ? select("scope", t("Encoding rules", "编码规则", "変換方式"), [
        ["component", t("URL component", "URL 组件", "URL の一部")],
        ["form", t("Form value (+)", "表单值 (+)", "フォーム値 (+)")],
        ["uri", t("Full URL", "完整网址", "URL 全体")],
        ["strict", "RFC 3986"],
      ])
    : select("n", t("Indentation", "缩进", "インデント"), [
        ...[2, 4, 1, 3, 6, 8, 10].map((n) => [
          n,
          n + t(n === 1 ? " space" : " spaces", " 空格", " スペース"),
        ]),
        ["tab", t("Tabs", "制表符", "タブ")],
      ]);
  const input = t("Input", "输入", "入力"),
    output = t("Live output", "实时输出", "リアルタイム出力");
  return `<div class="options">${select("mode", t("Mode", "模式", "モード"), mode)}${params}${url ? `<button id="reverse" disabled>${t("Swap", "交换", "入れ替え")} ⇄</button>` : `<button id="load-json">${t("Open JSON file", "打开 JSON 文件", "JSON ファイルを開く")}</button><input type="file" id="json-file" hidden accept=".json,application/json,text/plain">`}</div>
 <div class="panes"><div><div class="bar"><strong>${input}</strong><div class="row"><button id="sample">${icon("FileText", 15)}${t("Use sample", "填入示例", "サンプル")}</button><button id="clear">${icon("Trash", 15)}${t("Clear", "清空", "クリア")}</button></div></div>
 <textarea id="input" aria-label="${input}" spellcheck="false" autocomplete="off">${url ? "A+B &amp; C 上海" : '{"id":9007199254740993,"items":["tea","milk"],"active":true}'}</textarea></div>
 <div><div class="bar"><strong class="live">${output}</strong><div class="row"><button id="copy" disabled>${icon("Copy", 15)}${t("Copy", "复制", "コピー")}</button><button id="download" disabled>${icon("Download", 15)}${t("Download", "下载", "保存")}</button></div></div>
 <textarea id="output" aria-label="${output}" readonly></textarea></div></div><div class="row"><span role="status"></span></div>`;
}
