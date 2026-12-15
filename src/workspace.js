import { convert } from "./convert.js";
const jwt =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9." +
  btoa('{"sub":"42","iat":1699990000,"exp":1700000000}').replaceAll("=", "") +
  ".demo";
const sampleURL = "https://example.org/docs?tag=a&tag=b";
export const samples = {
  "jwt-decoder": jwt,
  "jwt-expiry-checker": jwt,
  "url-encoder-decoder": "A+B & C 上海",
  "url-parser": sampleURL,
  "url-query-builder": "q=A+B C\nlang=en",
  "timestamp-converter": "1700000000",
  "word-counter": "Hello, 世界!",
  "regex-tester": "Order 182 and order 205",
  "duplicate-line-remover": "Paris\nTokyo\nParis",
  "json-escape-unescape": 'Hello "World"\nNext line',
  "yaml-to-json": "name: Ada\nactive: true",
  "csv-to-json": "id,city\n1,Tokyo\n2,Paris",
  "xml-to-json": '<item id="12"><name>Ada</name></item>',
  "html-entity-encoder-decoder": "<p>Hello & welcome</p>",
  "color-converter": "#bbf554",
  "sha256-generator": "abc",
  "css-formatter-minifier": ".card{color:red;margin:4px 8px}",
  "qr-code-generator": sampleURL,
  "redirect-checker": "https://example.org/",
  "m3u8-player": "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
  "uuid-generator": "",
};
export const sampleFor = (id) =>
  samples[id] ??
  (id.startsWith("json-")
    ? '[{"name":"Ada","id":1},{"name":"Lin","id":2}]'
    : "Hello, 世界!");
