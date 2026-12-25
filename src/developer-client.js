import { developerTools } from "./developer-tool-config.js";
export function setup(el, t) {
  const config = developerTools.find((tool) => tool.id === el.dataset.tool);
  const label = (values) => t(...values);
  el.innerHTML = `<p class="note">${label(config.hint)}</p>
    <div class="options">${config.modes ? `<label>${label(config.modesLabel || ["Conversion", "转换方向", "変換"])} <select id="mode">${config.modes.map(([value, name]) => `<option value="${value}">${name}</option>`).join("")}</select></label>` : ""}
      <button id="sample">${t("Use sample", "填入示例", "サンプル")}</button>
      <button id="open-file">${t("Open file (up to 5 MB)", "打开文件（最多 5 MB）", "ファイル（最大 5 MB）")}</button><input id="developer-file" type="file" accept=".json,.jsonl,.ndjson,.txt,.jwt" hidden>
      <button id="clear">${t("Clear", "清空", "クリア")}</button>
      <button class="primary" id="run">${t("Run", "运行", "実行")}</button>
    </div>
    <div class="panes"><div><div class="bar"><label for="input"><strong>${label(config.inputLabel || ["Input", "输入", "入力"])}</strong></label></div>
    <textarea id="input" spellcheck="false" autocomplete="off"></textarea>
    ${config.extra !== undefined ? `<label for="extra">${label(config.extraLabel)}</label><textarea id="extra" spellcheck="false" autocomplete="off"></textarea>` : ""}</div>
    <div><div class="bar"><label for="output"><strong>${t("Result", "结果", "結果")}</strong></label><div class="row"><button id="copy" disabled>${t("Copy", "复制", "コピー")}</button><button id="download" disabled>${t("Download", "下载", "保存")}</button></div></div>
    <textarea id="output" readonly spellcheck="false"></textarea></div></div><p role="status" aria-live="polite"></p>`;
  const $ = (selector) => el.querySelector(selector);
  const status = $("[role=status]");
  const input = $("#input"),
    extra = $("#extra"),
    output = $("#output");
  let worker,
    revision = 0,
    destroyed = false;
  const invalidate = () => {
    revision++;
    worker?.terminate();
    worker = null;
    output.value = "";
    status.textContent = "";
    $("#run").disabled = false;
    $("#copy").disabled = $("#download").disabled = true;
    el.setAttribute("aria-busy", "false");
  };
  async function run() {
    invalidate();
    if (!input.value.trim()) return;
    const current = revision;
    $("#run").disabled = true;
    el.setAttribute("aria-busy", "true");
    status.textContent = t("Working…", "处理中…", "処理中…");
    worker = new Worker("/developer-worker.js", { type: "module" });
    const active = worker;
    const finish = (message, error = false) => {
      active.terminate();
      clearTimeout(timer);
      if (current !== revision || destroyed) return;
      worker = null;
      $("#run").disabled = false;
      el.setAttribute("aria-busy", "false");
      if (error) status.textContent = message;
      else {
        output.value = message;
        status.textContent =
          t("Completed · ", "完成 · ", "完了 · ") +
          new TextEncoder().encode(message).length.toLocaleString() +
          " B";
        $("#copy").disabled = $("#download").disabled = false;
      }
    };
    const timer = setTimeout(
      () =>
        finish(
          t(
            "Processing timed out. Reduce the input size.",
            "处理超时，请减少输入内容。",
            "処理がタイムアウトしました。入力を小さくしてください。",
          ),
          true,
        ),
      15000,
    );
    active.onmessage = ({ data }) =>
      finish(
        data.error
          ? (data.code ? data.code + " · " : "") + data.error
          : data.result,
        Boolean(data.error),
      );
    active.onerror = () =>
      finish(
        t(
          "Could not load the processor. Reload and try again.",
          "处理程序加载失败，请刷新重试。",
          "処理プログラムを読み込めません。再読み込みしてください。",
        ),
        true,
      );
    active.postMessage({
      id: config.id,
      source: input.value,
      options: { extra: extra?.value, mode: $("#mode")?.value },
    });
  }
  for (const control of el.querySelectorAll("textarea:not([readonly]),select"))
    control.addEventListener("input", invalidate);
  $("#run").onclick = run;
  $("#sample").onclick = () => {
    invalidate();
    const mode = $("#mode");
    input.value =
      config.modeSamples && mode
        ? config.modeSamples[mode.value]
        : config.sample;
    if (extra) extra.value = config.extra;
    if (mode && !config.modeSamples) mode.selectedIndex = 0;
    run();
  };
  $("#clear").onclick = () => {
    invalidate();
    input.value = "";
    if (extra) extra.value = "";
    input.focus();
  };
  $("#open-file").onclick = () => $("#developer-file").click();
  $("#developer-file").onchange = async (event) => {
    invalidate();
    const current = revision,
      file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      status.textContent = t(
        "Maximum file size is 5 MB.",
        "文件上限为 5 MB。",
        "上限は 5 MB です。",
      );
      return;
    }
    try {
      const text = new TextDecoder("utf-8", {
        fatal: true,
        ignoreBOM: true,
      }).decode(await file.arrayBuffer());
      if (current === revision) input.value = text;
    } catch {
      if (current === revision)
        status.textContent = t(
          "Could not read this file.",
          "无法读取文件。",
          "ファイルを読み込めません。",
        );
    }
  };
  $("#copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(output.value);
      status.textContent = t("Copied", "已复制", "コピーしました");
    } catch {
      output.focus();
      output.select();
      status.textContent = t(
        "Press Ctrl/Cmd+C",
        "按 Ctrl/Cmd+C 复制",
        "Ctrl/Cmd+C でコピー",
      );
    }
  };
  $("#download").onclick = () => {
    const ext =
      config.extension ||
      (config.id === "json-prompt-generator"
        ? "txt"
        : config.id === "jsonl-converter" &&
            $("#mode").value === "array-to-jsonl"
          ? "jsonl"
          : "json");
    const url = URL.createObjectURL(
      new Blob([output.value], {
        type:
          config.mime || (ext === "txt" ? "text/plain" : "application/json"),
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = config.id + "." + ext;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  window.addEventListener(
    "pagehide",
    () => {
      destroyed = true;
      invalidate();
    },
    { once: true },
  );
  input.value = config.sample;
  if (extra) extra.value = config.extra;
  const caseId = location.hash.match(/^#case=([a-z0-9-]+)$/)?.[1];
  if (caseId)
    import("./developer-cases.js").then(({ developerCases }) => {
      const example = developerCases[caseId];
      if (!example || destroyed) return;
      invalidate();
      input.value = example.source;
      if (extra && example.extra !== undefined) extra.value = example.extra;
      if ($("#mode") && example.mode) $("#mode").value = example.mode;
      el.dataset.caseReady = caseId;
      run();
    });
  el.dataset.ready = "true";
}
