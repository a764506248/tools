import { developerTools } from "./developer-tool-config.js";
export function setup(el, t) {
  const config = developerTools.find((x) => x.id === "jsonl-viewer");
  el.innerHTML = `<p class="note">${t(...config.hint)}</p>
    <div class="options"><button id="sample">${t("Use sample", "填入示例", "サンプル")}</button><button id="open-file">${t("Open JSONL file", "打开 JSONL 文件", "JSONL ファイルを開く")}</button><input id="jsonl-file" type="file" accept=".jsonl,.ndjson,.json,.log,.txt" hidden><button id="clear">${t("Clear", "清空", "クリア")}</button><button id="cancel" disabled>${t("Cancel", "取消", "キャンセル")}</button></div>
    <label for="input">${t("Paste JSONL (up to 5 MiB), or open a file up to 100 MiB", "粘贴 JSONL（最多 5 MiB），或打开最多 100 MiB 的文件", "JSONL を貼付（最大5 MiB）、またはファイルを開く（最大100 MiB）")}</label><textarea id="input" spellcheck="false" autocomplete="off"></textarea>
    <div class="options"><label for="log-query">${t("Search raw text", "搜索原文", "元のテキストを検索")}<input id="log-query" type="search" maxlength="500"></label><label for="log-level">${t("Log level", "日志级别", "ログレベル")}<select id="log-level"><option value="">${t("All levels", "全部级别", "すべて")}</option>${["TRACE", "DEBUG", "INFO", "WARN", "ERROR", "FATAL"].map((x) => `<option>${x}</option>`).join("")}</select></label><label><input type="checkbox" id="errors-only">${t("Invalid lines only", "仅无效行", "無効な行のみ")}</label><button id="run" class="primary">${t("Inspect / apply filters", "查看／应用筛选", "検査・フィルター適用")}</button></div>
    <p id="log-stats"></p><p role="status" aria-live="polite"></p><div class="row"><button id="previous" disabled>${t("Previous", "上一页", "前へ")}</button><span id="page-info"></span><button id="next" disabled>${t("Next", "下一页", "次へ")}</button></div>
    <div class="log-table"><table><thead><tr><th>${t("Physical line", "物理行号", "物理行番号")}</th><th>${t("Level / error", "级别／错误", "レベル・エラー")}</th><th>${t("Raw preview", "原文预览", "元のプレビュー")}</th></tr></thead><tbody id="log-rows"></tbody></table></div>
    <div class="bar"><label for="output">${t("Selected raw line", "所选行原文", "選択した元の行")}</label><div class="row"><button id="copy" disabled>${t("Copy selected line", "复制所选行", "選択行をコピー")}</button><button id="download" disabled>${t("Download selected line", "下载所选行", "選択行を保存")}</button></div></div><textarea id="output" readonly spellcheck="false"></textarea>`;
  const $ = (selector) => el.querySelector(selector),
    status = $("[role=status]"),
    output = $("#output");
  let file = null,
    worker = null,
    request = 0,
    page = 0,
    pages = 0,
    timer;
  function stop() {
    request++;
    clearTimeout(timer);
    worker?.terminate();
    worker = null;
    $("#cancel").disabled = true;
    $("#run").disabled = false;
    el.setAttribute("aria-busy", "false");
  }
  function reset() {
    stop();
    delete el.dataset.matches;
    delete el.dataset.invalid;
    output.value = "";
    $("#log-rows").replaceChildren();
    $("#page-info").textContent =
      $("#log-stats").textContent =
      status.textContent =
        "";
    $("#previous").disabled =
      $("#next").disabled =
      $("#copy").disabled =
      $("#download").disabled =
        true;
  }
  function send(message) {
    request++;
    worker.postMessage({ ...message, request });
  }
  function detail(index) {
    output.value = "";
    $("#copy").disabled = $("#download").disabled = true;
    send({ action: "detail", index });
  }
  function render(data) {
    page = data.page;
    pages = data.totalPages;
    $("#page-info").textContent = pages ? `${page + 1} / ${pages}` : "0 / 0";
    $("#previous").disabled = page === 0;
    $("#next").disabled = page + 1 >= pages;
    $("#log-rows").replaceChildren();
    for (const [i, row] of data.rows.entries()) {
      const tr = document.createElement("tr"),
        number = document.createElement("td"),
        note = document.createElement("td"),
        preview = document.createElement("td"),
        button = document.createElement("button");
      button.textContent = String(row.line);
      button.onclick = () => detail(page * 100 + i);
      number.append(button);
      note.textContent = row.error || row.level || "—";
      preview.textContent = row.preview;
      tr.append(number, note, preview);
      $("#log-rows").append(tr);
    }
    if (data.rows.length) detail(page * 100);
    else {
      output.value = "";
      $("#copy").disabled = $("#download").disabled = true;
    }
  }
  function scan() {
    reset();
    const source = file || new Blob([$("#input").value]);
    if (!file && source.size > 5 * 1024 * 1024) {
      status.textContent = t(
        "Paste limit is 5 MiB. Open a file for larger input.",
        "粘贴上限为 5 MiB，大文件请使用打开文件。",
        "貼付は5 MiBまでです。大きい入力はファイルで開いてください。",
      );
      return;
    }
    worker = new Worker("/jsonl-viewer-worker.js", { type: "module" });
    $("#cancel").disabled = false;
    $("#run").disabled = true;
    el.setAttribute("aria-busy", "true");
    timer = setTimeout(() => {
      reset();
      status.textContent = t(
        "Inspection timed out. Use a smaller file.",
        "检查超时，请使用更小的文件。",
        "検査がタイムアウトしました。ファイルを小さくしてください。",
      );
    }, 60000);
    worker.onerror = () => {
      reset();
      status.textContent = t(
        "Processor failed. Reload and retry.",
        "处理程序失败，请刷新重试。",
        "処理に失敗しました。再読み込みしてください。",
      );
    };
    worker.onmessage = ({ data }) => {
      if (data.request !== request) return;
      if (data.error) {
        reset();
        status.textContent = data.error;
        return;
      }
      if (data.progress) {
        status.textContent =
          t("Reading ", "读取中 ", "読み込み中 ") +
          Math.floor((data.progress.processed / source.size) * 100) +
          "%";
        return;
      }
      clearTimeout(timer);
      $("#cancel").disabled = true;
      $("#run").disabled = false;
      el.setAttribute("aria-busy", "false");
      if (data.stats) {
        const s = data.stats;
        $("#log-stats").textContent =
          (file?.name || t("Pasted text", "粘贴内容", "貼付テキスト")) +
          ` · ${s.bytes.toLocaleString()} B · ${s.lines} ` +
          t("lines", "行", "行") +
          ` · ${s.valid} ` +
          t("valid", "有效", "有効") +
          ` · ${s.invalid} ` +
          t("invalid", "无效", "無効") +
          ` · ${s.matches} ` +
          t("matches", "匹配", "一致");
        el.dataset.matches = s.matches;
        el.dataset.invalid = s.invalid;
      }
      if (data.rows) {
        status.textContent = t(
          "Inspection complete. Select a line to read its original text.",
          "检查完成，点击行号查看原文。",
          "検査が完了しました。行番号で元の行を表示します。",
        );
        render(data);
      }
      if (data.detail !== undefined) {
        output.value = data.detail;
        $("#copy").disabled = $("#download").disabled = !data.detail;
      }
    };
    send({
      action: "scan",
      file: source,
      filters: {
        query: $("#log-query").value,
        level: $("#log-level").value,
        errorsOnly: $("#errors-only").checked,
      },
    });
  }
  $("#run").onclick = scan;
  $("#clear").onclick = () => {
    reset();
    file = null;
    $("#input").value = "";
  };
  $("#cancel").onclick = () => {
    reset();
    status.textContent = t("Cancelled", "已取消", "キャンセル");
  };
  for (const field of el.querySelectorAll("input:not([type=file]),select"))
    field.addEventListener("input", reset);
  $("#input").addEventListener("input", () => {
    file = null;
    reset();
  });
  $("#sample").onclick = () => {
    file = null;
    $("#input").value = config.sample;
    $("#log-query").value = "";
    $("#log-level").value = "";
    $("#errors-only").checked = false;
    scan();
  };
  $("#open-file").onclick = () => $("#jsonl-file").click();
  $("#jsonl-file").onchange = (event) => {
    const selected = event.target.files[0];
    event.target.value = "";
    if (!selected) return;
    reset();
    file = selected;
    $("#input").value = "";
    scan();
  };
  $("#previous").onclick = () => send({ action: "page", page: page - 1 });
  $("#next").onclick = () => send({ action: "page", page: page + 1 });
  $("#copy").onclick = async () => {
    const current = request;
    try {
      await navigator.clipboard.writeText(output.value);
      if (current === request)
        status.textContent = t("Copied", "已复制", "コピーしました");
    } catch {
      if (current !== request) return;
      output.focus();
      output.select();
      status.textContent = t(
        "Use your keyboard to copy the selected text.",
        "请使用键盘复制选中文字。",
        "キーボードで選択したテキストをコピーしてください。",
      );
    }
  };
  $("#download").onclick = () => {
    const url = URL.createObjectURL(
      new Blob([output.value + "\n"], { type: "text/plain;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "selected-line.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  window.addEventListener("pagehide", reset);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted && (file || $("#input").value)) scan();
  });
  el.dataset.ready = "true";
  const slug = location.hash.match(/^#case=([a-z0-9-]+)$/)?.[1];
  if (
    [
      "jsonl-viewer-large-files",
      "ndjson-log-level-filter",
      "jsonl-invalid-lines-utf8",
    ].includes(slug)
  ) {
    import("./developer-cases.js").then(({ developerCases }) => {
      const example = developerCases[slug];
      $("#input").value = example.source;
      $("#log-query").value = example.filters?.query || "";
      $("#log-level").value = example.filters?.level || "";
      $("#errors-only").checked = Boolean(example.filters?.errorsOnly);
      el.dataset.caseReady = slug;
      scan();
    });
  }
}
