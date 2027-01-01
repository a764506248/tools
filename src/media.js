import { readQR } from "./qr-reader.js";
async function videoPackage(file, t, signal, seconds = 6, progress = () => {}) {
  if (!file)
    throw Error(t("Choose an MP4 file", "请选择 MP4 文件", "MP4 を選択"));
  if (![2, 4, 6, 10].includes(seconds))
    throw Error("Segment duration must be 2, 4, 6 or 10 seconds");
  progress(
    t(
      "Loading video engine…",
      "正在加载视频引擎…",
      "動画エンジンを読み込み中…",
    ),
  );
  const { FFmpeg } = await import("@ffmpeg/ffmpeg");
  const { zipSync } = await import("fflate");
  signal.throwIfAborted();
  const ff = new FFmpeg();
  const pieces = await Promise.all(
    [1, 2].map((i) =>
      fetch("/core-" + i + ".bin", { signal }).then((r) => {
        if (!r.ok)
          throw Error("Video engine download failed (HTTP " + r.status + ")");
        return r.arrayBuffer();
      }),
    ),
  );
  signal.throwIfAborted();
  const wasmURL = URL.createObjectURL(
    new Blob(pieces, { type: "application/wasm" }),
  );
  const stop = () => ff.terminate();
  signal.addEventListener("abort", stop, { once: true });
  try {
    await ff.load({
      classWorkerURL: "/ffworker.js",
      coreURL: location.origin + "/core.js",
      wasmURL,
    });
    signal.throwIfAborted();
    ff.on("progress", ({ progress: value }) =>
      progress(
        t("Packaging video ", "正在打包视频 ", "動画をパッケージ化 ") +
          Math.round(Math.max(0, Math.min(1, value)) * 100) +
          "%",
      ),
    );
    progress(t("Reading video…", "正在读取视频…", "動画を読み込み中…"));
    await ff.writeFile("input.mp4", new Uint8Array(await file.arrayBuffer()));
    const code = await ff.exec([
      "-i",
      "input.mp4",
      "-map",
      "0:v:0",
      "-map",
      "0:a:0?",
      "-c",
      "copy",
      "-f",
      "hls",
      "-hls_time",
      String(seconds),
      "-hls_playlist_type",
      "vod",
      "-hls_list_size",
      "0",
      "-hls_segment_filename",
      "part%04d.ts",
      "index.m3u8",
    ]);
    if (code !== 0)
      throw Error(
        t(
          "Use H.264/AAC MP4",
          "请使用 H.264/AAC 格式的 MP4",
          "H.264/AAC の MP4 を選択",
        ),
      );
    signal.throwIfAborted();
    progress(t("Preparing ZIP…", "正在生成 ZIP…", "ZIP を準備中…"));
    const output = {};
    for (const { name } of await ff.listDir("/"))
      if (/^(index\.m3u8|part\d+\.ts)$/.test(name))
        output[name] = await ff.readFile(name);
    const count = Object.keys(output).filter((name) =>
      name.endsWith(".ts"),
    ).length;
    if (!output["index.m3u8"] || !count)
      throw Error("No HLS segments were produced");
    return {
      summary:
        count +
        t(" segments · target ", " 个分片 · 目标 ", " セグメント・目標 ") +
        seconds +
        " s",
      blob: new Blob([zipSync(output, { level: 0 })], {
        type: "application/zip",
      }),
      name: "hls.zip",
    };
  } finally {
    signal.removeEventListener("abort", stop);
    ff.terminate();
    URL.revokeObjectURL(wasmURL);
  }
}

