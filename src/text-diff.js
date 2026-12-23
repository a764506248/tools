export function compareLines(
  before,
  after,
  { spacing = false, foldCase = false } = {},
) {
  if (before.length + after.length > 1024 * 1024)
    throw Error("Input exceeds 1 Mi characters");
  const split = (value) => (value ? value.split(/\r\n|\r|\n/) : []);
  const key = (line) => {
    const trimmed = spacing ? line.trim().replace(/\s+/gu, " ") : line;
    return foldCase ? trimmed.toLowerCase() : trimmed;
  };
  const left = split(before),
    right = split(after);
  const a = left.map(key),
    b = right.map(key);
  let start = 0,
    endA = a.length,
    endB = b.length;
  while (start < endA && start < endB && a[start] === b[start]) start++;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }

  const width = endB - start + 1;
  const height = endA - start + 1;
  if (width * height > 4_000_000)
    throw Error("Too many differing lines. Compare smaller sections.");
  const table = new Uint32Array(width * height);
  for (let i = height - 2; i >= 0; i--)
    for (let j = width - 2; j >= 0; j--)
      table[i * width + j] =
        a[i + start] === b[j + start]
          ? table[(i + 1) * width + j + 1] + 1
          : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);

  const result = left.slice(0, start).map((line) => "  " + line);
  let i = 0,
    j = 0;
  while (i < height - 1 && j < width - 1) {
    if (a[i + start] === b[j + start]) {
      result.push("  " + left[start + i]);
      i++;
      j++;
    } else if (table[(i + 1) * width + j] >= table[i * width + j + 1])
      result.push("- " + left[start + i++]);
    else result.push("+ " + right[start + j++]);
  }
  while (i < height - 1) result.push("- " + left[start + i++]);
  while (j < width - 1) result.push("+ " + right[start + j++]);
  for (let k = endA; k < left.length; k++) result.push("  " + left[k]);
  return result;
}

export function textDiffEditor(t) {
  const pane = (id, label) => `<div>
    <div class="bar"><label for="${id}"><strong>${label}</strong></label><label class="diff-file">
      ${t("Open text file", "打开文本文件", "テキストファイルを開く")}
      <input type="file" data-diff-file="${id}" aria-label="${label}" disabled>
    </label></div><textarea id="${id}" disabled spellcheck="false" wrap="off"></textarea></div>`;
  return `<div class="options">
    <label><input id="diff-spacing" disabled type="checkbox"> ${t("Ignore spacing", "忽略空白差异", "空白の違いを無視")}</label>
    <label><input id="diff-case" disabled type="checkbox"> ${t("Ignore case", "忽略大小写", "大文字・小文字を無視")}</label>
    <label><input id="diff-only" disabled type="checkbox"> ${t("Changes only", "只看变更", "変更のみ")}</label>
    <button id="sample" disabled>${t("Use sample", "填入示例", "サンプル")}</button>
    <button id="clear" disabled>${t("Clear", "清空", "クリア")}</button>
  </div>
  <div class="panes">
    ${pane("input", t("Original text", "原始文本", "元のテキスト"))}
    ${pane("extra", t("Revised text", "修改后的文本", "変更後のテキスト"))}
  </div>
  <div class="bar"><strong>${t("Line differences", "逐行差异", "行ごとの差分")}</strong><div class="row">
    <button id="copy" disabled>${t("Copy diff", "复制差异", "差分をコピー")}</button>
    <button id="download" disabled>${t("Download text", "下载文本", "テキストを保存")}</button>
  </div></div>
  <p role="status"></p><pre id="diff-preview" hidden></pre>
  <details id="diff-raw" hidden><summary>${t("Plain-text report", "纯文本结果", "テキスト結果")}</summary>
    <textarea id="output" readonly aria-label="${t("Plain-text report", "纯文本结果", "テキスト結果")}"></textarea>
  </details>`;
}
