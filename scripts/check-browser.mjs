import { formatterSamples } from "../src/formatter-samples.js";
import { convert } from "../src/convert.js";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
import qr from "qrcode";
import jsQR from "jsqr";
import sharp from "sharp";
import { unzipSync } from "fflate";
const browser = await chromium.launch({ channel: "chrome" });
const url = process.env.TEST_ORIGIN || "http://localhost:8787";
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
    (value) =>
      (document.querySelector("#output").value ??
        document.querySelector("#output").textContent) === value,
    expected,
  );
}
async function checkPublishing(id) {
  const upload = id === "image-hosting";
  const destination = "https://example.org/new?q=tea&sort=date#reviews";
  if (upload) await p.setInputFiles("#picture", image);
  else {
    const address = destination.padEnd(20000, "a");
    await p.fill("#destination", address + "x");
    assert.equal((await p.inputValue("#destination")).length, 20001);
    assert.equal(await p.isDisabled("#publish button"), true);
    assert.match(await p.textContent("#feedback"), /20,000/);
    await p.fill("#destination", address);
    assert.equal(await p.textContent("#link-bytes"), "20,000");
    assert.equal(await p.isEnabled("#publish button"), true);
    await p.fill("#destination", destination);
  }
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
    const download = p.waitForEvent("download");
    await p.click("#download-qr");
    const png = await download;
    assert.match(png.suggestedFilename(), /^short-link-[\w-]+\.png$/);
    assert.equal(await readCode(fs.readFileSync(await png.path())), publicUrl);
  }
  await p.reload();
  await p.click("#history summary");
  await p.click("#history button:first-child");
  assert.equal(await a.getAttribute("href"), publicUrl);
  p.once("dialog", (dialog) => dialog.accept());
  await p.click("#remove-share");
  await p.waitForSelector("#published", { state: "hidden" });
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
async function checkTree(id) {
  if (id === "json-viewer")
    assert.equal(
      await p.getAttribute("[data-mode=tree]", "aria-pressed"),
      "true",
    );
  else await p.click("[data-mode=tree]");
  const src =
    '{"id":9007199254740993,"id":2,"items":[{"sku.code":"<b>tea</b>","qty":1.00}],"active":false}';
  await p.setInputFiles("#json-file", {
    name: "tree.json",
    mimeType: "application/json",
    buffer: Buffer.from(src),
  });
  await p.waitForSelector(".tree-row .string");
  assert.equal(await p.locator("#tree-list b").count(), 0);
  await p.click("#tree-collapse");
  assert.equal(await p.locator(".tree-row").count(), 1);
  await p.fill("#tree-query", "TEA");
  assert.equal(await p.textContent("#tree-path"), '$.items[0]["sku.code"]');
  assert.equal(await p.textContent(".chosen mark"), "tea");
  await p
    .context()
    .grantPermissions(["clipboard-read", "clipboard-write"], { origin: url });
  await p.click(".chosen [data-action=copy]");
  await p.waitForFunction(
    () => document.querySelector("#tree-copy span").textContent === "Copied",
  );
  assert.equal(
    await p.evaluate(() => navigator.clipboard.readText()),
    '$.items[0]["sku.code"]',
  );
  await p.fill("#tree-query", "id");
  await p.press("#tree-query", "Enter");
  assert.equal(await p.textContent("#tree-count"), "2/2");
  await p.click(".chosen [data-action=edit]");
  await p.fill("#edit-value", "bad");
  await p.click("#edit-save");
  assert.ok(await p.textContent("#edit-error"));
  await p.fill("#edit-value", "3");
  await p.fill("#edit-key", "other");
  await p.click("#edit-save");
  const updated = src.replace('"id":2', '"other":3');
  assert.equal(await p.inputValue("#input"), updated);
  const file = p.waitForEvent("download");
  await p.click("#download");
  assert.equal(
    fs.readFileSync(await (await file).path(), "utf8"),
    await convert("json-formatter", updated, {
      n: Number(await p.inputValue("#n")) || "tab",
    }),
  );
  await p.click("#tree-undo");
  assert.equal(await p.inputValue("#input"), src);
  await p.click("#tree-expand");
  await p.click("#desk-full");
  await p.waitForSelector(".desk-full");
  await p.click("#desk-full");
  await p.waitForSelector(".desk-full", { state: "detached" });
  await p.click("[data-mode=minify]");
  await waitOutput(src);
  await p.fill("#input", '{"id":1,}');
  await p.waitForSelector("#work[data-result=error]");
  assert.match(await p.innerText("#json-state"), /Line 1, column 9/);
  assert.equal(await p.textContent("#output"), "");
  await p.click("#repair");
  await waitOutput('{"id":1}');
  console.log(
    id,
    "Tree view, edits, JSONPath, undo, download and error handling passed",
  );
}
async function checkToolMenu() {
  await p.goto(url);
  const menu = p.locator("#tool-menu");
  await p.hover(".tool-nav > a");
  await menu.waitFor({ state: "visible" });
  assert.equal(await menu.locator(".category-link").count(), 6);
  await p.hover(".brand");
  await menu.waitFor({ state: "hidden" });
  await p.press("#browse-tools", "ArrowDown");
  assert.ok(
    await p.locator(".menu-all").evaluate((a) => a === document.activeElement),
  );
  await p.keyboard.press("Escape");
  assert.ok(await menu.isHidden());
  await p.hover(".tool-nav > a");
  await menu.locator('a[href="/tools/#data"]').click();
  await p.waitForSelector('[data-filter="data"][aria-pressed="true"]');
  const dataCount = await menu.locator("#nav-data a").count();
  assert.equal(await p.locator("#directory .tool:visible").count(), dataCount);
  const phone = await browser.newPage({
    viewport: { width: 375, height: 740 },
    hasTouch: true,
  });
  phone.setDefaultTimeout(5000);
  await phone.goto(url + "/zh/");
  await phone.tap(".tool-nav > a");
  await phone.tap('[aria-controls="nav-json"]');
  await phone.tap('[aria-controls="nav-encoding"]');
  assert.ok(await phone.locator("#nav-json").isHidden());
  await phone.tap('#nav-encoding a[href="/zh/tools/json-escape-unescape/"]');
  await phone.waitForURL(url + "/zh/tools/json-escape-unescape/");
  await phone.close();
  console.log("Tool menu hover, keyboard, category links and touch passed");
}
try {
  await checkToolMenu();
  await p.goto(url);
  await checkHomeJSON();
  await checkTree("home");
  const hosting = !!(await p
    .locator('footer a[href="/tools/image-hosting/"]')
    .count());
  await p.fill("#home-search", "json viewer");
  await p.press("#home-search", "Enter");
  await p.waitForSelector("#query");
  assert.equal(await p.locator('[data-id="json-viewer"]:visible').count(), 1);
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
  assert.deepEqual(
    await p.locator(".tool:visible").evaluateAll((items) => items.map((item) => item.dataset.id).sort()),
    ["jwt-decoder", "jwt-expiry-checker", "jwt-generator", "jwt-verifier", "sd-jwt-verifier"],
  );
  await p.click(".tool:visible .star >> nth=0");
  await p.click("#favorites");
  assert.equal(await p.locator(".tool:visible").count(), 1);
  await p.click("[data-filter=data]");
  const dataCount = await p.locator("#nav-data a").count();
  assert.equal(await p.locator("#directory .tool:visible").count(), dataCount);
  await p.click("summary");
  await p.click(".language [lang=zh-Hans]");
  assert.equal(await p.locator("html").getAttribute("lang"), "zh-Hans");
  for (const line of fs
    .readFileSync("src/tools.txt", "utf8")
    .trim()
    .split("\n")) {
    const id = line.split("|")[0];
    try {
      const pageUrl = url + "/tools/" + id + "/";
      if (!hosting && id === "image-hosting") {
        assert.equal((await fetch(pageUrl)).status, 404);
        continue;
      }
      assert.equal((await p.goto(pageUrl)).status(), 200);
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
      if (id === "json-formatter" || id === "json-viewer") {
        await p.waitForSelector("#work[data-ready]");
        if (id === "json-formatter") await checkHomeJSON();
        await checkTree(id);
        continue;
      }
      if (id === "diff-checker") {
        await p.click("#sample");
        await p.waitForSelector('#diff-preview [data-change="+"]');
        assert.match(await p.inputValue("#output"), /[-] region=us\n[+] region=eu/);
        await p.check("#diff-only");
        assert.doesNotMatch(await p.inputValue("#output"), /service=inventory/);
        await p.click("#clear");
        await p.fill("#extra", "new line");
        await waitOutput("+ new line");
        console.log(id, "sample, changes only and empty original passed");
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
        await p.screenshot({ path: "/tmp/binorytools-url.png" });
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
  await p.goto(url + "/tools/jpg-to-png/");
  const jpg = await sharp({
    create: { width: 10, height: 6, channels: 3, background: "#285faa" },
  }).jpeg().toBuffer();
  await p.setInputFiles("#files", ["SKU-0007.jpg", "sku-0007.jpeg", "SKU-0007-2.jpg"].map(
    (name) => ({ name, mimeType: "image/jpeg", buffer: jpg }),
  ));
  await p.waitForFunction(() => document.querySelector("#preview").textContent.includes("jpg-to-png.zip"));
  const [pngArchive] = await Promise.all([
    p.waitForEvent("download"),
    p.click("#download"),
  ]);
  assert.equal(pngArchive.suggestedFilename(), "jpg-to-png.zip");
  const pngs = unzipSync(fs.readFileSync(await pngArchive.path()));
  assert.deepEqual(Object.keys(pngs), ["SKU-0007.png", "sku-0007-3.png", "SKU-0007-2.png"]);
  for (const bytes of Object.values(pngs)) {
    const { format, width, height } = await sharp(Buffer.from(bytes)).metadata();
    assert.deepEqual([format, width, height], ["png", 10, 6]);
  }
  for (const [slug, sample] of Object.entries(formatterSamples)) {
    await p.goto(url + "/guides/" + slug + "/");
    await p.click(".lesson .next-tool");
    await p.waitForSelector("#work[data-ready]");
    assert.equal(await p.inputValue("#input"), sample, slug);
    if (slug === "json-formatter-and-validator-errors")
      assert.match(
        await p.innerText("#work [role=status]"),
        /column 8 .*Missing colon/,
      );
    else await waitOutput(await convert("json-formatter", sample, { n: 2 }));
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