function icoFromPngs(pngs, sizes) {
  const headerSize = 6 + 16 * pngs.length;
  let total = headerSize;
  for (const png of pngs) total += png.length;
  const out = new Uint8Array(total);
  const view = new DataView(out.buffer);
  view.setUint16(0, 0, true);
  view.setUint16(2, 1, true);
  view.setUint16(4, pngs.length, true);
  let offset = headerSize;
  pngs.forEach((png, i) => {
    const base = 6 + i * 16;
    out[base] = sizes[i] === 256 ? 0 : sizes[i];
    out[base + 1] = sizes[i] === 256 ? 0 : sizes[i];
    view.setUint16(base + 4, 1, true);
    view.setUint16(base + 6, 32, true);
    view.setUint32(base + 8, png.length, true);
    view.setUint32(base + 12, offset, true);
    out.set(png, offset);
    offset += png.length;
  });
  return out;
}
async function faviconZip(file, signal) {
  const { zipSync, strToU8 } = await import("fflate");
  const bitmap = await createImageBitmap(file);
  const sizes = [16, 32, 48, 64, 180, 192, 512];
  const files = {};
  const icoPngs = [], icoSizes = [];
  try {
    for (const size of sizes) {
      signal.throwIfAborted();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext("2d");
      const scale = size / Math.max(bitmap.width, bitmap.height);
      const w = Math.max(1, Math.round(bitmap.width * scale));
      const h = Math.max(1, Math.round(bitmap.height * scale));
      ctx.drawImage(bitmap, (size - w) / 2, (size - h) / 2, w, h);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw Error("PNG export failed");
      const png = new Uint8Array(await blob.arrayBuffer());
      files["favicon-" + size + "x" + size + ".png"] = png;
      if (size <= 48) {
        icoPngs.push(png);
        icoSizes.push(size);
      }
    }
  } finally {
    bitmap.close();
  }
  signal.throwIfAborted();
  files["favicon-links.html"] = strToU8([
    '<link rel="icon" href="/favicon.ico" sizes="any">',
    '<link rel="icon" type="image/png" sizes="64x64" href="/favicon-64x64.png">',
    '<link rel="apple-touch-icon" sizes="180x180" href="/favicon-180x180.png">',
    '<link rel="manifest" href="/site.webmanifest">',
    "",
  ].join("\n"));
  files["favicon.ico"] = icoFromPngs(icoPngs, icoSizes);
  files["site.webmanifest"] = strToU8(
    JSON.stringify(
      {
        name: file.name.replace(/\.[^.]+$/, ""),
        icons: [
          { src: "favicon-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "favicon-512x512.png", sizes: "512x512", type: "image/png" },
        ],
      },
      null,
      2,
    ),
  );
  return {
    blob: new Blob([zipSync(files, { level: 0 })], { type: "application/zip" }),
    name: "favicon.zip",
  };
}
async function ffmpegFile(file, inputName, args, outputName, mime, signal) {
  const { FFmpeg } = await import("@ffmpeg/ffmpeg");
  signal.throwIfAborted();
  const ff = new FFmpeg();
  const pieces = await Promise.all(
    [1, 2].map((i) =>
      fetch("/core-" + i + ".bin", { signal }).then((r) => {
        if (!r.ok) throw Error("Video engine download failed (HTTP " + r.status + ")");
        return r.arrayBuffer();
      }),
    ),
  );
  signal.throwIfAborted();
  const wasmURL = URL.createObjectURL(
    new Blob(pieces, { type: "application/wasm" }),
  );
  const stop = () => ff.terminate();
  signal.addEventListener("abort", stop, { once: true });
  try {
    await ff.load({
      classWorkerURL: "/ffworker.js",
      coreURL: location.origin + "/core.js",
      wasmURL,
    });
    await ff.writeFile(inputName, new Uint8Array(await file.arrayBuffer()));
    const code = await ff.exec(args);
    if (code !== 0) throw Error("ffmpeg could not convert this file (" + code + ")");
    const data = await ff.readFile(outputName);
    return new Blob([data], { type: mime });
  } finally {
    signal.removeEventListener("abort", stop);
    ff.terminate();
    URL.revokeObjectURL(wasmURL);
  }
}
const VIDEO_TOOLS = {
  "mov-to-mp4": {
    ext: "mp4",
    mime: "video/mp4",
    args: ["-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart"],
  },
  "mkv-to-mp4": {
    ext: "mp4",
    mime: "video/mp4",
    args: ["-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart"],
  },
  "webm-to-mp4": {
    ext: "mp4",
    mime: "video/mp4",
    args: ["-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart"],
  },
  "mp4-to-webm": {
    ext: "webm",
    mime: "video/webm",
    args: ["-c:v", "libvpx", "-b:v", "1M", "-c:a", "libopus"],
  },
  "video-to-gif": {
    ext: "gif",
    mime: "image/gif",
    args: ["-vf", "fps=10,scale=320:-1:flags=lanczos"],
  },
  "gif-to-mp4": {
    ext: "mp4",
    mime: "video/mp4",
    args: ["-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-pix_fmt", "yuv420p", "-movflags", "+faststart"],
  },
  "video-compressor": {
    ext: "mp4",
    mime: "video/mp4",
    args: ["-c:v", "libx264", "-preset", "veryfast", "-crf", "28", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart"],
  },
  "video-trimmer": {
    ext: "mp4",
    mime: "video/mp4",
    args: ["-c", "copy", "-movflags", "+faststart"],
    trim: true,
  },
};
function pngStem(name) {
  return name.replace(/\.(?:jpe?g|png|webp)$/i, "").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_") || "image";
}

async function imageConvert(id, file, o, t) {
  let source = file;
  if (id === "heic-to-jpg") {
    const heic2any = (await import("heic2any")).default;
    source = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.92 });
  }
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const jpeg = id === "png-to-jpg" || id === "heic-to-jpg";
  if (id === "svg-to-png") {
    const url = URL.createObjectURL(source);
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(Error("SVG could not be decoded"));
      img.src = url;
    });
    URL.revokeObjectURL(url);
    const width = Math.min(4096, Math.max(1, Math.trunc(+o.n) || 1024));
    const height = Math.max(
      1,
      Math.round((img.naturalHeight / img.naturalWidth || 1) * width),
    );
    canvas.width = width;
    canvas.height = height;
    ctx.drawImage(img, 0, 0, width, height);
  } else {
    const bitmap = await createImageBitmap(source);
    try {
      const square = id === "jpg-to-png" && o.mode === "square";
      const edge = Math.max(bitmap.width, bitmap.height);
      if (square && edge > 4096)
        throw new RangeError(t("Maximum square side is 4096 px", "方形边长上限为 4096 像素", "正方形の一辺は最大 4096 px です"));
      canvas.width = square ? edge : bitmap.width;
      canvas.height = square ? edge : bitmap.height;
      if (jpeg) {
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(bitmap, Math.floor((canvas.width - bitmap.width) / 2),
        Math.floor((canvas.height - bitmap.height) / 2));
    } finally {
      bitmap.close();
    }
  }
  const type = jpeg ? "image/jpeg" : "image/png";
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, 0.92));
  if (!blob) throw Error("Image");
  if (id === "jpg-to-png") {
    const summary = canvas.width + " × " + canvas.height + " px";
    canvas.width = canvas.height = 0;
    return { blob, name: pngStem(file.name) + ".png", summary };
  }
  return { blob, name: "output." + (jpeg ? "jpg" : "png") };
}

