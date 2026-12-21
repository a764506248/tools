import { developerCases } from "../src/developer-cases.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { lintMcpConfig } from "../src/mcp-config.js";
import {
  scanJsonl,
  jsonlPage,
  readJsonlRow,
  JSONL_LIMITS,
} from "../src/jsonl-viewer.js";
import { mcpJsonlGuides } from "../src/mcp-jsonl-guides.js";
const config = (servers) => JSON.stringify({ mcpServers: servers });
test("MCP profiles use their documented roots, transports and env rules", () => {
  assert.equal(
    lintMcpConfig(
      config({
        demo: { command: "node", args: ["server.mjs"], env: { PORT: "3000" } },
      }),
    ).valid,
    true,
  );
  assert.equal(
    lintMcpConfig(
      config({ demo: { url: "https://example.test/mcp" } }),
      "cursor",
    ).valid,
    true,
  );
  assert.equal(
    lintMcpConfig(
      config({ demo: { url: "https://example.test/mcp" } }),
      "claude",
    ).valid,
    false,
  );
  assert.equal(
    lintMcpConfig(
      config({ demo: { type: "ws", url: "wss://example.test/mcp" } }),
      "claude",
    ).valid,
    true,
  );
  assert.equal(
    lintMcpConfig(
      config({ demo: { type: "http", url: "https://example.test/mcp" } }),
      "vscode",
    ).valid,
    false,
  );
  assert.equal(
    lintMcpConfig(
      '{"servers":{"demo":{"type":"stdio","command":"node","env":{"PORT":3000,"REMOVE":null}}}}',
      "vscode",
    ).valid,
    true,
  );
  assert.equal(
    lintMcpConfig(
      '{// comment\n"servers":{"demo":{"type":"http","url":"https://example.test/mcp",}},}',
      "vscode",
    ).valid,
    true,
  );
  assert.equal(
    lintMcpConfig('{// comment\n"mcpServers":{}}', "claude").valid,
    false,
  );
});
test("MCP diagnostics retain locations and omit supplied secret values", () => {
  const source = config({
    demo: {
      command: "node",
      args: "server.mjs",
      env: { PORT: 3000, API_SECRET: "public_test_only_secret" },
      headers: { Authorization: "Bearer public_fixture" },
    },
  });
  const result = lintMcpConfig(source);
  assert.equal(result.valid, false);
  assert.ok(result.issues.some((i) => i.code === "args"));
  assert.ok(result.issues.some((i) => i.code === "env-value"));
  assert.ok(result.issues.every((i) => i.line >= 1 && i.column >= 1));
  assert.ok(!JSON.stringify(result).includes("public_test_only_secret"));
  assert.ok(!JSON.stringify(result).includes("Bearer public_fixture"));
  assert.equal(lintMcpConfig('{"mcpServers":{},"mcpServers":{}}').valid, false);
  const env = Object.fromEntries(
    Array.from({ length: 220 }, (_, i) => ["SECRET_" + i, "value"]),
  );
  assert.equal(
    lintMcpConfig(
      config({ demo: { command: "node", env }, broken: { args: [] } }),
    ).valid,
    false,
  );
  assert.ok(
    lintMcpConfig(
      config({ demo: { command: "C:\\tools\tserver.exe" } }),
    ).issues.some((i) => i.code === "path-escape"),
  );
  assert.throws(() => lintMcpConfig("{}", "unknown"));
});
test("JSONL preserves original numbers, physical lines and level filters", async () => {
  const source =
    '{"id":9007199254740993,"level":"INFO"}\r\n{"severity":"WARNING","message":"retry"}\n{"log":{"level":"ERROR"}}\n{"bad":}\n';
  const file = new Blob([source]);
  const all = await scanJsonl(file);
  assert.deepEqual(
    [all.stats.lines, all.stats.valid, all.stats.invalid, all.stats.matches],
    [4, 3, 1, 4],
  );
  assert.equal(await readJsonlRow(file, all.rows[0]), source.split("\r\n")[0]);
  assert.deepEqual(
    (await scanJsonl(file, { level: "WARN" })).rows.map((r) => r.line),
    [2],
  );
  assert.deepEqual(
    (await scanJsonl(file, { level: "ERROR" })).rows.map((r) => r.line),
    [3],
  );
  assert.deepEqual(
    (await scanJsonl(file, { query: "RETRY" })).rows.map((r) => r.line),
    [2],
  );
  assert.deepEqual(
    (await scanJsonl(file, { errorsOnly: true })).rows.map((r) => r.line),
    [4],
  );
});
test("JSONL level precedence and duplicate fields remain explicit", async () => {
  const f = new Blob([
    '{"severity":"ERROR","level":"INFO"}\n{"level":"INFO","level":"ERROR"}',
  ]);
  assert.equal((await scanJsonl(f, { level: "INFO" })).stats.matches, 1);
  assert.equal((await scanJsonl(f, { level: "ERROR" })).stats.matches, 0);
  assert.equal((await scanJsonl(f)).stats.valid, 2);
});
test("JSONL blank lines, BOM, malformed UTF-8 and final newline are explicit", async () => {
  assert.equal((await scanJsonl(new Blob(["{}\n"]))).stats.lines, 1);
  assert.equal((await scanJsonl(new Blob(["{}\n\n"]))).stats.invalid, 1);
  assert.equal((await scanJsonl(new Blob([]))).stats.lines, 0);
  assert.equal((await scanJsonl(new Blob(["\uFEFF{}\n{}"]))).stats.invalid, 1);
  const invalid = new Blob([new Uint8Array([255, 10]), "{}"]);
  const s = await scanJsonl(invalid);
  assert.equal(s.stats.valid, 1);
  assert.equal(s.rows[0].error, "Invalid UTF-8");
  const unicode = new Blob(['{"message":"' + "界".repeat(90000) + '"}\nnull']);
  assert.equal((await scanJsonl(unicode)).stats.valid, 2);
});
test("JSONL paginates and rejects documented resource overflows", async () => {
  const file = new Blob([
    Array.from({ length: 205 }, (_, i) => JSON.stringify({ i })).join("\n"),
  ]);
  const index = await scanJsonl(file);
  assert.equal((await jsonlPage(file, index.rows, 0)).rows.length, 100);
  const last = await jsonlPage(file, index.rows, 2);
  assert.equal(last.rows.length, 5);
  assert.equal(last.rows[0].line, 201);
  await assert.rejects(jsonlPage(file, index.rows, 3));
  await assert.rejects(
    scanJsonl({ size: JSONL_LIMITS.fileBytes + 1 }),
    /100 MiB/,
  );
  await assert.rejects(
    scanJsonl(new Blob(["x".repeat(JSONL_LIMITS.lineBytes + 1)])),
    /1 MiB/,
  );
});
test("JSONL indexes a real 100 MiB file-shaped Blob with bounded pages", async () => {
  const row =
    JSON.stringify({ level: "INFO", message: "x".repeat(8162) }) + "\n";
  assert.equal(new TextEncoder().encode(row).length, 8192);
  const blob = new Blob(Array.from({ length: 12800 }, () => row));
  assert.equal(blob.size, 100 * 1024 * 1024);
  const start = performance.now();
  const result = await scanJsonl(blob);
  assert.equal(result.stats.valid, 12800);
  assert.equal(result.stats.invalid, 0);
  assert.equal((await jsonlPage(blob, result.rows, 127)).rows.length, 100);
  console.log(
    "100 MiB scan milliseconds",
    Math.round(performance.now() - start),
  );
});
test("all six MCP and JSONL guide code examples execute", () => {
  for (const guide of mcpJsonlGuides) {
    const text = readFileSync(
      "content/developer-guides/" + guide.slug + ".md",
      "utf8",
    );
    assert.ok(text.split(/\s+/).length >= 450, guide.slug);
    for (const block of text.matchAll(/```js\n([\s\S]*?)```/g)) {
      const result = spawnSync(
        process.execPath,
        ["--input-type=module", "-e", block[1]],
        { encoding: "utf8", timeout: 10000 },
      );
      assert.equal(result.status, 0, guide.slug + "\n" + result.stderr);
    }
  }
});

test("JSONL guide links load the guide-specific records and filters", async () => {
  for (const [slug, matches, line] of [
    ["jsonl-viewer-large-files", 205, 1],
    ["ndjson-log-level-filter", 1, 3],
    ["jsonl-invalid-lines-utf8", 1, 2],
  ]) {
    const fixture = developerCases[slug];
    const index = await scanJsonl(new Blob([fixture.source]), fixture.filters);
    assert.equal(index.stats.matches, matches);
    assert.equal(index.rows[0].line, line);
  }
});
