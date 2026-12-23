import { compareLines } from "./text-diff.js";

export function setup(el, t) {
  const get = (id) => el.querySelector("#" + id);
  const before = get("input"),
    after = get("extra"),
    output = get("output");
  const status = el.querySelector("[role=status]"),
    preview = get("diff-preview");
  const raw = get("diff-raw"),
    copy = get("copy"),
    download = get("download");
  const revisions = { input: 0, extra: 0 };
  let timer, result;
  function render() {
    preview.replaceChildren();
    output.value = "";
    copy.disabled = download.disabled = raw.hidden = preview.hidden = true;
    if (!result?.length) return;
    const additions = result.filter((line) => line.startsWith("+")).length;
    const removals = result.filter((line) => line.startsWith("-")).length;
    status.textContent =
      additions || removals
        ? `+ ${additions} · − ${removals}`
        : t(
            "No differences under these settings.",
            "按当前设置比较，没有差异。",
            "現在の設定では差分はありません。",
          );
    const lines = get("diff-only").checked
      ? result.filter((line) => line[0] !== " ")
      : result;
    if (!lines.length) return;
    output.value = lines.join("\n");
    for (const line of lines.slice(0, 600)) {
      const row = document.createElement("span");
      row.dataset.change = line[0];
      row.textContent = line;
      preview.append(row);
    }
    if (lines.length > 600)
      status.textContent +=
        " · " +
        t(
          "Preview shows 600 lines. Copy or download the complete report.",
          "预览前 600 行，复制或下载可获取完整结果。",
          "先頭600行を表示。全件はコピーまたはダウンロードできます。",
        );
    copy.disabled = download.disabled = raw.hidden = preview.hidden = false;
  }
  function update() {
    clearTimeout(timer);
    status.textContent = "";
    result = null;
    render();
    if (!before.value && !after.value) return;
    timer = setTimeout(() => {
      try {
        result = compareLines(before.value, after.value, {
          spacing: get("diff-spacing").checked,
          foldCase: get("diff-case").checked,
        });
        render();
      } catch {
        status.textContent = t(
          "Input is too large. Compare a smaller range of lines.",
          "输入内容过大，请分段对比。",
          "入力が大きすぎます。短い範囲に分けてください。",
        );
      }
    }, 100);
  }
  for (const field of [before, after])
    field.oninput = () => {
      revisions[field.id]++;
      update();
    };
  get("diff-spacing").onchange = get("diff-case").onchange = update;
  get("diff-only").onchange = render;
  get("sample").onclick = () => {
    revisions.input++;
    revisions.extra++;
    before.value = "service=inventory\nregion=us\nretries=2";
    after.value = "service=inventory\nregion=eu\nretries=2\nlogging=on";
    update();
  };
  get("clear").onclick = () => {
    revisions.input++;
    revisions.extra++;
    before.value = after.value = "";
    update();
  };
  for (const picker of el.querySelectorAll("[data-diff-file]"))
    picker.onchange = async () => {
      const file = picker.files[0];
      if (!file) return;
      picker.value = "";
      const id = picker.dataset.diffFile;
      const revision = ++revisions[id];
      try {
        if (file.size > 512 * 1024) throw Error();
        const text = new TextDecoder("utf-8", { fatal: true }).decode(
          await file.arrayBuffer(),
        );
        if (revision !== revisions[id]) return;
        if (text.includes("\0")) throw Error();
        get(id).value = text;
        update();
      } catch {
        if (revision === revisions[id])
          status.textContent = t(
            "Choose a UTF-8 text file up to 512 KiB.",
            "请选用 512 KiB 以内的 UTF-8 文本文件。",
            "512 KiB 以下の UTF-8 テキストを選んでください。",
          );
      }
    };
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(output.value);
    } catch {
      raw.open = true;
      output.select();
    }
  };
  download.onclick = () => {
    const url = URL.createObjectURL(
      new Blob([output.value], { type: "text/plain;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "text-diff.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  for (const control of el.querySelectorAll("#input,#extra,#sample,#clear,.options input,[data-diff-file]"))
    control.disabled = false;
  el.dataset.ready = "true";
}
