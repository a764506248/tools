import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPair, exportJWK, SignJWT } from "jose";
import { PGlite } from "@electric-sql/pglite";
import {
  performDeveloperTool as run,
  verifyJwt,
  verifySdJwt,
  duplicateKeys,
  uniqueJSON,
} from "../src/developer-tools.js";
import { developerFixtures as f } from "../src/developer-fixtures.js";
import { convert } from "../src/convert.js";

test("JWT checks reject key, algorithm, issuer, audience and temporal mismatches", async () => {
  assert.equal((await verifyJwt(f.jwt, f.policy)).verified, true);
  for (const changed of [
    { audience: "other-api" },
    { issuer: "https://other.example.test" },
    { secret: "a-different-test-secret-of-32-bytes" },
    { algorithm: "none" },
    { now: 2000000001 },
    { now: 1699999999 },
  ])
    await assert.rejects(verifyJwt(f.jwt, { ...f.policy, ...changed }));
  assert.equal(
    (
      await verifyJwt(f.jwt, {
        ...f.policy,
        now: 2000000001,
        clockTolerance: 5,
      })
    ).verified,
    true,
  );
  const { publicKey, privateKey } = await generateKeyPair("RS256", {
    extractable: true,
  });
  const jwk = {
    ...(await exportJWK(publicKey)),
    kid: "new-key",
    alg: "RS256",
    use: "sig",
  };
  const token = await new SignJWT({
    iss: f.policy.issuer,
    aud: "demo-api",
    exp: 2000000000,
  })
    .setProtectedHeader({ alg: "RS256", kid: "new-key" })
    .sign(privateKey);
  const policy = { ...f.policy, algorithm: "RS256", jwks: { keys: [jwk] } };
  assert.equal((await verifyJwt(token, policy)).verified, true);
  await assert.rejects(
    verifyJwt(token, {
      ...policy,
      jwks: { keys: [{ ...jwk, kid: "old-key" }] },
    }),
    /matching|match/i,
  );
  await assert.rejects(
    verifyJwt(token, { ...policy, jwks: { keys: [jwk, jwk] } }),
  );
  const other = await generateKeyPair("RS256");
  await assert.rejects(
    verifyJwt(token, {
      ...policy,
      jwks: {
        keys: [{ ...(await exportJWK(other.publicKey)), kid: "new-key" }],
      },
    }),
  );

  await assert.rejects(
    verifyJwt(token, {
      ...policy,
      jwks: { keys: [await exportJWK(privateKey)] },
    }),
    /public/,
  );
});

test("SD-JWT verifies holder binding and rejects unmatched or changed disclosures", async () => {
  const result = await verifySdJwt(f.sdPresentation, f.sdPolicy);
  assert.equal(result.payload.name, "Ada");
  assert.equal(result.payload.email, undefined);
  assert.match(result.keyBinding, /verified/);
  for (const change of [
    { nonce: "wrong" },
    { keyBindingAudience: "https://wrong.example.test" },
    { now: 1700000401 },
  ])
    await assert.rejects(
      verifySdJwt(f.sdPresentation, { ...f.sdPolicy, ...change }),
    );
  const pieces = f.sdPresentation.split("~");
  const disclosure = JSON.parse(Buffer.from(pieces[1], "base64url"));
  disclosure[disclosure.length - 1] = "Mallory";
  pieces[1] = Buffer.from(JSON.stringify(disclosure)).toString("base64url");
  await assert.rejects(verifySdJwt(pieces.join("~"), f.sdPolicy));
  const duplicate = f.sdIssued.split("~");
  duplicate.splice(1, 0, duplicate[1]);
  await assert.rejects(
    verifySdJwt(duplicate.join("~"), {
      ...f.sdPolicy,
      requireKeyBinding: false,
    }),
  );
  await assert.rejects(verifySdJwt(f.sdIssued, f.sdPolicy), /Binding|binding/i);
  const noBinding = await verifySdJwt(f.sdIssued, {
    ...f.sdPolicy,
    requireKeyBinding: false,
  });
  assert.match(noBinding.keyBinding, /not required/);
});

