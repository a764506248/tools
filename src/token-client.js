import { generateTokens, tokenOptions } from "./token.js";
import { tokenGuides } from "./token-guides.js";

export function setup(el, t) {
  const get = (selector) => el.querySelector(selector);
  const form = get("#token-form"),
    output = get("#output");
  const info = get("#token-info"),
    status = get("[role=status]");
  const copy = get("#copy"),
    download = get("#download");
  let revision = 0;
  function clear() {
    revision++;
    output.value = "";
    info.textContent = status.textContent = "";
    copy.disabled = download.disabled = true;
  }
  function generate() {
    clear();
    try {
      const options = tokenOptions({
        bytes: get("#n").value,
        count: get("#count").value,
        format: get("#mode").value,
      });
      output.value = generateTokens(options);
      const length = output.value.split("\n")[0].length;
      info.textContent = `${options.bytes} ${t("random bytes", "随机字节", "ランダムバイト")} · ${options.bytes * 8} ${t("bits of input randomness", "位输入随机量", "ビットの入力乱数")} · ${length} ${t("characters per token", "字符／个", "文字／個")} · ${options.count} ${options.count === 1 ? t("token", "个令牌", "トークン") : t("tokens", "个令牌", "トークン")}`;
      status.textContent = t(
        "Generated. Each click draws fresh random bytes.",
        "已生成。每次点击都会重新获取随机字节。",
        "生成しました。毎回新しいランダムバイトを取得します。",
      );
      copy.disabled = download.disabled = false;
    } catch (error) {
      status.textContent =
        t(
          "Check bytes, count and encoding.",
          "请检查字节数、数量与编码。",
          "バイト数、個数、形式を確認してください。",
        ) +
        " " +
        error.message;
    }
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    generate();
  });
  for (const field of el.querySelectorAll("input,select"))
    field.addEventListener("input", clear);
  get("#clear").onclick = clear;
  copy.onclick = async () => {
    const current = revision;
    try {
      await navigator.clipboard.writeText(output.value);
      if (current === revision)
        status.textContent = t(
          "Copied to clipboard.",
          "已复制到剪贴板。",
          "クリップボードにコピーしました。",
        );
    } catch {
      if (current !== revision) return;
      output.focus();
      output.select();
      status.textContent = t(
        "Select and copy the output using your keyboard.",
        "已选中结果，请使用键盘复制。",
        "選択した結果をキーボードでコピーしてください。",
      );
    }
  };
  download.onclick = () => {
    const url = URL.createObjectURL(
      new Blob([output.value + "\n"], { type: "text/plain;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "tokens.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  el.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  const caseId = location.hash.match(/^#case=([a-z0-9-]+)$/)?.[1];
  const guide = tokenGuides.find((item) => item.slug === caseId);
  if (guide) {
    get("#n").value = guide.preset.bytes;
    get("#mode").value = guide.preset.format;
    get("#count").value = guide.preset.count;
    el.dataset.caseReady = caseId;
  }
  el.dataset.ready = "true";
  generate();
}
