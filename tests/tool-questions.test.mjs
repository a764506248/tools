import assert from "node:assert/strict";
import { test } from "node:test";
import { addToolQuestions } from "../scripts/tool-questions.mjs";
import { convert } from "../src/convert.js";
import { performDeveloperTool } from "../src/developer-tools.js";

test("tool questions require complete translations, distinct answers and known tools", () => {
  const book = () =>
    new Map([
      [
        "demo",
        {
          localized: Array.from({ length: 3 }, () => ({
            faq: [
              ["One?", "First"],
              ["Two?", "Second"],
            ],
          })),
        },
      ],
    ]);
  const text = "demo\nThree?|Third\n第三个？|三\n三つ目？|三";
  for (const invalid of [
    text.slice(0, text.lastIndexOf("\n")),
    text.replace("Third", "First"),
    text.replace("Three?", "One?"),
    text.replace("demo", "unknown"),
    text.replace("Three?", "Heading"),
    text.replace("Third", " "),
    text + "\n\n" + text,
  ])
    assert.throws(() => addToolQuestions(book(), invalid));
  const catalog = book();
  addToolQuestions(catalog, text);
  assert.deepEqual(catalog.get("demo").localized[1].faq[0], ["第三个？", "三"]);
});

test("examples in common questions match the tools' actual output", async () => {
  assert.equal(await convert("hex-to-binary", "05"), "101");
  assert.match(
    await convert("color-picker", "#ff0000"),
    /HSV +hsv\(0, 100%, 100%\)/,
  );
  assert.equal(await convert("base64url", "🍣"), "8J-Now");
  assert.equal(
    await convert("base64-encoder-decoder", "日本語\n"),
    "5pel5pys6KqeCg==",
  );
  assert.equal(
    await convert("url-query-builder", "color=red\ncolor=blue"),
    "color=red&color=blue",
  );
  assert.deepEqual(
    JSON.parse(
      await convert("jsonpath-tester", '[{"qty":1},{"qty":2}]', {
        extra: "$[?(@.qty > 1)]",
      }),
    ),
    [{ qty: 2 }],
  );
  const rows = await performDeveloperTool(
    "json-fixture-generator",
    '{"records":3,"startId":"100"}',
  );
  assert.deepEqual(
    JSON.parse(rows).map((row) => row.id),
    ["100", "101", "102"],
  );
});
