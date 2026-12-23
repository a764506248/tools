import { dailyLimits, maxLinkBytes } from "./sharing.js";
export function shareEditor(id, t, icon) {
  const image = id === "image-hosting";
  const kind = image ? "images" : "links";
  const label = image
    ? t("Upload image", "上传图片", "画像をアップロード")
    : t("Shorten URL", "生成短链接", "短縮 URL を作成");
  const file = t(
    "Choose an image, drag it here or paste it",
    "选择图片、拖到这里或直接粘贴",
    "画像を選択、ドロップ、または貼り付け",
  );
  const hint = image
    ? t(
        "Anyone with the link can view the original, including any embedded metadata. No automatic expiry.",
        "持有直链的人都能查看原图及其附带的元数据。图片长期保存，请勿上传隐私内容。",
        "リンクを知る人はメタデータを含む原本を閲覧できます。自動削除されません。",
      )
    : t(
        "Anyone with the short link can visit the saved address. Avoid private links or sign-in tokens.",
        "拿到短链接的人都能访问原网址。请勿提交私密网址或登录凭据。",
        "短縮 URL を知る人は元のページを開けます。非公開リンクや認証情報を含めないでください。",
      );
  return `<div class="share-editor" data-kind="${kind}">
   <form id="publish">
    <div class="bar"><strong>${image ? t("Image file", "图片文件", "画像ファイル") : t("Destination URL", "目标网址", "転送先 URL")}</strong>
    <span class="allowance">${icon("Clock", 15)} <span id="quota">${dailyLimits[kind]} ${t("per day", " / 天", "件 / 日")}</span></span></div>
    ${image ? `<label class="upload-zone" for="picture"><input id="picture" type="file" accept="image/png,image/jpeg,image/webp" aria-label="${file}"><img hidden alt="" id="thumb"><span class="upload-icon">${icon("ImageUp", 32)}</span><strong id="file-info">${file}</strong><small>JPG · PNG · WebP &nbsp; / &nbsp; 5 MB</small></label>` : `<label class="address">${icon("Link2", 21)}<input id="destination" aria-describedby="link-size" type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://example.com/…" aria-label="${t("Destination URL", "目标网址", "転送先 URL")}" required></label>`}
    <div class="publish-actions"><p>${image ? "" : `<span id="link-size"><span id="link-bytes">0</span> / ${maxLinkBytes.toLocaleString("en-US")} ${t("bytes", "字节", "バイト")}</span> · `}${hint}</p><button class="primary" type="submit" disabled>${icon(image ? "Upload" : "Link2", 17)}${label}</button></div>
   </form>
   <p role="status" id="feedback"></p>
   <div id="published" hidden>
    <div class="result-body"><strong>${icon("Check", 18)} ${image ? t("Image link ready", "图片直链已生成", "画像リンクを作成しました") : t("Short link ready", "短链接已生成", "短縮 URL を作成しました")}</strong>
    <a id="published-url" target="_blank" rel="noopener noreferrer nofollow ugc"></a>
    <div class="row"><button id="copy-url">${icon("Copy", 16)}${t("Copy link", "复制链接", "リンクをコピー")}</button>
    ${image ? `<button id="copy-md">${icon("Code", 16)} Markdown</button>` : `<button id="download-qr" disabled>${t("Download QR PNG", "下载二维码 PNG", "QR を PNG で保存")}</button>`}
    <button id="remove-share">${t("Delete", "删除", "削除")}</button></div></div>
    ${image ? "" : `<canvas id="share-qr" aria-label="${t("Short link QR code", "短链接二维码", "短縮 URL の QR コード")}"></canvas>`}
   </div>
   <details id="history" hidden><summary>${t("Recent links on this browser", "此浏览器的最近记录", "このブラウザの履歴")}${icon("ChevronDown", 16)}</summary><div></div></details>
 </div>`;
}
