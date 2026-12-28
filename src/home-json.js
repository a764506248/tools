import { sortSource } from "./json-actions.js";
import { formatterSamples } from "./formatter-samples.js";
import { createTree, treeControls } from "./json-tree.js";
import {
  createScanner,
  SyntaxKind,
  ScanError,
  ParseErrorCode,
} from "jsonc-parser";
import { layoutJSON } from "./format.js";

const defaultExample =
  '{"id":42,"name":"Ada Lovelace","skills":["Mathematics","Programming"],"active":true}';
const maxBytes = 5 * 1024 * 1024;

export const orderQuery = "$.items[?@.qty > 1].sku";
const orderExample =
  '{"order":"A17","customer":{"name":"Ada"},"items":[{"sku":"tea","qty":2},{"sku":"coffee","qty":1}]}';

export function homeEditor(t, icon, id) {
  const homepage = id === undefined;
  const viewer = id === "json-viewer";
  const example = viewer
    ? `{
  "order": "A17",
  "customer": {
    "name": "Ada",
    "member": true
  },
  "items": [
    {"sku": "tea", "qty": 2}
  ],
  "note": null
}`
    : homepage
      ? orderExample
      : defaultExample;
  const query = homepage ? orderQuery : "$..name";
  const initial = viewer ? "tree" : "format";
  const modes = [
    ["format", "Braces", t("Format", "格式化", "整形")],
    ["tree", "ListTree", t("Tree", "树视图", "ツリー")],
    ["query", "Search", "JSONPath"],
    ["validate", "CircleCheck", t("Validate", "校验", "検証")],
    ["minify", "Minimize", t("Minify", "压缩", "圧縮")],
  ];
  const load = t("Load URL", "从网址导入", "URL 読込");
  const input = t("Input", "输入", "入力");
  const output = t("Output", "输出", "出力");
  return `<div id="work" class="json-desk no-wrap" data-tool="${id ?? "json-formatter"}" data-mode-active="${initial}">
    <div class="desk-tools">
      <div class="desk-modes" role="group" aria-label="${t("Mode", "模式", "モード")}">
        ${modes.map(([id, symbol, label]) => `<button data-mode="${id}" aria-pressed="${id === initial}">${icon(symbol, 17)}${label}</button>`).join("")}
      </div>
      <label class="indent">${icon("IndentIncrease", 17)}<select id="n" aria-label="${t("Indentation", "缩进", "インデント")}">
      ${[2, 4, 1, 3, 6, 8, 10].map((n) => `<option value="${n}">${n + t(n === 1 ? " space" : " spaces", " 空格", " スペース")}</option>`).join("")}
      <option value="tab">${t("Tabs", "制表符", "タブ")}</option></select></label>
      <div class="desk-import">
        <button id="load-json">${icon("FolderOpen", 17)}${t("Open file", "打开文件", "ファイル")}</button>
        <input id="json-file" type="file" hidden accept=".json,application/json,text/plain">
        <button id="load-url">${icon("Link", 16)}${load}</button>
        <button id="desk-full" aria-label="${t("Full screen", "全屏", "全画面")}" title="${t("Full screen", "全屏", "全画面")}" aria-pressed="false">${icon("Maximize", 16)}${icon("Minimize", 16)}</button>
      </div>
    </div>
    <div class="desk-utilities">
      <div class="desk-operations" role="group" aria-label="${t("JSON actions", "JSON 操作", "JSON 操作")}">
      <button id="json-sort">${icon("ArrowDownAZ", 15)}${t("Sort keys", "排序键名", "キーを並べ替え")}</button>
      <button id="json-escape">${t("Escape", "转义", "エスケープ")}</button>
      <button id="json-unescape">${t("Unescape", "反转义", "逆エスケープ")}</button>
      <button id="json-undo" disabled>${icon("Undo2", 15)}${t("Undo", "撤销", "元に戻す")}</button>
      </div>
      <label><input type="checkbox" id="json-wrap">${t("Wrap lines", "自动换行", "折り返し")}</label>
      <label><input type="checkbox" id="json-unicode">${t("Read Unicode", "显示 Unicode 字符", "Unicode 表示")}</label>
    </div>
    <div id="path-controls" hidden>
      <label for="json-path">JSONPath</label><input id="json-path" value="${query}" spellcheck="false" aria-label="JSONPath" placeholder="$.items[?@.qty > 1]">
      <button id="path-run">${icon("Search", 15)}${t("Run query", "运行查询", "クエリを実行")}</button>
      <span>${t("Example", "示例", "例")} <button data-path="$..name">$..name</button> <button data-path="$.items[*]">$.items[*]</button></span>
      <p>${t("Filter numbers use JavaScript precision. Use strings for large identifiers.", "数值筛选使用 JavaScript 数值精度，大整数 ID 建议使用字符串。", "数値の比較は JavaScript の精度に従います。大きな ID には文字列を使用してください。")}</p>
    </div>
    <div class="desk-panes">
      <div class="desk-source">
        <div class="bar"><label for="input"><strong>${input}</strong></label>
          <div class="row"><button id="sample">${icon("FileText", 15)}${t("Use sample", "填入示例", "サンプル")}</button>
          <button id="clear">${icon("Trash", 15)}${t("Clear", "清空", "クリア")}</button></div>
        </div>
        <div class="source-code"><pre id="source-lines" aria-hidden="true">1</pre><textarea id="input" aria-label="${input}" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" placeholder="${t("Paste JSON or drop a file here…", "在这里粘贴 JSON 或拖入文件…", "JSON を貼り付けるかファイルをドロップ…")}">${example}</textarea></div>
      </div>
      <div class="desk-splitter" role="separator" aria-label="${t("Resize editor panels", "调整编辑区宽度", "パネルの幅を調整")}" aria-orientation="vertical" tabindex="0" aria-valuenow="50" aria-valuemin="25" aria-valuemax="75"></div>
      <div class="desk-result">
        <div class="bar"><strong id="result-heading">${viewer ? t("Tree", "树视图", "ツリー") : output}</strong>
          <div class="row"><button id="copy" disabled>${icon("Copy", 15)}<span>${t("Copy", "复制", "コピー")}</span></button>
          <button id="download" disabled>${icon("Download", 15)}${t("Download", "下载", "保存")}</button></div>
        </div>
        <pre id="output" tabindex="0" role="region" aria-label="${output}"${viewer ? " hidden" : ""}></pre>
        ${treeControls(t, icon)}
      </div>
    </div>
    <div class="desk-info">
      <div role="status"><span id="json-state"></span><span id="json-size"></span></div>
      <button id="json-goto" hidden>${t("Go to error", "跳转到错误", "エラーの位置へ")}</button>
      <button id="repair" hidden>${icon("Wrench", 15)}${t("Remove comments & trailing commas", "移除注释和末尾逗号", "コメントと末尾のカンマを削除")}</button>
      <span class="desk-private">${icon("Lock", 14)}${t("Processed in your browser", "在浏览器本地处理", "ブラウザ内で処理")}</span>
    </div>
    <dialog aria-labelledby="url-title" id="url-dialog">
      <form id="url-form">
        <h2 id="url-title">${t("Load JSON from a URL", "从网址导入 JSON", "URL から JSON を読み込む")}</h2>
        <p>${t("Your browser will contact this HTTPS address without cookies. The site must allow cross-origin access. Up to 5 MB.", "浏览器将直接请求该 HTTPS 地址，不携带 Cookie。目标站点需要允许跨域访问，最大 5 MB。", "ブラウザから Cookie なしで HTTPS アドレスに接続します。取得先の CORS 許可が必要です。上限 5 MB。")}</p>
        <input id="json-url" aria-label="HTTPS URL" type="url" placeholder="https://example.org/data.json" autocomplete="off" required>
        <p id="url-error" role="alert"></p>
        <div><button type="button" id="cancel-url">${t("Cancel", "取消", "キャンセル")}</button><button class="primary" id="fetch-url">${t("Load JSON", "导入 JSON", "読み込む")}</button></div>
      </form>
    </dialog>
  </div>`;
}

