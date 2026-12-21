import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { generateTokens, encodeToken, tokenOptions } from "../src/token.js";
import { convert } from "../src/convert.js";
import { tokenGuides } from "../src/token-guides.js";

test("token encoding preserves known bytes and leading zeros", () => {
  const bytes = new Uint8Array([0, 251, 255, 239]);
  for (const format of ["hex", "base64", "base64url"]) {
    const token = encodeToken(bytes, format);
    assert.deepEqual(Buffer.from(token, format), Buffer.from(bytes));
  }
  assert.equal(encodeToken(bytes, "hex"), "00fbffef");
  assert.equal(encodeToken(new Uint8Array([255]), "base64"), "/w==");
  assert.equal(encodeToken(new Uint8Array([255]), "base64url"), "_w");
  assert.throws(() => encodeToken(bytes, "bad"));
});
test("supported token sizes, batches and legacy convert entry point", async () => {
  for (const bytes of [8, 16, 24, 32, 64, 1024]) {
    for (const format of ["hex", "base64", "base64url"]) {
      const tokens = generateTokens({ bytes, format, count: 100 }).split("\n");
      assert.equal(tokens.length, 100);
      for (const token of tokens) {
        assert.equal(Buffer.from(token, format).length, bytes);
        assert.equal(
          token.length,
          format === "hex"
            ? bytes * 2
            : format === "base64"
              ? Math.ceil(bytes / 3) * 4
              : Math.ceil((bytes * 4) / 3),
        );
      }
    }
  }
  assert.equal(
    (await convert("token-generator", "", { n: 32, mode: "hex" })).length,
    64,
  );
  assert.equal(
    (await convert("token-generator", "", { n: 32, mode: "base64url" })).length,
    43,
  );
  assert.equal((await convert("token-generator", "", {})).length, 64);
});
test("invalid token settings fail without rounding or clamping", () => {
  for (const bytes of ["", 0, -1, 7, 1025, 8.5, Infinity, NaN])
    assert.throws(() => tokenOptions({ bytes }));
  for (const count of ["", 0, -1, 101, 1.5, Infinity])
    assert.throws(() => tokenOptions({ count }));
  assert.throws(() => tokenOptions({ format: "alphanumeric" }));
  assert.throws(() => generateTokens({ bytes: 1025 }));
});
test("every new token article example executes using its documented runtime", () => {
  assert.equal(tokenGuides.length, 10);
  let examples = 0;
  for (const guide of tokenGuides) {
    const source = readFileSync(
      "content/developer-guides/" + guide.slug + ".md",
      "utf8",
    );
    assert.ok(source.split(/\s+/).length >= 500, guide.slug);
    assert.ok(guide.title.length <= 60, guide.slug);
    for (const match of source.matchAll(/```(js|python)\n([\s\S]*?)```/g)) {
      const runtime = match[1] === "js" ? process.execPath : "python3";
      const args =
        match[1] === "js"
          ? ["--input-type=module", "-e", match[2]]
          : ["-c", match[2]];
      const result = spawnSync(runtime, args, {
        encoding: "utf8",
        timeout: 10000,
      });
      assert.equal(result.status, 0, guide.slug + "\n" + result.stderr);
      examples++;
    }
  }
  assert.equal(examples, 12);
});
