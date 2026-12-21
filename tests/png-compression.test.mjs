import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import sharp from "sharp";
import UPNG from "upng-js";
import { developerGuides } from "../src/developer-guides.js";
import { readHandbook } from "../src/handbook.js";

const workerSource = readFileSync(
  "src/png-compressor-worker.js",
  "utf8",
).replace(/^import UPNG from "upng-js";\s*/, "");
const fixture = (name) =>
  readFileSync(`public/fixtures/png-compression/${name}.png`);

test("PNG article fixtures retain the dimensions and input sizes used in the browser experiment", async () => {
  const guide = developerGuides.find(
    (g) => g.slug === "png-compression-file-size",
  );
  assert.equal(guide.family, "media");
  assert.equal(guide.tool, "image-compressor");
  const article = readFileSync(
    "content/developer-guides/png-compression-file-size.md",
    "utf8",
  );
  for (const [name, size] of [
    ["flat", 248],
    ["transparent", 1121],
    ["texture", 166587],
  ]) {
    assert.ok(guide.fixtures.includes(name));
    assert.ok(article.includes(`/fixtures/png-compression/${name}.png`));
    const image = fixture(name);
    assert.equal(image.length, size);
    const metadata = await sharp(image).metadata();
    assert.equal(metadata.width, 256);
    assert.equal(metadata.height, 192);
  }
});

test("PNG worker quality maps to color reduction and quality 100 preserves opaque canvas pixels", async () => {
  const source = await sharp(fixture("texture")).ensureAlpha().raw().toBuffer();
  for (const [quality, colors] of [
    [1, 0],
    [0.78, 200],
    [0.2, 53],
  ]) {
    let encoded;
    const self = {
      postMessage: (message) => {
        encoded = message.encoded;
      },
    };
    const encoder = {
      encode(images, width, height, count) {
        assert.equal(count, colors);
        return UPNG.encode(images, width, height, count);
      },
    };
    runInNewContext(workerSource, { self, UPNG: encoder });
    const pixels = source.buffer.slice(
      source.byteOffset,
      source.byteOffset + source.byteLength,
    );
    self.onmessage({ data: { pixels, width: 256, height: 192, quality } });
    const decoded = await sharp(Buffer.from(encoded))
      .ensureAlpha()
      .raw()
      .toBuffer();
    assert.equal(decoded.equals(source), quality === 1);
  }
});

test("transparent PNG fixture retains alpha values through the color-reduction worker", async () => {
  const source = await sharp(fixture("transparent"))
    .ensureAlpha()
    .raw()
    .toBuffer();
  for (const quality of [1, 0.78, 0.2]) {
    let encoded;
    const self = {
      postMessage: (message) => {
        encoded = message.encoded;
      },
    };
    runInNewContext(workerSource, { self, UPNG });
    const pixels = source.buffer.slice(
      source.byteOffset,
      source.byteOffset + source.byteLength,
    );
    self.onmessage({ data: { pixels, width: 256, height: 192, quality } });
    const decoded = await sharp(Buffer.from(encoded))
      .ensureAlpha()
      .raw()
      .toBuffer();
    for (let i = 3; i < source.length; i += 4)
      assert.equal(decoded[i], source[i]);
  }
});

test("localized PNG help describes color reduction and the no-smaller original-file fallback", () => {
  const rows = readFileSync("src/tools.txt", "utf8")
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split("|"));
  const book = readHandbook(readFileSync("src/handbook.txt", "utf8"), rows);
  const answers = book
    .get("image-compressor")
    .localized.map((entry) => entry.faq[0][1]);
  assert.match(answers[0], /reduces PNG colors below quality 100/);
  assert.match(answers[0], /dimensions and format stay the same/);
  assert.match(answers[1], /减色/);
  assert.match(answers[2], /減色/);
  assert.ok(answers.every((answer) => answer.includes("100")));
  const client = readFileSync("src/workspace.js", "utf8");
  assert.ok(client.includes("Quality 100 skips color reduction."));
  assert.ok(
    client.includes("The encoded file is no smaller. Original file kept."),
  );
});
