export function tokenOptions({ bytes = 32, count = 1, format = "hex" } = {}) {
  if (
    ![bytes, count].every(
      (value) => typeof value === "number" || typeof value === "string",
    )
  )
    throw Error("Bytes and count must be numeric values");
  const size = Number(bytes),
    quantity = Number(count);
  if (!Number.isInteger(size) || size < 8 || size > 1024)
    throw Error("Use a whole number of bytes from 8 to 1024");
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100)
    throw Error("Use a whole number of tokens from 1 to 100");
  if (!["hex", "base64", "base64url"].includes(format))
    throw Error("Choose hex, base64 or base64url");
  return { bytes: size, count: quantity, format };
}

export function encodeToken(raw, format) {
  if (format === "hex")
    return Array.from(raw, (byte) => byte.toString(16).padStart(2, "0")).join(
      "",
    );
  const value = btoa(String.fromCharCode(...raw));
  if (format === "base64") return value;
  if (format === "base64url")
    return value.replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  throw Error("Choose hex, base64 or base64url");
}

export function generateTokens(options) {
  const { bytes, count, format } = tokenOptions(options);
  return Array.from({ length: count }, () =>
    encodeToken(crypto.getRandomValues(new Uint8Array(bytes)), format),
  ).join("\n");
}

export function tokenEditor(t) {
  return `<form id="token-form" class="token-editor">
    <div class="options">
      <label for="n">${t("Random bytes per token", "每个令牌的随机字节数", "トークンごとのランダムバイト数")}<input id="n" type="number" min="8" max="1024" step="1" value="32" required aria-describedby="token-help"></label>
      <label for="mode">${t("Encoding", "编码", "エンコード")}<select id="mode" aria-label="${t("Encoding", "编码", "エンコード")}"><option value="hex">Hex</option><option value="base64url">Base64URL</option><option value="base64">Base64</option></select></label>
      <label for="count">${t("Number of tokens", "令牌数量", "トークン数")}<input id="count" type="number" min="1" max="100" step="1" value="1" required></label>
      <button id="run" class="primary" type="submit">${t("Generate tokens", "生成令牌", "トークンを生成")}</button>
    </div>
    <p id="token-help" class="note">${t("8–1024 bytes each, 1–100 tokens. 32 bytes produce 64 hex, 43 Base64URL or 44 Base64 characters.", "每个 8–1024 字节，一次 1–100 个。32 字节对应 64 个 hex、43 个 Base64URL 或 44 个 Base64 字符。", "各8～1024バイト、1回1～100個。32バイトはhexで64文字、Base64URLで43文字、Base64で44文字です。")}</p>
    <div class="bar"><label for="output"><strong>${t("Generated tokens", "生成结果", "生成結果")}</strong></label><div class="row">
      <button id="copy" type="button" disabled>${t("Copy all", "复制全部", "すべてコピー")}</button>
      <button id="download" type="button" disabled>${t("Download .txt", "下载 .txt", ".txtを保存")}</button>
      <button id="clear" type="button">${t("Clear", "清空", "クリア")}</button>
    </div></div>
    <textarea id="output" readonly spellcheck="false" autocomplete="off" aria-describedby="token-info"></textarea>
    <p id="token-info" class="note"></p><p role="status" aria-live="polite"></p>
  </form>`;
}
