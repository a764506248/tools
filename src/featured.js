import { textDiffEditor } from "./text-diff.js";
import { discordEditor } from "./discord-timestamp.js";
import { tokenEditor } from "./token.js";
export const urlId = "url-encoder-decoder",
  jsonId = "json-formatter";
export function featuredEditor(id, t, icon, root) {
  if (id === "diff-checker") return textDiffEditor(t);
  if (id === "discord-timestamp") return discordEditor(t);
  if (id === "token-generator") return tokenEditor(t);
  if (id === "decimal-to-hex") {
    return `<div class="radix-editor">
      <div class="panes">
        <div>
          <div class="bar"><label for="input"><strong>${t("Decimal integer", "十进制整数", "10進数の整数")}</strong></label>
            <button id="clear" disabled>${t("Clear", "清空", "クリア")}</button>
          </div>
          <input id="input" type="text" value="255" spellcheck="false" autocomplete="off" aria-describedby="radix-help">
        </div>
        <div>
          <div class="bar"><label for="output"><strong class="live">${t("Hexadecimal", "十六进制", "16進数")}</strong></label>
            <div class="row">
              <button id="copy" disabled>${icon("Copy", 15)}${t("Copy", "复制", "コピー")}</button>
              <button id="download" disabled>${icon("Download", 15)}${t("Download", "下载", "保存")}</button>
            </div>
          </div>
          <input id="output" type="text" readonly spellcheck="false">
        </div>
      </div>
      <div class="radix-examples" role="group" aria-label="${t("Try a sample", "试用示例", "サンプルを試す")}">
        <span>${t("Try", "试试", "例")}</span>
        ${["16", "255", "-42", "65535"].map((n) => `<button type="button" data-radix-example="${n}" disabled>${n}</button>`).join("")}
      </div>
      <p id="radix-help">${t("Enter a whole number. Negative values are supported.", "请输入整数，支持负数。", "整数を入力してください。負の値も変換できます。")}</p>
      <div class="row radix-actions">
        <a href="${root}/tools/hex-to-decimal/">${t("Hex to Decimal", "十六进制转十进制", "16進数から10進数")} ${icon("ArrowRight", 15)}</a>
        <span role="status"></span>
      </div>
    </div>`;
  }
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
  if (id !== urlId) return "";
  const mode = [
    ["encode", t("Encode", "编码", "エンコード")],
    ["decode", t("Decode", "解码", "デコード")],
  ];
  const select = (key, label, choices) =>
    `<select id="${key}" aria-label="${label}">${choices.map(([k, name]) => `<option value="${k}">${name}</option>`).join("")}</select>`;
  const params = select("scope", t("Encoding rules", "编码规则", "変換方式"), [
    ["component", t("URL component", "URL 组件", "URL の一部")],
    ["form", t("Form value (+)", "表单值 (+)", "フォーム値 (+)")],
    ["uri", t("Full URL", "完整网址", "URL 全体")],
    ["strict", "RFC 3986"],
  ]);
  const input = t("Input", "输入", "入力"),
    output = t("Live output", "实时输出", "リアルタイム出力");
  return `<div class="options">${select("mode", t("Mode", "模式", "モード"), mode)}${params}<button id="reverse" disabled>${t("Swap", "交换", "入れ替え")} ⇄</button></div>
 <div class="panes"><div><div class="bar"><strong>${input}</strong><div class="row"><button id="sample">${icon("FileText", 15)}${t("Use sample", "填入示例", "サンプル")}</button><button id="clear">${icon("Trash", 15)}${t("Clear", "清空", "クリア")}</button></div></div>
 <textarea id="input" aria-label="${input}" spellcheck="false" autocomplete="off">A+B &amp; C 上海</textarea></div>
 <div><div class="bar"><strong class="live">${output}</strong><div class="row"><button id="copy" disabled>${icon("Copy", 15)}${t("Copy", "复制", "コピー")}</button><button id="download" disabled>${icon("Download", 15)}${t("Download", "下载", "保存")}</button></div></div>
 <textarea id="output" aria-label="${output}" readonly></textarea></div></div><div class="row"><span role="status"></span></div>`;
}
