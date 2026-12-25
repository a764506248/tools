import { test } from "node:test";
import assert from "node:assert/strict";
import { performDeveloperTool } from "../src/developer-tools.js";
const schema = {
  type: "object",
  properties: { amount: { type: "number" } },
  required: ["amount"],
  additionalProperties: false,
};
const message = (stop_reason, text) =>
  JSON.stringify({
    type: "message",
    role: "assistant",
    stop_reason,
    content: text === undefined ? [] : [{ type: "text", text }],
  });
const check = async (source, settings = {}) =>
  JSON.parse(
    await performDeveloperTool("claude-json-output-checker", source, {
      extra: JSON.stringify(schema),
      ...settings,
    }),
  );
test("Claude completion gate blocks failed, refused, truncated and unknown turns even with valid JSON", async () => {
  for (const reason of [
    "schema_enforcement_failed",
    "max_tokens",
    "refusal",
    "tool_use",
    "pause_turn",
    "stop_sequence",
    "future_reason",
    null,
  ]) {
    const report = await check(message(reason, '{"amount":19.5}'));
    assert.equal(report.usable, false);
    assert.equal(report.jsonValid, null);
    assert.equal(report.schemaChecked, false);
    assert.equal(report.data, undefined);
    assert.ok(report.nextSteps.length);
  }
});
test("Claude checks last text, rejects absent text, and validates fields without coercion", async () => {
  const input = JSON.parse(message("end_turn", '{"amount":19.5}'));
  input.content.unshift(
    { type: "text", text: "Searching" },
    { type: "server_tool_use", name: "search" },
  );
  assert.equal((await check(JSON.stringify(input))).usable, true);
  assert.equal((await check(message("end_turn"))).status, "missing-text");
  const bad = await check(message("end_turn", '{"amount":"19.50"}'));
  assert.equal(bad.status, "schema-mismatch");
  assert.equal(bad.jsonValid, true);
  assert.equal(bad.errors[0].instancePath, "/amount");
  assert.equal(bad.data, undefined);
  assert.equal(
    (await check(message("end_turn", '{"amount":'))).status,
    "invalid-json",
  );
});
test("Raw JSON retains primitive values, requires a schema and rejects ambiguous input", async () => {
  assert.equal(
    (await check("null", { mode: "json", extra: "true" })).data,
    null,
  );
  assert.equal(
    (await check("null", { mode: "json", extra: "false" })).usable,
    false,
  );
  assert.equal(
    (await check('{"amount":1}', { mode: "json", extra: "" })).status,
    "schema-needed",
  );
  for (const source of [
    '{"amount":1,"amount":2}',
    '{"amount":9007199254740993}',
    '```json\n{"amount":1}\n```',
  ])
    assert.equal(
      (await check(source, { mode: "json" })).status,
      "invalid-json",
    );
  await assert.rejects(check('{"amount":1}'), /complete assistant/);
  await assert.rejects(
    check(message("end_turn", "{}"), {
      extra: '{"$ref":"https://example.test/schema"}',
    }),
  );
  await assert.rejects(
    check(message("end_turn", "{}"), { extra: '{"type":"unknown"}' }),
  );
});
