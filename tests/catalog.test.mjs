import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";
import { convert } from "../src/convert.js";
import { sampleFor } from "../src/workspace.js";
import { readFileSync } from "node:fs";
const origin = "https://test.example";
const db = new DatabaseSync(":memory:");
let writes = 0;
const DB = {
  prepare(sql) {
    const statement = db.prepare(sql);
    let args = [];
    return {
      sql,
      bind(...values) {
        args = values;
        return this;
      },
      first: (k) => statement.get(...args)?.[k],
      all: () => ({ results: statement.all(...args) }),
    };
  },
  batch(queries) {
    writes++;
    for (const q of queries) db.exec(q.sql);
  },
};
test("first visit seeds D1 and renders every localized canonical page", async () => {
  // D1 defers preparing SQL until first/all/batch; use the same timing in SQLite.
  const env = {
    DB: {
      ...DB,
      prepare: (sql) => ({
        sql,
        bind: (...args) => DB.prepare(sql).bind(...args),
        first: (k) => DB.prepare(sql).first(k),
        all: () => DB.prepare(sql).all(),
      }),
    },
  };
  const fetch = (path) => worker.fetch(new Request(new URL(path, origin)), env);
  const xml = await (await fetch("/sitemap.xml")).text();
  const urls = Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1]);
  assert.equal(new Set(urls).size, 195);
  for (const url of urls) {
    const res = await fetch(url);
    assert.equal(res.status, 200, url);
    const html = await res.text();
    assert.ok(html.includes('rel="canonical" href="' + url + '"'));
    assert.equal(html.match(/hreflang=/g)?.length, 4);
    assert.equal(html.match(/<h1>/g)?.length, 1);
    JSON.parse(
      html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1],
    );
    for (const [, href] of html.matchAll(/<a [^>]*href="(\/[^"#]*)"/g)) {
      if (href !== "/sitemap.xml")
        assert.ok(urls.includes(origin + href), href);
    }
  }
  assert.equal((await fetch("/unknown/")).status, 404);
  assert.equal((await fetch("/zh")).status, 301);
  assert.equal(writes, 1);
  assert.equal(
    db
      .prepare(
        "SELECT COUNT(*) AS n FROM xxf_keywords WHERE volume IS NOT NULL",
      )
      .get().n,
    4,
  );
});
test("text converters accept samples", async () => {
  for (const row of readFileSync("src/tools.txt", "utf8").trim().split("\n")) {
    const [id, category] = row.split("|");
    if (
      ["image", "video"].includes(category) ||
      ["regex-tester", "redirect-checker"].includes(id)
    )
      continue;
    const result = await convert(id, sampleFor(id), {
      extra: "[]",
      n: 2,
      mode: "auto",
    });
    assert.equal(typeof result, "string", id);
  }
});
test("Unicode round trips, query strings, JWT dates and invalid content", async () => {
  const input = "上海 A+B & ☃";
  for (const id of [
    "url-encoder-decoder",
    "base64-encoder-decoder",
    "base64url",
    "json-escape-unescape",
    "html-entity-encoder-decoder",
  ]) {
    assert.equal(
      await convert(id, await convert(id, input), { mode: "decode" }),
      input,
    );
  }
  assert.equal(await convert("url-query-builder", "q=A+B C"), "q=A%2BB+C");
  const jwt = JSON.parse(
    await convert("jwt-decoder", sampleFor("jwt-decoder")),
  );
  assert.equal(jwt.UTC.exp, "2023-11-14T22:13:20.000Z");
  assert.equal(jwt.payload.sub, "42");
  await assert.rejects(convert("jwt-decoder", "bad"));
  await assert.rejects(
    convert("url-encoder-decoder", "%zz", { mode: "decode" }),
  );
  await assert.rejects(convert("json-validator", '{"x":1,}'));
  assert.equal(
    await convert("sha256-generator", "abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
});
