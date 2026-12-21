import { test } from "node:test";
import assert from "node:assert/strict";
import { performDeveloperTool } from "../src/developer-tools.js";

const generate = (source) =>
  performDeveloperTool("json-combination-generator", source);

test("product options generate every combination in input order", async () => {
  const source = '{"color":["Space Black","Silver"],"storage":["512GB","1TB"]}';
  const output = await generate(source);
  assert.deepEqual(JSON.parse(output), [
    { color: "Space Black", storage: "512GB" },
    { color: "Space Black", storage: "1TB" },
    { color: "Silver", storage: "512GB" },
    { color: "Silver", storage: "1TB" },
  ]);
  assert.equal(await generate(source), output);
});

test("choices preserve numeric text, JSON types, Unicode and property names", async () => {
  const output = await generate(
    '{"__proto__":["literal"],"2":[null,true],"1":[9007199254740993,1.200e-8],"色":[{"label":"青","parts":[1,"a\\nb"]}]}',
  );
  assert.match(output, /9007199254740993/);
  assert.match(output, /1\.200e-8/);
  assert.ok(output.indexOf('"2":') < output.indexOf('"1":'));
  const records = JSON.parse(output);
  assert.equal(records.length, 4);
  assert.equal(records[0].__proto__, "literal");
  assert.equal(records[0]["2"], null);
  assert.equal(records[2]["2"], true);
  assert.deepEqual(records[0]["色"], { label: "青", parts: [1, "a\nb"] });
  assert.equal({}.literal, undefined);
});

test("repeated choices remain explicit and invalid option lists report errors", async () => {
  assert.deepEqual(JSON.parse(await generate('{"x":[1,1]}')), [
    { x: 1 },
    { x: 1 },
  ]);
  for (const source of [
    "[]",
    "null",
    "{}",
    '{"x":[]}',
    '{"x":1}',
    '{"x":[1],}',
    '{"x":[1],"\\u0078":[2]}',
  ])
    await assert.rejects(generate(source));
});

test("expansion is bounded before allocating output", async () => {
  const values = Array.from({ length: 50000 }, (_, i) => i);
  assert.equal(
    JSON.parse(await generate(JSON.stringify({ index: values }))).length,
    50000,
  );
  await assert.rejects(
    generate(JSON.stringify({ index: [...values, 50000] })),
    /50,000/,
  );
  await assert.rejects(
    generate(
      JSON.stringify({
        text: ["あ".repeat(4000)],
        index: values.slice(0, 1000),
      }),
    ),
    /10 MiB/,
  );
  await assert.rejects(generate(" ".repeat(5 * 1024 * 1024 + 1)), /5 MB/);
});
