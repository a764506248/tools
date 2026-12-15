import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
import qr from "qrcode";
const browser = await chromium.launch({ channel: "chrome" });
const url = "http://localhost:8787";
const p = await browser.newPage();
const errors = [];
p.setDefaultTimeout(5500);
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error") console.error(m.text().slice(0, 140));
});
const image = {
  name: "qr.png",
  mimeType: "image/png",
  buffer: await qr.toBuffer("https://example.org/test", { width: 480 }),
};
try {
  await p.goto(url);
  await p.click(".home-links a");
  await p.fill("#query", "jwt");
  assert.equal(await p.locator(".tool:visible").count(), 2);
  await p.click(".tool:visible .star >> nth=0");
  await p.click("#favorites");
  assert.equal(await p.locator(".tool:visible").count(), 1);
  await p.click("[data-filter=image]");
  assert.equal(await p.locator(".tool:visible").count(), 4);
  await p.click("summary");
  await p.click(".language [lang=zh-Hans]");
  assert.equal(await p.locator("html").getAttribute("lang"), "zh-Hans");
  for (const line of fs
    .readFileSync("src/tools.txt", "utf8")
    .trim()
    .split("\n")) {
    const id = line.split("|")[0];
    try {
      await p.goto(url + "/tools/" + id + "/");
      await p.waitForSelector("#run");
      if (id === "video-to-m3u8" && !process.env.TEST_VIDEO) continue;
      if (await p.locator("#files").count()) {
        await p.setInputFiles(
          "#files",
          id === "photo-collage-maker"
            ? [image, image]
            : id === "video-to-m3u8"
              ? process.env.TEST_VIDEO
              : image,
        );
        if (id !== "qr-code-decoder") await p.click("#run");
      }
      if (id === "redirect-checker") {
        await p.fill("#input", url + "/about");
        await p.click("#run");
      }
      if (id === "m3u8-player") {
        if (!process.env.TEST_HLS) continue;
        await p.route(url + "/local*", (route) => {
          const path = new URL(route.request().url()).pathname;
          if (!/^\/local(?:\.m3u8|\d+\.ts)$/.test(path)) return route.abort();
          return route.fulfill({
            path: process.env.TEST_HLS + path,
            contentType: path.endsWith(".ts")
              ? "video/mp2t"
              : "application/vnd.apple.mpegurl",
          });
        });
        await p.fill("#input", url + "/local.m3u8");
        await p.click("#run");
        await p.waitForFunction(
          () => document.querySelector("video")?.currentTime > 0,
        );
      }
      await p.waitForFunction(
        () =>
          !document.querySelector("#run").disabled &&
          document.querySelector("[role=status]").textContent,
        null,
        { timeout: 12000 },
      );
      const status = await p.innerText("[role=status]");
      if (await p.locator(".error").count()) throw Error(status);
      if (id === "qr-code-decoder")
        assert.equal(await p.inputValue("#output"), "https://example.org/test");
      if (id === "url-encoder-decoder") {
        await p.screenshot({ path: "/tmp/browser-tools-url.png" });
        await p.fill("#input", "a%20b");
        await p.selectOption("#mode", "decode");
        await p.click("#run");
        assert.equal(await p.inputValue("#output"), "a b");
      }
      if (id === "url-encoder-decoder") {
        await p.selectOption("#scope", "form");
        await p.fill("#input", "C%2B%2B+guide");
        await p.click("#run");
        assert.equal(await p.inputValue("#output"), "C++ guide");
        await p.click("#reverse");
        assert.equal(await p.inputValue("#output"), "C%2B%2B+guide");
      }
      if (id === "json-formatter") {
        const data = '{"id":9007199254740993,"id":1}';
        await p.setInputFiles("#json-file", {
          name: "test.json",
          mimeType: "application/json",
          buffer: Buffer.from(data),
        });
        await p.waitForFunction(() =>
          document.querySelector("#input").value.endsWith(',"id":1}'),
        );
        assert.match(await p.inputValue("#output"), /9007199254740993/);
        await p.selectOption("#mode", "minify");
        await p.click("#run");
        assert.equal(await p.inputValue("#output"), data);
        await p.selectOption("#mode", "validate");
        await p.fill("#input", '{"id":1,}');
        await p.click("#run");
        assert.match(await p.innerText("[role=status]"), /Line 1, column 9/);
      }
      console.log(id, status);
    } catch (e) {
      errors.push(id + " " + e.message.slice(0, 150));
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