async function jpgBatch(files, o, t) {
  if (files.length > 16)
    throw Error(t("Choose up to 16 images", "请选择不超过 16 张图片", "画像は 16 枚まで選択できます"));

  const { zipSync } = await import("fflate");
  const stems = files.map(file => pngStem(file.name));
  let total = 0;
  const nameKey = (name) => name.normalize("NFC").toLowerCase();
  const reserved = new Set(stems.map(nameKey));
  const used = new Set();
  const entries = Object.create(null);
  for (const [i, file] of files.entries()) {
    o.signal.throwIfAborted();
    let converted;
    try {
      converted = await imageConvert("jpg-to-png", file, o, t);
    } catch (error) {
      if (error instanceof RangeError) throw Error(file.name + " · " + error.message);
      o.signal.throwIfAborted();
      throw Error(t("Could not convert ", "无法转换 ", "変換できませんでした ") + file.name);
    }
    total += converted.blob.size;
    if (total > 128 * 1024 * 1024)
      throw Error(t("PNG batch exceeds 128 MB. Choose fewer files.", "PNG 总大小超过 128 MB，请分批处理。", "PNG の合計が 128 MB を超えました。分割してください。"));
    const bytes = new Uint8Array(await converted.blob.arrayBuffer());
    o.signal.throwIfAborted();

    const stem = stems[i];
    let name = stem;
    if (used.has(nameKey(name))) {
      let suffix = 2;
      do {
        name = stem + "-" + suffix++;
      } while (reserved.has(nameKey(name)) || used.has(nameKey(name)));
    }
    used.add(nameKey(name));
    entries[name + ".png"] = bytes;
  }

  return {
    blob: new Blob([zipSync(entries, { level: 0 })], { type: "application/zip" }),
    name: o.mode === "square" ? "square-png.zip" : "jpg-to-png.zip",
    summary: files.length + t(" PNG images", " 张 PNG 图片", " 枚の PNG 画像"),
  };
}

