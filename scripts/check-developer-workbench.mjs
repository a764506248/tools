import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { developerTools } from "../src/developer-tool-config.js";
import { developerGuides } from "../src/developer-guides.js";
import { developerCases } from "../src/developer-cases.js";
const origin = process.env.TEST_ORIGIN || "http://localhost:8791";
const browser = await chromium.launch({ channel: "chrome" });
console.log("Browser", await browser.version());
const errors = [];
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(20000);
  page.on("pageerror", (error) => errors.push(error.message));
  for (const tool of developerTools) {
    for (const prefix of ["", "/zh", "/ja"]) {
      await page.goto(origin + prefix + "/tools/" + tool.id + "/");
      if (tool.id === "discord-timestamp") {
        await page.click("#discord-example");
        await page.waitForSelector("#discord-result tbody tr");
        assert.equal(await page.locator("#discord-result tbody tr").count(), 9);
        assert.equal(await page.locator("#discord-result code").filter({ hasText: /^<t:1800057600:F>$/ }).count(), 1);
        continue;
      }
      await page.waitForSelector('#work[data-ready="true"]');
      await page.click("#sample");
      await page.waitForFunction(
        () => document.querySelector("#output")?.value.length > 0,
      );
      if (tool.id === "jwt-verifier" || tool.id === "sd-jwt-verifier")
        assert.equal(
          JSON.parse(await page.inputValue("#output")).verified,
          true,
        );
      await page.click("#clear");
      assert.equal(await page.inputValue("#input"), "");
      assert.equal(await page.inputValue("#output"), "");
    }
    console.log(tool.id, "three locales and public sample passed");
  }
  const failures = new Set([
    "jwt-kid-not-found-jwks",
    "jwt-audience-invalid",
    "access-token-vs-id-token",
    "jwt-issuer-mismatch",
    "jwt-clock-skew-nbf",
  ]);
  for (const guide of developerGuides) {
    if (guide.site === "declaude") continue;
    const article = await page.goto(origin + "/guides/" + guide.slug + "/");
    assert.equal(article.status(), 200);
    assert.equal(await page.locator("h1").textContent(), guide.title);
    assert.equal((await page.locator("article.manual h2").count()) >= 3, true);
    const cta = page.locator("article.manual > section").last().locator("a");
    if (guide.family === "reference" || guide.family === "media") {
      if (guide.tool) {
        assert.equal(await cta.getAttribute("href"), "/tools/" + guide.tool + "/#work");
        await cta.click();
        await page.waitForSelector("#work[data-tool]");
        assert.equal(await page.locator("#work").getAttribute("data-tool"), guide.tool);
      }
      continue;
    }
    await cta.click();
    await page.waitForSelector('#work[data-case-ready="' + guide.slug + '"]');
    if (failures.has(guide.slug)) {
      await page.waitForFunction(
        () =>
          document.querySelector("#work").getAttribute("aria-busy") === "false",
      );
      assert.equal(await page.inputValue("#output"), "");
      assert.ok(
        (await page.locator("#work [role=status]").textContent()).length > 4,
      );
    } else if (guide.tool === "json-viewer") {
      await page.waitForSelector("#tree-view:not([hidden])");
      assert.equal(
        await page.inputValue("#input"),
        developerCases[guide.slug].source,
      );
    } else {
      await page.waitForFunction(() => {
        let o = document.querySelector("#output");
        return (o?.value || o?.textContent || "").length > 0;
      });
      if (guide.slug === "flatten-json-to-csv-nested-objects")
        assert.match(await page.inputValue("#output"), /\/profile\/name/);
      if (guide.slug === "convert-jsonl-json-array")
        assert.match(await page.inputValue("#output"), /9007199254740993/);
    }
    console.log(guide.slug, "article and linked case passed");
  }
  await page.goto(origin + "/tools/json-repair/");
  await page.waitForSelector("#run");
  await page.fill("#input", "{a:1,}");
  await page.click("#run");
  await page.click("#clear");
  await page.waitForTimeout(500);
  assert.equal(await page.inputValue("#output"), "");
  assert.equal(await page.isDisabled("#download"), true);
  const phone = await browser.newPage({
    viewport: { width: 375, height: 812 },
    hasTouch: true,
  });
  await phone.goto(origin + "/guides/verify-sd-jwt-disclosures-key-binding/");
  assert.equal(
    await phone.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  await phone.goto(origin + "/zh/tools/sd-jwt-verifier/");
  await phone.waitForSelector("#run");
  assert.equal(
    await phone.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  await phone.click("#sample");
  await phone.waitForFunction(
    () => document.querySelector("#output")?.value.length > 0,
  );
  assert.deepEqual(errors, []);
  console.log("Mobile layout, cancellation and page errors passed");
} finally {
  await browser.close();
}