// Only remove JSONC trivia and redundant trailing commas. Keep original
// strings and number tokens, and reject any other syntax errors.
export function cleanJSON(source) {
  const scanner = createScanner(source, false);
  const parts = [];
  let comma = -1,
    previous;
  for (let k = scanner.scan(); k !== SyntaxKind.EOF; k = scanner.scan()) {
    if (scanner.getTokenError() !== ScanError.None) return null;
    if (
      k === SyntaxKind.LineCommentTrivia ||
      k === SyntaxKind.BlockCommentTrivia
    ) {
      parts.push(" ");
      continue;
    }
    if (k !== SyntaxKind.Trivia && k !== SyntaxKind.LineBreakTrivia) {
      if (
        k === SyntaxKind.CommaToken &&
        (previous === SyntaxKind.OpenBraceToken ||
          previous === SyntaxKind.OpenBracketToken)
      )
        return null;
      if (
        comma >= 0 &&
        (k === SyntaxKind.CloseBraceToken || k === SyntaxKind.CloseBracketToken)
      )
        parts[comma] = "";
      comma = k === SyntaxKind.CommaToken ? parts.length : -1;
      previous = k;
    }
    parts.push(source.slice(scanner.getTokenOffset(), scanner.getPosition()));
  }
  const result = parts.join("");
  if (result === source) return null;
  try {
    JSON.parse(result);
    return result;
  } catch {
    return null;
  }
}

