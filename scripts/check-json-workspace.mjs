import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
const origin = process.env.TEST_ORIGIN || "http://localhost:8787";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ acceptDownloads: true });
  p.setDefaultTimeout(6500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(origin + "/");
  await p.waitForSelector("#work[data-ready]");
  const value = async (expected) =>
    p.waitForFunction(
      (s) => document.querySelector("#output").textContent === s,
      expected,
    );
  await p.click("[data-mode=query]");
  await value('[\n  "Ada Lovelace"\n]');
  await p.click("[data-mode=format]");
  const input = '{"z":9007199254740993,"a":1.00,"items":[{"qty":2},{"qty":1}]}';
  await p.fill("#input", input);
  await p.click("#json-sort");
  assert.ok((await p.inputValue("#input")).startsWith('{\n  "a": 1.00'));
  assert.ok((await p.inputValue("#input")).includes("9007199254740993"));
  await p.click("#json-undo");
  assert.equal(await p.inputValue("#input"), input);
  await p.click("#json-escape");
  assert.equal(await p.inputValue("#input"), JSON.stringify(input));
  await p.click("#json-unescape");
  assert.equal(await p.inputValue("#input"), input);
  await p.click("#clear");
  await p.click("#json-undo");
  assert.equal(await p.inputValue("#input"), input);
  await p.click("[data-mode=query]");
  await p.fill("#json-path", "$.items[?@.qty > 1]");
  await p.click("#path-run");
  await value('[\n  {\n    "qty": 2\n  }\n]');
  await p.fill("#json-path", "$.missing");
  await p.click("#path-run");
  await value("[]");
  await p.fill("#json-path", "$.[");
  await p.click("#path-run");
  await p.waitForSelector("#work[data-result=error]");
  assert.equal(await p.isDisabled("#download"), true);
  await p.click("[data-mode=tree]");
  await p.waitForSelector(".tree-row");
  await p.click("#tree-add");
  await p.fill("#edit-key", "note");
  await p.fill("#edit-value", "Tea 🍵");
  await p.click("#edit-save");
  assert.equal(JSON.parse(await p.inputValue("#input")).note, "Tea 🍵");
  await p.fill("#tree-query", "note");
  await p.click("#tree-remove");
  await p.waitForSelector("#tree-dialog[open]");
  await p.click("#edit-save");
  assert.equal(
    Object.hasOwn(JSON.parse(await p.inputValue("#input")), "note"),
    false,
  );
  await p.click("#tree-undo");
  assert.equal(JSON.parse(await p.inputValue("#input")).note, "Tea 🍵");
  await p
    .context()
    .grantPermissions(["clipboard-read", "clipboard-write"], { origin });
  await p.click("#tree-value");
  assert.equal(
    await p.evaluate(() => navigator.clipboard.readText()),
    '"Tea 🍵"',
  );
  await p.click("[data-mode=format]");
  await p.fill("#input", '{"name":"\\u4e2d",\n"id":9007199254740993}');
  await p.check("#json-unicode");
  await p.waitForFunction(() =>
    document.querySelector("#output").textContent.includes("中"),
  );
  assert.ok((await p.textContent("#output")).includes("9007199254740993"));
  await p.fill("#input", '{\n  "name": ,\n}');
  await p.waitForSelector("#json-goto:visible");
  await p.click("#json-goto");
  assert.equal(
    await p.locator("#input").evaluate((el) => el.selectionStart),
    12,
  );
  await p.fill("#input", input);
  await p.click("[data-mode=tree]");
  for (const width of [1440, 900, 390, 320]) {
    await p.setViewportSize({ width, height: 900 });
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
  }
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.locator(".desk-splitter").focus();
  await p.keyboard.press("ArrowLeft");
  assert.equal(await p.getAttribute(".desk-splitter", "aria-valuenow"), "45");
  await p.click("#desk-full");
  await p.waitForSelector(".desk-full");
  await p.click("#desk-full");
  for (const prefix of ["/zh", "/ja"]) {
    await p.goto(origin + prefix + "/#mode=query");
    await p.waitForSelector("#work[data-ready]");
    assert.equal(
      await p.getAttribute("[data-mode=query]", "aria-pressed"),
      "true",
    );
  }
  assert.deepEqual(errors, []);
  fs.mkdirSync("generated", { recursive: true });
  await p.goto(origin + "/zh/");
  await p.waitForSelector("#work[data-ready]");
  await p.click("[data-mode=tree]");
  await p.screenshot({ path: "generated/json-workspace.png" });
  console.log(
    "JSON workspace transformations, query filters, structural edits, precision, Unicode, errors, resizing, mobile and locales passed",
  );
} finally {
  await browser.close();
}
