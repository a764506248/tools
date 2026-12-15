import { formatterSamples } from "./formatter-samples.js";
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
  const manual = ["m3u8-player", "redirect-checker"].includes(id);
  const file = [
    "qr-code-decoder",
    "image-compressor",
    "photo-collage-maker",
    "video-to-m3u8",
  ].includes(id);
  const media = [
    "image-compressor",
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
    run = uuid
      ? t("Regenerate", "重新生成", "再生成")
      : id === "m3u8-player"
        ? t("Play", "播放", "再生")
        : t("Check redirect", "检查跳转", "転送を確認");
  if (manual || uuid)
    options += `<button class="primary" id="run">${run} →</button>`;
  const input = t("Input", "输入", "入力"),
    output = manual
      ? t("Output", "输出", "出力")
      : t("Live output", "实时输出", "リアルタイム出力");
  const fileText = t(
    "Drop a file, paste or browse",
    "拖放、粘贴或选择文件",
    "ドロップ、貼り付け、またはファイルを選択",
  );
  if (!el.hasChildNodes())
    el.innerHTML = `${options ? `<div class="options">${options}</div>` : ""}<div class="panes">
 <div><div class="bar"><strong>${input}</strong><div class="row">${file || uuid ? "" : button("sample", t("Use sample", "填入示例", "サンプル"))}${button("clear", clear)}</div></div>
 ${file ? `<label class="drop"><span>${fileText}</span><input id="files" type="file" accept="${id === "video-to-m3u8" ? "video/*" : "image/*"}" ${id === "photo-collage-maker" ? "multiple" : ""}></label>` : uuid ? '<div class="preview">UUID v4</div>' : `<textarea spellcheck="false" id="input" aria-label="${input}"></textarea>`}
 ${id === "json-diff" ? '<textarea id="extra" aria-label="JSON B"></textarea>' : ""}</div>
 <div><div class="bar"><strong class="${manual ? "" : "live"}">${output}</strong><div class="row">${media ? "" : button("copy", copy)}${id === "m3u8-player" ? "" : button("download", download)}</div></div>
 ${media ? '<div class="preview" id="preview"></div>' : `<textarea id="output" aria-label="${output}" readonly></textarea>`}</div></div>
 <div class="row"><span role="status"></span></div>`;
  const status = el.querySelector("[role=status]"),
    src = $("#input"),
    dest = $("#output"),
    preview = $("#preview"),
    action = $("#run"),
    reverse = $("#reverse"),
    mode = $("#mode"),
    extra = $("#extra"),
    param = $("#n"),
    picker = $("#json-file");
  const resultButtons = el.querySelectorAll("#download,#copy,#reverse");
  const message = (s, err = false) => {
    status.textContent = s;
    status.classList.toggle("error", err);
  };
  let files = [],
    blobURL,
    player,
    timer,
    job,
    filename = "output.txt",
    revision = 0;

  function clearResult() {
    if (dest) dest.value = "";
    if (preview) preview.replaceChildren();
    if (blobURL) URL.revokeObjectURL(blobURL);
    blobURL = null;
  }

  // Invalidate even while debouncing or composing. Old jobs must never
  // publish a result after another edit, file choice or Clear.
  function reset() {
    revision++;
    clearTimeout(timer);
    job?.abort();
    job = null;
    player?.destroy();
    player = null;
    clearResult();
    for (const b of resultButtons) b.disabled = true;
    if (action) action.disabled = false;
    el.setAttribute("aria-busy", "false");
    message("");
    if (picker) {
      param.disabled = mode.value !== "format";
      filename =
        mode.value === "validate" ? "validation.txt" : mode.value + ".json";
    }
  }

  function update(event) {
    reset();
    if (
      event?.isComposing ||
      manual ||
      (file && !files.length) ||
      (src && !src.value) ||
      (id === "json-diff" && !extra.value) ||
      (param && !param.validity.valid)
    )
      return;
    const heavy =
      file ||
      id === "regex-tester" ||
      src?.value.length > 50000 ||
      extra?.value.length > 50000;
    const delay = !event ? 0 : heavy ? 180 : id.startsWith("json-") ? 100 : 0;
    if (delay) timer = setTimeout(execute, delay);
    else execute();
  }

  async function sample() {
    reset();
    const current = revision;
    src.value = src.defaultValue || sampleFor(id);
    if (id === "json-diff") extra.value = '[{"name":"Ada","id":3}]';
    if (mode?.value === "decode" && dual && !css) {
      try {
        const encoded = await convert(id, src.value, {
          scope: $("#scope")?.value,
        });
        if (current !== revision) return;
        src.value = encoded;
      } catch (e) {
        if (current === revision) message(e.message, true);
        return;
      }
    }
    update();
  }
  if ($("#sample")) $("#sample").onclick = sample;
  $("#clear").onclick = () => {
    if (src) src.value = "";
    if (extra && id === "json-diff") extra.value = "";
    if (file) {
      files = [];
      $("#files").value = "";
      $(".drop span").textContent = fileText;
      $(".drop img")?.remove();
    }
    reset();
    src?.focus();
  };
  for (const control of el.querySelectorAll(
    "#input,select,#extra,#quality,#n",
  )) {
    control.addEventListener("input", update);
    control.addEventListener("compositionend", update);
  }
  if (file) {
    const area = $(".drop");
    const read = (selected) => {
      files = [...selected];
      area.querySelector("span").textContent =
        files.map((f) => f.name).join(", ") || fileText;
      area.querySelector("img")?.remove();
      if (files[0]?.type.startsWith("image/")) {
        const img = new Image();
        img.onload = img.onerror = () => URL.revokeObjectURL(img.src);
        img.src = URL.createObjectURL(files[0]);
        area.append(img);
      }
      update();
    };
    $("#files").onchange = (e) => {
      read(e.target.files);
      e.target.value = "";
    };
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
      if (!blobURL && !dest?.value) return;
      const a = document.createElement("a");
      a.href =
        blobURL ||
        URL.createObjectURL(new Blob([dest.value], { type: "text/plain" }));
      a.download = filename;
      a.click();
      if (!blobURL) setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    };
  async function execute() {
    if (action) action.disabled = true;
    const current = revision;
    job = new AbortController();
    el.setAttribute("aria-busy", "true");
    const waiting = setTimeout(() => {
      if (current === revision) message(t("Working…", "处理中…", "処理中…"));
    }, 200);
    const s = src?.value || "",
      o = {
        signal: job.signal,
        n: param?.value,
        mode: mode?.value,
        scope: $("#scope")?.value,
        extra: extra?.value,
        quality: Number($("#quality")?.value) / 100,
      };
    try {
      if (file || media) {
        const { processMedia } = await import("./media.js");
        if (current !== revision) return;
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
            current === revision &&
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
      if (current === revision)
        message(
          t("Check input", "请检查输入", "入力を確認") + " · " + e.message,
          true,
        );
    } finally {
      clearTimeout(waiting);
      if (current === revision) {
        job = null;
        el.setAttribute("aria-busy", "false");
        if (action) action.disabled = false;
        for (const b of resultButtons) b.disabled = !(dest?.value || blobURL);
      }
    }
  }
  if (reverse)
    reverse.onclick = () => {
      if (!dest.value) return;
      src.value = dest.value;
      mode.value = mode.value === "encode" ? "decode" : "encode";
      update();
    };
  if (picker) {
    $("#load-json").onclick = () => picker.click();
    picker.onchange = async () => {
      if (!picker.files.length) return;
      const selected = picker.files[0];
      picker.value = "";
      reset();
      const current = revision;
      try {
        const text = await selected.text();
        if (current !== revision) return;
        src.value = text;
        update();
      } catch (e) {
        if (current === revision) message(e.message, true);
      }
    };
  }
  if (action)
    action.onclick = () => {
      if (uuid) return update();
      reset();
      execute();
    };
  el.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || !(e.ctrlKey || e.metaKey) || e.isComposing) return;
    e.preventDefault();
    if (action) action.click();
    else update();
  });
  if (picker) {
    const slug = location.hash.match(/^#example=([a-z0-9-]+)$/)?.[1];
    if (Object.hasOwn(formatterSamples, slug) && src.value === src.defaultValue)
      src.value = src.defaultValue = formatterSamples[slug];
  }
  if (src && !src.defaultValue) sample();
  else update();
}
