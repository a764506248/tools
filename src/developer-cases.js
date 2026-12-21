import { developerFixtures as f } from "./developer-fixtures.js";
const config = (value) => JSON.stringify(value, null, 2);
const schema = {
  type: "object",
  properties: { age: { type: ["integer", "null"] } },
  required: ["age"],
  additionalProperties: false,
};
const http =
  "HTTP/1.1 200 OK\nContent-Type: text/html\n\n<!DOCTYPE html><title>Sign in</title>";
export const developerCases = {
  "mcp-config-validator-client-formats": {
    source: '{"mcpServers":{"demo":{"command":"node","args":["server.mjs"]}}}',
    mode: "vscode",
  },
  "mcp-json-args-env-types": {
    source:
      '{"mcpServers":{"demo":{"command":"node","args":"server.mjs","env":{"PORT":3000}}}}',
    mode: "claude",
  },
  "mcp-json-windows-path-escapes": {
    source: String.raw`{"mcpServers":{"demo":{"command":"C:\\tools\\server.exe","args":[]}}}`,
    mode: "claude",
  },
  "jsonl-viewer-large-files": {
    source:
      Array.from({ length: 205 }, (_, i) =>
        JSON.stringify({ id: String(i), level: "INFO" }),
      ).join("\n") + "\n",
  },
  "ndjson-log-level-filter": {
    source:
      '{"level":"INFO","message":"started"}\n{"severity":"WARNING","message":"retry"}\n{"log":{"level":"ERROR"},"message":"retry failed"}',
    filters: { query: "RETRY", level: "ERROR" },
  },
  "jsonl-invalid-lines-utf8": {
    source: '{"ok":1}\n{"broken":}\nnull\n',
    filters: { errorsOnly: true },
  },
  "jwt-kid-not-found-jwks": { source: f.rsaJwt, extra: config(f.rsaOldPolicy) },
  "jwt-jwks-cache-key-rotation": {
    source: f.rsaJwt,
    extra: config(f.rsaPolicy),
  },
  "jwt-audience-invalid": {
    source: f.jwt,
    extra: config({ ...f.policy, audience: "other-api" }),
  },
  "access-token-vs-id-token": {
    source: f.jwt,
    extra: config({ ...f.policy, audience: "web-client" }),
  },
  "jwt-issuer-mismatch": {
    source: f.jwt,
    extra: config({ ...f.policy, issuer: "https://other.example.test" }),
  },
  "jwt-invalid-signature-hs256-rs256": {
    source: f.jwt,
    extra: config(f.policy),
  },
  "jwt-clock-skew-nbf": {
    source: f.jwt,
    extra: config({ ...f.policy, now: 2000000001 }),
  },
  "sd-jwt-vs-jwt": { source: f.sdPresentation, extra: config(f.sdPolicy) },
  "verify-sd-jwt-disclosures-key-binding": {
    source: f.sdPresentation,
    extra: config(f.sdPolicy),
  },
  "unexpected-token-json-html-response": { source: http },
  "json-empty-response-204": { source: "HTTP/1.1 204 No Content\n\n" },
  "repair-llm-json-output": {
    source: "```json\n{name: 'Ada', tags: ['api',],}\n```",
  },
  "json-repair-vs-schema-validation": {
    source: '{"age":"3"}',
    extra: config(schema),
  },
  "jsonpath-filter-not-working": {
    source:
      '{"users":[{"name":"Ada","active":true,"score":12},{"name":"Lin","active":false,"score":7}]}',
    extra: "$.users[?(@.active == true)]",
  },
  "jsonpath-property-name-dot": {
    source:
      '{"profile.name":"Literal key","profile":{"name":"Nested key"},"a/b":{"~key":3}}',
    extra: "$['profile.name']",
  },
  "jsonl-vs-json": {
    source: '{"id":"1","name":"Ada"}\n{"id":"2","name":"Lin"}\n',
    mode: "jsonl-to-array",
  },
  "convert-jsonl-json-array": {
    source: '{"id":9007199254740993,"n":1.200e-8}\nnull\n',
    mode: "jsonl-to-array",
  },
  "flatten-json-to-csv-nested-objects": {
    source:
      '[{"id":"007","profile":{"name":"Ada","region":"US"},"tags":["api","test"],"profile/name":"literal slash key"}]',
    mode: "flatten",
  },
  "json-duplicate-keys-parser": {
    source: '{"role":"reader","role":"admin","nested":{"a":1,"\\u0061":2}}',
  },
  "json-schema-required-null": {
    source: '{"age":null}',
    extra: config(schema),
  },
  "json-schema-additionalproperties": {
    source: '{"age":3,"debug":true}',
    extra: config({ ...schema, properties: { age: { type: "integer" } } }),
  },
  "json-stringify-bigint-error": {
    source: '{"id":9007199254740993,"quotedId":"9007199254740993"}',
  },
  "json-prompt-generator-schema": {
    source: "Extract the product name and price from the supplied description.",
    extra: config({
      type: "object",
      properties: {
        name: { type: "string" },
        price: { type: ["number", "null"] },
      },
      required: ["name", "price"],
      additionalProperties: false,
    }),
  },
  "generate-large-json-test-files": {
    source: '{"records":100,"startId":"9007199254740993"}',
  },
  "java-postgresql-jsonb-custom-fields-crud": {
    source: '{"plan":"starter","seats":3}',
  },
  "inspect-randomizer-spoiler-log-json": {
    source:
      '{"generator":{"name":"demo-randomizer","version":"test-1"},"seed":"demo-seed","locations":{"demo.region":{"reward":"demo-item","reachable":true}}}',
  },
};