async function compressPNG(canvas, ctx, quality, signal) {
  signal.throwIfAborted();
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const worker = new Worker("/png-compressor.js", { type: "module" });
  let stop;
  try {
    const encoded = await new Promise((resolve, reject) => {
      stop = () => reject(signal.reason);
      signal.addEventListener("abort", stop, { once: true });
      worker.onmessage = ({ data }) =>
        data.error ? reject(Error(data.error)) : resolve(data.encoded);
      worker.onerror = () => reject(Error("PNG encoder could not load"));
      worker.postMessage(
        {
          pixels: pixels.buffer,
          width: canvas.width,
          height: canvas.height,
          quality,
        },
        [pixels.buffer],
      );
    });
    return new Blob([encoded], { type: "image/png" });
  } finally {
    signal.removeEventListener("abort", stop);
    worker.terminate();
  }
}

export async function processMedia(id, s, o, files, t) {
  if (id === "jpg-to-png" && files.length > 1) return jpgBatch(files, o, t);
  if (["png-to-jpg", "jpg-to-png", "webp-to-png", "svg-to-png", "heic-to-jpg"].includes(id))
    return imageConvert(id, files[0], o, t);
  if (VIDEO_TOOLS[id]) {
    const spec = VIDEO_TOOLS[id];
    const name = files[0]?.name || "input";
    const ext = (name.split(".").pop() || "mp4").toLowerCase();
    const inputName = "input." + ext;
    const outName = "output." + spec.ext;
    const lead = [];
    if (spec.trim) {
      const [start, end] = (o.extra || "").trim().split(/\s+/);
      if (!start) throw Error(t("Enter start and end times", "请输入开始和结束时间", "開始と終了時刻を入力"));
      lead.push("-ss", start);
      if (end) lead.push("-to", end);
    }
    const blob = await ffmpegFile(
      files[0],
      inputName,
      [...lead, "-i", inputName, ...spec.args, outName],
      outName,
      spec.mime,
      o.signal,
    );
    return { blob, name: outName };
  }

  if (id === "image-to-base64") {
    const file = files[0];
    if (!file)
      throw Error(t("Choose an image", "请选择图片", "画像を選択"));
    const data = new Uint8Array(await file.arrayBuffer());
    const binary = Array.from(data, (b) => String.fromCharCode(b)).join("");
    const mime = file.type || "application/octet-stream";
    return {
      text: "data:" + mime + ";base64," + btoa(binary),
      name: file.name + ".txt",
    };
  }
  if (id === "favicon-generator") return faviconZip(files[0], o.signal);
  if (id === "video-to-m3u8") return videoPackage(files[0], t, o.signal, Number(o.n || 6), o.onProgress);
  if (id === "qr-code-decoder") return readQR(files[0], o.signal, t);
  if (id === "m3u8-player") {
    const url = new URL(s.trim());
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password)
      throw Error(t("Enter a direct HTTP(S) playlist URL", "请输入 HTTP(S) 播放列表直链", "HTTP(S) プレイリストの直接 URL を入力してください"));
    if (location.protocol === "https:" && url.protocol === "http:")
      throw Error(t("Use an HTTPS playlist on this page", "请使用 HTTPS 播放列表", "HTTPS プレイリストを使ってください"));
    const video = document.createElement("video");
    video.controls = true;
    video.playsInline = true;
    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      return { video, start: () => { video.src = url.href; } };
    }
    const { default: Hls } = await import("hls.js");
    o.signal.throwIfAborted();
    if (!Hls.isSupported())
      throw Error(t("This browser does not support HLS playback", "当前浏览器不支持 HLS 播放", "このブラウザは HLS 再生に対応していません"));
    const player = new Hls();
    player.on(Hls.Events.ERROR, (_, event) => {
      if (event.fatal) {
        const status = event.response?.code;
        video.dataset.hlsError = event.details + (status ? " · HTTP " + status : "");
        video.dispatchEvent(new Event("error"));
      }
    });
    return {
      video,
      player,
      start() {
        player.loadSource(url.href);
        player.attachMedia(video);
      },
    };
  }
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d");
  let format = "png";
  let unchangedSize = false;
  if (files.length > 16) throw Error("1–16");
  async function bitmap(file) {
    const image = await createImageBitmap(file);
    if (o.signal.aborted) {
      image.close();
      o.signal.throwIfAborted();
    }
    return image;
  }
  const first = await bitmap(files[0]);
  if (id === "photo-collage-maker") {
    const cols = Math.min(files.length, +o.n || 2),
      rows = Math.ceil(files.length / cols);
    const cell = Math.min(960, Math.floor(8000 / Math.max(rows, cols)));
    canvas.width = cols * cell;
    canvas.height = rows * cell;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (const [i, f] of files.entries()) {
      const img = i === 0 ? first : await bitmap(f);
      const scale = Math.min(cell / img.width, cell / img.height);
      const w = img.width * scale,
        h = img.height * scale;
      ctx.drawImage(
        img,
        (i % cols) * cell + (cell - w) / 2,
        Math.floor(i / cols) * cell + (cell - h) / 2,
        w,
        h,
      );
      img.close();
    }
  } else {
    const scale = Math.min(
      1,
      (+o.n || 3200) / first.width,
      6000 / first.height,
    );
    canvas.width = Math.max(1, Math.round(first.width * scale));
    canvas.height = Math.max(1, Math.round(first.height * scale));
    if (o.mode === "jpeg") {
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    unchangedSize =
      canvas.width === first.width && canvas.height === first.height;
    ctx.drawImage(first, 0, 0, canvas.width, canvas.height);
    first.close();
    format = o.mode;
  }
  const blob =
    id === "image-compressor" && format === "png"
      ? await compressPNG(canvas, ctx, o.quality, o.signal)
      : await new Promise((resolve) =>
          canvas.toBlob(resolve, "image/" + format, o.quality),
        );
  if (!blob) throw Error("Image");
  if (blob.type !== "image/" + format)
    throw Error(t(
      "This browser cannot export this format",
      "当前浏览器不支持导出所选格式",
      "このブラウザは選択した形式で保存できません",
    ));
  if (
    id === "image-compressor" && unchangedSize &&
    files[0].type === blob.type && files[0].size <= blob.size
  )
    return { blob: files[0], name: files[0].name, original: true };
  return { blob, name: id + "." + blob.type.split("/")[1] };
}