test("repair is syntax repair; schema validation leaves values unchanged", async () => {
  assert.deepEqual(
    JSON.parse(
      await run("json-repair", "```json\n{name: 'Ada', tags: ['api',],}\n```"),
    ),
    { name: "Ada", tags: ["api"] },
  );
  const settings = {
    type: "object",
    properties: { age: { type: ["integer", "null"] } },
    required: ["age"],
    additionalProperties: false,
  };
  const check = async (data) =>
    JSON.parse(
      await run("json-schema-validator", JSON.stringify(data), {
        extra: JSON.stringify(settings),
      }),
    );
  assert.equal((await check({ age: null })).valid, true);
  assert.equal((await check({})).valid, false);
  assert.equal((await check({ age: "3" })).data.age, "3");
  assert.equal((await check({ age: "3" })).valid, false);
  assert.equal((await check({ age: 3, extra: true })).valid, false);
  assert.equal(
    JSON.parse(await run("json-schema-validator", "42", { extra: "false" }))
      .valid,
    false,
  );
  await assert.rejects(
    run("json-schema-validator", "{}", {
      extra: '{"$ref":"https://example.test/schema"}',
    }),
  );
  assert.throws(() => uniqueJSON('{"id":9007199254740993}'), /precision/);
  assert.throws(() => uniqueJSON('{"id":1e20}'), /precision/);
  assert.throws(() => uniqueJSON('{"n":1e400}'), /precision/);
  await assert.rejects(
    run("json-prompt-generator", "Extract product", {
      extra: '{"type":"not-a-type"}',
    }),
  );
});

test("duplicate names use object scope and decoded key identity", () => {
  const found = duplicateKeys(
    '{"a":1,"\\u0061":2,"children":[{"a":1},{"a":2}],"x/y":{"~":1,"~":2}}',
  );
  assert.deepEqual(found.map((x) => x.path).sort(), ["/a", "/x~1y/~0"]);
  assert.equal(duplicateKeys('{"a":1,"b":{"a":2}}').length, 0);
  assert.throws(() => uniqueJSON('{"a":1,"a":2}'), /Duplicate/);
});

test("JSONL conversion preserves large numeric lexemes, null and physical line errors", async () => {
  const source = '{"id":9007199254740993,"n":1.200e-8}\r\nnull\r\n';
  const array = await run("jsonl-converter", source);
  assert.match(array, /9007199254740993/);
  assert.match(array, /1\.200e-8/);
  assert.equal(
    await run("jsonl-converter", array, { mode: "array-to-jsonl" }),
    '{"id":9007199254740993,"n":1.200e-8}\nnull\n',
  );
  await assert.rejects(run("jsonl-converter", "{}\n\n{}"), /line 2/);
  await assert.rejects(run("jsonl-converter", "\ufeff{}"), /BOM/);
  await assert.rejects(run("jsonl-converter", "[{},]"), /line 1/);
});

