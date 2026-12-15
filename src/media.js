async function videoPackage(file, t, signal) {
  const { FFmpeg } = await import("@ffmpeg/ffmpeg");
  const { zipSync } = await import("fflate");
  signal.throwIfAborted();
  const ff = new FFmpeg();
  const pieces = await Promise.all(
    [1, 2].map((i) =>
      fetch("/core-" + i + ".bin", { signal }).then((r) => r.arrayBuffer()),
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
    await ff.writeFile("input.mp4", new Uint8Array(await file.arrayBuffer()));
    const code = await ff.exec([
      "-i",
      "input.mp4",
      "-c",
      "copy",
      "-f",
      "hls",
      "-hls_time",
      "6",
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
    const output = {};
    for (const { name } of await ff.listDir("/"))
      if (/^(index\.m3u8|part\d+\.ts)$/.test(name))
        output[name] = await ff.readFile(name);
    return {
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
export async function processMedia(id, s, o, files, t) {
  if (id === "video-to-m3u8") return videoPackage(files[0], t, o.signal);
  if (id === "m3u8-player") {
    const url = new URL(s);
    if (!["http:", "https:"].includes(url.protocol)) throw Error("HTTP(S)");
    const video = document.createElement("video");
    video.controls = true;
    video.playsInline = true;
    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = url.href;
      return { video };
    }
    const { default: Hls } = await import("hls.js");
    o.signal.throwIfAborted();
    if (!Hls.isSupported()) throw Error("HLS");
    const player = new Hls();
    player.on(Hls.Events.ERROR, (_, event) => {
      if (event.fatal) video.dispatchEvent(new Event("error"));
    });
    player.loadSource(url.href);
    player.attachMedia(video);
    return { video, player };
  }
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d");
  let format = "png";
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
    ctx.drawImage(first, 0, 0, canvas.width, canvas.height);
    first.close();
    if (id === "qr-code-decoder") {
      const jsQR = (await import("jsqr")).default;
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const result = jsQR(pixels.data, pixels.width, pixels.height);
      if (!result)
        throw Error(
          t(
            "No QR code found. Crop to one code.",
            "未识别到二维码，请裁剪后重试。",
            "QR コードが見つかりません。切り抜いて再試行してください。",
          ),
        );
      return { text: result.data };
    }
    format = o.mode;
  }
  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/" + format, o.quality),
  );
  if (!blob) throw Error("Image");
  return { blob, name: id + "." + blob.type.split("/")[1] };
}
