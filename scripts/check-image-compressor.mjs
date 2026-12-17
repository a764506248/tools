import { chromium } from "playwright-core";
import sharp from "sharp";
import assert from "node:assert/strict";
const origin = process.env.TEST_ORIGIN || "http://localhost:8789";
const width = 320,
  height = 240;
const rgba = Buffer.alloc(width * height * 4);
let seed = 19;
for (let i = 0; i < rgba.length; i += 4) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  rgba[i] = seed >>> 24;
  rgba[i + 1] = (i / 4) % width;
  rgba[i + 2] = Math.floor(i / 4 / width);
  rgba[i + 3] = i < 16 * width * 4 ? 0 : 255;
}
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  for (const inputFormat of ["png", "webp"]) {
    const source = await sharp(rgba, { raw: { width, height, channels: 4 } })
      [inputFormat]({ lossless: true })
      .toBuffer();
    await page.goto(origin + "/zh/tools/image-compressor/");
    await page.waitForSelector("#quality");
    await page.fill("#n", String(width));
    await page.setInputFiles("#files", {
      name: "fixture." + inputFormat,
      mimeType: "image/" + inputFormat,
      buffer: source,
    });
    for (const format of ["png", "webp", "jpeg"]) {
      await page.selectOption("#mode", format);
      const sizes = [];
      for (const quality of [20, 90]) {
        await page.locator("#quality").fill(String(quality));
        await page.waitForFunction(
          () =>
            document.querySelector("#work").getAttribute("aria-busy") ===
              "false" &&
            document.querySelector("#preview img")?.naturalWidth > 0,
        );
        const bytes = await page
          .locator("#preview img")
          .evaluate(async (img) =>
            Array.from(
              new Uint8Array(await (await fetch(img.src)).arrayBuffer()),
            ),
          );
        const buffer = Buffer.from(bytes);
        const meta = await sharp(buffer).metadata();
        assert.equal(meta.format, format);
        assert.equal(meta.width, width);
        assert.equal(meta.height, height);
        if (format !== "jpeg") {
          assert.equal(meta.hasAlpha, true);
          const pixels = await sharp(buffer).ensureAlpha().raw().toBuffer();
          assert.equal(pixels[3], 0);
          assert.equal(pixels.at(-1), 255);
        }
        sizes.push(buffer.length);
      }
      console.log(inputFormat, "to", format, "quality 20/90 bytes", sizes);
      assert.ok(
        sizes[0] < sizes[1],
        `${inputFormat} to ${format}: quality must change encoded size`,
      );
    }
    await page.selectOption("#mode", "png");
    await page.locator("#quality").fill("100");
    await page.waitForFunction(
      () => document.querySelector("#preview img")?.naturalWidth === 320,
    );
    const lossless = await page
      .locator("#preview img")
      .evaluate(async (img) =>
        Array.from(new Uint8Array(await (await fetch(img.src)).arrayBuffer())),
      );
    const decoded = await sharp(Buffer.from(lossless))
      .ensureAlpha()
      .raw()
      .toBuffer();
    const original = await sharp(source).ensureAlpha().raw().toBuffer();
    assert.deepEqual(
      decoded.subarray(16 * width * 4),
      original.subarray(16 * width * 4),
    );
    assert.equal(await page.locator("#quality-value").textContent(), "100");
    await page.fill("#n", "160");
    await page.waitForFunction(
      () => document.querySelector("#preview img")?.naturalWidth === 160,
    );
    assert.match(await page.locator("#preview").textContent(), / B → .* B/);
    await page.locator("#quality").fill("30");
    await page.click("#clear");
    await page.waitForTimeout(500);
    assert.equal(await page.locator("#preview img").count(), 0);
    assert.equal(await page.locator("#download").isDisabled(), true);
  }
  const tiny = await sharp({
    create: { width: 1, height: 1, channels: 4, background: "#123456" },
  })
    .webp({ lossless: true })
    .toBuffer();
  await page.goto(origin + "/zh/tools/image-compressor/");
  await page.waitForSelector("#quality");
  await page.setInputFiles("#files", {
    name: "tiny.webp",
    mimeType: "image/webp",
    buffer: tiny,
  });
  await page.waitForFunction(
    () => document.querySelector("#preview img")?.naturalWidth > 0,
  );
  assert.match(await page.locator("#preview").textContent(), /保留原文件/);
  const retained = await page
    .locator("#preview img")
    .evaluate(async (img) =>
      Array.from(new Uint8Array(await (await fetch(img.src)).arrayBuffer())),
    );
  assert.deepEqual(Buffer.from(retained), tiny);
  console.log(
    "PNG lossless pixels, transparency, resize, clear and smaller original preservation passed",
  );
} finally {
  await browser.close();
}