test("flattened CSV retains arrays in one cell and distinct escaped paths", async () => {
  const csv = await convert(
    "json-to-csv",
    '[{"a":{"b":1},"a/b":2,"tags":["x","y"],"formula":"=1+1"}]',
    { mode: "flatten" },
  );
  assert.match(csv, /\/a\/b/);
  assert.match(csv, /\/a~1b/);
  assert.match(csv, /\[""x"",""y""\]/);
  assert.match(csv, /'=1\+1/);
});

test("HTTP inspector distinguishes successful HTML, redirects, no content and valid JSON", async () => {
  for (const [source, expected] of [
    ["HTTP/1.1 200 OK\nContent-Type: text/html\n\n<html>login</html>", "HTML"],
    ["HTTP/1.1 302 Found\nLocation: /login\n\n", "Redirect"],
    ["HTTP/1.1 204 No Content\n\n", "no JSON body"],
  ]) {
    const result = JSON.parse(
      await run("http-json-response-inspector", source),
    );
    assert.match(result.diagnosis, new RegExp(expected));
  }
  assert.equal(
    JSON.parse(
      await run(
        "http-json-response-inspector",
        'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{"ok":true}',
      ),
    ).validJson,
    true,
  );
});

test("HTTP inspector preserves repeated headers and flags ambiguous summaries", async () => {
  const source = [
    "HTTP/1.1 302 Found",
    "Content-Type: application/json",
    "content-type: text/plain",
    "Location: /first",
    "location: /second",
    "Set-Cookie: a=1; Path=/",
    "Set-Cookie: b=2; Expires=Wed, 21 Oct 2030 07:28:00 GMT",
    "",
    '{"ok":true}',
  ].join("\r\n");
  const result = JSON.parse(await run("http-json-response-inspector", source));
  assert.deepEqual(result.headers, [
    { name: "Content-Type", value: "application/json" },
    { name: "content-type", value: "text/plain" },
    { name: "Location", value: "/first" },
    { name: "location", value: "/second" },
    { name: "Set-Cookie", value: "a=1; Path=/" },
    { name: "Set-Cookie", value: "b=2; Expires=Wed, 21 Oct 2030 07:28:00 GMT" },
  ]);
  assert.equal(result.contentType, null);
  assert.equal(result.location, null);
  assert.equal(result.warnings.length, 2);
  assert.match(result.warnings[0], /Conflicting Content-Type/);
  assert.match(result.warnings[1], /Conflicting Location/);
  assert.equal(result.validJson, true);
  const same = JSON.parse(
    await run(
      "http-json-response-inspector",
      "HTTP/1.1 200 OK\nContent-Type: application/json\ncontent-type: application/json\n\n{}",
    ),
  );
  assert.equal(same.contentType, "application/json");
  assert.deepEqual(same.warnings, []);
  assert.equal(same.headers.length, 2);
});

test("JSON prompt and fixture outputs are deterministic, bounded and use string IDs", async () => {
  const prompt = await run("json-prompt-generator", "Extract product", {
    extra: '{"type":"object"}',
  });
  assert.match(prompt, /Extract product/);
  assert.match(prompt, /independently/);
  const fixture = JSON.parse(
    await run(
      "json-fixture-generator",
      '{"records":2,"startId":"9007199254740993"}',
    ),
  );
  assert.equal(fixture[1].id, "9007199254740994");
  await assert.rejects(run("json-fixture-generator", '{"records":50001}'));
});

test("PostgreSQL JSONB CRUD templates execute with separate parameters and top-level merge", async () => {
  const db = new PGlite();
  try {
    const original = {
      plan: "x'); DROP TABLE records; --",
      nested: { keep: true },
    };
    const commands = JSON.parse(
      await run("jsonb-query-builder", JSON.stringify(original)),
    );
    await db.exec(commands.createTable);
    const inserted = await db.query(
      commands.insert.sql,
      commands.insert.params,
    );
    assert.deepEqual(inserted.rows[0].custom_fields, original);
    const patch = JSON.parse(
      await run("jsonb-query-builder", '{"nested":{"replace":true}}'),
    );
    const updated = await db.query(patch.patch.sql, patch.patch.params);
    assert.deepEqual(updated.rows[0].custom_fields, {
      plan: original.plan,
      nested: { replace: true },
    });
    assert.equal(
      (await db.query(commands.read.sql, commands.read.params)).rows.length,
      1,
    );
    assert.equal(
      (await db.query(commands.remove.sql, commands.remove.params)).rows.length,
      1,
    );
  } finally {
    await db.close();
  }
});

test("published HTTP and BigInt JavaScript examples execute as documented", async () => {
  const fs = await import("node:fs");
  const snippets = (slug) =>
    [
      ...fs
        .readFileSync("content/developer-guides/" + slug + ".md", "utf8")
        .matchAll(/```js\n([\s\S]*?)\n```/g),
    ].map((m) => m[1]);
  const read = new Function(
    snippets("unexpected-token-json-html-response")[0] +
      "; return readApiJson;",
  )();
  assert.deepEqual(
    await read(
      new Response('{"ok":true}', {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    ),
    { ok: true },
  );
  assert.equal(await read(new Response(null, { status: 204 })), null);
  await assert.rejects(
    read(
      new Response("<html>login</html>", {
        status: 200,
        headers: { "content-type": "text/html" },
      }),
    ),
    /Expected JSON/,
  );
  const deletion = new Function(
    snippets("json-empty-response-204")[0] + "; return deleteRecord;",
  )();
  assert.deepEqual(
    await deletion(
      "https://example.test",
      async () => new Response(null, { status: 204 }),
    ),
    { deleted: true, body: null },
  );
  const bigint = snippets("json-stringify-bigint-error");
  assert.throws(() => new Function(bigint[0])(), TypeError);
  assert.equal(
    new Function(bigint[1] + "\nreturn text;")(),
    '{"id":"9007199254740993","active":true}',
  );
});

test("published streaming generators and converters create complete files", async () => {
  const fs = await import("node:fs");
  const os = await import("node:os");
  const path = await import("node:path");
  const { execFileSync } = await import("node:child_process");
  const dir = fs.mkdtempSync(
    path.join(os.tmpdir(), "binorytools-json-examples-"),
  );
  try {
    const generator = fs
      .readFileSync(
        "content/developer-guides/generate-large-json-test-files.md",
        "utf8",
      )
      .match(/```js\n([\s\S]*?)\n```/)[1];
    fs.writeFileSync(path.join(dir, "generate.mjs"), generator);
    execFileSync(process.execPath, ["generate.mjs"], {
      cwd: dir,
      timeout: 15000,
    });
    const lines = fs
      .readFileSync(path.join(dir, "fixtures.jsonl"), "utf8")
      .trimEnd()
      .split("\n");
    assert.equal(lines.length, 100000);
    assert.equal(JSON.parse(lines[0]).id, "9007199254740993");
    assert.equal(JSON.parse(lines.at(-1)).id, "9007199254840992");
    const converter = fs
      .readFileSync(
        "content/developer-guides/convert-jsonl-json-array.md",
        "utf8",
      )
      .match(/```js\n([\s\S]*?)\n```/)[1];
    fs.writeFileSync(path.join(dir, "convert.mjs"), converter);
    fs.writeFileSync(
      path.join(dir, "input.jsonl"),
      '{"id":9007199254740993}\nnull\n',
    );
    execFileSync(process.execPath, ["convert.mjs"], {
      cwd: dir,
      timeout: 15000,
    });
    const out = fs.readFileSync(path.join(dir, "output.json"), "utf8");
    assert.match(out, /9007199254740993/);
    assert.equal(JSON.parse(out).length, 2);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("JSONPath tester evaluates filters without JavaScript evaluation and preserves selected tokens", async () => {
  const result = await convert(
    "jsonpath-tester",
    '{"users":[{"name":"Ada","active":true},{"name":"Lin","active":false}]}',
    { extra: "$.users[?(@.active == true)].name" },
  );
  assert.deepEqual(JSON.parse(result), ["Ada"]);
  assert.deepEqual(
    JSON.parse(
      await convert("jsonpath-tester", '{"a.b":1,"a":{"b":2}}', {
        extra: "$['a.b']",
      }),
    ),
    [1],
  );
  assert.match(
    await convert("jsonpath-tester", '[{"id":9007199254740993}]', {
      extra: "$[*].id",
    }),
    /9007199254740993/,
  );
  await assert.rejects(
    convert("jsonpath-tester", "{}", {
      extra: '$[?(@.constructor.constructor("return process")())]',
    }),
  );
});
