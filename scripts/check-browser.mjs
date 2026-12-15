import { formatterSamples } from "../src/formatter-samples.js";
import { convert } from "../src/convert.js";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
import qr from "qrcode";
import jsQR from "jsqr";
import sharp from "sharp";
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
async function readCode(png) {
  const { data, info } = await sharp(png)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data;
}
async function waitOutput(expected) {
  await p.waitForFunction(
    (value) => document.querySelector("#output").value === value,
    expected,
  );
}
async function checkPublishing(id, home = false) {
  const shortcut = '[data-share="' + id + '"]';
  const draft = '{"draft":true}';
  if (home) {
    await p.fill("#input", draft);
    await p.click(shortcut);
    await p.waitForSelector("#quick-share[open]");
  }
  const upload = id === "image-hosting";
  const destination = "https://example.org/new?q=tea&sort=date#reviews";
  if (upload) await p.setInputFiles("#picture", image);
  else await p.fill("#destination", destination);
  await p.click("#publish button");
  const a = p.locator("#published-url");
  await a.waitFor({ state: "visible" });
  const publicUrl = await a.getAttribute("href");
  const response = await fetch(publicUrl, { redirect: "manual" });
  if (upload) {
    assert.equal(response.status, 200);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), image.buffer);
  } else {
    assert.equal(response.status, 302);
    assert.equal(response.headers.get("location"), destination);
    await p.waitForSelector("#share-qr:visible");
    assert.equal(
      await readCode(await p.locator("#share-qr").screenshot()),
      publicUrl,
    );
  }
  if (home) {
    await p.keyboard.press("Escape");
    assert.equal(await p.inputValue("#input"), draft);
    await p.click(
      upload ? '[data-share="url-shortener"]' : '[data-share="image-hosting"]',
    );
    assert.equal(await p.locator("#published").isVisible(), false);
    await p.click(".share-heading button");
    await p.click(shortcut);
    assert.equal(await a.getAttribute("href"), publicUrl);
  }
  await p.reload();
  if (home) await p.click(shortcut);
  await p.click("#history summary");
  await p.click("#history button:first-child");
  assert.equal(await a.getAttribute("href"), publicUrl);
  p.once("dialog", (dialog) => dialog.accept());
  await p.click("#remove-share");
  await p.waitForSelector("#published", { state: "hidden" });
  if (home) await p.click(".share-heading button");
  assert.equal((await fetch(publicUrl, { redirect: "manual" })).status, 404);
}
async function checkLiveQR() {
  const canvas = p.locator("#preview canvas");
  const input = p.locator("#input");
  const preview = async () => {
    await p.waitForSelector("#download:enabled");
    return readCode(await canvas.screenshot());
  };
  assert.equal(await p.locator("#run").count(), 0);
  assert.equal(await p.isDisabled("#download"), true);
  await input.fill("https://example.org/?tag=a");
  assert.equal(await preview(), "https://example.org/?tag=a");
  await input.pressSequentially("&tag=12345");
  await input.press("Backspace");
  assert.equal(await preview(), "https://example.org/?tag=a&tag=1234");
  await input.fill("first");
  await input.fill("second");
  const last = "第三次修改 🎁\nhttps://example.org/?n=3";
  await input.fill(last);
  assert.equal(await preview(), last);
  const [download] = await Promise.all([
    p.waitForEvent("download"),
    p.click("#download"),
  ]);
  assert.equal(await readCode(fs.readFileSync(await download.path())), last);
  await input.fill("字".repeat(1000));
  await p.waitForSelector("#preview .error");
  assert.equal(await canvas.isVisible(), false);
  assert.equal(await p.isDisabled("#download"), true);
  await p.click("#sample");
  assert.equal(await preview(), await input.inputValue());
  await p.click("#clear");
  assert.equal(await input.inputValue(), "");
  assert.equal(await canvas.isVisible(), false);
  assert.equal(await p.isDisabled("#download"), true);
}
async function checkHomeJSON() {
  const output = (expected) =>
    p.waitForFunction(
      (value) => document.querySelector("#output").textContent === value,
      expected,
    );
  await p.waitForSelector("#work[data-ready]");
  await p.click("#input");
  const source = '{"id":9007199254740993,"text":"<b>test</b>"}';
  await p.keyboard.insertText(source);
  assert.equal(await p.inputValue("#input"), source);
  await output('{\n  "id": 9007199254740993,\n  "text": "<b>test</b>"\n}');
  assert.equal(await p.locator("#output b").count(), 0);
  await p.selectOption("#n", "tab");
  await output('{\n\t"id": 9007199254740993,\n\t"text": "<b>test</b>"\n}');
  await p.click("[data-mode=minify]");
  await output(source);
  const file = p.waitForEvent("download");
  await p.click("#download");
  assert.equal(fs.readFileSync(await (await file).path(), "utf8"), source);
  await p.click("[data-mode=validate]");
  await output("Valid JSON");
  await p.fill("#input", "[1, // note\n]");
  await p.waitForSelector("#repair");
  assert.equal(await p.isDisabled("#copy"), true);
  assert.match(await p.textContent("#json-state"), /Line 1, column/);
  await p.click("#repair");
  await output("Valid JSON");
  assert.deepEqual(JSON.parse(await p.inputValue("#input")), [1]);
  await p.click("#clear");
  await output("");
  assert.equal(await p.isDisabled("#download"), true);
  await p.click("[data-mode=format]");
  await p.setInputFiles("#json-file", {
    name: "input.json",
    mimeType: "application/json",
    buffer: Buffer.from("[4]"),
  });
  await output("[\n\t4\n]");
  await p.locator("#input").evaluate((el) => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(
      new File(["[5]"], "input.json", { type: "application/json" }),
    );
    el.dispatchEvent(
      new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer }),
    );
  });
  await output("[\n\t5\n]");
  const target = "https://example.org/json-test";
  let requests = 0;
  await p.route(target, (route) => {
    ++requests;
    return route.fulfill({
      headers: { "Access-Control-Allow-Origin": "*" },
      contentType: "application/json",
      body: "[6]",
    });
  });
  await p.click("#load-url");
  await p.fill("#json-url", "http://example.org/json-test");
  await p.click("#fetch-url");
  assert.match(await p.textContent("#url-error"), /HTTPS/);
  await p.fill("#json-url", target);
  assert.equal(requests, 0);
  await p.click("#fetch-url");
  await output("[\n\t6\n]");
  assert.equal(requests, 1);
  await p.unroute(target);
  console.log("Homepage JSON editor passed");
}
try {
  await p.goto(url);
  await checkHomeJSON();
  for (const id of ["url-shortener", "image-hosting"]) {
    await checkPublishing(id, true);
    console.log("Homepage", id, "published, retrieved, reopened and removed");
  }
  await p.fill("#home-search", "qr code");
  await p.press("#home-search", "Enter");
  await p.waitForSelector("#query");
  await p.waitForFunction(
    () => document.querySelector("#query").value === "qr code",
  );
  assert.equal(
    await p.locator('[data-id="qr-code-generator"]:visible').count(),
    1,
  );
  await p.goto(url);
  await p.click(".home-links a");
  await p.waitForFunction(
    () => typeof document.querySelector("#query")?.oninput === "function",
  );
  const originalOrder = await p
    .locator(".tool")
    .evaluateAll((nodes) => nodes.map((node) => node.dataset.id));
  for (const term of [
    "json formatter",
    "format json",
    "json formater",
    "jsonformatter",
    "json validator",
  ]) {
    await p.fill("#query", term);
    assert.equal(
      await p.locator(".tool:visible").first().getAttribute("data-id"),
      term === "json validator" ? "json-validator" : "json-formatter",
      term,
    );
  }
  await p.fill("#query", "");
  assert.deepEqual(
    await p
      .locator(".tool")
      .evaluateAll((nodes) => nodes.map((node) => node.dataset.id)),
    originalOrder,
  );
  await p.fill("#query", "jwt");
  assert.equal(await p.locator(".tool:visible").count(), 2);
  await p.click(".tool:visible .star >> nth=0");
  await p.click("#favorites");
  assert.equal(await p.locator(".tool:visible").count(), 1);
  await p.click("[data-filter=image]");
  assert.equal(await p.locator(".tool:visible").count(), 5);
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
      if (["url-shortener", "image-hosting"].includes(id)) {
        await checkPublishing(id);
        console.log(id, "Published, retrieved, reopened and removed");
        continue;
      }
      if (id === "qr-code-generator") {
        await checkLiveQR();
        console.log(id, "Live preview and downloaded PNG decoded");
        continue;
      }
      const manual = ["redirect-checker", "m3u8-player"].includes(id);
      await p.waitForSelector("#work[aria-busy]");
      assert.equal(
        await p.locator("#run").count(),
        manual || id === "uuid-generator" ? 1 : 0,
      );
      if (manual) assert.equal(await p.innerText("#work [role=status]"), "");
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
          document.querySelector("#work").getAttribute("aria-busy") ===
            "false" && document.querySelector("[role=status]").textContent,
        null,
        { timeout: 12000 },
      );
      const status = await p.innerText("[role=status]");
      if (await p.locator(".error").count()) throw Error(status);
      if (id === "qr-code-decoder")
        assert.equal(await p.inputValue("#output"), "https://example.org/test");
      if (id === "url-encoder-decoder") {
        await p.screenshot({ path: "/tmp/browser-tools-url.png" });
        await p.fill("#input", "A+B & C 上海2333");
        assert.equal(
          await p.inputValue("#output"),
          encodeURIComponent("A+B & C 上海2333"),
        );
        await p.fill("#input", "a%20b");
        await p.selectOption("#mode", "decode");
        assert.equal(await p.inputValue("#output"), "a b");
        await p.fill("#input", "a+b");
        assert.equal(await p.inputValue("#output"), "a+b");
        await p.selectOption("#scope", "form");
        assert.equal(await p.inputValue("#output"), "a b");

        await p.fill("#input", "C%2B%2B+guide");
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
        await p.selectOption("#n", "tab");
        await p.waitForFunction(() =>
          document.querySelector("#output").value.includes('\n\t"id"'),
        );
        await p.selectOption("#mode", "minify");
        await waitOutput(data);
        assert.equal(await p.inputValue("#output"), data);
        await p.selectOption("#mode", "validate");
        await p.fill("#input", '{"id":1,}');
        await p.waitForSelector("#work .error");
        assert.match(await p.innerText("[role=status]"), /Line 1, column 9/);
        assert.equal(await p.inputValue("#output"), "");
        assert.equal(
          await p.locator("#input").evaluate((x) => x.selectionStart),
          9,
        );
        await p.fill("#input", '{"id":1}');
        await waitOutput("Valid JSON");
      }
      if (id === "uuid-generator") {
        await p.fill("#n", "3");
        assert.equal((await p.inputValue("#output")).split("\n").length, 3);
        const values = await p.inputValue("#output");
        await p.click("#run");
        assert.notEqual(await p.inputValue("#output"), values);
      }
      if (id === "image-compressor") {
        await p.fill("#n", "160");
        await p.selectOption("#mode", "png");
        await p.waitForFunction(
          () => document.querySelector("#preview img")?.naturalWidth === 160,
        );
        assert.match(await p.innerText("#preview"), /\.png/);
      }
      if (id === "regex-tester") {
        await p.fill("#extra", "[0-9]");
        await p.fill("#input", "last 9");
        await p.waitForFunction(() =>
          document.querySelector("#output").value.includes('"match": "9"'),
        );
      }
      if (id === "json-diff") {
        const example = await p.inputValue("#input");
        await p.fill("#extra", example);
        await waitOutput("[]");
      }
      if (id === "base64-encoder-decoder") {
        await p.selectOption("#mode", "decode");
        await p.click("#sample");
        await waitOutput("Hello, 世界!");
      }
      if (!manual && (await p.locator("#input").count())) {
        await p.fill("#input", "");
        assert.equal(await p.inputValue("#output"), "");
        assert.ok(
          (await p.isDisabled("#copy")) && (await p.isDisabled("#download")),
        );
        await p.click("#sample");
        await p.waitForFunction(
          () => document.querySelector("#output").value.length > 0,
        );
        assert.ok(
          (await p.isEnabled("#copy")) && (await p.isEnabled("#download")),
        );
        await p.click("#clear");
        assert.equal(await p.inputValue("#output"), "");
      }
      if (await p.locator("#files").count()) {
        await p.click("#clear");
        assert.ok(await p.isDisabled("#download"));
      }
      console.log(id, status);
    } catch (e) {
      errors.push(id + " " + e.message.slice(0, 150));
    }
  }
  for (const [slug, sample] of Object.entries(formatterSamples)) {
    await p.goto(url + "/guides/" + slug + "/");
    await p.click(".lesson .next-tool");
    await p.waitForSelector("#work[aria-busy]");
    assert.equal(await p.inputValue("#input"), sample, slug);
    if (slug === "json-formatter-and-validator-errors")
      assert.match(
        await p.innerText("#work [role=status]"),
        /column 8 .*ColonExpected/,
      );
    else await waitOutput(await convert("json-formatter", sample, { n: 2 }));
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