export function setup(el, t, $) {
  const id = el.dataset.tool;
  const file = [
    "qr-code-decoder",
    "image-compressor",
    "photo-collage-maker",
    "video-to-m3u8",
  ].includes(id);
  const media = [
    "image-compressor",
    "qr-code-generator",
    "photo-collage-maker",
    "video-to-m3u8",
    "m3u8-player",
  ].includes(id);
  const uuid = id === "uuid-generator",
    dual = [
      "url-encoder-decoder",
      "base64-encoder-decoder",
      "base64url",
      "html-entity-encoder-decoder",
      "json-escape-unescape",
      "css-formatter-minifier",
    ].includes(id);
  const css = id === "css-formatter-minifier";
  const button = (key, label) =>
    '<button id="' + key + '">' + label + "</button>";
  const option = (k, label) =>
    '<option value="' + k + '">' + label + "</option>";
  const number = (name, val, max, min = 1) =>
    "<label>" +
    name +
    ' <input type="number" id="n" required min="' +
    min +
    '" value="' +
    val +
    '" max="' +
    max +
    '"></label>';
  let options = "";
  if (dual)
    options =
      '<select id="mode" aria-label="' +
      t("Mode", "模式", "モード") +
      '">' +
      option(
        "encode",
        css ? t("Format", "格式化", "整形") : t("Encode", "编码", "エンコード"),
      ) +
      option(
        "decode",
        css ? t("Minify", "压缩", "圧縮") : t("Decode", "解码", "デコード"),
      ) +
      "</select>";
  if (id === "timestamp-converter")
    options =
      '<select id="mode" aria-label="Unit">' +
      option("auto", t("Auto", "自动", "自動")) +
      option("seconds", t("Seconds", "秒", "秒")) +
      option("ms", t("Milliseconds", "毫秒", "ミリ秒")) +
      "</select>";
  if (id === "regex-tester")
    options =
      '<label> / <input id="extra" value="[0-9]+" maxlength="500"> /gu</label>';
  if (id === "json-formatter")
    options = number(t("Indent", "缩进", "インデント"), 2, 10);
  if (uuid) options = number(t("Count", "数量", "個数"), 5, 100);
  if (id === "photo-collage-maker")
    options = number(t("Columns", "列数", "列数"), 2, 16);
  if (id === "image-compressor")
    options =
      number(t("Max width", "最大宽度", "最大幅"), 1280, 4096) +
      '<select id="mode" aria-label="Format">' +
      ["webp", "jpeg", "png"].map((k) => option(k, k.toUpperCase())).join("") +
      "</select><label>" +
      t("Quality", "质量", "品質") +
      '<input id="quality" type="range" min="1" max="100" value="78"></label>';
  const copy = t("Copy", "复制", "コピー"),
    download = t("Download", "下载", "保存"),
    clear = t("Clear", "清空", "クリア"),
    run = t("Run", "运行", "実行");
  const input = t("Input", "输入", "入力"),
    output = t("Output", "输出", "出力");
  const fileText = t(
    "Drop a file, paste or browse",
    "拖放、粘贴或选择文件",
    "ドロップ、貼り付け、またはファイルを選択",
  );
  if (!el.hasChildNodes())
    el.innerHTML = `<div class="options">${options}<button class="primary" id="run">${id === "m3u8-player" ? t("Play", "播放", "再生") : run} →</button></div><div class="panes">
 <div><div class="bar"><strong>${input}</strong><div class="row">${file || uuid ? "" : button("sample", t("Use sample", "填入示例", "サンプル"))}${button("clear", clear)}</div></div>
 ${file ? `<label class="drop"><span>${fileText}</span><input id="files" type="file" accept="${id === "video-to-m3u8" ? "video/*" : "image/*"}" ${id === "photo-collage-maker" ? "multiple" : ""}></label>` : uuid ? '<div class="preview">UUID v4</div>' : `<textarea spellcheck="false" id="input" aria-label="${input}"></textarea>`}
 ${id === "json-diff" ? '<textarea id="extra" aria-label="JSON B"></textarea>' : ""}</div>
 <div><div class="bar"><strong>${output}</strong><div class="row">${media ? "" : button("copy", copy)}${id === "m3u8-player" ? "" : button("download", download)}</div></div>
 ${media ? '<div class="preview" id="preview"></div>' : `<textarea id="output" aria-label="${output}" readonly></textarea>`}</div></div>
 <div class="row"><span role="status"></span></div>`;
  const status = $("[role=status]"),
    src = $("#input"),
    dest = $("#output"),
    preview = $("#preview"),
    action = $("#run");
  const message = (s, err = false) => {
    status.textContent = s;
    status.classList.toggle("error", err);
  };
  let files = [],
    blobURL,
    player,
    filename = id === "json-formatter" ? "formatted.json" : "output.txt",
    revision = 0;
  function reset() {
    revision++;
    player?.destroy();
    player = null;
    if (blobURL) URL.revokeObjectURL(blobURL);
    blobURL = null;
    if (dest) dest.value = "";
    if ($("#reverse")) $("#reverse").disabled = true;
    if (preview) preview.replaceChildren();
    message("");
  }
  function sample() {
    if (src) src.value = src.defaultValue || sampleFor(id);
    if (id === "json-diff") $("#extra").value = '[{"name":"Ada","id":3}]';
    reset();
    if ($("#mode")?.value === "decode" && dual && src && !css)
      convert(id, src.value, { scope: $("#scope")?.value }).then(
        (s) => (src.value = s),
      );
  }
  if (!src?.defaultValue) sample();
  if ($("#sample")) $("#sample").onclick = sample;
  $("#clear").onclick = () => {
    if (src) src.value = "";
    if ($("#extra")) $("#extra").value = "";
    if (file) {
      files = [];
      $("#files").value = "";
      $(".drop span").textContent = fileText;
      $(".drop img")?.remove();
    }
    reset();
  };
  if (src) src.oninput = reset;
  for (const control of el.querySelectorAll("select,#extra,#quality,#n"))
    control.addEventListener("input", reset);
  if (file) {
    const area = $(".drop");
    const read = (selected) => {
      files = [...selected];
      reset();
      area.querySelector("span").textContent =
        files.map((f) => f.name).join(", ") || fileText;
      area.querySelector("img")?.remove();
      if (files[0]?.type.startsWith("image/")) {
        const img = new Image();
        img.onload = img.onerror = () => URL.revokeObjectURL(img.src);
        img.src = URL.createObjectURL(files[0]);
        area.append(img);
      }
      if (id === "qr-code-decoder" && files.length) execute();
    };
    $("#files").onchange = (e) => read(e.target.files);
    area.ondragover = (e) => {
      e.preventDefault();
      area.classList.add("drag");
    };
    area.ondragleave = () => area.classList.remove("drag");
    area.ondrop = (e) => {
      e.preventDefault();
      area.classList.remove("drag");
      read(e.dataTransfer.files);
    };
    document.addEventListener("paste", (e) => {
      if (e.clipboardData.files.length) read(e.clipboardData.files);
    });
  }
  if ($("#copy"))
    $("#copy").onclick = async () => {
      try {
        await navigator.clipboard.writeText(dest.value);
        message(t("Copied", "已复制", "コピーしました"));
      } catch {
        dest.select();
        message(
          t(
            "Press Ctrl/Cmd + C",
            "按 Ctrl/Cmd + C 复制",
            "Ctrl/Cmd + C でコピー",
          ),
        );
      }
    };
  if ($("#download"))
    $("#download").onclick = () => {
      if (!blobURL && !dest?.value)
        return message(
          t("Run the tool first", "请先运行工具", "先に実行してください"),
          true,
        );
      const a = document.createElement("a");
      a.href =
        blobURL ||
        URL.createObjectURL(new Blob([dest.value], { type: "text/plain" }));
      a.download = filename;
      a.click();
      if (!blobURL) setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    };
  async function execute() {
    if (action.disabled) return;
    reset();
    const current = revision;
    action.disabled = true;
    message(t("Working…", "处理中…", "処理中…"));
    const s = src?.value || "",
      o = {
        n: $("#n")?.value,
        mode: $("#mode")?.value,
        scope: $("#scope")?.value,
        extra: $("#extra")?.value,
        quality: Number($("#quality")?.value) / 100,
      };
    try {
      if ($("#n") && !$("#n").reportValidity()) throw Error("↗");
      if (file && !files.length) throw Error(fileText);
      if (file || media) {
        const { processMedia } = await import("./media.js");
        const res = await processMedia(id, s, o, files, t);
        if (current !== revision) {
          res.player?.destroy();
          return;
        }
        if (dest) dest.value = res.text;
        if (res.blob) {
          filename = res.name;
          blobURL = URL.createObjectURL(res.blob);
          if (res.blob.type.startsWith("image/")) {
            const img = new Image();
            img.src = blobURL;
            preview.append(img);
          }
          preview.append(
            filename + " · " + Math.ceil(res.blob.size / 1024) + " KB",
          );
        }
        if (res.video) {
          preview.append(res.video);
          player = res.player;
          res.video.play().catch(() => {});
          res.video.onerror = () =>
            message(
              t("Cannot load stream", "无法播放该视频流", "再生できません"),
              true,
            );
        }
      } else {
        const value = await convert(id, s, o, t);
        if (current !== revision) return;
        dest.value = value;
      }
      message(
        dest
          ? new TextEncoder().encode(dest.value).length + " B"
          : t("Done", "完成", "完了"),
      );
    } catch (e) {
      if (current === revision && Number.isInteger(e.offset)) {
        src.focus();
        src.setSelectionRange(e.offset, e.offset + 1);
      }
      if (current === revision)
        message(
          t("Check input", "请检查输入", "入力を確認") + " · " + e.message,
          true,
        );
    } finally {
      action.disabled = false;
      if ($("#reverse")) $("#reverse").disabled = !dest.value;
    }
  }
  if ($("#scope") || $("#json-file")) {
    const mode = $("#mode");
    const sync = () => {
      action.textContent = mode.selectedOptions[0].textContent + " →";
      if ($("#n")) $("#n").disabled = mode.value !== "format";
      if ($("#reverse")) $("#reverse").disabled = !dest.value;
      if ($("#json-file"))
        filename =
          mode.value === "validate" ? "validation.txt" : mode.value + ".json";
    };
    el.addEventListener("input", sync);
    mode.onchange = sync;
    $("#sample").onclick = async () => {
      sample();
      await Promise.resolve();
      await execute();
      sync();
    };
    if ($("#reverse"))
      $("#reverse").onclick = () => {
        if (!dest.value) return;
        src.value = dest.value;
        mode.value = mode.value === "encode" ? "decode" : "encode";
        sync();
        execute();
      };
    if ($("#json-file")) {
      const picker = $("#json-file");
      $("#load-json").onclick = () => picker.click();
      picker.onchange = async () => {
        if (!picker.files.length) return;
        const file = picker.files[0];
        picker.value = "";
        try {
          src.value = await file.text();
          await execute();
        } catch (e) {
          message(e.message, true);
        }
      };
    }
    sync();
  }
  action.onclick = execute;
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) execute();
  });
  if (!file && !["m3u8-player", "redirect-checker"].includes(id)) execute();
}
