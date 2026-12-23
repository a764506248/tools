import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { convert } from "../src/convert.js";

test("timestamp conversion reports its input unit and keeps output units consistent", async () => {
  const read = async (value, mode) =>
    JSON.parse(await convert("timestamp-converter", value, { mode }));
  const date = await read("1700000000123", "auto");
  assert.equal(date.inputUnit, "milliseconds");
  assert.equal(date.UTC, "2023-11-14T22:13:20.123Z");
  assert.equal((await read("1700000000", "auto")).inputUnit, "seconds");
  assert.equal((await read("86400000", "ms")).UTC, "1970-01-02T00:00:00.000Z");
  assert.equal((await read("-0.0001", "seconds")).milliseconds, 0);
  await assert.rejects(read("0x10", "auto"), /decimal Unix timestamp/);
  await assert.rejects(read("99999999999999999999", "auto"), /date range/);
});

test("redirect check can select GET when HEAD is rejected", async (t) => {
  const server = createServer((request, response) => {
    if (request.method === "HEAD") response.writeHead(405).end();
    else if (request.url === "/old") response.writeHead(302, { Location: "/new" }).end();
    else response.writeHead(200).end("destination");
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const origin = "http://127.0.0.1:" + server.address().port;
  const head = JSON.parse(await convert("redirect-checker", origin + "/old"));
  assert.deepEqual(head, { method: "HEAD", redirected: false, finalURL: origin + "/old", status: 405 });
  const get = JSON.parse(await convert("redirect-checker", origin + "/old", { mode: "get" }));
  assert.deepEqual(get, { method: "GET", redirected: true, finalURL: origin + "/new", status: 200 });
});