function highlight(output, value) {
  // Bound the number of DOM nodes on large or very dense documents.
  if (value.length > 50000) {
    output.textContent = value;
    return;
  }
  const fragment = document.createDocumentFragment();
  let tokens = 0;
  for (const [i, line] of value.split("\n").entries()) {
    if (i) fragment.append("\n");
    const row = document.createElement("span");
    row.className = "code-line";
    row.dataset.line = i + 1;
    let start = 0;
    for (const m of line.matchAll(
      /"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null/g,
    )) {
      if (++tokens > 3000 || i > 1500) {
        output.textContent = value;
        return;
      }
      const end = m.index + m[0].length;
      row.append(line.slice(start, m.index));
      const token = document.createElement("span");
      token.className =
        m[0][0] === '"'
          ? line[end] === ":"
            ? "key"
            : "string"
          : /[-\d]/.test(m[0][0])
            ? "number"
            : "literal";
      token.textContent = m[0];
      row.append(token);
      start = end;
    }
    row.append(line.slice(start));
    fragment.append(row);
  }
  output.replaceChildren(fragment);
}

export function setup(el, t, $) {
  const src = $("#input"),
    out = $("#output"),
    indent = $("#n"),
    copy = $("#copy"),
    download = $("#download"),
    fix = $("#repair");
  const state = $("#json-state"),
    size = $("#json-size"),
    buttons = el.querySelectorAll("[data-mode]");
  const valid = t("Valid JSON", "JSON 语法有效", "有効な JSON");
  function describeError(code) {
    switch (code) {
      case ParseErrorCode.PropertyNameExpected:
        return t(
          "Expected a key in double quotes",
          "此处应填写双引号包裹的键名",
          "二重引用符で囲んだキーが必要です",
        );
      case ParseErrorCode.ValueExpected:
        return t("Missing JSON value", "缺少 JSON 值", "JSON の値が必要です");
      case ParseErrorCode.ColonExpected:
        return t(
          "Missing colon after key",
          "键名后缺少冒号",
          "キーの後にコロンが必要です",
        );
      case ParseErrorCode.CommaExpected:
        return t("Missing comma", "缺少逗号", "カンマが必要です");
      case ParseErrorCode.CloseBraceExpected:
        return t(
          "Missing closing }",
          "缺少右花括号 }",
          "閉じ括弧 } が必要です",
        );
      case ParseErrorCode.CloseBracketExpected:
        return t(
          "Missing closing ]",
          "缺少右方括号 ]",
          "閉じ括弧 ] が必要です",
        );
      case ParseErrorCode.EndOfFileExpected:
        return t(
          "Extra text after JSON",
          "JSON 结尾有多余内容",
          "JSON の末尾に余分な文字があります",
        );
      case ParseErrorCode.InvalidCommentToken:
      case ParseErrorCode.UnexpectedEndOfComment:
        return t(
          "JSON cannot contain comments",
          "JSON 不允许注释",
          "JSON にコメントは使えません",
        );
      case ParseErrorCode.UnexpectedEndOfString:
        return t(
          "Unclosed string",
          "字符串缺少结束引号",
          "文字列が閉じていません",
        );
      case ParseErrorCode.InvalidEscapeCharacter:
      case ParseErrorCode.InvalidUnicode:
        return t(
          "Invalid escape sequence",
          "转义序列无效",
          "エスケープが無効です",
        );
      case ParseErrorCode.InvalidNumberFormat:
      case ParseErrorCode.UnexpectedEndOfNumber:
        return t("Invalid number", "数字格式无效", "数値の形式が無効です");
      default:
        return t(
          "Unexpected character",
          "出现了不符合 JSON 语法的字符",
          "無効な文字があります",
        );
    }
  }
  const tooLarge = t(
    "The file exceeds 5 MB.",
    "文件超过 5 MB。",
    "ファイルが 5 MB を超えています。",
  );
  const example = src.defaultValue;
  const slug = location.hash.match(/^#example=([a-z0-9-]+)$/)?.[1];
  if (
    el.dataset.tool === "json-formatter" &&
    Object.hasOwn(formatterSamples, slug) &&
    src.value === example
  )
    src.value = formatterSamples[slug];
  let mode = el.dataset.modeActive,
    value = "",
    correction = null,
    timer,
    copyTimer,
    revision = 0,
    queryWorker,
    queryTimer,
    errorOffset;
  const history = [];
  const getIndent = () =>
    indent.value === "tab" ? "\t" : " ".repeat(Number(indent.value));
  const synchronize = () => {
    const count = Math.min(src.value.split("\n").length, 10000);
    $("#source-lines").textContent = Array.from(
      { length: count },
      (_, i) => i + 1,
    ).join("\n");
    $("#source-lines").scrollTop = src.scrollTop;
  };
  function remember(text) {
    if (text === src.value) return;
    history.push(src.value);
    if (history.length > 10) history.shift();
    replace(text);
    $("#json-undo").disabled = !history.length;
  }
  $("#json-undo").onclick = () => {
    if (history.length) replace(history.pop());
    $("#json-undo").disabled = !history.length;
  };
  const op = (id, transform) =>
    ($(id).onclick = () => {
      try {
        remember(transform(src.value));
      } catch (e) {
        state.textContent = e.message;
        el.dataset.result = "error";
      }
    });
  op("#json-sort", (s) => sortSource(s, getIndent()));
  op("#json-escape", (s) => JSON.stringify(s));
  op("#json-unescape", (s) => {
    const decoded = JSON.parse(s);
    if (typeof decoded !== "string")
      throw Error(
        t(
          "Input must be a JSON string.",
          "输入必须是 JSON 字符串。",
          "JSON 文字列を入力してください。",
        ),
      );
    return decoded;
  });
  $("#json-wrap").onchange = () => {
    el.classList.toggle("no-wrap", !$("#json-wrap").checked);
    $("#source-lines").hidden = $("#json-wrap").checked;
  };
  $("#json-unicode").onchange = () => update();
  src.addEventListener(
    "scroll",
    () => ($("#source-lines").scrollTop = src.scrollTop),
  );
  $("#json-goto").onclick = () => {
    if (Number.isInteger(errorOffset)) {
      src.focus();
      src.setSelectionRange(errorOffset, errorOffset + 1);
      src.scrollTop = Math.max(
        0,
        (src.value.slice(0, errorOffset).split("\n").length - 3) *
          parseFloat(getComputedStyle(src).lineHeight),
      );
    }
  };
  const split = $(".desk-splitter");
  const moveSplit = (pct) => {
    pct = Math.min(75, Math.max(25, pct));
    el.style.setProperty("--source-share", pct + "%");
    split.setAttribute("aria-valuenow", Math.round(pct));
  };
  split.onkeydown = (e) => {
    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      moveSplit(
        e.key === "Home"
          ? 25
          : e.key === "End"
            ? 75
            : Number(split.getAttribute("aria-valuenow")) +
              (e.key === "ArrowLeft" ? -5 : 5),
      );
    }
  };
  split.onpointerdown = (e) => {
    split.setPointerCapture(e.pointerId);
    split.onpointermove = (ev) => {
      const r = $(".desk-panes").getBoundingClientRect();
      moveSplit(((ev.clientX - r.left) / r.width) * 100);
    };
    split.onpointerup = () => (split.onpointermove = null);
    split.onpointercancel = () => (split.onpointermove = null);
  };
  function runQuery() {
    reset();
    try {
      layoutJSON(src.value, "", t, describeError);
    } catch (e) {
      state.textContent = e.message;
      el.dataset.result = "error";
      return;
    }
    if (new TextEncoder().encode(src.value).length > 1024 * 1024) {
      state.textContent = t(
        "JSONPath input is limited to 1 MB.",
        "JSONPath 输入上限为 1 MB。",
        "JSONPath の入力上限は 1 MB です。",
      );
      return;
    }
    const current = revision;
    state.textContent = t("Running query…", "正在查询…", "実行中…");
    queryWorker = new Worker("/json-query.js", { type: "module" });
    const finish = () => {
      clearTimeout(queryTimer);
      queryWorker?.terminate();
      queryWorker = null;
    };
    queryWorker.onmessage = ({ data }) => {
      if (current !== revision) return;
      finish();
      if (data.error) {
        state.textContent = data.error;
        el.dataset.result = "error";
        return;
      }
      value = data.text;
      highlight(out, value);
      copy.disabled = download.disabled = false;
      state.textContent = data.count + " " + t("matches", "个匹配项", "件一致");
      el.dataset.result = "valid";
    };
    queryWorker.onerror = () => {
      if (current !== revision) return;
      finish();
      state.textContent = t(
        "Query failed. Please check the expression.",
        "查询失败，请检查表达式。",
        "式を確認してください。",
      );
      el.dataset.result = "error";
    };
    queryWorker.postMessage({
      source: src.value,
      expression: $("#json-path").value,
    });
    queryTimer = setTimeout(() => {
      finish();
      state.textContent = t(
        "Query timed out. Narrow the expression.",
        "查询超时，请缩小查询范围。",
        "検索範囲を狭めてください。",
      );
      el.dataset.result = "error";
    }, 3000);
  }
  $("#path-run").onclick = runQuery;
  $("#json-path").onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing) {
      e.preventDefault();
      runQuery();
    }
  };
  for (const b of el.querySelectorAll("[data-path]"))
    b.onclick = () => {
      $("#json-path").value = b.dataset.path;
      runQuery();
    };
  const tree = createTree($, t, (text) => {
    src.value = text;
    update(null, true);
  });
  const full = $("#desk-full");
  function setFull(on) {
    el.classList.toggle("desk-full", on);
    full.setAttribute("aria-pressed", String(on));
    full.title = on
      ? t("Exit full screen", "退出全屏", "全画面を終了")
      : t("Full screen", "全屏", "全画面");
    full.setAttribute("aria-label", full.title);
    document
      .querySelectorAll("body > header,body > footer,main > :not(#work)")
      .forEach((s) => (s.inert = on));
  }
  full.onclick = async () => {
    if (el.classList.contains("desk-full")) {
      if (document.fullscreenElement === el) await document.exitFullscreen();
      setFull(false);
    } else {
      setFull(true);
      try {
        await el.requestFullscreen?.();
      } catch {
        /* Keep viewport mode where native fullscreen is unavailable. */
      }
    }
  };
  document.addEventListener("fullscreenchange", () =>
    setFull(document.fullscreenElement === el),
  );
  document.addEventListener("keydown", (e) => {
    if (
      e.key === "Escape" &&
      el.classList.contains("desk-full") &&
      !document.fullscreenElement &&
      !el.querySelector("dialog[open]")
    )
      setFull(false);
  });
  function reset() {
    queryWorker?.terminate();
    queryWorker = null;
    clearTimeout(queryTimer);
    clearTimeout(timer);
    clearTimeout(copyTimer);
    revision++;
    errorOffset = undefined;
    $("#json-goto").hidden = true;
    copy.querySelector("span").textContent = t("Copy", "复制", "コピー");
    value = "";
    correction = null;
    copy.disabled = download.disabled = fix.hidden = true;
    state.textContent = size.textContent = "";
    delete el.dataset.result;
    src.removeAttribute("aria-invalid");
    out.replaceChildren();
  }
  function render(edited = false) {
    try {
      const space =
        mode !== "format" && mode !== "tree"
          ? ""
          : indent.value === "tab"
            ? "\t"
            : " ".repeat(Number(indent.value));
      value = layoutJSON(src.value, space, t, describeError);
      if ($("#json-unicode").checked && mode !== "validate" && mode !== "tree")
        value = value.replace(/"(?:[^"\\]|\\.)*"/g, (token) =>
          JSON.stringify(JSON.parse(token)),
        );
      if (mode === "validate") value = valid;
      if (mode === "tree") tree.render(src.value, edited);
      else if (mode === "format") highlight(out, value);
      else out.textContent = value;
      copy.disabled = download.disabled = false;
      state.textContent = valid;
      if (mode !== "validate")
        size.textContent = new TextEncoder().encode(value).length + " B";
      el.dataset.result = "valid";
    } catch (e) {
      if (mode === "tree" && !edited) tree.reset();
      state.textContent = e.message;
      el.dataset.result = "error";
      if (e instanceof SyntaxError) {
        src.setAttribute("aria-invalid", "true");
        errorOffset = e.offset;
        $("#json-goto").hidden = !Number.isInteger(errorOffset);
        if (Number.isInteger(e.offset) && document.activeElement !== src)
          src.setSelectionRange(e.offset, e.offset + 1);
      }
      if (src.value.length <= 100000 && e instanceof SyntaxError)
        correction = cleanJSON(src.value);
      fix.hidden = correction === null;
    }
  }
  function update(event, edited = false) {
    reset();
    synchronize();
    if (mode === "query") {
      if (event) timer = setTimeout(runQuery, 240);
      else runQuery();
      return;
    }
    if (!edited && (event || !src.value)) tree.reset();
    if (!src.value || event?.isComposing) return;
    if (event) timer = setTimeout(render, src.value.length > 50000 ? 200 : 90);
    else render(edited);
  }
  function replace(text) {
    tree.reset();
    src.value = text;
    update();
    synchronize();
  }
  function changeMode(next) {
    mode = el.dataset.modeActive = next;
    for (const b of buttons)
      b.setAttribute("aria-pressed", String(b.dataset.mode === mode));
    indent.disabled = mode === "validate" || mode === "minify";
    out.hidden = mode === "tree";
    $("#tree-view").hidden = !out.hidden;
    $("#path-controls").hidden = mode !== "query";
    $("#result-heading").textContent = out.hidden
      ? t("Tree", "树视图", "ツリー")
      : out.getAttribute("aria-label");
    update();
  }
  for (const button of buttons)
    button.onclick = () => changeMode(button.dataset.mode);
  src.addEventListener("input", update);
  src.addEventListener("compositionend", update);
  src.addEventListener(
    "focus",
    () => {
      if (src.value === example) src.select();
    },
    { once: true },
  );
  indent.onchange = () => update();
  $("#sample").onclick = () => replace(example);
  $("#clear").onclick = () => {
    remember("");
    src.focus();
  };
  fix.onclick = () => {
    if (correction !== null) remember(correction);
  };
  copy.onclick = async () => {
    const current = revision;
    try {
      await navigator.clipboard.writeText(value);
      if (current !== revision) return;
      const label = copy.querySelector("span");
      label.textContent = t("Copied", "已复制", "コピー済み");
      clearTimeout(copyTimer);
      copyTimer = setTimeout(
        () => (label.textContent = t("Copy", "复制", "コピー")),
        1600,
      );
    } catch {
      if (current !== revision) return;
      if (mode === "tree") src.select();
      else window.getSelection().selectAllChildren(out);
      state.textContent = t(
        "Press Ctrl/Cmd + C",
        "按 Ctrl/Cmd + C 复制",
        "Ctrl/Cmd + C でコピー",
      );
    }
  };
  download.onclick = () => {
    const link = document.createElement("a");
    link.download = mode === "validate" ? "validation.txt" : mode + ".json";
    link.href = URL.createObjectURL(
      new Blob([value], {
        type: mode === "validate" ? "text/plain" : "application/json",
      }),
    );
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  };
  const picker = $("#json-file");
  async function readFile(file) {
    if (!file) return;
    reset();
    tree.reset();
    const current = revision;
    try {
      if (file.size > maxBytes) throw Error(tooLarge);
      const text = await file.text();
      if (current === revision) replace(text);
    } catch (e) {
      if (current !== revision) return;
      el.dataset.result = "error";
      state.textContent = e.message;
    }
  }
  $("#load-json").onclick = () => picker.click();
  picker.onchange = () => {
    readFile(picker.files[0]);
    picker.value = "";
  };
  el.ondragover = (e) => {
    if (!e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    el.classList.add("drag");
  };
  el.ondragleave = (e) => {
    if (!el.contains(e.relatedTarget)) el.classList.remove("drag");
  };
  el.ondrop = (e) => {
    el.classList.remove("drag");
    if (!e.dataTransfer.files.length) return;
    e.preventDefault();
    readFile(e.dataTransfer.files[0]);
  };
  src.onpaste = (e) => {
    if (e.clipboardData.files.length) {
      e.preventDefault();
      readFile(e.clipboardData.files[0]);
    }
  };
  const dialog = $("#url-dialog"),
    error = $("#url-error"),
    submit = $("#fetch-url");
  let pending;
  $("#load-url").onclick = () => {
    error.textContent = "";
    dialog.showModal();
  };
  $("#cancel-url").onclick = () => dialog.close();
  dialog.onclose = () => {
    pending?.abort();
    $("#url-form").reset();
  };
  $("#url-form").onsubmit = async (e) => {
    e.preventDefault();
    let url;
    try {
      url = new URL($("#json-url").value);
      if (url.protocol !== "https:" || url.username || url.password)
        throw Error();
    } catch {
      error.textContent = t(
        "Enter an HTTPS URL without credentials.",
        "请输入不带账号密码的 HTTPS 网址。",
        "認証情報のない HTTPS URL を入力してください。",
      );
      return;
    }
    pending = new AbortController();
    const { signal } = pending;
    submit.disabled = true;
    error.textContent = t("Loading…", "正在导入…", "読み込み中…");
    try {
      const response = await fetch(url, {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
      });
      if (!response.ok || !response.body) throw Error();
      const reader = response.body.getReader(),
        decoder = new TextDecoder();
      let text = "",
        length = 0;
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        length += chunk.value.length;
        if (length > maxBytes) {
          await reader.cancel();
          throw Error(tooLarge);
        }
        text += decoder.decode(chunk.value, { stream: true });
      }
      text += decoder.decode();
      if (!text.trim()) throw Error();
      if (!signal.aborted) {
        replace(text);
        dialog.close();
      }
    } catch (err) {
      if (!signal.aborted)
        error.textContent =
          err.message === tooLarge
            ? tooLarge
            : t(
                "Could not read the response. Check the URL and CORS settings, or open a local file.",
                "无法读取响应，请检查网址和跨域设置，或打开本地文件。",
                "取得できません。URL と CORS 設定を確認するか、ファイルを開いてください。",
              );
    } finally {
      submit.disabled = false;
      pending = null;
    }
  };
  const hashMode = location.hash.match(/^#mode=(tree|query|format)$/)?.[1];
  changeMode(hashMode || mode);
  const caseId = location.hash.match(/^#case=([a-z0-9-]+)$/)?.[1];
  if (caseId) import("./developer-cases.js").then(({ developerCases }) => {
    const example = developerCases[caseId];
    if (!example) return;
    replace(example.source);
    el.dataset.caseReady = caseId;
  });
  el.dataset.ready = "true";
}
