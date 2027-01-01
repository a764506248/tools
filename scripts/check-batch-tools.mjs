import { chromium } from "playwright-core";
import sharp from "sharp";
import { unzipSync } from "fflate";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";

const origin = process.env.TEST_ORIGIN || "http://localhost:8787";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
page.setDefaultTimeout(15000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.route("**/*", (route) => {
  const u = new URL(route.request().url());
  return u.origin === origin || u.protocol === "blob:"
    ? route.continue()
    : route.abort();
});
async function save(name) {
  const [result] = await Promise.all([
    page.waitForEvent("download"),
    page.click("#download"),
  ]);
  assert.equal(result.suggestedFilename(), name);
  return readFile(await result.path());
}
async function open(locale, tool) {
  await page.goto(origin + locale + "/tools/" + tool + "/", {
    waitUntil: "domcontentloaded",
  });
  await page.waitForSelector("#work #mode");
}
async function checkWidth() {
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
}
async function make(name, width, height, format) {
  const buffer = await sharp({
    create: { width, height, channels: 3, background: "#2877a8" },
  })
    .toFormat(format)
    .toBuffer();
  return { name, mimeType: "image/" + format, buffer };
}
try {
  for (const locale of ["", "/zh", "/ja"]) {
    await page.setViewportSize({ width: locale ? 375 : 1280, height: 820 });
    await open(locale, "jpg-to-png");
    const jpg = await make("SKU-0007.jpg", 10, 6, "jpeg");
    const png = await make("Item Two.png", 5, 10, "png");
    const webp = await make("sku-0007.webp", 9, 9, "webp");
    await page.setInputFiles("#files", [
      jpg,
      await make("Item Two.jpeg", 5, 10, "jpeg"),
    ]);
    const normal = unzipSync(await save("jpg-to-png.zip"));
    assert.deepEqual(Object.keys(normal), ["SKU-0007.png", "Item Two.png"]);
    assert.equal((await sharp(normal["SKU-0007.png"]).metadata()).height, 6);
    await page.selectOption("#mode", "square");
    await page.setInputFiles("#files", [jpg, png, webp]);
    const zip = unzipSync(await save("square-png.zip"));
    assert.deepEqual(Object.keys(zip), [
      "SKU-0007.png",
      "Item Two.png",
      "sku-0007-2.png",
    ]);
    for (const [name, w, h] of [
      ["SKU-0007.png", 10, 6],
      ["Item Two.png", 5, 10],
      ["sku-0007-2.png", 9, 9],
    ]) {
      const { data, info } = await sharp(zip[name])
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      const side = Math.max(w, h),
        x0 = Math.floor((side - w) / 2),
        y0 = Math.floor((side - h) / 2);
      assert.deepEqual([info.width, info.height], [side, side]);
      for (let y = 0; y < side; y++)
        for (let x = 0; x < side; x++)
          assert.equal(
            data[(y * side + x) * 4 + 3],
            x >= x0 && x < x0 + w && y >= y0 && y < y0 + h ? 255 : 0,
          );
    }
    await checkWidth();
    await page.setInputFiles("#files", png);
    assert.deepEqual(
      await save("Item Two.png"),
      Buffer.from(zip["Item Two.png"]),
    );
    await page.setInputFiles(
      "#files",
      await make("too-wide.png", 4097, 1, "png"),
    );
    await page.waitForSelector("[role=status].error");
    assert.equal(await page.isDisabled("#download"), true);
    await open(locale, "csv-to-json");
    await page.selectOption("#mode", "repeat-csv");
    await page.setInputFiles("#csv-file", {
      name: "orders.csv",
      mimeType: "text/csv",
      buffer: Buffer.from("sku,qty\n0007,6\n7,1\n8,0"),
    });
    await page.waitForFunction(
      () => document.querySelector("#output").value.split("\n").length === 8,
    );
    assert.equal(
      (await save("expanded.csv")).toString(),
      "sku,qty\n" + "0007,1\n".repeat(6) + "7,1",
    );
    await checkWidth();
    await page.fill("#input", "sku,packs\n0007,2");
    await page.selectOption("#quantity", "packs");
    await page.selectOption("#mode", "repeat-json");
    assert.deepEqual(
      JSON.parse((await save("expanded.json")).toString()),
      Array(2).fill({ sku: "0007", packs: "1" }),
    );
    await page.fill("#input", "sku,packs\n9,-1");
    await page.waitForSelector("[role=status].error");
    assert.equal(await page.isDisabled("#download"), true);
    await page.selectOption("#mode", "convert");
    assert.deepEqual(JSON.parse((await save("output.json")).toString()), [
      { sku: "9", packs: "-1" },
    ]);
    console.log(origin, locale || "en", "OK");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
