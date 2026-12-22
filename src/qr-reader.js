export function qrURLs(text) {
  const candidates = text.trim().split(/\s+/);
  const urls = new Set();
  for (const value of candidates) {
    try {
      const url = new URL(value);
      if (
        ["https:", "http:"].includes(url.protocol) &&
        !url.username &&
        !url.password
      )
        urls.add(url.href);
    } catch {
      /* QR payloads can contain ordinary text. */
    }
  }
  return [...urls];
}

export async function readQR(file, signal, t) {
  const image = await createImageBitmap(file);
  try {
    signal.throwIfAborted();
    if (globalThis.BarcodeDetector) {
      try {
        const detector = new BarcodeDetector({ formats: ["qr_code"] });
        const found = await detector.detect(image);
        signal.throwIfAborted();
        if (found.length) {
          const text = [...new Set(found.map((entry) => entry.rawValue))].join(
            "\n",
          );
          return { text, urls: qrURLs(text) };
        }
      } catch {
        signal.throwIfAborted();
      }
    }
    const jsQR = (await import("jsqr")).default;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const longest = Math.max(image.width, image.height);
    const sizes = [
      ...new Set([Math.min(longest, 4096), Math.min(longest, 2048)]),
    ];
    for (const size of sizes) {
      signal.throwIfAborted();
      const scale = size / longest;
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const result = jsQR(pixels.data, pixels.width, pixels.height, {
        inversionAttempts: "attemptBoth",
      });
      if (result) return { text: result.data, urls: qrURLs(result.data) };
    }
    throw Error(
      t(
        "No QR code found. Crop around one code, keep its white border and try the original-resolution image.",
        "未识别到二维码。请裁到一个二维码、保留四周白边，并尝试原始分辨率图片。",
        "QR コードが見つかりません。余白を残して1個に切り抜き、元の解像度で再試行してください。",
      ),
    );
  } finally {
    image.close();
  }
}
